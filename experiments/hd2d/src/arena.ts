/** Battle grounds: small maps of their own, built by the same code as the places you walk in. */
import type { MapDef, MapKind, Theme } from '../core/data/maps';
import { Diorama } from './gfx/diorama';
import { hash2 } from './gfx/noise';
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

const GROUNDS: Record<Bg, Ground> = {
  field: { kind: 'town', edge: 'T', rough: [[',', 0.3], ['*', 0.1]], deco: [[5, 5, 'b'], [6, 4, 'P'], [14, 5, 'q'], [15, 4, 'b'], [10, 4, 'b'], [3, 9, 'b'], [17, 8, 'q'], [4, 6, 'q']], mood: { fogFar: 34 } },
  forest: { kind: 'town', edge: 'P', rough: [[',', 0.6], ['*', 0.12]], deco: [[5, 5, 'T'], [7, 4, 'P'], [13, 4, 'T'], [15, 6, 'b'], [4, 8, 'b'], [16, 9, 'q'], [10, 5, 'b'], [3, 11, 'T'], [17, 12, 'T']], mood: { sunPower: 2.3, ambient: 0.85, fog: 0x5a8068, back: 0x3a5a48, fogNear: 3, fogFar: 24, cloud: 0.95 } },
  cave: { kind: 'cave', edge: '#', deco: [[5, 5, 'q'], [15, 5, 'q'], [4, 9, 'q'], [8, 5, 'K'], [16, 10, 'q']], dark: true, mood: { lantern: 0, ambient: 2.4, sunPower: 2.4, vignette: 0.45 } },
  mine: { kind: 'cave', edge: '#', deco: [[5, 5, 'i'], [15, 5, 'i'], [7, 5, 'j'], [13, 5, 'j'], [4, 8, '&'], [16, 9, 'k'], [9, 6, '-'], [10, 6, '-'], [11, 6, '-'], [8, 6, '-'], [12, 6, '-']], dark: true, mood: { lantern: 0, ambient: 1.7, sunPower: 1.7 } },
  tower: { kind: 'tower', edge: '#', deco: [[5, 6, 'I'], [15, 6, 'I'], [8, 5, 'j'], [12, 5, 'j'], [4, 10, 'I'], [16, 10, 'I']], mood: { lantern: 0 } },
  keep: { kind: 'keep', edge: '#', deco: [[5, 6, 'I'], [15, 6, 'I'], [8, 5, 'j'], [12, 5, 'j'], [10, 5, 'Q'], [4, 10, 'I'], [16, 10, 'I']], mood: { lantern: 0, ambient: 1.6, sunPower: 1.8 } },
  ash: { kind: 'town', theme: 'ash', edge: 'T', deco: [[5, 5, 'o'], [14, 5, 'q'], [8, 4, 'T'], [16, 7, 'o'], [4, 8, 'q'], [11, 4, 'L'], [12, 4, 'L'], [11, 3, 'L']] },
  moor: { kind: 'town', theme: 'moor', edge: 'T', rough: [[',', 0.5], ['%', 0.12]], deco: [[5, 5, 'g'], [8, 4, 'T'], [14, 5, 'g'], [16, 7, 'q'], [4, 9, 'g']] },
  snow: { kind: 'town', theme: 'snow', edge: 'P', rough: [[',', 0.3]], deco: [[5, 5, '^'], [8, 4, 'P'], [14, 5, 'q'], [16, 8, '^'], [4, 9, '^'], [12, 4, 'P']] },
  deep: { kind: 'cave', theme: 'sunken', edge: '#', deco: [[5, 5, '('], [15, 5, '('], [8, 5, 'I'], [12, 5, 'I'], [4, 9, '('], [16, 9, 'I'], [10, 5, '~'], [9, 5, '~']], mood: { lantern: 0, ambient: 1.7, sunPower: 1.8 } },
  kiln: { kind: 'town', theme: 'kiln', edge: 'T', rough: [[',', 0.4]], deco: [[5, 5, 'q'], [8, 4, 'P'], [14, 5, 'q'], [16, 8, 'P'], [4, 8, 'P']] },
  forge: { kind: 'cave', theme: 'forge', edge: '#', deco: [[5, 5, '2'], [15, 5, '2'], [8, 5, 'L'], [9, 5, 'L'], [10, 5, 'L'], [11, 5, 'L'], [12, 5, 'L'], [4, 9, 'I'], [16, 9, 'I']], mood: { lantern: 0, ambient: 1.7, sunPower: 1.8 } },
  mirror: { kind: 'tower', theme: 'mirror', edge: '#', deco: [[5, 5, 'K'], [15, 5, 'K'], [8, 5, '3'], [12, 5, '3'], [4, 10, 'I'], [16, 10, 'I']], mood: { lantern: 0 } },
  vale: { kind: 'town', theme: 'vale', edge: 'T', rough: [[',', 0.4], ['*', 0.15]], deco: [[5, 5, '['], [6, 5, '['], [14, 5, ']'], [15, 5, ']'], [10, 4, 'Q'], [4, 9, ']'], [16, 8, 'g']] },
  manor: { kind: 'keep', theme: 'manor', edge: '#', deco: [[5, 5, 's'], [6, 5, 's'], [15, 5, 's'], [9, 5, '?'], [12, 5, '?'], [4, 9, 'l'], [16, 9, 'l'], [9, 9, 'C'], [10, 9, 'C'], [11, 9, 'C'], [9, 10, 'C'], [10, 10, 'C'], [11, 10, 'C'], [9, 11, 'C'], [10, 11, 'C'], [11, 11, 'C'], [9, 12, 'C'], [10, 12, 'C'], [11, 12, 'C'], [9, 8, 'C'], [10, 8, 'C'], [11, 8, 'C']], mood: { lantern: 0, ambient: 1.7, sunPower: 1.8 } },
  crypt: { kind: 'keep', theme: 'crypt', edge: '#', deco: [[5, 5, 'g'], [15, 5, 'g'], [8, 5, 'I'], [12, 5, 'I'], [10, 5, 'Q'], [4, 9, 'g'], [16, 9, 'g']], mood: { lantern: 0, ambient: 1.7, sunPower: 1.8 } },
  dusk: { kind: 'keep', theme: 'dusk', edge: '#', deco: [[5, 5, 'I'], [15, 5, 'I'], [8, 5, 'W'], [12, 5, 'W'], [4, 9, 'F'], [16, 9, 'F']], mood: { lantern: 0, ambient: 1.7, sunPower: 1.8 } },
};

/** `bg` is one of Dawnshard's grounds, or a ground of your own. */
export function arena(bg: Bg | Ground, night: boolean, skin?: Skin): Diorama {
  const g = typeof bg === 'string' ? (GROUNDS[bg] ?? GROUNDS.field) : bg;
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
  const map = { id: `arena_${typeof bg === 'string' ? bg : 'own'}`, name: '', kind: g.kind, theme: g.theme, dark: g.dark, rows: rows.map((r) => r.join('')), music: '', npcs: [], warps: [], chests: [], triggers: [], battleBg: typeof bg === 'string' ? bg : 'field' } as unknown as MapDef;
  const d = new Diorama(map, new Set(), night && open, skin);
  d.mood = { ...d.mood, ...(g.mood && !(night && open) ? g.mood : {}) };
  // a light over the fight, underground
  if (!open) d.emitters.push({ x: CX + 0.6, y: 4.6, z: CZ + 2.2, color: g.kind === 'cave' ? 0xffc890 : 0xffdcb0, power: 26, range: 14, flicker: 0.03 });
  return d;
}
