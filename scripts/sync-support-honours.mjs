// Only ingest the validated, consented public artifact. No tokens or payment APIs.
import { readFile, writeFile, rename, rm, stat } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { supportHonours } from '../src/lib/schemas/support-ranking.ts';

/** @param {string} input @param {string} target */
export async function installHonours(
  input,
  target,
  today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Moscow',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date()),
) {
  if ((await stat(input)).size > 100_000)
    throw Error('Ranking artifact too large');
  const parsed = supportHonours.parse(
    JSON.parse(await readFile(input, 'utf8')),
  );
  for (const group of Object.values(parsed)) {
    if (
      (group.asOf && group.asOf > today) ||
      (group.rateDate && group.rateDate > today)
    )
      throw Error('Unexpected future date in ranking');
  }
  const temp = join(
    dirname(target),
    '.support-honours-' + randomUUID() + '.tmp',
  );
  try {
    await writeFile(temp, JSON.stringify(parsed, null, 2) + '\n', {
      flag: 'wx',
    });
    await rename(temp, target);
  } finally {
    await rm(temp, { force: true });
  }
  return parsed;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (!process.argv[2]) {
    console.error('Ranking artifact file required.');
    process.exitCode = 1;
  } else
    installHonours(
      resolve(process.argv[2]),
      resolve('content/public/support-honours.json'),
    )
      .then((v) =>
        console.log(
          'Verified ranking artifact installed: patrons ' +
            v.patrons.coverage +
            ', donors ' +
            v.donors.coverage +
            '.',
        ),
      )
      .catch(() => {
        console.error('Ranking artifact rejected; previous file unchanged.');
        process.exitCode = 1;
      });
}
