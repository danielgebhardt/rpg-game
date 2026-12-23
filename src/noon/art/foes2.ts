/** Chapter 2's foes. */
import { PixelCanvas, darken, lighten, mix, shade3 } from '../../engine/pixel';

const INK = 0x141020;
type Pts = [number, number][];
/** Links along a line, each other one turned edge on. */
function chain(p: PixelCanvas, pts: Pts, c: number) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 4));
    for (let k = 0; k < n; k++) {
      const x = ax + ((bx - ax) * k) / n;
      const y = ay + ((by - ay) * k) / n;
      if (k % 2) p.ellipse(x, y, 1.2, 1.2, darken(c, 0.3));
      else { p.ellipse(x, y, 2.6, 2.6, c); p.ellipse(x, y, 1, 1, darken(c, 0.6)); }
    }
  }
}

export const FOE_ART2: Record<string, () => PixelCanvas> = {
  // a wave with a grudge
  imp() {
    const p = new PixelCanvas(34, 36);
    const B = 0x3a9ab0;
    p.poly([[9, 34], [6, 22], [10, 13], [20, 11], [27, 19], [28, 30], [31, 34]], (x, y) => ((x + y * 2) % 9 < 2 ? lighten(B, 0.3) : y > 26 ? darken(B, 0.2) : B));
    p.ellipse(17, 14, 10, 8, shade3(B, 0.35, 0.25));
    // a curl of surf for hair
    p.poly([[9, 11], [12, 2], [22, 0], [29, 5], [26, 10], [22, 5], [17, 8]], 0xe8f8ff);
    p.ellipse(27, 8, 2.5, 2.5, 0xffffff);
    p.poly([[11, 13], [17, 15], [12, 18]], 0xfff080);
    p.poly([[25, 13], [19, 15], [24, 18]], 0xfff080);
    p.px(14, 15, INK); p.px(22, 15, INK);
    p.rect(12, 20, 12, 2, 0x103040);
    for (const x of [13, 17, 21]) p.rect(x, 20, 1, 2, 0xffffff);
    p.line(7, 22, 1, 17, B, 3); p.line(28, 22, 33, 15, B, 3);
    for (const x of [5, 13, 21, 29]) p.ellipse(x, 34, 4, 2, 0xe8f8ff);
    p.outline(INK);
    return p;
  },
  // flat, wide, and on a string nobody is holding
  ray() {
    const p = new PixelCanvas(54, 36);
    const S = 0xe0d0b0;
    p.poly([[27, 3], [52, 14], [31, 23], [23, 23], [2, 14]], (x, y) => ((x + 2) % 8 < 1 ? darken(S, 0.25) : x < 27 ? lighten(S, 0.2) : darken(S, 0.08 + y / 200)));
    p.poly([[27, 3], [31, 23], [23, 23]], 0xc84a3a);
    p.line(2, 14, 23, 23, 0x6a4a38); p.line(52, 14, 31, 23, 0x6a4a38);
    for (let i = 0; i < 13; i++) p.rect(27 + Math.round(Math.sin(i * 0.8) * 3), 23 + i, 2, 1, 0x6a4a38);
    p.poly([[24, 28], [20, 26], [20, 31]], 0xc84a3a); p.poly([[30, 32], [34, 30], [34, 35]], 0xc84a3a);
    p.ellipse(21, 11, 2.6, 2.2, INK); p.ellipse(33, 11, 2.6, 2.2, INK);
    p.px(21, 10, 0xffffff); p.px(33, 10, 0xffffff);
    p.rect(24, 17, 7, 1, INK);
    p.outline(INK);
    return p;
  },
  // rolled off its deck and never looked back
  cannon() {
    const p = new PixelCanvas(58, 42);
    const M = 0x5a6274;
    p.poly([[10, 26], [38, 24], [40, 33], [8, 35]], 0x8a5a34);
    p.line(10, 29, 38, 27, 0xb07a48);
    p.poly([[4, 12], [44, 6], [46, 22], [6, 28]], (_, y) => (y < 13 ? lighten(M, 0.3) : y > 20 ? darken(M, 0.35) : M));
    p.ellipse(6, 20, 6, 8.5, shade3(M, 0.2, 0.35));
    p.ellipse(1.5, 20, 2, 2, lighten(M, 0.2));
    for (const x of [15, 27]) p.rect(x, 9, 4, 18, darken(M, 0.3));
    p.ellipse(47, 14, 6, 10.5, shade3(lighten(M, 0.1), 0.2, 0.3));
    p.ellipse(49, 14, 4, 7.5, INK);
    p.ellipse(50, 15, 2.6, 4, 0xe86030); p.ellipse(50, 16, 1.4, 2, 0xffe080);
    p.poly([[31, 9], [39, 10], [34, 13]], 0xffd060); p.line(30, 7, 41, 9, INK, 2);
    for (const x of [15, 33]) { p.ellipse(x, 35, 6, 6, 0x6a4028); p.ellipse(x, 35, 4, 4, 0xa06a3c); p.ellipse(x, 35, 1.5, 1.5, 0x3a2418); p.line(x - 4, 35, x + 4, 35, 0x6a4028); }
    p.line(8, 11, 4, 3, 0xd8c8a0); p.ellipse(4, 2, 2, 2, 0xffc040);
    p.outline(INK);
    return p;
  },
  // two dark lamps for eyes
  owl() {
    const p = new PixelCanvas(42, 38);
    const F = 0x4a4470;
    p.poly([[13, 14], [1, 8], [2, 24], [9, 31], [15, 28]], (_, y) => (y % 5 < 1 ? darken(F, 0.35) : F));
    p.poly([[29, 14], [41, 8], [40, 24], [33, 31], [27, 28]], (_, y) => (y % 5 < 1 ? darken(F, 0.45) : darken(F, 0.12)));
    p.ellipse(21, 22, 11, 13, shade3(F, 0.2, 0.25));
    for (let y = 21; y < 33; y += 4) for (let x = 14; x < 29; x += 4) p.poly([[x, y], [x + 3, y], [x + 1.5, y + 2.5]], 0xa8a0d0);
    p.poly([[11, 9], [9, 0], [17, 6]], F); p.poly([[31, 9], [33, 0], [25, 6]], F);
    for (const x of [15, 27]) { p.ellipse(x, 13, 5.8, 5.8, 0xb8903c); p.ellipse(x, 13, 4.4, 4.4, 0x100c1c); p.ellipse(x - 1.5, 11, 1, 1, 0x9098d8); }
    p.poly([[19, 15], [23, 15], [21, 20]], 0xe8b040);
    for (const x of [16, 24]) p.rect(x, 34, 3, 3, 0xe8b040);
    p.outline(0x0c0818);
    return p;
  },
  snail() {
    const p = new PixelCanvas(48, 38);
    const I = 0x8ac8f0;
    p.poly([[2, 36], [10, 29], [32, 29], [36, 19], [43, 18], [45, 28], [41, 36]], (_, y) => (y > 33 ? 0x7a88b8 : 0xb0b8e0));
    p.ellipse(19, 19, 15, 14, shade3(I, 0.45, 0.3));
    for (let i = 0; i < 46; i++) { const a = i * 0.32; const r = 12.5 - i * 0.26; p.rect(Math.round(19 + Math.cos(a) * r), Math.round(19 + Math.sin(a) * r * 0.93), 2, 2, 0x4a80b8); }
    for (const [x, y] of [[8, 7], [17, 2], [27, 6]]) p.poly([[x, y + 5], [x + 2, y - 3], [x + 6, y + 4]], 0xe8f8ff);
    p.line(38, 19, 36, 9, 0xb0b8e0, 2); p.line(42, 19, 44, 10, 0xb0b8e0, 2);
    p.ellipse(36, 8, 2.6, 2.6, 0xffffff); p.ellipse(44, 9, 2.6, 2.6, 0xffffff);
    p.rect(36, 7, 2, 3, INK); p.rect(44, 8, 2, 3, INK);
    p.line(38, 26, 43, 25, 0x4a5080);
    p.outline(INK);
    return p;
  },
  // a hammock that got up
  idler() {
    const p = new PixelCanvas(38, 46);
    const C = 0xc8b890;
    p.poly([[19, 1], [30, 8], [33, 24], [29, 39], [34, 45], [6, 45], [9, 38], [5, 24], [8, 8]], (x, y) => ((x * 3 + y) % 11 < 2 ? darken(C, 0.18) : x < 17 ? lighten(C, 0.15) : darken(C, 0.05)));
    for (const y of [16, 30]) for (let x = 6; x < 32; x++) p.rect(x, y + Math.round(Math.sin(x * 0.25) * 1.5), 1, 2, 0x7a5a3a);
    p.poly([[8, 9], [30, 9], [22, 3], [15, 3]], 0x4a6a9a);
    p.ellipse(33, 9, 3, 3, 0xf0f0ff);
    p.line(26, 5, 33, 8, 0x4a6a9a, 3);
    p.rect(11, 13, 6, 1, INK); p.rect(21, 13, 6, 1, INK);
    p.ellipse(19, 21, 3.5, 3, INK); p.ellipse(19, 22, 2, 1.2, 0x9a3a4a);
    p.line(6, 25, 1, 35, C, 3); p.line(32, 25, 37, 34, darken(C, 0.2), 3);
    p.outline(INK);
    return p;
  },
  // the light is lovely; the rest of it isn't
  lure() {
    const p = new PixelCanvas(58, 48);
    const D = 0x3a3458;
    p.poly([[10, 26], [1, 16], [3, 28], [0, 40], [11, 34]], darken(D, 0.1));
    p.ellipse(28, 30, 21, 16, shade3(D, 0.25, 0.35));
    p.poly([[20, 16], [24, 7], [32, 15]], lighten(D, 0.15));
    p.poly([[26, 30], [48, 22], [50, 36], [42, 44], [28, 38]], 0x180c20);
    for (let i = 0; i < 6; i++) { p.poly([[29 + i * 3.4, 29 - i], [32 + i * 3.4, 28 - i], [31 + i * 3.4, 35 - i]], 0xf0f0e0); p.poly([[29 + i * 3, 39 + i * 0.5], [32 + i * 3, 40 + i * 0.4], [31 + i * 3, 34 + i * 0.4]], 0xd8d8c8); }
    p.ellipse(32, 21, 4, 3.6, 0xd0f0d0); p.ellipse(33, 21, 1.5, 2.2, INK);
    for (let i = 0; i < 20; i++) p.rect(Math.round(30 + i), Math.round(14 - Math.sin(i / 6.5) * 11), 2, 2, lighten(D, 0.3));
    p.ellipse(51, 14, 5, 5, 0x60d8c0); p.ellipse(51, 14, 3, 3, 0xd8fff0); p.ellipse(50, 13, 1.2, 1.2, 0xffffff);
    p.outline(INK);
    return p;
  },
  // the Bosun: an anchor that has taken charge
  bosun() {
    const p = new PixelCanvas(82, 84);
    const M = 0x5a6a7c;
    chain(p, [[41, 8], [62, 10], [74, 24], [70, 42], [78, 58], [72, 80]], 0x8a96a4);
    chain(p, [[41, 8], [22, 9], [8, 22], [12, 40], [4, 56]], 0x788492);
    const metal = (x: number, y: number) => ((x * 5 + y * 11) % 23 < 2 ? 0x9a5a38 : x < 40 ? lighten(M, 0.22) : darken(M, 0.16));
    // stock, ring, shank
    p.ellipse(41, 8, 7.5, 7.5, metal); p.ellipse(41, 8, 4, 4, 0x20242e);
    p.poly([[14, 19], [68, 19], [70, 26], [12, 26]], (x) => (x % 13 < 1 ? 0x4a3020 : 0x8a5c38));
    p.poly([[35, 14], [47, 14], [49, 66], [33, 66]], metal);
    // arms and flukes
    p.poly([[33, 60], [49, 60], [64, 54], [74, 42], [78, 60], [66, 74], [50, 82], [32, 82], [16, 74], [4, 60], [8, 42], [18, 54]], metal);
    p.poly([[74, 40], [81, 60], [65, 56]], lighten(M, 0.1)); p.poly([[8, 40], [1, 60], [17, 56]], lighten(M, 0.3));
    // barnacles and weed
    for (const [x, y] of [[24, 70], [30, 75], [55, 72], [38, 53], [61, 66]]) { p.ellipse(x, y, 2.6, 2.2, 0xe0d8c8); p.ellipse(x, y, 1, 0.8, 0x4a4038); }
    for (const x of [18, 28, 58, 64]) for (let i = 0; i < 9; i++) p.rect(x + Math.round(Math.sin(i + x)), 26 + i, 2, 1, 0x4a8a58);
    // a face, and a whistle
    p.poly([[34, 32], [40, 35], [34, 38]], 0xffb040); p.poly([[48, 32], [42, 35], [48, 38]], 0xffb040);
    p.line(33, 30, 40, 33, INK, 2); p.line(49, 30, 42, 33, INK, 2);
    p.rect(36, 44, 10, 4, INK); for (const x of [37, 40, 43]) p.rect(x, 44, 2, 2, 0xd0d8e0);
    p.rect(46, 45, 7, 3, 0xe8c048); p.ellipse(54, 47, 2.6, 2.6, 0xe8c048);
    p.outline(INK);
    return p;
  },
  // the Moon-Eel: a ribbon of light in three loops
  mooneel() {
    const p = new PixelCanvas(92, 66);
    const L = 0xa8c0f8;
    const path: [number, number, number][] = [];
    for (let i = 0; i <= 130; i++) {
      const t = i / 130;
      path.push([6 + t * 62 + Math.sin(t * 10) * 9, 52 - t * 28 + Math.cos(t * 10) * 12, 2.2 + Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.55) * 6.2]);
    }
    for (const [x, y, r] of path) p.ellipse(x, y, r + 1.6, r + 1.6, 0x3a4a98);
    path.forEach(([x, y, r], i) => { p.ellipse(x, y, r, r, i % 9 < 2 ? 0x7890e0 : L); p.ellipse(x - 1, y - r * 0.35, r * 0.55, r * 0.35, 0xf0f8ff); });
    const [hx, hy] = path[130];
    for (let i = 20; i < 118; i += 7) { const [x, y, r] = path[i]; p.poly([[x - 3, y - r], [x, y - r - 5], [x + 3, y - r]], 0x90f0ff); }
    p.ellipse(hx + 7, hy, 13, 9.5, shade3(L, 0.4, 0.25));
    p.poly([[hx + 7, hy + 1], [hx + 26, hy - 3], [hx + 22, hy + 9], [hx + 9, hy + 8]], 0x18183c);
    for (let i = 0; i < 4; i++) { p.poly([[hx + 11 + i * 3.6, hy], [hx + 14 + i * 3.6, hy - 1], [hx + 13 + i * 3.6, hy + 4]], 0xffffff); }
    p.ellipse(hx + 9, hy - 4, 3.4, 3.4, 0x18183c); p.ellipse(hx + 9, hy - 4, 2, 2, 0xfff0a0);
    p.poly([[hx - 3, hy - 7], [hx - 11, hy - 17], [hx + 5, hy - 9]], 0x90f0ff);
    p.outline(0x101438);
    return p;
  },
  // the Long Sleep: something enormous under a patchwork of dark
  longsleep() {
    const p = new PixelCanvas(96, 70);
    const Q = [0x2c2850, 0x3a3468, 0x24304e, 0x48386a];
    p.poly([[3, 68], [6, 42], [18, 20], [40, 8], [62, 10], [80, 26], [92, 50], [94, 68]], (x, y) => {
      const u = Math.floor((x + Math.sin(y * 0.12) * 4) / 13);
      const v = Math.floor((y + Math.sin(x * 0.1) * 4) / 12);
      const near = (x + Math.sin(y * 0.12) * 4) % 13 < 1 || (y + Math.sin(x * 0.1) * 4) % 12 < 1;
      const c = Q[(u * 3 + v * 5) & 3];
      return near ? 0x8078b0 : (u + v) % 3 === 0 && (x % 13) - 6 === 0 && y % 12 === 6 ? 0xfff0a0 : mix(c, 0x0c0a1c, y / 130);
    });
    for (const [x, y] of [[24, 28], [52, 18], [70, 40], [36, 46]]) { p.rect(x, y - 1, 1, 3, 0xfff0a0); p.rect(x - 1, y, 3, 1, 0xfff0a0); }
    // the gap it looks out of
    p.poly([[56, 40], [66, 32], [82, 34], [90, 46], [86, 58], [64, 58]], 0x08060e);
    p.poly([[62, 44], [72, 43], [70, 47]], 0xe8e0ff); p.poly([[88, 45], [79, 43], [80, 48]], 0xe8e0ff);
    p.rect(67, 44, 2, 2, 0xc03050); p.rect(82, 45, 2, 2, 0xc03050);
    for (let i = 0; i < 5; i++) p.poly([[66 + i * 4, 53], [69 + i * 4, 53], [67.5 + i * 4, 57]], 0xd8d0f0);
    // hands holding the hem
    for (const x of [50, 88]) for (let i = 0; i < 4; i++) p.line(x + i * 2 - 4, 58, x + i * 2.6 - 5, 65, 0x9088b8, 2);
    // the small ones it has lain down on
    for (const x of [12, 26, 40]) { p.ellipse(x, 66, 6, 3, 0x0c0a18); p.rect(x - 2, 65, 1, 1, 0xffffff); p.rect(x + 1, 65, 1, 1, 0xffffff); }
    p.outline(0x9890d0);
    return p;
  },
  // the Doldrum: a weather with nowhere to be
  doldrum() {
    const p = new PixelCanvas(112, 82);
    const G = 0x98a0a8;
    const lump = (x: number, y: number, rx: number, ry: number, t = 0) => p.ellipse(x, y, rx, ry, shade3(darken(G, t), 0.28, 0.32));
    lump(24, 58, 23, 20, 0.12); lump(88, 58, 23, 20, 0.2); lump(56, 60, 42, 21, 0.06);
    lump(36, 36, 21, 19, 0.08); lump(76, 36, 21, 19, 0.14); lump(56, 28, 26, 24);
    // sagging folds
    for (const [x0, y0, x1, d] of [[16, 60, 96, 9], [26, 70, 86, 6]]) for (let x = x0; x < x1; x++) p.rect(x, Math.round(y0 + Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * d), 1, 2, darken(G, 0.32));
    // the face: every feature on its way down
    for (const s of [-1, 1]) {
      const x = 56 + s * 13;
      p.ellipse(x, 30, 8, 6, darken(G, 0.35)); p.ellipse(x, 31, 6.4, 4.6, 0xf0f0e0); p.ellipse(x, 33, 2.4, 2.4, INK);
      for (let i = -8; i <= 8; i++) p.rect(x + i, 24 + Math.round(Math.abs(i * 0.2) + s * i * 0.18), 1, 6, darken(G, 0.12));
      p.ellipse(x, 40, 6, 2.4, darken(G, 0.25));
    }
    for (let i = -11; i <= 11; i++) p.rect(56 + i, 48 + Math.round((i * i) / 26), 1, 2, INK);
    // arms folded in its lap, a ship's flag it has forgotten it is wearing
    p.ellipse(38, 66, 15, 7, shade3(darken(G, 0.04), 0.25, 0.3)); p.ellipse(74, 67, 15, 7, shade3(darken(G, 0.1), 0.25, 0.3));
    p.line(60, 8, 66, 0, 0x6a4a30, 2); p.poly([[66, 0], [68, 9], [82, 14], [79, 5]], 0xb84a3c);
    // drips
    for (const [x, h] of [[8, 8], [30, 5], [58, 6], [84, 5], [103, 9]]) p.poly([[x - 2, 72], [x + 2, 72], [x, 73 + h]], 0xb8d0e0);
    p.outline(INK);
    return p;
  },
};
