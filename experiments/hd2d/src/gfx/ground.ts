/**
 * The ground of a map: one painted picture (32 px a tile, with ragged edges where grass meets path) on a gently
 * rolling mesh that dips under water and rises into hills outside the map and into mountains on the world map.
 */
import * as THREE from 'three';
import type { Cell } from '../../core/world/legend';
import type { MapDef } from '../../core/data/maps';
import { clamp, fbm, hash2, lerp, smooth, vnoise } from './noise';
import { dataTex, normals, pix, type Pix } from './tex';
import { NIGHT_AT, patch, U } from './patch';

/** tiles of scenery drawn outside the map on each side */
export const PAD = 9;

/** ground tile -> painted texture */
const BASE: Record<string, string> = {
  grass: 'grass', grass2: 'grass2', flowers: 'grass2', path: 'path', sand: 'sand', sand2: 'sand', cave: 'cave', wood: 'wood', stone: 'stone', stoneDark: 'stoneDark', carpet: 'carpet', forest: 'forest',
  ash: 'ash', moor: 'moor', moor2: 'moor2', bog: 'bog', snow: 'snow', snow2: 'snow2', ice: 'ice', sunken: 'sunken', kiln: 'kiln', kiln2: 'kiln', slag: 'slag', forgeFloor: 'forgeFloor', glassFloor: 'glassFloor',
  vale: 'vale', vale2: 'vale2', valeflowers: 'vale2', parquet: 'parquet', crypt: 'crypt', duskFloor: 'duskFloor', dock: 'lumberFloor', lamplit: 'sand', moorwood: 'moor2', glasswood: 'kiln', lava: 'lavaRock',
  hollow: 'hollow', wyrmscales: 'wyrmscales', dreamFloor: 'dreamFloor', starfloor: 'starfloor',
  mountain: 'mountain', ashpeak: 'ashRock', moorpeak: 'mountain', glasspeak: 'glass',
};
/** floors with straight edges */
export const HARD = new Set(['wood', 'stone', 'stoneDark', 'carpet', 'sunken', 'forgeFloor', 'glassFloor', 'parquet', 'crypt', 'duskFloor', 'lumberFloor', 'wyrmscales', 'starfloor']);
export const PEAKS = new Set(['mountain', 'ashpeak', 'moorpeak', 'glasspeak']);
/** Set by the diorama on bridges that cross lava. */
type Crossing = Cell & { fire?: boolean };
export const isLava = (c: Crossing | undefined) => !!c && (c.base === 'lava' || !!c.fire);
export const isWater = (c: Crossing | undefined) => !!c && !c.fire && (c.base === 'water' || c.base === 'bridgeH' || c.base === 'bridgeV' || c.base === 'dock');

export interface Land {
  W: number;
  H: number;
  at(x: number, y: number): Cell;
  /** the plain ground of this map, used under houses, walls and out past the edge */
  plain: string;
  /** tiles painted with a texture of their own */
  paint?: Record<string, string>;
  /** a dungeon seen as an island: no ground past its walls */
  cut?: boolean;
  height(x: number, z: number): number;
  water: boolean;
  lava: boolean;
}

/** Cells that are drawn as buildings or walls, so the ground under them is the map's own. */
const BUILT = /^(roof|house|window|brick|cave(Top|Face)|tower(Top|Face)|keep|slate|vesper|canvas|ice(Top|Face)|sunken(Top|Face)|slag(Top|Face)|forge(Top|Face)|mirror(Top|Face)|glass(Top|Face)|manor(Top|Face)|crypt(Top|Face)|dusk(Top|Face)|hollow(Top|Face)|dream(Top|Face)|void)/;
export const built = (c: Cell) => BUILT.test(c.base) && !BASE[c.base];

export function makeLand(map: MapDef, cells: Cell[][], filler: { base: string; obj?: string } | null, plain: string): Land {
  const H = cells.length;
  const W = cells[0].length;
  const outside: Cell = { base: filler?.base ?? plain, solid: true, enc: 0 };
  const at = (x: number, y: number): Cell => {
    if (x >= 0 && y >= 0 && x < W && y < H) return cells[y][x];
    // water and roads run on past the edge
    const e = cells[clamp(y, 0, H - 1)][clamp(x, 0, W - 1)];
    if (map.kind === 'world') return e;
    // a drop or a lake that reaches the edge doesn't end there
    if (e.base === 'gap') return { ...e, solid: true, obj: undefined };
    const corner = (x < 0 || x >= W) && (y < 0 || y >= H);
    if (!corner && (e.base === 'water' || (!e.solid && !e.obj))) return { ...e, solid: true, obj: undefined };
    return outside;
  };
  // smooth fields from the tile grid
  const field = (is: (c: Cell) => boolean) => {
    const w = W + PAD * 2 + 2;
    const h = H + PAD * 2 + 2;
    const g = new Float32Array(w * h);
    let any = false;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (is(at(x - PAD - 1, y - PAD - 1))) (g[y * w + x] = 1), (any = true);
    return {
      any,
      f: (x: number, z: number) => {
        const fx = clamp(x + PAD + 0.5, 0, w - 1.001);
        const fz = clamp(z + PAD + 0.5, 0, h - 1.001);
        const x0 = Math.floor(fx);
        const z0 = Math.floor(fz);
        const tx = fx - x0;
        const tz = fz - z0;
        return lerp(lerp(g[z0 * w + x0], g[z0 * w + x0 + 1], tx), lerp(g[(z0 + 1) * w + x0], g[(z0 + 1) * w + x0 + 1], tx), tz);
      },
    };
  };
  const wf = field(isWater);
  const lf = field(isLava);
  const pf = field((c) => PEAKS.has(c.base));
  // how far north until open ground: peaks standing in front of a road stay low
  const room = new Float32Array((W + PAD * 2) * (H + PAD * 2));
  const RW = W + PAD * 2;
  for (let y = 0; y < H + PAD * 2; y++)
    for (let x = 0; x < RW; x++) {
      const c = at(x - PAD, y - PAD);
      room[y * RW + x] = !PEAKS.has(c.base) ? 0 : y === 0 ? 5 : Math.min(5, room[(y - 1) * RW + x] + 1);
    }
  // and a ridge is never much taller than it is wide
  for (let y = 0; y < H + PAD * 2; y++)
    for (let x = 0; x < RW; ) {
      let e = x;
      while (e < RW && room[y * RW + e] > 0) e++;
      for (let i = x; i < e; i++) room[y * RW + i] = Math.min(room[y * RW + i], (e - x) * 0.9);
      x = Math.max(e, x + 1);
    }
  const roomAt = (x: number, z: number) => {
    const s = (a: number, b: number) => room[clamp(b, 0, H + PAD * 2 - 1) * RW + clamp(a, 0, RW - 1)];
    const fx = x + PAD - 0.5;
    const fz = z + PAD - 0.5;
    const x0 = Math.floor(fx);
    const z0 = Math.floor(fz);
    return lerp(lerp(s(x0, z0), s(x0 + 1, z0), fx - x0), lerp(s(x0, z0 + 1), s(x0 + 1, z0 + 1), fx - x0), fz - z0);
  };
  const flat = map.kind !== 'world' && map.kind !== 'town';
  const height = (x: number, z: number) => {
    let y = 0;
    if (!flat) y += (vnoise(x * 0.35, z * 0.35, 5) - 0.5) * 0.12;
    if (wf.any) {
      const f = wf.f(x, z) + (vnoise(x * 1.3, z * 1.3, 9) - 0.5) * 0.28;
      y -= smooth(0.3, 0.8, f) * 0.75;
    }
    if (lf.any) y -= smooth(0.3, 0.8, lf.f(x, z) + (vnoise(x * 1.5, z * 1.5, 9) - 0.5) * (map.kind === 'world' ? 0.9 : 0.25)) * 0.45;
    if (pf.any) {
      const f = pf.f(x, z);
      if (f > 0.05) {
        const ridge = (1 - Math.abs(fbm(x * 0.62, z * 0.62, 2, 21) * 2 - 1)) ** 2.2;
        const fine = fbm(x * 1.6, z * 1.6, 2, 31);
        const top = Math.min(3.4, 0.55 + roomAt(x, z) * 0.62);
        y += smooth(0.25, 1, f) * top * (0.34 + ridge * 0.9 + fine * 0.42);
      }
    }
    if (map.kind === 'town') {
      // hills behind and beside, the land falling away in front
      const n = Math.max(0, -z);
      const s = Math.max(0, z - H);
      const sd = Math.max(0, -x, x - W);
      const hill = smooth(0.5, 8, Math.max(n, sd * 0.8)) * (1.5 + fbm(x * 0.18, z * 0.18, 2, 3) * 1.6);
      const road = wf.any ? smooth(0.6, 0.1, wf.f(x, z)) : 1;
      y += hill * road * (s > 0 ? Math.max(0, 1 - s / 3) : 1) - smooth(0, 9, s) * 1.1;
    }
    return y;
  };
  return { W, H, at, plain, height, water: wf.any, lava: lf.any };
}

export interface Painted {
  key: string;
  names: string[];
  cellTex: Int16Array;
  occG: Float32Array;
  dark: Float32Array;
  ids: Int16Array;
  hgt: Float32Array;
  rgb: Uint8Array<ArrayBuffer>;
  nrm: Uint8Array<ArrayBuffer>;
}
/** The last grounds painted, newest at the end, and any painted ahead of time (warm.ts). On the way back into a map, or
 *  when a gate opens, only the squares that changed are painted again. */
const kept: Painted[] = [];
/** bytes: a town takes about 25 million, a room 12 */
const ROOM = 100e6;
const sizeOf = (p: Painted) => p.rgb.length * 3.5;
export function keepGround(p: Painted) {
  const i = kept.findIndex((q) => q.key === p.key);
  if (i >= 0) kept.splice(i, 1);
  kept.push(p);
  for (let n = kept.reduce((a, q) => a + sizeOf(q), 0); n > ROOM && kept.length > 1; ) n -= sizeOf(kept.shift()!);
}
/** One painted ahead of time. It may push out grounds of maps nobody is near, but none of the `wanted`. */
export function giveGround(p: Painted, wanted: Set<string>) {
  if (hasGround(p.key)) return;
  let n = kept.reduce((a, q) => a + sizeOf(q), sizeOf(p));
  for (let i = 0; i < kept.length && n > ROOM; )
    if (wanted.has(kept[i].key.split(',')[0])) i++;
    else n -= sizeOf(kept.splice(i, 1)[0]);
  if (n <= ROOM) kept.unshift(p);
}
/** Hand over every ground painted so far. */
export const takeGrounds = () => kept.splice(0);
export const hasGround = (key: string) => kept.some((q) => q.key === key);

/** Paint the ground picture and build its mesh. `shade` darkens under things (0..1 per tile, sampled smoothly). */
export function buildGround(land: Land, map: MapDef, occ: (x: number, y: number) => number): THREE.Mesh {
  const big = (land.W + PAD * 2) * (land.H + PAD * 2) > 2600;
  const S = big ? 20 : 32;
  const pw = land.W + PAD * 2;
  const ph = land.H + PAD * 2;
  const tw = pw * S;
  const th = ph * S;
  const key = [map.id, map.kind, map.theme, land.plain, land.water, tw, th, JSON.stringify(land.paint ?? 0)].join();
  const old = kept.find((q) => q.key === key) ?? null;
  const names: string[] = old ? [...old.names] : [];
  const list: Pix[] = names.map((n) => pix(n));
  const idOf = (n: string) => {
    let i = names.indexOf(n);
    if (i < 0) {
      i = names.length;
      names.push(n);
      list.push(pix(n));
    }
    return i;
  };
  const tex = (b: string) => land.paint?.[b] ?? BASE[b] ?? b;
  const plainTex = tex(land.plain);
  const cellTex = new Int16Array(pw * ph);
  const occG = new Float32Array(pw * ph);
  // indoors and underground there is only darkness beyond the walls
  const inside = map.kind !== 'world' && map.kind !== 'town';
  const dark = new Float32Array(pw * ph);
  if (inside)
    for (let y = 0; y < ph; y++)
      for (let x = 0; x < pw; x++) {
        let near = 3;
        for (let j = -2; j <= 2; j++)
          for (let i = -2; i <= 2; i++) {
            const [cx, cy] = [x + i - PAD, y + j - PAD];
            if (cx >= 0 && cy >= 0 && cx < land.W && cy < land.H && !built(land.at(cx, cy))) near = Math.min(near, Math.max(Math.abs(i), Math.abs(j)));
          }
        dark[y * pw + x] = near < 2 ? 0 : 1;
      }
  const roads = map.kind === 'town' && !map.theme;
  for (let y = 0; y < ph; y++)
    for (let x = 0; x < pw; x++) {
      const c = land.at(x - PAD, y - PAD);
      let n = built(c) ? plainTex : isWater(c) ? 'bed' : isLava(c) ? 'lavaRock' : tex(c.base);
      if (n === 'path' && roads) n = 'cobble';
      cellTex[y * pw + x] = idOf(n);
      occG[y * pw + x] = occ(x - PAD, y - PAD);
    }
  const hard = names.map((n) => HARD.has(n));
  const bed = names.indexOf('bed');
  const rock = names.map((n) => n === 'mountain' || n === 'lavaRock' || n === 'ashRock' || n === 'glass');
  const sandId = land.water ? idOf(map.theme === 'snow' || map.theme === 'ice' ? 'snow2' : map.theme === 'moor' ? 'bog' : map.kind === 'cave' && !map.theme && !/^(grotto|cove)/.test(map.id) ? 'mountain' : 'sand') : -1;
  // the squares to paint: everything, or what changed since last time and a margin round it
  let [x0, y0, x1, y1] = [0, 0, tw, th];
  if (old) {
    let [a0, b0, a1, b1] = [pw, ph, -1, -1];
    for (let y = 0; y < ph; y++)
      for (let x = 0; x < pw; x++) {
        const i = y * pw + x;
        if (cellTex[i] === old.cellTex[i] && occG[i] === old.occG[i] && dark[i] === old.dark[i]) continue;
        [a0, b0, a1, b1] = [Math.min(a0, x), Math.min(b0, y), Math.max(a1, x), Math.max(b1, y)];
      }
    // peaks are coloured by their height, which reaches further
    const by = map.kind === 'world' ? 7 : 2;
    [x0, y0, x1, y1] = a1 < 0 ? [0, 0, 0, 0] : [Math.max(0, a0 - by) * S, Math.max(0, b0 - by) * S, Math.min(pw, a1 + by + 1) * S, Math.min(ph, b1 + by + 1) * S];
  }
  const rgb = old?.rgb ?? new Uint8Array(tw * th * 4);
  const hgt = old?.hgt ?? new Float32Array(tw * th);
  const ids = old?.ids ?? new Int16Array(tw * th);
  // warp the tile borders: a coarse wobble plus fine raggedness, looked up from small tables for speed
  const N = 256;
  const wob = new Float32Array(N * N);
  const wob2 = new Float32Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      wob[y * N + x] = (fbm(x / 16, y / 16, 2, 77, 16) - 0.5) * 0.85 + (hash2(x, y, 3) - 0.5) * 0.16;
      wob2[y * N + x] = (fbm(x / 16, y / 16, 2, 99, 16) - 0.5) * 0.85 + (hash2(x, y, 4) - 0.5) * 0.16;
    }
  const k32 = 32 / S;
  const organic = names.map((n) => /^(grass|forest|moor|vale|snow|ash|kiln|sand)/.test(n));
  const tone = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) tone[y * N + x] = clamp((fbm(x / 16, y / 16, 3, 123, 16) - 0.5) * 1.7 + 0.5);
  for (let y = y0; y < y1; y++) {
    const cy = Math.floor(y / S);
    for (let x = x0; x < x1; x++) {
      const cx = Math.floor(x / S);
      let id = cellTex[cy * pw + cx];
      const q = (Math.floor(y * k32) % N) * N + (Math.floor(x * k32) % N);
      if (!hard[id]) {
        const ax = clamp(Math.floor(x / S + wob[q]), 0, pw - 1);
        const ay = clamp(Math.floor(y / S + wob2[q]), 0, ph - 1);
        const b = cellTex[ay * pw + ax];
        if (!hard[b]) id = b;
      }
      ids[y * tw + x] = id;
    }
  }
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const o = y * tw + x;
      let id = ids[o];
      // a beach between grass and water
      if (sandId >= 0 && id !== bed && !hard[id] && id !== sandId && !(rock[id] && map.kind === 'world')) {
        const r = Math.round(S * 0.3);
        if (ids[Math.min(th - 1, y + r) * tw + x] === bed || ids[Math.max(0, y - r) * tw + x] === bed || ids[y * tw + Math.min(tw - 1, x + r)] === bed || ids[y * tw + Math.max(0, x - r)] === bed) id = sandId;
      }
      const p = list[id];
      const tx = Math.floor(x * k32) % p.w;
      const ty = Math.floor(y * k32) % p.h;
      const i = ty * p.w + tx;
      let m = 1;
      // lower ground (paths, sand) sits in shade under the lip of the grass above it
      if (y > 2 && !hard[id]) {
        const up = ids[(y - 2) * tw + x];
        const dn = ids[Math.min(th - 1, y + 1) * tw + x];
        if (up !== ids[o] && names[up]?.startsWith('grass')) m = 0.66;
        else if (dn !== ids[o] && names[ids[o]]?.startsWith('grass')) m = 0.84;
      }
      // soft shade beside walls, trees and houses
      const gx = clamp(x / S - 0.5, 0, pw - 1.001);
      const gy = clamp(y / S - 0.5, 0, ph - 1.001);
      const gx0 = Math.floor(gx);
      const gy0 = Math.floor(gy);
      const fx = gx - gx0;
      const fy = gy - gy0;
      const a = occG[gy0 * pw + gx0] * (1 - fx) * (1 - fy) + occG[gy0 * pw + gx0 + 1] * fx * (1 - fy) + occG[(gy0 + 1) * pw + gx0] * (1 - fx) * fy + occG[(gy0 + 1) * pw + gx0 + 1] * fx * fy;
      m *= 1 - a * 0.5;
      if (inside) {
        const d = dark[gy0 * pw + gx0] * (1 - fx) * (1 - fy) + dark[gy0 * pw + gx0 + 1] * fx * (1 - fy) + dark[(gy0 + 1) * pw + gx0] * (1 - fx) * fy + dark[(gy0 + 1) * pw + gx0 + 1] * fx * fy;
        m *= Math.max(0, 1 - d * 1.2);
      }
      // meadows drift between cool and sunburnt
      let warm = 0;
      if (organic[id]) {
        const n = tone[(Math.floor(y * k32) >> 3) % 256 * 256 + ((Math.floor(x * k32) >> 3) % 256)];
        m *= 0.9 + n * 0.24;
        warm = (n - 0.5) * 0.34;
      }
      rgb[o * 4] = Math.min(255, p.rgb[i * 3] * m * (1 + warm));
      rgb[o * 4 + 1] = Math.min(255, p.rgb[i * 3 + 1] * m);
      rgb[o * 4 + 2] = Math.min(255, p.rgb[i * 3 + 2] * m * (1 - warm * 0.6));
      rgb[o * 4 + 3] = 255;
      hgt[o] = p.height[i] * p.bump * 1.5 + (names[id].startsWith('grass') ? 0.5 : 0);
    }
  }
  // snow and bare rock by height on peaks
  if (rock.some(Boolean) && map.kind === 'world') {
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const o = y * tw + x;
        if (names[ids[o]] !== 'mountain') continue;
        const wx = x / S - PAD;
        const wz = y / S - PAD;
        if ((x & 1) === 0 && (y & 1) === 0) {
          const h = land.height(wx, wz) + (hash2(x, y, 6) - 0.5) * 0.3 + (vnoise(wx * 1.7, wz * 1.7, 61) - 0.5) * 1.1;
          const c = h > 2.75 ? 1 : h < 0.7 ? 2 : 0;
          if (c)
            for (let j = 0; j < 2; j++)
              for (let i = 0; i < 2; i++) {
                const q = Math.min(th - 1, y + j) * tw + Math.min(tw - 1, x + i);
                const v = c === 1 ? [226, 236, 248] : [92, 116, 56];
                const t = c === 1 ? 0.85 : 0.5;
                for (let k = 0; k < 3; k++) rgb[q * 4 + k] = lerp(rgb[q * 4 + k], v[k], t);
              }
        }
      }
  }
  const step = map.kind === 'world' ? 0.4 : 0.5;
  const nx = Math.round(pw / step);
  const nz = Math.round(ph / step);
  const g: THREE.BufferGeometry = new THREE.PlaneGeometry(pw, ph, nx, nz).rotateX(-Math.PI / 2).translate(land.W / 2, 0, land.H / 2);
  const pos = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, land.height(pos.getX(i), pos.getZ(i)));
    uv.setY(i, 1 - uv.getY(i));
  }
  g.computeVertexNormals();
  if (inside && land.cut) {
    // nothing past the walls: what lies beyond is not ground
    const ix = g.getIndex()!;
    const keep: number[] = [];
    for (let i = 0; i < ix.count; i += 3) {
      const [a, b, c] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)];
      const cx = Math.floor((pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3 + PAD);
      const cy = Math.floor((pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3 + PAD);
      if (dark[clamp(cy, 0, ph - 1) * pw + clamp(cx, 0, pw - 1)] < 1) keep.push(a, b, c);
    }
    g.setIndex(keep);
  }
  const nrm = normals(hgt, tw, th, 1, false, old ? { out: old.nrm, x0, y0, x1, y1 } : undefined);
  keepGround({ key, names, cellTex, occG, dark, ids, hgt, rgb, nrm });
  const m = new THREE.MeshLambertMaterial({ map: dataTex(rgb, tw, th, true, false), normalMap: dataTex(nrm, tw, th, false, false) });
  patch(m);
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  return mesh;
}

/** Water (or lava) over the dips: depth-tinted, with drifting ripples in pixel steps, glints and foam at the shore. */
export function buildWater(land: Land, map: MapDef, kind: 'water' | 'lava', sky: number): THREE.Mesh {
  const step = map.kind === 'world' ? 0.5 : 0.25;
  const y = kind === 'lava' ? -0.2 : -0.2;
  const pos: number[] = [];
  const dep: number[] = [];
  const idx: number[] = [];
  const x0 = -PAD;
  const z0 = -PAD;
  const nx = Math.round((land.W + PAD * 2) / step);
  const nz = Math.round((land.H + PAD * 2) / step);
  const grid = new Int32Array((nx + 1) * (nz + 1)).fill(-1);
  const depth = (i: number, j: number) => y - land.height(x0 + i * step, z0 + j * step);
  const D = new Float32Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) D[j * (nx + 1) + i] = depth(i, j);
  const vert = (i: number, j: number) => {
    const k = j * (nx + 1) + i;
    if (grid[k] < 0) {
      grid[k] = pos.length / 3;
      pos.push(x0 + i * step, y, z0 + j * step);
      dep.push(D[k]);
    }
    return grid[k];
  };
  const near = (i: number, j: number) => {
    // only where this map has the right liquid nearby
    const cx = Math.floor(x0 + (i + 0.5) * step);
    const cz = Math.floor(z0 + (j + 0.5) * step);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (kind === 'lava' ? isLava(land.at(cx + a, cz + b)) : isWater(land.at(cx + a, cz + b))) return true;
    return false;
  };
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * (nx + 1) + i;
      if (Math.max(D[k], D[k + 1], D[k + nx + 1], D[k + nx + 2]) < 0 || !near(i, j)) continue;
      const [a, b, c, d] = [vert(i, j), vert(i + 1, j), vert(i + 1, j + 1), vert(i, j + 1)];
      idx.push(a, d, b, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aDepth', new THREE.Float32BufferAttribute(dep, 1));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setIndex(idx);
  if (kind === 'lava') {
    const m = new THREE.ShaderMaterial({
      fog: true,
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: U.uTime },
      vertexShader: `varying vec3 vP; varying float vD; attribute float aDepth; #include <fog_pars_vertex>
        void main(){ vP = position; vD = aDepth; vec4 mvPosition = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mvPosition; #include <fog_vertex>
        }`.replace(/ (#include)/g, '\n$1').replace(/> /g, '>\n'),
      fragmentShader: `varying vec3 vP; varying float vD; uniform float uTime;
#include <fog_pars_fragment>
        float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec2 p = floor(vP.xz*16.0)/16.0; float a = n(p*1.4+vec2(uTime*0.08,uTime*0.05)); float b = n(p*3.1-vec2(uTime*0.12,0.0)+a*2.0);
          float v = a*0.6+b*0.5; vec3 c = mix(vec3(0.10,0.01,0.0), vec3(0.85,0.10,0.01), smoothstep(0.36,0.58,v)); c = mix(c, vec3(1.25,0.36,0.04), smoothstep(0.62,0.82,v));
          c = mix(c*0.45, c, smoothstep(0.02,0.10,vD)); c += vec3(0.9,0.22,0.03)*smoothstep(0.05,0.0,abs(vD-0.05)-n(p*4.0)*0.03); gl_FragColor = vec4(c,1.0);
#include <fog_fragment>
        }`,
    });
    return new THREE.Mesh(g, m);
  }
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, roughness: 0.22, metalness: 0 });
  const skyC = new THREE.Color(sky);
  // no open sky to shine in it underground
  const dim = map.kind === 'world' || map.kind === 'town' ? 1 : 0.5;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uSky: { value: skyC }, uDim: { value: dim } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aDepth; varying float vD; varying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = aDepth; vP = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vD; varying vec3 vP; uniform float uTime; uniform vec3 uSky; uniform float uDim; uniform float uNightX;
        ${NIGHT_AT}
        float wh(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
        float wn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y); }
        float wave(vec2 p){ return wn(p*1.1+vec2(uTime*0.22,uTime*0.1))*0.6 + wn(p*2.7-vec2(uTime*0.3,-uTime*0.16))*0.4; }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 wp = floor(vP.xz*32.0)/32.0;
        float w0 = wave(wp);
        float deep = smoothstep(0.0, 0.42, vD);
        vec3 wc = mix(vec3(0.22,0.55,0.52), vec3(0.035,0.17,0.30), deep);
        wc = mix(wc, uSky*0.55, 0.22 + 0.25*smoothstep(0.45,0.7,w0));
        float foam = smoothstep(0.10 + 0.05*sin(uTime*1.3 + wp.x*1.5 + wp.y), 0.02, vD + (w0-0.5)*0.12);
        float line = smoothstep(0.02,0.0,abs(vD - 0.17 - 0.03*sin(uTime*1.1+wp.x*2.0) + (w0-0.5)*0.16));
        wc = mix(wc, vec3(0.92,0.98,1.0), max(foam*0.85, line*0.4));
        diffuseColor.rgb = wc * uDim;
        diffuseColor.a = mix(0.45, 0.93, deep) + foam*0.4;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `float e = 0.06; float wx1 = wave(wp+vec2(e,0.0)); float wz1 = wave(wp+vec2(0.0,e));
        vec3 wN = normalize(vec3((w0-wx1)*2.4, 1.0, (w0-wz1)*2.4));
        normal = normalize((viewMatrix*vec4(wN,0.0)).xyz);`,
      )
      .replace(
        '#include <opaque_fragment>',
        `float gl = smoothstep(0.80,0.86, wn(wp*9.0+vec2(uTime*0.7,uTime*0.4))) * smoothstep(0.55,0.7,w0);
        outgoingLight += vec3(1.0,0.93,0.8)*gl*0.9*(0.3+0.7*dot(reflectedLight.directDiffuse, vec3(0.6)));
        if (uNightX < 1e5) outgoingLight *= mix(vec3(1.0), vec3(0.16, 0.24, 0.48), nightAt(vP));
        #include <opaque_fragment>`,
      );
  };
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  mesh.renderOrder = 2;
  return mesh;
}
