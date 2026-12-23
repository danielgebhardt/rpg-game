/** Chapter 6's monsters: Rimehorn of the ice, and the Murkmother of the drowned archive. */
import { darken, lighten, mix, rng, type RGB } from '../../core/engine/pixel';
import { spike, type Drawn, type HdArt } from './mon1';
import { PadCanvas, Sculpt, noise, ramp, type Mat, type P4 } from './monsculpt';

const INK = 0x0c0a18;

// ------------------------------------------------------------------ yeti

function yeti(t: RGB): Drawn {
  const s = new Sculpt(252, 236, [2, 10]);
  const rage = (t >> 16) - (t & 255) > 40;
  const coat = rage ? mix(t, 0xd8c0c0, 0.3) : t;
  const fur: Mat = { ramp: ramp(coat, 1.15), tex: 'fur', size: 7, bump: 1.7 };
  const under: Mat = { ramp: ramp(darken(coat, 0.25), 1.15), tex: 'fur', size: 7, bump: 1.6 };
  const skin: Mat = { ramp: ramp(rage ? 0x5a2430 : 0x3e4a68, 1.2), tex: 'skin', bump: 1.4, gloss: 0.3 };
  const claw: Mat = { ramp: ramp(0x2a2c40, 1.4), tex: 'smooth', gloss: 0.9 };
  const ice: Mat = { ramp: ramp(rage ? 0xff9060 : 0x70b8f0, 1.3), tex: 'stone', bump: 0.5, gloss: 1, glow: 0.35 };
  const R = rng(21);
  // tufts of fur hanging in rows
  const tufts = (cx: number, cy: number, rx: number, ry: number, z: number, n: number, len: number, m: Mat, a0 = 0.1, a1 = 3.04) => {
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * (i + 0.5)) / n;
      const x = cx + Math.cos(a) * rx;
      const y = cy + Math.sin(a) * ry;
      const l = len * (0.75 + R() * 0.5);
      s.limb([[x, y - 5, z, 5.6], [x + Math.cos(a) * 3, y + l * 0.5, z + 1, 4.2], [x + Math.cos(a) * 6 + (R() - 0.5) * 6, y + l, z, 0.8]], m, { dir: 1.57 });
    }
  };
  // legs, short and thick
  for (const d of [-1, 1]) {
    const x = 126 + d * 38;
    s.ball(x, 186, -6, 29, 32, 24, under, 1.57);
    tufts(x, 198, 26, 14, 12, 8, 14, under);
    s.ball(x + d * 4, 214, 12, 25, 11, 18, skin);
    for (let i = -1; i <= 1; i++) spike(s, x + d * 4 + i * 14, 215, 25, 5, x + d * 4 + i * 17, 225, claw);
  }
  // body
  s.ball(126, 120, -6, 74, 74, 42, fur, 1.57);
  s.ball(126, 78, -4, 82, 46, 40, fur, 1.57);
  // back crest of icicles
  for (const [x, y, a, b, r] of [[66, 42, 46, 12, 8], [84, 32, 74, 0, 8.6], [168, 32, 180, 0, 8.6], [186, 42, 207, 12, 8], [50, 58, 25, 36, 7], [202, 58, 228, 36, 7]]) spike(s, x, y, -14, r, a, b, ice);
  // bare chest and belly folds
  s.ball(108, 112, 29, 21, 16, 12, skin);
  s.ball(145, 112, 29, 21, 16, 12, skin);
  for (const [y, w] of [[131, 24], [143, 21], [154, 17]]) s.limb([[126 - w, y - 3, 30, 5], [126, y + 2, 35, 6.4], [126 + w, y - 3, 30, 5]], skin);
  tufts(126, 122, 58, 42, 25, 18, 24, fur);
  tufts(126, 168, 46, 12, 28, 11, 24, fur);
  // arms: huge, hanging to the ground, one fist raised a little
  const arm = (d: number, ex: number, ey: number, hx: number, hy: number) => {
    const sx = 126 + d * 68;
    s.limb([[sx, 76, 6, 30], [ex, ey, 16, 26], [hx, hy - 16, 28, 23]], fur, { dir: 1.57 });
    s.ball(sx, 70, 12, 31, 27, 25, fur, 1.57);
    tufts(sx, 78, 27, 18, 33, 9, 20, fur);
    tufts((sx + ex) / 2 + d * 3, (76 + ey) / 2 + 6, 23, 14, 38, 8, 20, fur);
    tufts(ex, ey + 2, 23, 14, 42, 8, 19, fur);
    s.ball(hx, hy, 34, 20, 17, 16, skin);
    for (let i = 0; i < 4; i++) {
      const x = hx + (i - 1.5) * 10;
      s.limb([[x, hy, 46, 6], [x + (i - 1.5) * 1.4, hy + 11, 48, 5.2]], skin);
      spike(s, x + (i - 1.5) * 1.6, hy + 12, 50, 4.6, x + (i - 1.5) * 3 - d * 3, hy + 31, claw, d * 0.12);
    }
    tufts(hx, hy - 14, 23, 9, 46, 9, 15, fur);
  };
  arm(-1, 34, 126, 36, 184);
  arm(1, 220, 122, 214, 176);
  // head low between the shoulders, a mane round a dark face
  s.ball(126, 62, 30, 42, 38, 30, fur, 1.57);
  tufts(126, 74, 40, 28, 50, 15, 24, fur, -0.1, 3.24);
  s.ball(126, 62, 48, 27, 25, 17, skin);
  s.ball(126, 77, 56, 21, 14, 14, skin);
  // brow
  s.limb([[100, 50, 60, 6], [113, 53, 68, 6.6], [126, 57, 69, 5], [139, 53, 68, 6.6], [152, 50, 60, 6]], skin);
  for (const [x, y] of [[106, 46], [116, 47], [126, 49], [136, 47], [146, 46]]) s.limb([[x, y - 10, 62, 6], [x + (x - 126) * 0.1, y - 1, 73, 4.6], [x + (x - 126) * 0.2, y + 6, 74, 0.8]], fur, { dir: 1.57 });
  for (const d of [-1, 1]) s.ball(126 + d * 5, 68, 72, 4.6, 3.4, 4, skin);
  // great curled horns of old ice
  for (const d of [-1, 1]) {
    const q = (x: number, y: number, z: number, r: number): P4 => [126 + d * x, y, z, r];
    s.limb([q(24, 38, 48, 12), q(44, 18, 48, 12), q(66, 18, 50, 10.6), q(78, 36, 54, 9), q(72, 54, 60, 7), q(58, 56, 64, 5), q(54, 46, 66, 1.4)], ice);
    for (const [x, y] of [[33, 25], [43, 17], [54, 14], [65, 16], [74, 25], [78, 37], [75, 49]]) s.ball(126 + d * x, y, 62, 2.6, 6.4, 5, ice, undefined, d * (0.4 + (x - 33) * 0.03));
  }
  s.soften(1, 2);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow, contrast: 1.1 });
  // the mouth: a roar
  for (let y = 74; y <= 92; y++) for (let x = 109; x <= 143; x++) {
    const u = (x + 0.5 - 126) / 16;
    const v = (y + 0.5 - 82.5) / 8;
    const d = Math.abs(u) ** 2.6 + Math.abs(v) ** 2.4;
    if (d > 1.25) continue;
    p.px(x, y, d > 0.95 ? INK : v > 0.25 && Math.abs(u) < 0.6 ? (v > 0.6 ? 0xa04058 : 0x7a2c48) : 0x240a1c);
  }
  for (const [x, l, w] of [[113, 9, 2.6], [139, 9, 2.6], [119, 4, 1.6], [123, 3.4, 1.4], [129, 3.4, 1.4], [133, 4, 1.6]]) for (let i = 0; i < l; i++) { const ww = w * (1 - i / l); for (let o = -ww; o <= ww; o += 0.5) p.px(x + o, 76 + i, o < 0 ? 0xfffcf0 : 0xc8c0b8); }
  for (const [x, l, w] of [[115.5, 7, 2.3], [136.5, 7, 2.3], [121, 3, 1.4], [126, 3, 1.4], [131, 3, 1.4]]) for (let i = 0; i < l; i++) { const ww = w * (1 - i / l); for (let o = -ww; o <= ww; o += 0.5) p.px(x + o, 89 - i, o < 0 ? 0xf4ecdc : 0xb0a8a4); }
  // eyes burning under the brow
  const cold = rage ? 0xffd040 : 0x60e8ff;
  for (const d of [-1, 1]) {
    const x = 126 + d * 12;
    p.ellipse(x, 60, 6.6, 4.4, INK);
    for (const q of [p, glow]) q.ellipse(x, 60.4, 5, 3, (nx, ny) => (ny < -0.1 - d * -nx * 0.6 - 0.35 ? darken(cold, 0.55) : Math.hypot(nx, ny) < 0.5 ? 0xffffff : cold));
  }
  // rime glittering in the coat, breath smoking
  for (let i = 0; i < 70; i++) {
    const x = Math.round(R() * 250);
    const y = Math.round(R() * 220);
    if (p.get(x, y) === null) continue;
    if (y > 45 && y < 100 && Math.abs(x - 126) < 28) continue;
    p.px(x, y, 0xffffff);
    if (i % 5 === 0) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.px(x + a, y + b, rage ? 0xffd8c0 : 0xd8f0ff);
  }
  return { canvas: p, glow };
}

// ------------------------------------------------------------------ kraken

function kraken(t: RGB): Drawn {
  const s = new Sculpt(256, 232, [2, 4]);
  const hide: Mat = { ramp: ramp(t, 1.25), tex: 'skin', bump: 1.8, gloss: 0.5 };
  const dark: Mat = { ramp: ramp(darken(t, 0.32), 1.2), tex: 'skin', bump: 1.6, gloss: 0.4 };
  const pale: Mat = { ramp: ramp(mix(lighten(t, 0.35), 0xe0b8a8, 0.5), 1), tex: 'smooth', gloss: 0.4 };
  const spot: Mat = { ramp: ramp(mix(lighten(t, 0.2), 0x70e0c0, 0.4), 1.1), tex: 'smooth', gloss: 0.6 };
  const beak: Mat = { ramp: ramp(0x2e2230, 1.4), tex: 'smooth', gloss: 0.9 };
  /** A tapering arm with suckers down one side (`side` across its run). */
  const arm = (pts: P4[], m: Mat, side: number, from = 0.3) => {
    s.limb(pts, m);
    const n = 13;
    for (let i = 0; i < n; i++) {
      const f = from + ((0.97 - from) * i) / (n - 1);
      const g = f * (pts.length - 1);
      const k = Math.min(pts.length - 2, Math.floor(g));
      const u = g - k;
      const [a, b, c, d] = [pts[Math.max(0, k - 1)], pts[k], pts[k + 1], pts[Math.min(pts.length - 1, k + 2)]];
      const q = (j: number) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3);
      const e = (j: number) => 0.5 * (c[j] - a[j] + 2 * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u + 3 * (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u);
      const l = Math.hypot(e(0), e(1)) || 1;
      const r = q(3);
      if (r < 1.6) continue;
      const x = q(0) - (e(1) / l) * side * r * 0.62;
      const y = q(1) + (e(0) / l) * side * r * 0.62;
      s.ball(x, y, q(2) + r * 0.62, r * 0.42, r * 0.42, r * 0.36, pale);
      if (r > 5) s.groove([[x, y], [x + 0.1, y]], r * 0.34, r * 0.2);
    }
  };
  // arms raised behind
  arm([[92, 150, -20, 17], [54, 128, -18, 15], [30, 94, -16, 12.4], [32, 54, -14, 9.6], [54, 32, -12, 7], [68, 44, -10, 4.6], [58, 56, -9, 1.6]], dark, -1);
  arm([[164, 150, -20, 17], [202, 128, -18, 15], [226, 92, -16, 12.4], [222, 50, -14, 9.6], [200, 28, -12, 7], [186, 42, -10, 4.6], [197, 53, -9, 1.6]], dark, 1);
  // the mantle: a great dome sagging back
  s.ball(128, 70, -4, 58, 62, 46, hide, 1.57);
  s.ball(128, 112, 6, 50, 38, 40, hide, 1.57);
  for (const d of [-1, 1]) {
    // frills like torn fins
    s.plate([[128 + d * 50, 40], [128 + d * 74, 26], [128 + d * 70, 46], [128 + d * 84, 54], [128 + d * 72, 66], [128 + d * 78, 82], [128 + d * 54, 86]], -8, dark, { bevel: 5, bulge: 4 });
    for (const [y, a, b] of [[48, 74, 28], [60, 83, 55], [74, 77, 81]]) s.limb([[128 + d * 50, y, 0, 3], [128 + d * a, b, -3, 1]], hide);
  }
  for (const [x, y, r] of [[110, 36, 7], [140, 30, 9], [126, 52, 5.4], [156, 52, 6.4], [96, 58, 6], [118, 22, 4], [160, 74, 4], [86, 78, 4.4], [142, 62, 3.6], [108, 70, 3.6]]) s.ball(x, y, 38 - Math.hypot(x - 128, y - 70) * 0.35, r, r * 0.85, 6, spot);
  // brow ridges and sockets
  for (const d of [-1, 1]) {
    s.ball(128 + d * 30, 104, 34, 21, 19, 18, hide);
    s.limb([[128 + d * 6, 100, 50, 6], [128 + d * 22, 87, 54, 7.4], [128 + d * 42, 86, 48, 7], [128 + d * 56, 96, 38, 4]], hide);
    s.limb([[128 + d * 12, 114, 50, 4], [128 + d * 30, 124, 52, 5], [128 + d * 48, 114, 44, 4]], hide);
  }
  // beak
  s.ball(128, 138, 40, 22, 17, 16, dark);
  s.plate([[112, 131], [128, 126], [144, 131], [139, 145], [128, 158], [117, 145]], 56, beak, { bevel: 8, bulge: 9 });
  s.plate([[117, 152], [128, 160], [139, 152], [133, 166], [123, 166]], 50, beak, { bevel: 5, bulge: 5 });
  // arms along the ground and curling up in front
  arm([[96, 152, 8, 18], [62, 168, 14, 16.4], [30, 162, 18, 13.4], [14, 138, 20, 10.4], [26, 118, 22, 7.6], [42, 126, 24, 5], [36, 138, 25, 1.8]], hide, -1);
  arm([[160, 152, 8, 18], [194, 168, 14, 16.4], [226, 164, 18, 13.4], [243, 140, 20, 10.4], [232, 118, 22, 7.6], [215, 124, 24, 5], [220, 137, 25, 1.8]], hide, 1);
  arm([[104, 160, 24, 18], [82, 190, 30, 16.4], [50, 206, 32, 13], [22, 204, 33, 9.4], [8, 190, 34, 5.6], [18, 182, 34, 1.8]], hide, 1, 0.24);
  arm([[152, 160, 24, 18], [174, 190, 30, 16.4], [206, 206, 32, 13], [234, 206, 33, 9.4], [249, 194, 34, 5.6], [241, 184, 34, 1.8]], hide, -1, 0.24);
  arm([[118, 164, 32, 16.6], [106, 194, 40, 14.6], [112, 214, 44, 11], [94, 220, 45, 7.4], [80, 214, 46, 2]], hide, 1, 0.2);
  arm([[139, 164, 32, 16.6], [152, 194, 40, 14.6], [144, 214, 44, 11], [162, 221, 45, 7.4], [178, 215, 46, 2]], hide, -1, 0.2);
  s.soften(1, 2);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow, contrast: 1.12 });
  // lamps for eyes, pupils lying flat
  const lamp = ramp(0xf0e070, 1.1);
  for (const d of [-1, 1]) {
    const cx = 128 + d * 30;
    p.ellipse(cx, 105, 16.4, 13.6, INK);
    for (let y = 92; y <= 118; y++) for (let x = Math.floor(cx - 15); x <= cx + 15; x++) {
      const u = (x + 0.5 - cx) / 14.6;
      const v = (y + 0.5 - 105) / 11.8;
      const e = Math.hypot(u, v);
      // the lid comes down toward the beak
      if (e > 1 || v < -0.62 - u * d * 0.34) continue;
      const ray = noise(Math.atan2(v, u) * 7 + 30, e * 2.4) - 0.5;
      let c = lamp[Math.max(1, Math.min(6, Math.round(4.4 - e * 2.2 + ray * 3 + v * 1.2)))];
      if (e > 0.9) c = lamp[0];
      if (Math.abs(v) < 0.2 + 0.1 * Math.cos(u * 6) && Math.abs(u) < 0.62) c = INK;
      p.px(x, y, c);
      if (c !== INK && e <= 0.9) glow.px(x, y, c);
    }
    p.ellipse(cx - 5, 100, 2.4, 1.8, 0xffffff);
  }
  // the spots shine faintly, slime drips from the raised arms
  for (const [x, y, r] of [[110, 36, 3], [140, 30, 4], [126, 52, 2.2], [156, 52, 2.8], [96, 58, 2.4]]) for (const q of [p, glow]) q.ellipse(x, y, r, r * 0.8, (nx, ny) => (Math.hypot(nx, ny) < 0.5 ? 0xd0fff0 : 0x60d8b8));
  const R = rng(14);
  for (let i = 0; i < 26; i++) {
    const x = Math.round(24 + R() * 208);
    let y = 20;
    while (y < 190 && !(p.get(x, y) !== null && p.get(x, y + 1) === null)) y++;
    if (y >= 190) continue;
    const l = 2 + Math.floor(R() * 7);
    for (let k = 1; k <= l; k++) if (p.get(x, y + k) === null) p.px(x, y + k, k === l ? 0xc8f0e8 : 0x6ab0a8);
  }
  return { canvas: p, glow };
}

export const HD6: Record<string, HdArt> = { yeti, kraken };
