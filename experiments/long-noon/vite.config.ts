/** The Long Noon's page. The code is in src/noon/ and uses the repository's own node_modules (npm ci there first). */
import { defineConfig } from 'vite';

const run = process.env.GITHUB_RUN_NUMBER;

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  define: { __APP_VERSION__: JSON.stringify(run ? `0.2.${run}` : '0.2.0-dev') },
  build: { target: 'es2022', chunkSizeWarningLimit: 3000, emptyOutDir: true },
});
