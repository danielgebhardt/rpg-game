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

/** This look has no art for chapter 10, so the story stops after chapter 9 here, whatever the main game does. */
const endsAtNine = (): Plugin => {
  let shut = false;
  return {
    name: 'ends-at-nine',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('/src/game/scripts10.ts')) return;
      const out = code.replace(/export const CH10_OPEN: boolean = (true|false);/, 'export const CH10_OPEN: boolean = false;');
      shut = out.includes('CH10_OPEN: boolean = false;');
      return { code: out, map: null };
    },
    buildEnd(err) {
      if (!err && !shut) throw new Error('ends-at-nine: CH10_OPEN was not found in scripts10.ts');
    },
  };
};

export default defineConfig({
  base: './',
  plugins: [ownSaves(), endsAtNine()],
  resolve: { alias: { '@game': fileURLToPath(new URL('../../src', import.meta.url)) } },
  server: { hmr: false, fs: { allow: ['../..', '/home/user/t'] } },
  build: { target: 'es2022', chunkSizeWarningLimit: 9000, rollupOptions: { input: { index: 'index.html' } } },
});
