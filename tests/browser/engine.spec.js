import { expect, test } from './fixture.js';

const LKMN = (closer) => ({ L: [0, 0, 600, 80], K: [0, 120, 180, 80], M: [210, 120 - closer, 180, 80], N: [420, 120, 180, 80] });

// [name, boxes, start, keys, expected]. Expected targets were agreed before running any engine.
const GEOMETRY = [
  ['up and back down, from K', LKMN(0), 'K', 'up down', 'K'],
  ['up and back down, from M', LKMN(0), 'M', 'up down', 'M'],
  ['up and back down, from N', LKMN(0), 'N', 'up down', 'N'],
  ['the same from N, with M 5 px closer', LKMN(5), 'N', 'up down', 'N'],
  ['sideways and back, tall element', { T: [0, 0, 100, 500], A: [140, 0, 100, 140], B: [140, 180, 100, 140], C: [140, 360, 100, 140] }, 'C', 'left right', 'C'],
  ['neighbor in a row', { A: [0, 0, 100, 60], B: [120, 0, 100, 60], C: [240, 0, 100, 60], D: [120, 80, 100, 60] }, 'A', 'right', 'B'],
  ['regular grid', { A: [0, 0, 100, 60], B: [120, 0, 100, 60], C: [0, 80, 100, 60], D: [120, 80, 100, 60] }, 'B', 'down', 'D'],
  ['row with different heights', { A: [0, 40, 100, 60], B: [120, 0, 100, 140], C: [240, 40, 100, 60] }, 'A', 'right right', 'C'],
  ['close but 10 px aside wins over far straight ahead', { A: [100, 0, 100, 60], near: [210, 80, 100, 60], far: [100, 560, 100, 60] }, 'A', 'down', 'near'],
  ['the same row wins over slightly aside', { A: [0, 100, 100, 60], aside: [120, 170, 100, 60], row: [360, 100, 100, 60] }, 'A', 'right', 'row'],
  ['only a diagonal candidate', { A: [0, 0, 100, 60], B: [300, 300, 100, 60] }, 'A', 'down', 'B'],
  ['nothing that way', { A: [200, 200, 100, 60], B: [0, 0, 100, 60] }, 'A', 'down', 'A'],
  ['partly overlapping cards', { A: [0, 0, 200, 120], B: [150, 40, 200, 120], C: [300, 80, 200, 120] }, 'A', 'right', 'B'],
  ['button inside a focusable card', { card: [0, 0, 300, 200], inner: [100, 120, 100, 40], next: [0, 240, 300, 60] }, 'card', 'down', 'inner'],
  ['small element right below a wide one', { Big: [170, 0, 480, 140], A: [170, 160, 150, 60], B: [340, 240, 150, 60], C: [0, 240, 320, 60] }, 'Big', 'down', 'A'],
  ['edges that touch', { A: [0, 0, 100, 60], B: [100, 0, 100, 60], C: [200, 0, 100, 60] }, 'A', 'right', 'B'],
  ['right at the end of an incomplete row does nothing', { A: [0, 0, 100, 60], B: [120, 0, 100, 60], C: [240, 0, 100, 60], D: [0, 80, 100, 60], E: [120, 80, 100, 60] }, 'E', 'right', 'E'],
  ['down from the last column goes to the last card', { A: [0, 0, 100, 60], B: [120, 0, 100, 60], C: [240, 0, 100, 60], D: [0, 80, 100, 60] }, 'C', 'down', 'D'],
  ['a card that nobody would choose is still reached', { Dolphin: [402, 1, 381, 144], Penguin: [837, 89, 61, 95], Turtle: [312, 162, 77, 46], Llama: [620, 266, 97, 44], Squid: [451, 325, 93, 176], Rooster: [805, 333, 136, 101] }, 'Dolphin', 'down', 'Llama'],
];

test.describe('where each arrow goes', () => {
  for (const [name, boxes, start, keys, expected] of GEOMETRY) {
    test(name, async ({ page }) => {
      expect(await page.evaluate(([boxes, start, keys]) => {
        const e = build(boxes), root = createFocusRoot(area);
        e[start].focus();
        keys.split(' ').forEach((k) => root.move(k));
        return root.active.id;
      }, [boxes, start, keys])).toBe(expected);
    });
  }
});

test.describe('Tab stops', () => {
  test('one per zone, following focus', async ({ page }) => {
    expect(await page.evaluate(() => { const { e } = rows(); const before = stops(); e.a2.focus(); return [before, stops()]; })).toEqual(['a1 b1', 'a2 b1']);
  });
  test('new elements join when focus moves in their zone or enters it, even if the move finds nothing', async ({ page }) => {
    expect(await page.evaluate(() => {
      const { e, root, above, below } = rows(); e.a1.focus();
      build({ new1: [360, 0, 40, 60] }, above.element); build({ new2: [360, 0, 40, 60] }, below.element);
      const before = stops(); root.move('right'); const moved = stops();
      build({ new3: [360, 0, 40, 60] }, above.element); root.move('up'); const stayed = stops();
      root.move('down'); return [before, moved, stayed, stops()];
    })).toEqual(['a1 new1 b1 new2', 'a2 b1 new2', 'a2 b1 new2', 'a2 b2']);
  });
  test('if the stop is removed, hidden or disabled, another one takes its place', async ({ page }) => {
    expect(await page.evaluate(() => {
      const { e } = rows(), out = []; e.a1.focus();
      e.b1.remove(); e.a2.focus(); out.push(stops());
      e.b2.style.display = 'none'; e.a1.focus(); out.push(stops());
      e.b2.style.display = ''; e.b3.disabled = true; e.a2.focus(); out.push([e.a2, e.b2].every((b) => b.tabIndex === 0));
      return out;
    })).toEqual(['a2 b2', 'a1 b3', true]);
  });
  test('the real Tab key goes from zone to zone', async ({ page }) => {
    await page.evaluate(() => { const { e } = rows(); e.a2.focus(); });
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement.id)).toBe('b1');
  });
  test('dispose() restores every tabindex', async ({ page }) => {
    expect(await page.evaluate(() => {
      const e = build({ A: [0, 0, 100, 60], B: [120, 0, 100, 60], C: [240, 0, 100, 60] }); e.B.setAttribute('tabindex', '0');
      const root = createFocusRoot(area); e.C.focus(); root.dispose();
      return Object.values(e).map((b) => b.getAttribute('tabindex'));
    })).toEqual([null, '0', null]);
  });
});

test.describe('zones', () => {
  test('are entered straight ahead, or where they were left with `remember`', async ({ page }) => {
    expect(await page.evaluate(() => [{}, { remember: true }].map((options) => {
      area.innerHTML = ''; const { e, root } = rows(options); e.b3.focus(); e.a1.focus(); root.move('down'); const id = root.active.id; root.dispose(); return id;
    }))).toEqual(['b1', 'b3']);
  });
  test('`block` keeps focus inside, and navnotarget can also stop it', async ({ page }) => {
    expect(await page.evaluate(() => {
      const one = rows({ block: ['down'] }, {}); one.e.a1.focus(); const out = [one.root.move('down'), one.root.active.id]; one.root.dispose(); area.innerHTML = '';
      const two = rows(); two.e.a1.focus(); two.root.on('navnotarget', (ev) => { out.push(ev.zone.element === two.above.element, ev.dir); ev.preventDefault(); });
      const moved = two.root.move('down'); return [...out, moved, two.root.active.id];
    })).toEqual([false, 'a1', true, 'down', false, 'a1']);
  });
  test('sideways, focus leaves a zone for something straight ahead instead of going aside', async ({ page }) => {
    expect(await page.evaluate(() => {
      const left = box(0, 0, 300, 300), right = box(320, 0, 200, 300);
      const e = { ...build({ From: [0, 200, 100, 60], Aside: [180, 60, 100, 60] }, left), ...build({ Out: [20, 200, 100, 60] }, right) };
      const root = createFocusRoot(area); root.zone(left); root.zone(right); e.From.focus(); root.move('right'); return root.active.id;
    })).toBe('Out');
  });
  test('siblings are measured as single boxes', async ({ page }) => {
    expect(await page.evaluate(() => {
      const { e, root } = rows(); e.a1.focus(); const original = Element.prototype.getBoundingClientRect; let boxes = 0;
      Element.prototype.getBoundingClientRect = function () { boxes++; return original.call(this); };
      root.item(e.a1).neighbor('down'); Element.prototype.getBoundingClientRect = original; return boxes;
    })).toBe(1 + 2 + 1 + 3); // origin, its row, the sibling zone, its items
  });
  test('dispose() gives its elements back to the zone around', async ({ page }) => {
    expect(await page.evaluate(() => { const { below } = rows(); build({ Z: [0, 200, 100, 60] }); below.dispose(); return stops(); })).toBe('a1 b1');
  });
  test('the cone reaches what our rule leaves out, and warnUnreachable suggests it', async ({ page }) => {
    const warnings = []; page.on('console', (m) => warnings.push(m.text()));
    expect(await page.evaluate(() => {
      build({ Frog: [315, 91, 59, 37], Tiger: [777, 28, 72, 69], Crab: [582, 147, 100, 36], Horse: [406, 226, 81, 202], Bee: [759, 236, 108, 82] });
      let root = createFocusRoot(area); const a = warnUnreachable(root); root.dispose();
      root = createFocusRoot(area, { score: cone }); const b = warnUnreachable(root);
      return [a.unreachable.map((e) => e.id), a.coneZones[0] === area, b.unreachable.length];
    })).toEqual([['Crab'], true, 0]);
    expect(warnings).toHaveLength(2);
    expect(warnings[1]).toContain('score: cone');
  });
});

test.describe('focus', () => {
  test('hidden, invisible and disabled elements are skipped', async ({ page }) => {
    expect(await page.evaluate(() => {
      const e = build({ A: [0, 0, 100, 60], B: [120, 0, 100, 60], C: [240, 0, 100, 60], D: [360, 0, 100, 60], E: [480, 0, 100, 60] });
      e.B.style.display = 'none'; e.C.style.visibility = 'hidden'; e.D.disabled = true;
      const root = createFocusRoot(area); e.A.focus(); const visit = () => { root.move('right'); const id = root.active.id; e.A.focus(); return id; };
      const now = visit(); Element.prototype.checkVisibility = undefined; return [now, visit()]; // also without checkVisibility, as in old browsers
    })).toEqual(['E', 'E']);
  });
  test('the first move focuses the first element', async ({ page }) => {
    expect(await page.evaluate(() => { build({ A: [0, 0, 100, 60], B: [120, 0, 100, 60] }); const root = createFocusRoot(area); return [root.active, root.move('right'), root.active.id]; })).toEqual([null, true, 'A']);
  });
  test('if the focused element is removed, the search starts from its last box', async ({ page }) => {
    expect(await page.evaluate(async () => {
      const e = build({ A: [0, 0, 100, 60], B: [120, 0, 100, 60], C: [240, 0, 100, 60] }), root = createFocusRoot(area);
      e.B.focus(); await frame(); e.B.remove(); root.move('right'); return root.active.id;
    })).toBe('C');
  });
  test('inside an open shadow root: in, between its elements and out, with every focus-change', async ({ page }) => {
    expect(await page.evaluate(() => {
      const e = build({ A: [0, 0, 100, 60], D: [360, 0, 100, 60] }), host = document.createElement('div'), log = []; area.append(host);
      host.attachShadow({ mode: 'open' }).innerHTML = ['B', 'C'].map((id, i) => `<button id="${id}" style="position:absolute;left:${120 * (i + 1)}px;top:0;width:100px;height:60px"></button>`).join('');
      const root = createFocusRoot(area); e.A.focus(); root.on('focus-change', ({ from, to, dir }) => log.push(`${from.id}${to.id} ${dir}`));
      root.move('right'); root.move('right'); root.move('right'); return log;
    })).toEqual(['AB right', 'BC right', 'CD right']);
  });
  test('navbeforefocus can cancel or redirect', async ({ page }) => {
    expect(await page.evaluate(() => {
      const e = build({ A: [0, 0, 100, 60], B: [120, 0, 100, 60], C: [240, 0, 100, 60] }), root = createFocusRoot(area); e.A.focus();
      const off = root.on('navbeforefocus', (ev) => ev.preventDefault()); const out = [root.move('right'), root.active.id]; off();
      root.on('navbeforefocus', (ev) => { ev.preventDefault(); e.C.focus(); }); root.move('right'); return [...out, root.active.id];
    })).toEqual([false, 'A', 'C']);
  });
  test('focus() resets the focus point to the center', async ({ page }) => {
    expect(await page.evaluate((boxes) => { const e = build(boxes), root = createFocusRoot(area); e.N.focus(); root.move('up'); e.K.focus(); root.focus(e.L); root.move('down'); return root.active.id; }, LKMN(0))).toBe('M');
  });
  test('focus-change fires when the target has already been scrolled into view', async ({ page }) => {
    expect(await page.evaluate(() => {
      area.style.cssText += ';height:200px;overflow:auto'; const e = build({ A: [0, 0, 100, 60], B: [0, 900, 100, 60] }), root = createFocusRoot(area); let then;
      e.A.focus(); root.on('focus-change', ({ to }) => { then = to.getBoundingClientRect().top; }); root.move('down'); return then === e.B.getBoundingClientRect().top && then < 200;
    })).toBe(true);
  });
  test('the target is scrolled into view', async ({ page }) => {
    expect(await page.evaluate(() => {
      area.style.cssText += ';height:200px;overflow:auto'; const e = build({ A: [0, 0, 100, 60], B: [0, 900, 100, 60] }), root = createFocusRoot(area);
      e.A.focus(); root.move('down'); const a = area.getBoundingClientRect(), b = e.B.getBoundingClientRect(); return b.top >= a.top && b.bottom <= a.bottom;
    })).toBe(true);
  });
});

test.describe('items', () => {
  test('neighbor() says where each arrow goes, also after a card moves, without moving focus', async ({ page }) => {
    expect(await page.evaluate((boxes) => {
      const e = build(boxes), root = createFocusRoot(area); let same = 0, moves = 0;
      const check = () => { for (const el of Object.values(e)) for (const d of ['up', 'down', 'left', 'right']) { el.focus(); const to = root.item(el).neighbor(d), still = root.active === el; root.move(d); moves++; if (still && (to ? to.element : el) === root.active) same++; } };
      check(); e.N.style.top = '300px'; check(); return [same, moves, root.item(e.N) === root.item(e.N)];
    }, LKMN(0))).toEqual([32, 32, true]);
  });
  test('focus and blur say which arrow was used, and dispose() stops them', async ({ page }) => {
    expect(await page.evaluate(() => {
      const e = build({ A: [0, 0, 100, 60], B: [130, 100, 100, 60] }), root = createFocusRoot(area), a = root.item(e.A), b = root.item(e.B), log = [];
      a.on('blur', ({ dir }) => log.push(`A blur ${dir}`)); b.on('focus', ({ item, dir }) => log.push(`${item.element.id} focus ${dir}`));
      e.A.focus(); root.move('down'); const focused = [a.focused, b.focused]; e.A.focus(); e.B.focus(); root.dispose(); e.A.focus(); e.B.focus(); return [log, focused, a.distanceTo(b)];
    })).toEqual([['A blur down', 'B focus down', 'A blur null', 'B focus null'], [false, true], 50]);
  });
});

test.describe('keyboard', () => {
  test('real arrow keys move focus, and stop() stops them', async ({ page }) => {
    await page.evaluate(() => { const e = build({ A: [0, 0, 100, 60], B: [120, 0, 100, 60] }); window.stop = keyboard(createFocusRoot(area)); e.A.focus(); });
    const active = () => page.evaluate(() => document.activeElement.id);
    await page.keyboard.press('ArrowRight'); expect(await active()).toBe('B');
    await page.keyboard.press('Shift+ArrowLeft'); expect(await active()).toBe('B');
    await page.keyboard.press('ArrowLeft'); expect(await active()).toBe('A');
    await page.evaluate(() => window.stop());
    await page.keyboard.press('ArrowRight'); expect(await active()).toBe('A');
  });
  test('text fields keep their arrows, but a checkbox does not trap focus', async ({ page }) => {
    const press = (type) => page.evaluate((type) => {
      area.innerHTML = `<input type="${type}" id="field" style="position:absolute;left:0;top:0;width:100px;height:60px;margin:0">`; build({ B: [120, 0, 100, 60] });
      const root = createFocusRoot(area), stop = keyboard(root); document.querySelector('#field').focus();
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true, composed: true })); stop(); const id = root.active.id; root.dispose(); return id;
    }, type);
    expect(await press('text')).toBe('field');
    expect(await press('checkbox')).toBe('B');
  });
  test('holding a key is limited to the chosen rate', async ({ page }) => {
    expect(await page.evaluate(() => {
      const e = build({ A: [0, 0, 100, 60], B: [120, 0, 100, 60], C: [240, 0, 100, 60] }), root = createFocusRoot(area); keyboard(root, { repeatInterval: 10000, keys: { d: 'right' } }); e.A.focus();
      for (const repeat of [false, true, true]) document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', repeat, bubbles: true, cancelable: true })); return root.active.id;
    })).toBe('B');
  });
});
