import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildTileset } from '../src/art/tiles';
import { GLYPHS } from '../src/engine/fontdata';
import { NOON_MAPS } from '../src/noon/data/world';
import { dress, FILL } from '../src/noon/flat/places';
import { noonTiles, skinned } from '../src/noon/flat/tiles';

/** signs of the code around the words, and the dot that `skillFacts` swaps for a dash */
const SIGNS = '{}$·';
const SRC = join(import.meta.dirname, '../src/noon');

describe('The Long Noon in 2D', () => {
  it('has a letter in the pixel font for everything that is said', () => {
    const missing = new Set<string>();
    const files = ['data', 'story', 'flat', 'rules'].flatMap((d) => readdirSync(join(SRC, d)).map((f) => join(SRC, d, f)));
    for (const f of files) {
      // what is inside quotes, with the comments (which may use any sign they like) taken out
      const text = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      for (const [, , s] of text.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)) for (const ch of s.replace(/\\./g, '')) if (!SIGNS.includes(ch) && !GLYPHS[ch]) missing.add(`${ch} in ${f.slice(SRC.length + 1)}: ${s.slice(0, 40)}`);
    }
    expect([...missing]).toEqual([]);
  });

  it('has a tile for everything on every map, whatever its levers are set to', () => {
    const { index } = buildTileset();
    noonTiles();
    const missing = new Set<string>();
    for (const m of Object.values(NOON_MAPS)) {
      const has = (name: string | undefined) => name === undefined || name === '' || skinned(m.skin, name) !== undefined || index[name] !== undefined || missing.add(`${m.id}: ${name}`);
      const flags = [...new Set([...(m.gates ?? []), ...(m.levers ?? []), ...(m.rides ?? [])].map((g) => g.flag).filter((f): f is string => !!f))];
      for (const on of [[], flags, ['ch10_done', 'hr_night', 'beat_lure']]) for (const r of dress(m, on)) for (const c of r) {
        has(c.base);
        has(c.obj);
      }
      const f = FILL[m.skin!];
      has(f?.base);
      has(f?.obj);
    }
    expect([...missing]).toEqual([]);
  });
});
