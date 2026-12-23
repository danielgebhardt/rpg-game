/** Chapter 1's monsters, sculpted at three times the detail of the original sprites. They face right, toward the party. */
import { PixelCanvas, darken, lighten, mix, rng, type RGB } from '../../core/engine/pixel';
import { PadCanvas, Sculpt, eyeball, hash, noise, ramp, type Mat, type P2, type P4 } from './monsculpt';

export interface Drawn { canvas: PixelCanvas; glow?: PixelCanvas }
export type HdArt = (t: RGB) => Drawn;

const boneMat = (c: RGB = 0xe4d8b8): Mat => ({ ramp: ramp(c, 1.1), tex: 'bone' });
const INK = 0x120a18;

/** A tooth, claw or horn: a curved spike. */
function spike(s: Sculpt, x: number, y: number, z: number, r: number, tx: number, ty: number, m: Mat, bend = 0) {
  const mx = (x + tx) / 2 + (ty - y) * bend;
  const my = (y + ty) / 2 - (tx - x) * bend;
  s.limb([[x, y, z, r], [mx, my, z + 0.5, r * 0.68], [tx, ty, z, 0.5]], m);
}

/** A toadstool growing at (x, y) with a cap of radius r. */
function toadstool(s: Sculpt, x: number, y: number, z: number, r: number, cap: Mat, stem: Mat, lean = 0) {
  s.limb([[x, y, z, r * 0.42], [x + lean * 0.4, y - r * 0.7, z + 1, r * 0.3], [x + lean, y - r * 1.3, z + 1, r * 0.34]], stem);
  const cx = x + lean;
  const cy = y - r * 1.35;
  const pts: P2[] = [];
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI + (i / 14) * Math.PI;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.85]);
  }
  pts.push([cx + r * 0.6, cy + r * 0.28], [cx, cy + r * 0.36], [cx - r * 0.6, cy + r * 0.28]);
  s.plate(pts, z + 2, cap, { bevel: r * 0.9, bulge: r * 0.8 });
}

/** Pale warts on a mushroom cap, painted after lighting so they keep the cap's shading. */
function dapple(p: PixelCanvas, spots: [number, number, number, number][], c: RGB) {
  for (const [cx, cy, rx, ry] of spots)
    p.ellipse(cx, cy, rx, ry, (nx, ny) => (nx * 0.6 + ny * 0.8 > 0.45 ? darken(c, 0.22) : nx * 0.6 + ny * 0.8 < -0.5 ? lighten(c, 0.5) : c));
}

function slime(t: RGB): Drawn {
  const s = new Sculpt(90, 76);
  const goo: Mat = { ramp: ramp(t, 1.05), tex: 'goo', gloss: 0 };
  // a heavy drop that sags at the foot
  s.plate([[8, 73], [5, 66], [7, 54], [10, 41], [16, 29], [25, 18], [35, 11], [45, 8], [55, 10], [66, 17], [75, 28], [81, 41], [84, 54], [86, 65], [83, 73], [72, 75], [20, 75]], 0, goo, { bevel: 30, bulge: 26 });
  s.ball(17, 67, 6, 12, 8, 9, goo);
  s.ball(33, 69, 11, 12, 7, 9, goo);
  s.ball(56, 69, 11, 14, 7, 9, goo);
  s.ball(75, 67, 6, 11, 8, 9, goo);
  s.soften(7, 9);
  const p = s.render({ ink: 0 });
  const r = goo.ramp;
  const solid = (x: number, y: number) => s.solid(x, y);
  // things swallowed long ago float inside: a paler heart, bubbles, a leaf
  for (let y = 22; y < 68; y++)
    for (let x = 18; x < 76; x++) {
      const d = Math.hypot((x - 48) / 24, (y - 50) / 17) + (noise(x * 0.12, y * 0.12) - 0.5) * 0.5;
      const c = p.get(x, y);
      if (c === null || !solid(x, y)) continue;
      if (d < 0.6) p.px(x, y, mix(c, r[2], 0.34));
      else if (d < 0.72) p.px(x, y, mix(c, r[5], 0.25));
    }
  // lamplight goes in at the top left and pools at the far side of the foot
  for (let y = 8; y < 76; y++)
    for (let x = 4; x < 88; x++) {
      if (!solid(x, y)) continue;
      const g = ((x - 46) / 40) * 0.52 + ((y - 44) / 32) * 0.72;
      const edge = Math.min(1, Math.max(0, Math.hypot((x - 46) / 41, (y - 52) / 44) - 0.3) * 1.7);
      const b = Math.exp(-(((g - 0.62) / 0.3) ** 2)) * edge * 1.15 + (((x * 2 + y * 3) & 3) / 4 - 0.4) * 0.1;
      if (b > 0.6) p.px(x, y, r[5]);
      else if (b > 0.28) p.px(x, y, r[4]);
    }
  const R = rng(t);
  for (let i = 0; i < 13; i++) {
    const x = 18 + R() * 54;
    const y = 28 + R() * 38;
    const q = 1 + R() * 2.4;
    p.ellipse(x, y, q, q, (nx, ny) => (nx * nx + ny * ny > 0.5 ? r[5] : r[3]));
    p.px(x - q * 0.3, y - q * 0.4, 0xffffff);
  }
  // the wet skin: a broad window of light, a thin sheen down the side, a bright foot where light pools
  const sheen = lighten(r[6], 0.45);
  for (let y = 14; y < 46; y++)
    for (let x = 14; x < 44; x++) {
      const u = (x - 33 + (y - 26) * 0.55) / 5.2;
      const v = (y - 27) / 13;
      const d = u * u + v * v;
      const c = p.get(x, y);
      if (c === null) continue;
      if (d < 0.62) p.px(x, y, d < 0.3 ? 0xffffff : sheen);
      else if (d < 1 && ((x + y) & 1)) p.px(x, y, sheen);
    }
  p.ellipse(24, 47, 2, 3, sheen);
  p.px(23, 46, 0xffffff);
  for (let y = 18; y < 70; y++) {
    for (let x = 88; x > 50; x--) {
      if (!solid(x, y)) continue;
      if (solid(x - 3, y)) for (const k of [3, 4]) p.px(x - k, y, mix(p.get(x - k, y)!, r[6], 0.65));
      break;
    }
  }
  // face
  for (const [x, w] of [[45, 6.4], [66, 5.6]] as const) {
    p.ellipse(x, 47, w + 1.2, 8.8, r[1]);
    eyeball(p, x, 47, w, 0x2a2030, { white: 0xfdfcf4, ry: 7.8, look: [0.28, 0.12] });
    p.ellipse(x + 1.8, 48.2, w * 0.5, 4.4, INK);
    p.rect(x - 1, 43, 3, 3, 0xffffff);
    p.px(x + 3, 51, 0xc8d8e8);
  }
  p.line(52, 59, 55, 61, r[0]);
  p.line(55, 61, 60, 60, r[0]);
  p.ellipse(56, 62.5, 2.6, 1.4, darken(r[0], 0.3));
  p.ellipse(38, 57, 3, 1.6, mix(r[4], 0xff9090, 0.45));
  p.ellipse(72, 56, 2.4, 1.5, mix(r[4], 0xff9090, 0.45));
  inkGoo(p, r[0]);
  return { canvas: p };
}
/** Outline for goo: its own deepest colour, not black. */
function inkGoo(p: PixelCanvas, c: RGB) {
  p.outline(mix(c, 0x140a28, 0.45));
}

/** A bat's hand: finger bones with skin stretched between them. side 1 = right wing. */
function batWing(s: Sculpt, sx: number, sy: number, side: 1 | -1, k: number, skin: Mat, arm: Mat, lift = 0) {
  const X = (v: number) => sx + side * v * k;
  const Y = (v: number) => sy + v * k;
  const elbow: P2 = [X(13), Y(-11 - lift)];
  const wrist: P2 = [X(26), Y(-15 - lift)];
  const tips: P2[] = [[X(47), Y(-9)], [X(43), Y(9)], [X(32), Y(16)], [X(19), Y(15)]];
  const notch: P2[] = [[X(40), Y(-1)], [X(34), Y(8)], [X(23), Y(9)], [X(8), Y(9)]];
  const pan = (pts: P2[], i: number) => s.plate(pts, -9 + i * 0.6, skin, { bevel: 5 * k, bulge: 3.4, dir: Math.atan2(pts[1][1] - wrist[1], pts[1][0] - wrist[0]) });
  pan([wrist, tips[0], notch[0], tips[1]], 0);
  pan([wrist, tips[1], notch[1], tips[2]], 1);
  pan([wrist, tips[2], notch[2], tips[3]], 2);
  pan([elbow, wrist, tips[3], notch[3], [sx, sy + 4 * k], [sx, sy - 5 * k]], 3);
  const bone = (a: P2, b: P2, bend: number, r: number) => s.limb([[a[0], a[1], -3, r], [(a[0] + b[0]) / 2 + side * bend * k, (a[1] + b[1]) / 2 - Math.abs(bend) * k * 0.6, -3, r * 0.8], [b[0], b[1], -4, 0.6]], arm);
  bone(wrist, tips[0], 1, 1.5 * k);
  bone(wrist, tips[1], 3, 1.4 * k);
  bone(wrist, tips[2], 2, 1.4 * k);
  bone(wrist, tips[3], 1, 1.3 * k);
  s.limb([[sx, sy, -1, 3.2 * k], [elbow[0], elbow[1], 0, 2.3 * k], [wrist[0], wrist[1], 0, 2 * k]], arm, { straight: true });
  spike(s, wrist[0], wrist[1], 1, 1.4 * k, wrist[0] + side * 3 * k, wrist[1] - 6 * k, boneMat(), side * 0.2);
}

function bat(t: RGB): Drawn {
  const s = new Sculpt(136, 82, [12, 2]);
  const fur: Mat = { ramp: ramp(darken(t, 0.05), 1.1), tex: 'fur', bump: 1 };
  const chest: Mat = { ramp: ramp(mix(lighten(t, 0.3), 0xd8b890, 0.3)), tex: 'fur' };
  const skin: Mat = { ramp: ramp(mix(darken(t, 0.12), 0x8a3a58, 0.32), 1), tex: 'membrane', bump: 1.2 };
  const arm: Mat = { ramp: ramp(darken(t, 0.22)), tex: 'skin' };
  const ear: Mat = { ramp: ramp(mix(t, 0xc86a7a, 0.55)), tex: 'smooth' };
  batWing(s, 48, 42, -1, 1.18, skin, arm, 5);
  batWing(s, 64, 42, 1, 1.18, skin, arm, 5);
  // body, then the head thrust forward
  s.ball(56, 48, 0, 11, 15, 10, fur, 1.5);
  s.ball(57, 50, 4, 7, 11, 8, chest, 1.5);
  for (const x of [51, 62]) {
    s.limb([[x, 60, 3, 2.6], [x + 1, 66, 4, 1.6]], arm);
    for (const d of [-2, 0, 2]) spike(s, x + 1 + d * 0.6, 66, 5, 1, x + 1 + d * 1.5, 71, boneMat());
  }
  for (const [x, d] of [[45, -1], [67, 1]] as const) {
    s.plate([[x - 6, 28], [x - 3 + d * 3, 6], [x + 1 + d * 4, 4], [x + 7, 26]], 5, fur, { bevel: 4, bulge: 3, dir: -1.6 });
    s.plate([[x - 3, 27], [x - 1 + d * 3, 11], [x + 1 + d * 3, 11], [x + 4, 26]], 8.5, ear, { bevel: 4, bulge: -2 });
  }
  s.ball(56, 33, 8, 14.5, 12.5, 12, fur, 1.9);
  s.ball(58, 39, 15, 7, 5.4, 7, chest, 1.6);
  s.soften(1, 3);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow });
  // veins in the wings
  // snub nose, grin and fangs
  p.ellipse(59, 35.5, 2.6, 1.9, 0x3a1828);
  p.rect(57, 34, 2, 1, 0x9a6070);
  p.ellipse(58, 42, 6.5, 3.2, 0x2a0a18);
  p.ellipse(59, 43.6, 3.4, 1.4, 0xb04058);
  for (const [x, l] of [[53, 4], [63, 4], [56, 1], [60, 1]]) for (let k = 0; k <= l; k++) p.rect(x + (k > 2 ? 1 : 0), 40 + k, k > 2 ? 1 : 2, 1, k > 2 ? 0xd8c8a8 : 0xfff8e8);
  for (const [x, r] of [[49, 4.4], [66, 4]] as const) {
    p.ellipse(x, 31, r + 1, r, 0x1a0c1c);
    eyeball(p, x, 31, r, 0xffc040, { pupil: 'slit', glow, look: [0.2, 0.1], ry: r - 0.4 });
    p.line(x - r - 1, x < 57 ? 26 : 29, x + r, x < 57 ? 29 : 26, 0x1a0c1c, 2);
  }
  return { canvas: p, glow };
}

function hare(t: RGB): Drawn {
  const s = new Sculpt(96, 92);
  const fur: Mat = { ramp: ramp(t, 1.1), tex: 'fur', bump: 0.72 };
  const pale: Mat = { ramp: ramp(mix(lighten(t, 0.4), 0xf4e8d0, 0.5)), tex: 'fur', bump: 0.6 };
  const inner: Mat = { ramp: ramp(0xd08a80), tex: 'smooth' };
  const thorn: Mat = { ramp: ramp(0x5a6a34, 1.25), tex: 'smooth', gloss: 0.5 };
  const leaf: Mat = { ramp: ramp(0x5a9a3a), tex: 'moss' };
  // tail, haunch, back
  s.ball(10, 62, -2, 9, 8.5, 9, pale, 2.6);
  s.ball(31, 60, 0, 21, 21, 17, fur, 2.5);
  s.ball(48, 58, 0, 19, 18, 15, fur, 2.6);
  s.ball(56, 68, 5, 12, 11, 9, pale, 1.8);
  // hind leg, folded to spring
  s.ball(29, 68, 11, 15, 14, 10, fur, 1.3);
  s.limb([[20, 80, 14, 5.5], [34, 84, 16, 5], [46, 85, 16, 4.4]], fur);
  // forelegs
  s.limb([[57, 68, 4, 6], [61, 78, 6, 4.4], [64, 86, 8, 3.8], [69, 87, 8, 3.4]], fur);
  s.limb([[50, 70, 10, 6.5], [53, 79, 12, 4.8], [55, 86, 14, 4], [61, 87, 14, 3.8]], fur);
  // ears laid back a little, the near one torn
  s.limb([[62, 32, -4, 5], [55, 16, -5, 5.6], [47, 4, -6, 1.6]], fur, { flat: 0.5 });
  s.limb([[70, 32, 2, 5], [68, 14, 2, 6.2], [63, 3, 2, 2]], fur, { flat: 0.5 });
  s.limb([[70, 30, 4.4, 2.4], [68, 15, 4.6, 3.2], [64, 7, 4, 1]], inner, { flat: 0.4 });
  // head
  s.ball(68, 42, 6, 17, 14.5, 14, fur, 2.9);
  s.ball(79, 47, 9, 9.5, 8, 9, pale, 0.4);
  s.ball(68, 51, 11, 10, 6.5, 8, pale, 1.5);
  s.soften(2, 4);
  // a bramble grown into its back
  const R = rng(7);
  s.limb([[14, 50, 12, 2.2], [24, 40, 14, 2.6], [36, 38, 14, 2.4], [47, 42, 13, 2.2], [53, 50, 13, 1.4]], thorn);
  s.limb([[20, 56, 13, 1.8], [30, 48, 17, 2.2], [41, 47, 16, 1.8], [46, 54, 14, 1]], thorn);
  for (let i = 0; i < 9; i++) {
    const f = i / 8;
    const x = 14 + f * 36;
    const y = 50 - Math.sin(f * 3.0 + 0.1) * 13;
    const a = -2.5 + f * 1.8 + (R() - 0.5) * 0.7;
    const L = 10 + R() * 7;
    spike(s, x, y, 14, 2.8, x + Math.cos(a) * L, y + Math.sin(a) * L, thorn, 0.12);
  }
  for (const [x, y, r] of [[18, 44, 4], [31, 36, 4.4], [43, 40, 4], [35, 49, 3.4]]) s.ball(x, y, 15, r * 1.4, r, 3, leaf, 1, -0.5);
  const p = s.render();
  // face
  p.ellipse(87, 43.5, 2.4, 2, 0x5a2a30);
  p.px(86, 42, 0xf0b0a8);
  p.line(86, 47, 82, 51, 0x5a3228);
  p.line(82, 51, 77, 50, 0x5a3228);
  p.rect(84, 50, 2, 4, 0xfffbe8);
  p.rect(86, 50, 1, 3, 0xc8b898);
  p.ellipse(73, 40, 5.8, 5.2, darken(t, 0.62));
  eyeball(p, 73.4, 40.2, 4.6, 0xd83828, { look: [0.25, 0] });
  p.line(66, 33, 78, 37, darken(t, 0.6), 2);
  for (const [dy, l] of [[0, 9], [3, 8]] as const) for (let k = 0; k < l; k++) p.px(84 + k, 47 + dy + Math.round(k * k * 0.03) - (dy ? 0 : k >> 2), 0xf4ecd8);
  return { canvas: p };
}

function goblin(t: RGB): Drawn {
  const s = new Sculpt(104, 122);
  const skin: Mat = { ramp: ramp(t, 1.15), tex: 'skin', bump: 1.2 };
  const leather: Mat = { ramp: ramp(0x7a4c2a, 1.1), tex: 'skin', bump: 1.6 };
  const cloth: Mat = { ramp: ramp(0x8a3a32), tex: 'cloth', size: 9 };
  const wrap: Mat = { ramp: ramp(0xa08a68), tex: 'cloth', size: 4 };
  const wood: Mat = { ramp: ramp(0x7a5230, 1.15), tex: 'wood', bump: 1.3 };
  const iron: Mat = { ramp: ramp(0x8a8c98, 1.2), tex: 'metal' };
  const fang = boneMat(0xf0e6c4);
  const inner: Mat = { ramp: ramp(mix(t, 0xd07060, 0.55)), tex: 'smooth' };
  // legs, bow-legged
  s.limb([[40, 78, 0, 8], [33, 92, 3, 7], [35, 106, 2, 5.4], [34, 113, 3, 5.6]], skin);
  s.limb([[60, 78, 0, 8], [67, 92, 3, 7], [66, 106, 2, 5.4], [67, 113, 3, 5.6]], skin);
  s.limb([[35, 101, 3, 6.6], [35, 111, 3, 6.6]], wrap, { straight: true });
  s.limb([[66, 101, 3, 6.6], [66, 111, 3, 6.6]], wrap, { straight: true });
  s.limb([[32, 115, 5, 6], [42, 117, 9, 4.6]], leather);
  s.limb([[65, 115, 5, 6], [77, 117, 9, 4.6]], leather);
  // far arm with a hide buckler's strap hidden behind, near arm raising the club
  s.limb([[33, 52, -2, 7.5], [21, 60, 3, 6.6], [18, 72, 9, 5.6], [24, 79, 13, 5]], skin);
  // body
  s.ball(50, 66, 0, 17, 20, 13, skin);
  s.plate([[34, 49], [66, 49], [69, 62], [66, 82], [70, 92], [60, 95], [52, 91], [43, 96], [32, 92], [34, 80], [31, 62]], 6, leather, { bevel: 12, bulge: 10 });
  s.plate([[36, 82], [65, 82], [62, 96], [57, 104], [50, 98], [44, 103], [39, 94]], 13, cloth, { bevel: 5, bulge: 3 });
  s.limb([[31, 80, 14, 3.4], [50, 83, 18, 3.4], [69, 80, 14, 3.4]], wood);
  s.ball(51, 83, 19, 5, 4.4, 4, iron);
  s.limb([[36, 48, 14, 2.6], [50, 64, 18, 2.6], [66, 78, 14, 2.6]], wrap);
  // near arm
  s.limb([[68, 53, 6, 8.4], [80, 60, 12, 7.2], [84, 69, 16, 6.2], [83, 73, 18, 5.6]], skin);
  // club, studded
  s.limb([[80, 92, 14, 3], [86, 66, 16, 3.6], [91, 44, 14, 6.4], [94, 28, 13, 9], [95, 20, 13, 7.6]], wood);
  for (const [x, y] of [[88, 32], [96, 40], [98, 24], [90, 19], [101, 32]]) spike(s, x, y, 19, 2, x + (x - 93) * 0.7, y - 1, iron);
  s.limb([[86, 53, 15, 6.6], [88, 50, 15, 6.8]], iron, { straight: true });
  for (let k = 0; k < 4; k++) s.limb([[78, 67 + k * 3.4, 21, 2.2], [88, 65 + k * 3.4, 22, 2]], skin);
  // off hand, clawed
  for (const [x, y] of [[20, 85], [25, 87], [30, 85]]) s.limb([[24, 79, 14, 2.6], [x, y, 16, 1.6]], skin);
  // ears
  for (const d of [-1, 1]) {
    const x = 52 + d * 15;
    s.plate([[x, 22], [x + d * 13, 14], [x + d * 32, 8], [x + d * 24, 22], [x + d * 12, 33], [x, 36]], 1, skin, { bevel: 6, bulge: 5, dir: 0 });
    s.plate([[x + d * 3, 25], [x + d * 13, 18], [x + d * 26, 12], [x + d * 18, 22], [x + d * 9, 29]], 6, inner, { bevel: 4, bulge: -2 });
  }
  // head: heavy brow, long nose, jutting jaw
  s.ball(52, 26, 8, 20, 17, 15, skin);
  s.ball(54, 38, 12, 14, 10, 11, skin);
  s.limb([[42, 21, 21, 4], [52, 24, 24, 3.4], [58, 24, 24, 3.4], [68, 20, 20, 4]], skin);
  s.limb([[56, 25, 24, 3], [60, 32, 29, 4], [62, 36, 29, 4.4]], skin);
  s.ball(41, 34, 17, 5, 4, 4, skin);
  s.ball(68, 34, 16, 5, 4, 4, skin);
  s.soften(2, 3.5);
  spike(s, 47, 45, 26, 1.8, 46, 36, fang);
  spike(s, 64, 45, 26, 1.8, 66, 36, fang);
  // topknot
  const hair: Mat = { ramp: ramp(0x3a2a2a, 1.2), tex: 'fur' };
  s.limb([[51, 11, 12, 5], [43, 3, 12, 4], [34, 6, 12, 3], [28, 14, 12, 1]], hair);
  s.limb([[49, 11, 14, 4.4], [47, 8, 14, 4.4]], wrap, { straight: true });
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow });
  // mouth under the nose
  p.line(47, 45, 54, 46, 0x2a1018, 2);
  p.line(54, 46, 64, 44, 0x2a1018, 2);
  for (const x of [51, 55, 59]) p.rect(x, 45, 2, 2, 0xe8d8a8);
  for (const [x, r] of [[46, 4.2], [65, 3.8]] as const) {
    p.ellipse(x, 28, r + 0.8, r - 0.4, 0x1a0c14);
    eyeball(p, x, 28, r, 0xffd23a, { glow, look: [0.3, 0.1], ry: r - 0.9, pupil: 'slit' });
  }
  p.ellipse(59.5, 38.5, 1.1, 0.8, darken(t, 0.65));
  p.ellipse(64.5, 38.5, 1, 0.8, darken(t, 0.65));
  // a scar, ear ring
  p.line(38, 15, 43, 21, lighten(t, 0.35));
  p.ellipse(84, 21, 2.6, 3, (nx, ny) => (nx * nx + ny * ny > 0.35 ? (ny < 0 ? 0xffe890 : 0xc08a30) : mix(t, 0xd07060, 0.4)));
  return { canvas: p, glow };
}

function mushroom(t: RGB): Drawn {
  const s = new Sculpt(102, 102);
  const cap: Mat = { ramp: ramp(t, 1.15), tex: 'skin', bump: 1, gloss: 0.5 };
  const stem: Mat = { ramp: ramp(0xe2d2ac, 1.1), tex: 'wood', bump: 0.55 };
  const gill: Mat = { ramp: ramp(mix(t, 0xe0b8a0, 0.6)), tex: 'smooth' };
  const root: Mat = { ramp: ramp(0xc0a880, 1.1), tex: 'wood' };
  // stubby legs and a stout trunk
  s.limb([[40, 82, 4, 8], [35, 92, 9, 8], [41, 96, 12, 6]], root);
  s.limb([[62, 82, 4, 8], [66, 92, 9, 8], [73, 96, 12, 6]], root);
  s.plate([[35, 52], [68, 52], [69, 66], [75, 82], [70, 91], [52, 94], [34, 91], [28, 82], [34, 66]], 0, stem, { bevel: 18, bulge: 17 });
  s.limb([[32, 68, 6, 5], [22, 74, 11, 4.4], [19, 81, 15, 4.8]], root);
  s.limb([[70, 68, 8, 5], [82, 71, 14, 4.6], [87, 66, 17, 5]], root);
  // ragged skirt ring
  s.plate([[31, 57], [71, 57], [77, 64], [70, 68], [64, 65], [57, 70], [50, 66], [43, 70], [37, 65], [31, 68], [25, 64]], 15, gill, { bevel: 4, bulge: 3 });
  // underside, then the cap
  s.plate([[12, 48], [90, 48], [82, 56], [66, 61], [51, 62], [36, 61], [20, 56]], 14, gill, { bevel: 9, bulge: 5 });
  const pts: P2[] = [];
  for (let i = 0; i <= 26; i++) {
    const a = Math.PI + (i / 26) * Math.PI;
    pts.push([51 + Math.cos(a) * 46 * (1 + 0.03 * Math.sin(i * 1.7)), 45 + Math.sin(a) * 41]);
  }
  pts.push([94, 51], [84, 54], [68, 56], [51, 57], [34, 56], [18, 54], [8, 51]);
  s.plate(pts, 14, cap, { bevel: 36, bulge: 30 });
  toadstool(s, 86, 27, 14, 7, cap, stem, 5);
  toadstool(s, 13, 33, 14, 5.4, cap, stem, -4);
  s.soften(1, 4);
  const p = s.render();
  dapple(p, [[36, 18, 8.5, 5], [61, 13, 6, 3.4], [54, 32, 9.5, 6], [21, 33, 6, 5], [81, 33, 6.5, 5.4], [36, 43, 5, 3], [70, 46, 5.5, 2.8], [47, 8, 3, 1.4], [73, 21, 3.4, 2.6]], 0xf6e8cc);
  // gills
  for (let x = 16; x < 88; x += 3) {
    const f = (x - 51) / 38;
    const y0 = 55 - Math.abs(f) * 2;
    for (let k = 0; k < 6 - Math.abs(f) * 3; k++) {
      const c = p.get(x - f * k, y0 + k + 1);
      if (c !== null && s.height(Math.round(x - f * k), Math.round(y0 + k + 1)) < 24) p.px(x - f * k, y0 + k + 1, darken(c, 0.28));
    }
  }
  // sleepy, spiteful face in the shade of the cap
  for (const [x, r] of [[45, 4.6], [63, 4.2]] as const) {
    p.ellipse(x, 74, r + 1, r + 1.4, 0x3a2430);
    eyeball(p, x, 74.4, r, 0xf0a030, { look: [0.3, 0], ry: r + 0.6 });
    p.rect(Math.round(x - r - 1), 69, Math.round(r * 2 + 2), 3, 0xa88c68);
    p.rect(Math.round(x - r - 1), 71, Math.round(r * 2 + 2), 1, 0x5a4038);
  }
  p.ellipse(55, 84, 5, 2.4, 0x3a1824);
  p.rect(51, 82, 2, 2, 0xfff4dc);
  p.rect(57, 82, 2, 2, 0xfff4dc);
  p.ellipse(38, 81, 2.6, 1.4, 0xd89a88);
  p.ellipse(69, 81, 2.2, 1.4, 0xd89a88);
  // drifting spores
  for (const [x, y] of [[6, 62], [15, 70], [94, 60], [90, 80], [4, 76], [98, 48]]) {
    p.px(x, y, 0xf4e4a0);
    p.px(x + 1, y, 0xc8b070);
  }
  return { canvas: p };
}

function claw(s: Sculpt, x: number, y: number, z: number, k: number, d: 1 | -1, m: Mat, tip: Mat) {
  // palm, fixed finger and the thumb above it
  s.ball(x, y, z, 11 * k, 9.5 * k, 9 * k, m, 0, d * -0.6);
  s.limb([[x + d * 4 * k, y - 5 * k, z + 1, 7 * k], [x + d * 11 * k, y - 15 * k, z + 1, 5 * k], [x + d * 8 * k, y - 26 * k, z, 1.6]], m);
  s.limb([[x - d * 5 * k, y - 5 * k, z + 2, 5.4 * k], [x - d * 7 * k, y - 15 * k, z + 2, 4 * k], [x + d * 1 * k, y - 24 * k, z + 1, 1.3]], m);
  for (const f of [0, 1, 2]) {
    s.ball(x + d * (6.5 - f * 0.4) * k, y - (11 + f * 4) * k, z + 5, 1.7 * k, 1.7 * k, 2, tip);
    s.ball(x - d * (3.5 - f) * k, y - (11 + f * 3.6) * k, z + 5, 1.5 * k, 1.5 * k, 2, tip);
  }
}

function crab(t: RGB): Drawn {
  const s = new Sculpt(134, 94, [4, 1]);
  const rock: Mat = { ramp: ramp(t, 1.2), tex: 'stone', bump: 1.25 };
  const shell: Mat = { ramp: ramp(mix(t, 0xb06a48, 0.4), 1.15), tex: 'stone', bump: 0.8, gloss: 0.25 };
  const belly: Mat = { ramp: ramp(mix(lighten(t, 0.35), 0xe8c8a0, 0.5)), tex: 'smooth' };
  const tip: Mat = boneMat(0xe8d8b8);
  const moss: Mat = { ramp: ramp(0x6a8a3a, 1.1), tex: 'moss' };
  const stalk: Mat = { ramp: ramp(mix(t, 0xc87a50, 0.5)), tex: 'skin' };
  // legs, three a side
  for (const d of [-1, 1] as const)
    for (let k = 0; k < 3; k++) {
      const f = [1, 0.62, 0.24][k];
      s.limb([[63 + d * (28 - k * 4), 64 + k * 2, k * 4, 5], [63 + d * (30 + f * 22), 62 + k * 5, 2 + k * 5, 4.8], [63 + d * (30 + f * 30), 76 + k * 2, 3 + k * 5, 3.2], [63 + d * (28 + f * 28), 90, 4 + k * 5, 0.9]], shell);
    }
  // arms and claws; the right one is the crusher
  s.limb([[32, 52, 6, 6], [19, 47, 10, 6], [17, 38, 12, 5.4]], shell);
  s.limb([[94, 52, 8, 7], [107, 47, 13, 7], [109, 39, 15, 6]], shell);
  claw(s, 17, 31, 14, 0.86, -1, shell, tip);
  claw(s, 107, 32, 17, 1.08, 1, shell, tip);
  // carapace: boulders grown over a shell
  s.ball(63, 62, 0, 38, 21, 20, shell);
  s.ball(64, 72, 9, 26, 12, 14, belly);
  s.ball(63, 50, 4, 35, 22, 18, rock);
  s.ball(45, 40, 7, 17, 13, 14, rock);
  s.ball(76, 38, 7, 19, 14, 14, rock);
  s.ball(60, 32, 8, 12, 9, 10, rock);
  s.soften(1, 3);
  for (const [x, y, x1, y1] of [[34, 62, 40, 70], [92, 62, 86, 70], [50, 68, 52, 78], [76, 68, 74, 78]]) s.groove([[x, y], [x1, y1]], 3, 1.6);
  // crystals and moss lodged in the rock
  s.ball(42, 28, 13, 11, 4.6, 7, moss, 1);
  s.ball(80, 25, 14, 13, 4.6, 7, moss, 1);
  s.ball(33, 40, 13, 5, 3, 5, moss, 1);
  const ore: Mat = { ramp: ramp(0x5ac0e0, 1.1), tex: 'smooth', gloss: 0.8, glow: 0.42 };
  s.plate([[66, 30], [67, 8], [71, 2], [76, 9], [77, 31]], 11, ore, { bevel: 3, bulge: 4 });
  s.plate([[76, 32], [82, 14], [87, 13], [86, 33]], 12, ore, { bevel: 3, bulge: 4 });
  s.plate([[59, 30], [57, 19], [61, 16], [67, 30]], 14, ore, { bevel: 2.4, bulge: 3 });
  // eyes peer out from a slot under the brow of rock
  s.plate([[40, 52], [50, 49], [66, 51], [82, 49], [90, 52], [84, 60], [66, 62], [47, 60]], 24, { ramp: ramp(0x2a1a1c), tex: 'smooth' }, { bevel: 4, bulge: -3 });
  s.limb([[36, 51, 24, 4], [50, 46, 29, 5], [64, 49, 29, 4]], rock);
  s.limb([[64, 49, 29, 4], [80, 45, 29, 5], [94, 50, 24, 4]], rock);
  s.ball(54, 55, 26, 5.6, 5, 4, stalk);
  s.ball(77, 55, 26, 5.6, 5, 4, stalk);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow });
  eyeball(p, 55, 55, 4, 0xffb030, { glow, look: [0.25, 0.1], ry: 3.6 });
  eyeball(p, 78, 55, 4, 0xffb030, { glow, look: [0.25, 0.1], ry: 3.6 });
  // mouth parts
  p.ellipse(66, 72, 9, 3, 0x2a141a);
  for (const x of [59, 63, 67, 71]) p.rect(x, 69, 2, 4, 0xe8c8a0), p.px(x + 1, 72, 0x9a7050);
  return { canvas: p, glow };
}

/** Old Mossback: a toad as big as a cottage, with a hillside growing on its back. */
function toad(t: RGB): Drawn {
  const W = 250;
  const H = 220;
  const s = new Sculpt(W, H, [0, 14]);
  const cave = (t & 255) < ((t >> 8) & 255);
  const hide: Mat = { ramp: ramp(t, 1.12), tex: 'skin', bump: 2.1, gloss: 0.12 };
  const dark: Mat = { ramp: ramp(darken(t, 0.2), 1.1), tex: 'skin', bump: 2.2 };
  const belly: Mat = { ramp: ramp(mix(0xd8c88a, lighten(t, 0.3), 0.18), 0.72), tex: 'skin', bump: 1.1, gloss: 0.15 };
  const wart: Mat = { ramp: ramp(mix(lighten(t, 0.16), 0xb8a04a, 0.35), 1.1), tex: 'smooth', gloss: 0.7 };
  const mossC = cave ? 0x6f9a2c : 0x3a9a7a;
  const moss: Mat = { ramp: ramp(mossC, 1.25), tex: 'moss', bump: 1.25 };
  const moss2: Mat = { ramp: ramp(darken(mossC, 0.25), 1.2), tex: 'moss', bump: 1.25 };
  const capR: Mat = { ramp: ramp(cave ? 0xc8482e : 0xd86a90, 1.15), tex: 'skin', gloss: 0.55 };
  const capG: Mat = { ramp: ramp(cave ? 0x58d0b8 : 0x70e0ff, 1), tex: 'smooth', gloss: 0.4, glow: 0.45 };
  const stem: Mat = { ramp: ramp(0xe0d0aa, 1.1), tex: 'wood', bump: 0.6 };
  const stone: Mat = { ramp: ramp(0x7a7a7e, 1.15), tex: 'stone', bump: 1.1 };
  const lid: Mat = { ramp: ramp(mix(t, 0x8a7a3a, 0.25), 1.15), tex: 'skin', bump: 1.6, gloss: 0.2 };
  const cx = 125;
  // the back rises behind the head like a hill
  s.ball(cx - 4, 108, -34, 98, 74, 40, dark);
  s.ball(cx - 48, 92, -26, 52, 44, 30, dark);
  s.ball(cx + 46, 94, -26, 54, 44, 30, dark);
  // haunches
  s.ball(42, 148, -8, 41, 43, 36, hide);
  s.ball(208, 148, -8, 41, 43, 36, hide);
  // trunk and pale belly
  s.ball(cx, 142, 0, 86, 56, 48, hide);
  s.ball(cx, 164, 16, 66, 36, 42, belly);
  // throat pouch, half filled
  s.ball(cx + 2, 137, 24, 60, 27, 34, belly);
  s.soften(5, 14);
  // broad head
  s.ball(cx, 96, 14, 82, 43, 44, hide);
  s.ball(cx - 4, 78, 20, 60, 28, 34, hide);
  s.ball(cx + 4, 108, 24, 72, 22, 40, hide);
  // eye mounds
  s.ball(74, 62, 30, 24, 24, 20, hide);
  s.ball(177, 62, 30, 24, 24, 20, hide);
  s.soften(6, 10);
  // hind feet
  for (const d of [-1, 1] as const) {
    const x = cx + d * 92;
    for (let k = 0; k < 4; k++) s.limb([[x - d * 6, 186, 20, 9], [x - d * (24 - k * 13) + d * 4, 194, 27, 6], [x - d * (34 - k * 19), 199, 29, 4.6]], dark);
  }
  // forelegs planted wide, with fat round toes
  for (const d of [-1, 1] as const) {
    const x = cx + d * 61;
    s.limb([[x + d * 10, 128, 24, 19], [x + d * 13, 154, 36, 16], [x + d * 5, 176, 44, 13], [x, 190, 46, 12]], hide);
    for (let k = 0; k < 4; k++) {
      const tx = x + (k - 1.5) * 14;
      s.limb([[x + (k - 1.5) * 5, 188, 50, 6.4], [tx, 196, 56, 5], [tx + (k - 1.5) * 1.5, 200, 57, 5]], hide);
      s.ball(tx + (k - 1.5) * 1.5, 200, 58, 6, 4.6, 5, wart);
    }
  }
  // folds where the throat meets the belly
  s.groove([[70, 152], [94, 163], [126, 167], [158, 163], [182, 152]], 3, 3);
  s.groove([[80, 168], [102, 177], [126, 180], [150, 177], [172, 168]], 2.4, 2.6);
  s.groove([[92, 184], [126, 192], [160, 184]], 2, 2.4);
  // the great mouth
  const mouth: P2[] = [];
  for (let i = 0; i <= 30; i++) {
    const f = i / 30;
    mouth.push([48 + f * 154, 106 + Math.sin(f * Math.PI) * 14 - (f < 0.08 || f > 0.92 ? 5 : 0)]);
  }
  s.groove(mouth, 26, 3.2);
  // lips roll out below it
  s.limb(mouth.filter((_, i) => i % 3 === 0 && i > 1 && i < 29).map(([x, y], i, a) => [x, y + 6, s.height(Math.round(x), Math.round(y + 6)) - 2.2, 3.4 + Math.sin((i / a.length) * 3.1) * 1.4] as P4), hide);
  // lids
  for (const [x, d] of [[75, -1], [176, 1]] as const) {
    s.limb([[x - 21, 60, 40, 5], [x - 12, 44, 48, 6.4], [x + 2, 39, 51, 7], [x + 14, 46, 48, 6.4], [x + 21, 60, 40, 5]], lid);
    s.limb([[x - 19, 66, 44, 4], [x - 9, 78, 50, 4.6], [x + 5, 80, 51, 4.6], [x + 18, 68, 44, 4]], lid);
    // a scowl: the inner brow hangs low
    s.limb([[x - d * 23, 63, 48, 6.4], [x - d * 9, 52, 58, 7.6], [x + d * 7, 44, 57, 7], [x + d * 20, 48, 48, 5]], lid);
  }
  // warts
  const R = rng(11);
  for (let i = 0; i < 90; i++) {
    const x = Math.round(12 + R() * 226);
    const y = Math.round(46 + R() * 136);
    const z = s.height(x, y);
    if (z < -50) continue;
    if (y > 104 && x > 56 && x < 194) continue;
    if (y < 86 && (Math.abs(x - 75) < 20 || Math.abs(x - 176) < 20)) continue;
    const r = 1.6 + R() * R() * 5;
    s.ball(x, y, z - 0.8, r, r * 0.9, r * 0.9, wart);
  }
  // the hill on its back: rocks, moss running down between the eyes and over the shoulders, a fallen branch
  s.ball(60, 34, -8, 20, 15, 14, stone);
  s.ball(196, 40, -8, 17, 13, 13, stone);
  s.ball(150, 24, -6, 13, 10, 10, stone);
  const tuft = (x: number, y: number, rx: number, ry: number, z = 0, m = moss) => s.ball(x, y, Math.max(z, s.height(Math.round(x), Math.round(y)) - ry * 0.35), rx, ry, ry * 0.8, m, 1.57);
  for (const [x, y, rx, ry] of [[104, 36, 34, 13], [140, 38, 34, 13], [84, 42, 22, 11], [166, 42, 22, 11], [44, 54, 24, 13], [208, 58, 24, 14], [30, 78, 17, 13], [222, 82, 17, 14], [60, 48, 16, 8], [190, 50, 16, 8]]) tuft(x, y, rx, ry, -16, moss2);
  for (let i = 0; i < 46; i++) {
    const f = R();
    const x = 26 + f * 198;
    const y = 27 + Math.pow(Math.abs(f - 0.5) * 2, 2) * 38 + R() * 13;
    tuft(x, y, 7 + R() * 9, 5 + R() * 4, -14, R() < 0.7 ? moss : moss2);
  }
  // drips of moss down the forehead and shoulders
  for (const [x, y, l] of [[108, 46, 20], [118, 48, 32], [128, 48, 26], [139, 46, 36], [148, 45, 18], [98, 44, 14], [26, 84, 26], [36, 76, 18], [18, 92, 26], [226, 90, 28], [216, 80, 18], [234, 98, 24]]) {
    const n = 5;
    for (let k = 0; k <= n; k++) tuft(x + Math.sin(k + x) * 1.6, y + (l * k) / n, 6.4 - k * 0.85, 4.8 - k * 0.45, 0, k < 3 ? moss : moss2);
  }
  s.limb([[88, 26, 8, 3.4], [66, 16, 9, 3], [46, 14, 8, 2.4], [32, 6, 7, 1]], { ramp: ramp(0x6a4a30, 1.2), tex: 'wood', bump: 1.4 });
  s.limb([[58, 15, 9, 2.2], [52, 5, 9, 1]], { ramp: ramp(0x6a4a30, 1.2), tex: 'wood', bump: 1.4 });
  // toadstools
  toadstool(s, 118, 33, 6, 17, capR, stem, -5);
  toadstool(s, 142, 32, 10, 11.5, capR, stem, 5);
  toadstool(s, 97, 35, 11, 8.5, capR, stem, -4);
  toadstool(s, 205, 50, 6, 11, capR, stem, 5);
  toadstool(s, 219, 62, 9, 7, capR, stem, 4);
  toadstool(s, 36, 52, 8, 8, capR, stem, -3);
  for (const [x, y, r] of [[163, 37, 5.6], [173, 35, 4.2], [156, 40, 3.6], [80, 38, 4.4], [24, 78, 5], [31, 86, 3.6], [232, 86, 5], [48, 47, 3.6], [128, 38, 3.4]]) toadstool(s, x, y, 14, r, capG, stem, (hash(x, y) - 0.5) * 4);
  // shelf fungus on the flank
  for (const [x, y, r] of [[14, 122, 8], [18, 132, 7], [236, 126, 8]]) s.plate([[x - r, y], [x - r * 0.6, y - r * 0.5], [x + r * 0.6, y - r * 0.5], [x + r, y], [x + r * 0.5, y + r * 0.45], [x - r * 0.5, y + r * 0.45]], s.height(x, y) + 3, stem, { bevel: 3, bulge: 3 });

  const glow = new PadCanvas(W, H);
  const p = s.render({ glow, contrast: 1.12 });
  // spots on the caps
  dapple(p, [[106, 6.5, 4, 2.2], [117, 5, 4.2, 2], [112, 12, 4.4, 2.4], [122, 11.5, 2.8, 1.8], [101, 13, 2, 1.8], [143, 13, 3, 1.7], [150, 15, 2.6, 1.8], [90, 22, 2.4, 1.4], [208, 33, 3, 1.7], [214, 36, 2.2, 1.4], [31, 39, 2, 1.2], [222, 51, 1.8, 1.1]], 0xf8ecd0);
  // belly mottling
  for (let y = 124; y < 196; y++)
    for (let x = 60; x < 192; x++) {
      const n = noise(x * 0.1 + 5, y * 0.14);
      const c = p.get(x, y);
      if (c === null) continue;
      const [r, g, b] = [(c >> 16) & 255, (c >> 8) & 255, c & 255];
      if (r > g - 6 && r > b + 25 && n > 0.66) p.px(x, y, mix(c, darken(t, 0.1), n > 0.72 ? 0.34 : 0.2));
    }
  // mouth line with a glint of wet inside, nostrils
  for (let i = 0; i < mouth.length - 1; i++) {
    const [a, b] = [mouth[i], mouth[i + 1]];
    p.line(a[0], a[1], b[0], b[1], 0x1c0c14, 2);
    if (i > 2 && i < 27) p.line(a[0], a[1] + 2, b[0], b[1] + 2, 0x6a2c38);
  }
  for (const x of [113, 137]) {
    p.ellipse(x, 90, 3.4, 2, 0x1e1414);
    p.line(x - 3, 87, x + 3, 87, lighten(t, 0.25));
  }
  // amber eyes, half hidden by the scowl
  for (const [x, d] of [[75, -1], [176, 1]] as const) {
    const lid = (k: number) => 54.5 - (k - x) * d * 0.34;
    const open = (k: number, y: number) => y > lid(k);
    for (let y = 48; y < 78; y++) for (let k = x - 18; k < x + 19; k++) if (y > lid(k) - 1.5 && Math.hypot((k - x) / 16.5, (y - 62) / 14) < 1) p.px(k, y, 0x1a0e12);
    eyeball(p, x, 62.5, 14.5, 0xf0a820, { pupil: 'bar', glow, ry: 11.8, look: [0.05, 0.12], open });
    for (let k = x - 14; k < x + 15; k++) {
      const e = Math.max(lid(k), 62.5 - 11.8 * Math.sqrt(Math.max(0, 1 - ((k - x) / 14.5) ** 2)));
      for (let j = 1; j < 5; j++) {
        const c = p.get(k, e + j);
        if (c !== null) p.px(k, e + j, mix(c, 0x1a0a10, 0.7 - j * 0.13));
      }
      const f = 62.5 + 11.4 * Math.sqrt(Math.max(0, 1 - ((k - x) / 14.5) ** 2));
      if ((k & 3) !== 0) p.px(k, f, 0xffe8b0);
    }
    p.ellipse(x - 5, 60, 2.6, 1.8, 0xffffff);
    p.rect(x + 7, 68, 2, 1, 0xffe49a);
  }
  return { canvas: p, glow };
}

export const HD1: Record<string, HdArt> = { slime, bat, hare, goblin, mushroom, crab, toad };
export { batWing, boneMat, spike, toadstool };
