import { describe, expect, it } from 'vitest';
import { repositories } from '../src/lib/server/repositories/catalog';
import { data } from '../src/lib/server/repositories/data';
import { filtered } from '../src/lib/features/filter';
import { translated } from '../src/lib/i18n/content';
import { ui } from '../src/lib/i18n/ui';

describe('historical archive', () => {
  for (const l of ['en', 'ru', 'uk'] as const) {
    it(
      'derives a unique chronological index from existing public records (' +
        l +
        ')',
      () => {
        const repo = repositories(l);
        const { items } = repo.list('archives');
        expect(items.length).toBe(
          data.projects.filter((p) => !p.demo && p.created).length +
            data.people
              .filter((p) => !p.demo)
              .reduce((n, p) => n + p.history.length, 0) +
            data.events.filter((p) => !p.demo).length +
            data.publications.filter((p) => !p.demo).length,
        );
        expect(new Set(items.map((x) => x.id)).size).toBe(items.length);
        expect(items.every((x) => x.date && !x.demo)).toBe(true);
        expect(items.map((x) => x.date)).toEqual(
          items
            .map((x) => x.date)
            .sort()
            .reverse(),
        );
        for (const p of data.projects.filter((p) => !p.demo && p.created)) {
          const entry = items.find((x) => x.id === 'project:' + p.id)!;
          expect(entry.date).toBe(p.created);
          expect(entry.path).toBe('/projects/' + p.slug + '/');
          expect(entry.facets.author).toEqual([
            ...new Set([...p.authorIds, ...p.memberIds]),
          ]);
        }
        for (const p of data.people.filter((p) => !p.demo)) {
          for (const [i, h] of p.history.entries()) {
            const entry = items.find(
              (x) => x.id === 'membership:' + p.id + ':' + i,
            )!;
            expect(entry.title).toBe(ui(l, h.type));
            expect(entry.date).toBe(h.date);
            expect(entry.facets.direction).toEqual(h.directionIds);
            expect(entry.path).toBe('/network/people/' + p.slug + '/');
          }
        }
        for (const e of data.events.filter((e) => !e.demo)) {
          const entry = items.find((x) => x.id === 'event:' + e.id)!;
          expect(entry.facets.author).toEqual([
            ...new Set(e.participants.map((p) => p.personId)),
          ]);
          expect(repo.detail('archives', e.slug)?.body).toEqual(
            translated(e.translations, l, e.originalLocale).body ?? [],
          );
          for (const p of data.projects.filter((p) =>
            e.projectIds.includes(p.id),
          )) {
            expect(
              repo
                .detail('projects', p.slug)
                ?.groups.find((g) => g.title === 'events')
                ?.items.map((x) => x.id),
            ).toContain(e.id);
          }
        }
        for (const p of data.publications.filter((p) => !p.demo))
          expect(items.find((x) => x.id === 'publication:' + p.id)?.path).toBe(
            '/chronicle/' + p.slug + '/',
          );
        for (const entry of items) {
          const params = new URLSearchParams({
            archive_type: entry.facets.archive_type![0],
            year: entry.date!.slice(0, 4),
            from: entry.date!,
            to: entry.date!,
            q: entry.title,
          });
          expect(filtered(items, params)).toContain(entry);
          params.set('year', '0000');
          expect(filtered(items, params)).toEqual([]);
        }
      },
    );
  }
});
