import type { PageServerLoad } from './$types';
import { language, locales } from '#lib/types/locale.ts';
import { goalDetail, goals } from '#lib/server/repositories/financial.ts';
import { error } from '@sveltejs/kit';
export const entries = () =>
  locales.flatMap((l) =>
    goals(l).map(({ item }) => ({
      ...(l === 'en' ? {} : { lang: l }),
      slug: item.path.split('/').at(-2)!,
    })),
  );
export const load: PageServerLoad = ({ params }) => {
  const l = language(params.lang),
    g = goalDetail(l, params.slug);
  if (!g) error(404);
  return { l, g };
};
