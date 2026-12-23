/** Chapter 10's foes: evenings that nobody has used, and things in the dark that turn out to be furniture. */
import { PixelCanvas, darken, lighten, shade3 } from '../../engine/pixel';

const INK = 0x221a30;
const WOOD = 0x8a5a3a;

const eyes = (p: PixelCanvas, x: number, y: number, gap: number, r: number, cross = false) => {
  for (const s of [-1, 1]) {
    p.ellipse(x + s * gap, y, r, r * 1.2, 0xffffff);
    p.ellipse(x + s * gap + 1, y + 0.6, r * 0.5, r * 0.7, INK);
    if (cross) p.line(x + s * (gap + r + 1), y - r - 3, x + s * (gap - r), y - r + 1, INK, 2);
  }
};

export const FOE_ART10: Record<string, () => PixelCanvas> = {
  // out of practice, and in evening dress
  cricket() {
    const p = new PixelCanvas(76, 60);
    const G = 0x6a9a48;
    p.line(26, 34, 12, 10, darken(G, 0.2), 5); p.line(12, 10, 6, 52, darken(G, 0.3), 3);
    p.line(34, 36, 24, 14, G, 5); p.line(24, 14, 20, 54, darken(G, 0.15), 3);
    p.ellipse(36, 36, 22, 11, shade3(G, 0.25, 0.35));
    p.poly([[16, 30], [44, 24], [50, 40], [14, 46]], 0x2c2a44); p.poly([[14, 46], [4, 52], [20, 48]], 0x2c2a44); p.line(18, 34, 46, 29, 0x4a4868, 2);
    for (const x of [40, 48]) { p.line(x, 44, x + 5, 56, darken(G, 0.3), 3); p.rect(x + 3, 55, 6, 2, INK); }
    p.ellipse(56, 28, 12, 11, shade3(lighten(G, 0.1), 0.2, 0.3)); p.poly([[48, 38], [56, 41], [48, 45]], 0xffffff); p.poly([[64, 38], [56, 41], [63, 45]], 0xffffff);
    eyes(p, 58, 25, 5, 3.6, true); p.line(54, 34, 62, 33, INK);
    p.line(52, 18, 40, 4, INK); p.line(40, 4, 26, 4, INK); p.line(59, 17, 62, 3, INK); p.line(62, 3, 74, 1, INK);
    p.outline(INK);
    return p;
  },
  midges() {
    const p = new PixelCanvas(72, 64);
    for (let i = 0; i < 23; i++) {
      const a = i * 2.4;
      const r = 5 + i * 1.12;
      const [x, y] = [36 + Math.cos(a) * r, 32 + Math.sin(a) * r * 0.85];
      const s = i % 5 === 0 ? 1.6 : 1;
      p.ellipse(x - 2 * s, y - 2.4 * s, 2.6 * s, 1.5 * s, 0xc8d4f0); p.ellipse(x + 2 * s, y - 2.4 * s, 2.6 * s, 1.5 * s, 0xe8f0ff);
      p.ellipse(x, y, 2 * s, 2.4 * s, i % 3 ? 0x4a3a68 : 0x6a4a80); p.px(x + 1, y - 1, 0xff9048); p.px(x - 1, y - 1, 0xff9048);
    }
    p.outline(INK);
    return p;
  },
  paintpot() {
    const p = new PixelCanvas(64, 66);
    p.poly([[10, 20], [54, 20], [50, 58], [14, 58]], (x) => (x < 20 ? 0x6a7088 : x < 34 ? 0xb8c0d0 : x < 46 ? 0x8c94a8 : 0x5c6278));
    p.ellipse(32, 58, 18, 5, 0x5c6278); p.ellipse(32, 20, 23, 7, 0x4a5068); p.ellipse(32, 19, 20, 5.4, 0xf07038); p.ellipse(27, 18, 9, 2, 0xffa868);
    for (const [x, l] of [[12, 16], [19, 8], [44, 12], [51, 22]] as const) { p.rect(x, 20, 5, l, 0xf07038); p.ellipse(x + 2.5, 20 + l, 3, 3.4, 0xf07038); p.px(x + 1, 24, 0xffa868); }
    eyes(p, 33, 37, 8, 4.6, true); p.poly([[24, 47], [42, 46], [36, 53], [28, 53]], INK); p.rect(28, 47, 4, 2, 0xffffff);
    p.line(8, 18, 14, 2, 0x3a3e52, 2); p.line(14, 2, 48, 1, 0x3a3e52, 2); p.line(48, 1, 57, 18, 0x3a3e52, 2);
    p.outline(INK);
    return p;
  },
  brush() {
    const p = new PixelCanvas(50, 88);
    p.poly([[20, 0], [30, 0], [33, 34], [17, 34]], (x) => (x < 23 ? darken(WOOD, 0.2) : x < 28 ? lighten(WOOD, 0.2) : WOOD)); p.ellipse(25, 5, 2, 2.4, INK);
    p.rect(12, 33, 26, 13, 0xc8a048); p.rect(12, 36, 26, 2, 0xf4d888); p.rect(12, 42, 26, 2, 0x8a6a28);
    p.poly([[11, 46], [39, 46], [45, 66], [38, 80], [25, 86], [10, 78], [5, 64]], (x, y) => (y > 66 + Math.sin(x * 0.7) * 3 ? (x % 5 < 2 ? 0x7a3a9a : 0x9a50b8) : x % 4 < 1 ? 0xb89868 : 0xe0c898));
    eyes(p, 26, 57, 7, 4, true); p.line(20, 69, 32, 68, 0xf0d8ff, 2);
    p.line(13, 40, 2, 52, WOOD, 3); p.line(37, 40, 48, 30, WOOD, 3);
    p.outline(INK);
    return p;
  },
  // by day it is a coat on the back of a door
  coatdoor() {
    const p = new PixelCanvas(66, 92);
    const C = 0x4a4a78;
    p.rect(30, 0, 4, 8, 0xc8a048); p.ellipse(32, 9, 5, 3, 0xf0d070);
    p.poly([[32, 8], [50, 16], [60, 88], [44, 84], [33, 91], [20, 85], [6, 90], [15, 17]], (x, y) => (x < 20 ? darken(C, 0.35) : x > 47 ? lighten(C, 0.15) : (x * 2 + y) % 17 < 2 ? darken(C, 0.2) : C));
    p.poly([[16, 18], [4, 30], [0, 62], [10, 64], [18, 36]], darken(C, 0.25)); p.poly([[49, 17], [62, 28], [66, 58], [56, 62], [47, 36]], lighten(C, 0.08));
    p.poly([[22, 14], [32, 24], [44, 14], [40, 36], [32, 44], [25, 36]], 0x14101e);
    for (const s of [-1, 1]) { p.ellipse(33 + s * 5, 25, 3, 3.6, 0xffe890); p.px(33 + s * 5, 25, INK); }
    for (const y of [52, 62, 72]) p.ellipse(33, y, 2, 2, 0xe0c060); p.rect(42, 58, 11, 2, darken(C, 0.4));
    p.outline(INK);
    return p;
  },
  creak() {
    const p = new PixelCanvas(80, 58);
    for (let i = 0; i < 5; i++) {
      const y = 48 - i * 9;
      const w = 66 - i * 7;
      const x = 6 + i * 5 + (i % 2) * 4;
      const c = i % 2 ? WOOD : lighten(WOOD, 0.12);
      p.poly([[x, y], [x + w, y - 2], [x + w, y + 5], [x, y + 7]], (px, py) => ((px + py * 3) % 13 < 2 ? darken(c, 0.2) : c)); p.line(x, y, x + w, y - 2, lighten(c, 0.35)); p.px(x + 3, y + 3, 0xc8ccd8); p.px(x + w - 4, y + 1, 0xc8ccd8);
    }
    p.poly([[14, 30], [62, 27], [58, 38], [18, 41]], 0x140c18); for (let x = 18; x < 58; x += 8) { p.poly([[x, 30], [x + 6, 29], [x + 3, 35]], 0xe8d0a0); p.poly([[x + 3, 40], [x + 8, 39], [x + 6, 35]], 0xe8d0a0); }
    eyes(p, 44, 17, 8, 4.4, true);
    p.outline(INK);
    return p;
  },
  dustbunny() {
    const p = new PixelCanvas(62, 62);
    const C = 0xa8a0b4;
    for (const [x, l] of [[24, -4], [38, 5]] as const) { p.poly([[x - 4, 26], [x + l - 5, 4], [x + l, 0], [x + l + 5, 5], [x + 5, 26]], C); p.poly([[x - 1, 24], [x + l - 1, 6], [x + l + 2, 7], [x + 2, 24]], 0xd8b0c0); }
    for (let i = 0; i < 18; i++) { const a = i * 0.349; const r = i % 2 ? 25 : 20; p.poly([[31 + Math.cos(a) * r, 40 + Math.sin(a) * r * 0.8], [31 + Math.cos(a + 0.5) * 16, 40 + Math.sin(a + 0.5) * 13], [31 + Math.cos(a - 0.5) * 16, 40 + Math.sin(a - 0.5) * 13]], darken(C, 0.12)); }
    p.ellipse(31, 40, 20, 17, shade3(C, 0.22, 0.3)); for (const [x, y] of [[18, 48], [44, 32], [30, 54]] as const) p.line(x, y, x + 6, y - 2, 0x7a7088);
    eyes(p, 32, 37, 8, 4); p.ellipse(33, 44, 2.6, 1.8, 0xe08898); p.rect(31, 47, 4, 4, 0xffffff); p.px(33, 48, INK); p.px(33, 50, INK);
    p.outline(INK);
    return p;
  },
  // the bosses, small: for the strip of turns (their sculptures are in experiments/long-noon/src/art)
  fiveminutes() {
    const p = new PixelCanvas(40, 44);
    p.poly([[8, 20], [32, 20], [38, 42], [2, 42]], (x) => (x % 7 < 2 ? 0x88a8e0 : 0xe8eefa)); p.ellipse(20, 16, 14, 12, 0xf0c0a0); p.poly([[7, 12], [20, 0], [38, 3], [33, 12]], 0x5a78c8); p.ellipse(37, 4, 3, 3, 0xffffff);
    eyes(p, 20, 16, 6, 3.6, true); p.ellipse(20, 24, 4, 2.6, 0x8a3040); p.outline(INK); return p;
  },
  nightowl() {
    const p = new PixelCanvas(42, 44);
    p.ellipse(21, 25, 18, 18, shade3(0x6a5a78, 0.2, 0.3)); p.poly([[5, 14], [7, 0], [17, 10]], 0x5a4a68); p.poly([[37, 14], [35, 0], [25, 10]], 0x5a4a68); p.ellipse(21, 32, 10, 9, 0xb8a8b8);
    for (const s of [-1, 1]) { p.ellipse(21 + s * 8, 18, 7, 7, 0xe8d8b8); p.ellipse(21 + s * 8, 18, 4.4, 4.4, 0xf8b838); p.ellipse(21 + s * 8, 18, 2, 2.4, INK); } p.poly([[18, 21], [24, 21], [21, 28]], 0xe89038); p.outline(INK); return p;
  },
  longdog() {
    const p = new PixelCanvas(56, 40);
    const C = 0x2e2844;
    p.poly([[10, 16], [46, 12], [44, 22], [10, 24]], C); for (const x of [12, 18, 36, 42]) p.rect(x, 20, 3, 19, C); p.line(11, 17, 1, 4, C, 3);
    p.ellipse(47, 11, 8, 7, 0x3c3458); p.poly([[50, 9], [56, 12], [50, 17]], 0x3c3458); p.poly([[41, 8], [38, 18], [44, 16]], C); p.ellipse(49, 9, 2, 2.4, 0xfff0a0); p.px(50, 9, INK); p.rect(51, 15, 3, 4, 0xf07890); p.outline(0x8a80b8); return p;
  },
  tidying() {
    const p = new PixelCanvas(42, 46);
    p.rect(4, 6, 34, 34, WOOD); p.rect(2, 3, 38, 5, lighten(WOOD, 0.2)); for (const y of [20, 30]) { p.rect(7, y, 28, 8, lighten(WOOD, 0.12)); p.rect(18, y + 3, 6, 2, 0xf0d070); } p.poly([[12, 26], [30, 26], [33, 40], [9, 40]], 0xffffff);
    eyes(p, 21, 13, 7, 3.6, true); for (const x of [6, 32]) p.rect(x, 40, 4, 5, darken(WOOD, 0.3)); p.outline(INK); return p;
  },
  longnight() {
    const p = new PixelCanvas(44, 44);
    p.ellipse(22, 24, 20, 19, (nx, ny) => (ny < -0.4 ? 0x2c2c68 : nx > 0.4 ? 0x141430 : 0x1e1e4c)); p.poly([[4, 20], [8, 2], [18, 10]], 0x1e1e4c); p.poly([[40, 20], [35, 3], [27, 9]], 0x1e1e4c);
    for (const [x, y] of [[10, 14], [33, 12], [8, 30], [36, 32], [22, 38], [16, 34], [28, 8]] as const) p.px(x, y, 0xffffff);
    for (const s of [-1, 1]) { p.ellipse(22 + s * 8, 22, 4.6, 5.6, 0xf4f4ff); p.ellipse(22 + s * 8, 23, 2.4, 3, 0x2a2a60); } p.ellipse(22, 32, 2.4, 1.8, 0x9090d8); p.outline(0x6a6ab8); return p;
  },
};
