import { bottom, center, clamp, draftDistance, gap, isVertical, overlaps, right, sideOverlap } from './geometry.js';
import { closedDialogAround, deepActive, isFocusableElement, isInert, isVisible, isWithin, modalAround, parentOf, walk } from './dom.js';
import { ItemBox, ZoneBox } from './box.js';
import type { Host } from './box.js';
import { internals } from './internals.js';
import type { Candidate, Entry, State, Target, ZoneState } from './internals.js';
import { Level, select, selectByScore } from './select.js';
import type {
  FocusEvents, FocusRoot, FocusRootOptions, Item, Point, Rect, Score, SpatialNavigationDirection as Direction, Zone, ZoneOptions,
} from './types.js';

export function createFocusRoot(container: HTMLElement, { score }: FocusRootOptions = {}): FocusRoot {
  const doc = container.ownerDocument;
  const zones = new Map<HTMLElement, ZoneState>();
  const listeners = new Map<keyof FocusEvents, Set<(event: never) => void>>();
  /** Elements whose `tabindex` we changed, with the attribute they had. */
  const managed = new Map<HTMLElement, string | null>();
  const items = new WeakMap<HTMLElement, Item>();
  /** Those the app asked for. They take part even with `tabindex="-1"`, which groups with a single `Tab` stop use. */
  const declared = new WeakSet<HTMLElement>();
  /** Containers that hand focus back to something inside, as some groups with a single `Tab` stop do. */
  const redirecting = new WeakSet<HTMLElement>();
  /** Focus point, relative to its element. */
  let point: { el: HTMLElement; dx: number; dy: number } | null = null;
  /** Used when the focused element disappears. */
  let last: { el: HTMLElement; box: Rect | null; zones: ZoneState[] } | null = null;
  let moving: { from: HTMLElement | null; dir: Direction } | null = null;
  /** Boxes already measured. Only while `explore()` runs. */
  let snapshot: Map<HTMLElement, { rect: Rect; visible: boolean }> | null = null;

  const host: Host = {
    active: () => deepActive(doc),
    arrow: () => moving && moving.dir,
    besideItem,
    besideZone,
    count: (zone) => measure(entries(zone, true)).length,
    remove: removeZone,
    listening: new Map(),
  };
  const rootZone = addZone(container, score ? { score } : {});

  /* ---------- zones ---------- */

  function addZone(element: HTMLElement, options: ZoneOptions): ZoneState {
    const zone = new ZoneBox(host, element, options);
    zones.set(element, zone);
    return zone;
  }

  function removeZone(zone: ZoneState): void {
    if (zone === rootZone || zones.get(zone.element) !== zone) return;
    const around = parentZone(zone);
    zones.delete(zone.element);
    host.listening.forEach((box, off) => { if (box === zone) off(); });
    syncTabStops([around]);
  }

  function zoneOf(el: Element | null): ZoneState | null {
    for (let n = el; n; n = parentOf(n)) {
      const zone = zones.get(n as HTMLElement);
      if (zone) return zone;
    }
    return null;
  }

  const parentZone = (zone: ZoneState): ZoneState | null => (zone === rootZone ? null : zoneOf(parentOf(zone.element)));

  function zoneChain(el: Element): ZoneState[] {
    const chain: ZoneState[] = [];
    for (let z = zoneOf(el); z; z = parentZone(z)) chain.push(z);
    return chain;
  }

  const isFocusable = (el: HTMLElement): boolean => isFocusableElement(el) && (managed.has(el) || declared.has(el) || el.tabIndex >= 0);

  /** Focusable elements of a zone. A zone inside is a single entry, unless `flat`. */
  function entries(zone: ZoneState, flat = false): Entry[] {
    const out: Entry[] = [];
    walk(zone.element, (el) => {
      const nested = zones.get(el);
      if (nested && !flat) {
        out.push({ el, zone: nested });
        return false;
      }
      if (isFocusable(el)) out.push({ el, zone: null });
      return true;
    });
    return out;
  }

  /* ---------- search ---------- */

  function measure(list: readonly Entry[]): Candidate[] {
    const out: Candidate[] = [];
    for (const { el, zone } of list) {
      let box = snapshot && snapshot.get(el);
      if (!box) {
        const rect = el.getBoundingClientRect();
        box = { rect, visible: isVisible(el, rect) };
        if (snapshot) snapshot.set(el, box);
      }
      if (box.visible) out.push({ el, zone, rect: box.rect });
    }
    return out;
  }

  /** The element to focus inside `zone` when arriving from `origin`. */
  function enter(zone: ZoneState, origin: State, dir: Direction): Candidate | null {
    const el = zone.last;
    if (!snapshot && zone.options.remember && el && el.isConnected && isWithin(el, zone.element)) {
      const rect = el.getBoundingClientRect();
      if (isVisible(el, rect) && !isInert(el)) return { el, zone: null, rect, remembered: true };
    }
    return choose(origin, measure(entries(zone)), dir, null, true);
  }

  function choose(origin: State, list: readonly Candidate[], dir: Direction, custom: Score | null = null, entering = false): Candidate | null {
    let pool = list;
    while (pool.length) {
      const best = custom ? selectByScore(origin, pool, dir, custom)
        : select(origin, pool, dir, entering ? Level.Base : Level.Full) || (entering && pool[0]) || null;
      if (!best || !best.zone) return best;
      const inner = enter(best.zone, origin, dir);
      if (inner) return { ...inner, through: best.zone };
      pool = pool.filter((c) => c !== best); // empty zone
    }
    return null;
  }

  /** Finds the target without moving. `onEdge` returning false stops the climb to the zone around. */
  function find(dir: Direction, origin: State, onEdge: (zone: ZoneState) => boolean = () => true): Target | null {
    let from: ZoneState | null = null;
    const modal = modalAround(origin.el);
    const within = (c: Entry): boolean => (!modal || isWithin(c.el, modal))
      && !(redirecting.has(c.el) && origin.el && isWithin(origin.el, c.el)); // there is no leaving through it
    for (let zone = origin.zone; zone; from = zone, zone = parentZone(zone)) {
      const inside = from;
      const list = measure(entries(zone).filter((c) => c.el !== origin.el && (!c.zone || c.zone !== inside) && within(c)));
      // Zones compete as large boxes, and only our rule is prepared for that.
      const custom = (!list.some((c) => c.zone) && zone.options.score) || null;
      const blocked = (zone.options.block || []).includes(dir);
      let best = choose(origin, list, dir, custom);
      if (best && !custom && !blocked && zone !== rootZone && !isVertical(dir)) best = lookOutside(origin, zone, list, best, dir, onEdge, within);
      if (best) return { ...best, origin };
      if (!onEdge(zone) || blocked || (modal && !isWithin(zone.element, modal))) return null;
    }
    return null;
  }

  /**
   * With nothing straight ahead in its zone, left and right leave it for something nearer straight ahead outside (D9).
   * Not up or down: from a grid with an incomplete last row, "down" goes to its last card.
   */
  function lookOutside(origin: State, zone: ZoneState, list: readonly Candidate[], best: Candidate, dir: Direction, onEdge: (zone: ZoneState) => boolean, within: (c: Entry) => boolean): Candidate {
    const { rect } = origin;
    const straight = (c: Candidate): boolean => sideOverlap(rect, c.rect, dir) > 1;
    if (overlaps(rect, best.rect) || list.some((c) => straight(c) && gap(rect, c.rect, dir) >= 0)) return best;
    const around = parentZone(zone);
    const out = around && choose(origin, measure(entries(around).filter((c) => c.zone !== zone && within(c))), dir);
    const better = out && straight(out) && draftDistance(rect, out.rect, dir) < draftDistance(rect, best.rect, dir);
    return better && onEdge(zone) ? out : best;
  }

  /** Where the search starts: the active element or, if it was removed, the box it had. */
  function getOrigin(): State | null {
    const el = deepActive(doc);
    if (el && el !== container && isWithin(el, container)) return stateOf(el);
    if (last && last.box && !last.el.isConnected) {
      const zone = last.zones.find((z) => z.element.isConnected && zones.has(z.element)) || rootZone;
      return { el: null, rect: last.box, point: center(last.box), zone };
    }
    return null;
  }

  function stateOf(el: HTMLElement): State {
    const rect = el.getBoundingClientRect();
    const p = point && point.el === el ? { x: rect.x + point.dx, y: rect.y + point.dy } : center(rect);
    return { el, rect, point: p, zone: zoneOf(el) };
  }

  /** Focus point after moving to `target`: moving vertically keeps the horizontal position, and vice versa. */
  function landing(target: Target, dir: Direction): Point {
    const { rect, origin } = target;
    const middle = center(rect);
    if (target.remembered) return middle;
    return isVertical(dir)
      ? { x: clamp(origin.point.x, rect.x, right(rect)), y: middle.y }
      : { x: middle.x, y: clamp(origin.point.y, rect.y, bottom(rect)) };
  }

  /* ---------- focus ---------- */

  function emit<K extends keyof FocusEvents>(type: K, detail: Omit<FocusEvents[K], 'preventDefault'>): boolean {
    let prevented = false;
    const event = { ...detail, preventDefault() { prevented = true; } };
    for (const fn of [...(listeners.get(type) || [])]) (fn as (e: unknown) => void)(event);
    return !prevented;
  }

  function move(dir: Direction): boolean {
    const origin = getOrigin();
    return origin ? moveFrom(origin, dir) : focusFirst();
  }

  function moveFrom(origin: State, dir: Direction): boolean {
    const target = find(dir, origin, (zone) => emit('navnotarget', { zone, dir }));
    if (!target) {
      syncTabStops([origin.zone]);
      return false;
    }
    if (!emit('navbeforefocus', { from: origin.el, to: target.el, dir })) return false;
    const p = landing(target, dir); // last read; everything below writes
    point = { el: target.el, dx: p.x - target.rect.x, dy: p.y - target.rect.y };
    // Before focusing, so that whoever listens to `focus-change` finds everything where it will stay.
    target.el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    moving = { from: origin.el, dir };
    try {
      target.el.focus({ preventScroll: true });
      const at = deepActive(doc);
      if (at !== target.el) {
        const back = origin.el && isWithin(origin.el, target.el) && at && isWithin(at, target.el);
        if (!origin.el || !back || redirecting.has(target.el)) return false;
        redirecting.add(target.el);
        if (moveFrom(origin, dir)) return true;
        origin.el.focus({ preventScroll: true });
        return false;
      }
      // `focusin` does not leave a shadow root when focus moves between two elements inside it.
      if (!last || last.el !== target.el) settle(target.el);
    } finally {
      moving = null;
    }
    return true;
  }

  function focusFirst(): boolean {
    const first = measure(entries(rootZone, true))[0];
    if (!first) return false;
    first.el.focus();
    return deepActive(doc) === first.el;
  }

  /** Bookkeeping after focus arrives, by an arrow or by any other means. */
  function settle(el: HTMLElement): void {
    if (!moving) point = null; // Tab, a click or focus(): back to the center
    const chain = zoneChain(el);
    for (const zone of chain) zone.last = el;
    const from = moving ? moving.from : last && last.el;
    const current: NonNullable<typeof last> = { el, box: null, zones: chain };
    last = current;
    // Read when the frame is laid out anyway, in case the element is removed later.
    requestAnimationFrame(() => {
      if (last === current && el.isConnected) current.box = el.getBoundingClientRect();
    });
    const closed = from && closedDialogAround(from);
    if (closed) restore((other) => isWithin(other, closed));
    syncTabStops(chain.slice(0, 1), el);
    emit('focus-change', { from: from || null, to: el, dir: moving ? moving.dir : null });
  }

  /**
   * One Tab stop per zone. The zones in `changed` are checked completely, so elements added or removed meanwhile are
   * noticed without observers. The others only if their stop is gone: they catch up when focus enters them.
   * Everything is read before writing.
   */
  function syncTabStops(changed: readonly (ZoneState | null)[], focused: HTMLElement | null = null): void {
    const plan: Array<[HTMLElement, 0 | -1]> = [];
    zones.forEach((zone) => {
      const stop = zone.tabStop;
      const kept = stop && stop.isConnected && isFocusable(stop) && isVisible(stop) && !isInert(stop);
      if (!changed.includes(zone) && (kept || !stop)) return;
      const own = entries(zone).filter((c) => !c.zone).map((c) => c.el);
      if (focused && own.includes(focused)) zone.tabStop = focused;
      else if (!kept || !own.includes(stop)) zone.tabStop = own.find((el) => isVisible(el)) || own[0] || null;
      for (const el of own) plan.push([el, el === zone.tabStop ? 0 : -1]);
    });
    for (const [el, value] of plan) {
      const attribute = el.getAttribute('tabindex');
      if (!managed.has(el)) managed.set(el, attribute);
      if (attribute !== String(value)) el.tabIndex = value;
    }
  }

  /** Firefox opens a dialog on its first element that `Tab` reaches, so a closed one is left as it was. */
  function restore(which: (el: HTMLElement) => boolean): void {
    managed.forEach((value, el) => {
      if (!which(el)) return;
      if (value === null) el.removeAttribute('tabindex');
      else el.setAttribute('tabindex', value);
      managed.delete(el);
    });
  }

  const onFocusIn = (event: Event): void => {
    const el = event.composedPath()[0] as HTMLElement;
    if (el !== container) settle(el);
  };

  /* ---------- items ---------- */

  function itemOf(el: HTMLElement): Item {
    let box = items.get(el);
    if (!box) items.set(el, (box = new ItemBox(host, el)));
    return box;
  }

  function besideItem(el: HTMLElement, dir: Direction): Item | null {
    const target = el.isConnected && isWithin(el, container) ? find(dir, stateOf(el)) : null;
    return target && itemOf(target.el);
  }

  /** The zone takes part in the search as if it were an element of the zone around it. */
  function besideZone(zone: ZoneState, dir: Direction): Item | Zone | null {
    const { element, rect } = zone;
    if (zones.get(element) !== zone || !element.isConnected || (zone.options.block || []).includes(dir)) return null;
    const target = find(dir, { el: element, rect, point: center(rect), zone: parentZone(zone) });
    return target && (target.through || itemOf(target.el));
  }

  /* ---------- public ---------- */

  container.addEventListener('focusin', onFocusIn);
  syncTabStops([rootZone]);

  const root: FocusRoot = {
    get active() {
      const el = deepActive(doc);
      return el && isWithin(el, container) ? el : null;
    },
    item(el) {
      declared.add(el);
      return itemOf(el);
    },
    zone(element, options = {}) {
      const zone = addZone(element, options);
      syncTabStops([zone, parentZone(zone)]);
      return zone;
    },
    focus(el) {
      el.focus();
      return deepActive(doc) === el;
    },
    move,
    on(type, fn) {
      let set = listeners.get(type);
      if (!set) listeners.set(type, (set = new Set()));
      const own = set;
      own.add(fn);
      return () => { own.delete(fn); };
    },
    dispose() {
      container.removeEventListener('focusin', onFocusIn);
      restore(() => true);
      zones.clear();
      listeners.clear();
      host.listening.forEach((_, off) => off());
    },
  };
  internals.set(root, {
    rootZone, zones: () => [...zones.values()], entries, measure, find, landing, zoneOf,
    isDeclared: (el) => declared.has(el),
    active: () => { const o = getOrigin(); return o && o.el; },
    withSnapshot(run) {
      snapshot = new Map();
      try { return run(); } finally { snapshot = null; }
    },
  });
  return root;
}
