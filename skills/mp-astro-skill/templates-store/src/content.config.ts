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
