/** Chapter 7's foes: a very grand house with nobody in its clothes, and what the dark was full of when one was small. */
import { PixelCanvas, darken, lighten, shade3 } from '../../engine/pixel';

const INK = 0x141022;
const GOLD = 0xe8c048;

export const FOE_ART7: Record<string, () => PixelCanvas> = {
  // a coat, a wig and a tray, and a gap where the neck goes
  footman() {
    const p = new PixelCanvas(54, 70);
    const C = 0x3a5aa8;
    p.poly([[18, 24], [38, 24], [43, 52], [34, 50], [28, 54], [21, 50], [12, 53]], (x) => (Math.abs(x - 28) < 3 ? 0xf0e8d0 : x < 19 ? darken(C, 0.25) : x > 37 ? lighten(C, 0.2) : C));
    p.rect(19, 50, 7, 14, 0xf4f0e4); p.rect(30, 50, 7, 14, 0xf4f0e4); p.rect(17, 63, 10, 4, INK); p.rect(29, 63, 10, 4, INK);
    p.poly([[18, 25], [8, 36], [10, 46], [15, 45], [15, 38], [22, 32]], darken(C, 0.1));
    p.poly([[37, 25], [46, 32], [48, 20], [44, 19], [42, 26]], lighten(C, 0.1));
    p.ellipse(12, 48, 3, 3, 0xffffff); p.ellipse(46, 18, 3, 3, 0xffffff);
    p.ellipse(46, 14, 8, 2.6, 0xc8d0dc); p.ellipse(46, 13, 6, 1.6, 0xf4f8ff); p.ellipse(46, 10, 4, 3, GOLD);
    p.rect(17, 24, 6, 2, GOLD); p.rect(34, 24, 6, 2, GOLD); for (const y of [30, 36, 42]) { p.ellipse(24, y, 1.2, 1.2, GOLD); p.ellipse(33, y, 1.2, 1.2, GOLD); }
    // the wig, floating
    p.ellipse(28, 11, 10, 8, shade3(0xf4f0f4, 0.25, 0.2)); p.ellipse(18, 15, 4, 3, 0xe0dce8); p.ellipse(38, 15, 4, 3, 0xffffff);
    p.ellipse(28, 15, 6, 5, INK); p.ellipse(26, 14, 1.3, 1.6, 0xffe890); p.ellipse(31, 14, 1.3, 1.6, 0xffe890);
    p.outline(INK);
    return p;
  },
  hedgehound() {
    const p = new PixelCanvas(66, 50);
    const C = 0x3a7838;
    const leaf = (x: number, y: number) => ((x * 7 + y * 5) % 11 < 3 ? lighten(C, 0.25) : (x * 3 + y * 11) % 13 < 3 ? darken(C, 0.35) : C);
    for (const [x, d] of [[14, -3], [22, 0], [40, 0], [48, 4]]) { p.rect(x + d, 32, 5, 15, 0x5a4028); p.ellipse(x + d + 2, 33, 5, 6, leaf); }
    p.ellipse(30, 24, 21, 10, leaf); p.ellipse(16, 24, 10, 10, leaf); p.ellipse(44, 21, 10, 10, leaf);
    p.line(8, 20, 3, 8, 0x5a4028, 2); p.ellipse(3, 7, 4, 4, leaf);
    p.ellipse(53, 13, 9, 8, leaf); p.poly([[56, 11], [66, 14], [65, 20], [54, 20]], leaf); p.poly([[46, 10], [42, 0], [52, 6]], leaf);
    p.line(56, 18, 65, 18, INK); for (const x of [58, 61, 64]) p.px(x, 19, 0xf4e8c0);
    p.ellipse(55, 11, 2, 2, 0xffe080); p.px(56, 11, INK);
    for (const [x, y] of [[20, 18], [34, 20], [44, 28], [12, 26]]) p.ellipse(x, y, 1.8, 1.8, 0xf4b8c8);
    p.outline(INK);
    return p;
  },
  candelabra() {
    const p = new PixelCanvas(58, 72);
    p.ellipse(29, 65, 15, 5, shade3(GOLD, 0.45, 0.3)); for (const x of [18, 40]) p.poly([[x - 4, 65], [x + 4, 65], [x, 71]], darken(GOLD, 0.3));
    p.rect(26, 34, 7, 30, GOLD); p.rect(26, 34, 2, 30, darken(GOLD, 0.35)); p.rect(31, 34, 2, 30, lighten(GOLD, 0.4));
    p.ellipse(29, 44, 9, 9, shade3(GOLD, 0.4, 0.4));
    for (const s of [-1, 1]) { p.line(29, 38, 29 + s * 14, 40, GOLD, 3); p.line(29 + s * 14, 40, 29 + s * 20, 28, GOLD, 3); p.ellipse(29 + s * 20, 27, 6, 2.4, lighten(GOLD, 0.2)); }
    p.ellipse(29, 33, 7, 2.6, lighten(GOLD, 0.2));
    for (const [x, y] of [[9, 13], [49, 13], [29, 18]]) {
      p.rect(x - 3, y, 6, 14, 0xf8f0e0); p.rect(x - 3, y, 2, 14, 0xd0c4b8); p.ellipse(x + 2, y + 3, 1.4, 4, 0xffffff);
      p.ellipse(x, y - 6, 4, 6, 0xff8830); p.ellipse(x, y - 5, 2.4, 4, 0xffe070); p.ellipse(x, y - 3.4, 1.2, 1.8, 0xffffff);
    }
    p.ellipse(25, 43, 2, 2.6, INK); p.ellipse(33, 43, 2, 2.6, INK); p.poly([[24, 48], [34, 48], [29, 51]], INK);
    p.outline(INK);
    return p;
  },
  gloves() {
    const p = new PixelCanvas(68, 50);
    const W = 0xf4f2f8;
    const S = 0xc4c0d8;
    // one points, the other beckons
    p.poly([[4, 16], [18, 10], [30, 13], [32, 28], [18, 34], [6, 28]], (_x, y) => (y > 25 ? S : W));
    p.rect(28, 13, 17, 5, W); p.ellipse(45, 15, 3, 2.6, W); for (const y of [19, 24, 28]) p.ellipse(31, y, 5, 2.6, y > 25 ? S : W);
    p.poly([[14, 12], [20, 1], [25, 3], [22, 13]], W); p.poly([[0, 14], [7, 12], [9, 32], [2, 34]], GOLD);
    for (const x of [13, 18, 23]) p.line(x, 16, x + 1, 24, S);
    p.poly([[36, 36], [48, 28], [58, 32], [60, 42], [50, 48], [38, 46]], (_x, y) => (y > 43 ? S : W));
    for (const [x, y] of [[59, 28], [64, 33], [65, 39]]) p.ellipse(x, y, 5, 2.8, W);
    p.poly([[44, 31], [46, 21], [51, 21], [52, 31]], W); p.poly([[32, 35], [39, 34], [41, 48], [34, 48]], GOLD);
    p.outline(INK);
    return p;
  },
  // a wardrobe, on its feet
  bump() {
    const p = new PixelCanvas(62, 76);
    const C = 0x6a4a78;
    p.poly([[8, 12], [54, 12], [56, 66], [6, 66]], (x, y) => ((x + Math.sin(y / 5) * 2) % 9 < 1 ? darken(C, 0.25) : x < 14 ? darken(C, 0.3) : C));
    p.poly([[4, 12], [31, 1], [58, 12], [58, 16], [4, 16]], lighten(C, 0.2)); p.ellipse(31, 9, 4, 3, GOLD);
    for (const x of [10, 44]) { p.poly([[x, 66], [x + 8, 66], [x + 11, 74], [x - 3, 74]], darken(C, 0.35)); for (const d of [0, 4, 8]) p.poly([[x + d - 2, 74], [x + d + 1, 71], [x + d + 2, 75]], 0xf0e8d0); }
    // the doors aren't shut
    p.poly([[22, 18], [40, 18], [42, 62], [20, 62]], 0x080612);
    p.poly([[8, 17], [21, 21], [19, 60], [8, 64]], lighten(C, 0.1)); p.poly([[54, 17], [41, 21], [43, 60], [54, 64]], lighten(C, 0.18));
    p.ellipse(18, 40, 1.6, 2.4, GOLD); p.ellipse(44, 40, 1.6, 2.4, GOLD);
    for (const [x, y, r] of [[27, 28, 3.4], [36, 27, 3.4]]) { p.ellipse(x, y, r, r, 0xfff0a0); p.ellipse(x + 1, y, 1, 2, INK); }
    for (let i = 0; i < 4; i++) { p.poly([[22 + i * 5, 40], [27 + i * 5, 40], [24.5 + i * 5, 46]], 0xf4ecd8); p.poly([[22 + i * 5, 56], [27 + i * 5, 56], [24.5 + i * 5, 50]], 0xf4ecd8); }
    p.poly([[27, 48], [36, 48], [40, 62], [30, 66]], 0xc05070);
    p.outline(INK);
    return p;
  },
  draught() {
    const p = new PixelCanvas(60, 58);
    // a curtain with a cold face in it
    p.poly([[14, 14], [24, 4], [40, 4], [52, 14], [56, 32], [46, 40], [40, 52], [32, 42], [22, 55], [18, 40], [4, 48], [10, 30]], (x, y) => { const f = Math.sin((x + y * 0.35) / 2.4); return f > 0.5 ? 0xe8f4ff : f < -0.5 ? 0x7a98d0 : 0xa8c4ec; });
    for (const [x, y] of [[27, 19], [41, 18]]) { p.ellipse(x, y, 4, 5, 0x243060); p.ellipse(x + 1, y + 1, 1.6, 2, 0xffffff); }
    p.ellipse(35, 30, 4, 5, 0x243060);
    for (const [x, y, l] of [[44, 29, 13], [47, 24, 11], [45, 34, 9]]) { p.line(x, y, x + l, y - 1, 0xe8f8ff); p.px(x + l + 1, y - 3, 0xe8f8ff); }
    p.rect(12, 3, 42, 2, GOLD); for (const x of [18, 26, 34, 42, 49]) p.ellipse(x, 5, 2, 2, GOLD);
    p.outline(0x182048);
    return p;
  },
  underbed() {
    const p = new PixelCanvas(72, 52);
    // the bed goes where it goes
    p.ellipse(36, 42, 34, 9, 0x0a0818);
    for (const [x, y] of [[8, 46], [20, 50], [50, 50], [64, 46]]) { p.line(x < 36 ? x + 8 : x - 8, 38, x, y, 0x2c2450, 4); for (const d of [-2, 1, 4]) p.px(x + d, y + 1, 0xf0e8d0); }
    p.ellipse(36, 34, 28, 10, 0x1c1638);
    p.poly([[2, 16], [70, 16], [70, 27], [66, 32], [60, 27], [54, 33], [47, 27], [40, 33], [33, 27], [26, 33], [19, 27], [12, 32], [2, 27]], (x, y) => ((x >> 3) + (y >> 3)) % 2 ? 0xd87888 : 0xf0dcc8);
    p.rect(2, 10, 68, 7, 0xf4f0f4); p.ellipse(56, 9, 11, 5, 0xffffff);
    p.rect(66, 0, 4, 34, 0x7a5a48); p.ellipse(68, 0, 3, 3, 0x9a7a60); p.rect(1, 6, 4, 28, 0x7a5a48);
    for (const [x, y, r] of [[24, 36, 3], [33, 37, 4], [44, 36, 3.4], [52, 38, 2]]) { p.ellipse(x, y, r, r * 0.8, 0xfff0a0); p.ellipse(x + 1, y, r * 0.35, r * 0.6, INK); }
    p.outline(INK);
    return p;
  },
  majordomo() {
    const p = new PixelCanvas(84, 116);
    const C = 0x2c3460;
    p.poly([[28, 40], [56, 40], [60, 76], [68, 108], [54, 96], [46, 80], [38, 80], [28, 98], [14, 108], [24, 74]], (x) => (Math.abs(x - 42) < 5 ? 0xf0ecf8 : x < 32 ? darken(C, 0.2) : C));
    p.rect(33, 78, 7, 34, 0x181c38); p.rect(45, 78, 7, 34, 0x181c38); p.rect(30, 110, 12, 4, INK); p.rect(44, 110, 14, 4, INK);
    p.poly([[28, 42], [14, 60], [20, 78], [26, 74], [22, 60], [32, 52]], C); p.ellipse(23, 78, 4, 4, 0xffffff);
    p.poly([[56, 42], [72, 50], [76, 32], [70, 30], [66, 42]], lighten(C, 0.15)); p.ellipse(73, 28, 4, 4, 0xffffff);
    // the handbell
    p.line(73, 26, 73, 16, 0x5a4028, 3); p.poly([[67, 16], [79, 16], [83, 4], [63, 4]], GOLD);
    // a mantel clock for a head
    p.poly([[26, 36], [58, 36], [55, 14], [42, 4], [29, 14]], 0x8a5a38); p.ellipse(42, 23, 11, 11, 0xf8f0dc); p.line(42, 23, 42, 15, INK, 2); p.line(42, 23, 48, 26, INK, 2); p.ellipse(42, 23, 2, 2, GOLD);
    p.outline(INK);
    return p;
  },
  peacock() {
    const p = new PixelCanvas(120, 108);
    for (let i = 0; i < 13; i++) { const a = -0.15 - (i / 12) * 2.85; const x = 56 + Math.cos(a) * 52; const y = 66 + Math.sin(a) * 58; p.line(56, 70, x, y, 0x2a8a68, 4); p.ellipse(x, y, 7, 8, 0x3aa878); p.ellipse(x, y, 5, 5, GOLD); p.ellipse(x, y, 3, 3, 0x2a48c0); }
    p.ellipse(56, 74, 20, 17, shade3(0x2a60c8, 0.35, 0.4)); p.poly([[60, 70], [76, 60], [76, 34], [68, 32], [62, 50], [50, 62]], 0x3478e0);
    p.ellipse(73, 30, 8, 7, 0x3a80e8); p.poly([[79, 28], [90, 32], [79, 35]], GOLD); p.ellipse(75, 28, 2, 2, 0xffffff); p.px(76, 28, INK);
    p.poly([[66, 24], [66, 14], [70, 19], [74, 12], [77, 19], [82, 15], [80, 25]], GOLD);
    p.line(50, 88, 48, 105, 0xd8a040, 3); p.line(62, 88, 64, 105, 0xd8a040, 3);
    p.outline(INK);
    return p;
  },
  hedgelion() {
    const p = new PixelCanvas(120, 96);
    const C = 0x347034;
    const leaf = (x: number, y: number) => ((x * 7 + y * 5) % 13 < 4 ? lighten(C, 0.22) : (x * 3 + y * 11) % 17 < 4 ? darken(C, 0.35) : C);
    for (const x of [20, 34, 66, 82]) p.poly([[x, 56], [x + 12, 56], [x + 13, 90], [x - 1, 90]], leaf);
    p.ellipse(50, 48, 36, 19, leaf); p.line(16, 44, 5, 22, 0x5a4028, 3); p.ellipse(5, 18, 7, 7, leaf);
    p.ellipse(84, 38, 27, 29, (x, y) => ((x * 5 + y * 3) % 23 < 3 ? 0xe85868 : darken(leaf(x + 60, y), 0.2)));
    p.ellipse(90, 40, 16, 16, leaf); p.ellipse(97, 47, 11, 8, lighten(C, 0.12)); p.poly([[92, 50], [108, 49], [102, 57]], INK);
    p.ellipse(88, 35, 3, 3, 0xffe080); p.ellipse(100, 35, 3, 3, 0xffe080); p.poly([[96, 40], [104, 40], [100, 45]], 0x5a3040);
    p.outline(INK);
    return p;
  },
  firstnight() {
    const p = new PixelCanvas(112, 118);
    p.poly([[56, 4], [82, 18], [100, 56], [110, 112], [90, 104], [74, 114], [56, 106], [38, 115], [20, 104], [2, 112], [14, 52], [32, 16]], (x, y) => ((x * 31 + y * 17) % 97 === 0 ? 0xffffff : y < 40 ? 0x1c1c50 : 0x26266a));
    p.ellipse(56, 34, 20, 20, 0x0c0a24); p.ellipse(49, 32, 4, 5, 0xc8d0ff); p.ellipse(65, 32, 4, 5, 0xc8d0ff);
    p.poly([[30, 60], [14, 78], [20, 88], [40, 72]], 0x34348a); p.poly([[82, 60], [98, 76], [92, 86], [72, 72]], 0x34348a);
    p.ellipse(56, 78, 8, 8, 0xfff0b0); p.ellipse(59, 76, 7, 7, 0x26266a);
    p.outline(INK);
    return p;
  },
};
