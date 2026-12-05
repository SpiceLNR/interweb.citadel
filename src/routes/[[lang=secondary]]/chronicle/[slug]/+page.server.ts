import type { PageServerLoad } from './$types';
import { language, locales } from '#lib/types/locale.ts';
import { repositories } from '#lib/server/repositories/catalog.ts';
import { error } from '@sveltejs/kit';
export const entries = () =>
  locales.flatMap((l) =>
    repositories(l)
      .PublicationRepository.all()
      .map((c) => ({
        ...(l === 'en' ? {} : { lang: l }),
        slug: c.path.split('/').at(-2)!,
      })),
  );
export const load: PageServerLoad = ({ params }) => {
  const l = language(params.lang),
    model = repositories(l).detail('chronicle', params.slug);
  if (!model) error(404);
  return { l, model };
};
