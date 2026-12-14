import { expect, it } from 'vitest';
import { supportHonours } from '../src/lib/schemas/support-ranking';
import stored from '../content/public/support-honours.json';

it('keeps the initial rankings honestly empty and validates only rank and approved display name', () => {
  expect(supportHonours.parse(stored)).toEqual(stored);
  const sample = {
    ...stored,
    patrons: {
      source: 'patrons',
      period: 'all-time',
      asOf: '2026-12-14',
      entries: [{ rank: 1, displayName: 'Fixture Patron' }],
    },
  };
  expect(supportHonours.safeParse(sample).success).toBe(true);
  expect(
    supportHonours.safeParse({
      ...sample,
      patrons: { ...sample.patrons, asOf: null },
    }).success,
  ).toBe(false);
  expect(
    supportHonours.safeParse({
      ...sample,
      patrons: {
        ...sample.patrons,
        entries: [{ rank: 1, displayName: 'Fixture', amount: 100 }],
      },
    }).success,
  ).toBe(false);
  expect(
    supportHonours.safeParse({
      ...sample,
      patrons: {
        ...sample.patrons,
        entries: [
          { rank: 1, displayName: 'Fixture' },
          { rank: 2, displayName: 'fixture' },
        ],
      },
    }).success,
  ).toBe(false);
});
