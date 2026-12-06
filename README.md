<p align="center">
  <img src="assets/icon.png" width="104" height="104" alt="Astro Website Skills icon">
</p>

<h1 align="center">Astro Website Skills</h1>

<p align="center">
  <b>Static Astro sites with complete SEO and top Lighthouse scores: built right the first time, checked on every build.<br>Build new, move an existing site over from its URL, or open a shop.</b>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22C55E" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/Astro-7.4-0E1116" alt="Astro 7.4">
  <img src="https://img.shields.io/badge/Node-%E2%89%A522-0E1116" alt="Node 22 or newer">
  <img src="https://img.shields.io/badge/Claude%20Code-plugin-D97757" alt="Claude Code plugin">
  <img src="https://img.shields.io/badge/Agent%20Skills-79%20agents-0E1116" alt="Works with 79 agents">
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#whats-inside">What's inside</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#migrate-an-existing-site">Migrate</a> ·
  <a href="#light-on-your-claude-plan">Light on usage</a> ·
  <a href="#the-seo-checker">SEO checker</a> ·
  <a href="#faq">FAQ</a>
</p>

---

Portfolio, blog, landing page or online store. Ask your agent for an Astro site and you usually get one that builds but quietly gets SEO wrong: relative canonicals, `//` in sitemap URLs, a WebP `og:image` that LinkedIn won't show, hreflang that doesn't link back, drafts leaking into the RSS feed. This skill gives the agent a tested blueprint, one place for every head tag, and a checker that reads the built `dist/` after every change, so those mistakes get caught before they ship.

```text
> Scaffold a new Astro blog with English and Vietnamese pages
> Create an online shoe store with Stripe checkout
> Move my WordPress site at https://my-site.com to Astro and keep every URL
> Audit the SEO of my Astro build
```

## Install

### Claude Code (recommended)

```text
/plugin marketplace add MinhPhuPham/astro-website-skills
/plugin install astro-website@astro-website-skills
```

Restart Claude Code, then ask for anything Astro: the skill loads on its own. Update later with `/plugin update astro-website@astro-website-skills`.

No GitHub SSH key? Use `/plugin marketplace add https://github.com/MinhPhuPham/astro-website-skills.git`.

<details>
<summary><b>Also works with Codex, Cursor, Antigravity, Gemini CLI, GitHub Copilot, Windsurf and 70+ more agents</b></summary>

<br>

#### Any agent: one command

The [skills CLI](https://github.com/vercel-labs/skills) installs into whichever agents you pick (79 supported). It needs Node 22.20 or newer.

```sh
npx skills add MinhPhuPham/astro-website-skills                    # pick agents interactively
npx skills add MinhPhuPham/astro-website-skills -a codex -a cursor  # or name them
npx skills add MinhPhuPham/astro-website-skills -g                  # user-wide instead of this project
```

#### Codex (plugin)

```sh
codex plugin marketplace add MinhPhuPham/astro-website-skills
codex plugin add astro-website@astro-website-skills
```

#### Cursor / Grok Build (plugin)

```sh
git clone https://github.com/MinhPhuPham/astro-website-skills.git ~/.cursor/plugins/local/astro-website
```

Reload the window and check **Customize** in the sidebar. Or skip the plugin and use `npx skills add … -a cursor`.

#### Antigravity

```sh
npx skills add MinhPhuPham/astro-website-skills -a antigravity
```

#### Gemini CLI (extension)

```sh
gemini extensions install https://github.com/MinhPhuPham/astro-website-skills
```

#### Claude.ai and Claude desktop

Zip the `skills/mp-astro-skill` folder and upload it under **Settings → Capabilities → Skills**.

#### Manual copy

The skill is one folder, `skills/mp-astro-skill`. Copy it to the folder your agent reads:

| Agent | Project folder | User-wide folder |
|---|---|---|
| Claude Code | `.claude/skills/` | `~/.claude/skills/` |
| Codex | `.agents/skills/` | `~/.agents/skills/` |
| Cursor | `.agents/skills/` | `~/.cursor/skills/` |
| Antigravity | `.agents/skills/` | `~/.gemini/config/skills/` |
| Gemini CLI | `.agents/skills/` | `~/.gemini/skills/` |
| GitHub Copilot | `.agents/skills/` | `~/.copilot/skills/` |
| OpenCode | `.agents/skills/` | `~/.config/opencode/skills/` |
| Cline, Amp, Warp | `.agents/skills/` | `~/.agents/skills/` |
| Windsurf | `.windsurf/skills/` | `~/.codeium/windsurf/skills/` |
| Kiro CLI | `.kiro/skills/` | `~/.kiro/skills/` |
| Roo Code | `.roo/skills/` | `~/.roo/skills/` |

</details>

## What's inside

| | |
|---|---|
| **Starter templates** | A tested Astro 7 + React islands + Tailwind 4 + MDX site: home, paginated blog, post pages, tags, 404, plus RSS, robots.txt and llms.txt endpoints. Copied into a new project or adapted into an existing one. |
| **One SEO component** | `Seo.astro` is the only place that writes `<title>`, meta, canonical, Open Graph, Twitter, hreflang and a linked JSON-LD `@graph` (`WebSite`, `Person`, `WebPage`, `BlogPosting`, `BreadcrumbList`). |
| **Routing guide** | Static and typed dynamic routes, pagination, redirects (with the host-level 301 you also need), endpoints, and which island directive keeps content visible to crawlers. |
| **Content guide** | Content Layer collections with SEO length limits in the schema, one draft filter so drafts never reach RSS or the sitemap, Markdown/MDX on Astro 7, and an Astro 5 → 7 migration table. |
| **Online store** | An add-on template: shop, product and category pages, Product + Offer structured data, a business as the publisher, a 1200×630 share image cropped from each product photo, and checkout through Stripe Payment Links, Shopify or Snipcart. No server or cart code. |
| **i18n guide** | Locale routing, reciprocal hreflang, per-locale canonicals and descriptions, and a crawlable language switcher. |
| **Site migration** | `migrate-crawl.mjs` turns an existing site (WordPress, Ghost, Wix, Webflow, Next…) into Markdown pages and posts at the same URLs, downloads its images, keeps its colors and fonts, and lists what to fix. Headless Chrome kicks in automatically for JS-only pages. [Details below.](#migrate-an-existing-site) |
| **Deploy guide** | Cloudflare, Vercel, Netlify and GitHub Pages: config, cache headers, real 301s and a post-launch checklist. |
| **SEO checker** | `scripts/check-seo.mjs`: zero dependencies, reads your built `dist/`, exits 1 on issues. [Details below.](#the-seo-checker) |

## How it works

Every task follows the same loop:

1. **Detect.** Node version (≥ 22), Astro major, `astro.config` (`site`, `trailingSlash`, `i18n`) and the host config.
2. **Change.** Copy or adapt the templates. Pages never write head tags themselves: they pass `title` and `description` to the layout, and `Seo.astro` does the rest.
3. **Verify.** Every time, one quiet command:

   ```sh
   node <skill>/scripts/verify.mjs
   # ✓ astro check · ✓ build (71 pages) · ✓ SEO check
   ```
   It runs `astro check`, the build and the SEO checker, prints one line when all is well and only the error lines when not.

Data flows one way: content and `SITE` → page frontmatter → `<Layout>` → `Seo.astro`. One source each for the origin, URL building, head tags, the draft filter and the locale list.

## Migrate an existing site

Point it at a site you own; every URL keeps working, so rankings carry over.

```text
> Move https://my-old-site.com to Astro and keep every URL
```

```text
Crawled 34 URLs from https://my-old-site.com via sitemap
  pages 10 → src/pages/ · posts 20 → src/content/posts/ · home 3 → migration/
  images 20 saved to public/ · design → migration/design.json (12 colors, 5 fonts)
  removed title suffixes "| My Site" (the layout adds SITE.name)
  language homes found: ja, vi → add them to src/i18n.ts
Fix before building: 4 files · title length with " | SITE.name" (max 70) 4 → issues per file in migration/inventory.json
```

- Reads `robots.txt` and the sitemap, or follows links when there's none. Skips `noindex` pages and blog listings.
- Pages keep their paths as Markdown pages; dated blog posts land in the blog collection at the same `/blog/<slug>/` URL; `.html` URLs get 301 rules.
- JS-only pages (React SPAs, some Wix/Webflow) are rendered in your local headless Chrome, inside the script.
- `verify.mjs --urls migration/inventory.json` fails if any old URL lost its page.
- Tested on a real 34-URL multilingual site: 71 pages built, all URLs kept, 0 issues after fixes.

For a site you don't own, it only extracts colors and font names as design inspiration, never text, images or layout.

## Light on your Claude plan

Built to run on a Claude subscription without API keys or paid services, and to spend as little of your usage as possible:

| Where tokens usually go | What this skill does instead |
|---|---|
| Reading build logs | `verify.mjs` prints ~60 characters on success instead of ~5,000 |
| Reading pages during a migration | The crawl is a script: a 200-page site costs a short summary |
| A browser agent snapshotting every page | Headless Chrome runs inside the script, only for JS-only pages |
| Fixing dozens of migrated files in the main chat | A bundled Haiku subagent fixes them in batches (Claude Code) |
| Loading a long manual every time | A short `SKILL.md`; each guide loads only when the task needs it |
| Retyping templates | Copied with `cp` |

No Firecrawl, Playwright download or Anthropic API key needed. Plain Node 22 and, for JS-only sites, the Chrome you already have.

## The SEO checker

Works on any static build, not only sites made with this skill:

```sh
node skills/mp-astro-skill/scripts/check-seo.mjs dist
```

It flags, per page:

- missing, duplicate or badly sized `<title>` and meta description
- canonical that is missing, relative, has `//` or a query string
- `og:image` that is relative or WebP/AVIF/SVG
- anything other than exactly one `<h1>` in the HTML
- invalid JSON-LD
- product pages without complete Product data (name, image, price, currency, availability) or with WebP product images
- an indexable 404
- hreflang that isn't reciprocal
- sitemap problems: `//`, duplicates, an indexable page missing, a noindex page listed
- robots.txt without a `Sitemap:` line
- with `--urls`, any expected URL (e.g. from a migration) that no longer exists

It prints at most 40 issues by default (`--max 0` for all), so a big site's report doesn't flood your context.

Exit code 1 on any issue, so it can gate CI:

```yaml
- run: npm run build
- run: node .agents/skills/mp-astro-skill/scripts/check-seo.mjs dist --max 0
```

## Try it

```text
> Create a new Astro portfolio with a blog, English only
> Create a store for my shoe shop, checkout with Stripe Payment Links
> Add a product: Trail Pro, $149, sizes 41–43, out of stock
> Add Japanese as a third language
> Move /posts/<slug>/ to /blog/<slug>/ without losing rankings
> Migrate this Astro 5 site to Astro 7
> Why is my og:image not showing on LinkedIn?
> Deploy this site to Cloudflare from the CLI
```

## Tested with

Astro 7.4 · @astrojs/mdx 8 · @astrojs/react 7 · @astrojs/sitemap 3.7 · Tailwind 4.3 · Node 22, on 2026-12-07:

| Check | Result |
|---|---|
| New-repo steps, run exactly as written in a fresh folder | ✓ 0 errors, 0 SEO issues |
| Sample shoe store (VND prices, out-of-stock, drafts, a Vietnamese category) | ✓ 0 errors, 0 SEO issues |
| Migration of a real 34-URL multilingual site | ✓ 71 pages, all 33 old URLs kept |
| Lighthouse (home EN/VI, post, shop, product) | **100 · 100 · 100 · 100** (performance, accessibility, best practices, SEO), LCP 0.8–0.9 s, CLS 0 |
| Cloudflare config from deploy.md in `wrangler dev` | ✓ 404 page with status 404, `_headers` applied, `/blog` → `/blog/` |
| Third-party facts (Stripe, Shopify, Snipcart, Google, Vercel, GitHub Pages) | checked against their docs |

The look is plain on purpose: pair it with a design skill, then re-run Lighthouse on your own design.

## FAQ

**Does it work with an existing site?**
Yes. The agent reads your config first and adapts the templates instead of overwriting them. On an existing repo it compares the checker's issue count before and after its change.

**Single language?**
Set `locales = ['en']` in `src/i18n.ts`, delete `src/pages/[lang]/`, and drop the sitemap `i18n` option.

**Does it design the site too?**
No. It owns structure, SEO and speed. Pair it with a design skill such as [taste-skill](https://github.com/Leonxlnx/taste-skill) or [ui-craft](https://github.com/educlopez/ui-craft) for the look; the templates are deliberately plain so a design skill can restyle them.

**Can it take payments?**
Through a hosted checkout: Stripe Payment Links, Shopify or Snipcart. Card data never touches your site. Accounts, live stock and discount codes belong on the commerce platform.

**SSR or PWA?**
Out of scope. The skill is built for static output. It covers opting single routes out of prerendering, but not running a full server app or offline caching.

**Why does the migration crawl use fetch and not a browser agent?**
Most sites are server-rendered, and fetch is instant. For JS-only pages the script opens your local headless Chrome by itself. A browser *agent* would put every page's snapshot into the conversation, several thousand tokens a page, which a subscription can't afford on a whole site.

**Installed with `npx skills add -g` and Claude Code doesn't see it?**
Use the Claude Code plugin above, install per project (drop `-g`), or link it: `ln -s ~/.agents/skills/mp-astro-skill ~/.claude/skills/mp-astro-skill`.

## Repo layout

```text
skills/mp-astro-skill/        the skill, the only copy
  SKILL.md                    entry point: workflow, recipes, Astro 7 gotchas
  routing.md  seo.md  content.md  i18n.md
  commerce.md  migrate.md  deploy.md
  templates/                  the starter site
  templates-store/            shop add-on, copied on top
  scripts/verify.mjs          check + build + SEO, quiet output
  scripts/check-seo.mjs       the dist/ checker
  scripts/migrate-crawl.mjs   existing site → this project
agents/astro-migration-fixer.md   Haiku subagent for bulk fixes (Claude Code)
claude-directory/                 Claude directory edition (Markdown only), built by tools/build-directory.mjs
.claude-plugin/               Claude Code plugin + marketplace
.codex-plugin/                Codex plugin
.agents/plugins/              Codex marketplace
.cursor-plugin/               Cursor / Grok Build plugin
gemini-extension.json         Gemini CLI extension
assets/icon.png               icon for every listing
```

## Contributing

Issues and pull requests are welcome. Every manifest points at the same `skills/` folder, so edit the skill once. When you release, bump `version` in all five manifests: `.claude-plugin/plugin.json`, `.codex-plugin/plugin.json`, `.cursor-plugin/plugin.json`, `gemini-extension.json` and `claude-directory/.claude-plugin/plugin.json`.

The Claude plugin directory accepts only Markdown, text, JSON, YAML and images from publishers that aren't Verified, so it gets its own edition in `claude-directory/`: the same guides, the templates as code blocks in `templates.md`, an SEO check made of shell commands, and no scripts. After changing a guide or a template, run `node tools/build-directory.mjs`; it regenerates the folder and fails if a file the directory would refuse gets in. It is published as its own repo, [astro-website-plugin](https://github.com/MinhPhuPham/astro-website-plugin), which is what the directory listing is submitted from. To release it: copy `claude-directory/` over that repo (keep its `.git` and its `repository` URL in `plugin.json`), commit, tag, and point the submission at the new tag.

## Privacy and network use

The skill sends nothing anywhere on its own: no telemetry, no API keys, no outside services. Only `migrate-crawl.mjs` makes network requests, and only to the site URL you give it (plus the images and stylesheets that site links to), using your local Node and, for JS-only pages, your local Chrome. Everything it downloads stays in your project folder.

## License

[MIT](LICENSE) © Minh Phu Pham
