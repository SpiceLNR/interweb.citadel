import { describe, expect, it } from 'vitest';
import {
  parseCsv,
  columns,
  typesOf,
  minor,
  calculate,
  publicSnapshot,
  privateRankingSnapshot,
} from '../static/tools/boosty-import/parser.mjs';
import { boostyRanking } from '../src/lib/schemas/support-ranking';
import rankFile from '../content/public/boosty-ranking.json';

const header = '\uFEFF' + columns.join(';');
const line = (
  type: string,
  name: string,
  email: string,
  money: string,
  net = '',
) =>
  [
    '2026-12-12',
    type,
    name,
    email,
    money,
    net,
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
  ].join(';');

describe('local Boosty CSV import', () => {
  it('recognizes the actual empty report', () => {
    expect(parseCsv(header + '\r\n')).toEqual([]);
    expect(boostyRanking.parse(rankFile)).toEqual(rankFile);
  });
  it('supports BOM, quoted delimiters, escaped quotes, and multiline text', () => {
    const rows = parseCsv(
      header +
        '\r\n' +
        line(
          'qa-add',
          '"Name; ""Test""\nMore"',
          'a@example.invalid',
          '12,50',
          '10.00',
        ),
    );
    expect(rows[0].name).toBe('Name; "Test"\nMore');
  });
  it('requires the recognized header and complete correctly quoted rows', () => {
    expect(() => parseCsv('name;money\nA;5')).toThrow();
    expect(() => parseCsv(header + '\ntruncated;row')).toThrow();
    expect(() => parseCsv(header + '\n"unclosed')).toThrow();
  });
  it('uses strict exact money and refuses to guess types or amount columns', () => {
    expect(minor('0.29')).toBe(29);
    expect(minor('-12,20')).toBe(-1220);
    expect(() => minor('1.234')).toThrow();
    const rows = parseCsv(
      header + '\n' + line('qa-unknown', 'x', 'a@example.invalid', '1'),
    );
    expect(() => calculate(rows, 'money', new Map())).toThrow();
    expect(() => calculate(rows, '', new Map())).toThrow();
    expect(() =>
      calculate(
        parseCsv(
          header + '\n' + line('qa-add', 'x', 'a@example.invalid', '-1'),
        ),
        'money',
        new Map([['qa-add', 'add']]),
      ),
    ).toThrow();
  });
  it('sums confirmed types and explicitly subtracts refunds without conflating names', () => {
    const rows = parseCsv(
      [
        header,
        line('qa-add', 'same', 'A@example.invalid', '150.25', '100'),
        line('qa-add', 'renamed', 'a@example.invalid', '20', '15'),
        line('qa-refund', 'same', 'a@example.invalid', '-10', '-5'),
        line('qa-add', 'same', 'b@example.invalid', '70', '60'),
        line('qa-ignore', 'same', 'b@example.invalid', '999', '999'),
        line('qa-add', 'unknown', '', '100', '100'),
      ].join('\n'),
    );
    const modes = new Map([
      ['qa-add', 'add'],
      ['qa-refund', 'subtract'],
      ['qa-ignore', 'ignore'],
    ]);
    expect(typesOf(rows).length).toBe(3);
    const result = calculate(rows, 'money', modes);
    expect(result.candidates.map((c) => c.amount)).toEqual([16025, 7000]);
    expect(result.unresolved).toBe(1);
    expect(result.ignored).toBe(1);
    expect(calculate(rows, 'money', modes)).toEqual(result);
    expect(
      calculate(rows, 'money_without_fee', modes).candidates[0].amount,
    ).toBe(11000);
    const repeated = calculate([...rows, rows[0]], 'money', modes);
    expect(repeated.possibleDuplicates).toBe(1);
  });
  it('exports only five consented public pseudonyms, never identity or money', () => {
    const rows = parseCsv(
      [
        header,
        ...Array.from({ length: 7 }, (_, i) =>
          line(
            'qa-add',
            'private-name',
            'qa' + i + '@example.invalid',
            String(100 - i),
          ),
        ),
      ].join('\n'),
    );
    const result = calculate(rows, 'money', new Map([['qa-add', 'add']]));
    const approvals = new Map(
      result.candidates
        .slice(1)
        .map((candidate, i) => [candidate.email, 'Public ' + i]),
    );
    const snapshot = publicSnapshot(result.candidates, approvals, '2026-12-13');
    expect(snapshot.entries).toHaveLength(5);
    expect(snapshot.entries[0]).toEqual({ rank: 1, displayName: 'Public 0' });
    expect(boostyRanking.parse(snapshot)).toEqual(snapshot);
    expect(JSON.stringify(snapshot)).not.toMatch(
      /private-name|example.invalid|amount|email/,
    );
    expect(
      boostyRanking.safeParse({ ...snapshot, email: 'secret@example.invalid' })
        .success,
    ).toBe(false);
    expect(() =>
      publicSnapshot(
        result.candidates,
        new Map([[result.candidates[0].email, 'a@example.invalid']]),
        '2026-12-13',
      ),
    ).toThrow();
  });
});

it('exports every amount-consented Boosty candidate privately, preserving exact integer amounts and excluding contacts', () => {
  const rows = parseCsv(
    [
      header,
      ...Array.from({ length: 7 }, (_, i) =>
        line(
          'qa-add',
          'private',
          'person' + i + '@example.invalid',
          String(100 - i),
        ),
      ),
    ].join('\n'),
  );
  const result = calculate(rows, 'money', new Map([['qa-add', 'add']]));
  const approvals = new Map(
    result.candidates.map((c, i) => [c.email, 'Alias ' + i]),
  );
  const consents = new Set(result.candidates.slice(0, 6).map((c) => c.email));
  const keys = new Map([[result.candidates[0].email, 'linked-a']]);
  const snap = privateRankingSnapshot(
    result,
    approvals,
    consents,
    keys,
    '2026-12-14',
  );
  expect(snap.entries).toHaveLength(6);
  expect(snap.entries[0]).toEqual({
    displayName: 'Alias 0',
    amountMinor: 10000,
    publishAmount: true,
    identityKey: 'linked-a',
  });
  expect(JSON.stringify(snap)).not.toMatch(/@example|email|private/);
  expect(() =>
    privateRankingSnapshot(
      { ...result, possibleDuplicates: 1 },
      approvals,
      consents,
      keys,
      '2026-12-14',
    ),
  ).toThrow();
  expect(
    privateRankingSnapshot(
      { ...result, unresolved: 1 },
      approvals,
      consents,
      keys,
      '2026-12-14',
    ).coverage,
  ).toBe('partial');
});
