/** Bundles core/src into game/core.js (an IIFE that sets globalThis.DS) and writes art/looks.json. Usage: node core/build.mjs */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const { build } = createRequire(path.join(root, 'package.json'))('esbuild');
const out = path.join(here, '../game/core.js');
const looks = path.join(here, '../art/looks.json');

// the storybook's own instruments (src/audio.ts) stand in for the live game's chiptune wherever that is imported
const liveAudio = path.join(root, 'src/game/audio.ts');
const ownAudio = path.join(here, 'src/audio.ts');
const swapAudio = {
  name: 'swap-audio',
  setup(b) {
    b.onResolve({ filter: /(^|\/)audio(\.ts)?$/ }, (a) => {
      const to = path.resolve(a.resolveDir, a.path).replace(/(\.ts)?$/, '.ts');
      return to === liveAudio && a.importer !== ownAudio ? { path: ownAudio } : null;
    });
  },
};

const r = await build({
  entryPoints: [path.join(here, 'src/main.ts')],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2020',
  charset: 'utf8',
  minifySyntax: true,
  minifyWhitespace: true,
  legalComments: 'none',
  define: { localStorage: 'globalThis.DSStorage', window: 'globalThis.DSWindow', document: 'globalThis.DSDocument' },
  metafile: true,
  plugins: [swapAudio],
  logLevel: 'warning',
});
const bad = Object.keys(r.metafile.inputs).filter((f) => /node_modules|src\/ui\/|src\/game\/scenes\/|platform\.ts/.test(f));
if (bad.length) throw new Error(`the core must not contain: ${bad.join(', ')}`);

// try it before anyone else gets it
const code = r.outputFiles[0].text;
const box = vm.createContext({ console });
vm.runInContext(code, box);
const all = JSON.parse(box.DS.req('looks', ''));
if (all.error) throw new Error(all.error);

const put = (file, text) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);
};
put(out, code);
put(looks, JSON.stringify(all, null, 1));
console.log(`core.js ${(code.length / 1024).toFixed(0)} KB, ${Object.keys(all).length} looks`);
