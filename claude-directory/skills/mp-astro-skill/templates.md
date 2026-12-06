# Templates: base site

Write each file below into the project at the path in its heading, exactly as shown (create folders as needed). `astro.config.mjs` and `src/pages/index.astro` replace the ones `npm create astro` made. Write only the files the task needs when adding to an existing site.

## `astro.config.mjs`

```js
// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { locales, defaultLocale } from './src/i18n';

export default defineConfig({
  site: 'https://example.com', // ★ production origin — every absolute URL derives from this
  output: 'static',
  trailingSlash: 'always',     // static hosts serve /foo/ → keep canonicals, links and sitemap identical
  prefetch: true,
  i18n: {
    defaultLocale,
    locales: [...locales],
    routing: { prefixDefaultLocale: false }, // en at /, others at /vi/ …
  },
  integrations: [
    mdx(),
    react(),
    sitemap({
      // keep noindex routes out (404 is excluded automatically)
      filter: (page) => !/\/tags\//.test(page),
      i18n: { defaultLocale, locales: Object.fromEntries(locales.map((l) => [l, l])) },
    }),
  ],
  markdown: {
    // Sätteri (Astro 7 default) already does GFM + Shiki — no remark/rehype plugins needed.
    shikiConfig: { theme: 'night-owl', wrap: true },
  },
  vite: { plugins: [tailwindcss()] },
});
```

## `src/components/Seo.astro`

```astro
---
// The ONLY component that emits <title>, meta, canonical, OG, hreflang and JSON-LD.
import { getAbsoluteLocaleUrl } from 'astro:i18n';
import { SITE, absUrl } from '../site';
import { defaultLocale, localeMeta, type Locale } from '../i18n';

export interface ProductMeta {
  name: string;
  images: string[];            // JPEG/PNG paths or URLs, first = main image
  price: number;
  currency: string;            // ISO 4217: 'USD', 'EUR', 'VND'
  inStock: boolean;
  brand?: string;
  sku?: string;
  gtin?: string;
}

export interface Props {
  title?: string;              // omit on home → SITE.title
  description?: string;        // 70–160 chars
  image?: string;              // path or absolute; 1200×630 JPEG/PNG
  type?: 'website' | 'article' | 'product';
  publishedTime?: Date;
  modifiedTime?: Date;
  tags?: string[];
  /** Required with type="product" → Product + Offer JSON-LD and og price tags. */
  product?: ProductMeta;
  noindex?: boolean;
  lang?: Locale;
  /** Unprefixed path + locales that really have this page → reciprocal hreflang. */
  translations?: { path: string; locales: readonly Locale[] };
  breadcrumbs?: { name: string; path: string }[];
}

const {
  title, description = SITE.description, image = SITE.ogImage, type = 'website',
  publishedTime, modifiedTime, tags = [], product, noindex = false, lang = defaultLocale,
  translations, breadcrumbs,
} = Astro.props;

if (type === 'product' && !product) throw new Error(`${Astro.url.pathname}: type="product" needs the product prop`);

const fullTitle = title ? `${title} | ${SITE.name}` : SITE.title;
const canonical = absUrl(Astro.url.pathname);
const ogImage = absUrl(image);
const home = absUrl('/');
const meta = localeMeta[lang];
const alternates = translations
  ? translations.locales.map((l) => ({ hreflang: localeMeta[l].htmlLang, href: getAbsoluteLocaleUrl(l, translations.path) }))
  : [];

const ownerId = `${home}#${SITE.owner}`;
const owner = SITE.owner === 'organization'
  ? { '@type': 'Organization', '@id': ownerId, name: SITE.name, url: home, logo: absUrl(SITE.organization.logo), sameAs: SITE.organization.sameAs }
  : { '@type': 'Person', '@id': ownerId, name: SITE.author.name, url: home, jobTitle: SITE.author.jobTitle, image: absUrl(SITE.author.image), sameAs: SITE.author.sameAs };
const price = product?.price.toFixed(2);

const graph = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': `${home}#website`, url: home, name: SITE.name, publisher: { '@id': ownerId }, inLanguage: meta.htmlLang },
    owner,
    { '@type': 'WebPage', '@id': `${canonical}#webpage`, url: canonical, name: fullTitle, description, isPartOf: { '@id': `${home}#website` }, inLanguage: meta.htmlLang },
    ...(type === 'article' ? [{
      '@type': 'BlogPosting', '@id': `${canonical}#article`, headline: title, description, image: ogImage,
      datePublished: publishedTime?.toISOString(), dateModified: (modifiedTime ?? publishedTime)?.toISOString(),
      author: { '@id': ownerId }, publisher: { '@id': ownerId },
      mainEntityOfPage: { '@id': `${canonical}#webpage` }, keywords: tags, inLanguage: meta.htmlLang,
    }] : []),
    ...(type === 'product' && product ? [{
      '@type': 'Product', '@id': `${canonical}#product`, name: product.name, description,
      image: product.images.map((i) => absUrl(i)), sku: product.sku, gtin: product.gtin,
      brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
      mainEntityOfPage: { '@id': `${canonical}#webpage` },
      offers: {
        '@type': 'Offer', url: canonical, price, priceCurrency: product.currency,
        availability: `https://schema.org/${product.inStock ? 'InStock' : 'OutOfStock'}`,
        itemCondition: 'https://schema.org/NewCondition', seller: { '@id': ownerId },
      },
    }] : []),
    ...(breadcrumbs ? [{
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: b.name, item: absUrl(b.path) })),
    }] : []),
  ],
};
---
<title>{fullTitle}</title>
<meta name="description" content={description} />
{noindex
  ? <meta name="robots" content="noindex, follow" />
  : <>
      <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />
      <link rel="canonical" href={canonical} />
    </>}

{alternates.map((a) => <link rel="alternate" hreflang={a.hreflang} href={a.href} />)}
{alternates.length > 0 && translations && (
  <link rel="alternate" hreflang="x-default" href={getAbsoluteLocaleUrl(defaultLocale, translations.path)} />
)}

<meta property="og:type" content={type} />
<meta property="og:site_name" content={SITE.name} />
<meta property="og:title" content={fullTitle} />
<meta property="og:description" content={description} />
<meta property="og:url" content={canonical} />
<meta property="og:image" content={ogImage} />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:locale" content={meta.ogLocale} />
{type === 'article' && publishedTime && <meta property="article:published_time" content={publishedTime.toISOString()} />}
{type === 'article' && modifiedTime && <meta property="article:modified_time" content={modifiedTime.toISOString()} />}
{type === 'article' && tags.map((tag) => <meta property="article:tag" content={tag} />)}
{product && <>
  <meta property="product:price:amount" content={price} />
  <meta property="product:price:currency" content={product.currency} />
  <meta property="product:availability" content={product.inStock ? 'in stock' : 'out of stock'} />
</>}

<meta name="twitter:card" content="summary_large_image" />
{SITE.twitter && <meta name="twitter:site" content={SITE.twitter} />}

<link rel="alternate" type="application/rss+xml" title={SITE.name} href="/rss.xml" />
<link rel="sitemap" href="/sitemap-index.xml" />

<script type="application/ld+json" set:html={JSON.stringify(graph)} />
```

## `src/content/posts/_template.mdx`

````mdx
---
title: "Post title, 30–65 characters, main topic first"
description: "One or two sentences, 70–160 characters, that say what the reader gets from this post."
date: 2026-01-01
tags: ["astro"]
draft: true
# updated: 2026-02-01
# image: /images/posts/slug.jpg   # 1200×630 JPEG/PNG in public/
---

Intro paragraph. The page layout renders the title as the only `<h1>`, so start body headings at `##`.

## First section

```ts
const hello = 'world';
```
````

## `src/content.config.ts`

```ts
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  // "_" files (templates, partials) are skipped
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string().max(70),
    description: z.string().min(50).max(160), // meta description, RSS, cards
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    draft: z.boolean().default(false),
    tags: z.array(z.string()).default([]),
    image: z.string().optional(), // /images/x.jpg in public/, 1200×630 JPEG/PNG → og:image
  }),
});

export const collections = { posts };
```

## `src/i18n.ts`

```ts
// Single source of truth for languages. Single-language site: keep only 'en'.
export const locales = ['en', 'vi'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

export const localeMeta = {
  en: { label: 'English', htmlLang: 'en', ogLocale: 'en_US' },
  vi: { label: 'Tiếng Việt', htmlLang: 'vi', ogLocale: 'vi_VN' },
} as const satisfies Record<Locale, { label: string; htmlLang: string; ogLocale: string }>;

// UI strings. `en` defines the keys; every other locale must have all of them (compile error otherwise).
const en = {
  'home.title': 'Home',
  'home.description': 'Notes and projects on web and mobile engineering, written for people who ship.',
  'home.h1': 'Hi, I build for the web and mobile',
  'nav.blog': 'Blog',
} as const;
type Keys = keyof typeof en;

export const ui: Record<Locale, Record<Keys, string>> = {
  en,
  vi: {
    'home.title': 'Trang chủ',
    'home.description': 'Ghi chú và dự án về kỹ thuật web và di động, viết cho những người làm sản phẩm.',
    'home.h1': 'Xin chào, tôi xây dựng web và ứng dụng di động',
    'nav.blog': 'Blog',
  },
};

export const t = (lang: Locale) => (key: Keys) => ui[lang][key];

export const isLocale = (v: unknown): v is Locale => (locales as readonly string[]).includes(v as string);
```

## `src/layouts/Layout.astro`

```astro
---
import Seo, { type Props as SeoProps } from '../components/Seo.astro';
import { defaultLocale, localeMeta } from '../i18n';
import '../styles/global.css';

type Props = SeoProps;
const props = Astro.props;
const lang = props.lang ?? defaultLocale;
---
<!doctype html>
<html lang={localeMeta[lang].htmlLang}>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <Seo {...props} />
    <!-- dark mode without flash: runs before paint -->
    <script is:inline>
      try {
        const s = localStorage.getItem('theme');
        if (s === 'dark' || (!s && matchMedia('(prefers-color-scheme: dark)').matches))
          document.documentElement.classList.add('dark');
      } catch {}
    </script>
  </head>
  <body class="bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100">
    <slot />
  </body>
</html>
```

## `src/layouts/MarkdownPage.astro`

```astro
---
// Layout for Markdown pages in src/pages (`layout:` frontmatter). Migrated pages use it, so every old URL keeps its path.
import Layout from './Layout.astro';

const { frontmatter } = Astro.props;
const { title, description, heading, image, date, updated, noindex } = frontmatter;
---
<Layout
  title={title}
  description={description}
  image={image}
  type={date ? 'article' : 'website'}
  publishedTime={date ? new Date(date) : undefined}
  modifiedTime={updated ? new Date(updated) : undefined}
  noindex={noindex}
>
  <main class="mx-auto max-w-3xl px-4 py-16">
    <article class="prose dark:prose-invert">
      <h1>{heading ?? title}</h1>
      <slot />
    </article>
  </main>
</Layout>
```

## `src/lib/posts.ts`

```ts
import { getCollection } from 'astro:content';

/** The ONE place that decides what is published. Use it in pages, tags, RSS, llms.txt. */
export async function getPublishedPosts() {
  const posts = await getCollection('posts', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export const postPath = (id: string) => `/blog/${id}/`;
```

## `src/pages/404.astro`

```astro
---
import Layout from '../layouts/Layout.astro';
---
<Layout title="Page not found" description="The page you are looking for does not exist or has moved." noindex>
  <main class="mx-auto max-w-3xl px-4 py-16">
    <h1 class="text-3xl font-bold">Page not found</h1>
    <a href="/">Go home</a>
  </main>
</Layout>
```

## `src/pages/[lang]/index.astro`

```astro
---
// /vi/ (and every other non-default locale). Add more localized pages as [lang]/<page>.astro.
import type { GetStaticPaths } from 'astro';
import Home from '../../views/Home.astro';
import { locales, defaultLocale, type Locale } from '../../i18n';

export const getStaticPaths = (() =>
  locales.filter((l) => l !== defaultLocale).map((lang) => ({ params: { lang } }))) satisfies GetStaticPaths;

const lang = Astro.params.lang as Locale;
---
<Home lang={lang} />
```

## `src/pages/blog/[...page].astro`

```astro
---
// /blog/, /blog/2/, … — real crawlable URLs, each self-canonical.
import type { GetStaticPaths } from 'astro';
import Layout from '../../layouts/Layout.astro';
import { getPublishedPosts, postPath } from '../../lib/posts';

export const getStaticPaths = (async ({ paginate }) =>
  paginate(await getPublishedPosts(), { pageSize: 10 })) satisfies GetStaticPaths;

const { page } = Astro.props;
const suffix = page.currentPage > 1 ? ` — page ${page.currentPage}` : '';
---
<Layout
  title={`Blog: web & mobile engineering articles${suffix}`}
  description={`Articles on web and mobile engineering: tutorials, deep dives and lessons from real projects${suffix}.`}
>
  <main class="mx-auto max-w-3xl px-4 py-16">
    <h1 class="text-3xl font-bold">Blog{suffix}</h1>
    <ul>
      {page.data.map((post) => (
        <li><a href={postPath(post.id)}>{post.data.title}</a></li>
      ))}
    </ul>
    <nav aria-label="Pagination">
      {page.url.prev && <a href={page.url.prev} rel="prev">Newer</a>}
      {page.url.next && <a href={page.url.next} rel="next">Older</a>}
    </nav>
  </main>
</Layout>
```

## `src/pages/blog/[slug].astro`

```astro
---
import type { GetStaticPaths, InferGetStaticPropsType } from 'astro';
import { render } from 'astro:content';
import Layout from '../../layouts/Layout.astro';
import { getPublishedPosts } from '../../lib/posts';

export const getStaticPaths = (async () => {
  const posts = await getPublishedPosts(); // drafts get no page at all
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
}) satisfies GetStaticPaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;
const { post } = Astro.props;
const { Content } = await render(post);
const { title, description, date, updated, tags, image } = post.data;
---
<Layout
  title={title}
  description={description}
  image={image}
  type="article"
  publishedTime={date}
  modifiedTime={updated}
  tags={tags}
  breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Blog', path: '/blog/' }, { name: title, path: Astro.url.pathname }]}
>
  <main class="mx-auto max-w-3xl px-4 py-16">
    <article class="prose dark:prose-invert">
      <h1>{title}</h1>
      <time datetime={date.toISOString()}>{date.toLocaleDateString('en', { dateStyle: 'medium' })}</time>
      <Content />  <!-- body headings start at ## -->
    </article>
  </main>
</Layout>
```

## `src/pages/index.astro`

```astro
---
import Home from '../views/Home.astro';
---
<Home lang="en" />
```

## `src/pages/llms.txt.ts`

```ts
// Optional: plain-Markdown site map for LLM tools (https://llmstxt.org).
import type { APIRoute } from 'astro';
import { getPublishedPosts, postPath } from '../lib/posts';
import { SITE } from '../site';

export const GET: APIRoute = async ({ site }) => {
  const posts = await getPublishedPosts();
  const url = (p: string) => new URL(p, site).href;
  const body = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    '## Posts',
    ...posts.map((p) => `- [${p.data.title}](${url(postPath(p.id))}): ${p.data.description}`),
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
```

## `src/pages/robots.txt.ts`

```ts
// Single source for robots.txt — do NOT also keep public/robots.txt.
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) =>
  new Response(
    [
      'User-agent: *',
      'Allow: /',
      // 'Content-Signal: ai-train=no, search=yes, ai-input=yes',  // optional AI-usage preference
      '',
      `Sitemap: ${new URL('sitemap-index.xml', site)}`,
      '',
    ].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
```

## `src/pages/rss.xml.ts`

```ts
import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getPublishedPosts, postPath } from '../lib/posts';
import { SITE } from '../site';

export async function GET(context: APIContext) {
  const posts = await getPublishedPosts();
  return rss({
    title: SITE.name,
    description: SITE.description,
    site: context.site!,
    items: posts.map((p) => ({
      title: p.data.title,
      description: p.data.description,
      pubDate: p.data.date,
      link: postPath(p.id),
      categories: p.data.tags,
    })),
  });
}
```

## `src/pages/tags/[tag].astro`

```astro
---
// Tag listings are thin/duplicate content → noindex (and filtered out of the sitemap in astro.config).
import type { GetStaticPaths } from 'astro';
import Layout from '../../layouts/Layout.astro';
import { getPublishedPosts, postPath } from '../../lib/posts';

export const getStaticPaths = (async () => {
  const posts = await getPublishedPosts();
  const tags = [...new Set(posts.flatMap((p) => p.data.tags))];
  return tags.map((tag) => ({ params: { tag }, props: { tag, posts: posts.filter((p) => p.data.tags.includes(tag)) } }));
}) satisfies GetStaticPaths;

const { tag, posts } = Astro.props;
---
<Layout title={`Posts tagged “${tag}”`} description={`All articles tagged ${tag}.`} noindex>
  <main class="mx-auto max-w-3xl px-4 py-16">
    <h1 class="text-3xl font-bold">#{tag}</h1>
    <ul>{posts.map((p) => <li><a href={postPath(p.id)}>{p.data.title}</a></li>)}</ul>
  </main>
</Layout>
```

## `src/site.ts`

```ts
// Site identity. The origin itself lives ONLY in astro.config `site`.
type Owner = 'person' | 'organization';

export const SITE = {
  name: 'Example',
  title: 'Example — Web & Mobile Engineer', // used as-is on the home page (30–65 chars)
  description: 'Portfolio and technical blog about web and mobile engineering, with tutorials and notes.',
  ogImage: '/og-default.jpg', // put a 1200×630 JPEG in public/
  twitter: '',                // '@handle' or '' to omit twitter:site
  /** Who runs the site → JSON-LD publisher. 'person': portfolio, blog. 'organization': store, company. */
  owner: 'person' as Owner,
  author: {                   // used when owner is 'person'
    name: 'Your Name',
    jobTitle: 'Web & Mobile Software Engineer',
    image: '/avatar.jpg',
    sameAs: ['https://github.com/you', 'https://www.linkedin.com/in/you'],
  },
  organization: {             // used when owner is 'organization'; its name is SITE.name
    logo: '/logo.png',        // square PNG/JPEG in public/, at least 112×112
    sameAs: [] as string[],   // social profiles
  },
} as const;

/** Absolute URL from a path. Never build URLs with string concatenation (`${site}${path}` → `//`). */
export const absUrl = (path = '/') => new URL(path, import.meta.env.SITE).href;
```

## `src/styles/global.css`

```css
@import 'tailwindcss';
@plugin '@tailwindcss/typography';

/* class-based dark mode (toggled by the inline script in Layout.astro) */
@custom-variant dark (&:where(.dark, .dark *));
```

## `src/views/Home.astro`

```astro
---
// Page body shared by every locale route (pages/index.astro, pages/[lang]/index.astro).
import Layout from '../layouts/Layout.astro';
import { locales, t, type Locale } from '../i18n';
import { getRelativeLocaleUrl } from 'astro:i18n';

interface Props { lang: Locale }
const { lang } = Astro.props;
const tr = t(lang);
const isDefault = lang === 'en';
---
<Layout
  lang={lang}
  title={isDefault ? undefined : tr('home.title')}
  description={tr('home.description')}
  translations={{ path: '', locales }}
>
  <main class="mx-auto max-w-3xl px-4 py-16">
    <h1 class="text-4xl font-bold">{tr('home.h1')}</h1>
    <nav aria-label="Language" class="mt-4 flex gap-2">
      {locales.map((l) => (
        <a href={getRelativeLocaleUrl(l, '')} hreflang={l} lang={l} aria-current={l === lang ? 'page' : undefined}
           class="inline-flex min-h-11 min-w-11 items-center justify-center px-2">{l.toUpperCase()}</a>
      ))}
    </nav>
    <a href="/blog/">{tr('nav.blog')}</a>
  </main>
</Layout>
```
