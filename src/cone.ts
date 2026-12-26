import { center } from './geometry.js';
import type { Score } from './types.js';

/** Stretching the vertical axis keeps the proof, and makes left and right keep to their row. */
const STRETCH = 1.5;

/**
 * A score for zones with irregular layouts: `root.zone(el, { score: cone })`. The nearest element ahead whose center
 * lies in a 90° sector. It reaches every element of a zone without zones inside. The proof is published: see
 * "Research on reaching everything" in docs/references.md.
 */
export const cone: Score = ({ rect }, to, dir) => {
  const a = center(rect);
  const b = center(to);
  const dx = b.x - a.x;
  const dy = (b.y - a.y) * STRETCH;
  const ahead = { right: dx, left: -dx, down: dy, up: -dy }[dir];
  const aside = { right: dy, left: -dy, down: -dx, up: dx }[dir];
  // Half-open, so that an element on the diagonal belongs to one arrow only.
  if (ahead <= 0 || aside <= -ahead || aside > ahead) return null;
  return ahead + Math.abs(aside) * 1e-6; // the second part only breaks ties
};
