/* Runs inside the page: small helpers to build screens. */
import * as engine from '/dist/index.js';
import { keyboard } from '/dist/keyboard.js';
import { suggestZones, warnUnreachable } from '/dist/dev.js';

const area = document.querySelector('#area');
const build = (boxes, parent = area) => Object.fromEntries(Object.entries(boxes).map(([id, [x, y, w, h]]) => {
  const b = document.createElement('button');
  b.id = b.textContent = id;
  b.style.cssText = `position:absolute;padding:0;left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
  parent.append(b);
  return [id, b];
}));
const box = (x, y, w, h) => {
  const el = document.createElement('div');
  el.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
  area.append(el);
  return el;
};
/** Two rows of three: a1 a2 a3 above b1 b2 b3. */
const rows = (options = {}, second = options) => {
  const above = box(0, 0, 400, 60), below = box(0, 80, 400, 60);
  const cards = (id) => ({ [id + 1]: [0, 0, 100, 60], [id + 2]: [120, 0, 100, 60], [id + 3]: [240, 0, 100, 60] });
  const e = { ...build(cards('a'), above), ...build(cards('b'), below) };
  const root = engine.createFocusRoot(area);
  return { e, root, above: root.zone(above, options), below: root.zone(below, second) };
};
const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
const stops = () => [...area.querySelectorAll('button')].filter((b) => b.tabIndex === 0).map((b) => b.id).join(' ');
Object.assign(window, { ...engine, keyboard, suggestZones, warnUnreachable, area, build, box, rows, frame, stops, ready: true });
