/** Chapter 6's foes: what is left lying about when everybody's shadow has come off. */
import { PixelCanvas, darken, lighten, shade3 } from '../../engine/pixel';

const INK = 0x0c0a1c;
const PALE = 0xf0ecff;
/** the eyes of things down here: pale, with nothing behind them */
const eye = (p: PixelCanvas, x: number, y: number, r = 2.6) => { p.ellipse(x, y, r + 1, r + 1, 0x8078d0); p.ellipse(x, y, r, r, PALE); };

export const FOE_ART6: Record<string, () => PixelCanvas> = {
  blot() {
    const p = new PixelCanvas(50, 38);
    const C = 0x2c2458;
    p.ellipse(25, 30, 23, 6, darken(C, 0.35));
    p.ellipse(24, 20, 15, 14, shade3(C, 0.45, 0.3));
    for (const [x, y, r] of [[8, 27, 5], [41, 26, 6], [13, 10, 3], [35, 7, 2.6], [44, 14, 1.8]]) p.ellipse(x, y, r, r, shade3(C, 0.4, 0.3));
    p.ellipse(18, 11, 5, 2, 0x8070d0);
    eye(p, 20, 19, 3.4); eye(p, 31, 18, 2.6);
    p.poly([[17, 26], [35, 25], [31, 31], [21, 31]], INK);
    p.outline(INK);
    return p;
  },
  boot() {
    const p = new PixelCanvas(46, 48);
    const C = 0x5a4a88;
    p.poly([[10, 6], [28, 4], [29, 26], [42, 31], [44, 41], [9, 42]], (x, y) => ((x + y * 2) % 17 === 0 ? lighten(C, 0.2) : x < 15 ? darken(C, 0.25) : C));
    p.rect(8, 41, 37, 4, 0x2a2048); p.rect(8, 44, 9, 3, 0x2a2048);
    p.poly([[8, 7], [30, 4], [30, 10], [9, 13]], 0x8a7ac0);
    for (let i = 0; i < 4; i++) { p.line(18, 15 + i * 5, 28, 13 + i * 5, 0xe0d8ff); }
    p.line(28, 28, 36, 20, 0xe0d8ff); p.line(28, 28, 37, 27, 0xe0d8ff);
    eye(p, 14, 6, 2.6); eye(p, 23, 5, 2.6);
    p.poly([[30, 36], [44, 36], [43, 40], [32, 40]], INK); for (const x of [32, 36, 40]) p.poly([[x, 36], [x + 3, 36], [x + 1, 39]], PALE);
    p.outline(INK);
    return p;
  },
  stiltcap() {
    const p = new PixelCanvas(54, 62);
    const L = 0x9a90c8;
    for (const [x, d] of [[20, -10], [25, -3], [30, 4], [34, 12]]) { p.line(x, 30, x + d, 46, L, 2); p.line(x + d, 46, x + d * 1.2, 60, darken(L, 0.2), 2); }
    p.ellipse(27, 27, 9, 9, shade3(L, 0.3, 0.3));
    p.poly([[2, 22], [8, 9], [20, 2], [35, 2], [47, 10], [52, 22], [27, 26]], (x, y) => (y > 20 ? 0x3a2a60 : (x * 3 + y * 7) % 41 < 4 ? 0x80e0e0 : 0x7a4aa0));
    for (const [x, y, r] of [[15, 12, 3], [30, 8, 4], [42, 16, 2.6]]) p.ellipse(x, y, r, r * 0.8, 0x98f0e8);
    eye(p, 24, 28, 2.4); eye(p, 32, 28, 2.4); p.line(25, 33, 31, 33, INK);
    p.outline(INK);
    return p;
  },
  // nobody in it
  emptycoat() {
    const p = new PixelCanvas(56, 66);
    const C = 0x4a5088;
    p.poly([[16, 14], [40, 14], [48, 60], [40, 56], [34, 63], [27, 56], [20, 63], [14, 56], [7, 61]], (x, y) => (Math.abs(x - 28) < 2 ? darken(C, 0.45) : (x + y) % 13 === 0 ? lighten(C, 0.15) : x < 20 ? darken(C, 0.25) : C));
    p.poly([[17, 16], [6, 34], [2, 50], [9, 51], [15, 36], [22, 26]], darken(C, 0.12)); p.poly([[39, 16], [48, 30], [54, 44], [48, 48], [41, 36], [34, 26]], lighten(C, 0.08));
    p.poly([[14, 16], [20, 4], [28, 12], [36, 4], [43, 16], [28, 24]], 0x7078b0);
    p.ellipse(28, 12, 7, 6, INK); eye(p, 25, 11, 1.6); eye(p, 32, 11, 1.6);
    for (const y of [30, 38, 46]) p.ellipse(32, y, 1.6, 1.6, 0xe8c860);
    p.poly([[28, 1], [26, 4], [28, 6], [31, 3]], 0xc0b8e8);
    p.outline(INK);
    return p;
  },
  coldcandle() {
    const p = new PixelCanvas(40, 64);
    p.ellipse(20, 58, 16, 5, shade3(0x6a6090, 0.4, 0.3)); p.line(34, 57, 38, 50, 0x6a6090, 3);
    p.rect(13, 28, 15, 28, 0xc8c4e8); p.rect(13, 28, 4, 28, 0x908cc0); p.rect(25, 28, 3, 28, 0xe8e6fa);
    for (const [x, h] of [[13, 10], [18, 16], [24, 8]]) p.ellipse(x + 1, 30 + h, 2.4, 4, 0xe0def6);
    p.poly([[20, 0], [28, 13], [27, 23], [20, 28], [13, 23], [12, 14]], 0x2a1c60); p.poly([[20, 7], [25, 16], [20, 25], [15, 17]], 0x6048c0); p.ellipse(20, 20, 2.6, 4, 0xa898ff);
    eye(p, 17, 38, 2.2); eye(p, 25, 38, 2.2); p.ellipse(21, 46, 3, 2.4, INK);
    p.outline(INK);
    return p;
  },
  newt() {
    const p = new PixelCanvas(64, 40);
    const C = 0x3a7a8a;
    for (let i = 0; i < 12; i++) p.ellipse(4 + i * 2.2, 20 + Math.sin(i / 2.2) * 5, 1.6 + i * 0.35, 1.6 + i * 0.35, shade3(C, 0.35, 0.3));
    for (const x of [27, 42]) { p.line(x, 26, x - 5, 35, darken(C, 0.3), 3); p.line(x + 4, 27, x + 6, 36, C, 3); }
    p.ellipse(35, 22, 13, 8, shade3(C, 0.4, 0.3)); p.ellipse(36, 27, 10, 3, 0x9ad8d0);
    p.ellipse(51, 18, 10, 8, shade3(lighten(C, 0.08), 0.4, 0.3)); p.line(46, 23, 60, 22, INK);
    for (const x of [27, 34, 41]) p.poly([[x - 3, 15], [x, 7], [x + 3, 15]], 0x7ae0d0);
    // its own small lamp, on a stalk
    p.line(50, 11, 55, 3, C); p.ellipse(57, 3, 3, 3, 0xffe8a0); p.px(57, 2, 0xffffff);
    eye(p, 53, 15, 2.8); p.px(54, 15, INK);
    p.outline(INK);
    return p;
  },
  snuffer() {
    const p = new PixelCanvas(96, 112);
    const B = 0xb08a48;
    for (const [a, b, c, d] of [[34, 62, 14, 108], [44, 62, 38, 110], [52, 60, 66, 109]]) { p.line(a, b, (a + c) / 2 - 6, (b + d) / 2, 0x3a3464, 5); p.line((a + c) / 2 - 6, (b + d) / 2, c, d, 0x2c2650, 4); }
    p.poly([[30, 26], [52, 22], [58, 66], [28, 70]], (x, y) => ((x * 2 + y) % 11 < 1 ? 0x5a5290 : 0x342c60));
    p.line(50, 26, 66, 14, 0x342c60, 9); p.line(66, 14, 78, 30, 0x342c60, 7);
    p.poly([[74, 26], [84, 28], [95, 62], [58, 62]], (x, y) => (y > 57 ? darken(B, 0.35) : x < 72 ? darken(B, 0.2) : x > 84 ? lighten(B, 0.3) : B)); p.ellipse(77, 63, 17, 4, INK);
    p.ellipse(79, 26, 5, 4, lighten(B, 0.25));
    p.ellipse(71, 64, 2.4, 2, PALE); p.ellipse(82, 64, 2.4, 2, PALE);
    p.line(34, 32, 14, 52, 0x3a3464, 5); p.line(14, 52, 22, 74, 0x3a3464, 4); p.line(50, 40, 62, 74, 0x3a3464, 4);
    p.line(14, 74, 32, 76, B, 2); p.line(20, 76, 26, 88, B, 2);
    p.outline(INK);
    return p;
  },
  inkwell() {
    const p = new PixelCanvas(112, 84);
    const G = 0x4a5a98;
    p.ellipse(60, 74, 50, 9, 0x140e30);
    p.poly([[10, 34], [18, 22], [58, 16], [72, 28], [74, 56], [60, 70], [20, 72], [10, 60]], (x, y) => (x + y < 58 ? lighten(G, 0.35) : (x * 5 + y * 3) % 37 < 3 ? lighten(G, 0.15) : G));
    p.ellipse(74, 42, 9, 17, 0x8a98d0); p.ellipse(76, 42, 6, 13, INK);
    p.poly([[74, 32], [96, 38], [108, 58], [106, 74], [84, 76], [80, 56]], (x, y) => ((x * 2 + y) % 23 < 2 ? 0x5a48a8 : 0x1c1444));
    p.ellipse(92, 50, 5, 5, 0x8078d0); p.ellipse(92, 50, 4, 4, PALE); p.ellipse(101, 58, 3.4, 3.4, PALE); p.ellipse(88, 62, 2.6, 2.6, PALE);
    p.poly([[86, 68], [106, 66], [100, 74], [90, 74]], INK);
    p.poly([[36, 18], [28, 0], [34, 2], [44, 16]], 0xd8d0f0); p.line(40, 18, 30, 2, 0x9088b8);
    p.ellipse(40, 46, 12, 9, 0xe8e0c8); p.line(33, 44, 47, 44, INK); p.line(33, 48, 44, 48, INK);
    p.outline(INK);
    return p;
  },
  understudy() {
    const p = new PixelCanvas(88, 108);
    p.poly([[32, 44], [56, 44], [70, 102], [54, 98], [46, 105], [36, 98], [20, 104]], (x, y) => ((x - 44) * 8 / (y - 20) % 2 < 0.5 ? 0x7a2a5a : 0x4a1c48));
    p.poly([[32, 48], [12, 60], [4, 78], [11, 81], [22, 66], [36, 60]], 0x6a2450); p.poly([[56, 48], [74, 40], [83, 24], [77, 20], [66, 34], [54, 42]], 0x8a3464);
    p.ellipse(8, 82, 4, 4, 0xb0a4d8); p.ellipse(81, 20, 4, 4, 0xb0a4d8);
    p.poly([[30, 44], [44, 38], [58, 44], [52, 54], [36, 54]], 0xe8dcf8);
    p.ellipse(44, 32, 11, 12, shade3(0xc8bce8, 0.25, 0.25));
    // nine hats
    for (const [y, w, c] of [[21, 17, 0x3a3a70], [17, 14, 0xc04858], [13, 16, 0x4a8a6a], [9, 12, 0xe0b048], [5, 9, 0x5a4a98]] as const) { p.rect(44 - w, y, w * 2, 2, darken(c, 0.2)); p.rect(44 - Math.round(w * 0.6), y - 3, Math.round(w * 1.2), 3, c); }
    p.outline(INK);
    return p;
  },
  sunshade() {
    const p = new PixelCanvas(120, 112);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; const r = i % 2 ? 54 : 44; const at = (d: number, q: number): [number, number] => [60 + Math.cos(a + d) * q, 55 + Math.sin(a + d) * q]; p.poly([at(-0.1, 33), at(0.16, r), at(0.12, 33)], i % 3 ? 0x7058d8 : 0xb0a0ff); }
    p.ellipse(60, 55, 38, 38, 0xe8e0ff); p.ellipse(60, 55, 35, 35, 0x9078f0); p.ellipse(60, 55, 32, 32, (nx, ny) => (nx * nx + ny * ny > 0.8 ? 0x2a1c60 : 0x08061a));
    p.poly([[38, 56], [48, 46], [60, 43], [72, 46], [82, 56], [72, 64], [60, 67], [48, 64]], 0xd8d0ff); p.ellipse(60, 55, 9, 10, 0x4830b0); p.ellipse(60, 55, 5, 7, INK); p.ellipse(57, 51, 2, 2, 0xffffff);
    p.outline(INK);
    return p;
  },
};
