import fs from 'node:fs';
import path from 'node:path';
import { test as base } from '@playwright/test';

const ROOT = path.resolve(import.meta.dirname, '../..');
const PAGE = '<!doctype html><meta charset="utf-8"><title>Test</title><style>body{margin:0}#area{position:relative;width:1200px;height:800px}</style><div id="area"></div><script type="module" src="/tests/browser/page.js"></script>';

/** Serves the built package from disk, without a server. */
export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('http://focus.test/**', (route) => {
      const { pathname } = new URL(route.request().url());
      if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: PAGE });
      const file = path.join(ROOT, pathname);
      return fs.existsSync(file) ? route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(file) }) : route.fulfill({ status: 404 });
    });
    await page.goto('http://focus.test/');
    await page.waitForFunction(() => window.ready);
    await use(page);
    if (errors.length) throw new Error(errors.join('\n'));
  },
});
export { expect } from '@playwright/test';
