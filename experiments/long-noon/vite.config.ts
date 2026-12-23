/**
 * The Long Noon's page, in HD-2D. Its rules, data and story are in src/noon/, its scenes here, and the renderer is the
 * first game's HD-2D version (experiments/hd2d/src), imported as it stands. Uses the repository's vite (npm ci there first).
 */
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const own = (p: string) => resolve(import.meta.dirname, 'node_modules', p);
const run = process.env.GITHUB_RUN_NUMBER;

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  // hd2d's own node_modules may not be there when this builds
  resolve: { alias: [{ find: /^three$/, replacement: own('three/build/three.module.js') }, { find: /^@fontsource\//, replacement: own('@fontsource') + '/' }] },
  define: { __APP_VERSION__: JSON.stringify(run ? `0.3.${run}` : '0.3.0-dev') },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000, emptyOutDir: true },
});
