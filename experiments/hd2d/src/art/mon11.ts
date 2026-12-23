/** The foes of chapter 10, sculpted. Keyed by their art. */
import { darken, lighten, mix, type RGB } from '../../core/engine/pixel';
import { boneMat, type Drawn, type HdArt } from './mon1';
import { GOLD, INK, Kit, glass, mat } from './monkit';
import { hash, type Mat, type P2, type P4 } from './monsculpt';

const BLACK = mat(0x140e1e, 'smooth');
const WHITE = mat(0xf0e8e0, 'smooth', { gloss: 1.4, range: 0.9 });

/** An eyeball set in a lid; `look` turns it. Call `iris` after the light. */
function ball(k: Kit, lid: Mat, x: number, y: number, z: number, r: number) {
  k.B(lid, x, y, z - r * 0.3, r * 1.32, r * 1.18, r);
  k.B(WHITE, x, y, z, r, r * 0.86, r);
}
function iris(k: Kit, x: number, y: number, r: number, c: RGB, lx = 0, ly = 0, slit = true) {
  const [cx, cy] = [x + lx * r * 0.3, y + ly * r * 0.24];
  for (let j = -Math.ceil(r); j <= r; j++)
    for (let i = -Math.ceil(r); i <= r; i++) {
      const d = Math.hypot(i, j) / (r * 0.62);
      if (d > 1) continue;
      const q = Math.hypot((i * (slit ? 2.8 : 1.5)) / (r * 0.62), (j * (slit ? 1.15 : 1.5)) / (r * 0.62));
      const [px, py] = [Math.round(cx + i), Math.round(cy + j)];
      if (q < 0.9) k.p.px(px, py, INK), k.unglow(px, py);
      else k.lit(px, py, d > 0.84 ? darken(c, 0.55) : j > 0 ? lighten(c, 0.3) : c);
    }
  const s = Math.max(1, Math.round(r * 0.16));
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) k.lit(cx - r * 0.3 + i, cy - r * 0.34 + j, 0xffffff);
}

/** A column of dark flesh hung with whips, with eyes all over it, no two the same size. */
function thousandeyed(t: RGB): Drawn {
  const k = new Kit(270, 268, [4, 8]);
  const skin = mat(t, 'scale', { size: 7, bump: 1, gloss: 0.6, range: 1.25 });
  const lid = mat(mix(lighten(t, 0.12), 0x9a4a78, 0.45), 'skin', { bump: 0.8, gloss: 0.7 });
  const deep = mat(darken(t, 0.4), 'skin', { bump: 1.2, gloss: 0.5 });
  const x = 134;
  // whips, some with an eye at the end
  const WH: [P4[], Mat][] = [
    [[[x - 50, 120, -14, 13], [x - 96, 112, -8, 9], [x - 112, 70, 0, 6.5], [x - 92, 40, 4, 5]], skin],
    [[[x + 48, 112, -14, 13], [x + 92, 96, -8, 9], [x + 104, 52, 0, 6.5], [x + 86, 22, 4, 5]], skin],
    [[[x - 58, 164, -10, 14], [x - 104, 164, 0, 9], [x - 122, 206, 8, 6], [x - 108, 240, 12, 2.6]], deep],
    [[[x + 58, 160, -10, 14], [x + 108, 156, 0, 9], [x + 124, 200, 8, 6], [x + 104, 238, 12, 2.6]], deep],
    [[[x - 30, 60, -20, 9], [x - 62, 34, -18, 6], [x - 52, 4, -14, 2]], deep],
    [[[x + 34, 60, -20, 9], [x + 58, 22, -18, 6], [x + 38, 0, -14, 2]], deep],
  ];
  for (const [p, m] of WH) k.L(m, p);
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++) k.S(lid, x + d * (100 + i * 6), 180 + i * 14, 14, 3.4, x + d * (90 + i * 6), 186 + i * 14);
  // the mass, slumped at the foot
  k.B(skin, x, 206, 0, 84, 46, 46), k.B(skin, x, 142, 2, 66, 78, 48), k.B(skin, x, 74, 4, 48, 52, 40);
  k.L(deep, [[x - 74, 232, 28, 12], [x - 30, 244, 40, 12], [x + 18, 240, 42, 13], [x + 74, 234, 28, 12]]);
  for (const [a, b, c, r] of [[-64, 176, 244, 11], [-34, 196, 250, 12], [2, 200, 252, 13], [38, 194, 250, 12], [66, 176, 244, 11]]) k.L(skin, [[x + a, b, 34, r], [x + a * 1.1, c - 12, 38, r * 0.9], [x + a * 1.3, c, 42, r * 0.5]]);
  for (let i = 0; i < 6; i++) k.L(deep, [[x - 46 + i * 5, 50 + i * 27, 38, 2.6], [x, 60 + i * 26, 52, 3], [x + 48 - i * 3, 48 + i * 28, 36, 2.6]]);
  const E: [number, number, number, number, RGB, number, number][] = [
    [0, 104, 60, 27, 0xffa82c, 0.5, 0.4], [-30, 58, 42, 12, 0x50c8ff, 0.6, 0.6], [28, 50, 42, 11, 0xff5878, 0.4, 0.8], [0, 34, 40, 8, 0xffe060, 0.3, 0.9], [-46, 98, 42, 9, 0xff8040, 1, 0.2], [48, 94, 42, 10, 0x80f070, -0.2, 0.6],
    [-38, 148, 50, 14, 0x78e868, 0.8, 0.2], [42, 146, 50, 15, 0xb878ff, 0.3, 0.3], [2, 166, 56, 16, 0xff7030, 0.5, 0.1], [-58, 190, 44, 11, 0xff5878, 0.9, 0], [-20, 202, 56, 12, 0xffe060, 0.7, -0.2], [24, 208, 56, 13, 0x50c8ff, 0.5, -0.2], [62, 188, 42, 11, 0xffa82c, 0.2, 0.1],
    [-14, 60, 50, 6, 0xb878ff, 0.6, 0.6], [20, 74, 50, 6, 0x50c8ff, 0.4, 0.4], [-62, 124, 34, 7, 0x50c8ff, 1, 0], [64, 122, 34, 7, 0xff5878, -0.4, 0.4], [-20, 136, 54, 7, 0xff5878, 0.6, 0], [20, 136, 54, 6, 0xffe060, 0.4, 0], [48, 220, 48, 7, 0x78e868, 0.4, -0.4], [-44, 222, 48, 7, 0xb878ff, 0.8, -0.4],
    [-92, 36, 22, 13, 0xff5878, 0.8, 0.8], [86, 18, 22, 13, 0xffe060, 0.2, 1],
  ];
  for (const [a, b, z, r] of E) ball(k, lid, x + a, b, z, r);
  k.render({ soften: 1, limit: 3, rim: 0xb080ff });
  for (const [a, b, , r, c, lx, ly] of E) iris(k, x + a, b, r, c, lx, ly);
  k.wash(x, 104, 62, 0xffa030, 0.4), k.motes(16, [0xb080ff, 0xff80a0], 230);
  return k.out();
}

/** An enormous nursemaid of cloud and quilt, arms open, with half a moon for a face. The tint of her second half is no longer kind. */
function kinddream(t: RGB): Drawn {
  const k = new Kit(276, 280, [4, 26]);
  const dark = ((t >> 8) & 255) < 0x60;
  const pale = mix(t, dark ? 0x9a80b0 : 0xffffff, 0.58);
  const cloud = mat(mix(pale, 0xb0a8e8, 0.35), 'smooth', { gloss: 0.3, range: 0.85 });
  const moon = mat(dark ? 0xc8a8c0 : 0xfaf0e4, 'smooth', { gloss: 0.5, range: 0.85 });
  const far = mat(mix(pale, 0x8078b8, 0.55), 'smooth', { gloss: 0.4 });
  const hair = mat(0x2c2458, 'fur', { bump: 1.1, gloss: 0.4 });
  const quilt = [t, lighten(t, 0.28), mix(t, 0x7a8ce8, 0.5), mix(t, 0xf0d488, 0.5)].map((c) => mat(c, 'cloth', { bump: 0.7 }));
  const x = 138;
  // hair of night, falling behind
  k.P(hair, -24, [[x - 44, 22], [x, 0], [x + 44, 22], [x + 74, 90], [x + 88, 168], [x + 58, 148], [x + 40, 176], [x + 4, 150], [x - 38, 178], [x - 56, 148], [x - 90, 166], [x - 74, 90]], 18, 14);
  // the gown: rows of puffed patches
  k.B(quilt[2], x, 176, -8, 78, 78, 34);
  for (let r = 0; r < 6; r++) {
    const y0 = 98 + r * 24;
    const w = 30 + r * 13.5;
    const n = 4 + (r >> 1);
    for (let i = 0; i < n; i++) {
      const f = ((i + 0.5) / n) * 2 - 1;
const q = (w / n) * 1.06;
      const cx = x + f * w;
      const sag = Math.abs(f) * 5;
      k.P(quilt[(i + r * 3) % 4], 24 - Math.abs(f) * 20 + r, [[cx - q, y0 + sag - 1], [cx, y0 + 2 + sag], [cx + q, y0 + sag - 1], [cx + q * 1.1, y0 + 25 + sag], [cx, y0 + 28 + sag], [cx - q * 1.1, y0 + 25 + sag]], 6, 8);
    }
  }
  k.L(mat(0xf8f0ff, 'cloth'), [[x - 34, 98, 26, 7], [x, 108, 40, 8], [x + 34, 98, 26, 7]]);
  // cloud round the hem
  for (const [a, b, r, z] of [[-98, 240, 20, 10], [-70, 248, 24, 28], [-36, 250, 26, 42], [0, 252, 28, 48], [36, 250, 26, 42], [70, 248, 24, 28], [98, 240, 20, 10], [-52, 236, 18, 32], [20, 236, 20, 44], [54, 236, 18, 34], [-14, 236, 18, 46]]) k.B(cloud, x + a, b, z, r, r * 0.66, r * 0.8);
  // sleeves, held wide, and long patient hands
  k.both((d) => {
    k.L(quilt[d < 0 ? 1 : 2], [[x + d * 32, 104, 14, 18], [x + d * 72, 130, 28, 22], [x + d * 106, 146, 38, 26]]);
    k.L(cloud, [[x + d * 100, 126, 44, 7], [x + d * 118, 146, 50, 8], [x + d * 112, 168, 48, 7]]);
    k.hand(moon, x + d * 116, 158, 54, 10, 1.57 - d * 0.15, { n: 5, len: 3.6, spread: 0.24, thumb: d * 1.1 });
  });
  // the face: a lit crescent over a blank dark half
  k.B(hair, x, 46, 4, 50, 48, 30);
  k.B(far, x + 4, 54, 30, 35, 40, 22);
  const cres: P2[] = [];
  for (let i = 0; i <= 14; i++) cres.push([x + 4 - Math.sin((i / 14) * Math.PI) * 37, 54 - Math.cos((i / 14) * Math.PI) * 41]);
  for (let i = 14; i >= 0; i--) cres.push([x + 4 + Math.sin((i / 14) * Math.PI) * 7, 54 - Math.cos((i / 14) * Math.PI) * 41]);
  k.P(moon, 46, cres, 9, 8);
  k.L(hair, [[x - 46, 40, 40, 11], [x - 22, 14, 50, 12], [x + 6, 12, 52, 12], [x + 34, 24, 46, 12], [x + 48, 50, 34, 10]]);
  // a nightcap with a star on it
  k.L(quilt[0], [[x - 2, 6, 38, 30], [x + 26, -6, 40, 20], [x + 60, 2, 42, 13], [x + 78, 30, 44, 6]]), k.L(cloud, [[x - 38, 16, 52, 8], [x, 4, 60, 9], [x + 34, 12, 52, 8]]);
  k.shard(glass(0xffe08a, { glow: 0.6 }), x + 80, 30, 50, 8, x + 80, 54), k.shard(glass(0xffe08a, { glow: 0.6 }), x + 68, 42, 50, 6, x + 92, 42);
  const p = k.render({ soften: 2, limit: 4, rim: dark ? 0xff70a0 : 0xfff0ff });
  const line = dark ? 0x4a0c30 : 0x6a3a72;
  const c = (pts: P2[], w = 2) => pts.slice(1).forEach((q, i) => { for (let v = 0; v < w; v++) p.line(pts[i][0], pts[i][1] + v, q[0], q[1] + v, line); });
  if (dark) {
    // awake
    for (const d of [-1, 1]) k.eye(x + 4 + d * 16, 50, 8, 6, 0xff4a70, d * 0.12, 2);
    const jaw: P2[] = [[x - 24, 64], [x - 8, 72], [x + 4, 74], [x + 16, 72], [x + 34, 62], [x + 26, 82], [x + 4, 92], [x - 16, 84]];
    k.hole(jaw, 0x30061c);
    for (let i = 0; i < 7; i++) p.poly([[x - 20 + i * 7.4, 67 + Math.sin((i / 6) * 3.1) * 6], [x - 14 + i * 7.4, 67 + Math.sin((i / 6) * 3.1) * 6], [x - 17 + i * 7.4, 76 + Math.sin((i / 6) * 3.1) * 4]], 0xf8ecf0);
  } else {
    c([[x - 24, 48], [x - 18, 53], [x - 10, 53], [x - 5, 48]]), c([[x + 12, 48], [x + 17, 53], [x + 25, 53], [x + 31, 48]]);
    for (const [a, b] of [[-26, 50], [-20, 56], [33, 50], [27, 56]]) p.line(x + a, b, x + a + (a < 0 ? -2 : 2), b + 3, line);
    k.dye(x - 20, 64, 8, 5, 0xff8a9c, 0.6), k.dye(x + 30, 64, 8, 5, 0xe07898, 0.5);
    // the smile goes a little too far
    c([[x - 26, 66], [x - 16, 75], [x + 2, 80], [x + 20, 77], [x + 33, 66], [x + 37, 60]], 3);
  }
  for (const [a, b] of [[-52, 34], [-60, 78], [-72, 120], [58, 70], [70, 112], [-30, 6], [80, 146], [-80, 152], [50, 34]]) for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (k.on(x + a + i, b + j)) k.lit(x + a + i, b + j, i || j ? 0xd8b060 : 0xfff4c0);
  for (let r = 1; r < 6; r++) for (let i = -3; i <= 3; i++) p.px(Math.round(x + i * (9 + r * 3.4)), 98 + r * 24, 0xfff8ff);
  k.motes(26, dark ? [0xff6090, 0x9060c0] : [0xfff0b0, 0xffc0e0, 0xc0d0ff], 240);
  return k.out();
}

interface Head { eye: RGB; throat: RGB; s: number }
/** The Wyrm's head from the front, jaws open. Returns what is painted on it after the light. */
function wyrmHead(k: Kit, x: number, y: number, z: number, t: RGB, o: Head) {
  const s = o.s;
  const hide = mat(t, 'scale', { size: 5 * s, gloss: 0.6, range: 1.3 });
  const plate = mat(lighten(t, 0.12), 'skin', { bump: 1, gloss: 0.8, range: 1.3 });
  const deep = mat(darken(t, 0.35), 'scale', { size: 5 * s, gloss: 0.4 });
  const horn = boneMat(0xc4b4c8);
  const tooth = boneMat(0xf4ecdc);
  // horns: a great pair swept back and up, smaller ones below, a frill of spines
  k.both((d) => {
    k.L(horn, [[x + d * 24 * s, y - 20 * s, z + 2, 9 * s], [x + d * 50 * s, y - 38 * s, z - 2, 7 * s], [x + d * 64 * s, y - 66 * s, z, 4.4 * s], [x + d * 56 * s, y - 92 * s, z + 4, 0.8]]);
    for (let i = 0; i < 4; i++) k.S(horn, x + d * (32 + i * 2) * s, y - (6 - i * 11) * s, z - 4, (6 - i * 0.7) * s, x + d * (66 - i * 5) * s, y - (18 - i * 19) * s, d * 0.14);
    k.P(deep, z - 10, [[x + d * 26 * s, y - 24 * s], [x + d * 60 * s, y - 16 * s], [x + d * 54 * s, y + 2 * s], [x + d * 58 * s, y + 18 * s], [x + d * 44 * s, y + 24 * s], [x + d * 28 * s, y + 34 * s]], 6 * s, 5 * s);
  });
  // lower jaw, hanging
  k.L(deep, [[x - 27 * s, y + 18 * s, z + 6, 9 * s], [x - 20 * s, y + 52 * s, z + 16, 8 * s], [x, y + 62 * s, z + 24, 9 * s], [x + 20 * s, y + 52 * s, z + 16, 8 * s], [x + 27 * s, y + 18 * s, z + 6, 9 * s]]);
  k.S(horn, x, y + 66 * s, z + 24, 6 * s, x, y + 86 * s), k.both((d) => k.S(horn, x + d * 14 * s, y + 62 * s, z + 20, 4 * s, x + d * 20 * s, y + 78 * s));
  k.B(BLACK, x, y + 32 * s, z + 6, 23 * s, 24 * s, 8 * s);
  k.B(mat(o.throat, 'smooth', { glow: 0.5 }), x, y + 34 * s, z + 14, 11 * s, 13 * s, 7 * s);
  // skull and long muzzle toward us
  k.B(hide, x, y - 8 * s, z + 6, 36 * s, 27 * s, 26 * s);
  k.B(plate, x, y + 4 * s, z + 26, 22 * s, 17 * s, 20 * s);
  k.L(plate, [[x - 25 * s, y + 13 * s, z + 24, 6 * s], [x - 12 * s, y + 19 * s, z + 40, 6 * s], [x, y + 17 * s, z + 46, 6.4 * s], [x + 12 * s, y + 19 * s, z + 40, 6 * s], [x + 25 * s, y + 13 * s, z + 24, 6 * s]]);
  k.L(plate, [[x, y - 34 * s, z + 24, 5 * s], [x, y - 10 * s, z + 38, 6 * s], [x, y + 6 * s, z + 46, 7 * s]]);
  for (let i = 0; i < 4; i++) k.S(horn, x, y - (30 - i * 9) * s, z + 30 + i * 5, (4.6 - i * 0.6) * s, x, y - (48 - i * 9) * s);
  k.both((d) => {
    k.L(plate, [[x + d * 7 * s, y - 3 * s, z + 42, 5 * s], [x + d * 22 * s, y - 15 * s, z + 34, 6.4 * s], [x + d * 36 * s, y - 24 * s, z + 20, 4 * s]]);
    k.B(BLACK, x + d * 19 * s, y - 4 * s, z + 27, 9 * s, 6 * s, 7 * s);
    k.B(BLACK, x + d * 7 * s, y + 8 * s, z + 46, 3 * s, 2.4 * s, 5 * s);
    for (let i = 0; i < 4; i++) k.S(tooth, x + d * (5 + i * 6.2) * s, y + (20 - i * 1.4) * s, z + 42 - i * 5, (i === 1 ? 4 : 3) * s, x + d * (4.4 + i * 6) * s, y + (i === 1 ? 40 : 31) * s);
    for (let i = 0; i < 3; i++) k.S(tooth, x + d * (6 + i * 6.6) * s, y + (58 - i * 5) * s, z + 28 - i * 3, 3 * s, x + d * (6 + i * 6) * s, y + (i === 1 ? 38 : 45) * s);
  });
  return () => {
    k.both((d) => k.eye(x + d * 19 * s, y - 4 * s, 7.4 * s, 4.2 * s, o.eye, d * -0.42, 1.6 * s));
    k.both((d) => k.p.line(Math.round(x + d * 19 * s), Math.round(y - 7 * s), Math.round(x + d * 19 * s), Math.round(y - 1 * s), INK));
    k.wash(x, y + 34 * s, Math.round(40 * s), o.throat, 0.9);
  };
}
/** pale plates down a belly or throat */
function belly(k: Kit, m: Mat, x: number, y0: number, y1: number, z: number, w0: number, w1: number, n: number) {
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1);
    const y = y0 + (y1 - y0) * f;
    const w = w0 + (w1 - w0) * f;
    k.L(m, [[x - w, y - 3, z - 6, 4.4], [x, y + 3, z + 2, 6], [x + w, y - 3, z - 6, 4.4]]);
  }
}

/** The Umbral Wyrm, coiled in its cradle: head up, the rest of it going round and round behind. */
function umbralwyrm(t: RGB): Drawn {
  const k = new Kit(372, 372, [4, 8]);
  const hide = mat(t, 'scale', { size: 9, gloss: 0.6, range: 1.3 });
  const low = mat(darken(t, 0.22), 'scale', { size: 9, gloss: 0.5, range: 1.25 });
  const bone = boneMat(0xb4a4bc);
  const pale = mat(mix(0xcab4dc, t, 0.4), 'skin', { bump: 0.8, gloss: 0.5 });
  const x = 186;
  const loop = (cy: number, rx: number, ry: number, r: number, z: number, m: Mat, a0 = 0, a1 = 6.284) => {
    const pts: P4[] = [];
    for (let i = 0; i <= 18; i++) {
      const a = a0 + ((a1 - a0) * i) / 18;
      pts.push([x + Math.cos(a) * rx, cy + Math.sin(a) * ry, z + Math.sin(a) * 30, r * (1 + Math.sin(a) * 0.1)]);
    }
    k.L(m, pts, { straight: true });
    for (let i = 1; i < 18; i++) {
      const a = a0 + ((a1 - a0) * i) / 18;
      if (Math.sin(a) < -0.2) continue;
      k.S(bone, x + Math.cos(a) * rx, cy + Math.sin(a) * ry - r * 0.7, z + Math.sin(a) * 30 + r * 0.5, 6, x + Math.cos(a) * (rx + 10), cy + Math.sin(a) * ry - r * 1.5, 0.1);
    }
  };
  // the tail tip, up behind
  k.L(low, [[x + 120, 288, -60, 24], [x + 156, 244, -58, 16], [x + 148, 196, -56, 9], [x + 160, 160, -56, 3]]);
  k.shard(glass(0xa050ff, { glow: 0.4 }), x + 158, 176, -50, 11, x + 164, 128);
  loop(320, 134, 26, 32, -10, low), loop(286, 106, 22, 29, 0, hide), loop(256, 72, 16, 25, 4, low);
  // one great claw over the coils
  k.L(hide, [[x - 60, 250, 34, 20], [x - 96, 270, 62, 17], [x - 92, 306, 72, 14]]), k.hand(hide, x - 92, 312, 78, 14, 1.57, { claw: boneMat(0xe8dcd0), len: 2.2, spread: 0.5 });
  // neck, rising out of the middle and arching over
  k.L(hide, [[x + 6, 268, 20, 44], [x + 16, 206, 26, 38], [x + 4, 150, 34, 33], [x, 112, 40, 30]]);
  belly(k, pale, x + 9, 160, 254, 72, 17, 24, 7);
  k.both((d) => { for (let i = 0; i < 5; i++) k.S(bone, x + 6 + d * (30 + i * 2.6), 146 + i * 22, 30, 6, x + 6 + d * (54 + i * 4), 128 + i * 23, d * 0.12); });
  const face = wyrmHead(k, x, 98, 62, t, { eye: 0xffc830, throat: 0xb048ff, s: 1.12 });
  k.render({ soften: 1, limit: 3, rim: 0xb070ff });
  face();
  for (const [a, b, c, e] of [[-128, 316, -84, 336], [40, 344, 106, 330], [-60, 290, -10, 306], [66, 290, 100, 278], [-20, 330, 30, 338]]) k.ember([[x + a, b], [x + (a + c) / 2, (b + e) / 2 - 5], [x + c, e]], 0x9a48f0);
  k.motes(34, [0xb070ff, 0x7040c0, 0xffd070], 340);
  return k.out();
}

/** And unbound: wings of night with the stars showing through, its ribs open on a burning heart. */
function wyrmunbound(t: RGB): Drawn {
  const k = new Kit(452, 416, [4, 10]);
  const hide = mat(lighten(t, 0.06), 'scale', { size: 9, gloss: 0.7, range: 1.4 });
  const low = mat(mix(t, 0x100820, 0.35), 'scale', { size: 9, gloss: 0.5, range: 1.3 });
  const night = mat(mix(t, 0x141038, 0.55), 'membrane', { bump: 0.9, gloss: 0.3, range: 1.2 });
  const bone = boneMat(0xc4b8c8);
  const nail = boneMat(0xf0e6da);
  const x = 226;
  // wings
  k.both((d) => {
    const X = (v: number) => x + d * v;
    const wrist: P2 = [X(118), 44];
    const tips: P2[] = [[X(210), 6], [X(218), 112], [X(196), 196], [X(134), 252]];
    const cuts: P2[] = [[X(188), 66], [X(178), 152], [X(148), 206]];
    k.P(night, -40, [[X(30), 160], wrist, tips[0], cuts[0]], 6, 5), k.P(night, -39, [[X(30), 170], wrist, cuts[0], tips[1], cuts[1]], 6, 5);
    k.P(night, -38, [[X(30), 190], wrist, cuts[1], tips[2], cuts[2]], 6, 5), k.P(night, -37, [[X(26), 214], [X(30), 150], wrist, cuts[2], tips[3], [X(70), 226]], 6, 5);
    k.L(hide, [[X(34), 154, -24, 19], [X(78), 110, -20, 14], [wrist[0], wrist[1], -18, 11]]);
    for (const e of tips) k.L(low, [[wrist[0], wrist[1], -24, 7], [(wrist[0] + e[0]) / 2 + d * 6, (wrist[1] + e[1]) / 2 - 5, -24, 5], [e[0], e[1], -28, 1.6]]);
    k.S(bone, wrist[0], wrist[1], -8, 9, X(104), 2, d * 0.2);
    for (let i = 0; i < 3; i++) k.S(bone, X(52 + i * 22), 134 - i * 26, -8, 5, X(40 + i * 24), 108 - i * 28);
  });
  // tail
  k.L(low, [[x + 20, 330, -20, 34], [x + 96, 372, -10, 25], [x + 162, 356, 0, 15], [x + 192, 312, 4, 8], [x + 184, 280, 6, 4]]);
  for (let i = 0; i < 6; i++) k.S(bone, x + 70 + i * 21, 346 - (i > 3 ? (i - 3) * 13 : -4), 14, 6 - i * 0.5, x + 76 + i * 24, 318 - (i > 3 ? (i - 3) * 17 : -6));
  k.shard(glass(0xff50a0, { glow: 0.45 }), x + 184, 290, 12, 12, x + 172, 236);
  // legs
  k.both((d) => {
    k.L(low, [[x + d * 46, 306, 2, 36], [x + d * 82, 340, 18, 25], [x + d * 70, 382, 26, 17]]);
    k.hand(hide, x + d * 76, 390, 34, 17, 1.57 - d * 0.3, { claw: nail, len: 1.5, spread: 0.6, n: 4 });
  });
  // body, opened down the front
  k.B(hide, x, 274, 0, 76, 86, 52), k.B(hide, x, 206, 4, 66, 54, 48);
  k.P(BLACK, 40, [[x, 214], [x + 30, 232], [x + 37, 276], [x + 22, 320], [x, 338], [x - 22, 320], [x - 37, 276], [x - 30, 232]], 8, 5);
  k.B(mat(0xb840f0, 'smooth', { glow: 0.45, gloss: 1 }), x, 272, 48, 21, 27, 14), k.B(mat(0xf0b8ff, 'smooth', { glow: 0.6 }), x - 2, 268, 58, 11, 15, 9);
  k.both((d) => { for (let i = 0; i < 5; i++) k.L(bone, [[x + d * 52, 222 + i * 23, 40, 7.4], [x + d * 40, 232 + i * 23, 62, 6.4], [x + d * (17 + (i % 2) * 3), 243 + i * 21, 66, 3]]); });
  // arms, reaching
  k.both((d) => {
    k.L(hide, [[x + d * 54, 196, 20, 25], [x + d * 102, 232, 40, 19], [x + d * 118, 282, 62, 14]]);
    k.S(bone, x + d * 104, 230, 50, 8, x + d * 132, 208, d * 0.14);
    k.hand(hide, x + d * 118, 292, 72, 15, 1.57 + d * 0.35, { claw: nail, len: 2.7, spread: 0.42, thumb: d * 1.2 });
  });
  k.L(hide, [[x, 214, 26, 48], [x, 168, 42, 38], [x, 130, 50, 31]]);
  k.both((d) => { for (let i = 0; i < 3; i++) k.S(bone, x + d * (34 + i * 8), 148 + i * 20, 40, 7, x + d * (62 + i * 12), 128 + i * 21, d * 0.12); });
  const face = wyrmHead(k, x, 106, 74, lighten(t, 0.08), { eye: 0xff3868, throat: 0xffb0ff, s: 1.2 });
  k.render({ soften: 1, limit: 3, rim: 0xff70d0, contrast: 1.18 });
  face();
  k.wash(x, 272, 88, 0xc850ff, 1);
  // stars through the wings
  for (let i = 0; i < 260; i++) {
    const a = 60 + hash(i, 3) * 158;
    const [px, py] = [x + (hash(i, 5) < 0.5 ? -1 : 1) * a, 14 + hash(i, 7) * 220];
    const o = k.on(px, py) && k.p.get(px, py)!;
    if (!o || ((o >> 16) & 255) + ((o >> 8) & 255) > 150) continue;
    k.lit(px, py, hash(i, 9) < 0.4 ? 0xffffff : 0xa898f0);
    if (hash(i, 11) < 0.14) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.lit(px + u, py + v, 0x8070d8);
  }
  for (const [a, b, c, e] of [[-58, 196, -30, 226], [58, 200, 34, 230], [-62, 292, -40, 318], [64, 296, 42, 322], [-16, 340, 6, 356], [100, 366, 142, 356]]) k.ember([[x + a, b], [x + (a + c) / 2 + 4, (b + e) / 2 - 4], [x + c, e]], 0xe050d0);
  k.motes(44, [0xff80d0, 0xb070ff, 0xffffff], 380);
  return k.out();
}

/** A round old woman in everybody's coats, with a very long arm to pass the tea. */
function goodneighbour(t: RGB): Drawn {
  const k = new Kit(248, 256, [4, 6]);
  const skin = mat(0xe4bea2, 'skin', { bump: 0.5, range: 0.95 });
  const hair = mat(0xc4c4d0, 'fur', { bump: 1 });
  const coats = [t, 0x4a6a92, 0x8a5088, 0x4c7a4e].map((c) => mat(c, 'cloth', { bump: 0.8 }));
  const china = mat(0xf0f0fa, 'smooth', { gloss: 1.5 });
  const patch = mat(0xc8a46a, 'cloth', { bump: 1.2 });
  const wool = [0xd03848, 0x4078c0, 0xd8b440].map((c) => mat(c, 'fur', { bump: 1.2, size: 3 }));
  const x = 118;
  // coats, one over another
  k.P(coats[0], -8, [[x - 46, 86], [x + 46, 86], [x + 88, 164], [x + 100, 238], [x - 100, 238], [x - 88, 164]], 16, 16);
  for (let i = -4; i <= 4; i++) k.L(coats[0], [[x + i * 13, 112, 8, 9], [x + i * 19, 176, 12, 11], [x + i * 23.5, 236, 12, 12]], { flat: 0.8 });
  k.P(coats[1], 14, [[x - 38, 84], [x + 38, 84], [x + 62, 160], [x + 68, 222], [x - 68, 222], [x - 62, 160]], 12, 12);
  k.P(coats[2], 24, [[x - 28, 84], [x + 28, 84], [x + 44, 160], [x + 47, 212], [x - 47, 212], [x - 44, 160]], 10, 10);
  k.P(coats[3], 34, [[x - 18, 84], [x + 18, 84], [x + 27, 160], [x + 28, 228], [x - 28, 228], [x - 27, 160]], 9, 9);
  for (let i = 0; i < 6; i++) k.B(GOLD([0xe8c860, 0xd04848, 0xe8e8f4][i % 3]), x + (i % 2 ? 2 : -2), 112 + i * 20, 46, 5, 5, 4);
  // patches and pockets, each full of something that isn't hers
  for (const [a, b, w] of [[-60, 168, 22], [54, 150, 20], [-36, 196, 18], [70, 200, 22], [-80, 212, 18]]) k.P(patch, 32, [[x + a - w / 2, b - w / 2], [x + a + w / 2, b - w / 2 + 2], [x + a + w / 2, b + w / 2], [x + a - w / 2, b + w / 2]], 2, 3);
  k.L(GOLD(), [[x + 48, 142, 38, 2.4], [x + 52, 128, 38, 2.4], [x + 60, 140, 38, 2.4]]), k.S(boneMat(0xf0e8d8), x + 72, 194, 36, 5, x + 80, 172), k.L(wool[1], [[x - 62, 160, 36, 5], [x - 66, 144, 38, 5]]);
  // the long arm, folded twice, and the cup
  k.L(coats[1], [[x + 38, 96, 22, 16], [x + 92, 84, 34, 13], [x + 108, 122, 46, 11], [x + 82, 158, 60, 10]]), k.L(wool[2], [[x + 74, 150, 62, 9], [x + 88, 164, 62, 9]]);
  k.hand(skin, x + 78, 166, 66, 8, 2.6, { n: 4, len: 2.2 });
  k.B(china, x + 64, 178, 70, 16, 11, 12), k.L(china, [[x + 48, 172, 72, 3], [x + 64, 176, 82, 3], [x + 80, 172, 72, 3]]), k.ring(china, x + 45, 178, 70, 6, 6, 2.2), k.B(china, x + 64, 191, 70, 22, 4, 14), k.B(mat(0x7a4420, 'smooth', { gloss: 1.4 }), x + 64, 171, 75, 12, 3, 6);
  // the other hand is already in your pocket
  k.L(coats[0], [[x - 38, 98, 22, 17], [x - 84, 122, 32, 14], [x - 96, 172, 44, 11]]), k.L(wool[0], [[x - 104, 168, 46, 9], [x - 88, 172, 48, 9]]);
  k.hand(skin, x - 96, 182, 52, 9, 1.6, { n: 5, len: 4.2, spread: 0.2, thumb: 1 });
  // scarf from three different people
  k.L(wool[0], [[x - 34, 84, 36, 11], [x, 96, 50, 12], [x + 34, 84, 36, 11]]), k.L(wool[1], [[x - 12, 94, 54, 11], [x + 14, 94, 54, 11]]), k.L(wool[2], [[x - 22, 98, 52, 10], [x - 28, 130, 52, 10], [x - 24, 152, 50, 9]]);
  for (let i = -1; i < 2; i++) k.L(wool[2], [[x - 24 + i * 6, 156, 50, 2.4], [x - 24 + i * 7, 168, 50, 1.6]]);
  // face: a bun, round cheeks
  k.B(hair, x, 6, 10, 20, 17, 16), k.B(hair, x, 44, 12, 42, 42, 30), k.B(skin, x, 52, 28, 34, 34, 26);
  k.both((d) => { k.B(skin, x + d * 18, 62, 46, 11, 10, 8); k.L(hair, [[x, 18, 52, 9], [x + d * 24, 24, 48, 10], [x + d * 38, 48, 34, 7]]); });
  k.L(hair, [[x - 16, 8, 24, 3], [x + 16, 4, 24, 3]]), k.L(boneMat(0xc87840), [[x - 26, -2, 28, 2], [x + 28, 12, 28, 2]], { straight: true });
  k.B(skin, x, 58, 56, 6, 5, 5);
  const p = k.render({ soften: 2, limit: 3 });
  // eyes like two lit windows
  for (const d of [-1, 1]) {
    const ex = x + d * 14;
    for (let j = -9; j <= 9; j++) for (let i = -7; i <= 7; i++) {
      if (j < -4 && Math.hypot(i, j + 4) > 7) continue;
      if (Math.abs(i) === 7 || j === 9 || (j < -4 && Math.hypot(i, j + 4) > 6) || i === 0 || j === 0) p.px(ex + i, 46 + j, 0x4a2c14);
      else k.lit(ex + i, 46 + j, mix(0xffe88a, 0xff9a30, (j + 9) / 22));
    }
    k.dye(x + d * 21, 64, 8, 5, 0xf07878, 0.6);
  }
  const sm: P2[] = [[x - 17, 70], [x - 10, 76], [x, 78], [x + 10, 76], [x + 17, 70]];
  for (let i = 0; i < 4; i++) for (let v = 0; v < 2; v++) p.line(sm[i][0], sm[i][1] + v, sm[i + 1][0], sm[i + 1][1] + v, 0x7a2430);
  for (const [a, b] of [[-60, 168], [54, 150], [-36, 196], [70, 200], [-80, 212]]) for (let i = -8; i <= 8; i += 4) p.line(x + a + i, b - 11, x + a + i + 1, b - 7, 0x503420);
  for (let i = 0; i < 22; i++) { const v = i / 22; k.lit(x + 64 + Math.sin(v * 9) * 4, 160 - v * 26, mix(0xf0f0ff, 0x9098b0, v)); }
  k.wash(x, 46, 40, 0xffc060, 0.35);
  return k.out();
}

/** Gulpjaw: mostly mouth, with a well bucket stuck on one tooth. */
function gulpjaw(t: RGB): Drawn {
  const k = new Kit(290, 226, [4, 8]);
  const skin = mat(t, 'skin', { bump: 1.4, size: 6, gloss: 0.8, range: 1.2 });
  const deep = mat(darken(t, 0.3), 'skin', { bump: 1.3, gloss: 0.6 });
  const pale = mat(mix(t, 0xe8e8b0, 0.55), 'skin', { bump: 0.8, gloss: 0.7 });
  const gum = mat(0x9a3450, 'goo', { gloss: 1.2 });
  const tongue = mat(0xd4607c, 'skin', { bump: 1, gloss: 1.1 });
  const tooth = boneMat(0xf2e8c8);
  const wood = mat(0x8a5c34, 'wood', { bump: 1.2 });
  const iron = mat(0x6a6a78, 'metal', { gloss: 0.8 });
  const weed = mat(0x3a7a44, 'moss', { bump: 1 });
  const x = 145;
  k.both((d) => {
    k.L(deep, [[x + d * 88, 150, -10, 34], [x + d * 122, 176, 4, 26], [x + d * 108, 204, 14, 17]]);
    k.P(pale, 26, [[x + d * 70, 204], [x + d * 104, 192], [x + d * 136, 204], [x + d * 142, 216], [x + d * 110, 220], [x + d * 76, 218]], 5, 5);
    for (let i = 0; i < 4; i++) k.S(tooth, x + d * (76 + i * 20), 212, 34, 4, x + d * (78 + i * 22), 221);
  });
  k.B(skin, x, 130, 0, 124, 82, 62), k.B(pale, x, 176, 20, 100, 38, 46);
  // eyes up on their own hills
  k.both((d) => { k.B(skin, x + d * 58, 42, 18, 32, 30, 28), k.B(mat(0xffe880, 'smooth', { gloss: 1.5, glow: 0.2 }), x + d * 58, 40, 36, 20, 19, 16), k.L(deep, [[x + d * 32, 40, 50, 6], [x + d * 58, 24, 60, 8], [x + d * 82, 38, 48, 6]]); });
  // the mouth
  k.B(BLACK, x, 128, 40, 98, 48, 24), k.ring(gum, x, 128, 60, 95, 45, 8), k.ring(skin, x, 128, 56, 104, 54, 12);
  k.B(gum, x, 156, 56, 62, 18, 12), k.L(tongue, [[x - 16, 150, 62, 20], [x + 14, 158, 78, 19], [x + 44, 176, 90, 17], [x + 56, 198, 92, 11]]), k.L(gum, [[x - 6, 148, 84, 2], [x + 20, 154, 98, 2], [x + 46, 172, 108, 2]]);
  for (let i = 0; i < 13; i++) {
    const f = (i - 6) / 6.4;
    const w = Math.sqrt(1 - f * f * 0.95);
    k.S(tooth, x + f * 92, 128 - 44 * w, 70, 6.6, x + f * 86 + 2, 128 - 44 * w + 20 + (i % 3) * 7 * w);
    if (Math.abs(i - 8.5) > 1.8) k.S(tooth, x + f * 90, 128 + 43 * w, 70, 6.4, x + f * 85, 128 + 43 * w - 16 - ((i + 1) % 3) * 6 * w);
  }
  // the bucket
  k.P(wood, 84, [[x + 22, 100], [x + 62, 98], [x + 56, 136], [x + 28, 138]], 6, 9);
  for (const y of [106, 128]) k.L(iron, [[x + 23 + (y - 106) * 0.14, y, 92, 2.6], [x + 42, y + 3, 98, 2.6], [x + 61 - (y - 106) * 0.14, y - 1, 92, 2.6]]);
  k.L(iron, [[x + 22, 102, 88, 2], [x + 34, 82, 88, 2], [x + 52, 82, 88, 2], [x + 62, 100, 88, 2]]);
  // warts, weed, and a length of the well rope
  for (const [a, b, r] of [[-104, 94, 8], [-88, 74, 6], [96, 80, 8], [112, 108, 6], [-20, 58, 6], [14, 52, 5], [-112, 128, 7], [0, 64, 4], [106, 146, 7], [-84, 178, 6]]) k.B(pale, x + a, b, 36, r, r * 0.9, r);
  k.L(weed, [[x - 78, 26, 40, 5], [x - 88, 58, 44, 4], [x - 82, 96, 62, 3.4], [x - 90, 122, 62, 1.6]]), k.L(weed, [[x - 66, 18, 42, 5], [x - 34, 24, 46, 4], [x - 28, 52, 48, 1.6]]);
  k.L(mat(0xc8a878, 'cloth', { bump: 1.4, size: 3 }), [[x + 42, 82, 86, 3], [x + 58, 58, 72, 3], [x + 100, 70, 52, 3], [x + 124, 104, 34, 3], [x + 118, 140, 40, 2.6]]);
  const p = k.render({ soften: 2, limit: 3 });
  k.both((d) => { p.ellipse(x + d * 58, 41, 14, 4, INK); k.lit(x + d * 52, 33, 0xffffff), k.lit(x + d * 52 + 1, 33, 0xffffff), k.lit(x + d * 52, 34, 0xffffff); });
  for (const [a, b, l] of [[-56, 92, 20], [-22, 88, 26], [70, 100, 18], [-70, 160, 12], [30, 168, 14]]) p.line(x + a, b, x + a, b + l, 0xc0f0d8), p.px(x + a, b + l + 1, 0xffffff);
  k.motes(12, [0xa0f0c0, 0x80c0a0], 190);
  return k.out();
}

/** A clerk made of ledgers and long fingers, an abacus for ribs. */
function tallyman(t: RGB): Drawn {
  const k = new Kit(256, 262, [4, 10]);
  const suit = mat(lighten(t, 0.06), 'cloth', { bump: 0.7, range: 1.2 });
  const deep = mat(darken(t, 0.35), 'cloth', { bump: 0.7 });
  const paper = [0xdccfa8, 0xc4b68c, 0xe8dcbc].map((c) => mat(c, 'smooth', { gloss: 0.2, range: 1.05 }));
  const skin = mat(0xc8c0a4, 'skin', { bump: 0.7, range: 1.15 });
  const wood = mat(0x4a2c18, 'wood', { bump: 1 });
  const red = mat(0xb82c34, 'smooth', { gloss: 1.2 });
  const x = 122;
  // tails of ledger pages, layer on layer
  k.L(deep, [[x - 14, 150, -8, 12], [x - 18, 236, -6, 8]]), k.L(deep, [[x + 14, 150, -8, 12], [x + 18, 236, -6, 8]]);
  k.both((d) => { k.L(BLACK, [[x + d * 18, 240, 0, 8], [x + d * 34, 246, 10, 6]]); });
  for (let r = 4; r >= 0; r--) for (let i = 0; i < 5 + r; i++) {
    const f = ((i + 0.5) / (5 + r)) * 2 - 1;
    const w = 30 + r * 8;
    const y = 128 + r * 19;
    const u = (hash(i, r) - 0.5) * 9;
    k.P(paper[(i + r * 2) % 3], 12 - r * 4 - Math.abs(f) * 8 + (i % 2) * 2, [[x + f * w - 11, y], [x + f * w + 11, y + 1], [x + f * (w + 9) + 12 + u, y + 32 + Math.abs(u)], [x + f * (w + 9) - 10 + u, y + 34]], 1.6, 1.6, { slope: [f * 0.35, -0.05] });
  }
  // the coat, open on the abacus
  k.B(suit, x, 92, -4, 34, 46, 22);
  k.both((d) => {
    k.P(suit, 16, [[x + d * 18, 56], [x + d * 36, 66], [x + d * 42, 120], [x + d * 62, 214], [x + d * 48, 226], [x + d * 26, 160], [x + d * 22, 120]], 8, 9);
    k.P(deep, 26, [[x + d * 10, 56], [x + d * 26, 60], [x + d * 30, 84], [x + d * 22, 96], [x + d * 24, 104], [x + d * 20, 120]], 4, 4);
  });
  k.P(BLACK, 22, [[x - 20, 74], [x + 20, 74], [x + 21, 134], [x - 21, 134]], 2, 2);
  for (const e of [-1, 1]) k.L(wood, [[x + e * 21, 72, 30, 4], [x + e * 22, 136, 30, 4]], { straight: true });
  for (const y of [72, 136]) k.L(wood, [[x - 24, y, 30, 4.4], [x + 24, y, 30, 4.4]], { straight: true });
  for (let i = 0; i < 5; i++) {
    const y = 82 + i * 11.4;
    k.L(GOLD(), [[x - 20, y, 28, 1.6], [x + 20, y, 28, 1.6]], { straight: true });
    for (let j = 0; j < 4; j++) k.B(i % 2 ? red : GOLD(0xe0a838), x - 14 + j * 7 + (j > (i * 3) % 4 ? 8 : 0), y, 33, 3.2, 5, 4);
  }
  // arms far too long: the quill, and the great ledger
  k.L(suit, [[x - 32, 68, 10, 14], [x - 74, 96, 22, 10], [x - 88, 146, 34, 8]]), k.L(paper[2], [[x - 92, 146, 36, 9], [x - 84, 150, 36, 9]]);
  k.hand(skin, x - 90, 162, 40, 7, 1.7, { n: 5, len: 5, spread: 0.18, thumb: -0.9 });
  k.L(mat(0xf4f4f8, 'fur', { bump: 0.8 }), [[x - 84, 172, 52, 2], [x - 98, 136, 54, 5], [x - 106, 98, 52, 7], [x - 100, 62, 50, 1]]), k.S(GOLD(), x - 84, 172, 54, 2.4, x - 78, 194);
  k.L(suit, [[x + 32, 68, 10, 14], [x + 78, 76, 24, 11], [x + 84, 114, 36, 8]]);
  const lx = x + 82;
  k.P(mat(0x6a2028, 'skin', { gloss: 0.7 }), 40, [[lx - 34, 96], [lx, 104], [lx + 34, 94], [lx + 34, 144], [lx, 154], [lx - 34, 146]], 3, 3);
  k.P(paper[2], 45, [[lx - 31, 94], [lx - 14, 95], [lx, 102], [lx, 149], [lx - 14, 142], [lx - 31, 141]], 4, 4), k.P(paper[0], 45, [[lx + 31, 92], [lx + 14, 94], [lx, 102], [lx, 149], [lx + 14, 141], [lx + 31, 139]], 4, 4);
  for (let i = 0; i < 5; i++) k.L(skin, [[lx - 30 + i * 4, 156 - i, 48, 3.4], [lx - 32 + i * 5, 142 - i * 1.4, 54, 2.8], [lx - 30 + i * 6, 130 - i, 53, 2]]);
  k.B(skin, lx - 20, 158, 44, 12, 7, 8);
  k.both((d) => k.B(suit, x + d * 32, 64, 10, 15, 11, 14));
  // collar, narrow face, a nose like a paper knife
  k.L(skin, [[x, 62, 14, 8], [x, 46, 18, 8]]), k.both((d) => k.P(paper[2], 30, [[x, 62], [x + d * 16, 52], [x + d * 20, 64], [x + d * 8, 72]], 2, 2)), k.gem(red, x, 66, 36, 5, 5, 6);
  k.B(skin, x, 32, 18, 17, 27, 16), k.B(skin, x, 50, 24, 9, 10, 10), k.both((d) => { k.B(skin, x + d * 11, 40, 28, 5, 5, 5), k.B(BLACK, x + d * 8, 30, 32, 6.4, 5.4, 3), k.B(skin, x + d * 18, 34, 12, 4, 8, 4); });
  k.S(skin, x, 28, 36, 4, x + 2, 48);
  // eyeshade and a tall hat
  k.P(glass(0x2f9a58, { gloss: 1.4, glow: 0.12 }), 36, [[x - 24, 18], [x, 22], [x + 24, 18], [x + 28, 26], [x, 31], [x - 28, 26]], 2, 2);
  k.L(suit, [[x, 10, 14, 19], [x + 2, -4, 14, 18]], { straight: true }), k.B(deep, x, 14, 16, 26, 7, 18), k.L(GOLD(), [[x - 18, 8, 28, 2.4], [x, 12, 36, 2.6], [x + 18, 8, 28, 2.4]]);
  k.P(paper[2], 38, [[x + 6, -8], [x + 18, -10], [x + 20, 8], [x + 9, 9]], 1.4, 1.4);
  const p = k.render({ soften: 1, limit: 2.6 });
  // two coins for eyes
  for (const d of [-1, 1]) {
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const q = Math.hypot(i, j); if (q <= 5.2) k.lit(x + d * 8 + i, 32 + j, q > 4 ? 0x9a6a14 : i + j < -2 ? 0xfff0a0 : i + j > 3 ? 0xc88a20 : 0xf0c038); }
    p.rect(x + d * 8 - 1, 30, 2, 5, 0x7a4c10);
  }
  for (let i = 0; i < 2; i++) p.line(x - 7, 53 + i, x + 7, 53 + i, 0x4a2a20);
  // columns of figures, the last line in red
  for (const [cx, n] of [[lx - 25, 8], [lx + 6, 8]]) for (let j = 0; j < n; j++) for (let i = 0; i < 18; i++) if (hash(i >> 1, j * 7 + cx) > 0.3 && (i % 6) !== 5) p.px(cx + i, 104 + j * 4 + (cx < lx ? i * 0.2 : -i * 0.2), j === n - 1 ? 0xc02020 : 0x5a4830);
  for (let r = 0; r < 26; r++) { const [a, b] = [x - 60 + hash(r, 1) * 120, 146 + hash(r, 2) * 78]; for (let i = 0; i < 12; i++) if (k.on(a + i, b) && ((k.p.get(a + i, b)! >> 16) & 255) > 150 && hash(i, r) > 0.3) p.px(Math.round(a + i), Math.round(b), 0x6a5838); }
  k.motes(10, [0xf0d070, 0xe8dcb0], 200);
  return k.out();
}

/** Armour on a horse of smoke, and where a face should be, a snuffed lantern. */
function unlitrider(t: RGB): Drawn {
  const k = new Kit(292, 268, [8, 30]);
  const horse = mat(0x2c2740, 'skin', { bump: 0.6, gloss: 0.9, range: 1.3 });
  const far = mat(0x1a1628, 'skin', { bump: 0.5 });
  const plate = mat(mix(t, 0x8a90b8, 0.4), 'metal', { bump: 0.7, gloss: 1, range: 1.3 });
  const iron = mat(0x4e5066, 'metal', { bump: 0.9, gloss: 0.7 });
  const cloak = mat(mix(t, 0x1c1c3a, 0.25), 'cloth', { bump: 0.6 });
  const smoke = mat(mix(t, 0x8088c0, 0.35), 'fur', { bump: 0.8 });
  const steel = mat(0xc0c8e0, 'metal', { gloss: 1.3 });
  const pale = 0x90a8ff;
  // a slow, high walk: one foreleg lifted
  const leg = (pts: P4[], m: Mat) => { k.L(m, pts); const e = pts[pts.length - 1]; k.L(smoke, [[e[0], e[1] - 14, e[2], 7], [e[0] - 3, e[1] - 2, e[2], 8]]), k.L(BLACK, [[e[0], e[1] + 2, e[2] + 2, 6.4], [e[0] + 5, e[1] + 5, e[2] + 2, 6.4]]); };
  leg([[88, 150, -16, 17], [70, 178, -16, 10], [78, 204, -16, 6.4], [66, 226, -16, 5.4]], far);
  leg([[182, 150, -16, 15], [188, 182, -16, 9], [182, 206, -16, 6], [184, 226, -16, 5.4]], far);
  // tail of smoke
  k.L(smoke, [[62, 126, -4, 9], [34, 126, -2, 13], [18, 158, 0, 12], [24, 196, 0, 7], [10, 218, 0, 1]]), k.L(smoke, [[56, 130, 0, 8], [38, 150, 2, 10], [40, 184, 2, 7], [30, 206, 2, 1]]);
  k.L(horse, [[82, 138, 0, 31], [124, 144, 2, 29], [172, 138, 4, 32]]);
  leg([[84, 146, 18, 25], [70, 180, 22, 14], [84, 204, 22, 8], [78, 230, 22, 6.4]], horse);
  leg([[180, 150, 18, 20], [212, 168, 24, 11], [214, 194, 26, 7], [198, 206, 26, 6]], horse);
  // arched neck, long bony head tucked in
  k.L(horse, [[180, 130, 10, 28], [208, 96, 14, 21], [222, 62, 18, 16]]);
  k.L(horse, [[222, 52, 22, 16], [240, 66, 26, 13], [252, 90, 28, 9], [256, 104, 28, 8]]), k.L(horse, [[228, 74, 20, 9], [246, 100, 24, 5]]);
  k.both((d) => k.S(horse, 218 + d * 5, 42, 20 + d * 5, 5.4, 216 + d * 8, 20));
  k.P(iron, 38, [[216, 42], [230, 40], [252, 74], [260, 98], [249, 98], [234, 68], [219, 58]], 4, 5, { slope: [0.05, -0.08] });
  for (let i = 0; i < 6; i++) k.L(smoke, [[214 - i * 4, 44 + i * 12, 16, 8], [196 - i * 6, 42 + i * 13, 14, 8], [178 - i * 6, 54 + i * 13, 12, 5], [166 - i * 6, 50 + i * 14, 12, 1]]);
  // trappings
  k.P(cloak, 28, [[56, 124], [114, 116], [124, 166], [112, 190], [98, 172], [82, 196], [68, 174], [50, 184]], 7, 9), k.P(cloak, 31, [[158, 120], [200, 122], [206, 152], [194, 172], [182, 158], [166, 176], [154, 154]], 7, 9);
  k.L(iron, [[52, 128, 34, 3], [84, 124, 42, 3], [114, 120, 38, 3]]), k.L(iron, [[160, 124, 42, 3], [182, 130, 44, 3], [202, 126, 38, 3]]);
  // cloak falling over the quarters
  k.P(cloak, 24, [[112, 40], [146, 40], [138, 100], [120, 134], [92, 140], [58, 122], [44, 134], [58, 92], [86, 66]], 9, 11);
  for (const [a, b] of [[52, 126], [80, 134], [106, 136]]) k.L(cloak, [[128, 50, 30, 7], [(128 + a) / 2 - 4, 90, 36, 8], [a, b, 34, 4]]);
  // rider
  k.B(plate, 142, 78, 32, 25, 32, 20), k.L(iron, [[124, 104, 38, 6], [144, 110, 50, 7], [162, 102, 38, 6]]), k.L(iron, [[142, 52, 46, 2.4], [148, 78, 54, 2.6], [146, 104, 50, 2.4]]);
  k.L(plate, [[146, 114, 44, 15], [172, 128, 50, 12]]), k.B(plate, 174, 128, 54, 12, 12, 10), k.S(iron, 176, 126, 60, 5, 192, 114), k.L(plate, [[172, 136, 50, 10], [164, 166, 50, 8]]), k.L(iron, [[162, 172, 50, 7], [180, 176, 52, 5]]);
  k.L(plate, [[160, 62, 34, 11], [186, 82, 40, 9], [204, 86, 46, 7]]), k.B(iron, 206, 87, 50, 8, 7, 7), k.L(BLACK, [[208, 89, 54, 2], [232, 92, 48, 2], [250, 96, 40, 2]]);
  // lance, couched and level
  k.L(steel, [[40, 122, 56, 4], [130, 96, 62, 5.4], [220, 70, 60, 4.4], [268, 56, 56, 3]].map((q) => q as P4), { straight: true }), k.shard(steel, 256, 60, 60, 8, 283, 51, 0.9);
  k.L(iron, [[142, 84, 66, 3], [152, 100, 72, 6], [146, 96, 70, 8]]);
  k.L(plate, [[122, 62, 40, 13], [106, 88, 50, 10], [126, 98, 62, 9]]), k.B(iron, 130, 97, 70, 9, 8, 8);
  k.B(plate, 120, 54, 44, 18, 14, 16), k.L(iron, [[104, 60, 52, 2.4], [120, 67, 60, 2.6], [136, 60, 52, 2.4]]), k.S(iron, 112, 46, 48, 6, 92, 24, 0.1), k.B(plate, 162, 56, 30, 13, 11, 12);
  // the lantern for a head
  const hx = 146;
  k.L(iron, [[hx, 50, 34, 9], [hx, 40, 36, 8]]), k.B(iron, hx, 38, 38, 20, 6, 16), k.B(iron, hx, -8, 38, 20, 6, 16), k.S(iron, hx, -10, 38, 14, hx, -26), k.ring(iron, hx, -24, 40, 6, 5, 1.8);
  k.B(BLACK, hx, 15, 32, 16, 22, 10), k.B(mat(0x6a6a7c, 'smooth'), hx, 29, 42, 5, 8, 4), k.L(BLACK, [[hx, 22, 46, 1.4], [hx + 2, 14, 46, 1.2]]);
  for (const f of [-1, -0.36, 0.36, 1]) k.L(iron, [[hx + f * 17, 36, 48 - Math.abs(f) * 10, 2.2], [hx + f * 18, 15, 52 - Math.abs(f) * 10, 2.2], [hx + f * 17, -6, 48 - Math.abs(f) * 10, 2.2]], { straight: true });
  k.render({ soften: 1, limit: 2.6, rim: 0xa0b0ff });
  k.eye(238, 58, 4.6, 3.2, pale, 0.4, 1.8), k.p.ellipse(257, 100, 2.2, 1.8, INK);
  // the last thread of smoke off the wick
  for (let i = 0; i < 30; i++) { const v = i / 30; k.lit(hx + 2 + Math.sin(v * 8) * 5 * v, 12 - v * 17, mix(0xb0c0ff, 0x4a5080, v)); }
  k.lit(hx + 2, 13, 0xff8050), k.lit(hx + 1, 13, 0xc04030);
  for (const [a, b] of [[24, 214], [82, 236], [66, 232], [204, 212], [188, 232]]) k.flame(a, b + 3, 7, 13, 0x6078d0, -8, a);
  k.wash(222, 60, 40, pale, 0.5), k.motes(20, [pale, 0x6070b0], 230);
  return k.out();
}

type First = 'knight' | 'witch' | 'singer' | 'rogue';
/** The First Four: grey, worn, thinning into nothing at the feet, each with one bright thing left. */
const first = (who: First): HdArt => (t) => {
  const k = new Kit(196, 222, [4, 14]);
  const c = (v: RGB, q = 0.35) => mix(v, t, q);
  const main = mat(lighten(t, 0.12), who === 'knight' ? 'metal' : 'cloth', { bump: 0.6, gloss: 0.8, range: 1.2 });
  const pale = mat(mix(t, 0xffffff, 0.5), who === 'knight' ? 'metal' : 'cloth', { bump: 0.5, gloss: 0.8 });
  const deep = mat(mix(darken(t, 0.4), 0x2a2448, 0.4), 'cloth', { bump: 0.6 });
  const skin = mat(mix(0xe0dce4, t, 0.2), 'smooth', { gloss: 0.4, range: 0.95 });
  const steel = mat(0xdce4ff, 'metal', { gloss: 1.4 });
  const x = 92;
  const ghost = 0xc8e0ff;
  // every one of them trails away in the same grey
  const robe = (y0: number, w0: number, w1: number, m = deep) => k.gown(m, x, y0, 206, w0, w1, 0, 7, 12);
  const face = (y: number) => { k.L(skin, [[x, y + 22, 8, 6], [x, y + 12, 12, 6]]), k.B(skin, x, y, 14, 16, 18, 15), k.B(skin, x, y + 5, 28, 3, 3, 3); };
  const arm = (d: -1 | 1, m: Mat, a: P2, b: P2, r = 9) => k.L(m, [[x + d * 22, 72, 8, r + 1.5], [a[0], a[1], 18, r], [b[0], b[1], 32, r * 0.8]]);
  if (who === 'knight') {
    k.P(mat(c(0x9a3040), 'cloth', { bump: 0.6 }), -18, [[x - 28, 60], [x + 28, 60], [x + 50, 130], [x + 46, 196], [x + 14, 178], [x - 12, 200], [x - 48, 184], [x - 48, 120]], 10, 10);
    robe(108, 22, 42);
    for (let r = 0; r < 3; r++) k.both((d) => k.P(r % 2 ? pale : main, 12 + r * 3, [[x + d * 2, 108 + r * 12], [x + d * 24, 104 + r * 12], [x + d * 33, 122 + r * 13], [x + d * 4, 130 + r * 13]], 4, 5));
    k.B(main, x, 84, 6, 29, 28, 20), k.P(pale, 18, [[x - 22, 62], [x + 22, 62], [x + 24, 86], [x, 104], [x - 24, 86]], 8, 9), k.gem(GOLD(0xffd45a), x, 82, 32, 8, 8, 8);
    // the shield, its sun worn almost flat
    arm(-1, main, [x - 42, 92], [x - 46, 116]);
    k.P(main, 38, [[x - 78, 86], [x - 50, 80], [x - 24, 88], [x - 26, 126], [x - 50, 156], [x - 74, 126]], 7, 8), k.L(pale, [[x - 78, 87, 46, 2.6], [x - 50, 81, 50, 2.6], [x - 25, 89, 46, 2.6], [x - 27, 126, 46, 2.6], [x - 50, 156, 46, 2.6], [x - 74, 126, 46, 2.6], [x - 78, 87, 46, 2.6]], { straight: true });
    k.B(GOLD(), x - 51, 112, 50, 9, 9, 5); for (let i = 0; i < 8; i++) k.S(GOLD(), x - 51 + Math.cos(i * 0.785) * 11, 112 + Math.sin(i * 0.785) * 11, 49, 2.6, x - 51 + Math.cos(i * 0.785) * 19, 112 + Math.sin(i * 0.785) * 19);
    // the great sword, point down
    k.P(steel, 42, [[x + 44, 96], [x + 60, 96], [x + 59, 184], [x + 52, 202], [x + 45, 184]], 4, 5), k.L(main, [[x + 52, 100, 48, 1.8], [x + 52, 176, 47, 1.4]], { straight: true });
    k.L(GOLD(), [[x + 32, 92, 46, 4], [x + 52, 95, 48, 5], [x + 72, 92, 46, 4]]), k.L(mat(0x6a4630, 'skin'), [[x + 52, 92, 46, 4], [x + 52, 66, 46, 4]], { straight: true }), k.B(GOLD(), x + 52, 61, 46, 6);
    arm(1, main, [x + 46, 92], [x + 50, 80]), k.B(main, x + 52, 79, 50, 9, 8, 8);
    k.both((d) => { k.B(main, x + d * 30, 66, 14, 18, 14, 16), k.L(pale, [[x + d * 14, 70, 26, 2.4], [x + d * 30, 79, 32, 2.6], [x + d * 46, 70, 22, 2.4]]); });
    k.L(main, [[x, 58, 12, 11], [x, 46, 14, 10]]), k.B(main, x, 32, 14, 20, 24, 19), k.P(pale, 28, [[x - 17, 20], [x, 16], [x + 17, 20], [x + 16, 40], [x, 56], [x - 16, 40]], 6, 8);
    k.L(mat(0xd83a50, 'fur', { bump: 1 }), [[x, 8, 22, 7], [x - 14, -6, 18, 9], [x - 40, 0, 14, 9], [x - 56, 24, 10, 6], [x - 54, 46, 8, 1]]);
  } else if (who === 'witch') {
    robe(98, 16, 46), k.P(main, 14, [[x - 14, 96], [x + 14, 96], [x + 30, 166], [x + 6, 182], [x - 28, 166]], 9, 10);
    k.B(main, x, 80, 6, 21, 24, 15), k.L(GOLD(), [[x - 16, 98, 18, 3], [x, 103, 28, 3.4], [x + 16, 98, 18, 3]]);
    arm(-1, main, [x - 40, 100], [x - 44, 128], 9), k.L(main, [[x - 40, 108, 24, 10], [x - 48, 134, 30, 15]]), k.hand(skin, x - 48, 146, 40, 5.4, 1.7, { len: 2.8, spread: 0.25 });
    arm(1, main, [x + 44, 92], [x + 56, 72], 9), k.L(main, [[x + 46, 90, 24, 9], [x + 58, 74, 34, 13]]), k.hand(skin, x + 60, 60, 42, 6, -1.57, { n: 5, len: 2.2, spread: 0.4 });
    k.P(deep, 16, [[x - 28, 62], [x, 58], [x + 28, 62], [x + 22, 78], [x, 88], [x - 22, 78]], 6, 7), k.gem(glass(0xffa040, { glow: 0.5 }), x, 80, 28, 6, 7, 6);
    const hair = mat(mix(0xe4dcec, t, 0.15), 'fur', { bump: 0.9 });
    k.both((d) => k.L(hair, [[x + d * 14, 34, 10, 9], [x + d * 24, 64, 12, 9], [x + d * 22, 98, 16, 8], [x + d * 30, 122, 14, 1]]));
    face(42), k.L(hair, [[x - 16, 46, 22, 5], [x - 10, 30, 30, 7], [x + 10, 30, 30, 7], [x + 16, 46, 22, 5]]);
    // tall bent hat
    k.B(deep, x, 26, 14, 42, 9, 26), k.L(deep, [[x, 22, 16, 22], [x + 2, -2, 16, 15], [x - 12, -20 + 10, 14, 10], [x - 34, -4, 14, 6], [x - 44, 8, 14, 1]].map((q) => q as P4)), k.L(GOLD(), [[x - 22, 16, 30, 3], [x, 21, 38, 3.4], [x + 22, 16, 30, 3]]), k.gem(GOLD(0xffe070), x + 6, 19, 42, 6, 6, 6);
  } else if (who === 'singer') {
    robe(96, 16, 42, pale), k.P(main, 16, [[x - 8, 92], [x + 8, 92], [x + 13, 178], [x, 190], [x - 13, 178]], 4, 5);
    for (let i = 0; i < 4; i++) k.L(GOLD(), [[x - 8, 124 + i * 14, 22, 1.6], [x, 128 + i * 14, 25, 1.8], [x + 8, 124 + i * 14, 22, 1.6]]);
    k.B(pale, x, 80, 5, 22, 24, 15);
    k.both((d) => { k.L(pale, [[x + d * 20, 72, 8, 11], [x + d * 34, 98, 22, 13], [x + d * 16, 110, 38, 10]]), k.L(GOLD(), [[x + d * 22, 98, 44, 2], [x + d * 14, 110, 48, 2.2], [x + d * 18, 120, 42, 2]]), k.hand(skin, x + d * 8, 106, 44, 5.4, -1.57 - d * 0.5, { len: 1.8, spread: 0.3 }); });
    // a small bell between her hands
    k.B(GOLD(0xffd45a), x, 100, 54, 9, 9, 8), k.P(GOLD(0xffd45a), 52, [[x - 8, 100], [x + 8, 100], [x + 13, 116], [x - 13, 116]], 5, 6), k.L(GOLD(), [[x - 13, 116, 56, 2.4], [x, 119, 60, 2.6], [x + 13, 116, 56, 2.4]]), k.B(GOLD(), x, 122, 56, 3.4), k.ring(GOLD(), x, 90, 54, 3, 3, 1.4);
    // hood
    k.B(main, x, 40, 4, 27, 30, 22), k.L(main, [[x - 24, 44, 14, 9], [x - 28, 72, 14, 11], [x - 12, 84, 24, 10], [x + 12, 84, 24, 10], [x + 28, 72, 14, 11], [x + 24, 44, 14, 9]]);
    face(44), k.L(main, [[x - 21, 58, 22, 6], [x - 21, 34, 28, 7], [x, 18, 32, 8], [x + 21, 34, 28, 7], [x + 21, 58, 22, 6]]), k.L(GOLD(), [[x - 16, 46, 34, 1.6], [x - 14, 30, 38, 1.8], [x, 23, 41, 2], [x + 14, 30, 38, 1.8], [x + 16, 46, 34, 1.6]]);
    k.ring(GOLD(0xffe89a), x, 32, -8, 42, 42, 2.4); for (let i = 0; i < 12; i++) if (Math.sin(i * 0.524) < 0.5) k.S(GOLD(0xffe89a), x + Math.cos(i * 0.524) * 42, 32 + Math.sin(i * 0.524) * 42, -8, 3, x + Math.cos(i * 0.524) * 56, 32 + Math.sin(i * 0.524) * 56);
  } else {
    // crouched, cloak thrown back
    k.P(main, -14, [[x - 14, 70], [x + 30, 66], [x + 64, 96], [x + 84, 146], [x + 66, 138], [x + 62, 170], [x + 40, 152], [x + 18, 186], [x - 14, 160], [x - 30, 180], [x - 34, 120]], 9, 10);
    robe(122, 18, 38);
    k.both((d) => k.L(deep, [[x + d * 10, 126, 10, 13], [x + d * 34, 138, 22, 11], [x + d * 26, 172, 14, 8]]));
    k.B(deep, x, 102, 8, 22, 28, 16), k.P(mat(c(0x6a5040), 'skin', { gloss: 0.6 }), 20, [[x - 16, 82], [x + 16, 82], [x + 18, 114], [x, 124], [x - 18, 114]], 6, 7);
    k.L(pale, [[x - 18, 84, 32, 2.4], [x + 16, 116, 32, 2.4]]), k.L(GOLD(), [[x - 18, 118, 28, 3], [x, 124, 34, 3.4], [x + 18, 118, 28, 3]]);
    for (const [d, a, b, tx, ty] of [[-1, [x - 46, 104], [x - 58, 84], x - 74, 34], [1, [x + 46, 112], [x + 62, 98], x + 88, 54]] as [-1 | 1, P2, P2, number, number][]) {
      arm(d, deep, a, b, 8), k.L(mat(c(0x6a5040), 'skin'), [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 30, 8], [b[0], b[1], 36, 7]]), k.B(mat(c(0x6a5040), 'skin'), b[0], b[1], 40, 7.4);
      k.P(steel, 44, [[b[0] - 6, b[1] - 6], [b[0] + 5, b[1] - 7], [(b[0] + tx) / 2 + 9, (b[1] + ty) / 2], [tx, ty], [(b[0] + tx) / 2 - 6, (b[1] + ty) / 2]], 3, 4), k.L(GOLD(), [[b[0] - 10, b[1] - 5, 46, 2.6], [b[0] + 9, b[1] - 8, 46, 2.6]]);
    }
    // a scarf, still very red
    const scarf = mat(0xe02c44, 'cloth', { bump: 0.8 });
    k.L(scarf, [[x + 14, 78, 18, 9], [x + 40, 68, 10, 9], [x + 64, 76, 8, 9], [x + 90, 62, 8, 2]]), k.L(scarf, [[x + 12, 80, 20, 8], [x + 36, 84, 14, 8], [x + 58, 100, 10, 7], [x + 78, 96, 10, 1]]);
    k.B(main, x - 2, 48, 4, 26, 28, 23), k.S(main, x + 8, 26, -4, 14, x + 38, 18, -0.1), k.B(BLACK, x - 6, 54, 18, 17, 19, 10), k.L(main, [[x - 24, 66, 22, 6], [x - 25, 44, 26, 7], [x - 6, 28, 32, 8], [x + 15, 44, 28, 8], [x + 14, 66, 22, 6]]);
    k.L(scarf, [[x - 24, 72, 30, 9], [x - 4, 80, 38, 11], [x + 18, 72, 28, 9]]), k.L(scarf, [[x - 18, 66, 34, 6], [x - 4, 69, 40, 6], [x + 12, 66, 32, 6]]);
  }
  const p = k.render({ soften: 1, limit: 2.6, rim: mix(t, 0xffffff, 0.6) });
  const blaze = (px: number, py: number, w: number, col: RGB) => { for (let j = 0; j < 3; j++) for (let i = 0; i < w; i++) k.lit(px + i, py + j, j === 1 ? 0xffffff : col); };
  if (who === 'knight') {
    p.poly([[x - 14, 29], [x + 14, 29], [x + 12, 35], [x + 2, 36], [x + 1, 48], [x - 1, 48], [x - 2, 36], [x - 12, 35]], INK), blaze(x - 10, 31, 6, ghost), blaze(x + 5, 31, 6, ghost), k.wash(x + 52, 140, 34, 0xc0d8ff, 0.6);
  } else if (who === 'witch') {
    blaze(x - 10, 43, 5, 0xff9a70), blaze(x + 6, 43, 5, 0xff9a70), p.line(x - 4, 53, x + 4, 53, 0x7a4a5a);
    k.flame(x + 60, 56, 15, 44, 0xff7a20, 3, 4), k.wash(x + 56, 58, 60, 0xff8a30, 0.9);
  } else if (who === 'singer') {
    for (const d of [-1, 1]) for (let i = 0; i < 7; i++) p.px(x + d * 8 - 3 + i, 45 + Math.round(Math.sin((i / 6) * 3.1) * 2), 0x3a4a44), p.px(x + d * 8 - 3 + i, 46 + Math.round(Math.sin((i / 6) * 3.1) * 2), 0x3a4a44);
    p.ellipse(x, 56, 3, 3.6, 0x5a2a3a), k.wash(x, 108, 40, 0xffd860, 0.9);
    // the note she is still holding
    for (const [a, b] of [[44, 50], [60, 28], [-58, 38]]) { for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) if ((i / 3.4) ** 2 + (j / 2.4) ** 2 <= 1) k.lit(x + a + i, b + j, 0xffe890); for (let j = 0; j < 14; j++) k.lit(x + a + 3, b - j, 0xffe890); for (let i = 0; i < 5; i++) k.lit(x + a + 4 + i, b - 13 + i, 0xffe890), k.lit(x + a + 4 + i, b - 12 + i, 0xffe890); }
  } else {
    k.eye(x - 14, 51, 4.4, 3, 0x90ffd0, 0.3, 0), k.eye(x + 2, 51, 4.4, 3, 0x90ffd0, -0.3, 0);
  }
  k.mist(142, 210, 1.05);
  k.motes(26, [mix(t, 0xffffff, 0.6), ghost], 210);
  return k.out();
};

export const LAST: Record<string, HdArt> = {
  thousandeyed, kinddream, umbralwyrm, wyrmunbound, goodneighbour, gulpjaw, tallyman, unlitrider,
  firstknight: first('knight'), firstwitch: first('witch'), firstsinger: first('singer'), firstrogue: first('rogue'),
};
