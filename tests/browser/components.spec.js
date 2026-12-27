import { expect, test } from './fixture.js';

const press = async (page, ...keys) => { for (const key of keys) await page.keyboard.press(key); return page.evaluate(() => root.active?.id ?? null); };
const got = (page) => page.evaluate(() => window.got.splice(0).join(' '));
/** Three elements in a row. The one in the middle takes every arrow for itself, as many components do. */
const open = (page, html) => page.evaluate((html) => {
  build({ prev: [0, 0, 100, 60], next: [240, 0, 100, 60] });
  area.insertAdjacentHTML('beforeend', `<div style="position:absolute;left:120px;top:0">${html}</div>`);
  window.got = []; document.querySelector('#it').addEventListener('keydown', (e) => { if (e.key.startsWith('Arrow')) { got.push(e.key.slice(5)); e.preventDefault(); } });
  window.root = createFocusRoot(area); keyboard(root); document.querySelector('#it').focus();
}, html);

test.describe('components that handle arrows', () => {
  test('a component goes first, unless the item is declared', async ({ page }) => {
    await open(page, '<button id="it">x</button>');
    expect([await press(page, 'ArrowRight'), await got(page)]).toEqual(['it', 'Right']);
    await page.evaluate(() => { root.item(document.querySelector('#it')); });
    expect([await press(page, 'ArrowRight'), await got(page)]).toEqual(['next', '']);
  });
  test('a declared item does not send its arrows to the component, even with nowhere to go', async ({ page }) => {
    await open(page, '<button id="it">x</button>'); await page.evaluate(() => { root.item(document.querySelector('#it')); });
    expect([await press(page, 'ArrowUp'), await got(page)]).toEqual(['it', '']);
  });
  test('asking for neighbors does not declare them', async ({ page }) => {
    await open(page, '<button id="it">x</button>');
    expect(await page.evaluate(() => root.item(document.querySelector('#prev')).neighbor('right').element.id)).toBe('it');
    expect([await press(page, 'ArrowRight'), await got(page)]).toEqual(['it', 'Right']);
  });
  for (const attributes of ['aria-haspopup="menu"', 'aria-haspopup="true"', 'role="combobox"']) {
    test(`arrows pass over a closed ${attributes}, and are for it once open`, async ({ page }) => {
      await open(page, `<button id="it" ${attributes} aria-expanded="false">x</button>`);
      expect([await press(page, 'ArrowDown'), await got(page)]).toEqual(['it', '']);
      await page.evaluate(() => { const it = document.querySelector('#it'); root.item(it); it.setAttribute('aria-expanded', 'true'); });
      expect([await press(page, 'ArrowRight'), await got(page)]).toEqual(['it', 'Right']);
      await page.evaluate(() => document.querySelector('#it').setAttribute('aria-expanded', 'false'));
      expect(await press(page, 'ArrowRight')).toBe('next');
    });
  }
  test('inside a menu, arrows still open submenus', async ({ page }) => {
    await open(page, '<div role="menu"><button id="it" role="menuitem" aria-haspopup="menu">x</button></div>');
    expect([await press(page, 'ArrowRight'), await got(page)]).toEqual(['it', 'Right']);
  });
  test('a custom slider is a field: Enter starts and finishes using it', async ({ page }) => {
    await open(page, '<div id="it" role="slider" tabindex="0" aria-valuenow="1" aria-label="s">s</div>');
    expect([await press(page, 'Enter', 'ArrowRight', 'ArrowUp'), await got(page)]).toEqual(['it', 'Right Up']);
    expect([await press(page, 'Enter', 'ArrowRight'), await got(page)]).toEqual(['next', '']);
  });
  test('an element with tabindex -1 is reached only if it is declared, and gets it back', async ({ page }) => {
    await open(page, '<button id="it" tabindex="-1">x</button>'); await page.evaluate(() => document.querySelector('#prev').focus());
    expect(await press(page, 'ArrowRight')).toBe('next');
    expect(await page.evaluate(() => { const it = document.querySelector('#it'); root.item(it); root.move('left'); const at = root.active.id; root.dispose(); return [at, it.getAttribute('tabindex')]; })).toEqual(['it', '-1']);
  });
  test('what is behind an aria-hidden is skipped, until it is shown', async ({ page }) => {
    await open(page, '<button id="it">x</button>');
    expect(await page.evaluate(() => { const it = document.querySelector('#it'), prev = document.querySelector('#prev'), out = []; for (const value of ['true', 'false']) { it.parentElement.setAttribute('aria-hidden', value); prev.focus(); root.move('right'); out.push(root.active.id); } return out; })).toEqual(['next', 'it']);
  });
});
