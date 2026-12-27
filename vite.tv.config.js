/* Pages to try the engine on a TV of the same network: compiled for old browsers, and without the development client. */
import { defineConfig } from 'vite';

const HOME = '/demo/tv.html';
export default defineConfig({
  build: { target: 'chrome68', outDir: 'dist-tv', rollupOptions: { input: ['demo/tv.html', 'demo/index.html', 'prototype/cards.html'] } },
  // A short address, because it is typed with a remote.
  plugins: [{ name: 'home', configurePreviewServer(server) { server.middlewares.use((req, _, next) => { if (req.url === '/') req.url = HOME; next(); }); } }],
});
