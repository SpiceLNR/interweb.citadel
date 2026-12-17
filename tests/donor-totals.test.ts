import { expect, it } from 'vitest';
import {
  permissions,
  donorTop,
  alerts,
  widget,
  rates,
} from '../scripts/donor-totals.mjs';
const day = '2026-12-16';
const approve = (
  sourceId: string,
  displayName: string,
  identityKey?: string,
) => ({ sourceId, displayName, identityKey, publishAmount: true });
const allowed = permissions(
  JSON.stringify({
    donationalerts: [
      approve('private-A', 'One', 'shared'),
      ...[1, 2, 3, 4, 5, 6].map((i) => approve('u' + i, 'Guest' + i)),
    ],
    'donate-stream': [approve('private-B', 'One', 'shared')],
  }),
);
const fx = rates(
  '<ValCurs Date="15.12.2026"><Valute ID="test"><CharCode>USD</CharCode><Nominal>1</Nominal><Value>90,1250</Value></Valute></ValCurs>',
  day,
);
const row = (username: string, amount: string, currency = 'RUB', id = 1) => ({
  id,
  username,
  amount,
  currency,
  type: 'donation',
});
const inputs = {
  donationalerts: alerts(
    [
      row('private-A', '1', 'USD'),
      row('ignore', '1000'),
      row('u1', '500', 'RUB', 99),
      ...[1, 2, 3, 4, 5, 6].map((i) => row('u' + i, String(i * 20))),
    ],
    allowed.donationalerts,
    new Set([99]),
  ),
  'donate-stream': widget(
    [{ name: 'private-B', amountMinor: 5000 }],
    allowed['donate-stream'],
  ),
};
it('combines approved identities, rounds FX and cuts only after summing', () => {
  const result = donorTop(inputs, allowed, day, null, fx);
  expect(result.entries).toHaveLength(5);
  expect(result.entries[0]).toEqual({
    rank: 1,
    displayName: 'One',
    amountMinor: 14013,
  });
  expect(result.entries[1].displayName).toBe('Guest6');
  expect(result.rateDate).toBe('2026-12-15');
  expect(result.coverage).toBe('partial');
  expect(JSON.stringify(result)).not.toMatch(/private-|shared|ignore|sourceId/);
});
it('retains the previous date on outage and removes withdrawn consent', () => {
  const previous = donorTop(inputs, allowed, day, null, fx);
  const next = donorTop(
    { ...inputs, 'donate-stream': null },
    allowed,
    '2026-12-17',
    previous,
    null,
  );
  expect(next).toEqual(previous);
  expect(
    donorTop({}, permissions(''), '2026-12-17', previous, null).entries,
  ).toEqual([]);
});
it('never guesses identities, approvals or currency rates', () => {
  expect(() =>
    permissions(
      JSON.stringify({
        donationalerts: [approve('a', 'X'), approve('b', 'x')],
      }),
    ),
  ).toThrow();
  expect(() =>
    permissions('{"donationalerts":[{"sourceId":"a","displayName":"A"}]}'),
  ).toThrow();
  expect(() => donorTop(inputs, allowed, day, null, null)).toThrow();
  expect(() => rates('<ValCurs Date="17.12.2026">', day)).toThrow();
});
