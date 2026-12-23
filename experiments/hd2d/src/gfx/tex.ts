/**
 * Pixel textures painted in code, 32 texels to a map tile. Each has a colour and a height; the height becomes a
 * normal map, so lamps and the low sun pick out every cobble and shingle.
 */
import * as THREE from 'three';
import { buildTileset, T as TILE, TILE_COLS, type Tileset } from '../../core/art/tiles';
import { clamp, fbm, hash2, rng, vnoise, worley } from './noise';

export const TPU = 32;

export interface Pix {
  w: number;
  h: number;
  rgb: Uint8Array;
  /** 0..1 */
  height: Float32Array;
  /** 0 or 255; missing = opaque */
  alpha?: Uint8Array;
  /** how strongly the height shows */
  bump: number;
}

type RGB = number;
type Ramp = RGB[];

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** A colour from a ramp (dark to light) with a little ordered dithering between the steps. */
function pick(r: Ramp, v: number, x: number, y: number, dither = 0.55): RGB {
  const f = clamp(v) * (r.length - 1);
  const i = Math.floor(f);
  const t = f - i;
  const b = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
  return r[Math.min(r.length - 1, i + (t > 0.5 + (b - 0.5) * dither ? 1 : 0))];
}

function paint(w: number, h: number, bump: number, f: (x: number, y: number) => [RGB, number, number?]): Pix {
  const p: Pix = { w, h, rgb: new Uint8Array(w * h * 3), height: new Float32Array(w * h), bump };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [c, hh, a] = f(x, y);
      const i = y * w + x;
      p.rgb[i * 3] = c >> 16;
      p.rgb[i * 3 + 1] = (c >> 8) & 255;
      p.rgb[i * 3 + 2] = c & 255;
      p.height[i] = hh;
      if (a !== undefined) {
        p.alpha ??= new Uint8Array(w * h).fill(255);
        p.alpha[i] = a;
      }
    }
  return p;
}

const set = (p: Pix, x: number, y: number, c: RGB, h?: number, a?: number) => {
  x = ((x % p.w) + p.w) % p.w;
  y = ((y % p.h) + p.h) % p.h;
  const i = y * p.w + x;
  p.rgb[i * 3] = c >> 16;
  p.rgb[i * 3 + 1] = (c >> 8) & 255;
  p.rgb[i * 3 + 2] = c & 255;
  if (h !== undefined) p.height[i] = h;
  if (a !== undefined && p.alpha) p.alpha[i] = a;
};

// ------------------------------------------------------------------ grounds (256 px = 8 tiles, seamless)

const G = 256;

function grassy(ramp: Ramp, blades: Ramp, seed: number, n = 5200, patch = 0.5): Pix {
  const p = paint(G, G, 0.7, (x, y) => {
    const v = fbm(x / 32, y / 32, 4, seed, 8) * patch + fbm(x / 8, y / 8, 2, seed + 5, 32) * (1 - patch);
    return [pick(ramp, (v - 0.25) * 1.9, x, y), 0.3 + v * 0.3];
  });
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * G);
    const y = Math.floor(r() * G);
    const l = 2 + Math.floor(r() * 3);
    const c = blades[Math.floor(r() * blades.length)];
    const lean = r() < 0.5 ? 0 : r() < 0.5 ? 1 : -1;
    for (let k = 0; k < l; k++) set(p, x + (k === l - 1 ? lean : 0), y - k, c, 0.45 + (k / l) * 0.5);
  }
  return p;
}

function dirt(ramp: Ramp, stones: Ramp, seed: number, stoneAmt = 0.16): Pix {
  return paint(G, G, 0.9, (x, y) => {
    const v = fbm(x / 32, y / 32, 5, seed, 8);
    const g = hash2(x, y, seed) * 0.16;
    const [d, d2, id] = worley(x / 9.14, y / 9.14, 28, seed + 3);
    if (id < stoneAmt && d < 0.34 && d2 - d > 0.1) {
      const lit = 0.75 - (d / 0.34) * 0.5 - ((y / 9.14) % 1) * 0.1;
      return [pick(stones, lit + id, x, y), 0.8 - d];
    }
    return [pick(ramp, (v - 0.28) * 1.8 + g, x, y), 0.25 + v * 0.35 + g];
  });
}

function cobble(ramp: Ramp, grout: Ramp, seed: number, cells = 24, squash = 1.25): Pix {
  return paint(G, G, 1.6, (x, y) => {
    const s = G / cells;
    const cy = Math.round(cells * squash);
    const [d, d2, id] = worley2(x / s, (y / G) * cy, cells, cy, seed);
    const e = d2 - d;
    const n = fbm(x / 16, y / 16, 3, seed + 2, 16);
    if (e < 0.13) return [pick(grout, n, x, y), 0.05 + n * 0.12];
    const dome = clamp((e - 0.13) * 2.4);
    return [pick(ramp, id * 0.55 + dome * 0.22 + n * 0.4 - 0.12, x, y), 0.35 + dome * 0.5 + n * 0.12];
  });
}

/** Worley with different periods across and down. */
function worley2(x: number, y: number, px: number, py: number, seed: number): [number, number, number] {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  let d1 = 9;
  let d2 = 9;
  let id = 0;
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const wx = (((x0 + i) % px) + px) % px;
      const wy = (((y0 + j) % py) + py) % py;
      const d = Math.hypot(x0 + i + 0.5 + (hash2(wx, wy, seed) - 0.5) * 0.7 - x, y0 + j + 0.5 + (hash2(wx, wy, seed + 7) - 0.5) * 0.7 - y);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        id = hash2(wx, wy, seed + 13);
      } else if (d < d2) d2 = d;
    }
  return [d1, d2, id];
}

function rocky(ramp: Ramp, seed: number, bump = 2.2, cells = 10): Pix {
  return paint(G, G, bump, (x, y) => {
    const wx = x + (fbm(x / 32, y / 32, 2, seed + 40, 8) - 0.5) * 24;
    const wy = y + (fbm(x / 32, y / 32, 2, seed + 50, 8) - 0.5) * 24;
    const [d, d2, id] = worley((wx / G) * cells, (wy / G) * cells, cells, seed);
    const n = fbm(x / 16, y / 16, 4, seed + 1, 16);
    const crack = clamp((d2 - d) * 9);
    const v = id * 0.35 + n * 0.75 - 0.1;
    return [pick(ramp, v * (0.35 + 0.65 * crack), x, y), (0.25 + id * 0.35 + n * 0.45) * (0.4 + 0.6 * crack)];
  });
}

function sandy(ramp: Ramp, seed: number, ripple = 0.25): Pix {
  return paint(G, G, 0.7, (x, y) => {
    const w = fbm(x / 32, y / 32, 3, seed, 8);
    const rip = Math.sin((y / G) * Math.PI * 2 * 20 + w * 14) * 0.5 + 0.5;
    const v = w * 0.7 + rip * ripple + hash2(x, y, seed) * 0.12;
    return [pick(ramp, v, x, y), v];
  });
}

function planks(ramp: Ramp, seed: number, wide = 16, len = 128): Pix {
  return paint(G, G, 1.1, (x, y) => {
    const row = Math.floor(y / wide);
    const off = Math.floor(hash2(row, 0, seed) * len);
    const px = (x + off) % G;
    const col = Math.floor(px / len);
    const id = hash2(row, col, seed + 1);
    const ly = y % wide;
    const lx = px % len;
    if (ly === 0 || lx === 0) return [ramp[0], 0.05];
    const grain = fbm(x / 32, y / 2, 3, seed + row * 3 + col, 8);
    const nail = (lx === 4 || lx === len - 4) && (ly === 4 || ly === wide - 4);
    if (nail) return [ramp[0], 0.2];
    return [pick(ramp, 0.2 + id * 0.35 + grain * 0.5 + (ly === 1 ? 0.18 : 0), x, y), 0.6 + grain * 0.25];
  });
}

function blocks(ramp: Ramp, seed: number, bw: number, bh: number, bump = 1.6, mortar = 0.05): Pix {
  return paint(G, G, bump, (x, y) => {
    const row = Math.floor(y / bh);
    const px = (x + (row & 1 ? bw / 2 : 0)) % G;
    const col = Math.floor(px / bw);
    const lx = px % bw;
    const ly = y % bh;
    const n = fbm(x / 16, y / 16, 4, seed, 16);
    const e = Math.min(lx, ly, bw - 1 - lx, bh - 1 - ly) + n * 1.2 - 0.4;
    if (e < 1) return [ramp[0], mortar + n * 0.1];
    const id = hash2(col, row, seed + 3);
    const bev = e < 2.2 ? (ly < bh / 2 ? 0.22 : -0.18) : 0;
    return [pick(ramp, 0.18 + id * 0.3 + n * 0.5 + bev, x, y), 0.5 + id * 0.15 + n * 0.2 + (e < 2.2 ? -0.15 : 0)];
  });
}

function shingles(ramp: Ramp, seed: number): Pix {
  const sw = 16;
  const sh = 16;
  return paint(G, G, 1.8, (x, y) => {
    const row = Math.floor(y / sh);
    const px = (x + (row & 1 ? sw / 2 : 0)) % G;
    const col = Math.floor(px / sw);
    const lx = px % sw;
    const ly = y % sh;
    const id = hash2(col, row, seed);
    const n = fbm(x / 8, y / 8, 2, seed + 2, 32);
    // rounded lower edge
    const cx = Math.abs(lx - sw / 2 + 0.5) / (sw / 2);
    const edge = sh - 1 - cx * cx * 5;
    if (ly > edge || lx === 0) return [ramp[0], 0.05];
    const v = 0.22 + id * 0.35 + n * 0.25 + (ly / sh) * 0.28 + (ly > edge - 1.5 ? 0.16 : 0) - (ly < 3 ? 0.3 : 0);
    return [pick(ramp, v, x, y), 0.2 + (ly / sh) * 0.7];
  });
}

const thatch = (ramp: Ramp, seed: number) =>
  paint(G, G, 1.2, (x, y) => {
    const n = fbm(x / 2, y / 32, 3, seed, 128);
    const row = (y + Math.floor(vnoise(x / 8, 0, seed, 32) * 10)) % 32;
    return [pick(ramp, n * 0.9 + (row / 32) * 0.35 - (row < 3 ? 0.35 : 0), x, y), n * 0.5 + row / 64];
  });

const plaster = (ramp: Ramp, seed: number) =>
  paint(G, G, 0.5, (x, y) => {
    const n = fbm(x / 32, y / 32, 5, seed, 8);
    return [pick(ramp, 0.35 + (n - 0.5) * 1.3 + hash2(x, y, seed) * 0.08, x, y), n];
  });

const grain = (ramp: Ramp, seed: number, along: 'x' | 'y' = 'y') =>
  paint(64, 64, 0.9, (x, y) => {
    const [a, b] = along === 'y' ? [x, y] : [y, x];
    const n = fbm(a / 4, b / 32, 3, seed, along === 'y' ? 16 : 16);
    return [pick(ramp, n * 1.1 - 0.05, x, y), n];
  });

const bark = (ramp: Ramp, seed: number) =>
  paint(64, 64, 2, (x, y) => {
    const n = fbm(x / 4, y / 16, 3, seed, 16);
    const c = Math.abs(((n * 6) % 1) - 0.5) * 2;
    return [pick(ramp, c * 0.6 + n * 0.4, x, y), c];
  });

const carpet = (main: Ramp, trim: Ramp, seed: number) =>
  paint(G, G, 0.4, (x, y) => {
    const gx = x % 32;
    const gy = y % 32;
    const d = Math.abs(gx - 16) + Math.abs(gy - 16);
    const w = ((x ^ y) & 1) * 0.12 + hash2(x, y, seed) * 0.1;
    if (d === 12 || d === 11 || d < 2) return [pick(trim, 0.5 + w, x, y), 0.6];
    return [pick(main, 0.35 + w + (d < 11 ? 0.18 : 0), x, y), 0.5];
  });

/** Black rock with old bone standing out of it, a column every half tile. */
const ribbed = (rock: Ramp, bone: Ramp, seed: number) =>
  paint(G, G, 3, (x, y) => {
    const n = fbm(x / 16, y / 16, 4, seed, 8);
    const at = (((x + Math.sin((y / G) * Math.PI * 2) * 5) % 64) + 64) % 64;
    const d = Math.abs(at - 32) / (12 + (n - 0.5) * 9);
    if (d > 1) return [pick(rock, n * 1.1 - 0.05 - (d < 1.25 ? 0.3 : 0), x, y), n * 0.4];
    const round = Math.sqrt(1 - d * d);
    return [pick(bone, round * 0.55 + (at < 32 ? 0.2 : 0) + (fbm(x / 4, y / 32, 3, seed + 3, 32) - 0.5) * 0.7, x, y), 0.45 + round * 0.5];
  });

/** Banks of cloud, lit from above. */
const clouds = (ramp: Ramp, seed: number) =>
  paint(G, G, 0.9, (x, y) => {
    const n = fbm(x / 32, y / 16, 5, seed, 8);
    const above = fbm(x / 32, (y + G - 5) / 16, 5, seed, 8);
    return [pick(ramp, 0.42 + (n - above) * 3.4 + (n - 0.5) * 0.9, x, y), n];
  });

/** A night sky to walk on. */
const stars = (ramp: Ramp, seed: number) =>
  paint(G, G, 0.2, (x, y) => {
    const n = fbm(x / 32, y / 32, 4, seed, 8);
    let c = pick(ramp, n * 1.2 - 0.1, x, y);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        const sx = i * 32 + 4 + Math.floor(hash2(i, j, seed) * 24);
        const sy = j * 32 + 4 + Math.floor(hash2(i, j, seed + 1) * 24);
        const [dx, dy] = [Math.abs(x - sx), Math.abs(y - sy)];
        const big = hash2(i, j, seed + 2) < 0.35 ? 3 : 1;
        if (dx + dy === 0) c = 0xfffbe8;
        else if ((dx === 0 || dy === 0) && dx + dy <= big) c = big === 3 ? 0xffe8b0 : 0x8890d8;
      }
    return [c, 0.5];
  });

// ------------------------------------------------------------------ cut-outs (leaves, tufts, flowers)

/** A cluster of leaves on a transparent square. */
export function leafCluster(size: number, ramp: Ramp, seed: number, n = 70, lw = 5, lh = 3): Pix {
  const p = paint(size, size, 1, () => [ramp[1], 0, 0]);
  const r = rng(seed);
  const c = size / 2;
  const leaves: [number, number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * (c - 4);
    leaves.push([c + Math.cos(a) * d, c + Math.sin(a) * d * 0.92, r(), r() * Math.PI]);
  }
  // darker leaves low and first, lighter ones on top, up-left
  leaves.sort((a, b) => b[1] + b[0] * 0.4 - (a[1] + a[0] * 0.4));
  for (const [x, y, t, ang] of leaves) {
    const lit = clamp(0.62 - (y - c) / size - ((x - c) / size) * 0.35 + (t - 0.5) * 0.5);
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    for (let j = -lw; j <= lw; j++)
      for (let i = -lw; i <= lw; i++) {
        const u = (i * ca + j * sa) / lw;
        const v = (-i * sa + j * ca) / lh;
        if (u * u + v * v > 1) continue;
        const px = Math.round(x + i);
        const py = Math.round(y + j);
        if (px < 0 || py < 0 || px >= size || py >= size) continue;
        const edge = u * u + v * v > 0.62;
        const f = clamp(lit + (edge ? -0.22 : 0) + (v < -0.2 ? 0.1 : 0));
        set(p, px, py, ramp[Math.round(f * (ramp.length - 1))], 0.5 + lit * 0.5, 255);
      }
  }
  return p;
}

/** Strip of `n` grass tufts / flowers side by side, each `s` px square. */
export function tufts(s: number, n: number, ramp: Ramp, seed: number, flowers?: RGB[][]): Pix {
  const p = paint(s * n, s, 1, () => [ramp[0], 0.5, 0]);
  const r = rng(seed);
  for (let k = 0; k < n; k++) {
    const blades = 7 + Math.floor(r() * 5);
    for (let b = 0; b < blades; b++) {
      const x0 = s * k + s / 2 + (r() - 0.5) * s * 0.5;
      const top = s * (0.35 + r() * 0.5);
      const lean = (r() - 0.5) * s * 0.55;
      const shade = r();
      for (let y = 0; y < top; y++) {
        const t = y / top;
        const x = Math.round(x0 + lean * t * t);
        if (x < s * k || x >= s * (k + 1)) continue;
        const c = ramp[Math.min(ramp.length - 1, Math.floor((t * 0.75 + shade * 0.3) * ramp.length))];
        set(p, x, s - 1 - y, c, 0.5, 255);
        if (t < 0.45 && x + 1 < s * (k + 1)) set(p, x + 1, s - 1 - y, ramp[Math.floor(t * ramp.length * 0.7)], 0.5, 255);
      }
    }
    if (flowers) {
      const pal = flowers[k % flowers.length];
      for (let f = 0; f < 3; f++) {
        const x = Math.round(s * k + s * (0.25 + 0.25 * f) + (r() - 0.5) * 4);
        const y = Math.round(s * (0.2 + r() * 0.35));
        for (let yy = y; yy < s; yy++) if (p.alpha![yy * p.w + x] === 0) set(p, x, yy, ramp[1], 0.5, 255);
        for (const [dx, dy, c] of [[0, -1, 1], [-1, 0, 1], [1, 0, 0], [0, 1, 0], [-1, -1, 1], [1, -1, 1], [1, 1, 0], [-1, 1, 0], [0, 0, 2], [0, -2, 1], [-2, 0, 0], [2, 0, 0]] as const) set(p, x + dx, y + dy, pal[c], 0.7, 255);
      }
    }
  }
  return p;
}

// ------------------------------------------------------------------ the library

const GREEN: Ramp = [0x2c4a22, 0x3a5e28, 0x4a7430, 0x5c8838, 0x739c42, 0x8cb04e];
const DIRT: Ramp = [0x5a4030, 0x6e5038, 0x826244, 0x967452, 0xa98762, 0xbb9a74];
const STONES: Ramp = [0x5a5650, 0x747068, 0x8e8a7e, 0xa8a496, 0xc0bcac];
const ROCK: Ramp = [0x1e1a22, 0x2e2830, 0x3e3640, 0x50464e, 0x645a5e, 0x7c7070];
const WOOD: Ramp = [0x2e1c14, 0x4a2e1e, 0x64402a, 0x7e5436, 0x966a44, 0xac8054];

const MAKE: Record<string, () => Pix> = {
  grass: () => grassy(GREEN, [0x3a5e28, 0x5c8838, 0x739c42, 0x8cb04e, 0x9cc058], 11),
  grass2: () => grassy([0x26421f, 0x325424, 0x40682a, 0x507c30, 0x64903a, 0x7aa444], [0x325424, 0x507c30, 0x7aa444, 0x86b04c], 23, 7000),
  forest: () => grassy([0x22341c, 0x2e4422, 0x3a5428, 0x48642e, 0x5a7436, 0x6a5a30], [0x2e4422, 0x5a7436, 0x7a6a38, 0x8a5a30], 31, 5200),
  path: () => dirt(DIRT, STONES, 41),
  cobble: () => cobble([0x6a6058, 0x807468, 0x968878, 0xac9e8a, 0xc2b49e, 0xd4c8b2], [0x4a4034, 0x5c5040, 0x5a6438], 43),
  sand: () => sandy([0xb09868, 0xc4ac78, 0xd6c08a, 0xe4d09c, 0xf0e0b0], 51),
  bed: () => dirt([0x3c4c44, 0x4a5c50, 0x5a6c5c, 0x6c7c68, 0x808c74, 0x949c80], STONES, 53, 0.3),
  cave: () => rocky([0x2e2830, 0x3e363e, 0x50464c, 0x64585a, 0x786a68, 0x8c7e78], 61, 1.3, 9),
  caveFace: () => rocky(ROCK, 67, 3, 7),
  mountain: () => rocky([0x3a3436, 0x504846, 0x685e58, 0x82766c, 0x9c9082, 0xb8ac9a], 71, 3, 7),
  wood: () => planks(WOOD, 81),
  stone: () => blocks([0x4a4a48, 0x64645e, 0x7a7a70, 0x909084, 0xa6a698, 0xbcbcac], 83, 64, 64, 1.1),
  stoneDark: () => blocks([0x1c1828, 0x2a2438, 0x383048, 0x483e58, 0x5a4e6a, 0x6e607e], 84, 64, 64, 1.2),
  brick: () => blocks([0x4a4440, 0x6a625a, 0x80766a, 0x968a7a, 0xaca08c, 0xc0b49e], 85, 32, 16),
  towerFace: () => blocks([0x3e4048, 0x585c66, 0x6e727c, 0x868a92, 0x9ea2a8, 0xb6babc], 86, 64, 32),
  keepFace: () => blocks([0x14101e, 0x241c32, 0x322844, 0x423656, 0x54466a, 0x685880], 87, 64, 32),
  base: () => blocks([0x3c3832, 0x5a544a, 0x746c5e, 0x8c8270, 0xa49884, 0xb8ae98], 88, 24, 16, 2),
  plaster: () => plaster([0xb8a88a, 0xc8b898, 0xd8caaa, 0xe4d8ba, 0xeee4ca], 91),
  innerWall: () => plaster([0x9a7a54, 0xaa8860, 0xba986c, 0xc8a87a, 0xd4b688], 92),
  timber: () => grain([0x2a1810, 0x3e2618, 0x523420, 0x68442a, 0x7c5636], 93),
  timberH: () => grain([0x2a1810, 0x3e2618, 0x523420, 0x68442a, 0x7c5636], 94, 'x'),
  lumber: () => grain([0x5a3a22, 0x74502e, 0x8c643a, 0xa47a48, 0xb88e5a], 95),
  lumberH: () => grain([0x5a3a22, 0x74502e, 0x8c643a, 0xa47a48, 0xb88e5a], 96, 'x'),
  bark: () => bark([0x2a1c18, 0x3e2c22, 0x54402e, 0x6a543c, 0x826a4c], 97),
  barkPale: () => bark([0x6a6460, 0x8a847c, 0xa8a298, 0xc4beb2, 0xdcd8cc], 98),
  roofRed: () => shingles([0x4a1a1a, 0x6e2a24, 0x8e3a2c, 0xaa4c36, 0xc26444, 0xd68058], 101),
  roofBlue: () => shingles([0x1a2440, 0x283a60, 0x36507e, 0x48689a, 0x6084b2, 0x80a2c8], 102),
  roofSlate: () => shingles([0x22222c, 0x343642, 0x484a58, 0x5c606e, 0x747a86, 0x9096a0], 103),
  roofGreen: () => shingles([0x1a3430, 0x284a42, 0x386256, 0x4a7a6a, 0x629480, 0x80ae98], 104),
  thatch: () => thatch([0x5a4020, 0x7a5a2c, 0x9a783c, 0xb8944e, 0xd2b064, 0xe4c880], 105),
  carpet: () => carpet([0x5e1a24, 0x7a2430, 0x96303c, 0xae404a], [0xa88030, 0xd0a848, 0xecc868], 106),
  metal: () => plaster([0x3a3e48, 0x525864, 0x6c7480, 0x8a929e, 0xb0b8c0], 107),
  gold: () => plaster([0x7a5420, 0xa0742c, 0xc4963c, 0xe0b854, 0xf6dc84], 108),
  lumberFloor: () => planks([0x4a3220, 0x6a4a2e, 0x84603c, 0x9e764a, 0xb48c5a], 111, 12, 96),
  clay: () => plaster([0x5e3422, 0x7c4830, 0x985e40, 0xb27650, 0xca9066], 109),
  cloth: () => plaster([0xa03030, 0xb84040, 0xcc5450, 0xdc6c62], 110),
  leather: () => plaster([0x3a2418, 0x55361f, 0x6e4828, 0x875c34, 0x9c7042], 114),
  panes: () => paint(64, 64, 1.4, (x, y) => {
    const [u, v] = [x % 32, y % 32];
    if (u < 3 || v < 3) return [u === 0 || v === 0 ? 0x2c3a34 : 0x50645a, 1];
    const d = (u * 2 + v + (x >> 5) * 9) % 40;
    return [d < 5 ? 0xd8f4ec : d < 9 ? 0xa8d4d0 : v > 20 ? 0x6a9c98 : 0x7eb0ac, 0.3];
  }),
  linen: () => plaster([0xb8b0a0, 0xd0c8b8, 0xe4decf, 0xf4f0e4], 112),
  blue: () => plaster([0x28406e, 0x34548a, 0x446aa4, 0x5a84bc], 113),
  books: () => paint(128, 64, 1.2, (x, y) => {
    const shelf = y % 32;
    if (shelf < 3) return [0x4a2e1e, 0.9];
    const b = Math.floor((x + Math.floor(y / 32) * 5) / 5);
    const h = 8 + hash2(b, Math.floor(y / 32), 4) * 9;
    if (shelf < 31 - h) return [0x1a100c, 0];
    const pal = [0x8a3030, 0x30508a, 0x3a6a3a, 0x9a7a30, 0x6a3a6a, 0xa09080, 0x2a5a5a];
    const c = pal[Math.floor(hash2(b, Math.floor(y / 32), 9) * pal.length)];
    const e = (x + Math.floor(y / 32) * 5) % 5;
    return [e === 0 ? 0x1a100c : e === 1 ? c + 0x101010 : c, e === 0 ? 0.2 : 0.7];
  }),
  // themes of the later chapters
  snow: () => sandy([0xa8bcd8, 0xc0d0e6, 0xd6e2f0, 0xe8f0f8, 0xf8fcff], 121, 0.12),
  snow2: () => sandy([0x98b0d0, 0xb2c6e0, 0xc8d8ec, 0xdce8f4, 0xf0f6fc], 122, 0.3),
  ice: () => rocky([0x4a7aa0, 0x6a9cc0, 0x8abcd8, 0xa8d4e8, 0xc4e6f4, 0xe0f6fc], 123, 0.8, 6),
  iceFace: () => rocky([0x2e5a88, 0x4a7eaa, 0x6aa0c6, 0x8cc0dc, 0xb0dcee, 0xd8f2fa], 124, 2.6, 6),
  ash: () => dirt([0x3a3030, 0x4a3e3c, 0x5a4c48, 0x6c5c56, 0x7e6c64, 0x907e74], [0x2a2426, 0x3e3436, 0x544848, 0x6a5c5a], 125, 0.22),
  moor: () => grassy([0x3a3a2c, 0x4a4a34, 0x5a583c, 0x6a6646, 0x7c7650, 0x8e865c], [0x4a4a34, 0x7c7650, 0x8a6a7a, 0x9c9464], 126, 5200),
  moor2: () => grassy([0x32322a, 0x424030, 0x524e38, 0x625c42, 0x726a4c, 0x6a4a5a], [0x424030, 0x726a4c, 0x8a5a78, 0x9a6a8a], 127, 6500),
  bog: () => dirt([0x26281e, 0x343624, 0x42442c, 0x525234, 0x62603e, 0x706c48], [0x3a4a2a, 0x4a5c30, 0x5c7038], 128, 0.35),
  sunken: () => blocks([0x14302e, 0x20443f, 0x2e5850, 0x3e6e62, 0x528676, 0x6a9e8a], 129, 64, 64, 1.3),
  sunkenFace: () => blocks([0x0e2628, 0x183a3a, 0x264e4a, 0x36645c, 0x4a7c70, 0x629686], 130, 64, 32, 2),
  kiln: () => dirt([0x84705c, 0x98826a, 0xac967c, 0xc0aa8e, 0xd2bea2, 0xe2d0b6], [0x6ab0a8, 0x8accc4, 0xb0e4da], 131, 0.12),
  slag: () => rocky([0x1e1614, 0x30221e, 0x443028, 0x5a4034, 0x70503e, 0x8a644a], 132, 2, 8),
  slagFace: () => rocky([0x180e0c, 0x2a1a16, 0x3e2820, 0x54382c, 0x6a4a38, 0x84604a], 133, 3, 7),
  forgeFloor: () => blocks([0x241814, 0x3a2820, 0x50382c, 0x664a3a, 0x7e5e4a, 0x96745e], 134, 64, 64, 1.2),
  forgeFace: () => blocks([0x1c100c, 0x34201a, 0x4c3024, 0x643f2e, 0x7e523c, 0x98684c], 135, 32, 16, 2),
  glassFloor: () => blocks([0x3a5470, 0x54749a, 0x6c90b4, 0x88accc, 0xa8c8e0, 0xcce4f2], 136, 64, 64, 0.5),
  mirrorFace: () => blocks([0x2a3c58, 0x40587a, 0x587698, 0x7696b4, 0x9cbad0, 0xc8deea], 137, 64, 64, 0.8),
  vale: () => grassy([0x5a4420, 0x705628, 0x886a30, 0xa08038, 0xb89844, 0xccae54], [0x705628, 0xb89844, 0xc87830, 0xd89a40, 0xb05a28], 138, 6000),
  vale2: () => grassy([0x503a1c, 0x664a22, 0x7c5c2a, 0x926e30, 0xa8823a, 0xb06030], [0x7c5c2a, 0xc87830, 0xb04a28, 0xd89a40], 139, 7500),
  parquet: () => planks([0x2a140e, 0x442016, 0x5c3020, 0x74402a, 0x8c5236, 0xa06444], 140, 8, 32),
  manorFace: () => carpet([0x2e1a2a, 0x3e2236, 0x4e2c42, 0x5e384e], [0x7a5a3a, 0x9a7a4a, 0xb89858], 141),
  crypt: () => blocks([0x1c2430, 0x2c3644, 0x3c4858, 0x4e5c6c, 0x627080, 0x788696], 142, 64, 64, 1.4),
  cryptFace: () => blocks([0x141a26, 0x222c3a, 0x323e4e, 0x445264, 0x58687a, 0x6e7e90], 143, 32, 32, 2),
  duskFloor: () => blocks([0x100a1a, 0x1c142a, 0x2a203c, 0x3a2e50, 0x4c3e66, 0x62527e], 144, 64, 64, 0.8),
  duskFace: () => blocks([0x0a0612, 0x161022, 0x241a34, 0x342848, 0x46385e, 0x5c4c78], 145, 64, 32, 1.4),
  canvas: () => plaster([0x6a5a44, 0x847254, 0x9c8a68, 0xb4a27e, 0xc8b894], 146),
  lavaRock: () => rocky([0x180e0e, 0x2a1a18, 0x402823, 0x583a30, 0x704e40], 147, 2.4, 9),
  ashRock: () => rocky([0x241a1e, 0x3a2c2e, 0x52403e, 0x6a544c, 0x846a5c, 0xa08674], 148, 3, 7),
  glass: () => rocky([0x4a9a94, 0x6ab8ae, 0x8ad2c6, 0xaee6da, 0xd2f6ec], 148, 0.6, 6),
  blackglass: () => rocky([0x08060e, 0x120e1c, 0x1e182c, 0x30283e, 0x5a4c78], 149, 1.4, 5),
  // chapter 10
  hollow: () => rocky([0x1e1822, 0x2e2632, 0x403440, 0x54444e, 0x6a585e, 0x867270], 151, 1.8, 7),
  hollowFace: () => ribbed([0x16101c, 0x241a2a, 0x34283a, 0x46384a, 0x5a4a58, 0x74626a], [0x6a5a6e, 0x8c7a88, 0xae9ca2, 0xccbcb8, 0xe6dace, 0xf8f0e2], 152),
  bone: () => plaster([0x7c6c78, 0x9a8a90, 0xb8a8a6, 0xd0c2b8, 0xe6dacc, 0xf6eee0], 153),
  wyrmscales: () => shingles([0x120822, 0x201038, 0x301a52, 0x42266e, 0x58368c, 0x7850b4], 154),
  dreamFloor: () => plaster([0x7468a4, 0x877cb8, 0x9a90ca, 0xaca2d8, 0xc0b8e6, 0xdcd4f4], 155),
  dreamFace: () => clouds([0x5a4c98, 0x7a68b4, 0xa084c4, 0xc8a0c8, 0xe8bccc, 0xfadcd8], 156),
  starfloor: () => stars([0x14163c, 0x1c2050, 0x262a64, 0x32367a, 0x3e4290], 157),
  leafyGround: () => grassy([0x3a3020, 0x4a4026, 0x5a502c, 0x4a5a2c, 0x5a6c32, 0x6a7c3a], [0x4a5a2c, 0x8a6a34, 0x9a5a2c], 150),
};

const pixCache = new Map<string, Pix>();
let tileset: Tileset | null = null;

/** The original 16 px tile, for anything that has no painted texture of its own yet. */
export function tilePix(name: string, scale = 2): Pix | null {
  tileset ??= buildTileset();
  const slot = tileset.index[name];
  if (slot === undefined) return null;
  const sx = (slot % TILE_COLS) * TILE;
  const sy = Math.floor(slot / TILE_COLS) * TILE;
  const s = TILE * scale;
  return paint(s, s, 1, (x, y) => {
    const i = ((sy + Math.floor(y / scale)) * tileset!.canvas.w + sx + Math.floor(x / scale)) * 4;
    const d = tileset!.canvas.data;
    const c = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
    return [c, (d[i] + d[i + 1] + d[i + 2]) / 765, d[i + 3]];
  });
}

export function pix(name: string): Pix {
  let p = pixCache.get(name);
  if (!p) {
    p = MAKE[name]?.() ?? tilePix(name) ?? MAKE.stone();
    pixCache.set(name, p);
  }
  return p;
}
/** Pictures drawn elsewhere (warm.ts) and handed over; and letting go of one here. */
export const madePix = () => pixCache.entries();
export const givePix = (name: string, p: Pix) => void (pixCache.has(name) || pixCache.set(name, p));
export const dropPix = (name: string) => void pixCache.delete(name);
export const hasPix = (name: string) => name in MAKE;
export const definePix = (name: string, f: () => Pix) => (MAKE[name] = f);
export { paint, pick, planks, blocks, shingles, rocky, plaster, grassy, dirt, cobble, grain, carpet, sandy };

/** Normal map bytes from a height field (wrapping). `part` redoes one rectangle of an earlier result. */
export function normals(h: Float32Array, w: number, hh: number, bump: number, wrap = true, part?: { out: Uint8Array<ArrayBuffer>; x0: number; y0: number; x1: number; y1: number }): Uint8Array<ArrayBuffer> {
  const out = part?.out ?? new Uint8Array(w * hh * 4);
  const { x0, y0, x1, y1 } = part ?? { x0: 0, y0: 0, x1: w, y1: hh };
  const X = wrap ? (x: number) => (x + w) % w : (x: number) => clamp(x, 0, w - 1);
  const Y = wrap ? (y: number) => (y + hh) % hh : (y: number) => clamp(y, 0, hh - 1);
  for (let y = y0; y < y1; y++) {
    const u = Y(y - 1) * w;
    const d = Y(y + 1) * w;
    for (let x = x0; x < x1; x++) {
      const dx = (h[y * w + X(x - 1)] - h[y * w + X(x + 1)]) * bump;
      const dy = (h[u + x] - h[d + x]) * bump;
      const l = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const i = (y * w + x) * 4;
      out[i] = (dx * l * 0.5 + 0.5) * 255;
      out[i + 1] = (dy * l * 0.5 + 0.5) * 255;
      out[i + 2] = (l * 0.5 + 0.5) * 255;
      out[i + 3] = 255;
    }
  }
  return out;
}

export function rgba(p: Pix): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(p.w * p.h * 4);
  for (let i = 0; i < p.w * p.h; i++) {
    out[i * 4] = p.rgb[i * 3];
    out[i * 4 + 1] = p.rgb[i * 3 + 1];
    out[i * 4 + 2] = p.rgb[i * 3 + 2];
    out[i * 4 + 3] = p.alpha ? p.alpha[i] : 255;
  }
  return out;
}

/** Row 0 of the data is the top of the picture: v runs down, as in the maps. */
export function dataTex(data: Uint8Array<ArrayBuffer>, w: number, h: number, srgb: boolean, repeat = true) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.magFilter = srgb ? THREE.NearestFilter : THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}
