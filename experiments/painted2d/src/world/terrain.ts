/** Turns a map's rows of characters into what is drawn: the ground textures, houses, cliffs, trees, lights and scattered plants. */
import { MAPS, type MapDef, type Theme } from '@game/data/maps';
import { areaExits, cellAt, exitGroups, fillerFor, type AreaExit, type Cell, type ExitGroup } from '@game/world/legend';
import { assets } from '../engine/assets';
import { MASK, type GroundLook, type GroundMap } from '../engine/ground';
import { isGround, material } from './materials';

/** screen height of a tile, in tile widths */
export const TY = 0.75;

export interface Item {
  name: string;
  /** where its feet are, units (y already squashed) */
  x: number;
  y: number;
  /** drawing order; items with `flat` lie on the ground, under everyone */
  z: number;
  k: number;
  ky?: number;
  tint?: number;
  sway?: number;
  ph: number;
  flip?: boolean;
  /** 0..1 toward the bright green of the meadow, so tufts sit in the grass */
  soft?: number;
  /** length of its cast shadow, 0 = none */
  cast: number;
  /** radius of the dark patch it stands on */
  foot: number;
  flat?: boolean;
  /** tile it belongs to, so gates and chests can be redrawn */
  tx: number;
  ty: number;
  /** half width and height in units (for culling) */
  hw: number;
  h: number;
}
export interface Lamp { x: number; y: number; r: number; color: number; k: number; flicker: number; glow: number; ph: number; tx: number; ty: number }

export interface Terrain {
  map: MapDef;
  W: number;
  H: number;
  cells: Cell[][];
  ground: GroundMap;
  look: GroundLook;
  items: Item[];
  flats: Item[];
  lamps: Lamp[];
  exits: ExitGroup[];
  areas: AreaExit[];
  signs: Map<string, AreaExit>;
}

export const hash = (x: number, y: number, s = 0) => {
  let h = (Math.imul(x + 1000, 374761393) + Math.imul(y + 1000, 668265263) + Math.imul(s + 7, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};

/** how each legend object is drawn: sprite names to try, with a tint for stand-ins */
interface ObjDef { as?: [string, number?][]; sway?: number; cast?: number; foot?: number; flat?: boolean; k?: number; light?: [color: number, r: number, k: number, up: number, flicker?: number]; ground?: boolean }
const OBJ: Record<string, ObjDef> = {
  tree: { sway: 1.6, cast: 1, foot: 0.6 },
  pine: { sway: 1.3, cast: 1, foot: 0.5 },
  bush: { sway: 0.7, cast: 0.6, foot: 0.45 },
  deadtree: { as: [['deadtree']], sway: 0.6, cast: 1, foot: 0.35 },
  gnarl: { as: [['gnarl'], ['deadtree', 0xb0a8b8]], sway: 0.5, cast: 1, foot: 0.4 },
  snowpine: { as: [['snowpine'], ['pine', 0xd8ecff]], sway: 0.9, cast: 1, foot: 0.5 },
  palm: { as: [['palm'], ['tree', 0xe8ffc0]], sway: 2, cast: 1, foot: 0.35 },
  glasstree: { as: [['glasstree'], ['tree', 0xa0e0ff]], sway: 0.4, cast: 0.6, foot: 0.4 },
  glasspine: { as: [['glasspine'], ['pine', 0xa0f0f0]], sway: 0.4, cast: 0.6, foot: 0.4 },
  goldtree: { as: [['goldtree'], ['tree', 0xffb850]], sway: 1.6, cast: 1, foot: 0.6 },
  whitetree: { as: [['whitetree'], ['tree', 0xf0f0ff]], sway: 1.4, cast: 1, foot: 0.6 },
  rock: { cast: 0.7, foot: 0.5 },
  boulder: { as: [['boulder'], ['rock']], cast: 0.8, foot: 0.6, k: 1.1 },
  rubble: { as: [['rubble'], ['boulder'], ['rock']], cast: 0.5, foot: 0.5 },
  drift: { as: [['drift'], ['rock', 0xe8f4ff]], foot: 0.5 },
  ore: { as: [['ore'], ['rock', 0xc0b0e0]], foot: 0.5, light: [0x80a0ff, 1.4, 0.35, 0.3] },
  sign: { cast: 0.6, foot: 0.25 },
  lamp: { cast: 0.6, foot: 0.2, light: [0xffb860, 3.4, 1.1, 1.25, 0.06] },
  torch: { foot: 0.2, light: [0xff9a48, 3.6, 1.2, 1.1, 0.16] },
  campfire: { foot: 0.45, light: [0xff8a3c, 4.6, 1.5, 0.35, 0.2] },
  crystal: { foot: 0.45, light: [0xffa040, 3.8, 1.2, 0.6, 0.05] },
  candleLit: { light: [0xffc878, 2.6, 0.9, 0.9, 0.12] },
  biglampLit: { light: [0xffd080, 6, 1.5, 1.6, 0.05] },
  furnace: { foot: 0.5, light: [0xff7030, 4, 1.3, 0.5, 0.15] },
  ore2: {},
  mirror: { foot: 0.3, light: [0xb0e0ff, 1.8, 0.4, 0.8] },
  tallmirror: { foot: 0.3, light: [0xb0d0ff, 1.8, 0.4, 0.9] },
  coral: { foot: 0.3, light: [0xff90b0, 1.4, 0.3, 0.3] },
  blackglass: { foot: 0.6, cast: 0.8 },
  rails: { flat: true }, railsH: { flat: true }, stairsDown: { flat: true }, gloom: {},
  stairsUp: { as: [['stairsUp']], foot: 0.4 },
  arch: {},
  statue: { cast: 0.8, foot: 0.4 }, pillar: { cast: 0.6, foot: 0.42 }, well: { cast: 0.7, foot: 0.6 },
  barrel: { cast: 0.5, foot: 0.35 }, crate: { cast: 0.5, foot: 0.42 }, pot: { cast: 0.4, foot: 0.28 }, grave: { cast: 0.6, foot: 0.35 },
  fence: { cast: 0.5, foot: 0.1 }, counter: { foot: 0.5 }, table: { foot: 0.5 }, bed: { foot: 0.5 }, shelf: { foot: 0.4 },
  boat: { foot: 0 }, town: { cast: 0.4, foot: 0.6 }, caveIcon: { foot: 0.6 }, towerIcon: { cast: 0.8, foot: 0.5 }, castle: { cast: 0.8, foot: 0.8 },
  chest: { cast: 0.4, foot: 0.38 }, chestOpen: { cast: 0.4, foot: 0.38 },
  hedge: { sway: 0.3, foot: 0.5, cast: 0.5 },
};
/** theme tints for shared stone and houses while a theme has no art of its own */
const THEME_TINT: Partial<Record<Theme, number>> = { ash: 0xd8b8b0, moor: 0xb8b0c8, snow: 0xe0f0ff, ice: 0xa8dcff, coast: 0xf0f0e8, sunken: 0x90c8b8, kiln: 0xf0c8b8, slag: 0xc89080, forge: 0xd8a088, mirror: 0xb8d8f8, vale: 0xf0d0a8, manor: 0xe0a8a8, crypt: 0xa8b8d8, camp: 0xc8b898, dusk: 0xa890d0 };

/** the atlases a map wants, best first */
/** themes with houses of their own */
const HOUSE_THEMES = new Set(['ash', 'moor', 'snow', 'coast', 'kiln', 'vale', 'camp']);

export function atlasesFor(m: MapDef): string[] {
  const t = m.theme ? [m.theme] : [];
  const kind = m.kind === 'world' ? ['worldmap', 'outdoor'] : m.kind === 'town' ? ['outdoor', HOUSE_THEMES.has(m.theme ?? '') ? `houses-${m.theme}` : 'houses'] : m.kind === 'interior' ? ['interior'] : m.kind === 'cave' ? ['cave'] : ['tower', 'interior'];
  return [...t, ...kind];
}

/** a sprite for a name: theme atlas, then any loaded atlas, picking among variants; null when only a stand-in exists */
function pick(names: [string, number?][], theme: string | undefined, r: number): { name: string; tint?: number } | null {
  for (const [n, tint] of names)
    for (const at of theme ? [`${theme}:${n}`, n] : [n]) {
      const v = assets.variants(at);
      if (v.length) return { name: v[Math.floor(r * v.length) % v.length], tint };
    }
  return null;
}

/** the painted house that comes closest to one without a picture of its own: its door in the same place first, then its width */
function houseLike(c: string, w: number, face: string): { name: string; w: number; flip: boolean } | null {
  let best: { name: string; w: number; flip: boolean } | null = null;
  let low = 1e9;
  for (const kind of [c, c === 'r' ? 'R' : 'r'])
    for (const name of assets.names(`house_${kind}_`)) {
      const q = /^house_\w_(\d+)_(\w+)$/.exec(name);
      if (!q) continue;
      const qw = Number(q[1]);
      for (const flip of [false, true]) {
        const f = flip ? [...q[2]].reverse().join('') : q[2];
        const door = Math.abs((f.indexOf('D') + 0.5) / qw - (face.indexOf('D') + 0.5) / w) * w;
        const cost = (face.includes('D') ? door * 4 : 0) + Math.abs(qw - w) + (kind === c ? 0 : 1.5) + (flip ? 0.1 : 0);
        if (cost < low) (low = cost), (best = { name, w: qw, flip });
      }
    }
  return best;
}

/** signed distance to a shape in tiles, positive inside, with softly rounded corners */
function distance(inside: Uint8Array, w: number, h: number): Float32Array {
  const run = (want: number) => {
    const d = new Float32Array(w * h).fill(1e4);
    for (let i = 0; i < d.length; i++) if (inside[i] === want) d[i] = 0;
    const D = Math.SQRT2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let v = d[i];
      if (!v) continue;
      if (x) v = Math.min(v, d[i - 1] + 1);
      if (y) v = Math.min(v, d[i - w] + 1, x ? d[i - w - 1] + D : v, x < w - 1 ? d[i - w + 1] + D : v);
      d[i] = v;
    }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      let v = d[i];
      if (!v) continue;
      if (x < w - 1) v = Math.min(v, d[i + 1] + 1);
      if (y < h - 1) v = Math.min(v, d[i + w] + 1, x < w - 1 ? d[i + w + 1] + D : v, x ? d[i + w - 1] + D : v);
      d[i] = v;
    }
    return d;
  };
  const a = run(0);
  const b = run(1);
  const out = new Float32Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = (a[i] > 0 ? a[i] - 0.5 : -(b[i] - 0.5)) / MASK;
  return out;
}
function blur(d: Float32Array, w: number, h: number, r: number) {
  const t = new Float32Array(d.length);
  for (const [src, dst, dx, dy] of [[d, t, 1, 0], [t, d, 0, 1]] as const) {
    const n = dx ? h : w;
    const len = dx ? w : h;
    const st = dx ? 1 : w;
    const row = dx ? w : 1;
    void dy;
    for (let j = 0; j < n; j++) {
      let s = 0;
      const at = (i: number) => src[j * row + Math.max(0, Math.min(len - 1, i)) * st];
      for (let i = -r; i <= r; i++) s += at(i);
      for (let i = 0; i < len; i++) {
        dst[j * row + i * st] = s / (2 * r + 1);
        s += at(i + r + 1) - at(i - r);
      }
    }
  }
}

/** fills the gaps in a grid with whatever is nearest */
function spread(a: (string | null)[], w: number) {
  let edge = a.map((u, i) => (u ? i : -1)).filter((i) => i >= 0);
  while (edge.length) {
    const next: number[] = [];
    for (const i of edge)
      for (const d of [1, -1, w, -w]) {
        const j = i + d;
        if (j < 0 || j >= a.length || a[j] || (Math.abs(d) === 1 && Math.floor(i / w) !== Math.floor(j / w))) continue;
        a[j] = a[i];
        next.push(j);
      }
    edge = next;
  }
}

export function buildTerrain(m: MapDef, flagList: readonly string[], slots: Record<string, number>, night: boolean): Terrain {
  const flags = new Set(flagList);
  const H = m.rows.length;
  const W = m.rows[0].length;
  const theme = m.theme;
  const world = m.kind === 'world';
  const cells: Cell[][] = m.rows.map((r, y) => [...r].map((_, x) => cellAt(m, x, y, flags)));
  const areas = areaExits(m, flags);
  const exits = [...exitGroups(m, flags), ...areas];
  const signs = new Map<string, AreaExit>();
  for (const a of areas)
    if (a.sign) {
      cells[a.sign.y][a.sign.x].obj = 'sign';
      signs.set(`${a.sign.x},${a.sign.y}`, a);
    }
  for (const o of m.objects ?? []) if (o.emptyIf && o.emptyTile && flags.has(o.emptyIf)) cells[o.y][o.x].obj = o.emptyTile;
  // past an 'X' gap the floor runs on through the wall, so it reads as a way out
  const open = new Set<string>();
  for (const g of exits)
    for (const c of g.cells) {
      if (m.rows[c.y][c.x] !== 'X') continue;
      const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[g.dir];
      const reach = m.kind === 'interior' ? 2 : 12;
      for (let i = 0, x = c.x, y = c.y; i < reach; i++, x += dx, y += dy) open.add(`${x},${y}`);
    }

  // ---------------------------------------------------------------- the ground
  const P = 12;
  const gw = W + P * 2;
  const gh = H + P * 2;
  const filler = fillerFor(m.kind, theme);
  const floorBase = cells.flat().find((c) => !c.solid && isGround(c.base))?.base ?? 'grass';
  /** the cell at a grid spot, the map's edge carried on outward where it is open or water */
  const cellOf = (x: number, y: number): { base: string; wall: boolean; inside: boolean; obj?: string } => {
    const inside = x >= 0 && y >= 0 && x < W && y < H;
    if (inside) {
      const c = cells[y][x];
      if (open.has(`${x},${y}`)) return { base: floorBase, wall: false, inside };
      const wall = m.rows[y][x] === '#' || c.base === 'void';
      return { base: c.base, wall, inside, obj: c.obj };
    }
    if (open.has(`${x},${y}`)) return { base: floorBase, wall: false, inside };
    if (world) return { base: 'water', wall: false, inside };
    if (!filler) return { base: 'void', wall: true, inside };
    if (m.kind === 'town') {
      const ex = Math.max(0, Math.min(W - 1, x));
      const ey = Math.max(0, Math.min(H - 1, y));
      const e = cells[ey][ex];
      const side = (x < 0 || x >= W) !== (y < 0 || y >= H);
      if (side && (!e.solid || e.base === 'water' || e.base === 'lava')) return { base: e.base, wall: false, inside };
      if (!side && (e.base === 'water' || e.base === 'lava')) return { base: e.base, wall: false, inside };
      if (m.rows[ey][ex] === '#') return { base: 'void', wall: true, inside };
      return { base: filler.base, wall: false, inside, obj: filler.obj };
    }
    return { base: 'void', wall: true, inside };
  };
  const grid = Array.from({ length: gh }, (_, j) => Array.from({ length: gw }, (_, i) => cellOf(i - P, j - P)));
  const LIQ = ['water', 'lava', 'bridgeH', 'bridgeV', 'dock'];
  // docks and bridges stand in water when there is any beside them
  const liquid = (c: { base: string }) => LIQ.includes(c.base);
  // what ground lies under walls, houses and water: the nearest real ground
  const under: (string | null)[] = grid.flat().map((c) => (isGround(c.base) && !liquid(c) ? c.base : null));
  const bed = m.kind === 'cave' || m.kind === 'tower' || m.kind === 'keep' || m.kind === 'interior' ? floorBase : theme === 'snow' || theme === 'ice' ? 'snow' : theme === 'kiln' ? 'kiln' : 'sand';
  grid.flat().forEach((c, i) => liquid(c) && (under[i] = bed));
  spread(under, gw);
  // and which liquid is nearest, for the shader
  const flow: (string | null)[] = grid.flat().map((c) => (c.base === 'lava' ? 'lava' : liquid(c) ? 'water' : null));
  spread(flow, gw);
  const tiles = new Uint8Array(gw * gh * 4);
  under.forEach((b, i) => {
    const mt = material(b ?? floorBase, slots);
    tiles.set([mt.slot, (mt.tint >> 16) & 255, (mt.tint >> 8) & 255, mt.tint & 255], i * 4);
  });
  const mw = gw * MASK;
  const mh = gh * MASK;
  const wet = new Uint8Array(mw * mh);
  const wall = new Uint8Array(mw * mh);
  const built = new Uint8Array(mw * mh);
  const HOUSE = /^(roof|canvas|slate|house|window|vesper)/;
  grid.forEach((row, j) => row.forEach((c, i) => {
    const l = liquid(c);
    const hs = m.kind === 'town' && HOUSE.test(c.base);
    if (!l && !c.wall && !hs) return;
    for (let y = j * MASK; y < (j + 1) * MASK; y++) {
      const a = y * mw + i * MASK;
      if (l) wet.fill(1, a, a + MASK);
      if (c.wall) wall.fill(1, a, a + MASK);
      if (hs) built.fill(1, a, a + MASK);
    }
  }));
  // where the sea meets lava, a bank of rock between them
  grid.forEach((row, j) => row.forEach((c, i) => {
    if (c.base !== 'lava') return;
    const sea = (di: number, dj: number) => {
      const o = grid[j + dj]?.[i + di];
      return !!o && liquid(o) && o.base !== 'lava';
    };
    for (let y = 0; y < MASK; y++)
      for (let x = 0; x < MASK; x++)
        if ((x < 4 && sea(-1, 0)) || (x > 3 && sea(1, 0)) || (y < 4 && sea(0, -1)) || (y > 3 && sea(0, 1)))
          wet[(j * MASK + y) * mw + i * MASK + x] = 0;
  }));
  const mask = new Uint8Array(mw * mh * 4);
  const far = () => new Float32Array(mw * mh).fill(-9);
  const field = (a: Uint8Array, r: number) => {
    if (!a.includes(1)) return far();
    const d = distance(a, mw, mh);
    if (r) blur(d, mw, mh, r);
    return d;
  };
  const room = m.kind === 'interior' || m.kind === 'tower' || m.kind === 'keep';
  const dw = field(wet, m.kind === 'interior' ? 0 : 3);
  const dg = field(wall, room ? 0 : 3);
  const dh = field(built, 1);
  const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  for (let i = 0; i < mw * mh; i++) {
    const sh = Math.max(dg[i] < 0 ? Math.max(0, 1 + dg[i] / 0.75) : 0.4, dh[i] < 0 ? Math.max(0, 1 + dh[i] / 0.6) * 0.8 : 0.9);
    mask[i * 4] = byte(127.5 + dw[i] * 63.75);
    mask[i * 4 + 1] = byte(127.5 + dg[i] * 42.5);
    mask[i * 4 + 2] = byte(sh * sh * 255);
    mask[i * 4 + 3] = flow[Math.floor(i / mw / MASK) * gw + Math.floor((i % mw) / MASK)] === 'lava' ? 255 : 0;
  }

  // ---------------------------------------------------------------- things standing on it
  const items: Item[] = [];
  const flats: Item[] = [];
  const lamps: Lamp[] = [];
  const S = world ? 0.8 : 1;
  const add = (o: Partial<Item> & { name: string; x: number; y: number }) => {
    const f = assets.frame(o.name);
    const k = o.k ?? 1;
    const it: Item = { z: o.y, k, ph: hash(Math.round(o.x * 9), Math.round(o.y * 9)) * 7, cast: 0, foot: 0, tx: -99, ty: -99, hw: (Math.max(f.ax, f.w - f.ax) / f.s) * k, h: (f.ay / f.s) * k * (o.ky ?? 1), ...o };
    (it.flat ? flats : items).push(it);
    return it;
  };
  const tint = theme && THEME_TINT[theme];

  /** draws a legend object on its tile */
  const place = (obj: string, x: number, y: number, outside = false) => {
    const d = OBJ[obj] ?? { foot: 0.35 };
    const r = hash(x, y, 3);
    let names = d.as ?? [[obj]];
    if (obj === 'fence') {
      const f = (a: number, b: number) => cells[b]?.[a]?.obj === 'fence';
      const h = f(x - 1, y) || f(x + 1, y);
      const v = f(x, y - 1) || f(x, y + 1);
      names = [[h && v ? 'fence_post' : v ? 'fence_v' : 'fence_h'], ['fence']];
    }
    const s = pick(names, theme, r) ?? { name: names[0][0] + (/^(tree|pine|bush|rock|boulder)$/.test(names[names.length - 1][0]) ? `_${Math.floor(r * 3)}` : ''), tint: names[0][1] };
    const natural = !!d.sway || /rock|boulder|drift|rubble|ore/.test(obj);
    const jx = natural ? (hash(x, y, 5) - 0.5) * 0.36 : 0;
    const jy = natural ? (hash(x, y, 6) - 0.5) * 0.3 : 0;
    const wallHung = /^(torch|shelf|banner|portrait|clock|bigclock|vines)$/.test(obj);
    const fy = d.flat ? (y + 0.5) * TY : (y + (wallHung ? 0.45 : obj === 'door' ? 1 : 0.72) + jy) * TY;
    const big = natural ? 0.9 + hash(x, y, 7) * 0.24 : 1;
    if (obj === 'door' && m.kind === 'town') return;
    // a tree right below open ground stays small, so it doesn't hide who stands there
    const up = cells[y - 1]?.[x];
    const shy = natural && !world && !!up && !up.solid && !up.obj;
    add({ name: s.name, tint: natural ? leafy(s.name, s.tint, hash(x, y, 36)) : s.tint, x: x + 0.5 + jx, y: fy, k: (d.k ?? 1) * big * (world && natural ? 0.7 : 1) * (shy ? 0.74 : 1), sway: d.sway, cast: d.cast ?? 0, foot: d.foot ?? 0.3, flat: d.flat, flip: natural && hash(x, y, 8) > 0.5, tx: outside ? -99 : x, ty: outside ? -99 : y });
    if (d.light && !outside) {
      const [color, rad, k, up, fl] = d.light;
      lamps.push({ x: x + 0.5 + jx, y: fy - up * 0.9, r: rad, color, k, flicker: fl ?? 0, glow: 1, ph: r * 9, tx: x, ty: y });
    }
  };

  // houses
  const inHouse = new Set<string>();
  if (m.kind === 'town')
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const c = m.rows[y][x];
        if ((c !== 'r' && c !== 'R') || inHouse.has(`${x},${y}`)) continue;
        let w = 0;
        while (m.rows[y][x + w] === c) w++;
        let h = 0;
        while (m.rows[y + h]?.[x] === c) h++;
        const face = (m.rows[y + h] ?? '').slice(x, x + w);
        for (let j = 0; j <= h; j++) for (let i = 0; i < w; i++) inHouse.add(`${x + i},${y + j}`);
        const name = `house_${c}_${w}_${face}`;
        const own = !!theme && assets.has(`${theme}:${name}`);
        const like = own || assets.has(name) ? null : houseLike(c, w, face);
        add({ name: own ? `${theme}:${name}` : (like?.name ?? name), tint: own ? undefined : tint, k: like ? w / like.w : 1, flip: like?.flip, x: x + w / 2, y: (y + h + 1) * TY, z: (y + h + 0.3) * TY, cast: 0.55, foot: 0, tx: x, ty: y });
        [...face].forEach((q, i) => {
          if (q === 'w') lamps.push({ x: x + i + 0.5, y: (y + h + 1) * TY - 0.62, r: night ? 2.6 : 1.3, color: 0xffb050, k: night ? 1 : 0.22, flicker: 0.03, glow: night ? 1 : 0, ph: i, tx: -99, ty: -99 });
        });
      }

  const cave = m.kind === 'cave' || (m.kind === 'town' && !room);
  const isWall = (x: number, y: number) => {
    const r = m.rows[y];
    return r === undefined || r[x] === undefined ? m.kind !== 'town' : r[x] === '#';
  };
  const wallNames: [string, number?][] = room && m.kind !== 'interior' ? [['wallstone'], ['wall', 0xa8a8b8]] : [['wall']];
  for (let y = -1; y < H + 1; y++)
    for (let x = -1; x < W + 1; x++) {
      const inside = x >= 0 && y >= 0 && x < W && y < H;
      if (!isWall(x, y) || (!inside && m.kind === 'town')) continue;
      const face = y + 1 < H && !isWall(x, y + 1) && !open.has(`${x},${y}`);
      if (face && y + 1 >= 0 && x >= 0 && x < W) {
        let n = 0;
        while (n < 4 && isWall(x, y - n)) n++;
        if (room) {
          const s = pick(wallNames, theme, hash(x, y, 1)) ?? { name: 'wall_0', tint: wallNames[0][1] };
          add({ name: s.name, tint: s.tint ?? (theme && !s.name.startsWith(theme) ? tint : undefined), x: x + 0.5, y: (y + 1) * TY, z: (y + 0.9) * TY, ky: n < 2 ? 0.5 : 1, tx: -99 });
        } else {
          // a rock face for each tile and another between, overlapping
          for (const [ox, sd] of [[0.5, 1], [1, 2]] as const) {
            if (ox === 1 && (!isWall(x + 1, y) || isWall(x + 1, y + 1))) continue;
            const s = pick([['cliff']], theme, hash(x, y, sd * 11)) ?? { name: `cliff_${Math.floor(hash(x, y, sd) * 3)}` };
            let deep = n;
            if (ox === 1) {
              deep = 0;
              while (deep < n && isWall(x + 1, y - deep)) deep++;
            }
            const tall = 0.82 + hash(x, y, sd + 20) * 0.3;
            const it = add({ name: s.name, tint: s.name.startsWith(`${theme}:`) ? undefined : tint, x: x + ox + (hash(x, y, sd + 30) - 0.5) * 0.24, y: (y + 1.02 + (hash(x, y, sd + 40) - 0.5) * 0.16) * TY, z: (y + 0.92 + ox * 0.03) * TY, k: 0.92 + hash(x, y, sd + 50) * 0.2, ky: tall, flip: hash(x, y, sd + 60) > 0.5 });
            // never higher than the rock is deep, or it would hide whoever stands behind it
            const cap = deep * TY + 0.22;
            if (deep < 4 && it.h > cap) {
              it.ky = (it.ky ?? 1) * (cap / it.h);
              it.h = cap;
            }
          }
        }
      } else if (cave && inside && hash(x, y, 70) < 0.26 && !exits.some((g) => g.cells.some((q) => Math.abs(q.x - x) + Math.abs(q.y - y) < 3))) {
        // boulders along the other edges break the line
        const side = [[-1, 0], [1, 0], [0, -1]].find(([dx, dy]) => cells[y + dy]?.[x + dx] && !isWall(x + dx, y + dy));
        if (side) {
          const s = pick(hash(x, y, 74) < 0.5 ? [['stalag'], ['rock']] : [['rock'], ['stalag']], theme, hash(x, y, 71));
          if (s) add({ name: s.name, tint: tint ?? 0xb8bcc8, x: x + 0.5 + side[0] * 0.38, y: (y + 0.75 + side[1] * 0.4) * TY, k: 0.6 + hash(x, y, 72) * 0.45, foot: 0.4, flip: hash(x, y, 73) > 0.5 });
        }
      }
    }

  /** leaves lean a little from yellow to green, each tree its own way */
  const leafy = (name: string, t: number | undefined, a: number) => (t === undefined && /^(tree|forest|bush)_/.test(name) ? [0xbce4b4, 0xb0dcc0, 0xd2e8bc, 0xa4d4b0][Math.floor(a * 4)] : t);

  // the legend's objects, the world map's woods and mountains, chests
  const chestAt = new Set(m.chests.map((c) => `${c.x},${c.y}`));
  const busy = new Set([...m.npcs, ...m.warps, ...m.chests, ...(m.objects ?? [])].map((o) => `${o.x},${o.y}`));
  const PEAKS: Record<string, [string, number?][]> = {
    mountain: [['mountain']], ashpeak: [['ashpeak'], ['mountain', 0xc09088]], moorpeak: [['moorpeak'], ['mountain', 0xb0a0c0]], glasspeak: [['glasspeak'], ['mountain', 0xb0e0f0]],
  };
  const WOODS: Record<string, [string, number?][]> = {
    forest: [['forest'], ['tree'], ['pine']], moorwood: [['moorwood'], ['pine', 0xa898b0], ['tree', 0xa898a8]], glasswood: [['glasswood'], ['glasstree'], ['tree', 0xa0e0ff]],
  };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = cells[y][x];
      if (inHouse.has(`${x},${y}`)) continue;
      if (chestAt.has(`${x},${y}`)) {
        const ch = m.chests.find((q) => q.x === x && q.y === y)!;
        place(flags.has('chest:' + ch.id) ? 'chestOpen' : 'chest', x, y);
      } else if (c.obj) place(c.obj, x, y);
      if (c.base === 'bridgeH' || c.base === 'bridgeV' || c.base === 'dock') {
        const s = pick([[c.base], ...(c.base === 'dock' ? [] : [['dock'] as [string]])], theme, hash(x, y, 9));
        add({ name: s?.name ?? (c.base === 'bridgeV' ? '#plankV' : '#plank'), x: x + 0.5, y: (y + 0.5) * TY, flat: true, k: s ? 1 : 1 / 128, tx: x, ty: y });
      }
      const pk = PEAKS[c.base];
      if (pk) {
        const n = hash(x, y, 12) > 0.6 ? 1 : 2;
        for (let i = 0; i < n; i++) {
          const s = pick(pk, theme, hash(x, y, 13 + i)) ?? { name: `mountain_${i}`, tint: pk[1]?.[1] };
          add({ name: s.name, tint: s.tint, x: x + 0.5 + (hash(x, y, 14 + i) - 0.5) * 0.7, y: (y + 0.55 + i * 0.4 + (hash(x, y, 16 + i) - 0.5) * 0.25) * TY, k: 0.62 + hash(x, y, 18 + i) * 0.3, cast: 0.6, foot: 0.7, flip: hash(x, y, 20 + i) > 0.5 });
        }
      }
      const wd = WOODS[c.base];
      if (wd)
        for (let i = 0; i < 3; i++) {
          const s = pick([wd[Math.floor(hash(x, y, 21 + i) * wd.length)], ...wd], theme, hash(x, y, 23 + i)) ?? { name: `${i % 2 ? 'pine' : 'tree'}_${i}`, tint: wd[1]?.[1] };
          add({ name: s.name, tint: leafy(s.name, s.tint, hash(x, y, 35 + i)), x: x + 0.18 + i * 0.32 + (hash(x, y, 25 + i) - 0.5) * 0.55, y: (y + 0.18 + [0.05, 0.3, 0.12][i] + (hash(x, y, 27 + i) - 0.5) * 0.5) * TY, k: 0.32 + hash(x, y, 29 + i) * 0.22, sway: 0.7, cast: 0.8, foot: 0.7, flip: hash(x, y, 31 + i) > 0.5 });
        }
    }
  // woods beyond the edge of a town
  if (filler?.obj)
    for (let y = -P + 1; y < H + P - 1; y++)
      for (let x = -P + 1; x < W + P - 1; x++) {
        const c = grid[y + P][x + P];
        if (!c.inside && c.obj && hash(x, y, 33) < 0.85) place(c.obj, x, y, true);
      }

  // ---------------------------------------------------------------- small plants and stones
  const deco = (kindName: string, x: number, y: number, s: number, k: number, extra: Partial<Item> = {}) => {
    const v = assets.variants(theme && assets.variants(`${theme}:${kindName}`).length ? `${theme}:${kindName}` : kindName);
    const real = v.length ? v[Math.floor(hash(x, y, s) * v.length)] : ['tuft', 'flower', 'reed', 'mushglow'].includes(kindName) ? `${kindName}_${Math.floor(hash(x, y, s) * 3)}` : null;
    if (!real) return null;
    return add({ name: real, x: x + 0.1 + hash(x, y, s + 1) * 0.8, y: (y + 0.12 + hash(x, y, s + 2) * 0.8) * TY, k: k * (0.8 + hash(x, y, s + 3) * 0.4) * S, flip: hash(x, y, s + 4) > 0.5, ...extra });
  };
  const GREEN = /^(grass|grass2|flowers|forest)$/;
  const near = (x: number, y: number, f: (c: Cell, x: number, y: number) => boolean) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => cells[y + dy]?.[x + dx] && f(cells[y + dy][x + dx], x + dx, y + dy));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = cells[y][x];
      if (!isGround(c.base) || busy.has(`${x},${y}`) || (c.solid && c.obj !== 'tree' && c.obj !== 'pine')) continue;
      const r = hash(x, y, 40);
      if (GREEN.test(c.base) || theme === 'vale' || theme === 'moor') {
        const t = theme === 'vale' ? 0xffd090 : theme === 'moor' ? 0xc0b0b0 : undefined;
        const n = world ? (r < 0.3 ? 1 : r < 0.42 ? 3 : 0) : c.base === 'grass2' || c.base === 'vale2' || c.base === 'moor2' ? 4 : r < 0.4 ? 1 : r < 0.52 ? 2 : 0;
        for (let i = 0; i < n; i++) deco('tuft', x, y, 41 + i * 5, 0.85, { sway: 1.4, tint: t, soft: t || c.base.startsWith('moor') ? 0 : 0.34 });
        if (/flowers/.test(c.base)) for (let i = 0; i < (world ? 2 : 4); i++) deco('flower', x, y, 61 + i * 5, 0.9, { sway: 1.2 });
        else if (!world && r > 0.93) deco('flower', x, y, 61, 0.8, { sway: 1.2 });
        if (!world && near(x, y, (q) => q.base === 'water') && r > 0.35) for (let i = 0; i < 2; i++) deco('reed', x, y, 81 + i * 5, 0.9, { sway: 2.4 });
        if (!world && near(x, y, (q) => q.obj === 'tree' || q.obj === 'pine') && r > 0.6) deco('fern', x, y, 91, 0.9, { sway: 1 });
      } else if (c.base === 'path' && r < 0.14 && !world) deco('pebble', x, y, 41, 0.7);
      else if (m.kind === 'cave') {
        if (r < 0.2) deco('pebble', x, y, 41, 0.9);
        if (!theme && near(x, y, (_q, a, b) => isWall(a, b))) {
          if (r > 0.8) {
            for (let i = 0; i < 2; i++) deco('mushglow', x, y, 46 + i * 5, 1);
            lamps.push({ x: x + 0.5, y: (y + 0.4) * TY, r: 1.7, color: 0x50e8c0, k: 0.55, flicker: 0.03, glow: 0.35, ph: r * 40, tx: -99, ty: -99 });
          } else if (r > 0.6) deco('fern', x, y, 56, 0.9, { sway: 0.5 });
        }
      }
    }
  // pale masonry throws a lot of light back
  if (room && m.kind !== 'interior') for (const l of lamps) l.k *= 0.55;
  items.sort((a, b) => a.z - b.z);
  return { map: m, W, H, cells, ground: { w: gw, h: gh, ox: -P, oy: -P, tiles, mask }, look: lookFor(m, room), items, flats, lamps, exits, areas, signs };
}

function lookFor(m: MapDef, room: boolean): GroundLook {
  const t = m.theme;
  const deep = t === 'snow' || t === 'ice' ? 0x1c4668 : t === 'sunken' ? 0x0c4a4c : m.kind === 'cave' ? 0x0e3a52 : m.kind === 'world' ? 0x1a5684 : 0x1c5a7a;
  const shallow = t === 'coast' || m.kind === 'world' ? 0x4cb0b4 : t === 'sunken' ? 0x2c8478 : 0x3a8c98;
  const rim: Partial<Record<Theme, number>> = { manor: 0x6a3a34, crypt: 0x5a6478, dusk: 0x54466c, forge: 0x6a463a, mirror: 0x8ab0d0, sunken: 0x3a6a62, ice: 0x9cd0f0 };
  return {
    rough: m.kind === 'interior' ? 0 : room ? 0.12 : 0.62,
    trim: room ? 0.13 : 0,
    wallTop: room ? 0x0c0a10 : t === 'ash' || t === 'slag' ? 0x120a0a : 0x0a0a12,
    rim: (t && rim[t]) ?? (m.kind === 'interior' ? 0x7a5636 : room ? 0x747484 : 0x8c8894),
    deep,
    shallow,
    foam: 0xeaf6f4,
    clouds: m.kind === 'world' ? 0.34 : m.kind === 'town' && !m.dark ? 0.24 : 0,
  };
}

export const allMaps = MAPS;
