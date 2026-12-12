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
