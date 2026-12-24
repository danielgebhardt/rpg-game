/** Chapter 4's monsters: spider, great worm, floating eye, gull cutthroats and their captains, and Lord Morvane. They face right. */
import { darken, lighten, mix, rng, type PixelCanvas, type RGB } from '../../core/engine/pixel';
import { boneMat, spike, type Drawn, type HdArt } from './mon1';
import { PadCanvas, Sculpt, eyeball, hash, noise, ramp, toHsl, type Mat, type P2, type P4 } from './monsculpt';

const INK = 0x120a18;

/** Points round an ellipse, for rings and lips. */
export function ringPts(cx: number, cy: number, z: number, rx: number, ry: number, r: number, from = 0, to = Math.PI * 2, n = 18, tilt = 0): P4[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, z + Math.sin(a) * tilt, r] as P4;
  });
}

/** A soft ball of light, thinning in dither toward its edge; only over empty pixels unless `over`. */
export function orb(on: PixelCanvas[], cx: number, cy: number, r: number, c: RGB, over = true) {
  const p = on[0] as PadCanvas;
  for (let y = Math.floor(cy - r * 1.7); y <= cy + r * 1.7; y++)
    for (let x = Math.floor(cx - r * 1.7); x <= cx + r * 1.7; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r + (noise(x * 0.3, y * 0.3) - 0.5) * 0.25;
      if (d > 1.6 || (!over && p.get(x, y) !== null)) continue;
      if (d > 1 && hash(x, y) > (1.6 - d) * 0.6) continue;
      const k = d < 0.3 ? mix(c, 0xffffff, 0.85) : d < 0.6 ? mix(c, 0xffffff, 0.45) : d < 1 ? c : darken(c, 0.25);
      for (const q of on) q.px(x, y, k);
    }
}

/** Jagged stones heaped at the foot of something. */
export function rubble(s: Sculpt, list: [number, number, number, number, number][], m: Mat, seed = 5) {
  const R = rng(seed);
  for (const [x, y, z, rx, ry] of list) {
    const pts: P2[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283 + R() * 0.5;
      const q = 0.82 + R() * 0.3;
      pts.push([x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]);
    }
    s.plate(pts, z, m, { bevel: Math.min(rx, ry) * 0.7, bulge: Math.min(rx, ry) * 0.7, slope: [-0.1, -0.12] });
  }
}

// ------------------------------------------------------------------ spider

function spider(t: RGB): Drawn {
  const s = new Sculpt(196, 138, [4, 2]);
  const fur: Mat = { ramp: ramp(t, 1.2), tex: 'fur', bump: 1 };
  const dark: Mat = { ramp: ramp(darken(t, 0.38), 1.15), tex: 'fur', bump: 0.9 };
  const shell: Mat = { ramp: ramp(darken(mix(t, 0x503040, 0.2), 0.12), 1.2), tex: 'skin', bump: 1.2, gloss: 0.35 };
  const pale: Mat = { ramp: ramp(mix(lighten(t, 0.35), 0xf0dcb0, 0.35)), tex: 'fur', bump: 0.6 };
  const nail: Mat = { ramp: ramp(0x2a1a24, 1.2), tex: 'smooth', gloss: 0.8 };
  // a leg: up from the body to a high knee, down to a thin foot
  const leg = (x: number, y: number, kx: number, ky: number, fx: number, fy: number, z: number, r: number, m: Mat) => {
    const hx = x + (kx - x) * 0.35;
    s.limb([[x, y, z, r * 1.05], [hx, y + (ky - y) * 0.62, z + 2, r * 1.15], [kx, ky, z + 3, r * 0.85]], m);
    s.ball(kx, ky, z + 4, r * 1.05, r * 0.95, r, pale);
    const mx = kx + (fx - kx) * 0.5 + (kx > 92 ? 5 : -5);
    const my = ky + (fy - ky) * 0.45;
    s.limb([[kx, ky, z + 3, r * 0.85], [mx, my, z + 2, r * 0.72], [fx, fy - 8, z + 2, r * 0.42]], m);
    spike(s, fx, fy - 9, z + 2, r * 0.42, fx + (fx > 92 ? 2 : -2), fy, nail);
  };
  // far legs
  leg(78, 66, 44, 22, 30, 116, -16, 5, dark);
  leg(70, 72, 26, 38, 10, 122, -10, 5.4, dark);
  leg(116, 66, 146, 20, 162, 116, -16, 5, dark);
  leg(124, 72, 164, 36, 182, 122, -10, 5.4, dark);
  // abdomen looming behind, with a crest of bristles
  s.ball(84, 44, -6, 41, 36, 30, shell, 1.57);
  s.ball(76, 30, 4, 22, 16, 18, shell, 1.57);
  const R = rng(4);
  for (let i = 0; i < 26; i++) {
    const a = 3.3 + (i / 25) * 2.9;
    const x = 84 + Math.cos(a) * 38;
    const y = 44 + Math.sin(a) * 33;
    spike(s, x, y, 0, 2.4, x + Math.cos(a) * (8 + R() * 7), y + Math.sin(a) * (7 + R() * 6), dark, (R() - 0.5) * 0.2);
  }
  // near legs reach out in front
  leg(72, 82, 38, 52, 34, 132, 18, 6.4, fur);
  leg(126, 80, 162, 48, 158, 133, 18, 6.4, fur);
  leg(80, 90, 58, 70, 62, 134, 26, 6, fur);
  leg(120, 90, 140, 68, 134, 135, 26, 6, fur);
  // head and thorax
  s.ball(98, 76, 14, 31, 25, 24, fur, 1.2);
  s.ball(100, 92, 24, 21, 15, 16, fur, 1.57);
  s.limb([[78, 68, 34, 4], [90, 66, 39, 4.4], [100, 70, 41, 3.6], [112, 66, 38, 4.4], [122, 69, 33, 3.6]], fur);
  // jaws and fangs
  for (const [x, d] of [[91, -1], [110, 1]] as const) {
    s.limb([[x, 92, 34, 7.6], [x + d * 2, 104, 39, 7], [x + d, 112, 41, 5]], fur);
    spike(s, x + d, 112, 43, 4.2, x - d * 5, 130, nail, d * -0.2);
  }
  for (const [x, d] of [[80, -1], [121, 1]] as const) s.limb([[x, 92, 30, 4], [x + d * 7, 102, 36, 3.4], [x + d * 4, 114, 40, 2.6]], pale);
  s.soften(1, 3);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow, contrast: 1.12 });
  const r = ramp(t);
  // a mark like a cracked mask on the abdomen
  const mark = mix(0xf0d890, lighten(t, 0.4), 0.35);
  for (const [x, y, a, b] of [[84, 18, 7, 4], [84, 28, 10, 4], [84, 38, 6, 3.4]])
    p.ellipse(x - 2, y, a, b, (nx, ny) => (Math.abs(nx) < 0.14 ? r[0] : nx * 0.6 + ny * 0.7 > 0.4 ? darken(mark, 0.35) : mark));
  for (const d of [-1, 1]) for (let k = 0; k < 3; k++) p.line(82 + d * (12 + k * 3), 18 + k * 10, 82 + d * (22 + k * 2), 13 + k * 11, darken(mark, 0.15), 2);
  // eight eyes
  const [h, sat] = toHsl(t);
  const eye = sat > 0.12 && h > 160 && h < 290 ? 0x70f0ff : h > 60 && h <= 160 ? 0xe8ff50 : 0xff5030;
  for (const [x, y, q] of [[92, 76, 5], [110, 76, 4.8], [82, 72, 3], [120, 72, 2.8], [86, 82, 2.2], [116, 82, 2.2], [97, 67, 2.2], [106, 67, 2.2]]) {
    p.ellipse(x, y, q + 1.1, q + 1, INK);
    for (const o of [p, glow]) o.ellipse(x, y, q, q, (_nx, ny) => (ny > 0.35 ? mix(eye, 0xffffff, 0.35) : ny < -0.4 ? darken(eye, 0.45) : eye));
    p.rect(Math.round(x - q * 0.5), Math.round(y - q * 0.6), q > 4 ? 2 : 1, q > 4 ? 2 : 1, 0xffffff);
  }
  // venom
  const ven = eye === 0xe8ff50 ? 0xb8ff40 : 0x90f060;
  for (const [x, y] of [[96, 131], [105, 132]]) for (const o of [p, glow]) o.rect(x, y - 2, 2, 4, ven), o.px(x, y - 3, mix(ven, 0xffffff, 0.6));
  return { canvas: p, glow };
}

// ------------------------------------------------------------------ worm

function worm(t: RGB): Drawn {
  const s = new Sculpt(214, 236, [2, 2]);
  const [h, sat] = toHsl(t);
  const metal = sat < 0.14;
  const hide: Mat = { ramp: ramp(t, 1.2), tex: metal ? 'metal' : 'stone', bump: metal ? 1.4 : 0.9, gloss: metal ? 0.5 : 0.1 };
  const plate: Mat = { ramp: ramp(darken(t, 0.22), 1.25), tex: metal ? 'metal' : 'stone', bump: 1.2, gloss: metal ? 0.6 : 0.12 };
  const soft: Mat = { ramp: ramp(mix(lighten(t, 0.18), 0xe09070, 0.42), 1.05), tex: 'skin', bump: 1.4, gloss: 0.25 };
  const horn: Mat = { ramp: ramp(metal ? 0xb0b4c4 : 0xd8c49c, 1.25), tex: metal ? 'metal' : 'wood', bump: 0.6 };
  const earth: Mat = { ramp: ramp(mix(darken(t, 0.4), 0x5a4a48, 0.55), 1.2), tex: 'stone', bump: 1.3 };
  // the spine: out of the ground at the left, up in an S, head thrown forward
  const spine: P2[] = [[92, 226], [74, 206], [62, 182], [60, 156], [70, 130], [84, 106], [92, 82], [100, 62]];
  const at = (f: number): [number, number, number] => {
    const g = f * (spine.length - 1);
    const i = Math.min(spine.length - 2, Math.floor(g));
    const k = g - i;
    const [a, b, c, d] = [spine[Math.max(0, i - 1)], spine[i], spine[i + 1], spine[Math.min(spine.length - 1, i + 2)]];
    const q = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * k + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * k * k + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * k ** 3);
    return [q(0), q(1), Math.atan2(c[1] - b[1], c[0] - b[0])];
  };
  const N = 12;
  for (let i = 0; i < N; i++) {
    const [x, y, a] = at(i / (N - 1));
    const w = 39 - i * 0.7;
    const z = -8 + i * 2.4;
    // a fleshy fold, then the plate that overlaps it
    s.ball(x + Math.cos(a) * -4, y + Math.sin(a) * -4, z, 13, w * 0.93, w * 0.62, soft, a, a);
    s.ball(x, y, z + 1, 12.5, w, w * 0.7, i % 2 ? plate : hide, a, a);
    // spines along the back edge
    const bx = x + Math.cos(a - 1.57) * w * 0.86;
    const by = y + Math.sin(a - 1.57) * w * 0.86;
    if (i > 1) spike(s, bx, by, z + 6, 6, bx - 17 - (i % 2) * 6, by - 10, horn, 0.12);
  }
  // pale belly plates down the front
  for (let i = 1; i < N; i++) {
    const [x, y, a] = at(i / (N - 1));
    const w = 39 - i * 0.7;
    s.ball(x + Math.cos(a + 1.57) * w * 0.46, y + Math.sin(a + 1.57) * w * 0.46, 11 + i * 2.4, 9.5, w * 0.44, 14, soft, a + 1.57, a);
  }
  // the head: a crown of plates round a wheel of teeth
  const hx = 122;
  const hy = 58;
  s.ball(112, 58, 18, 48, 47, 30, hide, 0);
  for (let i = 0; i < 9; i++) {
    const a = 1.9 + i * 0.52;
    const c = Math.cos(a);
    const d = Math.sin(a);
    const bx = hx + c * 44;
    const by = hy + d * 42;
    s.plate([[hx + Math.cos(a - 0.3) * 40, hy + Math.sin(a - 0.3) * 39], [bx + c * 10 + d * 3, by + d * 9 - c * 3], [hx + Math.cos(a + 0.3) * 40, hy + Math.sin(a + 0.3) * 39], [hx + c * 30, hy + d * 30]], 46, plate, { bevel: 7, bulge: 7 });
    if (i % 2 === 0) spike(s, bx, by, 50, 5.4, bx + c * 22 - 5, by + d * 19, horn, 0.12);
  }
  s.limb(ringPts(hx, hy, 52, 37, 36, 7.5), soft);
  // broken ground
  rubble(s, [[42, 222, 2, 26, 13], [86, 226, 22, 25, 11], [128, 224, 14, 23, 12], [20, 229, 14, 17, 7], [156, 229, 10, 18, 7], [62, 231, 30, 17, 6], [108, 232, 34, 16, 5], [178, 231, 4, 10, 4]], earth);
  s.soften(1, 3);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow, contrast: 1.13 });
  // the maw
  const hot = metal ? 0xffb040 : h < 25 || h > 330 ? 0xff7a20 : 0xe04838;
  const fire = h < 25 || h > 330 || metal;
  for (let y = hy - 36; y <= hy + 36; y++)
    for (let x = hx - 37; x <= hx + 37; x++) {
      const u = (x + 0.5 - hx) / 33;
      const v = (y + 0.5 - hy) / 32;
      const d = Math.hypot(u, v);
      if (d > 1) continue;
      const a = Math.atan2(v, u);
      const ring = 0.5 + 0.5 * Math.sin(d * 26);
      let c = mix(0x5a1820, 0x1c0610, 1 - d);
      c = mix(c, 0x8a3034, ring * 0.5 * d + Math.max(0, Math.sin(a * 14)) * 0.12);
      if (v < -0.2) c = darken(c, 0.35 * (-v));
      if (d < 0.36) {
        c = mix(hot, 0x1c0610, Math.min(1, d / 0.36 + (noise(x * 0.4, y * 0.4) - 0.5) * 0.4));
        if (d < 0.26 && fire) glow.px(x, y, c);
      }
      p.px(x, y, c);
    }
  // three wheels of teeth pointing down the throat
  const ivory = metal ? 0xd8dcec : 0xf4e8c8;
  for (const [R0, len, n, w, off] of [[34, 10, 15, 3.5, 0], [22.5, 7, 11, 2.7, 0.2], [13.5, 4.6, 8, 1.9, 0.1]])
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * 6.283;
      const c = Math.cos(a);
      const d = Math.sin(a);
      // a dark gum shadow, then the tooth
      p.ellipse(hx + c * (R0 - len * 0.45) + 1.4, hy + d * (R0 - len * 0.45) * 0.97 + 1.8, w + 0.6, w + 0.6, 0x1c0610);
      for (let q = 0; q <= len; q += 0.5) {
        const ww = w * Math.sqrt(1 - q / len) * (1 - (q / len) * 0.35);
        const rr = R0 - q;
        for (let o = -ww; o <= ww; o += 0.5) {
          const lit = -d * 0.6 - c * 0.4 + (o * (d - c)) / (w * 2);
          p.px(hx + c * rr - d * o, hy + d * rr * 0.97 + c * o, lit > 0.25 ? lighten(ivory, 0.35) : lit < -0.35 ? darken(ivory, 0.38) : ivory);
        }
      }
    }
  // beads of eyes along the brow
  const e2 = metal ? 0xffd060 : 0xffe060;
  for (const [x, y, q] of [[92, 20, 3.4], [106, 11, 3], [122, 8, 2.6], [83, 32, 2.6]]) {
    p.ellipse(x, y, q + 1.2, q + 1, INK);
    for (const o of [p, glow]) o.ellipse(x, y, q, q * 0.85, (_nx, ny) => (ny < -0.3 ? darken(e2, 0.4) : e2));
    p.px(x - 1, y - 1, 0xffffff);
  }
  // dust and chips thrown up
  const R = rng(6);
  for (let i = 0; i < 34; i++) {
    const x = Math.round(6 + R() * 186);
    const y = Math.round(222 - R() * R() * 60);
    if (p.get(x, y) === null) p.rect(x, y, R() < 0.35 ? 3 : 2, 2, R() < 0.5 ? earth.ramp[3] : earth.ramp[5]);
  }
  return { canvas: p, glow };
}

// ------------------------------------------------------------------ eye

function eyeMon(t: RGB): Drawn {
  const boss = t === 0xc8a0ff;
  const k = boss ? 1.62 : 1;
  const s = new Sculpt(Math.round(140 * k), Math.round(157 * k), [Math.round(4 * k), Math.round(11 * k)]);
  const base = boss ? 0x7a54b0 : t;
  const hide: Mat = { ramp: ramp(base, 1.2), tex: 'skin', bump: 1.6, gloss: 0.3 };
  const lid: Mat = { ramp: ramp(mix(darken(base, 0.18), 0x803060, 0.2), 1.2), tex: 'scale', size: 5 * k, bump: 0.7, gloss: 0.2 };
  const feel: Mat = { ramp: ramp(darken(mix(base, 0x40204a, 0.25), 0.15), 1.2), tex: 'skin', bump: 1.2, gloss: 0.35 };
  const horn: Mat = boss ? { ramp: ramp(0xb890ff, 1.2), tex: 'smooth', gloss: 1, glow: 0.45 } : boneMat(mix(0xe4d8b8, t, 0.12));
  const X = (v: number) => v * k;
  const L = (pts: P4[], m: Mat) => s.limb(pts.map((q) => q.map((v) => v * k) as P4), m);
  const B = (x: number, y: number, z: number, a: number, b: number, c: number, m: Mat, d?: number) => s.ball(x * k, y * k, z * k, a * k, b * k, c * k, m, d);
  const S = (x: number, y: number, z: number, r: number, a: number, b: number, m: Mat, bend = 0) => spike(s, x * k, y * k, z * k, r * k, a * k, b * k, m, bend);
  // feelers hang and curl beneath
  const arm = (x: number, y: number, z: number, r: number, sw: number, len: number, curl: number) =>
    L([[x, y, z, r], [x + sw, y + len * 0.35, z + 2, r * 0.82], [x + sw * 0.4, y + len * 0.7, z + 3, r * 0.6], [x + sw * 0.9 + curl, y + len * 0.95, z + 4, r * 0.42], [x + sw + curl * 2, y + len * 0.84, z + 4, r * 0.2]], feel);
  arm(40, 84, -16, 7, -10, 50, -7);
  arm(66, 92, -14, 7, 5, 52, 6);
  arm(92, 84, -16, 7, 11, 48, 7);
  arm(28, 72, -6, 7.6, -14, 50, -4);
  arm(103, 72, -6, 7.6, 14, 52, 5);
  arm(52, 92, -4, 8.4, -8, 48, 7);
  arm(80, 92, -4, 8.4, 8, 46, -7);
  // small eyes on stalks
  const stalk: [number, number, number, number][] = [[42, 22, 26, -1], [58, 14, 48, -3], [80, 14, 84, -4], [96, 24, 112, 2]];
  for (const [x, y, a, b] of stalk) {
    L([[x, y + 8, -6, 5], [(x + a) / 2 + (a < 66 ? -4 : 4), (y + b) / 2 + 4, -4, 3.6], [a, b + 5, -2, 3.2]], feel);
    B(a, b + 3, 0, 6.4, 6, 6, hide);
  }
  // the globe
  B(66, 54, 0, 47, 46, 40, hide);
  for (const [x, y, q] of [[30, 34, 5], [26, 52, 3.4], [36, 78, 4.4], [98, 82, 4], [104, 38, 3.6], [52, 17, 3.4], [84, 18, 3]]) B(x, y, 26, q, q * 0.9, q + 3, hide);
  if (boss) for (const [x, y, a, b, r] of [[24, 34, 2, 20, 7], [19, 54, -2, 56, 6], [27, 76, 6, 92, 6], [108, 34, 128, 18, 7], [113, 56, 133, 58, 6], [105, 78, 124, 94, 6], [66, 10, 66, -2, 5]]) S(x, y, 10, r, a, b, horn, 0.05);
  else for (const [x, y, a, b] of [[22, 38, 11, 30], [20, 60, 8, 62], [110, 38, 122, 30], [112, 60, 124, 63]]) S(x, y, 6, 4.6, a, b, horn, 0.08);
  // heavy lids round the great eye, spiked with lashes
  s.limb(ringPts(X(70), X(55), 34 * k, 32 * k, 27 * k, 6.6 * k, 0, Math.PI * 2, 22), lid);
  s.limb(ringPts(X(70), X(50), 40 * k, 33 * k, 26 * k, 7.4 * k, Math.PI * 1.06, Math.PI * 1.94, 12), lid);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (1.12 + i * 0.127);
    S(70 + Math.cos(a) * 35, 50 + Math.sin(a) * 28, 47, 2.6, 70 + Math.cos(a) * 47, 47 + Math.sin(a) * 42, horn, 0.08);
  }
  s.soften(1, 3);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow, contrast: 1.1 });
  // the great eye: wet white, veins, a burning iris
  const [h] = toHsl(t);
  const iris = boss ? 0xff60d0 : h > 20 && h < 70 ? 0xff5030 : h > 120 && h < 200 ? 0xffc040 : h >= 200 && h < 240 ? 0x60f0ff : 0xff4060;
  const cx = X(70);
  const cy = X(56);
  const rx = X(28);
  const ry = X(22.5);
  const ir = ramp(iris, 1.1);
  const ix = X(74);
  const iy = X(57);
  const iq = X(14.5);
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const u = (x + 0.5 - cx) / rx;
      const v = (y + 0.5 - cy) / ry;
      const d = Math.hypot(u, v);
      if (d > 1) continue;
      let c = mix(boss ? 0xf0e0f8 : 0xf6eee4, 0x9a7088, Math.max(0, (d - 0.45) * 1.1) + Math.max(0, -v - 0.45) * 0.9);
      const a = Math.atan2(v, u);
      if (d > 0.5 && Math.abs(noise(a * 6 + 20, d * 3.4) - 0.5) < 0.035 + (d - 0.5) * 0.03) c = mix(c, 0xc02038, 0.65);
      const e = Math.hypot((x + 0.5 - ix) / iq, (y + 0.5 - iy) / iq);
      if (e < 1) {
        const b = Math.atan2(y - iy, x - ix);
        const ray = noise(b * 7 + 30, e * 2.2) - 0.5;
        const q = e > 0.88 ? 0 : Math.max(1, Math.min(6, Math.round(3.6 + ray * 4 + (0.55 - e) * 2.6 + ((y - iy) / iq) * 1.2)));
        c = ir[q];
        const pup = Math.abs((x + 0.5 - ix) / iq) < 0.24 * Math.sqrt(Math.max(0, 1 - ((y + 0.5 - iy) / iq / 0.86) ** 2));
        if (pup) c = INK;
        else if (e < 0.88) glow.px(x, y, c);
      }
      if (v < -0.62) c = mix(c, 0x180818, 0.5);
      p.px(x, y, c);
    }
  p.ellipse(X(66), X(48), X(3.4), X(2.8), 0xffffff);
  p.ellipse(X(80), X(64), X(1.5), X(1.2), 0xffe8f4);
  for (const [, , a, b] of stalk) eyeball(p, X(a + 1.2), X(b + 3), X(4), iris, { white: 0xf4ece4, glow: undefined, look: [0.25, 0.1] });
  if (boss)
    // motes of gloam hang about it
    for (let i = 0, R = rng(12); i < 30; i++) {
      const x = R() * (s.w - 12);
      const y = R() * (s.h - 12);
      if (p.get(x, y) !== null) continue;
      const c = R() < 0.5 ? 0xe0b0ff : 0x9a60ff;
      for (const o of [p, glow]) o.rect(Math.round(x), Math.round(y), R() < 0.4 ? 3 : 2, 2, c);
    }
  return { canvas: p, glow };
}

// ------------------------------------------------------------------ people

/** A human head turned a little to the right: skull, jaw, nose, ears. Eyes and mouth are painted later by `face`. */
export function head(s: Sculpt, x: number, y: number, z: number, k: number, skin: Mat, o: { ear?: boolean; chin?: number } = {}) {
  s.ball(x, y - 2 * k, z, 11 * k, 12 * k, 11 * k, skin);
  s.ball(x + 1.5 * k, y + 5 * k, z + 2 * k, 8.6 * k, 8.4 * k + (o.chin ?? 0), 9 * k, skin);
  s.limb([[x + 3.4 * k, y - 1 * k, z + 11 * k, 1.5 * k], [x + 4.6 * k, y + 3.6 * k, z + 12.4 * k, 2 * k]], skin);
  if (o.ear) s.ball(x - 9.6 * k, y + 1 * k, z + 3 * k, 2.6 * k, 3.8 * k, 3 * k, skin);
}
/** Brows, eyes and mouth for `head`. */
export function face(p: PadCanvas, x: number, y: number, k: number, o: { eye: RGB; brow: RGB; glow?: PadCanvas; mouth?: RGB; mood?: 'grim' | 'sneer' | 'calm'; lash?: boolean }) {
  for (const [dx, w] of [[-3.6, 3], [7.4, 2.5]]) {
    const ex = x + dx * k;
    const ey = y + 0.4 * k;
    p.ellipse(ex, ey, w * k + 0.6, 1.9 * k, 0x3a1c28);
    p.ellipse(ex, ey + 0.4 * k, w * k, 1.4 * k, 0xf4ece8);
    for (const q of [p, o.glow]) q?.ellipse(ex + 0.7 * k, ey + 0.3 * k, 1.35 * k, 1.5 * k, o.eye);
    if (!o.glow) p.ellipse(ex + 0.8 * k, ey + 0.4 * k, 0.6 * k, 0.7 * k, INK);
    p.line(ex - w * k, ey - 1.2 * k, ex + w * k, ey - 1.4 * k, INK, Math.max(1, Math.round(k * (o.lash ? 1 : 0.7))));
    const tip = dx < 0 ? 1 : -1;
    const fall = o.mood === 'calm' ? 0.4 : 1.7;
    p.line(ex - tip * w * k * 1.1, ey - (3.7 - (o.mood === 'calm' ? 0.4 : 0)) * k, ex + tip * w * k, ey - (4.2 - fall) * k, o.brow, Math.max(1, Math.round(k)));
  }
  const m = o.mouth ?? 0x7a3038;
  const mx = x + 2.6 * k;
  const my = y + 8.6 * k;
  if (o.mood === 'sneer') {
    p.line(mx - 3 * k, my, mx + 1.5 * k, my + 0.3 * k, m, Math.max(1, Math.round(k * 0.8)));
    p.line(mx + 1.5 * k, my + 0.3 * k, mx + 4 * k, my - 1.2 * k, m, Math.max(1, Math.round(k * 0.8)));
  } else p.line(mx - 2.4 * k, my + 0.2 * k, mx + 2.8 * k, my, m, Math.max(1, Math.round(k * 0.9)));
}
/** A fist round a grip. */
export function fist(s: Sculpt, x: number, y: number, z: number, k: number, m: Mat, a = 0) {
  s.ball(x, y, z, 5 * k, 5 * k, 4.4 * k, m);
  const c = Math.cos(a);
  const d = Math.sin(a);
  for (let i = 0; i < 4; i++) {
    const q = (i - 1.5) * 2.5 * k;
    s.limb([[x - c * 3.6 * k - d * q, y - d * 3.6 * k + c * q, z + 3.4 * k, 1.7 * k], [x + c * 3.4 * k - d * q, y + d * 3.4 * k + c * q, z + 4 * k, 1.6 * k]], m);
  }
}

/** The gulls: a masked cutthroat, or (by their colours) Captain Merrow in his red coat and drowned Gristle. */
function bandit(t: RGB): Drawn {
  const cap = t === 0xa83a2a;
  const [h] = toHsl(t);
  const dead = t === 0x5a8a7a;
  const boss = cap || dead;
  const s = new Sculpt(boss ? 184 : 158, boss ? 206 : 172, boss ? [16, 28] : [12, 4]);
  const main: Mat = { ramp: ramp(cap ? 0xa83028 : dead ? 0x3a6a62 : t, 1.2), tex: 'cloth', size: 9, bump: 0.8 };
  const deep: Mat = { ramp: ramp(cap ? 0x6a1c22 : dead ? 0x24443f : darken(t, 0.32), 1.15), tex: 'cloth', size: 8, bump: 0.9 };
  const linen: Mat = { ramp: ramp(dead ? 0x90a898 : 0xd8ccb4, 1.15), tex: 'cloth', size: 5, bump: 0.7 };
  const hide: Mat = { ramp: ramp(dead ? 0x3a3a34 : 0x6a4428, 1.2), tex: 'skin', bump: 1.3, gloss: 0.2 };
  const pants: Mat = { ramp: ramp(cap ? 0x3a3448 : dead ? 0x33403e : mix(0x4a4048, t, 0.15), 1.15), tex: 'cloth', size: 7 };
  const skin: Mat = { ramp: ramp(dead ? 0x7aa890 : h > 270 && h < 330 ? 0xc89a80 : 0xd8a07c, 1), tex: dead ? 'skin' : 'smooth', bump: 1.6, shade: 0.6 };
  const gold: Mat = { ramp: ramp(dead ? 0x8a9a5a : 0xe0a838, 1.3), tex: 'metal' };
  const steel: Mat = { ramp: ramp(dead ? 0x8aa098 : 0xb4bccc, 1.3), tex: 'metal', bump: dead ? 2.4 : 0.8 };
  const hair: Mat = { ramp: ramp(cap ? 0x3a2420 : dead ? 0x3a5a40 : 0x3a2c28, 1.3), tex: 'fur' };
  // coat tails or a ragged half-cape, blowing to the left
  s.plate([[44, 58], [80, 58], [84, 100], [66, 128], [50, 118], [38, 136], [28, 118], [12, 128], [18, 100], [30, 78]], -14, deep, { bevel: 10, bulge: 8, dir: 1.9 });
  if (boss) s.plate([[60, 90], [96, 90], [108, 124], [98, 142], [88, 130], [78, 140], [62, 130]], -8, deep, { bevel: 9, bulge: 7 });
  // legs in a fighter's stance
  const leg = (x: number, kx: number, fx: number, z: number) => {
    s.limb([[x, 96, z, 11], [kx, 118, z + 4, 9], [(kx + fx) / 2, 132, z + 3, 7.4]], pants);
    s.limb([[(kx + fx) / 2, 128, z + 4, 8], [fx, 144, z + 3, 6.4], [fx, 158, z + 3, 6]], hide);
    s.limb([[(kx + fx) / 2 - 7, 128, z + 7, 3], [(kx + fx) / 2, 130, z + 13, 3], [(kx + fx) / 2 + 7, 127, z + 8, 3]], hide);
    s.limb([[fx - 2, 160, z + 4, 6], [fx + 11, 162, z + 7, 4.6]], hide);
  };
  leg(56, 44, 38, -4);
  leg(74, 86, 88, 4);
  // trunk
  s.plate([[46, 52], [84, 52], [90, 62], [84, 84], [86, 102], [46, 102], [48, 82], [40, 64]], 2, linen, { bevel: 17, bulge: 15 });
  if (boss) {
    s.plate([[42, 52], [56, 50], [60, 76], [57, 104], [52, 122], [36, 112], [42, 82], [36, 64]], 10, main, { bevel: 8, bulge: 8 });
    s.plate([[88, 52], [74, 50], [72, 76], [76, 104], [86, 126], [100, 112], [90, 82], [95, 64]], 10, main, { bevel: 8, bulge: 8 });
    for (let i = 0; i < 4; i++) s.ball(57, 64 + i * 10, 24, 2, 2, 2, gold), s.ball(75, 64 + i * 10, 24, 2, 2, 2, gold);
  } else {
    s.plate([[46, 52], [84, 52], [88, 62], [82, 82], [86, 112], [74, 106], [66, 114], [56, 106], [44, 112], [49, 82], [42, 64]], 8, main, { bevel: 14, bulge: 11 });
    s.limb([[45, 56, 21, 3.4], [62, 74, 27, 3.4], [84, 94, 20, 3.4]], hide, { straight: true });
  }
  s.limb([[45, 96, 17, 4.6], [65, 100, 25, 4.8], [86, 95, 18, 4.6]], hide);
  s.plate([[60, 94], [72, 94], [72, 106], [60, 106]], 30, gold, { bevel: 2.4, bulge: 2 });
  s.plate([[78, 96], [88, 95], [92, 114], [82, 118]], 20, boss ? { ...main, ramp: ramp(dead ? 0x6a6a3a : 0xd8a040, 1.1) } : deep, { bevel: 4, bulge: 4 });
  // back arm: a dirk held low, or the captain's hook
  s.ball(43, 60, 8, 11, 11, 11, main);
  s.limb([[41, 62, 8, 9], [28, 80, 10, 7.4], [26, 92, 15, 6.4]], main);
  s.limb([[27, 88, 15, 7.2], [30, 97, 18, 6.2]], boss ? gold : hide);
  if (boss) {
    s.limb([[31, 100, 19, 4.6], [33, 106, 20, 3]], steel);
    s.limb([[33, 106, 20, 2.6], [35, 116, 21, 2.6], [43, 119, 22, 2.2], [48, 113, 22, 1.8], [46, 107, 22, 0.7]], steel);
  } else {
    s.plate([[33, 102], [38, 100], [52, 121], [51, 127], [44, 121]], 16, steel, { bevel: 2.6, bulge: 2 });
    fist(s, 32, 101, 20, 1, skin, 0.6);
  }
  // sword arm raised to the right, a broad curved blade
  s.ball(87, 60, 12, 11.4, 11.4, 11, main);
  s.limb([[89, 62, 13, 9], [104, 76, 18, 7.6], [114, 66, 24, 6.6]], main);
  s.limb([[111, 70, 24, 7], [116, 62, 26, 6.2]], hide);
  s.plate([[114, 56], [121, 54], [131, 38], [138, 18], [138, -2], [131, 6], [122, 26], [113, 44]], 22, steel, { bevel: 4, bulge: 3, slope: [0.2, 0] });
  s.limb([[108, 50, 28, 2.6], [117, 55, 30, 3], [126, 58, 28, 2.6]], gold);
  s.limb([[126, 58, 29, 1.9], [127, 67, 31, 1.9], [119, 69, 31, 1.8]], gold);
  fist(s, 118, 60, 28, 1.02, skin, 0.2);
  // head
  s.limb([[64, 54, 6, 7], [66, 42, 9, 6.6]], skin);
  head(s, 66, 32, 8, 1.08, skin, { ear: boss });
  if (boss) {
    // locks and beard
    s.limb([[54, 24, 12, 5], [50, 38, 10, 5], [46, 52, 10, 4], [48, 62, 12, 1.6]], hair, { dir: 1.6 });
    s.limb([[77, 26, 8, 4], [79, 40, 8, 3.6], [82, 52, 10, 1.6]], hair, { dir: 1.6 });
    s.plate([[57, 38], [64, 41], [70, 39], [78, 38], [78, 46], [73, 56], [69, 64], [64, 55], [58, 48]], 21, dead ? { ramp: ramp(0x4a7a4a, 1.3), tex: 'moss' } : hair, { bevel: 5, bulge: 5, dir: 1.6 });
    // three-cornered hat with a feather
    s.ball(66, 14, 8, 15, 11, 13, deep);
    s.limb([[40, 20, 18, 5], [54, 14, 27, 5.4], [68, 19, 30, 5], [82, 14, 25, 5.4], [95, 17, 15, 4.6]], main, { dir: 0 });
    s.limb([[40, 16, 20, 1.6], [54, 9, 31, 1.6], [68, 14, 35, 1.6], [82, 9, 29, 1.6], [95, 13, 18, 1.4]], gold);
    s.limb([[50, 10, 18, 4], [38, -4, 14, 5.6], [22, -10, 10, 5], [10, -2, 6, 1]], { ramp: ramp(dead ? 0x6a8a70 : 0xf0e4d0, 1.1), tex: 'feather', size: 4 }, { flat: 0.5 });
  } else {
    // hood, scarf over the nose, tails blowing
    s.limb([[56, 50, 6, 8], [52, 36, 10, 7.4], [54, 22, 12, 7.4], [66, 15, 14, 7.6], [78, 21, 11, 6.6], [80, 34, 9, 5.6]], main, { dir: 1.2 });
    s.plate([[55, 36], [66, 37], [80, 34], [79, 44], [70, 51], [60, 49]], 20, deep, { bevel: 5, bulge: 5 });
    s.limb([[54, 48, 12, 6], [68, 53, 20, 6], [82, 48, 13, 5.4]], deep);
    s.limb([[52, 48, 8, 5], [36, 44, 4, 4.4], [22, 50, 2, 4], [8, 43, 0, 1.6]], deep, { flat: 0.6 });
    s.limb([[52, 50, 6, 4.4], [40, 54, 2, 4], [28, 62, 0, 3.4], [18, 60, -2, 1.2]], deep, { flat: 0.6 });
  }
  s.soften(1, 3);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow, contrast: 1.12 });
  if (boss) {
    face(p, 66, 32, 1.12, { eye: dead ? 0x70ffd0 : 0x4a90c0, brow: dead ? 0x24402c : 0x2a1818, glow: dead ? glow : undefined, mood: 'sneer' });
    if (cap) {
      // a patch over one eye, a gold tooth
      p.line(54, 24, 80, 33, INK, 2);
      p.ellipse(74, 32, 4.4, 3.8, 0x1c1420);
      p.px(72, 30, 0x5a5068);
      p.rect(69, 41, 2, 1, 0xffe070);
    } else {
      // barnacles and weed, and the light of the deep in the wounds
      for (const [x, y, q] of [[46, 58, 4], [92, 62, 3.4], [84, 88, 3], [50, 88, 3], [38, 70, 3], [58, 12, 3.4], [100, 78, 3]]) p.ellipse(x, y, q, q * 0.9, (nx, ny) => (Math.hypot(nx, ny) < 0.36 ? 0x2a2a30 : nx + ny < 0 ? 0xe0dcc8 : 0x9a9c8c));
      const R = rng(7);
      for (const [x, y, n] of [[44, 20, 20], [92, 20, 16], [98, 98, 22], [40, 96, 16], [120, 72, 14]]) for (let i = 0; i < n; i++) p.rect(Math.round(x + Math.sin(i * 0.5 + x) * 2), y + i, 2, 1, i % 4 === 1 ? 0x70a050 : R() < 0.5 ? 0x3a6a3a : 0x4f8040);
      for (const [x, y] of [[64, 72], [68, 80], [60, 86]]) for (const q of [p, glow]) q.ellipse(x, y, 1.6, 1.4, 0x70ffd0);
    }
  } else {
    // only the eyes show
    p.rect(58, 27, 20, 1, 0x2a1820);
    face(p, 66, 32, 1.08, { eye: h > 270 && h < 330 ? 0xd060ff : 0xffc040, brow: 0x2a1818, glow: h > 270 && h < 330 ? glow : undefined });
    p.line(57, 38, 79, 37, deep.ramp[5]);
    p.line(64, 41, 74, 40, deep.ramp[1]);
  }
  // an edge of light on the blade
  for (let i = 0; i < 26; i++) p.px(Math.round(137 - (i / 26) ** 1.5 * 14), 2 + i * 1.9, 0xffffff);
  return { canvas: p, glow };
}

// ------------------------------------------------------------------ Lord Morvane

function sorcerer(t: RGB): Drawn {
  const s = new Sculpt(226, 246, [6, 8]);
  const robe: Mat = { ramp: ramp(lighten(t, 0.04), 1.3), tex: 'cloth', size: 12, bump: 1 };
  const deep: Mat = { ramp: ramp(darken(t, 0.42), 1.15), tex: 'cloth', size: 10, bump: 1 };
  const red: Mat = { ramp: ramp(0x8a1a30, 1.25), tex: 'cloth', size: 7, bump: 0.8 };
  const gold: Mat = { ramp: ramp(0xd8a030, 1.35), tex: 'metal' };
  const plate: Mat = { ramp: ramp(0x3a3448, 1.45), tex: 'metal', gloss: 0.8 };
  const skin: Mat = { ramp: ramp(0xcfc4d8, 0.9), tex: 'smooth', shade: 0.5 };
  const hair: Mat = { ramp: ramp(0x2a2234, 1.5), tex: 'fur' };
  const wood: Mat = { ramp: ramp(0x3a2430, 1.3), tex: 'wood' };
  // the cape, torn, spreading behind
  s.plate([[86, 54], [134, 54], [164, 98], [186, 150], [204, 206], [186, 198], [178, 226], [160, 210], [140, 230], [76, 230], [58, 212], [44, 228], [34, 200], [12, 210], [30, 154], [54, 98]], -22, deep, { bevel: 22, bulge: 12 });
  s.limb([[84, 60, -10, 7], [56, 104, -8, 7], [34, 156, -8, 7], [20, 200, -8, 3]], deep, { dir: 1.8 });
  s.limb([[136, 60, -10, 7], [160, 104, -8, 7], [180, 152, -8, 7], [196, 198, -8, 3]], deep, { dir: 1.3 });
  // the long robe in heavy folds
  s.plate([[88, 112], [132, 112], [142, 152], [156, 200], [164, 232], [110, 238], [56, 232], [64, 200], [78, 152]], -2, robe, { bevel: 24, bulge: 18 });
  for (const [x0, x1, r] of [[90, 66, 8], [100, 84, 8.6], [120, 138, 8.6], [130, 156, 8]]) s.limb([[x0, 118, 8, r * 0.7], [(x0 + x1) / 2, 170, 12, r], [x1, 228, 13, r * 1.15]], robe, { dir: 1.57 });
  // red panel edged with gold, sigils down it
  s.plate([[98, 104], [122, 104], [127, 160], [135, 226], [110, 233], [85, 226], [93, 160]], 20, red, { bevel: 8, bulge: 4 });
  s.limb([[98, 106, 25, 2.2], [93, 160, 26, 2.4], [85, 226, 25, 2.6]], gold);
  s.limb([[122, 106, 25, 2.2], [127, 160, 26, 2.4], [135, 226, 25, 2.6]], gold);
  s.limb([[58, 229, 14, 2.4], [84, 235, 20, 2.4], [110, 237, 24, 2.4], [136, 235, 20, 2.4], [162, 229, 14, 2.4]], gold);
  // chest: dark plate under a mantle
  s.plate([[84, 62], [136, 62], [138, 82], [130, 108], [90, 108], [82, 82]], 8, plate, { bevel: 18, bulge: 15 });
  s.groove([[110, 66], [110, 106]], 5, 2);
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++) s.groove([[110 + d * 3, 84 + i * 8], [110 + d * 16, 80 + i * 8]], 3.4, 1.7);
  s.limb([[86, 106, 20, 4.4], [110, 111, 28, 4.8], [134, 106, 20, 4.4]], gold);
  s.ball(110, 111, 32, 6, 6.4, 5, gold);
  // sleeves: wide, hanging
  s.limb([[82, 74, 10, 13], [58, 90, 14, 12], [44, 84, 22, 9]], robe);
  s.plate([[50, 78], [66, 94], [62, 124], [52, 146], [46, 132], [38, 142], [34, 116], [36, 92]], 15, robe, { bevel: 9, bulge: 8 });
  s.limb([[38, 86, 26, 2.2], [35, 116, 24, 2.2], [39, 140, 22, 2]], gold);
  s.limb([[138, 74, 12, 13], [160, 92, 18, 12], [176, 100, 24, 9]], robe);
  s.plate([[156, 88], [180, 94], [186, 120], [178, 148], [170, 136], [162, 144], [154, 116]], 18, robe, { bevel: 9, bulge: 8 });
  // horned pauldrons
  for (const d of [-1, 1]) {
    const x = 110 + d * 32;
    s.ball(x, 66, 18, 18, 12, 14, plate, 0, d * 0.25);
    s.ball(x + d * 3, 74, 14, 19, 11, 14, plate, 0, d * 0.35);
    s.limb([[x - d * 16, 69, 29, 2], [x, 74, 33, 2], [x + d * 18, 74, 24, 2]], gold);
    spike(s, x + d * 9, 60, 20, 6, x + d * 26, 36, plate, d * 0.18);
    spike(s, x + d * 15, 68, 18, 5, x + d * 38, 54, plate, d * 0.14);
  }
  // left hand open, fingers hooked beneath a ball of dark
  s.limb([[44, 82, 24, 6], [36, 78, 27, 4.4]], skin);
  s.ball(33, 76, 28, 6, 4.4, 4, skin);
  for (const [a, b, c, d] of [[25, 70, 20, 60], [30, 67, 27, 56], [36, 67, 36, 56], [41, 71, 44, 62]]) s.limb([[33, 75, 29, 2.4], [a, b, 31, 2], [c, d, 32, 1]], skin);
  // staff
  s.limb([[178, 236, 26, 3], [180, 160, 28, 3], [178, 96, 29, 3.2], [180, 40, 28, 3]], wood);
  for (const y of [84, 116, 60]) s.ball(179, y, 29, 4.4, 3, 4, gold);
  for (const d of [-1, 1]) {
    s.limb([[180, 44, 29, 3.4], [180 + d * 13, 34, 30, 3.2], [180 + d * 15, 18, 30, 2.6], [180 + d * 7, 5, 30, 0.8]], gold);
    spike(s, 180 + d * 12, 33, 29, 3, 180 + d * 25, 24, gold, d * 0.15);
  }
  fist(s, 179, 101, 31, 1.15, skin, 0.1);
  // high collar standing round the head
  s.plate([[88, 66], [82, 40], [76, 18], [92, 30], [98, 52]], 2, robe, { bevel: 5, bulge: 4 });
  s.plate([[132, 66], [140, 40], [148, 18], [130, 30], [124, 52]], 2, robe, { bevel: 5, bulge: 4 });
  s.limb([[88, 66, 9, 2], [82, 40, 8, 2], [76, 18, 6, 1.4]], gold);
  s.limb([[132, 66, 9, 2], [140, 40, 8, 2], [148, 18, 6, 1.4]], gold);
  // head: gaunt, long black hair, an iron crown
  s.limb([[96, 26, 8, 7], [90, 46, 10, 6.4], [90, 66, 20, 5.4], [94, 84, 26, 2]], hair, { dir: 1.57 });
  s.limb([[122, 26, 8, 6.4], [127, 46, 10, 6], [128, 66, 20, 5], [124, 82, 26, 2]], hair, { dir: 1.57 });
  s.limb([[110, 64, 14, 6], [110, 52, 15, 5.4]], skin);
  s.ball(109, 28, 8, 16.5, 17, 14, hair, 1.57);
  head(s, 109, 37, 13, 1.12, skin, { chin: 2.4 });
  s.limb([[98, 26, 25, 3.4], [106, 20, 28, 3.6], [118, 22, 26, 3.4]], hair, { dir: 0.4 });
  s.limb([[95, 25, 24, 2.6], [109, 27, 31, 2.8], [124, 24, 24, 2.6]], plate);
  for (const [x, y, z, a, b] of [[95, 23, 22, 88, 4], [102, 23, 27, 99, -2], [110, 24, 30, 111, -7], [118, 23, 27, 122, -2], [124, 22, 22, 132, 4]]) spike(s, x, y, z, 3.2, a, b, plate, 0.03);
  s.soften(1, 3);
  const glow = new PadCanvas(s.w, s.h);
  const p = s.render({ glow, contrast: 1.14 });
  face(p, 109, 37, 1.18, { eye: 0xff3050, brow: 0x1a1422, glow, mood: 'sneer', mouth: 0x5a2040 });
  // hollow cheeks, a narrow beard
  for (const [x, y] of [[101, 44], [119, 44]]) for (let i = 0; i < 6; i++) p.px(x + (i & 1), y + i, mix(p.get(x + (i & 1), y + i) ?? 0, 0x5a4060, 0.45));
  p.poly([[108, 50], [115, 50], [113, 58], [111, 62], [109, 57]], 0x2a2234);
  p.line(110, 51, 111, 59, 0x4a4058);
  const vio = 0xa050ff;
  for (const q of [p, glow]) {
    q.ellipse(110, 27, 2, 2.4, 0xff4060);
    q.ellipse(110, 111, 3, 3.4, vio);
    q.px(109, 110, 0xffffff);
  }
  // runes on the red panel
  for (const [y, f] of [[128, 0], [148, 1], [170, 2], [194, 0]])
    for (const q of [p, glow]) {
      const c = 0xff9050;
      if (f === 0) q.line(110, y - 6, 115, y, c), q.line(115, y, 110, y + 6, c), q.line(110, y + 6, 105, y, c), q.line(105, y, 110, y - 6, c), q.px(110, y, c);
      else if (f === 1) q.line(110, y - 6, 110, y + 6, c), q.line(106, y - 3, 110, y, c), q.line(114, y - 3, 110, y, c), q.line(107, y + 5, 113, y + 5, c);
      else q.line(105, y - 5, 115, y + 5, c), q.line(115, y - 5, 105, y + 5, c), q.line(105, y - 5, 115, y - 5, c);
    }
  orb([p, glow], 180, 21, 10, vio);
  // the dark in his hand: a black heart in a violet ring
  orb([p, glow], 32, 44, 10, vio);
  p.ellipse(32, 44, 5.4, 5.4, 0x0c0414);
  glow.ellipse(32, 44, 5.4, 5.4, 0x0c0414);
  const R = rng(3);
  for (let i = 0; i < 34; i++) {
    const near = i % 2;
    const x = Math.round((near ? 32 : 180) + (R() - 0.5) * 54);
    const y = Math.round((near ? 44 : 22) + (R() - 0.5) * 50);
    if (p.get(x, y) !== null) continue;
    for (const q of [p, glow]) q.rect(x, y, R() < 0.3 ? 2 : 1, R() < 0.3 ? 2 : 1, R() < 0.4 ? 0xe0b0ff : vio);
  }
  return { canvas: p, glow };
}

export const HD4: Record<string, HdArt> = { spider, worm, eye: eyeMon, bandit, sorcerer };
