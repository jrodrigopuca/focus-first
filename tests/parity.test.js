import { describe, expect, it } from 'vitest';
import { cone, createFocusRoot } from '../src/index.ts';
import { explore } from '../src/explore.ts';
import { mount } from './dom.js';
import { LAB, PROTOTYPE } from './prototype.js';

const SCREENS = Number(process.env.SCREENS || 40);
const FROM = Number(process.env.FROM || 1);

/** Every way of standing on an element, and where each arrow leads: "Fox@120,80 up→Bee@…". */
const describeAll = (states, moves) => {
  const name = (s) => `${s.el.id}@${Math.round(s.point.x)},${Math.round(s.point.y)}`;
  return moves.map((row, i) => `${name(states[i])} → ${row.map((j) => (j < 0 ? '-' : name(states[j]))).join(' ')}`);
};

function compare(id, useCone) {
  const screen = LAB.create(id);
  const a = mount(screen);
  const root = createFocusRoot(a.page, useCone ? { score: cone } : {});
  a.zones.forEach(({ el, options }) => root.zone(el, useCone ? { ...options, score: cone } : options));
  const ours = explore(root);

  const b = mount(screen);
  const reference = PROTOTYPE.createFocusRoot(b.page, { roving: false, score: useCone ? PROTOTYPE.cone : undefined });
  b.zones.forEach(({ el, options }) => reference.zone(el, useCone ? { ...options, score: PROTOTYPE.cone } : options));
  const theirs = reference.explore({ trace: true });

  expect(describeAll(ours.states, ours.moves), id).toEqual(describeAll(theirs.queue, theirs.moves));
  expect(ours.unreachable.map((e) => e.id), id).toEqual(theirs.unreachable.map((e) => e.id));
  expect(ours.coneZones.map((e) => e.id), id).toEqual(theirs.coneZones.map((e) => e.id));
  return ours;
}

describe('chooses exactly the same as the prototype', () => {
  let moves = 0;
  for (const family of Object.keys(LAB.FAMILIES)) {
    it(`${family}, ${SCREENS} screens`, { timeout: 600000 }, () => {
      for (let seed = FROM; seed < FROM + SCREENS; seed++) for (const useCone of [false, true]) moves += compare(`${family}:${seed}`, useCone).moves.length * 4;
      if (process.env.SCREENS) console.log(family, 'moves compared so far', moves);
    });
  }
});

describe('reaches every element', () => {
  it('with our rule, in ordinary screens', { timeout: 60000 }, () => {
    const lost = [];
    for (const family of Object.keys(LAB.FAMILIES).filter((f) => f !== 'llama')) for (let seed = FROM; seed < FROM + 20; seed++) lost.push(...compare(`${family}:${seed}`, false).unreachable.map((e) => `${family}:${seed} ${e.id}`));
    expect(lost).toEqual([]);
  });
  it('with the cone, also in the hardest ones', () => {
    for (let seed = 500290; seed < 500310; seed++) expect(compare(`llama:${seed}`, true).unreachable).toEqual([]);
    expect(compare('llama:500299', false).unreachable.map((e) => e.id)).toEqual(['Tiger', 'Frog']);
  });
});
