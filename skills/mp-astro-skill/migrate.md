# Migrate an existing site to Astro (from its URL)

For a site the user owns or has the rights to (WordPress, Ghost, Wix, Webflow, Next, Hugo…). Every old URL keeps working, so rankings carry over. A site the user doesn't own is a **design reference only** (§6): never copy its text, images, logos or markup.

The crawl is a script, so the agent never reads raw HTML: a 200-page site costs about 200 tokens of summary. Read files only when the summary points at them.

## 1. Crawl

In a project set up from `templates/` (SKILL.md "New repo"):

```sh
node <skill>/scripts/migrate-crawl.mjs https://old-site.com --dry      # big site: preview counts first
node <skill>/scripts/migrate-crawl.mjs https://old-site.com            # write files
```

| Flag | Use |
|---|---|
| `--blog /posts/` | where the old blog lives (default `/blog/`). Dated pages directly under it become posts. If it isn't `/blog/`, rename `src/pages/blog/` to match so URLs stay the same. |
| `--render always` | JS-only site (React SPA, some Wix/Webflow). `auto` (default) already renders pages that come back as an empty app shell, in headless Chrome. Needs Chrome or `$CHROME_PATH`. |
| `--max 300` | page limit |

It reads `robots.txt` and the sitemap (or follows links when there's none), skips `noindex` pages and blog listings, and writes:

| Output | What |
|---|---|
| `src/pages/<path>/index.md` | one Markdown page per old URL, same path, `layout: MarkdownPage.astro` |
| `src/content/posts/<slug>.md` | dated pages under `--blog` → blog collection, same `/blog/<slug>/` URL |
| `public/<path>` | images the pages use, at their old paths |
| `migration/home*.md` | home page content (`/`, `/vi/`, …): the template owns those routes |
| `migration/inventory.json` | every URL: kind, file, issues |
| `migration/redirects.txt` | URLs that change (`.html` → `/`), in `_redirects` format |
| `migration/design.json` | most-used colors, fonts, font links, CSS custom properties |

The summary lists what to fix. Production URLs in a sitemap are mapped to the crawled origin, so a local or staging copy can be crawled too. Re-running overwrites only files the crawl wrote (`migratedFrom` in frontmatter), never the user's.

## 2. Homes and languages

- Language homes in the summary (`ja, vi`) → add them to `src/i18n.ts` (locales, `localeMeta`, `ui`), or the URL check fails.
- Move the useful parts of `migration/home*.md` into `src/views/Home.astro` (keep one `<h1>`).

## 3. Fix flagged files (cheaply)

Get the flagged list without reading the whole inventory:

```sh
node -e "for (const p of require('./migration/inventory.json').pages) if (p.issues?.length) console.log(p.file + ': ' + p.issues.join('; '))"
```

- **Fewer than ~10 files:** fix them inline. A subagent has a fixed start-up cost (tens of thousands of tokens), so it only pays off in bulk.
- **More, in Claude Code:** hand batches of 20–30 files with their issues to the `astro-website:astro-migration-fixer` agent (runs on Haiku, edits files, replies one line per file). Run batches in parallel for big sites.
- **Other agents:** fix them inline, a few files at a time.

Typical issues: titles over 70 characters with ` | SITE.name`, missing or generated descriptions, "Back to blog"/language-switch links left at the top of a post.

## 4. Keep the look

`migration/design.json` holds the old site's palette and fonts. Put them in `src/styles/global.css`:

```css
@theme {
  --color-brand: #0b5fff;            /* most-used accent from design.json */
  --font-sans: "Inter", system-ui, sans-serif;
}
```

Load fonts from `fontLinks` (or self-host them). For a redesign instead, hand design.json to the project's design skill.

## 5. Verify and ship

```sh
node <skill>/scripts/verify.mjs --urls migration/inventory.json
```

`--urls` fails on any old URL that no longer has a page or redirect. Repeat §3 until it prints `✓`. Then add `migration/redirects.txt` rules to the host (deploy.md), deploy, and in Search Console submit the new sitemap. Keep the old domain pointed at the new site; don't let old URLs 404.

## 6. A site the user doesn't own

Design reference only: `migrate-crawl.mjs <url> --dry --max 5 --out /tmp/ref` and read just `design.json` (colors and font names are fine to borrow as inspiration). Delete the rest. Don't copy its text, images, logos, layout code, or branding, and never build a lookalike of another company's site.
