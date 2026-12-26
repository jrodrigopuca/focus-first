/* Seeded scenario generators. Same id, same scenario. Works in Node and as a classic script (window.LAB). */
(function (LAB) {
  'use strict';
  const NAMES = 'Fox,Whale,Owl,Tiger,Frog,Panda,Crab,Horse,Bee,Koala,Shark,Parrot,Snail,Lion,Octopus,Duck,Zebra,Hedgehog,Dolphin,Camel,Bat,Penguin,Turtle,Monkey,Llama,Squid,Rooster,Wolf,Otter,Giraffe,Butterfly,Pig,Eagle,Rabbit,Snake,Sloth,Lobster,Elephant,Swan,Mouse,Kangaroo,Flamingo,Cow,Peacock,Badger,Rhino,Seal,Beaver'.split(',');

  /** Mulberry32. */
  function random(seed) {
    let a = (seed * 2654435761) >>> 0;
    const next = () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return { next, int: (min, max) => min + Math.floor(next() * (max - min + 1)), pick: (list) => list[Math.floor(next() * list.length)], chance: (p) => next() < p };
  }

  const box = (x, y, w, h, zone) => ({ x, y, w, h, ...(zone && { zone }) });

  /** Cards packed on a grid, with `holes` empty cells. */
  function pack(r, { columns, rows, cell, height, gap, widths, heights, holes, x = 0, y = 0, zone }) {
    const used = new Set(), out = [], at = (i, j) => `${i},${j}`;
    for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
      if (used.has(at(i, j))) continue;
      if (r.chance(holes)) { used.add(at(i, j)); continue; }
      let w = r.pick(widths), h = Math.min(r.pick(heights), rows - j);
      for (let k = 1; k < w; k++) if (i + k >= columns || used.has(at(i + k, j))) { w = k; break; }
      for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) used.add(at(i + a, j + b));
      out.push(box(x + i * (cell + gap), y + j * (height + gap), w * cell + (w - 1) * gap, h * height + (h - 1) * gap, zone));
    }
    return out;
  }

  function rail(r, { x = 0, y, width, zone }) {
    const w = r.int(90, 320), h = r.int(70, 180), gap = r.pick([8, 16, 24]), count = r.int(3, 9), out = [];
    let left = x - (r.chance(0.4) ? r.int(0, w - 1) : 0); // the row may be scrolled
    for (let i = 0; i < count && left < x + width; i++) { out.push(box(left, y, w, h, zone)); left += w + gap; }
    return { items: out, height: h };
  }

  /** Each family returns { items, zones? }. Zones are containers declared to the engine. */
  const FAMILIES = {
    'grid': { about: 'Cards of 1–4 columns and 1–3 rows, tightly packed', make: (r) => ({ items: pack(r, { columns: 12, rows: 9, cell: 100, height: 92, gap: r.pick([0, 8, 16, 32]), widths: [1, 1, 2, 2, 3, 4], heights: [1, 1, 1, 2, 2, 3], holes: 0.05 }) }) },
    'sparse': { about: 'The same grid with half of it empty', make: (r) => ({ items: pack(r, { columns: 10, rows: 9, cell: 110, height: 80, gap: 16, widths: [1, 1, 2, 3], heights: [1, 1, 2], holes: 0.5 }) }) },
    'masonry': { about: 'Columns of equal width and free heights', make: (r) => {
      const columns = r.int(3, 6), w = 180, gap = 16, items = [];
      for (let c = 0; c < columns; c++) for (let y = 0; y < 900;) { const h = r.int(60, 340); items.push(box(c * (w + gap), y, w, h)); y += h + gap; }
      return { items };
    } },
    'free': { about: 'Any size at any position, without overlapping', make: (r) => {
      const items = [];
      for (let t = 0; t < 700 && items.length < 36; t++) {
        const w = 60 + r.next() * r.next() * 420, h = 40 + r.next() * r.next() * 300, x = r.next() * (1300 - w), y = r.next() * (1300 - h);
        if (items.every((o) => x + w + 8 <= o.x || o.x + o.w + 8 <= x || y + h + 8 <= o.y || o.y + o.h + 8 <= y)) items.push(box(x, y, w, h));
      }
      return { items };
    } },
    'overlap': { about: 'Uneven grid whose cards partly cover each other', make: (r) => ({ items: pack(r, { columns: 7, rows: 5, cell: 130, height: 100, gap: 10, widths: [1, 1, 2], heights: [1, 1, 2], holes: 0.1 }).map((b) => box(b.x + r.int(-20, 20), b.y + r.int(-20, 20), b.w, b.h)) }) },
    'llama': { about: 'A small card right below a wide one, with others nearby but aside. Variations of free:2180, where Llama was unreachable', make: (r) => {
      const base = [[402, 701, 381, 144], [837, 789, 61, 95], [312, 862, 77, 46], [620, 966, 97, 44], [451, 1025, 93, 176], [805, 1033, 136, 101], [558, 434, 68, 187], [672, 452, 62, 78], [698, 1149, 152, 129], [998, 883, 204, 108]];
      const items = [], vary = (v, by) => v + (r.next() * 2 - 1) * by;
      for (const [x, y, w, h] of base) for (let t = 0; t < 40; t++) {
        const b = box(vary(x, 60), vary(y, 50), Math.max(40, vary(w, w * 0.35)), Math.max(36, vary(h, h * 0.35)));
        if (items.every((o) => b.x + b.w + 6 <= o.x || o.x + o.w + 6 <= b.x || b.y + b.h + 6 <= o.y || o.y + o.h + 6 <= b.y)) { items.push(b); break; }
      }
      return { items };
    } },
    'nested': { about: 'Focusable cards with focusable buttons inside', make: (r) => {
      const items = [], w = 260, h = 200;
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
        const x = i * (w + 20), y = j * (h + 20); items.push(box(x, y, w, h));
        const n = r.int(0, 3); for (let k = 0; k < n; k++) items.push(box(x + 12 + k * 80, y + h - 52, 70, 40));
      }
      return { items };
    } },
    'rails': { about: 'Rows of cards, each with its own size and scroll. No zones', make: (r) => {
      const items = []; let y = 0;
      for (let i = r.int(3, 6); i > 0; i--) { const row = rail(r, { y, width: 1300 }); items.push(...row.items); y += row.height + r.int(16, 70); }
      return { items };
    } },
    'rails-zones': { about: 'The same rows, each one declared as a zone', make: (r) => {
      const items = [], zones = []; let y = 0;
      for (let i = r.int(3, 6), n = 0; n < i; n++) { const row = rail(r, { y, width: 1300, zone: `row${n}` }); items.push(...row.items); zones.push({ id: `row${n}`, x: 0, y, w: 1300, h: row.height }); y += row.height + r.int(16, 70); }
      return { items, zones };
    } },
    'app-zones': { about: 'Side menu, top bar and content, all of them zones', make: (r) => {
      const items = [], side = r.int(80, 240), top = r.int(50, 90), h = r.int(40, 70), links = r.int(3, 9), tabs = r.int(2, 6);
      for (let i = 0; i < links; i++) items.push(box(10, 10 + i * (h + 10), side - 20, h, 'menu'));
      for (let i = 0; i < tabs; i++) items.push(box(side + 20 + i * 130, 10, 120, top - 20, 'bar'));
      const content = pack(r, { columns: 7, rows: 6, cell: 130, height: 110, gap: 16, widths: [1, 1, 2, 3], heights: [1, 1, 2], holes: 0.15, x: side + 20, y: top + 20, zone: 'content' });
      return { items: [...items, ...content], zones: [{ id: 'menu', x: 0, y: 0, w: side, h: 760 }, { id: 'bar', x: side, y: 0, w: 1040, h: top }, { id: 'content', x: side, y: top, w: 1040, h: 780 }] };
    } },
    'grids-zones': { about: 'Stacked grids of equal cards, each one a zone, with an incomplete last row', make: (r) => {
      const items = [], zones = []; let y = 0;
      for (let n = 0, count = r.int(2, 4); n < count; n++) {
        const columns = r.int(3, 8), gap = r.pick([8, 16, 24]), w = (1200 - gap * (columns - 1)) / columns, h = r.int(70, 160), full = r.int(1, 2), last = r.int(1, columns - 1), id = `grid${n}`;
        for (let i = 0; i < full * columns + last; i++) items.push(box((i % columns) * (w + gap), y + Math.floor(i / columns) * (h + gap), w, h, id));
        const height = (full + 1) * (h + gap) - gap; zones.push({ id, x: 0, y, w: 1200, h: height }); y += height + r.int(16, 60);
      }
      return { items, zones };
    } },
    'panels-zones': { about: 'A grid of zones of different sizes, with cards inside', make: (r) => {
      const items = [], zones = [];
      pack(r, { columns: 4, rows: 4, cell: 310, height: 200, gap: 20, widths: [1, 1, 2], heights: [1, 1, 2], holes: 0.1 }).forEach((z, n) => {
        const id = `panel${n}`; zones.push({ id, ...z });
        items.push(...pack(r, { columns: Math.floor((z.w - 10) / 90), rows: Math.floor((z.h - 10) / 60), cell: 80, height: 50, gap: 10, widths: [1, 1, 2], heights: [1, 1, 2], holes: 0.35, x: z.x + 10, y: z.y + 10, zone: id }));
      });
      return { items, zones: zones.filter((z) => items.some((i) => i.zone === z.id)) };
    } },
  };

  /** `id` looks like "grid:12". Items are in reading order inside each zone, as in a well-built page. */
  function create(id) {
    const [family, seed] = id.split(':'), r = random(Number(seed) + family.length * 7919);
    const { items, zones = [] } = FAMILIES[family].make(r);
    const order = new Map(zones.map((z, i) => [z.id, i]));
    items.sort((a, b) => (order.get(a.zone) ?? -1) - (order.get(b.zone) ?? -1) || a.y - b.y || a.x - b.x);
    return { id, items: items.map((b, i) => ({ id: NAMES[i % NAMES.length] + (i < NAMES.length ? '' : Math.floor(i / NAMES.length) + 1), ...b })), zones };
  }

  Object.assign(LAB, { FAMILIES, create, random });
})(typeof window === 'undefined' ? (globalThis.LAB ||= {}) : (window.LAB ||= {}));
