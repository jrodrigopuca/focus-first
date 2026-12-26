import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  // Locally, the Chrome that is already installed. In CI, the Chromium that Playwright downloads.
  use: { ...(process.env.CI ? {} : { channel: 'chrome' }), viewport: { width: 1280, height: 900 } },
});
