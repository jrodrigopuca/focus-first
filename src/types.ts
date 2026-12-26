/** Same name and values as in CSS Spatial Navigation. */
export type SpatialNavigationDirection = 'up' | 'down' | 'left' | 'right';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Rect extends Point {
  readonly width: number;
  readonly height: number;
}

export interface Origin {
  readonly rect: Rect;
  /** Focus point, in the same coordinates as `rect`. */
  readonly point: Point;
}

/** The lowest score wins. `null` discards the candidate. */
export type Score = (from: Origin, to: Rect, dir: SpatialNavigationDirection) => number | null;

export interface FocusEvents {
  /** Fires before focus moves. Call `preventDefault()` to stop it. */
  navbeforefocus: {
    from: HTMLElement | null;
    to: HTMLElement;
    dir: SpatialNavigationDirection;
    preventDefault(): void;
  };
  'focus-change': {
    from: HTMLElement | null;
    to: HTMLElement;
    /** `null` when focus did not arrive through a direction. */
    dir: SpatialNavigationDirection | null;
  };
  /** Fires when a zone has no candidate. Call `preventDefault()` to stay in it. */
  navnotarget: { zone: Zone; dir: SpatialNavigationDirection; preventDefault(): void };
}

export type Listen = <K extends keyof FocusEvents>(
  type: K,
  listener: (event: FocusEvents[K]) => void,
) => () => void;

export interface ZoneOptions {
  /** Return to the last focused element on entry. */
  remember?: boolean;
  /** Directions through which focus cannot leave. */
  block?: readonly SpatialNavigationDirection[];
  /** Replaces the default rule inside this zone. Not used if the zone contains other zones. */
  score?: Score;
}

export interface Zone {
  readonly element: HTMLElement;
  /** Its elements go back to the zone around it. */
  dispose(): void;
}

/** Optional handle for one element. Nothing is stored: every member measures when it is used. */
export interface Item {
  readonly element: HTMLElement;
  readonly rect: Rect;
  readonly focused: boolean;
  /** Where an arrow leads from here. Does not move focus. Event handlers are not taken into account. */
  neighbor(dir: SpatialNavigationDirection): Item | null;
  /** Pixels between the edges of both. 0 if they touch or overlap. */
  distanceTo(other: Item): number;
  /** `dir` is `null` when no arrow was involved. */
  on(
    type: 'focus' | 'blur',
    listener: (event: { item: Item; dir: SpatialNavigationDirection | null }) => void,
  ): () => void;
}

export interface FocusRootOptions {
  /** Applies to the container itself, which is also a zone. */
  score?: Score;
}

export interface FocusRoot {
  readonly active: HTMLElement | null;
  /** Always the same object for the same element. */
  item(element: HTMLElement): Item;
  zone(element: HTMLElement, options?: ZoneOptions): Zone;
  focus(element: HTMLElement): boolean;
  /** Returns `true` if focus moved. */
  move(dir: SpatialNavigationDirection): boolean;
  on: Listen;
  /** Stops listening and restores every `tabindex`. */
  dispose(): void;
}
