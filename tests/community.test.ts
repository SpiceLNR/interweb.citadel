import { describe, expect, it } from 'vitest';
import { memberRole, projectRoles } from '../src/lib/features/community';
import { data } from '../src/lib/server/repositories/data';
import { repositories } from '../src/lib/server/repositories/catalog';
import { filtered } from '../src/lib/features/filter';
import { translated } from '../src/lib/i18n/content';
import { ui } from '../src/lib/i18n/ui';

describe('community roles and connections', () => {
  const founded = {
    date: '2025-12-06',
    type: 'founded' as const,
    directionIds: [],
  };
  const joined = {
    date: '2026-01-01',
    type: 'joined' as const,
    directionIds: [],
  };
  const left = { date: '2026-02-01', type: 'left' as const, directionIds: [] };
  const changed = {
    date: '2026-03-01',
    type: 'changed' as const,
    directionIds: ['development'],
  };
  const returned = {
    date: '2026-04-01',
    type: 'returned' as const,
    directionIds: [],
  };
  it('derives membership from dated facts, not direction or project involvement', () => {
    expect(memberRole([])).toBe('author');
    expect(memberRole([changed])).toBe('author');
    expect(memberRole([founded])).toBe('founder');
    expect(memberRole([changed, joined])).toBe('member');
    expect(memberRole([changed, left, founded])).toBe('former');
    expect(memberRole([returned, left, founded])).toBe('founder');
    expect(memberRole([returned, left, joined])).toBe('member');
  });
  it('distinguishes a project author from a team member without duplicates', () => {
    expect(projectRoles({ authorIds: ['a'], memberIds: ['b'] }, 'a')).toEqual([
      'project_author',
    ]);
    expect(projectRoles({ authorIds: ['a'], memberIds: ['b'] }, 'b')).toEqual([
      'project_member',
    ]);
    expect(projectRoles({ authorIds: ['a'], memberIds: ['a'] }, 'a')).toEqual([
      'project_author',
      'project_member',
    ]);
    expect(projectRoles({ authorIds: ['a'], memberIds: ['b'] }, 'c')).toEqual(
      [],
    );
  });
  it('displays the source biography, explicit directions, personal platforms, and project relation', () => {
    for (const locale of ['en', 'ru', 'uk'] as const) {
      const repo = repositories(locale);
      const list = repo.list('network');
      const official = data.platforms.filter(
        (p) => p.owner.type === 'studio' && !p.demo,
      );
      expect(list.platforms.length).toBe(official.length);
      for (const p of data.people) {
        const card = list.items.find((c) => c.id === p.id)!;
        const detail = repo.detail('network', p.slug)!;
        expect(card.facets.role).toEqual([memberRole(p.history)]);
        expect(card.directionLabels?.map((d) => d.id).sort()).toEqual(
          [...p.directionIds].sort(),
        );
        expect(detail.body).toEqual(
          translated(p.translations, locale, p.originalLocale).body ?? [],
        );
        expect(detail.platforms.length).toBe(
          data.platforms.filter(
            (x) => x.owner.type === 'person' && x.owner.id === p.id,
          ).length,
        );
        expect(detail.item.supportUrl).toBe(p.supportUrl);
        expect(
          filtered(
            list.items,
            new URLSearchParams({ role: memberRole(p.history) }),
          ).map((x) => x.id),
        ).toContain(p.id);
        for (const project of data.projects.filter(
          (proj) => projectRoles(proj, p.id).length,
        )) {
          const row = detail.groups
            .find((g) => g.title === 'projects')!
            .items.find((x) => x.id === project.id)!;
          expect(row.relation).toEqual(
            projectRoles(project, p.id).map((key) => ui(locale, key)),
          );
          expect(
            filtered(list.items, new URLSearchParams({ q: row.title })).map(
              (x) => x.id,
            ),
          ).toContain(p.id);
        }
      }
    }
  });
});
