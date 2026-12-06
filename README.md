# Astro Website Skills

A Claude skill for building **static Astro 7 websites that score well on Lighthouse and ship complete SEO**: canonical URLs, Open Graph, JSON-LD, sitemap, robots.txt, RSS, `llms.txt` and hreflang, all set up correctly the first time and checked on every build.

Works with Claude Code, Claude.ai / Claude desktop, and any agent that reads `SKILL.md` skills (Cursor, Codex, Gemini CLI, OpenCode…).

```
> Scaffold a new Astro blog with English and Vietnamese pages
> Add a /uses page
> Audit the SEO of my Astro build
```

## What's inside

| | |
|---|---|
| **Starter templates** | A tested Astro 7 + React islands + Tailwind 4 + MDX site: home, paginated blog, post pages, tags, 404, RSS, robots.txt and llms.txt endpoints. Copy them into a new project or adapt them into an existing one. |
| **One SEO component** | `Seo.astro` is the only place that writes `<title>`, meta, canonical, Open Graph, Twitter, hreflang and a linked JSON-LD `@graph` (`WebSite`, `Person`, `WebPage`, `BlogPosting`, `BreadcrumbList`). |
| **Routing guide** | Static and typed dynamic routes, pagination, redirects (with the host-level 301 you also need), endpoints, and which island directive keeps content visible to crawlers. |
| **Content guide** | Content Layer collections with SEO length limits in the schema, one draft filter so drafts never leak into RSS or the sitemap, Markdown/MDX on Astro 7, and an Astro 5 → 7 migration table. |
| **i18n guide** | Locale routing, reciprocal hreflang, per-locale canonicals and descriptions, and a crawlable language switcher. |
| **SEO checker** | `scripts/check-seo.mjs`, zero dependencies. It reads your built `dist/` and flags every page with a missing or duplicate title, a description that's too short or too long, a bad canonical, a WebP `og:image`, the wrong number of `<h1>`, invalid JSON-LD, broken hreflang, an indexable 404, or sitemap and robots.txt problems. Exit code 1 on issues, so it fits in CI. |

Verified on Astro 7.4, @astrojs/mdx 8, @astrojs/react 7, @astrojs/sitemap 3.7, Tailwind 4.3 and Node 22: the templates build with 0 `astro check` errors and 0 checker issues.

## Install

### Claude Code (plugin)

```
/plugin marketplace add MinhPhuPham/astro-website-skills
/plugin install astro-website@astro-website-skills
```

No GitHub SSH key? Use `/plugin marketplace add https://github.com/MinhPhuPham/astro-website-skills.git` instead. Update later with `/plugin update astro-website@astro-website-skills`.

### Any agent (skills CLI)

```sh
npx skills add MinhPhuPham/astro-website-skills
```

### Manual

```sh
git clone https://github.com/MinhPhuPham/astro-website-skills.git
cp -R astro-website-skills/skills/mp-astro-skill ~/.claude/skills/
```

For a single project, copy it into `<project>/.claude/skills/` instead.

### Claude.ai and Claude desktop

Zip the `skills/mp-astro-skill` folder and upload it under **Settings → Capabilities → Skills**.

## How it works

Every task follows the same three steps:

1. **Detect.** Claude checks Node (≥ 22), the Astro version, `astro.config` (`site`, `trailingSlash`, `i18n`) and your host config.
2. **Change.** It copies or adapts the templates. Pages never write head tags themselves; they pass `title` and `description` to the layout, and `Seo.astro` does the rest.
3. **Verify.** Every time:

   ```sh
   npx astro check && npm run build && node <skill>/scripts/check-seo.mjs dist
   ```

You can run the checker on any static site build, not only ones made with this skill:

```sh
node skills/mp-astro-skill/scripts/check-seo.mjs dist
```

## Try it

```
> Create a new Astro portfolio with a blog, in English only
> Add Japanese as a third language
> Move /posts/<slug>/ to /blog/<slug>/ without losing rankings
> Migrate this Astro 5 site to Astro 7
> Why is my og:image not showing on LinkedIn?
```

## Not for

PWA/offline apps and server-rendered (SSR) apps. The skill is built for static output; it covers opting single routes out of prerendering, but not running a full server app.

## Repo layout

```
.claude-plugin/          plugin + marketplace manifests (Claude Code)
skills/mp-astro-skill/
  SKILL.md               entry point: workflow, recipes, Astro 7 gotchas
  routing.md  seo.md  content.md  i18n.md
  templates/             the starter site
  scripts/check-seo.mjs  the dist/ checker
```

## License

[MIT](LICENSE)
