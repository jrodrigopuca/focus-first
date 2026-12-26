import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    target: 'chrome68',
    minify: false,
    lib: { entry: { index: 'src/index.ts', keyboard: 'src/keyboard.ts', dev: 'src/dev.ts' }, formats: ['es'] },
  },
  test: { include: ['tests/*.test.js'] },
});
