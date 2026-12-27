import { expect, test } from './fixture.js';

const at = (page) => page.evaluate(() => root.active?.id);
const press = async (page, ...keys) => { for (const key of keys) await page.keyboard.press(key); return at(page); };
/** Safari selects the whole text when a field gets focus. */
const caretToStart = (page) => page.evaluate(() => document.querySelector('#it').setSelectionRange(0, 0));
const used = (page) => page.evaluate(() => window.uses.splice(0).join(' '));
/** `html` on the left and a button on the right, with ids "it" and "next". */
const open = (page, html, options = {}) => page.evaluate(([html, options]) => {
  area.innerHTML = `<form><div id="slot" style="position:absolute;left:120px;top:0;width:160px;height:60px">${html}</div></form>`;
  // Fields are wider on some systems. Layouts where they cover their neighbors are tested with the engine.
  const it = document.querySelector('#it'); if (it.matches('input:not([type=radio],[type=checkbox]),select,textarea')) it.style.cssText = 'box-sizing:border-box;width:150px';
  build({ prev: [0, 0, 100, 60], next: [300, 0, 100, 60] });
  window.uses = []; window.sent = 0; area.querySelector('form').onsubmit = (e) => { e.preventDefault(); window.sent++; };
  window.root = createFocusRoot(area); window.stop = keyboard(root, { ...options, onUse: (el) => uses.push(el ? el.id : 'end') });
  document.querySelector('#prev').focus();
}, [html, options]);

const FIELDS = {
  text: '<input id="it" value="abc">', search: '<input id="it" type="search" value="abc">', email: '<input id="it" type="email" value="a@b.c">',
  number: '<input id="it" type="number" value="5">', date: '<input id="it" type="date" value="2026-12-26">', slider: '<input id="it" type="range" value="50">',
  list: '<select id="it"><option>a<option selected>b<option>c</select>', 'several lines': '<textarea id="it">abc\ndef</textarea>', editable: '<div id="it" tabindex="0" contenteditable="true">abc</div>',
  radio: '<input id="it" type="radio" name="r"><input id="other" type="radio" name="r" checked style="position:absolute;left:600px">',
};

test.describe('arrows navigate over every field without changing it', () => {
  for (const [name, html] of Object.entries(FIELDS)) {
    test(name, async ({ page }) => {
      await open(page, html);
      const state = () => page.evaluate(() => { const el = document.querySelector('#it'); return [el.value ?? el.textContent, el.checked]; });
      const before = await state();
      const path = [await press(page, 'ArrowRight'), await press(page, 'ArrowRight'), await press(page, 'ArrowLeft'), await press(page, 'ArrowUp'), await press(page, 'ArrowDown'), await press(page, 'ArrowLeft')];
      expect(path).toEqual(['it', 'next', 'it', 'it', 'it', 'prev']);
      expect(await state()).toEqual(before);
      expect(await used(page)).toBe('');
    });
  }
});

test.describe('a card is never treated as a field', () => {
  const CARDS = {
    button: '<button id="it">Crab</button>', link: '<a id="it" href="#x">Crab</a>', container: '<div id="it" tabindex="0">Crab</div>',
    'with a field inside': '<div id="it" tabindex="0">Crab <input tabindex="-1"></div>', 'inside an editable area': '<div contenteditable="true"><button id="it" contenteditable="false">Crab</button></div>',
  };
  for (const [name, html] of Object.entries(CARDS)) {
    test(name, async ({ page }) => {
      await open(page, html);
      await page.evaluate(() => { document.querySelector('#it').addEventListener('keydown', (e) => { setTimeout(() => { window.prevented = e.defaultPrevented; }); }); document.querySelector('#it').focus(); });
      await page.keyboard.press('Enter'); await page.waitForTimeout(20);
      expect(await page.evaluate(() => prevented)).toBe(false); // Enter is left alone
      expect(await press(page, 'ArrowRight')).toBe('next');
      expect(await used(page)).toBe('');
    });
  }
  test('a card whose field appears, is used and goes away', async ({ page }) => {
    await open(page, '<div id="it" tabindex="0">Crab</div>');
    await page.evaluate(() => { const it = document.querySelector('#it'); it.innerHTML = '<input id="field" value="abc">'; it.firstChild.focus(); });
    expect(await press(page, 'Enter', 'ArrowRight')).toBe('field');
    await page.evaluate(() => { const it = document.querySelector('#it'); it.textContent = 'Crab'; it.focus(); });
    expect(await press(page, 'ArrowRight')).toBe('next');
    expect(await used(page)).toBe('field end');
  });
});

test.describe('using a field', () => {
  test('text: Enter starts, arrows move the caret, Enter sends and finishes', async ({ page }) => {
    await open(page, FIELDS.search); await press(page, 'ArrowRight'); await caretToStart(page); await press(page, 'Enter');
    expect(await page.evaluate(() => sent)).toBe(0);
    await press(page, 'ArrowRight', 'ArrowRight', 'x'); expect(await page.inputValue('#it')).toBe('abxc');
    expect(await press(page, 'Enter')).toBe('it'); expect(await page.evaluate(() => sent)).toBe(1);
    expect(await press(page, 'ArrowRight')).toBe('next'); expect(await used(page)).toBe('it end');
  });
  test('text: writing starts it without Enter, and Escape finishes without clearing it', async ({ page }) => {
    await open(page, FIELDS.search); await press(page, 'ArrowRight'); await caretToStart(page); await press(page, 'x');
    expect(await press(page, 'ArrowLeft')).toBe('it'); await press(page, 'Escape');
    expect(await page.inputValue('#it')).toBe('xabc'); expect(await press(page, 'ArrowLeft')).toBe('prev'); expect(await used(page)).toBe('it end');
  });
  test('several lines: Enter adds a line and only Escape finishes', async ({ page }) => {
    await open(page, FIELDS['several lines']); await press(page, 'ArrowRight', 'Enter', 'Enter');
    expect(await page.inputValue('#it')).toBe('\nabc\ndef'); expect(await press(page, 'ArrowDown')).toBe('it');
    expect(await press(page, 'Escape', 'ArrowRight')).toBe('next');
  });
  test('slider: arrows change it only between Enter and Enter, which does not send the form', async ({ page }) => {
    await open(page, FIELDS.slider); await press(page, 'ArrowRight', 'Enter', 'ArrowRight', 'ArrowRight'); expect(await page.inputValue('#it')).toBe('52');
    expect(await press(page, 'Enter', 'ArrowRight')).toBe('next'); expect(await page.inputValue('#it')).toBe('52'); expect(await page.evaluate(() => sent)).toBe(0);
  });
  // Headless browsers do not always open native lists, so this one only pretends to.
  const fakeList = (page) => page.evaluate(() => {
    const it = document.querySelector('#it'), { matches } = it; window.list = false;
    it.showPicker = () => { window.list = true; }; it.matches = (s) => (s === ':open' ? window.list : matches.call(it, s));
    // An open list keeps the arrows. Outside macOS, they would change the value of a closed one.
    addEventListener('keydown', (e) => { if (window.list) e.preventDefault(); });
  });
  test('list: Enter opens it, and arrows navigate again once something is chosen', async ({ page }) => {
    await open(page, FIELDS.list); await fakeList(page); await press(page, 'ArrowRight', 'Enter');
    expect(await page.evaluate(() => list)).toBe(true); expect(await used(page)).toBe('it');
    expect(await press(page, 'ArrowRight')).toBe('it'); // for the open list
    await page.evaluate(() => { list = false; }); await page.selectOption('#it', 'c');
    expect(await used(page)).toBe('end'); expect(await press(page, 'ArrowRight')).toBe('next'); expect(await page.inputValue('#it')).toBe('c');
  });
  test('list: closing it without choosing also lets arrows navigate', async ({ page }) => {
    await open(page, FIELDS.list); await fakeList(page); await press(page, 'ArrowRight', 'Enter');
    await page.evaluate(() => { list = false; }); expect(await press(page, 'ArrowRight')).toBe('next'); expect(await page.inputValue('#it')).toBe('b');
  });
  test('list: if the browser cannot open it, the arrows are for the field until Enter', async ({ page }) => {
    await open(page, FIELDS.list); await page.evaluate(() => { document.querySelector('#it').showPicker = () => { throw new Error('no'); }; });
    expect(await press(page, 'ArrowRight', 'Enter', 'ArrowRight')).toBe('it'); expect(await press(page, 'Enter', 'ArrowRight')).toBe('next');
  });
  test('radio: Enter chooses it', async ({ page }) => {
    await open(page, FIELDS.radio); await press(page, 'ArrowRight', 'Enter'); expect(await page.isChecked('#it')).toBe(true);
    expect(await press(page, 'ArrowRight')).toBe('next');
  });
  test('checkbox: arrows pass over it, and Enter checks and unchecks it without sending the form', async ({ page }) => {
    await open(page, '<input id="it" type="checkbox">'); await page.evaluate(() => { window.changes = 0; document.querySelector('#it').addEventListener('change', () => { changes++; }); });
    expect(await press(page, 'ArrowRight', 'ArrowRight', 'ArrowLeft')).toBe('it'); expect(await page.isChecked('#it')).toBe(false);
    await press(page, 'Enter'); expect(await page.isChecked('#it')).toBe(true);
    await press(page, 'Enter'); expect(await page.isChecked('#it')).toBe(false);
    await press(page, 'Space'); expect(await page.isChecked('#it')).toBe(true);
    for (let i = 0; i < 4; i++) await page.keyboard.down('Enter'); await page.keyboard.up('Enter'); // held: only once
    expect(await page.isChecked('#it')).toBe(false); expect(await page.evaluate(() => [changes, sent])).toEqual([4, 0]);
    expect(await press(page, 'ArrowRight')).toBe('next'); expect(await used(page)).toBe('');
  });
  test('checkbox: the app can keep Enter for itself, and those outside the root are left alone', async ({ page }) => {
    await open(page, '<input id="it" type="checkbox">'); await page.evaluate(() => { document.querySelector('#it').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); }); area.insertAdjacentHTML('afterend', '<input id="out" type="checkbox">'); });
    await press(page, 'ArrowRight', 'Enter'); expect(await page.isChecked('#it')).toBe(false);
    await page.evaluate(() => document.querySelector('#out').focus()); await page.keyboard.press('Enter'); expect(await page.isChecked('#out')).toBe(false);
  });
  test('holding Enter does not start and finish at once', async ({ page }) => {
    await open(page, FIELDS.text); await press(page, 'ArrowRight');
    for (let i = 0; i < 4; i++) await page.keyboard.down('Enter'); await page.keyboard.up('Enter');
    expect(await used(page)).toBe('it'); expect(await page.evaluate(() => sent)).toBe(0);
  });
  test('with Tab or a click, text fields are ready to write, as on any page', async ({ page }) => {
    await open(page, FIELDS.text);
    await page.evaluate(() => { stop(); root.dispose(); area.prepend(document.querySelector('#prev')); window.root = createFocusRoot(area); root.zone(document.querySelector('#slot')); window.stop = keyboard(root, { onUse: (el) => uses.push(el ? el.id : 'end') }); document.querySelector('#prev').focus(); });
    expect(await press(page, 'Tab', 'ArrowRight')).toBe('it'); await press(page, 'Escape'); expect(await used(page)).toBe('it end');
    await page.click('#it'); expect(await press(page, 'ArrowRight')).toBe('it'); expect(await used(page)).toBe('it');
    await page.click('#next'); await page.click('#it'); expect(await used(page)).toBe('end it');
  });
  test('the "back" key of a device can finish, and stop() leaves everything as it was', async ({ page }) => {
    await open(page, FIELDS.text, { finishKeys: ['F2'] }); await press(page, 'ArrowRight', 'Enter', 'Escape'); expect(await used(page)).toBe('it');
    await press(page, 'F2'); expect(await used(page)).toBe('end');
    await page.evaluate(() => stop()); expect(await press(page, 'Enter', 'ArrowRight')).toBe('it'); expect(await used(page)).toBe('');
  });
  test('what is outside the root is left alone', async ({ page }) => {
    await open(page, FIELDS.text); await page.evaluate(() => { area.insertAdjacentHTML('afterend', '<input id="out" type="range" value="50"><button id="menu" aria-haspopup="menu">m</button>'); window.got = 0; document.querySelector('#menu').onkeydown = () => { window.got++; }; });
    await page.evaluate(() => document.querySelector('#menu').focus()); await page.keyboard.press('ArrowRight'); expect(await page.evaluate(() => window.got)).toBe(1);
    await page.evaluate(() => document.querySelector('#out').focus()); await page.keyboard.press('ArrowRight'); expect(await page.inputValue('#out')).toBe('51');
  });
});
