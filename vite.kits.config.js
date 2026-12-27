/* Pages with components made by others, to check that the engine works with them. They use the built package. */
import { defineConfig } from 'vite';

const dist = (name) => new URL(`dist/${name}.js`, import.meta.url).pathname;
export default defineConfig({
  base: '/dist-kits/',
  build: { outDir: 'dist-kits', rollupOptions: { input: ['tests/kits/matekit.html', 'tests/kits/radix.html'] } },
  resolve: { alias: [{ find: /^focus-first$/, replacement: dist('index') }, { find: 'focus-first/keyboard', replacement: dist('keyboard') }] },
});
