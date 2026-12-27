import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  use: { viewport: { width: 1280, height: 900 } },
  projects: [
    // Locally, the Chrome that is already installed. In CI, the Chromium that Playwright downloads.
    { name: 'chrome', use: process.env.CI ? {} : { channel: 'chrome' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'safari', use: { browserName: 'webkit' } },
  ],
});
