/* Which box an arrow leads to. Pure geometry: no DOM. The reasons are in docs/engine.md and docs/references.md. */
import {
  bottom, center, contains, DIRECTIONS, draftDistance, gap, isAhead, isVertical, minBy, OPPOSITE, overlaps, right, sideOverlap,
} from './geometry.js';
import type { Shape } from './geometry.js';
import type { Origin, Rect, Score, SpatialNavigationDirection as Direction } from './types.js';

/** How much of the rule applies. The upper levels ask the lower ones what other elements would choose. */
export const enum Level {
  /** The nearest row, and the focus point within it. Also used when entering a zone. */
  Base,
  /** Left and right stop at the end of a row (D10). */
  RowEnd,
  /** An element that nobody would choose takes the place of the winner (D11). */
  Full,
}

/** Above this, `Full` is skipped: it looks at every candidate from every other one. */
const LONELY_LIMIT = 100;
/** Only the nearest few are checked, because each check is a search. */
const NEAREST = 3;

/** The lowest score of a zone wins and `null` discards. */
export function selectByScore<T extends Shape>(origin: Origin, list: readonly T[], dir: Direction, score: Score): T | null {
  return minBy(list, (c) => {
    const s = score(origin, c.rect, dir);
    return s === null ? Infinity : s;
  });
}

export function select<T extends Shape>(origin: Origin, list: readonly T[], dir: Direction, level: Level = Level.Full): T | null {
  const { rect } = origin;

  // Elements inside the current one are entered from the side on which they are (D8).
  const inner = list.filter((c) => contains(rect, c.rect) && sideOf(c.rect, rect) === dir);
  if (inner.length) return pickInRow(origin, inner, list, dir, level);

  const pool = list.filter((c) => touches(rect, c.rect, dir) || (!overlaps(rect, c.rect) && gap(rect, c.rect, dir) >= 0));

  // From an inner element: first its siblings, then the element around it, then the rest.
  const outer = minBy(list.filter((c) => contains(c.rect, rect)), (c) => c.rect.width * c.rect.height);
  if (outer) {
    const siblings = pool.filter((c) => contains(outer.rect, c.rect));
    if (siblings.length) return pickInRow(origin, siblings, list, dir, level);
    if (OPPOSITE[sideOf(rect, outer.rect)] === dir) return outer;
  }

  const winner = pickInRow(origin, pool, list, dir, level);
  if (!winner || level < Level.Full || list.length > LONELY_LIMIT) return winner;
  return findLonely(rect, pool, list, dir, winner) || winner;
}

/** The draft's formula picks the nearest row (or column), and the focus point picks within it (D1). */
function pickInRow<T extends Shape>({ rect, point }: Origin, pool: readonly T[], list: readonly T[], dir: Direction, level: Level): T | null {
  const vertical = isVertical(dir);
  let candidates = pool;
  if (level >= Level.RowEnd && !vertical && !candidates.some((c) => sideOverlap(rect, c.rect, dir) > 1)) {
    // Nothing straight ahead: the row ends here. Going aside is only for what would otherwise be left out.
    const all: Shape[] = [...list, { rect }];
    candidates = nearestFew(rect, candidates, dir).filter((c) => isOrphan(c, all, Level.Base));
  }

  // Browsers round boxes to fractions of a pixel. Without a tolerance, that rounding would decide ties.
  const nearestOf = (boxes: readonly T[]): T | null => minBy(boxes, (c) => draftDistance(rect, c.rect, dir), 0.5);
  const nearest = nearestOf(candidates);
  if (!nearest) return null;

  const n = nearest.rect;
  const band = candidates.filter(({ rect: r }) => (vertical ? r.y < bottom(n) && bottom(r) > n.y : r.x < right(n) && right(r) > n.x));
  // Whatever lies beyond another box is not in the row.
  const row = band.filter((c) => !band.some((b) => b !== c && isBehind(b.rect, c.rect, dir)));

  const aside = ({ rect: r }: T): number =>
    vertical ? Math.max(0, r.x - point.x, point.x - right(r)) : Math.max(0, r.y - point.y, point.y - bottom(r));
  const least = Math.min(...row.map(aside));
  const tied = row.filter((c) => aside(c) <= least + 1);
  if (tied.length < 2) return nearestOf(tied);

  // In a tie the smaller one wins, because it has fewer ways in.
  const side = ({ rect: r }: T): number => (vertical ? r.width : r.height);
  const shortest = Math.min(...tied.map(side));
  return nearestOf(tied.filter((c) => side(c) <= shortest + 1));
}

/** An element straight ahead that nobody chooses, if the winner has another way in. */
function findLonely<T extends Shape>(rect: Rect, pool: readonly T[], list: readonly T[], dir: Direction, winner: T): T | null {
  const self: Shape = { rect };
  const all: Shape[] = [...list, self];
  const straight = pool.filter((c) => c !== winner && sideOverlap(rect, c.rect, dir) > 1);
  const lonely = nearestFew(rect, straight, dir).find((c) =>
    facing(c, OPPOSITE[dir], all) === self && isOrphan(c, all, Level.RowEnd) && !hasWayIn(c, null, all));
  return lonely && hasWayIn(winner, self, all) ? lonely : null;
}

function nearestFew<T extends Shape>(rect: Rect, boxes: readonly T[], dir: Direction): T[] {
  const rest = [...boxes];
  const out: T[] = [];
  while (out.length < NEAREST) {
    const next = minBy(rest, (c) => draftDistance(rect, c.rect, dir));
    if (!next) break;
    rest.splice(rest.indexOf(next), 1);
    out.push(next);
  }
  return out;
}

/** The nearest box straight ahead of `box`. */
const facing = (box: Shape, dir: Direction, all: readonly Shape[]): Shape | null =>
  minBy(all.filter((b) => b !== box && isAhead(box.rect, b.rect, dir)), (b) => draftDistance(box.rect, b.rect, dir));

/** What the rule chooses from the center of `box`. */
const chosenFrom = (box: Shape, dir: Direction, all: readonly Shape[], level: Level): Shape | null =>
  select({ rect: box.rect, point: center(box.rect) }, all.filter((b) => b !== box), dir, level);

/** None of the neighbors that `box` has straight ahead would choose it when coming back. */
const isOrphan = (box: Shape, all: readonly Shape[], level: Level): boolean =>
  DIRECTIONS.every((dir) => {
    const neighbor = facing(box, dir, all);
    return !neighbor || chosenFrom(neighbor, OPPOSITE[dir], all, level) !== box;
  });

/** Some element, other than `except`, chooses `box` with some arrow. */
const hasWayIn = (box: Shape, except: Shape | null, all: readonly Shape[]): boolean =>
  all.some((e) => e !== box && e !== except && DIRECTIONS.some((dir) =>
    (gap(e.rect, box.rect, dir) >= 0 || overlaps(e.rect, box.rect)) && chosenFrom(e, dir, all, Level.RowEnd) === box));

/** A box that partly covers the current one counts only on the side where it overlaps least (D7). */
function touches(a: Rect, b: Rect, dir: Direction): boolean {
  if (!overlaps(a, b) || contains(a, b) || contains(b, a)) return false;
  const shift = { down: bottom(a) - b.y, up: bottom(b) - a.y, right: right(a) - b.x, left: right(b) - a.x };
  return shift[dir] === Math.min(shift.down, shift.up, shift.right, shift.left);
}

/** `b` lies beyond `a`, or mostly beyond it if it partly covers it. Comparing centers, two boxes are never behind each other. */
function isBehind(a: Rect, b: Rect, dir: Direction): boolean {
  if (gap(a, b, dir) >= 0) return true;
  const p = center(a);
  const q = center(b);
  const ahead = { down: q.y - p.y, up: p.y - q.y, right: q.x - p.x, left: p.x - q.x };
  return ahead[dir] > 0 && touches(a, b, dir);
}

/** On which side of `outer` lies `inner`, relative to the size of `outer`. */
function sideOf(inner: Rect, outer: Rect): Direction {
  const a = center(inner);
  const b = center(outer);
  const dx = (a.x - b.x) / outer.width;
  const dy = (a.y - b.y) / outer.height;
  if (Math.abs(dy) >= Math.abs(dx)) return dy < 0 ? 'up' : 'down';
  return dx < 0 ? 'left' : 'right';
}
