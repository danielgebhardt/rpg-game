/** Chapter 2's monsters (the same bodies serve many later ones), sculpted like mon1.ts and facing right. */
import { darken, lighten, mix, rng, type RGB } from '../../core/engine/pixel';
import { batWing, boneMat, spike, type Drawn, type HdArt } from './mon1';
import { PadCanvas, Sculpt, eyeball, noise, ramp, toHsl, type Mat, type P2, type P4 } from './monsculpt';

const INK = 0x120a18;
const lum = (c: RGB) => toHsl(c)[2];

function wolf(t: RGB): Drawn {
  const s = new Sculpt(140, 100, [2, 4]);
  const fur: Mat = { ramp: ramp(t, 1.15), tex: 'fur', bump: 0.95 };
  const back: Mat = { ramp: ramp(darken(t, 0.3), 1.1), tex: 'fur' };
  const pale: Mat = { ramp: ramp(mix(lighten(t, 0.45), 0xe8e4dc, 0.4)), tex: 'fur', bump: 0.7 };
  const claw = boneMat(0xd8d0c0);
  const leg = (pts: P4[], m: Mat) => {
    s.limb(pts, m);
    const [x, y, z] = pts[pts.length - 1];
    s.limb([[x - 2, y, z, 4.4], [x + 5, y + 1, z + 2, 3.8]], m);
    for (const d of [2, 5, 8]) spike(s, x + d, y + 2, z + 4, 1.2, x + d + 3, y + 4, claw);
  };
  // far legs
  leg([[36, 60, -8, 9], [30, 71, -8, 6], [38, 80, -8, 4], [35, 89, -8, 3.6]], back);
  leg([[84, 60, -8, 8], [88, 74, -8, 5], [88, 89, -8, 3.8]], back);
  // tail
  s.limb([[24, 46, -3, 5], [12, 44, -3, 8], [2, 52, -4, 6.5], [-1, 62, -4, 1]], fur);
  // body: deep chest, tucked belly
  s.ball(38, 52, 0, 21, 17, 15, fur, 3);
  s.ball(60, 52, 0, 26, 15.5, 14, fur, 3);
  s.ball(83, 51, 3, 21, 20, 16, fur, 2.6);
  s.ball(84, 62, 6, 15, 11, 10, pale, 1.7);
  // mane, bristling
  s.limb([[28, 40, -4, 6], [48, 40, -3, 6], [66, 38, 1, 7], [80, 31, 4, 9], [90, 26, 4, 8]], back, { dir: 2.8 });
  s.ball(91, 40, 7, 16, 17, 15, fur, 2.2);
  s.ball(98, 50, 12, 10, 12, 10, pale, 1.8);
  const R = rng(3);
  for (let i = 0; i < 14; i++) {
    const f = i / 13;
    const x = 30 + f * 56;
    const y = 38 - f * 15;
    spike(s, x, y, 2, 3.4, x - 8 - R() * 5, y - 6 - R() * 4, back, -0.1);
  }
  // near legs
  leg([[40, 58, 10, 13], [30, 71, 13, 7.4], [41, 80, 13, 4.6], [38, 90, 13, 4]], fur);
  leg([[84, 60, 12, 10], [80, 74, 14, 6], [84, 90, 14, 4.2]], fur);
  // head low and forward
  s.ball(105, 34, 14, 14, 12.5, 12, fur, 3);
  s.limb([[108, 36, 18, 8.4], [120, 41, 20, 6], [129, 43, 20, 4.2]], fur);
  s.limb([[106, 44, 15, 6], [117, 50, 16, 4], [125, 53, 16, 2.6]], pale);
  s.ball(98, 41, 17, 8, 8, 7, pale, 2.4);
  s.plate([[94, 30], [88, 10], [99, 16], [106, 28]], 20, back, { bevel: 4, bulge: 4, dir: -1.8 });
  s.plate([[104, 25], [104, 7], [112, 16], [114, 28]], 14, fur, { bevel: 4, bulge: 4, dir: -1.6 });
  s.soften(1, 3.4);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow });
  // jaws
  p.poly([[110, 46], [128, 47], [126, 51], [116, 49]], 0x2a0c14);
  p.line(113, 49, 124, 52, 0xb84858);
  for (const [x, l] of [[112, 2], [116, 2], [120, 3], [125, 5]]) for (let k = 0; k < l; k++) p.rect(x, 46 + k, k > 2 ? 1 : 2, 1, 0xfff6e4);
  for (const x of [114, 119, 123]) p.rect(x, 50, 1, 2, 0xe8dcc4);
  p.ellipse(131, 41, 2.8, 2.4, 0x1c141c);
  p.px(130, 40, 0xa0a0b0);
  p.line(107, 28, 117, 33, darken(t, 0.7), 2);
  p.ellipse(112, 34, 4.4, 2.8, 0x1a1018);
  eyeball(p, 112.5, 34, 3.2, 0xffd040, { glow, ry: 2.4, look: [0.3, 0] });
  return { canvas: p, glow };
}

/** A moth's wing: two broad lobes with bands, an eyespot and scalloped hem. */
function mothWing(s: Sculpt, side: 1 | -1, k: number, x: number, y: number, m: Mat, m2: Mat) {
  const X = (v: number) => x + side * v * k;
  const Y = (v: number) => y + v * k;
  s.plate([[X(0), Y(2)], [X(10), Y(-4)], [X(30), Y(4)], [X(33), Y(16)], [X(26), Y(26)], [X(19), Y(24)], [X(15), Y(31)], [X(7), Y(24)], [X(2), Y(14)]], -8, m2, { bevel: 14 * k, bulge: 5, dir: side > 0 ? 0.8 : 2.3 });
  s.plate([[X(0), Y(3)], [X(4), Y(-10)], [X(16), Y(-24)], [X(32), Y(-32)], [X(46), Y(-29)], [X(44), Y(-20)], [X(47), Y(-12)], [X(41), Y(-6)], [X(41), Y(2)], [X(33), Y(5)], [X(27), Y(9)], [X(14), Y(9)]], -4, m, { bevel: 16 * k, bulge: 6, dir: side > 0 ? -0.5 : 3.6 });
  for (const [a, b, c] of [[43, -28, 0.6], [44, -12, 0.7], [38, 2, 0.7], [27, 7, 0.6]]) s.limb([[X(1), Y(0), 1, 1.5], [X(a * 0.55), Y(b * 0.62), 2.6, 1], [X(a), Y(b), 0, c]], m2);
}

function pixie(t: RGB): Drawn {
  const s = new Sculpt(104, 98, [0, 0]);
  const wingM: Mat = { ramp: ramp(t, 1), tex: 'feather', size: 5, bump: 0.45 };
  const wing2: Mat = { ramp: ramp(mix(darken(t, 0.12), 0x7060c0, 0.2), 1), tex: 'feather', size: 5, bump: 0.45 };
  const fluff: Mat = { ramp: ramp(mix(lighten(t, 0.5), 0xfff4e4, 0.5)), tex: 'fur', bump: 0.6 };
  const skin: Mat = { ramp: ramp(0xf6d4b4, 0.8), tex: 'smooth', shade: 0.25 };
  const dress: Mat = { ramp: ramp(mix(darken(t, 0.35), 0x504090, 0.35), 1.1), tex: 'feather', size: 4 };
  const hair: Mat = { ramp: ramp(mix(lighten(t, 0.2), 0xf8f0ff, 0.3), 1.1), tex: 'fur', bump: 0.8 };
  const dark: Mat = { ramp: ramp(0x4a3848), tex: 'smooth' };
  mothWing(s, -1, 1.02, 48, 44, wingM, wing2);
  mothWing(s, 1, 1.02, 56, 44, wingM, wing2);
  // legs trailing, body
  s.limb([[49, 66, 2, 3], [46, 78, 2, 2.2], [43, 88, 1, 1.4]], skin);
  s.limb([[54, 66, 4, 3.2], [55, 79, 4, 2.4], [52, 91, 3, 1.4]], skin);
  s.plate([[46, 47], [58, 47], [61, 57], [66, 70], [59, 73], [54, 70], [49, 75], [44, 70], [37, 71], [43, 58]], 4, dress, { bevel: 8, bulge: 7 });
  s.ball(52, 45, 6, 9, 6.4, 7, fluff, 1.6);
  s.limb([[44, 47, 7, 2.6], [36, 54, 10, 2.1], [34, 61, 14, 1.9]], skin);
  s.limb([[60, 47, 8, 2.6], [69, 52, 13, 2.1], [77, 47, 16, 1.9]], skin);
  // head
  s.ball(52, 31, 8, 13, 12.5, 11, hair, 1.9);
  s.ball(54, 34, 13, 9.5, 9, 8, skin);
  s.limb([[43, 29, 20, 4], [51, 23, 22, 5], [62, 27, 20, 4]], hair);
  s.limb([[42, 30, 16, 4], [40, 41, 14, 3], [42, 50, 12, 1]], hair);
  s.limb([[64, 30, 14, 3.4], [66, 40, 12, 2.6], [64, 48, 11, 1]], hair);
  // feathered feelers
  for (const d of [-1, 1]) {
    s.limb([[52 + d * 4, 22, 14, 1.4], [52 + d * 8, 11, 14, 1.2], [52 + d * 16, 5, 13, 0.8]], dark);
    for (let k = 0; k < 6; k++) s.limb([[52 + d * (6 + k * 1.8), 15 - k * 1.8, 13, 0.7], [52 + d * (10 + k * 1.8), 16 - k * 1.8, 13, 0.5]], dark);
  }
  s.soften(1, 3);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow });
  // eyespots and a dark hem on the wings
  const r = ramp(t);
  for (const [cx, cy, q] of [[16, 28, 5.6], [88, 28, 5.6], [26, 60, 4.2], [78, 60, 4.2]] as const)
    p.ellipse(cx, cy, q, q * 0.86, (nx, ny) => {
      const d = Math.hypot(nx, ny);
      return d > 0.8 ? r[1] : d > 0.56 ? 0xfff0b0 : d > 0.28 ? mix(r[1], 0x302060, 0.5) : 0xffffff;
    });
  for (const x of [50, 58]) {
    p.ellipse(x, 35, 2.6, 3.2, 0x2a1030);
    p.px(x - 1, 33, 0xffffff);
    p.px(x, 37, mix(t, 0xffffff, 0.3));
  }
  p.line(47, 30, 51, 31, r[1]);
  p.line(57, 31, 61, 30, r[1]);
  p.line(53, 40, 56, 40, 0x8a3848);
  p.ellipse(47.5, 38.5, 1.6, 0.9, 0xf09a90);
  p.ellipse(61, 38.5, 1.4, 0.9, 0xf09a90);
  // a pinch of dust in her hand
  const dust = mix(t, 0xffffff, 0.55);
  for (const [x, y, q] of [[79, 43, 2.4], [84, 39, 1], [88, 44, 1], [82, 34, 0.7], [92, 38, 0.7]]) {
    p.ellipse(x, y, q, q, dust);
    glow.ellipse(x, y, q, q, dust);
  }
  return { canvas: p, glow };
}

function skeleton(t: RGB): Drawn {
  const s = new Sculpt(110, 130, [2, 2]);
  const pale = lum(t) > 0.7;
  const bone: Mat = { ramp: ramp(pale ? 0xdcd2b4 : mix(0xd0c8b0, t, 0.45), 1.25), tex: 'bone', bump: 1.2 };
  const cloth: Mat = { ramp: ramp(pale ? 0x7a3038 : mix(darken(t, 0.45), 0x5a3050, 0.4), 1.1), tex: 'cloth', size: 6, bump: 1.3 };
  const iron: Mat = { ramp: ramp(pale ? 0x8a8078 : mix(t, 0x80808c, 0.4), 1.25), tex: 'metal', bump: 1.6 };
  const steel: Mat = { ramp: ramp(0xa8b0c0, 1.25), tex: 'metal' };
  const wood: Mat = { ramp: ramp(0x6a4428, 1.1), tex: 'wood' };
  const joint = (x: number, y: number, z: number, r: number) => s.ball(x, y, z, r, r * 0.9, r, bone);
  const long = (a: P4, b: P4) => {
    s.limb([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.min(a[3], b[3]) * 0.68], b], bone, { straight: true });
    joint(a[0], a[1], a[2], a[3] * 1.12);
    joint(b[0], b[1], b[2], b[3] * 1.12);
  };
  // legs
  long([42, 76, 0, 4.2], [36, 97, 2, 3.6]);
  long([36, 97, 2, 3.8], [38, 118, 0, 3]);
  long([57, 76, 2, 4.2], [64, 96, 6, 3.8]);
  long([64, 96, 6, 4], [61, 118, 3, 3]);
  for (const x of [38, 61]) for (const k of [0, 1, 2]) s.limb([[x, 120, 4 + k, 2.4], [x + 5 + k * 2.6, 123.5 - (k & 1), 5 + k, 1.6]], bone);
  // pelvis, spine
  s.ball(49, 73, 1, 13, 6, 7, bone);
  s.ball(49, 77, 5, 4, 3, 2, { ramp: ramp(0x2a1a28), tex: 'smooth' });
  for (let k = 0; k < 8; k++) s.ball(49 + Math.sin(k * 0.5) * 1.4, 70 - k * 4.4, -2, 3.6, 2.6, 5, bone);
  // ribs
  for (const d of [-1, 1]) for (let k = 0; k < 5; k++) {
    const y = 41 + k * 4.8;
    const w = 13.5 - Math.abs(k - 1.4) * 1.5;
    s.limb([[50, y - 2, 0, 1.7], [50 + d * w, y, 3, 1.8], [50 + d * w * 0.86, y + 4, 9, 1.7], [50 + d * 3, y + 5.4, 12, 1.5]], bone);
  }
  s.limb([[50, 42, 12, 2.4], [50, 63, 13, 1.7]], bone, { straight: true });
  s.limb([[33, 38, 6, 2.4], [49, 40, 10, 2], [66, 38, 8, 2.4]], bone);
  // tattered sash and pauldron
  s.plate([[35, 70], [64, 70], [66, 80], [62, 96], [57, 88], [53, 101], [46, 90], [41, 97], [38, 84]], 9, cloth, { bevel: 5, bulge: 3 });
  s.limb([[34, 71, 12, 2.8], [49, 74, 14, 3], [65, 71, 13, 2.8]], wood);
  s.ball(31, 38, 8, 10, 8, 9, iron);
  s.limb([[22, 41, 10, 1.8], [31, 45, 17, 1.8], [40, 42, 13, 1.8]], iron);
  // shield arm, round broken buckler
  long([30, 42, 5, 3.6], [22, 58, 9, 3]);
  long([22, 58, 9, 3], [23, 73, 16, 2.6]);
  s.ball(20, 72, 15, 15, 16, 6, wood);
  s.limb(Array.from({ length: 13 }, (_, i) => [20 + Math.cos(i * 0.5) * 14, 72 + Math.sin(i * 0.5) * 15, 18, 2.2] as P4), iron);
  s.ball(20, 72, 21, 5, 5, 5, iron);
  // sword arm
  long([68, 42, 7, 3.6], [80, 54, 12, 3]);
  long([80, 54, 12, 3], [86, 68, 18, 2.6]);
  s.plate([[84, 58], [90, 58], [100, 18], [99, 9], [93, 15]], 15, steel, { bevel: 3, bulge: 2.4, slope: [0.35, 0] });
  s.limb([[79, 60, 19, 2.2], [87, 61, 20, 2.4], [96, 62, 19, 2.2]], iron);
  s.limb([[87, 62, 18, 2.2], [84, 77, 18, 2.2]], wood);
  s.ball(84, 79, 18, 3, 3, 3, iron);
  for (let k = 0; k < 4; k++) s.limb([[83, 66 + k * 2.7, 21, 1.6], [90, 66 + k * 2.7, 21, 1.4]], bone);
  // skull
  s.limb([[50, 37, 4, 3], [51, 32, 6, 3]], bone);
  s.ball(50, 17, 8, 14.5, 14, 13, bone);
  s.ball(55, 27, 12, 9.5, 7, 8, bone);
  s.limb([[43, 27, 10, 2.6], [48, 34, 14, 3], [58, 35.5, 15, 3], [63, 29, 13, 2.4]], bone);
  s.ball(43, 24, 14, 4.4, 3, 4, bone);
  s.ball(64, 23.5, 14, 4, 3, 4, bone);
  s.soften(1, 3);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow });
  // sockets with a coal in each, nose, teeth
  const coal = pale ? 0xff4a30 : toHsl(t)[0] > 90 && toHsl(t)[0] < 200 ? 0x7affd0 : 0xb070ff;
  for (const x of [49, 60]) {
    p.ellipse(x, 21, 4.4, 4.2, INK);
    for (const q of [p, glow]) {
      q.ellipse(x + 0.6, 21.5, 1.9, 1.8, coal);
      q.px(x, 21, 0xfff0d0);
    }
  }
  p.poly([[54, 26], [57, 26], [58, 30], [55, 29], [53, 30]], INK);
  for (let k = 0; k < 6; k++) {
    p.rect(48 + k * 2.5, 31, 2, 3, bone.ramp[6]);
    p.rect(48 + k * 2.5, 34, 2, 2, bone.ramp[5]);
  }
  p.line(47, 33.5, 62, 33.5, INK);
  // crack in the crown, notches in the blade
  for (const [a, b, c, d] of [[45, 4, 47, 9], [47, 9, 44, 12], [47, 9, 50, 13]]) p.line(a, b, c, d, darken(bone.ramp[1], 0.3));
  for (const [x, y] of [[96, 34], [91, 46]]) p.px(x, y, INK), p.px(x + 1, y, INK);
  return { canvas: p, glow };
}

/** A flame-shaped tongue of light, brighter toward its heart. */
function wisp(t: RGB): Drawn {
  const p = new PadCanvas(92, 112);
  const glow = new PadCanvas(92, 112);
  const r = ramp(t, 1.1);
  const at = (x: number, y: number) => {
    // two layers of licking flame around a round heart at (46, 72)
    const v = (y - 72) / 62;
    const sway = Math.sin(y * 0.09 + 0.6) * 7 * Math.min(0, v) * -1.4;
    const wide = y < 72 ? 27 * Math.pow(Math.max(0, 1 + v * 1.08), 0.8) : 27 * Math.sqrt(Math.max(0, 1 - ((y - 72) / 29) ** 2));
    const lick = (noise(x * 0.13, y * 0.075) - 0.5) * 13 * Math.max(0.15, -v + 0.25);
    return (Math.abs(x - 46 - sway) + lick) / Math.max(1, wide);
  };
  for (let y = 4; y < 104; y++)
    for (let x = 2; x < 90; x++) {
      const d = at(x, y);
      const core = Math.hypot((x - 47) / 17, (y - 72) / 18);
      if (d > 1) continue;
      const n = (noise(x * 0.11, y * 0.06 + 9) - 0.5) * 0.5 + (((x + y * 2) & 3) / 4 - 0.4) * 0.12;
      const k = Math.max(0, Math.min(6, Math.round((1 - d) * 4.2 + 1.6 + n * 3 + (core < 1 ? (1 - core) * 3 : 0))));
      const c = d > 0.92 ? r[2] : r[k];
      p.px(x, y, c);
      if (k > 2) glow.px(x, y, c);
    }
  // sparks thrown off
  for (const [x, y, q] of [[20, 34, 1.6], [70, 28, 2], [76, 46, 1.3], [14, 54, 1.2], [58, 8, 1.4], [30, 14, 1.2], [82, 66, 1.2], [10, 76, 1]]) for (const c of [p, glow]) c.ellipse(x, y, q, q * 1.4, r[5]);
  // the skull inside
  const s = new Sculpt(92, 112);
  const bone: Mat = { ramp: ramp(mix(0xf4f4ec, t, 0.16), 0.9), tex: 'bone', bump: 0.6 };
  s.ball(47, 68, 0, 15, 14, 12, bone);
  s.ball(50, 79, 4, 9.5, 7, 8, bone);
  s.soften(3, 5);
  const k = s.render({ ink: 0 });
  p.blit(k, 0, 0);
  for (const [x, q] of [[43, 4.4], [56, 4]] as const) {
    p.ellipse(x, 70, q, 4.8, 0x141430);
    for (const c of [p, glow]) {
      c.ellipse(x + 1, 71, 1.7, 2, r[5]);
      c.px(x + 1, 70, 0xffffff);
    }
  }
  p.poly([[49, 76], [52, 76], [53, 79], [50, 78.4], [48, 79]], 0x1c1c3a);
  for (let q = 0; q < 5; q++) p.rect(44 + q * 2.6, 82, 1, 3, 0x3a3a5a);
  p.outline(darken(r[1], 0.25));
  return { canvas: p, glow };
}

/** One great bird wing raised beside the body: three ranks of feathers from wrist to elbow. */
function birdWing(s: Sculpt, sx: number, sy: number, side: 1 | -1, k: number, m: Mat, m2: Mat, tip: Mat, z = -10) {
  const X = (v: number) => sx + side * v * k;
  const Y = (v: number) => sy + v * k;
  const quill = (ax: number, ay: number, bx: number, by: number, r: number, zz: number, mm: Mat) => {
    const nx = -(by - ay);
    const ny = bx - ax;
    const L = Math.hypot(nx, ny) || 1;
    const u = (nx / L) * r;
    const v = (ny / L) * r;
    const pts: P2[] = [[X(ax - u * 0.6), Y(ay - v * 0.6)], [X(ax + (bx - ax) * 0.75 - u), Y(ay + (by - ay) * 0.75 - v)], [X(bx), Y(by)], [X(ax + (bx - ax) * 0.75 + u), Y(ay + (by - ay) * 0.75 + v)], [X(ax + u * 0.6), Y(ay + v * 0.6)]];
    s.plate(pts, zz, mm, { bevel: r * k * 0.8, bulge: 2.6, dir: Math.atan2(by - ay, (bx - ax) * side) });
  };
  // primaries fan from the wrist, secondaries hang from the forearm
  const prim: P2[] = [[62, -40], [65, -30], [64, -20], [60, -9], [54, 1], [47, 9]];
  prim.forEach(([x, y], i) => quill(36 - i * 1.2, -27 + i * 2, x, y, 4.6, z + 5 - i * 0.9, tip));
  const sec: P2[] = [[40, 14], [33, 18], [26, 20], [18, 20], [10, 18]];
  sec.forEach(([x, y], i) => quill(29 - i * 5, -19 + i * 3, x, y, 4.8, z + 1 - i * 0.7, m2));
  s.plate([[X(-2), Y(-8)], [X(12), Y(-18)], [X(30), Y(-31)], [X(42), Y(-33)], [X(47), Y(-24)], [X(40), Y(-10)], [X(28), Y(2)], [X(12), Y(9)], [X(-2), Y(8)]], z + 6, m, { bevel: 9 * k, bulge: 6, dir: side > 0 ? 0.6 : 2.5 });
  s.limb([[X(-2), Y(-2), z + 9, 6 * k], [X(14), Y(-17), z + 10, 5 * k], [X(32), Y(-31), z + 10, 4 * k], [X(43), Y(-33), z + 9, 2.4 * k]], m);
}

function talon(s: Sculpt, x: number, y: number, z: number, k: number, leg: Mat, nail: Mat) {
  for (const [dx, dy] of [[-7, 1], [0, 3], [8, 1.5], [13, -2]]) {
    s.limb([[x, y, z, 2.6 * k], [x + dx * 0.6 * k, y - 1 * k, z + 3, 2.2 * k], [x + dx * k, y + dy * k, z + 3, 1.7 * k]], leg);
    spike(s, x + dx * k, y + dy * k, z + 4, 1.7 * k, x + dx * 1.42 * k, y + (dy + 3) * k, nail);
  }
}

function harpy(t: RGB): Drawn {
  const s = new Sculpt(138, 124, [2, 4]);
  const plume: Mat = { ramp: ramp(t, 1.15), tex: 'feather', size: 5 };
  const dark: Mat = { ramp: ramp(darken(t, 0.35), 1.1), tex: 'feather', size: 6 };
  const tip: Mat = { ramp: ramp(mix(darken(t, 0.5), 0x5a2838, 0.4), 1.15), tex: 'feather', size: 7, bump: 0.8 };
  const down: Mat = { ramp: ramp(mix(lighten(t, 0.45), 0xf0d8b8, 0.5)), tex: 'feather', size: 4 };
  const skin: Mat = { ramp: ramp(0xe8bc9a, 0.85), tex: 'smooth', shade: 0.3 };
  const hair: Mat = { ramp: ramp(mix(0x8a2848, t, 0.15), 1.2), tex: 'fur' };
  const leg: Mat = { ramp: ramp(0xd8a840, 1.15), tex: 'scale', size: 3 };
  const nail: Mat = { ramp: ramp(0x4a3c40), tex: 'smooth', gloss: 0.6 };
  birdWing(s, 58, 54, -1, 0.94, plume, dark, tip);
  birdWing(s, 76, 54, 1, 0.94, plume, dark, tip);
  // tail fan
  for (const d of [-2, -1, 0, 1, 2]) s.plate([[64 + d * 2, 78], [60 + d * 8, 102 - Math.abs(d) * 3], [66 + d * 8, 106 - Math.abs(d) * 3], [70 + d * 3, 78]], -8 - Math.abs(d), tip, { bevel: 3, bulge: 2 });
  // legs reaching
  s.limb([[60, 82, 4, 8], [56, 93, 8, 5]], down);
  s.limb([[74, 82, 6, 8], [79, 92, 10, 5]], down);
  s.limb([[56, 94, 8, 2.8], [56, 109, 9, 2.6]], leg);
  s.limb([[79, 92, 10, 2.8], [82, 106, 12, 2.6]], leg);
  talon(s, 56, 111, 10, 0.95, leg, nail);
  talon(s, 82, 108, 13, 0.95, leg, nail);
  // body: a corset of plumage
  s.ball(67, 74, 2, 14, 15, 12, plume, 1.57);
  s.ball(67, 58, 3, 13, 13, 12, plume, 1.57);
  s.ball(69, 55, 9, 10.5, 9, 9, down, 1.57);
  s.ball(68, 45, 8, 7, 5, 6, skin);
  // hair behind, head
  s.limb([[58, 30, 2, 8], [48, 38, 0, 7], [40, 50, -1, 4], [36, 60, -2, 1]], hair);
  s.limb([[62, 24, 0, 9], [50, 24, -2, 6], [40, 31, -3, 3], [34, 30, -3, 1]], hair);
  s.ball(68, 31, 9, 12, 12.5, 11, skin);
  s.ball(64, 25, 9, 13.5, 11.5, 12, hair, 2.6);
  s.limb([[58, 27, 20, 3.6], [66, 21, 22, 4], [78, 25, 18, 3]], hair);
  s.limb([[58, 30, 18, 3.4], [58, 42, 15, 2.4], [62, 50, 14, 1]], hair);
  spike(s, 62, 15, 14, 3, 52, 2, plume, 0.2);
  spike(s, 70, 14, 14, 3, 68, 0, plume, 0.1);
  s.soften(1, 3);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow });
  for (const [x, w] of [[66, 3], [75, 2.6]]) {
    p.ellipse(x, 32, w, 2.2, 0x2a0c18);
    for (const q of [p, glow]) q.ellipse(x + 0.7, 32.2, 1.4, 1.5, 0xffd23a);
    p.px(x + 1, 32, INK);
  }
  p.line(62, 28, 68, 30, hair.ramp[1], 2);
  p.line(74, 30, 79, 28, hair.ramp[1], 2);
  p.poly([[67, 38], [77, 37], [74, 42], [69, 42]], 0x4a0c1c);
  p.rect(69, 38, 1, 2, 0xfff4e8);
  p.rect(74, 38, 1, 2, 0xfff4e8);
  return { canvas: p, glow };
}

function knight(t: RGB): Drawn {
  const s = new Sculpt(128, 146, [2, 6]);
  const plate: Mat = { ramp: ramp(t, 1.35), tex: 'metal', bump: 1.7, gloss: 0.55 };
  const deep: Mat = { ramp: ramp(darken(t, 0.4), 1.2), tex: 'metal', bump: 1.4, gloss: 0.3 };
  const trim: Mat = { ramp: ramp(mix(t, 0xd8b050, 0.65), 1.25), tex: 'metal', gloss: 0.6 };
  const mail: Mat = { ramp: ramp(mix(darken(t, 0.45), 0x484858, 0.5), 1.1), tex: 'scale', size: 3 };
  const cloth: Mat = { ramp: ramp(0x9a2a34, 1.15), tex: 'cloth', size: 8, bump: 1.2 };
  const steel: Mat = { ramp: ramp(0xb0b8c8, 1.25), tex: 'metal' };
  const wood: Mat = { ramp: ramp(0x5a3824), tex: 'wood' };
  // cloak behind
  s.plate([[38, 38], [82, 38], [92, 80], [96, 118], [86, 112], [78, 122], [66, 114], [52, 124], [42, 114], [30, 121], [28, 84]], -16, cloth, { bevel: 10, bulge: 6 });
  // legs: cuisse, knee, greave, sabaton
  for (const [x, d, z] of [[46, -1, 0], [73, 1, 5]] as const) {
    s.limb([[x, 82, z, 9.5], [x + d * 3, 98, z + 2, 8]], plate);
    s.limb([[x + d * 3, 104, z + 2, 7.4], [x + d * 4, 124, z + 1, 6.4]], plate);
    s.ball(x + d * 3, 102, z + 7, 7, 6.4, 6, trim);
    s.limb([[x + d * 3, 129, z + 4, 6], [x + d * 3 + 11, 132, z + 8, 4.6]], deep);
    s.limb([[x + d * 3, 125, z + 4, 6.8], [x + d * 3 + 3, 128, z + 6, 6.4]], plate);
  }
  // mail skirt and tassets
  s.plate([[38, 76], [81, 76], [84, 96], [60, 101], [35, 96]], 5, mail, { bevel: 8, bulge: 6 });
  s.plate([[36, 77], [53, 79], [52, 96], [38, 93]], 13, plate, { bevel: 5, bulge: 4 });
  s.plate([[66, 79], [83, 77], [82, 93], [67, 96]], 14, plate, { bevel: 5, bulge: 4 });
  s.plate([[53, 78], [66, 78], [68, 104], [60, 112], [52, 104]], 12, cloth, { bevel: 4, bulge: 3 });
  // cuirass
  s.ball(59, 57, 0, 23, 24, 18, plate);
  s.plate([[40, 42], [78, 42], [82, 58], [74, 74], [60, 79], [45, 74], [37, 58]], 10, plate, { bevel: 14, bulge: 11 });
  s.groove([[60, 44], [60, 76]], 3.4, 2.4);
  s.groove([[42, 63], [60, 68], [78, 63]], 4, 1.6);
  s.limb([[38, 77, 15, 3], [59, 80, 21, 3.2], [81, 77, 16, 3]], trim);
  s.ball(60, 80, 22, 5, 4.4, 4, trim);
  // shield arm and kite shield
  s.limb([[32, 48, 4, 8], [23, 62, 8, 6.6], [27, 76, 14, 6]], mail);
  s.plate([[4, 54], [22, 48], [41, 54], [40, 78], [33, 95], [22, 107], [11, 95], [5, 78]], 18, deep, { bevel: 12, bulge: 8 });
  s.limb([[4, 55, 21, 2.6], [22, 49, 24, 2.6], [41, 55, 21, 2.6], [40, 78, 21, 2.6], [33, 95, 21, 2.6], [22, 106, 20, 2.6], [11, 95, 21, 2.6], [5, 78, 21, 2.6], [4, 55, 21, 2.6]], trim, { straight: true });
  s.plate([[19, 58], [26, 58], [26, 68], [34, 68], [34, 75], [26, 75], [25, 94], [22, 98], [19, 94], [19, 75], [11, 75], [11, 68], [19, 68]], 25, trim, { bevel: 2, bulge: 2 });
  // sword arm
  s.limb([[88, 50, 6, 7.4], [97, 62, 12, 6.4]], mail);
  s.limb([[96, 62, 14, 7], [98, 77, 20, 6]], plate);
  s.plate([[95, 70], [104, 70], [113, 16], [111, 4], [104, 13]], 18, steel, { bevel: 3.6, bulge: 3, slope: [0.3, 0] });
  s.groove([[100, 66], [108, 14]], 2, 1.4);
  s.limb([[88, 71, 22, 2.8], [99, 73, 24, 3], [112, 75, 22, 2.8]], trim);
  s.limb([[99, 74, 21, 2.8], [97, 92, 21, 2.6]], wood);
  s.ball(97, 94, 21, 3.8, 3.8, 3.6, trim);
  for (let k = 0; k < 4; k++) s.limb([[93, 78 + k * 3.4, 24, 2.4], [102, 79 + k * 3.4, 25, 2.2]], deep);
  // pauldrons, layered
  for (const [x, d, z] of [[34, -1, 8], [86, 1, 12]] as const) {
    s.ball(x + d * 1, 51, z - 3, 12, 8, 11, plate);
    s.ball(x, 45, z, 13.5, 10, 12, plate);
    s.limb([[x - 11, 48, z + 6, 1.7], [x, 52, z + 12, 1.7], [x + 11, 48, z + 6, 1.7]], trim);
  }
  // great helm with a plume
  s.limb([[58, 9, 2, 5], [50, 1, 2, 5.4], [40, 4, 1, 5], [32, 14, 0, 3.4], [29, 24, 0, 1]], { ramp: ramp(0xb82c38, 1.2), tex: 'feather', size: 4 });
  s.ball(60, 36, 4, 14, 8, 12, deep);
  s.ball(60, 22, 8, 16, 17, 15, plate);
  s.plate([[46, 21], [60, 18], [75, 21], [75, 33], [66, 42], [56, 42], [46, 34]], 17, plate, { bevel: 8, bulge: 7 });
  s.limb([[60, 6, 18, 2], [61, 14, 25, 2], [61, 40, 26, 1.8]], trim, { straight: true });
  s.limb([[45, 21, 18, 2], [60, 18, 26, 2], [76, 21, 18, 2]], trim, { straight: true });
  s.soften(1, 2.4);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow });
  // burning slits, breaths
  const hot = toHsl(t)[1] < 0.2 || toHsl(t)[0] > 200 ? 0x9ac0ff : 0xff6a30;
  for (const [a, b] of [[49, 57], [65, 74]]) {
    p.rect(a, 25, b - a, 4, INK);
    for (const q of [p, glow]) {
      q.rect(a + 2, 26, b - a - 3, 2, hot);
      q.px((a + b) / 2, 26, 0xfff4d8);
    }
  }
  for (const x of [52, 55, 66, 69]) for (const y of [33, 36]) p.rect(x, y, 1, 2, INK);
  for (const x of [38, 80]) p.px(x, 60, trim.ramp[6]);
  // rust and scars
  const R = rng(5);
  for (let i = 0; i < 9; i++) {
    const x = 42 + R() * 34;
    const y = 46 + R() * 26;
    p.line(x, y, x + 3 + R() * 5, y - 2 - R() * 3, plate.ramp[6]);
    p.line(x, y + 1, x + 3 + R() * 4, y - 1 - R() * 3, plate.ramp[1]);
  }
  return { canvas: p, glow };
}

/** Stormwing: a storm griffin rearing with both wings up, sparks running along the pinions. */
function griffin(t: RGB): Drawn {
  const s = new Sculpt(262, 212, [4, 6]);
  const plume: Mat = { ramp: ramp(t, 1.15), tex: 'feather', size: 7 };
  const mid: Mat = { ramp: ramp(darken(t, 0.25), 1.15), tex: 'feather', size: 8 };
  const tip: Mat = { ramp: ramp(mix(darken(t, 0.45), 0x2a2a6a, 0.35), 1.2), tex: 'feather', size: 9, bump: 0.8 };
  const white: Mat = { ramp: ramp(mix(0xe8ecf4, t, 0.12), 1.1), tex: 'feather', size: 6 };
  const coat: Mat = { ramp: ramp(mix(darken(t, 0.1), 0x8088a8, 0.35), 1.1), tex: 'fur', bump: 0.8 };
  const beak: Mat = { ramp: ramp(0xe8a830, 1.15), tex: 'smooth', gloss: 0.8 };
  const leg: Mat = { ramp: ramp(0xd8a038, 1.15), tex: 'scale', size: 4 };
  const nail: Mat = { ramp: ramp(0x3a3444), tex: 'smooth', gloss: 0.7 };
  birdWing(s, 98, 86, -1, 1.5, plume, mid, tip, -22);
  birdWing(s, 146, 84, 1, 1.5, plume, mid, tip, -26);
  // lion quarters behind
  s.limb([[74, 158, -18, 8], [48, 166, -20, 5], [30, 150, -20, 4], [26, 130, -20, 3.4]], coat);
  s.ball(24, 124, -18, 8, 11, 8, plume, -1.4);
  s.ball(92, 150, -8, 36, 34, 26, coat, 2.2);
  s.limb([[82, 164, 8, 20], [72, 180, 14, 11], [84, 192, 14, 7], [80, 200, 16, 7]], coat);
  for (const d of [-6, 1, 8]) s.limb([[80, 200, 18, 5], [84 + d, 203, 21, 4]], coat), spike(s, 86 + d, 204, 23, 1.8, 92 + d, 205, nail);
  // great breast
  s.ball(122, 122, 2, 40, 44, 32, plume, 1.6);
  s.ball(132, 124, 12, 28, 38, 26, white, 1.57);
  // eagle forelegs, one raised
  s.limb([[108, 146, 20, 15], [106, 166, 26, 10]], plume);
  s.limb([[106, 168, 26, 5.6], [108, 194, 28, 5]], leg);
  talon(s, 108, 197, 30, 1.6, leg, nail);
  s.limb([[152, 140, 20, 15], [170, 150, 28, 10]], plume);
  s.limb([[170, 151, 30, 5.6], [186, 168, 36, 5]], leg);
  talon(s, 188, 170, 38, 1.7, leg, nail);
  // neck ruff and head
  s.limb([[126, 98, 8, 30], [134, 70, 14, 23], [142, 50, 18, 18]], white, { dir: 1.7 });
  s.ball(146, 46, 22, 21, 19, 18, white, 2.9);
  s.limb([[128, 40, 22, 7], [118, 26, 18, 6], [110, 10, 14, 1.5]], plume);
  s.limb([[140, 32, 26, 6], [136, 17, 24, 5], [132, 2, 22, 1.4]], plume);
  s.limb([[122, 52, 24, 7], [110, 44, 20, 5], [98, 38, 18, 1.4]], plume);
  // hooked beak, open
  s.limb([[158, 45, 30, 10], [172, 46, 34, 8], [182, 53, 34, 5], [184, 64, 33, 1.2]], beak);
  s.limb([[156, 58, 26, 6], [168, 64, 28, 4.4], [175, 67, 28, 1.4]], beak);
  s.limb([[142, 35, 36, 5], [154, 36, 40, 5.4], [166, 41, 40, 3.4]], plume);
  s.soften(1, 3.4);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow, contrast: 1.14 });
  // mouth, tongue, eye
  p.poly([[158, 55], [178, 57], [172, 62], [160, 60]], 0x3a0c1c);
  p.line(161, 59, 171, 60, 0xd05868, 2);
  p.ellipse(153, 45, 6.6, 4.6, 0x18101c);
  eyeball(p, 153.5, 45, 5, 0x70f0ff, { glow, ry: 3.6, look: [0.25, 0.1] });
  p.ellipse(170, 45, 1.6, 1, 0x6a3a10);
  // lightning
  const bolt = (pts: P2[]) => {
    for (const [c, th] of [[mix(0x6ab0ff, t, 0.3), 3], [0xfff8c8, 1]] as const)
      for (let i = 0; i < pts.length - 1; i++)
        for (const q of th === 1 ? [p, glow] : [glow, p]) q.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c, th);
  };
  bolt([[34, 32], [42, 44], [36, 50], [50, 66], [45, 72], [58, 88]]);
  bolt([[208, 28], [203, 42], [210, 47], [198, 64], [204, 70], [192, 84]]);
  bolt([[17, 58], [26, 66], [22, 71], [31, 80]]);
  bolt([[232, 52], [224, 62], [229, 67], [219, 78]]);
  return { canvas: p, glow };
}

export const HD2: Record<string, HdArt> = { wolf, pixie, skeleton, wisp, harpy, knight, griffin };
export { batWing, birdWing, talon };
