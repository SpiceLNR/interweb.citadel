import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

import { z } from 'zod';

const publicGoal = z.object({
  id: z.literal(841972),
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

/**
 * @param {{goals: Array<{id:string, closed?:string, owner:{type:string,id:string}, currency:string, created:string, reported?:string, targetMinor:number, boostyReceivedMinor?:number}>}} finance
 * @param {string} html
 * @param {string} today
 */
export function syncBoosty(finance, html, today) {
  const goal = finance.goals.find((g) => g.id === 'boosty-841972');
  if (!goal || goal.closed) return false;
  const state = html.match(
    /<script\b[^>]*\bid=["']initial-state["'][^>]*>([\s\S]*?)<\/script>/i,
  );
  if (!state) throw new Error('Boosty public data unavailable');
  const targets = z
    .array(z.looseObject({ id: z.number() }))
    .parse(JSON.parse(state[1]).target.targets.data);
  const target = publicGoal.parse(targets.find((t) => t.id === 841972));
  if (
    goal.currency !== 'RUB' ||
    goal.owner.type !== 'person' ||
    goal.owner.id !== 'spicelnr'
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
  return true;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const file = 'content/public/finance.json';
  /** @type {Parameters<typeof syncBoosty>[0]} */
  const finance = JSON.parse(await readFile(file, 'utf8'));
  if (!finance.goals.some((g) => g.id === 'boosty-841972' && !g.closed)) {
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
  syncBoosty(finance, html, today);
  await writeFile(file, JSON.stringify(finance, null, 2) + '\n');
  console.log('Boosty goal checked on ' + today);
}
