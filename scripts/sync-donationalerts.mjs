import {
  readHistory,
  diagnosticMessage,
  aggregateRub,
  excludedIds,
  publicRanking,
} from './donationalerts-api.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

async function run() {
  const token = (process.env.DONATIONALERTS_ACCESS_TOKEN ?? '').trim();
  if (!token) {
    console.log('DonationAlerts: secret not configured; skipped.');
    return;
  }
  const rows = await readHistory(token);
  console.log(
    rows.length
      ? 'DonationAlerts: API access verified; complete non-empty history read.'
      : 'DonationAlerts: API access verified; history is empty.',
  );
  // History alone does not prove payments: manually entered alerts and refunds
  // must be reconciled before approval. No private data is output.
  if (process.env.DONATIONALERTS_HISTORY_CONFIRMED !== 'true') {
    console.log('DonationAlerts: diagnostic only; no ranking changed.');
    return;
  }
  if (!rows.length) return;
  const ranked = aggregateRub(
    rows,
    excludedIds(process.env.DONATIONALERTS_EXCLUDED_IDS ?? ''),
  );
  const snapshot = publicRanking(
    ranked,
    process.env.DONATIONALERTS_APPROVED_NAMES ?? '',
    new Date().toISOString().slice(0, 10),
  );
  if (!snapshot.entries.length) {
    console.log('DonationAlerts: no approved ranking entries; unchanged.');
    return;
  }
  const directory = process.env.DONATIONALERTS_OUTPUT_DIR;
  if (!directory) throw Error('Missing output dir');
  await mkdir(directory, { recursive: true });
  await writeFile(
    join(directory, 'donationalerts-ranking.json'),
    JSON.stringify(snapshot, null, 2) + '\n',
    { flag: 'wx' },
  );
  console.log(
    'DonationAlerts: approved rank-only preview prepared; no content files changed.',
  );
}
run().catch((error) => {
  // Never log response bodies, raw names, amounts, credentials, or exceptions.
  console.error(
    'DonationAlerts: ' +
      diagnosticMessage(error) +
      ' Last approved ranking unchanged.',
  );
  process.exitCode = 1;
});
