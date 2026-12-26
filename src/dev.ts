import { explore } from './explore.js';
import type { FocusRoot } from './types.js';

export { suggestZones } from './suggest.js';
export type { ZoneSuggestions } from './suggest.js';

export interface Reachability {
  readonly start: HTMLElement | null;
  readonly unreachable: readonly HTMLElement[];
  /** Zones where `score: cone` would reach them. */
  readonly coneZones: readonly HTMLElement[];
  /** `false` if the screen was too complex to check completely. */
  readonly complete: boolean;
}

/** For development: warns in the console about elements that arrow keys cannot reach. Does not move focus. */
export function warnUnreachable(root: FocusRoot, options: { from?: HTMLElement } = {}): Reachability {
  const { start, unreachable, coneZones, complete } = explore(root, options.from);
  if (!complete) console.warn('[focus-first] The screen is too complex to check completely.');
  else if (unreachable.length) {
    console.warn(`[focus-first] ${unreachable.length} element(s) cannot be reached with the arrow keys, starting from`, start, unreachable);
    if (coneZones.length) console.warn('[focus-first] The option `score: cone` should fix it in', coneZones);
  }
  return { start, unreachable: complete ? unreachable : [], coneZones: complete ? coneZones : [], complete };
}
