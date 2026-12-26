import { describe, expect, it, vi } from 'vitest';
import { createFocusRoot } from '../src/index.ts';
import { explore } from '../src/explore.ts';
import { suggestZones } from '../src/suggest.ts';
import { mount } from './dom.js';
import { LAB } from './prototype.js';

const SCREENS = Number(process.env.SCREENS || 40);
const FROM = Number(process.env.FROM || 1);
globalThis.getComputedStyle ??= () => ({ overflow: 'visible' });
vi.spyOn(console, 'warn').mockImplementation(() => {});

describe('suggests the zones of a screen from its containers', () => {
  for (const family of Object.keys(LAB.FAMILIES).filter((f) => f.endsWith('-zones'))) {
    it(family, { timeout: 600000 }, () => {
      const count = { same: 0, missing: 0, extra: 0, lost: 0, again: 0 };
      for (let seed = FROM; seed < FROM + SCREENS; seed++) {
        const { page, zones } = mount(LAB.create(`${family}:${seed}`));
        const root = createFocusRoot(page);
        const { add } = suggestZones(root);
        const right = zones.map((z) => z.el).filter((el) => el.children.length > 1);
        const missing = right.filter((el) => !add.includes(el)).length, extra = add.filter((el) => !right.includes(el)).length;
        count.missing += missing; count.extra += extra; if (!missing && !extra) count.same++;
        add.forEach((el) => root.zone(el));
        count.again += suggestZones(root).add.length;
        count.lost += explore(root).unreachable.length;
      }
      if (process.env.SCREENS) console.log(family, JSON.stringify(count));
      expect(count.lost).toBe(0); // every element can still be reached
      expect(count.extra).toBe(0);
      expect(count.again).toBe(0); // following the advice ends it
    });
  }
});
