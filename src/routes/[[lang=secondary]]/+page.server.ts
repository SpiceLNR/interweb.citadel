import { supporters } from '#lib/server/repositories/supporters.ts';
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
    authors: r.ParticipantRepository.homeSupport(),
    socialLinks: r.PlatformRepository.officialLinks(),
    heroAlt: r.heroAlt,
    supporters,
    honours: verifiedHonours,
  };
};
