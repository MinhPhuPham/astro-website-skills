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
