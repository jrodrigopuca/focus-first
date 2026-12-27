/* What `focus-first/dev` needs from a root, without making it part of the public API. */
import type { FocusRoot, Origin, Point, Rect, SpatialNavigationDirection as Direction, Zone, ZoneOptions } from './types.js';

export interface ZoneState extends Zone {
  readonly options: ZoneOptions;
  last: HTMLElement | null;
  tabStop: HTMLElement | null;
}

export interface Entry {
  readonly el: HTMLElement;
  /** Set when the entry is a zone, which competes as a single box. */
  readonly zone: ZoneState | null;
}

export interface Candidate extends Entry {
  readonly rect: Rect;
  readonly remembered?: boolean;
  /** The outermost zone that was entered to get here. */
  readonly through?: ZoneState;
}

/** Where one is: an element, its box and the focus point. */
export interface State extends Origin {
  readonly el: HTMLElement | null;
  readonly zone: ZoneState | null;
}

export interface Target extends Candidate {
  readonly origin: State;
}

export interface Internals {
  readonly rootZone: ZoneState;
  zones(): ZoneState[];
  entries(zone: ZoneState, flat?: boolean): Entry[];
  measure(list: readonly Entry[]): Candidate[];
  find(dir: Direction, origin: State): Target | null;
  landing(target: Target, dir: Direction): Point;
  zoneOf(el: Element | null): ZoneState | null;
  active(): HTMLElement | null;
  /** Someone called `root.item()` with it. */
  isDeclared(el: HTMLElement): boolean;
  /** While `run` lasts, each box is measured once and the memory of zones is ignored. */
  withSnapshot<T>(run: () => T): T;
}

export const internals = new WeakMap<FocusRoot, Internals>();
