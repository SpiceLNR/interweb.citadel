import { expect, it } from 'vitest';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { installHonours } from '../scripts/sync-support-honours.mjs';
// CI refreshes the live export before testing. Use a fixed snapshot for the simulated clock.
import stored from './visual/fixtures/public/support-honours.json';
it('installs a public snapshot atomically and keeps the previous file on failure', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'honours-sync-'));
  try {
    const input = join(dir, 'artifact.json'),
      target = join(dir, 'support-honours.json');
    await writeFile(target, JSON.stringify(stored));
    const snapshot = {
      ...stored,
      donors: {
        source: 'donors',
        period: 'all-time',
        coverage: 'partial',
        asOf: '2026-12-14',
        rateDate: null,
        entries: [{ rank: 1, displayName: 'Fixture', amountMinor: 23456 }],
      },
    };
    await writeFile(input, JSON.stringify(snapshot));
    expect(await installHonours(input, target, '2026-12-14')).toEqual(snapshot);
    const saved = await readFile(target, 'utf8');
    await writeFile(
      input,
      JSON.stringify({
        ...snapshot,
        donors: {
          ...snapshot.donors,
          entries: [
            {
              rank: 1,
              displayName: 'Fixture',
              amountMinor: 300,
              email: 'private@example.com',
            },
          ],
        },
      }),
    );
    await expect(installHonours(input, target, '2026-12-14')).rejects.toThrow();
    expect(await readFile(target, 'utf8')).toBe(saved);
    await writeFile(
      input,
      JSON.stringify({
        ...snapshot,
        donors: { ...snapshot.donors, asOf: '2026-12-15' },
      }),
    );
    await expect(installHonours(input, target, '2026-12-14')).rejects.toThrow();
    expect(await readFile(target, 'utf8')).toBe(saved);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
