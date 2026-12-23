/** Chapter 5's monsters: the night's hooded adepts, and Sable with two blades. They face right. */
import { darken, lighten, mix, rng, type RGB } from '../../core/engine/pixel';
import { type Drawn, type HdArt } from './mon1';
import { face, fist, head, orb } from './mon4';
import { PadCanvas, Sculpt, ramp, type Mat } from './monsculpt';

const INK = 0x120a18;

// ------------------------------------------------------------------ adept

function adept(t: RGB): Drawn {
  const s = new Sculpt(158, 190, [6, 6]);
  const robe: Mat = { ramp: ramp(t, 1.25), tex: 'cloth', size: 10, bump: 1 };
  const deep: Mat = { ramp: ramp(darken(t, 0.38), 1.15), tex: 'cloth', size: 8, bump: 1 };
  const trim: Mat = { ramp: ramp(0xc8b070, 1.2), tex: 'metal' };
  const rope: Mat = { ramp: ramp(0xb89058, 1.2), tex: 'wood', bump: 1.2 };
  const skin: Mat = { ramp: ramp(mix(0x90a0b0, t, 0.25), 1), tex: 'smooth' };
  const cover: Mat = { ramp: ramp(0x5a2434, 1.25), tex: 'skin', bump: 0.8 };
  const page: Mat = { ramp: ramp(0xe8dcb8, 0.8), tex: 'smooth' };
  // the train of the robe, tattered
  s.plate([[50, 70], [96, 70], [112, 118], [124, 172], [114, 166], [108, 184], [96, 174], [84, 186], [70, 176], [56, 186], [46, 174], [32, 182], [28, 168], [16, 174], [34, 118]], -8, deep, { bevel: 18, bulge: 12 });
  s.plate([[54, 66], [92, 66], [102, 112], [110, 164], [96, 178], [80, 172], [64, 179], [42, 168], [46, 112]], 2, robe, { bevel: 20, bulge: 17 });
  for (const [a, b, r] of [[58, 48, 7], [66, 64, 7.4], [80, 86, 7.4], [88, 103, 7]]) s.limb([[a, 106, 12, r * 0.6], [(a + b) / 2, 138, 16, r], [b, 168, 15, r * 1.1]], robe, { dir: 1.57 });
  s.limb([[47, 100, 17, 3.4], [72, 106, 27, 3.6], [98, 100, 18, 3.4]], rope);
  s.limb([[64, 105, 27, 3], [60, 122, 27, 2.6], [63, 138, 27, 2.4]], rope);
  s.limb([[64, 105, 27, 3], [69, 120, 28, 2.6], [70, 132, 28, 2.2]], rope);
  s.ball(63, 141, 27, 3.4, 4.6, 3, rope);
  s.ball(70, 135, 28, 3.2, 4.2, 3, rope);
  // left arm lifted, sleeve hanging, fingers calling
  s.limb([[54, 74, 10, 11], [34, 82, 14, 10], [24, 70, 20, 8]], robe);
  s.plate([[18, 66], [32, 66], [44, 88], [40, 112], [34, 104], [26, 118], [18, 96]], 12, robe, { bevel: 8, bulge: 7 });
  s.limb([[16, 67, 22, 2], [24, 63, 26, 2], [33, 67, 22, 2]], trim);
  s.limb([[24, 65, 20, 4.2], [22, 56, 22, 4]], skin);
  s.ball(22, 51, 23, 5, 5, 4, skin);
  for (const [a, b, c, d] of [[15, 47, 11, 39], [19, 43, 17, 33], [24, 42, 25, 32], [28, 46, 32, 38]]) s.limb([[22, 51, 24, 2.2], [a, b, 26, 1.8], [c, d, 27, 0.9]], skin);
  // right arm bearing the book
  s.limb([[92, 74, 10, 11], [108, 92, 16, 10], [118, 102, 22, 7]], robe);
  s.plate([[98, 84], [116, 92], [124, 106], [118, 128], [110, 120], [102, 132], [96, 108]], 14, robe, { bevel: 8, bulge: 7 });
  s.limb([[118, 100, 24, 4], [124, 104, 26, 4.4]], skin);
  s.plate([[98, 86], [124, 94], [150, 84], [152, 101], [124, 110], [98, 103]], 27, cover, { bevel: 3, bulge: 2 });
  s.plate([[101, 82], [112, 82], [124, 90], [124, 104], [112, 98], [101, 98]], 33, page, { bevel: 4, bulge: 4 });
  s.plate([[124, 90], [136, 82], [147, 80], [148, 96], [136, 97], [124, 104]], 33, page, { bevel: 4, bulge: 4 });
  // mantle and pointed hood
  s.plate([[52, 62], [94, 62], [106, 80], [92, 92], [72, 98], [52, 92], [40, 80]], 18, robe, { bevel: 12, bulge: 10 });
  s.limb([[40, 81, 21, 2], [54, 92, 28, 2.2], [72, 98, 31, 2.4], [92, 92, 28, 2.2], [106, 81, 21, 2]], trim);
  s.ball(72, 42, 10, 25, 28, 22, robe, 1.57);
  s.limb([[70, 24, 12, 16], [62, 10, 8, 9], [50, 2, 4, 5], [40, 4, 2, 1.6]], robe);
  s.limb([[62, 72, 24, 5], [54, 52, 24, 6], [58, 32, 26, 6.4], [74, 21, 29, 6.4], [90, 32, 26, 6], [92, 52, 24, 5.6], [82, 72, 25, 5]], robe, { dir: 1.2 });
  s.ball(73, 76, 33, 5, 5, 4, trim);
  s.soften(1, 3);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow, contrast: 1.13 });
  // nothing in the hood but dark and two lights
  p.ellipse(75, 47, 13.4, 20, (nx, ny) => (Math.hypot(nx, ny) > 0.86 ? darken(t, 0.72) : INK));
  const lit = 0x60f0ff;
  for (const [x, w] of [[70, 4.6], [82, 4]])
    for (const q of [p, glow]) {
      q.ellipse(x, 45, w, 2.8, (nx, ny) => (ny < -0.2 && (x < 76 ? nx > 0.1 : nx < -0.1) && Math.abs(nx) + 0.4 > -ny ? darken(lit, 0.5) : Math.hypot(nx, ny) < 0.5 ? 0xffffff : lit));
    }
  for (const [x, y] of [[66, 50], [69, 53], [85, 50], [83, 53]]) p.px(x, y, darken(lit, 0.55));
  for (const q of [p, glow]) q.ellipse(73, 76, 2.2, 2.4, lit), q.px(72, 75, 0xffffff);
  // writing alight on the pages
  for (let i = 0; i < 4; i++) for (const q of [p, glow]) {
    q.line(104, 85 + i * 3.4, 118, 88 + i * 3.6, 0x3ab0d0);
    q.line(130, 89 + i * 3.4, 144, 84 + i * 3.4, 0x3ab0d0);
  }
  // pages of light lifting from the book, a spell in the raised hand
  orb([p, glow], 22, 24, 6.4, lit);
  const R = rng(8);
  for (let i = 0; i < 36; i++) {
    const y = 78 - R() * 66;
    const x = 124 + Math.sin(y * 0.12) * 10 + (R() - 0.5) * (18 + (78 - y) * 0.2);
    const c = R() < 0.35 ? 0xffffff : lit;
    if (p.get(Math.round(x), Math.round(y)) !== null) continue;
    for (const q of [p, glow]) {
      if (i % 6 === 0) q.line(x - 3, y, x + 3, y, c), q.line(x, y - 3, x, y + 3, c);
      else q.rect(Math.round(x), Math.round(y), R() < 0.4 ? 2 : 1, 2, c);
    }
  }
  return { canvas: p, glow };
}

// ------------------------------------------------------------------ Sable

function sable(t: RGB): Drawn {
  const s = new Sculpt(232, 222, [40, 10]);
  const plate: Mat = { ramp: ramp(lighten(t, 0.1), 1.5), tex: 'metal', gloss: 0.9 };
  const dark: Mat = { ramp: ramp(darken(t, 0.2), 1.3), tex: 'cloth', size: 7, bump: 0.8 };
  const cape: Mat = { ramp: ramp(mix(t, 0x2a1830, 0.5), 1.25), tex: 'cloth', size: 11 };
  const red: Mat = { ramp: ramp(0xb02038, 1.3), tex: 'cloth', size: 7 };
  const trim: Mat = { ramp: ramp(0xb8bccc, 1.3), tex: 'metal' };
  const steel: Mat = { ramp: ramp(0xaab2c8, 1.4), tex: 'metal' };
  const skin: Mat = { ramp: ramp(0xf0d8d0, 0.6), tex: 'smooth', shade: 0.25 };
  const hair: Mat = { ramp: ramp(0xdcdcec, 0.95), tex: 'fur', size: 4 };
  // cape and long hair streaming left
  s.plate([[58, 62], [94, 60], [98, 110], [84, 160], [66, 190], [58, 176], [40, 200], [34, 182], [12, 196], [14, 172], [-8, 176], [14, 138], [36, 96]], -24, cape, { bevel: 18, bulge: 12 });
  s.limb([[60, 72, -14, 6], [36, 118, -12, 7], [14, 156, -12, 6], [0, 174, -12, 2]], cape, { dir: 2 });
  s.limb([[72, 78, -13, 6], [58, 126, -11, 7], [44, 166, -11, 6], [38, 190, -12, 2]], cape, { dir: 1.9 });
  s.limb([[66, 28, 2, 11], [48, 46, 0, 11], [30, 58, -3, 9], [10, 60, -4, 6], [-8, 52, -4, 1.4]], hair, { dir: 2.7 });
  s.limb([[64, 36, 4, 9], [50, 62, 2, 9], [38, 80, -1, 7], [20, 88, -3, 4.4], [6, 84, -3, 1.2]], hair, { dir: 2.4 });
  // legs: a long lunge
  s.limb([[70, 116, -4, 12], [54, 146, 0, 10], [44, 168, -2, 8]], dark);
  s.limb([[48, 158, 3, 9], [36, 184, 2, 7], [26, 204, 2, 6]], plate);
  s.ball(50, 156, 8, 8.6, 8, 8, plate);
  s.limb([[24, 208, 4, 6], [36, 212, 8, 4.4]], plate);
  s.limb([[90, 116, 6, 12.4], [112, 142, 12, 10.6], [116, 162, 12, 8.6]], dark);
  s.limb([[114, 156, 14, 9.4], [118, 182, 13, 7.4], [118, 204, 13, 6.4]], plate);
  s.ball(114, 151, 19, 9, 9, 8, plate);
  spike2(s, 118, 146, 24, 4, 132, 136, plate);
  s.limb([[116, 208, 14, 6.4], [132, 212, 17, 4.6]], plate);
  // armoured skirt and flying sash
  for (const [x, a, b, z] of [[62, 46, 134, 8], [78, 72, 142, 14], [96, 104, 136, 12]]) s.plate([[x - 9, 100], [x + 9, 100], [a + 12, b - 8], [a, b + 4], [a - 12, b - 8]], z, plate, { bevel: 5, bulge: 5, slope: [0, 0.05] });
  // torso, slim cuirass
  s.plate([[60, 58], [100, 58], [103, 74], [94, 94], [98, 108], [62, 108], [66, 94], [57, 74]], 4, plate, { bevel: 16, bulge: 15 });
  s.groove([[82, 62], [83, 100]], 4, 1.8);
  s.groove([[62, 80], [80, 90]], 3.4, 1.6);
  s.groove([[102, 80], [85, 90]], 3.4, 1.6);
  s.limb([[60, 98, 17, 5.4], [80, 103, 25, 6], [99, 98, 18, 5.4]], red);
  s.limb([[64, 102, 22, 6], [48, 112, 16, 6], [30, 108, 10, 5.4], [12, 116, 6, 4.4], [-6, 110, 4, 1.4]], red, { flat: 0.6 });
  s.limb([[62, 104, 20, 5], [50, 122, 16, 5], [36, 130, 12, 4.4], [24, 142, 10, 1.4]], red, { flat: 0.6 });
  // back arm: blade held low and behind
  s.limb([[60, 68, 6, 9], [42, 84, 8, 7.6], [30, 98, 14, 6.4]], dark);
  s.limb([[38, 88, 13, 7.6], [28, 101, 18, 6.2]], plate);
  blade(s, 24, 106, 20, -20, 160, 7, steel, trim);
  fist(s, 24, 106, 24, 1, dark, 2.2);
  // front arm: blade thrust up to the right
  s.limb([[100, 68, 12, 9], [118, 82, 18, 7.8], [134, 74, 24, 6.4]], dark);
  s.limb([[120, 82, 22, 8], [135, 73, 27, 6.4]], plate);
  blade(s, 140, 69, 28, 186, 4, 7.4, steel, trim);
  fist(s, 140, 69, 31, 1.02, dark, 0.9);
  // winged shoulders
  for (const d of [-1, 1]) {
    const x = 80 + d * 23;
    s.ball(x, 64, 16, 14.4, 10.4, 12, plate, 0, d * 0.3);
    s.ball(x + d * 4, 72, 12, 13.4, 8, 11, plate, 0, d * 0.5);
    spike2(s, x + d * 7, 58, 18, 5, x + d * 23, 41, plate);
    s.limb([[x - d * 12, 68, 25, 1.8], [x, 72, 28, 1.8], [x + d * 14, 71, 20, 1.8]], trim);
  }
  // neck, head and hair
  s.limb([[80, 60, 10, 6.6], [81, 56, 9, 6]], dark);
  s.ball(79, 28, 4, 17.6, 18.4, 15, hair, 1.8);
  head(s, 82, 34, 10, 1.1, skin);
  s.limb([[86, 14, 19, 6], [74, 17, 23, 6.4], [67, 30, 21, 5.6], [66, 46, 17, 4.6], [70, 58, 18, 1.2]], hair, { dir: 1.8 });
  s.limb([[82, 14, 22, 6], [92, 20, 23, 5.2], [97, 32, 17, 4], [97, 48, 15, 1.2]], hair, { dir: 1.3 });
  s.limb([[78, 14, 24, 5], [79, 22, 28, 3.6], [84, 29, 28, 1]], hair, { dir: 1.4 });
  s.limb([[70, 24, 25, 1.8], [84, 25, 30, 2], [96, 23, 23, 1.8]], plate);
  s.soften(1, 3);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow, contrast: 1.13 });
  // lift the shadow off the lower face
  for (let y = 34; y < 54; y++) for (let x = 70; x < 98; x++) {
    const c = p.get(x, y);
    if (c === null) continue;
    const [a, b] = [c >> 16, c & 255];
    if (a > 90 && a - b > 14) p.px(x, y, mix(c, x > 90 || y > 47 ? 0xd0a0a0 : 0xecd0c8, 0.72));
  }
  face(p, 82, 35, 1.16, { eye: 0xff4058, brow: 0xa8a8bc, glow, mood: 'grim', mouth: 0x904050, lash: true });
  const hot = 0xff3048;
  for (const q of [p, glow]) {
    q.poly([[84, 20], [88, 25], [84, 30], [80, 25]], hot);
    q.rect(83, 23, 1, 2, 0xffd0d8);
    q.ellipse(82, 77, 2.4, 3, hot);
    q.px(81, 76, 0xffffff);
    // red light running along both edges to the tips
    for (const [x0, y0, x1, y1, side] of [[24, 106, -20, 160, 1], [140, 69, 186, 4, 1]]) {
      const l = Math.hypot(x1 - x0, y1 - y0);
      const dx = (x1 - x0) / l;
      const dy = (y1 - y0) / l;
      for (let i = 16; i < l; i += 0.5) {
        const f = i / l;
        const w = 0.6 + f * f * 2.6 * (f > 0.86 ? (1 - f) / 0.14 : 1);
        for (let o = -w; o <= w; o += 0.5) {
          const x = Math.round(x0 + dx * i - dy * (o + side * 0));
          const y = Math.round(y0 + dy * i + dx * o);
          if (p.get(x, y) !== null) q.px(x, y, f > 0.8 && Math.abs(o) < 0.6 ? 0xffd0c8 : f > 0.45 ? hot : 0xa01c34);
        }
      }
    }
  }
  const R = rng(9);
  for (let i = 0; i < 26; i++) {
    const near = i % 2;
    const x = Math.round((near ? 178 : -12) + (R() - 0.5) * 44);
    const y = Math.round((near ? 18 : 150) + (R() - 0.5) * 44);
    if (p.get(x, y) !== null) continue;
    for (const q of [p, glow]) q.rect(x, y, R() < 0.3 ? 2 : 1, 2, R() < 0.3 ? 0xffb0a0 : hot);
  }
  return { canvas: p, glow };
}
function spike2(s: Sculpt, x: number, y: number, z: number, r: number, tx: number, ty: number, m: Mat) {
  s.limb([[x, y, z, r], [(x + tx) / 2 + (ty - y) * 0.08, (y + ty) / 2 + Math.abs(tx - x) * 0.12, z + 1, r * 0.62], [tx, ty, z, 0.6]], m);
}
/** A long straight sword from the hand (x,y) to its tip. */
function blade(s: Sculpt, x: number, y: number, z: number, tx: number, ty: number, w: number, steel: Mat, trim: Mat) {
  const l = Math.hypot(tx - x, ty - y);
  const c = (tx - x) / l;
  const d = (ty - y) / l;
  const at = (f: number, o: number): [number, number] => [x + c * f - d * o, y + d * f + c * o];
  s.plate([at(8, -w * 0.62), at(l * 0.8, -w * 0.5), [tx, ty], at(l * 0.86, w * 0.5), at(8, w * 0.62)], z, steel, { bevel: w * 0.55, bulge: w * 0.45 });
  const g = (f: number, o: number, dz: number, r: number): [number, number, number, number] => [...at(f, o), z + dz, r];
  s.limb([g(13, -12, 2, 1), g(9, -6, 4, 2.6), g(8, 0, 5, 3.2), g(9, 6, 4, 2.6), g(13, 12, 2, 1)], trim);
  s.limb([g(4, 0, 2, 2.6), g(-10, 0, 2, 2.4)], trim);
  s.ball(...at(-12, 0), z + 2, 3.6, 3.6, 3.4, trim);
}

export const HD5: Record<string, HdArt> = { adept, sable };
