/**
 * The Long Noon's page, in HD-2D. Its rules, data and story are in src/noon/, its scenes here, and the renderer is the
 * first game's HD-2D version (experiments/hd2d/src), imported as it stands. Uses the repository's vite (npm ci there first).
 */
import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const root = resolve(import.meta.dirname, '../..');
const src = resolve(root, 'src') + sep;
const core = resolve(root, 'experiments/hd2d/core') + sep;

/**
 * The renderer brings its own copy of the first game's shared code (experiments/hd2d/core), and src/noon/ asks for the
 * original in src/. Both must be one module, or the page would have two sets of songs, settings and sounds: the copy wins.
 */
const oneCore = (): Plugin => ({
  name: 'one-core',
  enforce: 'pre',
  async resolveId(id, from, o) {
    if (!id.startsWith('.') || !from) return null;
    const r = await this.resolve(id, from, { ...o, skipSelf: true });
    if (!r?.id.startsWith(src) || r.id.startsWith(src + 'noon' + sep)) return r;
    const twin = core + r.id.slice(src.length);
    return existsSync(twin) ? twin : r;
  },
});
const own = (p: string) => resolve(import.meta.dirname, 'node_modules', p);
const run = process.env.GITHUB_RUN_NUMBER;

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  plugins: [oneCore()],
  // hd2d's own node_modules may not be there when this builds
  resolve: { alias: [{ find: /^three$/, replacement: own('three/build/three.module.js') }, { find: /^@fontsource\//, replacement: own('@fontsource') + '/' }] },
  define: { __APP_VERSION__: JSON.stringify(run ? `0.3.${run}` : '0.3.0-dev') },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000, emptyOutDir: true },
});
