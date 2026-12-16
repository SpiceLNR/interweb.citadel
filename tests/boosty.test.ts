import { expect, it } from 'vitest';
import { syncBoosty } from '../scripts/sync-boosty.mjs';
import finance from './visual/fixtures/public/finance.json';
import { finance as schema } from '../src/lib/schemas/finance.ts';

function page(overrides = {}) {
  const goal = {
    id: 841972,
    bloggerId: 37090058,
    bloggerUrl: 'int3rw3b',
    bloggerCurrency: 'RUB',
    type: 'money',
    currencyCurrentSums: { RUB: 152.43, USD: 2 },
    currencyTargetSums: { RUB: 130000 },
    ...overrides,
  };
  return (
    '<script id="initial-state">' +
    JSON.stringify({ target: { targets: { data: [goal] } } }) +
    '</script>'
  );
}
it('refreshes only the public progress and date without creating ledger entries', () => {
  const copy = structuredClone(finance);
  syncBoosty(copy, page(), '2099-01-02');
  const parsed = schema.parse(copy);
  expect(parsed.goals.find((g) => g.id === 'boosty-841972')).toMatchObject({
    boostyReceivedMinor: 15243,
    targetMinor: 13000000,
    reported: '2099-01-02',
  });
  expect(copy.operations).toEqual(finance.operations);
});
it('leaves the snapshot intact on invalid, missing, closed or mismatched targets', () => {
  for (const html of [
    '',
    page({ id: 1 }),
    page({ bloggerId: 1 }),
    page({ finishTime: 1 }),
    page({ currencyCurrentSums: { RUB: null } }),
    page({ currencyTargetSums: { RUB: 0 } }),
  ]) {
    const copy = structuredClone(finance);
    expect(() => syncBoosty(copy, html, '2099-01-02')).toThrow();
    expect(copy).toEqual(finance);
  }
});

it('skips closed or removed goals without requiring a live page', () => {
  const closed = {
    ...finance,
    goals: finance.goals.map((g) => ({ ...g, closed: '2099-01-01' })),
  };
  expect(syncBoosty(closed, '', '2099-01-02')).toBe(false);
  expect(syncBoosty({ goals: [] }, '', '2099-01-02')).toBe(false);
});

it('matches both goals by ID and never applies a partial or misattributed snapshot', () => {
  const first = finance.goals.find((g) => g.id === 'boosty-841972')!;
  const kitten = {
    ...first,
    id: 'boosty-849461',
    slug: 'boosty-849461',
    owner: { type: 'person', id: 'dobryy-kotyonok' },
  };
  const copy = structuredClone({ goals: [first, kitten] });
  const parse = (id: number) =>
    JSON.parse(page({ id }).split('>')[1].split('<')[0]).target.targets.data[0];
  const both =
    '<script id="initial-state">' +
    JSON.stringify({
      target: {
        targets: {
          data: [
            { ...parse(849461), currencyCurrentSums: { RUB: 777.77 } },
            parse(841972),
          ],
        },
      },
    }) +
    '</script>';
  const before = structuredClone(copy);
  expect(() => syncBoosty(copy, page(), '2099-01-02')).toThrow();
  expect(copy).toEqual(before);
  syncBoosty(copy, both, '2099-01-02');
  expect(copy.goals.map((g) => g.boostyReceivedMinor)).toEqual([15243, 77777]);
  copy.goals[1].owner.id = 'spicelnr';
  expect(() => syncBoosty(copy, both, '2099-01-03')).toThrow();
  expect(copy.goals[0].reported).toBe('2099-01-02');
});
