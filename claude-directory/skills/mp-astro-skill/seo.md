# SEO

```
astro.config `site`  +  src/site.ts (SITE, absUrl)
        │
page → <Layout title description image type publishedTime modifiedTime tags noindex lang translations breadcrumbs>
        │
src/components/Seo.astro   ← the ONLY place that emits <title>, meta, canonical, OG, Twitter, hreflang, RSS link, JSON-LD
```

Find stray head tags with: `grep -rn "<title\|<meta\|ld+json" src --include=*.astro | grep -v Seo.astro`.

## 1. URLs

- `site` in `astro.config` is the only place the origin lives.
- `absUrl(path)` = `new URL(path, import.meta.env.SITE).href`. Never write `` `${site}${path}` ``: with a trailing slash on `site` that gives `https://x.com//blog` (seen on 59 pages of a real Astro 5 portfolio).
- Canonical = `absUrl(Astro.url.pathname)`. Never use `Astro.url.href`, which leaks query strings and the dev host.
- With `trailingSlash: 'always'`, canonicals, sitemap entries and internal links all end in `/`. Keep them identical.

## 2. What `Seo.astro` emits (tested output)

| Tag | Rule |
|---|---|
| `<title>` | `"<title> \| SITE.name"`, or `SITE.title` when no title (home). 30–65 chars |
| `description` | 70–160 chars. Posts enforce this in the Zod schema |
| `robots` | indexable: `index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1`; `noindex`: `noindex, follow` **and no canonical** |
| `canonical` | absolute, self-referencing, query-free |
| `hreflang` | only when `translations` is passed: every locale that has the page + `x-default`, via `getAbsoluteLocaleUrl` |
| OG | `og:type/site_name/title/description/url/image(+1200×630)/locale`; articles add `article:published_time/modified_time/tag`; products add `product:price:amount/currency/availability` |
| Twitter | `summary_large_image`, plus `twitter:site` only if `SITE.twitter` is set (title/description/image fall back to OG) |
| Discovery | `<link rel="alternate" type="application/rss+xml">`, `<link rel="sitemap">` |
| JSON-LD | one `@graph`: `WebSite` + owner (`Person` or `Organization`, from `SITE.owner`) + `WebPage`, plus `BlogPosting` (type article), `Product` with `Offer` (type product, see commerce.md) and `BreadcrumbList` (if `breadcrumbs`), linked by `@id` |

**OG images must be JPEG or PNG, 1200×630, absolute URL.** Facebook, LinkedIn and X don't reliably show WebP/AVIF. Use per-post `image` in frontmatter, falling back to `SITE.ogImage`. Optional auto-generation: a `src/pages/og/[slug].png.ts` endpoint using `satori` + `sharp` at build time.

Validate the JSON-LD with https://search.google.com/test/rich-results or https://validator.schema.org. `SITE.owner` picks the publisher: `'person'` for a portfolio or personal blog (don't invent an `Organization`), `'organization'` for a store or company (name = `SITE.name`, plus `organization.logo` and `sameAs`).

## 3. Sitemap: `@astrojs/sitemap`

Configured in `astro.config.mjs`. It auto-includes every built page except 404, and adds `xhtml:link` hreflang for locale-prefixed twins (tested).

- `filter: (page) => …` → exclude every `noindex` route. Template: `/tags/`. The checker fails if a noindex page is listed or an indexable page is missing.
- `lastmod`: leave it out unless it's real. A build-time `new Date()` on every URL teaches Google to ignore it. For real dates, add a `serialize(item)` that looks up post dates.
- Big sites: `chunks` (per-section sitemaps) makes Search Console debugging easier.
- A custom `sitemap.xml.ts` endpoint (as some older sites have) is only worth it for per-URL priority/changefreq, which Google ignores anyway.

## 4. robots.txt, RSS, llms.txt

- `pages/robots.txt.ts` builds `Sitemap: <site>/sitemap-index.xml` from `site`. Delete any `public/robots.txt`, because two sources conflict. Optional `Content-Signal: ai-train=no, search=yes, ai-input=yes`. Don't add `Crawl-delay` (Google ignores it).
- `pages/rss.xml.ts` uses `@astrojs/rss`, `site: context.site`, and `getPublishedPosts()`, so drafts are never in the feed.
- `pages/llms.txt.ts` (optional) is a Markdown list of posts for LLM tools.

## 5. Checklist per page

- [ ] Passes `title` (unless home) + `description` to `Layout`; one `<h1>` in HTML
- [ ] Article pages pass `type="article"`, `publishedTime`, `modifiedTime`, `tags`, `image`, `breadcrumbs`
- [ ] Thin or duplicate pages: `noindex` + sitemap `filter`
- [ ] Localized pages pass `lang` + `translations={{ path, locales }}`
- [ ] Checker passes; Rich Results Test on the home page + one post after deploy

## 6. Launch tasks (can't be automated)

Register the site in Google Search Console and Bing Webmaster Tools, and submit `/sitemap-index.xml` in both. Re-run the Rich Results Test after deploy.

## 7. Audit output format

```markdown
| Route | Title (len) | Desc (len) | Canonical | OG image | h1 | JSON-LD | Issues |
```
followed by the diffs applied and at most three next steps.
