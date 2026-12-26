/* Explores every state (element + focus point) reachable with arrow keys. Exposes window.REACH. */
(function () {
  const DIRS = ['up', 'down', 'left', 'right'], BACK = { up:'down', down:'up', left:'right', right:'left' };
  /** Returns unreachable elements, average steps, how many elements lead to each one, and how often a move can be undone. */
  function explore(root, elements, start) {
    const key = (el, p) => `${elements.indexOf(el)}|${Math.round(p.x)}|${Math.round(p.y)}`;
    root.place(start, null);
    const queue = [{ el:start, p:root.offset, steps:0 }], seen = new Set([key(start, root.offset)]);
    const steps = new Map([[start, 0]]), from = new Map(elements.map((el) => [el, new Set()]));
    let moves = 0, undone = 0;
    while (queue.length && seen.size < 20000) {
      const s = queue.shift();
      for (const dir of DIRS) {
        root.place(s.el, s.p);
        if (!root.move(dir)) continue;
        const el = root.active, p = root.offset;
        from.get(el).add(s.el);
        if (!steps.has(el)) steps.set(el, s.steps + 1);
        moves++; root.move(BACK[dir]); if (root.active === s.el) undone++;
        const k = key(el, p); if (!seen.has(k)) { seen.add(k); queue.push({ el, p, steps:s.steps + 1 }); }
      }
    }
    // A truncated run must never be read as "unreachable".
    if (queue.length) throw new Error(`Exploration stopped after ${seen.size} states`);
    return { unreachable:elements.filter((el) => !steps.has(el)), from, steps, undone:moves ? undone / moves : 1 };
  }
  /** Seeded random layouts: a 6 × 5 grid packed with elements of 1–3 columns and 1–2 rows, with some holes. */
  function randomLayout(seed) {
    let s = seed * 2654435761 % 4294967296; const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
    const used = Array.from({ length:5 }, () => Array(6).fill(false)), boxes = {};
    let id = 0;
    for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) {
      if (used[y][x]) continue;
      if (rnd() < 0.15) { used[y][x] = true; continue; }
      let w = 1 + Math.floor(rnd() * 3), h = 1 + Math.floor(rnd() * 2);
      while (x + w > 6 || used[y].slice(x, x + w).some(Boolean)) w--;
      if (y + h > 5) h = 1;
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) used[j][i] = true;
      boxes[`e${id++}`] = [x * 160, y * 80, w * 160 - 16, h * 80 - 16];
    }
    return boxes;
  }
  window.REACH = { explore, randomLayout };
})();
