/** Building parts shared by the towns: textures, windows, doors, roofs of every shape, chimneys, and small things that lean on walls. */
import * as THREE from 'three';
import type { House } from './build';
import { mat, type Geo, type V3 } from './geo';
import { fbm, hash2, rng } from './noise';
import { card, flat, limb, roof, W, type Ctx3 } from './props';
import { blocks, cobble, definePix, dirt, grain, leafCluster, paint, pick, plaster, shingles, type Pix } from './tex';

// ------------------------------------------------------------------ textures. Names start with `t:`; the pale ones are meant to be tinted

const over = (p: Pix, f: (x: number, y: number, i: number) => number | null) => {
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      const i = y * p.w + x;
      const c = f(x, y, i);
      if (c !== null) p.rgb.set([c >> 16, (c >> 8) & 255, c & 255], i * 3);
    }
  return p;
};
/** painted weatherboards */
definePix('t:clap', () =>
  paint(128, 128, 1.1, (x, y) => {
    const row = y >> 3;
    const ly = y & 7;
    const seam = (x + Math.floor(hash2(row, 0, 5) * 128)) % 64 === 0;
    if (ly === 7 || seam) return [0x74706c, 0.05];
    const n = fbm(x / 16, y / 2, 3, 3 + row, 8);
    const worn = fbm(x / 8, y / 8, 3, 61, 16);
    if (worn > 0.7 && n > 0.42) return [pick([0x8a7e70, 0xa09482, 0xb4a894], n, x, y), 0.3];
    return [pick([0xb0aeaa, 0xc8c6c0, 0xdcdad4, 0xecebe6, 0xf8f7f2], 0.45 + n * 0.5 + (ly === 0 ? 0.15 : 0) - (ly === 6 ? 0.25 : 0), x, y), 0.35 + (ly / 8) * 0.5];
  }),
);
/** split shakes, silvered by the weather */
definePix('t:shake', () =>
  paint(256, 256, 1.7, (x, y) => {
    const row = Math.floor(y / 16);
    const off = Math.floor(hash2(row, 1, 8) * 256);
    const px = (x + off) % 256;
    const col = Math.floor(px / 8);
    const wide = hash2(col, row, 9) < 0.45 ? 1 : 0;
    const id = hash2(col - (wide ? 0 : 0), row, 10);
    const lx = px & 7;
    const ly = y & 15;
    const cut = 15 - Math.floor(hash2(col, row, 11) * 4);
    if (ly > cut || (lx === 0 && !wide)) return [0x4c4a4c, 0.05];
    const n = fbm(x / 2, y / 16, 3, 12, 128);
    return [pick([0x6e6a6a, 0x8a8684, 0xa6a19c, 0xc2bcb4, 0xdad4cc, 0xeee9e2], 0.16 + id * 0.42 + n * 0.3 + (ly / 16) * 0.16 + (ly >= cut - 1 ? 0.18 : 0) - (ly < 3 ? 0.28 : 0), x, y), 0.25 + (ly / 16) * 0.6];
  }),
);
/** round clay pantiles, running down the slope */
definePix('t:pantile', () =>
  paint(128, 128, 2, (x, y) => {
    const lx = x & 15;
    const row = Math.floor(((y + ((x >> 4) & 1) * 4) % 128) / 16);
    const ly = (y + ((x >> 4) & 1) * 4) & 15;
    const id = hash2(x >> 4, row, 21);
    const round = Math.sin((lx / 15) * Math.PI);
    if (round < 0.2) return [0x5e3424, 0.05];
    const v = 0.1 + round * 0.4 + id * 0.35 + (ly > 13 ? 0.15 : 0) - (ly < 2 ? 0.4 : 0) + fbm(x / 8, y / 8, 2, 22, 16) * 0.2;
    return [pick([0x6e3a26, 0x924a30, 0xb2603c, 0xca7a4c, 0xdc9664, 0xeab484], v, x, y), round * 0.8 * (ly < 2 ? 0.5 : 1)];
  }),
);
/** whole logs with moss and clay between them */
definePix('t:logs', () =>
  paint(128, 128, 2.2, (x, y) => {
    const ly = y & 15;
    const row = y >> 4;
    const n = fbm(x / 32, y / 2, 3, 31 + row, 4);
    if (ly < 2) return [pick([0x4a5230, 0x647040, 0x8a8a5c], fbm(x / 8, y / 8, 2, 33, 16), x, y), 0.1];
    const round = Math.sin(((ly - 1.5) / 14) * Math.PI);
    const ring = hash2(x >> 2, row, 34) < 0.02;
    return [ring ? 0x3a2416 : pick([0x3c2616, 0x553620, 0x70492c, 0x8a5e3a, 0xa4764c, 0xba9064], round * 0.55 + n * 0.55 - 0.08 - (ly > 12 ? 0.12 : 0), x, y), round];
  }),
);
/** tarred boards standing upright, a batten on every joint */
definePix('t:boards', () =>
  paint(128, 128, 1.5, (x, y) => {
    const lx = x & 15;
    const id = hash2(x >> 4, 0, 41);
    const n = fbm(x / 2, y / 32, 3, 42, 64);
    if (lx < 4) return [pick([0x3a2820, 0x523a2c, 0x6a4c38, 0x80604a], n + (lx === 0 ? -0.3 : 0.1), x, y), 0.9];
    if (lx === 4) return [0x1c1310, 0];
    return [pick([0x2a1c18, 0x3c2a22, 0x4e382c, 0x624838, 0x765846], 0.1 + id * 0.35 + n * 0.55, x, y), 0.3 + n * 0.3];
  }),
);
definePix('t:fieldstone', () => cobble([0x4e4c4c, 0x64625e, 0x7c7870, 0x949084, 0xaca898, 0xc2beae], [0x35322e, 0x454038, 0x4a5234], 51, 20, 1.3));
definePix('t:cob', () => over(plaster([0x9c8a70, 0xb09c80, 0xc2ae92, 0xd2c0a4, 0xe0d2b8], 52), (x, y) => (hash2(x >> 1, y, 53) < 0.012 ? 0x8a744e : null)));
definePix('t:adobe', () => {
  const p = plaster([0xc8c4bc, 0xdcd8d0, 0xeae6de, 0xf6f2ec, 0xfffdf8], 54);
  return over(p, (x, y) => (Math.abs(fbm(x / 32, y / 32, 3, 55, 8) - 0.5) < 0.006 ? 0xc4bcb0 : null));
});
definePix('t:basalt', () => over(blocks([0x1c1a22, 0x302c36, 0x443f48, 0x5a545a, 0x726a6c, 0x8c8480], 56, 32, 16, 2.2), (x, y) => (hash2(x, y, 57) < 0.015 ? 0x8a4a34 : null)));
/** hammered plates, rust running from the rivets */
definePix('t:plates', () =>
  paint(128, 128, 1.4, (x, y) => {
    const row = y >> 5;
    const px = (x + (row & 1) * 16) & 127;
    const lx = px & 31;
    const ly = y & 31;
    const id = hash2(px >> 5, row, 61);
    const n = fbm(x / 16, y / 16, 4, 62, 8);
    if (lx < 2 || ly > 29) return [0x1e1210, 0];
    const rivet = (lx === 5 || lx === 28) && (ly === 4 || ly === 25);
    if (rivet) return [0xc09a80, 1];
    const run = fbm(x / 2, y / 32, 2, 63, 64);
    return [pick([0x38201a, 0x5a3024, 0x78422e, 0x94583a, 0xb0724c, 0x8a7468], n * 0.6 + id * 0.35 + run * 0.35 - 0.2 + (ly < 2 ? 0.2 : 0), x, y), 0.6 + n * 0.2];
  }),
);
/** old thatch, combed downwards, moss in the wet places */
definePix('t:thatch', () =>
  paint(256, 256, 1.4, (x, y) => {
    const n = fbm(x / 2, y / 32, 3, 71, 128);
    const row = (y + Math.floor(fbm(x / 8, 0, 2, 72, 32) * 16)) & 63;
    const moss = fbm(x / 32, y / 32, 4, 73, 8);
    const v = n * 0.95 + (row / 64) * 0.3 - (row < 4 ? 0.4 : 0);
    if (moss > 0.62) return [pick([0x2e3a1e, 0x44542a, 0x5c6c36, 0x78864a], v, x, y), 0.7];
    return [pick([0x4a3a24, 0x685232, 0x866c42, 0xa28654, 0xbca068, 0xd2ba80], v, x, y), n * 0.6 + row / 128];
  }),
);
definePix('t:mossroof', () => {
  const p = shingles([0x2a2c26, 0x3e4034, 0x545442, 0x6a6850, 0x827e62, 0x9a9678], 81);
  return over(p, (x, y, i) => {
    const m = fbm(x / 32, y / 32, 4, 82, 8);
    return m + p.height[i] * 0.1 > 0.56 ? pick([0x26401c, 0x365626, 0x4a6e30, 0x62883c, 0x80a44e], p.height[i] * 0.7 + hash2(x, y, 83) * 0.3, x, y) : null;
  });
});
definePix('t:kilnbrick', () => over(blocks([0x7a5440, 0xa06e50, 0xba8864, 0xcea07a, 0xe0b892, 0xeccca8], 91, 16, 8, 1.4), (x, y) => {
  const row = y >> 3;
  const col = Math.floor(((x + (row & 1 ? 8 : 0)) % 256) / 16);
  const id = hash2(col, row, 92);
  const lx = (x + (row & 1 ? 8 : 0)) & 15;
  if (id < 0.94 || lx < 2 || (y & 7) < 2) return null;
  const pal = [0x3a9a92, 0x58b4a4, 0x2e7a94, 0xc88a2c][Math.floor(id * 1000) % 4];
  return (y & 7) === 2 || lx === 2 ? pal + 0x202020 : pal;
}));
/** panes of every colour in a brass lattice */
const panes = (pal: number[], seed: number) => () =>
  paint(128, 128, 1.2, (x, y) => {
    const u = x & 15;
    const v = y & 31;
    if (u < 2 || v < 2) return [u === 0 || v === 0 ? 0x4a3418 : 0x7e5e2c, 1];
    const c = pal[Math.floor(hash2(x >> 4, y >> 5, seed) * pal.length)];
    const d = (u * 2 + v) % 34;
    const k = d < 4 ? 1.35 : d < 7 ? 1.15 : v > 22 ? 0.78 : 0.95;
    const f = (s: number) => Math.min(255, Math.round(((c >> s) & 255) * k));
    return [(f(16) << 16) | (f(8) << 8) | f(0), 0.3];
  });
definePix('t:panes', panes([0x4aa8a0, 0x68c0b0, 0x3a8a9c, 0x88d0b8, 0xd89a48, 0xc86a58, 0x5a9ac0], 95));
definePix('t:valestone', () => blocks([0x34303c, 0x4a4552, 0x605a66, 0x78707a, 0x90888e, 0xa8a0a2], 101, 32, 16, 1.8));
definePix('t:slates', () => shingles([0x1e1c28, 0x302e3e, 0x444254, 0x5a586a, 0x727080, 0x908e9a], 102));
definePix('t:weave', () =>
  paint(64, 64, 0.8, (x, y) => {
    const n = fbm(x / 16, y / 16, 3, 105, 4);
    const w = ((x + y) & 1) * 0.12;
    return [pick([0xa8a098, 0xc4beb4, 0xdcd8ce, 0xf0ece4, 0xfffcf6], 0.35 + n * 0.5 + w, x, y), 0.5 + w];
  }),
);
/** a fishing net: mostly holes */
definePix('t:net', () => {
  const p = paint(64, 64, 1, (x, y) => {
    const a = (x + y) & 7;
    const b = (x - y + 64) & 7;
    const on = a === 0 || b === 0;
    return [a === 0 && b === 0 ? 0xd8c49a : 0xa88e62, 0.5, on ? 255 : 0];
  });
  return p;
});
/** cordwood seen end on */
definePix('t:cord', () =>
  paint(64, 64, 2, (x, y) => {
    const row = y >> 4;
    const px = (x + (row & 1) * 8) & 63;
    const dx = (px & 15) - 7.5;
    const dy = (y & 15) - 7.5;
    const id = hash2(px >> 4, row, 111);
    const d = Math.hypot(dx, dy) / (6.6 + id);
    if (d > 1) return [0x1a120c, 0];
    if (d > 0.84) return [0x4a3424, 0.8];
    const ring = Math.sin(d * 14 + id * 6) * 0.12;
    return [pick([0x9a7044, 0xb88a56, 0xd0a66e, 0xe2c08a], 0.3 + id * 0.45 + ring, x, y), 0.6];
  }),
);
// roads
definePix('t:setts', () => cobble([0x5e6268, 0x747a7e, 0x8c9090, 0xa4a6a2, 0xbcbab0, 0xd0ccbe], [0x4a463e, 0x5e5848, 0x8a7c5c], 121, 30, 1.5));
definePix('t:snowpath', () => dirt([0x5c6478, 0x727c92, 0x8a96ac, 0xa4b0c4, 0xbecadb, 0xd6e0ec], [0x4a4c58, 0x626470, 0x7c808c], 122, 0.1));
definePix('t:shellpath', () => dirt([0xb09468, 0xc4aa7c, 0xd6be92, 0xe4d0a8, 0xf0e2c0, 0xfaf0d8], [0xd8a89a, 0xe8c8b8, 0xf6ece0, 0xffffff], 123, 0.3));
definePix('t:brickpath', () => over(blocks([0x5e3a2c, 0x8a5640, 0xa26a4e, 0xb88062, 0xcc9878, 0xdcb090], 124, 16, 8, 1.3), (x, y) => (fbm(x / 16, y / 16, 3, 125, 16) > 0.64 ? pick([0xa08868, 0xb89e7c, 0xccb494], hash2(x, y, 126), x, y) : null)));
definePix('t:flags', () => cobble([0x443e48, 0x5a535c, 0x706870, 0x887e84, 0xa09698, 0xb8aeac], [0x4a3a24, 0x6a4c28, 0x8a5a2c], 127, 14, 1.2));
definePix('t:clinker', () => dirt([0x4c4442, 0x605654, 0x766a66, 0x8c7e78, 0xa2948c, 0xb8aaa0], [0x1c181c, 0x2c262a, 0x463c3e, 0x7a4a38], 128, 0.3));
definePix('t:peatpath', () => dirt([0x3c3630, 0x504840, 0x665c50, 0x7c7060, 0x928674, 0xa89c88], [0x4a4a44, 0x64645c, 0x808074, 0x9c9c8c], 129, 0.34));
definePix('t:mud', () => dirt([0x3a2c28, 0x4c3a32, 0x604a3e, 0x745a4a, 0x886c58, 0x9c806a], [0x5a3e24, 0x7a5630, 0x9a7040], 130, 0.16));
definePix('t:leaflitter', () => over(dirt([0x382c1c, 0x4a3c24, 0x5c4c2c, 0x706036, 0x847444, 0x988854], [0x4a5430, 0x64703c, 0x7c8a4a], 131, 0.2), (x, y) => (hash2(x >> 1, y >> 1, 132) < 0.05 ? [0x8a5a2c, 0x6a7a34, 0xa07838][(x >> 1) % 3] : null)));
definePix('leafIvyR', () => leafCluster(48, [0x4a1418, 0x6e1e20, 0x942c26, 0xb8442c, 0xd06838, 0xe09050], 141, 80, 4, 4));
definePix('t:beam', () => grain([0x3a3230, 0x4e4440, 0x645850, 0x7a6c62, 0x908276], 142, 'x'));

export const LEAN = 0.62;

// ------------------------------------------------------------------ parts

const kc = new THREE.Color();
/** Everything `f` adds comes out in this colour: pale textures take it on, and no new material is needed. */
export function tint<T>(g: Geo, hex: number, f: () => T): T {
  const was = g.tint;
  kc.setHex(hex);
  g.tint = [was[0] * kc.r, was[1] * kc.g, was[2] * kc.b];
  const v = f();
  g.tint = was;
  return v;
}
/** Adds things that throw no shadow. */
export function quiet<T>(g: Geo, f: () => T): T {
  const was = g.cast;
  g.cast = false;
  const v = f();
  g.cast = was;
  return v;
}
export const PLAIN = () => flat(0xffffff);
/** a small box in any colour, all of one material */
export const cube = (g: Geo, hex: number, x: number, y: number, z: number, w: number, h: number, d: number) => tint(g, hex, () => g.box(PLAIN(), x, y, z, w, h, d));
export const clothM = () => W('t:weave', { double: true, wind: 'leaf' });
export const lampM = () => flat(0x402000, 0xffb450);
export const litGlass = (c: Ctx3) => flat(0x503818, c.night ? 0xffb860 : 0xc88a48);

/** A flat many-sided face, corners anticlockwise as seen from outside, with its texture laid along `u`. */
export function face(g: Geo, m: THREE.Material, p: V3[], u: V3, o: { shade?: number | ((p: V3) => number); n?: V3 } = {}) {
  const b = g.buf(m);
  const a = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]];
  const e = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
  let n: V3 = [a[1] * e[2] - a[2] * e[1], a[2] * e[0] - a[0] * e[2], a[0] * e[1] - a[1] * e[0]];
  const l = Math.hypot(...n) || 1;
  n = [n[0] / l, n[1] / l, n[2] / l];
  const v: V3 = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]];
  const uv = (q: V3): [number, number] => [(q[0] * u[0] + q[1] * u[1] + q[2] * u[2]) / b.size[0], (q[0] * v[0] + q[1] * v[1] + q[2] * v[2]) / b.size[1]];
  const s = (q: V3) => (typeof o.shade === 'function' ? o.shade(q) : (o.shade ?? 1));
  for (let i = 1; i + 1 < p.length; i++) g.tri(b, [p[0], p[i], p[i + 1]], o.n ?? n, [uv(p[0]), uv(p[i]), uv(p[i + 1])], [s(p[0]), s(p[i]), s(p[i + 1])]);
}
export type P2 = [number, number];
/** A cut-out shape facing the camera, `z0` to `z1` thick; corners anticlockwise. */
export function slab(g: Geo, m: THREE.Material, pts: P2[], z0: number, z1: number, shade: number | ((p: V3) => number) = 1) {
  face(g, m, pts.map(([x, y]) => [x, y, z1] as V3), [1, 0, 0], { shade });
  for (let i = 0; i < pts.length; i++) {
    const [a, b] = [pts[i], pts[(i + 1) % pts.length]];
    if (b[0] > a[0] + 0.001 && Math.abs(b[1] - a[1]) < 0.001) continue; // undersides
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    face(g, m, [[a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1]], [(b[0] - a[0]) / l, (b[1] - a[1]) / l, 0], { shade: typeof shade === 'number' ? shade * 0.92 : 0.92 });
  }
}
export type Shape = 'rect' | 'round' | 'point' | 'circle';
/** Outline of a window or door standing on (cx, y). */
export function outline(cx: number, y: number, w: number, h: number, kind: Shape): P2[] {
  const r = w / 2;
  if (kind === 'circle') return [...Array(12)].map((_, k) => [cx + Math.cos((k / 12) * Math.PI * 2) * r, y + r + Math.sin((k / 12) * Math.PI * 2) * r] as P2);
  if (kind === 'rect') return [[cx - r, y], [cx + r, y], [cx + r, y + h], [cx - r, y + h]];
  if (kind === 'point') {
    const s = y + h - r * 1.5;
    return [[cx - r, y], [cx + r, y], [cx + r, s], [cx + r * 0.72, s + r * 0.8], [cx, y + h], [cx - r * 0.72, s + r * 0.8], [cx - r, s]];
  }
  const s = y + h - r;
  return [[cx - r, y], [cx + r, y], ...[0, 1, 2, 3, 4, 5, 6].map((k) => [cx + Math.cos((k / 6) * Math.PI) * r, s + Math.sin((k / 6) * Math.PI) * r] as P2)];
}

export interface Win {
  shape?: Shape;
  w?: number;
  h?: number;
  frame?: THREE.Material;
  frameHex?: number;
  glass?: THREE.Material;
  /** bars: across and up */
  bars?: [number, number];
  shutter?: number;
  flowers?: number[];
  sill?: boolean;
  glow?: boolean;
}
function window3_(c: Ctx3, cx: number, y: number, z: number, o: Win = {}) {
  const { g } = c;
  const w = o.w ?? 0.5;
  const h = o.shape === 'circle' ? w : (o.h ?? 0.6);
  const fr = o.frame ?? W('timberH');
  const k = 0.075;
  const hex = o.frameHex ?? 0xffffff;
  tint(g, hex, () => slab(g, fr, outline(cx, y - k, w + k * 2, h + k * 2, o.shape ?? 'rect'), z - 0.05, z + 0.05));
  slab(g, o.glass ?? litGlass(c), outline(cx, y, w, h, o.shape ?? 'rect'), z, z + 0.062);
  const [bx, by] = o.bars ?? [1, 1];
  tint(g, hex, () => {
    for (let i = 1; i <= bx; i++) g.box(fr, cx - w / 2 + (w * i) / (bx + 1), y, z + 0.06, 0.04, h * (o.shape && o.shape !== 'rect' ? 0.95 : 1), 0.04);
    for (let i = 1; i <= by; i++) g.box(fr, cx, y + ((o.shape === 'circle' ? h : h * 0.9) * i) / (by + 1), z + 0.06, w, 0.04, 0.04);
    if (o.sill !== false) g.box(fr, cx, y - k - 0.04, z + 0.07, w + 0.24, 0.06, 0.16);
  });
  if (o.shutter !== undefined) tint(g, o.shutter, () => {
    for (const s of [-1, 1]) g.box(W('t:clap'), cx + s * (w / 2 + 0.17), y - 0.03, z + 0.035, 0.19, h + 0.06, 0.05);
  });
  if (o.flowers) {
    g.box(W('timberH'), cx, y - 0.2, z + 0.13, w + 0.2, 0.14, 0.18);
    for (let q = 0; q < 6; q++) {
      const fx = cx - w / 2 - 0.02 + (q / 5) * (w + 0.04);
      cube(g, 0x3e6a2c, fx, y - 0.08, z + 0.14, 0.12, 0.09, 0.14);
      cube(g, o.flowers[Math.floor(hash2(q, Math.round(cx * 4), 5) * o.flowers.length)], fx + 0.02, y - 0.02 + hash2(q, 3) * 0.06, z + 0.16, 0.09, 0.09, 0.1);
    }
  }
  if (c.night && o.glow !== false) c.glow(cx, y + h * 0.5, z + 0.16, 1.7, 0xffa040, 0.36);
}

export interface Door {
  shape?: Shape;
  hex?: number;
  /** planks (`lumber`) or painted boards */
  m?: THREE.Material;
  frame?: THREE.Material;
  frameHex?: number;
  w?: number;
  h?: number;
  step?: THREE.Material;
  iron?: boolean;
}
function door3_(c: Ctx3, cx: number, y: number, z: number, o: Door = {}) {
  const { g } = c;
  const w = o.w ?? 0.68;
  const h = o.h ?? 1.3;
  const sh = o.shape ?? 'rect';
  tint(g, o.frameHex ?? 0xffffff, () => slab(g, o.frame ?? W('timber'), outline(cx, y - 0.02, w + 0.28, h + 0.16, sh), z - 0.1, z + 0.1));
  slab(g, flat(0x140c08), outline(cx, y, w + 0.05, h + 0.02, sh), z, z + 0.104);
  tint(g, o.hex ?? 0xb08060, () => slab(g, o.m ?? W('lumber'), outline(cx, y + 0.01, w, h, sh), z, z + 0.115));
  if (o.iron !== false) for (const yy of [0.3, h * 0.72]) cube(g, 0x4a4442, cx - 0.03, y + yy, z + 0.12, w * 0.86, 0.06, 0.02);
  g.box(W('gold'), cx + w * 0.33, y + h * 0.46, z + 0.135, 0.07, 0.07, 0.04);
  g.box(o.step ?? W('stone'), cx, y - 0.1, z + 0.2, w + 0.36, 0.14, 0.34);
}
/** a lamp on a bracket beside a door; the one light a house gives by night */
function doorLamp_(c: Ctx3, x: number, y: number, z: number, o: { hex?: number; round?: boolean; light?: boolean; m?: THREE.Material } = {}) {
  const { g } = c;
  cube(g, 0x3a3430, x, y + 0.3, z + 0.02, 0.05, 0.05, 0.22);
  const m = o.m ?? lampM();
  if (o.round) g.rock(m, x, y + 0.14, z + 0.12, 0.1, 0.12, 0.1, 1, 0);
  else g.box(m, x, y + 0.04, z + 0.12, 0.12, 0.18, 0.12);
  cube(g, 0x3a3430, x, y + 0.23, z + 0.12, 0.17, 0.04, 0.17);
  const col = o.hex ?? 0xffa648;
  c.glow(x, y + 0.13, z + 0.18, 1.2, col, c.night ? 0.6 : 0.26);
  if (c.night && o.light !== false) c.emit({ x: x - 0.1, y: y + 0.15, z: z + 0.5, color: col, power: 6, range: 6, flicker: 0.12 });
}

/** A roof or drift as a height field over a rectangle, `n` its fineness, with a rim that shows how thick it lies. */
export function shell(g: Geo, m: THREE.Material, x0: number, x1: number, z0: number, z1: number, n: [number, number], h: (x: number, z: number) => number, o: { rim?: number; shade?: (x: number, z: number, y: number) => number; hue?: (x: number, z: number) => [number, number, number]; vy?: number; hole?: (x: number, z: number) => boolean } = {}) {
  const b = g.buf(m);
  const [nx, nz] = n;
  const X = (i: number) => x0 + ((x1 - x0) * i) / nx;
  const Z = (j: number) => z0 + ((z1 - z0) * j) / nz;
  const P: V3[] = [];
  const N: V3[] = [];
  const e = 0.03;
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const [x, z] = [X(i), Z(j)];
      const y = h(x, z);
      P.push([x, y, z]);
      const [xa, xb] = [Math.max(x0, x - e), Math.min(x1, x + e)];
      const [za, zb] = [Math.max(z0, z - e), Math.min(z1, z + e)];
      const dx = (h(xb, z) - h(xa, z)) / (xb - xa);
      const dz = (h(x, zb) - h(x, za)) / (zb - za);
      const l = Math.hypot(dx, 1, dz);
      N.push([-dx / l, 1 / l, -dz / l]);
    }
  const kv = o.vy ?? 1.2;
  const put = (k: number) => {
    const [p, q] = [P[k], N[k]];
    b.pos.push(...p);
    b.nor.push(...q);
    b.uv.push(p[0] / b.size[0], (p[2] * kv) / b.size[1]);
    const s = o.shade ? o.shade(p[0], p[2], p[1]) : 1;
    const t = o.hue ? o.hue(p[0], p[2]) : [1, 1, 1];
    b.col.push(s * t[0] * g.tint[0], s * t[1] * g.tint[1], s * t[2] * g.tint[2]);
  };
  const w = nx + 1;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      if (o.hole?.(X(i + 0.5), Z(j + 0.5))) continue;
      const a = j * w + i;
      // split along the shorter fold, so ridges stay clean
      if (Math.abs(P[a][1] - P[a + w + 1][1]) < Math.abs(P[a + 1][1] - P[a + w][1])) for (const k of [a, a + w, a + w + 1, a, a + w + 1, a + 1]) put(k);
      else for (const k of [a, a + w, a + 1, a + 1, a + w, a + w + 1]) put(k);
    }
  if (o.rim) {
    const rim = (k0: number, k1: number, nn: V3) => {
      const [p, q] = [P[k0], P[k1]];
      const l = Math.hypot(q[0] - p[0], q[2] - p[2]);
      const lo = (v: V3): V3 => [v[0], v[1] - o.rim!, v[2]];
      g.tri(b, [p, lo(p), lo(q)], nn, [[0, 0], [0, o.rim! / b.size[1]], [l / b.size[0], o.rim! / b.size[1]]], [0.95, 0.62, 0.62]);
      g.tri(b, [p, lo(q), q], nn, [[0, 0], [l / b.size[0], o.rim! / b.size[1]], [l / b.size[0], 0]], [0.95, 0.62, 0.95]);
    };
    for (let i = 0; i < nx; i++) {
      rim(nz * w + i, nz * w + i + 1, [0, 0.1, 1]);
    }
    for (let j = 0; j < nz; j++) {
      rim((j + 1) * w + nx, j * w + nx, [1, 0.1, 0]);
      rim(j * w, (j + 1) * w, [-1, 0.1, 0]);
    }
  }
}

/** A gable that faces the camera: a roof whose ridge runs back into the house. */
export function frontGable(g: Geo, m: THREE.Material, trim: THREE.Material, cx: number, w: number, zBack: number, zFront: number, y: number, rise: number, wall: THREE.Material) {
  g.push(cx, 0, 0, Math.PI / 2);
  roof(g, m, trim, -zFront, -zBack, -w / 2, w / 2, y, rise, wall);
  g.pop();
}
/** Four slopes meeting in a short ridge. */
export function hipRoof(g: Geo, m: THREE.Material, trim: THREE.Material, x0: number, x1: number, z0: number, z1: number, y: number, rise: number, run: number) {
  const zc = (z0 + z1) / 2;
  const [a, b]: V3[] = [[x0 + run, y + rise, zc], [x1 - run, y + rise, zc]];
  const s = (p: V3) => (p[1] > y + 0.01 ? 1.06 : 0.92);
  face(g, m, [a, [x0, y, z1], [x1, y, z1], b], [1, 0, 0], { shade: s });
  face(g, m, [b, [x1, y, z0], [x0, y, z0], a], [-1, 0, 0], { shade: s });
  face(g, m, [b, [x1, y, z1], [x1, y, z0]], [0, 0, -1], { shade: s });
  face(g, m, [a, [x0, y, z0], [x0, y, z1]], [0, 0, 1], { shade: s });
  g.box(trim, (x0 + x1) / 2, y - 0.1, z1 - 0.04, x1 - x0, 0.1, 0.07);
  for (const x of [x0 + 0.03, x1 - 0.03]) g.box(trim, x, y - 0.1, zc, 0.07, 0.1, z1 - z0);
  if (b[0] > a[0] + 0.05) g.box(trim, (a[0] + b[0]) / 2, y + rise - 0.03, zc, b[0] - a[0] + 0.1, 0.09, 0.13);
  for (const [t, c] of [[a, [x0, y, z1]], [b, [x1, y, z1]]] as [V3, V3][]) limb(g, trim, [c[0], c[1] + 0.02, c[2]], [t[0], t[1] + 0.02, t[2]], 0.05, 0.05, 4);
  face(g, trim, [[x0, y - 0.01, z1], [x0, y - 0.01, z0], [x1, y - 0.01, z0], [x1, y - 0.01, z1]], [1, 0, 0]);
}

export interface Hs {
  c: Ctx3;
  g: Geo;
  h: House;
  /** which house of the town */
  i: number;
  r: () => number;
  seed: number;
  x0: number;
  x1: number;
  zb: number;
  zf: number;
  y: number;
  /** height of the walls */
  top: number;
  cx: number;
  zc: number;
  storeys: number;
  /** middle of the door, or NaN */
  door: number;
  bays: { x: number; y: number; kind: 'wall' | 'window' | 'door' }[];
  puff(x: number, y: number, z: number): void;
}
export function measure(c: Ctx3, h: House, i: number, seed: number, o: { front?: number; wall?: number } = {}): Hs {
  const storeys = Math.max(1, h.f1 - h.f0 + 1);
  const wallH = o.wall ?? 0.35 + 1.62 * storeys;
  const zf = h.f1 + (o.front ?? 0.62);
  const zb = h.y0 + 0.25;
  const [x0, x1] = [h.x0 + 0.12, h.x1 - 0.12];
  const y = Math.min(c.h(x0, zf), c.h(x1, zf)) - 0.05;
  const door = h.face.find((f) => f.kind === 'door');
  const bays = [...h.face.map((f) => ({ ...f, y: h.f1 })), ...h.upper].map((f) => ({ x: f.x + 0.5, y: y + 0.36 + (h.f1 - f.y) * 1.62, kind: f.kind }));
  return { c, g: c.g, h, i, r: rng(seed * 31 + 7), seed, x0, x1, zb, zf, y, top: y + wallH, cx: (x0 + x1) / 2, zc: (zb + zf) / 2, storeys, door: door ? door.x + 0.5 : NaN, bays, puff: (x, yy, z) => (c as Ctx3 & { smoke?: V3[] }).smoke?.push([x, yy, z]) };
}
/** plinth and walls */
export function body(q: Hs, base: THREE.Material, wall: THREE.Material, wallHex = 0xffffff, plinth = 0.36) {
  const { g, x0, x1, zb, zf, y, top } = q;
  g.box(base, (x0 + x1) / 2, y - 0.3, (zb + zf) / 2, x1 - x0 + 0.14, plinth + 0.3, zf - zb + 0.14);
  tint(g, wallHex, () => g.box(wall, (x0 + x1) / 2, y + plinth - 0.06, (zb + zf) / 2, x1 - x0, top - y - plinth + 0.06, zf - zb, { shade: (_x, yy) => (yy < y + 0.4 ? 0.72 : yy > top - 0.05 ? 0.76 : 1) }));
}
export function stack(q: Hs, m: THREE.Material, x: number, z: number, y0: number, h: number, w = 0.5, o: { crook?: number; pot?: boolean; hex?: number; glow?: number } = {}) {
  const { g } = q;
  const half = h * 0.55;
  tint(g, o.hex ?? 0xffffff, () => {
    g.box(m, x, y0, z, w, half, w * 0.9);
    g.push(x + (o.crook ?? 0) * 0.4, y0 + half, z, (o.crook ?? 0) * 0.5, 1, 0, -(o.crook ?? 0) * 0.35);
    g.box(m, 0, -0.04, 0, w * 0.88, h - half, w * 0.8);
    g.box(m, 0, h - half - 0.05, 0, w * 1.16, 0.13, w * 1.05);
    g.pop();
  });
  const tx = x + (o.crook ?? 0) * 0.62;
  const ty = y0 + h + 0.05;
  if (o.pot) for (const s of [-1, 1]) g.lathe(W('clay'), tx + s * w * 0.24, ty, z, [[0.1, 0], [0.08, 0.26], [0.1, 0.3]], 7);
  else g.box(flat(0x1a1412, o.glow), tx, ty + 0.005, z, w * 0.62, 0.03, w * 0.56);
  if (o.glow) q.c.glow(tx, ty + 0.2, z, 1.5, o.glow, 0.45);
  q.puff(tx, ty + (o.pot ? 0.35 : 0.12), z);
}

// ------------------------------------------------------------------ things that stand against a wall, in the 0.36 of a tile before it

export type Leaner = (q: Hs, x: number, z: number, r: () => number) => void;
export const LEANERS = {
  barrel: ((q, x, z) => {
    const g = q.g;
    g.lathe(W('lumber'), x, q.y + 0.03, z + 0.17, [[0.13, 0], [0.165, 0.18], [0.165, 0.28], [0.13, 0.46], [0.01, 0.46]], 9, { uvW: 2 });
    for (const y of [0.08, 0.34]) g.lathe(W('metal', { color: 0x9a8f88 }), x, q.y + 0.03 + y, z + 0.17, [[0.158, 0], [0.168, 0.03], [0.16, 0.05]], 9);
  }) as Leaner,
  crates: ((q, x, z, r) => {
    q.g.box(W('lumberH'), x - 0.12, q.y + 0.03, z + 0.17, 0.34, 0.32, 0.3);
    q.g.box(W('timberH'), x - 0.12, q.y + 0.33, z + 0.17, 0.37, 0.03, 0.33);
    if (r() < 0.6) q.g.box(W('lumberH'), x + 0.18, q.y + 0.03, z + 0.18, 0.24, 0.22, 0.24);
  }) as Leaner,
  pots: ((q, x, z, r) => {
    for (const [dx, s] of [[-0.16, 1], [0.15, 0.8]]) {
      q.g.lathe(W('clay'), x + dx, q.y + 0.03, z + 0.17, [[0.09 * s, 0], [0.13 * s, 0.2 * s], [0.15 * s, 0.22 * s], [0.11 * s, 0.2 * s]], 8);
      const m = W('leafB', { cut: true, wind: 'leaf' });
      for (let k = 0; k < 4; k++) card(q.g, m, x + dx + (r() - 0.5) * 0.12, q.y + 0.34 * s + r() * 0.1, z + 0.2, 0.3 * s, k * 1.6, 0.4, [0, 0.6, 0.6], 0.85 + r() * 0.2);
      if (r() < 0.6) for (let k = 0; k < 4; k++) cube(q.g, [0xe04848, 0xf0c040, 0xf0f0f0, 0xd070c0][Math.floor(r() * 4)], x + dx + (r() - 0.5) * 0.2, q.y + 0.36 * s + r() * 0.12, z + 0.24, 0.06, 0.06, 0.06);
    }
  }) as Leaner,
  wood: ((q, x, z) => q.g.box({ side: W('bark'), top: W('bark'), front: W('t:cord') }, x, q.y + 0.03, z + 0.16, 0.86, 0.5, 0.28)) as Leaner,
  bench: ((q, x, z) => {
    q.g.box(W('lumberH'), x, q.y + 0.28, z + 0.18, 0.8, 0.06, 0.24);
    for (const s of [-1, 1]) q.g.box(W('timber'), x + s * 0.32, q.y, z + 0.18, 0.08, 0.28, 0.2);
  }) as Leaner,
  sacks: ((q, x, z) => {
    for (const [dx, dy, s] of [[-0.17, 0, 1], [0.15, 0, 0.95], [0, 0.2, 0.9]]) tint(q.g, 0xc8b088, () => q.g.rock(W('t:weave'), x + dx, q.y + 0.08 + dy, z + 0.17, 0.19 * s, 0.17 * s, 0.14 * s, Math.round(dx * 90 + 40), 0));
  }) as Leaner,
  nets: ((q, x, z) => {
    q.g.quad(W('t:net', { cut: true }), [x - 0.42, q.y + 1.5, z + 0.05], [x + 0.42, q.y + 1.42, z + 0.05], [x + 0.36, q.y + 0.52, z + 0.16], [x - 0.36, q.y + 0.44, z + 0.16], { uv: [0, 0, 1, 1] });
    for (let k = 0; k < 5; k++) q.g.rock(PLAIN(), x - 0.36 + k * 0.18, q.y + 1.44 - Math.abs(k - 2) * -0.02, z + 0.09, 0.055, 0.055, 0.05, k, 0);
  }) as Leaner,
  oars: ((q, x, z) => {
    for (const s of [-1, 1]) {
      limb(q.g, W('lumber'), [x + s * 0.14, q.y + 0.03, z + 0.24], [x - s * 0.1, q.y + 1.5, z + 0.05], 0.025, 0.025, 4);
      cube(q.g, 0x5a86a8, x - s * 0.105, q.y + 1.32, z + 0.06, 0.13, 0.34, 0.03);
    }
  }) as Leaner,
  broom: ((q, x, z) => {
    limb(q.g, W('lumber'), [x, q.y + 0.2, z + 0.2], [x + 0.12, q.y + 1.1, z + 0.05], 0.02, 0.02, 4);
    q.g.lathe(W('t:thatch'), x - 0.02, q.y + 0.02, z + 0.21, [[0.11, 0], [0.06, 0.2], [0.03, 0.26]], 6);
  }) as Leaner,
  cat: ((q, x, z, r) => cat(q.c, x, q.y + 0.03, z + 0.2, [0x3a3438, 0xc87a34, 0xd8d0c4, 0x7a7068][Math.floor(r() * 4)])) as Leaner,
  mushrooms: ((q, x, z, r) => {
    for (let k = 0; k < 5; k++) {
      const [px, s] = [x - 0.3 + k * 0.15, 0.5 + r() * 0.6];
      cube(q.g, 0xe8dcc4, px, q.y + 0.02, z + 0.14 + r() * 0.12, 0.05 * s, 0.16 * s, 0.05 * s);
      tint(q.g, [0xc84030, 0xd89a4a, 0xb86a3a][k % 3], () => q.g.lathe(PLAIN(), px, q.y + 0.14 * s, z + 0.2, [[0.11 * s, 0], [0.09 * s, 0.06 * s], [0, 0.11 * s]], 7));
    }
  }) as Leaner,
  peat: ((q, x, z) => {
    for (let j = 0; j < 4; j++) for (let k = 0; k < 4 - (j >> 1); k++) cube(q.g, [0x3a2a20, 0x4a3628, 0x30231c][(j + k) % 3], x - 0.3 + k * 0.2 + (j & 1) * 0.08, q.y + 0.03 + j * 0.12, z + 0.16, 0.18, 0.11, 0.26);
  }) as Leaner,
  reeds: ((q, x, z) => {
    for (const dx of [-0.2, 0.02, 0.22]) tint(q.g, 0xd8c898, () => q.g.lathe(W('t:thatch'), x + dx, q.y + 0.02, z + 0.18, [[0.12, 0], [0.07, 0.42], [0.13, 0.86], [0, 0.9]], 7, { uvW: 1 }));
  }) as Leaner,
  jars: ((q, x, z) => {
    for (const [dx, s, hex] of [[-0.18, 1, 0xffffff], [0.16, 0.78, 0xa8c8e0]]) tint(q.g, hex, () => q.g.lathe(W('clay'), x + dx, q.y + 0.02, z + 0.18, [[0.07 * s, 0], [0.16 * s, 0.2 * s], [0.15 * s, 0.34 * s], [0.07 * s, 0.46 * s], [0.1 * s, 0.52 * s]], 9));
  }) as Leaner,
  slag: ((q, x, z) => {
    for (let k = 0; k < 5; k++) q.g.rock(W('t:basalt'), x - 0.26 + k * 0.13, q.y, z + 0.17, 0.12, 0.13 + (k % 2) * 0.08, 0.12, k + Math.round(x), 0);
    q.g.rock(flat(0x401008, 0xc84818), x + 0.02, q.y + 0.08, z + 0.24, 0.06, 0.06, 0.05, 3, 0);
  }) as Leaner,
  cullet: ((q, x, z, r) => {
    q.g.box(W('lumberH'), x, q.y + 0.03, z + 0.18, 0.64, 0.24, 0.3);
    for (let k = 0; k < 8; k++) q.g.rock(flat(0x203838, [0x3aa89a, 0x58c0b0, 0xc88838, 0xb85848][k % 4]), x - 0.24 + k * 0.068, q.y + 0.28, z + 0.14 + r() * 0.1, 0.06, 0.08, 0.06, k, 0);
  }) as Leaner,
  bottles: ((q, x, z) => {
    q.g.box(W('timberH'), x, q.y + 0.44, z + 0.12, 0.7, 0.05, 0.2);
    for (let k = 0; k < 5; k++) q.g.lathe(flat(0x203038, [0x2e8a80, 0xb87a2c, 0x3878a0, 0x9a4a4a, 0x5aa068][k]), x - 0.27 + k * 0.135, q.y + 0.49, z + 0.13, [[0.045, 0], [0.05, 0.14], [0.02, 0.2], [0.02, 0.27]], 6);
  }) as Leaner,
  pumpkins: ((q, x, z) => {
    for (const [dx, s] of [[-0.2, 1], [0.08, 0.75], [0.27, 0.55]]) {
      tint(q.g, [0xd87a24, 0xe09838, 0xc86a20][Math.round(s * 4) % 3], () => q.g.lathe(PLAIN(), x + dx, q.y + 0.02, z + 0.18, [[0.08 * s, 0], [0.18 * s, 0.09 * s], [0.17 * s, 0.2 * s], [0.05 * s, 0.26 * s]], 9, { jitter: (a) => 1 + 0.07 * Math.cos(a * 4.5) }));
      cube(q.g, 0x5a6a30, x + dx, q.y + 0.24 * s, z + 0.18, 0.04, 0.08, 0.04);
    }
  }) as Leaner,
  shields: ((q, x, z, r) => shield_(q.c, x, q.y + 1.0, z + 0.05, 0.26, [0xa83a34, 0x3a5a8a, 0xc89a3a, 0x4a7a4a][Math.floor(r() * 4)])) as Leaner,
  sled: ((q, x, z) => {
    for (const s of [-1, 1]) limb(q.g, W('lumber'), [x + s * 0.13, q.y + 0.02, z + 0.24], [x + s * 0.13, q.y + 0.95, z + 0.08], 0.022, 0.022, 4);
    for (let k = 0; k < 5; k++) q.g.box(W('lumberH'), x, q.y + 0.2 + k * 0.15, z + 0.2 - k * 0.026, 0.36, 0.06, 0.03);
  }) as Leaner,
  spears: ((q, x, z) => {
    for (const s of [-0.2, 0, 0.2]) {
      limb(q.g, W('lumber'), [x + s, q.y + 0.03, z + 0.26], [x + s * 0.7, q.y + 1.3, z + 0.1], 0.02, 0.02, 4);
      q.g.lathe(W('metal'), x + s * 0.7, q.y + 1.28, z + 0.1, [[0.05, 0], [0, 0.22]], 4);
    }
  }) as Leaner,
  ivy: ((q, x, z, r) => climb(q.g, x, q.y + 0.2, z, r, 'leafC')) as Leaner,
  redivy: ((q, x, z, r) => climb(q.g, x, q.y + 0.2, z, r, 'leafIvyR', 11)) as Leaner,
  basket: ((q, x, z, r) => {
    tint(q.g, 0xe0c890, () => q.g.lathe(W('t:thatch'), x, q.y + 0.02, z + 0.18, [[0.13, 0], [0.18, 0.2], [0.15, 0.17]], 9));
    for (let k = 0; k < 6; k++) q.g.rock(PLAIN(), x - 0.08 + (k % 3) * 0.08, q.y + 0.22, z + 0.13 + Math.floor(k / 3) * 0.09, 0.05, 0.05, 0.05, k + Math.floor(r() * 9), 1);
  }) as Leaner,
  hay: ((q, x, z) => q.g.box(W('t:thatch'), x, q.y + 0.02, z + 0.17, 0.62, 0.38, 0.3)) as Leaner,
};
export type LeanerName = keyof typeof LEANERS;

export function climb(g: Geo, x: number, y: number, z: number, r: () => number, leaf: string, n = 9) {
  const m = mat(leaf, { cut: true, fade: true, wind: 'leaf' });
  for (let k = 0; k < n; k++) {
    const s = 0.32 + r() * 0.24;
    const px = x + (r() - 0.5) * 0.8 * (1 - k / (n * 1.6));
    const py = y + k * 0.14 + r() * 0.1;
    g.quad(m, [px - s / 2, py + s, z + 0.03], [px + s / 2, py + s, z + 0.07], [px + s / 2, py, z + 0.09], [px - s / 2, py, z + 0.05], { full: true, n: [0, 0.3, 1], shade: 0.78 + r() * 0.34 });
  }
}
/** a cat sitting with its tail round it */
export function cat(c: Ctx3, x: number, y: number, z: number, hex: number, s = 1) {
  const { g } = c;
  tint(g, hex, () => {
    g.lathe(PLAIN(), x, y, z, [[0.1 * s, 0], [0.1 * s, 0.08 * s], [0.055 * s, 0.2 * s], [0, 0.23 * s]], 7);
    g.rock(PLAIN(), x + 0.03 * s, y + 0.25 * s, z + 0.03, 0.065 * s, 0.06 * s, 0.06 * s, 2, 0);
    for (const k of [-1, 1]) g.lathe(PLAIN(), x + 0.03 * s + k * 0.035 * s, y + 0.29 * s, z + 0.03, [[0.022 * s, 0], [0, 0.05 * s]], 4);
    limb(g, PLAIN(), [x - 0.07 * s, y + 0.03, z], [x - 0.17 * s, y + 0.02, z + 0.09 * s], 0.025 * s, 0.02 * s, 4);
  });
}
function shield_(c: Ctx3, x: number, y: number, z: number, r: number, hex: number) {
  const { g } = c;
  const disc = (rr: number, zz: number, m: THREE.Material) => slab(g, m, outline(x, y - rr, rr * 2, 0, 'circle'), z - 0.02, zz);
  disc(r, z + 0.02, W('metal', { color: 0x5a5458 }));
  tint(g, hex, () => disc(r * 0.86, z + 0.03, W('t:clap')));
  disc(r * 0.26, z + 0.06, W('metal'));
}
/** a hanging sign on an iron arm, with a painted emblem */
function shopSign_(c: Ctx3, x: number, y: number, z: number, hex: number, mark: 'bed' | 'pot' | 'sword' | 'fish' | 'horn' | 'flame' | 'bottle' | 'star') {
  const { g } = c;
  cube(g, 0x2e2a2c, x, y + 0.5, z + 0.18, 0.05, 0.05, 0.42);
  for (const s of [-1, 1]) cube(g, 0x2e2a2c, x + s * 0.14, y + 0.4, z + 0.33, 0.02, 0.12, 0.02);
  g.box(W('timberH'), x, y, z + 0.33, 0.46, 0.42, 0.05);
  cube(g, hex, x, y + 0.04, z + 0.35, 0.38, 0.34, 0.03);
  const p = (dx: number, dy: number, w: number, h: number, k = 0xf4e8c8) => cube(g, k, x + dx, y + dy, z + 0.37, w, h, 0.02);
  if (mark === 'bed') p(0, 0.1, 0.26, 0.06), p(-0.12, 0.1, 0.03, 0.16), p(0.03, 0.16, 0.18, 0.06, 0xd8a060);
  else if (mark === 'pot' || mark === 'bottle') p(0, 0.09, 0.14, 0.15), p(0, 0.23, 0.06, 0.08), p(0, 0.3, 0.1, 0.03);
  else if (mark === 'sword') p(0, 0.12, 0.05, 0.22), p(0, 0.13, 0.17, 0.04, 0xe0b040), p(0, 0.07, 0.04, 0.06, 0xe0b040);
  else if (mark === 'fish') p(-0.02, 0.15, 0.2, 0.1), p(0.12, 0.13, 0.06, 0.15), p(-0.08, 0.2, 0.03, 0.03, 0x202020);
  else if (mark === 'horn') p(-0.08, 0.12, 0.06, 0.18), p(0, 0.1, 0.12, 0.06), p(0.09, 0.14, 0.06, 0.1);
  else if (mark === 'flame') p(0, 0.09, 0.14, 0.1, 0xf08030), p(0, 0.17, 0.08, 0.1, 0xf8c040);
  else p(0, 0.17, 0.24, 0.05), p(0, 0.08, 0.05, 0.23), p(0, 0.14, 0.12, 0.11);
}
/** Rope between two points with things hanging from it: lanterns, washing, flags. */
export function rope(g: Geo, a: V3, b: V3, sag: number, n: number, hang?: (x: number, y: number, z: number, k: number, t: number) => void) {
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t];
  const seg = 7;
  tint(g, 0x4a3c30, () => {
    for (let k = 0; k < seg; k++) limb(g, PLAIN(), at(k / seg), at((k + 1) / seg), 0.014, 0.014, 3);
  });
  if (hang) for (let k = 0; k < n; k++) hang(...at((k + 0.5) / n), k, (k + 0.5) / n);
}
export function lanterns(c: Ctx3, a: V3, b: V3, n: number, sag = 0.4, glass?: { m: THREE.Material; hex: number }[]) {
  rope(c.g, a, b, sag, n, (x, y, z, k) => {
    const s = 0.85 + hash2(k, Math.round(x * 3), 7) * 0.4;
    const q = glass?.[k % glass.length];
    cube(c.g, 0x3a3028, x, y - 0.09, z, 0.09 * s, 0.03, 0.09 * s);
    c.g.lathe(q?.m ?? lampM(), x, y - 0.09 - 0.2 * s, z, [[0.045 * s, 0], [0.09 * s, 0.07 * s], [0.085 * s, 0.14 * s], [0.04 * s, 0.2 * s]], 6);
    c.glow(x, y - 0.18, z, 1.1, q?.hex ?? 0xffa648, c.night ? 0.42 : 0.18);
  });
}
/** washing on a line between two points */
export function washing(c: Ctx3, a: V3, b: V3, n: number, hues = [0xf4f0e8, 0xb84a40, 0x5a82b0, 0xe8d8a0, 0x7a9a6a]) {
  const m = clothM();
  rope(c.g, a, b, 0.12, n, (x, y, z, k) => {
    const w = 0.26 + hash2(k, Math.round(x), 3) * 0.16;
    const h = 0.4 + hash2(k, Math.round(x), 4) * 0.3;
    tint(c.g, hues[Math.floor(hash2(k, Math.round(x + z), 5) * hues.length)], () => c.g.quad(m, [x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2 - 0.02, y - h, z + 0.05], [x - w / 2 + 0.02, y - h, z + 0.03]));
  });
}
/** a pole with a long pennant */
export function pennant(c: Ctx3, x: number, y: number, z: number, h: number, hex: number, len = 0.9) {
  limb(c.g, W('timber'), [x, y, z], [x, y + h, z], 0.035, 0.025, 5);
  c.g.rock(W('gold'), x, y + h + 0.03, z, 0.05, 0.06, 0.05, 1, 0);
  tint(c.g, hex, () => c.g.tri(c.g.buf(clothM()), [[x, y + h - 0.02, z], [x, y + h - 0.34, z], [x + len, y + h - 0.2, z + 0.06]], [0, 0.2, 1], [[0, 0], [0, 0.17], [0.45, 0.1]], [1, 1, 0.86]));
}
/** two crows, gulls or the like, sitting */
export function perched(c: Ctx3, x: number, y: number, z: number, hex: number, wing = hex, s = 1, dir = 1) {
  const { g } = c;
  tint(g, hex, () => {
    g.rock(PLAIN(), x, y + 0.09 * s, z, 0.1 * s, 0.07 * s, 0.06 * s, 1, 0);
    g.rock(PLAIN(), x + dir * 0.09 * s, y + 0.17 * s, z, 0.05 * s, 0.05 * s, 0.05 * s, 2, 0);
  });
  cube(g, wing, x - dir * 0.05 * s, y + 0.09 * s, z + 0.04, 0.16 * s, 0.05 * s, 0.05 * s);
  cube(g, 0xe0a040, x + dir * 0.15 * s, y + 0.155 * s, z, 0.05 * s, 0.025, 0.025);
}
type Tail<T> = T extends (c: Ctx3, ...a: infer A) => void ? A : never;
export const window3 = (c: Ctx3, ...a: Tail<typeof window3_>) => quiet(c.g, () => window3_(c, ...a));
export const door3 = (c: Ctx3, ...a: Tail<typeof door3_>) => quiet(c.g, () => door3_(c, ...a));
export const doorLamp = (c: Ctx3, ...a: Tail<typeof doorLamp_>) => quiet(c.g, () => doorLamp_(c, ...a));
export const shopSign = (c: Ctx3, ...a: Tail<typeof shopSign_>) => quiet(c.g, () => shopSign_(c, ...a));
export const shield = (c: Ctx3, ...a: Tail<typeof shield_>) => quiet(c.g, () => shield_(c, ...a));
