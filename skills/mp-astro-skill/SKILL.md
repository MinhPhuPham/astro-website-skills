---
name: mp-astro-skill
description: Blueprint + audit for a static Astro 7 site (React islands, Tailwind 4, MDX) — portfolio, blog, landing page or online store (product catalog with hosted checkout). Tested starter templates, file-based routing, typed dynamic routes + pagination, Content Layer collections, one SEO component (canonical/OG/JSON-LD @graph incl. Product + Offer/hreflang), @astrojs/sitemap, robots/RSS/llms.txt, i18n routes, and a zero-dep dist/ SEO checker. Use when building or changing an Astro site (page, route, post, product, collection, language, meta tags, sitemap, robots, RSS, hreflang), auditing SEO of an Astro build, or when the user asks for a fast, SEO-friendly static website or shop and hasn't picked another framework. Pair it with a design skill for the look. Not for PWA/offline or SSR apps.
---

# Astro Site Blueprint

**Verified on:** Astro 7.4 · @astrojs/mdx 8 · @astrojs/react 7 · @astrojs/sitemap 3.7 · Tailwind 4.3 (`@tailwindcss/vite`) · Node 22. On 2026-12-07, `templates/` (blog) and `templates/` + `templates-store/` (shoe store: VND prices, out-of-stock, drafts, a Vietnamese category) built with 0 `astro check` errors and 0 checker issues, including pagination, i18n and draft filtering.

`<skill>` below means the folder that holds this SKILL.md (e.g. `~/.claude/skills/mp-astro-skill` for a manual install; a plugin install keeps it in the plugin cache).

| Need | Read |
|---|---|
| Pages, dynamic routes, pagination, redirects, endpoints, islands | [routing.md](routing.md) |
| `Seo.astro`, canonical, OG, JSON-LD, sitemap, robots, RSS, llms.txt | [seo.md](seo.md) |
| Collections, Markdown/MDX, code highlighting, migrating from Astro 5 | [content.md](content.md) |
| Languages, hreflang, switcher | [i18n.md](i18n.md) |
| Online store: products, categories, checkout, Product JSON-LD | [commerce.md](commerce.md) |

## Workflow (every task)

1. **Detect.** `node -v` (must be **≥ 22**). Read `package.json` (Astro major), `astro.config.*` (`site`, `trailingSlash`, `i18n`), and the host config. If the project is on Astro ≤ 5, read content.md §5 first.
2. **Change** by copying or adapting `<skill>/templates/`. Pages never write head tags themselves.
3. **Verify**, every time:
   ```sh
   npx astro check && npm run build && node <skill>/scripts/check-seo.mjs dist
   ```
   The checker flags, per page: title/description count and length, canonical problems (missing, relative, `//`, query string), duplicate titles, relative or WebP/AVIF `og:image`, `<h1>` count ≠ 1, invalid JSON-LD, incomplete Product JSON-LD (name, image, Offer price/currency/availability), indexable 404, non-reciprocal hreflang, sitemap problems (`//`, duplicates, an indexable page missing, a noindex page listed), robots.txt without `Sitemap:`. Exit code 1 means there are issues. In an existing repo, compare against the issue count from before your change.

## New repo in 6 steps

```sh
npm create astro@latest my-site -- --template minimal --no-git   # Node ≥ 22
cd my-site
npx astro add react mdx sitemap -y
npm i @astrojs/rss tailwindcss @tailwindcss/vite @tailwindcss/typography
cp -R <skill>/templates/. .        # overwrites astro.config.mjs and src/pages/index.astro
cp -R <skill>/templates-store/. .  # store only: adds /shop/ (commerce.md)
```

Then:

1. `astro.config.mjs` → set `site` to the production origin.
2. `src/site.ts` → name, title, description, `owner` (`'person'` for a portfolio/blog, `'organization'` for a store/company), author or organization, socials. Add `public/og-default.jpg` (1200×630 JPEG), `public/favicon.svg`, and `public/avatar.jpg` (person) or `public/logo.png` (organization).
3. `src/i18n.ts` → your locales, or `['en']` only for a single language (then delete `src/pages/[lang]/` and the sitemap `i18n` option).
4. `tsconfig.json`: add `"jsx": "react-jsx", "jsxImportSource": "react"` under `compilerOptions` (`astro add react` does this).
5. Write the first post from `src/content/posts/_template.mdx`.
6. Run the verify command. Expect `SEO check: OK`. Until the first non-draft post exists, the build warns `collection "posts" … is empty`. That's harmless.

## What the templates contain

```
astro.config.mjs              site, trailingSlash:'always', i18n, mdx/react/sitemap, shikiConfig, tailwind vite plugin
src/site.ts                   SITE identity + absUrl()      ← the only URL builder
src/i18n.ts                   locales, localeMeta, typed ui dictionary, t()
src/content.config.ts         posts collection (glob loader, Zod with SEO length bounds)
src/lib/posts.ts              getPublishedPosts() + postPath() ← the only draft filter
src/components/Seo.astro      the only emitter of title/meta/canonical/OG/hreflang/JSON-LD
src/layouts/Layout.astro      <html lang>, <Seo>, no-flash dark mode
src/styles/global.css         Tailwind 4 + typography + class dark variant
src/views/Home.astro          page body shared by locale routes
src/pages/index.astro, [lang]/index.astro     /  and /vi/
src/pages/blog/[...page].astro                /blog/, /blog/2/ (paginate)
src/pages/blog/[slug].astro                   /blog/<id>/ (BlogPosting + breadcrumbs)
src/pages/tags/[tag].astro                    noindex + out of sitemap
src/pages/404.astro                           noindex
src/pages/rss.xml.ts, robots.txt.ts, llms.txt.ts
src/content/posts/_template.mdx

templates-store/ (copied on top for a shop)
src/content.config.ts                         posts + products (Zod: price, ISO currency, images via image(), https checkoutUrl)
src/lib/products.ts                           getProducts() ← the only product filter; paths, categorySlug, formatPrice, shareImages
src/components/ProductCard.astro              grid card (<Image>, priority for the LCP card)
src/pages/shop/[...page].astro                /shop/, /shop/2/ (paginate)
src/pages/shop/[slug].astro                   /shop/<id>/ (Product + Offer + breadcrumbs, Buy button → hosted checkout)
src/pages/shop/category/[category].astro      /shop/category/<slug>/ (indexable)
src/content/products/_template.md
```

**Data flow is one-way:** content/`SITE` → page frontmatter → `<Layout title description … />` → `Seo.astro`.

## Everyday recipes

| Task | Do |
|---|---|
| New page | `src/pages/foo.astro` → `<Layout title description>` + one `<h1>` in Astro markup. The sitemap picks it up automatically. |
| New post | copy `_template.mdx` → `src/content/posts/<id>.mdx`, set `draft: false`. Body headings start at `##`. |
| Hide a page from search | `<Layout noindex>` **and** exclude it in the sitemap `filter` in `astro.config.mjs` |
| Moved URL | `redirects` in config **plus** a host-level 301 (routing.md §5) |
| New locale page | body → `src/views/Foo.astro`, wrappers `pages/foo.astro` + `pages/[lang]/foo.astro` (i18n.md §3) |
| New collection | `content.config.ts` + `lib/<x>.ts` helper + `[slug].astro` (routing.md §3) |
| Online store | copy `templates-store/`, set `SITE.owner = 'organization'`, pick a checkout (commerce.md) |
| New product | copy `_template.md` → `src/content/products/<id>.md`, photos in `products/images/`, set `draft: false` (commerce.md §3) |

## Principles

- Static by default. `export const prerender = false` (plus an adapter) only for routes that need per-request data.
- One source each: `site` (astro.config), URL building (`absUrl`), head tags (`Seo.astro`), the draft filter (`getPublishedPosts`), the locale list (`i18n.ts`), robots.txt (endpoint, never also `public/robots.txt`).
- SEO-critical text (h1, intro, nav links) must be in the HTML. `client:only` islands render nothing at build.
- Verify `dist/`, not the source.
- **This skill owns structure, SEO and speed, not the look.** For visual design use the project's design skill (e.g. design-taste-frontend, ui-craft) and keep its output inside these layouts: one `<h1>`, `<Layout>` props, `<Image>` for photos.

## Astro 7 gotchas (seen while testing)

- **Node 22+ required.** Node 20 fails. Without a system Node 22, `npx -y node@22 node_modules/astro/bin/astro.mjs build` works.
- **`compressHTML: 'jsx'` is the default.** `<span>a</span>\n<em>b</em>` renders as `ab`. Write `{" "}` between inline elements, or set `compressHTML: true`.
- **Sätteri is the default Markdown engine.** `markdown.remarkPlugins` / `rehypePlugins` (remark-gfm, rehype-pretty-code) need `@astrojs/markdown-remark` + `processor: unified()`. Built-in GFM + `shikiConfig` cover most needs (content.md §4).
- `src/fetch.ts` is a reserved file name (advanced routing).
- Don't use `Astro.*` inside `getStaticPaths`; use `import.meta.env.SITE`. Params must be strings.
- Endpoints with an extension (`/rss.xml`) are never served with a trailing slash, whatever `trailingSlash` says.
- The Rust compiler rejects unclosed tags and doesn't fix invalid nesting (`<div>` inside `<p>`).
