/* What items and zones are to those who use the engine. Nothing is stored: every member measures when it is used. */
import { bottom, right } from './geometry.js';
import { isWithin } from './dom.js';
import type { ZoneState } from './internals.js';
import type { Box, BoxEvent, Item, Rect, SpatialNavigationDirection as Direction, Zone, ZoneOptions } from './types.js';

/** What a box asks its root. */
export interface Host {
  active(): HTMLElement | null;
  /** The arrow that is moving focus right now, if any. */
  arrow(): Direction | null;
  besideItem(el: HTMLElement, dir: Direction): Item | null;
  besideZone(zone: ZoneState, dir: Direction): Item | Zone | null;
  count(zone: ZoneState): number;
  remove(zone: ZoneState): void;
  /** How to stop every listener, with the box it belongs to. */
  readonly listening: Map<() => void, Box>;
}

abstract class BaseBox implements Box {
  constructor(protected readonly host: Host, readonly element: HTMLElement) {}

  abstract readonly focused: boolean;
  abstract neighbor(dir: Direction): Item | Zone | null;
  protected abstract readonly events: Readonly<Record<'focus' | 'blur', 'focus' | 'blur' | 'focusin' | 'focusout'>>;
  /** Whether focus comes from outside, or goes there. */
  protected abstract crosses(event: FocusEvent): boolean;

  get rect(): Rect {
    return this.element.getBoundingClientRect();
  }

  distanceTo(other: Box): number {
    const a = this.rect;
    const b = other.rect;
    return Math.hypot(Math.max(0, b.x - right(a), a.x - right(b)), Math.max(0, b.y - bottom(a), a.y - bottom(b)));
  }

  on(type: 'focus' | 'blur', fn: (event: BoxEvent<this>) => void): () => void {
    const { element, host } = this;
    const name = this.events[type];
    const listener = (event: FocusEvent): void => {
      if (this.crosses(event)) fn({ box: this, dir: host.arrow() });
    };
    const off = (): void => {
      element.removeEventListener(name, listener);
      host.listening.delete(off);
    };
    element.addEventListener(name, listener);
    host.listening.set(off, this);
    return off;
  }
}

export class ItemBox extends BaseBox implements Item {
  protected readonly events = { focus: 'focus', blur: 'blur' } as const;
  protected crosses(): boolean { return true; }

  get focused(): boolean { return this.host.active() === this.element; }
  neighbor(dir: Direction): Item | null { return this.host.besideItem(this.element, dir); }
}

export class ZoneBox extends BaseBox implements ZoneState {
  last: HTMLElement | null = null;
  tabStop: HTMLElement | null = null;
  protected readonly events = { focus: 'focusin', blur: 'focusout' } as const;

  constructor(host: Host, element: HTMLElement, readonly options: ZoneOptions) { super(host, element); }

  protected crosses({ relatedTarget }: FocusEvent): boolean {
    return !relatedTarget || !isWithin(relatedTarget as Element, this.element);
  }

  get focused(): boolean {
    const el = this.host.active();
    return Boolean(el && isWithin(el, this.element));
  }
  get count(): number { return this.host.count(this); }
  neighbor(dir: Direction): Item | Zone | null { return this.host.besideZone(this, dir); }
  dispose(): void { this.host.remove(this); }
}
