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
