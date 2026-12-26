/* Reduces failing scenarios to the fewest elements that still fail, and groups the ones with the same shape.
   node lab/patterns.mjs --kind detours [--rule ours] [--families grid] [--n 100] [--from 1] [--top 5] */
import { LAB, run } from './engine.mjs';
const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback : process.argv[i + 1]; };
const kind = arg('kind', 'unreachable'), rule = arg('rule', 'ours'), n = Number(arg('n', 100)), top = Number(arg('top', 5)), from = Number(arg('from', 1));
const families = arg('families', Object.keys(LAB.FAMILIES).join(',')).split(',');

const fails = (s) => s.items.length > 1 && run(s, rule)[kind].length > 0;
function shrink(scenario) {
  let s = scenario, size = Math.ceil(s.items.length / 2);
  while (size >= 1) {
    let removed = false;
    for (let i = 0; i < s.items.length; ) {
      const items = [...s.items.slice(0, i), ...s.items.slice(i + size)], next = { ...s, items, zones: s.zones.filter((z) => items.some((b) => b.zone === z.id)) };
      if (fails(next)) { s = next; removed = true; } else i += size;
    }
    if (!removed || size > 1) size = size === 1 ? 0 : Math.floor(size / 2);
  }
  return s;
}
/** Order of the edges on each axis, ignoring exact sizes and mirror images. */
function shape(s) {
  const forms = [];
  for (const [mx, my] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const b = s.items.map((i) => ({ x: [i.x * mx, (i.x + i.w) * mx].sort((p, q) => p - q), y: [i.y * my, (i.y + i.h) * my].sort((p, q) => p - q), zone: i.zone }));
    const rank = (axis) => { const v = [...new Set(b.flatMap((i) => i[axis].map(Math.round)))].sort((p, q) => p - q); return (e) => v.indexOf(Math.round(e)); };
    const rx = rank('x'), ry = rank('y');
    forms.push(b.map((i) => [i.x.map(rx), i.y.map(ry)].join('/')).sort().join(' '));
  }
  return forms.sort()[0];
}
function draw(s) {
  const x0 = Math.min(...s.items.map((i) => i.x)), y0 = Math.min(...s.items.map((i) => i.y)), W = Math.max(...s.items.map((i) => i.x + i.w)) - x0, H = Math.max(...s.items.map((i) => i.y + i.h)) - y0;
  const kx = 56 / W, ky = Math.min(18, Math.max(6, H * kx / 2)) / H, g = Array.from({ length: Math.round(H * ky) + 1 }, () => Array(58).fill(' '));
  for (const i of [...s.items].sort((a, b) => b.w * b.h - a.w * a.h)) {
    const l = Math.round((i.x - x0) * kx), t = Math.round((i.y - y0) * ky), r = Math.max(l + 2, Math.round((i.x - x0 + i.w) * kx) - 1), b = Math.max(t + 1, Math.round((i.y - y0 + i.h) * ky) - 1);
    for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) if (g[y]) g[y][x] = y === t || y === b ? '-' : x === l || x === r ? '|' : ' ';
    [...i.id.slice(0, r - l - 1)].forEach((c, k) => { if (g[t]) g[t][l + 1 + k] = c; });
  }
  return g.map((r) => '    ' + r.join('').trimEnd()).join('\n');
}
const groups = new Map(); let failing = 0, total = 0;
for (const family of families) for (let seed = from; seed < from + n; seed++) {
  const s = LAB.create(`${family}:${seed}`); total++;
  if (!fails(s)) continue;
  failing++;
  const small = shrink(s), key = shape(small);
  if (!groups.has(key)) groups.set(key, { count: 0, small, ids: [] });
  const g = groups.get(key); g.count++; g.ids.push(s.id);
}
console.log(`${kind} (${rule}): ${failing} of ${total} scenarios, ${groups.size} shapes`);
for (const g of [...groups.values()].sort((a, b) => b.count - a.count).slice(0, top)) {
  console.log(`\n× ${g.count}   ${g.ids.slice(0, 4).join(' ')}\n${draw(g.small)}\n    ${JSON.stringify(run(g.small, rule)[kind].slice(0, 2))}\n    ${g.small.items.map((i) => `${i.id}[${[i.x, i.y, i.w, i.h].map(Math.round)}]${i.zone || ''}`).join(' ')}`);
}
