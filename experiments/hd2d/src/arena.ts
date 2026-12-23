/** Battle grounds: small maps of their own, built by the same code as the places you walk in. */
import type { MapDef, MapKind, Theme } from '../core/data/maps';
import { Diorama } from './gfx/diorama';
import { hash2 } from './gfx/noise';
import { Kit } from './arenakit';
import { placeFor, PLACES } from './arenasets';
import type { Skin } from './gfx/skin';
import type { Mood } from './gfx/stage';

export type Bg = NonNullable<MapDef['battleBg']>;
type Deco = [number, number, string];

const W = 21;
const H = 19;
/** the middle of the fighting ground */
export const CX = 10.5;
export const CZ = 10.5;

export interface Ground {
  kind: MapKind;
  theme?: Theme;
  /** what stands round the edge */
  edge: string;
  /** rough ground scattered about, and how much */
  rough?: [string, number][];
  deco: Deco[];
  dark?: boolean;
  mood?: Partial<Mood>;
}

/** `bg` is one of Dawnshard's grounds, or a ground of your own. `map` is where the party stands: some places have their own. */
export function arena(bg: Bg | Ground, night: boolean, skin?: Skin, map?: MapDef): Diorama {
  if (typeof bg !== 'string') return plain(bg, night, skin);
  const p = PLACES[placeFor(bg, map)];
  const rows: string[] = [];
  for (let y = 0; y < H; y++) {
    let r = '';
    for (let x = 0; x < W; x++) r += p.tile?.(x, y) ?? '.';
    rows.push(r);
  }
  const open = p.kind === 'town';
  const m = { id: `arena_${bg}`, name: '', kind: p.kind, theme: p.theme, dark: false, rows, music: '', npcs: [], warps: [], chests: [], triggers: [], battleBg: bg } as unknown as MapDef;
  const d = new Diorama(m, new Set(), night && open, { filler: null, air: p.air, ground: p.ground, exits: [], areas: [], ...skin });
  d.mood = night && open ? { ...d.mood, ...p.mood, ...NIGHT } : { ...d.mood, ...p.mood };
  const k = new Kit(d);
  p.build(k, night);
  // the light over the fight, kept off the ground right under it so nothing burns out
  const [c, pow] = p.key ?? [0xffe0b8, night && open ? 14 : 0];
  if (pow) d.emitters.push({ x: CX + 0.4, y: 4.8, z: CZ + 3, color: c, power: pow, range: 15, flicker: 0.03 });
  k.done();
  return d;
}

const NIGHT: Partial<Mood> = { sun: 0x90acf0, sunPower: 1.5, sunFrom: [0.4, 0.8, 0.45], sky: 0x4a68b8, ground: 0x2c3050, ambient: 0.95, fog: 0x24345c, back: 0x101830, fogNear: 6, fogFar: 40, bloom: 0.7, vignette: 0.48, lantern: 0, exposure: 1.05 };

/** A small map with a ring of walls or trees round it. */
function plain(g: Ground, night: boolean, skin?: Skin): Diorama {
  const open = g.kind === 'town';
  const rows: string[][] = [];
  for (let y = 0; y < H; y++) {
    const r: string[] = [];
    for (let x = 0; x < W; x++) {
      // the far side bows away in the middle; the near side is left open for the camera
      const side = Math.min(x, W - 1 - x);
      const back = 3 + (side < 4 ? 4 - side : 0) * 0.8 + (hash2(x >> 1, 3, 5) - 0.5);
      const wall = y < back || (side < 2 && y < 15) || (side < 3 && y < 14 && hash2(x, y >> 1, 7) < 0.5);
      let ch = '.';
      if (wall) ch = open && y > 1 && hash2(x, y, 8) < 0.3 ? '.' : g.edge;
      else for (const [c, n] of g.rough ?? []) if (hash2(x, y, c.charCodeAt(0)) < n) ch = c;
      r.push(ch);
    }
    rows.push(r);
  }
  for (const [x, y, c] of g.deco) rows[y][x] = c;
  const map = { id: 'arena_own', name: '', kind: g.kind, theme: g.theme, dark: g.dark, rows: rows.map((r) => r.join('')), music: '', npcs: [], warps: [], chests: [], triggers: [], battleBg: 'field' } as unknown as MapDef;
  const d = new Diorama(map, new Set(), night && open, skin);
  d.mood = { ...d.mood, ...(g.mood && !(night && open) ? g.mood : {}) };
  // a light over the fight, underground
  if (!open) d.emitters.push({ x: CX + 0.6, y: 4.6, z: CZ + 2.2, color: g.kind === 'cave' ? 0xffc890 : 0xffdcb0, power: 26, range: 14, flicker: 0.03 });
  return d;
}
