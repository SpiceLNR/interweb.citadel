import type { Key } from '../i18n/ui.ts';
import type { Locale } from './locale.ts';
export type Section =
  'chronicle' | 'projects' | 'network' | 'archives' | 'treasury' | 'directions';
export type Facet =
  | 'direction'
  | 'project'
  | 'author'
  | 'tag'
  | 'platform'
  | 'kind'
  | 'year'
  | 'role'
  | 'archive_type';
export type Funding = {
  target: number;
  currency: string;
  received?: number;
  source?: 'boosty' | 'ledger';
  asOf?: string;
};
export type Card = {
  id: string;
  path: string;
  title: string;
  summary: string;
  lang: Locale;
  badge: string;
  demo: boolean;
  direction: string;
  date?: string;
  image?: { src: string; alt: string };
  avatar?: string;
  persona?: boolean;
  archived?: boolean;
  studioSupport?: boolean;
  beneficiary?: string;
  supportUrl?: string;
  funding?: Funding;
  searchText?: string;
  projectTitles?: string[];
  relation?: string[];
  directionLabels?: { id: string; title: string }[];
  facets: Partial<Record<Facet, string[]>>;
};
export type Platform = {
  name: string;
  url?: string;
  demo: boolean;
  opened?: string;
  closed?: string;
  owner: { title: string; path: string };
};
export type Detail = {
  item: Card;
  section: Section;
  body: string[];
  groups: { title: Key; items: Card[] }[];
  notes: { date: string; text: string }[];
  links: { label: string; url: string }[];
  meta: string[];
  platforms: Platform[];
  media: { src: string; alt: string; embed: boolean }[];
};
export type List = {
  section: Section;
  items: Card[];
  options: Partial<Record<Facet, { id: string; title: string }[]>>;
  platforms: Platform[];
};
