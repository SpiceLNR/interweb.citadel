import type { PageServerLoad } from './$types';
import { language, locales } from '#lib/types/locale.ts';
import { verifiedHonours } from '#lib/server/repositories/data.ts';
import { repositories } from '#lib/server/repositories/catalog.ts';
export const entries = () =>
  locales.map((l) => (l === 'en' ? {} : { lang: l }));
export const load: PageServerLoad = ({ params }) => {
  const l = language(params.lang),
    r = repositories(l);
  return {
    l,
    publications: r.chronicle(true),
    events: r.EventRepository.all().slice(0, 3),
    directions: r.DirectionRepository.all(),
    authors: r.ParticipantRepository.all().filter(
      (p) => !p.persona && p.supportUrl,
    ),
    socialLinks: r.PlatformRepository.officialLinks(),
    heroAlt: r.heroAlt,
    honours: verifiedHonours,
  };
};
