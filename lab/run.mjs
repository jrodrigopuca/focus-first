/* node lab/run.mjs [--n 200] [--from 1] [--rules ours,draft,chrome] [--families grid,free] [--total 1] [--json file]
   Goal: reach every element in as few moves as possible. The columns are explained in README.md. */
import fs from 'node:fs';
import { LAB, run } from './engine.mjs';
const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback : process.argv[i + 1]; };
const n = Number(arg('n', 200)), from = Number(arg('from', 1)), rules = arg('rules', 'ours,draft,chrome').split(','), families = arg('families', Object.keys(LAB.FAMILIES).join(',')).split(',');
const report = [], began = performance.now(), table = {};
const mean = (list, key) => list.reduce((s, a) => s + a[key], 0) / list.length, count = (list, key) => list.reduce((s, a) => s + a[key].length, 0);
for (const rule of rules) for (const family of families) for (let seed = from; seed < from + n; seed++) {
  const id = `${family}:${seed}`; report.push({ id, family, rule, ...run(LAB.create(id), rule) });
}
for (const family of arg('total') ? ['ALL'] : [...families, 'ALL']) for (const rule of rules) {
  const all = report.filter((a) => a.rule === rule && (family === 'ALL' || a.family === family)), ok = all.filter((a) => a.complete);
  table[`${family} · ${rule}`] = {
    unreachable: count(ok, 'unreachable'), trapped: count(ok, 'trapped'), steps: +mean(ok, 'steps').toFixed(3), ideal: +mean(ok, 'ideal').toFixed(3), farthest: +mean(ok, 'farthest').toFixed(2),
    'direct %': +(100 * mean(ok, 'direct')).toFixed(2), 'direct steps': +mean(ok, 'directSteps').toFixed(3),
    skipped: count(ok, 'skipped'), boxes: +mean(ok, 'reads').toFixed(1), 'undone %': +(100 * mean(ok, 'undone')).toFixed(1), ...(ok.length < all.length && { incomplete: all.length - ok.length }),
  };
}
console.table(table);
console.log(`${report.length} runs in ${((performance.now() - began) / 1000).toFixed(1)} s`);
const json = arg('json'); if (json) fs.writeFileSync(json, JSON.stringify(report));
