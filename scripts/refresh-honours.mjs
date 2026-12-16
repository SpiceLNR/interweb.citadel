import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { supportHonours } from '../src/lib/schemas/support-ranking.ts';
import { installHonours } from './sync-support-honours.mjs';
import {
  permissions,
  alerts,
  widget,
  donorTop,
  rates,
} from './donor-totals.mjs';
import { readHistory, excludedIds } from './donationalerts-api.mjs';
import { widgetUrl } from './donate-stream-widget.mjs';
import { readWidget } from './sync-donate-stream.mjs';

const env = process.env;
const today = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Moscow',
}).format(new Date());
const file = 'support-honours.json';
async function snapshot(path) {
  try {
    if ((await stat(path)).size > 100000) throw Error();
    const data = supportHonours.parse(JSON.parse(await readFile(path, 'utf8')));
    for (const g of Object.values(data))
      if (g.asOf > today || g.rateDate > today) throw Error();
    return data;
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
}

async function readAlerts(allow) {
  if (
    !env.DONATIONALERTS_ACCESS_TOKEN ||
    env.DONATIONALERTS_SYNC_ENABLED === 'false'
  )
    return null;
  const list = await readHistory(env.DONATIONALERTS_ACCESS_TOKEN.trim());
  if (list.length && env.DONATIONALERTS_HISTORY_CONFIRMED !== 'true') {
    console.log('DonationAlerts: reconciliation needed.');
    return null;
  }
  console.log('DonationAlerts: history verified.');
  return alerts(
    list,
    allow,
    excludedIds(env.DONATIONALERTS_EXCLUDED_IDS ?? ''),
  );
}

async function readStream(allow) {
  if (
    env.DONATE_STREAM_SYNC_ENABLED !== 'true' ||
    !env.DONATE_STREAM_WIDGET_URL
  )
    return null;
  if (env.DONATE_STREAM_TOP_CONFIRMED !== 'true') {
    console.log('Donate.Stream: awaiting all-time RUB confirmation.');
    return null;
  }
  const rows = await readWidget(widgetUrl(env.DONATE_STREAM_WIDGET_URL.trim()));
  return rows ? widget(rows, allow) : null;
}

async function fxTable() {
  const url = new URL('https://www.cbr.ru/scripts/XML_daily.asp');
  url.searchParams.set('date_req', today.split('-').reverse().join('/'));
  const r = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw Error();
  return rates(
    new TextDecoder('windows-1251').decode(await r.arrayBuffer()),
    today,
  );
}

async function refresh() {
  const tmp = env.RUNNER_TEMP;
  const target = join('content/public', file);
  const previous =
    (await snapshot(join(tmp, 'honours-previous', file))) ??
    (await snapshot(target));
  const incoming = await snapshot(join(tmp, 'honours-patrons', file));
  const patrons =
    incoming?.patrons.coverage !== 'unavailable' && incoming?.patrons
      ? incoming.patrons
      : previous.patrons;
  const allow = permissions(env.DONOR_RANKING_APPROVALS);
  const warn = () => {
    console.log('::warning::Honours: donor source unavailable.');
    return null;
  };
  const sources = {
    donationalerts: await readAlerts(allow.donationalerts).catch(warn),
    'donate-stream': await readStream(allow['donate-stream']).catch(warn),
  };
  let donors;
  try {
    const fx = sources.donationalerts?.some((r) => r.currency !== 'RUB')
      ? await fxTable()
      : null;
    donors = donorTop(sources, allow, today, previous.donors, fx);
  } catch {
    console.log(
      '::warning::Honours: donor conversion failed, preserving eligible totals.',
    );
    donors = donorTop({}, allow, today, previous.donors);
  }
  const dir = join(tmp, 'honours-result');
  await mkdir(dir, { recursive: true });
  const path = join(dir, file);
  await writeFile(path, JSON.stringify({ patrons, donors }), { flag: 'wx' });
  await installHonours(path, target, today);
  console.log(
    'Honours: patrons ' +
      patrons.coverage +
      ', donors ' +
      donors.coverage +
      '.',
  );
}
refresh().catch(() => {
  console.error(
    'Honours: invalid configuration or data. No new ranking published.',
  );
  process.exitCode = 1;
});
