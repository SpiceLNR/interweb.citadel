import type { PageServerLoad } from './$types';
import { language, locales } from '#lib/types/locale.ts';
import { repositories } from '#lib/server/repositories/catalog.ts';
export const entries = () =>
  locales.map((l) => (l === 'en' ? {} : { lang: l }));
export const load: PageServerLoad = ({ params }) => {
  const l = language(params.lang);
  return { l, model: repositories(l).list('chronicle') };
};
