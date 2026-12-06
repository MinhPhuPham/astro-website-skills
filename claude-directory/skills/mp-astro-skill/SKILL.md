---
name: mp-astro-skill
description: Build or audit a static Astro 7 website (portfolio, blog, landing page or online store) with tested templates, complete SEO (canonical, OG, JSON-LD incl. Product, hreflang, sitemap, RSS) and a zero-dep checker. Use for any Astro page, route, post, product, language or meta-tag change, SEO audits, deploying a static site, or when the user wants a fast static website or shop and hasn't picked a framework. Not for SSR or PWA apps.
---

# Astro Site Blueprint

**Verified 2026-12-07** on Astro 7.4, `@astrojs/mdx` 8, `@astrojs/react` 7, `@astrojs/sitemap` 3.7, Tailwind 4.3, Node 22: a blog and a shoe store built from these templates pass `astro check` with 0 errors and the SEO check below with 0 issues; Lighthouse 100 in all four categories on home, post, shop and product pages.

## Token rules

- Read only the guide the task needs (table below), and only the template sections you are writing.
- Write template files exactly as shown; don't rewrite them from memory.
- Verify with the commands below: they print nothing (or one line) when all is well. Never paste raw build output; don't read `dist/` or `node_modules/`.
- Small edits over whole-file rewrites.

| Need | Read |
|---|---|
| Template code for the base site | [templates.md](templates.md) |
| Template code for a shop | [templates-store.md](templates-store.md) |
| Pages, dynamic routes, pagination, redirects, endpoints, islands | [routing.md](routing.md) |
| `Seo.astro`, canonical, OG, JSON-LD, sitemap, robots, RSS, llms.txt | [seo.md](seo.md) |
| Collections, Markdown/MDX, code highlighting, migrating from Astro 5 | [content.md](content.md) |
| Languages, hreflang, switcher | [i18n.md](i18n.md) |
| Online store: products, categories, checkout, Product JSON-LD | [commerce.md](commerce.md) |
| Deploy (Cloudflare, Vercel, Netlify, GitHub Pages), headers, 301s | [deploy.md](deploy.md) |

## Workflow (every task)

1. **Detect.** `node -v` (22 or newer), `package.json` (Astro major), `astro.config.*` (`site`, `trailingSlash`, `i18n`), host config. Astro 5 or older: content.md §5 first.
2. **Change** by writing or adapting the templates. Pages never write head tags themselves.
3. **Verify**, every time, in the project root. This is "the checker" the guides mention. Each part prints nothing when all is well:
   ```sh
   npx astro check --minimalOutput 2>&1 | grep -E "error" | grep -v "^- 0 errors" | head -20
   npx astro build --silent 2>&1 | grep -iE "error" | head -20
   cd dist && { for f in $(find . -name '*.html' ! -name 404.html); do
     grep -q 'content="noindex' "$f" && continue; p=${f#.}
     t=$(grep -o '<title>[^<]*' "$f" | cut -c8-); [ ${#t} -ge 15 ] && [ ${#t} -le 70 ] || echo "$p: title length ${#t} (15–70)"
     d=$(grep -o 'name="description" content="[^"]*' "$f" | cut -d'"' -f4); [ ${#d} -ge 50 ] && [ ${#d} -le 160 ] || echo "$p: description length ${#d} (50–160)"
     [ "$(grep -o '<h1[ >]' "$f" | wc -l)" -eq 1 ] || echo "$p: <h1> count is not 1"
     grep -q 'rel="canonical" href="https://' "$f" || echo "$p: no absolute https canonical"
     grep -Eq 'og:image" content="https://[^"]+\.(jpe?g|png)"' "$f" || echo "$p: og:image is not an absolute JPEG/PNG"
     grep -q '"@context":"https://schema.org"' "$f" || echo "$p: no JSON-LD"
     grep -q 'og:type" content="product' "$f" && ! grep -q '"priceCurrency":"[A-Z]\{3\}"' "$f" && echo "$p: product without Offer price/currency"
   done; grep -oh '<title>[^<]*' $(find . -name '*.html') | sort | uniq -d | sed 's/^/duplicate title: /'
   grep -q '^Sitemap: https://' robots.txt || echo "robots.txt: no Sitemap line"; [ -f sitemap-index.xml ] || echo "no sitemap-index.xml"
   } | head -40; cd ..
   ```
   The last part flags, per indexable page: title and description length, `<h1>` count ≠ 1, missing absolute canonical, `og:image` not an absolute JPEG/PNG, missing JSON-LD, a product page without price and currency; plus duplicate titles, a robots.txt without `Sitemap:` and a missing sitemap. In an existing repo, compare with the output before your change.

## New repo

```sh
npm create astro@latest my-site -- --template minimal --no-git   # Node 22 or newer
cd my-site
npx astro add react mdx sitemap -y
npm i @astrojs/rss tailwindcss @tailwindcss/vite @tailwindcss/typography
npm i -D @astrojs/check typescript   # astro check stops to ask for these otherwise
```

1. Write every file in templates.md (shop: then templates-store.md, see commerce.md).
2. `astro.config.mjs`: `site` = production origin.
3. `src/site.ts`: name, title, description, `owner` (`'person'` for a portfolio or blog, `'organization'` for a store or company), author or organization, socials. Add `public/og-default.jpg` (1200×630 JPEG), `public/favicon.svg`, and `public/avatar.jpg` (person) or `public/logo.png` (organization).
4. `src/i18n.ts`: your locales, or `['en']` only (then delete `src/pages/[lang]/` and the sitemap `i18n` option).
5. First post from `src/content/posts/_template.mdx`.
6. Verify. Until the first post exists the build warns `collection "posts" … is empty`: harmless.

## What the templates contain

```
astro.config.mjs                 site, trailingSlash:'always', i18n, mdx/react/sitemap, shiki, tailwind
src/site.ts                      SITE identity + owner + absUrl()   ← the only URL builder
src/i18n.ts                      locales, localeMeta, typed ui dictionary, t()
src/content.config.ts            posts (glob, Zod with SEO length bounds)
src/lib/posts.ts                 getPublishedPosts() + postPath()   ← the only draft filter
src/components/Seo.astro         the only emitter of title/meta/canonical/OG/hreflang/JSON-LD
src/layouts/Layout.astro         <html lang>, <Seo>, no-flash dark mode
src/layouts/MarkdownPage.astro   layout for .md pages in src/pages
src/views/Home.astro             body shared by / and /<lang>/
src/pages/  index · [lang]/index · blog/[...page] · blog/[slug] · tags/[tag] (noindex) · 404 · rss.xml · robots.txt · llms.txt
store: src/content.config.ts (posts + products) · src/lib/products.ts · src/components/ProductCard.astro · src/pages/shop/ [...page] · [slug] · category/[category]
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
