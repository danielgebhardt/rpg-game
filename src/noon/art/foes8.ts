/** Chapter 8's foes: what lives where the light never came, and what lives aboard the Moon. */
import { PixelCanvas, darken, lighten, shade3 } from '../../engine/pixel';

const INK = 0x0c0e20;
const GLOW = 0xffe08a;

export const FOE_ART8: Record<string, () => PixelCanvas> = {
  // a jellyfish with a lamp in it
  lampjelly() {
    const p = new PixelCanvas(56, 68);
    for (let i = 0; i < 9; i++) { let x = 10 + i * 4.5; for (let y = 28; y < 60 - (i % 3) * 5; y++) { p.rect(Math.round(x + Math.sin(y / 4 + i) * 2.5), y, i % 2 ? 1 : 2, 1, i % 2 ? 0x70c8e8 : 0xa890f0); } }
    p.ellipse(28, 20, 25, 18, shade3(0x5a7ae0, 0.3, 0.45)); p.rect(3, 24, 50, 6, 0x4a60c8);
    for (let i = 0; i < 7; i++) p.ellipse(6 + i * 7.4, 30, 4, 3, i % 2 ? 0x8aa8ff : 0x6a86e8);
    p.ellipse(28, 20, 10, 9, 0xffb850); p.ellipse(28, 20, 7, 6, GLOW); p.ellipse(28, 19, 4, 3, 0xffffff);
    p.ellipse(16, 10, 5, 3, 0xd8e4ff); for (const x of [20, 36]) { p.ellipse(x, 26, 2.6, 3, INK); p.px(x + 1, 25, 0xffffff); }
    p.outline(INK);
    return p;
  },
  // somebody's lost glove, and what grew in it
  barnacler() {
    const p = new PixelCanvas(66, 64);
    const C = 0x3a7a78;
    p.poly([[12, 62], [52, 62], [56, 34], [44, 26], [20, 26], [8, 36]], (x, y) => ((x * 3 + y * 5) % 19 < 3 ? darken(C, 0.3) : x < 20 ? darken(C, 0.25) : x > 46 ? lighten(C, 0.2) : C));
    for (const [x, y, w] of [[10, 10, 8], [22, 2, 9], [34, 1, 9], [46, 7, 8]] as const) { p.poly([[x, y + 6], [x + w, y + 6], [x + w + 1, 34], [x + 1, 34]], (q) => (q < x + 2 ? darken(C, 0.3) : q > x + w - 3 ? lighten(C, 0.25) : C)); p.ellipse(x + w / 2, y + 6, w / 2, 5, lighten(C, 0.1)); }
    p.poly([[52, 36], [64, 24], [66, 32], [56, 50]], lighten(C, 0.12));
    for (const [x, y, r] of [[18, 40, 5], [28, 50, 6], [44, 54, 4], [14, 54, 4], [40, 32, 4], [26, 14, 3], [48, 18, 3]] as const) { p.ellipse(x, y, r, r * 0.9, 0xe0d8c8); p.ellipse(x, y, r * 0.5, r * 0.4, INK); }
    p.ellipse(38, 43, 6, 6, 0xfff4c0); p.ellipse(40, 43, 2.6, 4, INK); p.px(39, 41, 0xffffff);
    p.poly([[4, 60], [58, 58], [60, 64], [4, 64]], 0x6a4a34);
    p.outline(INK);
    return p;
  },
  drownedbell() {
    const p = new PixelCanvas(60, 72);
    const C = 0x3f9a80;
    p.line(30, 0, 30, 10, 0x6a4a34, 4); p.ellipse(30, 10, 8, 5, darken(C, 0.2));
    p.poly([[20, 12], [40, 12], [46, 38], [56, 52], [4, 52], [14, 38]], (x, y) => ((x * 7 + y * 3) % 23 < 4 ? 0x9a7a3a : x < 20 ? darken(C, 0.35) : x > 42 ? lighten(C, 0.3) : C));
    p.rect(4, 50, 52, 5, lighten(C, 0.15)); p.rect(12, 38, 36, 2, darken(C, 0.4));
    p.ellipse(30, 57, 6, 6, shade3(0x8a7050, 0.3, 0.3)); for (const x of [14, 22, 40, 47]) p.line(x, 55, x + (x % 3) - 1, 66, 0x4a7a3a, 2);
    for (const x of [23, 37]) { p.ellipse(x, 28, 4, 5, INK); p.ellipse(x, 28, 2, 3, 0x90f0e0); }
    p.poly([[22, 43], [38, 43], [34, 48], [26, 48]], INK);
    p.outline(INK);
    return p;
  },
  nightgull() {
    const p = new PixelCanvas(76, 56);
    const C = 0x343c68;
    p.poly([[34, 28], [20, 10], [2, 2], [8, 20], [22, 34]], (x, y) => ((x + y) % 6 < 1 ? darken(C, 0.3) : C)); p.poly([[36, 26], [44, 4], [60, 0], [56, 18], [46, 32]], (x, y) => ((x - y + 90) % 6 < 1 ? darken(C, 0.2) : lighten(C, 0.12)));
    p.ellipse(36, 34, 17, 10, shade3(0x5a6498, 0.35, 0.3)); p.poly([[22, 34], [4, 42], [10, 46], [26, 42]], C);
    p.ellipse(54, 26, 9, 8, 0x6a74a8); p.poly([[61, 23], [76, 27], [70, 32], [61, 31]], 0xe8b040); p.px(70, 31, 0xc04030);
    p.ellipse(56, 24, 3.6, 3.6, 0xfff0a0); p.ellipse(57, 24, 1.6, 2, INK);
    p.line(34, 43, 32, 53, 0xe8b040, 2); p.line(42, 43, 44, 53, 0xe8b040, 2);
    p.outline(INK);
    return p;
  },
  // round, soft, and doesn't know its own weight
  mooncalf() {
    const p = new PixelCanvas(76, 62);
    const C = 0xd4d8ec;
    for (const x of [16, 28, 46, 57]) { p.rect(x, 42, 8, 16, darken(C, 0.18)); p.rect(x, 56, 8, 4, 0x5a5c80); }
    p.ellipse(36, 32, 30, 19, (x, y) => (Math.hypot(x - 24, (y - 28) * 1.1) < 7 || Math.hypot(x - 42, y - 38) < 5 || Math.hypot(x - 38, y - 20) < 4 ? 0xa4a8c8 : y > 42 ? darken(C, 0.15) : y < 20 ? lighten(C, 0.5) : C));
    p.ellipse(62, 24, 13, 12, shade3(C, 0.2, 0.4)); p.ellipse(68, 30, 7, 5, 0xf0c8d0); p.px(66, 30, INK); p.px(71, 30, INK);
    p.poly([[52, 14], [46, 4], [58, 10]], 0xf4ecc0); p.poly([[66, 12], [70, 0], [72, 13]], 0xf4ecc0); p.ellipse(50, 20, 5, 3, 0xb8bcd8);
    p.ellipse(61, 22, 2.6, 3.4, INK); p.px(62, 20, 0xffffff); p.ellipse(70, 22, 2, 3, INK); p.px(71, 20, 0xffffff);
    p.line(7, 26, 2, 42, 0xb8bcd8, 2); p.ellipse(2, 43, 2.6, 3, GLOW);
    p.outline(INK);
    return p;
  },
  dustling() {
    const p = new PixelCanvas(54, 50);
    const C = 0x9a98b8;
    for (let i = 0; i < 26; i++) { const a = i * 2.4; const r = 12 + (i % 4) * 3.4; p.ellipse(27 + Math.cos(a) * r, 26 + Math.sin(a) * r * 0.86, 6.5, 5.6, i % 3 ? (i % 2 ? lighten(C, 0.15) : darken(C, 0.12)) : lighten(C, 0.35)); }
    p.ellipse(27, 26, 14, 12, C);
    for (const [x, r] of [[20, 5], [35, 6]] as const) { p.ellipse(x, 23, r, r, 0xffffff); p.ellipse(x + 1, 24, r * 0.5, r * 0.6, INK); }
    p.poly([[20, 34], [36, 33], [28, 39]], INK); p.rect(24, 34, 3, 2, 0xffffff);
    p.line(8, 10, 14, 16, 0xe8c040, 1); p.ellipse(7, 9, 2, 2, 0xe8c040); p.line(44, 40, 51, 45, 0xe05868, 2);
    p.outline(INK);
    return p;
  },
  craterling() {
    const p = new PixelCanvas(64, 62);
    const C = 0x8a8eb0;
    p.poly([[4, 58], [10, 34], [20, 20], [44, 20], [54, 34], [60, 58]], (x, y) => ((x * 5 + y * 7) % 29 < 4 ? darken(C, 0.25) : x < 18 ? darken(C, 0.3) : x > 46 ? lighten(C, 0.22) : C));
    p.ellipse(32, 22, 21, 11, lighten(C, 0.35)); p.ellipse(32, 23, 17, 8.5, darken(C, 0.5));
    p.ellipse(32, 17, 13, 14, shade3(0xf8f4e8, 0.25, 0.3)); p.ellipse(35, 16, 7, 8, 0x5a78e0); p.ellipse(36, 16, 4, 5, INK); p.ellipse(33, 12, 2, 2, 0xffffff);
    for (const [x, y, r] of [[14, 48, 5], [46, 44, 6], [30, 52, 4]] as const) { p.ellipse(x, y, r, r * 0.7, lighten(C, 0.25)); p.ellipse(x, y + 1, r * 0.7, r * 0.45, darken(C, 0.4)); }
    p.outline(INK);
    return p;
  },
  lamplure() {
    const p = new PixelCanvas(116, 96);
    const C = 0x2c4a78;
    p.poly([[20, 40], [0, 24], [6, 52], [0, 78], [22, 62]], darken(C, 0.2)); p.ellipse(56, 56, 42, 32, shade3(C, 0.4, 0.25));
    p.poly([[62, 34], [106, 42], [112, 60], [96, 82], [64, 78]], 0x140818);
    for (let i = 0; i < 7; i++) { p.poly([[64 + i * 7, 37 + i], [70 + i * 7, 38 + i], [67 + i * 7, 52]], 0xf0ecd0); p.poly([[64 + i * 6, 80 - i], [70 + i * 6, 80 - i], [67 + i * 6, 64]], 0xf0ecd0); }
    p.ellipse(56, 36, 8, 8, 0xd8f0a0); p.ellipse(58, 36, 3, 5, INK); p.line(50, 26, 62, 6, 0x5a78a8, 3); p.line(62, 6, 96, 6, 0x5a78a8, 2);
    p.ellipse(100, 16, 11, 11, 0xff9030); p.ellipse(100, 16, 8, 8, GLOW); p.ellipse(100, 15, 4, 4, 0xffffff);
    p.outline(INK);
    return p;
  },
  wrecklight() {
    const p = new PixelCanvas(92, 118);
    for (const s of [-1, 1]) { p.line(46 + s * 10, 84, 46 + s * 24, 98, 0x6a4a34, 7); p.line(46 + s * 24, 98, 46 + s * 18, 114, 0x6a4a34, 7); }
    p.poly([[32, 34], [60, 34], [68, 88], [24, 88]], (x, y) => (Math.floor((y - 34) / 11) % 2 ? 0xb03a3a : x < 34 ? 0xb8b4b0 : 0xe8e4dc));
    p.rect(26, 30, 40, 5, 0x4a4050); p.rect(32, 12, 28, 18, GLOW); p.ellipse(46, 21, 7, 7, 0xffffff); p.poly([[28, 12], [64, 12], [46, 0]], 0x5a4a6a);
    p.poly([[60, 14], [92, 4], [92, 36], [60, 27]], 0xffe8a0); p.rect(40, 66, 12, 22, INK); for (const x of [38, 54]) p.ellipse(x, 48, 3, 4, INK);
    p.outline(INK);
    return p;
  },
  moonhare() {
    const p = new PixelCanvas(84, 112);
    const C = 0xe8ecfa;
    p.poly([[34, 34], [22, 2], [30, 0], [42, 32]], C); p.poly([[44, 32], [48, 0], [56, 2], [52, 34]], C); p.poly([[36, 30], [27, 6], [30, 6], [40, 30]], 0xf0b8c8);
    p.ellipse(44, 42, 15, 13, shade3(C, 0.25, 0.4)); p.ellipse(50, 40, 3, 4, 0xc83858); p.px(51, 38, 0xffffff); p.ellipse(58, 46, 2, 2, 0xe88aa0);
    p.ellipse(40, 76, 21, 25, shade3(C, 0.3, 0.3)); p.poly([[24, 58], [56, 58], [62, 92], [20, 92]], 0x3a4a90); p.rect(20, 74, 42, 5, 0xe8c048);
    p.ellipse(30, 102, 15, 6, C); p.ellipse(56, 104, 15, 6, C); p.line(56, 64, 74, 50, C, 7); p.line(74, 28, 74, 76, 0x9a6a40, 5); p.ellipse(74, 28, 6, 8, 0xb88050); p.ellipse(74, 76, 6, 8, 0xb88050);
    p.outline(INK);
    return p;
  },
  darkmoon() {
    const p = new PixelCanvas(108, 112);
    p.ellipse(54, 54, 52, 52, 0xc8d0f0); p.ellipse(62, 54, 47, 49, 0x1a1c40);
    p.poly([[54, 44], [72, 54], [88, 108], [20, 108], [36, 54]], 0x2a2c5c); p.ellipse(54, 36, 14, 15, 0x3a3e78); p.ellipse(54, 28, 15, 9, 0x9aa4d8);
    for (const x of [49, 60]) { p.ellipse(x, 38, 2.6, 3.2, 0xe8f0ff); } p.line(50, 46, 58, 46, 0x9aa4d8);
    p.line(38, 60, 18, 72, 0x2a2c5c, 7); p.line(70, 60, 90, 70, 0x2a2c5c, 7); p.ellipse(16, 74, 4, 4, 0x9aa4d8); p.ellipse(92, 72, 4, 4, 0x9aa4d8);
    p.outline(INK);
    return p;
  },
};
