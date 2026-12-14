// DonationAlerts official read-only, paginated API. All raw records stay in memory.
import { approvedNames, rubMinor } from './donate-stream-widget.mjs';
export const endpoint =
  'https://www.donationalerts.com/api/v1/alerts/donations';
const MAX_PAGES = 100;
const MAX_BYTES = 2_000_000;

const safeMessages = Object.freeze({
  TOKEN_FORMAT: 'Stored token has an invalid format.',
  NETWORK: 'Network failure, timeout or unexpected redirect.',
  HTTP_401: 'HTTP 401: access token rejected or expired.',
  HTTP_403: 'HTTP 403: access denied by API.',
  HTTP_429: 'HTTP 429: request rate limited.',
  HTTP_OTHER: 'API returned another unsuccessful HTTP status.',
  RESPONSE_SIZE: 'API response exceeded the safety limit.',
  JSON: 'API response is not valid JSON.',
  DATA_SHAPE: 'API returned an unexpected data list.',
  META_SHAPE: 'API pagination metadata is missing or invalid.',
  META_INCONSISTENT:
    'Pagination changed during the request or exceeded the limit.',
  ROW: 'API record shape was unexpected or repeated.',
  INCOMPLETE: 'History is incomplete.',
});
export class ApiDiagnostic extends Error {
  /** @param {keyof typeof safeMessages} code */
  constructor(code) {
    super(safeMessages[code]);
    this.code = code;
  }
}
/** @param {unknown} error */
export function diagnosticMessage(error) {
  return error instanceof ApiDiagnostic
    ? safeMessages[error.code]
    : 'Unexpected local error.';
}

/** @param {unknown} value */
function safeInteger(value) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

/** @param {string} token @param {typeof fetch} request */
export async function readHistory(token, request = fetch) {
  if (!token || !/^[\x21-\x7e]+$/.test(token))
    throw new ApiDiagnostic('TOKEN_FORMAT');
  const seen = new Set();
  const rows = [];
  let total = null;
  let last = null;
  for (let page = 1; page <= MAX_PAGES; page++) {
    // Do not follow API-provided URLs or redirects with a bearer credential.
    let response;
    try {
      response = await request(endpoint + '?page=' + page, {
        method: 'GET',
        headers: {
          Authorization: 'Bearer ' + token,
          Accept: 'application/json',
        },
        redirect: 'error',
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      throw new ApiDiagnostic('NETWORK');
    }
    if (!response.ok) {
      const code =
        response.status === 401
          ? 'HTTP_401'
          : response.status === 403
            ? 'HTTP_403'
            : response.status === 429
              ? 'HTTP_429'
              : 'HTTP_OTHER';
      throw new ApiDiagnostic(code);
    }
    let body;
    try {
      body = await response.text();
    } catch {
      throw new ApiDiagnostic('NETWORK');
    }
    if (body.length > MAX_BYTES) throw new ApiDiagnostic('RESPONSE_SIZE');
    let result;
    try {
      result = JSON.parse(body);
    } catch {
      throw new ApiDiagnostic('JSON');
    }
    if (!Array.isArray(result?.data)) throw new ApiDiagnostic('DATA_SHAPE');
    const meta = result?.meta;
    if (
      !safeInteger(meta?.total) ||
      !safeInteger(meta?.last_page) ||
      meta.last_page < 1 ||
      !safeInteger(meta.current_page) ||
      !safeInteger(meta.per_page) ||
      meta.per_page < 1
    )
      throw new ApiDiagnostic('META_SHAPE');
    if (
      meta.last_page > MAX_PAGES ||
      meta.current_page !== page ||
      result.data.length > meta.per_page ||
      (last !== null && last !== meta.last_page) ||
      (total !== null && total !== meta.total)
    )
      throw new ApiDiagnostic('META_INCONSISTENT');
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
        throw new ApiDiagnostic('ROW');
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
      if (rows.length !== total) throw new ApiDiagnostic('INCOMPLETE');
      return rows;
    }
    if (!result.data.length) throw new ApiDiagnostic('INCOMPLETE');
  }
  throw new ApiDiagnostic('META_INCONSISTENT');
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
