import { center, DIRECTIONS } from './geometry.js';
import { isWithin, modalAround } from './dom.js';
import { internals } from './internals.js';
import type { State } from './internals.js';
import type { FocusRoot, Point, Rect } from './types.js';

export interface Exploration {
  start: HTMLElement | null;
  unreachable: HTMLElement[];
  coneZones: HTMLElement[];
  complete: boolean;
  /** Every way of standing on an element that was found, and where each direction leads (its index, or -1). */
  states: State[];
  moves: number[][];
}

/**
 * Follows every direction from an element until there is nothing new. It neither moves focus nor emits events.
 * The memory of zones and event handlers are ignored.
 */
export function explore(root: FocusRoot, from: HTMLElement | null = null, limit = 20000): Exploration {
  const engine = internals.get(root);
  if (!engine) throw new Error('[focus-first] This root was not created by createFocusRoot().');
  return engine.withSnapshot(() => {
    const first = from || engine.active();
    const modal = modalAround(first);
    const all = engine.measure(engine.entries(engine.rootZone, true).filter((c) => !modal || isWithin(c.el, modal)));
    const start = all.find((c) => c.el === first) || all[0];
    const out: Exploration = { start: null, unreachable: [], coneZones: [], complete: true, states: [], moves: [] };
    if (!start) return out;
    out.start = start.el;

    const ids = new Map(all.map((c, i) => [c.el, i] as const));
    const seen = new Map<string, number>();
    const reached = new Set<HTMLElement>();
    const visit = (el: HTMLElement, rect: Rect, point: Point): number => {
      const key = `${ids.get(el)}|${Math.round(point.x)}|${Math.round(point.y)}`;
      let index = seen.get(key);
      if (index === undefined) {
        index = out.states.length;
        seen.set(key, index);
        reached.add(el);
        out.states.push({ el, rect, point, zone: engine.zoneOf(el) });
      }
      return index;
    };

    visit(start.el, start.rect, center(start.rect));
    let i = 0;
    for (; i < out.states.length && i < limit; i++) {
      const state = out.states[i]!;
      out.moves.push(DIRECTIONS.map((dir) => {
        const target = engine.find(dir, state);
        return target ? visit(target.el, target.rect, engine.landing(target, dir)) : -1;
      }));
    }
    out.complete = i === out.states.length;
    out.unreachable = all.filter((c) => !reached.has(c.el)).map((c) => c.el);

    // `cone` reaches the rest of a zone if focus gets into it and there are no zones inside.
    for (const zone of new Set(out.unreachable.map(engine.zoneOf))) {
      if (!zone || zone.options.score) continue;
      const own = engine.entries(zone);
      if (own.every((c) => !c.zone) && own.some((c) => reached.has(c.el))) out.coneZones.push(zone.element);
    }
    return out;
  });
}
