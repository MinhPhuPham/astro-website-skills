# Templates: online store

Written on top of the base site (templates.md) for a shop; see commerce.md. Also create the empty folder `src/content/products/images/` for product photos.

## `src/components/ProductCard.astro`

```astro
---
import { Image } from 'astro:assets';
import { productPath, formatPrice, type Product } from '../lib/products';

interface Props { product: Product; priority?: boolean } // priority: the first card above the fold (LCP)
const { product, priority = false } = Astro.props;
const { name, images, price, currency, inStock } = product.data;
---
<li>
  <a href={productPath(product.id)} class="group block">
    <Image
      src={images[0]}
      alt={name}
      widths={[320, 640]}
      sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
      loading={priority ? 'eager' : 'lazy'}
      fetchpriority={priority ? 'high' : 'auto'}
      class="aspect-square w-full rounded-lg object-cover"
    />
    <h2 class="mt-3 font-medium group-hover:underline">{name}</h2>
    <p>{formatPrice(price, currency)}{!inStock && <span class="ml-2 text-sm text-neutral-500">Out of stock</span>}</p>
  </a>
</li>
```

## `src/content/products/_template.md`

```md
---
name: "Product name, 70 characters max"
description: "One or two sentences, 50–160 characters, shown in search results, social cards and product cards."
price: 120
currency: USD
images:                     # files next to this one; first = main image (JPEG/PNG, ≥ 1200 px wide)
  - ./images/product-1.jpg
  - ./images/product-2.jpg
category: running
brand: Your Brand
sku: YB-001
# gtin: "0012345678905"     # barcode, only if the product has one
sizes: [40, 41, 42, 43, 44]
inStock: true
checkoutUrl: https://buy.stripe.com/your-payment-link
draft: true
---

Long description: materials, fit, care. The page renders the name as the only `<h1>`, so start headings at `##`.
```

## `src/content.config.ts`

```ts
// Store version of templates/src/content.config.ts: the same `posts` collection plus `products`.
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

const products = defineCollection({
  // one Markdown file per product; the body is the long description
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/products' }),
  schema: ({ image }) => z.object({
    name: z.string().max(70),
    description: z.string().min(50).max(160),        // meta description + product cards
    price: z.number().positive(),                    // must equal the checkout price
    currency: z.string().regex(/^[A-Z]{3}$/).default('USD'),
    images: z.array(image()).min(1),                 // relative to the .md file, e.g. ./images/x.jpg; first = main
    category: z.string(),
    brand: z.string().optional(),
    sku: z.string().optional(),
    gtin: z.string().regex(/^\d{8,14}$/).optional(), // barcode (UPC/EAN), if the product has one
    sizes: z.array(z.coerce.string()).default([]),   // shown on the page; picked at checkout
    inStock: z.boolean().default(true),
    checkoutUrl: z.url({ protocol: /^https$/ }),        // hosted checkout (Stripe Payment Link, Shopify…)
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts, products };
```

## `src/lib/products.ts`

```ts
import { getCollection, type CollectionEntry } from 'astro:content';
import { getImage } from 'astro:assets';

export type Product = CollectionEntry<'products'>;

/** The ONE place that decides which products are for sale. Use it in every shop page. */
export async function getProducts() {
  const products = await getCollection('products', ({ data }) => !data.draft);
  return products.sort((a, b) => a.data.name.localeCompare(b.data.name)); // order isn't guaranteed
}

export const productPath = (id: string) => `/shop/${id}/`;

/** "Chạy bộ" → "chay-bo". URL-safe and stable. */
export const categorySlug = (category: string) =>
  category.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const categoryPath = (category: string) => `/shop/category/${categorySlug(category)}/`;

export const categoriesOf = (products: Product[]) => [...new Set(products.map((p) => p.data.category))].sort();

export const formatPrice = (amount: number, currency: string, locale = 'en') =>
  new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);

/** JPEG copies, because social scrapers and Google Shopping want JPEG/PNG, not WebP.
 *  og: the first image cropped to 1200×630 for link previews. images: every image, full shape, for Product JSON-LD. */
export async function shareImages(product: Product) {
  const [first] = product.data.images;
  const og = await getImage({ src: first, format: 'jpg', width: 1200, height: 630, fit: 'cover' });
  const images = await Promise.all(product.data.images.map(async (src) => (await getImage({ src, format: 'jpg', width: 1200 })).src));
  return { og: og.src, images };
}
```

## `src/pages/shop/[...page].astro`

```astro
---
// /shop/, /shop/2/, … — every product reachable by a real link, each page self-canonical.
import type { GetStaticPaths } from 'astro';
import Layout from '../../layouts/Layout.astro';
import ProductCard from '../../components/ProductCard.astro';
import { getProducts, categoriesOf, categoryPath } from '../../lib/products';
import { SITE } from '../../site';

export const getStaticPaths = (async ({ paginate }) => {
  const products = await getProducts();
  return paginate(products, { pageSize: 24, props: { categories: categoriesOf(products) } });
}) satisfies GetStaticPaths;

const { page, categories } = Astro.props;
const suffix = page.currentPage > 1 ? ` — page ${page.currentPage}` : '';
---
<Layout
  title={`Shop all products${suffix}`}
  description={`Browse ${page.total} products from ${SITE.name}${suffix}. Compare prices, sizes and stock, then check out securely in one click.`}
  breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop/' }]}
>
  <main class="mx-auto max-w-6xl px-4 py-16">
    <h1 class="text-3xl font-bold">Shop{suffix}</h1>
    <nav aria-label="Categories" class="mt-4 flex flex-wrap gap-4">
      {categories.map((c) => <a href={categoryPath(c)} class="capitalize">{c}</a>)}
    </nav>
    <ul class="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
      {page.data.map((product, i) => <ProductCard product={product} priority={i === 0} />)}
    </ul>
    <nav aria-label="Pagination" class="mt-8 flex gap-4">
      {page.url.prev && <a href={page.url.prev} rel="prev">Previous</a>}
      {page.url.next && <a href={page.url.next} rel="next">Next</a>}
    </nav>
  </main>
</Layout>
```

## `src/pages/shop/[slug].astro`

```astro
---
// /shop/<id>/ — one product. Price, stock and images here must match the checkout.
import type { GetStaticPaths, InferGetStaticPropsType } from 'astro';
import { Image } from 'astro:assets';
import { render } from 'astro:content';
import Layout from '../../layouts/Layout.astro';
import { getProducts, categoryPath, formatPrice, shareImages } from '../../lib/products';

export const getStaticPaths = (async () => {
  const products = await getProducts(); // drafts get no page at all
  return products.map((product) => ({ params: { slug: product.id }, props: { product } }));
}) satisfies GetStaticPaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;
const { product } = Astro.props;
const { Content } = await render(product);
const { name, description, price, currency, images, category, brand, sku, gtin, sizes, inStock, checkoutUrl } = product.data;
const shared = await shareImages(product);
---
<Layout
  title={name}
  description={description}
  image={shared.og}
  type="product"
  product={{ name, images: shared.images, price, currency, inStock, brand, sku, gtin }}
  breadcrumbs={[
    { name: 'Home', path: '/' },
    { name: 'Shop', path: '/shop/' },
    { name: category, path: categoryPath(category) },
    { name, path: Astro.url.pathname },
  ]}
>
  <main class="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-2">
    <div class="grid gap-4">
      {images.map((src, i) => (
        <Image
          src={src}
          alt={i === 0 ? name : `${name}, view ${i + 1}`}
          widths={[480, 960]}
          sizes="(min-width: 768px) 50vw, 100vw"
          loading={i === 0 ? 'eager' : 'lazy'}
          fetchpriority={i === 0 ? 'high' : 'auto'}
          class="w-full rounded-lg"
        />
      ))}
    </div>
    <div>
      <a href={categoryPath(category)} class="text-sm capitalize">{category}</a>
      <h1 class="mt-2 text-3xl font-bold">{name}</h1>
      <p class="mt-4 text-2xl">{formatPrice(price, currency)}</p>
      {sizes.length > 0 && <p class="mt-4">Sizes {sizes.join(', ')}. Choose yours at checkout.</p>}
      {inStock
        ? <a href={checkoutUrl} class="mt-6 inline-block rounded-lg bg-neutral-900 px-6 py-3 text-white dark:bg-white dark:text-neutral-900">Buy now</a>
        : <p class="mt-6 font-medium">Out of stock</p>}
      <div class="prose mt-8 dark:prose-invert"><Content /></div>
    </div>
  </main>
</Layout>
```

## `src/pages/shop/category/[category].astro`

```astro
---
// /shop/category/<slug>/ — indexable landing pages ("running shoes"), unlike blog tags.
import type { GetStaticPaths } from 'astro';
import Layout from '../../../layouts/Layout.astro';
import ProductCard from '../../../components/ProductCard.astro';
import { getProducts, categoriesOf, categorySlug } from '../../../lib/products';
import { SITE } from '../../../site';

export const getStaticPaths = (async () => {
  const products = await getProducts();
  return categoriesOf(products).map((category) => ({
    params: { category: categorySlug(category) },
    props: { category, products: products.filter((p) => p.data.category === category) },
  }));
}) satisfies GetStaticPaths;

const { category, products } = Astro.props;
const label = category.charAt(0).toUpperCase() + category.slice(1);
---
<Layout
  title={`${label} collection`}
  description={`Browse ${products.length} ${category} products from ${SITE.name}. Compare prices, sizes and stock, then check out securely in one click.`}
  breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop/' }, { name: label, path: Astro.url.pathname }]}
>
  <main class="mx-auto max-w-6xl px-4 py-16">
    <h1 class="text-3xl font-bold">{label}</h1>
    <ul class="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
      {products.map((product, i) => <ProductCard product={product} priority={i === 0} />)}
    </ul>
  </main>
</Layout>
```
