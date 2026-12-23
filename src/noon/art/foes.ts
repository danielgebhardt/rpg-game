/** Foe sprites, one shape each, drawn in code like everything else. */
import { PixelCanvas, darken, lighten, mix, shade3 } from '../../engine/pixel';

const INK = 0x1c1018;
const SAND = 0xd8a058;
const STONE = 0xc8a878;

export const FOE_ART: Record<string, () => PixelCanvas> = {
  // a beetle with a dune for a back and too many legs
  skitter() {
    const p = new PixelCanvas(44, 30);
    for (const [x, d] of [[10, -5], [16, -2], [24, 2], [31, 5]]) {
      p.line(x, 20, x + d, 25, 0x6a3a28, 2);
      p.line(x + d, 25, x + d * 1.6, 29, 0x4a2820);
    }
    p.ellipse(20, 15, 16, 11, shade3(SAND, 0.35, 0.35));
    // ridges the wind left
    for (const [x, h] of [[9, 7], [15, 10], [21, 11], [27, 9]]) p.line(x, 15 - h * 0.7, x + 4, 22, darken(SAND, 0.28));
    p.line(8, 9, 28, 6, lighten(SAND, 0.5));
    p.ellipse(35, 18, 6, 5, shade3(0x8a4a30, 0.3, 0.3));
    p.line(38, 21, 43, 20, 0xf0e0b0, 2);
    p.line(37, 23, 41, 25, 0xf0e0b0, 2);
    p.rect(36, 15, 2, 2, 0xfff080);
    p.rect(39, 16, 2, 2, 0xfff080);
    p.line(33, 13, 36, 6, 0x6a3a28);
    p.line(36, 13, 41, 8, 0x6a3a28);
    p.outline(INK);
    return p;
  },
  // a hound blown from green glass, light caught in its ribs
  glasshound() {
    const p = new PixelCanvas(52, 40);
    const G = 0x58b8b0;
    const cut = (x: number, y: number) => ((x + y) % 9 < 3 ? lighten(G, 0.45) : (x - y + 60) % 11 < 4 ? darken(G, 0.25) : G);
    p.poly([[9, 14], [30, 12], [36, 19], [31, 25], [11, 24], [6, 19]], cut);
    p.poly([[9, 21], [15, 22], [13, 30], [15, 39], [10, 39], [8, 30]], cut);
    p.poly([[17, 22], [21, 22], [19, 31], [20, 38], [16, 38]], darken(G, 0.4));
    p.poly([[27, 22], [33, 21], [32, 30], [34, 39], [29, 39], [28, 30]], cut);
    p.poly([[23, 22], [27, 22], [26, 31], [27, 38], [23, 38]], darken(G, 0.4));
    p.poly([[8, 15], [2, 8], [0, 2], [5, 7], [12, 14]], lighten(G, 0.25));
    // neck, long muzzle, ears like shards
    p.poly([[29, 14], [35, 6], [42, 9], [36, 20]], cut);
    p.poly([[34, 5], [43, 6], [51, 12], [50, 15], [42, 15], [35, 12]], cut);
    p.poly([[34, 6], [32, 0], [38, 5]], lighten(G, 0.5));
    p.poly([[38, 5], [38, 0], [42, 6]], G);
    for (const x of [44, 46, 48]) p.rect(x, 15, 1, 2, 0xffffff);
    p.rect(41, 9, 3, 2, 0xffd060);
    p.px(42, 9, 0xffffff);
    // the warm light inside
    p.ellipse(20, 18, 5, 2.6, 0xffe8a0);
    p.ellipse(20, 18, 2.4, 1.2, 0xffffff);
    p.outline(0x10282c);
    return p;
  },
  // the picture of a robed traveller, wrong way up in the heat
  mirage() {
    const p = new PixelCanvas(38, 50);
    const rows = 48;
    for (let y = 0; y < rows; y++) {
      const t = y / rows;
      const wob = Math.round(Math.sin(y * 0.55) * 2.2);
      const w = y < 8 ? 5 + y * 0.5 : 6 + (y - 8) * 0.24;
      const c = mix(0xffd890, 0x6a90d8, Math.abs(((t * 5) % 2) - 1));
      if (y > 40 && y % 3 === 0) continue;
      for (let x = -w; x <= w; x++) p.px(19 + wob + x, y + 1, x < -w * 0.4 ? lighten(c, 0.35) : x > w * 0.5 ? darken(c, 0.3) : c);
    }
    p.ellipse(19, 8, 4.5, 5, 0x2a2450);
    p.rect(16, 7, 2, 2, 0xffffff);
    p.rect(21, 7, 2, 2, 0xffffff);
    // sleeves drifting off into streaks
    for (let i = 0; i < 5; i++) {
      p.rect(3 - (i % 2), 17 + i * 2, 9 - i, 1, 0xffe8b8);
      p.rect(27 + i, 18 + i * 2, 9 - i, 1, 0x88a8e8);
    }
    p.outline(0x3a2a50);
    return p;
  },
  // a walking sundial: a blade of stone for a head, the hours cut round its chest
  gnomon() {
    const p = new PixelCanvas(74, 84);
    const st = (x: number, y: number) => ((x * 7 + y * 13) % 17 < 2 ? darken(STONE, 0.18) : x < 34 ? lighten(STONE, 0.16) : darken(STONE, 0.16));
    // legs like temple pillars
    p.poly([[18, 56], [32, 56], [31, 80], [15, 80]], st);
    p.poly([[42, 56], [56, 56], [59, 80], [43, 80]], st);
    p.rect(12, 78, 21, 5, darken(STONE, 0.3));
    p.rect(41, 78, 21, 5, darken(STONE, 0.38));
    // arms: the near one ends in a clock's long hand
    p.poly([[13, 28], [20, 32], [13, 52], [6, 50]], st);
    p.poly([[5, 49], [14, 52], [12, 64], [3, 61]], lighten(STONE, 0.1));
    p.poly([[54, 30], [62, 27], [68, 45], [61, 48]], st);
    p.poly([[61, 45], [69, 43], [73, 74], [67, 62]], 0xe8c048);
    p.line(66, 46, 71, 70, 0xfff0a0);
    // the dial it wears
    p.ellipse(37, 41, 25, 21, darken(STONE, 0.35));
    p.ellipse(37, 40, 24, 20, shade3(STONE, 0.22, 0.2));
    p.ellipse(37, 40, 18.5, 15, 0xa88458);
    p.ellipse(37, 40, 17.5, 14, shade3(0xe8d0a0, 0.3, 0.15));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      p.rect(Math.round(37 + Math.cos(a) * 21) - 1, Math.round(40 + Math.sin(a) * 17.4) - 1, 2, 2, i % 3 ? 0x7a5a38 : 0xe8c048);
    }
    // the shadow that ought to tell the time
    p.poly([[37, 40], [51, 46], [46, 51]], 0x4a3850);
    p.ellipse(37, 40, 3, 2.6, 0xe8c048);
    // the blade of its head, one eye burning at the root
    p.poly([[26, 24], [48, 24], [44, 17], [37, 0], [30, 17]], (x, y) => (x < 37 ? lighten(STONE, 0.32) : mix(darken(STONE, 0.3), 0x6a4a50, y / 60)));
    p.rect(24, 23, 27, 3, 0xe8c048);
    p.ellipse(37, 18, 4, 3, INK);
    p.ellipse(37, 18, 2.5, 2, 0xffa030);
    p.px(37, 17, 0xffffff);
    // cracks
    p.line(22, 60, 26, 72, darken(STONE, 0.45));
    p.line(50, 58, 47, 66, darken(STONE, 0.45));
    p.line(17, 34, 22, 44, darken(STONE, 0.45));
    p.outline(INK);
    return p;
  },
};
