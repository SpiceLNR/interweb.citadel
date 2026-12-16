import { z } from 'zod';
const consent = z.strictObject({
  sourceId: z.string().trim().min(1).max(128),
  displayName: z.string().min(1).max(60),
  publishAmount: z.literal(true),
  identityKey: z
    .string()
    .regex(/^[a-zA-Z0-9_-]{1,64}$/)
    .optional(),
});
/**
 * @typedef {{key:string,name:string}} Person
 * @typedef {Map<string,Person>} Allow
 * @typedef {Person & {currency:string,minor:bigint}} Payment
 * @typedef {{entries:{displayName:string,rank:number,amountMinor:number}[],asOf:string|null,rateDate:string|null,coverage:string,source:string,period:string}} Prior
 */
/** @type {('donationalerts'|'donate-stream')[]} */
const kinds = ['donationalerts', 'donate-stream'];
/** @param {string} [raw] */
export function permissions(raw) {
  const lists = z
    .strictObject({
      donationalerts: z.array(consent).default([]),
      'donate-stream': z.array(consent).default([]),
    })
    .parse(JSON.parse(raw || '{}'));
  const names = new Map(),
    keys = new Map();
  return Object.fromEntries(
    kinds.map((k) => {
      const map = new Map();
      for (const a of lists[k]) {
        const key = a.identityKey
          ? 'linked:' + a.identityKey
          : k + ':' + a.sourceId;
        const alias = a.displayName.normalize('NFC').toLowerCase();
        if (
          map.has(a.sourceId) ||
          (names.has(alias) && names.get(alias) !== key) ||
          (keys.has(key) && keys.get(key) !== a.displayName)
        )
          throw Error('Ambiguous consent');
        names.set(alias, key);
        keys.set(key, a.displayName);
        map.set(a.sourceId, { key, name: a.displayName });
      }
      return [k, map];
    }),
  );
}

// Convert only authorised totals. Nominal can be 10, 100, 1000, etc.
/** @param {string} xml @param {string} today */
export function rates(xml, today) {
  if (xml.length > 500000 || /<!DOCTYPE|<!ENTITY/i.test(xml))
    throw Error('Invalid rate data');
  const m = /<ValCurs\b[^>]*\bDate="(\d\d)\.(\d\d)\.(\d{4})"/.exec(xml);
  if (!m) throw Error('Missing rate date');
  const date = z.iso.date().parse([m[3], m[2], m[1]].join('-'));
  if (date > today || Date.parse(today) - Date.parse(date) > 14 * 86400000)
    throw Error('Stale rates');
  /** @type {Map<string,[bigint,bigint]>} */
  const table = new Map();
  for (const [, block] of xml.matchAll(
    /<Valute\b[^>]*>([\s\S]*?)<\/Valute>/g,
  )) {
    const code = /<CharCode>([A-Z]{3})<\/CharCode>/.exec(block)?.[1];
    const nominal = /<Nominal>([1-9]\d*)<\/Nominal>/.exec(block)?.[1];
    const price = /<Value>(\d+),(\d{1,10})<\/Value>/.exec(block);
    if (!code || !nominal || !price || table.has(code)) throw Error('Bad rate');
    const n = BigInt(price[1] + price[2]);
    if (!n) throw Error('Zero rate');
    table.set(code, [n, BigInt(nominal) * 10n ** BigInt(price[2].length)]);
  }
  return { date, table };
}

/**
 * @param {{id:number,username:string|null,type:string,amount:string|number,currency:string}[]} rows
 * @param {Allow} allow
 * @param {Set<number>} excluded
 */
export function alerts(rows, allow, excluded) {
  return rows.flatMap((r) => {
    if (
      r.type !== 'donation' ||
      excluded.has(r.id) ||
      !r.username ||
      /^(test|тест|interweb_test)$/i.test(r.username.trim())
    )
      return [];
    const person = allow.get(r.username);
    if (!person) return [];
    const m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(r.amount));
    if (
      !m ||
      !/^[A-Z]{3}$/.test(r.currency) ||
      new Intl.NumberFormat('en', {
        style: 'currency',
        currency: r.currency,
      }).resolvedOptions().maximumFractionDigits !== 2
    )
      throw Error('Bad payment');
    const minor = BigInt(m[1]) * 100n + BigInt((m[2] || '').padEnd(2, '0'));
    if (minor <= 0n) throw Error('Invalid amount');
    return [{ ...person, minor, currency: r.currency }];
  });
}

/** @param {{name:string,amountMinor:number}[]} rows @param {Allow} allow */
export function widget(rows, allow) {
  return rows.flatMap((r) => {
    const person = allow.get(r.name);
    return person
      ? [{ ...person, minor: BigInt(r.amountMinor), currency: 'RUB' }]
      : [];
  });
}

/**
 * @param {Record<string,Payment[]|null>} inputs
 * @param {Record<string,Allow>} allow
 * @param {string} today
 * @param {Prior|null} prior
 * @param {ReturnType<typeof rates>|null} [fx]
 * @returns {Prior}
 */
export function donorTop(inputs, allow, today, prior, fx) {
  // A blank widget is not a verified empty list. Never drop a known
  // contribution when a participating service fails. Respect withdrawals.
  const allowedNames = new Set(
    kinds.flatMap((k) => [...allow[k].values()].map((a) => a.name)),
  );
  const missing = kinds.some((k) => inputs[k] == null && allow[k].size);
  const old =
    prior?.entries.filter((x) => allowedNames.has(x.displayName)) ?? [];
  if (prior && missing && old.length) {
    return {
      ...prior,
      coverage: 'partial',
      entries: old.map((x, i) => ({ ...x, rank: i + 1 })),
    };
  }
  /** @type {Prior} */
  const unavailable = {
    source: 'donors',
    period: 'all-time',
    coverage: 'unavailable',
    entries: [],
    asOf: null,
    rateDate: null,
  };
  if (kinds.every((k) => inputs[k] == null)) return unavailable;
  const totals = new Map();
  let rateDate = null;
  for (const k of kinds)
    for (const row of inputs[k] ?? []) {
      let amount = row.minor;
      if (row.currency !== 'RUB') {
        const rate = fx?.table.get(row.currency);
        if (!fx || !rate) throw Error('Rate not available');
        const [n, d] = rate;
        amount = (amount * n * 2n + d) / (d * 2n);
        rateDate = fx.date;
      }
      const sum = (totals.get(row.key)?.amount ?? 0n) + amount;
      if (sum > BigInt(Number.MAX_SAFE_INTEGER)) throw Error('Amount overflow');
      totals.set(row.key, { displayName: row.name, amount: sum });
    }
  const entries = [...totals.values()]
    .filter((x) => x.amount > 0n)
    .sort((a, b) =>
      a.amount === b.amount
        ? a.displayName.localeCompare(b.displayName, 'en')
        : a.amount > b.amount
          ? -1
          : 1,
    )
    .slice(0, 5)
    .map((x, i) => ({
      displayName: x.displayName,
      rank: i + 1,
      amountMinor: Number(x.amount),
    }));
  // The widget exposes only a limited list, even after verification.
  return {
    ...unavailable,
    coverage: 'partial',
    asOf: today,
    rateDate,
    entries,
  };
}
