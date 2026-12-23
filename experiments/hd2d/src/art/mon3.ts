/** Chapter 3's monsters: golem, imp, wraith, drake and Pyreclaw. They face right. */
import { darken, lighten, mix, rng, type RGB } from '../../core/engine/pixel';
import { batWing, boneMat, spike, type Drawn, type HdArt } from './mon1';
import { PadCanvas, Sculpt, eyeball, hash, noise, ramp, toHsl, type Mat, type P2, type P4 } from './monsculpt';

const INK = 0x120a18;

/** Molten cracks: a bright thread with a red rim, in the picture and the glow layer. */
function ember(p: PadCanvas, glow: PadCanvas, pts: P2[], hot: RGB, wide = 1) {
  const run = (c: RGB, th: number, on: PadCanvas[]) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[i + 1];
      const n = Math.ceil(Math.hypot(bx - ax, by - ay));
      for (let k = 0; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n + (hash(k, i) - 0.5) * 1.4;
        const y = ay + ((by - ay) * k) / n + (hash(i, k) - 0.5) * 1.4;
        for (const q of on) if (p.get(x, y) !== null) q.rect(Math.round(x - th / 2), Math.round(y - th / 2), th, th, c);
      }
    }
  };
  run(darken(hot, 0.55), wide + 2, [p]);
  run(hot, wide + 1, [p, glow]);
  run(mix(hot, 0xfff4b0, 0.7), wide, [p, glow]);
}

function golem(t: RGB): Drawn {
  const s = new Sculpt(158, 158, [2, 2]);
  const rock: Mat = { ramp: ramp(t, 1.2), tex: 'stone', bump: 1.3 };
  const dark: Mat = { ramp: ramp(darken(t, 0.3), 1.15), tex: 'stone', bump: 1.3 };
  const [h] = toHsl(t);
  const hot = h > 170 && h < 280 ? 0x50c0ff : h > 70 && h <= 170 ? 0x80f060 : 0xff7a28;
  const R = rng(9);
  // a boulder: a lumpy block built from flat chips
  const block = (x: number, y: number, z: number, rx: number, ry: number, m: Mat, turn = 0) => {
    const pts: P2[] = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + turn;
      const q = 0.88 + R() * 0.24;
      const c = Math.cos(a);
      const d = Math.sin(a);
      const sq = 1 / Math.max(Math.abs(c), Math.abs(d)) ** 0.55;
      pts.push([x + c * rx * q * sq * 0.92, y + d * ry * q * sq * 0.92]);
    }
    s.plate(pts, z, m, { bevel: Math.min(rx, ry) * 0.62, bulge: Math.min(rx, ry) * 0.6, slope: [-0.08, -0.1] });
    // facets
    for (let k = 0; k < 3; k++) s.groove([[x + (R() - 0.5) * rx * 1.5, y - ry * 0.8], [x + (R() - 0.5) * rx, y], [x + (R() - 0.5) * rx * 1.6, y + ry * 0.8]], 2.2, 1.6);
  };
  block(54, 122, -4, 17, 15, dark);
  block(100, 122, 0, 18, 15, dark);
  block(52, 142, 2, 20, 11, rock);
  block(104, 142, 6, 21, 11, rock);
  block(77, 100, -2, 32, 16, dark);
  block(77, 66, 0, 45, 34, rock);
  block(60, 58, 9, 24, 20, rock, 0.3);
  block(97, 62, 11, 23, 22, rock, 0.8);
  block(78, 88, 9, 25, 13, rock, 0.2);
  // arms: shoulder, forearm, fist
  block(24, 52, 8, 20, 18, rock);
  block(17, 82, 8, 15, 17, dark);
  block(18, 112, 14, 19, 17, rock);
  block(132, 54, 13, 21, 19, rock);
  block(139, 86, 14, 16, 18, dark);
  block(136, 116, 21, 21, 18, rock);
  for (const k of [0, 1, 2]) block(7 + k * 10, 124, 22, 6, 7, dark), block(123 + k * 12, 129, 30, 7, 7, dark);
  // head sunk between the shoulders
  block(79, 29, 14, 21, 18, rock);
  s.limb([[62, 24, 27, 5], [79, 21, 31, 5.6], [97, 25, 27, 5]], rock);
  block(81, 40, 19, 15, 8, dark);
  // cinders and shards on the shoulders
  for (const [x, y, a, b] of [[14, 36, 6, 18], [25, 34, 24, 12], [33, 37, 40, 22], [124, 37, 118, 20], [135, 35, 138, 12], [145, 40, 153, 25]]) spike(s, x, y, 14, 5.4, a, b, dark, 0.05);
  s.soften(1, 3);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow, contrast: 1.14 });
  ember(p, glow, [[64, 44], [70, 56], [62, 68], [71, 80], [66, 94]], hot, 2);
  ember(p, glow, [[70, 56], [84, 60], [92, 72], [106, 76]], hot, 1);
  ember(p, glow, [[92, 72], [88, 86], [96, 96]], hot, 1);
  ember(p, glow, [[20, 100], [15, 110], [24, 117]], hot, 1);
  ember(p, glow, [[132, 102], [140, 112], [131, 122]], hot, 1);
  ember(p, glow, [[136, 46], [128, 56], [135, 64]], hot, 1);
  for (const x of [71, 89]) {
    p.ellipse(x, 30, 5.4, 2.8, INK);
    for (const q of [p, glow]) q.ellipse(x + 0.6, 30.3, 3.2, 1.6, hot), q.ellipse(x + 1, 30.3, 1.4, 1, 0xfff0b8);
  }
  return { canvas: p, glow };
}

function imp(t: RGB): Drawn {
  const s = new Sculpt(134, 124, [14, 2]);
  const hide: Mat = { ramp: ramp(t, 1.15), tex: 'skin', bump: 1.3, gloss: 0.25 };
  const pale: Mat = { ramp: ramp(mix(lighten(t, 0.25), 0xf0b070, 0.4)), tex: 'skin' };
  const skin: Mat = { ramp: ramp(mix(darken(t, 0.3), 0x5a2050, 0.25), 1.1), tex: 'membrane', bump: 1.2 };
  const horn: Mat = { ramp: ramp(0xd8c8a0, 1.25), tex: 'wood', bump: 0.6 };
  const nail: Mat = { ramp: ramp(0x3a2830), tex: 'smooth', gloss: 0.6 };
  batWing(s, 44, 54, -1, 1.0, skin, hide, 14);
  batWing(s, 60, 54, 1, 1.0, skin, hide, 14);
  // barbed tail
  s.limb([[46, 84, -4, 4.4], [34, 96, -4, 3.4], [18, 94, -4, 2.8], [8, 82, -4, 2.2], [6, 72, -4, 1.8]], hide);
  s.plate([[6, 60], [13, 74], [7, 71], [0, 75]], -4, nail, { bevel: 2, bulge: 2 });
  // goat legs, crouched
  for (const [x, d, z] of [[43, -1, 0], [62, 1, 6]] as const) {
    s.limb([[x, 82, z, 9], [x + d * 9, 93, z + 6, 7], [x + d * 4, 103, z + 3, 4.4], [x + d * 7, 114, z + 4, 4]], hide);
    for (const k of [-4, 0, 5]) s.limb([[x + d * 7, 114, z + 5, 3.4], [x + d * 7 + k + 2, 118, z + 7, 2.6]], hide), spike(s, x + d * 7 + k + 2, 118, z + 8, 1.6, x + d * 7 + k * 1.5 + 5, 120, nail);
  }
  // pot belly
  s.ball(52, 74, 2, 17, 18, 14, hide);
  s.ball(54, 77, 9, 12, 13, 10, pale);
  s.ball(52, 58, 4, 15, 10, 11, hide);
  // arms, clawed hands up
  s.limb([[38, 56, 6, 5.4], [27, 66, 12, 4.4], [31, 78, 17, 3.8]], hide);
  s.limb([[66, 56, 8, 5.6], [79, 64, 15, 4.6], [87, 53, 20, 4]], hide);
  for (const [x, y] of [[26, 88], [32, 90], [38, 87]]) s.limb([[31, 80, 18, 2.6], [x, y - 4, 19, 1.9]], hide), spike(s, x, y - 4, 20, 1.6, x + 1, y + 3, nail);
  for (const [x, y] of [[83, 41], [90, 40], [96, 45]]) s.limb([[88, 51, 21, 2.8], [x, y + 3, 22, 1.9]], hide), spike(s, x, y + 3, 23, 1.6, x + 1, y - 5, nail);
  // head
  s.ball(53, 35, 9, 18, 15.5, 14, hide);
  s.ball(57, 44, 14, 13, 7.6, 9, hide);
  s.limb([[41, 31, 21, 3.6], [51, 34, 24, 3.4], [58, 34, 24, 3.4], [69, 30, 20, 3.6]], hide);
  s.limb([[56, 35, 24, 2.4], [60, 41, 27, 3]], hide);
  for (const d of [-1, 1]) s.plate([[53 + d * 16, 32], [53 + d * 27, 24], [53 + d * 34, 25], [53 + d * 25, 36], [53 + d * 16, 41]], 6, hide, { bevel: 4, bulge: 3 });
  s.limb([[41, 24, 13, 5], [33, 15, 13, 4], [34, 4, 12, 2.6], [41, -1, 12, 0.6]], horn);
  s.limb([[65, 23, 13, 5], [74, 15, 13, 4], [74, 4, 12, 2.6], [67, -1, 12, 0.6]], horn);
  s.soften(2, 3.4);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow });
  p.poly([[44, 44], [57, 47], [71, 42], [67, 50], [57, 53], [48, 50]], 0x2a0614);
  p.line(52, 51, 61, 51, 0xd04a50);
  for (const x of [47, 52, 57, 62, 67]) p.rect(x, 45 + (Math.abs(x - 57) < 6 ? 1 : 0), 2, 2, 0xfff4dc), p.px(x, 47 + (Math.abs(x - 57) < 6 ? 1 : 0), 0xe8d0a8);
  for (const [x, r] of [[47, 4.2], [65, 3.8]] as const) {
    p.ellipse(x, 37, r + 0.8, r - 0.4, INK);
    eyeball(p, x, 37, r, 0xffe040, { glow, pupil: 'slit', ry: r - 0.9, look: [0.2, 0.05] });
  }
  // a coal of fire over the raised claw
  const [h, sat] = toHsl(t);
  const hot = sat < 0.2 || (h > 170 && h < 300) ? 0x90a0ff : 0xff8a28;
  for (let y = 16; y < 40; y++)
    for (let x = 78; x < 102; x++) {
      const v = (y - 33) / 15;
      const d = Math.hypot((x - 90 - v * 3) / (6 + Math.min(0, v) * 4), v < 0 ? v : v * 2.4) + (noise(x * 0.35, y * 0.25) - 0.5) * 0.7;
      if (d > 1) continue;
      const c = d < 0.35 ? 0xfff4c0 : d < 0.65 ? mix(hot, 0xffe080, 0.5) : hot;
      p.px(x, y, c);
      glow.px(x, y, c);
    }
  return { canvas: p, glow };
}

function wraith(t: RGB): Drawn {
  const s = new Sculpt(122, 146, [2, 2]);
  const robe: Mat = { ramp: ramp(t, 1.25), tex: 'cloth', size: 9, bump: 1.25 };
  const under: Mat = { ramp: ramp(darken(t, 0.5), 1.1), tex: 'cloth', size: 7, bump: 1.2 };
  const hand: Mat = { ramp: ramp(mix(0xc8d0d8, t, 0.35), 1.2), tex: 'bone' };
  const chain: Mat = { ramp: ramp(0x8a8a98, 1.25), tex: 'metal' };
  const R = rng(4);
  // tattered hem: long strips of different length
  const strips = (x0: number, x1: number, y0: number, y1: number, z: number, m: Mat, n: number) => {
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      const x = x0 + (x1 - x0) * f;
      const w = ((x1 - x0) / n) * 0.8;
      const out = (f - 0.5) * 24;
      const L = y1 - R() * 20 - Math.abs(f - 0.5) * 16;
      s.plate([[x - w, y0], [x + w, y0], [x + w * 0.8 + out * 0.6, (y0 + L) / 2 + 6], [x + out + w * 0.3, L - 5], [x + out - 1, L], [x + out - w * 0.5, L - 12], [x - w * 0.7 + out * 0.4, (y0 + L) / 2]], z + (i % 2) * 2, m, { bevel: 5, bulge: 5, dir: 1.57 });
    }
  };
  strips(28, 88, 84, 140, -12, under, 7);
  strips(26, 92, 76, 136, 0, robe, 6);
  // body and wide sleeves
  s.plate([[40, 40], [76, 40], [87, 62], [90, 92], [58, 100], [27, 92], [31, 62]], 4, robe, { bevel: 18, bulge: 15 });
  s.plate([[34, 48], [46, 52], [34, 74], [27, 98], [20, 90], [15, 101], [9, 88], [3, 90], [14, 66]], 10, robe, { bevel: 8, bulge: 7, dir: 2 });
  s.plate([[78, 46], [88, 48], [104, 60], [114, 78], [108, 80], [106, 92], [98, 84], [92, 92], [84, 72]], 14, robe, { bevel: 8, bulge: 7, dir: 0.9 });
  // bony hands
  for (const [x, y, d] of [[13, 90, -1], [107, 80, 1]] as const) {
    s.ball(x, y, 15, 4.6, 4.6, 4, hand);
    for (let k = 0; k < 4; k++) {
      const a = 1.57 - d * 0.5 + (k - 1.5) * 0.42;
      s.limb([[x, y, 17, 2], [x + Math.cos(a) * 9, y + Math.sin(a) * 9, 19, 1.7], [x + Math.cos(a + d * 0.25) * 18, y + Math.sin(a + d * 0.25) * 18, 18, 0.6]], hand);
    }
  }
  // hood over a hollow
  s.limb([[58, 44, 4, 18], [56, 26, 4, 20], [48, 9, 0, 9], [36, 4, -3, 2]], robe, { dir: 1.2 });
  s.ball(62, 32, 19, 16, 19, 10, { ramp: [0x05030a, 0x07050e, 0x0a0714, 0x0e0a1a, 0x120d20, 0x161026, 0x1a142c], tex: 'smooth' }, 1.57, -0.1);
  const rim: P4[] = [];
  for (let i = 0; i <= 12; i++) {
    const a = 2.2 + (i / 12) * 5;
    rim.push([62 + Math.cos(a) * 16.5, 32 + Math.sin(a) * 20, 25, 3.2]);
  }
  s.limb(rim, robe);
  // a broken chain
  for (let i = 0; i < 9; i++) s.ball(38 + i * 5, 58 + Math.sin((i / 8) * 3.1) * 12, 21 + Math.sin((i / 8) * 3.1) * 3, i % 2 ? 1.6 : 3, i % 2 ? 2.4 : 2.2, 2, chain);
  s.ball(58, 74, 24, 5, 6, 4, chain);
  s.soften(1, 4);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow, contrast: 1.14 });
  const [h] = toHsl(t);
  const cold = h > 330 || h < 60 ? 0xffb050 : 0x7af0ff;
  for (const [x, w] of [[58, 3.4], [70, 3]] as const) {
    for (const q of [p, glow]) {
      q.ellipse(x, 31, w + 1.2, 2.8, darken(cold, 0.5));
      q.ellipse(x, 31, w, 1.7, cold);
      q.rect(x - 1, 30, 2, 1, 0xffffff);
    }
    for (let k = 0; k < 7; k++) p.px(x + 2 + k * 0.6, 28 - k, mix(cold, 0x0a0714, k / 7));
  }
  for (const q of [p, glow]) q.ellipse(58, 74, 2, 2.6, cold);
  // the lowest rags thin to mist
  for (let y = 112; y < p.h - 2; y++) for (let x = -2; x < p.w - 2; x++) if (p.get(x, y) !== null && hash(x, y) < ((y - 112) / 34) * 0.55) p.clear(x + 2, y + 2);
  return { canvas: p, glow };
}

/** The dragon body shared by the Ash Drake and Pyreclaw: `k` scales it, `boss` adds horns, magma and a bigger spread. */
function dragon(t: RGB, boss: boolean): Drawn {
  const k = boss ? 1.42 : 1;
  const W = Math.round(boss ? 300 : 198);
  const H = Math.round(boss ? 232 : 150);
  const s = new Sculpt(W, H, boss ? [14, 26] : [4, 6]);
  const hide: Mat = { ramp: ramp(t, 1.15), tex: 'scale', size: boss ? 7 : 5, gloss: 0.2, bump: 0.8 };
  const back: Mat = { ramp: ramp(darken(t, 0.32), 1.15), tex: 'scale', size: boss ? 7 : 5 };
  const belly: Mat = { ramp: ramp(mix(0xe0b878, t, 0.25), 1.1), tex: 'smooth', gloss: 0.2 };
  const skin: Mat = { ramp: ramp(mix(darken(t, 0.2), 0xb04828, 0.25), 1.1), tex: 'membrane', bump: 1.3 };
  const horn: Mat = { ramp: ramp(0xdccca4, 1.25), tex: 'wood', bump: 0.6 };
  const nail: Mat = { ramp: ramp(boss ? 0xe8dcc0 : 0x4a3a38), tex: 'smooth', gloss: 0.6 };
  const S = (pts: P4[]): P4[] => pts.map(([x, y, z, r]) => [x * k, y * k, z * k, r * k]);
  const L = (pts: P4[], m: Mat) => s.limb(S(pts), m);
  const B = (x: number, y: number, z: number, rx: number, ry: number, rz: number, m: Mat, dir?: number) => s.ball(x * k, y * k, z * k, rx * k, ry * k, rz * k, m, dir);
  const spk = (x: number, y: number, z: number, r: number, a: number, b: number, m: Mat, bend = 0) => spike(s, x * k, y * k, z * k, r * k, a * k, b * k, m, bend);
  // far wing, then near wing, swept up and back
  const wing = (sx: number, sy: number, z: number, q: number, m: Mat, arm: Mat) => {
    const w: P2 = [sx - 16 * q, sy - 44 * q];
    const tips: P2[] = [[sx - 52 * q, sy - 50 * q], [sx - 66 * q, sy - 24 * q], [sx - 60 * q, sy + 2 * q], [sx - 36 * q, sy + 14 * q]];
    const cut: P2[] = [[sx - 54 * q, sy - 32 * q], [sx - 54 * q, sy - 10 * q], [sx - 42 * q, sy + 2 * q], [sx - 16 * q, sy + 8 * q]];
    const pt = (v: P2): P2 => [v[0] * k, v[1] * k];
    const base: P2 = [sx + 4 * q, sy + 4 * q];
    const pans: P2[][] = [[w, tips[0], cut[0], tips[1]], [w, tips[1], cut[1], tips[2]], [w, tips[2], cut[2], tips[3]], [w, tips[3], cut[3], base, [sx + 2 * q, sy - 14 * q]]];
    pans.forEach((pan, i) => s.plate(pan.map(pt), (z + i * 0.6) * k, m, { bevel: 8 * k * q, bulge: 4 * k, dir: Math.atan2(pan[1][1] - w[1], pan[1][0] - w[0]) }));
    for (const tip of tips) L([[w[0], w[1], z + 6, 2.6 * q], [(w[0] + tip[0]) / 2 - 2 * q, (w[1] + tip[1]) / 2 - 3 * q, z + 7, 1.9 * q], [tip[0], tip[1], z + 4, 0.7]], arm);
    L([[base[0], base[1], z + 9, 6 * q], [sx + 4 * q, sy - 22 * q, z + 9, 4.6 * q], [w[0], w[1], z + 9, 3.4 * q]], arm);
    spk(w[0], w[1], z + 9, 2.4 * q, w[0] + 7 * q, w[1] - 9 * q, horn, 0.15);
  };
  wing(124, 54, -30, boss ? 1.2 : 1.04, { ...skin, ramp: ramp(darken(mix(t, 0x5a2030, 0.3), 0.35), 1.05) }, back);
  // tail sweeping behind
  L([[58, 104, -6, 17], [36, 118, -4, 11], [16, 122, -2, 7.4], [2, 112, 0, 4.6], [0, 98, 0, 2]], hide);
  for (let i = 0; i < 7; i++) spk(52 - i * 7.4, 92 + i * 3.4, 2, 2.6, 46 - i * 8, 82 + i * 3.6, horn, -0.1);
  s.plate([[-2 * k, 84 * k], [6 * k, 96 * k], [2 * k, 102 * k], [-6 * k, 97 * k]], 0, horn, { bevel: 3, bulge: 3 });
  // far legs
  L([[66, 100, -12, 14], [60, 118, -10, 9], [66, 136, -10, 7]], back);
  L([[116, 100, -10, 11], [122, 118, -8, 7.4], [120, 136, -8, 6]], back);
  // body and pale belly plates
  B(76, 90, 0, 32, 27, 24, hide, 3);
  B(104, 88, 2, 27, 26, 23, hide, 2.8);
  B(103, 99, 8, 20, 17, 17, belly);
  // neck in an S, belly plates up the throat
  L([[112, 80, 4, 23], [130, 62, 8, 17], [135, 42, 10, 13], [140, 28, 12, 12]], hide);
  L([[118, 92, 13, 14], [138, 70, 16, 9.4], [144, 50, 18, 7], [147, 38, 19, 6]], belly);
  // back ridge
  for (let i = 0; i < 12; i++) {
    const f = i / 11;
    const x = 56 + f * 68;
    const y = 66 - Math.sin(f * 1.7) * 6 - Math.max(0, f - 0.72) * 90;
    spk(x, y, 4, 4, x - 10, y - 11 + f * 2, horn, -0.12);
  }
  wing(94, 66, 16, boss ? 1.28 : 1.08, skin, hide);
  // near legs
  const paw = (x: number, y: number, z: number) => {
    for (const [d, e] of [[-8, 0.6], [1, 1.6], [10, 0]]) L([[x, y - 3, z, 5], [x + d + 1, y - 1 + e, z + 4, 3.8]], hide), spk(x + d + 3, y - 1 + e, z + 7, 2.1, x + d + 9, y + 2 + e, nail, 0.12);
  };
  L([[72, 98, 16, 18], [60, 114, 20, 12], [70, 126, 20, 8], [66, 136, 20, 7]], hide);
  paw(66, 137, 20);
  L([[110, 98, 18, 14], [116, 116, 22, 9], [112, 135, 22, 7]], hide);
  paw(112, 137, 22);
  // head: wedge skull, brow ridge, long jaws
  B(146, 26, 16, 16, 13, 13, hide, 3);
  L([[150, 26, 20, 11], [166, 31, 21, 8.4], [180, 34, 21, 5.6]], hide);
  L([[148, 39, 17, 7.4], [162, 45, 17, 5.4], [175, 47, 17, 3.4]], hide);
  L([[140, 18, 28, 4], [152, 19, 31, 4.4], [162, 25, 29, 2.8]], back);
  spk(134, 20, 16, 6, 112, boss ? 0 : 6, horn, -0.22);
  spk(142, 16, 20, 5.4, 128, boss ? -14 : -3, horn, -0.22);
  spk(136, 34, 18, 4, 120, 32, horn, -0.15);
  spk(140, 42, 18, 3.6, 128, 47, horn, 0.1);
  spk(178, 29, 22, 2.6, 181, 21, horn);
  if (boss) spk(150, 14, 24, 4.4, 146, -5, horn, -0.15), spk(158, 17, 25, 3, 159, 5, horn);
  s.soften(1, 3);
  // plates across the belly
  for (let i = 0; i < 6; i++) s.groove([[(88 + i * 2) * k, (91 + i * 5) * k], [(104 + i) * k, (96 + i * 4.6) * k], [(122 - i * 2) * k, (88 + i * 5) * k]], 3, 1.6);
  for (let i = 0; i < 6; i++) s.groove([[(127 + i * 2.6) * k, (74 - i * 7) * k], [(142 + i) * k, (74 - i * 7) * k]], 2.6, 1.5);
  const glow = new PadCanvas(W, H);
  const p = s.render({ glow, contrast: 1.12 });
  const q = (v: number) => v * k;
  // the open maw, fire behind the teeth
  const hot = boss ? 0xff7a20 : 0xff6a28;
  const maw: [number, number][] = [[152, 37], [181, 39], [177, 43], [163, 42.4], [154, 41]];
  p.poly(maw.map(([x, y]) => [q(x), q(y)]), 0x3a0810);
  for (let y = Math.round(q(37)); y < q(43); y++)
    for (let x = Math.round(q(154)); x < q(172); x++) {
      const c = p.get(x, y);
      if (c !== 0x3a0810) continue;
      const f = (x - q(154)) / q(18) + noise(x * 0.2, y * 0.3) * 0.5;
      const col = f < 0.45 ? 0xfff0a0 : f < 0.75 ? 0xffa030 : f < 1.1 ? hot : 0x8a1a10;
      p.px(x, y, col);
      if (f < 1.1) glow.px(x, y, col);
    }
  for (let i = 0; i < 8; i++) {
    const x = Math.round(q(156 + i * 3.2));
    const l = (i % 3 === 1 ? 4 : 2) + (boss ? 1 : 0);
    for (let j = 0; j < l; j++) p.rect(x, q(37 + i * 0.2) + j, j > l - 2 ? 1 : 2, 1, 0xfff4dc);
    if (i % 2) p.rect(x + 1, q(42) - 1, 1, 2, 0xf0e0c0);
  }
  p.ellipse(q(177), q(31), 1.8, 1.2, INK);
  const ex = q(153);
  const ey = q(26);
  p.ellipse(ex, ey, q(4.8), q(3), INK);
  eyeball(p, ex, ey, q(3.8), 0xffd838, { glow, pupil: 'slit', ry: q(2.4), look: [0.2, 0] });
  if (boss) {
    const seam = (pts: P2[], w = 1) => ember(p, glow, pts.map(([x, y]) => [q(x), q(y)] as P2), 0xff7a20, w);
    seam([[128, 40], [122, 52], [128, 62], [116, 74]], 2);
    seam([[122, 52], [114, 58]], 1);
    seam([[62, 84], [70, 94], [64, 104], [74, 114]], 2);
    seam([[70, 94], [80, 96]], 1);
    seam([[40, 112], [30, 118], [18, 118]], 1);
    seam([[112, 104], [118, 114], [113, 124]], 1);
    seam([[136, 22], [142, 28], [138, 34]], 1);
    // sparks in the air
    const R = rng(8);
    for (let i = 0; i < 26; i++) {
      const x = R() * (W - 24) - 10;
      const y = R() * (H - 60) - 20;
      if (p.get(x, y) !== null) continue;
      const c = R() < 0.5 ? 0xffb040 : 0xff6a20;
      for (const o of [p, glow]) o.rect(Math.round(x), Math.round(y), R() < 0.3 ? 2 : 1, 1, c);
    }
  }
  return { canvas: p, glow };
}

export const HD3: Record<string, HdArt> = { golem, imp, wraith, drake: (t) => dragon(t, false), pyreclaw: (t) => dragon(t, true) };
