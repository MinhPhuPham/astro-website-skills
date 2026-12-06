# Online store (shop)

A static catalog with hosted checkout: product pages are plain HTML (fast, fully indexable), and payment, tax and shipping happen on the payment provider's page. No server, no cart code, no card data on your site.

**This skill owns structure, SEO and speed. The look comes from the project's design skill** (e.g. design-taste-frontend, ui-craft). Restyle the template markup freely; keep the data flow, the one `<h1>`, the `<Layout>` props and the `<Image>` settings.

## 1. Add a store

Write the base site from [templates.md](templates.md) if not done yet, then every file in [templates-store.md](templates-store.md) (its `src/content.config.ts` replaces the base one: posts + products).

Then:

1. `src/site.ts` → `owner: 'organization'`, and set `organization.logo` (square PNG/JPEG in `public/`, at least 112×112) and `organization.sameAs` (social profiles). The JSON-LD publisher and product seller become the business instead of a person.
2. Link `/shop/` from the nav and the home page. Crawlers find products through links.
3. Add products (§3), build, run the checker.

| URL | File |
|---|---|
| `/shop/`, `/shop/2/`, … | `pages/shop/[...page].astro` (24 per page) |
| `/shop/<id>/` | `pages/shop/[slug].astro` (Product + Offer + BreadcrumbList) |
| `/shop/category/<slug>/` | `pages/shop/category/[category].astro`, **indexable**: real landing pages ("running shoes"), unlike blog tags |

`src/lib/products.ts` holds `getProducts()` (the only draft filter), `productPath()`, `categoryPath()` / `categorySlug()` ("Chạy bộ" → `chay-bo`), `formatPrice()` and `shareImages()`. `src/components/ProductCard.astro` is the grid card.

Don't give a product a purely numeric id (`2.md`) or the id `category`: they would collide with pagination and the category route.

## 2. Pick the checkout

Every product has one `checkoutUrl` (https only, enforced by the schema). Pick one provider for the whole store:

| Provider | When | `checkoutUrl` |
|---|---|---|
| **Stripe Payment Links** (default) | A small catalog, no stock tracking. Simplest. | One Payment Link per product. Add a **dropdown custom field "Size"** in the link so the buyer picks a size at checkout. Turn on address collection and, if needed, Stripe Tax. |
| **Shopify** | Stock per size, many variants, shipping rules, returns. | A checkout permalink per variant (Shopify "Cart and Checkout Permalinks"; the older `https://<shop>.myshopify.com/cart/<variantId>:1` form still works but Shopify calls it legacy). One link per size → change `sizes` to `[{ label, checkoutUrl }]` in the schema and render a link per size. |
| **Snipcart** | A real cart (several items, one payment) on a static site. | Not a URL: add Snipcart's script and `class="snipcart-add-item"` + `data-item-id/price/url/name` on the button. Before confirming an order Snipcart fetches `data-item-url` (default: the current page) and compares `data-item-price`, so the page price is the source of truth. |

Rules for all of them:

- **The price on the page must equal the price at checkout.** Google Merchant listings drop products whose structured data disagrees with the landing page.
- The site is public: no secret keys, no API tokens in the code. Hosted links and publishable keys only.
- `inStock: false` hides the buy button and sets `OutOfStock`. Update it when stock runs out; a static site doesn't know by itself.

## 3. Add a product

1. Copy `src/content/products/_template.md` → `src/content/products/<id>.md` (the id becomes `/shop/<id>/`).
2. Put photos next to it in `src/content/products/images/`: JPEG/PNG, at least 1200 px wide, first image = main. Astro serves resized WebP to visitors and JPEG copies to Google and social cards.
3. Fill the frontmatter. The build fails on a bad field:

| Field | Rule |
|---|---|
| `name` | ≤ 70 chars, the only `<h1>` |
| `description` | 50–160 chars, meta description + cards |
| `price`, `currency` | number + ISO 4217 code (`USD`, `EUR`, `VND`), equal to checkout |
| `images` | ≥ 1, relative paths (`./images/x.jpg`) |
| `category` | free text; one category page per distinct value |
| `brand`, `sku`, `gtin` | optional; `gtin` only if the product has a real barcode (8–14 digits) |
| `sizes` | optional list, shown on the page |
| `inStock` | default `true` |
| `checkoutUrl` | `https://` only |
| `draft` | `true` keeps it out of every page, listing and the sitemap |

4. The Markdown body is the long description (materials, fit, care). Headings start at `##`.

## 4. SEO a store needs (emitted by the templates)

- `Seo.astro` with `type="product"` + `product={…}` → `Product` with `Offer` (price, currency, availability, condition, seller) in the `@graph`, plus `og:type=product` and `product:price:*` tags.
- `og:image` is a 1200×630 JPEG crop of the main photo; the Product JSON-LD lists every photo as a full-size JPEG.
- First product image: `loading="eager"` + `fetchpriority="high"` (it's the LCP element); the rest lazy. Every `<img>` has width/height (no layout shift) and a `srcset`.
- Breadcrumbs: Home → Shop → Category → Product.
- **Never add `aggregateRating` or `review` unless they come from real customer reviews shown on the page.** Invented ratings violate Google's guidelines and can get the site penalized.
- Optional, for Google Merchant listings: add `shippingDetails` and `hasMerchantReturnPolicy` to the `Offer` in `Seo.astro` once the shipping and return rules are fixed. Without them Search Console shows warnings, not errors.

The checker fails a product page when its Product JSON-LD is missing, or lacks `name`, `image` or an `Offer` with a numeric `price` and a 3-letter `priceCurrency` (required by Google) and a schema.org `availability` (recommended by Google, required here because stock matters to shoppers), or when a product image isn't an absolute JPEG/PNG URL.

## 5. Out of scope

Accounts, wishlists, live stock, discount codes and order history need a server or a commerce platform. Keep those on the provider (Shopify, Stripe customer portal), or move the store to a hosted platform with Astro as the storefront. Don't build them into the static site.

After launch: test one product URL in the Rich Results Test, and submit the sitemap in Search Console (and Google Merchant Center if you sell through Google Shopping).
