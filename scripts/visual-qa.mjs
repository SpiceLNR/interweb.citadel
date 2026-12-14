import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { prepareFixture } from './citadel-fixture.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const runtime = join(root, 'tests/visual-runtime');
const args = process.argv.slice(2);
if (process.env.CI && args.some((arg) => /update-snapshots|^-u$/.test(arg))) {
  throw Error('CI must never update approved screenshots');
}
if (process.platform !== 'linux' || process.arch !== 'x64') {
  throw Error('Visual baselines use the pinned Linux x64 Chromium runtime');
}
if (process.version !== 'v24.24.0') {
  throw Error(
    'Visual baselines require Node.js 24.24.0 (stable Intl formatting)',
  );
}
const temp = join(root, '.sites-runtime');
mkdirSync(temp, { recursive: true });
const fixture = mkdtempSync(join(temp, 'visual-fixture-'));
const browserTmp = join(temp, 'chromium-158.0.1');
mkdirSync(browserTmp, { recursive: true });
const require = createRequire(join(runtime, 'package.json'));
const env = {
  ...process.env,
  BASE_PATH: '',
  VITE_DEMO_AUTHORS: 'true',
  VITE_DEMO_HONOURS: 'true',
  TZ: 'UTC',
};
function run(script, scriptArgs, cwd, overrides = {}) {
  const result = spawnSync(process.execPath, [script, ...scriptArgs], {
    cwd,
    env: { ...env, ...overrides },
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  return result.status ?? 1;
}
try {
  prepareFixture(root, fixture);

  // Use the same reviewed browser artifact locally and in CI.
  process.env.TMPDIR = browserTmp;
  const { default: chromium } = await import(
    pathToFileURL(require.resolve('@sparticuz/chromium')).href
  );
  const browser = await chromium.executablePath();
  const vite = join(root, 'node_modules/vite/bin/vite.js');
  const playwright = join(root, 'node_modules/@playwright/test/cli.js');
  const build = run(vite, ['build'], fixture);
  process.exitCode =
    build ||
    run(
      playwright,
      ['test', '--config', 'tests/visual.config.ts', ...args],
      root,
      {
        CITADEL_VISUAL_FIXTURE: fixture,
        CITADEL_VISUAL_CHROMIUM: browser,
      },
    );
} finally {
  rmSync(fixture, { recursive: true, force: true });
}
