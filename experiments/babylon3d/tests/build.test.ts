import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { ownSaves } from '../vite.config';

const G = new URL('../../../src/', import.meta.url);
const read = (dir: string) => readdirSync(new URL(dir, G), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).map((f) => ({ f, id: `/src/${dir}${f}`, code: readFileSync(new URL(dir + f, G), 'utf8') }));

describe('shares nothing with the live game', () => {
  it('renames every storage key', () => {
    const t = ownSaves().transform as unknown as (c: string, id: string) => string | undefined;
    for (const dir of ['game/', 'ui/', 'data/'])
      for (const { f, id, code } of read(dir)) {
        const out = t(code, id) ?? code;
        expect(out, f).not.toMatch(/['"`]dawnshard\./);
      }
  });
});

describe('models', () => {
  it('every model named in the code is there', () => {
    const src = readdirSync(new URL('../src', import.meta.url), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts'));
    const files = readdirSync(new URL('../public/m', import.meta.url));
    const missing = new Set<string>();
    for (const f of src)
      for (const [, n] of readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').matchAll(/'((?:ch|mo|an|mg|lt|np|hx|dg|hw|fu|mv|rp|sh)_[A-Za-z0-9_]*[A-Za-z0-9])'/g))
        if (!files.some((x) => x === n + '.glb' || new RegExp('^' + n + '\\d').test(x))) missing.add(`${f}: ${n}`);
    expect([...missing]).toEqual([]);
  });
});
