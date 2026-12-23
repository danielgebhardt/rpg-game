/** Chapter 3's foes. */
import { PixelCanvas, darken, lighten, shade3 } from '../../engine/pixel';

const INK = 0x181018;
const GOLD = 0xe0a830;
const gold = (cx: number) => (x: number, y: number) => (x < cx - 5 ? lighten(GOLD, 0.45) : x > cx + 5 ? darken(GOLD, 0.32) : (x + y) % 11 === 0 ? lighten(GOLD, 0.3) : GOLD);

/** a cog: teeth, a rim, a hole */
function gear(p: PixelCanvas, cx: number, cy: number, r: number, teeth: number, c: number, turn = 0) {
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2 + turn;
    const w = (Math.PI / teeth) * 0.55;
    const at = (d: number, k: number): [number, number] => [cx + Math.cos(a + d) * r * k, cy + Math.sin(a + d) * r * k];
    p.poly([at(-w, 0.8), at(-w * 0.8, 1.27), at(w * 0.8, 1.27), at(w, 0.8)], darken(c, 0.12));
  }
  p.ellipse(cx, cy, r, r, shade3(c, 0.3, 0.3));
  p.ellipse(cx, cy, r * 0.68, r * 0.68, darken(c, 0.25));
  p.ellipse(cx, cy, r * 0.58, r * 0.58, shade3(c, 0.15, 0.25));
}
/** a soldier all in gold: `face` false leaves the helmet empty */
function soldier(p: PixelCanvas, x: number, face: boolean, cape?: number) {
  if (cape !== undefined) p.poly([[x - 12, 24], [x + 12, 24], [x + 19, 62], [x - 19, 62]], (a, b) => ((a + Math.floor(b / 6)) % 7 < 2 ? darken(cape, 0.25) : cape));
  for (const s of [-1, 1]) { p.poly([[x + s * 2, 42], [x + s * 10, 42], [x + s * 10, 62], [x + s * 3, 62]], gold(x)); p.rect(x + (s < 0 ? -12 : 2), 61, 11, 4, darken(GOLD, 0.4)); }
  p.poly([[x - 12, 24], [x + 12, 24], [x + 10, 44], [x - 10, 44]], gold(x));
  p.poly([[x - 11, 41], [x + 11, 41], [x + 13, 50], [x - 13, 50]], (a) => (a % 5 < 1 ? darken(GOLD, 0.5) : 0xc04a34));
  p.ellipse(x, 32, 4, 4, 0xfff0b0); p.ellipse(x, 32, 2, 2, 0xffffff);
  for (const s of [-1, 1]) p.ellipse(x + s * 13, 26, 5.5, 5, shade3(GOLD, 0.45, 0.3));
  p.ellipse(x, 14, 8.5, 9.5, shade3(GOLD, 0.5, 0.35));
  if (face) { p.rect(x - 5, 12, 11, 8, 0xc88a68); p.rect(x - 4, 14, 2, 2, INK); p.rect(x + 3, 14, 2, 2, INK); p.rect(x - 2, 18, 5, 1, 0x7a3a30); }
  else { p.rect(x - 5, 12, 11, 7, INK); p.rect(x - 3, 14, 2, 2, 0xffe070); p.rect(x + 2, 14, 2, 2, 0xffe070); }
  p.rect(x - 8, 9, 17, 3, darken(GOLD, 0.15));
}

export const FOE_ART3: Record<string, () => PixelCanvas> = {
  // white, wet and used to the dark
  eft() {
    const p = new PixelCanvas(52, 32);
    const W = 0xe8d0d0;
    p.poly([[14, 16], [4, 20], [0, 12], [1, 24], [8, 27], [18, 24]], W);
    for (const [x, d] of [[17, -3], [23, 1], [32, -2], [37, 2]]) { p.line(x, 23, x + d, 30, darken(W, 0.12), 3); p.rect(x + d - 1, 30, 5, 1, darken(W, 0.25)); }
    p.ellipse(26, 19, 15, 6.5, shade3(W, 0.3, 0.2));
    p.ellipse(41, 15, 9, 6.5, shade3(W, 0.35, 0.2));
    for (const [dx, dy] of [[-8, -8], [-5, -11], [-1, -11]]) { p.line(36, 10, 36 + dx, 10 + dy, 0xe06078, 2); p.ellipse(36 + dx, 10 + dy + 1, 2, 1.6, 0xf08a98); }
    p.rect(43, 12, 2, 2, 0x903048);
    p.line(39, 19, 49, 18, 0x8a4a58);
    for (let x = 14; x < 36; x += 5) p.ellipse(x, 16, 1.4, 1, 0xf0a8b0);
    p.outline(INK);
    return p;
  },
  // what the bottom of the tank thinks of you
  ooze() {
    const p = new PixelCanvas(48, 36);
    const G = 0x5a9a70;
    p.poly([[3, 35], [5, 24], [12, 12], [22, 6], [33, 8], [42, 20], [45, 35]], (x, y) => ((x * 2 + y * 3) % 19 < 2 ? lighten(G, 0.35) : y > 27 ? darken(G, 0.25) : x < 20 ? lighten(G, 0.14) : G));
    p.ellipse(17, 14, 4, 2.4, 0xc8f0d0);
    // things people have dropped
    p.ellipse(33, 27, 3.4, 3.4, 0xe8c048); p.ellipse(33, 27, 1.8, 1.8, darken(G, 0.3));
    p.line(12, 29, 19, 26, 0xc0c8d0, 2); p.rect(10, 28, 3, 4, 0xc0c8d0);
    for (const [x, r] of [[18, 3.4], [28, 4]]) { p.ellipse(x, 19, r, r, 0xf0ffe8); p.ellipse(x + 1, 19, r * 0.45, r * 0.5, INK); }
    p.poly([[17, 26], [29, 25], [24, 29]], 0x20402c);
    p.outline(INK);
    return p;
  },
  wasp() {
    const p = new PixelCanvas(44, 36);
    for (const [a, b] of [[8, 1], [20, 0]]) p.poly([[22, 14], [a, b], [a + 9, b + 1], [27, 14]], (x, y) => ((x + y) % 5 < 1 ? 0xffffff : 0xb8e0f0));
    p.poly([[18, 15], [6, 18], [1, 28], [5, 30], [14, 28], [22, 21]], (x, y) => ((x - y + 60) % 8 < 3 ? 0x3a2418 : GOLD));
    p.poly([[1, 28], [5, 30], [0, 35]], 0xffffff);
    p.ellipse(24, 17, 6, 5.5, shade3(GOLD, 0.45, 0.3));
    p.ellipse(34, 15, 6, 5.5, shade3(GOLD, 0.5, 0.3));
    p.ellipse(36, 14, 2.8, 3.4, 0x7a1c28); p.px(35, 12, 0xffffff);
    p.line(37, 10, 42, 4, 0x3a2418); p.line(34, 10, 37, 3, 0x3a2418);
    for (const x of [21, 25, 29]) { p.line(x, 21, x - 2, 27, 0x3a2418); p.line(x - 2, 27, x, 32, 0x3a2418); }
    p.line(38, 19, 42, 21, 0x3a2418, 2);
    p.outline(INK);
    return p;
  },
  // somebody took it off; it went on standing guard
  helm() {
    const p = new PixelCanvas(38, 42);
    p.ellipse(19, 38, 12, 3, 0x6a5a8a);
    p.poly([[13, 27], [25, 27], [27, 33], [11, 33]], darken(GOLD, 0.3));
    p.ellipse(19, 19, 13, 13, shade3(GOLD, 0.5, 0.35));
    p.rect(9, 17, 21, 9, INK);
    p.rect(18, 16, 3, 13, lighten(GOLD, 0.2));
    p.rect(11, 20, 4, 3, 0xffe878); p.rect(24, 20, 4, 3, 0xffe878);
    p.rect(6, 13, 27, 3, darken(GOLD, 0.15));
    // plume
    p.poly([[17, 7], [15, 1], [24, 0], [33, 5], [35, 14], [29, 9], [22, 7]], (x, y) => ((x + y) % 4 < 1 ? 0x8a2a28 : 0xd04a38));
    p.rect(5, 16, 3, 9, GOLD); p.rect(31, 16, 3, 9, darken(GOLD, 0.25));
    p.outline(INK);
    return p;
  },
  cog() {
    const p = new PixelCanvas(34, 34);
    gear(p, 17, 16, 11.5, 9, 0xb08848, 0.2);
    p.ellipse(17, 16, 5, 5, 0xfff0c0); p.ellipse(18, 16, 2, 2.6, INK);
    p.line(12, 10, 21, 11, INK, 2);
    p.line(12, 28, 10, 33, 0x6a4a28, 2); p.line(22, 28, 24, 33, 0x6a4a28, 2);
    p.outline(INK);
    return p;
  },
  lens() {
    const p = new PixelCanvas(40, 50);
    for (const [x, d] of [[16, -9], [20, 0], [24, 9]]) p.line(x, 34, x + d, 48, 0x7a5a34, 3);
    p.ellipse(20, 19, 17, 17, shade3(GOLD, 0.4, 0.35));
    p.ellipse(20, 19, 13.5, 13.5, 0x2a3a6a);
    p.ellipse(20, 19, 12, 12, shade3(0x80c8f0, 0.5, 0.35));
    p.ellipse(21, 20, 5.5, 5.5, 0xf8c040); p.ellipse(21, 20, 2.6, 4, INK);
    p.ellipse(14, 12, 3.6, 2.4, 0xffffff);
    p.rect(16, 34, 9, 4, darken(GOLD, 0.2));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.rect(Math.round(20 + Math.cos(a) * 15.3) - 1, Math.round(19 + Math.sin(a) * 15.3) - 1, 2, 2, darken(GOLD, 0.5)); }
    p.outline(INK);
    return p;
  },
  jar() {
    const p = new PixelCanvas(32, 44);
    p.ellipse(16, 27, 14, 15, 0xa8d0d8);
    p.rect(7, 9, 18, 8, 0xa8d0d8);
    p.ellipse(16, 28, 12, 12.5, 0x2c2448);
    p.poly([[8, 22], [11, 14], [16, 19], [21, 13], [25, 23]], 0x2c2448);
    for (const x of [10, 19]) { p.rect(x, 25, 4, 4, 0xf0e8ff); p.rect(x + 1, 26, 2, 2, 0x8040c0); }
    p.rect(12, 33, 9, 2, 0xf0e8ff);
    p.rect(5, 5, 22, 5, 0xb08848); p.rect(5, 5, 22, 2, 0xe0c080);
    p.line(5, 20, 11, 25, 0xffffff); p.line(11, 25, 8, 31, 0xffffff); p.line(11, 25, 15, 23, 0xffffff);
    // smoke at the crack, and a very neat label
    p.ellipse(3, 21, 2.6, 2.6, 0x4a3870); p.ellipse(2, 16, 1.8, 1.8, 0x5a4880);
    p.rect(18, 36, 9, 5, 0xf8f0d8); p.rect(19, 38, 6, 1, 0x5a4a3a);
    p.outline(INK);
    return p;
  },
  sunguard() {
    const p = new PixelCanvas(56, 66);
    soldier(p, 24, true);
    p.line(46, 2, 46, 64, 0x7a5a34, 2);
    p.poly([[46, 0], [51, 10], [46, 14], [42, 10]], 0xf0f0ff);
    p.line(35, 28, 45, 36, darken(GOLD, 0.2), 4);
    p.ellipse(9, 40, 9, 12, shade3(GOLD, 0.4, 0.35)); p.ellipse(9, 40, 5, 7, 0xc04a34); p.ellipse(9, 40, 2.4, 3.4, 0xfff0b0);
    p.outline(INK);
    return p;
  },
  // Captain Aurel: all of the gold, and a cape for the back of it
  aurel() {
    const p = new PixelCanvas(76, 72);
    const q = new PixelCanvas(76, 72);
    soldier(q, 34, true, 0xf4f0e8);
    p.blit(q, 0, 6);
    // rays standing out of the helmet
    for (let i = 0; i < 7; i++) { const a = Math.PI * (1.12 + i * 0.127); p.poly([[34 + Math.cos(a - 0.09) * 9, 19 + Math.sin(a - 0.09) * 9], [34 + Math.cos(a) * 19, 19 + Math.sin(a) * 19], [34 + Math.cos(a + 0.09) * 9, 19 + Math.sin(a + 0.09) * 9]], i % 2 ? 0xffe890 : 0xffffff); }
    p.rect(30, 24, 9, 2, 0x5a3424); p.px(29, 25, 0x5a3424); p.px(39, 25, 0x5a3424);
    // a sword made of the light he likes
    p.line(47, 34, 56, 38, darken(GOLD, 0.2), 4);
    p.line(54, 34, 60, 42, darken(GOLD, 0.35), 3);
    p.poly([[57, 37], [74, 6], [75, 10], [61, 40]], (x, y) => ((x + y) % 6 < 2 ? 0xffffff : 0xfff0a0));
    p.outline(INK);
    return p;
  },
  // the Drain: teeth all the way down
  drain() {
    const p = new PixelCanvas(92, 70);
    const S = 0x4a7a80;
    p.ellipse(46, 62, 44, 8, 0x2a4a6a);
    for (const [x, h, d] of [[12, 30, -8], [80, 34, 8], [22, 14, -7], [70, 12, 8]]) for (let i = 0; i < 18; i++) p.ellipse(x + Math.sin(i / 3.4) * 4 + (d * i) / 18, 60 - (i * h) / 12, 3.8 - i * 0.14, 3, i % 4 ? S : lighten(S, 0.25));
    p.ellipse(46, 42, 31, 26, shade3(S, 0.3, 0.35));
    for (let r = 0; r < 4; r++) {
      const R = 23 - r * 5.6;
      p.ellipse(46, 40, R, R * 0.82, [0x7a3a50, 0x5a2440, 0x38142c, 0x100610][r]);
      if (r < 3) for (let i = 0; i < 12 - r * 2; i++) {
        const a = (i / (12 - r * 2)) * Math.PI * 2 + r * 0.3;
        const at = (k: number, o: number): [number, number] => [46 + Math.cos(a + o) * R * k, 40 + Math.sin(a + o) * R * 0.82 * k];
        p.poly([at(1, -0.12), at(0.76, 0), at(1, 0.12)], 0xf4f0e0);
      }
    }
    for (const [x, y] of [[20, 26], [31, 16], [61, 16], [72, 26]]) { p.ellipse(x, y, 4, 4, 0xf0e890); p.ellipse(x, y, 1.6, 2.6, INK); }
    // the grating it wears
    p.line(26, 9, 66, 9, 0x7a8490, 3); for (const x of [32, 40, 48, 56]) p.line(x, 5, x, 13, 0x7a8490, 2);
    p.outline(INK);
    return p;
  },
  // the Collector: a counting engine with somewhere to put your money
  taxman() {
    const p = new PixelCanvas(82, 80);
    const B = 0x7a3a2c;
    for (const s of [-1, 1]) { p.line(41 + s * 14, 62, 41 + s * 18, 76, 0x5a4a3a, 5); p.rect(41 + s * 18 - 7, 75, 14, 4, 0x3a3028); }
    p.poly([[16, 26], [66, 26], [62, 65], [20, 65]], (x, y) => (y % 9 < 1 ? darken(B, 0.35) : x < 34 ? lighten(B, 0.15) : darken(B, 0.08)));
    p.rect(15, 24, 52, 4, GOLD); p.rect(18, 63, 46, 4, GOLD);
    // the number it is up to
    p.rect(24, 32, 34, 11, INK);
    for (let i = 0; i < 4; i++) { p.rect(26 + i * 8, 34, 6, 7, 0xf8f0d8); p.rect(28 + i * 8, 35, 2, 5, 0xb02820); }
    // a drawer for a mouth, with coins in
    p.rect(22, 49, 38, 10, 0x2a1810); for (let i = 0; i < 8; i++) p.ellipse(26 + i * 4.4, 52 + (i % 2), 2.6, 1.8, i % 3 ? GOLD : 0xfff0a0); p.rect(22, 54, 38, 7, lighten(B, 0.1)); p.ellipse(41, 57, 3, 1.6, GOLD);
    // head: a bell, a visor and two lamps
    p.ellipse(41, 16, 14, 11, shade3(GOLD, 0.4, 0.35)); p.rect(28, 15, 27, 6, INK); p.rect(32, 16, 6, 4, 0xff5040); p.rect(45, 16, 6, 4, 0xff5040); p.rect(39, 1, 5, 6, darken(GOLD, 0.3));
    // arms: a stamp and an open hand
    p.line(17, 32, 6, 44, 0x8a8a94, 4); p.line(6, 44, 9, 56, 0x8a8a94, 4); p.rect(2, 55, 15, 5, 0x5a4a3a); p.rect(1, 60, 17, 5, 0xb02820);
    p.line(65, 32, 75, 42, 0x8a8a94, 4); p.line(75, 42, 72, 53, 0x8a8a94, 4); for (let i = 0; i < 4; i++) p.line(68 + i * 3, 54, 67 + i * 4, 62, 0x8a8a94, 2);
    // the receipt
    for (let i = 0; i < 26; i++) p.rect(60 + Math.round(Math.sin(i / 4) * 2), 44 + i, 9, 1, i % 4 === 1 ? 0xb0a890 : 0xfffaf0);
    p.outline(INK);
    return p;
  },
  // the One Clock: a nail for the sun, with a face
  engine() {
    const p = new PixelCanvas(108, 92);
    gear(p, 17, 66, 14, 10, 0x9a7a48, 0.1); gear(p, 91, 66, 14, 10, 0x9a7a48, 0.4); gear(p, 86, 22, 10, 8, 0xb08848, 0.2); gear(p, 22, 22, 10, 8, 0xb08848, 0);
    // a cabinet with pillars
    p.poly([[24, 90], [28, 50], [80, 50], [84, 90]], (x) => (x % 9 < 1 ? 0x3a2418 : x < 54 ? 0x7a5030 : 0x64402a));
    p.rect(20, 87, 68, 5, darken(GOLD, 0.3));
    // pendulum behind glass
    p.rect(44, 62, 20, 25, 0x1c1420); p.line(54, 60, 49, 78, GOLD, 2); p.ellipse(48, 80, 5, 5, shade3(GOLD, 0.5, 0.3));
    // rays, then the face
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const R = i % 2 ? 39 : 44; p.poly([[54 + Math.cos(a - 0.12) * 30, 38 + Math.sin(a - 0.12) * 28], [54 + Math.cos(a) * R, 38 + Math.sin(a) * (R - 7)], [54 + Math.cos(a + 0.12) * 30, 38 + Math.sin(a + 0.12) * 28]], i % 2 ? GOLD : 0xffe080); }
    p.ellipse(54, 38, 31, 30, shade3(GOLD, 0.4, 0.35));
    p.ellipse(54, 38, 26.5, 25.5, 0x6a4a28);
    p.ellipse(54, 38, 25, 24, shade3(0xfff4d8, 0.3, 0.12));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; const x = 54 + Math.cos(a) * 21; const y = 38 + Math.sin(a) * 20; if (i) p.rect(Math.round(x) - 1, Math.round(y) - 1, 2, i % 3 ? 2 : 4, 0x4a3020); else { p.rect(52, 15, 1, 6, 0xb02820); p.rect(54, 15, 1, 6, 0xb02820); p.rect(56, 15, 1, 6, 0xb02820); } }
    // eyes, a mouth like a keyhole, and both hands nailed to twelve
    for (const x of [43, 65]) { p.ellipse(x, 38, 5.4, 5.4, 0x4a3020); p.ellipse(x, 38, 4, 4, 0xffc040); p.ellipse(x, 38, 1.4, 3.2, INK); }
    p.ellipse(54, 49, 3.6, 3.6, INK); p.poly([[54, 49], [58, 57], [50, 57]], INK);
    p.poly([[51, 38], [54, 17], [57, 38]], 0x2a1c28); p.poly([[52, 40], [54, 24], [56, 40]], 0xb02820); p.ellipse(54, 39, 3, 3, GOLD);
    p.outline(INK);
    return p;
  },
};
