import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { prepareFixture } from './citadel-fixture.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const cross = args[0] === '--cross';
if (cross) args.shift();
const config = cross ? 'playwright.cross.config.ts' : 'playwright.config.ts';
const playwright = join(root, 'node_modules/@playwright/test/cli.js');
const run = (script, params, cwd) => {
  const r = spawnSync(process.execPath, [script, ...params], {
    cwd,
    stdio: 'inherit',
    env: process.env,
  });
  if (r.error) throw r.error;
  return r.status ?? 1;
};
// Validate current content on the real build. Run pinned regression scenarios
// against frozen records so editorial changes do not invalidate design tests.
if (!args.length) {
  const status = run(
    playwright,
    ['test', '--config', config, 'tests/editorial-content.spec.ts'],
    root,
  );
  if (status) process.exit(status);
}
const temp = join(root, '.sites-runtime');
mkdirSync(temp, { recursive: true });
const fixture = mkdtempSync(join(temp, 'editorial-fixture-'));
try {
  prepareFixture(root, fixture, true);
  const build = run(
    join(root, 'node_modules/vite/bin/vite.js'),
    ['build'],
    fixture,
  );
  process.exitCode =
    build ||
    run(
      playwright,
      [
        'test',
        '--config',
        config,
        '--output',
        join(
          root,
          'test-results',
          cross ? 'regression-cross' : 'regression-chromium',
        ),
        ...args,
      ],
      fixture,
    );
} finally {
  rmSync(fixture, { recursive: true, force: true });
}
