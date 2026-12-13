import type { Card, Facet } from '../types/views.ts';
const facets: Facet[] = [
  'project',
  'direction',
  'author',
  'platform',
  'kind',
  'tag',
  'year',
  'role',
  'archive_type',
];
export function filtered(items: Card[], p: URLSearchParams) {
  const q = p.get('q')?.trim().toLocaleLowerCase() || '';
  const from = p.get('from'),
    to = p.get('to');
  return items.filter(
    (x) =>
      (!q ||
        [x.title, x.summary, x.badge, x.searchText, ...(x.projectTitles ?? [])]
          .join(' ')
          .toLocaleLowerCase()
          .includes(q)) &&
      (!x.date || !from || x.date >= from) &&
      (!x.date || !to || x.date <= to) &&
      facets.every((k) => !p.get(k) || x.facets[k]?.includes(p.get(k)!)),
  );
}
