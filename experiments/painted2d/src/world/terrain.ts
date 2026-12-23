/** Turns a map's rows of characters into what is drawn: the ground textures, houses, cliffs, trees, lights and scattered plants. */
import { MAPS, type MapDef, type Theme } from '@game/data/maps';
import { areaExits, cellAt, exitGroups, fillerFor, type AreaExit, type Cell, type ExitGroup } from '@game/world/legend';
import { assets } from '../engine/assets';
import { MASK, type GroundLook, type GroundMap } from '../engine/ground';
import { isGround, material } from './materials';
import { builtAs, outdoorsOf, setAtlases, wallSet } from './regions';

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
  /** out of focus, and only its lowest part (see DrawOpts); how much it takes the light */
  blur?: number;
  cut?: number;
  lit?: number;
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
  /** windows that let light into a room: the middle of the pane, units */
  windows: { x: number; y: number }[];
  /** a room seen cut open, with the country round it */
  cutaway: boolean;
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
  campfire: { foot: 0.45, light: [0xff8a3c, 4.6, 1.05, 0.35, 0.2] },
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
  const out = m.kind === 'interior' || outdoorsOf(m) ? ['outdoor'] : [];
  return [...new Set([...setAtlases(m), ...t, ...kind, ...(outdoorsOf(m) ? out : [])])];
}

/** a sprite for a name: the map's own atlases first, then any loaded one, picking among variants; null when only a stand-in exists */
function pick(names: [string, number?][], prefer: string[], r: number): { name: string; tint?: number } | null {
  for (const [n, tint] of names) {
    for (const at of prefer) {
      const v = assets.variants(`${at}:${n}`);
      if (v.length) return { name: v[Math.floor(r * v.length) % v.length], tint };
    }
    const v = assets.variants(n);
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
  const set = wallSet(m);
  const prefer = [...setAtlases(m), ...(theme ? [theme] : [])];
  const own = (n: string) => prefer.some((a) => n.startsWith(a + ':'));
  const outdoors = outdoorsOf(m);
  const windows: Terrain['windows'] = [];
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
      const reach = outdoors ? 1 + (m.rows.length - 1 - c.y) * (dy > 0 ? 1 : 0) : m.kind === 'interior' ? 2 : 12;
      for (let i = 0, x = c.x, y = c.y; i < reach; i++, x += dx, y += dy) open.add(`${x},${y}`);
    }

  const room = m.kind === 'interior' || m.kind === 'tower' || m.kind === 'keep';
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
    if (outdoors) {
      // the path from the door, running off into the country
      const door = exits.some((g) => g.dir === 'down' && g.cells.some((c) => c.x === x) && y >= H && y < H + 9);
      return { base: door ? 'path' : outdoors.base, wall: true, inside };
    }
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
  if (!outdoors) spread(under, gw);
  else {
    // indoors the floor runs under the walls; outdoors the country does
    const inner = grid.flat().map((c, i) => (c.inside ? under[i] : null));
    spread(inner, gw);
    grid.flat().forEach((c, i) => (under[i] = c.inside ? inner[i] : c.base));
  }
  // and which liquid is nearest, for the shader
  const flow: (string | null)[] = grid.flat().map((c) => (c.base === 'lava' ? 'lava' : liquid(c) ? 'water' : null));
  spread(flow, gw);
  const tiles = new Uint8Array(gw * gh * 4);
  under.forEach((b, i) => {
    const mt = material(b ?? floorBase, slots, room);
    tiles.set([mt.slot, (mt.tint >> 16) & 255, (mt.tint >> 8) & 255, mt.tint & 255], i * 4);
  });
  const isWall = (x: number, y: number) => {
    const r = m.rows[y];
    return r === undefined || r[x] === undefined ? m.kind !== 'town' && !world : r[x] === '#';
  };
  const wallNames: [string, number?][] = m.kind === 'interior' ? [[`wall_${set}`], ['wall']] : [[`wallstone_${set}`], ['wallstone'], ['wall', 0xa8a8b8]];
  const wallPic = room ? pick(wallNames, prefer, 0) : null;
  /** height of the painted walls, units */
  const wallH = wallPic ? assets.frame(wallPic.name).ay / assets.frame(wallPic.name).s : 1.56;
  /** how much of a built wall's face shows at a tile (units; 0 = none): never higher than the wall is deep, so its top stays in sight */
  const faceOf = (x: number, y: number) => {
    if (!isWall(x, y) || isWall(x, y + 1) || open.has(`${x},${y}`) || y + 1 >= H || x < 0 || x >= W) return 0;
    let n = 0;
    while (n < 4 && isWall(x, y - n) && !open.has(`${x},${y - n}`)) n++;
    return Math.min(wallH, n > 3 ? 9 : n * TY - 0.24);
  };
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
  // the faces of built walls hide the ground behind them: their tops begin above
  const foot = wall.slice();
  if (room)
    for (let y = 0; y < H - 1; y++)
      for (let x = 0; x < W; x++) {
        const f = faceOf(x, y);
        if (!f) continue;
        const y1 = (y + 1 + P) * MASK;
        for (let j = Math.max(0, Math.round(y1 - (f / TY) * MASK)); j < y1; j++) wall.fill(0, j * mw + (x + P) * MASK, j * mw + (x + P + 1) * MASK);
      }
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
  // pools are round: a wide blur takes their corners off
  const dw = field(wet, m.kind === 'interior' ? 0 : world ? 3 : 5);
  if (!world && m.kind !== 'interior' && wet.includes(1)) blur(dw, mw, mh, 3);
  const dg = field(wall, room ? 0 : 3);
  const df = room ? field(foot, 0) : dg;
  // outside: what is further from the rooms than a wall is thick, thin gaps between rooms closed up
  let out: Float32Array | null = null;
  if (outdoors) {
    const o = new Uint8Array(mw * mh);
    const THICK = 0.36;
    for (let i = 0; i < o.length; i++) if (dg[i] > THICK) o[i] = 1;
    const core = distance(o, mw, mh);
    for (let i = 0; i < o.length; i++) o[i] = core[i] > 0.4 ? 1 : 0;
    const back = distance(o, mw, mh);
    for (let i = 0; i < o.length; i++) o[i] = back[i] > -0.4 && dg[i] > THICK ? 1 : 0;
    for (const g of exits) for (const c of g.cells) if (g.dir === 'down') for (let y = (H + P) * MASK; y < mh; y++) o.fill(1, y * mw + (c.x + P) * MASK, y * mw + (c.x + P + 1) * MASK);
    out = distance(o, mw, mh);
  }
  const dh = field(built, 1);
  const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  for (let i = 0; i < mw * mh; i++) {
    const sh = Math.max(df[i] < 0 ? Math.max(0, 1 + df[i] / 0.75) : 0.4, dh[i] < 0 ? Math.max(0, 1 + dh[i] / 0.6) * 0.8 : 0.9);
    mask[i * 4] = byte(127.5 + dw[i] * 63.75);
    mask[i * 4 + 1] = byte(127.5 + dg[i] * 42.5);
    mask[i * 4 + 2] = byte(sh * sh * 255);
    mask[i * 4 + 3] = out ? byte(127.5 + Math.sign(out[i]) * Math.sqrt(Math.min(1, Math.abs(out[i]) / 8)) * 127.5) : flow[Math.floor(i / mw / MASK) * gw + Math.floor((i % mw) / MASK)] === 'lava' ? 255 : 0;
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
    if (obj === 'rubble' && (set === 'ice' || set === 'mirror')) names = [[`deco_${set}`], ...names];
    if (obj === 'fence') {
      const f = (a: number, b: number) => cells[b]?.[a]?.obj === 'fence';
      const h = f(x - 1, y) || f(x + 1, y);
      const v = f(x, y - 1) || f(x, y + 1);
      names = [[h && v ? 'fence_post' : v ? 'fence_v' : 'fence_h'], ['fence']];
    }
    const s = pick(names, prefer, r) ?? { name: names[0][0] + (/^(tree|pine|bush|rock|boulder)$/.test(names[names.length - 1][0]) ? `_${Math.floor(r * 3)}` : ''), tint: names[0][1] };
    const natural = !!d.sway || /rock|boulder|drift|rubble|ore/.test(obj);
    const jx = natural ? (hash(x, y, 5) - 0.5) * 0.36 : 0;
    const jy = natural ? (hash(x, y, 6) - 0.5) * 0.3 : 0;
    const wallHung = /^(torch|shelf|banner|portrait|clock|bigclock|vines)$/.test(obj);
    const fy = d.flat ? (y + 0.5) * TY : (y + (wallHung ? 0.45 : obj === 'door' ? 1 : 0.72) + jy) * TY;
    const big = natural ? 0.9 + hash(x, y, 7) * 0.24 : 1;
    if (obj === 'door' && m.kind === 'town') return;
    // a tree right below open ground stays small, so it doesn't hide who stands there
    const up = cells[y - 1]?.[x];
    // deep in the woods a tree's shadow falls on other trees: no need to draw it
    const treeAt = (a: number, b: number) => /tree|pine|palm|gnarl/.test(grid[b + P]?.[a + P]?.obj ?? '');
    const deep = natural && treeAt(x + 1, y) && treeAt(x, y - 1) && treeAt(x + 1, y - 1);
    const shy = natural && !world && !!up && !up.solid && !up.obj;
    add({ name: s.name, tint: natural ? leafy(s.name, s.tint, hash(x, y, 36)) : s.tint, x: x + 0.5 + jx, y: fy, k: (d.k ?? 1) * big * (world && natural ? 0.7 : 1) * (shy ? 0.74 : 1), sway: d.sway, cast: deep ? 0 : (d.cast ?? 0), foot: d.foot ?? 0.3, flat: d.flat, flip: natural && hash(x, y, 8) > 0.5, tx: outside ? -99 : x, ty: outside ? -99 : y });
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
  const cliffNames: [string][] = [[`cliff_${set}`], ['cliff']];
  const stalagNames: [string][] = [[`stalag_${set}`], ['stalag']];
  // masonry: pictures 0 and 1 are plain, 2 and 3 special and rarer; rooms: never the same twice in a row
  const wallAt = (x: number, y: number): number => {
    if (m.kind !== 'interior') return hash(x, y, 1) < 0.7 ? hash(x, y, 2) * 0.49 : 0.51 + ((x & 1) + 0.5) * 0.24;
    const a = Math.floor(hash(0, y, 1) * 6);
    return (((a + x * 5 + Math.floor(x / 6) * 2) % 6) + 0.5) / 6;
  };
  for (let y = -1; y < H + 1; y++)
    for (let x = -1; x < W + 1; x++) {
      const inside = x >= 0 && y >= 0 && x < W && y < H;
      if (world || !isWall(x, y) || (!inside && m.kind === 'town')) continue;
      const face = y + 1 < H && !isWall(x, y + 1) && !open.has(`${x},${y}`);
      if (face && y + 1 >= 0 && x >= 0 && x < W) {
        let n = 0;
        while (n < 4 && isWall(x, y - n)) n++;
        if (room) {
          const s = pick(wallNames, prefer, wallAt(x, y)) ?? { name: 'wall_0', tint: undefined };
          const f = assets.frame(s.name);
          const cut = Math.min(1, (faceOf(x, y) * f.s + f.h - f.ay) / f.h);
          add({ name: s.name, tint: own(s.name) ? undefined : (s.tint ?? tint), x: x + 0.5, y: (y + 1) * TY, z: (y + 0.9) * TY, cut, tx: -99 });
          if (m.kind === 'interior' && cut > 0.9 && isWindow(s.name)) windows.push({ x: x + 0.5, y: (y + 1) * TY - wallH * 0.66 });
        } else {
          // a rock face for each tile and another between, overlapping
          for (const [ox, sd] of [[0.5, 1], [1, 2]] as const) {
            if (ox === 1 && (!isWall(x + 1, y) || isWall(x + 1, y + 1))) continue;
            const s = pick(cliffNames, prefer, hash(x, y, sd * 11)) ?? { name: `cliff_${Math.floor(hash(x, y, sd) * 3)}` };
            let deep = n;
            if (ox === 1) {
              deep = 0;
              while (deep < n && isWall(x + 1, y - deep)) deep++;
            }
            const tall = 0.82 + hash(x, y, sd + 20) * 0.3;
            const it = add({ name: s.name, tint: own(s.name) ? undefined : tint, x: x + ox + (hash(x, y, sd + 30) - 0.5) * 0.24, y: (y + 1.02 + (hash(x, y, sd + 40) - 0.5) * 0.16) * TY, z: (y + 0.92 + ox * 0.03) * TY, k: 0.92 + hash(x, y, sd + 50) * 0.2, ky: tall, flip: hash(x, y, sd + 60) > 0.5 });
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
          const s = pick(hash(x, y, 74) < 0.5 || set ? [...stalagNames, ['rock']] : [['rock'], ['stalag']], prefer, hash(x, y, 71));
          if (s) add({ name: s.name, tint: own(s.name) ? undefined : (tint ?? 0xb8bcc8), x: x + 0.5 + side[0] * 0.38, y: (y + 0.75 + side[1] * 0.4) * TY, k: 0.6 + hash(x, y, 72) * 0.45, foot: 0.4, flip: hash(x, y, 73) > 0.5 });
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
        const s = pick([[c.base], ...(c.base === 'dock' ? [] : [['dock'] as [string]])], prefer, hash(x, y, 9));
        add({ name: s?.name ?? (c.base === 'bridgeV' ? '#plankV' : '#plank'), x: x + 0.5, y: (y + 0.5) * TY, flat: true, k: s ? 1 : 1 / 128, tx: x, ty: y });
      }
      const pk = PEAKS[c.base];
      if (pk) {
        const n = hash(x, y, 12) > 0.6 ? 1 : 2;
        for (let i = 0; i < n; i++) {
          const s = pick(pk, prefer, hash(x, y, 13 + i)) ?? { name: `mountain_${i}`, tint: pk[1]?.[1] };
          add({ name: s.name, tint: s.tint, x: x + 0.5 + (hash(x, y, 14 + i) - 0.5) * 0.7, y: (y + 0.55 + i * 0.4 + (hash(x, y, 16 + i) - 0.5) * 0.25) * TY, k: 0.62 + hash(x, y, 18 + i) * 0.3, cast: 0.6, foot: 0.7, flip: hash(x, y, 20 + i) > 0.5 });
        }
      }
      const wd = WOODS[c.base];
      if (wd)
        for (let i = 0; i < 3; i++) {
          const s = pick([wd[Math.floor(hash(x, y, 21 + i) * wd.length)], ...wd], prefer, hash(x, y, 23 + i)) ?? { name: `${i % 2 ? 'pine' : 'tree'}_${i}`, tint: wd[1]?.[1] };
          add({ name: s.name, tint: leafy(s.name, s.tint, hash(x, y, 35 + i)), x: x + 0.18 + i * 0.32 + (hash(x, y, 25 + i) - 0.5) * 0.55, y: (y + 0.18 + [0.05, 0.3, 0.12][i] + (hash(x, y, 27 + i) - 0.5) * 0.5) * TY, k: 0.32 + hash(x, y, 29 + i) * 0.22, sway: 0.7, cast: 0.8, foot: 0.7, flip: hash(x, y, 31 + i) > 0.5 });
        }
    }
  // the country round a room: soft dark trees and bushes, out of focus, clear of the walls and the way out
  if (outdoors) {
    const door = exits.find((g) => g.dir === 'down')?.cells[0].x ?? W / 2;
    const isTree = outdoors.obj;
    const v = pick(OBJ[isTree]?.as ?? [[isTree]], [], 0) && assets.variants((OBJ[isTree]?.as ?? [[isTree]])[0][0]);
    const low = assets.variants('bush').concat(assets.variants('rock'));
    for (let y = -16; y < H + 18; y++)
      for (let x = -8; x < W + 8; x++) {
        const side = x < -1 || x > W;
        const south = y - H;
        const r = hash(x, y, 101);
        if (y > -2 && !side && south < 1) continue;
        if (Math.abs(x - door) < 2.2 && south > 0) continue;
        // trees hide what is behind them, so near the south wall only low things grow
        const tall = side ? x < -2 || x > W + 1 : y <= -2 || south >= 4;
        const list = tall && r < 0.5 ? v : r > 0.5 && r < 0.62 && y > -2 ? low : null;
        if (!list?.length) continue;
        const name = list[Math.floor(hash(x, y, 102) * list.length)];
        add({ name, x: x + 0.5 + (hash(x, y, 103) - 0.5) * 0.7, y: (y + 0.5 + (hash(x, y, 104) - 0.5) * 0.7) * TY, k: 0.85 + hash(x, y, 105) * 0.35, sway: 0.8, tint: outdoors.tree, lit: 0.3, blur: 4, flip: hash(x, y, 106) > 0.5, foot: 0.5 });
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
  // rubble, bones, cobwebs, puddles... by the walls of halls and caves, never in the way of a door or a chest
  const inDoors = room && m.kind !== 'interior' ? true : m.kind === 'cave';
  const doors = [...m.warps, ...exits.flatMap((g) => g.cells), ...m.chests, ...(m.objects ?? []), ...m.npcs, ...m.triggers];
  const kept = (x: number, y: number) => doors.some((o) => Math.abs(o.x - x) + Math.abs(o.y - y) < 2);
  const scrap = [...assets.variants(`deco_${set}`).map((n) => [n]), ...(assets.variants(`deco_${set}`).length ? [] : [assets.variants('deco')])].flat();
  const HARD = /^(ice|mirror|sunken|manor|dusk|glasshouse)$/;
  if (!scrap.length) scrap.push(...['rubble', ...(HARD.test(set) ? [] : ['pebble', 'pebble'])].flatMap((n) => assets.variants(n)));
  const damp = assets.variants('puddle').concat(assets.variants('moss'));
  const clutter = (x: number, y: number) => {
    const r = hash(x, y, 110);
    const byWall = isWall(x - 1, y) || isWall(x + 1, y) || isWall(x, y - 1);
    const corner = (isWall(x - 1, y) || isWall(x + 1, y)) && isWall(x, y - 1);
    if (scrap.length && r < (corner ? 0.6 : byWall ? 0.17 : 0.03)) {
      const name = scrap[Math.floor(hash(x, y, 111) * scrap.length)];
      const lean = isWall(x - 1, y) ? -0.22 : isWall(x + 1, y) ? 0.22 : (hash(x, y, 112) - 0.5) * 0.4;
      const fresh = /deco_/.test(name);
      add({ name, x: x + 0.5 + lean, y: (y + (isWall(x, y - 1) ? 0.3 : 0.5)) * TY, k: (fresh ? 0.95 : 0.6) + hash(x, y, 113) * 0.25, foot: /cobweb|crack|puddle/.test(name) ? 0 : 0.26, tint: fresh ? undefined : tint, flip: hash(x, y, 114) > 0.5 });
    } else if (damp.length && !/^(slag|forge|ash|manor|mirror|ice)$/.test(set) && r > 0.965) add({ name: damp[Math.floor(hash(x, y, 115) * damp.length)], x: x + 0.5, y: (y + 0.5) * TY, flat: true, k: 0.9, tint: tint ?? 0x8890a0 });
  };
  const GREEN = /^(grass|grass2|flowers|forest)$/;
  const near = (x: number, y: number, f: (c: Cell, x: number, y: number) => boolean) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => cells[y + dy]?.[x + dx] && f(cells[y + dy][x + dx], x + dx, y + dy));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = cells[y][x];
      if (inDoors && !c.solid && !c.obj && isGround(c.base) && !kept(x, y)) clutter(x, y);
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
        // fallen logs, stumps and toadstools at the edge of the woods
        if (!world && !c.solid && !kept(x, y) && near(x, y, (q) => q.obj === 'tree' || q.obj === 'pine')) {
          if (r < 0.035) deco(hash(x, y, 95) < 0.5 ? 'log' : 'stump', x, y, 96, 0.8, { foot: 0.35 });
          else if (r < 0.12) deco('mushroom', x, y, 96, 0.8);
        }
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
  // lilies on still water in the green country
  if (!world && !theme && m.kind === 'town')
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (cells[y][x].base === 'water' && !cells[y][x].obj && hash(x, y, 120) < 0.16 && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => cells[y + b]?.[x + a]?.base === 'water')) deco('lilypad', x, y, 121, 0.9, { flat: true });
  // pale masonry throws a lot of light back
  if (room && m.kind !== 'interior') for (const l of lamps) l.k *= 0.6;
  if (theme === 'ice' || theme === 'mirror' || theme === 'snow') for (const l of lamps) (l.k *= 0.6), (l.glow *= 0.5);
  else if (!world && m.kind !== 'town') for (const l of lamps) l.glow *= 0.7;
  items.sort((a, b) => a.z - b.z);
  return { map: m, W, H, cells, ground: { w: gw, h: gh, ox: -P, oy: -P, tiles, mask }, look: lookFor(m, room, set, slots, floorBase, outdoors?.tint ?? 0), items, flats, lamps, exits, areas, signs, windows, cutaway: !!outdoors };
}

/** wall pictures with a window that lets light in: number 3 of the general set, 1 of the regions' own (and 4 at home) */
const isWindow = (n: string) => /(^|:)wall_(3|[a-z]+_1|home_4)$/.test(n);

/** what the tops of built walls are made of: ground texture and colour */
const TOPS: Record<string, [string, number]> = {
  home: ['wood', 0x9c8070], ash: ['stoneDark', 0x9c8078], moor: ['wood', 0x8078a0], forest: ['wood', 0x889078], snow: ['wood', 0x9098b0], coast: ['wood', 0xb0a898], kiln: ['kiln', 0xa08078], vale: ['wood', 0x887088], camp: ['moor', 0x9c8c80], ship: ['dock', 0x9c8878],
  tower: ['stone', 0x8c8ca4], keep: ['stoneDark', 0xacaac8], sunken: ['sunken', 0x80989c], forge: ['forgeFloor', 0xa09090], mirror: ['glassFloor', 0x74809c], ice: ['ice', 0x7484a0], manor: ['parquet', 0x9c8088], crypt: ['crypt', 0x9098b0], dusk: ['dusk', 0xb4a4d0], glasshouse: ['stone', 0xa09880],
};

function lookFor(m: MapDef, room: boolean, set: string, slots: Record<string, number>, floor: string, outdoors: number): GroundLook {
  const t = m.theme;
  const deep = t === 'snow' || t === 'ice' ? 0x1c4668 : t === 'sunken' ? 0x0c4a4c : m.kind === 'cave' ? 0x0e3a52 : m.kind === 'world' ? 0x1a5684 : 0x1c5a7a;
  const shallow = t === 'coast' || m.kind === 'world' ? 0x4cb0b4 : t === 'sunken' ? 0x2c8478 : 0x3a8c98;
  const top = room ? TOPS[set] : undefined;
  return {
    rough: m.kind === 'interior' ? 0 : room ? 0.12 : 0.62,
    shore: m.kind === 'interior' ? 0 : room ? 0.6 : 1,
    trim: room ? 0.15 : 0,
    topSlot: slots[top?.[0] ?? ''] ?? material(floor, slots).slot,
    rim: top?.[1] ?? (t === 'ice' || t === 'mirror' ? 0x687894 : 0x8c8894),
    far: room ? 0.14 : 0.1,
    outdoors,
    deep,
    shallow,
    foam: 0xeaf6f4,
    clouds: m.kind === 'world' ? 0.27 : m.kind === 'town' && !m.dark ? 0.24 : 0,
  };
}

export const allMaps = MAPS;
