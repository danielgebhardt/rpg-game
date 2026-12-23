import { defineConfig } from 'vite';

export default defineConfig({
  // relative paths: published under /rpg-game/experiments/hd2d/
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
});
