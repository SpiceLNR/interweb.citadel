import type { Locale } from '../types/locale.ts';
import type { Translations, Label } from '../schemas/content.ts';
export function translated(
  map: Translations,
  l: Locale,
  original: Locale = 'en',
) {
  const lang = map[l] ? l : original;
  const text = map[lang];
  if (!text) throw Error('Missing original translation');
  return { ...text, lang };
}
export const label = (x: Label, l: Locale) =>
  x[l] ?? x.en ?? Object.values(x)[0] ?? '';
export const date = (d: string, l: Locale) =>
  new Intl.DateTimeFormat(l, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(d + 'T12:00:00Z'));
export const amount = (n: number, c: string, l: Locale) => {
  const fmt = new Intl.NumberFormat(l, { style: 'currency', currency: c });
  return fmt.format(
    n / 10 ** (fmt.resolvedOptions().maximumFractionDigits ?? 2),
  );
};
