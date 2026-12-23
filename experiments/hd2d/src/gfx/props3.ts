/** What stands in the places of chapter 10. */
import * as THREE from 'three';
import { flat, limb, PROPS, W, type At, type Ctx3 } from './props';
import { hash2 } from './noise';
import type { V3 } from './geo';

type Prop = (c: Ctx3, a: At) => void;
const lit = (color: number, dark: number, bright: number) => flat(new THREE.Color(color).multiplyScalar(dark).getHex(), new THREE.Color(color).multiplyScalar(bright).getHex());

/** a bone growing out of the ground, bent toward the open floor */
function rib(c: Ctx3, a: At) {
  const m = W('bone');
  const to = a.open(1, 0) && !a.open(-1, 0) ? 1 : a.open(-1, 0) && !a.open(1, 0) ? -1 : a.tx % 2 ? 1 : -1;
  const h = 2.3 + hash2(a.tx, a.ty, 4) * 0.5;
  let p: V3 = [a.x - to * 0.15, -0.15, a.z - 0.1];
  for (let i = 1; i <= 7; i++) {
    const t = i / 7;
    const q: V3 = [a.x + to * (-0.15 - Math.sin(t * Math.PI) * 0.22 + t ** 2.4 * 1.05), t * h, a.z - 0.1 + t * 0.12];
    limb(c.g, m, p, q, 0.27 - i * 0.03, 0.27 - (i + 1) * 0.03, 7);
    p = q;
  }
  c.g.rock(W('hollow'), a.x - to * 0.12, -0.1, a.z, 0.42, 0.26, 0.36, a.seed, 1);
}

/** a skin across the way, taut and veined */
const membrane = (color: number): Prop => (c, a) => {
  const skin = lit(color, 0.34, 0.12);
  const vein = lit(color, 0.6, 0.85);
  const across = a.open(1, 0) || a.open(-1, 0) || a.same(1, 0) && (a.open(2, 0) || a.open(-1, 0));
  c.g.rock(skin, a.x, 0, a.z, across ? 0.5 : 0.62, 1.5, across ? 0.62 : 0.5, a.tx * 7 + a.ty, 2, 1.1);
  for (let i = 0; i < 6; i++) {
    let p: V3 = [a.x, 0.75, a.z + 0.36];
    const q0 = (i / 6) * Math.PI * 2 + hash2(a.tx, a.ty, i) * 0.7;
    for (let j = 1; j <= 3; j++) {
      const r = j / 3;
      const q: V3 = [a.x + Math.cos(q0 + r * 0.5) * r * 0.5, Math.max(0.05, 0.75 + Math.sin(q0 + r * 0.5) * r * 0.72), a.z + 0.44 - r * r * 0.4];
      limb(c.g, vein, p, q, 0.035, 0.022, 4);
      p = q;
    }
  }
  c.glow(a.x, 0.8, a.z + 0.4, 2.2, color, 0.26);
  c.emit({ x: a.x, y: 1.1, z: a.z + 0.6, color, power: 5, range: 4.5, flicker: 0.12 });
};

Object.assign(PROPS, {
  rib,
  membraneOut: membrane(0xb458f0),
  membraneIn: membrane(0x38d8b0),
  gill: (c, a) => {
    const m = lit(0xb06888, 0.55, 0.06);
    const pale = lit(0xf0a8c0, 0.8, 0.2);
    c.g.rock(m, a.x, -0.05, a.z, 0.44, 0.72, 0.36, a.seed, 2, 1.05);
    for (let i = 0; i < 4; i++) {
      const y = 0.24 + i * 0.16;
      const w = 0.34 - Math.abs(i - 1.2) * 0.05;
      limb(c.g, pale, [a.x - w, y + 0.05, a.z + 0.24], [a.x, y, a.z + 0.4], 0.03, 0.045, 5);
      limb(c.g, pale, [a.x, y, a.z + 0.4], [a.x + w, y + 0.05, a.z + 0.24], 0.045, 0.03, 5);
      c.g.box(flat(0x2a0c1c), a.x, y - 0.075, a.z + 0.34, w * 1.5, 0.05, 0.05);
    }
    c.glow(a.x, 0.55, a.z + 0.4, 1.5, 0xff90b8, 0.24);
    c.emit({ x: a.x, y: 1, z: a.z + 0.6, color: 0xff98c0, power: 5, range: 4, flicker: 0.25 });
  },
  heartstone: (c, a) => {
    const vio = 0xb060ff;
    c.g.rock(W('hollow'), a.x, -0.1, a.z, 0.5, 0.34, 0.44, a.seed, 1);
    c.g.rock(lit(vio, 0.4, 0.55), a.x - 0.15, 0.35, a.z, 0.28, 0.44, 0.28, a.seed + 1, 2, 1.05);
    c.g.rock(lit(vio, 0.4, 0.55), a.x + 0.15, 0.4, a.z + 0.02, 0.27, 0.38, 0.27, a.seed + 2, 2, 1.05);
    c.g.rock(lit(0xe8c0ff, 0.5, 0.9), a.x, 0.45, a.z + 0.16, 0.16, 0.28, 0.16, a.seed + 3, 2, 1);
    for (const [dx, dz, y] of [[-0.45, 0.1, 0], [0.42, 0.16, 0], [0.05, 0.42, 0], [-0.22, -0.1, 1.5], [0.26, -0.05, 1.35]]) limb(c.g, lit(0x7a38c0, 0.6, 0.3), [a.x + dx * 0.4, y ? 0.95 : 0.5, a.z + dz * 0.4], [a.x + dx, y, a.z + dz], 0.07, 0.03, 5);
    c.glow(a.x, 0.7, a.z + 0.3, 3, vio, 0.42);
    c.emit({ x: a.x, y: 1.2, z: a.z + 0.7, color: vio, power: 15, range: 9, flicker: 0.4 });
  },
  dreamdoor: (c, a) => {
    // a doorway with no wall round it, and warm light in it
    const z = a.z - 0.2;
    const frame = W('base', { color: 0xfff0f4 });
    for (const s of [-1, 1]) c.g.box(frame, a.x + s * 0.44, 0, z, 0.13, 1.5, 0.16);
    for (let i = 0; i < 9; i++) {
      const q = (i / 8) * Math.PI;
      c.g.box(frame, a.x + Math.cos(q) * 0.44, 1.48 + Math.sin(q) * 0.34, z, 0.18, 0.15, 0.17);
    }
    c.g.box(lit(0xffc8a0, 0.5, 0.95), a.x, 0.02, z - 0.03, 0.8, 1.66, 0.03);
    // the door itself, standing open
    c.g.push(a.x - 0.4, 0.02, z + 0.08, -1.95);
    c.g.box(W('lumber', { color: 0xe890b0 }), 0.36, 0, 0, 0.72, 1.55, 0.06);
    c.g.box(W('gold'), 0.62, 0.7, 0.05, 0.06, 0.06, 0.06);
    c.g.pop();
    c.glow(a.x, 0.95, z + 0.3, 2.6, 0xffc890, 0.42);
    c.emit({ x: a.x, y: 1.2, z: z + 0.9, color: 0xffc890, power: 11, range: 6 });
  },
  wellOpen: (c, a) => {
    const y = c.h(a.x, a.z);
    c.g.lathe(W('base'), a.x, y, a.z, [[0.54, 0], [0.52, 0.42], [0.57, 0.44], [0.57, 0.52], [0.4, 0.52], [0.38, 0.05], [0, 0.05]], 14, { uvW: 4 });
    c.g.lathe(lit(0x9040ff, 0.4, 0.75), a.x, y + 0.2, a.z, [[0.39, 0], [0, 0.005]], 14);
    const T = W('timber');
    for (const s of [-1, 1]) limb(c.g, T, [a.x + s * 0.15, y + 0.1, a.z - 0.22], [a.x + s * 0.15, y + 1.15, a.z - 0.34], 0.035, 0.035, 5);
    for (const h of [0.62, 0.84, 1.06]) c.g.box(W('timberH'), a.x, y + h, a.z - 0.29 - (h - 0.6) * 0.1, 0.34, 0.05, 0.05);
    c.glow(a.x, y + 0.6, a.z + 0.1, 2.6, 0xa050ff, 0.5);
    c.glow(a.x, y + 1.4, a.z, 1.9, 0x8040e0, 0.26);
    c.emit({ x: a.x, y: y + 1.2, z: a.z + 0.2, color: 0xa050ff, power: 14, range: 8, flicker: 0.2 });
  },
} satisfies Record<string, Prop>);
