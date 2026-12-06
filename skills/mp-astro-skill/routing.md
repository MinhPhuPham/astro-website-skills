# Routing

Every file in `src/pages/` is a route, prerendered at build. Files and folders starting with `_` are ignored. The templates use `trailingSlash: 'always'`, so every internal link ends in `/` (`/blog/`, `/blog/my-post/`). Endpoints with an extension (`/rss.xml`) are the exception.

## 1. Route map (templates)

| URL | File |
|---|---|
| `/`, `/vi/` | `pages/index.astro`, `pages/[lang]/index.astro` → `views/Home.astro` |
| `/blog/`, `/blog/2/`, … | `pages/blog/[...page].astro` (paginate) |
| `/blog/<id>/` | `pages/blog/[slug].astro` |
| `/tags/<tag>/` | `pages/tags/[tag].astro` (noindex) |
| `/404.html` | `pages/404.astro` (noindex; hosts serve it automatically) |
| `/rss.xml`, `/robots.txt`, `/llms.txt` | `pages/*.ts` endpoints |
| `/sitemap-index.xml`, `/sitemap-0.xml` | `@astrojs/sitemap` |

`blog/[...page]` and `blog/[slug]` live in the same folder and don't collide (tested): a named param beats a rest param, and `[slug]` only claims post ids. Don't give a post a purely numeric id like `2`, because it would shadow pagination page 2.

## 2. Static page

```astro
---
import Layout from '../layouts/Layout.astro';
---
<Layout title="Uses: hardware and software I work with" description="The laptop, editor, terminal and CLI tools I use every day for web and mobile development.">
  <main class="mx-auto max-w-3xl px-4 py-16">
    <h1 class="text-3xl font-bold">Uses</h1>
  </main>
</Layout>
```

That's all: the sitemap picks it up automatically, and `Seo.astro` derives the canonical from the URL. Add a nav link by hand.

## 3. Dynamic routes, typed

```astro
---
import type { GetStaticPaths, InferGetStaticPropsType } from 'astro';
import { render } from 'astro:content';
import { getPublishedPosts } from '../../lib/posts';

export const getStaticPaths = (async () => {
  const posts = await getPublishedPosts();             // drafts get no page
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
}) satisfies GetStaticPaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;
const { post } = Astro.props;
const { Content, headings } = await render(post);      // headings → table of contents
---
```

- `[x]` = one segment, `[...x]` = any depth (including none). Static beats `[x]`, which beats `[...x]`.
- Params must be strings (`String(n)`; numbers are a build error since Astro 6).
- No `Astro.*` inside `getStaticPaths`. Use `import.meta.env.SITE`.
- Derived routes such as tags: `[...new Set(posts.flatMap(p => p.data.tags))]`, then filter per tag (see `pages/tags/[tag].astro`).

## 4. Pagination

```astro
export const getStaticPaths = (async ({ paginate }) =>
  paginate(await getPublishedPosts(), { pageSize: 10 })) satisfies GetStaticPaths;
const { page } = Astro.props;  // page.data, page.currentPage, page.url.prev / .next
```

Each page is self-canonical (`/blog/2/` → `/blog/2/`) and needs a distinct title (the template appends "— page N"). Link pages with `rel="prev"`/`rel="next"` anchors. Crawlers follow real URLs; a client-side "load more" leaves posts unreachable.

## 5. Redirects

```js
// astro.config.mjs
redirects: { '/old-post/': '/blog/new-post/', '/posts/[slug]/': '/blog/[slug]/' },
```

On a static host Astro emits a `<meta http-equiv="refresh">` page, which is not a real 301. Add the same rule on the host too:
- Netlify / Cloudflare Pages: `public/_redirects` → `/old-post/  /blog/new-post/  301`
- Vercel: `vercel.json` `redirects`

Keep every URL that was ever indexed, and redirect it when it moves.

## 6. Endpoints

```ts
import type { APIRoute } from 'astro';
export const GET: APIRoute = ({ site }) =>
  new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
```

Build URLs with `new URL(path, site)`. Let errors throw, so a broken endpoint fails the build instead of shipping an error page.

## 7. Islands

| Directive | Use for | In HTML? |
|---|---|---|
| none | static UI (prefer `.astro`) | ✅ zero JS |
| `client:visible` / `client:idle` | below the fold, non-critical | ✅ |
| `client:load` | needed immediately (menu, theme toggle) | ✅ |
| `client:only="react"` | browser-only APIs | ❌ invisible to crawlers |

Hydrate the smallest leaf. A React island inside MDX works: `import X from '../../components/X.tsx'` + `<X client:visible />` (tested).

## 8. Checklist

- [ ] One `<h1>`, title, description, canonical per indexable route (the checker covers this)
- [ ] `getStaticPaths` typed, uses `getPublishedPosts()`, string params
- [ ] Internal links end in `/` (or match your `trailingSlash`), no hard-coded host
- [ ] Moved URLs → config `redirects` + host 301; 404 is noindex
