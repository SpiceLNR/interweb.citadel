import type { Catalog, Translations } from '../../schemas/content.ts';
import type { Locale } from '../../types/locale.ts';
import type { Finance } from '../../schemas/finance.ts';
export function validate(d: Catalog, f: Finance) {
  for (const person of d.people) {
    const mode = person.personaSupport;
    if (!person.personaStatus) {
      if (mode || person.publicCredits.length)
        throw Error('Missing character status: ' + person.id);
      continue;
    }
    if (Boolean(person.supportUrl) !== (mode === 'custom'))
      throw Error('Check character support URL: ' + person.id);
    const seen = new Set<string>();
    for (const credit of person.publicCredits) {
      const author = d.people.find((p) => p.id === credit.personId);
      const key = credit.personId + '/' + credit.role;
      if (!author || author.personaStatus || seen.has(key))
        throw Error('Invalid public credit: ' + person.id);
      seen.add(key);
    }
    if (mode === 'stage_owner' || mode === 'stage_performer') {
      const recipients = person.publicCredits.filter((c) => c.role === mode);
      if (
        recipients.length !== 1 ||
        !d.people.find((p) => p.id === recipients[0].personId)?.supportUrl
      )
        throw Error('Select one public support recipient: ' + person.id);
    }
  }
  const refs: Record<string, readonly { id: string }[]> = {
    authorIds: d.people,
    memberIds: d.people,
    personId: d.people,
    projectIds: d.projects,
    platformIds: d.platforms,
    directionIds: d.directions,
    eventIds: d.events,
    coverId: d.media,
    mediaIds: d.media,
    tags: d.taxonomy.tags,
    kindId: d.taxonomy.kinds,
    categoryId: d.taxonomy.categories,
  };
  type Row = {
    id: string;
    slug?: string;
    translations?: Translations;
    originalLocale?: Locale;
    participants?: object[];
    history?: object[];
  };
  const groups: Row[][] = [
    d.projects,
    d.publications,
    d.directions,
    d.events,
    d.people,
    d.platforms,
    d.media,
    ...Object.values(d.taxonomy),
  ];
  for (const rows of groups) {
    const ids = new Set<string>(),
      slugs = new Set<string>();
    for (const row of rows) {
      if (ids.has(row.id) || (row.slug && slugs.has(row.slug)))
        throw Error('Duplicate ID or slug ' + row.id);
      ids.add(row.id);
      if (row.slug) slugs.add(row.slug);
      if (row.translations && !row.translations[row.originalLocale ?? 'en'])
        throw Error('Missing original text ' + row.id);
      for (const r of [
        row,
        ...(row.participants ?? []),
        ...(row.history ?? []),
      ])
        for (const [key, v] of Object.entries(r)) {
          if (!refs[key] || v === undefined) continue;
          for (const id of Array.isArray(v) ? v : [v])
            if (!refs[key].some((x) => x.id === id))
              throw Error('Unresolved ' + key + ' in ' + row.id);
        }
    }
  }
  for (const { owner: o } of [...d.platforms, ...f.goals])
    if (
      o.type !== 'studio' &&
      !(o.type === 'person' ? d.people : d.projects).some((x) => x.id === o.id)
    )
      throw Error('Unknown owner ' + o.id);
  for (const p of d.platforms)
    if (p.opened && p.closed && p.closed < p.opened)
      throw Error('Invalid platform dates ' + p.id);
}
