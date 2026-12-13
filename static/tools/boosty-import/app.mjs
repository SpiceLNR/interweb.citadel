import {
  parseCsv,
  typesOf,
  calculate,
  publicSnapshot,
  maxBytes,
} from './parser.mjs';

const el = (id) => document.getElementById(id);
const money = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
});
let rows = [],
  selectors = new Map(),
  result = null,
  approvals = new Map(),
  shown = 0,
  generation = 0;
const hide = (id) => {
  el(id).hidden = true;
};
const show = (id) => {
  el(id).hidden = false;
};
const say = (id, message) => {
  el(id).textContent = message;
};
function make(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}
function invalidateOutput() {
  hide('output');
  el('json').value = '';
  say('output-status', '');
  say('copy-status', '');
}
function invalidateResults() {
  result = null;
  approvals = new Map();
  shown = 0;
  hide('results');
  el('candidates').replaceChildren();
  el('approval').checked = false;
  invalidateOutput();
}
function reset(preserveFile = false) {
  generation++;
  rows = [];
  selectors = new Map();
  if (!preserveFile) el('file').value = '';
  hide('mapping');
  el('types').replaceChildren();
  el('amount').value = '';
  el('confirmed').checked = false;
  el('date').value = '';
  say('status', 'Отчёт не выбран.');
  say('calc-status', '');
  invalidateResults();
}
el('clear').addEventListener('click', () => reset());
el('file').addEventListener('change', async () => {
  const file = el('file').files?.[0];
  reset(true);
  if (!file) return;
  const token = generation;
  try {
    if (file.size > maxBytes) throw Error('Файл больше 10 МБ.');
    const raw = await file.text();
    if (token !== generation) return;
    rows = parseCsv(raw);
    if (!rows.length) {
      say(
        'status',
        'Заголовок Boosty распознан. В отчёте 0 операций; сохранять рейтинг пока нечего.',
      );
      return;
    }
    say('status', 'Заголовок распознан. Строк: ' + rows.length + '.');
    for (const [type, count] of typesOf(rows)) {
      const label = make(
        'label',
        'Тип: ' + (type || '(пустой)') + ' · ' + count + ' строк',
      );
      const select = make('select');
      for (const [value, title] of [
        ['', 'Выберите действие'],
        ['add', 'Поддержка — прибавить'],
        ['subtract', 'Возврат — вычесть'],
        ['ignore', 'Не учитывать'],
      ]) {
        const opt = make('option', title);
        opt.value = value;
        select.append(opt);
      }
      selectors.set(type, select);
      label.append(select);
      el('types').append(label);
      select.addEventListener('change', () => {
        el('confirmed').checked = false;
        invalidateResults();
      });
    }
    show('mapping');
  } catch (e) {
    if (token === generation) say('status', e.message);
  }
});
el('amount').addEventListener('change', () => {
  el('confirmed').checked = false;
  invalidateResults();
});
el('confirmed').addEventListener('change', invalidateResults);
function masked(email) {
  const [local, domain] = email.split('@');
  return local.slice(0, 2) + '…@' + domain.slice(0, 2) + '…';
}
function renderMore() {
  if (!result) return;
  const end = Math.min(shown + 50, result.candidates.length);
  for (; shown < end; shown++) {
    const candidate = result.candidates[shown];
    const row = make('div');
    row.className = 'candidate';
    row.append(
      make(
        'strong',
        shown + 1 + '. ' + (candidate.names.join(' / ') || 'Без имени'),
      ),
    );
    row.append(
      make(
        'p',
        masked(candidate.email) + ' · ' + money.format(candidate.amount / 100),
      ),
    );
    const label = make('label', 'Разрешённый публичный псевдоним');
    const input = make('input');
    input.type = 'text';
    input.maxLength = 60;
    input.autocomplete = 'off';
    input.value = approvals.get(candidate.email) ?? '';
    label.append(input);
    row.append(label);
    const permit = make('label', '');
    permit.className = 'check';
    const checkbox = make('input');
    checkbox.type = 'checkbox';
    permit.append(
      checkbox,
      document.createTextNode('Разрешено включить в рейтинг'),
    );
    row.append(permit);
    const change = () => {
      if (checkbox.checked) approvals.set(candidate.email, input.value);
      else approvals.delete(candidate.email);
      el('approval').checked = false;
      invalidateOutput();
    };
    checkbox.addEventListener('change', change);
    input.addEventListener('input', change);
    el('candidates').append(row);
  }
  el('more').hidden = shown >= result.candidates.length;
}
el('more').addEventListener('click', renderMore);
el('calculate').addEventListener('click', () => {
  invalidateResults();
  try {
    if (!el('confirmed').checked)
      throw Error('Сначала подтвердите правила расчёта.');
    result = calculate(
      rows,
      el('amount').value,
      new Map([...selectors].map(([type, select]) => [type, select.value])),
    );
    say('calc-status', 'Расчёт выполнен.');
    say(
      'summary',
      'Кандидатов с положительной суммой: ' +
        result.candidates.length +
        '. Исключённых по типу строк: ' +
        result.ignored +
        '. Без надёжной привязки к человеку (исключены): ' +
        result.unresolved +
        '. Возможных дублей в исходном отчёте: ' +
        result.possibleDuplicates +
        '. Возможные дубли не удаляются автоматически — у CSV нет ID операции. Проверьте отчёт перед сохранением.',
    );
    // Local calendar date; the owner can correct it to the actual source date.
    el('date').value = new Intl.DateTimeFormat('sv-SE').format(new Date());
    show('results');
    renderMore();
  } catch (e) {
    say('calc-status', e.message);
  }
});
el('date').addEventListener('change', () => {
  el('approval').checked = false;
  invalidateOutput();
});
el('approval').addEventListener('change', invalidateOutput);
el('prepare').addEventListener('click', () => {
  invalidateOutput();
  try {
    if (!result || !el('approval').checked)
      throw Error('Подтвердите проверку и разрешение на публикацию.');
    if (
      !el('date').validity.valid ||
      !/^\d{4}-\d{2}-\d{2}$/.test(el('date').value)
    )
      throw Error('Укажите дату отчёта.');
    const json = publicSnapshot(result.candidates, approvals, el('date').value);
    if (!json.entries.length)
      throw Error(
        'Нет подтверждённых публичных имён. Пустой отчёт не заменит существующий рейтинг.',
      );
    el('json').value = JSON.stringify(json, null, 2) + '\n';
    say(
      'output-status',
      'Подготовлено ' + json.entries.length + ' мест. Проверьте JSON ниже.',
    );
    show('output');
  } catch (e) {
    say('output-status', e.message);
  }
});
el('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(el('json').value);
    say('copy-status', 'JSON скопирован.');
  } catch {
    el('json').select();
    say('copy-status', 'Выделен текст. Скопируйте его Ctrl+C.');
  }
});
el('download').addEventListener('click', () => {
  const url = URL.createObjectURL(
    new Blob([el('json').value], { type: 'application/json' }),
  );
  const a = make('a');
  a.href = url;
  a.download = 'boosty-ranking.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
window.addEventListener('pagehide', () => reset());
