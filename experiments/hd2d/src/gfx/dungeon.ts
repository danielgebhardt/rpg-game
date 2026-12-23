/**
 * Dungeon rooms, dressed: what hangs on their back walls, lies along their edges and moves in the depths around them.
 * A room stands like an island over a drop filled with drifting mist. Everything here is for looking at: it goes on wall
 * faces or in the corners of floor tiles, never in the way. Each kind of place has a recipe in THEMES.
 */
import * as THREE from 'three';
import type { MapDef } from '../../core/data/maps';
import { Kit } from '../arenakit';
import type { Diorama } from './diorama';
import { lay, openings, type Lay } from './floors';
import type { V3 } from './geo';
import { built, isLava, isWater } from './ground';
import { fbm, hash2, rng } from './noise';
import { U } from './patch';
import { crystal, flat, tuft } from './props';
import type { Mood } from './stage';
import { climb, window3 } from './townkit';

export interface Bay {
  x: number;
  /** the wall's face */
  z: number;
  /** its height there */
  h: number;
  /** counts along the run from 0, and over the whole map */
  i: number;
  n: number;
  /** middle of its run */
  mid: boolean;
  r: number;
}
interface Edge {
  x: number;
  z: number;
  /** towards the wall */
  dx: number;
  dz: number;
  r: number;
  n: number;
}
export type On = (k: Kit, b: Bay) => void;
type Along = (k: Kit, e: Edge) => void;

interface Theme {
  mood: Partial<Mood>;
  /** the mist in the depths: dark and light */
  deep: [number, number];
  /** what hangs on the walls, turn by turn */
  walls?: On[];
  /** tiles from one to the next */
  step?: number;
  /** in the middle of the longest wall */
  centre?: On;
  /** between them */
  post?: On;
  /** along the foot of the walls: how likely per tile, and what */
  edges?: [number, Along][];
  /** a moulding along the top of built walls */
  trim?: string;
  /** laid on the largest open pieces of floor, turn by turn */
  floor?: Lay[];
  /** glowing mushrooms along cave walls: how likely per tile, and their colours */
  caps?: [number, number[]];
}

// ------------------------------------------------------------------ things on walls

/** those that move, and cost a phone something */
const WET = new Set<On>();
export const dear = (f: On) => (WET.add(f), f);

export const torch = (color: number, power = 9): On => (k, b) => {
  const y = 1.45;
  k.box(k.m('metal', { color: 0x5a5058 }), b.x, y, b.z + 0.1, 0.08, 0.1, 0.22);
  k.g.lathe(k.m('metal', { color: 0x5a5058 }), b.x, y + 0.04, b.z + 0.2, [[0.03, 0], [0.13, 0.16], [0.1, 0.2]], 7);
  k.fire(b.x, y + 0.22, b.z + 0.2, 1.15, color);
  k.glow(b.x, y + 0.5, b.z + 0.25, 2.3, color, 0.36);
  k.lamp(b.x, y + 0.6, b.z + 0.7, color, power, 7, 0.2);
};
export const banner = (color: number, sign: number): On => (k, b) => k.banner(b.x, b.h - 0.35, b.z + 0.13, 0.86, Math.min(2, b.h - 1.05), color, sign);
export const lancet = (color: number, a = 0.22, w = 0.72, frame = 'stone'): On => (k, b) => {
  const c = new THREE.Color(color);
  const h = Math.min(2.1, b.h - 1);
  window3(k.c, b.x, 0.75, b.z + 0.03, { shape: 'point', w, h, frame: k.m(frame), glass: flat(c.clone().multiplyScalar(0.3).getHex(), c.clone().multiplyScalar(0.62).getHex()), bars: [1, 3], glow: false });
  k.shaft(b.x, 0.7 + h, b.z + 0.12, w * 0.95, 0.22, color, a, 0.85);
  k.glow(b.x, 0.9 + h / 2, b.z + 0.2, 2.2, color, 0.16);
};
const pilaster = (tex: string, color?: number): On => (k, b) => {
  const m = k.m(tex, color === undefined ? {} : { color });
  k.box(m, b.x, 0, b.z + 0.1, 0.58, 0.32, 0.34);
  k.box(m, b.x, 0.32, b.z + 0.07, 0.4, b.h - 0.62, 0.22);
  k.box(m, b.x, b.h - 0.3, b.z + 0.1, 0.6, 0.38, 0.34);
};
const niche = (inside: (k: Kit, x: number, y: number, z: number) => void): On => (k, b) => {
  window3(k.c, b.x, 0.7, b.z + 0.02, { shape: 'round', w: 0.74, h: 1.15, frame: k.m('stone'), glass: flat(0x0c0a12), bars: [0, 0], glow: false });
  inside(k, b.x, 0.7, b.z + 0.14);
};
const BONE = () => flat(0xc8bca0);
const skull = (k: Kit, x: number, y: number, z: number) => {
  k.g.rock(BONE(), x, y + 0.2, z, 0.17, 0.17, 0.12, 2, 1);
  k.box(BONE(), x, y + 0.02, z + 0.02, 0.18, 0.1, 0.12);
  for (const s of [-1, 1]) k.box(flat(0x100c14), x + s * 0.07, y + 0.17, z + 0.1, 0.07, 0.07, 0.04);
};
const urn = (k: Kit, x: number, y: number, z: number) => k.g.lathe(k.m('stone', { color: 0xc8b8d8 }), x, y, z, [[0.1, 0], [0.2, 0.22], [0.16, 0.42], [0.09, 0.5], [0.14, 0.58]], 9);
const bust = (k: Kit, x: number, y: number, z: number) => {
  const m = k.m('stone', { color: 0xd8dcec });
  k.g.lathe(m, x, y, z, [[0.2, 0], [0.12, 0.08], [0.24, 0.3], [0.08, 0.46]], 9);
  k.g.rock(m, x, y + 0.62, z, 0.14, 0.17, 0.13, 3, 2);
};
export const chains: On = (k, b) => {
  for (const [d, l] of [[-0.3, 1.5], [0.05, 0.9], [0.34, 1.9]]) k.chain(b.x + d, b.h - 0.2 - l, b.h - 0.2, b.z + 0.12, 0.05, 0x7a7684);
};
export const shield = (color: number): On => (k, b) => {
  const y = 1.5;
  k.g.push(b.x, y, b.z + 0.12, 0, 1, Math.PI / 2);
  k.g.lathe(flat(color), 0, 0, 0, [[0.36, 0], [0.3, 0.06], [0, 0.1]], 12);
  k.g.lathe(k.m('gold'), 0, 0, 0, [[0.42, 0], [0.42, 0.07], [0.35, 0.08]], 12);
  k.g.pop();
  for (const s of [-1, 1]) k.limb(k.m('metal'), [b.x + s * 0.62, y - 0.6, b.z + 0.07], [b.x - s * 0.62, y + 0.6, b.z + 0.07], 0.035, 0.03, 4);
};
const roots: On = (k, b) => {
  const r = rng(b.n * 31 + 5);
  for (let i = 0; i < 6; i++) {
    let p: V3 = [b.x + (r() - 0.5) * 1.7, b.h + 0.15, b.z + 0.02];
    let w = 0.1 + r() * 0.05;
    for (let j = 0; j < 3; j++) {
      const q: V3 = [p[0] + (r() - 0.5) * 0.5, p[1] - (0.35 + r() * 0.45), b.z + 0.1 + r() * 0.1];
      k.limb(k.m('bark'), p, q, w, w * 0.65, 5);
      p = q;
      w *= 0.65;
    }
  }
};
export const vines = (leaf: string): On => (k, b) => {
  const r = rng(b.n * 17 + 3);
  climb(k.g, b.x - 0.35, 0.05, b.z + 0.05, r, leaf, 12);
  climb(k.g, b.x + 0.4, 0.05, b.z + 0.05, r, leaf, 8);
};
export const icicles: On = (k, b) => {
  for (let i = 0; i < 9; i++) {
    const r = hash2(b.n, i, 3);
    k.spike('iceFace', b.x - 1 + i * 0.25, b.h + 0.05, b.z + 0.1 + hash2(i, b.n) * 0.12, 0.3 + r * r * 1.3, 0.05 + r * 0.05, i, 1.2);
  }
};
const cluster = (color: number, n = 5, size = 1): On => (k, b) => {
  for (let i = 0; i < n; i++) crystal(k.c, b.x + (i - (n - 1) / 2) * 0.2 * size, 0, b.z + 0.18 + (i % 2) * 0.12, (1.1 - Math.abs(i - (n - 1) / 2) * 0.24) * size * (0.8 + hash2(b.n, i) * 0.4), color, ((n - 1) / 2 - i) * 0.3);
  k.glow(b.x, 0.6, b.z + 0.3, 2.2 * size, color, 0.2);
};
const lavafall = dear((k, b) => {
  k.fall(b.x, b.z + 0.24, 0.5 + b.r * 0.4, 0, b.h * 0.94, true);
  for (const s of [-1, 1]) k.g.rock(k.m('lavaRock'), b.x + s * 0.55, 0, b.z + 0.2, 0.26, 0.24, 0.22, b.n + s, 1);
});
const waterfall = (tint: number) => dear((k, b) => {
  const wet = k.m('mountain', { color: 0x8090a0 });
  k.cascade(b.x, b.z + 0.34, 1.5, b.h * 0.92, tint, b.n * 1.7);
  k.caustics(b.x, 0.06, b.z + 0.8, 2.4, 1.3, tint, 0.45, true);
  for (const [d, w] of [[-0.74, 0.3], [0.78, 0.34], [-0.4, 0.13], [0.44, 0.15]]) k.g.rock(wet, b.x + d, 0, b.z + 0.34, w, w * 0.8, 0.22, b.n + d * 9, 1);
});
const ripples = (color: number) => dear((k, b) => k.caustics(b.x, b.h / 2, b.z + 0.16, 3.6, b.h * 0.95, color, 0.5));
const props: On = (k, b) => {
  const T = k.m('timber');
  for (const s of [-1, 1]) k.box(T, b.x + s * 0.85, 0, b.z + 0.24, 0.24, b.h - 0.3, 0.24);
  k.box(k.m('timberH'), b.x, b.h - 0.5, b.z + 0.24, 2.15, 0.26, 0.3);
  for (const s of [-1, 1]) k.limb(T, [b.x + s * 0.78, b.h - 1.05, b.z + 0.26], [b.x + s * 0.35, b.h - 0.45, b.z + 0.26], 0.06, 0.06, 4);
};
export const hanging = (color = 0xffa048): On => (k, b) => {
  const y = b.h - 1.35;
  k.limb(k.m('timber'), [b.x, b.h - 0.55, b.z], [b.x, b.h - 0.45, b.z + 0.55], 0.05, 0.04, 4);
  k.chain(b.x, y + 0.32, b.h - 0.5, b.z + 0.5, 0.03);
  k.box(k.m('metal', { color: 0x4a4440 }), b.x, y + 0.26, b.z + 0.5, 0.24, 0.05, 0.24);
  k.box(flat(0x402000, color), b.x, y, b.z + 0.5, 0.16, 0.26, 0.16);
  k.glow(b.x, y + 0.12, b.z + 0.55, 2.3, color, 0.4);
  k.lamp(b.x, y, b.z + 0.9, color, 9, 7, 0.1);
};
const pipes: On = (k, b) => {
  const m = k.m('metal', { color: 0xc08860 });
  for (const [d, r] of [[-0.55, 0.11], [-0.2, 0.07], [0.6, 0.13]]) {
    k.limb(m, [b.x + d, 0, b.z + 0.18], [b.x + d, b.h + 0.1, b.z + 0.18], r, r, 8);
    for (const y of [0.4, 1.7]) k.g.lathe(k.m('metal', { color: 0x8a6450 }), b.x + d, y, b.z + 0.18, [[r, 0], [r * 1.5, 0.02], [r * 1.5, 0.12], [r, 0.14]], 8);
  }
  k.limb(m, [b.x - 0.55, 1.2, b.z + 0.2], [b.x + 0.6, 1.2, b.z + 0.2], 0.07, 0.07, 7);
};
export const gears: On = (k, b) => {
  k.gear(b.x - 0.25, 1.75, b.z + 0.08, 0.72, 0.35);
  k.gear(b.x + 0.78, 1.1, b.z + 0.1, 0.44, -0.57);
};
export const grate: On = (k, b) => {
  window3(k.c, b.x, 0.12, b.z + 0.03, { shape: 'round', w: 1.05, h: 1.25, frame: k.m('brick'), glass: flat(0x401004, 0xff6a18), bars: [3, 1], glow: false, sill: false });
  k.glow(b.x, 0.7, b.z + 0.3, 2.6, 0xff7020, 0.4);
  k.lamp(b.x, 0.8, b.z + 0.9, 0xff7828, 11, 7, 0.22);
};
export const mirror = (color: number): On => (k, b) => k.glass(b.x, 0.35, b.z + 0.1, 0.95, Math.min(2.1, b.h - 1), color);
export const picture: On = (k, b) => k.portrait(b.x, 1.15, b.z + 0.06, 0.66, 0.86, b.n);
export const sconce = (color: number): On => (k, b) => {
  k.box(k.m('gold'), b.x, 1.5, b.z + 0.1, 0.5, 0.05, 0.07);
  for (const s of [-1, 0, 1]) k.box(flat(0xf0e8d0), b.x + s * 0.2, 1.54, b.z + 0.12, 0.06, 0.16, 0.06), k.fire(b.x + s * 0.2, 1.72, b.z + 0.12, 0.55, color);
  k.glow(b.x, 1.75, b.z + 0.2, 1.9, color, 0.34);
  k.lamp(b.x, 1.9, b.z + 0.7, color, 8, 7, 0.14);
};
const rose = (...cols: number[]): On => (k, b) => {
  k.rose(b.x, b.h - 1.05, b.z + 0.1, 0.78, cols);
  k.shaft(b.x, b.h - 0.6, b.z + 0.2, 1.3, 0.12, cols[0], 0.26, 0.9);
};
export const curtains = (color: number, light: number): On => (k, b) => {
  lancet(light, 0.18, 0.8, 'timber')(k, b);
  const m = k.m('linen', { color, double: true });
  const top = Math.min(3, b.h - 0.12);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.g.quad(m, [b.x + s * 0.5 + i * 0.13 - 0.16, top, b.z + 0.13 + (i % 2) * 0.05], [b.x + s * 0.5 + i * 0.13, top, b.z + 0.13 + ((i + 1) % 2) * 0.05], [b.x + s * 0.5 + i * 0.13, 0.4, b.z + 0.13 + ((i + 1) % 2) * 0.05], [b.x + s * 0.5 + i * 0.13 - 0.16, 0.4, b.z + 0.13 + (i % 2) * 0.05], { shade: 0.8 + (i % 2) * 0.25 });
  k.box(k.m('gold'), b.x, top, b.z + 0.14, 1.6, 0.07, 0.07);
};
const teeth = (tex: string): On => (k, b) => {
  for (const [d, h] of [[-0.6, 0.7], [-0.15, 1.35], [0.4, 0.95]]) k.spike(tex, b.x + d, 0, b.z + 0.22, h * (0.75 + b.r * 0.6), 0.17 + h * 0.06, b.n + d * 9, 1);
};
export const books: On = (k, b) => {
  k.box(k.m('lumberH', { color: 0x90b0a0 }), b.x, 0, b.z + 0.12, 1.5, 2.1, 0.22);
  for (let y = 0; y < 4; y++) for (let i = 0; i < 9; i++) if (hash2(i, y, b.n) > 0.22) k.box(flat([0x7a3a38, 0x3a5a6a, 0x5a6a3a, 0x8a7040, 0x4a3a5a][Math.floor(hash2(i, y, b.n + 9) * 5)]), b.x - 0.62 + i * 0.155, 0.14 + y * 0.5, b.z + 0.22, 0.12, 0.27 + hash2(i, y) * 0.1, 0.07);
};
const nothing: On = () => {};
/** a rib of the Wyrm, grown out of the wall and curving over the floor */
const rib: On = (k, b) => {
  const m = k.m('bone');
  const s = b.n % 2 ? 1 : -1;
  let p: V3 = [b.x - s * 0.5, -0.1, b.z + 0.12];
  for (let i = 1; i <= 6; i++) {
    const t = i / 6;
    const q: V3 = [b.x + s * (-0.5 - Math.sin(t * Math.PI) * 0.35 + t * t * 1.3), t * (b.h + 0.35), b.z + 0.12 + Math.sin(t * Math.PI * 0.6) * 0.34];
    k.limb(m, p, q, 0.24 - i * 0.026, 0.24 - (i + 1) * 0.026, 7);
    p = q;
  }
};
/** veins of light in the rock, all running the same way: down */
const veins = (color: number): On => (k, b) => {
  const c = new THREE.Color(color);
  const m = flat(c.clone().multiplyScalar(0.2).getHex(), c.clone().multiplyScalar(0.9).getHex());
  const r = rng(b.n * 41 + 7);
  for (let i = 0; i < 3; i++) {
    let p: V3 = [b.x + (i - 1) * 0.5, b.h, b.z + 0.03];
    for (let j = 0; j < 5; j++) {
      const q: V3 = [p[0] + (r() - 0.5) * 0.5, p[1] - b.h / 5, b.z + 0.05 + r() * 0.07];
      k.limb(m, p, q, 0.035 + i * 0.008, 0.03, 4);
      if (r() < 0.4) k.limb(m, q, [q[0] + (r() - 0.5) * 0.9, q[1] - 0.3, b.z + 0.05], 0.025, 0.01, 3);
      p = q;
    }
  }
  k.glow(b.x, b.h * 0.5, b.z + 0.25, 2.8, color, 0.26);
  k.lamp(b.x, 1.1, b.z + 0.8, color, 7, 6, 0.3);
};
/** a window standing open on a sky that isn't there */
const daydream = (color: number, inner: number): On => (k, b) => {
  const c = new THREE.Color(inner);
  window3(k.c, b.x, 0.7, b.z + 0.05, { shape: 'round', w: 0.95, h: 1.3, frame: k.m('base', { color: 0xf0e4f4 }), glass: flat(c.clone().multiplyScalar(0.5).getHex(), c.clone().multiplyScalar(0.7).getHex()), bars: [1, 2], glow: false });
  k.shaft(b.x, 2, b.z + 0.14, 0.9, 0.2, color, 0.3, 0.8);
  k.glow(b.x, 1.4, b.z + 0.25, 2.4, color, 0.24);
};
/** paper stars on threads */
const starlets = (...cols: number[]): On => (k, b) => {
  for (let i = 0; i < 5; i++) {
    const x = b.x + (i - 2) * 0.42;
    const y = b.h - 0.5 - hash2(b.n, i) * 1.1;
    const c = cols[i % cols.length];
    k.box(flat(0xd8d0f0), x, y + 0.1, b.z + 0.22, 0.012, b.h - y, 0.012);
    k.g.push(x, y, b.z + 0.22, 0, 1, 0, Math.PI / 4);
    k.box(flat(0x605040, c), 0, -0.07, 0, 0.14, 0.14, 0.05);
    k.g.pop();
    k.glow(x, y, b.z + 0.26, 0.9, c, 0.34);
  }
  k.lamp(b.x, b.h - 0.9, b.z + 0.8, cols[0], 5, 6, 0.08);
};

// ------------------------------------------------------------------ things along the edges

const rubble = (tex: string, s = 1): Along => (k, e) => {
  for (let i = 0; i < 3; i++) k.g.rock(k.m(tex), e.x + e.dx * 0.34 + (hash2(e.n, i, 1) - 0.5) * 0.5 * (1 - Math.abs(e.dx)), k.c.h(e.x, e.z), e.z + e.dz * 0.3 + (hash2(e.n, i, 2) - 0.5) * 0.5 * (1 - Math.abs(e.dz)), (0.08 + hash2(e.n, i, 3) * 0.12) * s, (0.07 + hash2(e.n, i, 4) * 0.1) * s, 0.1 * s, e.n + i, 1);
};
const grow = (tex: string, s = 0.4): Along => (k, e) => {
  for (let i = 0; i < 4; i++) tuft(k.c, tex, e.x + e.dx * 0.36 + (hash2(e.n, i, 5) - 0.5) * 0.7 * (1 - Math.abs(e.dx) * 0.8), e.z + e.dz * 0.34 + (hash2(e.n, i, 6) - 0.5) * 0.7 * (1 - Math.abs(e.dz) * 0.8), s * (0.8 + hash2(e.n, i, 7) * 0.5), i + e.n);
};
const wax = (color: number): Along => (k, e) => {
  for (let i = 0; i < 4; i++) {
    const h = 0.1 + hash2(e.n, i, 8) * 0.2;
    const [x, z] = [e.x + e.dx * 0.34 + (hash2(e.n, i, 9) - 0.5) * 0.36, e.z + e.dz * 0.32 + (hash2(e.n, i, 10) - 0.5) * 0.2];
    k.box(flat(0xe8dcc0), x, 0, z, 0.08, h, 0.08);
    k.fire(x, h + 0.03, z, 0.45, color);
  }
  k.glow(e.x + e.dx * 0.3, 0.35, e.z + e.dz * 0.3, 1.6, color, 0.34);
  if (e.n % 2) k.lamp(e.x + e.dx * 0.1, 0.8, e.z + e.dz * 0.1 + 0.2, color, 5, 5, 0.16);
};
const bones: Along = (k, e) => {
  const [x, z] = [e.x + e.dx * 0.32, e.z + e.dz * 0.3];
  skull(k, x, 0, z);
  k.limb(BONE(), [x - 0.3, 0.05, z + 0.12], [x + 0.05, 0.05, z + 0.2], 0.035, 0.035, 4);
  k.limb(BONE(), [x + 0.1, 0.05, z + 0.08], [x + 0.36, 0.06, z + 0.18], 0.03, 0.03, 4);
};
const shard = (color: number): Along => (k, e) => {
  for (let i = 0; i < 3; i++) crystal(k.c, e.x + e.dx * 0.34 + (i - 1) * 0.16, 0, e.z + e.dz * 0.3, 0.26 + hash2(e.n, i) * 0.36, color, (1 - i) * 0.4);
  k.glow(e.x + e.dx * 0.3, 0.25, e.z + e.dz * 0.3, 1.1, color, 0.2);
};
const drift: Along = (k, e) => k.g.rock(k.m('snow'), e.x + e.dx * 0.4, -0.06, e.z + e.dz * 0.4, 0.55, 0.2 + e.r * 0.12, 0.42, e.n, 2, 1.1);
const jars: Along = (k, e) => {
  for (let i = 0; i < 2; i++) k.g.lathe(k.m('stone', { color: [0xc89878, 0xa8a0b8][i] }), e.x + e.dx * 0.32 + (i - 0.5) * 0.28, 0, e.z + e.dz * 0.3, [[0.08, 0], [0.15, 0.14], [0.13, 0.26], [0.07, 0.32], [0.1, 0.36]], 8);
};
const papers: Along = (k, e) => {
  for (let i = 0; i < 4; i++) {
    k.g.push(e.x + e.dx * 0.25 + (hash2(e.n, i, 1) - 0.5) * 0.6, 0.02 + i * 0.004, e.z + e.dz * 0.25 + (hash2(e.n, i, 2) - 0.5) * 0.4, hash2(e.n, i, 3) * 3);
    k.box(flat([0xe8dcc0, 0xd0c0a0][i % 2]), 0, 0, 0, 0.2, 0.01, 0.26);
    k.g.pop();
  }
};
const vents: Along = (k, e) => {
  k.g.rock(flat(0x401004, 0xe04a10), e.x + e.dx * 0.34, -0.05, e.z + e.dz * 0.32, 0.16, 0.12, 0.13, e.n, 1);
  rubble('lavaRock', 1.2)(k, e);
  k.glow(e.x + e.dx * 0.34, 0.15, e.z + e.dz * 0.32, 1.3, 0xff5a18, 0.34);
};

// ------------------------------------------------------------------ the places

const LIT: Partial<Mood> = { ambient: 1.5, sunPower: 1.7, vignette: 0.44, exposure: 1.18 };
const caveMood = (o: Partial<Mood>): Partial<Mood> => ({ ...LIT, ambient: 1.7, lantern: 13, ...o });

const THEMES: Record<string, Theme> = {
  moss: {
    mood: caveMood({ sun: 0x9ab8ff, sky: 0x5a86b8, ground: 0x40382c }), deep: [0x04101c, 0x1c4a5c],
    walls: [roots, waterfall(0x70d0e0), teeth('caveFace'), vines('leafC'), cluster(0x58c8ff)], step: 3.4,
    edges: [[0.2, grow('tuftMoss')], [0.12, rubble('mountain')]],
  },
  grotto: {
    mood: caveMood({ sun: 0xb8e8ff, sky: 0x4a9ab8, ground: 0x3a4a48, ambient: 1.6 }), deep: [0x04202c, 0x1e6c7c],
    walls: [ripples(0x70f0e8), teeth('caveFace'), waterfall(0x80e0f0), vines('leafC')], step: 3.2,
    edges: [[0.2, grow('tuftMoss')], [0.14, rubble('mountain')], [0.06, shard(0x50e0ff)]],
    caps: [0.24, [0x40ffd0, 0x58c8ff]],
  },
  moon: {
    mood: caveMood({ sun: 0xc8d4ff, sky: 0x6a7ac8, ground: 0x3a3450, ambient: 1.6 }), deep: [0x0a0c28, 0x3a4a8c],
    walls: [cluster(0x90b0ff, 7, 1.4), waterfall(0xb0c8ff), teeth('caveFace'), cluster(0xc0a0ff)], step: 3,
    edges: [[0.25, grow('tuftF', 0.42)], [0.12, shard(0xa0b8ff)]],
    caps: [0.2, [0x70a8ff, 0x90f0ff]],
  },
  mine: {
    mood: caveMood({ sun: 0xc0b0e0, sky: 0x7a7098, ground: 0x5a4030, ambient: 1.35, sunPower: 1.4 }), deep: [0x0c0a14, 0x3a3038],
    walls: [props, hanging(), cluster(0x60d0f0, 4, 0.8), props, teeth('caveFace')], step: 2.8,
    edges: [[0.22, rubble('mountain', 1.2)], [0.05, bones], [0.05, shard(0x60d0f0)]],
    caps: [0.07, [0x58c8ff]],
  },
  gloam: {
    mood: caveMood({ sun: 0xc8a0ff, sky: 0x6a4a98, ground: 0x3a2848, ambient: 1.5 }), deep: [0x0c0418, 0x4a2468],
    walls: [cluster(0xb070ff, 5, 1.2), roots, teeth('caveFace')], step: 2.8, edges: [[0.18, shard(0xb070ff)], [0.12, bones]],
    caps: [0.16, [0xb070ff, 0x7080ff]],
  },
  caldera: {
    mood: { ...LIT, sun: 0xffd0b0, sky: 0x8a78b0, ground: 0x6a3a38, ambient: 1.5, lantern: 7 }, deep: [0x1c0608, 0x9c3410],
    walls: [lavafall, teeth('lavaRock'), nothing, teeth('lavaRock')], step: 3.4, edges: [[0.18, vents], [0.25, rubble('lavaRock', 1.3)]],
  },
  slag: {
    mood: { ...LIT, sun: 0xffd0b0, sky: 0x8c7cb8, ground: 0x6a3a38, ambient: 1.7, lantern: 7 }, deep: [0x180608, 0x8c3010],
    walls: [lavafall, pipes, teeth('lavaRock'), hanging(0xff9040), chains], step: 3, edges: [[0.18, vents], [0.22, rubble('lavaRock', 1.2)]],
  },
  forge: {
    mood: { ...LIT, sun: 0xfff0e0, sky: 0x9aa4e0, ground: 0x5a3840, ambient: 1.85, lantern: 8 }, deep: [0x140808, 0x7c3010],
    walls: [grate, pipes, gears, chains], step: 2.7, trim: 'metal', edges: [[0.14, rubble('brick')], [0.1, jars]],
    floor: [{ kind: 'grille', hues: [0x4a4852, 0xff8a30] }, { kind: 'medal', hues: [0x8a7468, 0xd8a050, 0x4a3c40], points: 8 }],
  },
  barrow: {
    mood: { ...LIT, sun: 0xc0d8d8, sky: 0x6a9a98, ground: 0x4a4038, ambient: 1.35, lantern: 11, fog: 0x0a1818, back: 0x030808 }, deep: [0x04100e, 0x1c5048],
    walls: [niche(skull), roots, shield(0x3a6a5a), niche(urn), torch(0xffa050)], step: 2.3, trim: 'keepFace', edges: [[0.1, bones], [0.12, wax(0x90ffd8)], [0.18, rubble('stone')], [0.12, jars]],
    floor: [{ kind: 'medal', hues: [0x788078, 0x9cc0a8, 0x3c5048], points: 4 }],
  },
  siege: {
    mood: { ...LIT, sun: 0xe0d0e8, sky: 0x86789a, ground: 0x544048, ambient: 1.6, lantern: 9 }, deep: [0x0c0614, 0x4c2650],
    walls: [banner(0x8a2438, 0xe8b040), torch(0xff9848), shield(0x6a2a40), chains, torch(0xff9848)], step: 2.5, trim: 'keepFace', edges: [[0.18, rubble('keepFace')], [0.05, bones]],
    floor: [{ kind: 'medal', hues: [0x7c6c80, 0xa83c48, 0x4a3a50], points: 4 }],
  },
  tower: {
    mood: { ...LIT, sun: 0xfff0d8, sky: 0xa8c4e8, ground: 0x6a6458, ambient: 1.3, sunPower: 2.2, lantern: 3, back: 0x6a90b8, fog: 0x88a8c8 }, deep: [0x5a88b8, 0xe4eef8],
    walls: [lancet(0xc8e4ff, 0.3), banner(0x2c5a94, 0xf0d060), vines('leafC'), lancet(0xc8e4ff, 0.3), banner(0x2c5a94, 0xf0d060)], step: 2.4, trim: 'stone', edges: [[0.2, grow('tuftA', 0.32)], [0.14, rubble('stone')]],
    floor: [{ kind: 'medal', hues: [0xc4bca8, 0x4a78b0, 0xb89850], points: 8 }],
  },
  lighthouse: {
    mood: { ...LIT, sun: 0xb8d8e8, sky: 0x6aa0b8, ground: 0x4a5450, ambient: 1.4, lantern: 9, back: 0x0c2838, fog: 0x18404c }, deep: [0x0c3040, 0x4c94a4],
    walls: [ripples(0x80d8e8), vines('leafC'), lancet(0x90c8d8, 0.24), chains], step: 2.6, trim: 'stone', edges: [[0.22, grow('tuftMoss')], [0.16, rubble('stone')]],
  },
  ice: {
    mood: { ...LIT, sun: 0xd8ecff, sky: 0x7ab0dc, ground: 0x4a6a8a, ambient: 1.15, sunPower: 1.5, lantern: 6, exposure: 1.05 }, deep: [0x0c2a48, 0x78b4dc],
    walls: [icicles, cluster(0x80d8ff, 5, 1.2), icicles, waterfall(0xb8e8ff)], step: 2.4, edges: [[0.3, drift], [0.1, shard(0x90e0ff)]],
  },
  chapel: {
    mood: { ...LIT, sun: 0xd8ecff, sky: 0x7ab0dc, ground: 0x4a6a8a, ambient: 1.15, sunPower: 1.5, lantern: 6, exposure: 1.05 }, deep: [0x0c2a48, 0x78b4dc],
    walls: [lancet(0xa8d8ff, 0.26), icicles, sconce(0xffc070)], step: 2.4, centre: rose(0x80c0ff, 0xc0e8ff, 0xffd890, 0x90a8ff), edges: [[0.3, drift], [0.12, wax(0xffc070)]],
  },
  sunken: {
    mood: { ...LIT, sun: 0xe0f0e0, sky: 0x6a9ab8, ground: 0x4a5058, ambient: 1.35, lantern: 9 }, deep: [0x042024, 0x1c7c78],
    walls: [lancet(0x60e8d0, 0.26), ripples(0x70f0e0), books, vines('leafC'), lancet(0x60e8d0, 0.26)], step: 2.6, trim: 'sunkenFace', edges: [[0.12, grow('coral', 0.5)], [0.2, grow('tuftMoss')], [0.1, papers], [0.1, rubble('sunkenFace')]],
    floor: [{ kind: 'medal', hues: [0x7ab8a8, 0xd8c078, 0x2c6470], points: 6 }],
  },
  well: {
    mood: { ...LIT, sun: 0xe0f0e0, sky: 0x6a9ab8, ground: 0x4a5058, ambient: 1.35, lantern: 9 }, deep: [0x02181c, 0x186a68],
    walls: [ripples(0x70f0e0), niche(skull), vines('leafC'), waterfall(0x70e0d0)], step: 2.6, edges: [[0.25, grow('tuftMoss')], [0.12, rubble('sunkenFace')], [0.08, bones]],
  },
  mirror: {
    mood: { ...LIT, sun: 0xe8ecff, sky: 0x90a8dc, ground: 0x5a6088, ambient: 1.05, sunPower: 1.6, lantern: 5, exposure: 1.08 }, deep: [0x101c3c, 0x7088c8],
    walls: [mirror(0xb8a8f0), cluster(0xb0d0ff, 5, 1.1), mirror(0x90d8e8), lancet(0xd0d8ff, 0.2)], step: 2.6, trim: 'mirrorFace', edges: [[0.16, shard(0xc0d0ff)]],
    floor: [{ kind: 'medal', hues: [0xa8b8e0, 0xe8ecff, 0x5a70b8], points: 6 }],
  },
  quiet: {
    mood: { ...LIT, sun: 0xf0f0ff, sky: 0x98a8c8, ground: 0x5a6078, ambient: 1.2, lantern: 6 }, deep: [0x182440, 0x8494bc],
    walls: [lancet(0xd8e0ff, 0.26), sconce(0xffd090), curtains(0xc8d0e0, 0xc0d0f0)], step: 2.8, trim: 'mirrorFace', edges: [[0.12, jars], [0.1, wax(0xffd090)]],
  },
  manor: {
    mood: { ...LIT, sun: 0xffe0c8, sky: 0xa890a8, ground: 0x5a4440, ambient: 1.25, lantern: 9 }, deep: [0x140810, 0x583048],
    walls: [picture, sconce(0xffb860), curtains(0x7a1c34, 0x8aa0e8), sconce(0xffb860), picture], step: 1.9, edges: [[0.08, jars], [0.05, papers]],
    floor: [{ kind: 'rug', hues: [0x6a1c34, 0x24305c, 0xc89a50] }, { kind: 'rug', hues: [0x24465a, 0x6a2438, 0xd0b070] }, { kind: 'rug', hues: [0x3c5038, 0x5c2c24, 0xc8a868] }],
  },
  crypt: {
    mood: { ...LIT, sun: 0xc8d4ff, sky: 0x7080b8, ground: 0x3a3a50, ambient: 1.35, lantern: 9 }, deep: [0x060a1c, 0x2c3c78],
    walls: [niche(bust), torch(0x80b0ff, 8), lancet(0x90a8ff, 0.26), banner(0x2c3a78, 0xd0d8ff), niche(skull)], step: 2.4, trim: 'cryptFace', centre: rose(0x7080ff, 0xc090ff, 0x80d0ff, 0xffd890), edges: [[0.14, wax(0xa0c0ff)], [0.18, rubble('cryptFace')], [0.05, bones]],
    floor: [{ kind: 'medal', hues: [0x7880a8, 0xb0b8e8, 0x3c4478], points: 10 }],
  },
  dusk: {
    mood: { ...LIT, sun: 0xf0e0e8, sky: 0x8c84a8, ground: 0x5a4a50, ambient: 1.65, lantern: 9 }, deep: [0x0a0418, 0x4a2a78],
    walls: [lancet(0xc080ff, 0.28), banner(0x4a2a88, 0xe8c060), sconce(0xffb868), lancet(0xc080ff, 0.28), chains], step: 2.4, trim: 'duskFace', edges: [[0.14, rubble('duskFace')], [0.05, wax(0xffb868)]],
    floor: [{ kind: 'medal', hues: [0x80749c, 0xc0a060, 0x44346c], points: 8 }, { kind: 'rug', hues: [0x3c2468, 0x641c40, 0xc8a050] }],
  },
  // Duskhold, floor by floor: iron, lamps, silver, clocks, and the throne
  duskIron: {
    mood: { ...LIT, sun: 0xe8f0ff, sky: 0x7c9cc0, ground: 0x4a4a58, ambient: 1.7, lantern: 9 }, deep: [0x04080f, 0x2c4a6c],
    walls: [chains, shield(0x4a5a78), torch(0xff9848), grate, chains, banner(0x2c3c5c, 0xc0c8d8)], step: 2.5, trim: 'duskFace', edges: [[0.16, rubble('duskFace')], [0.06, bones]],
    floor: [{ kind: 'grille', hues: [0x4a4c58, 0xff8a40] }, { kind: 'medal', hues: [0x788094, 0xa8b4c8, 0x343c50], points: 4 }],
  },
  duskLamp: {
    mood: { ...LIT, sun: 0xfff0d0, sky: 0xa88c80, ground: 0x5a4038, ambient: 1.5, lantern: 9 }, deep: [0x100804, 0x6c4418],
    walls: [sconce(0xffb868), banner(0x6a3c1c, 0xf0c868), hanging(0xffb050), lancet(0xffc070, 0.24), sconce(0xffb868)], step: 2.3, trim: 'duskFace', edges: [[0.14, rubble('duskFace')], [0.12, wax(0xffb050)]],
    floor: [{ kind: 'rug', hues: [0x6a3018, 0x2c2440, 0xd8a850] }, { kind: 'medal', hues: [0x8a7884, 0xe0a850, 0x503850], points: 12 }],
  },
  duskSilver: {
    mood: { ...LIT, sun: 0xf0f4ff, sky: 0x98a8dc, ground: 0x50506c, ambient: 1.6, lantern: 9 }, deep: [0x080c1c, 0x5c6ca8],
    // no mirrors: telling the real ones apart is the floor's puzzle
    walls: [curtains(0x3c4c80, 0xb8c8ff), lancet(0xb8c8ff, 0.26), banner(0x3c4878, 0xe0e8ff), sconce(0xe8e0ff)], step: 2.4, trim: 'duskFace', edges: [[0.14, rubble('duskFace')], [0.12, shard(0xc0d0ff)]],
    floor: [{ kind: 'medal', hues: [0x8c90b8, 0xd8e0ff, 0x444c80], points: 6 }, { kind: 'rug', hues: [0x2c3868, 0x5c6494, 0xd0d8f0] }],
  },
  duskHour: {
    mood: { ...LIT, sun: 0xf0ffe8, sky: 0x84a898, ground: 0x4c4c44, ambient: 1.55, lantern: 9 }, deep: [0x04100c, 0x2c6450],
    walls: [gears, lancet(0x90f0c0, 0.24), sconce(0xffc878), pipes, banner(0x1c4c40, 0xe0c060), gears], step: 2.4, trim: 'duskFace', edges: [[0.14, rubble('duskFace')], [0.08, wax(0xffc878)]],
    floor: [{ kind: 'medal', hues: [0x7c8c88, 0xd8b050, 0x2c5048], points: 12 }, { kind: 'rug', hues: [0x1c4840, 0x4a2c48, 0xd0a850] }],
  },
  duskCrown: {
    mood: { ...LIT, sun: 0xffe8e8, sky: 0xb07c98, ground: 0x5c3c48, ambient: 1.6, lantern: 9 }, deep: [0x140410, 0x781c44],
    walls: [lancet(0xff6080, 0.28), banner(0x8a1c38, 0xf0c860), sconce(0xffb868), curtains(0x6a1430, 0xc070ff), banner(0x8a1c38, 0xf0c860)], step: 2.3, trim: 'duskFace', edges: [[0.12, rubble('duskFace')], [0.08, wax(0xffb868)], [0.04, papers]],
    floor: [{ kind: 'rug', hues: [0x7a1830, 0x2c1c48, 0xe0b050] }, { kind: 'medal', hues: [0x8c7890, 0xe0a850, 0x641c3c], points: 8 }],
  },
  hollow: {
    mood: caveMood({ sun: 0xf0dcff, sky: 0x8878b8, ground: 0x5a4048, ambient: 1.6 }), deep: [0x0c0418, 0x5a2a88],
    walls: [rib, veins(0xb060ff), rib, cluster(0xb070ff, 5, 1.1), rib, teeth('bone')], step: 2.6, edges: [[0.16, rubble('hollow', 1.3)], [0.12, bones], [0.07, shard(0xb070ff)]],
    caps: [0.1, [0xc080ff, 0x60e0c0]],
  },
  /** the old village: cold lamps, and no wind */
  oldtown: {
    mood: caveMood({ sun: 0xb8ccff, sky: 0x5c78a8, ground: 0x3a3850, ambient: 1.5 }), deep: [0x060a18, 0x2c4468],
    walls: [roots, veins(0x5090d0), rib], step: 4, edges: [[0.18, grow('tuftDry')], [0.12, rubble('stone')]],
  },
  dream: {
    mood: { ...LIT, sun: 0xffe8f0, sky: 0xb0a4e8, ground: 0x8a70a0, ambient: 1.35, sunPower: 1.7, lantern: 5, exposure: 1.06, fog: 0x5a4c98, back: 0x3a3070 }, deep: [0x4a3c88, 0xf0b0c8],
    walls: [daydream(0xffd8a0, 0xffc890), starlets(0xffe8a0, 0xffb0d0, 0xb0c8ff), curtains(0xf0b8cc, 0xfff0c8), daydream(0xa0c8ff, 0x90b8f8), starlets(0xb0c8ff, 0xffe8a0)], step: 2.5, edges: [[0.25, grow('tuftF', 0.42)], [0.12, papers]],
  },
  /** where the player looks for what is wrong: nothing here may be asked about */
  bare: { mood: { ...LIT, ambient: 1.3, lantern: 9 }, deep: [0x0a0418, 0x3a2260] },
  glass: { mood: {}, deep: [0x281c10, 0x7a5c34] },
};

function themeOf(map: MapDef): Theme {
  const { id, theme: t, kind } = map;
  const pick = (): string => {
    if (id === 'dk4n') return 'bare';
    if (id === 'deep2') return 'gloam';
    const dk = /^dk([1-6])/.exec(id)?.[1];
    if (dk) return { 1: 'duskIron', 2: 'duskLamp', 3: 'duskSilver', 4: 'duskHour' }[dk] ?? 'duskCrown';
    if (/^moon/.test(id)) return 'moon';
    if (/^(grotto|cove)/.test(id)) return 'grotto';
    if (/^(mine|deep)/.test(id)) return 'mine';
    if (/^lighthouse/.test(id)) return 'lighthouse';
    if (/^barrow/.test(id)) return 'barrow';
    if (/^well/.test(id)) return 'well';
    if (/^old(brindle|hall)$/.test(id)) return 'oldtown';
    if (id === 'frost_chapel') return 'chapel';
    if (id === 'isle_quiet') return 'quiet';
    if (t === 'vale') return 'glass';
    if (t === 'ash') return 'caldera';
    if (t && t in THEMES) return t;
    return kind === 'tower' ? 'tower' : kind === 'keep' ? 'siege' : 'moss';
  };
  return THEMES[pick()];
}
export const roomMood = (map: MapDef) => themeOf(map).mood;
export const caveCaps = (map: MapDef) => themeOf(map).caps;

// ------------------------------------------------------------------ putting it up

export function dressDungeon(d: Diorama, flags: Set<string>, height: (x: number, y: number) => number) {
  const { map, cells } = d;
  const t = themeOf(map);
  const k = new Kit(d);
  const H = cells.length;
  const W = cells[0].length;
  const floor = (x: number, y: number) => {
    const c = cells[y]?.[x];
    return !!c && !built(c) && c.base !== 'void';
  };
  const taken = new Set<string>();
  const take = (x: number, y: number) => taken.add(`${x},${y}`);
  for (const q of [...map.npcs, ...map.chests, ...map.warps, ...map.triggers, ...(map.objects ?? []), ...(map.gates ?? [])] as { x: number; y: number; w?: number; h?: number }[]) for (let j = 0; j < (q.h ?? 1); j++) for (let i = 0; i < (q.w ?? 1); i++) take(q.x + i, q.y + j);
  const exits = new Set(d.exits.flatMap((e) => e.cells.map((c) => `${c.x},${c.y}`)));

  // the faces of the tall walls, as runs of tiles
  const runs: { x0: number; x1: number; y: number }[] = [];
  for (let y = -1; y < H - 1; y++)
    for (let x = 0; x < W; x++) {
      const ok = (i: number) => !floor(i, y) && floor(i, y + 1) && height(i, y) > 2.35 && !cells[y]?.[i]?.obj && !cells[y + 1][i].obj && !isWater(cells[y + 1][i]) && !isLava(cells[y + 1][i]) && !exits.has(`${i},${y}`) && !taken.has(`${i},${y + 1}`);
      if (!ok(x)) continue;
      const x0 = x;
      while (x + 1 < W && ok(x + 1)) x++;
      runs.push({ x0, x1: x, y });
    }
  const long = [...runs].sort((a, b) => b.x1 - b.x0 - (a.x1 - a.x0))[0];
  let n = 0;
  let falls = 0;
  let turn = 0;
  for (const r of runs) {
    const len = r.x1 - r.x0 + 1;
    const step = t.step ?? 2.5;
    const count = Math.max(1, Math.floor((len + 0.4) / step));
    const bay = (x: number, i: number, mid = false): Bay => ({ x, z: r.y + 1 + (/^cave|^slag|^ice/.test(cells[Math.max(0, r.y)][r.x0].base) ? 0.12 : 0), h: height(Math.floor(x), r.y), i, n: n++, mid, r: hash2(Math.floor(x * 3), r.y, 90) });
    if (t.walls?.length && len >= 1.6)
      for (let i = 0; i < count; i++) {
        const x = r.x0 + ((i + 0.5) * len) / count;
        const mid = r === long && count % 2 === 1 && i === count >> 1;
        const b = bay(x, i, mid);
        // the same on both sides of the middle
        const j = Math.min(i, count - 1 - i) + turn;
        if (mid && t.centre && len > 6) t.centre(k, b);
        else {
          let f = t.walls[j % t.walls.length];
          // moving water and lava are dear, and three of a kind in a row look like a shop window
          if (WET.has(f) && falls++ > 2) f = t.walls.find((o) => !WET.has(o))!;
          f(k, b);
        }
      }
    turn += Math.ceil(count / 2);
  }
  // a moulding along the top and a foot, with posts between the bays, on masonry
  if (t.trim) {
    const m = k.m(t.trim, t.trim === 'gold' || t.trim === 'metal' ? { color: 0xa89898 } : {});
    for (let y = -1; y < H - 1; y++)
      for (let x = 0; x < W; x++) {
        if (floor(x, y) || !floor(x, y + 1) || height(x, y) < 2.35 || cells[y]?.[x]?.obj === 'door' || exits.has(`${x},${y}`)) continue;
        const h = height(x, y);
        k.g.box(m, x + 0.5, h - 0.1, y + 1.03, 1, 0.16, 0.2, { uvJ: x });
        k.g.box(m, x + 0.5, h - 0.42, y + 1.01, 1, 0.07, 0.09, { uvJ: x });
      }
    if (t.trim !== 'gold' && t.trim !== 'metal') for (const r of runs) for (const x of [r.x0, r.x1 + 1]) if (r.x1 - r.x0 > 2) pilaster(t.trim)(k, { x, z: r.y + 1, h: height(Math.min(r.x1, x), r.y), i: 0, n: 0, mid: false, r: 0 });
  }

  // along the foot of the walls
  if (t.edges) {
    let q = 0;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const c = cells[y][x];
        if (!floor(x, y) || c.solid || c.obj || taken.has(`${x},${y}`) || isWater(c) || isLava(c) || /^(bridge|dock|carpet)/.test(c.base)) continue;
        const near = ([[0, -1], [-1, 0], [1, 0]] as const).find(([dx, dy]) => !floor(x + dx, y + dy) && !exits.has(`${x + dx},${y + dy}`));
        if (!near) continue;
        let r = hash2(x, y, 91);
        for (const [p, f] of t.edges) {
          if (r < p) {
            f(k, { x: x + 0.5, z: y + 0.5, dx: near[0], dz: near[1], r: hash2(x, y, 92), n: q++ });
            break;
          }
          r -= p;
        }
      }
  }
  if (t.floor) {
    const spots = openings(W, H, (x, y) => {
      const c = cells[y][x];
      return floor(x, y) && !c.solid && !c.obj && !taken.has(`${x},${y}`) && !isWater(c) && !isLava(c) && !/^(bridge|dock|carpet|lamplit)/.test(c.base);
    }, 5);
    let medals = 0;
    spots.forEach((s, i) => {
      const what = t.floor![i % t.floor!.length];
      // a second one is an echo, a third is wallpaper
      if (what.kind === 'medal' && medals++ > 1) return;
      // round things are square, rugs lie the long way; either leaves a strip of floor all round
      const round = Math.min(s.w - 0.6, s.h - 0.6, 5);
      const [w, h] = what.kind === 'medal' ? [round, round] : what.kind === 'grille' ? [Math.min(3, s.w - 1), Math.min(2, s.h - 1)] : [Math.min(s.w - 1, 6), Math.min(s.h - 1, 3.5)];
      k.add(lay(what, s.x + (s.w - w) / 2, s.y + (s.h - h) / 2, w, h, i * 7 + s.x + 3));
      if (what.kind === 'grille') k.lamp(s.x + s.w / 2, 0.5, s.y + s.h / 2, what.hues[1], 7, 6, 0.15), k.glow(s.x + s.w / 2, 0.25, s.y + s.h / 2, 3, what.hues[1], 0.2);
    });
  }
  k.add(depths(W, H, t.deep));
  k.done();
}

/** The drop round the rooms: mist drifting far below, in pixels, brighter where it is thick. */
export function depths(W: number, H: number, [dark, light]: [number, number]) {
  const m = new THREE.ShaderMaterial({
    depthWrite: false,
    uniforms: { uTime: U.uTime, uA: { value: new THREE.Color(dark) }, uB: { value: new THREE.Color(light) }, uC: { value: new THREE.Vector4(W / 2, H / 2, W / 2 + 3, H / 2 + 3) } },
    vertexShader: `varying vec2 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vP = w.xz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec2 vP; uniform float uTime; uniform vec3 uA,uB; uniform vec4 uC;
      float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 p = floor(vP*8.0)/8.0; vec2 d = vec2(uTime*0.05,uTime*0.03);
        float a = n(p*0.16+d*0.6)*0.55+n(p*0.42-d+3.0)*0.3+n(p*1.1+d*1.7)*0.15; a = smoothstep(0.32,0.78,a); a = floor(a*9.0+h(p)*0.8)/9.0;
        // the rooms throw their shade on it, and far off it is lost in the dark
        vec2 q = abs(vP-uC.xy)-uC.zw; float o = length(max(q,0.0))+min(max(q.x,q.y),0.0);
        float k = smoothstep(-3.0,3.0,o)*0.75+0.25; k *= smoothstep(26.0,8.0,o);
        gl_FragColor = vec4(mix(uA*0.5, mix(uA,uB,a), k),1.0); }`,
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(W + 90, H + 90).rotateX(-Math.PI / 2), m);
  o.position.set(W / 2, -3.6, H / 2);
  o.renderOrder = -5;
  return o;
}
