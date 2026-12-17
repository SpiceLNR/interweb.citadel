// Read only the rendered, visible statistics widget, not undocumented endpoints.
// This module never writes raw names, amounts or credentials to disk.
/** @typedef {{name:string,amountText:string}} WidgetRow */
/** @typedef {{name:string,amountMinor:number}} RankedRow */
/** @param {string} raw */
export function widgetUrl(raw) {
  const url = new URL(raw);
  if (
    url.protocol !== 'https:' ||
    url.hostname !== 'donate.stream' ||
    url.port ||
    url.username ||
    url.password ||
    url.hash ||
    !['/widget-stats', '/widget-stats/'].includes(url.pathname) ||
    url.searchParams.getAll('uid').length !== 1 ||
    url.searchParams.getAll('token').length !== 1 ||
    [...url.searchParams.keys()].some(
      (key) => !['uid', 'token'].includes(key),
    ) ||
    !url.searchParams.get('uid') ||
    !url.searchParams.get('token')
  )
    throw Error('Неверный адрес виджета статистики.');
  return url;
}

/** In browser context: locate the observed animated-letter spans and verify each
 * pair appears in a single visible row with the observed separator. */
export function renderedWidgetRows() {
  const groups = [
    ...new Set(
      Array.from(document.querySelectorAll('span.anim-letter'))
        .filter(
          (e) =>
            e.getClientRects().length > 0 &&
            getComputedStyle(e).visibility !== 'hidden',
        )
        .map((e) => e.parentElement),
    ),
  ].filter((e) => e !== null);
  if (groups.length === 0) return { state: 'empty', rows: [] };
  if (groups.length % 2 !== 0) return { state: 'unknown', rows: [] };
  /** @type {WidgetRow[]} */
  const rows = [];
  /** @param {string} text */
  const normal = (text) => text.replace(/\s+/gu, ' ').trim();
  for (let i = 0; i < groups.length; i += 2) {
    const name = groups[i],
      amount = groups[i + 1];
    const nameText = name.textContent ?? '',
      amountText = amount.textContent ?? '';
    let row = name.parentElement;
    while (row && !row.contains(amount)) row = row.parentElement;
    if (
      !row ||
      row === document.body ||
      row === document.documentElement ||
      normal(row.textContent ?? '') !== normal(nameText + ' — ' + amountText)
    )
      return { state: 'unknown', rows: [] };
    rows.push({ name: nameText.trim(), amountText: amountText.trim() });
  }
  return { state: 'visible', rows };
}

/** @param {string} raw */
export function rubMinor(raw) {
  // Accept RUB with nbsp/ordinary grouping and decimal separator; reject other currencies.
  const text = raw.trim();
  const match =
    /^(\d+|\d{1,3}(?:[\s\u00a0\u202f]\d{3})+)(?:[.,](\d{1,2}))?\s*₽$/u.exec(
      text,
    );
  if (!match) throw Error('Неизвестный формат суммы или валюты.');
  const minor =
    Number(match[1].replace(/\s/gu, '')) * 100 +
    Number((match[2] ?? '').padEnd(2, '0'));
  if (!Number.isSafeInteger(minor) || minor <= 0)
    throw Error('Недопустимая сумма.');
  return minor;
}
/** @param {string} name */
function validName(name) {
  return (
    name === name.trim() &&
    name.length > 0 &&
    name.length <= 60 &&
    !/[@\p{Cc}\p{Cf}]/u.test(name) &&
    !/https?:\/\/|www\./i.test(name)
  );
}
/** @param {string} name */
function isTest(name) {
  return ['тест', 'test', 'interweb_test'].includes(
    name.trim().toLocaleLowerCase(),
  );
}

/** @param {WidgetRow[]} rows @returns {RankedRow[]} */
export function rankRows(rows) {
  const seen = new Set();
  /** @type {RankedRow[]} */
  const ranked = [];
  for (const row of rows) {
    if (isTest(row.name)) continue;
    if (!row.name.trim() || seen.has(row.name.toLocaleLowerCase()))
      throw Error('Дублирующееся или пустое имя.');
    seen.add(row.name.toLocaleLowerCase());
    ranked.push({ name: row.name, amountMinor: rubMinor(row.amountText) });
  }
  return ranked.sort(
    (a, b) => b.amountMinor - a.amountMinor || a.name.localeCompare(b.name),
  );
}

/** @param {string} raw @returns {Set<string>} */
export function approvedNames(raw) {
  if (!raw.trim()) return new Set();
  const data = JSON.parse(raw);
  if (
    !Array.isArray(data) ||
    data.some(
      (name) => typeof name !== 'string' || !validName(name) || isTest(name),
    ) ||
    new Set(data.map((name) => name.toLocaleLowerCase())).size !== data.length
  )
    throw Error('Неверный список разрешённых публичных псевдонимов.');
  return new Set(data);
}
/** @param {RankedRow[]} ranking @param {Set<string>} approvals @param {string} asOf */
export function publicSnapshot(ranking, approvals, asOf) {
  return {
    source: 'donate-stream',
    period: 'all-time',
    asOf,
    entries: ranking
      .filter(
        ({ name }) => approvals.has(name) && validName(name) && !isTest(name),
      )
      .slice(0, 5)
      .map(({ name }, i) => ({ rank: i + 1, displayName: name })),
  };
}
