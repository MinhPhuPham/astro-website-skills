---
name: mp-astro-skill
description: Build, migrate or audit a static Astro 7 website (portfolio, blog, landing page or online store) with tested templates, complete SEO (canonical, OG, JSON-LD incl. Product, hreflang, sitemap, RSS) and a zero-dep checker. Use for any Astro page, route, post, product, language or meta-tag change, SEO audits, deploying a static site, migrating an existing site from its URL, or when the user wants a fast static website or shop and hasn't picked a framework. Not for SSR or PWA apps.
---

# Astro Site Blueprint

**Verified 2026-12-07** on Astro 7.4 · @astrojs/mdx 8 · @astrojs/react 7 · @astrojs/sitemap 3.7 · Tailwind 4.3 · Node 22: the New-repo steps below run as written; a blog, a shoe store and a 34-URL site migration build with 0 `astro check` errors and 0 checker issues; Lighthouse 100/100/100/100 on home, post, shop and product pages; the Cloudflare config in deploy.md serves the 404 page, `_headers` and trailing-slash redirects in `wrangler dev`.

`<skill>` = the folder holding this SKILL.md.

## Token rules

- Read only the guide the task needs (table below). Copy templates with `cp`; don't read them first or retype them.
- Verify with `verify.mjs`: one line on success, only the error lines on failure. Never paste raw `astro build` output; don't read `dist/` or `node_modules/`.
- Scripts do bulk work (crawl, convert, check). Read their summary, then open only the files it names.
- Claude Code, 10+ migrated files to fix: send batches of 20–30 to the `astro-website:astro-migration-fixer` agent (Haiku). Fewer: fix inline, a subagent's start-up cost outweighs it.
- Small edits over whole-file rewrites.

| Need | Read |
|---|---|
| Pages, dynamic routes, pagination, redirects, endpoints, islands | [routing.md](routing.md) |
| `Seo.astro`, canonical, OG, JSON-LD, sitemap, robots, RSS, llms.txt | [seo.md](seo.md) |
| Collections, Markdown/MDX, code highlighting, migrating from Astro 5 | [content.md](content.md) |
| Languages, hreflang, switcher | [i18n.md](i18n.md) |
| Online store: products, categories, checkout, Product JSON-LD | [commerce.md](commerce.md) |
| Move an existing site to Astro from its URL, keeping every URL | [migrate.md](migrate.md) |
| Deploy (Cloudflare, Vercel, Netlify, GitHub Pages), headers, 301s | [deploy.md](deploy.md) |

## Workflow (every task)

1. **Detect.** `node -v` (≥ 22), `package.json` (Astro major), `astro.config.*` (`site`, `trailingSlash`, `i18n`), host config. Astro ≤ 5 → content.md §5 first.
2. **Change** by copying or adapting `<skill>/templates/`. Pages never write head tags themselves.
3. **Verify**, every time, in the project root:
   ```sh
   node <skill>/scripts/verify.mjs                                   # astro check → build → SEO check
   node <skill>/scripts/verify.mjs --urls migration/inventory.json   # after a migration: no old URL lost
   ```
   The SEO check flags per page: title/description count and length, canonical problems, duplicate titles, relative or WebP `og:image`, `<h1>` count ≠ 1, invalid JSON-LD, incomplete Product data, indexable 404, non-reciprocal hreflang, sitemap problems, robots.txt without `Sitemap:`. It prints at most 40 issues (`--max 0` for all). In an existing repo, compare with the issue count before your change.

## New repo

```sh
npm create astro@latest my-site -- --template minimal --no-git   # Node ≥ 22
cd my-site
npx astro add react mdx sitemap -y
npm i @astrojs/rss tailwindcss @tailwindcss/vite @tailwindcss/typography
npm i -D @astrojs/check typescript   # astro check stops to ask for these otherwise
cp -R <skill>/templates/. .          # overwrites astro.config.mjs and src/pages/index.astro
cp -R <skill>/templates-store/. .    # store only (commerce.md)
```

1. `astro.config.mjs` → `site` = production origin.
2. `src/site.ts` → name, title, description, `owner` (`'person'` portfolio/blog, `'organization'` store/company), author or organization, socials. Add `public/og-default.jpg` (1200×630 JPEG), `public/favicon.svg`, and `public/avatar.jpg` (person) or `public/logo.png` (organization).
3. `src/i18n.ts` → your locales, or `['en']` only (then delete `src/pages/[lang]/` and the sitemap `i18n` option).
4. First post from `src/content/posts/_template.mdx`, or bring the old site over (migrate.md).
5. `verify.mjs` → expect `✓`. Until the first post exists the build warns `collection "posts" … is empty`: harmless.

## Templates

```
templates/
  astro.config.mjs                 site, trailingSlash:'always', i18n, mdx/react/sitemap, shiki, tailwind
  src/site.ts                      SITE identity + owner + absUrl()   ← the only URL builder
  src/i18n.ts                      locales, localeMeta, typed ui dictionary, t()
  src/content.config.ts            posts (glob, Zod with SEO length bounds)
  src/lib/posts.ts                 getPublishedPosts() + postPath()   ← the only draft filter
  src/components/Seo.astro         the only emitter of title/meta/canonical/OG/hreflang/JSON-LD
  src/layouts/Layout.astro         <html lang>, <Seo>, no-flash dark mode
  src/layouts/MarkdownPage.astro   layout for .md pages in src/pages (migrated pages)
  src/views/Home.astro             body shared by / and /<lang>/
  src/pages/  index · [lang]/index · blog/[...page] · blog/[slug] · tags/[tag] (noindex) · 404 · rss.xml · robots.txt · llms.txt
templates-store/  (copied on top for a shop; commerce.md)
  src/content.config.ts            posts + products   ·   src/lib/products.ts   ·   src/components/ProductCard.astro
  src/pages/shop/  [...page] · [slug] · category/[category]
scripts/
  verify.mjs        check + build + SEO in one quiet command
  check-seo.mjs     the dist/ checker (--max, --urls)
  migrate-crawl.mjs old site → Markdown pages/posts, images, inventory, design tokens (migrate.md)
```

**Data flows one way:** content/`SITE` → page frontmatter → `<Layout title description … />` → `Seo.astro`.

## Everyday recipes

| Task | Do |
|---|---|
| New page | `src/pages/foo.astro` → `<Layout title description>` + one `<h1>`. The sitemap picks it up. |
| New post | copy `_template.mdx` → `src/content/posts/<id>.mdx`, `draft: false`. Body headings start at `##`. |
| Hide a page from search | `<Layout noindex>` **and** exclude it in the sitemap `filter` |
| Moved URL | `redirects` in config **plus** a host 301 (deploy.md) |
| New locale page | body → `src/views/Foo.astro`, wrappers `pages/foo.astro` + `pages/[lang]/foo.astro` (i18n.md §3) |
| New collection | `content.config.ts` + `lib/<x>.ts` helper + `[slug].astro` (routing.md §3) |
| Online store / new product | commerce.md |
| Existing site → Astro | migrate.md |

## Principles

- Static by default. `export const prerender = false` (plus an adapter) only for routes that need per-request data.
- One source each: `site` (astro.config), URLs (`absUrl`), head tags (`Seo.astro`), the draft filter (`getPublishedPosts`), locales (`i18n.ts`), robots.txt (endpoint, never also `public/robots.txt`).
- SEO-critical text (h1, intro, nav links) must be in the HTML. `client:only` islands render nothing at build.
- Verify `dist/`, not the source.
- **This skill owns structure, SEO and speed, not the look.** For visual design use the project's design skill (e.g. design-taste-frontend, ui-craft) and keep its output inside these layouts: one `<h1>`, `<Layout>` props, `<Image>` for photos.

## Astro 7 gotchas (seen while testing)

- **Node 22+ required.** Node 20 fails. Without a system Node 22: `npx -y node@22 node_modules/astro/bin/astro.mjs build`.
- **`compressHTML: 'jsx'` is the default.** `<span>a</span>\n<em>b</em>` renders as `ab`. Write `{" "}` between inline elements.
- **Sätteri is the default Markdown engine.** `remarkPlugins`/`rehypePlugins` need `@astrojs/markdown-remark` + `processor: unified()` (content.md §4).
- **Zod 4:** `z.url()`, not the deprecated `z.string().url()`.
- `src/fetch.ts` is a reserved file name. No `Astro.*` inside `getStaticPaths` (use `import.meta.env.SITE`); params must be strings.
- Endpoints with an extension (`/rss.xml`) never get a trailing slash.
- The Rust compiler rejects unclosed tags and invalid nesting (`<div>` inside `<p>`).
