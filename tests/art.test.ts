/** Who and what is drawn as itself: the story's people, the bosses and the places they are fought in (2D). */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { BOSS_ART } from '../src/art/bosses';
import { LOOKS, characterFrames } from '../src/art/chars';
import { foeArt } from '../src/art/monsters';
import { ENEMIES, TROOPS } from '../src/data/enemies';
import { MAPS } from '../src/data/maps';
import { backdropFor } from '../src/game/battleground';

const people = Object.values(MAPS).flatMap((m) => m.npcs.map((n) => ({ ...n, map: m.id })));
/** the picture itself, whatever its colours */
const shape = (p: { w: number; h: number; data: ArrayLike<number> }) => `${p.w}x${p.h}:${Array.from({ length: p.w * p.h }, (_, i) => (p.data[i * 4 + 3] ? '#' : '.')).join('')}`;

describe('people', () => {
  it('have a look in 2D, and the important ones a build in HD-2D', () => {
    const hd = fs.readFileSync('experiments/hd2d/src/art/chars.ts', 'utf8');
    for (const n of people) if (typeof n.look === 'string' && !/^(mon|obj|tile):/.test(n.look)) expect(LOOKS[n.look], `${n.map}: ${n.look}`).toBeDefined();
    for (const id of ['elder', 'mother', 'garrick', 'odile', 'bram', 'nell', 'hal', 'alder', 'maud', 'ysolde', 'lamplighter', 'hilde', 'fen', 'brynja', 'sigrun', 'pell']) {
      expect(LOOKS[id], id).toBeDefined();
      expect(hd, id).toMatch(new RegExp(`^  ${id}: \\{`, 'm'));
    }
  });

  it('do not look alike when they matter to the story', () => {
    const seen = new Map<string, string>();
    for (const id of ['kael', 'lyra', 'tobin', 'vex', 'elder', 'mother', 'garrick', 'odile', 'bram', 'nell', 'hal', 'alder', 'maud', 'ysolde', 'brynja', 'sigrun', 'pell']) {
      const p = characterFrames(LOOKS[id])[0];
      const k = Array.from(p.data).join();
      expect(seen.get(k), id).toBeUndefined();
      seen.set(k, id);
    }
  });
});

describe('bosses', () => {
  it('no boss of the first five chapters borrows a common monster\'s drawing', () => {
    for (const id of Object.keys(BOSS_ART)) {
      expect(ENEMIES[id], id).toBeDefined();
      const common = Object.values(ENEMIES).filter((e) => e.art === ENEMIES[id].art && !BOSS_ART[e.id]);
      for (const e of common) expect(shape(foeArt(ENEMIES[id])), `${id} and ${e.id}`).not.toBe(shape(foeArt(e)));
    }
  });
  it('every foe can be drawn', () => {
    for (const t of Object.values(TROOPS)) for (const id of t) expect(foeArt(ENEMIES[typeof id === 'string' ? id : (id as { id: string }).id]).w).toBeGreaterThan(8);
  });
});

describe('battlegrounds', () => {
  it('fit the place', () => {
    const at = (id: string) => backdropFor(MAPS[id].battleBg, MAPS[id]);
    expect(at('barrow3')).toBe('crypt');
    expect(at('lighthouse1')).toBe('drowned');
    expect(at('grotto2')).toBe('grotto');
    expect(at('rime3')).toBe('icecave');
    expect(at('cave2')).toBe('cave');
    for (const m of Object.values(MAPS)) if (m.theme === 'coast') expect(at(m.id), m.id).toBe('coast');
  });
});
