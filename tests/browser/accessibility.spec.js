import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixture.js';

const violations = async (page) => (await new AxeBuilder({ page }).analyze()).violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`));

/** A page without problems of its own, so that any that appears comes from the engine. */
const PAGE = `
  <header><h1>Films</h1><nav id="menu" aria-label="Main"><a href="#a">Home</a> <a href="#b">Search</a> <a href="#c">Settings</a></nav></header>
  <main>
    <h2 id="t1">New</h2><ul id="r1" class="row" aria-labelledby="t1">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<li><button>New ${n}</button></li>`).join('')}</ul>
    <h2 id="t2">Popular</h2><ul id="r2" class="row" aria-labelledby="t2">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<li><button aria-pressed="false">Popular ${n}</button></li>`).join('')}</ul>
    <details id="more"><summary>More</summary><p>Text</p></details>
    <form id="form"><label>Name <input id="name"></label> <label><input type="checkbox" id="kids"> For kids</label> <button disabled>Send</button></form>
    <div id="shadow"></div>
  </main>`;
const open = (page) => page.evaluate((html) => {
  document.documentElement.lang = 'en';
  document.head.insertAdjacentHTML('beforeend', '<style>.row{display:flex;gap:10px;width:500px;overflow:auto;padding:10px;list-style:none}.row button{width:120px;height:60px}summary{width:200px}</style>');
  area.innerHTML = html;
  area.querySelector('#shadow').attachShadow({ mode: 'open' }).innerHTML = '<button>Play</button> <button>Stop</button>';
}, PAGE);
const start = (page) => page.evaluate(() => {
  window.root = createFocusRoot(area);
  for (const id of ['menu', 'r1', 'r2', 'form']) root.zone(area.querySelector(`#${id}`), { remember: true });
  keyboard(root);
  area.querySelector('a').focus();
});

test.describe('accessibility', () => {
  test('axe finds nothing before the engine starts, after it, or while moving', async ({ page }) => {
    await open(page);
    expect(await violations(page)).toEqual([]);
    await start(page);
    expect(await violations(page)).toEqual([]);
    for (const key of ['ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowRight']) await page.keyboard.press(key);
    expect(await violations(page)).toEqual([]);
  });

  test('what a screen reader is told about the page does not change', async ({ page }) => {
    await open(page);
    const before = await page.locator('#area').ariaSnapshot();
    await start(page);
    await page.evaluate(() => { document.activeElement.blur(); });
    expect(await page.locator('#area').ariaSnapshot()).toBe(before);
    expect(before).toContain('button "New 1"');
  });

  test('after every arrow, the focused node of the accessibility tree is the one we moved to', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium lets us read its accessibility tree');
    await open(page);
    await start(page);
    const cdp = await page.context().newCDPSession(page);
    const visited = new Set();
    for (const key of ['Down', 'Right', 'Right', 'Down', 'Left', 'Left', 'Down', 'Down', 'Down', 'Right', 'Up', 'Right', 'Up', 'Up']) {
      await page.keyboard.press(`Arrow${key}`);
      const name = await page.evaluate(() => { const el = root.active; return el.id === 'name' ? 'Name' : el.id === 'kids' ? 'For kids' : el.textContent; });
      const { nodes } = await cdp.send('Accessibility.getFullAXTree');
      const focused = nodes.filter((n) => n.role?.value !== 'RootWebArea' && n.properties?.some((p) => p.name === 'focused' && p.value.value));
      expect(focused.map((n) => [n.name.value.trim(), n.ignored])).toEqual([[name, false]]);
      visited.add(name);
      if (name === 'Name') await page.evaluate(() => root.move('right')); // a text field keeps its arrows
    }
    expect([...visited]).toEqual(expect.arrayContaining(['New 1', 'More', 'Name', 'For kids', 'Stop']));
  });

  test('Tab is never trapped, even where the arrows are blocked', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'In Safari on a Mac, Tab only reaches buttons if the user turns it on');
    await page.evaluate(() => {
      for (const [id, where] of [['before', 'beforebegin'], ['after', 'afterend']]) area.insertAdjacentHTML(where, `<button id="${id}">${id}</button>`);
      const { e, root } = rows({ block: ['up', 'down', 'left', 'right'] }); keyboard(root); e.a2.focus();
    });
    const seen = [];
    for (const key of ['Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) { await page.keyboard.press(key); seen.push(await page.evaluate(() => document.activeElement.id)); }
    expect(seen).toEqual(['b1', 'after', 'b1', 'a2', 'before']);
  });

  test('inert elements are skipped, also as Tab stops and when a zone remembers them', async ({ page }) => {
    expect(await page.evaluate(() => {
      const { e, root, below } = rows({ remember: true }), out = []; const wrap = (el) => { const w = document.createElement('div'); el.before(w); w.append(el); return w; };
      const a2 = wrap(e.a2), b1 = wrap(e.b1); e.b1.focus(); e.a1.focus(); a2.inert = b1.inert = true;
      out.push(root.item(e.a1).neighbor('right').element.id, below.count); root.move('right'); out.push(root.active.id, e.b2.tabIndex); root.move('left'); root.move('down'); out.push(root.active.id);
      a2.inert = b1.inert = false; root.move('left'); out.push(root.active.id, stops()); return out;
    })).toEqual(['a3', 2, 'a3', 0, 'b2', 'b1', 'a1 b1']);
  });

  test('a dialog opens on its first element, also the second time', async ({ page }) => {
    expect(await page.evaluate(() => {
      const { opener } = build({ opener: [0, 0, 100, 60] }), d = document.createElement('dialog'); d.innerHTML = '<button id="no">no</button> <button id="yes" tabindex="0">yes</button>'; area.append(d);
      const root = createFocusRoot(area), out = []; opener.focus();
      for (let i = 0; i < 2; i++) { d.showModal(); out.push(root.active.id); root.move('right'); out.push(root.active.id); d.close(); out.push(root.active.id, [...d.children].map((b) => b.getAttribute('tabindex')).join()); }
      return out;
    })).toEqual(['no', 'yes', 'opener', ',0', 'no', 'yes', 'opener', ',0']);
  });

  test('with a modal dialog open, arrows stay in it and ignore what is behind', async ({ page }) => {
    expect(await page.evaluate(() => {
      const behind = build(Object.fromEntries([0, 1, 2, 3, 4, 5].map((n) => [`p${n}`, [n * 110, 100, 100, 60]]))); const second = box(0, 300, 700, 60); build({ q1: [0, 0, 100, 60] }, second);
      const d = document.createElement('dialog'); d.style.cssText = 'position:fixed;left:0;top:90px;width:600px;height:100px;margin:0;padding:0;border:0';
      d.innerHTML = '<button id="ok" style="position:absolute;left:10px;top:10px;width:80px;height:60px">ok</button><button id="no" style="position:absolute;left:480px;top:10px;width:80px;height:60px">no</button>'; area.append(d);
      const root = createFocusRoot(area), edges = []; root.zone(second); behind.p2.focus(); d.showModal(); root.on('navnotarget', ({ dir }) => edges.push(dir));
      const out = [root.active.id]; for (const k of ['right', 'left', 'down']) { root.move(k); out.push(root.active.id); } const { unreachable } = warnUnreachable(root);
      d.close(); out.push(root.active.id); root.move('right'); return [...out, root.active.id, edges.join(), unreachable.length];
    })).toEqual(['ok', 'no', 'ok', 'ok', 'p2', 'p3', 'down', 0]);
  });
});

test.describe('the demo', () => {
  test('axe finds nothing in any of its modes', async ({ page }) => {
    await page.goto('http://focus.test/demo/');
    await page.waitForSelector('#row.active, #board.active');
    const found = {};
    const check = async (name) => { await page.waitForTimeout(200); const v = await violations(page); if (v.length) found[name] = v; };
    await check('board');
    await page.locator('#row .card').first().focus(); await check('row');
    await page.uncheck('#zones'); await check('suggestions');
    await page.check('#zones'); await page.check('#cone'); await check('cone');
    expect(found).toEqual({});
  });
});
