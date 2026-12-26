/* Loads the real engine in Node, on top of the few DOM features that its search uses. */
import fs from 'node:fs';
import './scenarios.js';
import './analyze.js';
export const LAB = globalThis.LAB;

const window = {};
new Function('window', 'document', fs.readFileSync(new URL('../prototype/engine.js', import.meta.url), 'utf8'))(window, { activeElement: null });
export const FF = window.FF, G = FF.geometry;

class Element {
  constructor(id, b, focusable) { Object.assign(this, { id, children: [], parentElement: null, isConnected: true, focusable, tabIndex: focusable ? 0 : -1, localName: focusable ? 'button' : 'div' }); this.rect = { x: b.x, y: b.y, width: b.w, height: b.h }; }
  append(el) { this.children.push(el); el.parentElement = this; }
  matches() { return this.focusable; }
  getRootNode() { return {}; }
  getBoundingClientRect() { return this.rect; }
  addEventListener() {}
  removeEventListener() {}
}

/** Rules to compare: 'ours', 'previous' (ours without the improvements), 'draft', 'chrome' or 'cone' (ours, with the cone score in every zone). 'previous+touch' turns one on.
    Add your own to RULES: name → (origin, list, dir) => candidate or null. */
export const RULES = {};

function mount(scenario, rule) {
  const page = new Element('page', { x: 0, y: 0, w: 2000, h: 2000 }, false), boxes = new Map();
  const [name, ...on] = rule.split('+');
  const improvements = { ...((name === 'ours' || name === 'cone') && FF.IMPROVEMENTS), ...Object.fromEntries(on.map((k) => { const [key, value] = k.split('='); return [key, value === undefined ? true : Number(value)]; })) };
  const score = name === 'cone' ? FF.cone : undefined;
  const root = FF.createFocusRoot(page, { strategy: RULES[name] || (name === 'previous' || name === 'cone' ? 'ours' : name), roving: false, score, ...(name !== 'draft' && { improvements }) });
  for (const z of scenario.zones) { const el = new Element(z.id, z, false); boxes.set(z.id, el); page.append(el); root.zone(el, { ...z.options, score }); }
  const elements = new Map(scenario.items.map((i) => [i.id, new Element(i.id, i, true)]));
  for (const i of scenario.items) (boxes.get(i.zone) || page).append(elements.get(i.id));
  return { root, elements };
}

export function run(scenario, rule = 'ours') {
  return LAB.analyze(mount(scenario, rule).root, (el) => el.id, G);
}

/** Where one arrow goes from the center of an element: trace(scenario, rule)(id, dir) → id or null. */
export function trace(scenario, rule = 'ours') {
  const { root, elements } = mount(scenario, rule);
  return (id, dir) => {
    const { queue, moves } = root.explore({ from: elements.get(id), trace: true, limit: 1 });
    const to = moves[0][['up', 'down', 'left', 'right'].indexOf(dir)];
    return to < 0 ? null : queue[to].el.id;
  };
}
