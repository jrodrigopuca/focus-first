/* What each entry point adds to an app: bundled, minified and compressed. Fails if the engine goes over its budget. */
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

const BUDGET = 6 * 1024;
let failed = false;
for (const name of ['index', 'keyboard', 'dev']) {
  const result = await build({
    configFile: false, logLevel: 'silent',
    build: { write: false, target: 'chrome68', minify: true, lib: { entry: `src/${name}.ts`, formats: ['iife'], name: 'x' } },
  });
  const bytes = gzipSync([result].flat()[0].output[0].code).length;
  const over = name === 'index' && bytes > BUDGET;
  failed ||= over;
  console.log(`${name.padEnd(9)} ${(bytes / 1024).toFixed(2)} KB${name === 'index' ? ` of ${BUDGET / 1024} KB${over ? ': OVER BUDGET' : ''}` : ''}`);
}
process.exit(failed ? 1 : 0);
