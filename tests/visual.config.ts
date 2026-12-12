import { defineConfig } from '@playwright/test';
import { resolve } from 'node:path';

const fixture = process.env.CITADEL_VISUAL_FIXTURE;
const executablePath = process.env.CITADEL_VISUAL_CHROMIUM;
if (!fixture || !executablePath) throw Error('Run pnpm test:visual');

export default defineConfig({
  testDir: './visual',
  testMatch: '**/*.visual.ts',
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}{ext}',
  outputDir: '../test-results/visual',
  workers: 2,
  retries: 0,
  updateSnapshots: 'none',
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      threshold: 0.2,
      maxDiffPixels: 0,
      scale: 'device',
    },
  },
  use: {
    baseURL: 'http://127.0.0.1:4174/',
    colorScheme: 'dark',
    reducedMotion: 'reduce',
    locale: 'en-US',
    timezoneId: 'UTC',
    launchOptions: {
      executablePath,
      args: [
        '--no-sandbox',
        '--font-render-hinting=none',
        '--disable-lcd-text',
      ],
    },
  },
  webServer: {
    command: `${JSON.stringify(process.execPath)} ${JSON.stringify(resolve('node_modules/vite/bin/vite.js'))} preview --host 127.0.0.1 --port 4174 --strictPort`,
    cwd: fixture,
    url: 'http://127.0.0.1:4174/',
    reuseExistingServer: false,
  },
});
