/* Follows every arrow key from the first element with the real engine, and lists what goes wrong. */
(function (LAB) {
  'use strict';
  const DIRS = ['up', 'down', 'left', 'right'], BACK = [1, 0, 3, 2], DETOUR = 4;

  /** `root` is a focus root, `nameOf` gives an element's id, `G` is the engine's geometry. */
  function analyze(root, nameOf, G, options = {}) {
    const run = root.explore({ ...options, trace: true });
    const out = { complete: run.complete, states: run.states, reads: run.reads, elements: 0, moves: 0, unreachable: run.unreachable.map(nameOf), trapped: [], oneWay: [], detours: [], pairs: 0, slow: 0, skipped: [], noReturn: [], lost: [], steps: 0, ideal: 0, farthest: 0, direct: 1, directSteps: 0 };
    if (!run.complete || !run.start) return out;
    const { queue, moves } = run, els = new Map(); // element → its states
    queue.forEach((s, i) => { if (!els.has(s.el)) els.set(s.el, []); els.get(s.el).push(i); });
    out.elements = els.size + run.unreachable.length;
    const all = [...els.keys()].map((el) => queue[els.get(el)[0]]);

    /* Moves: can they be undone? Do they jump over something straight ahead? */
    const ways = new Map(all.map((s) => [s.el, new Set()])), seen = new Set();
    const add = (list, i, d, j, extra) => { const k = `${list === out.skipped}${nameOf(queue[i].el)}${d}${nameOf(queue[j].el)}`; if (!seen.has(k)) { seen.add(k); list.push({ from: nameOf(queue[i].el), dir: DIRS[d], to: nameOf(queue[j].el), ...extra }); } };
    let undone = 0;
    moves.forEach((row, i) => row.forEach((j, d) => {
      if (j < 0) return;
      out.moves++;
      const a = queue[i], b = queue[j]; ways.get(b.el).add(a.el);
      const back = moves[j][BACK[d]];
      if (back >= 0 && queue[back].el === a.el) undone++; else add(out.noReturn, i, d, j, { back: back < 0 ? null : nameOf(queue[back].el) });
      if (a.zone === b.zone && a.zone !== null && G.overlaps(a.rect, b.rect)) return;
      const over = all.find((c) => c.el !== a.el && c.el !== b.el && !G.overlaps(a.rect, c.rect) && !G.overlaps(b.rect, c.rect) && (a.zone !== b.zone || c.zone === a.zone)
        && G.sideOverlap(a.rect, c.rect, DIRS[d]) > 1 && G.gap(a.rect, c.rect, DIRS[d]) >= 0 && G.gap(c.rect, b.rect, DIRS[d]) >= 0);
      if (over) add(out.skipped, i, d, j, { over: nameOf(over.el) });
    }));
    out.undone = out.moves ? undone / out.moves : 1;
    ways.forEach((from, el) => { if (from.size === 1 && els.size > 2) out.oneWay.push(nameOf(el)); });

    /* Distances to each element from every state, walking the graph backwards. */
    const into = queue.map(() => []); moves.forEach((row, i) => row.forEach((j) => { if (j >= 0) into[j].push(i); }));
    let sum = 0, pairs = 0;
    const ideal = idealSteps(all, G);
    let idealSum = 0;
    for (const target of all) {
      const dist = new Array(queue.length).fill(-1), q = [...els.get(target.el)]; q.forEach((i) => { dist[i] = 0; });
      for (let h = 0; h < q.length; h++) for (const i of into[q[h]]) if (dist[i] < 0) { dist[i] = dist[q[h]] + 1; q.push(i); }
      if (q.length < queue.length) out.trapped.push({ to: nameOf(target.el), from: [...new Set(queue.filter((_, i) => dist[i] < 0).map((s) => nameOf(s.el)))] });
      /* Steps from each element, averaged over the ways of standing on it. */
      all.forEach((a, k) => {
        if (a === target) return;
        const ds = els.get(a.el).map((i) => dist[i]).filter((v) => v >= 0);
        if (!ds.length) return;
        const mean = ds.reduce((x, y) => x + y, 0) / ds.length;
        sum += mean; pairs++; idealSum += ideal[k][all.indexOf(target)]; out.farthest = Math.max(out.farthest, ...ds);
      });
      /* A neighbor in plain sight should not need a long way round. */
      for (const a of all) {
        if (a === target || a.zone !== target.zone) continue;
        const dir = DIRS.find((d) => G.gap(a.rect, target.rect, d) >= 0 && G.sideOverlap(a.rect, target.rect, d) > 1);
        if (!dir || all.some((c) => c !== a && c !== target && G.gap(a.rect, c.rect, dir) >= 0 && G.gap(c.rect, target.rect, dir) >= 0 && G.sideOverlap(a.rect, c.rect, dir) > 0 && G.sideOverlap(c.rect, target.rect, dir) > 0)) continue;
        els.get(a.el).forEach((i) => { out.pairs++; if (dist[i] >= DETOUR || dist[i] < 0) out.slow++; });
        const worst = Math.max(...els.get(a.el).map((i) => dist[i]));
        if (worst >= DETOUR) out.detours.push({ from: nameOf(a.el), dir, to: nameOf(target.el), steps: worst });
      }
    }
    out.steps = pairs ? sum / pairs : 0;
    out.ideal = pairs ? idealSum / pairs : 0;

    /* A person who presses the obvious arrow towards what they see, without planning the route. */
    let tries = 0, arrived = 0, taken = 0;
    for (const a of all) for (const b of all) {
      if (a === b) continue;
      tries++;
      let i = els.get(a.el)[0], n = 0; const been = new Set();
      while (queue[i].el !== b.el && !been.has(i)) {
        been.add(i);
        const next = obvious(queue[i].rect, b.rect, G).map((d) => moves[i][d]).find((j) => j >= 0);
        if (next === undefined) break;
        i = next; n++;
      }
      if (queue[i].el === b.el) { arrived++; taken += n; } else out.lost.push({ from: nameOf(a.el), to: nameOf(b.el) });
    }
    out.direct = tries ? arrived / tries : 1;
    out.directSteps = arrived ? taken / arrived : 0;
    return out;
  }

  /** Arrows (indexes of DIRS) that a person would try to go from box `a` to box `b`: first the axis with the larger distance. */
  function obvious(a, b, G) {
    const dx = b.x + b.width / 2 - a.x - a.width / 2, dy = b.y + b.height / 2 - a.y - a.height / 2;
    const v = dy < 0 ? 0 : 1, h = dx < 0 ? 2 : 3;
    const gv = G.gap(a, b, DIRS[v]), gh = G.gap(a, b, DIRS[h]);
    const verticalFirst = Math.max(gv, gh) >= 0 ? gv >= gh : Math.abs(dy) / a.height >= Math.abs(dx) / a.width;
    return verticalFirst ? [v, h] : [h, v];
  }

  /** Fewest moves if each arrow could take you to any neighbor in plain sight. A reference that no fixed rule can fully reach. */
  function idealSteps(all, G) {
    const next = all.map((a) => {
      const out = new Set();
      for (const dir of DIRS) {
        const ahead = all.filter((c) => c !== a && !G.overlaps(a.rect, c.rect) && G.gap(a.rect, c.rect, dir) >= 0);
        const aligned = ahead.filter((c) => G.sideOverlap(a.rect, c.rect, dir) > 0);
        const free = aligned.filter((c) => !aligned.some((b) => b !== c && G.gap(b.rect, c.rect, dir) >= 0 && G.sideOverlap(b.rect, c.rect, dir) > 0));
        (aligned.length ? free : ahead).forEach((c) => out.add(all.indexOf(c)));
      }
      all.forEach((c, i) => { if (c !== a && G.overlaps(a.rect, c.rect)) out.add(i); });
      return [...out];
    });
    return all.map((_, s) => {
      const dist = all.map(() => 0), seen = new Set([s]), q = [s];
      for (let h = 0; h < q.length; h++) for (const j of next[q[h]]) if (!seen.has(j)) { seen.add(j); dist[j] = dist[q[h]] + 1; q.push(j); }
      return dist;
    });
  }
  Object.assign(LAB, { analyze, DETOUR });
})(typeof window === 'undefined' ? (globalThis.LAB ||= {}) : (window.LAB ||= {}));
