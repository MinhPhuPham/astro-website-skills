# Deploy (static hosts)

`npm run build` → upload `dist/`. No adapter for static output. Pick one host; all free tiers below serve a static Astro site with HTTPS and a custom domain.

| Host | Free tier fit | Headers / redirects | 404 page |
|---|---|---|---|
| **Cloudflare** (Workers static assets) | unlimited static requests, 20,000 files, 25 MiB per file | `public/_headers`, `public/_redirects` | `"not_found_handling": "404-page"` |
| **Vercel** | Hobby (free; check Vercel's fair-use terms before running a business on it) | `vercel.json` `headers` / `redirects` (ignores `_headers`) | automatic (`404.html`) |
| **Netlify** | free plan (usage limits change, check before launch) | `public/_headers`, `public/_redirects` | automatic (`404.html`) |
| **GitHub Pages** | public repos | **none** (no headers, no 301s; redirects stay meta refresh) | automatic (`404.html`) |

All of them redirect `/about` → `/about/`, which matches `trailingSlash: 'always'`.

## Cloudflare (CLI)

```sh
npm i -D wrangler && npx wrangler login
```

`wrangler.jsonc`:
```jsonc
{
  "name": "my-site",
  "compatibility_date": "2026-12-01",            // today's date when you set it up
  "assets": { "directory": "./dist", "not_found_handling": "404-page" }
  // "routes": [{ "pattern": "example.com", "custom_domain": true }]   // after the zone is on Cloudflare
}
```
Deploy: `npm run build && npx wrangler deploy` (add `"deploy": "astro build && wrangler deploy"` to package.json). Add `.wrangler/` to `.gitignore`. A custom apex domain needs the domain's DNS on Cloudflare (free plan): add the site, check MX/TXT records were imported, switch nameservers, then add `routes` and deploy again. Push-to-deploy: Workers → Settings → Builds, connect the repo.

## Vercel

Zero config: import the repo, framework "Astro". Moved URLs go in `vercel.json`:
```json
{ "trailingSlash": true, "redirects": [{ "source": "/old-post/", "destination": "/blog/new-post/", "permanent": true }] }
```

## Netlify

Build command `npm run build`, publish directory `dist`. Moved URLs: `public/_redirects` → `/old-post/  /blog/new-post/  301`.

## GitHub Pages

Use the official `withastro/action` workflow (Settings → Pages → Source: GitHub Actions). A project site at `user.github.io/repo/` needs `base: '/repo/'` in `astro.config`; a custom domain needs `public/CNAME`. It serves files only: no custom headers and no server-side 301s (redirects stay `<meta refresh>` pages), so pick another host if URLs are moving.

## Cache headers (`public/_headers`, Cloudflare/Netlify)

```
/_astro/*
  Cache-Control: public, max-age=31536000, immutable
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
```

Only `/_astro/*` is safe to mark `immutable`: Astro puts a content hash in those file names. Files in `public/` keep their names when you replace them, so give them a short `max-age` (or none), or visitors keep the old file for a year.

## After deploy

1. Open the production URL, a post, a missing URL (expect your 404 page with status 404), and `/sitemap-index.xml`.
2. `curl -sI https://example.com/old-url/` for each moved URL → `301` + `location`.
3. Search Console: add the property, submit `/sitemap-index.xml`, run the Rich Results Test on the home page and one post or product.
