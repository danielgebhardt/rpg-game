import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

/** Chapter 10 opens here in the same deploy as in the main game: read off the main game's own switch. No file, or anything unexpected: closed. */
function lastChapterOpen(): boolean {
  try {
    return /export const CH10_OPEN(: boolean)? = true;/.test(readFileSync(new URL('../../src/game/scripts10.ts', import.meta.url), 'utf8'));
  } catch {
    return false;
  }
}

export default defineConfig({
  // relative paths: published under /rpg-game/experiments/hd2d/
  base: './',
  define: { __CH10_OPEN__: JSON.stringify(process.env.CH10 ? process.env.CH10 === 'open' : lastChapterOpen()) },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
});
