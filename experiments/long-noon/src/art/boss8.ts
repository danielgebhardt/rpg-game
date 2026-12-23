/** The bosses of chapter 10, sculpted for HD-2D. SPOILERS. All of them face right, towards the party. */
import type { Drawn } from '../../../hd2d/src/art/mon1';
import { GOLD, INK, Kit, glass, mat } from '../../../hd2d/src/art/monkit';
import type { P2 } from '../../../hd2d/src/art/monsculpt';

/** Five More Minutes: every child who ever said it, in one nightshirt, with its arms folded. */
export function fiveminutes(): Drawn {
  const k = new Kit(360, 400, [4, 4]);
  const shirt = mat(0xe4ebfa, 'cloth', { bump: 1.1 });
  const stripe = mat(0x7c9cdc, 'cloth', { bump: 1.1 });
  const cap = mat(0x5470c4, 'cloth', { bump: 1.2 });
  const wool = mat(0xfaf6ea, 'fur', { size: 5, bump: 0.8 });
  const iron = mat(0x8c5a44, 'metal', { gloss: 0.9 });
  const brass = GOLD(0xd89a3c);
  const SKIN = [0xf0bc98, 0xa8704c, 0xd89c74, 0x7c5038, 0xf6ccac].map((c) => mat(c, 'smooth', { bump: 0.3 }));
  const HAIR = [0x6a3c20, 0x241a20, 0xe0a848, 0xb85c30].map((c) => mat(c, 'fur', { size: 5 }));
  // the main valve, which is what it is sitting on
  k.L(iron, [[20, 352, -20, 30], [344, 352, -20, 30]], { straight: true }); k.ring(brass, 186, 350, 0, 78, 34, 9);
  for (let i = 0; i < 6; i++) { const a = i * 1.047; k.L(brass, [[186, 350, 0, 6], [186 + Math.cos(a) * 76, 350 + Math.sin(a) * 33, 0, 6]], { straight: true }); }
  for (const x of [52, 316]) k.B(brass, x, 352, 4, 13, 38, 30);
  // the nightshirt, in stripes, like a tent
  k.gown(shirt, 180, 176, 342, 74, 150, 0, 12, 10, 0);
  for (let i = 0; i < 7; i++) { const u = (i - 3) / 3; k.L(stripe, [[180 + u * 62, 184, 40 - Math.abs(u) * 26, 6], [180 + u * 98, 262, 50 - Math.abs(u) * 34, 8], [180 + u * 134, 334, 34 - Math.abs(u) * 30, 9]]); }
  // the others: all looking out of it, all wide awake
  const more: [number, number, number, number][] = [[76, 286, 25, 0], [128, 310, 22, 1], [286, 280, 26, 2], [238, 312, 22, 3]];
  for (const [x, y, r, i] of more) { k.B(HAIR[i % 4], x, y - r * 0.35, 40, r * 1.06, r * 0.86, r); k.B(SKIN[i], x + 2, y + 2, 48, r * 0.9, r * 0.92, r); }
  // feet that don't reach the floor
  for (const x of [130, 234]) { k.B(SKIN[0], x, 350, 62, 26, 15, 24); for (let i = 0; i < 4; i++) k.B(SKIN[0], x + 14 + i * 4, 342 + i * 5, 74 - i * 3, 6, 6, 6); }
  // the arms: folded, and staying folded
  k.L(shirt, [[116, 196, 42, 27], [104, 232, 66, 25], [170, 250, 82, 22]]); k.L(shirt, [[244, 194, 42, 27], [262, 228, 66, 25], [196, 238, 88, 22]]);
  k.B(stripe, 178, 250, 86, 9, 24, 22); k.B(stripe, 190, 238, 94, 9, 24, 20); k.hand(SKIN[0], 200, 250, 92, 17, 0.1, { len: 0.7, n: 4, spread: 0.4 }); k.hand(SKIN[0], 164, 236, 96, 16, 3, { len: 0.7, n: 4, spread: 0.4 });
  // the big one
  k.B(SKIN[0], 184, 122, 40, 74, 66, 60); k.B(SKIN[0], 112, 130, 34, 15, 19, 12); k.B(SKIN[0], 254, 128, 30, 13, 18, 12);
  k.B(SKIN[0], 218, 146, 78, 24, 19, 18); k.B(SKIN[0], 148, 148, 74, 24, 19, 18); k.B(SKIN[0], 188, 128, 98, 10, 9, 9);
  for (let i = 0; i < 9; i++) k.L(HAIR[0], [[118 + i * 16, 90, 62, 12], [108 + i * 18, 104 + (i % 3) * 7, 82, 7], [112 + i * 17 + (i % 2) * 8, 120 + (i % 2) * 6, 86, 3]]);
  k.L(cap, [[116, 78, 30, 28], [180, 56, 50, 40], [250, 76, 28, 27]]); k.L(cap, [[184, 50, 34, 44], [118, 22, 24, 32], [64, 44, 24, 21], [42, 98, 30, 12]]); k.B(wool, 40, 112, 36, 20, 20, 20);
  k.L(wool, [[108, 88, 54, 13], [184, 72, 92, 14], [258, 86, 50, 13]]);
  const p = k.render({ soften: 1, rim: 0xffd8b8 });
  // awake. Extremely awake
  for (const [x, s] of [[154, -1], [216, 1]] as const) { p.ellipse(x, 120, 15, 15, 0xfff8f0); p.ellipse(x + 4, 121, 8, 9, 0x4a6ab0); p.ellipse(x + 5, 121, 4.4, 5, INK); p.ellipse(x + 8, 117, 2.6, 2.6, 0xffffff); p.line(x - s * 17, 106, x + s * 15, 98, 0x4a2818, 5); p.line(x - 13, 137, x + 13, 138, 0xb87894, 3); p.ellipse(x + s * 26, 146, 10, 6, 0xf0907c); }
  k.hole([[164, 166], [184, 158], [212, 160], [218, 172], [198, 182], [172, 180]], 0x6a1c28); p.ellipse(192, 178, 13, 5, 0xe07078); p.rect(182, 161, 8, 6, 0xfff8ee); p.rect(192, 161, 8, 6, 0xfff8ee);
  for (const [x, y, r] of more) { for (const s of [-1, 1]) { p.ellipse(x + 3 + s * r * 0.36, y, r * 0.2, r * 0.24, 0xfff8f0); p.ellipse(x + 4 + s * r * 0.36, y + 1, r * 0.11, r * 0.15, INK); } p.ellipse(x + 4, y + r * 0.46, r * 0.22, r * 0.14 + (x % 3), 0x5a1c28); }
  k.motes(10, [0xb8ccff, 0xffffff], 160);
  return k.out();
}

/** The Overslept Owl: a barn's worth, on a branch that isn't. */
export function nightowl(): Drawn {
  const k = new Kit(360, 390, [4, 4]);
  const dark = mat(0x4c3e5e, 'fur', { size: 7, bump: 1 });
  const mid = mat(0x6e5a7c, 'fur', { size: 7, bump: 1 });
  const pale = mat(0xc4b0bc, 'fur', { size: 6, bump: 0.8 });
  const cream = mat(0xeadcc4, 'fur', { size: 5, bump: 0.7 });
  const horn = mat(0xe08a30, 'smooth', { gloss: 1 });
  const wood = mat(0x7a5636, 'wood', { bump: 1.2 });
  k.L(wood, [[8, 336, -6, 17], [120, 344, 0, 20], [250, 336, 0, 19], [352, 316, -6, 13]]); k.L(wood, [[296, 330, 0, 10], [334, 366, 4, 5]]); k.L(wood, [[60, 340, 0, 10], [30, 372, 4, 5]]);
  for (let i = 0; i < 4; i++) k.P(i % 2 ? dark : mid, -20 + i * 3, [[132 + i * 20, 298], [162 + i * 20, 298], [166 + i * 16, 386 - i * 4], [140 + i * 16, 388 - i * 4]], 6, 7, { dir: 1.5 });
  k.B(dark, 176, 222, 0, 128, 116, 82); k.B(mid, 188, 236, 26, 100, 98, 70); k.B(pale, 200, 250, 48, 76, 80, 56);
  for (let r = 0; r < 6; r++) for (let i = 0; i < 6 - (r % 2); i++) { const x = 146 + i * 21 + (r % 2) * 10; const y = 192 + r * 21; k.P((r + i) % 3 ? pale : cream, 116 - Math.abs(x - 200) * 0.4 - Math.abs(r - 2.5) * 5, [[x - 11, y], [x + 11, y], [x + 7, y + 17], [x, y + 25], [x - 7, y + 17]], 3, 4, { dir: 1.5 }); }
  // wings, wrapped round like a dressing gown
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const x = 184 + s * (106 - i * 3); k.P(i % 2 ? dark : mid, 58 + i * 3, [[x, 162 + i * 16], [x + s * 21, 186 + i * 17], [x + s * (8 - i * 5), 268 + i * 9], [x - s * 24, 236 + i * 10]], 6, 8, { dir: 1.57 - s * 0.3 }); }
  for (const x of [150, 234]) for (let i = -1; i < 2; i++) { k.L(horn, [[x + i * 15, 318, 62, 11], [x + i * 18, 340, 74, 9]]); k.S(mat(0x2c2430, 'smooth', { gloss: 1 }), x + i * 18, 342, 80, 6, x + i * 18 + 4, 364); }
  // the head: two dinner plates and a pair of tufts
  k.B(dark, 186, 112, 34, 104, 78, 70); k.B(mid, 192, 94, 48, 88, 54, 58);
  for (const s of [-1, 1]) { k.L(dark, [[186 + s * 64, 74, 44, 24], [186 + s * 98, 36, 36, 14], [186 + s * 114, 2, 28, 3]]); k.L(pale, [[186 + s * 70, 66, 62, 9], [186 + s * 98, 30, 50, 3]]); k.B(cream, 192 + s * 45, 122, 78, 48, 47, 25); for (let i = 0; i < 14; i++) { const a = i * 0.449; k.L(pale, [[192 + s * 45 + Math.cos(a) * 26, 122 + Math.sin(a) * 26, 100, 3], [192 + s * 45 + Math.cos(a) * 44, 122 + Math.sin(a) * 43, 88, 3]]); } }
  k.P(dark, 108, [[134, 72], [186, 94], [240, 72], [204, 122], [192, 140], [180, 122]], 7, 9); k.L(horn, [[192, 126, 118, 13], [196, 148, 128, 11], [193, 170, 114, 3]]);
  // a nightcap, over one ear, from last night
  const cap = mat(0xb04858, 'cloth', { bump: 1.1 }); k.L(cap, [[196, 50, 60, 42], [250, 26, 54, 27], [304, 46, 50, 14], [322, 78, 52, 7]]); k.L(cream, [[152, 62, 88, 9], [204, 54, 104, 10], [250, 60, 82, 9]]); k.B(cream, 324, 88, 54, 13, 13, 13);
  const p = k.render({ soften: 1, rim: 0xffc890 });
  // one eye open; the other is having five more minutes
  k.eye(238, 122, 24, 24, 0xffb020); p.ellipse(241, 122, 9, 11, INK); p.ellipse(246, 116, 4, 4, 0xffffff); k.lit(246, 116, 0xffffff);
  p.ellipse(148, 124, 26, 24, 0x7a6684); for (let i = -4; i <= 4; i++) p.line(148 + i * 6, 134 - Math.abs(i), 148 + i * 7, 143 - Math.abs(i) * 1.6, INK, 2); p.line(123, 128, 174, 128, INK, 4);
  k.motes(10, [0xffe0b0, 0xc8b8e8], 200);
  return k.out(4);
}

/** The Long Dog: only a small one, with the sun very low behind it. */
export function longdog(): Drawn {
  const k = new Kit(430, 340, [4, 4]);
  const coat = mat(0x2c2648, 'fur', { size: 6, bump: 0.9 });
  const far = mat(0x1e1a36, 'fur', { size: 6, bump: 0.8 });
  const edge = mat(0x54488a, 'fur', { size: 6, bump: 0.8 });
  const red = mat(0xc8443c, 'cloth', { bump: 0.8 });
  // legs as long as a street
  for (const [x, lean] of [[96, -34], [286, 26]] as const) { k.L(far, [[x + 22, 142, -24, 20], [x + 20 + lean * 0.3, 222, -26, 10], [x + 30 + lean, 326, -24, 7]]); k.B(far, x + 38 + lean, 328, -22, 17, 8, 10); }
  k.L(coat, [[74, 124, 0, 38], [150, 112, 8, 40], [236, 118, 10, 38], [298, 104, 10, 42]]); k.L(edge, [[78, 98, 20, 12], [160, 82, 26, 12], [250, 90, 26, 12]]);
  for (const [x, lean] of [[74, -30], [292, 22]] as const) { k.L(coat, [[x, 138, 22, 26], [x - 6 + lean * 0.3, 222, 26, 12], [x + lean, 324, 26, 8]]); k.B(coat, x + 10 + lean, 328, 30, 21, 9, 13); for (let i = 0; i < 3; i++) k.B(edge, x + 18 + lean + i * 6, 330 - i, 38, 5, 5, 6); }
  // a tail that has knocked over trees
  k.L(coat, [[56, 116, 0, 18], [14, 82, -2, 12], [22, 26, -4, 8], [60, 2, -4, 3]]);
  k.L(coat, [[304, 98, 18, 40], [336, 74, 26, 31], [350, 58, 30, 28]]); k.L(red, [[308, 76, 46, 9], [330, 92, 58, 9], [356, 92, 48, 8]]); k.gem(GOLD(0xf0c050), 338, 108, 66, 9, 10, 8);
  k.B(coat, 348, 54, 34, 42, 37, 34); k.L(coat, [[362, 62, 48, 27], [396, 70, 52, 20], [414, 70, 52, 15]]); k.L(edge, [[372, 48, 66, 8], [406, 58, 68, 6]]); k.B(mat(0x14101e, 'smooth', { gloss: 1.4 }), 421, 60, 62, 9, 7, 9);
  for (const [z, x, m] of [[16, 324, far], [64, 332, coat]] as const) k.P(m, z, [[x, 26], [x + 26, 24], [x + 20, 66], [x + 4, 96], [x - 14, 84], [x - 12, 48]], 8, 10, { dir: 1.6 });
  k.L(mat(0xf07890, 'smooth', { gloss: 0.8 }), [[396, 86, 58, 9], [400, 106, 62, 9], [396, 122, 60, 5]]);
  const p = k.render({ soften: 1, rim: 0xffa060 });
  k.eye(372, 48, 9, 10, 0xffe8a0); p.ellipse(375, 48, 5, 6, INK); p.ellipse(377, 45, 2, 2, 0xffffff); p.line(362, 34, 380, 30, 0x54488a, 4);
  p.line(380, 86, 412, 84, 0x0c0814, 3); for (const x of [384, 404]) p.poly([[x, 84], [x + 6, 84], [x + 3, 91]], 0xffffff);
  k.motes(8, [0xffc080], 160);
  return k.out();
}

/** The Tidying: everything that ever had a place for everything, with an apron on. */
export function tidying(): Drawn {
  const k = new Kit(370, 400, [4, 4]);
  const oak = mat(0x8c5834, 'wood', { bump: 1.1, size: 9 });
  const pale = mat(0xb87e4c, 'wood', { bump: 1, size: 9 });
  const dark = mat(0x54301e, 'wood', { bump: 1, size: 9 });
  const brass = GOLD(0xe0b050);
  const linen = mat(0xf8f2e6, 'cloth', { bump: 1 });
  const cloth = [0x7c9cdc, 0xd86858, 0xe8c058, 0x78a878].map((c) => mat(c, 'cloth', { bump: 1.1 }));
  // sixteen feet, or near enough
  for (let i = 0; i < 7; i++) { const x = 72 + i * 38; k.L(dark, [[x, 340, i % 2 ? 40 : 0, 12], [x + (i - 3) * 3, 366, i % 2 ? 46 : 0, 8], [x + (i - 3) * 6, 386, i % 2 ? 50 : 0, 10]]); }
  // two sideboards, a wardrobe, and a press on top
  k.P(oak, -20, [[36, 196], [134, 186], [136, 348], [40, 348]], 7, 8); k.P(oak, -20, [[238, 186], [336, 196], [332, 348], [236, 348]], 7, 8);
  k.P(oak, 6, [[94, 96], [280, 96], [288, 352], [86, 352]], 9, 14); k.P(pale, 22, [[80, 84], [294, 84], [286, 106], [88, 106]], 6, 8); k.P(dark, 14, [[102, 84], [116, 50], [186, 34], [258, 50], [272, 84]], 8, 10); k.gem(brass, 187, 60, 44, 15, 12, 8);
  // drawers, half of them open and full of other people's things
  const D: [number, number, number, number, number][] = [[110, 196, 154, 36, 0], [106, 242, 162, 38, 26], [104, 292, 166, 40, 8]];
  for (const [x, y, w, h, out] of D) { k.P(pale, 38 + out, [[x, y + out * 0.3], [x + w, y + out * 0.3], [x + w, y + h + out * 0.3], [x, y + h + out * 0.3]], 6, 7); for (const s of [0.24, 0.76]) { k.ring(brass, x + w * s, y + h * 0.55 + out * 0.3, 56 + out, 13, 8, 3.5, 0, 3.2); k.B(brass, x + w * s, y + h * 0.42 + out * 0.3, 54 + out, 9, 5, 5); } }
  for (let i = 0; i < 6; i++) k.L(cloth[i % 4], [[118 + i * 25, 246, 50, 11], [122 + i * 25, 232 + (i % 2) * 5, 58, 11], [126 + i * 25, 250, 66, 8]]);
  for (const [x, y, w] of [[46, 214, 74], [252, 214, 74], [48, 268, 74], [252, 270, 72]] as const) { k.P(pale, 12, [[x, y], [x + w, y], [x + w, y + 42], [x, y + 42]], 5, 6); k.B(brass, x + w / 2, y + 21, 28, 8, 8, 8); }
  // the apron
  k.P(linen, 92, [[132, 300], [242, 300], [262, 378], [228, 390], [186, 382], [146, 391], [112, 378]], 6, 10, { dir: 1.5 }); k.L(linen, [[98, 298, 70, 8], [186, 302, 98, 9], [276, 298, 70, 8]]);
  // arms: coat hangers and good intentions. One has a duster; one has your scarf
  k.L(oak, [[92, 154, 26, 18], [44, 176, 44, 14], [22, 130, 58, 11]]); k.hand(pale, 22, 118, 62, 16, -1.6, { len: 1.1, n: 4, spread: 0.5 }); k.L(dark, [[14, 118, 74, 5], [26, 60, 74, 5]], { straight: true }); for (let i = 0; i < 9; i++) k.L(cloth[2], [[27, 62, 70, 6], [27 + Math.cos(i * 0.7) * 26, 34 + Math.sin(i * 0.7) * 27, 70 + (i % 3) * 5, 4]]);
  k.L(oak, [[284, 154, 26, 18], [326, 186, 46, 14], [334, 222, 66, 11]]); k.hand(pale, 334, 232, 70, 16, 1.5, { len: 1.1, n: 4, spread: 0.5 }); k.P(cloth[1], 82, [[308, 240], [356, 236], [360, 262], [350, 266], [354, 288], [314, 290], [318, 266], [306, 262]], 5, 8);
  // brows: the edge of the shelf, and disapproving
  k.L(dark, [[114, 122, 46, 8], [146, 134, 58, 11], [170, 146, 58, 7]]); k.L(dark, [[260, 122, 46, 8], [230, 134, 58, 11], [204, 146, 58, 7]]);
  const p = k.render({ soften: 1, rim: 0xffe0b0 });
  for (const x of [144, 230]) { k.eye(x, 156, 14, 11, 0xffd860); p.ellipse(x + 4, 156, 5, 7, INK); k.lit(x + 7, 152, 0xffffff); }
  // spectacles, on a chain, and a very small mouth
  for (const x of [144, 230]) for (let a = 0; a < 6.28; a += 0.05) p.px(Math.round(x + Math.cos(a) * 24), Math.round(157 + Math.sin(a) * 20), 0xf0d070); p.line(168, 154, 206, 154, 0xf0d070, 2); p.line(170, 185, 206, 183, INK, 4);
  k.motes(12, [0xfff0d0], 220);
  return k.out();
}

/** The Long Night: the size of a sky, and it only wants to know one thing. */
export function longnight(): Drawn {
  const k = new Kit(430, 420, [4, 4]);
  const night = mat(0x1c1c50, 'fur', { size: 13, bump: 0.6 });
  const deep = mat(0x101034, 'fur', { size: 13, bump: 0.6 });
  const blue = mat(0x30307c, 'fur', { size: 12, bump: 0.6 });
  const rim = mat(0x5a50a8, 'fur', { size: 11, bump: 0.5 });
  const quilt = mat(0xd8a048, 'cloth', { bump: 1.2 });
  const quilt2 = mat(0xa85a48, 'cloth', { bump: 1.2 });
  const star = glass(0xfff0c0, { gloss: 1.5 });
  // everything behind it is it as well
  for (const [x, y, r] of [[70, 238, 66], [120, 128, 74], [214, 78, 80], [312, 126, 76], [364, 236, 64], [214, 260, 140]] as const) k.B(deep, x, y, -30, r, r * 0.92, r * 0.5);
  for (const [x, y, r] of [[122, 194, 72], [310, 194, 72], [216, 148, 108], [216, 270, 118]] as const) k.B(night, x, y, 4, r, r * 0.9, r * 0.6);
  for (const s of [-1, 1]) k.L(night, [[216 + s * 66, 96, 12, 34], [216 + s * 102, 46, 6, 22], [216 + s * 112, 2, 0, 5]]);
  for (const [x, y] of [[176, 62], [214, 52], [254, 62]]) k.L(rim, [[x, y + 16, 44, 9], [x + (x - 214) * 0.2, y - 6, 48, 5], [x + (x - 214) * 0.5, y - 22, 40, 2]]);
  k.B(blue, 216, 176, 42, 94, 80, 50);
  // the arms, held round its knees
  k.L(night, [[96, 220, 40, 38], [84, 296, 64, 32], [158, 334, 92, 25]]); k.L(night, [[336, 220, 40, 38], [350, 296, 64, 32], [274, 336, 92, 25]]); k.hand(blue, 172, 334, 98, 22, 0.2, { len: 1, n: 4, spread: 0.4 }); k.hand(blue, 262, 336, 100, 22, 2.95, { len: 1, n: 4, spread: 0.4 });
  // knees, and the eiderdown that it has got round them
  k.B(blue, 168, 336, 52, 50, 48, 36); k.B(blue, 266, 336, 52, 50, 48, 36);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const x = 32 + i * 42 - r * 3; const y = 352 + r * 21 + (i - 4) ** 2 * 1.1 - (i % 4 === 2 ? 9 : 0); k.B((i + r) % 2 ? quilt : quilt2, x + 20, y, 84 + r * 9 - Math.abs(i - 4) * 6, 25, 15, 17, 0.2); }
  for (const [x, y, s] of [[214, 26, 9], [104, 120, 7], [330, 108, 8], [62, 214, 6], [372, 216, 7], [130, 262, 6], [304, 266, 6]] as const) { k.S(star, x, y, 62, s * 0.55, x, y - s * 2.4); k.S(star, x, y, 62, s * 0.55, x, y + s * 2.4); k.S(star, x, y, 62, s * 0.5, x - s * 1.8, y); k.S(star, x, y, 62, s * 0.5, x + s * 1.8, y); }
  const p = k.render({ soften: 2, rim: 0x8078e8 });
  // two eyes like ponds, with something small and far off reflected in them
  for (const s of [-1, 1]) {
    const x = 220 + s * 42; k.eye(x, 172, 26, 30, 0xd8dcff, 0, 1.1); p.ellipse(x, 172, 25, 29, 0xe8eaff); p.ellipse(x + 3, 176, 17, 21, 0x24246c); p.ellipse(x + 3, 178, 10, 13, 0x0c0c30); p.ellipse(x + 9, 166, 6, 7, 0xffffff); p.ellipse(x - 3, 186, 3, 3, 0xffc870); k.lit(x + 9, 166, 0xffffff); k.lit(x - 3, 186, 0xffc870);
    p.line(x - s * 24, 128, x + s * 14, 138, 0x100e34, 6);
  }
  p.ellipse(220, 224, 8, 6, 0x0a0824); p.poly([[178, 206], [184, 218], [180, 228], [173, 218]] as P2[], 0xa8b8ff); k.lit(179, 218, 0xc8d4ff);
  for (let i = 0; i < 150; i++) { const x = (i * 97) % 424; const y = (i * 61 + (i % 7) * 13) % 330; if (k.on(x, y) && Math.hypot((x - 220) / 84, (y - 180) / 62) > 1) { const c = i % 9 ? (i % 4 ? 0x9098f0 : 0xffffff) : 0xffe8a0; p.px(x, y, c); if (i % 5 === 0) k.lit(x, y, c); } }
  k.motes(26, [0xc8ccff, 0xfff0c0], 300);
  return k.out(10);
}
