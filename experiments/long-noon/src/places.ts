/** Builds The Long Noon's maps and battlegrounds with the HD-2D renderer: which skin each place wears. */
import * as THREE from 'three';
import type { MapDef } from '../../hd2d/core/data/maps';
import { cellAt, type Cell } from '../../hd2d/core/world/legend';
import { pool } from '../../hd2d/src/gfx/air';
import { Diorama } from '../../hd2d/src/gfx/diorama';
import { Geo, mat } from '../../hd2d/src/gfx/geo';
import { fbm, hash2 } from '../../hd2d/src/gfx/noise';
import type { Skin } from '../../hd2d/src/gfx/skin';
import type { Mood } from '../../hd2d/src/gfx/stage';
import type { NoonMap } from '../../../src/noon/data/maps';
import { airOf, DARK, moodOf } from './moods';
import { ball } from './textures';

type Look = NonNullable<NoonMap['skin']>;
const LOOKS: Record<Look, Skin & { obj: Record<string, string> }> = {
  gold: {
    obj: { tree: 'n:topiary', bush: 'n:hedge', pine: 'n:cypress' },
    filler: { base: 'grass', obj: 'n:cypress' },
    ground: { grass: 'n:marble', grass2: 'n:marble2', flowers: 'n:soil', path: 'n:goldpave', wood: 'n:marble2' },
    grows: { grass: null, grass2: null, flowers: ['tuftF', 9] },
    walls: { brickFace: { side: 'n:ashlar', top: 'n:ashlar', high: 2.1 }, houseFace: { side: 'n:limewash', top: 'n:gilt' } },
    house: { wall: 'n:limewash', beam: 'n:gilt', beamH: 'n:gilt', roof: 'n:roofGold', roofB: 'n:roofGold2' },
  },
  flats: {
    obj: { tree: 'n:spikes', bush: 'n:saltbush', pine: 'n:crystaltree' },
    filler: { base: 'grass', obj: 'n:crystaltree' },
    ground: { grass: 'n:salt', grass2: 'n:salt', flowers: 'n:salt', path: 'n:saltroad', sand: 'n:glassand', river: 'n:river', stone: 'n:glasstile', cave: 'n:cavefloor' },
    grows: { grass: null, grass2: ['n:tuftSalt', 0.8], flowers: ['n:tuftSalt', 3] },
    walls: { brickFace: { side: 'n:glassbrick', top: 'n:glassbrick' }, caveFace: { side: 'n:glassrock', top: 'n:glassrock' }, towerFace: { side: 'n:glassbrick', top: 'n:glassrock' }, houseFace: { side: 'n:adobe' } },
    house: { wall: 'n:adobe', beam: 'lumber', beamH: 'lumber', roof: 'n:roofTerra', roofB: 'n:roofTerra' },
  },
  orchard: {
    obj: { tree: 'n:apple', bush: 'n:tallgrass', pine: 'n:apple', crystal: 'n:amber' },
    filler: { base: 'grass', obj: 'n:apple' },
    ground: { grass: 'n:meadow', grass2: 'n:meadow2', flowers: 'n:meadow2', path: 'n:trail', cave: 'n:heartwood', stone: 'n:comb' },
    grows: { grass: ['n:tuftHay', 1.6], grass2: ['n:tuftHay', 6], flowers: ['n:tuftPoppy', 7], cave: null },
    walls: { brickFace: { side: 'n:trunk', top: 'n:barktop', high: 2.8, rough: 0.2 }, caveFace: { side: 'n:trunk', top: 'n:barktop', rough: 0.16, high: 2.8 }, houseFace: { side: 'n:wicker' } },
    house: { wall: 'n:wicker', roof: 'n:roofBark', roofB: 'thatch' },
  },
  under: {
    obj: { tree: 'n:cap', bush: 'n:shroom', pine: 'n:cap' },
    filler: { base: 'grass', obj: 'n:cap' },
    ground: { grass: 'n:moss', grass2: 'n:moss', flowers: 'n:moss', path: 'n:duskpath', cave: 'n:moss', stone: 'n:nadirtile', wood: 'n:duskwood' },
    grows: { grass: ['n:tuftGlow', 0.6], grass2: ['n:tuftGlow', 3], flowers: ['n:tuftGlow', 6], cave: ['n:tuftGlow', 0.7] },
    walls: { brickFace: { side: 'n:shaderock', top: 'n:shaderock', rough: 0.2 }, caveFace: { side: 'n:shaderock', top: 'n:shaderock' }, houseFace: { side: 'n:duskwash' }, towerFace: { side: 'n:nadirbrick', top: 'n:nadirtop', high: 2.6 } },
    house: { wall: 'n:duskwash', roof: 'n:roofPlum', roofB: 'n:roofPlum' },
  },
  palace: {
    obj: { bush: 'n:hedge', tree: 'n:topiary' },
    ground: { grass: 'n:inlay', stone: 'n:palace', path: 'n:goldtile' },
    grows: { grass: null },
    walls: { towerFace: { side: 'n:palace', top: 'n:palacetop', high: 2.9 }, brickFace: { side: 'n:palace', top: 'n:palacetop', high: 2.6 } },
  },
};
const SPAN = { shade: 'n:shade', light: 'n:beam', leaf: 'n:leaf' };

/** Gaps in a floor: open dark, unlike the solid nothing behind a wall. Whatever empty tiles join up with a place to stand. */
function gapsOf(cells: Cell[][]) {
  const gap = new Set<string>();
  const todo: [number, number][] = [];
  const near = (x: number, y: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b] as [number, number]);
  const add = (x: number, y: number) => {
    if (cells[y]?.[x]?.base !== 'void' || gap.has(`${x},${y}`)) return;
    gap.add(`${x},${y}`);
    todo.push([x, y]);
  };
  cells.forEach((r, y) => r.forEach((c, x) => !c.solid && near(x, y).forEach((p) => add(...p))));
  while (todo.length) near(...todo.pop()!).forEach((p) => add(...p));
  return gap;
}

function skinFor(m: NoonMap, flags: string[], mood: Mood): Skin {
  const look = m.skin && LOOKS[m.skin];
  const on = new Set(flags);
  const map = m as unknown as MapDef;
  const cells = m.rows.map((r, y) => [...r].map((_, x) => cellAt(map, x, y, on)));
  const spans = new Set((m.shadows ?? []).map((s) => `${s.x},${s.y}`));
  const gaps = m.kind === 'cave' || m.kind === 'tower' ? gapsOf(cells) : new Set<string>();
  const glass = m.skin === 'flats';
  return {
    ...look,
    sea: m.sea ? {} : undefined,
    mood,
    air: airOf(m, flags),
    ground: { ...look?.ground, gap: 'n:gap', shade: SPAN.shade, light: SPAN.light, leaf: SPAN.leaf },
    cells: (x, y) => {
      const c = cells[y][x];
      if (gaps.has(`${x},${y}`)) return { ...c, base: 'gap', solid: true };
      if (spans.has(`${x},${y}`) && !c.solid) return { ...c, base: m.span ?? 'shade' };
      // the river here is a sheet of glass, and its bridges are salt
      const base = glass && c.base === 'water' ? 'river' : glass && /^bridge/.test(c.base) ? 'grass' : c.base;
      const obj = m.sea && c.obj === 'pillar' ? 'n:mast' : c.obj && look?.obj[c.obj] ? look.obj[c.obj] : c.obj;
      // wild flowers and rough patches come in drifts, not tile by tile
      const wild = m.kind === 'town' && base === 'grass' && look && (m.skin === 'orchard' || m.skin === 'flats') ? fbm(x / 5, y / 5, 2, 91) : 0;
      return { ...c, base: wild > 0.62 ? 'flowers' : wild > 0.52 ? 'grass2' : base, obj };
    },
  };
}

export function scene(m: NoonMap, flags: string[], mood = moodOf(m, flags)): Diorama {
  // the inside of a tree is no place for glowing mushrooms: any theme of its own keeps them out
  const map = m.skin === 'orchard' && m.kind === 'cave' ? { ...m, theme: 'hollow' } : m;
  const d = new Diorama(map as unknown as MapDef, new Set(flags), false, skinFor(m, flags, mood));
  d.mood = mood;
  const extra = new Geo();
  const face = mat(m.skin === 'flats' ? 'n:glassrock' : m.skin === 'orchard' ? 'n:trunk' : m.skin === 'palace' ? 'n:palace' : m.skin === 'under' ? 'n:shaderock' : m.theme === 'sunken' ? 'sunkenFace' : m.kind === 'cave' ? 'caveFace' : 'towerFace');
  d.cells.forEach((r, y) =>
    r.forEach((c, x) => {
      if (m.skin === 'orchard') sprout(extra, d, x, y, c, m.kind === 'town');
      // the floor's edge, going down into the dark: drawn lying on the gap, which is how it looks from up here
      if (c.base !== 'gap') return;
      const n = d.cells[y - 1]?.[x];
      if (n && n.base !== 'gap' && !n.solid) extra.quad(face, [x, 0.03, y], [x + 1, 0.03, y], [x + 1, 0.03, y + 0.72], [x, 0.03, y + 0.72], { n: [0, 0.75, 0.65], cast: false, shade: (_x, _y, z) => 0.62 * (1 - (z - y) / 0.74) });
    }),
  );
  extra.build(d.group);
  return d;
}

/** The orchard's wood is alive: leaves along the top of it, a shelf of fungus down the side, flowers where the light gets in. */
function sprout(g: Geo, d: Diorama, x: number, y: number, c: Cell, out: boolean) {
  const wall = c.base === 'brick' || c.base === 'brickFace' || c.base === 'caveTop' || c.base === 'caveFace';
  if (!wall) return;
  const r = hash2(x, y, 92);
  if (out && r < 0.62) ball({ g }, x + 0.5, 2.75, y + 0.35, 0.5 + r * 0.5, r < 0.4 ? 'n:leafApple' : 'leafB', x * 5 + y, r < 0.12 ? 0xe04828 : undefined);
  if (r > 0.45 && d.cells[y + 1]?.[x] && !d.cells[y + 1][x].solid) for (let k = 0; k < 3; k++) {
    const s = 0.12 + hash2(x, y, 93 + k) * 0.14;
    g.lathe(mat('flat', { color: k ? 0xe8b870 : 0xd88848, fade: true }), x + 0.2 + hash2(x, y, 96 + k) * 0.6, (out ? 0.35 : 0.2) + k * (out ? 0.42 : 0.2) + r * 0.3, y + 1.02, [[s * 0.4, 0], [s, s * 0.3], [s * 0.8, s * 0.5], [0, s * 0.62]], 8);
  }
}

/** A soft edge of light round the bridges that lie across gaps. */
export function spans(m: NoonMap, d: Diorama): THREE.Group | undefined {
  const lit = (m.shadows ?? []).filter((s) => !d.cells[s.y][s.x].solid);
  if (!lit.length) return;
  const g = new THREE.Group();
  const [color, a] = { shade: [0x8060ff, 0.34], light: [0xffd870, 0.8], leaf: [0xc8f060, 0.2] }[m.span ?? 'shade'] as [number, number];
  for (const s of lit) g.add(pool(s.x + 0.5, 0.05, s.y + 0.5, 1.9, 1.9, color, a));
  return g;
}

// ------------------------------------------------------------------ battlegrounds

export interface Ground { bg: NonNullable<NoonMap['bg']>; skin?: Look; theme?: NoonMap['theme'] }
type Deco = [number, number, string];
interface Field { kind: NoonMap['kind']; theme?: NoonMap['theme']; edge: string; back?: string; rough?: [string, number][]; deco: Deco[]; dark?: boolean; sea?: boolean }
const FIELDS: Record<Ground['bg'], Field> = {
  desert: { kind: 'town', edge: 'T', rough: [[',', 0.2]], deco: [[5, 5, 'q'], [8, 4, 'T'], [14, 5, 'b'], [16, 8, 'q'], [4, 8, 'b']] },
  coast: { kind: 'town', edge: 'T', rough: [[',', 0.35], ['*', 0.14]], deco: [[5, 5, 'b'], [15, 5, 'b'], [6, 4, 'T'], [14, 4, 'q'], [4, 9, 'b'], [16, 8, 'q'], [10, 4, 'b']] },
  beach: { kind: 'town', theme: 'coast', edge: 'T', back: '~', deco: [[4, 7, 'q'], [16, 7, 'k'], [15, 6, 'B'], [5, 10, 'q']] },
  night: { kind: 'town', edge: 'T', rough: [[',', 0.4]], deco: [[5, 5, 'b'], [15, 5, 'l'], [6, 4, 'T'], [4, 9, 'q'], [16, 9, 'b']] },
  sea: { kind: 'interior', edge: '~', deco: [[6, 6, 'I'], [15, 6, 'k'], [14, 6, 'B'], [5, 9, 'B']], sea: true },
  cave: { kind: 'cave', edge: '#', deco: [[5, 5, 'q'], [15, 5, 'q'], [4, 9, 'q'], [16, 10, 'q'], [8, 5, 'K']] },
  tower: { kind: 'tower', edge: '#', deco: [[5, 6, 'I'], [15, 6, 'I'], [8, 5, 'l'], [12, 5, 'l'], [4, 10, 'I'], [16, 10, 'I']] },
};
const W = 21;
const H = 19;
/** the middle of the fighting ground */
export const CX = 10.5;
export const CZ = 10.5;

export function arena(g: Ground, mood: Mood): Diorama {
  const f = FIELDS[g.bg];
  const open = f.kind === 'town' || f.sea;
  const rows = Array.from({ length: H }, (_, y) =>
    Array.from({ length: W }, (_, x) => {
      // the far side bows away in the middle; the near side is left open for the camera
      const side = Math.min(x, W - 1 - x);
      const back = 3 + (side < 4 ? 4 - side : 0) * 0.8 + (hash2(x >> 1, 3, 5) - 0.5);
      const wall = y < back || (side < 2 && y < 15) || (side < 3 && y < 14 && hash2(x, y >> 1, 7) < 0.5);
      if (wall) return f.sea ? '~' : f.back && y < back ? f.back : open && y > 1 && hash2(x, y, 8) < 0.3 ? '.' : f.edge;
      return f.rough?.find(([c, n]) => hash2(x, y, c.charCodeAt(0)) < n)?.[0] ?? '.';
    }),
  );
  for (const [x, y, c] of f.deco) rows[y][x] = c;
  const m = { id: `arena_${g.bg}`, name: '', kind: f.kind, theme: g.theme ?? f.theme, skin: g.skin, sea: f.sea, rows: rows.map((r) => r.join('')), music: '', npcs: [], warps: [], chests: [], triggers: [] } as unknown as NoonMap;
  // no lamp to carry in a fight: the ground is lit instead
  const lit: Mood = { ...mood, lantern: 0, nightX: undefined, ...(!open && { ambient: Math.max(1.7, mood.ambient * 1.4), sunPower: Math.max(1.9, mood.sunPower), vignette: 0.45 }), ...(g.bg === 'night' && { ...DARK, ambient: 1.25, sunPower: 1.9 }) };
  const d = scene(m, [], lit);
  if (!open) d.emitters.push({ x: CX + 0.6, y: 4.6, z: CZ + 2.2, color: 0xffdcb0, power: 26, range: 14, flicker: 0.03 });
  return d;
}
