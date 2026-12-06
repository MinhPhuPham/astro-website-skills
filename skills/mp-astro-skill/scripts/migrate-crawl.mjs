#!/usr/bin/env node
// Migrate an existing site (yours, or one you have the rights to) into this Astro project, keeping every URL.
// Zero deps, deterministic: the agent never reads raw HTML, so a 200-page site costs a short summary, not 200 pages of tokens.
//
// Usage (in the Astro project root): node migrate-crawl.mjs <site-url> [--max 300] [--blog /blog/] [--render auto] [--out .] [--dry]
//   --render auto    plain fetch; a page that comes back as an empty JS shell is re-rendered in headless Chrome (default)
//            always  render every page in Chrome (JS-only sites)   never: fetch only
//   Chrome is found at the usual install paths or $CHROME_PATH. The browser runs inside this script, so rendered
//   pages cost no agent tokens (unlike browser-driving agents, which put every page snapshot in context).
// Writes:
//   src/pages/<path>/index.md     one Markdown page per old URL, same path (layout: MarkdownPage.astro)
//   src/content/posts/<slug>.md   dated pages directly under --blog → the blog collection, same /blog/<slug>/ URL
//   public/<image path>           images those pages use
//   migration/inventory.json      every URL: kind, file, issues  (verify.mjs --urls checks none got lost)
//   migration/home*.md            home page content (the template owns / and /<lang>/)
//   migration/redirects.txt       old → new paths that changed (`_redirects` format)
//   migration/design.json         colors and fonts used in the site's CSS
// --dry writes only migration/. Re-running overwrites files this script wrote (they carry `migratedFrom`), never yours.
// ponytail: regex HTML→Markdown, fine for article-like pages; swap in a parser (turndown) if a site's markup defeats it.
import { mkdirSync, writeFileSync, existsSync, readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const argv = process.argv.slice(2);
const VALUE_FLAGS = ['--max', '--blog', '--out', '--render'];
const flag = (name, fallback) => { const i = argv.indexOf(`--${name}`); return i === -1 ? fallback : argv[i + 1]; };
const start = argv.find((a, i) => !a.startsWith('--') && !VALUE_FLAGS.includes(argv[i - 1]));
if (!start || !/^https?:\/\//.test(start)) {
  console.error('usage: node migrate-crawl.mjs <site-url> [--max 300] [--blog /blog/] [--render auto|always|never] [--out .] [--dry]');
  process.exit(2);
}
const origin = new URL(start).origin;
const OUT = resolve(flag('out', '.'));
// The layout renders `<title> | SITE.name`, so count that suffix when flagging long titles.
let SITE_SUFFIX = 0;
try { const n = readFileSync(join(OUT, 'src/site.ts'), 'utf8').match(/^\s*name:\s*['"]([^'"]+)/m)?.[1]; if (n) SITE_SUFFIX = n.length + 3; } catch {}
const MAX = Number(flag('max', 300));
const BLOG = `/${flag('blog', '/blog/').replace(/^\/+|\/+$/g, '')}/`;
const DRY = argv.includes('--dry');
const UA = 'Mozilla/5.0 (compatible; astro-site-migrate/1.0)';
const RENDER = flag('render', 'auto');

// ---------- headless Chrome (only for JS-rendered pages) ----------
const CHROME = [process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find((p) => p && existsSync(p));
let rendered = 0; let renderWanted = 0;
// An empty app shell: almost no text outside scripts, or an empty #root/#app/#__next mount point.
const thin = (html) => /<div id=["'](root|app|__next|__nuxt|svelte)["'][^>]*>\s*<\/div>/i.test(html)
  || html.replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().length < 200;
async function renderDom(url) {
  const profile = mkdtempSync(join(tmpdir(), 'astro-migrate-'));
  try {
    const { stdout } = await promisify(execFile)(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
      `--user-data-dir=${profile}`, `--user-agent=${UA}`, '--virtual-time-budget=10000', '--dump-dom', url], { timeout: 45000, maxBuffer: 64 * 1024 * 1024 });
    return stdout;
  } catch { return null; } finally { rmSync(profile, { recursive: true, force: true }); }
}

// ---------- fetching ----------
const cache = new Map();
async function get(url, binary = false) {
  if (!binary && cache.has(url)) return cache.get(url);
  let res;
  try {
    const r = await fetch(url, { headers: { 'user-agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
    res = { status: r.status, url: r.url, type: r.headers.get('content-type') ?? '' };
    if (r.ok) res.body = binary ? Buffer.from(await r.arrayBuffer()) : await r.text();
    if (!binary && res.body && /html/.test(res.type) && RENDER !== 'never' && (RENDER === 'always' || thin(res.body))) {
      renderWanted++;
      const dom = CHROME ? await renderDom(res.url) : null;
      if (dom && dom.length > res.body.length / 2) { res.body = dom; res.rendered = true; rendered++; }
    }
  } catch (e) { res = { status: 0, url, type: '', error: e.message }; }
  if (!binary) cache.set(url, res);
  return res;
}
async function pool(items, n, fn) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } }));
  return out;
}

// ---------- tiny HTML attribute helpers ----------
const pick = (re, s) => (s?.match(re) ?? [])[1];
const attr = (tag, name) => { const m = tag?.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')); return m ? (m[1] ?? m[2] ?? m[3]) : undefined; };
const tags = (h, re) => [...h.matchAll(re)].map((m) => m[0]);

// ---------- robots.txt + discovery ----------
const robots = (await get(`${origin}/robots.txt`)).body ?? '';
const disallow = []; let starGroup = false;
for (const line of robots.split('\n')) {
  const [k, ...v] = line.replace(/#.*/, '').split(':'); const key = k.trim().toLowerCase(); const val = v.join(':').trim();
  if (key === 'user-agent') starGroup = val === '*';
  else if (starGroup && key === 'disallow' && val) disallow.push(val.replace(/\*.*$/, ''));
}
const allowed = (path) => !disallow.some((d) => path.startsWith(d));

const siteHosts = new Set([new URL(origin).host]); // production hosts get added from sitemaps/canonicals
let mappedHosts = 0;
const toLocal = (u) => { const x = new URL(u, origin); if (x.origin !== origin) { siteHosts.add(x.host); mappedHosts++; } return origin + x.pathname; };

const found = new Set(); const seenMaps = new Set();
async function readSitemap(url, depth = 0) {
  if (depth > 3 || seenMaps.has(url)) return; seenMaps.add(url);
  const r = await get(url); if (!r.body || !/<(urlset|sitemapindex)[\s>]/.test(r.body)) return;
  const locs = [...r.body.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\s\]]+)/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  for (const loc of locs) {
    if (/<sitemapindex[\s>]/.test(r.body)) await readSitemap(toLocal(loc), depth + 1);
    else if (found.size < MAX) found.add(toLocal(loc));
  }
}
const robotMaps = [...robots.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => toLocal(m[1]));
for (const s of [...robotMaps, `${origin}/sitemap-index.xml`, `${origin}/sitemap.xml`, `${origin}/sitemap_index.xml`]) await readSitemap(s);
const via = found.size ? 'sitemap' : 'links';
found.add(toLocal(start));

if (via === 'links') { // no sitemap: follow same-site links
  const queue = [...found]; found.clear();
  while (queue.length && found.size < MAX) {
    const batch = queue.splice(0, 4).filter((u) => !found.has(u)); batch.forEach((u) => found.add(u));
    for (const r of await Promise.all(batch.map((u) => get(u)))) {
      if (!r.body || !/html/.test(r.type)) continue;
      for (const t of tags(r.body, /<a\s[^>]*>/gi)) {
        try {
          const href = attr(t, 'href'); if (!href || href.startsWith('#')) continue;
          const u = new URL(href, r.url);
          if (!siteHosts.has(u.host) || /\.(jpe?g|png|gif|webp|avif|svg|pdf|zip|xml|css|js|json|txt|ico)$/i.test(u.pathname)) continue;
          const n = origin + u.pathname; if (!found.has(n) && !queue.includes(n)) queue.push(n);
        } catch {}
      }
    }
  }
}

// ---------- HTML helpers ----------
const metaTag = (h, key) => attr(tags(h, /<meta\b[^>]*>/gi).find((t) => [attr(t, 'name'), attr(t, 'property')].some((v) => v?.toLowerCase() === key)), 'content');
const ENT = { amp: '&', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', copy: '©' };
// keepAngles: leave &lt; &gt; encoded so Markdown text can't turn into HTML tags
const decode = (s = '', keepAngles = false) => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => {
  if (keepAngles && /^(lt|gt|#60|#62|#x3c|#x3e)$/i.test(e)) return m;
  if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
  return e === 'lt' ? '<' : e === 'gt' ? '>' : ENT[e.toLowerCase()] ?? m;
});
const text = (s = '') => decode(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const ldDate = (h, key) => pick(new RegExp(`"${key}"\\s*:\\s*"([^"]+)"`), h);

const images = new Map(); // absolute URL → public path
function localImage(src, base) {
  if (!src || src.startsWith('data:')) return src;
  let u; try { u = new URL(decode(src), base); } catch { return src; }
  if (!/^https?:$/.test(u.protocol)) return src;
  const same = siteHosts.has(u.host);
  let p = decodeURIComponent(u.pathname);
  if (!same) p = `/migrated/${u.host}${p}`;
  else if (p.startsWith('/_')) p = `/migrated${p}`; // keep clear of Astro's /_astro/ build folder
  images.set(same ? origin + u.pathname : u.href, p);
  return p;
}
const linkPath = (href, base) => {
  try { const u = new URL(decode(href), base); return siteHosts.has(u.host) ? decodeURI(u.pathname) + u.search + u.hash : u.href; } catch { return href; }
};

function toMarkdown(html, base) {
  let s = html.replace(/<!--[\s\S]*?-->/g, '');
  const keep = []; const stash = (v) => `\u0000${keep.push(v) - 1}\u0000`;
  s = s.replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, (_, inner) => {
    const lang = pick(/language-([\w+-]+)/i, inner) ?? pick(/data-language=["']([\w+-]+)/i, inner) ?? '';
    const code = decode(inner.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')).replace(/\n+$/, '');
    return stash(`\n\n\`\`\`${lang}\n${code}\n\`\`\`\n\n`);
  });
  s = s.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, (_, c) => stash('`' + decode(c.replace(/<[^>]+>/g, '')) + '`'));
  s = s.replace(/<(table|iframe|video)\b[\s\S]*?<\/\1>/gi, (m) => stash('\n\n' + m.replace(/\s(class|style|id|data-[\w-]+)=("[^"]*"|'[^']*')/gi, '') + '\n\n'));
  s = s.replace(/<img\b[^>]*>/gi, (tag) => {
    const src = attr(tag, 'src') ?? attr(tag, 'data-src') ?? attr(tag, 'srcset')?.split(/[\s,]/)[0];
    const alt = text(attr(tag, 'alt') ?? '');
    return src ? `![${alt}](${localImage(src, base)})` : '';
  });
  s = s.replace(/(<a\b[^>]*>)([\s\S]*?)<\/a>/gi, (_, open, inner) => {
    const href = attr(open, 'href'); const label = inner.replace(/<[^>]+>/g, '').trim();
    if (!href) return label;
    return label || /!\[/.test(inner) ? `[${label || inner.trim()}](${linkPath(href, base)})` : '';
  });
  s = s.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, n, t) => `\n\n${'#'.repeat(Number(n))} ${t.replace(/<[^>]+>/g, '').trim()}\n\n`);
  s = s.replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, __, t) => (t.trim() ? `**${t.trim()}**` : ''));
  s = s.replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, __, t) => (t.trim() ? `_${t.trim()}_` : ''));
  s = s.replace(/<br\s*\/?>/gi, '  \n').replace(/<hr\b[^>]*>/gi, '\n\n---\n\n');
  for (let prev; prev !== s;) { // innermost lists first; nested lists flatten (ceiling)
    prev = s;
    s = s.replace(/<(ul|ol)\b[^>]*>((?:(?!<(?:ul|ol)\b)[\s\S])*?)<\/\1>/gi, (_, tag, inner) => {
      const items = [...inner.matchAll(/<li\b[^>]*>([\s\S]*?)(?=<\/li>|<li\b|$)/gi)]
        .map((m) => m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
      return '\n\n' + items.map((item, i) => `${tag.toLowerCase() === 'ol' ? `${i + 1}.` : '-'} ${item}`).join('\n') + '\n\n';
    });
  }
  s = s.replace(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, q) => '\n\n' + q.replace(/<[^>]+>/g, '').trim().split(/\n+/).map((l) => `> ${l.trim()}`).join('\n') + '\n\n');
  s = s.replace(/<\/(p|div|section|figure|figcaption|li|dd|dt)>/gi, '\n\n').replace(/<[^>]+>/g, '');
  s = decode(s, true).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[i]).replace(/\n{3,}/g, '\n\n').trim();
}

// ---------- process pages ----------
const urls = [...found].filter((u) => allowed(new URL(u).pathname)).slice(0, MAX);
const fetched = await pool(urls, 4, (u) => get(u));
const pages = []; const seenPaths = new Set();
for (const [i, r] of fetched.entries()) {
  const path = r.url ? decodeURI(new URL(r.url).pathname) : decodeURI(new URL(urls[i]).pathname);
  const rec = { url: urls[i], path, kind: 'skipped', issues: [] };
  if (seenPaths.has(path)) continue; seenPaths.add(path);
  pages.push(rec);
  if (!r.body || !/html/.test(r.type)) { rec.reason = r.status ? `status ${r.status}` : r.error ?? 'not html'; continue; }
  const h = r.body;
  if (/noindex/i.test(metaTag(h, 'robots') ?? '')) { rec.reason = 'noindex'; continue; }
  const canonical = attr(tags(h, /<link\b[^>]*>/gi).find((t) => attr(t, 'rel')?.toLowerCase() === 'canonical'), 'href');
  if (canonical) { try { siteHosts.add(new URL(canonical).host); } catch {} }
  // drop code first: script text can contain "<main>" and would derail the content search
  const body = (pick(/<body[^>]*>([\s\S]*)<\/body>/i, h) ?? h).replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, '');
  let main = pick(/<main[^>]*>([\s\S]*?)<\/main>/i, body) ?? pick(/<article[^>]*>([\s\S]*)<\/article>/i, body) ?? body;
  const h1 = text(pick(/<h1[^>]*>([\s\S]*?)<\/h1>/i, main) ?? '');
  main = main.replace(/<(script|style|noscript|svg|template|form|button|nav|header|footer|aside|dialog)\b[\s\S]*?<\/\1>/gi, '').replace(/<h1[^>]*>[\s\S]*?<\/h1>/i, '');
  Object.assign(rec, {
    title: decode(pick(/<title[^>]*>([\s\S]*?)<\/title>/i, h) ?? '').trim(),
    description: decode(metaTag(h, 'description') ?? '').trim(),
    h1,
    lang: attr(pick(/(<html\b[^>]*>)/i, h), 'lang'),
    date: metaTag(h, 'article:published_time') ?? ldDate(h, 'datePublished') ?? attr(pick(/(<time\b[^>]*datetime[^>]*>)/i, main), 'datetime'),
    updated: metaTag(h, 'article:modified_time') ?? ldDate(h, 'dateModified'),
    image: metaTag(h, 'og:image'),
    tags: tags(h, /<meta\b[^>]*>/gi).filter((t) => attr(t, 'property') === 'article:tag').map((t) => decode(attr(t, 'content') ?? '')).filter(Boolean),
    html: main, base: r.url,
  });
}

// Shared title suffix (" | Site", " - Site") → stripped; the template appends its own.
const suffixes = new Map();
for (const p of pages) { const s = pick(/(\s[|\-–—·:]\s[^|\-–—·:]+)$/, p.title); if (s) suffixes.set(s, (suffixes.get(s) ?? 0) + 1); }
const withTitle = pages.filter((p) => p.title).length;
const strip = [...suffixes].filter(([, n]) => n >= 3 || (n >= 2 && n >= withTitle / 2)).map(([sfx]) => sfx);

const yaml = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length))
  .map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n');
const isOurs = (f) => !existsSync(f) || /^migratedFrom:/m.test(readFileSync(f, 'utf8'));
const routeTaken = (seg) => ['.astro', '/index.astro', '.md', '/index.md', '.mdx', '/index.mdx']
  .map((ext) => join(OUT, 'src/pages', seg + ext)).find((f) => existsSync(f) && !isOurs(f));
const safe = (f) => { if (!resolve(f).startsWith(OUT)) throw new Error(`refusing to write outside the project: ${f}`); return f; };
const write = (f, s) => { if (DRY) return; mkdirSync(dirname(safe(f)), { recursive: true }); writeFileSync(f, s); };
const redirects = [];

for (const p of pages.filter((x) => x.html)) {
  let title = p.title || p.h1;
  const sfx = strip.find((x) => title.endsWith(x)); if (sfx) title = title.slice(0, -sfx.length).trim();
  p.title = title;
  const md = toMarkdown(p.html, p.base);
  const firstPara = text(md.replace(/```[\s\S]*?```/g, '').split(/\n\n/).find((b) => b.length > 60 && !/^[#!\[>|-]/.test(b)) ?? '');
  let description = p.description;
  if (!description) {
    description = firstPara.length > 160 ? `${firstPara.slice(0, 157).replace(/\s+\S*$/, '')}…` : firstPara;
    if (description) p.issues.push('description written from the first paragraph: review');
  }
  if (!title) p.issues.push('no title');
  else if (title.length + SITE_SUFFIX > 70) p.issues.push(`title ${title.length + SITE_SUFFIX} chars with " | SITE.name" (max 70)`);
  if (!description) p.issues.push('no description');
  else if (description.length < 50 || description.length > 160) p.issues.push(`description ${description.length} chars (50–160)`);
  if (md.length < 200) p.issues.push('very little content: check the conversion');
  const image = p.image ? localImage(p.image, p.base) : undefined;
  if (image && /\.(webp|avif|svg)$/i.test(image)) p.issues.push('og image is webp/avif/svg: use a JPEG/PNG');
  const date = p.date && !Number.isNaN(Date.parse(p.date)) ? new Date(p.date).toISOString().slice(0, 10) : undefined;
  const updated = p.updated && !Number.isNaN(Date.parse(p.updated)) ? new Date(p.updated).toISOString().slice(0, 10) : undefined;
  const heading = p.h1 && p.h1 !== title ? p.h1 : undefined;

  let path = p.path;
  if (/\.html?$/.test(path)) { // /about.html → /about/ (and a redirect)
    const to = path.replace(/(index)?\.html?$/, '').replace(/\/?$/, '/');
    redirects.push(`${path}  ${to}  301`); path = to;
  }
  const seg = path.replace(/^\/+|\/+$/g, '');
  const isHome = seg === '' || /^[a-z]{2}(-[a-z]{2,4})?$/i.test(seg);
  const postSlug = path.startsWith(BLOG) && /^[^/]+$/.test(path.slice(BLOG.length).replace(/\/$/, '')) ? path.slice(BLOG.length).replace(/\/$/, '') : null;
  const fm = { title, description, heading, date, updated, image, migratedFrom: p.url };

  if (path === BLOG || new RegExp(`^${BLOG}(page/)?\\d+/?$`).test(path)) {
    p.kind = 'skipped'; p.reason = 'blog listing (the blog template rebuilds it)';
  } else if (isHome) {
    p.kind = 'home'; p.file = `migration/home${seg ? `-${seg}` : ''}.md`;
    p.issues = p.issues.filter((i) => !i.startsWith('title ')); // home titles come from SITE.title / i18n, not this file
    write(join(OUT, p.file), `---\n${yaml(fm)}\n---\n\n${md}\n`);
  } else if (postSlug && date) {
    p.kind = 'post'; p.file = `src/content/posts/${postSlug}.md`;
    const f = join(OUT, p.file);
    if (!isOurs(f)) { p.kind = 'skipped'; p.reason = `conflict: ${p.file} exists`; continue; }
    write(f, `---\n${yaml({ title, description, date, updated, tags: p.tags, image, draft: false, migratedFrom: p.url })}\n---\n\n${md}\n`);
  } else {
    const taken = routeTaken(seg);
    if (taken) { p.kind = 'skipped'; p.reason = `conflict: ${relative(OUT, taken)} already owns this URL`; continue; }
    p.kind = 'page'; p.file = `src/pages/${seg}/index.md`;
    const layout = relative(join(OUT, 'src/pages', seg), join(OUT, 'src/layouts/MarkdownPage.astro')).split('\\').join('/');
    write(join(OUT, p.file), `---\n${yaml({ layout, ...fm })}\n---\n\n${md}\n`);
  }
  if (path !== p.path) p.path = path;
}

// ---------- images ----------
let imgOk = 0; const imgFail = [];
if (!DRY) {
  await pool([...images], 4, async ([src, local]) => {
    const f = join(OUT, 'public', local);
    if (existsSync(f)) { imgOk++; return; }
    const r = await get(src, true);
    if (!r.body || !/^image\//.test(r.type)) { imgFail.push(src); return; }
    write(f, r.body); imgOk++;
  });
}

// ---------- design tokens (keep the site's own look) ----------
const homeHtml = fetched.find((r) => r.body && /html/.test(r.type))?.body ?? '';
const cssLinks = tags(homeHtml, /<link\b[^>]*>/gi).filter((t) => /stylesheet/i.test(attr(t, 'rel') ?? '')).map((t) => attr(t, 'href')).filter(Boolean).slice(0, 6);
let css = [...homeHtml.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n');
for (const href of cssLinks) {
  try { const u = new URL(decode(href), origin); if (siteHosts.has(u.host)) css += '\n' + ((await get(origin + u.pathname)).body ?? '').slice(0, 2_000_000); } catch {}
}
const tally = (re, norm = (x) => x) => { const m = new Map(); for (const x of css.matchAll(re)) { const k = norm(x[1]); m.set(k, (m.get(k) ?? 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); };
const design = {
  note: 'Most-used values in the site CSS. Feed them to Tailwind @theme or your design skill; check them by eye.',
  colors: tally(/(#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|oklch\([^)]*\))/gi, (c) => c.toLowerCase().replace(/\s+/g, ' ')).slice(0, 12).map(([value, uses]) => ({ value, uses })),
  fonts: tally(/font-family\s*:\s*([^;}{]+)/gi, (f) => f.trim().replace(/\s*!important/, '')).slice(0, 5).map(([value, uses]) => ({ value, uses })),
  fontLinks: tags(homeHtml, /<link\b[^>]*>/gi).map((t) => attr(t, 'href')).filter((u) => /fonts\.(googleapis|bunny)\./.test(u ?? '')).map((u) => decode(u)),
  customProperties: tally(/(--[\w-]+)\s*:/g).slice(0, 30).map(([name]) => name),
};

// ---------- report ----------
mkdirSync(join(OUT, 'migration'), { recursive: true });
const inventory = { source: origin, crawledAt: new Date().toISOString(), via, titleSuffixesRemoved: strip,
  pages: pages.map(({ html, base, h1, lang, tags, ...rest }) => rest) };
writeFileSync(join(OUT, 'migration/inventory.json'), JSON.stringify(inventory, null, 2));
writeFileSync(join(OUT, 'migration/design.json'), JSON.stringify(design, null, 2));
if (redirects.length) writeFileSync(join(OUT, 'migration/redirects.txt'), redirects.join('\n') + '\n');

const by = (k) => pages.filter((p) => p.kind === k);
const reasons = by('skipped').reduce((m, p) => { const r = p.reason.replace(/:.*/, ''); m[r] = (m[r] ?? 0) + 1; return m; }, {});
const flagged = pages.filter((p) => p.issues.length && p.kind !== 'skipped');
const issueKinds = flagged.flatMap((p) => p.issues.map((i) => i.replace(/\d+ chars/, 'length').replace(/:.*/, ''))).reduce((m, i) => { m[i] = (m[i] ?? 0) + 1; return m; }, {});
console.log(`${DRY ? '[dry run] ' : ''}Crawled ${pages.length} URLs from ${origin} via ${via}${mappedHosts ? ` (production URLs mapped to ${origin})` : ''}`);
console.log(`  pages ${by('page').length} → src/pages/ · posts ${by('post').length} → src/content/posts/ · home ${by('home').length} → migration/`);
if (by('skipped').length) console.log(`  skipped ${by('skipped').length}: ${Object.entries(reasons).map(([r, n]) => `${r} ${n}`).join(' · ')}`);
console.log(`  images ${DRY ? images.size + ' found' : `${imgOk} saved to public/`}${imgFail.length ? ` · ${imgFail.length} failed` : ''} · design → migration/design.json (${design.colors.length} colors, ${design.fonts.length} fonts)`);
if (renderWanted) console.log(CHROME ? `  rendered ${rendered}/${renderWanted} JS-only pages in headless Chrome` : `  ${renderWanted} pages look JS-rendered but no Chrome was found: install Chrome or set CHROME_PATH, then re-run`);
if (strip.length) console.log(`  removed title suffixes ${strip.map((x) => `"${x.trim()}"`).join(', ')} (the layout adds SITE.name)`);
const localeHomes = by('home').map((p) => p.path.replace(/\//g, '')).filter(Boolean);
if (localeHomes.length) console.log(`  language homes found: ${localeHomes.join(', ')} → add them to src/i18n.ts so /${localeHomes[0]}/ keeps existing`);
if (redirects.length) console.log(`  ${redirects.length} URLs change (.html → /): add migration/redirects.txt to the host (deploy.md)`);
if (flagged.length) console.log(`Fix before building: ${flagged.length} files · ${Object.entries(issueKinds).map(([i, n]) => `${i} ${n}`).join(' · ')} → issues per file in migration/inventory.json`);
console.log('Next: move migration/home*.md content into src/views/Home.astro, fix flagged files, then run verify.mjs --urls migration/inventory.json');
