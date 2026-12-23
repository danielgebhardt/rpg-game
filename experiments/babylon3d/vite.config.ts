import { defineConfig, type Plugin } from 'vite';
import { fileURLToPath } from 'node:url';

/**
 * The live game shares this origin's localStorage. Every storage key the shared game code uses starts with
 * 'dawnshard.', so it is renamed on the way in: this build can never read or write the real saves.
 */
export const ownSaves = (): Plugin => ({
  name: 'own-saves',
  enforce: 'pre',
  transform(code, id) {
    if (!id.includes('/src/game/') && !id.includes('/src/ui/')) return;
    if (code.includes("'dawnshard.")) return code.replaceAll("'dawnshard.", "'dawnshard-babylon3d.");
  },
});

export default defineConfig({
  base: './',
  plugins: [ownSaves()],
  resolve: { alias: { '@game': fileURLToPath(new URL('../../src', import.meta.url)) } },
  server: { hmr: false, fs: { allow: ['../..', '/home/user/t'] } },
  build: { target: 'es2022', chunkSizeWarningLimit: 9000, rollupOptions: { input: { index: 'index.html' } } },
});
