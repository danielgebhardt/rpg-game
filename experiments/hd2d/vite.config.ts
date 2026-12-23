import { defineConfig } from 'vite';

const run = process.env.GITHUB_RUN_NUMBER;

export default defineConfig({
  // relative paths: published under /rpg-game/experiments/hd2d/
  base: './',
  // the rules, story and data are the game's own, in ../../src (through core/)
  server: { fs: { allow: ['../..'] } },
  define: { __APP_VERSION__: JSON.stringify(run ? `0.1.${run}` : '0.1.0-dev') },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
});
