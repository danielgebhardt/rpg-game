import { defineConfig, type Plugin } from 'vite';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');

/**
 * The story, data and rules are the main game's own files (../../src). They must never touch the main game's
 * saves (every page shares one origin), so every 'dawnshard.' storage key in them becomes 'dawnshard-painted2d.'.
 */
function ownSaves(): Plugin {
  let renamed = 0;
  return {
    name: 'own-saves',
    enforce: 'pre',
    transform(code, id) {
      if (!id.startsWith(root + '/src/') || !code.includes('localStorage')) return;
      const out = code.replaceAll(/(['"`])dawnshard\./g, (_, q: string) => (renamed++, `${q}dawnshard-painted2d.`));
      return { code: out, map: null };
    },
    buildEnd(err) {
      if (!err && renamed < 3) throw new Error(`own-saves: expected at least 3 storage keys to rename, found ${renamed}`);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [ownSaves()],
  resolve: { alias: { '@game': root + '/src' } },
  server: { fs: { allow: [root] } },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000, assetsInlineLimit: 0 },
});
