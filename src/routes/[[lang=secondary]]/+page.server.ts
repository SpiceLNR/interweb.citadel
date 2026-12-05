import type { PageServerLoad } from './$types';
import { language, locales } from '#lib/types/locale.ts';
import { repositories } from '#lib/server/repositories/catalog.ts';
export const entries = () =>
  locales.map((l) => (l === 'en' ? {} : { lang: l }));
export const load: PageServerLoad = ({ params }) => {
  const l = language(params.lang),
    r = repositories(l);
  return {
    l,
    publications: r.PublicationRepository.featured(),
    projects: r.ProjectRepository.featured(),
    events: r.EventRepository.all().slice(0, 3),
    directions: r.DirectionRepository.all(),
    authors: r.ParticipantRepository.all()
      .filter((p) => p.supportUrl)
      .slice(0, 3),
    socialLinks: r.PlatformRepository.officialLinks(),
    heroAlt: r.heroAlt,
  };
};
