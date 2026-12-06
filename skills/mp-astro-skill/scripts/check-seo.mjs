#!/usr/bin/env node
// SEO smoke check on built HTML. Zero deps.
// Usage: node check-seo.mjs [distDir=dist] [--max 40] [--urls file]
//   --max   issues printed (0 = all); the count is always exact. Keeps agent context small on big sites.
//   --urls  paths that must exist in dist (JSON array, newline list, or a migration inventory.json).
// ponytail: regex over HTML, not a parser — fine for Astro's predictable output; swap to a parser if it misfires.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const argv = process.argv.slice(2);
const flag = (name, fallback) => { const i = argv.indexOf(`--${name}`); return i === -1 ? fallback : argv[i + 1]; };
const dist = argv.find((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--')) ?? 'dist';
const max = Number(flag('max', 40));
const urlsFile = flag('urls');
if (!existsSync(dist)) { console.error(`no ${dist}/ — run the build first`); process.exit(2); }

const walk = (d) => readdirSync(d).flatMap((f) => {
  const p = join(d, f);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
});

const all = (html, re) => [...html.matchAll(re)].map((m) => m[1]);
const meta = (html, key) => all(html, new RegExp(`<meta[^>]+(?:name|property)="${key}"[^>]+content="([^"]*)"`, 'g'));
const links = (html, rel) => all(html, new RegExp(`<link[^>]+rel="${rel}"[^>]+href="([^"]*)"`, 'g'));

const issues = [];
const seenTitle = new Map();
const indexable = new Set(); // pathnames (from canonical) that should be in the sitemap
const noindexed = new Set();
const hreflangMap = new Map(); // page canonical -> Set(alternate urls)

for (const file of walk(dist)) {
  const page = '/' + relative(dist, file).replace(/index\.html$/, '').replace(/\\/g, '/');
  const html = readFileSync(file, 'utf8');
  const add = (msg) => issues.push(`${page}: ${msg}`);
  const robots = meta(html, 'robots').join(',');
  const noindex = /noindex/.test(robots) || page === '/404.html';

  const titles = all(html, /<title>([^<]*)<\/title>/g);
  if (titles.length !== 1) add(`${titles.length} <title> tags`);
  const title = titles[0] ?? '';
  if (title && !noindex) {
    if (title.length < 15 || title.length > 70) add(`title length ${title.length} (aim 30–65)`);
    if (seenTitle.has(title)) add(`duplicate title with ${seenTitle.get(title)}`);
    else seenTitle.set(title, page);
  }

  const desc = meta(html, 'description');
  if (desc.length !== 1) add(`${desc.length} meta descriptions`);
  else if (!noindex && (desc[0].length < 50 || desc[0].length > 160)) add(`description length ${desc[0].length} (aim 70–160)`);

  const canon = links(html, 'canonical');
  if (noindex) {
    if (page === '/404.html' && !/noindex/.test(robots)) add('404 page is indexable — add robots noindex');
  } else if (canon.length !== 1) add(`${canon.length} canonical links`);
  for (const c of canon) {
    if (!/^https?:\/\//.test(c)) add(`canonical not absolute: ${c}`);
    if (/^https?:\/\/[^/]+\/\//.test(c)) add(`double slash in canonical: ${c}`);
    if (c.includes('?')) add(`query string in canonical: ${c}`);
  }

  for (const img of meta(html, 'og:image')) {
    if (!/^https?:\/\//.test(img)) add(`og:image not absolute: ${img}`);
    if (/\.(webp|avif|svg)(\?|$)/i.test(img)) add(`og:image is ${img.split('.').pop()} — use JPEG/PNG for social scrapers`);
  }

  const h1 = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1 && !noindex) add(`${h1} <h1> in HTML (client:only islands don't count)`);

  const nodes = [];
  for (const j of all(html, /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try { const d = JSON.parse(j); nodes.push(...(d['@graph'] ?? [d])); } catch { add('invalid JSON-LD'); }
  }

  // Product pages: Google requires name, image, Offer price + currency; availability is recommended by Google, required here.
  const products = nodes.filter((n) => n['@type'] === 'Product');
  if (meta(html, 'og:type')[0] === 'product' && !products.length) add('og:type is product but there is no Product JSON-LD');
  for (const p of products) {
    const offer = [].concat(p.offers ?? [])[0];
    const bad = [
      !p.name && 'name',
      ![].concat(p.image ?? []).length && 'image',
      !offer && 'offers',
      offer && !/^\d+(\.\d+)?$/.test(String(offer.price ?? '')) && 'offers.price',
      offer && !/^[A-Z]{3}$/.test(offer.priceCurrency ?? '') && 'offers.priceCurrency',
      offer && !/^https:\/\/schema\.org\/\w+$/.test(offer.availability ?? '') && 'offers.availability',
    ].filter(Boolean);
    if (bad.length) add(`Product JSON-LD missing or invalid: ${bad.join(', ')}`);
    for (const img of [].concat(p.image ?? [])) {
      if (!/^https?:\/\//.test(img) || /\.(webp|avif|svg)(\?|$)/i.test(img)) add(`Product image must be an absolute JPEG/PNG URL: ${img}`);
    }
  }

  if (noindex) noindexed.add(page);
  else if (canon[0]) { try { indexable.add(new URL(canon[0]).pathname); } catch {} }

  const alts = all(html, /<link[^>]+hreflang="[^"]+"[^>]+href="([^"]*)"/g);
  if (alts.length && canon[0]) hreflangMap.set(canon[0], new Set(alts));
}

// hreflang must be reciprocal: every alternate must list this page back.
for (const [url, alts] of hreflangMap) {
  for (const alt of alts) {
    if (alt === url) continue;
    const back = hreflangMap.get(alt);
    if (!back) issues.push(`hreflang: ${url} → ${alt} but that page has no hreflang set (or its canonical differs)`);
    else if (!back.has(url)) issues.push(`hreflang: ${alt} does not link back to ${url}`);
  }
}

// @astrojs/sitemap → sitemap-index.xml + sitemap-0.xml…; custom endpoint → sitemap.xml
const sitemaps = readdirSync(dist).filter((f) => /^sitemap(-\d+)?\.xml$/.test(f));
if (sitemaps.length) {
  const locs = sitemaps.flatMap((f) => all(readFileSync(join(dist, f), 'utf8'), /<loc>([^<]*)<\/loc>/g));
  locs.filter((l) => /^https?:\/\/[^/]+\/\//.test(l)).slice(0, 5).forEach((l) => issues.push(`sitemap: double slash ${l}`));
  const dupes = locs.filter((l, i) => locs.indexOf(l) !== i);
  if (dupes.length) issues.push(`sitemap: ${dupes.length} duplicate <loc> (e.g. ${dupes[0]})`);
  // every indexable page should be listed (and nothing noindex)
  const listed = new Set(locs.map((l) => new URL(l).pathname));
  for (const p of indexable) if (!listed.has(p)) issues.push(`sitemap: missing indexable page ${p}`);
  for (const p of noindexed) if (listed.has(p)) issues.push(`sitemap: lists noindex page ${p}`);
} else issues.push('no sitemap (sitemap.xml / sitemap-0.xml) in dist');

const robotsTxt = join(dist, 'robots.txt');
if (!existsSync(robotsTxt) || !/^Sitemap:/m.test(readFileSync(robotsTxt, 'utf8'))) issues.push('robots.txt missing or has no Sitemap: line');

// Every expected URL (e.g. the old site's pages) must still exist: as a page or an Astro redirect page.
if (urlsFile) {
  const raw = readFileSync(urlsFile, 'utf8').trim();
  let paths;
  try { const j = JSON.parse(raw); paths = Array.isArray(j) ? j : j.pages.filter((p) => p.kind !== 'skipped').map((p) => p.path); }
  catch { paths = raw.split('\n').map((l) => l.trim()).filter(Boolean); }
  const missing = paths.filter((p) => {
    const clean = decodeURI(p).replace(/^\/+|\/+$/g, '');
    return ![join(dist, clean, 'index.html'), join(dist, clean), join(dist, `${clean}.html`)].some((f) => existsSync(f) && statSync(f).isFile());
  });
  missing.forEach((p) => issues.push(`url lost: ${p} (no page or redirect in dist)`));
  if (!missing.length) console.log(`all ${paths.length} expected URLs exist`);
}

const shown = max > 0 ? issues.slice(0, max) : issues;
console.log(issues.length ? shown.join('\n') : 'SEO check: OK');
if (shown.length < issues.length) console.log(`… ${issues.length - shown.length} more (--max 0 shows all)`);
console.log(`\n${issues.length} issue(s)`);
process.exit(issues.length ? 1 : 0);
