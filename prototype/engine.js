/* focus-first — throwaway prototype. Classic script: exposes window.FF. */
(function () {
  'use strict';

  const FOCUSABLE = 'a[href],button,input,select,textarea,[tabindex]';
  const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
  const vertical = (dir) => dir === 'up' || dir === 'down';

  /* ---------- geometry (pure) ---------- */

  const right = (r) => r.x + r.width;
  const bottom = (r) => r.y + r.height;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const center = (r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });

  /** Gap from `a` to `b` along `dir`. Negative when `b` is not fully beyond `a`. */
  function gap(a, b, dir) {
    switch (dir) {
      case 'down': return b.y - bottom(a);
      case 'up': return a.y - bottom(b);
      case 'right': return b.x - right(a);
      default: return a.x - right(b);
    }
  }

  /** Overlap of both boxes projected on the axis orthogonal to `dir`. Negative = distance. */
  function sideOverlap(a, b, dir) {
    return vertical(dir)
      ? Math.min(right(a), right(b)) - Math.max(a.x, b.x)
      : Math.min(bottom(a), bottom(b)) - Math.max(a.y, b.y);
  }

  /** Browsers round boxes to fractions of a pixel, so what is inside may stick out a little. */
  const contains = (a, b) => b.x >= a.x - 0.5 && b.y >= a.y - 0.5 && right(b) <= right(a) + 0.5 && bottom(b) <= bottom(a) + 0.5;
  const overlaps = (a, b) =>
    Math.min(right(a), right(b)) > Math.max(a.x, b.x) && Math.min(bottom(a), bottom(b)) > Math.max(a.y, b.y);

  /** CSS Spatial Navigation 8.4, for boxes that do not overlap (so √overlap = 0). */
  function draftDistance(a, b, dir, ) {
    const v = vertical(dir);
    const size = v ? a.width : a.height;
    const side = sideOverlap(a, b, dir);
    const orthogonal = Math.max(0, -side);
    const euclidean = Math.hypot(Math.max(0, gap(a, b, dir)), orthogonal);
    const displacement = (orthogonal + size / 2) * (v ? 2 : 30);
    const alignment = size ? (Math.max(0, side) / size) * 5 : 0;
    return euclidean + displacement - alignment;
  }

  /** Lower wins. Differences up to `tolerance` are ties, and ties keep DOM order. */
  function minBy(list, score, tolerance = 0) {
    let best = null;
    let bestScore = Infinity;
    for (const item of list) {
      const s = score(item);
      if (s < bestScore - tolerance) { best = item; bestScore = s; }
    }
    return best;
  }

  /** Draft 8.4, "insiders": candidates inside the origin, or overlapping it and advancing in `dir`. */
  function pickInsider(rect, list, dir) {
    const inside = list.filter(({ rect: r }) => {
      if (contains(rect, r)) return true;
      if (!overlaps(rect, r)) return false;
      if (dir === 'down') return r.y > rect.y;
      if (dir === 'up') return bottom(r) < bottom(rect);
      if (dir === 'left') return right(r) < right(rect);
      return r.x > rect.x;
    });
    return minBy(inside, ({ rect: r }) => {
      if (dir === 'down') return r.y - rect.y;
      if (dir === 'up') return bottom(rect) - bottom(r);
      if (dir === 'left') return right(rect) - right(r);
      return r.x - rect.x;
    });
  }

  /**
   * `touch`: a box that partly covers the origin belongs to one direction only, the one in which
   * separating them takes the shortest shift. It competes like a neighbor that touches the origin.
   */
  function touches(a, b, dir) {
    if (!overlaps(a, b) || contains(a, b) || contains(b, a)) return false;
    const shift = {
      down: bottom(a) - b.y, up: bottom(b) - a.y,
      right: right(a) - b.x, left: right(b) - a.x,
    };
    return shift[dir] === Math.min(shift.down, shift.up, shift.right, shift.left);
  }

  /**
   * `behind`: `b` partly covers `a`, but lies mostly beyond it, so they are not in the same row.
   * Comparing the centers avoids that two boxes are behind each other.
   */
  function isBehind(a, b, dir) {
    const p = center(a), q = center(b);
    const ahead = { down: q.y - p.y, up: p.y - q.y, right: q.x - p.x, left: p.x - q.x }[dir];
    return ahead > 0 && touches(a, b, dir);
  }

  /**
   * mode 'draft': the draft's formula alone.
   * mode 'point': sideways distance measured from the focus point (second version, kept to compare).
   * mode 'row':   the draft picks the nearest row; the focus point picks within that row.
   */
  function selectDraft(origin, list, dir, mode, { touch = false, inside = false, firstRow = false, behind = false, small = false, end = false, lonely = false, entering = false } = {}) {
    if (typeof mode === 'function') return mode(origin, list, dir); // experimental rule, see lab/
    const { rect, point } = origin;

    if (inside) {
      const inner = list.filter((c) => contains(rect, c.rect) && sideOf(c.rect, rect) === dir);
      if (inner.length) return pickInRow(inner);
    } else {
      const insider = pickInsider(rect, touch ? list.filter((c) => contains(rect, c.rect)) : list, dir);
      if (insider) return insider;
    }
    const pool = list.filter(({ rect: r }) => (touch && touches(rect, r, dir)) || (!overlaps(rect, r) && gap(rect, r, dir) >= 0));

    if (mode === 'point') {
      const from = vertical(dir)
        ? { x: point.x, width: 0, y: rect.y, height: rect.height }
        : { x: rect.x, width: rect.width, y: point.y, height: 0 };
      return minBy(pool, (c) => draftDistance(from, c.rect, dir));
    }
    if (mode === 'draft') return minBy(pool, (c) => draftDistance(rect, c.rect, dir));
    if (inside) {
      // From an inner element: first its siblings, then the element around it, then the rest.
      const outer = minBy(list.filter((c) => contains(c.rect, rect)), (c) => c.rect.width * c.rect.height);
      if (outer) {
        const siblings = pool.filter((c) => contains(outer.rect, c.rect));
        if (siblings.length) return pickInRow(siblings);
        if (OPPOSITE[sideOf(rect, outer.rect)] === dir) return outer;
      }
    }
    const winner = pickInRow(pool);
    if (!lonely || entering || !winner || list.length > 100) return winner;
    // `lonely`: an element straight ahead that nobody on the screen chooses takes the place of the winner,
    // if the winner has another way in. Otherwise it could never be reached. Up to 100 candidates, because it looks at all of them.
    const self = { rect }, all = [...list, self], rules = { touch, inside, firstRow, behind, small, end };
    const straight = nearestFew(pool.filter((c) => c !== winner && sideOverlap(rect, c.rect, dir) > 1), 3);
    const alone = straight.find((c) => facing(c, OPPOSITE[dir], all) === self && isOrphan(c, all, rules) && !hasWayIn(c, null, all, rules));
    return alone && hasWayIn(winner, self, all, rules) ? alone : winner;

    /** Checking every candidate would be slow at the end of a row in a large grid. */
    function nearestFew(boxes, count) {
      const rest = [...boxes], out = [];
      while (rest.length && out.length < count) out.push(...rest.splice(rest.indexOf(minBy(rest, (c) => draftDistance(rect, c.rect, dir))), 1));
      return out;
    }

    function pickInRow(candidates) {
      // `end`: with nothing to the side straight ahead, this is the end of the row. Going aside is only
      // allowed towards an element that nobody reaches in a straight line, so that it is not left out.
      if (end && !entering && !vertical(dir) && !candidates.some((c) => sideOverlap(rect, c.rect, dir) > 1)) {
        const all = [...list, { rect }]; // with the current element, which may be the one they choose
        candidates = nearestFew(candidates, 3).filter((c) => isOrphan(c, all, { touch, inside, firstRow, behind, small }));
      }
      // Browsers round boxes to fractions of a pixel. Without a tolerance, that rounding would decide ties.
      const byDraft = (boxes) => minBy(boxes, (c) => draftDistance(rect, c.rect, dir), 0.5);
      const nearest = byDraft(candidates);
      if (!nearest) return null;
      // Deviation D1. Same row (or column): boxes that overlap the nearest one along the movement axis.
      const n = nearest.rect;
      let row = candidates.filter(({ rect: r }) => vertical(dir)
        ? r.y < bottom(n) && bottom(r) > n.y
        : r.x < right(n) && right(r) > n.x);
      // `firstRow`: whatever lies entirely beyond another box of the row is not in the first row.
      if (firstRow) row = row.filter((c) => !row.some((b) => b !== c && (gap(b.rect, c.rect, dir) >= 0 || (behind && isBehind(b.rect, c.rect, dir)))));
      const aside = ({ rect: r }) => vertical(dir)
        ? Math.max(0, r.x - point.x, point.x - right(r))
        : Math.max(0, r.y - point.y, point.y - bottom(r));
      const least = Math.min(...row.map(aside));
      const tied = row.filter((c) => aside(c) <= least + 1);
      if (!small || tied.length < 2) return byDraft(tied);
      // `small`: in a tie the smaller side wins, because small elements have fewer ways in.
      const side = ({ rect: r }) => (vertical(dir) ? r.width : r.height);
      const shortest = Math.min(...tied.map(side));
      return byDraft(tied.filter((c) => side(c) <= shortest + 1));
    }
  }

  /** The nearest box straight ahead of `c`. */
  const facing = (c, dir, all) => minBy(
    all.filter((b) => b !== c && gap(c.rect, b.rect, dir) >= 0 && sideOverlap(c.rect, b.rect, dir) > 1),
    (b) => draftDistance(c.rect, b.rect, dir),
  );

  /** What the engine chooses from the center of `e`. */
  const chosenFrom = (e, dir, all, rules) =>
    selectDraft({ rect: e.rect, point: center(e.rect) }, all.filter((b) => b !== e), dir, 'row', rules);

  /** True if none of the neighbors that `c` has straight ahead would choose it when coming back. */
  const isOrphan = (c, all, rules) => Object.keys(OPPOSITE).every((dir) => {
    const neighbor = facing(c, dir, all);
    return !neighbor || chosenFrom(neighbor, OPPOSITE[dir], all, rules) !== c;
  });

  /** True if some element, other than `except`, chooses `c` with some arrow. */
  const hasWayIn = (c, except, all, rules) => all.some((e) => e !== c && e !== except && Object.keys(OPPOSITE).some((dir) =>
    (gap(e.rect, c.rect, dir) >= 0 || overlaps(e.rect, c.rect)) && chosenFrom(e, dir, all, rules) === c));

  /**
   * A score for zones with irregular layouts: `root.zone(el, { score: cone })`. The nearest element ahead whose
   * center lies in a 90° sector. If every arrow does this, every element of the zone can be reached (see
   * "Research on reaching everything" in docs/references.md). Stretching the vertical axis keeps the proof, and
   * makes left and right keep to their row.
   */
  const CONE_STRETCH = 1.5;
  function cone({ rect }, to, dir) {
    const a = center(rect), b = center(to);
    const dx = b.x - a.x, dy = (b.y - a.y) * CONE_STRETCH;
    const [ahead, aside] = { right: [dx, dy], left: [-dx, -dy], down: [dy, -dx], up: [-dy, dx] }[dir];
    // Half-open, so that an element on the diagonal belongs to one arrow only.
    if (ahead <= 0 || aside <= -ahead || aside > ahead) return null;
    return ahead + Math.abs(aside) * 1e-6; // the second part only breaks ties
  }

  /** Picks with the score of a zone. The lowest wins and `null` discards. */
  const selectByScore = (origin, list, dir, score) => minBy(list, (c) => score(origin, c.rect, dir) ?? Infinity);

  /** `inside`: on which side of `outer` lies `inner`, relative to the size of `outer`. */
  function sideOf(inner, outer) {
    const a = center(inner), b = center(outer);
    const dx = (a.x - b.x) / outer.width, dy = (a.y - b.y) / outer.height;
    if (Math.abs(dy) >= Math.abs(dx)) return dy < 0 ? 'up' : 'down';
    return dx < 0 ? 'left' : 'right';
  }

  /** Rule from Chrome's spatial navigation guide. */
  function selectChrome(origin, list, dir) {
    const from = origin.rect;
    const pool = list.filter(({ rect }) => gap(from, rect, dir) >= -1);
    const offset = (r) => vertical(dir)
      ? Math.abs(center(r).x - center(from).x)
      : Math.abs(center(r).y - center(from).y);
    const aligned = pool.filter(({ rect }) => sideOverlap(from, rect, dir) > 0);
    if (!aligned.length) return minBy(pool, ({ rect }) => gap(from, rect, dir) + 2 * offset(rect));
    const nearest = Math.min(...aligned.map(({ rect }) => gap(from, rect, dir)));
    return minBy(aligned.filter(({ rect }) => gap(from, rect, dir) === nearest), ({ rect }) => offset(rect));
  }

  /* ---------- DOM helpers that see through open shadow roots ---------- */

  const parentOf = (el) => el.assignedSlot || el.parentElement || (el.getRootNode() && el.getRootNode().host) || null;

  function childrenOf(el) {
    if (el.shadowRoot) return el.shadowRoot.children;
    if (el.localName === 'slot') {
      const assigned = el.assignedElements();
      return assigned.length ? assigned : el.children;
    }
    return el.children;
  }

  function deepActive() {
    let el = document.activeElement;
    while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement;
    return el;
  }

  function isWithin(el, ancestor) {
    for (let n = el; n; n = parentOf(n)) if (n === ancestor) return true;
    return false;
  }

  function isVisible(el, rect) {
    if (!rect.width || !rect.height) return false;
    return el.checkVisibility ? el.checkVisibility({ visibilityProperty: true }) : true;
  }

  /* ---------- engine ---------- */

  const LRUD_KEYS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };

  /** Found in the lab (see lab/README.md). They can be turned off, to compare. */
  const IMPROVEMENTS = { touch: true, inside: true, firstRow: true, behind: true, small: true, exit: true, end: true, lonely: true };

  function createFocusRoot(container, { strategy = 'ours', roving = true, improvements = IMPROVEMENTS, score } = {}) {
    const zones = new Map();
    const managed = new WeakSet(); // elements whose tabindex="-1" was set by us (deviation D5)
    const listeners = new Map();
    let point = null;              // { el, dx, dy }: focus point, relative to its element
    let last = null;               // { el, box, zones }: used when the focused element disappears
    let moving = null;
    let strategyMode = 'row';
    let reads = 0;                 // boxes needed by the searches of explore()
    let snapshot = null;           // Map of measured boxes, only while explore() runs

    const rootZone = addZone(container, { score });

    function addZone(element, options) {
      const zone = {
        element, options, last: null, tabStop: null,
        dispose() { zones.delete(element); },
      };
      zones.set(element, zone);
      return zone;
    }

    function emit(type, detail) {
      let prevented = false;
      const event = { ...detail, preventDefault() { prevented = true; } };
      (listeners.get(type) || []).forEach((fn) => fn(event));
      return !prevented;
    }

    const zoneOf = (el) => {
      for (let n = el; n; n = parentOf(n)) if (zones.has(n)) return zones.get(n);
      return null;
    };
    const parentZone = (zone) => (zone === rootZone ? null : zoneOf(parentOf(zone.element)));
    const zoneChain = (el) => {
      const chain = [];
      for (let z = zoneOf(el); z; z = parentZone(z)) chain.push(z);
      return chain;
    };

    const isFocusable = (el) =>
      el.matches(FOCUSABLE) && !el.disabled && (el.tabIndex >= 0 || managed.has(el));

    /** Focusable elements of a zone. Nested zones are one entry, unless `flat`. */
    function entries(zone, flat) {
      const out = [];
      (function walk(node) {
        for (const child of childrenOf(node)) {
          const nested = zones.get(child);
          if (nested && !flat) { out.push({ el: child, zone: nested }); continue; }
          if (isFocusable(child)) out.push({ el: child });
          walk(child);
        }
      })(zone.element);
      return out;
    }

    function measure(list) {
      const out = [];
      reads += list.length;
      for (const item of list) {
        const known = snapshot && snapshot.get(item.el);
        const rect = known ? known.rect : item.el.getBoundingClientRect();
        const visible = known ? known.visible : isVisible(item.el, rect);
        if (snapshot && !known) snapshot.set(item.el, { rect, visible });
        if (visible) out.push({ ...item, rect });
      }
      return out;
    }

    /** The element to focus inside `zone` when arriving from `origin`. */
    function enter(zone, origin, dir) {
      const { last: el, options } = zone;
      if (!snapshot && options.remember && el && el.isConnected && isWithin(el, zone.element)) {
        const rect = el.getBoundingClientRect();
        if (isVisible(el, rect)) return { el, rect, remembered: true };
      }
      return choose(origin, measure(entries(zone)), dir, null, true);
    }

    /** The score of a zone, unless it contains other zones: those compete as large boxes, and need our rule. */
    const scoreOf = (zone, list) => (strategyMode === 'row' && !list.some((c) => c.zone) && zone.options.score) || null;

    function choose(origin, list, dir, score, entering) {
      let pool = list;
      while (pool.length) {
        const best = score
          ? selectByScore(origin, pool, dir, score)
          : selectDraft(origin, pool, dir, strategyMode, { ...improvements, entering }) || (entering ? pool[0] : null);
        if (!best || !best.zone) return best;
        const inner = enter(best.zone, origin, dir);
        if (inner) return inner;
        pool = pool.filter((c) => c !== best); // empty zone
      }
      return null;
    }

    /**
     * `exit`: with nothing to the side straight ahead in its zone, focus leaves it for something nearer straight ahead outside.
     * Not up or down: from a grid with an incomplete last row, "down" goes to its last card.
     */
    function lookOutside(origin, zone, list, best, dir, onEdge) {
      const { rect } = origin;
      const straight = (c) => sideOverlap(rect, c.rect, dir) > 1;
      if (overlaps(rect, best.rect) || list.some((c) => straight(c) && gap(rect, c.rect, dir) >= 0)) return best;
      const outside = measure(entries(parentZone(zone)).filter((c) => c.zone !== zone));
      const out = choose(origin, outside, dir);
      const better = out && straight(out) && draftDistance(rect, out.rect, dir) < draftDistance(rect, best.rect, dir);
      return better && onEdge(zone) ? out : best;
    }

    function getOrigin() {
      const el = deepActive();
      if (el && el !== container && isWithin(el, container)) {
        const rect = el.getBoundingClientRect();
        const p = point && point.el === el ? { x: rect.x + point.dx, y: rect.y + point.dy } : center(rect);
        return { el, rect, point: p, zone: zoneOf(el) };
      }
      if (last && last.box && !last.el.isConnected) {
        const zone = last.zones.find((z) => z.element.isConnected && zones.has(z.element)) || rootZone;
        return { el: null, rect: last.box, point: center(last.box), zone };
      }
      return null;
    }

    /**
     * Optional handle for one element, to build on: elements work without it. It stores no position, so
     * `rect`, `neighbor()` and `distanceTo()` measure when they are called.
     */
    const items = new WeakMap();
    const itemListeners = new Set(); // functions that remove them, for dispose()
    function item(el) {
      if (items.has(el)) return items.get(el);
      const self = {
        element: el,
        get rect() { return el.getBoundingClientRect(); },
        get focused() { return deepActive() === el; },
        /** The item where an arrow leads from here, or null. It neither moves focus nor emits events. */
        neighbor(dir) {
          if (!el.isConnected || !isWithin(el, container)) return null;
          let origin = self.focused ? getOrigin() : null; // with its focus point
          if (!origin) { const rect = self.rect; origin = { el, rect, point: center(rect), zone: zoneOf(el) }; }
          const target = find(dir, strategy, undefined, origin);
          return target ? item(target.el) : null;
        },
        /** Pixels between the edges of both boxes. 0 if they touch or overlap. */
        distanceTo(other) {
          const a = self.rect, b = other.rect;
          return Math.hypot(Math.max(0, b.x - right(a), a.x - right(b)), Math.max(0, b.y - bottom(a), a.y - bottom(b)));
        },
        /** type: 'focus' or 'blur'. `dir` is null when focus did not arrive (or leave) through an arrow. */
        on(type, fn) {
          const listener = () => fn({ item: self, dir: moving ? moving.dir : null });
          el.addEventListener(type, listener);
          const off = () => { el.removeEventListener(type, listener); itemListeners.delete(off); };
          itemListeners.add(off);
          return off;
        },
      };
      items.set(el, self);
      return self;
    }

    /** Finds the target without moving. `onEdge` returning false stops the climb. */
    function find(dir, how = strategy, onEdge = () => true, origin = getOrigin()) {
      if (!origin) return null;
      if (how === 'lrud') {
        const el = origin.el && window.LRUD.getNextFocus(origin.el, LRUD_KEYS[dir], container);
        return el ? { el, origin } : null;
      }
      strategyMode = typeof how === 'function' || how === 'point' ? how : 'row';
      const others = (list) => list.filter((c) => c.el !== origin.el);
      if (how === 'chrome') {
        const best = selectChrome(origin, measure(others(entries(rootZone, true))), dir);
        return best && { ...best, origin };
      }
      let from = null;
      for (let zone = origin.zone; zone; from = zone, zone = parentZone(zone)) {
        let best;
        if (how === 'draft') {
          best = selectDraft(origin, measure(others(entries(zone, true))), dir, 'draft');
        } else {
          const list = measure(others(entries(zone)).filter((c) => !c.zone || c.zone !== from));
          const score = scoreOf(zone, list);
          best = choose(origin, list, dir, score);
          if (improvements.exit && !score && !vertical(dir) && best && zone !== rootZone && !(zone.options.block || []).includes(dir)) best = lookOutside(origin, zone, list, best, dir, onEdge);
        }
        if (best) return { ...best, origin };
        if (!onEdge(zone)) return null;
        if ((zone.options.block || []).includes(dir)) return null;
      }
      return null;
    }

    /** Focus point after moving to `target`, in viewport coordinates. */
    function landing(target, dir, rect) {
      const p = center(rect);
      if (!target.remembered) {
        if (vertical(dir)) p.x = clamp(target.origin.point.x, rect.x, right(rect));
        else p.y = clamp(target.origin.point.y, rect.y, bottom(rect));
      }
      return p;
    }

    function setPoint(target, dir) {
      const rect = target.rect || target.el.getBoundingClientRect();
      const p = landing(target, dir, rect);
      point = { el: target.el, dx: p.x - rect.x, dy: p.y - rect.y };
    }


    /**
     * Development aid: follows every arrow key from the active element (or the first one) and lists what
     * is never reached. It neither moves focus nor emits events. Zone memory and event handlers are ignored.
     */
    function explore({ from = null, limit = 20000, trace = false } = {}) {
      snapshot = new Map();
      reads = 0;
      try {
        const all = measure(entries(rootZone, true));
        const active = getOrigin();
        const start = all.find((c) => c.el === (from || (active && active.el))) || all[0];
        if (!start) return { start: null, unreachable: [], states: 0, complete: true };
        const reached = new Set([start.el]);
        const seen = new Map(); // state key → index in `queue`
        const queue = [];
        const moves = [];       // moves[i] = [up, down, left, right]: index of the next state, or -1
        const visit = (el, rect, p) => {
          const key = `${ids.get(el)}|${Math.round(p.x)}|${Math.round(p.y)}`;
          if (!seen.has(key)) {
            seen.set(key, queue.length);
            queue.push({ el, rect, point: p, zone: zoneOf(el) });
          }
          return seen.get(key);
        };
        const ids = new Map(all.map((c, i) => [c.el, i]));
        visit(start.el, start.rect, center(start.rect));
        let i = 0;
        for (; i < queue.length && i < limit; i++) {
          const row = [];
          for (const dir of ['up', 'down', 'left', 'right']) {
            const target = find(dir, strategy, undefined, queue[i]);
            if (!target) { row.push(-1); continue; }
            const rect = target.rect || target.el.getBoundingClientRect();
            reached.add(target.el);
            row.push(visit(target.el, rect, landing(target, dir, rect)));
          }
          if (trace) moves.push(row);
        }
        const unreachable = all.filter((c) => !reached.has(c.el)).map((c) => c.el);
        // Zones where `cone` would reach what is missing: some element is reached, and there are no zones inside.
        const coneZones = [...new Set(unreachable.map(zoneOf))].filter((zone) => {
          const own = entries(zone);
          return !zone.options.score && own.every((c) => !c.zone) && own.some((c) => reached.has(c.el));
        }).map((zone) => zone.element);
        return {
          start: start.el,
          unreachable,
          coneZones,
          states: seen.size,
          reads: reads / Math.max(1, i * 4),
          complete: i === queue.length,
          ...(trace && { queue, moves }),
        };
      } finally { snapshot = null; }
    }

    function move(dir) {
      const target = find(dir, strategy, (zone) => emit('navnotarget', { zone, dir }));
      if (!target) return getOrigin() ? false : focusFirst();
      const from = target.origin.el;
      if (!emit('navbeforefocus', { from, to: target.el, dir })) return false;
      setPoint(target, dir); // last read; everything below writes
      moving = { from, dir };
      target.el.focus({ preventScroll: true });
      moving = null;
      if (deepActive() !== target.el) return false;
      target.el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      return true;
    }

    function focusFirst() {
      const list = measure(entries(rootZone, true));
      if (!list.length) return false;
      list[0].el.focus();
      return true;
    }

    /** One Tab stop per zone. */
    function setTabStop(zone, el) {
      if (!roving || zone.tabStop === el) return;
      if (zone.tabStop) { managed.add(zone.tabStop); zone.tabStop.tabIndex = -1; }
      zone.tabStop = el;
      el.tabIndex = 0;
    }

    function initTabStops(zone) {
      if (!roving) return;
      const own = entries(zone).filter((c) => !c.zone);
      own.forEach(({ el }) => { if (el !== zone.tabStop) { managed.add(el); el.tabIndex = -1; } });
      if (own.length && !own.some(({ el }) => el === zone.tabStop)) {
        zone.tabStop = null;
        setTabStop(zone, own[0].el);
      }
    }

    function onFocusIn(event) {
      const el = event.composedPath()[0];
      if (el === container) return;
      if (!moving) point = null; // Tab, click or focus(): back to the center
      const chain = zoneChain(el);
      chain.forEach((zone) => { zone.last = el; });
      if (isFocusable(el)) setTabStop(chain[0], el);
      const from = moving ? moving.from : last && last.el;
      last = { el, box: null, zones: chain };
      // One read when the frame is laid out anyway, in case the element is removed later.
      const current = last;
      requestAnimationFrame(() => { if (el.isConnected) current.box = el.getBoundingClientRect(); });
      emit('focus-change', { from: from || null, to: el, dir: moving ? moving.dir : null });
    }
    container.addEventListener('focusin', onFocusIn);
    initTabStops(rootZone);

    return {
      get active() { const el = deepActive(); return el && isWithin(el, container) ? el : null; },
      get point() { const o = getOrigin(); return o && o.point; },
      set strategy(value) { strategy = value; },
      zone(element, options = {}) {
        const zone = addZone(element, options);
        initTabStops(zone);
        return zone;
      },
      /** Prototype only: call after adding elements, so that they join their zone's Tab stop. */
      refresh() { zones.forEach(initTabStops); },
      /** Prototype only: puts focus on `el` with a given focus point, to explore every state. */
      place(el, offset) { el.focus({ preventScroll: true }); point = offset && { el, dx: offset.x, dy: offset.y }; },
      /** Prototype only: focus point relative to the active element, so that scrolling does not affect it. */
      get offset() { const o = getOrigin(); return o && { x: o.point.x - o.rect.x, y: o.point.y - o.rect.y }; },
      focus(el) { el.focus(); return deepActive() === el; },
      item,
      move,
      find,
      explore,
      on(type, fn) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type).add(fn);
        return () => listeners.get(type).delete(fn);
      },
      dispose() { container.removeEventListener('focusin', onFocusIn); zones.clear(); listeners.clear(); [...itemListeners].forEach((off) => off()); },
    };
  }

  /* ---------- keyboard adapter ---------- */

  const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  const OWNS_ARROWS = 'input,textarea,select,[contenteditable=""],[contenteditable="true"],[role="slider"]';

  function keyboard(root, { keys = ARROWS, repeatInterval = 80, target = document } = {}) {
    let previous = 0;
    function onKeyDown(e) {
      const dir = keys[e.key];
      if (!dir || e.defaultPrevented || e.isComposing || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
      const el = e.composedPath()[0];
      if (el.matches && el.matches(OWNS_ARROWS)) return;
      if (e.repeat && e.timeStamp - previous < repeatInterval) { e.preventDefault(); return; }
      previous = e.timeStamp;
      if (root.move(dir)) e.preventDefault();
    }
    target.addEventListener('keydown', onKeyDown);
    return () => target.removeEventListener('keydown', onKeyDown);
  }

  /** Development aid: warns in the console about elements that arrow keys cannot reach. */
  function warnUnreachable(root, options) {
    const result = root.explore(options);
    if (!result.complete) console.warn('[focus-first] The screen is too complex to check completely.');
    else if (result.unreachable.length) {
      console.warn(`[focus-first] ${result.unreachable.length} element(s) cannot be reached with the arrow keys, starting from`, result.start, result.unreachable);
      if (result.coneZones.length) console.warn('[focus-first] The option `score: cone` should fix it in', result.coneZones);
    }
    return result;
  }

  /** Runs `fn` counting getBoundingClientRect calls, whichever engine makes them. */
  function countBoxes(fn) {
    const original = Element.prototype.getBoundingClientRect;
    let boxes = 0;
    Element.prototype.getBoundingClientRect = function () { boxes++; return original.call(this); };
    try { return { result: fn(), boxes }; } finally { Element.prototype.getBoundingClientRect = original; }
  }

  window.FF = { IMPROVEMENTS, createFocusRoot, keyboard, countBoxes, warnUnreachable, cone, geometry: { gap, sideOverlap, overlaps, draftDistance, minBy, pickInsider, selectDraft } };
})();
