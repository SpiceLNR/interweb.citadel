export const locales = ['en', 'ru', 'uk'] as const;
export type Locale = (typeof locales)[number];
export const language = (v?: string): Locale =>
  locales.find((l) => l === v) ?? 'en';
