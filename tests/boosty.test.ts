import { expect, it } from 'vitest';
import { syncBoosty, restoreProgress } from '../scripts/sync-boosty.mjs';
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

it('updates valid goals independently and preserves the last verified amounts and dates', () => {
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
  syncBoosty(copy, page(), '2099-01-02');
  expect(copy.goals[0].reported).toBe('2099-01-02');
  expect(copy.goals[1]).toEqual(before.goals[1]);
  syncBoosty(copy, both, '2099-01-02');
  expect(copy.goals.map((g) => g.boostyReceivedMinor)).toEqual([15243, 77777]);
  const firstVerified = structuredClone(copy.goals[0]);
  syncBoosty(copy, page({ id: 849461 }), '2099-01-03');
  expect(copy.goals[0]).toEqual(firstVerified);
  expect(copy.goals[1].reported).toBe('2099-01-03');
  for (const invalid of [
    null,
    parse(1),
    { ...parse(849461), finishTime: 1 },
    { ...parse(849461), currencyCurrentSums: { RUB: null } },
    parse(841972),
  ]) {
    const data =
      invalid?.id === 841972
        ? [parse(841972), parse(841972), parse(849461)]
        : [parse(841972), invalid];
    const saved = structuredClone(copy.goals);
    syncBoosty(
      copy,
      '<script id="initial-state">' +
        JSON.stringify({ target: { targets: { data } } }) +
        '</script>',
      '2099-01-04',
    );
    const failed = invalid?.id === 841972 ? 0 : 1;
    expect(copy.goals[failed]).toEqual(saved[failed]);
    expect(copy.goals[1 - failed].reported).toBe('2099-01-04');
  }
  copy.goals[1].owner.id = 'spicelnr';
  syncBoosty(copy, both, '2099-01-05');
  expect(copy.goals[0].reported).toBe('2099-01-05');
  expect(copy.goals[1].reported).toBe('2099-01-04');
});

it('restores only dated public amounts from a previous deployment', () => {
  const copy = structuredClone(finance);
  const goal = copy.goals[0];
  const old = { ...goal };
  const record = {
    id: goal.id,
    reported: '2099-01-01',
    targetMinor: 90000,
    boostyReceivedMinor: 345,
    links: [],
    owner: { type: 'studio', id: 'interweb' },
  };
  for (const bad of [
    { ...record, reported: '2100-01-01' },
    { ...record, reported: '2000-01-01' },
    { ...record, targetMinor: -1 },
  ])
    restoreProgress(copy, [bad], '2099-01-02');
  expect(goal).toEqual(old);
  restoreProgress(copy, [record], '2099-01-02');
  expect(goal).toEqual({
    ...old,
    reported: '2099-01-01',
    targetMinor: 90000,
    boostyReceivedMinor: 345,
  });
});
