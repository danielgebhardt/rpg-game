/** Foe sprites, one shape each, drawn in code like everything else. */
import { PixelCanvas, darken, lighten, mix, shade3 } from '../../engine/pixel';
import { FOE_ART2 } from './foes2';
import { FOE_ART3 } from './foes3';
import { FOE_ART4 } from './foes4';
import { FOE_ART5 } from './foes5';
import { FOE_ART6 } from './foes6';
import { FOE_ART7 } from './foes7';
import { FOE_ART8 } from './foes8';
import { FOE_ART9 } from './foes9';
import { FOE_ART10 } from './foes10';

const INK = 0x1c1018;
const SAND = 0xd8a058;
const STONE = 0xc8a878;

export const FOE_ART: Record<string, () => PixelCanvas> = {
  ...FOE_ART2,
  ...FOE_ART3,
  ...FOE_ART4,
  ...FOE_ART5,
  ...FOE_ART6, ...FOE_ART7,
  ...FOE_ART8,
  ...FOE_ART9,
  ...FOE_ART10,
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
  // a gull with the weather still in it
  gull() {
    const p = new PixelCanvas(40, 30);
    p.poly([[12, 14], [2, 3], [10, 5], [20, 12]], 0xd8dce8);
    p.poly([[2, 3], [10, 5], [7, 8]], 0x3a3a4a);
    p.poly([[18, 13], [22, 0], [28, 4], [27, 14]], 0xb8c0d0);
    p.poly([[22, 0], [28, 4], [23, 5]], 0x3a3a4a);
    p.ellipse(19, 17, 11, 6, shade3(0xf0f2f8, 0.1, 0.25));
    p.poly([[9, 16], [1, 19], [3, 23], [11, 20]], 0xc8ccd8);
    p.ellipse(30, 12, 5, 5, shade3(0xf4f6fa, 0.1, 0.2));
    p.poly([[34, 11], [40, 13], [39, 16], [33, 15]], 0xf0a830);
    p.rect(31, 10, 3, 2, 0xffe040);
    p.px(33, 11, INK);
    p.line(29, 8, 34, 9, INK);
    p.line(17, 22, 15, 28, 0xf0a830, 2);
    p.line(22, 22, 23, 28, 0xf0a830, 2);
    p.outline(INK);
    return p;
  },
  // half boulder, half crab
  pincher() {
    const p = new PixelCanvas(42, 28);
    for (const x of [8, 14, 24, 30]) p.line(x, 20, x + (x < 20 ? -4 : 4), 27, 0x8a4a38, 2);
    p.ellipse(19, 14, 14, 10, shade3(0x7a8088, 0.3, 0.35));
    for (const [x, y] of [[11, 9], [20, 6], [25, 12], [15, 15]]) p.ellipse(x, y, 2.5, 1.5, 0x5a6068);
    p.rect(8, 6, 5, 2, 0x6a9a50);
    p.rect(17, 3, 7, 2, 0x6a9a50);
    p.ellipse(34, 13, 6, 5, shade3(0xc0583c, 0.3, 0.3));
    p.poly([[35, 12], [42, 8], [42, 14]], 0x2a1818);
    p.ellipse(33, 22, 4, 3, shade3(0xa84a34, 0.3, 0.3));
    p.rect(26, 17, 2, 2, 0xffffff);
    p.rect(30, 17, 2, 2, 0xffffff);
    p.outline(INK);
    return p;
  },
  // a splinter of somebody else's afternoon
  glimmer() {
    const p = new PixelCanvas(32, 34);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const r = i % 2 ? 11 : 16;
      p.poly([[16 + Math.cos(a) * r, 16 + Math.sin(a) * r], [16 + Math.cos(a + 0.7) * 6, 16 + Math.sin(a + 0.7) * 6], [16 + Math.cos(a - 0.7) * 6, 16 + Math.sin(a - 0.7) * 6]], i % 2 ? 0xffc040 : 0xffe080);
    }
    p.ellipse(16, 16, 7.5, 7.5, shade3(0xfff0b0, 0.6, 0.12));
    p.rect(12, 14, 2, 4, 0x7a3a20);
    p.rect(18, 14, 2, 4, 0x7a3a20);
    p.outline(0x8a4a20);
    return p;
  },
  jelly() {
    const p = new PixelCanvas(34, 38);
    const J = 0x6a5ac0;
    for (const [x, d] of [[8, -2], [13, 1], [18, -1], [23, 2], [27, 1]]) for (let y = 16; y < 36; y++) p.rect(Math.round(x + Math.sin(y * 0.5 + x) * 1.5 + ((y - 16) / 20) * d), y, 2, 1, y % 5 ? lighten(J, 0.2) : 0xc0b0ff);
    p.ellipse(17, 12, 14, 11, shade3(J, 0.45, 0.25));
    p.rect(3, 13, 28, 3, darken(J, 0.2));
    for (let x = 4; x < 31; x += 4) p.ellipse(x + 1, 16, 2, 2, J);
    p.ellipse(12, 8, 3, 2, 0xe0d8ff);
    p.ellipse(18, 11, 4, 3, 0x90f0ff);
    p.ellipse(18, 11, 2, 1.5, 0xffffff);
    p.outline(0x181030);
    return p;
  },
  // a moth the size of a cat, wings singed at the hem
  wickling() {
    const p = new PixelCanvas(40, 32);
    const W = 0xb89878;
    p.poly([[18, 14], [4, 1], [1, 12], [8, 20]], (x, y) => ((x + y) % 7 < 2 ? darken(W, 0.25) : W));
    p.poly([[18, 16], [6, 21], [8, 30], [17, 24]], darken(W, 0.15));
    p.poly([[22, 14], [36, 1], [39, 12], [32, 20]], (x, y) => ((x - y + 40) % 7 < 2 ? darken(W, 0.25) : W));
    p.poly([[22, 16], [34, 21], [32, 30], [23, 24]], darken(W, 0.15));
    for (const [x, y] of [[8, 9], [32, 9]]) { p.ellipse(x, y, 3, 3, 0x4a2a20); p.ellipse(x, y, 1.6, 1.6, 0xffb040); }
    p.ellipse(20, 18, 3.5, 9, shade3(0x7a5a48, 0.35, 0.3));
    p.ellipse(20, 9, 4, 3.5, 0x8a6a54);
    p.rect(17, 8, 2, 2, 0xffe080);
    p.rect(22, 8, 2, 2, 0xffe080);
    p.line(18, 6, 13, 1, 0x4a2a20);
    p.line(22, 6, 27, 1, 0x4a2a20);
    p.outline(INK);
    return p;
  },
  // a hermit crab's idea of a good lantern
  lampback() {
    const p = new PixelCanvas(46, 44);
    const B = 0xb08038;
    for (const x of [10, 17, 28, 35]) p.line(x, 34, x + (x < 22 ? -4 : 5), 43, 0x7a3c30, 3);
    p.rect(8, 10, 24, 26, darken(B, 0.2));
    p.rect(6, 33, 28, 4, B);
    p.rect(6, 8, 28, 4, B);
    p.poly([[10, 8], [30, 8], [24, 2], [16, 2]], lighten(B, 0.15));
    p.ellipse(20, 1.5, 3, 1.5, darken(B, 0.3));
    p.rect(11, 13, 18, 19, 0xffd870);
    p.ellipse(20, 23, 6, 8, 0xfff4c0);
    p.ellipse(20, 25, 3, 5, 0xffffff);
    for (const x of [16, 24]) p.rect(x, 12, 2, 21, darken(B, 0.35));
    p.ellipse(36, 31, 7, 5.5, shade3(0xa84a38, 0.3, 0.3));
    p.rect(38, 24, 2, 5, 0x7a3c30);
    p.rect(42, 25, 2, 5, 0x7a3c30);
    p.rect(37, 22, 3, 3, 0xffffff);
    p.rect(42, 23, 3, 3, 0xffffff);
    p.ellipse(41, 37, 5, 3.5, 0xc05a44);
    p.outline(INK);
    return p;
  },
  // Old Pinch: one claw much too big, and forty years of other people's anchors
  oldpinch() {
    const p = new PixelCanvas(78, 60);
    const C = 0xb04a34;
    for (const [x, d] of [[16, -9], [24, -6], [42, 6], [50, 9]]) { p.line(x, 42, x + d, 48, darken(C, 0.2), 4); p.line(x + d, 48, x + d * 1.5, 59, darken(C, 0.35), 3); }
    p.ellipse(33, 33, 25, 16, shade3(C, 0.25, 0.35));
    for (const [x, y, r] of [[18, 24, 3], [27, 20, 4], [38, 19, 3], [47, 25, 3.5], [32, 28, 2.5]]) { p.ellipse(x, y, r, r * 0.8, 0xe8dcc8); p.ellipse(x, y, r * 0.4, r * 0.35, 0x4a3a34); }
    // an anchor grown into the shell, trailing chain
    p.line(12, 10, 20, 28, 0x5a6470, 3);
    p.line(6, 16, 18, 10, 0x5a6470, 3);
    p.ellipse(11, 7, 3.5, 3.5, 0x5a6470);
    p.ellipse(11, 7, 1.6, 1.6, 0x2a3038);
    for (let i = 0; i < 5; i++) p.ellipse(8 - i * 1.2, 20 + i * 5, 1.6, 2.4, 0x7a8490);
    // face
    p.line(45, 24, 47, 13, darken(C, 0.2), 2);
    p.line(52, 26, 56, 16, darken(C, 0.2), 2);
    p.ellipse(47, 11, 3.4, 3.4, 0xf8f4e0); p.ellipse(48, 11, 1.4, 1.8, INK);
    p.ellipse(57, 14, 3.4, 3.4, 0xf8f4e0); p.ellipse(58, 14, 1.4, 1.8, INK);
    p.line(43, 6, 50, 8, INK, 2);
    p.rect(46, 34, 9, 2, INK);
    // the claw
    p.line(54, 36, 60, 32, darken(C, 0.1), 6);
    p.ellipse(65, 26, 12, 13, shade3(lighten(C, 0.1), 0.3, 0.3));
    p.poly([[63, 24], [77, 8], [78, 24]], 0x2a1414);
    p.poly([[62, 18], [68, 2], [76, 6], [70, 20]], lighten(C, 0.15));
    for (const y of [9, 13, 17]) p.rect(72 - Math.floor((y - 9) / 2), y, 2, 2, 0xf0e4d0);
    p.ellipse(50, 47, 6, 4, shade3(C, 0.3, 0.3));
    p.outline(INK);
    return p;
  },
  // the Wickmoth: cathedral-window wings, a body like a candle burned from both ends
  wickmoth() {
    const p = new PixelCanvas(92, 72);
    const glass = [0xf8e0a0, 0xf0a848, 0xd86038, 0xfff4d8];
    const wing = (s: number) => {
      const X = (x: number) => 46 + s * x;
      p.poly([[X(3), 28], [X(14), 6], [X(34), 0], [X(45), 10], [X(40), 30], [X(22), 40], [X(3), 36]], 0x3a1c18);
      const pane = (pts: [number, number][], c: number) => p.poly(pts.map(([x, y]) => [X(x), y] as [number, number]), c);
      pane([[6, 28], [15, 9], [20, 26], [8, 33]], glass[1]);
      pane([[17, 8], [33, 3], [30, 17], [21, 24]], glass[0]);
      pane([[35, 3], [43, 11], [40, 20], [32, 17]], glass[2]);
      pane([[22, 26], [31, 19], [39, 22], [37, 29], [23, 37]], glass[1]);
      pane([[8, 35], [21, 28], [21, 37]], glass[2]);
      p.ellipse(X(27), 13, 4.5, 4.5, 0x3a1c18);
      p.ellipse(X(27), 13, 3, 3, glass[3]);
      // hind wing, burning along the edge
      p.poly([[X(4), 38], [X(22), 42], [X(30), 56], [X(20), 68], [X(9), 58]], 0x3a1c18);
      pane([[6, 40], [20, 44], [20, 54], [10, 55]], glass[0]);
      pane([[21, 46], [28, 56], [21, 63], [12, 57]], glass[2]);
      for (const [x, y] of [[31, 55], [26, 63], [20, 69], [44, 12], [40, 31]]) { p.ellipse(X(x), y, 2, 3, 0xffb040); p.ellipse(X(x), y, 1, 1.6, 0xfff4d0); }
    };
    wing(-1);
    wing(1);
    // wax body, dripping
    p.ellipse(46, 40, 7, 21, shade3(0xf0e4c8, 0.3, 0.25));
    for (const y of [33, 40, 47, 53]) p.line(40, y, 52, y + 1, 0xc8a878);
    p.poly([[43, 58], [49, 58], [46, 70]], 0xe0d0b0);
    p.rect(41, 52, 2, 8, 0xf8f0d8);
    p.rect(50, 49, 2, 7, 0xe0d0b0);
    // ruff, head, eyes like two lit windows, feathered feelers
    p.ellipse(46, 24, 11, 6, shade3(0xfff8e8, 0.2, 0.2));
    p.ellipse(46, 16, 7.5, 7, shade3(0xe8d8b8, 0.3, 0.25));
    p.ellipse(42, 15, 2.8, 3.4, INK); p.ellipse(42, 15, 1.7, 2.3, 0xffffff);
    p.ellipse(50, 15, 2.8, 3.4, INK); p.ellipse(50, 15, 1.7, 2.3, 0xffffff);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { p.rect(46 + s * (4 + i * 2), 9 - i, 2, 1, 0x6a3a28); p.rect(46 + s * (4 + i * 2), 7 - i, 1, 4, 0x6a3a28); }
    p.ellipse(46, 6, 2, 4, 0xffb040); p.ellipse(46, 7, 1, 2, 0xffffff);
    p.outline(INK);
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
