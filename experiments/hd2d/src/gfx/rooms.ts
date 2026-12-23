/**
 * Indoors: each town builds and furnishes its houses its own way. A room's walls, floor, windows and light come from the
 * town it belongs to (HOMES); what hangs between the windows comes from the town and from what the room is for (USES).
 * All of it is flat against the back wall, above the furniture, or flat on the floor.
 */
import * as THREE from 'three';
import type { MapDef } from '../../core/data/maps';
import { Kit } from '../arenakit';
import { shaft } from './air';
import type { WallStyle } from './skin';
import type { Diorama } from './diorama';
import { banner, books, chains, depths, gears, grate, hanging, picture, sconce, shield, type Bay, type On } from './dungeon';
import { hash2 } from './noise';
import { mat } from './geo';
import { crystal, flat } from './props';
import type { Mood } from './stage';
import { window3, type Win } from './townkit';

interface Home {
  walls?: Partial<WallStyle>;
  wood?: string;
  win: Win;
  /** daylight through it */
  light: number;
  mood?: Partial<Mood>;
  /** round the house: dark and light */
  out: [number, number];
  /** colours of rugs and cloth: border, field, pattern */
  cloth: [number, number, number];
  own: On[];
}

// ------------------------------------------------------------------ things on a wall

const F = (c: number, e?: number) => flat(c, e);
const cloth = (c: number) => mat('linen', { color: c });
const hearth: On = (k, b) => {
  const s = k.m('stone');
  k.box(s, b.x, 0, b.z + 0.12, 1.5, 1.25, 0.3);
  k.box(k.m('timberH'), b.x, 1.25, b.z + 0.16, 1.75, 0.12, 0.42);
  k.box(s, b.x, 1.37, b.z + 0.08, 1.05, b.h - 1.4, 0.22);
  k.box(F(0x140a08), b.x, 0.06, b.z + 0.22, 0.86, 0.86, 0.14);
  for (const d of [-0.18, 0.05, 0.22]) k.limb(k.m('bark'), [b.x + d - 0.18, 0.14, b.z + 0.3], [b.x + d + 0.14, 0.2, b.z + 0.32], 0.05, 0.05, 5);
  for (const [d, f] of [[-0.2, 0.9], [0.02, 1.35], [0.22, 0.85]]) k.fire(b.x + d, 0.18, b.z + 0.33, f, 0xff8a30);
  k.glow(b.x, 0.5, b.z + 0.4, 2.2, 0xff7828, 0.42);
  k.lamp(b.x, 0.7, b.z + 0.9, 0xff8a3c, 10, 6, 0.22);
  for (const [d, c] of [[-0.6, 0x8a4a38], [0.55, 0x4a6a7a]]) k.g.lathe(k.m('stone', { color: c }), b.x + d, 1.37, b.z + 0.22, [[0.07, 0], [0.1, 0.12], [0.05, 0.24]], 7);
  k.box(F(0xe8dcc0), b.x + 0.25, 1.37, b.z + 0.24, 0.05, 0.16, 0.05);
};
const shelf = (put: (k: Kit, x: number, y: number, z: number, i: number) => void, w = 1.3): On => (k, b) => {
  for (const y of [1.35, 1.95]) {
    k.box(k.m('timberH'), b.x, y, b.z + 0.15, w, 0.06, 0.24);
    for (let i = 0; i < 5; i++) put(k, b.x - w / 2 + 0.14 + (i * (w - 0.28)) / 4, y + 0.06, b.z + 0.16, i + (y > 1.5 ? 5 : 0) + b.n * 10);
  }
};
const plates = shelf((k, x, y, z, i) => {
  if (i % 3 === 1) return k.g.lathe(k.m('stone', { color: 0xd0a080 }), x, y, z, [[0.06, 0], [0.09, 0.1], [0.07, 0.17]], 7);
  k.g.push(x, y + 0.13, z - 0.04, 0, 1, 1.35);
  k.g.lathe(F([0xe8e4d8, 0x5a82b0, 0xb85a40][i % 3]), 0, 0, 0, [[0.13, 0], [0.13, 0.02], [0, 0.03]], 9);
  k.g.pop();
});
const bottles = (...hues: number[]) => shelf((k, x, y, z, i) => {
  const c = hues[i % hues.length];
  k.g.lathe(F(c, new THREE.Color(c).multiplyScalar(0.3).getHex()), x, y, z, [[0.07, 0], [0.08, 0.13], [0.03, 0.2], [0.035, 0.27]], 7);
});
const goods = shelf((k, x, y, z, i) => {
  if (i % 4 === 0) k.box(k.m('lumber'), x, y, z, 0.2, 0.2, 0.18);
  else if (i % 4 === 1) k.g.lathe(k.m('stone', { color: 0xb88868 }), x, y, z, [[0.07, 0], [0.11, 0.1], [0.06, 0.2], [0.08, 0.24]], 8);
  else if (i % 4 === 2) k.g.rock(k.m('linen'), x, y, z, 0.1, 0.14, 0.09, i, 1);
  else k.box(F([0x7a3a38, 0x3a5a6a, 0x5a6a3a][i % 3]), x, y, z, 0.16, 0.14, 0.18);
});
const herbs: On = (k, b) => {
  k.limb(k.m('timber'), [b.x - 0.75, 2.2, b.z + 0.14], [b.x + 0.75, 2.2, b.z + 0.14], 0.03, 0.03, 4);
  for (let i = 0; i < 6; i++) {
    const x = b.x - 0.6 + i * 0.24;
    const c = [0x5a7a3a, 0x8a6a9a, 0x7a8a4a, 0xa88a40][Math.floor(hash2(i, b.n) * 4)];
    k.g.push(x, 2.2, b.z + 0.14, i, 1, Math.PI);
    k.g.lathe(F(c), 0, 0, 0, [[0.02, 0], [0.05, 0.12], [0.11, 0.36 + hash2(i, b.n, 2) * 0.14], [0, 0.42]], 6);
    k.g.pop();
  }
};
const pegs: On = (k, b) => {
  k.box(k.m('timberH'), b.x, 1.95, b.z + 0.05, 1.3, 0.1, 0.06);
  for (const [d, c, l] of [[-0.42, 0x6a4a34, 0.85], [0.02, 0x3e5670, 0.75], [0.42, 0x7a3a34, 0.55]]) {
    k.box(k.m('timber'), b.x + d, 1.95, b.z + 0.13, 0.05, 0.05, 0.14);
    k.g.lathe(cloth(c), b.x + d, 1.98 - l, b.z + 0.13, [[0.2, 0], [0.15, l * 0.6], [0.05, l]], 7);
  }
};
const chart: On = (k, b) => {
  k.box(k.m('timberH'), b.x, 1.24, b.z + 0.04, 1.5, 1.02, 0.05);
  k.box(F(0xd8c498), b.x, 1.3, b.z + 0.07, 1.38, 0.9, 0.03);
  const land = [[-0.35, 1.5, 0.5, 0.34], [-0.1, 1.72, 0.42, 0.3], [0.36, 1.46, 0.34, 0.42], [0.2, 1.95, 0.3, 0.12]];
  for (const [d, y, w, h] of land) k.box(F(0x8a9a60), b.x + d, y, b.z + 0.09, w, h, 0.02);
  for (let i = 0; i < 6; i++) k.box(F(0xa83a30), b.x - 0.4 + i * 0.16, 1.62 + Math.sin(i * 1.3) * 0.12, b.z + 0.105, 0.06, 0.03, 0.02);
};
const clock: On = (k, b) => {
  k.box(k.m('timber', { color: 0xb08060 }), b.x, 1.15, b.z + 0.1, 0.42, 1.0, 0.18);
  k.g.push(b.x, 1.9, b.z + 0.2, 0, 1, Math.PI / 2);
  k.g.lathe(k.m('gold'), 0, 0, 0, [[0.24, 0], [0.24, 0.04]], 14);
  k.g.lathe(F(0xf0e8d0), 0, 0.02, 0, [[0.19, 0], [0.19, 0.04], [0, 0.041]], 14);
  k.g.pop();
  k.box(F(0x201814), b.x, 1.9, b.z + 0.27, 0.025, 0.14, 0.02);
  k.box(F(0x201814), b.x + 0.045, 1.89, b.z + 0.27, 0.1, 0.025, 0.02);
  const o = new THREE.Group();
  const p = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.02).translate(0, -0.21, 0), k.m('gold'));
  const q = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 10).rotateX(Math.PI / 2).translate(0, -0.44, 0), k.m('gold'));
  o.add(p, q);
  o.position.set(b.x, 1.68, b.z + 0.21);
  k.add(o);
  k.every((t) => ((o.rotation.z = Math.sin(t * 3.1) * 0.16), o.updateMatrix(), o.updateMatrixWorld(true)));
};
const tools: On = (k, b) => {
  k.box(k.m('lumberH'), b.x, 1.25, b.z + 0.04, 1.5, 0.95, 0.05);
  const I = k.m('metal', { color: 0xa8a4b0 });
  const T = k.m('timber');
  for (const [d, h] of [[-0.55, 0.6], [-0.2, 0.5], [0.15, 0.62], [0.5, 0.5]]) {
    k.limb(T, [b.x + d, 2.05 - h, b.z + 0.11], [b.x + d, 2.05, b.z + 0.11], 0.03, 0.03, 5);
    if (d < -0.4) k.box(I, b.x + d, 1.98, b.z + 0.12, 0.3, 0.13, 0.1);
    else if (d < 0) for (const s of [-1, 1]) k.limb(I, [b.x + d, 1.75, b.z + 0.12], [b.x + d + s * 0.08, 2.08, b.z + 0.12], 0.025, 0.02, 4);
    else if (d < 0.3) k.g.lathe(I, b.x + d, 2.0, b.z + 0.12, [[0.07, 0], [0, 0.2]], 5);
    else k.box(I, b.x + d + 0.05, 1.9, b.z + 0.12, 0.2, 0.18, 0.03);
  }
};
const blades: On = (k, b) => {
  k.box(k.m('timberH'), b.x, 1.55, b.z + 0.05, 1.5, 0.08, 0.08);
  k.box(k.m('timberH'), b.x, 1.1, b.z + 0.05, 1.5, 0.08, 0.08);
  for (let i = 0; i < 4; i++) {
    const x = b.x - 0.55 + i * 0.37;
    k.box(k.m('metal', { color: [0xc8c8d8, 0xd8c8b0, 0xb8c8d8][i % 3] }), x, 1.15, b.z + 0.12, 0.09, 0.95, 0.03);
    k.g.lathe(k.m('metal', { color: 0xc8c8d8 }), x, 2.1, b.z + 0.12, [[0.045, 0], [0, 0.14]], 4);
    k.box(k.m('gold'), x, 1.12, b.z + 0.12, 0.26, 0.06, 0.06);
    k.box(k.m('leather'), x, 0.88, b.z + 0.12, 0.06, 0.24, 0.06);
  }
};
const net: On = (k, b) => {
  const m = F(0xa89470);
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const y = (x: number, r: number) => b.h - 0.25 - r - Math.sin(x * Math.PI) * 0.4 * (1 + r);
    k.limb(m, [b.x - 0.95 + t * 1.9, y(t, 0), b.z + 0.1], [b.x - 0.95 + t * 1.9, y(t, 0.7), b.z + 0.14], 0.012, 0.012, 3);
    if (i < 6) for (let r = 0; r < 4; r++) k.limb(m, [b.x - 0.95 + t * 1.9, y(t, r * 0.23), b.z + 0.12], [b.x - 0.95 + (t + 1 / 6) * 1.9, y(t + 1 / 6, r * 0.23), b.z + 0.12], 0.012, 0.012, 3);
    if (i % 2 === 0) k.g.rock(F([0xd86a4a, 0x5ab0b0, 0xe8c860][(i / 2) % 3]), b.x - 0.95 + t * 1.9, y(t, 0) - 0.07, b.z + 0.17, 0.09, 0.09, 0.09, i, 1);
  }
};
const wheel: On = (k, b) => {
  const [y, z] = [1.85, b.z + 0.1];
  k.g.push(b.x, y, z, 0, 1, Math.PI / 2);
  k.g.lathe(k.m('timber', { color: 0xc89060 }), 0, 0, 0, [[0.34, 0], [0.46, 0], [0.46, 0.08], [0.34, 0.08], [0.34, 0]], 16);
  k.g.lathe(k.m('gold'), 0, 0, 0, [[0.11, 0], [0.11, 0.12], [0, 0.13]], 10);
  k.g.pop();
  for (let i = 0; i < 8; i++) k.limb(k.m('timber', { color: 0xc89060 }), [b.x, y, z + 0.04], [b.x + Math.cos((i * Math.PI) / 4) * 0.62, y + Math.sin((i * Math.PI) / 4) * 0.62, z + 0.04], 0.03, 0.035, 5);
};
const oars: On = (k, b) => {
  for (const s of [-1, 1]) {
    k.limb(k.m('timber', { color: 0xd8b080 }), [b.x - s * 0.55, 1.15, b.z + 0.08], [b.x + s * 0.45, 2.35, b.z + 0.1], 0.035, 0.03, 5);
    k.limb(k.m('lumber', { color: s > 0 ? 0xd87860 : 0x70a8b8 }), [b.x + s * 0.36, 2.24, b.z + 0.1], [b.x + s * 0.62, 2.55, b.z + 0.1], 0.1, 0.07, 4);
  }
};
const antlers: On = (k, b) => {
  k.g.rock(k.m('timber'), b.x, 1.72, b.z + 0.06, 0.24, 0.3, 0.05, 2, 1);
  const m = F(0xd8c8a8);
  for (const s of [-1, 1]) {
    const p = [[0.06, 1.95], [0.32, 2.12], [0.5, 2.42], [0.46, 2.7]];
    for (let i = 0; i < 3; i++) k.limb(m, [b.x + s * p[i][0], p[i][1], b.z + 0.16 + i * 0.03], [b.x + s * p[i + 1][0], p[i + 1][1], b.z + 0.19 + i * 0.03], 0.045 - i * 0.01, 0.035 - i * 0.01, 5);
    k.limb(m, [b.x + s * 0.32, 2.12, b.z + 0.19], [b.x + s * 0.3, 2.42, b.z + 0.24], 0.03, 0.01, 4);
    k.limb(m, [b.x + s * 0.5, 2.42, b.z + 0.22], [b.x + s * 0.68, 2.6, b.z + 0.24], 0.025, 0.01, 4);
  }
};
const skis: On = (k, b) => {
  for (const s of [-1, 1]) k.limb(k.m('lumber', { color: 0xd86a4a }), [b.x + s * 0.4, 1.05, b.z + 0.08], [b.x - s * 0.25, 2.6, b.z + 0.1], 0.06, 0.05, 4);
  k.g.push(b.x, 1.8, b.z + 0.13, 0, 1, Math.PI / 2);
  k.g.lathe(k.m('timber'), 0, 0, 0, [[0.2, 0], [0.26, 0], [0.26, 0.05], [0.2, 0.05], [0.2, 0]], 10);
  k.g.pop();
};
const furs: On = (k, b) => {
  k.g.rock(k.m('thatch', { color: 0xb09078 }), b.x, 1.75, b.z + 0.04, 0.6, 0.62, 0.05, b.n, 2);
  for (const [x, y] of [[-0.5, 1.25], [0.5, 1.25], [-0.5, 2.2], [0.5, 2.2]]) k.g.rock(k.m('thatch', { color: 0xb09078 }), b.x + x, y, b.z + 0.04, 0.17, 0.2, 0.04, b.n + x * 4, 1);
};
const weave = (...c: number[]): On => (k, b) => {
  const [w, h] = [1.15, 1.25];
  const y = 1.12;
  k.limb(k.m('timber'), [b.x - w / 2 - 0.1, y + h, b.z + 0.1], [b.x + w / 2 + 0.1, y + h, b.z + 0.1], 0.035, 0.035, 5);
  k.box(cloth(c[0]), b.x, y, b.z + 0.07, w, h, 0.04);
  for (let i = 0; i < 4; i++) k.box(cloth(c[1 + (i % (c.length - 1))]), b.x, y + 0.12 + i * 0.29, b.z + 0.09, w, 0.12, 0.02);
  for (let i = 0; i < 5; i++) {
    k.g.push(b.x - w / 2 + 0.16 + i * 0.21, y + h / 2, b.z + 0.1, 0, 1, 0);
    k.g.rock(cloth(c[c.length - 1]), 0, 0, 0, 0.08, 0.11, 0.02, 1, 0);
    k.g.pop();
  }
  for (let i = 0; i < 9; i++) k.box(cloth(c[0]), b.x - w / 2 + 0.07 + i * 0.128, y - 0.1, b.z + 0.07, 0.04, 0.11, 0.02);
};
const garland = (...c: number[]): On => (k, b) => {
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const y = b.h - 0.35 - Math.sin(t * Math.PI) * 0.4;
    k.g.rock(F(c[i % c.length]), b.x - 0.95 + t * 1.9, y, b.z + 0.14, 0.09, 0.09, 0.07, i, 1);
    if (i % 2) k.g.rock(F(0x4a6a34), b.x - 0.9 + t * 1.9, y - 0.05, b.z + 0.12, 0.1, 0.06, 0.05, i, 0);
  }
};
const lamps = (...c: number[]): On => (k, b) => {
  for (let i = 0; i < 4; i++) {
    const x = b.x - 0.78 + i * 0.52;
    const y = b.h - 0.62 - Math.sin(((i + 0.5) / 4) * Math.PI) * 0.35;
    const col = c[i % c.length];
    k.limb(F(0x3a2a24), [x - 0.26, y + 0.36, b.z + 0.16], [x + 0.26, y + 0.36, b.z + 0.16], 0.012, 0.012, 3);
    k.g.rock(F(new THREE.Color(col).multiplyScalar(0.5).getHex(), new THREE.Color(col).multiplyScalar(0.85).getHex()), x, y + 0.14, b.z + 0.18, 0.13, 0.17, 0.13, i, 1);
    k.box(F(0x4a3020), x, y + 0.29, b.z + 0.18, 0.12, 0.05, 0.12);
    k.glow(x, y + 0.14, b.z + 0.28, 1.1, col, 0.3);
  }
  k.lamp(b.x, b.h - 0.9, b.z + 0.8, c[0], 6, 6, 0.06);
};
/** blown glass on a wire, catching the light */
const baubles: On = (k, b) => {
  for (let i = 0; i < 6; i++) {
    const c = [0xff9a50, 0x60d0d0, 0xe070a0, 0xf0d060][i % 4];
    const x = b.x - 0.75 + i * 0.3;
    const y = 1.6 + hash2(i, b.n) * 0.7;
    k.limb(F(0x807068), [x, y, b.z + 0.16], [x, b.h - 0.16, b.z + 0.1], 0.008, 0.008, 3);
    k.g.rock(F(new THREE.Color(c).multiplyScalar(0.7).getHex(), new THREE.Color(c).multiplyScalar(0.45).getHex()), x, y, b.z + 0.16, 0.1, 0.11, 0.1, i, 2);
    k.glow(x, y, b.z + 0.24, 0.6, c, 0.24);
  }
};
const shells: On = (k, b) => {
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.283;
    k.g.rock(F([0xf0d8c8, 0xe8a898, 0xc8e0e0][i % 3]), b.x + Math.cos(a) * 0.42, 1.8 + Math.sin(a) * 0.42, b.z + 0.1, 0.12, 0.1, 0.05, i, 1);
  }
  k.g.push(b.x, 1.8, b.z + 0.05, 0, 1, Math.PI / 2);
  k.g.lathe(k.m('timber'), 0, 0, 0, [[0.38, 0], [0.46, 0], [0.46, 0.05], [0.38, 0.05], [0.38, 0]], 12);
  k.g.pop();
};
const stained = (light: number, ...c: number[]): On => (k, b) => {
  window3(k.c, b.x, 0.95, b.z + 0.03, { shape: 'point', w: 0.95, h: b.h - 1.35, frame: k.m('stone'), glass: F(0x201820), bars: [0, 0], glow: false, sill: false });
  for (let y = 0; y < 6; y++) for (let x = 0; x < 3; x++) {
    const q = c[Math.floor(hash2(x === 2 ? 0 : x, y, 4) * c.length)];
    if (y === 5 && x !== 1) continue;
    k.box(F(new THREE.Color(q).multiplyScalar(0.35).getHex(), new THREE.Color(q).multiplyScalar(0.8).getHex()), b.x - 0.28 + x * 0.28, 1.0 + y * ((b.h - 1.6) / 6), b.z + 0.1, 0.24, (b.h - 1.6) / 6 - 0.04, 0.02);
  }
  k.shaft(b.x, b.h - 0.6, b.z + 0.14, 0.9, 0.3, light, 0.26, 0.9);
};

// ------------------------------------------------------------------ how each town lives

const HOMES: Record<string, Home> = {
  brindle: { win: { w: 0.9, h: 0.86, bars: [1, 1], flowers: [0xe85a50, 0xf0d060, 0xe890b0] }, light: 0xffe0a0, out: [0x0c1410, 0x24382c], cloth: [0x7a2c2c, 0xb84a3c, 0xf0c860], own: [garland(0xe8c050, 0xe07050, 0xf0e8d0), herbs] },
  wyn: { walls: { side: 'plaster', high: 2.9 }, wood: 'lumberFloor', win: { shape: 'circle', w: 0.92, bars: [1, 1], frameHex: 0x90c0d0, sill: false }, light: 0xe8f4ff, mood: { sun: 0xfff0dc, sky: 0xd0e8f4, ground: 0x7a7060 }, out: [0x0a2030, 0x2c5c74], cloth: [0x2c5470, 0x4a88a0, 0xf0ead8], own: [net, wheel, oars] },
  cinder: { walls: { side: 'brick', high: 2.7 }, wood: 'stone', win: { shape: 'round', w: 0.7, h: 0.95, bars: [1, 1], frame: undefined }, light: 0xffa860, mood: { sun: 0xffc89a, sky: 0xe0b0a0, ground: 0x7a4a3c, ambient: 1.25 }, out: [0x180806, 0x6a2410], cloth: [0x4a2420, 0x98402c, 0xf0a040], own: [sconce(0xff9a48), weave(0x6a2c24, 0xd87838, 0x2c2428, 0xf0c060), chains] },
  greyfen: { walls: { side: 'innerWall', high: 2.7 }, wood: 'lumberFloor', win: { w: 0.72, h: 1.0, bars: [2, 2], frameHex: 0x8a8a90 }, light: 0xc0c8e8, mood: { sunPower: 1.7, sun: 0xd0d0f0, sky: 0xb8b4c8, ground: 0x6a6460, ambient: 1.1 }, out: [0x10101a, 0x3a3a50], cloth: [0x3a4238, 0x5c6a50, 0xc8c090], own: [herbs, lamps(0xffb050), pegs] },
  lanternrest: { walls: { side: 'innerWall', high: 2.9 }, wood: 'parquet', win: { shape: 'round', w: 0.8, h: 1.1, bars: [1, 2], frameHex: 0xc08060 }, light: 0x90a0e0, mood: { sunPower: 1.4, sun: 0xffd0a0, sky: 0xd0b0b0, ground: 0x6a4a48, ambient: 1.0 }, out: [0x0c0c20, 0x343060], cloth: [0x5a2440, 0xa04460, 0xf8d080], own: [lamps(0xffa040, 0xff7050, 0xffd070), weave(0x5a2440, 0xd87050, 0xf0c060, 0x4a80a0), lamps(0xffc060, 0xff8a40)] },
  hearthwick: { walls: { side: 'lumberH', high: 2.7 }, win: { w: 0.7, h: 0.72, bars: [1, 1], shutter: 0xa8483c, frameHex: 0xd89a68 }, light: 0xc0dcff, mood: { sun: 0xffe0b8, sky: 0xd8dcf0, ground: 0x8a6448, ambient: 1.2 }, out: [0x142438, 0x6c94bc], cloth: [0x8a2c28, 0xf0e8dc, 0x3a6488], own: [weave(0x9a3428, 0xf0e8dc, 0x3a6488, 0xe0b050), antlers, furs, skis] },
  tidewell: { walls: { side: 'plaster', high: 2.8 }, wood: 'lumberFloor', win: { w: 0.85, h: 0.9, bars: [1, 1], frameHex: 0x70b0b0, shutter: 0x4a9a98 }, light: 0xd8fff4, mood: { sun: 0xfff4dc, sky: 0xc8f0ec, ground: 0x7a7868, ambient: 1.3 }, out: [0x062428, 0x2c7c80], cloth: [0x1c5c60, 0x58b0a8, 0xf8e8c8], own: [shells, net, oars] },
  cullet: { walls: { side: 'brick', high: 2.9 }, wood: 'stone', win: { shape: 'round', w: 0.9, h: 1.15, bars: [2, 2], frameHex: 0xb08a78 }, light: 0xffc890, mood: { sun: 0xffd8b0, sky: 0xd8c0d0, ground: 0x7a5048, ambient: 1.25 }, out: [0x180c14, 0x6a3440], cloth: [0x4c2c50, 0xb86048, 0x60c8c8], own: [baubles, bottles(0xff9a50, 0x60d0d0, 0xe070a0), weave(0x4c2c50, 0x60a8a8, 0xe89050, 0xf0d8b0)] },
  candlemere: { walls: { side: 'manorFace', high: 3 }, wood: 'parquet', win: { shape: 'point', w: 0.78, h: 1.4, bars: [1, 3], frame: undefined }, light: 0xffc080, mood: { sunPower: 1.9, sun: 0xffc890, sky: 0xc8a8b0, ground: 0x6a4840, ambient: 1.15 }, out: [0x140c14, 0x54343c], cloth: [0x40243c, 0x8a3c50, 0xe8c070], own: [sconce(0xffb860), garland(0xc85060, 0xf0d8c0, 0x8a3850), picture] },
  lastlight: { walls: { high: 2.6 }, win: { w: 0.7, h: 0.6, bars: [1, 0], sill: false }, light: 0xc0a8e8, mood: { ambient: 1.25 }, out: [0x0a0616, 0x34204c], cloth: [0x3a2850, 0x64407c, 0xe8c070], own: [hanging(0xffb060), banner(0x4a2a88, 0xe8c060), shield(0x5a3a88)] },
  dream_kael: { walls: { side: 'innerWall', top: 'timberH', rough: 0, high: 2.7 }, wood: 'wood', win: { w: 0.9, h: 0.9, bars: [1, 1], flowers: [0xe85a50, 0xf0d060, 0xe890b0] }, light: 0xffe4a0, mood: { sun: 0xffd890, sunPower: 3, sky: 0xffe0d0, ground: 0x9a7458, ambient: 1.4, back: 0x3a3070 }, out: [0x4a3c88, 0xf0b0c8], cloth: [0x7a2c2c, 0xb84a3c, 0xf0c860], own: [garland(0xe8c050, 0xe07050, 0xf0e8d0), herbs] },
  dream_lyra: { walls: { side: 'manorFace', top: 'timberH', rough: 0, high: 3 }, wood: 'parquet', win: { shape: 'point', w: 0.86, h: 1.5, bars: [1, 3] }, light: 0xffeec0, mood: { sun: 0xffe8b0, sunPower: 3, sky: 0xe8d0f0, ground: 0x8a6070, ambient: 1.4, back: 0x3a3070 }, out: [0x4a3c88, 0xf0b0c8], cloth: [0x8a5080, 0xe0a0c0, 0xfff0d8], own: [garland(0xe0b0c0, 0xb0a0e0, 0xf0e0c0), picture] },
  dream_tobin: { walls: { side: 'brick', top: 'stone', rough: 0, high: 3 }, wood: 'stone', win: { shape: 'point', w: 0.78, h: 1.5, bars: [1, 3], frame: undefined }, light: 0xfff0c8, mood: { sun: 0xfff0d0, sunPower: 2.8, sky: 0xd8dcff, ground: 0x7a6a70, ambient: 1.3, back: 0x3a3070 }, out: [0x4a3c88, 0xf0b0c8], cloth: [0x40508c, 0x90a0d8, 0xf8f0d8], own: [stained(0xffe0a0, 0xe05a50, 0x50a0e0, 0xf0c850, 0x60b070), sconce(0xffc070)] },
  dream_vex: { walls: { side: 'lumberH', top: 'timberH', rough: 0, high: 2.6 }, wood: 'lumberFloor', win: { shape: 'circle', w: 0.8, bars: [1, 1], frameHex: 0xe0b060, sill: false }, light: 0xb0f0ff, mood: { sun: 0xfff0d0, sunPower: 2.8, sky: 0xc0f0f8, ground: 0x7a6454, ambient: 1.4, back: 0x3a3070 }, out: [0x4a3c88, 0xf0b0c8], cloth: [0x1c5c60, 0x58b0a8, 0xf8e8c8], own: [net, chart, oars] },
  ship: { walls: { side: 'lumberH', high: 2.6 }, wood: 'lumberFloor', win: { shape: 'circle', w: 0.66, bars: [0, 0], frameHex: 0xe0b060, sill: false }, light: 0xa8e0f0, mood: { sunPower: 1.5, sky: 0xa8c0b8, ground: 0x5a4a3c, ambient: 1.05 }, out: [0x04181c, 0x1c5058], cloth: [0x3a2430, 0x7a3038, 0xe0b860], own: [net, hanging(0xffb060), chains, chart] },
  manor: { win: { shape: 'point', w: 0.86, h: 1.5, bars: [1, 3] }, light: 0xa8b0f0, out: [0x140810, 0x583048], cloth: [0x4a2040, 0x8a5080, 0xf0d0c0], own: [picture, sconce(0xffb860), garland(0xe0b0c0, 0xb0a0e0, 0xf0e0c0)] },
};
/** by the last part of a room's name */
const USES: [RegExp, On[]][] = [
  [/inn$/, [hearth, plates, pegs]],
  [/chapel$/, [stained(0xffe0a0, 0xe05a50, 0x50a0e0, 0xf0c850, 0x60b070), sconce(0xffc070)]],
  [/(shop|store)$/, [goods, bottles(0x70c0a0, 0xd06060, 0x6080d0, 0xe0c060), herbs]],
  [/(smith|forge)$/, [tools, blades, grate, shield(0x6a4a3a), gears]],
  [/infirmary$/, [herbs, bottles(0x80c8d0, 0xe0e0d0, 0x90c080)]],
  [/(hall|elder|elder_house|command)$/, [chart, clock, hearth, picture]],
  [/(harbour_house)$/, [chart, clock, oars]],
  [/house$/, [hearth, clock, plates, picture]],
  [/nursery$/, [clock]],
];
const homeOf = (map: MapDef) => HOMES[map.id.startsWith('vg_') ? 'brindle' : map.id.startsWith('dream_') ? map.id : /^(gullwreck|isle_hold)$/.test(map.id) ? 'ship' : map.id === 'siege_elder' ? 'brindle' : map.id.startsWith('manor') ? 'manor' : (map.exit?.to ?? '')] ?? HOMES.brindle;

export function roomLook(map: MapDef) {
  const h = homeOf(map);
  return { walls: { high: 2.8, ...h.walls } as Partial<WallStyle>, ground: h.wood ? { wood: h.wood, dreamFloor: h.wood } : undefined, mood: h.mood };
}

export function furnish(d: Diorama, height: (x: number, y: number) => number) {
  const { map, cells } = d;
  const k = new Kit(d);
  const home = homeOf(map);
  const W = cells[0].length;
  const H = cells.length;
  const z = 2;
  const lit = d.night ? 0x5070c0 : home.light;
  const glass = F(new THREE.Color(lit).multiplyScalar(0.3).getHex(), new THREE.Color(lit).multiplyScalar(d.night ? 0.5 : 0.92).getHex());
  const tall = (x: number) => /shelf|altar|throne|statue|pillar|kiln|icon|cabinet|mirror|furnace|organ/i.test(cells[2]?.[x]?.obj ?? '');
  const h = height(Math.floor(W / 2), 1) > 1 ? height(Math.floor(W / 2), 1) : 2.8;
  const open = (x: number) => x > 0 && x < W - 1 && height(x, 1) > 1 && height(x, 2) < 0.1 && !tall(x);
  const use = USES.find(([r]) => r.test(map.id))?.[1] ?? [];
  const list: On[] = [];
  for (let i = 0; i < Math.max(use.length, home.own.length); i++) list.push(...[use[i], home.own[i]].filter(Boolean));
  let n = 0;
  let wins = 0;
  // from the middle out: windows and other things by turns, wherever nothing tall stands
  for (let x = 1; x < W - 1; x++) {
    if (!open(x)) continue;
    let e = x;
    while (open(e + 1)) e++;
    const len = e - x + 1;
    const parts = Math.max(1, Math.round(len / 1.75));
    for (let i = 0; i < parts; i++) {
      const cx = x + ((i + 0.5) * len) / parts;
      const window = parts === 1 ? wins === 0 || n % 2 === 1 : i % 2 === (parts % 2 ? 0 : 1);
      const b: Bay = { x: cx, z, h, i, n: n + wins + map.id.length, mid: false, r: hash2(cx * 2, 5) };
      if (window) {
        wins++;
        const wh = home.win.shape === 'circle' ? (home.win.w ?? 0.8) : (home.win.h ?? 0.8);
        const y = Math.max(1.12, Math.min(1.35, h - wh - 0.4));
        window3(k.c, cx, y, z + 0.03, { ...home.win, glass, glow: false });
        if (map.theme !== 'camp') k.add(shaft(cx, y + wh * 0.95, z + 0.12, home.win.w ?? 0.8, y + wh * 0.95, 0.4, 0.9, lit, d.night ? 0.1 : 0.2));
        k.glow(cx, y + wh / 2, z + 0.3, 2.2, lit, 0.2);
      } else {
        // a hearth stands on the floor, so only where the floor before it is free
        const free = !cells[2][Math.floor(cx)]?.obj && !map.npcs.some((q) => Math.abs(q.x + 0.5 - cx) < 1 && q.y === 2) && !map.chests.some((q) => Math.abs(q.x + 0.5 - cx) < 1.2 && q.y === 2) && len / parts >= 1.4;
        let f = list[n % Math.max(1, list.length)];
        if ((f === hearth || f === books || f === grate) && !free) {
          n++;
          f = list[n % list.length];
          if (f === hearth || f === grate) f = home.own[0];
        }
        f(k, b);
        n++;
      }
    }
    x = e;
  }
  // a rug on the largest clear stretch of floor
  const bare = (x: number, y: number) => cells[y]?.[x] && height(x, y) < 0.1 && !/^carpet/.test(cells[y][x].base) && !cells[y][x].solid && !map.chests.some((q) => q.x === x && q.y === y);
  let best = { a: 0, x: 0, y: 0, w: 0, h: 0 };
  for (let y = 2; y < H - 2; y++)
    for (let x = 1; x < W - 3; x++)
      for (const [w, q] of [[4, 2], [3, 2], [2, 2]]) {
        let ok = w * q > best.a;
        for (let j = 0; ok && j < q; j++) for (let i = 0; ok && i < w; i++) ok = !!bare(x + i, y + j);
        const mid = Math.abs(x + w / 2 - W / 2);
        if (ok) best = { a: w * q + (mid < 1 ? 0.5 : 0), x, y, w, h: q };
      }
  if (best.a && map.theme !== 'manor' && !/chapel|hold|wreck|smith|forge/.test(map.id)) {
    const [cx, cz, w, q] = [best.x + best.w / 2, best.y + best.h / 2, best.w - 0.5, best.h - 0.5];
    const [edge, field, mark] = home.cloth.map(cloth);
    k.box(edge, cx, 0, cz, w, 0.025, q);
    k.box(field, cx, 0.01, cz, w - 0.24, 0.022, q - 0.24);
    for (let i = 0; i < best.w * 2; i++) k.box(mark, cx - w / 2 + 0.3 + (i * (w - 0.6)) / (best.w * 2 - 1), 0.02, cz + (i % 2 ? 0.28 : -0.28), 0.16, 0.017, 0.16);
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) k.box(mark, cx + s * (w / 2 + 0.05), 0, cz - q / 2 + 0.1 + (i * (q - 0.2)) / 7, 0.1, 0.015, 0.05);
  }
  if (/^cu_/.test(map.id)) for (const x of [1.35, W - 1.35]) crystal(k.c, x, 0, 2.2, 0.4, 0x60d0d0, 0.2);
  k.lamp(W / 2, 2.1, H / 2, 0xffb870, 7, 9, 0.06);
  k.add(depths(W, H, home.out));
  k.done();
}
