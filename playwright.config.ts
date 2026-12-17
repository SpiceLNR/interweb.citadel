import { defineConfig, devices } from '@playwright/test';
const base = process.env.BASE_PATH || '';
const chromium = process.env.CITADEL_TEST_CHROMIUM;
const localBrowser = chromium
  ? { launchOptions: { executablePath: chromium, args: ['--no-sandbox'] } }
  : {};
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  use: { baseURL: 'http://127.0.0.1:4173' + base + '/' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], ...localBrowser } },
    {
      name: 'mobile',
      use: {
        ...devices['Pixel 7'],
        defaultBrowserType: 'chromium',
        ...localBrowser,
      },
    },
  ],
  webServer: {
    command: 'pnpm preview --host 127.0.0.1 --port 4173',
    url: 'http://127.0.0.1:4173' + base + '/',
    reuseExistingServer: !process.env.CI,
  },
});
