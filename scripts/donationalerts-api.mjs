// DonationAlerts official read-only, paginated API. All raw records stay in memory.
import { approvedNames, rubMinor } from './donate-stream-widget.mjs';
export const endpoint =
  'https://www.donationalerts.com/api/v1/alerts/donations';
const MAX_PAGES = 100;
const MAX_BYTES = 2_000_000;

/** @param {unknown} value */
function safeInteger(value) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

/** @param {string} token @param {typeof fetch} request */
export async function readHistory(token, request = fetch) {
  if (!token || !/^[\x21-\x7e]+$/.test(token)) throw Error('Invalid token');
  const seen = new Set();
  const rows = [];
  let total = null;
  let last = null;
  for (let page = 1; page <= MAX_PAGES; page++) {
    // Do not follow API-provided URLs or redirects with a bearer credential.
    const response = await request(endpoint + '?page=' + page, {
      method: 'GET',
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw Error('API request failed');
    const body = await response.text();
    if (body.length > MAX_BYTES) throw Error('Response too large');
    const result = JSON.parse(body);
    const meta = result?.meta;
    if (
      !Array.isArray(result?.data) ||
      !safeInteger(meta?.total) ||
      !safeInteger(meta?.last_page) ||
      meta.last_page < 1 ||
      meta.last_page > MAX_PAGES ||
      meta.current_page !== page ||
      !safeInteger(meta.per_page) ||
      meta.per_page < 1 ||
      result.data.length > meta.per_page ||
      (last !== null && last !== meta.last_page) ||
      (total !== null && total !== meta.total)
    )
      throw Error('Unknown or inconsistent API pagination');
    total = meta.total;
    last = meta.last_page;
    for (const row of result.data) {
      if (
        !safeInteger(row?.id) ||
        row.id === 0 ||
        seen.has(row.id) ||
        typeof row.name !== 'string' ||
        !(typeof row.username === 'string' || row.username === null) ||
        typeof row.currency !== 'string' ||
        !(typeof row.amount === 'number' || typeof row.amount === 'string')
      )
        throw Error('Unknown or duplicate record');
      seen.add(row.id);
      // Drop messages, times, profile details and all unused fields immediately.
      rows.push({
        id: row.id,
        type: row.name,
        username: row.username,
        currency: row.currency,
        amount: row.amount,
      });
    }
    if (page === last) {
      if (rows.length !== total) throw Error('Incomplete history');
      return rows;
    }
    if (!result.data.length) throw Error('Unexpected empty page');
  }
  throw Error('Too many pages');
}

/** @param {string} name */
function testName(name) {
  return ['тест', 'test', 'interweb_test'].includes(
    name.trim().toLocaleLowerCase(),
  );
}
/** @param {string} raw */
export function excludedIds(raw) {
  if (!raw.trim()) return new Set();
  const values = JSON.parse(raw);
  if (
    !Array.isArray(values) ||
    values.some((v) => !safeInteger(v) || v === 0) ||
    new Set(values).size !== values.length
  )
    throw Error('Invalid exclusions');
  return new Set(values);
}

/**
 * Aggregate only exact named pseudonyms; do not equate account identities.
 * No exchange rates are assumed. Records with other currencies block a ranking.
 * @param {Awaited<ReturnType<typeof readHistory>>} rows
 * @param {Set<number>} exclusions
 */
export function aggregateRub(rows, exclusions) {
  const sums = new Map();
  for (const row of rows) {
    if (row.type !== 'donation' || exclusions.has(row.id)) continue;
    const name = row.username;
    if (!name || !name.trim() || testName(name)) continue;
    if (row.currency !== 'RUB') throw Error('Mixed or unknown currency');
    const amount = String(row.amount);
    if (!/^\d+(?:\.\d{1,2})?$/.test(amount)) throw Error('Invalid amount');
    const next = (sums.get(name) ?? 0) + rubMinor(amount + ' ₽');
    if (!Number.isSafeInteger(next)) throw Error('Amount overflow');
    sums.set(name, next);
  }
  return [...sums.entries()]
    .map(([name, amountMinor]) => ({ name, amountMinor }))
    .sort(
      (a, b) =>
        b.amountMinor - a.amountMinor || a.name.localeCompare(b.name, 'en'),
    );
}

/** @param {ReturnType<typeof aggregateRub>} ranked @param {string} approvalsJson @param {string} asOf */
export function publicRanking(ranked, approvalsJson, asOf) {
  const approved = approvedNames(approvalsJson);
  return {
    source: 'donationalerts',
    period: 'all-time',
    asOf,
    entries: ranked
      .filter((row) => approved.has(row.name))
      .slice(0, 5)
      .map((row, i) => ({ rank: i + 1, displayName: row.name })),
  };
}
