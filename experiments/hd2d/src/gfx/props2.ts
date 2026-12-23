/** Furniture, machines and landmarks of the later chapters. */
import { bush, card, crystal, flame, flat, limb, PROPS, W, type At, type Ctx3 } from './props';
import { hash2 } from './noise';

type Prop = (c: Ctx3, a: At) => void;
const HALF = Math.PI / 2;
const IRON = () => W('metal', { color: 0x5a5458 });
const DARK = () => W('metal', { color: 0x36323c });
const BRASS = () => W('gold', { color: 0xe0b070 });

/** A disc standing upright, facing the camera. */
function disc(c: Ctx3, m: ReturnType<typeof W>, x: number, y: number, z: number, r: number, t: number, seg = 18) {
  c.g.push(x, y, z, 0, 1, HALF);
  c.g.lathe(m, 0, 0, 0, [[0, 0], [r, 0], [r, t], [0, t]], seg);
  c.g.pop();
}

function pedestal(c: Ctx3, a: At) {
  const y = c.h(a.x, a.z);
  const m = W('stone');
  c.g.box(m, a.x, y, a.z, 0.86, 0.16, 0.74);
  c.g.lathe(m, a.x, y + 0.16, a.z, [[0.34, 0], [0.24, 0.12], [0.24, 0.4], [0.38, 0.54], [0.38, 0.62], [0.26, 0.6], [0, 0.56]], 12, { uvW: 2 });
}

function brazier(c: Ctx3, a: At, color: number, lit = true) {
  const y = c.h(a.x, a.z);
  for (let k = 0; k < 3; k++) {
    const q = (k / 3) * Math.PI * 2 + 0.5;
    limb(c.g, DARK(), [a.x + Math.cos(q) * 0.4, y, a.z + Math.sin(q) * 0.34], [a.x + Math.cos(q) * 0.18, y + 0.75, a.z + Math.sin(q) * 0.16], 0.05, 0.04);
  }
  c.g.lathe(IRON(), a.x, y + 0.66, a.z, [[0.1, 0], [0.34, 0.12], [0.46, 0.34], [0.5, 0.36], [0.44, 0.4], [0.3, 0.3], [0, 0.26]], 14);
  if (!lit) return;
  flame(c, a.x, y + 1.0, a.z, 2.8, color);
  flame(c, a.x - 0.16, y + 0.96, a.z + 0.05, 1.7, color);
  flame(c, a.x + 0.17, y + 0.96, a.z + 0.04, 1.9, color);
  c.glow(a.x, y + 1.3, a.z, 4.2, color, 0.32);
  c.emit({ x: a.x, y: y + 1.7, z: a.z + 0.3, color, power: 16, range: 10, flicker: 0.3 });
}

function altar(c: Ctx3, a: At) {
  const y = c.h(a.x, a.z);
  const m = W('stone');
  c.g.box(m, a.x, y, a.z, 0.98, 0.14, 0.86);
  c.g.box(m, a.x, y + 0.14, a.z, 0.78, 0.5, 0.6);
  c.g.box(m, a.x, y + 0.64, a.z, 0.96, 0.12, 0.78);
  c.g.box(W('cloth'), a.x, y + 0.762, a.z, 0.4, 0.015, 0.8);
  c.g.box(W('cloth'), a.x, y + 0.36, a.z + 0.395, 0.4, 0.4, 0.015);
  // a sun disc between two candles
  disc(c, BRASS(), a.x, y + 1.16, a.z - 0.12, 0.25, 0.05, 20);
  for (let k = 0; k < 8; k++) {
    const q = (k / 8) * Math.PI * 2;
    limb(c.g, BRASS(), [a.x + Math.cos(q) * 0.24, y + 1.16 + Math.sin(q) * 0.24, a.z - 0.1], [a.x + Math.cos(q) * 0.4, y + 1.16 + Math.sin(q) * 0.4, a.z - 0.1], 0.03, 0.008, 4);
  }
  for (const s of [-1, 1]) {
    c.g.box(flat(0xf0e6d0), a.x + s * 0.38, y + 0.76, a.z + 0.12, 0.08, 0.2, 0.08);
    flame(c, a.x + s * 0.38, y + 0.98, a.z + 0.12, 0.6);
  }
  c.emit({ x: a.x, y: y + 1.6, z: a.z + 0.4, color: 0xffc070, power: 8, range: 7, flicker: 0.12 });
}

function moonwell(c: Ctx3, a: At) {
  const y = c.h(a.x, a.z);
  c.g.lathe(W('stone', { color: 0xc8d4f0 }), a.x, y, a.z, [[0.62, 0], [0.58, 0.34], [0.64, 0.4], [0.62, 0.48], [0.46, 0.46], [0.44, 0.3], [0, 0.3]], 18, { uvW: 4 });
  c.g.lathe(flat(0x4060a0, 0x90c0ff), a.x, y + 0.38, a.z, [[0.45, 0], [0, 0.005]], 18);
  for (let k = 0; k < 4; k++) crystal(c, a.x + Math.cos(k * 1.6 + 0.6) * 0.6, y, a.z + Math.sin(k * 1.6 + 0.6) * 0.5, 0.5 + (k % 2) * 0.2, 0xa0c8ff, 0.2 - k * 0.1);
  c.glow(a.x, y + 0.7, a.z, 4.5, 0x80b0ff, 0.45);
  c.emit({ x: a.x, y: y + 1.3, z: a.z + 0.3, color: 0x90b8ff, power: 18, range: 11, flicker: 0.05 });
}

function gear(c: Ctx3, m: ReturnType<typeof W>, x: number, y: number, z: number, r: number, spokes = 6) {
  c.g.push(x, y, z, 0, 1, HALF);
  c.g.lathe(m, 0, 0, 0, [[r * 0.8, 0], [r, 0], [r, 0.09], [r * 0.8, 0.09], [r * 0.8, 0]], 18);
  c.g.pop();
  for (let k = 0; k < spokes; k++) {
    const q = (k / spokes) * Math.PI * 2;
    limb(c.g, m, [x, y, z + 0.045], [x + Math.cos(q) * r * 0.85, y + Math.sin(q) * r * 0.85, z + 0.045], 0.035, 0.035, 5);
    limb(c.g, m, [x + Math.cos(q) * r, y + Math.sin(q) * r, z + 0.045], [x + Math.cos(q) * r * 1.16, y + Math.sin(q) * r * 1.16, z + 0.045], 0.045, 0.045, 5);
  }
  disc(c, m, x, y, z - 0.03, r * 0.22, 0.15, 10);
}

function lever(c: Ctx3, a: At, down: boolean) {
  const y = c.h(a.x, a.z);
  c.g.box(W('stone'), a.x, y, a.z, 0.72, 0.26, 0.6);
  c.g.box(IRON(), a.x, y + 0.26, a.z, 0.44, 0.16, 0.34);
  const s = down ? 1 : -1;
  const end: [number, number, number] = [a.x + s * 0.42, y + 1.04, a.z + 0.04];
  limb(c.g, IRON(), [a.x, y + 0.34, a.z + 0.04], end, 0.055, 0.045, 7);
  c.g.rock(flat(down ? 0x1e6a40 : 0x8a2020, down ? 0x40d080 : 0xff5040), end[0], end[1], end[2], 0.11, 0.11, 0.11, 2, 2);
  c.glow(end[0], end[1], end[2] + 0.1, 0.9, down ? 0x50ff9a : 0xff6040, 0.4);
}

function rails(c: Ctx3, a: At, along: 'x' | 'z') {
  const y = c.h(a.x, a.z);
  c.g.push(a.x, y, a.z, along === 'x' ? HALF : 0);
  for (let k = 0; k < 3; k++) c.g.box(W('timberH'), (hash2(a.tx + k, a.ty) - 0.5) * 0.05, 0, -0.34 + k * 0.34, 0.9, 0.06, 0.15);
  for (const s of [-1, 1]) c.g.box(W('metal', { color: 0xa89888 }), s * 0.28, 0.06, 0, 0.07, 0.07, 1.02);
  c.g.pop();
}

function mirror(c: Ctx3, a: At, lit: boolean) {
  const y = c.h(a.x, a.z);
  c.g.lathe(BRASS(), a.x, y, a.z, [[0.4, 0], [0.34, 0.1], [0.08, 0.22], [0.07, 0.6]], 12);
  c.g.push(a.x, y + 1.15, a.z, 0.12, 1, -0.12);
  disc(c, BRASS(), 0, 0, -0.06, 0.6, 0.08, 22);
  disc(c, flat(lit ? 0x907040 : 0x4a6a88, lit ? 0xffe0a0 : 0x3a5a78), 0, 0, 0.0, 0.5, 0.04, 22);
  c.g.box(flat(0x90b0c8, lit ? 0xffffff : 0x8ab4d0), -0.12, 0.02, 0.05, 0.08, 0.34, 0.01);
  c.g.pop();
  if (!lit) return;
  c.glow(a.x, y + 1.15, a.z + 0.2, 4, 0xffe0a0, 0.6);
  c.emit({ x: a.x, y: y + 1.5, z: a.z + 0.5, color: 0xffe0a8, power: 18, range: 11 });
}

function furnace(c: Ctx3, a: At, lit: boolean) {
  const y = c.h(a.x, a.z);
  const b = W('brick', { color: 0xb89080 });
  c.g.box(b, a.x, y, a.z, 0.98, 1.3, 0.8);
  c.g.box(W('base'), a.x, y + 1.3, a.z, 1.06, 0.14, 0.88);
  c.g.box(b, a.x, y + 1.44, a.z - 0.1, 0.5, 0.95, 0.46);
  c.g.box(W('base'), a.x, y + 0.12, a.z + 0.36, 0.72, 0.8, 0.12);
  c.g.box(flat(lit ? 0x601800 : 0x0a0808, lit ? 0xff7828 : undefined), a.x, y + 0.16, a.z + 0.39, 0.5, 0.58, 0.08);
  if (!lit) return;
  for (let k = 0; k < 3; k++) flame(c, a.x - 0.15 + k * 0.15, y + 0.24, a.z + 0.44, 1.2, 0xff8a30);
  c.glow(a.x, y + 0.5, a.z + 0.5, 3.4, 0xff8030, 0.4);
  c.emit({ x: a.x, y: y + 0.8, z: a.z + 1.0, color: 0xff8030, power: 14, range: 9, flicker: 0.25 });
}

function bellows(c: Ctx3, a: At, lit: boolean) {
  const y = c.h(a.x, a.z);
  c.g.box(W('timber'), a.x, y, a.z, 0.96, 0.22, 0.8);
  for (let k = 0; k < 5; k++) c.g.box(W('leather'), a.x, y + 0.22 + k * 0.11, a.z, 0.72 + (k % 2) * 0.12, 0.11, 0.6 + (k % 2) * 0.1);
  c.g.box(W('lumberH'), a.x, y + 0.78, a.z, 0.94, 0.1, 0.76);
  limb(c.g, W('timber'), [a.x + 0.2, y + 0.86, a.z], [a.x + 0.56, y + 1.5, a.z], 0.05, 0.05);
  c.g.push(a.x - 0.42, y + 0.36, a.z, 0, 1, 0, HALF);
  c.g.lathe(BRASS(), 0, 0, 0, [[0.15, 0], [0.08, 0.3]], 10);
  c.g.pop();
  if (lit) {
    c.glow(a.x - 0.7, y + 0.4, a.z + 0.1, 2.2, 0xff8a38, 0.6);
    c.emit({ x: a.x - 0.4, y: y + 1.1, z: a.z + 0.4, color: 0xff8a38, power: 11, range: 8, flicker: 0.3 });
  }
}

function candles(c: Ctx3, a: At, lit: boolean) {
  const y = c.h(a.x, a.z);
  c.g.lathe(BRASS(), a.x, y, a.z, [[0.3, 0], [0.26, 0.07], [0.05, 0.14], [0.05, 0.9], [0.12, 0.96]], 10);
  for (const [dx, h] of [[-0.34, 1.0], [0, 1.18], [0.34, 1.0]] as const) {
    if (dx) limb(c.g, BRASS(), [a.x, y + 0.72, a.z], [a.x + dx, y + h - 0.04, a.z], 0.035, 0.03);
    c.g.lathe(BRASS(), a.x + dx, y + h - 0.05, a.z, [[0.04, 0], [0.11, 0.06], [0.1, 0.08]], 9);
    c.g.box(flat(0xe8dcc4), a.x + dx, y + h, a.z, 0.09, 0.26, 0.09);
    if (lit) flame(c, a.x + dx, y + h + 0.28, a.z, 0.8, 0xffb860);
  }
  if (lit) {
    c.glow(a.x, y + 1.4, a.z, 3.4, 0xffb060, 0.4);
    c.emit({ x: a.x, y: y + 1.6, z: a.z + 0.3, color: 0xffb468, power: 14, range: 9, flicker: 0.15 });
  }
}

function lampHouse(c: Ctx3, a: At, lit: boolean) {
  const y = c.h(a.x, a.z);
  c.g.box(W('base'), a.x, y, a.z, 0.92, 0.24, 0.84);
  c.g.lathe(DARK(), a.x, y + 0.24, a.z, [[0.3, 0], [0.14, 0.14], [0.12, 0.75], [0.36, 0.9], [0.36, 0.96]], 10);
  for (let k = 0; k < 6; k++) {
    const q = (k / 6) * Math.PI * 2 + 0.26;
    limb(c.g, DARK(), [a.x + Math.cos(q) * 0.33, y + 1.18, a.z + Math.sin(q) * 0.33], [a.x + Math.cos(q) * 0.33, y + 1.95, a.z + Math.sin(q) * 0.33], 0.03, 0.03, 4);
  }
  c.g.lathe(flat(lit ? 0x805020 : 0x24203a, lit ? 0xffc468 : 0x1a1630), a.x, y + 1.2, a.z, [[0.26, 0], [0.28, 0.35], [0.24, 0.72]], 10);
  c.g.lathe(DARK(), a.x, y + 1.94, a.z, [[0.44, 0], [0.3, 0.16], [0.1, 0.32], [0.05, 0.46], [0, 0.48]], 10);
  if (!lit) return;
  c.glow(a.x, y + 1.55, a.z + 0.2, 6, 0xffb450, 0.6);
  c.emit({ x: a.x, y: y + 1.9, z: a.z + 0.5, color: 0xffb860, power: 34, range: 15, flicker: 0.06 });
}

function clockFace(c: Ctx3, x: number, y: number, z: number, r: number) {
  disc(c, BRASS(), x, y, z - 0.05, r, 0.08, 24);
  disc(c, flat(0xe8dcc0, 0x6a5c40), x, y, z, r * 0.86, 0.05, 24);
  for (let k = 0; k < 12; k++) {
    const q = (k / 12) * Math.PI * 2;
    c.g.box(flat(0x2a2030), x + Math.cos(q) * r * 0.72, y + Math.sin(q) * r * 0.72 - r * 0.04, z + 0.055, r * 0.07, r * 0.08, 0.01);
  }
  // ten past four
  const hand = (deg: number, l: number, t: number) => limb(c.g, flat(0x201828), [x, y, z + 0.07], [x + Math.sin((deg * Math.PI) / 180) * l, y + Math.cos((deg * Math.PI) / 180) * l, z + 0.07], t, t * 0.5, 4);
  hand(125, r * 0.45, r * 0.05);
  hand(60, r * 0.68, r * 0.035);
}

function banner(c: Ctx3, a: At) {
  const y = c.h(a.x, a.z);
  c.g.box(DARK(), a.x, y, a.z - 0.1, 0.5, 0.12, 0.4);
  c.g.box(DARK(), a.x, y + 0.1, a.z - 0.1, 0.07, 2.2, 0.07);
  c.g.box(DARK(), a.x, y + 2.2, a.z - 0.06, 0.86, 0.07, 0.07);
  const cl = W('cloth', { color: 0xb8a0d8, double: true });
  c.g.box(cl, a.x, y + 0.85, a.z - 0.02, 0.72, 1.35, 0.02);
  for (const s of [-1, 1]) c.g.quad(cl, [a.x + s * 0.36 - 0.36 * (s > 0 ? 1 : 0), y + 0.86, a.z - 0.01], [a.x + s * 0.36 + 0.36 * (s < 0 ? 1 : 0), y + 0.86, a.z - 0.01], [a.x + s * 0.18, y + 0.6, a.z - 0.01], [a.x + s * 0.18, y + 0.6, a.z - 0.01]);
  disc(c, BRASS(), a.x, y + 1.6, a.z, 0.2, 0.02, 16);
  disc(c, cl, a.x + 0.07, y + 1.64, a.z + 0.015, 0.16, 0.015, 16);
}

const MORE: Record<string, Prop> = {
  pedestal,
  shrine: (c, a) => {
    if (a.map === 'siege3') return brazier(c, a, 0x9a58ff);
    if (a.map === 'moon2') return moonwell(c, a);
    if (a.map === 'slag3') return brazier(c, a, 0xffa040);
    altar(c, a);
  },
  emptySeal: (c, a) => {
    pedestal(c, a);
    const y = c.h(a.x, a.z) + 0.74;
    c.g.lathe(DARK(), a.x, y, a.z, [[0.3, 0], [0.32, 0.05], [0.2, 0.06], [0.18, 0.03], [0, 0.03]], 16);
  },
  sluice: (c, a) => {
    const y = c.h(a.x, a.z);
    for (const s of [-1, 1]) c.g.box(W('stone'), a.x + s * 0.4, y, a.z - 0.05, 0.18, 1.0, 0.36);
    c.g.box(W('stone'), a.x, y + 0.95, a.z - 0.05, 1.0, 0.16, 0.42);
    gear(c, IRON(), a.x, y + 0.72, a.z + 0.18, 0.42);
  },
  rails: (c, a) => rails(c, a, 'z'),
  railsH: (c, a) => rails(c, a, 'x'),
  cart: (c, a) => {
    const y = c.h(a.x, a.z);
    const t = W('lumberH');
    for (const s of [-1, 1]) for (const e of [-1, 1]) disc(c, IRON(), a.x + s * 0.26, y + 0.14, a.z + e * 0.3, 0.14, 0.05, 10);
    c.g.box(IRON(), a.x, y + 0.2, a.z, 0.84, 0.08, 0.56);
    c.g.box(t, a.x, y + 0.28, a.z, 0.86, 0.4, 0.6);
    for (const s of [-1, 1]) c.g.box(IRON(), a.x + s * 0.36, y + 0.27, a.z, 0.06, 0.44, 0.64);
    for (let k = 0; k < 7; k++) {
      const px = a.x + (hash2(k, a.seed) - 0.5) * 0.6;
      const pz = a.z + (hash2(k, a.seed, 1) - 0.5) * 0.36;
      if (k % 3 === 0) crystal(c, px, y + 0.62, pz, 0.3, 0x60d0f0, (hash2(k, 2) - 0.5) * 0.9);
      else c.g.rock(W('mountain'), px, y + 0.62, pz, 0.15, 0.14, 0.14, k, 1);
    }
  },
  lever: (c, a) => lever(c, a, false),
  leverDown: (c, a) => lever(c, a, true),
  drift: (c, a) => {
    const y = c.h(a.x, a.z);
    c.g.rock(W('snow'), a.x, y - 0.1, a.z, 0.62, 0.42, 0.48, a.seed, 2);
    c.g.rock(W('snow'), a.x + 0.34, y - 0.1, a.z + 0.16, 0.36, 0.28, 0.3, a.seed + 1, 2);
  },
  furnace: (c, a) => furnace(c, a, true),
  furnaceCold: (c, a) => furnace(c, a, false),
  anvil: (c, a) => {
    const y = c.h(a.x, a.z);
    c.g.lathe(W('bark'), a.x, y, a.z, [[0.34, 0], [0.31, 0.42], [0, 0.43]], 11, { uvW: 2 });
    c.g.box(IRON(), a.x, y + 0.42, a.z, 0.4, 0.08, 0.3);
    c.g.box(IRON(), a.x, y + 0.5, a.z, 0.22, 0.14, 0.18);
    c.g.box(IRON(), a.x, y + 0.64, a.z, 0.62, 0.16, 0.28);
    c.g.push(a.x + 0.3, y + 0.73, a.z, 0, 1, 0, -HALF);
    c.g.lathe(IRON(), 0, 0, 0, [[0.09, 0], [0.01, 0.28]], 8);
    c.g.pop();
    c.g.box(flat(0x802000, 0xff7020), a.x - 0.12, y + 0.8, a.z + 0.04, 0.3, 0.035, 0.07);
    limb(c.g, W('lumber'), [a.x + 0.36, y + 0.84, a.z + 0.1], [a.x + 0.02, y + 0.86, a.z + 0.16], 0.03, 0.03);
    c.g.box(IRON(), a.x + 0.02, y + 0.82, a.z + 0.16, 0.12, 0.1, 0.2);
    c.glow(a.x - 0.12, y + 0.86, a.z + 0.1, 0.9, 0xff7830, 0.5);
  },
  bellows: (c, a) => bellows(c, a, false),
  bellowsLit: (c, a) => bellows(c, a, true),
  mirror: (c, a) => mirror(c, a, false),
  mirrorLit: (c, a) => mirror(c, a, true),
  bellframe: (c, a) => bell(c, a, false),
  villagebell: (c, a) => bell(c, a, true),
  candleOut: (c, a) => candles(c, a, false),
  candleLit: (c, a) => candles(c, a, true),
  portrait: (c, a) => {
    // hangs on the wall behind the tile
    const z = a.z - 0.44;
    const y = 0.95;
    c.g.box(BRASS(), a.x, y, z, 0.8, 1.02, 0.07);
    c.g.box(flat(0x2a2030), a.x, y + 0.08, z + 0.02, 0.64, 0.86, 0.07);
    const robe = [0x6a2434, 0x2c3c6a, 0x3a5a3c, 0x5a3a6a][a.seed % 4];
    c.g.lathe(flat(robe), a.x, y + 0.1, z + 0.03, [[0.26, 0], [0.22, 0.24], [0.08, 0.4]], 9);
    c.g.rock(flat(0xd8b090), a.x, y + 0.6, z + 0.05, 0.1, 0.13, 0.07, 1, 2);
    c.g.rock(flat([0x3a2418, 0xc8c0b8, 0x7a4a24][a.seed % 3]), a.x, y + 0.7, z + 0.03, 0.12, 0.09, 0.07, 2, 2);
  },
  clock: (c, a) => {
    const y = c.h(a.x, a.z);
    const t = W('timber');
    c.g.box(t, a.x, y, a.z - 0.1, 0.72, 0.4, 0.5);
    c.g.box(t, a.x, y + 0.4, a.z - 0.1, 0.52, 1.0, 0.4);
    c.g.box(flat(0x140c10), a.x, y + 0.5, a.z + 0.1, 0.34, 0.8, 0.02);
    limb(c.g, BRASS(), [a.x + 0.03, y + 1.3, a.z + 0.13], [a.x + 0.06, y + 0.75, a.z + 0.13], 0.015, 0.015, 4);
    disc(c, BRASS(), a.x + 0.06, y + 0.7, a.z + 0.12, 0.09, 0.03, 12);
    c.g.box(t, a.x, y + 1.4, a.z - 0.1, 0.74, 0.7, 0.5);
    c.g.box(t, a.x, y + 2.1, a.z - 0.1, 0.84, 0.1, 0.58);
    clockFace(c, a.x, y + 1.76, a.z + 0.15, 0.3);
  },
  bigclock: (c, a) => {
    const y = c.h(a.x, a.z);
    c.g.box(DARK(), a.x, y, a.z, 0.9, 0.4, 0.7);
    for (const s of [-1, 1]) c.g.box(DARK(), a.x + s * 0.4, y + 0.4, a.z - 0.1, 0.12, 0.9, 0.3);
    clockFace(c, a.x, y + 1.55, a.z, 0.72);
    gear(c, BRASS(), a.x - 0.24, y + 0.64, a.z + 0.2, 0.22);
    gear(c, BRASS(), a.x + 0.2, y + 0.56, a.z + 0.26, 0.16);
    c.glow(a.x, y + 1.55, a.z + 0.3, 2.4, 0xffe0a0, 0.18);
  },
  cat: (c, a) => {
    const y = c.h(a.x, a.z);
    const m = flat(0x2a2630);
    c.g.box(W('cloth'), a.x, y, a.z, 0.7, 0.16, 0.5);
    c.g.rock(m, a.x, y + 0.3, a.z, 0.22, 0.18, 0.15, 1, 2);
    c.g.rock(m, a.x + 0.17, y + 0.48, a.z + 0.04, 0.12, 0.11, 0.11, 2, 2);
    for (const s of [-1, 1]) c.g.lathe(m, a.x + 0.17 + s * 0.06, y + 0.55, a.z + 0.04, [[0.04, 0], [0, 0.1]], 4);
    for (const s of [-1, 1]) c.g.box(flat(0x406020, 0xb0ff60), a.x + 0.17 + s * 0.045, y + 0.47, a.z + 0.145, 0.03, 0.03, 0.01);
    limb(c.g, m, [a.x - 0.2, y + 0.26, a.z], [a.x - 0.34, y + 0.6, a.z], 0.04, 0.03);
  },
  cradle: (c, a) => {
    const y = c.h(a.x, a.z);
    for (const s of [-1, 1]) c.g.lathe(W('timber'), a.x + s * 0.34, y, a.z, [[0.06, 0], [0.05, 0.5]], 6);
    c.g.box(W('lumberH'), a.x, y + 0.14, a.z, 0.84, 0.36, 0.52);
    c.g.box(W('linen'), a.x, y + 0.42, a.z, 0.74, 0.12, 0.44);
    c.g.box(W('cloth', { color: 0xd0b0ff }), a.x + 0.12, y + 0.46, a.z, 0.5, 0.12, 0.46);
    c.g.box(W('timber'), a.x - 0.42, y + 0.14, a.z, 0.06, 0.8, 0.54);
    limb(c.g, BRASS(), [a.x - 0.42, y + 0.9, a.z], [a.x, y + 1.3, a.z], 0.02, 0.015, 4);
    crystal(c, a.x, y + 1.0, a.z, 0.2, 0xffe0a0, 0);
  },
  vines: (c, a) => {
    bush(c, a.x, a.z, 1.0, a.seed);
    const m = W('leafC', { cut: true, wind: 'leaf' });
    for (let k = 0; k < 12; k++) card(c.g, m, a.x + (hash2(k, a.seed) - 0.5) * 0.8, c.h(a.x, a.z) + 0.5 + k * 0.14, a.z - 0.2 + hash2(k, a.seed, 1) * 0.3, 0.5, k, 0.3, [0, 0.5, 0.8], 0.8 + (k % 3) * 0.12);
  },
  banner,
  armsrack: (c, a) => {
    const y = c.h(a.x, a.z);
    for (const s of [-1, 1]) c.g.box(W('timber'), a.x + s * 0.44, y, a.z, 0.09, 1.1, 0.3);
    for (const yy of [0.35, 0.9]) c.g.box(W('lumberH'), a.x, y + yy, a.z, 0.94, 0.08, 0.1);
    for (let k = 0; k < 4; k++) {
      const x = a.x - 0.3 + k * 0.2;
      if (k % 2) {
        limb(c.g, W('lumber'), [x, y + 0.04, a.z + 0.14], [x + 0.02, y + 1.6, a.z - 0.02], 0.025, 0.025, 5);
        c.g.lathe(W('metal'), x + 0.02, y + 1.58, a.z - 0.02, [[0.07, 0], [0, 0.26]], 4);
      } else {
        c.g.box(W('metal'), x, y + 0.12, a.z + 0.1, 0.09, 0.95, 0.03);
        c.g.box(BRASS(), x, y + 1.05, a.z + 0.1, 0.24, 0.05, 0.06);
        c.g.box(W('timber'), x, y + 1.1, a.z + 0.1, 0.05, 0.2, 0.05);
      }
    }
  },
  tentflap: (c, a) => {
    // the way into a tent: dark cloth drawn aside, a lamp within
    const z = a.z + 0.5;
    c.g.box(flat(0x100a0c, c.night ? 0x5a3418 : undefined), a.x, 0, z + 0.01, 0.62, 1.15, 0.02);
    for (const s of [-1, 1]) c.g.quad(W('linen', { double: true, color: 0xc8b090 }), [a.x + s * 0.06, 1.22, z + 0.03], [a.x + s * 0.42, 1.22, z + 0.03], [a.x + s * 0.46, 0, z + 0.12], [a.x + s * 0.3, 0, z + 0.1]);
    c.glow(a.x, 0.6, z + 0.2, 1.6, 0xffa850, 0.35);
  },
  chainheap: (c, a) => {
    const y = c.h(a.x, a.z);
    for (let k = 0; k < 16; k++) {
      const q = hash2(k, a.seed) * 6.3;
      const r = hash2(k, a.seed, 1) * 0.34;
      c.g.push(a.x + Math.cos(q) * r, y + 0.05 + (1 - r * 2.4) * 0.3 * hash2(k, 5), a.z + Math.sin(q) * r * 0.8, q, 1, hash2(k, 7) * 1.4);
      c.g.lathe(IRON(), 0, 0, 0, [[0.09, 0], [0.15, 0], [0.15, 0.05], [0.09, 0.05], [0.09, 0]], 8);
      c.g.pop();
    }
    c.g.rock(DARK(), a.x + 0.3, y, a.z + 0.2, 0.18, 0.2, 0.18, 3, 2);
  },
  gloom: (c, a) => {
    // living dark that bars the way until the lamps are lit
    const y = c.h(a.x, a.z);
    const m = flat(0x0a0614);
    for (let k = 0; k < 9; k++) c.g.rock(m, a.x + (hash2(k, a.seed) - 0.5) * 0.7, y + hash2(k, a.seed, 1) * 1.3, a.z + (hash2(k, a.seed, 2) - 0.5) * 0.5, 0.3, 0.34, 0.26, a.seed + k, 1);
    for (let k = 0; k < 2; k++) c.g.box(flat(0x301050, 0xb070ff), a.x - 0.1 + k * 0.2, y + 0.95 + (a.seed % 3) * 0.12, a.z + 0.36, 0.06, 0.035, 0.02);
    c.glow(a.x, y + 0.8, a.z + 0.3, 1.8, 0x5020a0, 0.35);
  },
  biglamp: (c, a) => lampHouse(c, a, false),
  biglampLit: (c, a) => lampHouse(c, a, true),
  tallmirror: (c, a) => {
    const y = c.h(a.x, a.z);
    const f = W('metal', { color: 0xb8c0d0 });
    c.g.box(f, a.x, y, a.z, 0.86, 0.14, 0.46);
    c.g.box(f, a.x, y + 0.14, a.z - 0.05, 0.82, 1.9, 0.1);
    c.g.box(flat(0x5a7898, 0x4a6a90), a.x, y + 0.24, a.z + 0.0, 0.64, 1.62, 0.03);
    for (let k = 0; k < 3; k++) {
      c.g.push(a.x - 0.16 + k * 0.13, y + 0.5 + k * 0.24, a.z + 0.02, 0, 1, 0, 0.5);
      c.g.box(flat(0xa0c0dc, 0xa8cce8), 0, 0, 0, 0.05, 0.6 - k * 0.12, 0.004);
      c.g.pop();
    }
    c.g.lathe(f, a.x, y + 2.02, a.z - 0.05, [[0.2, 0], [0.1, 0.12], [0.04, 0.26], [0, 0.28]], 8);
    c.glow(a.x, y + 1.1, a.z + 0.25, 2.2, 0x90b8ff, 0.2);
  },
  boat: (c, a) => {
    // a rowing boat drawn up on the shore or afloat beside it
    const y = c.h(a.x, a.z);
    const t = W('lumberH', { double: true });
    const n = 8;
    const half = (k: number) => Math.sin(Math.min(1, (k / n) * 1.25 + 0.12) * HALF) * (k === n ? 0.05 : 1) * 0.36 * (k > 5 ? 1 - (k - 5) * 0.3 : 1);
    for (let k = 0; k < n; k++) {
      const x0 = a.x - 0.8 + (k / n) * 1.6;
      const x1 = x0 + 1.6 / n;
      const [h0, h1] = [half(k), half(k + 1)];
      const [t0, t1] = [0.42 + (k / n) ** 3 * 0.2, 0.42 + ((k + 1) / n) ** 3 * 0.2];
      for (const s of [-1, 1]) {
        c.g.quad(t, [x0, y + t0, a.z + s * h0], [x1, y + t1, a.z + s * h1], [x1, y + 0.06, a.z + s * h1 * 0.5], [x0, y + 0.06, a.z + s * h0 * 0.5]);
        limb(c.g, W('timber'), [x0, y + t0, a.z + s * h0], [x1, y + t1, a.z + s * h1], 0.035, 0.035, 5);
      }
      c.g.quad(t, [x0, y + 0.08, a.z - h0 * 0.52], [x1, y + 0.08, a.z - h1 * 0.52], [x1, y + 0.08, a.z + h1 * 0.52], [x0, y + 0.08, a.z + h0 * 0.52]);
    }
    c.g.box(W('timber'), a.x - 0.79, y + 0.06, a.z, 0.05, 0.36, half(0) * 2);
    for (const dx of [-0.35, 0.15]) c.g.box(W('lumberH'), a.x + dx, y + 0.28, a.z, 0.16, 0.05, 0.62);
    limb(c.g, W('lumber'), [a.x - 0.6, y + 0.36, a.z + 0.05], [a.x + 0.7, y + 0.62, a.z + 0.3], 0.025, 0.025, 5);
  },
  throne: (c, a) => {
    const y = c.h(a.x, a.z);
    const m = W('keepFace');
    c.g.box(m, a.x, y, a.z, 1.3, 0.2, 1.1);
    c.g.box(m, a.x, y + 0.2, a.z, 0.86, 0.42, 0.7);
    c.g.box(W('cloth', { color: 0xb080ff }), a.x, y + 0.62, a.z + 0.04, 0.62, 0.08, 0.58);
    c.g.box(m, a.x, y + 0.2, a.z - 0.38, 0.92, 1.9, 0.16);
    for (const s of [-1, 1]) {
      c.g.box(m, a.x + s * 0.43, y + 0.6, a.z, 0.16, 0.32, 0.7);
      c.g.lathe(m, a.x + s * 0.43, y + 2.1, a.z - 0.38, [[0.12, 0], [0.05, 0.4], [0, 0.6]], 6);
    }
    crystal(c, a.x, y + 1.7, a.z - 0.26, 0.5, 0xb080ff, 0);
    c.glow(a.x, y + 1.9, a.z, 2.6, 0xa060ff, 0.4);
  },
  blackglass: (c, a) => {
    const y = c.h(a.x, a.z);
    const m = W('glass', { color: 0x3a2c50 });
    for (let k = 0; k < 4; k++) c.g.rock(m, a.x + (hash2(k, a.seed) - 0.5) * 0.6, y, a.z + (hash2(k, a.seed, 1) - 0.5) * 0.5, 0.2, 0.7 + hash2(k, a.seed, 2) * 0.7, 0.18, a.seed + k, 1);
    c.glow(a.x, y + 0.5, a.z, 1.6, 0x8040ff, 0.25);
  },
};

function bell(c: Ctx3, a: At, hung: boolean) {
  const y = c.h(a.x, a.z);
  const t = W('timber');
  c.g.box(W('base'), a.x, y, a.z, 1.3, 0.18, 0.8);
  for (const s of [-1, 1]) c.g.box(t, a.x + s * 0.52, y + 0.18, a.z, 0.14, 1.9, 0.16);
  c.g.box(W('timberH'), a.x, y + 2.0, a.z, 1.4, 0.16, 0.2);
  for (const s of [-1, 1]) limb(c.g, t, [a.x + s * 0.5, y + 1.6, a.z], [a.x + s * 0.2, y + 2.0, a.z], 0.05, 0.05);
  if (hung) c.g.lathe(BRASS(), a.x, y + 1.12, a.z, [[0.38, 0], [0.33, 0.1], [0.25, 0.4], [0.2, 0.68], [0.08, 0.8], [0.04, 0.9]], 14);
  else c.g.box(flat(0xb8a070), a.x + 0.1, y + 1.3, a.z, 0.03, 0.72, 0.03);
}

Object.assign(PROPS, MORE);
