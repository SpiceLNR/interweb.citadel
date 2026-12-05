import type { Locale } from '../types/locale.ts';
export const base: string = import.meta.env.PUBLIC_BASE_PATH || '';
export const route = (l: Locale, path = '/') =>
  base + (l === 'en' ? '' : '/' + l) + path;
export const asset = (path: string) => base + '/' + path;
export const changeLanguage = (pathname: string, l: Locale) =>
  route(
    l,
    pathname.slice(base.length).replace(/^\/(ru|uk)(?=\/|$)/, '') || '/',
  );
