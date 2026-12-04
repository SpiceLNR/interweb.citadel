import { catalog } from '../../schemas/content.ts';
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
export const data = catalog.parse({
  projects,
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
