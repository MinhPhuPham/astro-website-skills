// Site identity. The origin itself lives ONLY in astro.config `site`.
export const SITE = {
  name: 'Example',
  title: 'Example — Web & Mobile Engineer', // used as-is on the home page (30–65 chars)
  description: 'Portfolio and technical blog about web and mobile engineering, with tutorials and notes.',
  ogImage: '/og-default.jpg', // put a 1200×630 JPEG in public/
  twitter: '',                // '@handle' or '' to omit twitter:site
  author: {
    name: 'Your Name',
    jobTitle: 'Web & Mobile Software Engineer',
    image: '/avatar.jpg',
    sameAs: ['https://github.com/you', 'https://www.linkedin.com/in/you'],
  },
} as const;

/** Absolute URL from a path. Never build URLs with string concatenation (`${site}${path}` → `//`). */
export const absUrl = (path = '/') => new URL(path, import.meta.env.SITE).href;
