import type { Point, Rect, SpatialNavigationDirection as Direction } from './types.js';

export interface Shape {
  readonly rect: Rect;
}

export const DIRECTIONS: readonly Direction[] = ['up', 'down', 'left', 'right'];
export const OPPOSITE: Readonly<Record<Direction, Direction>> = { up: 'down', down: 'up', left: 'right', right: 'left' };

export const isVertical = (dir: Direction): boolean => dir === 'up' || dir === 'down';
export const right = (r: Rect): number => r.x + r.width;
export const bottom = (r: Rect): number => r.y + r.height;
export const clamp = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));
export const center = (r: Rect): Point => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });

/** Gap from `a` to `b` along `dir`. Negative when `b` is not fully beyond `a`. */
export function gap(a: Rect, b: Rect, dir: Direction): number {
  switch (dir) {
    case 'down': return b.y - bottom(a);
    case 'up': return a.y - bottom(b);
    case 'right': return b.x - right(a);
    case 'left': return a.x - right(b);
  }
}

/** Overlap of both boxes projected on the axis orthogonal to `dir`. Negative: the distance between them. */
export function sideOverlap(a: Rect, b: Rect, dir: Direction): number {
  return isVertical(dir)
    ? Math.min(right(a), right(b)) - Math.max(a.x, b.x)
    : Math.min(bottom(a), bottom(b)) - Math.max(a.y, b.y);
}

/** `b` is straight ahead of `a`: moving `a` along `dir` would hit it. 1 px absorbs rounding. */
export const isAhead = (a: Rect, b: Rect, dir: Direction): boolean => gap(a, b, dir) >= 0 && sideOverlap(a, b, dir) > 1;

/** Browsers round boxes to fractions of a pixel, so what is inside may stick out a little. */
export const contains = (a: Rect, b: Rect): boolean =>
  b.x >= a.x - 0.5 && b.y >= a.y - 0.5 && right(b) <= right(a) + 0.5 && bottom(b) <= bottom(a) + 0.5;

export const overlaps = (a: Rect, b: Rect): boolean =>
  Math.min(right(a), right(b)) > Math.max(a.x, b.x) && Math.min(bottom(a), bottom(b)) > Math.max(a.y, b.y);

/** Distance of CSS Spatial Navigation, section 8.4, for boxes that do not overlap (so its √overlap is 0). */
export function draftDistance(a: Rect, b: Rect, dir: Direction): number {
  const vertical = isVertical(dir);
  const size = vertical ? a.width : a.height;
  const side = sideOverlap(a, b, dir);
  const aside = Math.max(0, -side);
  const euclidean = Math.hypot(Math.max(0, gap(a, b, dir)), aside);
  const displacement = (aside + size / 2) * (vertical ? 2 : 30);
  const alignment = size ? (Math.max(0, side) / size) * 5 : 0;
  return euclidean + displacement - alignment;
}

/** The lowest score wins. Differences up to `tolerance` are ties, and ties keep the order of the list. */
export function minBy<T>(list: readonly T[], score: (item: T) => number, tolerance = 0): T | null {
  let best: T | null = null;
  let bestScore = Infinity;
  for (const item of list) {
    const s = score(item);
    if (s < bestScore - tolerance) {
      best = item;
      bestScore = s;
    }
  }
  return best;
}
