/* The prototype, as the reference for the engine: every decision was measured and approved there. */
import fs from 'node:fs';
import '../lab/scenarios.js';

export const LAB = globalThis.LAB;
const window = {};
new Function('window', 'document', fs.readFileSync(new URL('../prototype/engine.js', import.meta.url), 'utf8'))(window, { activeElement: null });
export const PROTOTYPE = window.FF;
