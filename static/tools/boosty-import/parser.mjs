// Standalone, local-only reader for the confirmed Boosty CSV header.
// Unknown event codes and amount semantics must be confirmed by the operator.
export const columns = [
  'time',
  'type',
  'name',
  'email',
  'money',
  'money_without_fee',
  'is_with_fee',
  'new_level',
  'old_level',
  'period',
  'post',
  'dialog',
  'message_time',
  'target',
  'payout_system',
  'payout_destination',
];
export const maxBytes = 10 * 1024 * 1024;

/** @param {string} source @returns {Record<string,string>[]} */
export function parseCsv(source) {
  const text = source.replace(/^\uFEFF/, '');
  if (text.length > maxBytes) throw Error('Файл больше 10 МБ.');
  /** @type {string[][]} */
  const rows = [];
  /** @type {string[]} */
  let row = [];
  let field = '',
    quoted = false,
    closed = false;
  function cell() {
    row.push(field);
    field = '';
    closed = false;
  }
  function line() {
    cell();
    if (row.some((value) => value !== '')) rows.push(row);
    row = [];
    if (rows.length > 50001) throw Error('Слишком много строк (более 50 000).');
  }
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
        closed = true;
      } else field += c;
    } else if (c === ';') cell();
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      line();
    } else if (c === '"' && !field && !closed) quoted = true;
    else if (closed || c === '"') throw Error('Некорректные кавычки CSV.');
    else field += c;
  }
  if (quoted) throw Error('Незакрытые кавычки CSV.');
  if (row.length || field || closed) line();
  const header = rows.shift();
  if (
    !header ||
    new Set(header).size !== header.length ||
    !columns.every((key) => header.includes(key))
  )
    throw Error(
      'Не найден подтверждённый заголовок stat-all.csv. Проверьте полный отчёт Boosty.',
    );
  return rows.map((data, i) => {
    if (data.length !== header.length)
      throw Error('Неверное число столбцов в строке ' + (i + 2) + '.');
    return Object.fromEntries(header.map((key, j) => [key, data[j]]));
  });
}

/** @param {Record<string,string>[]} rows */
export function typesOf(rows) {
  /** @type {Map<string,number>} */
  const counts = new Map();
  for (const row of rows) counts.set(row.type, (counts.get(row.type) ?? 0) + 1);
  return [...counts.entries()].sort(([a], [b]) => a.localeCompare(b));
}

// Strict signed RUB decimal -> integer kopecks. Reject ambiguous thousands and precision.
/** @param {string} value */
export function minor(value) {
  const match = /^([+-]?)(\d+)(?:[.,](\d{1,2}))?$/.exec(value.trim());
  if (!match) throw Error('Неверный формат суммы.');
  const amount =
    Number(match[2]) * 100 + Number((match[3] ?? '').padEnd(2, '0'));
  if (!Number.isSafeInteger(amount))
    throw Error('Сумма за пределами точного расчёта.');
  return match[1] === '-' ? -amount : amount;
}

/**
 * @param {Record<string,string>[]} rows
 * @param {string} amountField
 * @param {Map<string,string>} mapping
 */
export function calculate(rows, amountField, mapping) {
  if (!['money', 'money_without_fee'].includes(amountField))
    throw Error('Выберите поле суммы.');
  /** @type {Map<string,{amount:number,names:Set<string>}>} */
  const groups = new Map();
  let ignored = 0,
    unresolved = 0;
  const fingerprints = new Set();
  let possibleDuplicates = 0;
  for (const [i, row] of rows.entries()) {
    const mode = mapping.get(row.type);
    if (!mode || !['add', 'subtract', 'ignore'].includes(mode))
      throw Error('Не все типы операций подтверждены.');
    if (mode === 'ignore') {
      ignored++;
      continue;
    }
    let value;
    try {
      value = minor(row[amountField]);
    } catch {
      throw Error('Неверная сумма в строке ' + (i + 2) + '.');
    }
    if (mode === 'add' && value < 0)
      throw Error(
        'Отрицательная сумма в операции поддержки, строка ' + (i + 2) + '.',
      );
    const email = row.email.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+$/.test(email)) {
      unresolved++;
      continue;
    }
    // Only detect identical rows. No transaction identifier or reliable way to deduplicate within one file.
    const fingerprint = JSON.stringify(columns.map((key) => row[key]));
    if (fingerprints.has(fingerprint)) possibleDuplicates++;
    fingerprints.add(fingerprint);
    const item = groups.get(email) ?? { amount: 0, names: new Set() };
    item.amount += mode === 'subtract' ? -Math.abs(value) : value;
    if (!Number.isSafeInteger(item.amount))
      throw Error('Итог за пределами точного расчёта.');
    if (row.name.trim()) item.names.add(row.name.trim());
    groups.set(email, item);
  }
  const candidates = [...groups]
    .filter(([, item]) => item.amount > 0)
    .sort(([a, x], [b, y]) => y.amount - x.amount || a.localeCompare(b))
    .map(([email, item]) => ({
      email,
      amount: item.amount,
      names: [...item.names],
    }));
  return { candidates, ignored, unresolved, possibleDuplicates };
}

/** @param {unknown} name */
export function validName(name) {
  return (
    typeof name === 'string' &&
    name === name.trim() &&
    name.length > 0 &&
    name.length <= 60 &&
    !/[@\p{Cc}\p{Cf}]/u.test(name) &&
    !/https?:\/\/|www\./i.test(name)
  );
}

// The only export: a sanitized, rank-only public snapshot.
/**
 * @param {{email:string,amount:number,names:string[]}[]} candidates
 * @param {Map<string,string>} approvals
 * @param {string} date
 */
export function publicSnapshot(candidates, approvals, date) {
  const entries = [];
  const names = new Set();
  for (const candidate of candidates) {
    if (!approvals.has(candidate.email)) continue;
    const displayName = (approvals.get(candidate.email) ?? '').trim();
    if (!validName(displayName))
      throw Error('Введите публичный псевдоним без контактов (1–60 символов).');
    if (names.has(displayName.toLocaleLowerCase()))
      throw Error('Два одинаковых публичных псевдонима. Уточните их.');
    names.add(displayName.toLocaleLowerCase());
    entries.push({ rank: entries.length + 1, displayName });
    if (entries.length === 5) break;
  }
  return { source: 'boosty', period: 'all-time', asOf: date, entries };
}

// Private import for the combined ranking. Export every amount-consented alias
// before cross-platform ranking; do not include account identifiers or raw rows.
/**
 * @param {{possibleDuplicates:number,unresolved:number,candidates:{email:string,amount:number}[]}} result
 * @param {Map<string,string>} approvals
 * @param {Set<string>} amountConsents
 * @param {Map<string,string>} identityKeys
 * @param {string} date
 */
export function privateRankingSnapshot(
  result,
  approvals,
  amountConsents,
  identityKeys,
  date,
) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/u.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    throw Error('Укажите действительную дату полного отчёта.');
  if (result.possibleDuplicates)
    throw Error('Сначала устраните возможные повторные операции в отчёте.');
  const entries = [],
    names = new Set();
  for (const candidate of result.candidates) {
    if (!approvals.has(candidate.email) || !amountConsents.has(candidate.email))
      continue;
    const displayName = (approvals.get(candidate.email) ?? '').trim();
    const identityKey = (identityKeys.get(candidate.email) ?? '').trim();
    if (
      !validName(displayName) ||
      ['test', 'тест', 'interweb_test'].includes(
        displayName.toLocaleLowerCase(),
      ) ||
      names.has(displayName.normalize('NFC').toLocaleLowerCase()) ||
      !Number.isSafeInteger(candidate.amount) ||
      candidate.amount <= 0 ||
      (identityKey && !/^[A-Za-z0-9_-]{1,64}$/u.test(identityKey))
    )
      throw Error(
        'Проверьте разрешённые псевдонимы, суммы и коды объединения.',
      );
    names.add(displayName.normalize('NFC').toLocaleLowerCase());
    entries.push({
      displayName,
      amountMinor: candidate.amount,
      publishAmount: true,
      ...(identityKey ? { identityKey } : {}),
    });
  }
  return {
    source: 'boosty',
    period: 'all-time',
    coverage: result.unresolved ? 'partial' : 'complete',
    asOf: date,
    entries,
  };
}
