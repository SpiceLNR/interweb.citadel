import type { PageServerLoad } from './$types';
import { language, locales } from '#lib/types/locale.ts';
import { supporters } from '#lib/server/repositories/supporters.ts';
export const entries = () =>
  locales.map((l) => (l === 'en' ? {} : { lang: l }));
export const load: PageServerLoad = ({ params }) => ({
  l: language(params.lang),
  supporters,
});
