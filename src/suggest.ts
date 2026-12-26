import { bottom, right } from './geometry.js';
import { parentOf } from './dom.js';
import { internals } from './internals.js';
import type { Candidate } from './internals.js';
import type { FocusRoot, Rect } from './types.js';

/** Above this many boxes in one zone, a slow device needs more than a couple of milliseconds per move. */
const CAPACITY = 200;

export interface ZoneSuggestions {
  /** Containers that would work well as zones. */
  readonly add: readonly HTMLElement[];
  /** Zones where every move measures more than 200 boxes, even after adding the suggested ones. */
  readonly large: readonly HTMLElement[];
  /** Zones, or groups that would be suggested, that cover elements outside them, or the other way around. */
  readonly overlapping: readonly HTMLElement[];
}

/** An element with something focusable inside. */
interface Node {
  readonly el: HTMLElement;
  readonly children: Set<Node>;
  /** What the zone sees inside this element. */
  readonly entries: Candidate[];
  /** The element is itself focusable, or a zone. */
  own: boolean;
}

/** For development: looks at how the page is built and suggests which containers to declare as zones. Changes nothing. */
export function suggestZones(root: FocusRoot): ZoneSuggestions {
  const engine = internals.get(root);
  if (!engine) throw new Error('[focus-first] This root was not created by createFocusRoot().');
  const add: HTMLElement[] = [];
  const large: HTMLElement[] = [];
  const overlapping = new Set<HTMLElement>();

  for (const zone of engine.zones()) {
    const entries = engine.measure(engine.entries(zone));
    // With its own score, zones inside would turn it off.
    const groups = zone.options.score ? [] : split(tree(zone.element, entries), entries.length > CAPACITY);
    const boxes = groups.map((group) => ({ ...group, rect: group.el.getBoundingClientRect() }));
    const zones = entries.filter((c) => c.zone).map((c) => ({ el: c.el, rect: c.rect, entries: [c] }));
    const inGroups = new Set(flatten(groups.map((g) => g.entries)));
    const loose = entries.filter((c) => !c.zone && !inGroups.has(c)).map((c) => ({ el: c.el, rect: c.rect, entries: [c] }));
    const contents = new Map<Candidate, Rect>();
    /** The box of a declared zone may overlap others a little, as rows with negative margins do. What matters is what it contains. */
    const contentOf = (c: Candidate): Rect => {
      if (!c.zone) return c.rect;
      let bounds = contents.get(c);
      if (!bounds) contents.set(c, (bounds = boundsOf(engine.measure(engine.entries(c.zone, true)).map((e) => e.rect)) || c.rect));
      return bounds;
    };
    const covers = (a: Part, b: Part): boolean => !related(a.entries, b.entries) && b.entries.some((c) => clash(a.rect, common(b.rect, contentOf(c))));
    const unreliable = [...boxes, ...zones].filter((a) => [...boxes, ...zones, ...loose].some((b) => a !== b && (covers(a, b) || covers(b, a))));
    unreliable.forEach((b) => overlapping.add(b.el));
    const accepted = boxes.filter((b) => !unreliable.includes(b));

    for (const box of [...accepted, { el: zone.element, entries }]) {
      const inside = accepted.filter((b) => b.el !== box.el && b.entries.length < box.entries.length && box.entries.includes(b.entries[0]!));
      const outermost = inside.filter((b) => !inside.some((o) => o.entries.length > b.entries.length && related(o.entries, b.entries)));
      const grouped = new Set(flatten(outermost.map((b) => b.entries)));
      if (box.entries.length - grouped.size + outermost.length > CAPACITY) large.push(box.el);
    }
    add.push(...accepted.map((b) => b.el));
  }

  const report: Array<[readonly HTMLElement[], string]> = [
    [add, 'These containers would work well as zones: root.zone(element)'],
    [large, `These zones measure more than ${CAPACITY} boxes on every move. Group their elements in containers and declare those as zones`],
    [[...overlapping], 'These containers overlap the elements of others, so arrows may skip elements if they are zones'],
  ];
  for (const [elements, message] of report) if (elements.length) console.warn(`[focus-first] ${message}:`, elements);
  return { add, large, overlapping: [...overlapping] };
}

interface Part {
  readonly rect: Rect;
  readonly entries: readonly Candidate[];
}

/** The elements between a zone and its entries. */
function tree(top: HTMLElement, entries: readonly Candidate[]): Node {
  const nodes = new Map<Element, Node>();
  const node = (el: Element): Node => {
    let n = nodes.get(el);
    if (!n) nodes.set(el, (n = { el: el as HTMLElement, children: new Set(), entries: [], own: false }));
    return n;
  };
  for (const entry of entries) {
    node(entry.el).own = true;
    let child: Node | null = null;
    for (let el: Element | null = entry.el; el; el = el === top ? null : parentOf(el)) {
      const n = node(el);
      n.entries.push(entry);
      if (child) n.children.add(child);
      child = n;
    }
  }
  return node(top);
}

/**
 * The groups that one sees inside `node`: rows, menus, grids. There must be at least two, usually with three elements
 * or more, because a card with a couple of buttons is not a zone.
 */
function split(node: Node, tooLarge: boolean): Node[] {
  let top = node;
  for (let only = onlyChild(top); only; only = onlyChild(top)) top = only;
  const groups = [...top.children].filter((n) => !n.own && n.entries.length > 1
    // Zones that are already declared only need to be grouped if there are too many.
    && (tooLarge || n.entries.some((c) => !c.zone)));
  const sizes = groups.map((n) => n.entries.length).sort((a, b) => a - b);
  if (groups.length < 2 || sizes[sizes.length >> 1]! < 3) return [];

  const parts = groups.map((n) => {
    const inner = split(n, tooLarge);
    return inner.length ? { outer: tighten(n), inner } : { outer: tighten(n), inner: [tighten(n)] };
  });
  const flat = flatten(parts.map((p) => p.inner));
  return flat.length > CAPACITY ? [...new Set([...parts.map((p) => p.outer), ...flat])] : flat;
}

function onlyChild(node: Node): Node | null {
  const [first] = node.children;
  return node.children.size === 1 && first && !first.own ? first : null;
}

/** Of several containers with the same elements, the one that scrolls or, if none does, the tightest one. */
function tighten(node: Node): Node {
  let best = node;
  for (let n: Node | null = node; n; n = onlyChild(n)) {
    const { width, height } = n.el.getBoundingClientRect();
    if (width && height) best = n; // not with `display: contents`
    if (best === n && getComputedStyle(n.el).overflow !== 'visible') break;
  }
  return best;
}

const flatten = <T>(lists: readonly (readonly T[])[]): T[] => ([] as T[]).concat(...lists);

const related = (a: readonly Candidate[], b: readonly Candidate[]): boolean => a.some((c) => b.includes(c));

/** They overlap by more than a rounding error. */
const clash = (a: Rect, b: Rect): boolean =>
  Math.min(right(a), right(b)) - Math.max(a.x, b.x) > 1 && Math.min(bottom(a), bottom(b)) - Math.max(a.y, b.y) > 1;

/** What is seen of `b` through `a`, because a row hides the elements that are scrolled out. */
function common(a: Rect, b: Rect): Rect {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  return { x, y, width: Math.min(right(a), right(b)) - x, height: Math.min(bottom(a), bottom(b)) - y };
}

function boundsOf(rects: readonly Rect[]): Rect | null {
  if (!rects.length) return null;
  const x = Math.min(...rects.map((r) => r.x));
  const y = Math.min(...rects.map((r) => r.y));
  return { x, y, width: Math.max(...rects.map(right)) - x, height: Math.max(...rects.map(bottom)) - y };
}
