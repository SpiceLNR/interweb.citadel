import { describe, expect, it, vi } from 'vitest';
import {
  readHistory,
  diagnosticMessage,
  endpoint,
  aggregateRub,
  excludedIds,
  publicRanking,
} from '../scripts/donationalerts-api.mjs';
import { donationAlertsRanking } from '../src/lib/schemas/support-ranking';
import stored from '../content/public/donationalerts-ranking.json';

const row = (
  id: number,
  username: string,
  amount: number | string,
  currency = 'RUB',
) => ({
  id,
  name: 'donation',
  username,
  amount,
  currency,
  message: 'private fixture',
});
const page = (
  data: unknown[],
  current_page: number,
  last_page: number,
  total: number,
) =>
  new Response(
    JSON.stringify({
      data,
      meta: { current_page, last_page, total, per_page: 30 },
      links: { next: 'https://untrusted.invalid/' },
    }),
  );

describe('DonationAlerts read-only integration', () => {
  it('uses fixed safe diagnostics and does not print response bodies or arbitrary exceptions', async () => {
    for (const [status, expected] of [
      [401, 'HTTP 401'],
      [403, 'HTTP 403'],
      [429, 'HTTP 429'],
    ] as const) {
      try {
        await readHistory(
          'fixture',
          vi
            .fn<typeof fetch>()
            .mockResolvedValue(
              new Response('confidential test body', { status }),
            ),
        );
        throw Error('Expected failure');
      } catch (error) {
        expect(diagnosticMessage(error)).toContain(expected);
        expect(diagnosticMessage(error)).not.toContain('confidential');
      }
    }
    expect(diagnosticMessage(new Error('private-token'))).toBe(
      'Unexpected local error.',
    );
  });

  it('requests only official paginated endpoint and discards unneeded data', async () => {
    const mock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(page([row(1, 'qa-a', 12.34)], 1, 2, 2))
      .mockResolvedValueOnce(page([row(2, 'qa-a', 1.66)], 2, 2, 2));
    const history = await readHistory('fixture-token', mock);
    expect(mock.mock.calls.map((x) => x[0])).toEqual([
      endpoint + '?page=1',
      endpoint + '?page=2',
    ]);
    expect(mock.mock.calls[0][1]).toMatchObject({
      method: 'GET',
      redirect: 'error',
      headers: { Authorization: 'Bearer fixture-token' },
    });
    expect(JSON.stringify(history)).not.toContain('private fixture');
    expect(aggregateRub(history, excludedIds(''))).toEqual([
      { name: 'qa-a', amountMinor: 1400 },
    ]);
  });
  it('distinguishes verified empty history from missing or malformed data', async () => {
    expect(
      await readHistory(
        'fixture',
        vi.fn<typeof fetch>().mockResolvedValue(page([], 1, 1, 0)),
      ),
    ).toEqual([]);
    await expect(
      readHistory(
        'fixture',
        vi.fn<typeof fetch>().mockResolvedValue(new Response('{}')),
      ),
    ).rejects.toThrow();
    await expect(
      readHistory(
        'fixture',
        vi
          .fn<typeof fetch>()
          .mockResolvedValue(new Response('{}', { status: 401 })),
      ),
    ).rejects.toThrow();
  });
  it('rejects partial, inconsistent and repeated pages', async () => {
    for (const pages of [
      [page([row(1, 'a', 1)], 1, 1, 2)],
      [page([row(1, 'a', 1)], 1, 2, 2), page([row(1, 'a', 1)], 2, 2, 2)],
      [page([row(1, 'a', 1)], 1, 2, 2), page([row(2, 'b', 1)], 2, 2, 3)],
      [page([], 1, 101, 0)],
    ]) {
      const mock = vi.fn<typeof fetch>();
      for (const p of pages) mock.mockResolvedValueOnce(p);
      await expect(readHistory('fixture', mock)).rejects.toThrow();
    }
  });
  it('ignores test names and exclusions; calculates exact money; blocks other currencies', async () => {
    const rows = await readHistory(
      'fixture',
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          page(
            [
              row(1, 'qa-a', 0.29),
              row(2, 'qa-a', '0.71'),
              row(3, 'Тест', 1000),
              row(4, 'qa-excluded', 500),
              row(5, 'qa-b', 10),
            ],
            1,
            1,
            5,
          ),
        ),
    );
    const ranked = aggregateRub(rows, excludedIds('[4]'));
    expect(ranked).toEqual([
      { name: 'qa-b', amountMinor: 1000 },
      { name: 'qa-a', amountMinor: 100 },
    ]);
    expect(() =>
      aggregateRub([{ ...rows[0], currency: 'USD' }], excludedIds('')),
    ).toThrow();
    expect(() =>
      aggregateRub([{ ...rows[0], amount: 0.001 }], excludedIds('')),
    ).toThrow();
    expect(() => excludedIds('[1,1]')).toThrow();
    const snapshot = publicRanking(ranked, '["qa-a"]', '2026-12-13');
    expect(snapshot.entries).toEqual([{ rank: 1, displayName: 'qa-a' }]);
    expect(JSON.stringify(snapshot)).not.toMatch(
      /amountMinor|qa-b|fixture-token/,
    );
    expect(donationAlertsRanking.parse(snapshot)).toEqual(snapshot);
    expect(donationAlertsRanking.parse(stored)).toEqual(stored);
    expect(publicRanking(ranked, '', '2026-12-13').entries).toEqual([]);
    expect(() =>
      publicRanking(ranked, '["person@example.invalid"]', '2026-12-13'),
    ).toThrow();
  });
});
