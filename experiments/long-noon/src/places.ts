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
import { pieces } from '../../../src/noon/rules/puzzle';
import { airOf, DARK, moodOf } from './moods';
import { ball, puff } from './textures';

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
  garden: {
    obj: { tree: 'n:topiary', bush: 'n:hedge', pine: 'n:cypress', statue: 'statue' },
    filler: { base: 'grass', obj: 'n:cypress' },
    ground: { path: 'n:goldpave', stone: 'n:marble' },
    walls: { brickFace: { side: 'n:palace', top: 'n:palacetop', high: 3 } },
    house: { wall: 'n:limewash', roof: 'n:roofPlum', roofB: 'n:roofPlum' },
  },
  // hedges taller than a guest: walls of leaf, which cost far less to draw than bushes
  maze: {
    obj: { tree: 'n:topiary', bush: 'n:hedge', pine: 'n:cypress' },
    filler: { base: 'grass', obj: 'n:cypress' },
    ground: { path: 'n:goldpave', grass: 'n:gravel', grass2: 'n:gravel', flowers: 'n:gravel' },
    grows: { grass: null, grass2: null, flowers: ['tuftF', 3] },
    walls: { brickFace: { side: 'n:hedgeface', top: 'n:hedgetop', high: 1.5, rough: 0.12 } },
  },
  dream: {
    obj: { bush: 'n:shroom', tree: 'n:cap' },
    ground: { stone: 'n:nightboards', wood: 'n:nightboards' },
    grows: { stone: null },
    walls: { towerFace: { side: 'n:nightpaper', top: 'n:nadirtop', high: 2.8 } },
  },
  // the back of the world: heath and grey sand, and houses with every lamp turned low
  shore: {
    obj: { cart: 'n:none', table: 'n:chair', candleOut: 'n:deadlamp', lamp: 'n:shorelamp', stairsUp: 'n:ropeladder' },
    ground: { grass: 'n:heath', grass2: 'n:heath2', flowers: 'n:heath2', path: 'n:coaltrail', sand: 'n:nightsand' },
    grows: { grass: ['n:tuftHeath', 0.8], grass2: ['n:tuftHeath', 4], flowers: ['n:tuftHeath', 7] },
    walls: { brickFace: { side: 'n:tiderock', top: 'n:tiderock', high: 3.2, rough: 0.2 }, houseFace: { side: 'n:tarwash' } },
    house: { wall: 'n:tarwash', roof: 'n:roofSlate', roofB: 'n:roofSlate' },
  },
  tide: {
    obj: { lever: 'n:tidebell' },
    ground: { cave: 'n:tidefloor' },
    grows: { cave: null },
    walls: { caveFace: { side: 'n:tiderock', top: 'n:tiderock' } },
  },
  moon: {
    obj: { lever: 'n:winch', shrine: 'n:gear', stairsUp: 'n:ropeladder' },
    ground: { stone: 'n:moondust', gap: 'n:starry', light: 'n:moonbeam' },
    grows: { stone: null },
    walls: { towerFace: { side: 'n:moonrock', top: 'n:moonrock' } },
  },
  // the top of the sky: cloud to stand on, and the world a very long way under it
  cloud: {
    obj: { tree: 'n:hattree', bush: 'n:puff', rock: 'n:puff' },
    filler: null,
    ground: { grass: 'n:cloud', grass2: 'n:cloud2', flowers: 'n:cloud2', path: 'n:cloudpath', gap: 'n:below' },
    grows: { grass: null, grass2: null, flowers: null, path: null },
    walls: { brickFace: { side: 'n:limewash', top: 'n:cloud', high: 1.9, rough: 0.04 }, houseFace: { side: 'n:wicker' } },
    house: { wall: 'n:wicker', beam: 'lumber', beamH: 'lumber', roof: 'n:brollyroof', roofB: 'n:brollyroof' },
  },
  sky: {
    obj: { tree: 'n:topiary', bush: 'n:hedge', pine: 'n:cypress', rock: 'n:puff' },
    filler: null,
    ground: { stone: 'grass', gap: 'n:below' },
    grows: { stone: ['tuftA', 1.1], flowers: ['tuftF', 6] },
  },
  court: {
    obj: { statue: 'n:courtier', table: 'n:tabletop', lever: 'n:gong', pot: 'n:topiary' },
    ground: { stone: 'n:marble2', grass: 'n:inlay', path: 'n:goldtile' },
    grows: { stone: null, grass: null },
    walls: { towerFace: { side: 'n:palace', top: 'n:palacetop', high: 2.9 } },
  },
  // the end of the afternoon: long grass, and a road that the sun wore smooth
  west: {
    obj: { bush: 'n:tallgrass', pine: 'n:cypress' },
    filler: { base: 'grass', obj: 'tree' },
    ground: { grass: 'n:latemeadow', grass2: 'n:latemeadow', flowers: 'n:meadow2', path: 'n:sunroad' },
    grows: { grass: ['n:tuftHay', 1.2], grass2: ['n:tuftHay', 5], flowers: ['n:tuftPoppy', 7] },
    walls: { brickFace: { side: 'n:stainwall', top: 'n:stainwall', high: 3.4 }, houseFace: { side: 'n:tarwash' } },
    house: { wall: 'n:tarwash', roof: 'n:roofPlum', roofB: 'n:roofPlum' },
  },
  dusk: {
    obj: { bush: 'n:tallgrass', lamp: 'n:deadlamp' },
    filler: { base: 'grass', obj: 'tree' },
    ground: { grass: 'n:latemeadow', grass2: 'n:latemeadow', flowers: 'n:meadow2', path: 'n:trail' },
    grows: { grass: ['n:tuftHay', 0.7], grass2: ['n:tuftHay', 4], flowers: ['n:tuftHeath', 6] },
    walls: { houseFace: { side: 'n:plumwash' } },
    house: { wall: 'n:plumwash', beam: 'lumber', beamH: 'lumber', roof: 'n:roofPlum', roofB: 'n:roofSlate' },
  },
  // vats of evening, a long way down, and floors on legs over them
  works: {
    obj: { lever: 'n:valve', crystal: 'n:vat', crate: 'n:vat', barrel: 'n:dyebarrel', rock: 'n:dyebarrel', shrine: 'n:mainvalve' },
    ground: { stone: 'n:stainfloor', gap: 'n:dyelake', path: 'n:stainfloor' },
    grows: { stone: null },
    walls: { towerFace: { side: 'n:stainwall', top: 'n:stainwall', high: 2.8 } },
  },
  edge: {
    obj: { arch: 'n:frontdoor', bush: 'n:tallgrass', lamp: 'n:shorelamp' },
    ground: { grass: 'n:latemeadow', path: 'n:sunroad', sand: 'n:goldsand' },
    grows: { grass: ['n:tuftHay', 2] },
    walls: { brickFace: { side: 'n:limewash', top: 'n:roofGold', high: 2.5 } },
  },
  // his own house: wallpaper with little suns on, and dust sheets
  home: {
    obj: { lever: 'n:roomlamp', statue: 'n:darkness', crate: 'n:sheeted', barrel: 'n:sheeted', pot: 'n:topiary', bed: 'n:sheeted', table: 'n:sheeted', shelf: 'shelf', crystal: 'n:sheeted', arch: 'n:frontdoor' },
    ground: { stone: 'n:sunboards', carpet: 'n:suncarpet', wood: 'n:sunboards' },
    grows: { stone: null },
    walls: { towerFace: { side: 'n:sunpaper', top: 'n:sunpapertop', high: 2.8 } },
  },
  palace: {
    obj: { bush: 'n:hedge', tree: 'n:topiary' },
    ground: { grass: 'n:inlay', stone: 'n:palace', path: 'n:goldtile', wood: 'n:marble' },
    grows: { grass: null },
    walls: { towerFace: { side: 'n:palace', top: 'n:palacetop', high: 2.9 }, brickFace: { side: 'n:palace', top: 'n:palacetop', high: 2.6 }, houseFace: { side: 'n:limewash', top: 'n:gilt', high: 2.4 } },
  },
};
const SPAN = { shade: 'n:shade', light: 'n:beam', leaf: 'n:leaf', dye: 'n:dye' };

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
  const parts = pieces(m, flags);
  const glass = m.skin === 'flats';
  const aloft = m.skin === 'cloud' || m.skin === 'sky';
  // the lamplighter goes round at dusk, once there is one
  const lamps = m.skin === 'dusk' && on.has('ch10_done') && (on.has('hr_evening') || on.has('hr_night'));
  // everything that the wind has hold of points the way that it is blowing
  const blows = (flag: string, axis: 'x' | 'y') => (axis === 'x' ? 'WE' : 'NS')[on.has(flag) ? 1 : 0];
  const axes = Object.fromEntries((m.rides ?? []).map((r) => [r.flag, r.axis]));
  return {
    ...look,
    sea: m.sea ? {} : undefined,
    mood,
    air: airOf(m, flags),
    ground: { gap: 'n:gap', shade: SPAN.shade, light: SPAN.light, leaf: SPAN.leaf, dye: SPAN.dye, ...look?.ground },
    cells: (x, y) => {
      const c = cells[y][x];
      const part = parts.get(`${x},${y}`);
      if (part && !gaps.has(`${x},${y}`)) return { ...c, ...part, ...(part.obj && { obj: `n:${part.obj}` }) };
      if (gaps.has(`${x},${y}`)) return { ...c, base: 'gap', solid: true };
      if (spans.has(`${x},${y}`) && !c.solid) return { ...c, base: m.span ?? 'shade' };
      if (aloft && c.base === 'water') return { ...c, base: 'gap', solid: true };
      const kite = m.rides?.find((r) => r.x === x && r.y === y);
      if (kite) return { ...c, obj: `n:kite${blows(kite.flag, kite.axis)}` };
      const turn = m.skin === 'sky' && m.levers?.find((l) => l.x === x && l.y === y);
      if (turn) return { ...c, obj: `n:vane${blows(turn.flag, axes[turn.flag])}` };
      // the river here is a sheet of glass, and its bridges are salt
      // things standing on sand stand in sand, and a ship that floats has the sea under her
      const beach = m.skin === 'shore' && c.base === 'grass' && c.obj && (c.obj === 'cart' || cells[y][x - 1]?.base === 'sand' || cells[y][x + 1]?.base === 'sand');
      if (beach) return { ...c, base: c.obj === 'cart' && y > 30 && on.has('beat_lure') ? 'water' : 'sand', obj: look?.obj[c.obj!] ?? c.obj };
      const base = glass && c.base === 'water' ? 'river' : glass && /^bridge/.test(c.base) ? 'grass' : c.base;
      const obj = c.obj === 'lamp' && lamps ? 'n:shorelamp' : m.sea && c.obj === 'pillar' ? 'n:mast' : c.obj && look?.obj[c.obj] ? look.obj[c.obj] : c.obj;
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
  const face = mat(m.skin === 'works' ? 'n:stainwall' : m.skin === 'cloud' ? 'n:cloud2' : m.skin === 'sky' ? 'n:ashlar' : m.skin === 'court' ? 'n:palace' : m.skin === 'moon' ? 'n:moonrock' : m.skin === 'flats' ? 'n:glassrock' : m.skin === 'orchard' ? 'n:trunk' : m.skin === 'palace' ? 'n:palace' : m.skin === 'under' ? 'n:shaderock' : m.theme === 'sunken' ? 'sunkenFace' : m.kind === 'cave' ? 'caveFace' : 'towerFace');
  d.cells.forEach((r, y) =>
    r.forEach((c, x) => {
      if (m.skin === 'cloud') billow(extra, d, x, y, c);
      if (m.skin === 'orchard') sprout(extra, d, x, y, c, m.kind === 'town');
      // the floor's edge, going down into the dark: drawn lying on the gap, which is how it looks from up here
      if (c.base !== 'gap') return;
      const n = d.cells[y - 1]?.[x];
      if (n && n.base !== 'gap' && !n.solid) extra.quad(face, [x, 0.03, y], [x + 1, 0.03, y], [x + 1, 0.03, y + 0.72], [x, 0.03, y + 0.72], { n: [0, 0.75, 0.65], cast: false, shade: (_x, _y, z) => 0.62 * (1 - (z - y) / 0.74) });
    }),
  );
  if (m.id === 'avenue' && !flags.includes('ch7_done')) palace(extra);
  if (m.id === 'cloudroad') palace(extra);
  if (m.id === 'edge') sunHouse(extra);
  if (m.skin === 'moon') space(extra, m.rows[0].length, m.rows.length, 'n:starry', 3);
  if (m.skin === 'sky') space(extra, m.rows[0].length, m.rows.length, 'n:below', 2.2);
  if (m.skin === 'cloud') onward(extra, d);
  if (m.id === 'darkcoast') {
    ship(d.group, extra, flags.includes('beat_lure'));
    if (!flags.includes('ch8_done')) aground(d, flags.includes('beat_dark'));
  }
  extra.build(d.group);
  return d;
}

/** The front of the great house at the end of the avenue: three storeys, a colonnade and too many domes, stood on the map's own wall. */
function palace(g: Geo) {
  const wall = mat('n:limewash');
  const trim = mat('n:gilt');
  const dome = mat('n:roofGold');
  const pane = mat('flat', { color: 0xffc868 });
  const dark = mat('flat', { color: 0x4a3a50 });
  const [L, R, Z] = [10, 36, 6];
  const mid = (L + R) / 2;
  const storey = (x0: number, x1: number, y: number, h: number, z: number, deep: number) => {
    const w = x1 - x0;
    g.box(wall, (x0 + x1) / 2, y, z - deep / 2, w, h, deep, { shade: 0.95 });
    g.box(trim, (x0 + x1) / 2, y + h, z - deep / 2, w + 0.3, 0.18, deep + 0.3);
    const n = Math.round(w / 1.3);
    for (let i = 0; i < n; i++) {
      const x = x0 + ((i + 0.5) * w) / n;
      g.box(trim, x, y + 0.24, z + 0.02, 0.62, h - 0.5, 0.06);
      g.box((i * 7 + y * 3) % 5 < 3 ? pane : dark, x, y + 0.32, z + 0.05, 0.42, h - 0.68, 0.06);
    }
  };
  const cap = (x: number, y: number, z: number, r: number) => {
    g.lathe(wall, x, y, z, [[r * 0.86, 0], [r * 0.86, r * 0.6], [r, r * 0.62], [r, r * 0.74]], 16);
    g.lathe(dome, x, y + r * 0.74, z, [[r * 0.94, 0], [r * 1.02, r * 0.3], [r * 0.86, r * 0.75], [r * 0.46, r * 1.12], [r * 0.12, r * 1.32], [r * 0.06, r * 1.8], [0, r * 2.1]], 16);
  };
  // the ground floor's columns stand in front of the map's wall
  for (let x = L + 0.6; x < R; x += 1.55) if (Math.abs(x - mid) > 1.7) {
    g.lathe(wall, x, 0, Z + 0.2, [[0.24, 0], [0.24, 0.16], [0.16, 0.2], [0.14, 2.6], [0.22, 2.74], [0.22, 2.9]], 10);
    if (Math.round(x / 1.55) % 2) { g.box(trim, x + 0.78, 0.7, Z + 0.03, 0.7, 1.7, 0.06); g.box(pane, x + 0.78, 0.8, Z + 0.06, 0.5, 1.5, 0.06); }
  }
  g.box(trim, mid, 2.9, Z - 2.3, R - L + 0.5, 0.24, 5.4);
  storey(L + 0.4, R - 0.4, 3.14, 1.7, Z - 0.5, 4);
  storey(mid - 7, mid + 7, 5, 1.5, Z - 1, 3.2);
  storey(mid - 2.6, mid + 2.6, 5, 2.6, Z - 0.6, 3);
  // the porch over the doors
  for (const s of [-1, 1]) for (const o of [1.35, 1.9]) g.lathe(wall, mid + s * o, 0, Z + 0.42, [[0.28, 0], [0.28, 0.2], [0.19, 0.24], [0.16, 3.2], [0.27, 3.34], [0.27, 3.5]], 12);
  g.box(trim, mid, 3.5, Z - 0.05, 4.7, 0.3, 1.2);
  for (let i = 0; i < 6; i++) g.box(trim, mid, 3.8 + i * 0.15, Z - 0.05, 4.4 - i * 0.74, 0.15, 1);
  g.box(dark, mid, 0, Z + 0.04, 2.1, 2.7, 0.1);
  cap(mid, 7.7, Z - 2, 1.9);
  for (const s of [-1, 1]) { cap(mid + s * 5.8, 6.6, Z - 2.2, 0.85); cap(mid + s * 11.4, 4.95, Z - 2, 1.15); cap(mid + s * 8.6, 4.95, Z - 1.4, 0.6); }
}

/** His own house, at the end of the jetty: one storey and a great deal of roof, with himself on the top of it. */
function sunHouse(g: Geo) {
  const [roof, trim, wall] = [mat('n:roofGold'), mat('n:gilt'), mat('n:limewash')];
  const pane = mat('flat', { color: 0x2a2440 });
  g.box(trim, 5.5, 2.5, 11, 9.5, 0.2, 4.4);
  for (let i = 0; i < 9; i++) g.box(roof, 5.5, 2.7 + i * 0.2, 11 - i * 0.06, 9.3 - i * 0.62, 0.2, 4.2 - i * 0.42, { shade: 0.86 + (i % 2) * 0.12 });
  for (const s of [-1, 1]) {
    g.box(trim, 5.5 + s * 2.7, 0.75, 13.03, 1.3, 1.36, 0.07);
    g.box(pane, 5.5 + s * 2.7, 0.85, 13.06, 1.06, 1.16, 0.07);
    for (const q of [-1, 1]) g.box(wall, 5.5 + s * 2.7 + q * 0.78, 0.75, 13.08, 0.3, 1.36, 0.08);
    g.lathe(wall, 5.5 + s * 3.1, 4, 10.8, [[0.42, 0], [0.42, 1.5], [0.54, 1.56], [0.54, 1.72], [0.3, 1.72]], 10);
  }
  // the sign over the door
  g.push(5.5, 3.4, 13.1, 0, 1, Math.PI / 2);
  g.lathe(mat('flat', { color: 0xffd860, emissive: 0x8a5410 }), 0, 0, 0, [[0, -0.1], [0.62, -0.1], [0.62, 0.06], [0.3, 0.14], [0, 0.16]], 20);
  g.pop();
  for (let i = 0; i < 12; i++) { const a = i * 0.5236; const r = i % 2 ? 0.86 : 1; g.box(trim, 5.5 + Math.cos(a) * r, 3.34 + Math.sin(a) * r, 13.08, 0.16, 0.16, 0.1); }
}

/** Stars all round the Moon's floors, or sky round the gardens, out past the edges of the map. */
function space(g: Geo, w: number, h: number, what: string, big: number) {
  const far = 34;
  const m = mat(what);
  for (const [x0, z0, x1, z1] of [[-far, -far, w + far, 1.4], [-far, h - 1.4, w + far, h + far], [-far, 1.4, 1.4, h - 1.4], [w - 1.4, 1.4, w + far, h - 1.4]]) g.quad(m, [x0, 0.05, z0], [x1, 0.05, z0], [x1, 0.05, z1], [x0, 0.05, z1], { uv: [x0 / big, z0 / big, (x1 - x0) / big, (z1 - z0) / big], n: [0, 1, 0], cast: false });
}

/** The cloud banks all round, and the roads that go on into them. */
function onward(g: Geo, d: Diorama) {
  const w = d.cells[0].length;
  const road = mat('n:cloudpath');
  const h = d.cells.length;
  const bank = (x: number, y: number, dx: number, dy: number) => {
    if (d.cells[y][x].base !== 'gap') return;
    for (let k = 0; k < 2; k++) puff({ g }, x + hash2(x, y, 101 + k) + dx * 0.7, k * 0.2, y + hash2(x, y, 103 + k) + dy * 0.7, 0.55 + hash2(x, y, 105 + k) * 0.6, hash2(x, y, 107 + k) < 0.45);
  };
  for (let x = 0; x < w; x++) for (const [y, s] of [[0, -1], [h - 1, 1]]) bank(x, y, 0, s);
  for (let y = 0; y < h; y++) for (const [x, s] of [[0, -1], [w - 1, 1]]) bank(x, y, s, 0);
  d.cells.forEach((r, y) => {
    for (const [x, s] of [[0, -1], [w - 1, 1]]) {
      if (r[x].solid) continue;
      const [a, b] = s < 0 ? [-7, 0] : [w, w + 7];
      g.quad(road, [a, 0.07, y], [b, 0.07, y], [b, 0.07, y + 1], [a, 0.07, y + 1], { uv: [a / 4, y / 4, 7 / 4, 1 / 4], n: [0, 1, 0], cast: false });
      for (const q of [-1, 1]) if (d.cells[y + q]?.[x].solid) for (let k = 0; k < 7; k++) puff({ g }, (s < 0 ? -k - 0.5 : w + k + 0.5), -0.05, y + 0.5 + q * 0.7, 0.36 + hash2(k, y, 97) * 0.26, k % 2 === 0);
    }
  });
}

/** A solid cut to a shape and rounded at the edges. */
function slab(shape: THREE.Shape, deep: number, bevel: number, m: THREE.Material) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 28 });
  g.translate(0, 0, -deep / 2);
  // the textures are painted a tile to the unit or so; these shapes are measured in units already
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.25, uv.getY(i) * 0.25);
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(uv.count * 3).fill(1), 3));
  const o = new THREE.Mesh(g, m);
  o.castShadow = o.receiveShadow = true;
  return o;
}

/** Bram's ship: over on her side on the sand, or afloat. */
function ship(to: THREE.Group, g: Geo, afloat: boolean) {
  const hull = new THREE.Shape();
  hull.moveTo(-5.2, 2.1); hull.quadraticCurveTo(-4.7, 0.1, -3.4, 0); hull.lineTo(3, 0); hull.quadraticCurveTo(4.7, 0.5, 5.6, 2.6); hull.quadraticCurveTo(3, 1.7, 0, 1.6); hull.quadraticCurveTo(-3, 1.6, -5.2, 2.1);
  const all = new THREE.Group();
  all.add(slab(hull, 2, 0.42, mat('lumber')));
  const parts = new Geo();
  parts.box(mat('lumberH'), 0, 1.5, 0, 7.6, 0.14, 2.3);
  parts.box(mat('n:tarwash'), -3.6, 1.6, 0, 1.9, 0.9, 1.9);
  parts.box(mat('flat', { color: 0xffc868, emissive: 0xc07820 }), -3.6, 1.95, 0.97, 0.5, 0.36, 0.04);
  for (const [x, h] of [[0.6, 6.4], [-2, 4.6]]) {
    parts.lathe(mat('lumber'), x, 1.4, 0, [[0.15, 0], [0.13, h * 0.6], [0.06, h]], 8);
    parts.box(mat('timberH'), x, 1.4 + h * 0.72, 0.1, h * 0.46, 0.1, 0.1);
    for (let k = -3; k <= 3; k++) { parts.push(x + k * h * 0.066 - 0.18, 1.34 + h * 0.72, 0.14, 0, 1, 0, -Math.PI / 2); parts.lathe(mat('linen'), 0, 0, 0, [[0.1, 0], [0.17, 0.18], [0.1, 0.4]], 6); parts.pop(); }
  }
  parts.build(all);
  all.position.set(28.4, afloat ? -0.5 : 0.1, 38.4);
  all.rotation.set(afloat ? 0 : 0.24, 0, afloat ? 0.02 : -0.05);
  to.add(all);
  if (!afloat) g.box(mat('timber'), 27, 0, 40.2, 0.14, 1.5, 0.14);
}

/** The Moon, on her side on a sandbank: as big as a cathedral, and still lit. */
function aground(d: Diorama, wound: boolean) {
  const [R, X, Y, Z] = [4.7, 39.6, 4.7, 9.6];
  const s = new THREE.Shape();
  // two circles that meet in points: the outside of her, and the bite out of it
  const [bite, off] = [R * 0.84, R * 0.52];
  const a = Math.acos((R * R + off * off - bite * bite) / (2 * R * off));
  const b = Math.PI - Math.acos((bite * bite + off * off - R * R) / (2 * bite * off));
  s.absarc(0, 0, R, a, Math.PI * 2 - a, false);
  s.absarc(off, 0, bite, -b, b, true);
  const face = slab(s, 0.5, 0.42, mat('n:moondust', { emissive: wound ? 0x8c96c8 : 0x606a98 }));
  // she gives light; none of it is anybody's shadow
  face.receiveShadow = false;
  face.position.set(X, Y, Z);
  face.rotation.set(-0.1, 0, 0.62);
  d.group.add(face);
  const g = new Geo();
  // the door, at the foot of her
  g.box(mat('timber'), X + 0.9, 0, Z + 2.3, 1.3, 1.9, 0.2);
  g.box(mat('flat', { color: 0xffe0a0, emissive: 0xffc060 }), X + 0.9, 0.1, Z + 2.42, 0.96, 1.6, 0.06);
  g.build(d.group);
  // a halo, standing up behind her
  const halo = pool(0, 0, 0, 19, 19, 0xa0b4ff, wound ? 0.5 : 0.34);
  halo.rotation.x = Math.PI / 2;
  halo.position.set(X, Y, Z - 0.9);
  d.group.add(halo);
  for (const [x, z] of [[X - 5, Z + 5], [X, Z + 6], [X + 4, Z + 4]]) d.emitters.push({ x, y: 4, z, color: 0xb8c8ff, power: wound ? 46 : 30, range: 16, flicker: 0.01 });
}

/** Clouds have no edges to speak of: they swell up a little and then there isn't any more. */
function billow(g: Geo, d: Diorama, x: number, y: number, c: Cell) {
  if (c.base === 'gap' || c.base === 'path') return;
  const r = hash2(x, y, 98);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (d.cells[y + dy]?.[x + dx]?.base !== 'gap') continue;
    const s = 0.34 + hash2(x + dx, y + dy, 99) * 0.24;
    puff({ g }, x + 0.5 + dx * 0.62 + (dy ? r - 0.5 : 0) * 0.5, dy > 0 ? -0.12 : 0.02, y + 0.5 + dy * 0.62 + (dx ? r - 0.5 : 0) * 0.5, s, r < 0.4);
  }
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
  const [color, a] = { shade: [0x8060ff, 0.34], light: m.skin === 'moon' ? [0xa8b8ff, 0.5] : [0xffd870, 0.8], leaf: [0xc8f060, 0.2], dye: [0xff9050, 0.5] }[m.span ?? 'shade'] as [number, number];
  for (const s of lit) g.add(pool(s.x + 0.5, 0.05, s.y + 0.5, 1.9, 1.9, color, a));
  return g;
}

/** Sheets of glass over a drop, each one by itself, so that it can break. */
export function panes(m: NoonMap) {
  if (!m.panes) return undefined;
  const group = new THREE.Group();
  const all = m.panes.flatMap((p) => p.cells.map(([x, y]) => {
    const o = new THREE.Group();
    const g = new Geo();
    g.box(mat('n:river'), x + 0.5, -0.05, y + 0.5, 0.86, 0.06, 0.86);
    for (const [dx, dz, w, d] of [[0, -0.44, 0.94, 0.06], [0, 0.44, 0.94, 0.06], [-0.44, 0, 0.06, 0.94], [0.44, 0, 0.06, 0.94]]) g.box(mat('flat', { color: 0xd8fff6, emissive: 0x2c8a84 }), x + 0.5 + dx, -0.05, y + 0.5 + dz, w, 0.075, d);
    g.build(o);
    group.add(o);
    return { p, x, y, o };
  }));
  return { group, all };
}

// ------------------------------------------------------------------ battlegrounds

export interface Ground { bg: NonNullable<NoonMap['bg']>; skin?: Look; theme?: NoonMap['theme'] }
type Deco = [number, number, string];
interface Field { kind: NoonMap['kind']; theme?: NoonMap['theme']; edge: string; back?: string; rough?: [string, number][]; deco: Deco[]; dark?: boolean; sea?: boolean }
// nothing tall stands around (12, 5): it is right behind the first of the heroes, and looks like one more of them
const FIELDS: Record<Ground['bg'], Field> = {
  desert: { kind: 'town', edge: 'T', rough: [[',', 0.2]], deco: [[5, 5, 'q'], [8, 4, 'T'], [14, 5, 'b'], [16, 8, 'q'], [4, 8, 'b']] },
  coast: { kind: 'town', edge: 'T', rough: [[',', 0.35], ['*', 0.14]], deco: [[5, 5, 'b'], [15, 5, 'b'], [6, 4, 'T'], [14, 4, 'q'], [4, 9, 'b'], [16, 8, 'q'], [10, 4, 'b']] },
  beach: { kind: 'town', theme: 'coast', edge: 'T', back: '~', deco: [[4, 7, 'q'], [16, 7, 'k'], [15, 6, 'B'], [5, 10, 'q']] },
  night: { kind: 'town', edge: 'T', rough: [[',', 0.4]], deco: [[5, 5, 'b'], [15, 5, 'l'], [6, 4, 'T'], [4, 9, 'q'], [16, 9, 'b']] },
  shore: { kind: 'town', edge: 'q', back: '~', rough: [[':', 1]], deco: [[5, 7, 'q'], [15, 6, 'k'], [16, 8, 'q'], [4, 10, 'q'], [14, 5, 'l']] },
  sea: { kind: 'interior', edge: '~', deco: [[6, 6, 'I'], [15, 6, 'k'], [14, 6, 'B'], [5, 9, 'B']], sea: true },
  cloud: { kind: 'town', edge: 'q', back: '~', rough: [[',', 0.3]], deco: [[5, 7, 'q'], [15, 6, 'b'], [16, 8, 'q'], [4, 10, 'q']] },
  court: { kind: 'tower', edge: '#', deco: [[5, 6, 'I'], [15, 6, 'I'], [8, 5, 'Q'], [4, 8, 'Q'], [4, 10, 'I'], [16, 10, 'I']] },
  west: { kind: 'town', edge: 'T', rough: [[',', 0.35], ['*', 0.14]], deco: [[5, 5, 'b'], [15, 5, 'b'], [6, 4, 'T'], [14, 4, 'b'], [4, 9, 'b'], [16, 8, 'q']] },
  works: { kind: 'tower', edge: '#', deco: [[5, 6, 'k'], [15, 6, 'k'], [8, 5, 'B'], [4, 8, 'B'], [4, 10, 'k'], [16, 10, 'k']] },
  home: { kind: 'tower', edge: '#', deco: [[5, 6, 's'], [15, 6, 's'], [8, 5, 'p'], [4, 8, 'p'], [4, 10, 'k'], [16, 10, 't']] },
  cave: { kind: 'cave', edge: '#', deco: [[5, 5, 'q'], [15, 5, 'q'], [4, 9, 'q'], [16, 10, 'q'], [8, 5, 'K']] },
  moon: { kind: 'tower', edge: ' ', deco: [[5, 7, 'q'], [16, 7, 'q'], [4, 11, 'q']] },
  tower: { kind: 'tower', edge: '#', deco: [[5, 6, 'I'], [15, 6, 'I'], [8, 5, 'l'], [4, 8, 'l'], [4, 10, 'I'], [16, 10, 'I']] },
  stage: { kind: 'interior', edge: '#', rough: [['C', 1]], deco: [[5, 5, 'l'], [15, 5, 'l'], [7, 4, 'W'], [9, 4, 'W'], [11, 4, 'W'], [13, 4, 'W'], [4, 9, 'k'], [16, 9, 'l']] },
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
  const lit: Mood = { ...mood, lantern: 0, nightX: undefined, ...(!open && { ambient: Math.max(1.7, mood.ambient * 1.4), sunPower: Math.max(1.9, mood.sunPower), vignette: 0.45 }), ...((g.bg === 'night' || g.bg === 'shore') && { ...DARK, ambient: 1.25, sunPower: 1.9 }) };
  const d = scene(m, [], lit);
  if (!open) d.emitters.push({ x: CX + 0.6, y: 4.6, z: CZ + 2.2, color: 0xffdcb0, power: 26, range: 14, flicker: 0.03 });
  return d;
}
