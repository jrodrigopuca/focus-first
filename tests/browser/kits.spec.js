import { expect, test } from './fixture.js';

/* Components written by others, without changing them or the engine. If this needs code for one kit, the engine is not agnostic. */
const at = (page) => page.evaluate(() => document.activeElement.closest('[data-n]')?.dataset.n ?? null);
const press = async (page, ...keys) => { for (const key of keys) await page.keyboard.press(key); return at(page); };
const focus = (page, name) => page.focus(`[data-n="${name}"]`);
const becomes = (page, name) => expect.poll(() => at(page)).toBe(name);
const state = (page) => page.evaluate(() => [
  document.querySelector('input[type=range]')?.value ?? document.querySelector('[role=slider]').getAttribute('aria-valuenow'),
  document.querySelectorAll('[aria-haspopup][aria-expanded=true],[role=combobox][aria-expanded=true]').length,
].join());

for (const kit of ['matekit', 'radix']) {
  test.describe(kit, () => {
    test.beforeEach(async ({ page }) => { await page.goto(`http://focus.test/dist-kits/tests/kits/${kit}.html`); await page.waitForFunction(() => window.root); });

    test('arrows reach every element, and passing over them changes and opens nothing', async ({ page }) => {
      const all = await page.evaluate(() => [...document.querySelectorAll('[data-n]')].filter((el) => el.getClientRects().length && !el.closest('dialog,[popover]')).map((el) => el.dataset.n));
      const before = await state(page), seen = new Set(['Home']);
      for (const from of seen) for (const dir of ['Up', 'Down', 'Left', 'Right']) { await focus(page, from); seen.add(await press(page, `Arrow${dir}`)); expect(await state(page), `${dir} from ${from}`).toBe(before); }
      expect([...seen].sort()).toEqual(all.sort());
    });
    test('a group is entered by its nearest member and left at its ends', async ({ page }) => {
      await focus(page, 'chip-3'); expect(await press(page, 'ArrowRight')).toBe('chip-3');
      expect(await press(page, 'ArrowLeft', 'ArrowLeft')).toBe('chip-1'); expect(['Home', 'Movies', 'Settings']).toContain(await press(page, 'ArrowLeft'));
    });
    test('groups work with any size of text', async ({ page }) => {
      // Every system has other fonts, and sizes with fractions of a pixel. One of them once made an arrow skip a member.
      const paths = await page.evaluate(() => {
        const style = document.head.appendChild(document.createElement('style')), at = () => document.activeElement.closest('[data-n]').dataset.n, out = new Set();
        for (let size = 10; size < 22; size += 0.25) {
          style.textContent = `button { font-size: ${size}px !important }`; const path = [];
          document.querySelector('[data-n="chip-3"]').focus(); for (const dir of ['left', 'left', 'right', 'up']) { root.move(dir); path.push(at()); } out.add(path.join(' ').replace(/tab-.$/, 'tab'));
        }
        return [...out];
      });
      expect(paths).toEqual(['chip-2 chip-1 chip-2 tab']);
    });
    test('an open menu keeps its arrows', async ({ page }) => {
      await focus(page, 'menu'); await page.keyboard.press('Enter'); await becomes(page, 'copy');
      await page.keyboard.press('ArrowDown'); await becomes(page, 'paste'); await page.keyboard.press('Escape'); await becomes(page, 'menu');
    });
    test('an open list keeps its arrows', async ({ page }) => {
      const value = () => page.evaluate(() => document.querySelector('[data-n=select]').textContent.includes('high'));
      await focus(page, 'select'); await page.keyboard.press('Enter'); await expect.poll(() => state(page)).toBe('50,1');
      await page.waitForTimeout(100); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(50); await page.keyboard.press('Enter'); await expect.poll(value).toBe(true); await becomes(page, 'select');
    });
    test('arrows stay inside an open dialog', async ({ page }) => {
      await focus(page, 'dialog'); await page.keyboard.press('Enter'); await becomes(page, 'no');
      expect([await press(page, 'ArrowRight'), await press(page, 'ArrowRight'), await press(page, 'ArrowDown'), await press(page, 'ArrowLeft'), await press(page, 'ArrowUp')]).toEqual(['yes', 'yes', 'yes', 'no', 'no']);
    });
  });
}
