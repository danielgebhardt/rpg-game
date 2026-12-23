/** The bosses of chapter 6, sculpted for HD-2D: dark shapes that have to read against the dark. All of them face right, towards the party. */
import { type RGB } from '../../../hd2d/core/engine/pixel';
import type { Drawn } from '../../../hd2d/src/art/mon1';
import { GOLD, INK, Kit, glass, mat } from '../../../hd2d/src/art/monkit';
import { type P2, type P4 } from '../../../hd2d/src/art/monsculpt';

const PALE: RGB = 0xe8e0ff;
const oval = (x: number, y: number, rx: number, ry: number, n = 28): P2[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.283) * rx, y + Math.sin((i / n) * 6.283) * ry]);

/** The Snuffer: a lamplighter's long shadow, with the lamplighter's tool where its head should be. */
export function snuffer(): Drawn {
  const k = new Kit(290, 322, [4, 4]);
  const skin = mat(0x5a4c94, 'cloth', { bump: 0.7 });
  const coat = mat(0x483c80, 'cloth', { bump: 1 });
  const lining = mat(0x8a3a6c, 'cloth', { bump: 0.7 });
  const brass = mat(0xc89a48, 'metal', { bump: 0.5, gloss: 1 });
  const wood = mat(0x7a6090, 'wood');
  // stilts of legs, too many joints
  for (const [x, a, b, c, z] of [[82, 44, 74, 40, -14], [118, 152, 128, 160, -8], [92, 74, 100, 82, 12], [128, 176, 160, 190, 16]] as const) {
    k.L(skin, [[x, 176, z, 12], [a, 218, z + 6, 8], [b, 262, z + 4, 7], [c, 306, z + 8, 5]]);
    k.B(skin, a, 218, z + 8, 10); k.B(skin, b, 262, z + 6, 8);
    k.L(skin, [[c, 306, z + 10, 6], [c + 20, 312, z + 14, 4]]);
  }
  // coat tails, then the bent back
  k.gown(lining, 104, 130, 236, 34, 52, -6, 6, 10, -8);
  k.L(coat, [[106, 188, 8, 34], [92, 136, 10, 42], [108, 82, 14, 36], [146, 50, 20, 22]]);
  k.P(coat, 30, [[70, 96], [112, 70], [134, 104], [126, 170], [132, 232], [112, 222], [98, 244], [82, 220], [58, 236], [64, 160]], 12, 10);
  for (const [x, y] of [[118, 124], [116, 148], [114, 172]]) k.B(brass, x, y, 48, 5.5);
  k.P(lining, 40, [[116, 74], [142, 60], [146, 92], [122, 108]], 7, 6);
  // the neck goes over and down again
  k.L(skin, [[144, 52, 26, 17], [178, 24, 30, 12], [214, 26, 34, 11], [228, 54, 36, 12]]);
  for (const [x, y] of [[164, 34], [186, 24], [206, 24]]) k.B(brass, x, y, 38, 4, 13, 8);
  // the cone
  k.P(brass, 36, [[220, 46], [238, 46], [252, 84], [284, 142], [264, 152], [232, 155], [200, 152], [180, 142], [208, 84]], 26, 24);
  k.ring(GOLD(0xe8c060), 232, 142, 44, 52, 13, 6); k.ring(GOLD(0xe8c060), 230, 84, 62, 23, 6, 3.4);
  k.ring(brass, 220, 40, 50, 10, 11, 4);
  // one arm lit up along the wick pole, the other reaching in, gently
  k.L(skin, [[84, 106, 34, 14], [44, 148, 48, 10], [58, 196, 58, 8]]); k.B(skin, 44, 148, 50, 11);
  k.L(wood, [[22, 92, 62, 4.5], [84, 296, 66, 4.5]], { straight: true }); k.S(brass, 22, 94, 64, 7, 10, 58, 0.2); k.L(brass, [[20, 88, 66, 5], [38, 72, 66, 3.5], [44, 82, 66, 2]]);
  k.hand(skin, 58, 200, 68, 12, 0.3, { len: 1.3, n: 4 });
  k.L(skin, [[132, 96, 42, 13], [166, 144, 56, 9], [192, 186, 60, 7]]); k.B(skin, 166, 144, 58, 10); k.hand(skin, 196, 192, 62, 12, 0.7, { len: 1.7, n: 4, spread: 0.7 });
  const p = k.render({ soften: 1, rim: 0xb8b0ff });
  // under the cone it is properly dark, and something looks out
  p.ellipse(232, 143, 45, 9, 0x07040f);
  for (const [x, r] of [[215, 5], [246, 6]]) { p.ellipse(x, 143, r + 2, r * 0.7 + 1.6, 0x5a48b8); p.ellipse(x, 143, r, r * 0.7, 0xffffff); k.lit(x, 143, PALE); k.lit(x - 1, 143, PALE); }
  // smoke from the last one
  for (let i = 0; i < 46; i++) { const t = i / 46; const x = 232 + Math.sin(t * 8) * 9 * (1 + t); const r = 1.6 + t * 4; p.ellipse(x, 160 + t * 66, r, r * 0.8, t > 0.7 ? 0x54488c : 0x7a6cb8); }
  k.motes(14, [0xffb060, 0xc8b8ff], 300);
  return k.out();
}

/** The Inkwell: tipped over a year ago, and still coming out. */
export function inkwell(): Drawn {
  const k = new Kit(338, 246, [4, 6]);
  const glassy = glass(0x5874c8, { gloss: 1.3 });
  const dark = mat(0x2c2468, 'goo', { gloss: 1.3 });
  const deep = mat(0x1c1648, 'goo', { gloss: 1.1 });
  const brass = GOLD(0xc8a050);
  // the pool it lies in
  k.B(deep, 178, 224, -8, 158, 16, 40);
  for (const [x, y, r] of [[34, 222, 16], [76, 230, 18], [292, 228, 24], [322, 226, 12]]) k.B(deep, x, y, 4, r, r * 0.5, 12);
  // the bottle on its side: a fat cut-glass box
  k.P(glassy, 0, [[34, 92], [64, 58], [164, 42], [200, 74], [206, 164], [176, 206], [70, 212], [32, 174]], 24, 26);
  for (const y of [84, 112, 140, 168]) k.L(glass(0x88a4f0), [[42, y + 8, 34, 4], [110, y, 42, 5], [180, y - 2, 36, 4]], { flat: 0.6 });
  k.P(mat(0xe8dcc0, 'cloth', { bump: 0.4 }), 46, [[72, 96], [146, 88], [152, 158], [78, 166]], 4, 5);
  k.ring(brass, 206, 118, 14, 16, 48, 9); k.ring(brass, 216, 118, 20, 13, 40, 7);
  // what comes out has shoulders
  k.L(dark, [[208, 118, 20, 34], [240, 124, 26, 40], [268, 152, 26, 42], [278, 204, 18, 48]]);
  k.B(dark, 262, 112, 38, 46, 42, 36); k.L(dark, [[238, 84, 34, 12], [226, 60, 32, 8], [232, 40, 30, 3]]); k.L(dark, [[270, 78, 34, 11], [282, 52, 32, 7], [276, 34, 30, 3]]);
  // arms of ink: one draws the dark in, one holds a quill like a spear
  k.L(dark, [[288, 148, 40, 18], [318, 166, 48, 13], [322, 198, 50, 10]]); k.hand(dark, 320, 202, 52, 11, 1.4, { len: 1.5, n: 4 });
  k.L(dark, [[240, 156, 48, 17], [216, 186, 60, 13], [236, 206, 64, 10]]); k.hand(dark, 240, 204, 66, 11, -0.6, { len: 1.1, n: 4 });
  const plume = mat(0xe4daf8, 'feather', { size: 6, bump: 0.9 });
  k.L(mat(0xb8a8d8, 'smooth'), [[252, 226, 76, 2.4], [226, 170, 78, 3], [196, 88, 72, 3], [170, 14, 64, 2]]);
  k.P(plume, 66, [[222, 160], [196, 132], [168, 84], [156, 34], [164, 6], [186, 36], [208, 86], [224, 128]], 9, 7, { dir: 1.2 });
  k.S(brass, 250, 220, 78, 4, 258, 238);
  for (const [x, y, r] of [[222, 30, 4], [302, 44, 5], [318, 92, 4], [246, 24, 3]]) k.B(dark, x, y, 30, r);
  for (const [x, l] of [[238, 18], [264, 28], [286, 14]]) k.L(dark, [[x, 148, 62, 7], [x, 148 + l, 62, 5], [x, 154 + l, 62, 6]]);
  const p = k.render({ soften: 1, rim: 0x9aa8ff });
  // a label nobody can read any more
  for (const [y, w] of [[108, 56], [119, 46], [130, 60], [141, 30]]) for (let x = 0; x < w; x++) p.px(84 + x, y - Math.round(x * 0.1) + Math.round(Math.sin(x * 1.3) * 1.4), 0x3a2c60);
  p.ellipse(126, 146, 9, 7, 0x2a1c58);
  // eyes at different heights, and a mouth like a torn page
  for (const [x, y, r] of [[250, 104, 11], [280, 100, 14], [268, 128, 5]]) { p.ellipse(x, y, r + 2, r + 2, 0x6858d0); p.ellipse(x, y, r, r, 0xf6f2ff); p.ellipse(x + 3, y + 1, r * 0.36, r * 0.46, 0x140c30); }
  k.hole([[238, 142], [256, 136], [272, 142], [288, 134], [300, 138], [288, 156], [262, 160], [246, 154]], 0x08040f);
  for (const x of [252, 266, 280]) p.poly([[x, 140], [x + 7, 139], [x + 3, 147]], 0xd8d0ff);
  return k.out(4);
}

/** The Understudy: nine hats, every part, and nobody underneath. */
export function understudy(): Drawn {
  const k = new Kit(276, 318, [4, 6]);
  const red = mat(0xa83258, 'cloth', { bump: 1 });
  const plum = mat(0x5a3480, 'cloth', { bump: 0.9 });
  const lace = mat(0xf0e8ff, 'cloth', { bump: 0.7 });
  const face = mat(0xd8ccf0, 'smooth', { gloss: 0.7 });
  const hose = mat(0x4a5aa0, 'cloth', { bump: 0.4 });
  const gold = GOLD(0xe8b848);
  // cloak behind, thrown wide
  k.P(plum, -16, [[104, 120], [54, 146], [20, 206], [8, 280], [36, 270], [54, 296], [82, 274], [112, 298], [140, 268], [150, 160]], 14, 8, { dir: 1.8 });
  // legs in a deep stage bow
  k.L(hose, [[118, 206, 0, 17], [96, 248, 2, 13], [70, 298, 0, 9]]); k.L(mat(0x2c2048, 'smooth', { gloss: 1 }), [[68, 300, 4, 9], [48, 306, 8, 6]]);
  k.L(hose, [[142, 206, 12, 18], [168, 246, 18, 14], [164, 296, 18, 10]]); k.L(mat(0x2c2048, 'smooth', { gloss: 1 }), [[162, 302, 22, 10], [190, 306, 26, 7]]); k.B(gold, 176, 300, 34, 5);
  // doublet
  k.B(red, 128, 164, 12, 40, 54, 32, 1.5); k.P(red, 28, [[94, 196], [164, 194], [180, 222], [156, 230], [130, 222], [104, 234], [82, 222]], 8, 8);
  for (let i = 0; i < 5; i++) { k.L(gold, [[104, 142 + i * 13, 40, 2.4], [130, 148 + i * 13, 46, 2.6], [154, 140 + i * 13, 42, 2.4]]); }
  for (const x of [104, 122, 140, 158]) k.L(plum, [[x, 196, 40, 4], [x + (x - 130) * 0.3, 222, 40, 4]]);
  // ruff
  for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283; k.B(lace, 132 + Math.cos(a) * 32, 114 + Math.sin(a) * 11, 34 + Math.sin(a) * 10, 11, 8, 9); }
  // arms: one flung up, one swept back with a mask in it
  k.B(red, 166, 136, 26, 21, 19, 19); k.L(red, [[168, 136, 28, 16], [206, 118, 34, 12], [230, 78, 36, 9]]); k.B(lace, 232, 74, 38, 12, 8, 9); k.hand(face, 236, 60, 40, 11, -1.1, { len: 1.5, n: 4, spread: 0.8 });
  k.B(red, 92, 140, 24, 20, 19, 18); k.L(red, [[92, 142, 26, 15], [58, 172, 36, 12], [42, 208, 42, 9]]); k.B(lace, 42, 212, 44, 11, 8, 9); k.hand(face, 38, 224, 46, 10, 1.7, { len: 1.2, n: 4 });
  k.P(mat(0xffecc0, 'smooth', { gloss: 0.9 }), 58, oval(38, 252, 19, 23), 7, 9);
  // a head with nothing on it
  k.B(face, 134, 84, 38, 28, 32, 27);
  // nine hats, one on top of another
  const tile = (y: number, w: number, h: number, c: RGB, lean: number) => { const m = mat(c, 'cloth', { bump: 0.6 }); const x = 134 + lean; k.L(m, [[x - w * 0.55, y - h * 0.5, 40, h * 0.62], [x + w * 0.55, y - h * 0.5, 40, h * 0.62]], { straight: true }); k.B(m, x, y, 46, w, 5, w * 0.7); k.B(gold, x, y - 5, 56, w * 0.6, 2.4, 14); };
  tile(60, 42, 14, 0x3c4a98, 0); tile(50, 34, 12, 0xc84858, 3); tile(41, 38, 12, 0x3f9a78, -2); tile(32, 28, 11, 0xe8b448, 4); tile(24, 31, 10, 0x7a4ab0, -3); tile(16, 20, 9, 0xe88848, 3); tile(9, 14, 8, 0x4aa0c8, -1);
  k.L(lace, [[106, 44, 50, 6], [78, 26, 46, 7], [60, 40, 44, 3]]);
  const p = k.render({ soften: 1, rim: 0xffb0d0 });
  // the place where a face would go: smooth, and lit from below by the footlights
  k.wash(134, 112, 34, 0xffd8a0, 0.35);
  p.line(121, 86, 129, 86, 0x9a88c0, 2); p.line(141, 86, 149, 86, 0x9a88c0, 2);
  // the mask in its hand does the smiling
  p.poly([[26, 244], [32, 240], [36, 245]], INK); p.poly([[41, 245], [46, 240], [51, 244]], INK);
  p.poly([[25, 256], [38, 262], [51, 256], [46, 267], [38, 270], [30, 267]], INK);
  k.motes(16, [0xffe0a0, 0xffb0d0], 250);
  return k.out();
}

/** The Sun's Shadow. */
export function sunshade(): Drawn {
  const k = new Kit(344, 336, [4, 4]);
  const [cx, cy] = [172, 166];
  const ray = glass(0x6a50e0, { gloss: 1.2 });
  const ice = glass(0xb0a0ff, { gloss: 1.4 });
  const pale = mat(0xd8d0ff, 'metal', { gloss: 1.2, bump: 0.3 });
  // a corona of cold blades, all leaning the wrong way round
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.283;
    const long = i % 3 === 0;
    const r = long ? 160 : i % 3 === 1 ? 128 : 140;
    k.shard(long ? ice : ray, cx + Math.cos(a) * 92, cy + Math.sin(a) * 92, long ? -4 : -12, long ? 13 : 10, cx + Math.cos(a - 0.22) * r, cy + Math.sin(a - 0.22) * r);
  }
  k.ring(pale, cx, cy, 10, 103, 103, 7); k.ring(ray, cx, cy, 18, 92, 92, 6);
  // hour marks on the ring, and the numerals fallen off
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; k.gem(ice, cx + Math.cos(a) * 103, cy + Math.sin(a) * 103, 24, i % 3 ? 6 : 10, i % 3 ? 6 : 10, 6); }
  // the hole
  k.B(mat(0x120c30, 'smooth', { gloss: 0.5 }), cx, cy, 0, 87, 87, 30);
  // lids of night round one eye
  const lid = mat(0x3a2a80, 'membrane', { bump: 0.7, gloss: 0.8 });
  k.L(lid, [[cx - 66, cy + 4, 34, 9], [cx - 30, cy - 34, 46, 13], [cx + 20, cy - 38, 48, 13], [cx + 66, cy, 36, 9]] as P4[]);
  k.L(lid, [[cx - 66, cy + 6, 34, 8], [cx - 26, cy + 36, 44, 11], [cx + 24, cy + 36, 44, 11], [cx + 66, cy + 2, 36, 8]] as P4[]);
  for (let i = 0; i < 9; i++) { const t = i / 8; const x = cx - 52 + t * 108; const y = cy - 24 - Math.sin(t * Math.PI) * 24; k.S(ice, x, y, 54, 4, x + (t - 0.5) * 34, y - 24, 0.2); }
  // two clock hands, set at nothing in particular
  const p = k.render({ soften: 1, rim: 0xd0c0ff });
  p.poly([[cx - 58, cy + 3], [cx - 28, cy - 21], [cx + 20, cy - 24], [cx + 58, cy], [cx + 24, cy + 23], [cx - 24, cy + 24]], 0xece6ff);
  for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283; for (let q = 10; q < 24; q++) p.px(Math.round(cx + 4 + Math.cos(a + q * 0.05) * q), Math.round(cy + Math.sin(a + q * 0.05) * q * 0.94), i % 2 ? 0x5a3ce0 : 0x8a70ff); }
  for (let y = -24; y <= 24; y++) for (let x = -24; x <= 24; x++) { const d = Math.hypot(x, y / 0.94); if (d < 24 && d >= 22) p.px(cx + 4 + x, cy + y, 0x2a1880); else if (d < 11) p.px(cx + 4 + x, cy + y, 0x07040f); else if (d < 12.5) { p.px(cx + 4 + x, cy + y, 0xffffff); k.lit(cx + 4 + x, cy + y, 0xe0d8ff); } }
  p.ellipse(cx - 5, cy - 10, 4, 3.4, 0xffffff);
  // stars down the hole
  for (let i = 0; i < 70; i++) { const a = i * 2.4; const r = 48 + ((i * 37) % 36); const [x, y] = [Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r)]; if (Math.abs(y - cy) > 50 || Math.abs(x - cx) > 74) k.lit(x, y, i % 4 ? 0x8a7ae8 : 0xffffff); }
  for (let i = 0; i < 120; i++) { const a = (i / 120) * 6.283; k.lit(Math.round(cx + Math.cos(a) * 88), Math.round(cy + Math.sin(a) * 88), 0xc8b8ff); }
  k.motes(30, [0xb0a0ff, 0xffffff], 330);
  return k.out(18);
}
