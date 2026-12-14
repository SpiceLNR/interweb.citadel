import projectImages from '../../../../content/public/project-covers.json';
import { catalog, projectCovers } from '../../schemas/content.ts';
import { finance } from '../../schemas/finance.ts';
import {
  boostyRanking,
  donateStreamRanking,
  donationAlertsRanking,
  supportHonours,
} from '../../schemas/support-ranking.ts';
import honours from '../../../../content/public/support-honours.json';
import alertsRank from '../../../../content/public/donationalerts-ranking.json';
import donateRank from '../../../../content/public/donate-stream-ranking.json';
import boostyRank from '../../../../content/public/boosty-ranking.json';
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
    ...covers[project.id],
    ...project,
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
export const verifiedBoostyRanking = boostyRanking.parse(boostyRank);

export const verifiedDonateStreamRanking =
  donateStreamRanking.parse(donateRank);

export const verifiedDonationAlertsRanking =
  donationAlertsRanking.parse(alertsRank);

export const verifiedHonours = supportHonours.parse(honours);
