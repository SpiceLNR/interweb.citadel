import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

import { z } from 'zod';

const owners = new Map([
  [841972, 'spicelnr'],
  [849461, 'dobryy-kotyonok'],
]);
const publicGoal = z.object({
  id: z.number().int(),
  bloggerId: z.literal(37090058),
  bloggerUrl: z.literal('int3rw3b'),
  type: z.literal('money'),
  finishTime: z.null().optional(),
  bloggerCurrency: z.literal('RUB'),
  currencyCurrentSums: z.object({ RUB: z.number().nonnegative() }),
  currencyTargetSums: z.object({ RUB: z.number().positive() }),
});

/** @param {number} amount */
function minorUnits(amount) {
  const minor = Math.round(amount * 100);
  if (!Number.isSafeInteger(minor)) throw new Error('Invalid Boosty amount');
  return minor;
}

// A clean Pages runner starts with the repository snapshot. Only reuse
// public totals from the preceding deployment, never its links or owners.
const snapshot = z.object({
  id: z.string(),
  reported: z.iso.date(),
  targetMinor: z.number().int().positive().safe(),
  boostyReceivedMinor: z.number().int().nonnegative().safe(),
});

/**
 * @param {Parameters<typeof syncBoosty>[0]} finance
 * @param {unknown} previous
 * @param {string} today
 */
export function restoreProgress(finance, previous, today) {
  if (!Array.isArray(previous)) return;
  for (const goal of finance.goals) {
    const id = Number(goal.id.slice(7));
    if (
      goal.closed ||
      goal.id !== 'boosty-' + id ||
      goal.currency !== 'RUB' ||
      goal.owner.type !== 'person' ||
      owners.get(id) !== goal.owner.id
    )
      continue;
    const matches = previous.filter((row) => row?.id === goal.id);
    if (matches.length !== 1) continue;
    const parsed = snapshot.safeParse(matches[0]);
    if (
      !parsed.success ||
      parsed.data.reported > today ||
      parsed.data.reported < goal.created ||
      (goal.reported && parsed.data.reported < goal.reported)
    )
      continue;
    Object.assign(goal, parsed.data);
  }
}

/**
 * @param {{goals: Array<{id:string, closed?:string, owner:{type:string,id:string}, currency:string, created:string, reported?:string, targetMinor:number, boostyReceivedMinor?:number}>}} finance
 * @param {string} html
 * @param {string} today
 */
export function syncBoosty(finance, html, today) {
  const active = finance.goals.filter(
    (g) =>
      !g.closed && [...owners.keys()].some((id) => g.id === 'boosty-' + id),
  );
  if (!active.length) return false;
  const state = html.match(
    /<script\b[^>]*\bid=["']initial-state["'][^>]*>([\s\S]*?)<\/script>/i,
  );
  if (!state) throw new Error('Boosty public data unavailable');
  const targets = z
    .array(z.unknown())
    .parse(JSON.parse(state[1]).target.targets.data);
  let updated = 0;
  for (const goal of active) {
    const id = Number(goal.id.slice(7));
    try {
      const matching = targets.filter(
        (t) => t && typeof t === 'object' && 'id' in t && t.id === id,
      );
      if (matching.length !== 1)
        throw Error('Missing or duplicate Boosty target: ' + id);
      const target = publicGoal.parse(matching[0]);
      if (
        goal.currency !== 'RUB' ||
        goal.owner.type !== 'person' ||
        goal.owner.id !== owners.get(id)
      )
        throw new Error('Boosty goal missing, closed or changed');
      const received = minorUnits(target.currencyCurrentSums.RUB);
      const total = minorUnits(target.currencyTargetSums.RUB);
      if (
        !total ||
        today < goal.created ||
        (goal.reported && today < goal.reported)
      )
        throw new Error('Invalid Boosty target or date');

      goal.targetMinor = total;
      goal.boostyReceivedMinor = received;
      goal.reported = today;
      updated++;
    } catch {
      console.warn(
        '::warning::Boosty target ' +
          id +
          ' unavailable or invalid. Keeping its dated snapshot.',
      );
    }
  }
  if (!updated) throw Error('No valid active Boosty targets');
  return true;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const file = 'content/public/finance.json';
  /** @type {Parameters<typeof syncBoosty>[0]} */
  const finance = JSON.parse(await readFile(file, 'utf8'));
  if (
    !finance.goals.some(
      (g) =>
        !g.closed && [...owners.keys()].some((id) => g.id === 'boosty-' + id),
    )
  ) {
    console.log('No active Boosty integration; no network request needed.');
    process.exit(0);
  }
  const html = execFileSync(
    'curl',
    [
      '--fail',
      '--silent',
      '--show-error',
      '--compressed',
      '--retry',
      '2',
      '--max-time',
      '20',
      'https://boosty.to/int3rw3b',
    ],
    { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 },
  );
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Moscow',
  }).format(new Date());
  const site = process.env.CITADEL_PAGES_URL;
  if (site) {
    try {
      const url = new URL('boosty-progress.json', site.replace(/\/?$/, '/'));
      if (url.protocol !== 'https:') throw Error('Invalid Pages URL');
      const response = await fetch(url, {
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
      });
      if (response.ok) restoreProgress(finance, await response.json(), today);
      else if (response.status !== 404) throw Error('Snapshot unavailable');
    } catch {
      console.warn(
        '::warning::Previous public totals unavailable. Using repository snapshot as fallback.',
      );
    }
  }
  syncBoosty(finance, html, today);
  if (
    process.env.GITHUB_REF === 'refs/heads/main' &&
    process.env.GITHUB_ACTIONS === 'true'
  ) {
    const totals = finance.goals
      .filter(
        (g) =>
          !g.closed &&
          g.currency === 'RUB' &&
          g.owner.type === 'person' &&
          owners.get(Number(g.id.slice(7))) === g.owner.id &&
          g.reported &&
          g.boostyReceivedMinor !== undefined,
      )
      .map((g) => snapshot.parse(g));
    await writeFile(
      'static/boosty-progress.json',
      JSON.stringify(totals, null, 2) + '\n',
    );
  }
  await writeFile(file, JSON.stringify(finance, null, 2) + '\n');
  console.log('Boosty goals checked on ' + today);
}
