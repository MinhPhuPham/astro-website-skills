// Builds claude-directory/: the Claude directory edition of the plugin.
// The directory takes only Markdown, text, JSON, YAML and images from unverified publishers,
// so templates become fenced code in Markdown and the scripts stay in the GitHub edition.
// Run after changing a guide or a template:  node tools/build-directory.mjs
// Hand-written there (not overwritten): SKILL.md, README.md, .claude-plugin/plugin.json.
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, relative, extname } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const src = join(root, 'skills/mp-astro-skill');
const out = join(root, 'claude-directory');
const skill = join(out, 'skills/mp-astro-skill');
mkdirSync(join(out, 'assets'), { recursive: true });
copyFileSync(join(root, 'LICENSE'), join(out, 'LICENSE'));
copyFileSync(join(root, 'assets/icon.png'), join(out, 'assets/icon.png'));

// Guides: same text, minus pointers to files this edition doesn't ship.
const fixes = {
  'commerce.md': [[
    /```sh\ncp -R <skill>\/templates\/\. \.[^\n]*\ncp -R <skill>\/templates-store\/\. \.[^\n]*\n```/,
    'Write the base site from [templates.md](templates.md) if not done yet, then every file in [templates-store.md](templates-store.md) (its `src/content.config.ts` replaces the base one: posts + products).',
  ]],
};
for (const f of ['routing.md', 'seo.md', 'content.md', 'i18n.md', 'commerce.md', 'deploy.md']) {
  let s = readFileSync(join(src, f), 'utf8');
  for (const [re, to] of fixes[f] ?? []) {
    if (!re.test(s)) throw new Error(`${f}: pattern not found, update tools/build-directory.mjs`);
    s = s.replace(re, to);
  }
  writeFileSync(join(skill, f), s);
}

// Templates → one Markdown file each, a fenced block per file.
const lang = { '.astro': 'astro', '.ts': 'ts', '.mjs': 'js', '.css': 'css', '.mdx': 'mdx', '.md': 'md' };
const walk = (d) => readdirSync(d).sort().flatMap((f) => {
  const p = join(d, f);
  return statSync(p).isDirectory() ? walk(p) : f === '.gitkeep' ? [] : [p];
});
const pack = (dir, title, intro) => {
  const parts = [`# ${title}\n\n${intro}\n`];
  for (const file of walk(join(src, dir))) {
    const body = readFileSync(file, 'utf8').replace(/\n+$/, '');
    const fence = '`'.repeat(Math.max(3, ...[...body.matchAll(/`+/g)].map((m) => m[0].length + 1)));
    parts.push(`## \`${relative(join(src, dir), file)}\`\n\n${fence}${lang[extname(file)] ?? ''}\n${body}\n${fence}\n`);
  }
  return parts.join('\n');
};
writeFileSync(join(skill, 'templates.md'), pack('templates', 'Templates: base site',
  'Write each file below into the project at the path in its heading, exactly as shown (create folders as needed). `astro.config.mjs` and `src/pages/index.astro` replace the ones `npm create astro` made. Write only the files the task needs when adding to an existing site.'));
writeFileSync(join(skill, 'templates-store.md'), pack('templates-store', 'Templates: online store',
  'Written on top of the base site (templates.md) for a shop; see commerce.md. Also create the empty folder `src/content/products/images/` for product photos.'));

// Self-check against the directory's rules for unverified publishers.
const allowed = /\.(md|json|png)$|\/LICENSE$/;
const files = walk(out);
const bad = files.filter((f) => !allowed.test(f) || (!f.endsWith('.png') && readFileSync(f, 'utf8').startsWith('#!')));
const textBytes = files.filter((f) => !f.endsWith('.png')).reduce((n, f) => n + statSync(f).size, 0);
if (bad.length) throw new Error(`not allowed in the directory edition: ${bad.map((f) => relative(out, f)).join(', ')}`);
if (textBytes > 500 * 1024) throw new Error(`text files are ${Math.round(textBytes / 1024)} KiB, the limit is 500`);
console.log(`claude-directory/: ${files.length} files, ${Math.round(textBytes / 1024)} KiB of text`);
