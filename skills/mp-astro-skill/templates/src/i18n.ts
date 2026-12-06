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
