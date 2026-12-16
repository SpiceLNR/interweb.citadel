import { describe, expect, it } from 'vitest';
import { finance, goalProgress, ledger } from '../src/lib/schemas/finance';
import { supportOptions } from '../src/lib/server/repositories/financial';

const goal = {
  id: 'goal',
  owner: { type: 'person', id: 'spicelnr' },
  title: { ru: 'Цель' },
  purpose: { ru: 'Описание' },
  currency: 'RUB',
  targetMinor: 10000000,
  created: '2026-12-01',
};
const receipt = {
  id: 'receipt-1',
  date: '2026-12-12',
  currency: 'RUB',
  amountMinor: 50000,
  type: 'receipt',
  origin: 'manual',
  verification: 'confirmed',
  purpose: { ru: 'Ранее учтённое поступление' },
  allocations: [{ goalId: 'goal', amountMinor: 50000 }],
};
describe('public goal progress and independently reported transactions', () => {
  it('uses a verified external total once, not the ledger plus the external amount', () => {
    const db = finance.parse({
      goals: [{ ...goal, boostyReceivedMinor: 50000, reported: '2026-12-13' }],
      operations: [receipt],
    });
    expect(goalProgress(db, 'goal')).toEqual({
      target: 10000000,
      currency: 'RUB',
      received: 50000,
      source: 'boosty',
      asOf: '2026-12-13',
    });
    expect(ledger(db, 'goal')?.receipts).toBe(50000);
  });
  it('distinguishes a verified zero from an unpublished amount and a blank ledger', () => {
    const db = finance.parse({
      goals: [{ ...goal, boostyReceivedMinor: 0, reported: '2026-12-13' }],
      operations: [],
    });
    expect(goalProgress(db, 'goal')).toMatchObject({
      received: 0,
      source: 'boosty',
    });
    expect(ledger(db, 'goal')?.known).toBe(false);
    expect(
      goalProgress(finance.parse({ goals: [goal], operations: [] }), 'goal'),
    ).toEqual({ target: 10000000, currency: 'RUB' });
    expect(
      finance.safeParse({
        goals: [{ ...goal, boostyReceivedMinor: 0 }],
        operations: [],
      }).success,
    ).toBe(false);
  });
  it('excludes estimates from progress and keeps expense accounting separate', () => {
    const estimate = {
      ...receipt,
      id: 'estimate',
      amountMinor: 100000,
      verification: 'estimate',
      allocations: [{ goalId: 'goal', amountMinor: 100000 }],
    };
    const expense = {
      ...receipt,
      id: 'expense',
      type: 'expense',
      amountMinor: 20000,
      allocations: [{ goalId: 'goal', amountMinor: 20000 }],
    };
    const db = finance.parse({
      goals: [goal],
      operations: [receipt, estimate, expense],
    });
    expect(goalProgress(db, 'goal')).toMatchObject({
      received: 50000,
      source: 'ledger',
      asOf: '2026-12-12',
    });
    expect(ledger(db, 'goal')).toMatchObject({
      balance: 30000,
      expenses: 20000,
    });
    expect(
      goalProgress(
        finance.parse({ goals: [goal], operations: [estimate] }),
        'goal',
      ),
    ).not.toHaveProperty('received');
  });
  it('keeps permanent support separate from any open goals', () => {
    const support = supportOptions('ru');
    expect(support.platforms.every((p) => p.url.startsWith('https://'))).toBe(
      true,
    );
    expect(
      support.authors.every(
        (p) =>
          p.url.startsWith('https://') && p.path.startsWith('/network/people/'),
      ),
    ).toBe(true);
  });
});

import { fundingPercent } from '../src/lib/i18n/content';
it('reserves 0% and 100% for exact values in every language', () => {
  for (const locale of ['en', 'ru', 'uk'] as const) {
    const fmt = (n: number) =>
      fundingPercent(n, 10000000, locale).replace(/\s/g, '').replace(',', '.');
    expect(
      [0, 1, 3750000, 9999999, 10000000, 10000001, 12500000].map(fmt),
    ).toEqual(['0%', '<0.1%', '37.5%', '>99.9%', '100%', '>100%', '125%']);
  }
});
