import { supporters } from '#lib/server/repositories/supporters.ts';
import type { PageServerLoad } from './$types';
import { language, locales } from '#lib/types/locale.ts';
import { goals, supportOptions } from '#lib/server/repositories/financial.ts';
export const entries = () =>
  locales.map((l) => (l === 'en' ? {} : { lang: l }));
export const load: PageServerLoad = ({ params }) => {
  const l = language(params.lang);
  return {
    l,
    hasThanks: supporters.length > 0,
    records: goals(l),
    support: supportOptions(l),
  };
};
