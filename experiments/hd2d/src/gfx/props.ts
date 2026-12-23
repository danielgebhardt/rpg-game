/** Everything that stands on the ground, built in 3D from pixel-textured parts. One function per map object. */
import * as THREE from 'three';
import { clamp, hash2, rng } from './noise';
import { definePix, leafCluster, paint, tilePix, tufts } from './tex';
import { Geo, mat, type MatOpts, type V3 } from './geo';
import type { Emitter } from './stage';

export interface Ctx3 {
  g: Geo;
  /** ground height */
  h(x: number, z: number): number;
  emit(e: Emitter): Emitter;
  /** soft additive glow card */
  glow(x: number, y: number, z: number, size: number, color: number, a: number): THREE.Object3D;
  night: boolean;
  indoors: boolean;
}

export interface At {
  x: number;
  z: number;
  /** tile coordinates */
  tx: number;
  ty: number;
  seed: number;
  /** the map's id */
  map: string;
  /** on the Kiln Isle's ground */
  kiln?: boolean;
  /** a colour for crystals */
  tint?: number;
  /** same object on the neighbouring tile? */
  same(dx: number, dy: number): boolean;
  /** open ground on the neighbouring tile? */
  open(dx: number, dy: number): boolean;
}

type Ramp = number[];
const leaf = (name: string, ramp: Ramp, seed: number, n = 70, lw = 5, lh = 3) => definePix(name, () => leafCluster(48, ramp, seed, n, lw, lh));
leaf('leafA', [0x1c3a1c, 0x2a5226, 0x3a6c2e, 0x508838, 0x6ea446, 0x94c05a], 1);
leaf('leafB', [0x203c18, 0x325820, 0x48742a, 0x629034, 0x84ac42, 0xaac858], 2);
leaf('leafC', [0x18342a, 0x22483a, 0x2e6046, 0x3e7a50, 0x56965c, 0x78b06a], 3);
leaf('pineA', [0x12281e, 0x1a3a2a, 0x244e34, 0x32643e, 0x467c48, 0x60945a], 4, 90, 7, 2);
leaf('pineSnow', [0x1c3a3e, 0x2c545a, 0x4a7a80, 0x9cc0d0, 0xdcecf6, 0xffffff], 5, 90, 7, 2);
leaf('leafGold', [0x5a2c14, 0x84421a, 0xae6020, 0xd08428, 0xe8a83a, 0xf8cc5c], 6);
leaf('leafMoor', [0x2a2a22, 0x3c3c2c, 0x504e36, 0x666040, 0x7e744c, 0x968a5c], 7, 46);
leaf('leafGlass', [0x2a6a70, 0x429098, 0x62b4b6, 0x88d4ce, 0xb4ece2, 0xe4fff8], 8, 40, 4, 4);
leaf('leafRose', [0x141018, 0x201a24, 0x2e2632, 0x5a1a2c, 0x8a2438, 0x3a4a34], 9, 60);
leaf('leafWhite', [0x8a92a8, 0xa8b0c4, 0xc4ccdc, 0xdce2ee, 0xf0f4fa, 0xffffff], 10);
leaf('hedge', [0x142a18, 0x1e3c20, 0x2a5028, 0x386632, 0x4c7e3e, 0x66984e], 12, 110, 4, 3);
leaf('coral', [0x6a2440, 0x94344e, 0xbc4c5c, 0xd86c6c, 0xf0948a, 0xffc0ac], 13, 50, 3, 5);
/** one palm frond, stem down the middle, root at the top */
definePix('frond', () => {
  const [w, h] = [32, 64];
  return paint(w, h, 1, (px, py) => {
    const d = Math.abs(px - 15.5);
    const v = py / h;
    const wide = 15.5 * Math.min(1, v * 5 + 0.25) * Math.min(1, (1 - v) * 1.9 + 0.12);
    const slit = (py + Math.floor(d * 1.15)) % 6;
    if (d < 1) return [0x8a9a4a, 0.8, 255];
    if (d > wide || slit < 1.2 + (d / 16) * 1.5) return [0x2c5a34, 0.4, 0];
    const lit = slit > 4 ? 2 : slit > 2.6 ? 1 : 0;
    return [[0x2a5a36, 0x3e7a42, 0x5c9a4c, 0x86ba5c][Math.min(3, lit + (d < 6 ? 1 : 0))], 0.6, 255];
  });
});
const G5 = [0x2c4a22, 0x3e6229, 0x54802f, 0x70a03c, 0x92bc50, 0xb4d468];
definePix('tuftA', () => tufts(24, 8, G5, 21));
definePix('tuftF', () => tufts(24, 8, G5, 22, [[0xd85050, 0xf08070, 0xf8d860], [0xe0b030, 0xf8d858, 0xb06020], [0xb8c8f0, 0xf4f8ff, 0xf0d050], [0xa060c8, 0xc890e8, 0xf8e080]]));
definePix('tuftGold', () => tufts(24, 8, [0x6a4a1c, 0x8a6624, 0xac8430, 0xcca440, 0xe4c25a, 0xf4dc82], 23));
definePix('tuftMoor', () => tufts(24, 8, [0x3a3a28, 0x504e34, 0x68623e, 0x827a4c, 0x9c925e, 0xb8ac74], 24, [[0x6a4a70, 0x8a6a94, 0xb090b8], [0x8a6a7a, 0xa88a98, 0xc8a8b4]]));
definePix('tuftSnow', () => tufts(24, 8, [0x6a7a70, 0x8a9a8c, 0xa8b8b0, 0xc8d8dc, 0xe4eef4, 0xffffff], 25));
definePix('tuftDry', () => tufts(24, 8, [0x4a3a30, 0x64503e, 0x7e664c, 0x98805e, 0xb09a74, 0xc4b08c], 26));
definePix('tuftReed', () => tufts(32, 6, [0x3a4a28, 0x506432, 0x688040, 0x849a50, 0xa0b468, 0xbcc884], 27));
definePix('tuftMoss', () => tufts(24, 8, [0x1c3a30, 0x285242, 0x366c52, 0x4a8860, 0x66a672, 0x8cc48a], 28));

const F = { fade: true } as const;
export const W = (n: string, o: MatOpts = {}) => mat(n, { ...F, ...o });

export const TREES: Record<string, { leaf: string[]; bark: string; kind: 'round' | 'pine' | 'bare' | 'palm'; tint?: number }> = {
  tree: { leaf: ['leafA', 'leafB', 'leafC'], bark: 'bark', kind: 'round' },
  pine: { leaf: ['pineA'], bark: 'bark', kind: 'pine' },
  snowpine: { leaf: ['pineSnow'], bark: 'bark', kind: 'pine' },
  goldtree: { leaf: ['leafGold'], bark: 'bark', kind: 'round' },
  gnarl: { leaf: ['leafMoor'], bark: 'bark', kind: 'round' },
  glasstree: { leaf: ['leafGlass'], bark: 'barkPale', kind: 'round' },
  glasspine: { leaf: ['leafGlass'], bark: 'barkPale', kind: 'pine' },
  whitetree: { leaf: ['leafWhite'], bark: 'barkPale', kind: 'round' },
  deadtree: { leaf: [], bark: 'bark', kind: 'bare' },
  palm: { leaf: ['pineA'], bark: 'bark', kind: 'palm' },
};

/** A card of leaves: faces the camera more or less, but is lit as part of a round crown. */
export function card(g: Geo, m: THREE.Material, x: number, y: number, z: number, s: number, roll: number, tilt: number, n: V3, shade: number) {
  const c = Math.cos(roll) * s * 0.5;
  const d = Math.sin(roll) * s * 0.5;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const P = (a: number, b: number): V3 => [x + a, y + b * ct, z - b * st];
  g.quad(m, P(-c - d, c - d), P(c - d, c + d), P(c + d, -c + d), P(-c + d, -c - d), { full: true, n, shade });
}

export function tree(c: Ctx3, kind: string, x: number, z: number, size: number, seed: number, detail = 1) {
  const t = TREES[kind] ?? TREES.tree;
  const r = rng(seed * 977 + 13);
  const y = c.h(x, z);
  const { g } = c;
  const bark = W(t.bark);
  const lf = t.leaf.length ? W(t.leaf[Math.floor(r() * t.leaf.length)], { cut: true, wind: 'leaf', ...(t.tint !== undefined && { color: t.tint }) }) : null;
  if (t.kind === 'pine') {
    const H = size * (2.7 + r() * 0.8);
    g.lathe(bark, x, y - 0.1, z, [[0.13 * size, 0], [0.09 * size, H * 0.3], [0.04, H * 0.8]], 6);
    const tiers = Math.max(4, Math.round(7 * detail));
    for (let i = 0; i < tiers; i++) {
      const f = i / (tiers - 1);
      const rad = size * (0.85 * (1 - f) + 0.1);
      const yy = y + H * (0.24 + f * 0.72);
      const n = Math.max(3, Math.round((1 - f) * 7 * detail) + 1);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + i * 1.3 + r() * 0.4;
        const nx = Math.cos(a);
        const nz = Math.sin(a);
        card(g, lf!, x + nx * rad * 0.55, yy - rad * 0.12, z + nz * rad * 0.5, rad * 1.25 + 0.28 * size, nx * -0.5 + (r() - 0.5) * 0.3, 0.75, [nx * 0.7, 0.55, nz * 0.7], 0.55 + 0.45 * f + r() * 0.12);
      }
    }
    card(g, lf!, x, y + H, z, 0.5 * size, 0, 0.2, [0, 0.8, 0.5], 1.05);
    return;
  }
  if (t.kind === 'bare' || t.kind === 'palm') {
    const H = size * (1.9 + r() * 0.7);
    const lean = (r() - 0.5) * 0.4;
    const seg = detail < 1 ? 3 : 5;
    limb(g, bark, [x, y - 0.1, z], [x + lean * H, y + H * 0.6, z], 0.15 * size, 0.09 * size, seg);
    if (t.kind === 'palm') {
      const top: V3 = [x + lean * H * 1.7, y + H * 1.15, z];
      limb(g, bark, [x + lean * H, y + H * 0.6, z], top, 0.09 * size, 0.07 * size);
      const m = W('frond', { cut: true, wind: 'leaf' });
      const n = detail < 0.9 ? 6 : 8;
      for (let k = 0; k < n; k++) {
        // each frond arches out and hangs: three strips, wide in the middle
        const a = (k / n) * Math.PI * 2 + r() * 0.4;
        const [cx, cz] = [Math.cos(a), Math.sin(a) * 0.85];
        const L = size * (1.15 + r() * 0.35);
        const up = 0.55 + r() * 0.35;
        const at = (q: number): V3 => [top[0] + cx * L * q, top[1] + (up * q - 1.35 * q * q) * L * 0.75 + 0.05, top[2] + cz * L * q];
        const W0 = 0.3 * size;
        // across the frond, tipped so its face is seen from the front
        const [sx, sz] = [-Math.sin(a) * W0, Math.cos(a) * W0];
        const hang = 0.42 * W0;
        for (let j = 0; j < 3; j++) {
          const [p, q] = [at(j / 3), at((j + 1) / 3)];
          const b = g.buf(m);
          const [v0, v1] = [j / 3, (j + 1) / 3];
          const sh = 0.72 + 0.3 * (1 - j / 3) + (cz > 0 ? 0.08 : -0.1);
          for (const s of [-1, 1]) {
            const e = (c: V3): V3 => [c[0] + sx * s, c[1] - hang, c[2] + sz * s];
            const nn: V3 = [cx * 0.3 + s * sx, 0.8, 0.35 + s * sz];
            const u = s < 0 ? 0 : 1;
            g.tri(b, [p, e(p), e(q)], nn, [[0.5, v0], [u, v0], [u, v1]], [sh * 1.1, sh * 0.85, sh * 0.85]);
            g.tri(b, [p, e(q), q], nn, [[0.5, v0], [u, v1], [0.5, v1]], [sh * 1.1, sh * 0.85, sh * 1.1]);
          }
        }
      }
      if (detail > 0.9) for (let k = 0; k < 3; k++) g.rock(mat('flat', { color: 0x6a4426, fade: true }), top[0] + (k - 1) * 0.1 * size, top[1] - 0.06, z + 0.09 * size, 0.08 * size, 0.09 * size, 0.08 * size, k, 0);
      return;
    }
    for (let k = 0; k < (detail < 1 ? 5 : 7); k++) {
      const a = r() * Math.PI * 2;
      const s0 = 0.45 + r() * 0.45;
      const p: V3 = [x + lean * H * s0, y + H * 0.6 * s0 * 1.05, z];
      const q: V3 = [p[0] + Math.cos(a) * 0.75 * size, p[1] + (0.45 + r() * 0.6) * size, p[2] + Math.sin(a) * 0.4 * size];
      limb(g, bark, p, q, 0.06 * size, 0.03 * size, seg);
      limb(g, bark, q, [q[0] + (r() - 0.5) * 0.7, q[1] + 0.35 * size, q[2] + (r() - 0.5) * 0.3], 0.03 * size, 0.012, 3);
    }
    return;
  }
  const H = size * (1.15 + r() * 0.35);
  g.lathe(bark, x, y - 0.1, z, [[0.24 * size, 0], [0.15 * size, 0.25 * size], [0.12 * size, H], [0.09 * size, H * 1.4]], 7, { jitter: (a) => 1 + 0.16 * Math.sin(a * 3 + seed) });
  // three or four overlapping crowns
  const crowns = detail < 0.6 ? 1 : 3 + (r() < 0.5 ? 1 : 0);
  const cy = y + H + 0.55 * size;
  for (let q = 0; q < crowns; q++) {
    const a0 = (q / crowns) * Math.PI * 2 + r();
    const off = crowns === 1 ? 0 : 0.42 * size;
    const ox = x + Math.cos(a0) * off;
    const oz = z + Math.sin(a0) * off * 0.7;
    const oy = cy + (q === crowns - 1 ? 0.42 : (r() - 0.5) * 0.25) * size;
    const R = size * (crowns === 1 ? 0.8 : 0.62 + r() * 0.12);
    const n = Math.round((crowns === 1 ? 14 : 11) * detail + 2);
    for (let k = 0; k < n; k++) {
      // even points over a ball
      const v = 1 - ((k + 0.5) / n) * 1.75;
      const rr = Math.sqrt(Math.max(0, 1 - v * v));
      const a = k * 2.39996 + q;
      const nx = Math.cos(a) * rr;
      const nz = Math.sin(a) * rr;
      const lit = clamp(0.62 + 0.3 * v + 0.12 * nz, 0.34, 1.05);
      card(g, lf!, ox + nx * R * 0.72, oy + v * R * 0.62, oz + nz * R * 0.6, R * (1.0 + r() * 0.25), r() * 6.28, 0.35 + v * 0.45, [nx * 0.8, 0.35 + v * 0.6, 0.25 + nz * 0.7], lit * (0.93 + r() * 0.14));
    }
  }
}

export function limb(g: Geo, m: THREE.Material, a: V3, b: V3, r0: number, r1: number, seg = 5) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(...(d as V3)) || 1;
  const rz = -Math.atan2(d[0], d[1]);
  const rx = Math.asin(clamp(d[2] / l, -1, 1));
  g.push(a[0], a[1], a[2], 0, 1, rx, rz);
  g.lathe(m, 0, 0, 0, [[r0, 0], [r1, l]], seg);
  g.pop();
}

export function bush(c: Ctx3, x: number, z: number, s: number, seed: number, leafName = 'leafB', berries?: number) {
  const r = rng(seed + 5);
  const y = c.h(x, z);
  const m = W(leafName, { cut: true, wind: 'leaf' });
  for (let k = 0; k < 13; k++) {
    const v = 1 - ((k + 0.5) / 13) * 1.1;
    const rr = Math.sqrt(Math.max(0, 1 - v * v));
    const a = k * 2.39996 + seed;
    const nx = Math.cos(a) * rr;
    const nz = Math.sin(a) * rr;
    card(c.g, m, x + nx * 0.34 * s, y + 0.22 * s + Math.max(0, v) * 0.36 * s, z + nz * 0.24 * s, 0.62 * s, r() * 6.28, 0.5, [nx * 0.8, 0.5 + v * 0.4, 0.3 + nz * 0.6], 0.68 + 0.36 * v);
  }
  if (berries !== undefined)
    for (let k = 0; k < 7; k++) {
      const a = r() * 6.28;
      c.g.box(mat('flat', { color: berries }), x + Math.cos(a) * 0.36 * s, y + 0.2 * s + r() * 0.4 * s, z + 0.12 + Math.abs(Math.sin(a)) * 0.24 * s, 0.07, 0.07, 0.07);
    }
}

/** One card of grass or flowers, `k` picks the drawing. */
export function tuft(c: Ctx3, tex: string, x: number, z: number, s: number, k: number, shade = 1, cells = 8) {
  const m = mat(tex, { cut: true, wind: 'tuft', upNormal: true });
  const b = c.g.buf(m, false);
  const y = c.h(x, z) - 0.02;
  const u0 = (k % cells) / cells + 0.002;
  const u1 = ((k % cells) + 1) / cells - 0.002;
  const h = s * 0.5;
  const p: V3[] = [[x - h, y + s, z - 0.05], [x + h, y + s, z - 0.05], [x + h, y, z], [x - h, y, z]];
  const lo = shade * 0.72;
  c.g.tri(b, [p[0], p[3], p[2]], [0, 1, 0], [[u0, 0], [u0, 1], [u1, 1]], [shade * 1.08, lo, lo]);
  c.g.tri(b, [p[0], p[2], p[1]], [0, 1, 0], [[u0, 0], [u1, 1], [u1, 0]], [shade * 1.08, lo, shade * 1.08]);
}

export const flat = (color: number, emissive?: number) => mat('flat', { color, emissive, fade: true });

export function flame(c: Ctx3, x: number, y: number, z: number, s: number, color = 0xffa040) {
  c.g.box(flat(0x000000, 0xffe0a0), x, y, z, 0.09 * s, 0.16 * s, 0.09 * s);
  c.g.box(flat(0x000000, color), x, y - 0.02, z, 0.15 * s, 0.1 * s, 0.15 * s);
  c.glow(x, y + 0.1 * s, z, 1.5 * s, color, 0.5);
}

function barrel(c: Ctx3, x: number, z: number, y = c.h(x, z), s = 1) {
  c.g.lathe(W('lumber'), x, y, z, [[0.27 * s, 0], [0.33 * s, 0.2 * s], [0.34 * s, 0.38 * s], [0.32 * s, 0.56 * s], [0.27 * s, 0.76 * s], [0.02, 0.77 * s]], 12, { uvW: 3 });
  for (const yy of [0.12, 0.6]) c.g.lathe(W('metal', { color: 0x9a8f88 }), x, y + yy * s, z, [[0.315 * s, 0], [0.335 * s, 0.03 * s], [0.325 * s, 0.07 * s]], 12);
}
function crate(c: Ctx3, x: number, z: number, y: number, s: number, ry: number) {
  c.g.push(x, y, z, ry);
  c.g.box(W('lumberH'), 0, 0, 0, s, s, s);
  const t = W('timber');
  const e = s * 0.5;
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) c.g.box(t, a * e * 0.92, 0, b * e * 0.92, s * 0.14, s * 1.02, s * 0.14);
  for (const yy of [0, s * 0.88]) {
    c.g.box(t, 0, yy, e * 0.94, s * 0.9, s * 0.14, s * 0.13);
    c.g.box(t, 0, yy, -e * 0.94, s * 0.9, s * 0.14, s * 0.13);
    c.g.box(t, e * 0.94, yy, 0, s * 0.13, s * 0.14, s * 0.9);
    c.g.box(t, -e * 0.94, yy, 0, s * 0.13, s * 0.14, s * 0.9);
  }
  c.g.pop();
}

export function lampPost(c: Ctx3, x: number, z: number, lit = true) {
  const y = c.h(x, z);
  const { g } = c;
  g.box(W('base'), x, y, z, 0.34, 0.16, 0.34);
  g.box(W('timber'), x, y + 0.16, z, 0.13, 1.75, 0.13);
  g.box(W('timber'), x + 0.16, y + 1.72, z, 0.5, 0.09, 0.09);
  const lx = x + 0.33;
  g.box(W('metal', { color: 0x4a4440 }), lx, y + 1.6, z, 0.05, 0.13, 0.05);
  g.box(W('metal', { color: 0x4a4440 }), lx, y + 1.52, z, 0.26, 0.06, 0.26);
  g.box(flat(lit ? 0x402000 : 0x5a5a60, lit ? 0xffb450 : undefined), lx, y + 1.26, z, 0.18, 0.26, 0.18);
  g.box(W('metal', { color: 0x4a4440 }), lx, y + 1.22, z, 0.24, 0.05, 0.24);
  if (lit) {
    c.glow(lx, y + 1.4, z, 2.1, 0xffa648, c.night ? 0.55 : 0.3);
    c.emit({ x: lx, y: y + 1.35, z: z + 0.15, color: 0xffa850, power: c.night ? 9 : 4, range: 7, flicker: 0.15 });
  }
}

type Prop = (c: Ctx3, a: At) => void;
const HALF = Math.PI / 2;

export const PROPS: Record<string, Prop> = {
  bush: (c, a) => bush(c, a.x, a.z, 1.05, a.seed),
  blackrose: (c, a) => bush(c, a.x, a.z, 1.1, a.seed, 'leafRose', 0xc02040),
  coral: (c, a) => bush(c, a.x, a.z, 1.15, a.seed, 'coral'),
  hedge: (c, a) => {
    const y = c.h(a.x, a.z);
    const m = W('hedge', { cut: true, wind: 'leaf' });
    c.g.box(flat(0x142416), a.x, y, a.z, 0.94, 1.0, 0.9);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) card(c.g, m, a.x - 0.4 + i * 0.27, y + 0.18 + j * 0.36, a.z + 0.44, 0.6, i + j, 0.1, [0.1, 0.35, 1], 0.6 + j * 0.16);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) card(c.g, m, a.x - 0.34 + i * 0.34, y + 1.04, a.z - 0.34 + j * 0.34, 0.6, i * 2 + j, 1.1, [0, 1, 0.2], 1);
  },
  rock: (c, a) => {
    const y = c.h(a.x, a.z);
    const m = W('mountain');
    c.g.rock(m, a.x, y, a.z, 0.46, 0.52, 0.4, a.seed, 1);
    c.g.rock(m, a.x + 0.3, y, a.z + 0.22, 0.2, 0.2, 0.18, a.seed + 3, 1);
    c.g.rock(m, a.x - 0.34, y, a.z + 0.18, 0.14, 0.13, 0.14, a.seed + 5, 1);
  },
  boulder: (c, a) => c.g.rock(W('mountain'), a.x, c.h(a.x, a.z), a.z, 0.62, 0.95, 0.55, a.seed, 2),
  rubble: (c, a) => {
    for (let k = 0; k < 7; k++) c.g.rock(W('mountain'), a.x + (hash2(k, a.seed) - 0.5) * 0.8, c.h(a.x, a.z), a.z + (hash2(k, a.seed, 2) - 0.5) * 0.7, 0.16 + hash2(k, a.seed, 3) * 0.2, 0.18 + hash2(k, a.seed, 4) * 0.3, 0.2, a.seed + k, 1);
  },
  ore: (c, a) => {
    PROPS.rock(c, a);
    for (let k = 0; k < 5; k++) crystal(c, a.x + (hash2(k, a.seed) - 0.5) * 0.6, c.h(a.x, a.z) + 0.2, a.z + 0.15 + hash2(k, a.seed, 5) * 0.2, 0.28, 0x60d0f0, (hash2(k, a.seed, 6) - 0.5) * 1.4);
  },
  fence: (c, a) => {
    const y = c.h(a.x, a.z);
    const m = W('lumber');
    const mh = W('lumberH');
    const L = a.same(-1, 0);
    const R = a.same(1, 0);
    const U = a.same(0, -1);
    const D = a.same(0, 1);
    c.g.box(m, a.x, y - 0.05, a.z, 0.15, 0.78, 0.15);
    c.g.box(m, a.x, y + 0.73, a.z, 0.19, 0.05, 0.19);
    for (const yy of [0.24, 0.5]) {
      if (L) c.g.box(mh, a.x - 0.25, y + yy, a.z, 0.5, 0.09, 0.06);
      if (R) c.g.box(mh, a.x + 0.25, y + yy, a.z, 0.5, 0.09, 0.06);
      if (U) c.g.box(m, a.x, y + yy, a.z - 0.25, 0.06, 0.09, 0.5);
      if (D) c.g.box(m, a.x, y + yy, a.z + 0.25, 0.06, 0.09, 0.5);
    }
  },
  sign: (c, a) => {
    const y = c.h(a.x, a.z);
    c.g.box(W('timber'), a.x, y, a.z, 0.12, 0.95, 0.12);
    c.g.push(a.x, y + 0.55, a.z + 0.08, 0, 1, 0, 0.04);
    c.g.box(W('lumberH'), 0, 0, 0, 0.78, 0.36, 0.07);
    for (const yy of [0.09, 0.17, 0.25]) c.g.box(flat(0x4a2e1c), (yy - 0.17) * 0.6, yy, 0.03, 0.5 - yy * 0.5, 0.025, 0.02);
    c.g.pop();
  },
  /** a town's bounty board: roofed, hung with pale notices, a lantern on each side */
  bountyboard: (c, a) => {
    const y = c.h(a.x, a.z);
    const { g } = c;
    for (const s of [-1, 1]) g.box(W('timber'), a.x + s * 0.6, y - 0.05, a.z, 0.13, 1.62, 0.13);
    g.box(W('lumberH'), a.x, y + 0.5, a.z, 1.16, 0.86, 0.08);
    for (const yy of [0.46, 1.34]) g.box(W('timberH'), a.x, y + yy, a.z + 0.03, 1.3, 0.08, 0.12);
    roof(g, W('roofRed'), W('timberH'), a.x - 0.82, a.x + 0.82, a.z - 0.3, a.z + 0.34, y + 1.5, 0.3);
    // the notices glow a little, so they read as paper at night too
    const paper = flat(0xf6e8c4, c.night ? 0x8a7448 : 0x2a2418);
    for (const [dx, dy, w, h] of [[-0.36, 0.66, 0.29, 0.5], [0.01, 0.6, 0.34, 0.6], [0.38, 0.72, 0.28, 0.44]]) {
      g.box(paper, a.x + dx, y + dy, a.z + 0.05, w, h, 0.02);
      for (let i = 1; i * 0.1 < h - 0.12; i++) g.box(flat(0x6a5238), a.x + dx, y + dy + i * 0.1 - 0.02, a.z + 0.065, w * 0.7, 0.025, 0.01);
      g.box(flat(0xd02c28, 0x501010), a.x + dx, y + dy + h - 0.08, a.z + 0.07, 0.07, 0.07, 0.02);
    }
    for (const s of [-1, 1]) {
      g.box(flat(0xffd890, c.night ? 0xffb040 : 0x805020), a.x + s * 0.74, y + 1.12, a.z + 0.12, 0.12, 0.17, 0.12);
      g.box(flat(0x2a2024), a.x + s * 0.74, y + 1.29, a.z + 0.12, 0.16, 0.05, 0.16);
      c.glow(a.x + s * 0.74, y + 1.2, a.z + 0.2, c.night ? 0.9 : 0.5, 0xffb050, c.night ? 0.4 : 0.2);
    }
    if (c.night) c.emit({ x: a.x, y: y + 1.3, z: a.z + 0.9, color: 0xffc070, power: 7, range: 4.5, flicker: 0.1 });
  },
  well: (c, a) => {
    const y = c.h(a.x, a.z);
    const { g } = c;
    g.lathe(W('base'), a.x, y, a.z, [[0.52, 0], [0.5, 0.5], [0.54, 0.52], [0.54, 0.6], [0.38, 0.6], [0.36, 0.2], [0, 0.2]], 14, { uvW: 4 });
    g.lathe(flat(0x16324a), a.x, y + 0.3, a.z, [[0.37, 0], [0, 0.005]], 14);
    for (const s of [-1, 1]) g.box(W('timber'), a.x + s * 0.47, y + 0.4, a.z, 0.1, 1.05, 0.12);
    g.box(W('timberH'), a.x, y + 1.05, a.z, 0.95, 0.08, 0.08);
    g.box(W('lumber'), a.x + 0.05, y + 0.72, a.z, 0.17, 0.17, 0.17);
    g.box(flat(0xb8a070), a.x + 0.05, y + 0.88, a.z, 0.03, 0.2, 0.03);
    roof(g, W('roofRed'), W('timberH'), a.x - 0.68, a.x + 0.68, a.z - 0.5, a.z + 0.5, y + 1.38, 0.42);
  },
  counter: (c, a) => {
    const y = c.h(a.x, a.z);
    const side = a.same(1, 0) || a.same(-1, 0);
    c.g.box(W('timber'), a.x, y, a.z, side ? 1 : 0.7, 0.62, side ? 0.6 : 1);
    c.g.box(W('lumberH'), a.x, y + 0.62, a.z, side ? 1.02 : 0.84, 0.09, side ? 0.78 : 1.02);
    const k = hash2(a.tx, a.ty, 5);
    const top = y + 0.71;
    if (!c.indoors) {
      // a market stall: striped awning on posts
      if (!a.same(-1, 0)) stall(c, a);
      for (let i = 0; i < 4; i++) c.g.rock(flat([0xc84030, 0xe0a030, 0x78a038, 0xd87838][i % 4]), a.x - 0.33 + i * 0.22, top + 0.06, a.z + 0.05 + (i % 2) * 0.16, 0.1, 0.1, 0.1, i, 1);
    } else if (k < 0.4) c.g.lathe(W('clay'), a.x + 0.15, top, a.z, [[0.08, 0], [0.13, 0.1], [0.07, 0.22], [0.09, 0.26]], 8);
    else if (k < 0.65) {
      c.g.box(flat(0x7a2a2a), a.x, top, a.z, 0.3, 0.06, 0.22);
      c.g.box(flat(0xe8dcc0), a.x, top + 0.06, a.z, 0.28, 0.02, 0.2);
    }
  },
  crate: (c, a) => {
    const y = c.h(a.x, a.z);
    crate(c, a.x, a.z, y, 0.72, (hash2(a.tx, a.ty) - 0.5) * 0.3);
    if (hash2(a.tx, a.ty, 9) > 0.4) crate(c, a.x + 0.06, a.z - 0.05, y + 0.72, 0.46, (hash2(a.tx, a.ty, 3) - 0.5) * 1.2);
  },
  barrel: (c, a) => barrel(c, a.x, a.z),
  pot: (c, a) => {
    const y = c.h(a.x, a.z);
    c.g.lathe(W('clay'), a.x, y, a.z, [[0.16, 0], [0.31, 0.2], [0.32, 0.36], [0.2, 0.52], [0.18, 0.56], [0.24, 0.63], [0.16, 0.62], [0.02, 0.45]], 12, { uvW: 2 });
    if (hash2(a.tx, a.ty, 1) > 0.45) {
      const s = { ...a };
      const m = W('leafB', { cut: true, wind: 'leaf' });
      for (let k = 0; k < 6; k++) card(c.g, m, s.x + Math.cos(k) * 0.14, y + 0.76 + (k % 3) * 0.1, s.z + Math.sin(k) * 0.12, 0.42, k, 0.4, [Math.cos(k) * 0.5, 0.7, 0.5], 0.85 + (k % 3) * 0.1);
    }
  },
  table: (c, a) => {
    const y = c.h(a.x, a.z);
    const L = a.same(-1, 0);
    const R = a.same(1, 0);
    const U = a.same(0, -1);
    const D = a.same(0, 1);
    const x0 = a.x - (L ? 0.5 : 0.42);
    const x1 = a.x + (R ? 0.5 : 0.42);
    const z0 = a.z - (U ? 0.5 : 0.36);
    const z1 = a.z + (D ? 0.5 : 0.36);
    c.g.box(W('lumberH'), (x0 + x1) / 2, y + 0.56, (z0 + z1) / 2, x1 - x0, 0.09, z1 - z0);
    for (const [px, pz, ok] of [[x0 + 0.08, z0 + 0.08, !L && !U], [x1 - 0.08, z0 + 0.08, !R && !U], [x0 + 0.08, z1 - 0.08, !L && !D], [x1 - 0.08, z1 - 0.08, !R && !D]] as const) if (ok) c.g.box(W('timber'), px, y, pz, 0.1, 0.56, 0.1);
    if (!L && !U) {
      c.g.lathe(W('clay'), a.x, y + 0.65, a.z, [[0.06, 0], [0.12, 0.09], [0.13, 0.11], [0.09, 0.08], [0, 0.05]], 8);
      c.g.box(flat(0xf4ecd8), a.x + 0.25, y + 0.65, a.z + 0.1, 0.07, 0.16, 0.07);
      flame(c, a.x + 0.25, y + 0.83, a.z + 0.1, 0.5);
      c.emit({ x: a.x + 0.25, y: y + 1.2, z: a.z + 0.3, color: 0xffb060, power: 3, range: 5, flicker: 0.25 });
    }
  },
  bed: (c, a) => {
    if (a.same(0, -1)) return;
    const y = c.h(a.x, a.z);
    const two = a.same(0, 1);
    const L = two ? 1.86 : 0.95;
    const zc = a.z - 0.5 + L / 2 + 0.05;
    c.g.box(W('timber'), a.x, y, zc, 0.86, 0.3, L);
    c.g.box(W('linen'), a.x, y + 0.3, zc, 0.78, 0.14, L - 0.1);
    c.g.box(W('timber'), a.x, y, a.z - 0.42, 0.9, 0.85, 0.09);
    c.g.box(W('cloth', { color: hash2(a.tx, 1) > 0.5 ? 0xffffff : 0x80a0ff }), a.x, y + 0.34, zc + L * 0.17, 0.84, 0.15, L * 0.66);
    c.g.box(W('linen'), a.x, y + 0.42, zc - L * 0.18, 0.84, 0.09, 0.14);
    c.g.box(W('linen'), a.x, y + 0.42, a.z - 0.2, 0.56, 0.13, 0.28);
    if (two) c.g.box(W('timber'), a.x, y, zc + L / 2 - 0.04, 0.9, 0.5, 0.08);
  },
  shelf: (c, a) => {
    const y = c.h(a.x, a.z);
    const t = W('timber');
    const z = a.z - 0.16;
    c.g.box({ side: t, top: t, front: W('books') }, a.x, y, z, 0.98, 1.9, 0.42, { uvJ: a.tx * 1.7 });
    for (const s of [-1, 1]) c.g.box(t, a.x + s * 0.47, y, z + 0.03, 0.07, 1.96, 0.46);
    for (const yy of [0, 0.94, 1.88]) c.g.box(t, a.x, y + yy, z + 0.03, 0.98, 0.08, 0.48);
    c.g.lathe(W('clay'), a.x + (hash2(a.tx, a.ty) - 0.5) * 0.5, y + 1.96, z, [[0.07, 0], [0.13, 0.1], [0.06, 0.24]], 8);
  },
  pillar: (c, a) => pillar(c, a, 'stone'),
  statue: (c, a) => {
    const y = c.h(a.x, a.z);
    const m = W('stone');
    c.g.box(m, a.x, y, a.z, 0.8, 0.4, 0.7);
    c.g.box(m, a.x, y + 0.4, a.z, 0.62, 0.12, 0.54);
    c.g.lathe(m, a.x, y + 0.52, a.z, [[0.25, 0], [0.19, 0.4], [0.25, 0.75], [0.12, 0.9], [0.05, 0.95]], 9);
    c.g.rock(m, a.x, y + 1.57, a.z, 0.15, 0.17, 0.15, 3, 2);
    c.g.box(m, a.x, y + 0.7, a.z + 0.2, 0.07, 0.85, 0.05);
    c.g.box(m, a.x, y + 1.3, a.z + 0.2, 0.3, 0.06, 0.06);
  },
  grave: (c, a) => {
    const y = c.h(a.x, a.z);
    const m = W('stone');
    c.g.push(a.x, y - 0.04, a.z, 0, 1, -0.05, (hash2(a.tx, a.ty) - 0.5) * 0.16);
    c.g.box(m, 0, 0, 0, 0.56, 0.62, 0.16);
    c.g.push(0, 0.62, -0.08, 0, 1, HALF);
    c.g.lathe(m, 0, 0, 0, [[0.0, 0], [0.28, 0], [0.28, 0.16], [0, 0.16]], 14);
    c.g.pop();
    c.g.box(flat(0x3a3a3e), 0, 0.42, 0.085, 0.3, 0.04, 0.02);
    c.g.box(flat(0x3a3a3e), 0, 0.32, 0.085, 0.24, 0.03, 0.02);
    c.g.pop();
    c.g.box(W('stone'), a.x, y, a.z + 0.02, 0.72, 0.1, 0.34);
    for (let k = 0; k < 3; k++) tuft(c, 'tuftA', a.x - 0.3 + k * 0.3, a.z + 0.24, 0.3, k + a.tx);
  },
  lamp: (c, a) => lampPost(c, a.x, a.z),
  torch: (c, a) => {
    const y = c.h(a.x, a.z);
    c.g.lathe(W('metal', { color: 0x6a5a50 }), a.x, y, a.z, [[0.2, 0], [0.06, 0.1], [0.05, 0.85], [0.2, 1.0], [0.22, 1.12], [0.1, 1.08]], 9);
    flame(c, a.x, y + 1.15, a.z, 1.6);
    c.emit({ x: a.x, y: y + 1.55, z: a.z + 0.15, color: 0xff9a40, power: 13, range: 9, flicker: 0.35 });
  },
  crystal: (c, a) => {
    const y = c.h(a.x, a.z);
    const col = a.tint ?? 0x88d0ff;
    c.g.rock(W('caveFace'), a.x, y, a.z, 0.5, 0.26, 0.42, 7, 1);
    crystal(c, a.x, y + 0.1, a.z, 1.15, col, 0.05);
    crystal(c, a.x - 0.24, y + 0.1, a.z + 0.06, 0.6, col, 0.45);
    crystal(c, a.x + 0.25, y + 0.1, a.z + 0.02, 0.7, col, -0.4);
    c.glow(a.x, y + 0.7, a.z, 4, col, 0.55);
    c.emit({ x: a.x, y: y + 1.0, z: a.z + 0.3, color: col, power: 20, range: 11, flicker: 0.08 });
  },
  stairsUp: (c, a) => {
    const y = c.h(a.x, a.z);
    const m = c.indoors ? W('lumberH') : W('stone');
    for (let k = 0; k < 5; k++) c.g.box(m, a.x, y, a.z + 0.4 - k * 0.2, 0.92, 0.14 * (k + 1), 0.21);
  },
  /** A stairwell: the floor can't be cut open, so the steps are drawn smaller and darker towards the back, between walls. */
  stairsDown: (c, a) => {
    const y = c.h(a.x, a.z);
    const m = W('stone');
    c.g.quad(flat(0x050408), [a.x - 0.44, y + 0.03, a.z - 0.46], [a.x + 0.44, y + 0.03, a.z - 0.46], [a.x + 0.44, y + 0.03, a.z + 0.5], [a.x - 0.44, y + 0.03, a.z + 0.5], { cast: false });
    let z = a.z + 0.48;
    for (let k = 0; k < 5; k++) {
      const deep = 0.25 - k * 0.03;
      const w = 0.41 - k * 0.055;
      c.g.quad(m, [a.x - w, y + 0.036, z - deep * 0.66], [a.x + w, y + 0.036, z - deep * 0.66], [a.x + w, y + 0.036, z], [a.x - w, y + 0.036, z], { shade: 1.1 - k * 0.24, cast: false });
      z -= deep;
    }
    for (const s of [-1, 1]) c.g.box(m, a.x + s * 0.5, y, a.z, 0.14, 0.34, 1);
    c.g.box(m, a.x, y, a.z - 0.5, 1.14, 0.46, 0.14);
  },
  door: () => {},
  portcullis: (c, a) => {
    const y = c.h(a.x, a.z);
    const m = W('metal', { color: 0x8a8078 });
    for (let k = 0; k < 5; k++) c.g.box(m, a.x - 0.4 + k * 0.2, y, a.z, 0.06, 1.9, 0.06);
    for (const yy of [0.35, 0.9, 1.45]) c.g.box(m, a.x, y + yy, a.z, 1, 0.07, 0.08);
  },
  campfire: (c, a) => {
    const y = c.h(a.x, a.z);
    for (let k = 0; k < 9; k++) c.g.rock(W('mountain'), a.x + Math.cos(k * 0.7) * 0.4, y, a.z + Math.sin(k * 0.7) * 0.36, 0.11, 0.12, 0.1, k, 1);
    for (let k = 0; k < 4; k++) {
      const q = k * 0.8;
      limb(c.g, W('bark'), [a.x + Math.cos(q) * 0.3, y + 0.03, a.z + Math.sin(q) * 0.26], [a.x - Math.cos(q) * 0.08, y + 0.34, a.z - Math.sin(q) * 0.08], 0.06, 0.045);
    }
    flame(c, a.x, y + 0.24, a.z, 2.3, 0xff8030);
    c.glow(a.x, y + 0.5, a.z, 4.5, 0xff9040, 0.4);
    c.emit({ x: a.x, y: y + 0.9, z: a.z + 0.1, color: 0xff8a38, power: 16, range: 10, flicker: 0.4 });
  },
  /** the Dawnshard at the end of the story, on its hook by a door */
  hooklamp: (c, a) => {
    const y = c.h(a.x, a.z);
    const x = a.x - 0.24;
    c.g.box(W('timber'), x, y, a.z, 0.13, 1.6, 0.13);
    c.g.box(W('timber'), x + 0.26, y + 1.5, a.z, 0.62, 0.09, 0.09);
    c.g.box(W('metal', { color: 0x4a4440 }), x + 0.46, y + 1.36, a.z, 0.04, 0.15, 0.04);
    crystal(c, x + 0.46, y + 0.86, a.z, 0.5, 0xffd870, 0);
    c.glow(x + 0.46, y + 1.1, a.z, 3, 0xffd070, 0.55);
    c.emit({ x: x + 0.46, y: y + 1.1, z: a.z + 0.25, color: 0xffd080, power: 9, range: 7, flicker: 0.06 });
  },
  arch: (c, a) => {
    const y = c.h(a.x, a.z);
    const m = W('stone');
    for (const s of [-1, 1]) c.g.box(m, a.x + s * 0.48, y, a.z, 0.22, 1.9, 0.4);
    c.g.box(m, a.x, y + 1.9, a.z, 1.3, 0.3, 0.46);
  },
};

export function pillar(c: Ctx3, a: At, tex: string) {
  const y = c.h(a.x, a.z);
  const m = W(tex);
  c.g.box(m, a.x, y, a.z, 0.8, 0.22, 0.72);
  c.g.lathe(m, a.x, y + 0.22, a.z, [[0.32, 0], [0.27, 0.12], [0.25, 1.7], [0.33, 1.86]], 12, { uvW: 2 });
  c.g.box(m, a.x, y + 2.08, a.z, 0.76, 0.2, 0.7);
}

export function crystal(c: Ctx3, x: number, y: number, z: number, h: number, color: number, lean: number) {
  const k = new THREE.Color(color);
  const m = mat('flat', { color: k.clone().multiplyScalar(0.55).getHex(), emissive: k.clone().multiplyScalar(0.55).getHex(), fade: true, gloss: true });
  c.g.push(x, y, z, 0.4, 1, 0, lean);
  c.g.lathe(m, 0, 0, 0, [[h * 0.13, 0], [h * 0.2, h * 0.32], [h * 0.17, h * 0.62], [0, h]], 6, { shade: 0.9 });
  c.g.pop();
}

/** A gable roof with its ridge along x, overhanging a little, with trim boards. */
export function roof(g: Geo, m: THREE.Material, trim: THREE.Material, x0: number, x1: number, z0: number, z1: number, y: number, rise: number, gable?: THREE.Material) {
  const zc = (z0 + z1) / 2;
  const t = 0.09;
  g.quad(m, [x0, y + rise, zc], [x1, y + rise, zc], [x1, y, z1], [x0, y, z1], { shade: (_x, yy) => (yy > y + 0.01 ? 1.06 : 0.94) });
  g.quad(m, [x1, y + rise, zc], [x0, y + rise, zc], [x0, y, z0], [x1, y, z0]);
  // thickness along the eaves and up the gable ends
  g.box(trim, (x0 + x1) / 2, y - t, z1 - 0.03, x1 - x0, t, 0.06);
  for (const x of [x0 + 0.03, x1 - 0.03]) {
    for (const s of [-1, 1]) {
      const ze = s < 0 ? z0 : z1;
      const a: V3 = [x - 0.04, y + rise + 0.03, zc];
      const b: V3 = [x + 0.04, y + rise + 0.03, zc];
      const d: V3 = [x + 0.04, y + 0.03, ze];
      const e: V3 = [x - 0.04, y + 0.03, ze];
      if (s > 0) g.quad(trim, a, b, d, e);
      else g.quad(trim, b, a, e, d);
      const lo = (p: V3): V3 => [p[0], p[1] - 0.15, p[2]];
      if (s > 0) {
        g.quad(trim, a, e, lo(e), lo(a));
        g.quad(trim, d, b, lo(b), lo(d));
      } else {
        g.quad(trim, e, a, lo(a), lo(e));
        g.quad(trim, b, d, lo(d), lo(b));
      }
    }
  }
  g.box(trim, (x0 + x1) / 2, y + rise - 0.02, zc, x1 - x0 + 0.02, 0.09, 0.13);
  // undersides cast the shade a roof should
  g.quad(trim, [x0, y - 0.01, z1], [x1, y - 0.01, z1], [x1, y + rise - 0.06, zc], [x0, y + rise - 0.06, zc]);
  if (gable) {
    for (const [x, s] of [[x0 + 0.24, -1], [x1 - 0.24, 1]] as const) {
      const b = g.buf(gable);
      const k = 0.2;
      const p: V3[] = [[x, y + rise * (1 - k * 0.3) - 0.05, zc], [x, y, z1 - k], [x, y, z0 + k]];
      const uv: [number, number][] = [[zc / b.size[0], 0], [z1 / b.size[0], rise / b.size[1]], [z0 / b.size[0], rise / b.size[1]]];
      if (s > 0) g.tri(b, [p[0], p[1], p[2]], [1, 0, 0], uv, [1, 1, 1]);
      else g.tri(b, [p[0], p[2], p[1]], [-1, 0, 0], [uv[0], uv[2], uv[1]], [1, 1, 1]);
    }
  }
}

function stall(c: Ctx3, a: At) {
  let n = 1;
  while (a.same(n, 0)) n++;
  const y = c.h(a.x, a.z);
  const x0 = a.x - 0.56;
  const x1 = a.x + n - 0.44;
  const { g } = c;
  for (const x of [x0 + 0.05, x1 - 0.05]) for (const z of [a.z - 1.25, a.z + 0.42]) g.box(W('timber'), x, y, z, 0.09, z > a.z ? 1.62 : 2.05, 0.09);
  const stripes = Math.round((x1 - x0) / 0.36);
  for (let i = 0; i < stripes; i++) {
    const a0 = x0 + ((x1 - x0) * i) / stripes;
    const a1 = x0 + ((x1 - x0) * (i + 1)) / stripes;
    const m = i % 2 ? W('linen', { double: true }) : W('cloth', { double: true });
    g.quad(m, [a0, y + 2.1, a.z - 1.35], [a1, y + 2.1, a.z - 1.35], [a1, y + 1.62, a.z + 0.62], [a0, y + 1.62, a.z + 0.62]);
    g.quad(m, [a0, y + 1.62, a.z + 0.62], [a1, y + 1.62, a.z + 0.62], [a1 - 0.03, y + 1.4, a.z + 0.64], [a0 + 0.03, y + 1.4, a.z + 0.64], { shade: 0.9 });
  }
}

/** The original sprite of an object, standing up as a card: for things with no 3D model yet. */
export function fallback(c: Ctx3, a: At, name: string) {
  if (!tilePix(name)) return;
  definePix(`tile:${name}`, () => tilePix(name, 2)!);
  const m = mat(`tile:${name}`, { cut: true, fade: true });
  const y = c.h(a.x, a.z);
  c.g.quad(m, [a.x - 0.55, y + 1.3, a.z], [a.x + 0.55, y + 1.3, a.z], [a.x + 0.55, y, a.z], [a.x - 0.55, y, a.z], { full: true, n: [0, 0.4, 1] });
}
