import projectImages from '../../../../content/public/project-covers.json';
import { catalog, projectCovers } from '../../schemas/content.ts';
import { finance } from '../../schemas/finance.ts';
import { validate } from './validate.ts';
import projects from '../../../../content/public/projects.json';
import publications from '../../../../content/public/publications.json';
import directions from '../../../../content/public/directions.json';
import events from '../../../../content/public/events.json';
import people from '../../../../content/public/people.json';
import platforms from '../../../../content/public/platforms.json';
import media from '../../../../content/public/media.json';
import taxonomy from '../../../../content/public/taxonomy.json';
import funding from '../../../../content/public/finance.json';
const covers = projectCovers.parse(projectImages);
export const data = catalog.parse({
  projects: projects.map((project) => ({
    ...project,
    ...covers[project.id],
    coverId: project.coverId ?? 'citadel',
  })),
  publications,
  directions,
  events,
  people,
  platforms,
  media,
  taxonomy,
});
export const accounts = finance.parse(funding);
validate(data, accounts);
