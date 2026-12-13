import { describe, expect, it } from 'vitest';
import {
  approvedNames,
  publicSnapshot,
  rankRows,
  rubMinor,
  widgetUrl,
} from '../scripts/donate-stream-widget.mjs';
import { donateStreamRanking } from '../src/lib/schemas/support-ranking';
import stored from '../content/public/donate-stream-ranking.json';

describe('Donate.Stream widget ranking', () => {
  it('allows only the confirmed HTTPS statistics widget route', () => {
    expect(
      widgetUrl('https://donate.stream/widget-stats?uid=qa&token=fixture')
        .pathname,
    ).toBe('/widget-stats');
    for (const raw of [
      'https://example.invalid/widget-stats?uid=qa&token=fixture',
      'http://donate.stream/widget-stats?uid=qa&token=fixture',
      'https://donate.stream/widget-alert?uid=qa&token=fixture',
      'https://donate.stream/widget-stats?uid=qa',
      'https://donate.stream/widget-stats?uid=qa&token=fixture&token=repeat',
    ])
      expect(() => widgetUrl(raw)).toThrow();
  });
  it('uses exact kopecks; refuses ambiguous and non-RUB amounts', () => {
    expect(rubMinor('100₽')).toBe(10000);
    expect(rubMinor('1 234,56 ₽')).toBe(123456);
    expect(rubMinor('0.29 ₽')).toBe(29);
    for (const value of ['1,234 ₽', '50 USD', '-100₽', '0₽', '1 23₽'])
      expect(() => rubMinor(value)).toThrow();
  });
  it('ranks current rows, removes reserved test names, and fails on ambiguous duplicate named rows', () => {
    const ranking = rankRows([
      { name: 'Тест', amountText: '100₽' },
      { name: 'qa-local-A', amountText: '500₽' },
      { name: 'qa-local-B', amountText: '1000₽' },
    ]);
    expect(ranking).toEqual([
      { name: 'qa-local-B', amountMinor: 100000 },
      { name: 'qa-local-A', amountMinor: 50000 },
    ]);
    expect(rankRows([])).toEqual([]);
    expect(() =>
      rankRows([
        { name: 'qa-a', amountText: '100₽' },
        { name: 'qa-a', amountText: '200₽' },
      ]),
    ).toThrow();
  });
  it('only generates a rank-only public snapshot from explicitly approved names', () => {
    const ranked = rankRows(
      Array.from({ length: 7 }, (_, i) => ({
        name: 'public-' + i,
        amountText: 700 - i + '₽',
      })),
    );
    const allowed = approvedNames(
      JSON.stringify(ranked.slice(1).map((x) => x.name)),
    );
    const result = publicSnapshot(ranked, allowed, '2026-12-13');
    expect(result.entries).toHaveLength(5);
    expect(result.entries[0]).toEqual({ rank: 1, displayName: 'public-1' });
    expect(donateStreamRanking.parse(result)).toEqual(result);
    expect(JSON.stringify(result)).not.toMatch(/amountMinor|public-0|token/);
    expect(
      publicSnapshot(ranked, approvedNames(''), '2026-12-13').entries,
    ).toEqual([]);
    expect(donateStreamRanking.parse(stored)).toEqual(stored);
    expect(
      donateStreamRanking.safeParse({ ...result, money: 100 }).success,
    ).toBe(false);
    expect(() => approvedNames('["someone@example.invalid"]')).toThrow();
    expect(() => approvedNames('["Тест"]')).toThrow();
  });
});
