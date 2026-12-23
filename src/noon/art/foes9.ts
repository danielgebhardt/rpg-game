/** Chapter 9's foes: things that blew away, and people that the sun has only ever seen from above. */
import { PixelCanvas, darken, lighten, shade3 } from '../../engine/pixel';

const INK = 0x2a2038;
const GILT = 0xf0c048;

/** a face, more or less: two eyes and a temper */
const eyes = (p: PixelCanvas, x: number, y: number, gap: number, r: number, cross = false) => {
  for (const s of [-1, 1]) { p.ellipse(x + s * gap, y, r, r * 1.2, 0xffffff); p.ellipse(x + s * gap + 1, y + 0.6, r * 0.5, r * 0.7, INK); if (cross) p.line(x + s * (gap + r + 1), y - r - 3, x + s * (gap - r), y - r + 1, INK, 2); }
};

export const FOE_ART9: Record<string, () => PixelCanvas> = {
  // a gust of wind with its cheeks full
  gust() {
    const p = new PixelCanvas(72, 60);
    const C = 0xa8c4e8;
    for (const [x, y, r] of [[14, 16, 9], [8, 30, 7], [16, 42, 9], [26, 10, 9]] as const) { p.ellipse(x, y, r, r * 0.8, darken(C, 0.15)); p.ellipse(x - 1, y - 1, r * 0.55, r * 0.4, lighten(C, 0.3)); }
    p.ellipse(34, 28, 24, 21, shade3(C, 0.25, 0.4));
    p.ellipse(44, 36, 10, 8, lighten(C, 0.35)); p.ellipse(22, 36, 8, 7, lighten(C, 0.2));
    eyes(p, 36, 21, 8, 4, true); p.ellipse(56, 35, 4, 5, INK); p.ellipse(56, 35, 2.4, 3, 0x5868a0);
    for (const [y, l] of [[28, 12], [35, 14], [42, 11]] as const) p.line(60, y, 58 + l, y + (y - 35) * 0.4, 0xe8f4ff, 2);
    p.poly([[20, 6], [44, 2], [46, 8], [22, 12]], 0x3a3448); p.poly([[27, 4], [38, 2], [36, -8], [26, -6]], 0x4a4458);
    p.outline(INK);
    return p;
  },
  kitelet() {
    const p = new PixelCanvas(68, 70);
    p.poly([[34, 0], [62, 24], [34, 48], [8, 24]], (x, y) => (x < 34 ? (y < 24 ? 0xe85048 : 0x4898d0) : y < 24 ? 0xf8c040 : 0xe85048));
    p.line(34, 0, 34, 48, 0x6a4428, 2); p.line(8, 24, 62, 24, 0x6a4428, 2);
    eyes(p, 35, 20, 9, 5, true); p.poly([[26, 32], [44, 32], [38, 38], [31, 37]], INK); for (const x of [28, 33, 38]) p.poly([[x, 32], [x + 4, 32], [x + 2, 35]], 0xffffff);
    let x = 34; for (let i = 0; i < 5; i++) { const n = 30 - i * 5 + (i % 2) * 6; p.line(x, 48 + i * 4, n, 52 + i * 4, 0xe8dcc0, 1); p.poly([[n - 5, 49 + i * 4], [n + 5, 55 + i * 4], [n + 5, 49 + i * 4], [n - 5, 55 + i * 4]], i % 2 ? 0xf8c040 : 0x4898d0); x = n; }
    p.outline(INK);
    return p;
  },
  cloudsheep() {
    const p = new PixelCanvas(78, 60);
    const C = 0xf0f2fa;
    for (const x of [20, 30, 44, 53]) { p.rect(x, 42, 5, 15, 0x4a4868); p.rect(x, 55, 6, 3, 0x2c2a44); }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; p.ellipse(36 + Math.cos(a) * 24, 29 + Math.sin(a) * 14, 9, 8, Math.sin(a) > 0.3 ? 0xb8c0dc : Math.sin(a) < -0.4 ? 0xffffff : 0xdce0f0); }
    p.ellipse(36, 29, 25, 14, C); for (const [x, y] of [[26, 24], [40, 30], [30, 34], [46, 22]] as const) { p.ellipse(x, y, 5, 3.4, 0xffffff); p.ellipse(x + 1, y + 2, 4, 2, 0xccd2e8); }
    p.ellipse(64, 24, 10, 11, 0x5a587c); p.ellipse(66, 30, 7, 5, 0x6e6c94); p.poly([[54, 18], [44, 20], [54, 25]], 0x5a587c); p.ellipse(62, 13, 9, 6, 0xffffff);
    eyes(p, 66, 22, 4, 3); p.line(63, 32, 69, 32, INK);
    p.outline(INK);
    return p;
  },
  brolly() {
    const cols = [0x8a2c50, 0xb83a64, 0xd85a80, 0xb83a64, 0x8a2c50];
    const q = new PixelCanvas(72, 76);
    q.line(36, 28, 36, 66, 0x8a5a34, 3); q.line(36, 66, 41, 72, 0x8a5a34, 3); q.line(41, 72, 47, 67, 0x8a5a34, 3);
    for (let i = 0; i < 5; i++) { const [a, b] = [2 + i * 13.6, 2 + (i + 1) * 13.6]; q.poly([[36, 3], [a + (a < 36 ? 4 : -4), 14], [a, 31], [(a + b) / 2, 26], [b, 31], [b + (b < 36 ? 4 : -4), 14]], cols[i]); q.line(36, 3, a, 31, darken(cols[i], 0.35)); }
    q.line(36, 0, 36, 5, 0xc8ccd8, 2);
    eyes(q, 38, 19, 9, 4.6, true); q.poly([[8, 32], [14, 30], [12, 40]], 0x7ab8e8); q.poly([[58, 34], [64, 31], [62, 42]], 0x7ab8e8);
    q.outline(INK);
    return q;
  },
  // the hat is faultless; there isn't anything under it
  courtier() {
    const p = new PixelCanvas(58, 86);
    const C = 0xb83848;
    p.poly([[18, 36], [40, 36], [46, 62], [52, 82], [6, 82], [12, 62]], (x, y) => (x < 16 ? darken(C, 0.3) : x > 42 ? lighten(C, 0.2) : (x + y) % 11 < 1 ? darken(C, 0.12) : C));
    p.rect(6, 78, 46, 4, GILT); p.poly([[27, 38], [32, 38], [33, 80], [26, 80]], 0xf8f0dc); for (const y of [44, 52, 60, 68]) p.ellipse(29.5, y, 2, 2, GILT);
    p.poly([[18, 38], [10, 40], [8, 56], [22, 60], [24, 52], [16, 50]], darken(C, 0.15)); p.poly([[40, 38], [48, 40], [52, 50], [44, 60], [38, 54], [44, 48]], lighten(C, 0.12)); p.ellipse(24, 57, 4, 3, 0xffffff); p.ellipse(41, 58, 4, 3, 0xffffff);
    p.ellipse(29, 35, 13, 4, 0xffffff); p.ellipse(29, 34, 8, 2, 0xc8c0d0);
    p.ellipse(29, 21, 25, 5, C); p.ellipse(29, 20, 23, 3, lighten(C, 0.2)); p.poly([[17, 20], [41, 20], [39, 8], [19, 8]], C); p.ellipse(29, 8, 10, 3, lighten(C, 0.2)); p.rect(17, 16, 24, 3, GILT);
    p.poly([[38, 16], [44, 2], [56, 0], [54, 8], [46, 12]], 0xffffff); p.line(40, 15, 53, 3, 0xd0c8d8);
    p.outline(INK);
    return p;
  },
  fanfare() {
    const p = new PixelCanvas(88, 58);
    p.line(8, 26, 56, 26, darken(GILT, 0.15), 6); p.line(8, 25, 56, 25, lighten(GILT, 0.3), 2);
    p.poly([[50, 22], [64, 16], [80, 4], [80, 46], [64, 36], [50, 30]], (_x, y) => (y < 18 ? lighten(GILT, 0.35) : y > 34 ? darken(GILT, 0.3) : GILT)); p.ellipse(80, 25, 6, 21, darken(GILT, 0.35)); p.ellipse(81, 25, 4, 17, 0x4a2838);
    p.ellipse(28, 33, 14, 9, darken(GILT, 0.25)); p.ellipse(28, 33, 9, 5, 0x6a4a50);
    for (const x of [22, 29, 36]) { p.rect(x, 14, 3, 10, 0xe8e0d0); p.ellipse(x + 1, 13, 3, 2, 0xffffff); }
    p.rect(3, 22, 6, 9, lighten(GILT, 0.2)); p.poly([[14, 30], [48, 30], [46, 54], [38, 48], [31, 56], [24, 48], [16, 54]], (x, y) => (Math.hypot(x - 31, y - 39) < 6 ? 0xf8d860 : 0xc03850));
    eyes(p, 62, 21, 5, 3.6, true);
    p.outline(INK);
    return p;
  },
  sunspot() {
    const p = new PixelCanvas(68, 68);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; const l = i % 2 ? 32 : 27; p.poly([[34 + Math.cos(a - 0.2) * 18, 34 + Math.sin(a - 0.2) * 18], [34 + Math.cos(a) * l, 34 + Math.sin(a) * l], [34 + Math.cos(a + 0.2) * 18, 34 + Math.sin(a + 0.2) * 18]], i % 2 ? 0xf89030 : 0xffc040); }
    p.ellipse(34, 34, 21, 21, 0xffb038); p.ellipse(32, 31, 17, 16, 0xffd860); p.ellipse(34, 35, 14, 13, 0x6a2a20); p.ellipse(35, 36, 11, 10, 0x3a1420);
    for (const x of [30, 41]) { p.ellipse(x, 33, 3, 4, 0xffe080); p.px(x, 33, 0xffffff); } p.poly([[28, 41], [44, 41], [36, 46]], 0xff9030);
    p.outline(INK);
    return p;
  },
  weathercock() {
    const p = new PixelCanvas(96, 116);
    p.line(48, 80, 48, 115, 0x4a5268, 5); p.line(20, 96, 76, 96, 0x4a5268, 3); p.ellipse(48, 96, 6, 6, GILT);
    p.poly([[36, 60], [8, 66], [0, 40], [6, 14], [18, 36], [22, 22], [32, 44]], (x, y) => ((x + y) % 7 < 2 ? darken(GILT, 0.35) : GILT)); p.ellipse(44, 60, 24, 20, shade3(GILT, 0.35, 0.35)); p.poly([[48, 56], [58, 24], [74, 20], [74, 44], [64, 66]], lighten(GILT, 0.1));
    p.ellipse(70, 24, 11, 11, lighten(GILT, 0.15)); p.poly([[60, 16], [60, 2], [67, 10], [72, 0], [76, 10], [84, 4], [80, 18]], 0xc03838); p.poly([[80, 20], [96, 24], [80, 30]], 0x5a5f78); p.ellipse(76, 38, 4, 7, 0xc03838); p.ellipse(74, 21, 3, 3, INK);
    p.outline(INK);
    return p;
  },
  bigkite() {
    const p = new PixelCanvas(112, 118);
    p.poly([[58, 0], [104, 38], [58, 88], [14, 38]], (x, y) => (x < 58 === y < 38 ? 0xb82c34 : 0xe04a44)); p.line(58, 0, 58, 88, 0x6a4428, 4); p.line(14, 38, 104, 38, 0x6a4428, 4);
    eyes(p, 60, 30, 16, 9, true); p.poly([[40, 54], [76, 54], [66, 66], [50, 66]], INK);
    let x = 58; for (let i = 0; i < 6; i++) { const n = 48 - i * 8 + (i % 2) * 14; p.line(x, 88 + i * 4, n, 92 + i * 4, 0xe8dcc0, 2); p.poly([[n - 8, 88 + i * 4], [n + 8, 97 + i * 4], [n + 8, 88 + i * 4], [n - 8, 97 + i * 4]], i % 2 ? 0xf8c040 : 0x4898d0); x = n; }
    p.outline(INK);
    return p;
  },
  thunderhead() {
    const p = new PixelCanvas(118, 104);
    const C = 0x5a5088;
    for (const [x, y, r] of [[24, 54, 20], [92, 54, 20], [40, 34, 22], [76, 32, 24], [58, 20, 18], [58, 56, 34]] as const) p.ellipse(x, y, r, r * 0.86, shade3(C, 0.35, 0.3));
    p.rect(14, 62, 92, 8, darken(C, 0.3)); eyes(p, 62, 46, 15, 8, true); p.poly([[46, 64], [80, 64], [72, 58], [54, 58]], INK);
    p.poly([[34, 68], [46, 68], [40, 82], [50, 82], [30, 104], [36, 86], [26, 86]], 0xffe060); p.poly([[78, 68], [90, 68], [86, 80], [94, 80], [80, 98], [82, 84], [74, 84]], 0xffe060);
    p.outline(INK);
    return p;
  },
  likeness() {
    const p = new PixelCanvas(84, 124);
    p.poly([[32, 44], [52, 44], [60, 76], [76, 122], [8, 122], [24, 76]], shade3(GILT, 0.3, 0.45)); p.line(50, 50, 66, 34, lighten(GILT, 0.2), 8); p.line(66, 34, 66, 8, lighten(GILT, 0.3), 7); p.ellipse(66, 5, 5, 5, 0xfff4c8);
    p.line(34, 50, 20, 74, GILT, 7); p.poly([[28, 22], [56, 22], [60, 70], [50, 60], [34, 60], [24, 70]], darken(GILT, 0.2)); p.ellipse(42, 30, 12, 14, 0xfff0b8);
    p.poly([[28, 18], [30, 6], [36, 14], [42, 2], [48, 14], [54, 6], [56, 18]], 0xffe070);
    p.outline(0x6a4418);
    return p;
  },
};
