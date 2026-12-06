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
