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
    .array(z.looseObject({ id: z.number() }))
    .parse(JSON.parse(state[1]).target.targets.data);
  const updates = active.map((goal) => {
    const id = Number(goal.id.slice(7));
    const matching = targets.filter((t) => t.id === id);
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
    return { goal, total, received };
  });
  for (const { goal, total, received } of updates) {
    goal.targetMinor = total;
    goal.boostyReceivedMinor = received;
    goal.reported = today;
  }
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
  syncBoosty(finance, html, today);
  await writeFile(file, JSON.stringify(finance, null, 2) + '\n');
  console.log('Boosty goal checked on ' + today);
}
