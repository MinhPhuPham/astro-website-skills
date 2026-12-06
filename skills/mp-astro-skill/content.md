# Content (Content Layer + Markdown/MDX)

## 1. Collections: `src/content.config.ts`

```ts
import { defineCollection, reference } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';                 // NOT from 'astro:content' (deprecated in 6)

const posts = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/posts' }),  // base is required
  schema: z.object({
    title: z.string().max(70),
    description: z.string().min(50).max(160),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    draft: z.boolean().default(false),
    tags: z.array(z.string()).default([]),
    image: z.string().optional(),              // public/ path, JPEG/PNG 1200×630
    // author: reference('authors'),           // relation → getEntry(post.data.author)
  }),
});
// one JSON file holding many entries:  defineCollection({ loader: file('src/data/projects.json'), schema })
export const collections = { posts };
```

- Entry id = file path without extension (`posts/hello-astro.mdx` → `hello-astro`). URL: `/blog/${post.id}/`.
- Rendering: `const { Content, headings } = await render(post)` (import `render` from `astro:content`).
- Bad frontmatter fails the build. Break one field once to confirm the schema actually rejects it.
- After changing the config: `npx astro sync` (or restart dev) so the types refresh.

## 2. Adding a post

1. Copy `src/content/posts/_template.mdx` → `<id>.mdx`.
2. `title` ≤ 70, `description` 70–160, `image` JPEG, `draft: false`.
3. **Body headings start at `##`.** The post page renders the only `<h1>`.
4. Build and run the checker.

## 3. One published-posts helper

`src/lib/posts.ts`:
```ts
export async function getPublishedPosts() {
  const posts = await getCollection('posts', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());  // order isn't guaranteed
}
```

Every consumer (post routes, listing, tags, RSS, llms.txt) calls this helper. A forked filter is how drafts leak into RSS or the sitemap. In testing, the draft appeared nowhere in `dist/`.

## 4. Markdown / MDX and code highlighting (Astro 7)

Astro 7 renders `.md`/`.mdx` with **Sätteri** by default: GFM (tables, task lists, strikethrough) and SmartyPants are built in, and code blocks use Shiki.

```js
markdown: { shikiConfig: { theme: 'night-owl', wrap: true } }   // or themes: { light, dark }
```

Tested output: `<pre class="astro-code night-owl">`, tables rendered, and a React island inside MDX hydrated.

- Line highlighting, diff or focus: Shiki transformers (`@shikijs/transformers`) via `shikiConfig.transformers`. They only add classes, so write the CSS yourself.
- **Remark/rehype plugins** (remark-gfm, rehype-pretty-code, rehype-slug…) only run on the Unified pipeline: `npm i @astrojs/markdown-remark` + `markdown: { processor: unified({ … }) }` (import `unified` from `@astrojs/markdown-remark`). Port them only if you need them. Heading ids are already generated (github-slugger style).
- Prose styling: `@plugin '@tailwindcss/typography'` in `global.css` + `class="prose dark:prose-invert"` (tested).
- Copy-code button: a small inline `<script>` that adds a button to each `pre.astro-code`. No library needed.

## 5. Migrating from Astro 5

| Astro 5 legacy | Astro 6/7 |
|---|---|
| `src/content/config.ts` | `src/content.config.ts` |
| `type: 'content'` / `'data'` | `loader: glob({ pattern, base })` / `file()` |
| `import { z } from 'astro:content'` | `import { z } from 'astro/zod'` |
| `post.slug` | `post.id` |
| `await post.render()` | `await render(post)` |
| `Astro.glob()` | `getCollection()` / `import.meta.glob` |
| `@astrojs/tailwind` + `tailwind.config.mjs` | `@tailwindcss/vite` + CSS `@import 'tailwindcss'`, `@plugin`, `@custom-variant dark` |
| `markdown.remarkPlugins/rehypePlugins` | Sätteri + `shikiConfig`, or `@astrojs/markdown-remark` `unified()` |
| Node 18/20 | Node ≥ 22 |

Steps: change every call site at once (`grep -rn "\.slug\b\|\.render()\|astro:content'.*\bz\b" src`), then run `npx astro sync && npx astro check && npm run build`. **Diff the sitemap URL list before and after**, because URLs must not change.

## 6. Config-driven page copy (optional pattern)

For a portfolio, keep non-blog copy (hero, projects, skills, experience) in a typed TS object or a `file()` collection, and pass slices to components as props. Reskinning then means editing data, not markup. Give each item a stable `id` so translations can key on it.
