import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { data, accounts } from '../src/lib/server/repositories/data.ts';
import { validate } from '../src/lib/server/repositories/validate.ts';
import { repositories } from '../src/lib/server/repositories/catalog.ts';
import { translated } from '../src/lib/i18n/content.ts';
import { filtered } from '../src/lib/features/filter.ts';
import type { Card } from '../src/lib/types/views.ts';
import { finance, ledger } from '../src/lib/schemas/finance.ts';
describe('public records', () => {
  it('has all interface messages and media', () => {
    const dicts = ['en', 'ru', 'uk'].map((l) =>
      Object.keys(
        JSON.parse(readFileSync('messages/' + l + '.json', 'utf8')),
      ).sort(),
    );
    expect(dicts[1]).toEqual(dicts[0]);
    expect(dicts[2]).toEqual(dicts[0]);
    for (const m of data.media)
      if (m.kind === 'local') expect(existsSync('static/' + m.src)).toBe(true);
  });
  it('rejects an unresolved event reference', () => {
    const db = structuredClone(data);
    if (!db.publications.length) return;
    db.publications[0].eventIds = ['missing-id'];
    expect(() => validate(db, accounts)).toThrow(/Unresolved/);
  });
  it('uses the original language on a missing translation', () => {
    expect(
      translated({ ru: { title: 'Текст', summary: 'Описание' } }, 'uk', 'ru')
        .lang,
    ).toBe('ru');
  });
  it('links a single article to its projects and guests independently of authorship', () => {
    const r = repositories('uk');
    for (const pub of data.publications) {
      const p = r.PublicationRepository.all().find((x) => x.id === pub.id)!;
      for (const id of pub.projectIds)
        expect(
          r.PublicationRepository.forProject(id).map((x) => x.path),
        ).toContain(p.path);
      for (const event of data.events.filter((e) =>
        pub.eventIds.includes(e.id),
      ))
        for (const guest of event.participants)
          expect(
            r.PublicationRepository.forPerson(guest.personId).map(
              (x) => x.path,
            ),
          ).toContain(p.path);
      expect(p.facets.author).toEqual(pub.authorIds);
    }
  });
  it('searches full text and combines filters', () => {
    const x: Card = {
      id: 'qa-project',
      path: '/projects/qa-project/',
      title: 'Example',
      summary: 'A fixture',
      badge: 'Project',
      lang: 'en',
      demo: false,
      direction: 'development',
      facets: { direction: ['development'] },
      searchText: 'ellipse',
    };
    const a = { items: [x] };
    expect(
      filtered(
        a.items,
        new URLSearchParams({ q: 'ellipse', direction: 'development' }),
      ).map((x) => x.id),
    ).toContain(x.id);
    expect(
      filtered(
        a.items,
        new URLSearchParams({ q: 'ellipse', direction: 'media' }),
      ).map((x) => x.id),
    ).not.toContain(x.id);
  });
});
describe('financial ledger, isolated fixtures', () => {
  const g = {
    id: 'test',
    slug: 'test',
    owner: { type: 'studio', id: 'interweb' },
    title: { en: 'Test' },
    purpose: { en: 'Test' },
    currency: 'USD',
    targetMinor: 10000,
    created: '2026-01-01',
  };
  const op = {
    id: 'a',
    currency: 'USD',
    date: '2026-01-02',
    type: 'receipt',
    origin: 'manual',
    verification: 'confirmed',
    purpose: { en: 'Test' },
    amountMinor: 1000,
    allocations: [{ goalId: 'test', amountMinor: 700 }],
  };
  it('respects allocations, expenses and confirmation', () => {
    const f = finance.parse({
      goals: [g],
      operations: [
        op,
        {
          ...op,
          id: 'b',
          type: 'expense',
          allocations: [{ goalId: 'test', amountMinor: 100 }],
        },
        { ...op, id: 'c', verification: 'estimate' },
      ],
    });
    expect(ledger(f, 'test')).toMatchObject({
      known: true,
      receipts: 700,
      expenses: 100,
      balance: 600,
      remaining: 9300,
    });
  });
  it('keeps unpublished totals unknown', () => {
    expect(
      ledger(finance.parse({ goals: [g], operations: [] }), 'test')?.known,
    ).toBe(false);
  });
  it('rejects duplicate payments and incorrect allocations', () => {
    for (const operations of [
      [op, op],
      [{ ...op, currency: 'EUR' }],
      [{ ...op, amountMinor: 100 }],
    ])
      expect(finance.safeParse({ goals: [g], operations }).success).toBe(false);
  });
});
