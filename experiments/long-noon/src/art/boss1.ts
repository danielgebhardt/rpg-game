/** The bosses of chapters 1 and 2 (and the test battle's), sculpted for HD-2D. All of them face right, towards the party. */
import { darken, lighten, mix } from '../../../hd2d/core/engine/pixel';
import { boneMat, type Drawn } from '../../../hd2d/src/art/mon1';
import { GOLD, INK, Kit, VOID, glass, mat } from '../../../hd2d/src/art/monkit';
import { eyeball, type Mat, type P2, type P4 } from '../../../hd2d/src/art/monsculpt';

const DARK = mat(0x241822, 'smooth');
export const IRON = mat(0x66727e, 'metal', { bump: 1.2, gloss: 0.4 });
export const LINK = mat(0x9aa4b0, 'metal', { bump: 0.5, gloss: 0.9 });
export const WOOD = mat(0x7a5232, 'wood', { bump: 1.1 });
export const barnacle = (k: Kit, x: number, y: number, z: number, r: number) => {
  k.L(mat(0xe4dac4, 'bone', { bump: 1.2 }), [[x, y, z, r], [x, y, z + r * 1.1, r * 0.72]]);
  k.B(DARK, x, y, z + r * 1.75, r * 0.42, r * 0.36, 1);
};

/** Old Pinch: a crab as old as the harbour, with an anchor grown into its shell. */
export function oldpinch(): Drawn {
  const k = new Kit(262, 196, [4, 6]);
  const shell = mat(0xb04a34, 'stone', { bump: 0.8, gloss: 0.35 });
  const back = mat(0x7c3230, 'stone', { bump: 0.9 });
  const leg = mat(0xc25a3c, 'skin', { bump: 0.9, gloss: 0.4 });
  const pale = mat(0xe8b088, 'skin', { bump: 0.7 });
  const cx = 104;
  // legs, far then near
  for (const [x, d, z] of [[60, -34, -10], [86, -22, -14], [128, 20, -14], [152, 34, -10]]) k.L(back, [[x, 118, z, 9], [x + d * 0.9, 118, z, 7.5], [x + d * 1.4, 150, z, 5.4], [x + d * 1.2, 182, z, 1.4]]);
  for (const [x, d] of [[50, -40], [74, -26], [136, 26]]) {
    k.L(leg, [[x, 128, 16, 11], [x + d * 0.9, 126, 22, 9], [x + d * 1.35, 158, 24, 6.6], [x + d * 1.15, 190, 22, 1.6]]);
    k.B(pale, x + d * 0.9, 124, 28, 7, 5.5, 5);
  }
  // a dune of a shell, its rim scalloped
  k.B(back, cx, 116, 0, 84, 28, 34);
  k.B(shell, cx, 92, 4, 80, 50, 42, 3);
  for (let i = 0; i < 13; i++) { const a = Math.PI * (1 - i / 12); k.B(shell, cx + Math.cos(a) * 78, 112 + Math.sin(a) * 14, 18 + Math.sin(a) * 18, 10, 8, 8); }
  for (const [x, y, r] of [[64, 66, 12], [92, 54, 15], [122, 54, 13], [146, 74, 12], [78, 90, 10], [110, 84, 12]]) k.B(shell, x, y, 30 + (r - 10), r, r * 0.8, r * 0.7);
  for (const [x, y, r] of [[52, 82, 5], [60, 92, 4], [73, 60, 5], [103, 42, 5.5], [112, 40, 4], [136, 60, 5], [96, 102, 4.4], [128, 98, 5]]) barnacle(k, x, y, 40, r);
  // the anchor, grown in at a slant, and its chain
  k.L(IRON, [[30, 24, 30, 5.6], [58, 74, 44, 6.4], [66, 92, 42, 6]], { straight: true });
  k.L(IRON, [[14, 46, 32, 4], [48, 30, 34, 4]], { straight: true });
  k.ring(IRON, 25, 13, 30, 9, 9, 3.4);
  k.L(IRON, [[42, 104, 40, 1.4], [54, 104, 44, 5], [68, 98, 46, 6], [82, 88, 46, 5], [88, 76, 42, 1.4]]);
  k.chain(LINK, [[22, 20, 32, 0], [10, 58, 30, 0], [16, 96, 28, 0], [6, 134, 26, 0], [14, 168, 26, 0]], 5);
  // weed
  for (const [x, y] of [[84, 122], [116, 126], [40, 112]]) k.L(mat(0x4a8a58, 'goo', { gloss: 0.8 }), [[x, y, 40, 4], [x - 4, y + 14, 42, 3.4], [x + 3, y + 28, 42, 1]]);
  // under the brim: a face
  k.B(DARK, 146, 116, 26, 34, 14, 12);
  k.B(pale, 150, 126, 28, 30, 12, 14);
  for (let i = 0; i < 6; i++) k.L(leg, [[134 + i * 7, 122, 40, 3], [136 + i * 6, 138 + (i % 2) * 4, 42, 1.2]]);
  for (const [x, y, h] of [[132, 46, 88], [164, 52, 92]]) { k.L(leg, [[x - 2, h + 10, 26, 6], [x, y + 14, 30, 4.4]]); k.B(boneMat(0xf4ecd8), x + 1, y, 32, 12, 12, 11); }
  // the small claw, tucked, and the big one
  k.L(leg, [[70, 134, 34, 9], [92, 156, 40, 8], [112, 150, 44, 9]]);
  k.B(leg, 118, 148, 46, 14, 11, 10); k.S(pale, 122, 140, 50, 6, 142, 140, -0.2); k.S(leg, 122, 152, 50, 6, 141, 146, 0.25);
  k.L(leg, [[160, 124, 24, 14], [186, 130, 32, 13], [204, 112, 38, 14]]);
  k.B(shell, 212, 88, 42, 34, 36, 26);
  k.B(shell, 202, 76, 56, 12, 14, 10);
  k.P(shell, 40, [[184, 78], [190, 40], [204, 12], [222, 2], [230, 10], [220, 28], [218, 50], [222, 72]], 14, 14);
  k.P(leg, 34, [[218, 76], [232, 58], [246, 36], [256, 18], [260, 40], [256, 70], [240, 94], [222, 98]], 11, 11);
  for (let i = 0; i < 5; i++) { k.B(boneMat(0xf6ecd4), 221 - i * 0.6, 18 + i * 11, 48, 4.6, 5, 4); k.B(boneMat(0xf6ecd4), 251 - i * 6.4, 28 + i * 10, 42, 4.4, 4.6, 4); }
  for (const [x, y, r] of [[196, 98, 5], [222, 106, 4.4], [206, 60, 4]]) barnacle(k, x, y, 62, r);
  const p = k.render({ soften: 1, rim: 0xffd8a0 });
  eyeball(p, 134, 46, 9, 0xe8a020, { look: [0.45, 0.15] });
  eyeball(p, 166, 52, 9, 0xe8a020, { look: [0.45, 0.15] });
  // a very old temper
  p.line(118, 31, 145, 39, darken(0x7c3230, 0.4), 5); p.line(154, 43, 179, 39, darken(0x7c3230, 0.4), 5);
  p.line(138, 118, 170, 116, INK, 3);
  return k.out();
}

/** The Wickmoth: cathedral-window wings, and a body like a candle burned from both ends. */
export function wickmoth(): Drawn {
  const k = new Kit(286, 226, [2, 8]);
  const lead = mat(0x3c2420, 'metal', { bump: 0.9, gloss: 0.5 });
  const wax = mat(0xf0e0bc, 'smooth', { gloss: 0.5 });
  const drip = mat(0xfaf0d8, 'smooth', { gloss: 0.7 });
  const fluff = mat(0xfff0d8, 'fur', { bump: 0.8 });
  const legm = mat(0x6a3a28, 'smooth');
  const cx = 143;
  const lit: [P2[], number][] = [];
  k.both((s) => {
    const X = (x: number) => cx + s * x;
    const pane = (z: number, c: number, pts: P2[]) => { const q = pts.map(([x, y]) => [X(x), y] as P2); k.P(glass(c, { gloss: 0.7 }), z, q, 4, 3); lit.push([q, c]); };
    // hind wing
    k.P(lead, -14, [[X(8), 116], [X(66), 124], [X(94), 168], [X(64), 212], [X(26), 178]], 5, 4);
    pane(-8, 0xe07038, [[X(0) * 0 + 16, 122], [60, 130], [62, 154], [30, 158]]);
    pane(-8, 0xc83c30, [[66, 132], [86, 168], [68, 184], [64, 156]]);
    pane(-8, 0xf0b048, [[32, 163], [62, 160], [64, 188], [60, 202], [32, 176]]);
    // fore wing: pointed panes in lead
    k.P(lead, -6, [[X(8), 92], [X(26), 40], [X(62), 8], [X(108), 2], [X(138), 26], [X(132), 80], [X(98), 116], [X(54), 126], [X(10), 112]], 6, 4);
    pane(1, 0xf0a848, [[14, 90], [29, 46], [46, 32], [52, 74], [22, 100]]);
    pane(1, 0xf8dc90, [[52, 28], [66, 14], [102, 8], [88, 44], [58, 70]]);
    pane(1, 0xd85838, [[108, 8], [131, 29], [127, 58], [94, 46]]);
    pane(1, 0xe8883c, [[60, 77], [90, 51], [125, 64], [124, 78], [96, 106], [72, 110]]);
    pane(1, 0xc83c38, [[24, 106], [54, 82], [66, 112], [54, 119], [24, 112]]);
    k.L(lead, [[X(8), 96, 8, 5], [X(56), 72, 10, 3.6], [X(106), 7, 4, 2.4]]);
    k.L(lead, [[X(56), 72, 10, 3], [X(128), 62, 6, 1.8]]);
    // a rose window in each
    k.ring(lead, X(84), 38, 9, 15, 15, 3.2);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; k.L(lead, [[X(84), 38, 10, 1.6], [X(84) + Math.cos(a) * 14, 38 + Math.sin(a) * 14, 10, 1.6]], { straight: true }); }
  });
  // legs folded, body in rings of wax
  k.both((s) => { for (const [y, l] of [[104, 30], [120, 34], [136, 26]]) k.L(legm, [[cx + s * 14, y, 12, 3], [cx + s * l, y + 14, 22, 2.4], [cx + s * (l - 10), y + 32, 24, 1]]); });
  for (let i = 0; i < 8; i++) k.B(wax, cx, 96 + i * 13, 18 - i * 0.8, 23 - Math.abs(i - 2) * 2, 10, 18);
  k.S(wax, cx, 192, 12, 10, cx, 219);
  for (const [x, y, l] of [[-17, 116, 26], [14, 108, 34], [-8, 142, 30], [18, 150, 20], [2, 170, 26]]) k.L(drip, [[cx + x, y, 32, 3], [cx + x, y + l, 32, 4.4]]);
  // a ruff, a head, two feathers
  k.B(fluff, cx, 82, 22, 38, 20, 20, 1.57);
  k.both((s) => k.B(fluff, cx + s * 18, 88, 28, 18, 14, 14, 1.2));
  k.B(wax, cx, 54, 26, 24, 22, 20);
  k.B(fluff, cx, 38, 24, 16, 9, 12, -1.57);
  k.both((s) => {
    k.L(legm, [[cx + s * 10, 38, 28, 2.6], [cx + s * 26, 16, 26, 2.2], [cx + s * 52, 4, 22, 1]]);
    for (let i = 0; i < 7; i++) k.L(legm, [[cx + s * (17 + i * 4.6), 27 - i * 3.4, 25, 1.3], [cx + s * (24 + i * 5), 34 - i * 3.2, 24, 0.6]]);
  });
  const p = k.render({ soften: 1, rim: 0xffd890 });
  // the light behind the glass
  for (const [pts, c] of lit) {
    const [x0, x1] = [Math.min(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[0]))];
    const [y0, y1] = [Math.min(...pts.map((q) => q[1])), Math.max(...pts.map((q) => q[1]))];
    k.dye((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 3.2, (y1 - y0) / 3.2, lighten(c, 0.45), 0.5);
  }
  for (const s of [-1, 1]) {
    p.ellipse(cx + s * 11, 53, 8.4, 10, INK);
    k.eye(cx + s * 11, 53, 6, 7.6, 0xffc860, 0, 0.5);
    // burning along the edge
    for (const [x, y, w, h, q] of [[94, 170, 5, 18, 1], [78, 194, 5, 20, 2], [62, 212, 5, 20, 3], [137, 32, 5, 20, 4], [132, 76, 5, 20, 5], [116, 100, 4, 14, 6]]) k.flame(cx + s * x, y, w, h, 0xff9828, s * 3, q + s);
  }
  p.line(cx - 5, 68, cx + 5, 68, 0x8a5a3a, 2);
  k.flame(cx, 32, 7, 32, 0xffa830, 2, 1);
  k.flame(cx, 226, 5, 16, 0xffa830, 0, 3);
  k.wash(cx, 24, 60, 0xffa040, 0.45);
  k.motes(26, [0xffc860, 0xff9030, 0xfff0c0], 200);
  return k.out();
}

/** The Gnomon: a walking sundial, a blade of stone for a head. */
export function gnomon(): Drawn {
  const k = new Kit(236, 262, [4, 4]);
  const st = mat(0xccac7c, 'stone', { bump: 1.2 });
  const low = mat(0x96784e, 'stone', { bump: 1.3 });
  const pale = mat(0xeedab0, 'stone', { bump: 0.6 });
  const brass = GOLD(0xdcae44);
  const cx = 112;
  const cy = 124;
  k.both((d) => {
    k.L(low, [[cx + d * 34, 176, -6, 25], [cx + d * 38, 226, -2, 22]]);
    for (let i = -2; i <= 2; i++) k.L(st, [[cx + d * 36 + i * 9, 182, 12, 5], [cx + d * 38 + i * 9, 230, 14, 5]], { straight: true });
    k.block(st, cx + d * 40, 240, 12, 33, 13);
    k.L(brass, [[cx + d * 36 - 24, 184, 14, 4], [cx + d * 36, 189, 24, 4], [cx + d * 36 + 24, 184, 14, 4]]);
  });
  // far arm, a fist of masonry
  k.L(low, [[44, 92, -4, 18], [24, 128, 4, 15], [22, 162, 14, 14]]); k.block(st, 22, 182, 20, 20, 18, 0.4);
  k.B(st, 46, 84, 8, 26, 22, 20);
  // the dial, tilted to the sky
  k.B(low, cx, cy + 6, 0, 84, 70, 34);
  k.B(st, cx, cy, 12, 80, 66, 30);
  k.ring(pale, cx, cy, 38, 66, 54, 6);
  k.P(pale, 42, Array.from({ length: 28 }, (_, i) => [cx + Math.cos((i / 28) * 6.283) * 58, cy + Math.sin((i / 28) * 6.283) * 47] as P2), 6, 2);
  k.ring(brass, cx, cy, 44, 59, 48, 2.6);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; k.L(i % 3 ? low : brass, [[cx + Math.cos(a) * 44, cy + Math.sin(a) * 36, 47, 2], [cx + Math.cos(a) * 54, cy + Math.sin(a) * 44, 47, i % 3 ? 2 : 3.4]], { straight: true }); }
  k.B(brass, cx, cy, 48, 9, 8, 7);
  // near arm, ending in a clock's long hand
  k.B(st, 184, 84, 14, 25, 22, 20);
  k.L(st, [[188, 96, 18, 18], [206, 126, 26, 15], [208, 146, 32, 13]]);
  k.L(brass, [[194, 144, 38, 4], [209, 150, 46, 5], [224, 142, 38, 4]]);
  k.P(brass, 40, [[202, 146], [216, 146], [222, 186], [212, 238], [203, 186]], 4, 5, { slope: [0.3, 0] });
  // the blade of its head
  k.L(brass, [[76, 72, 26, 5], [cx, 78, 40, 6], [148, 72, 26, 5]]);
  k.P(pale, 26, [[78, 72], [94, 46], [cx, 0], [cx + 2, 72]], 4, 5, { slope: [0.35, 0] });
  k.P(low, 26, [[cx, 0], [130, 46], [146, 72], [cx, 72]], 4, 5, { slope: [-0.35, 0] });
  k.block(st, 74, 74, 14, 16, 11, 1); k.block(st, 150, 74, 14, 16, 11, 2);
  const p = k.render({ soften: 1, rim: 0xffe0a0 });
  // the shadow that ought to tell the time
  for (let y = 0; y < 60; y++) for (let x = 0; x < 60; x++) if (Math.abs(y - x * 0.72) < 7 - x * 0.11 && x < 52) { const o = p.get(cx + x, cy + y); if (o !== null) p.px(cx + x, cy + y, mix(o, 0x382848, 0.68)); }
  k.eye(cx, 54, 11, 8, 0xffa030);
  k.wash(cx, 54, 40, 0xff9030, 0.55);
  k.ember([[60, 206], [70, 218], [66, 232]], 0xf8a838); k.ember([[156, 188], [148, 204], [154, 222]], 0xf8a838); k.ember([[50, 104], [58, 122], [52, 140]], 0xf8a838);
  k.motes(14, [0xffd080, 0xf0b050], 200);
  return k.out();
}

/** The Bosun: an anchor that got up, and still gives the orders. */
export function bosun(): Drawn {
  const k = new Kit(262, 268, [6, 6]);
  const iron = mat(0x5c6c7e, 'metal', { bump: 1.3, gloss: 0.35 });
  const rust = mat(0x9a5a38, 'metal', { bump: 1.3, gloss: 0.2 });
  const weed = mat(0x4a8a58, 'goo', { gloss: 0.9 });
  const cx = 124;
  // chain about its shoulders
  k.chain(LINK, [[cx, 24, -10, 0], [58, 30, -8, 0], [22, 68, -4, 0], [36, 118, 0, 0], [8, 172, 6, 0], [18, 214, 10, 0]], 7);
  k.chain(LINK, [[cx, 24, -10, 0], [190, 26, -8, 0], [232, 66, 4, 0], [216, 120, 18, 0], [246, 172, 26, 0], [226, 214, 28, 0], [240, 246, 28, 0]], 7);
  // ring, stock, shank
  k.ring(iron, cx, 26, 6, 19, 19, 7);
  k.L(iron, [[cx, 44, 6, 14], [cx, 120, 10, 18], [cx, 204, 12, 26]], { straight: true });
  k.L(WOOD, [[30, 68, 16, 8], [76, 66, 20, 11], [cx, 65, 22, 13], [172, 66, 20, 11], [218, 68, 16, 8]]);
  for (const x of [52, 92, 156, 196]) k.L(rust, [[x, 54, 32, 3], [x, 66, 36, 3.4], [x, 80, 32, 3]]);
  // arms and flukes: they are what it walks on
  k.L(iron, [[cx, 226, 14, 25], [74, 218, 16, 20], [36, 184, 18, 15], [20, 146, 18, 9]]);
  k.L(iron, [[cx, 226, 14, 25], [174, 218, 16, 20], [212, 184, 18, 15], [228, 146, 18, 9]]);
  k.P(iron, 20, [[18, 112], [54, 176], [36, 186], [4, 172]], 6, 7, { slope: [0.3, 0] }); k.P(iron, 20, [[230, 112], [194, 176], [212, 186], [244, 172]], 6, 7, { slope: [-0.3, 0] });
  k.B(iron, cx, 236, 16, 34, 22, 22);
  k.B(rust, 90, 226, 34, 9, 6, 4); k.B(rust, 160, 214, 30, 12, 7, 4); k.B(rust, cx + 10, 108, 22, 8, 12, 5);
  // a face in the shank, jaw and all
  k.B(iron, cx, 116, 22, 34, 34, 18);
  k.L(iron, [[cx - 28, 100, 34, 6], [cx - 4, 110, 42, 6]]); k.L(iron, [[cx + 28, 100, 34, 6], [cx + 4, 110, 42, 6]]);
  k.L(iron, [[cx - 24, 146, 26, 8], [cx, 156, 36, 9], [cx + 24, 146, 26, 8]]);
  k.S(rust, cx, 116, 40, 6, cx + 3, 130);
  for (const [x, y, r] of [[78, 236, 6], [92, 246, 5], [170, 232, 6.5], [110, 178, 5], [146, 190, 6], [138, 88, 4], [46, 180, 5], [206, 192, 5]]) barnacle(k, x, y, 34, r);
  for (const [x, l] of [[44, 38], [70, 28], [168, 34], [186, 46], [206, 30]]) k.L(weed, [[x, 76, 26, 4], [x + 5, 76 + l * 0.5, 28, 4], [x - 2, 76 + l, 28, 1]]);
  // the whistle
  k.L(GOLD(), [[cx + 16, 141, 48, 4], [cx + 38, 138, 50, 4.4]]); k.B(GOLD(), cx + 46, 143, 50, 9, 9, 7);
  k.chain(GOLD(), [[cx + 48, 152, 48, 0], [cx + 38, 172, 44, 0], [cx + 14, 180, 42, 0]], 3);
  const p = k.render({ soften: 1, rim: 0x9ad0f0 });
  k.eye(cx - 15, 114, 8, 4, 0xffb040, 0.35); k.eye(cx + 15, 114, 8, 4, 0xffb040, -0.35);
  p.poly([[cx - 20, 137], [cx + 20, 137], [cx + 16, 149], [cx - 16, 149]], INK);
  for (let i = 0; i < 6; i++) { p.rect(cx - 17 + i * 6, 137, 5, 5, 0xc8ccd0); if (i % 2) p.rect(cx - 15 + i * 6, 144, 4, 4, 0x9aa0a8); }
  k.wash(cx, 114, 34, 0xffa030, 0.35);
  return k.out();
}

/** The Moon-Eel: a ribbon of light, in three loops. */
export function mooneel(): Drawn {
  const k = new Kit(322, 214, [6, 6]);
  const body = mat(0x90a8ee, 'smooth', { gloss: 1.1 });
  const band = mat(0x5c70c8, 'smooth', { gloss: 1 });
  const belly = mat(0xe4f0ff, 'smooth', { gloss: 0.8 });
  const fin = glass(0x70e0f8, { gloss: 0.8 });
  const path: P4[] = [];
  for (let i = 0; i <= 90; i++) {
    const t = i / 90;
    path.push([22 + t * 180 + Math.sin(t * 13) * 30, 164 - t * 86 + Math.cos(t * 13) * 38, Math.sin(t * 13) * 16 + t * 18, 3 + Math.sin(Math.min(1, t * 1.25) * 1.73) * 18]);
  }
  // a frill all down its back
  for (let i = 10; i < 88; i += 4) { const [x, y, z, r] = path[i]; const [a, b] = path[i + 1]; const n = Math.hypot(a - x, b - y) || 1; k.S(fin, x + ((b - y) / n) * r * 0.7, y - ((a - x) / n) * r * 0.7, z - 4, r * 0.42, x + ((b - y) / n) * (r + 17) - 6, y - ((a - x) / n) * (r + 17), 0.15); }
  for (let i = 0; i < 90; i += 2) k.L(i % 10 < 4 ? band : body, [path[i], path[Math.min(90, i + 2)]], { straight: true });
  for (let i = 8; i < 90; i += 2) { const [x, y, z, r] = path[i]; k.B(belly, x + r * 0.2, y + r * 0.42, z + r * 0.52, r * 0.6, r * 0.4, r * 0.4); }
  const [hx, hy] = path[90];
  // the head
  k.S(fin, hx - 6, hy - 16, 22, 12, hx - 44, hy - 58, 0.2); k.S(fin, hx - 14, hy - 6, 34, 9, hx - 52, hy - 22, 0.15); k.S(fin, hx - 6, hy + 16, 34, 9, hx - 34, hy + 44, -0.2);
  k.B(body, hx + 14, hy - 2, 30, 38, 28, 26);
  k.L(body, [[hx + 26, hy - 10, 36, 20], [hx + 54, hy - 10, 38, 13], [hx + 72, hy - 8, 38, 8]]);
  k.L(belly, [[hx + 12, hy + 18, 34, 14], [hx + 40, hy + 26, 36, 9], [hx + 60, hy + 22, 36, 5]]);
  k.L(fin, [[hx + 62, hy - 14, 44, 2.4], [hx + 80, hy - 32, 44, 1.8], [hx + 84, hy - 48, 42, 1]]);
  const p = k.render({ soften: 2, rim: 0xc0f8ff });
  p.poly([[hx + 14, hy + 8], [hx + 44, hy + 4], [hx + 76, hy], [hx + 60, hy + 18], [hx + 34, hy + 18]], 0x141438);
  p.poly([[hx + 24, hy + 13], [hx + 46, hy + 12], [hx + 54, hy + 16], [hx + 34, hy + 17]], 0x7a4888);
  for (let i = 0; i < 7; i++) p.poly([[hx + 20 + i * 8, hy + 7 - i], [hx + 26 + i * 8, hy + 6 - i], [hx + 24 + i * 8, hy + 14 - i]], 0xffffff);
  for (let i = 0; i < 4; i++) p.poly([[hx + 34 + i * 7, hy + 18], [hx + 39 + i * 7, hy + 18], [hx + 37 + i * 7, hy + 12]], 0xe8f0ff);
  k.eye(hx + 30, hy - 14, 9, 8, 0xffe880, 0.15);
  // moonlight inside it
  for (let i = 12; i < 90; i += 5) { const [x, y, , r] = path[i]; for (let j = -2; j <= 2; j++) for (let q = -2; q <= 2; q++) if (j * j + q * q < 6 && k.on(x + q, y - r * 0.3 + j)) k.lit(x + q, y - r * 0.3 + j, j * j + q * q < 2 ? 0xffffff : 0xa8f0ff); }
  k.wash(hx + 84, hy - 48, 30, 0x90f0ff, 0.6);
  for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) if (Math.hypot(i, j) < 5) k.lit(hx + 84 + i, hy - 48 + j, Math.hypot(i, j) < 2.6 ? 0xffffff : 0x90f0ff);
  k.motes(30, [0x90f0ff, 0xc8d8ff, 0xffffff], 200);
  return k.out();
}

/** The Long Sleep: something enormous under a patchwork of dark. */
export function longsleep(): Drawn {
  const k = new Kit(300, 218, [4, 4]);
  const Q = [0x2e2a56, 0x40386e, 0x26345a, 0x523e74].map((c) => mat(c, 'cloth', { bump: 0.9, size: 7 }));
  const seam = mat(0x9088c4, 'cloth');
  const hand = mat(0xa49cca, 'skin', { bump: 1 });
  // one hill of quilt, sewn from squares that sag
  const top = (x: number) => 200 - 176 * Math.sin(Math.min(1, Math.max(0, (x - 4) / 288)) * Math.PI) ** 0.62;
  for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) {
    const at = (a: number, b: number): P2 => { const x = 6 + a * 35.6 + Math.sin(b * 2 + a) * 5; const y0 = top(x); return [x, y0 + (206 - y0) * (b / 5) + Math.sin(a * 1.7 + b) * 4]; };
    const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
    const f = Math.sin(((i + 0.5) / 8) * Math.PI);
    k.P(Q[(i * 3 + j * 5) & 3], f * 30 + j * 3, [a, b, c, d], 12, 8, { slope: [(i - 3.5) * -0.04, -0.05 * (4 - j)] });
    k.L(seam, [[a[0], a[1], f * 30 + j * 3 + 2, 1.7], [d[0], d[1], f * 30 + j * 3 + 4, 1.7]], { straight: true });
    k.L(seam, [[a[0], a[1], f * 30 + j * 3 + 2, 1.7], [b[0], b[1], f * 30 + j * 3 + 2, 1.7]], { straight: true });
  }
  for (const [x, y, x1, y1, r] of [[60, 70, 110, 200, 12], [120, 40, 150, 200, 14], [30, 130, 50, 204, 9]]) k.L(Q[0], [[x, y, 30, r * 0.3], [(x + x1) / 2 - 8, (y + y1) / 2, 38, r], [x1, y1, 40, r * 0.8]]);
  // the gap it looks out of
  k.P(VOID, 52, [[172, 122], [196, 96], [236, 92], [268, 110], [282, 146], [266, 184], [198, 186], [176, 160]], 8, 3);
  k.L(Q[3], [[168, 166, 54, 9], [170, 124, 58, 11], [198, 92, 60, 12], [238, 86, 60, 12], [274, 108, 58, 11], [288, 150, 54, 9]]);
  // hands that hold the hem
  for (const [x, y, s] of [[172, 176, 1], [272, 176, -1]]) for (let i = 0; i < 5; i++) { const X = x + s * (i * 9 - 8); k.L(hand, [[X, y - 12, 66, 6.4], [X + s * 2, y + 2, 72, 5.4], [X, y + 18, 68, 4]]); k.S(boneMat(0xe0d8f0), X, y + 18, 70, 3.6, X - s * 2, y + 31); }
  k.L(Q[1], [[160, 196, 60, 10], [226, 202, 66, 12], [292, 196, 60, 10]]);
  const p = k.render({ soften: 2, rim: 0x9088f0 });
  // eyes in the dark, wide awake
  for (const [x, s] of [[206, 1], [250, -1]]) {
    p.poly([[x - 18, 126 - s * 7], [x + 18, 126 + s * 7], [x + 8, 142], [x - 8, 142]], 0xe8e0ff);
    p.ellipse(x + 2, 133, 5, 6, 0xc03050); p.ellipse(x + 2, 133, 2, 4, INK);
    k.lit(x, 131, 0xffffff);
    for (let j = -5; j <= 5; j++) for (let i = -4; i <= 4; i++) if (Math.hypot(i / 4, j / 5) < 1 && Math.hypot(i / 2, j / 4) > 1) k.lit(x + 2 + i, 133 + j, 0xe04868);
  }
  for (let i = 0; i < 9; i++) { p.poly([[194 + i * 8, 158], [201 + i * 8, 158], [197.5 + i * 8, 170 + (i % 2) * 3]], 0xd8d0f0); if (i < 8) p.poly([[198 + i * 8, 180], [205 + i * 8, 180], [201.5 + i * 8, 171]], 0xb0a8d0); }
  // stars sewn on
  for (const [x, y, r] of [[52, 126, 5], [98, 72, 6], [140, 52, 5], [84, 160, 5], [140, 128, 6], [222, 62, 5], [36, 176, 4], [130, 184, 4]]) for (let i = -r; i <= r; i++) { k.lit(x + i, y, Math.abs(i) < 2 ? 0xffffff : 0xffe890); k.lit(x, y + i, Math.abs(i) < 2 ? 0xffffff : 0xffe890); if (Math.abs(i) < r / 2) { k.lit(x + i, y + i, 0xffe890); k.lit(x + i, y - i, 0xffe890); } }
  // the small ones it has lain down on
  for (const x of [26, 66, 108, 150]) { p.ellipse(x, 208, 17, 9, 0x0c0a18); for (const d of [-5, 5]) { k.lit(x + d, 206, 0xffffff); k.lit(x + d + 1, 206, 0xffffff); k.lit(x + d, 207, 0xffffff); k.lit(x + d + 1, 207, 0xffffff); } }
  return k.out();
}

/** The Doldrum: a weather with nowhere to be. */
export function doldrum(): Drawn {
  const k = new Kit(344, 262, [4, 10]);
  const G = (d: number, m: Partial<Mat> = {}) => mat(darken(0xa8b0b8, d), 'goo', { bump: 0.35, gloss: 0.25, ...m });
  const cx = 170;
  // great sagging cloud, heavier the lower it gets
  for (const [x, y, rx, ry, z, d] of [[72, 176, 68, 56, -12, 0.2], [268, 176, 68, 56, -12, 0.26], [cx, 186, 124, 60, 0, 0.12], [108, 112, 62, 56, -4, 0.12], [232, 112, 62, 56, -4, 0.18], [cx, 86, 78, 72, 4, 0], [120, 48, 34, 28, -8, 0.05], [216, 44, 36, 28, -8, 0.1], [40, 206, 36, 28, 0, 0.25], [302, 208, 36, 28, 0, 0.3]]) k.B(G(d), x, y, z, rx, ry, Math.min(rx, ry) * 0.62);
  for (const [x, y, r, z] of [[88, 74, 24, 8], [252, 78, 24, 8], [170, 22, 28, 2], [24, 160, 24, 2], [318, 162, 24, 2], [60, 128, 24, 12], [282, 132, 22, 12]]) k.B(G(0.04), x, y, z, r, r * 0.86, r * 0.7);
  // folds of belly
  k.L(G(0.1), [[56, 176, 34, 10], [cx, 214, 58, 18], [286, 176, 34, 10]]);
  k.L(G(0.16), [[80, 208, 36, 9], [cx, 236, 56, 14], [262, 208, 36, 9]]);
  // cheeks, bags, brows, all of it on its way down
  k.both((s) => {
    k.B(G(0.02), cx + s * 48, 128, 44, 28, 26, 18);
    k.L(G(0.3), [[cx + s * 18, 112, 52, 3.4], [cx + s * 40, 124, 56, 5], [cx + s * 62, 114, 48, 3.4]]);
    k.L(G(0.36), [[cx + s * 14, 72, 54, 7], [cx + s * 42, 72, 56, 9], [cx + s * 68, 92, 46, 6]]);
  });
  k.B(G(0.02), cx, 118, 54, 13, 17, 12);
  // arms folded in its lap
  k.L(G(0.04), [[52, 168, 40, 20], [92, 208, 62, 20], [156, 206, 70, 16]]); k.L(G(0.1), [[290, 168, 40, 20], [250, 212, 62, 20], [186, 216, 74, 16]]);
  for (let i = 0; i < 4; i++) { k.L(G(0.02), [[154 + i, 198 + i * 6, 78, 5], [174, 198 + i * 6, 80, 4.4]]); k.L(G(0.1), [[186, 206 + i * 6, 82, 5], [168, 208 + i * 6, 82, 4.4]]); }
  // a ship it has forgotten it is wearing
  k.L(WOOD, [[196, 34, 20, 5], [212, -4, 18, 3]], { straight: true });
  k.P(mat(0xb84a3c, 'cloth', { bump: 1.2 }), 18, [[212, -4], [238, 4], [260, 0], [252, 22], [232, 26], [205, 18]], 4, 4);
  k.P(WOOD, 18, [[130, 22], [222, 28], [208, 48], [146, 44]], 5, 6);
  const p = k.render({ soften: 3, limit: 5, rim: 0xd8f0ff });
  for (const s of [-1, 1]) {
    const x = cx + s * 40;
    eyeball(p, x, 94, 17, 0x7088a0, { ry: 13, look: [0.15, 0.55] });
    // lids at half mast
    for (let j = -15; j <= -1 + s * 0; j++) for (let i = -19; i <= 19; i++) if (Math.hypot(i / 19, j / 15) < 1) p.px(x + i, 93 + j + Math.round(i * s * 0.12), j > -3 ? 0x5a6470 : mix(0x98a0a8, 0x7c858e, (j + 15) / 15));
  }
  for (let i = -36; i <= 36; i++) { const y = 154 + Math.round((i * i) / 80); p.rect(cx + i, y, 1, 4, 0x2c323c); p.rect(cx + i, y + 4, 1, 1, 0xc0c8d0); }
  // it drips
  for (const [x, y, h] of [[24, 226, 22], [64, 232, 14], [104, 242, 14], [150, 248, 12], [200, 248, 12], [244, 240, 16], [292, 232, 20], [322, 224, 14]]) for (let j = 0; j < h; j++) p.rect(Math.round(x - 3 + j / 6), y + j, Math.max(1, 6 - Math.round(j / 3.4)), 1, j < 4 ? 0x98a8b8 : 0xb8dcf0);
  return k.out();
}
