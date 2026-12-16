import { expect, it } from 'vitest';
import {
  supportHonours,
  boostyRanking,
} from '../src/lib/schemas/support-ranking';
import stored from '../content/public/support-honours.json';
const ready = {
  ...stored.patrons,
  coverage: 'complete',
  asOf: '2026-12-14',
  entries: [
    { rank: 1, displayName: 'Fixture Patron', amountMinor: 10000 },
    { rank: 2, displayName: 'Fixture Other', amountMinor: 5000 },
  ],
};
const check = (patrons: unknown) =>
  supportHonours.safeParse({ ...stored, patrons }).success;
it('stores honestly unavailable rankings and accepts only real positive integer RUB totals', () => {
  expect(supportHonours.parse(stored)).toEqual(stored);
  expect(check(ready)).toBe(true);
  expect(check({ ...ready, asOf: null })).toBe(false);
  expect(check({ ...ready, coverage: 'unavailable' })).toBe(false);
  expect(check({ ...ready, coverage: 'partial' })).toBe(true);
  expect(check({ ...ready, entries: [] })).toBe(true);
  for (const invalid of [
    0,
    -2,
    1.5,
    Number.MAX_SAFE_INTEGER + 1,
    '23',
    undefined,
  ])
    expect(
      check({
        ...ready,
        entries: [{ rank: 1, displayName: 'Fixture', amountMinor: invalid }],
      }),
    ).toBe(false);
});
it('rejects duplicate names, misleading ranks, out-of-order totals, tests and private fields', () => {
  for (const entries of [
    [
      { rank: 1, displayName: 'Fixture', amountMinor: 100 },
      { rank: 2, displayName: 'fixture', amountMinor: 50 },
    ],
    [{ rank: 2, displayName: 'Fixture', amountMinor: 100 }],
    [
      { rank: 1, displayName: 'Fixture', amountMinor: 50 },
      { rank: 2, displayName: 'Other', amountMinor: 100 },
    ],
    [{ rank: 1, displayName: 'test', amountMinor: 100 }],
    [{ rank: 1, displayName: 'example@example.com', amountMinor: 100 }],
    [
      {
        rank: 1,
        displayName: 'Fixture',
        amountMinor: 100,
        email: 'private@example.com',
      },
    ],
    [
      {
        rank: 1,
        displayName: 'Fixture',
        amountMinor: 100,
        memberId: 'private-id',
      },
    ],
  ])
    expect(check({ ...ready, entries })).toBe(false);
});
it('keeps legacy public source snapshots rank-only', () => {
  expect(
    boostyRanking.safeParse({
      source: 'boosty',
      period: 'all-time',
      asOf: '2026-12-14',
      entries: [{ rank: 1, displayName: 'Fixture', amountMinor: 100 }],
    }).success,
  ).toBe(false);
});
