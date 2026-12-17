import { defineConfig, devices } from '@playwright/test';
import config from './playwright.config';

export default defineConfig({
  ...config,
  testMatch: [
    '**/directions.spec.ts',
    '**/reflow.spec.ts',
    '**/authors.spec.ts',
    '**/editorial-content.spec.ts',
  ],
  projects: [
    {
      name: 'firefox-narrow',
      use: {
        ...devices['Desktop Firefox'],
        viewport: { width: 390, height: 844 },
      },
    },
    {
      name: 'webkit-mobile',
      use: { ...devices['iPhone 13'], defaultBrowserType: 'webkit' },
    },
  ],
});
