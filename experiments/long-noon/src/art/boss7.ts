/** The bosses of chapter 9, sculpted for HD-2D: what the wind had, and what the sun made. All of them face right, towards the party. */
import type { Drawn } from '../../../hd2d/src/art/mon1';
import { GOLD, INK, Kit, glass, mat } from '../../../hd2d/src/art/monkit';
import type { P2 } from '../../../hd2d/src/art/monsculpt';

/** The Weathercock: iron and gold leaf, on one leg, with its whole chest full. */
export function weathercock(): Drawn {
  const k = new Kit(360, 400, [4, 4]);
  const iron = mat(0x4e586e, 'metal', { gloss: 1 });
  const gold = GOLD(0xe0a838);
  const pale = GOLD(0xf4cc68);
  const old = GOLD(0xa87830);
  const red = mat(0xc43a34, 'metal', { gloss: 0.7, bump: 0.6 });
  // the spike, and the four quarters
  k.L(iron, [[176, 250, -10, 11], [176, 396, -10, 9]], { straight: true }); k.B(gold, 176, 330, 0, 20, 20, 20); k.B(iron, 176, 306, 0, 13, 6, 13);
  k.L(iron, [[64, 330, 0, 6], [288, 330, 0, 6]], { straight: true });
  k.P(gold, 6, [[288, 314], [326, 330], [288, 346]], 5, 5); k.P(old, 6, [[40, 314], [74, 322], [74, 338], [40, 346], [54, 330]], 5, 5);
  // tail: seven sickles, each beaten out by hand
  for (let i = 0; i < 7; i++) {
    const a = 2.55 + i * 0.27; const r = 122 - Math.abs(i - 3) * 5; const [x, y] = [128 + Math.cos(a) * r, 218 + Math.sin(a) * r * 1.12]; const n = [Math.cos(a + 1.57), Math.sin(a + 1.57)]; const w = 17;
    k.P(i % 2 ? gold : old, -24 + i * 3, [[126, 214], [(126 + x) / 2 + n[0] * w, (214 + y) / 2 + n[1] * w], [x + n[0] * 10, y + n[1] * 10], [x - n[0] * 12, y - n[1] * 6], [(126 + x) / 2 - n[0] * w, (214 + y) / 2 - n[1] * w]], 7, 7, { dir: a });
  }
  // the leg, and the other one, tucked
  k.L(iron, [[186, 246, 8, 13], [178, 288, 8, 8]]); k.L(gold, [[206, 252, 30, 15], [236, 268, 38, 8], [226, 288, 42, 6]]); for (const d of [-12, 0, 12]) k.S(iron, 226 + d * 0.4, 290, 42, 4, 224 + d * 1.4, 312);
  // body, and a great deal of chest
  k.B(old, 156, 214, 0, 62, 48, 46, 0.3); k.B(gold, 206, 196, 14, 54, 60, 48, 1.2); k.B(pale, 224, 186, 32, 38, 46, 34, 1.2);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - (r % 2); i++) k.P(r % 2 ? gold : pale, 50 - r * 2, [[188 + i * 14 + (r % 2) * 7 - r * 2, 164 + r * 19], [204 + i * 14 + (r % 2) * 7 - r * 2, 164 + r * 19], [196 + i * 14 + (r % 2) * 7 - r * 2, 188 + r * 19]], 3, 4, { dir: 1.5 });
  // the wing that it can put its head under
  for (let i = 0; i < 5; i++) k.P(i % 2 ? gold : iron, 52 + i * 2, [[150 + i * 5, 176 + i * 8], [186 - i * 2, 188 + i * 7], [128 - i * 6, 250 - i * 3], [98 - i * 2, 236 - i * 6]], 6, 6, { dir: 2.4 });
  k.B(pale, 166, 184, 62, 24, 18, 14, 0.6);
  // neck, head thrown up, beak wide
  k.L(gold, [[218, 172, 24, 40], [236, 124, 32, 28], [246, 92, 38, 25]]); for (let i = 0; i < 6; i++) k.P(i % 2 ? pale : gold, 56, [[212 + i * 9, 128 + (i % 2) * 5], [226 + i * 8, 130], [208 + i * 10, 176 + (i % 3) * 8]], 4, 4, { dir: 1.8 });
  k.B(gold, 250, 78, 42, 31, 28, 28);
  k.P(red, 46, [[226, 60], [212, 26], [234, 38], [236, 2], [254, 30], [270, -2], [274, 34], [296, 18], [282, 58], [254, 54]], 7, 8); k.B(red, 270, 122, 58, 9, 18, 9); k.B(red, 256, 120, 56, 8, 15, 8);
  k.P(iron, 52, [[272, 58], [318, 30], [306, 58], [278, 76]], 6, 7); k.P(iron, 50, [[272, 84], [308, 96], [284, 102], [266, 98]], 5, 6);
  const p = k.render({ soften: 1, rim: 0xfff0b0 });
  k.hole([[274, 76], [304, 60], [300, 94], [276, 88]], 0x4a1018); p.poly([[278, 82], [294, 78], [290, 90]], 0xd05060);
  k.eye(258, 72, 8, 8, 0xff7030); p.line(244, 58, 268, 62, INK, 4);
  // letters for the quarters, and the noise of it
  for (const [x, y] of [[312, 66], [324, 80], [318, 96]] as const) for (let i = 0; i < 9; i++) k.lit(x + i * 2, y + (y - 78) * 0.1 * i, 0xffe8a0);
  k.motes(18, [0xffe090, 0xfff8d8], 200);
  return k.out();
}

/** The Kite: as big as a mainsail, and nobody on the other end. */
export function bigkite(): Drawn {
  const k = new Kit(350, 380, [4, 4]);
  const red = mat(0xc83438, 'cloth', { bump: 1 });
  const light = mat(0xe85a4c, 'cloth', { bump: 1 });
  const cream = mat(0xf4e4c4, 'cloth', { bump: 0.9 });
  const patch = mat(0x3f7cb4, 'cloth', { bump: 1.2 });
  const patch2 = mat(0xe8b43c, 'cloth', { bump: 1.2 });
  const spar = mat(0x8a5c34, 'wood', { bump: 1 });
  const rope = mat(0xdcc898, 'cloth', { bump: 1.1 });
  // the sail in four panels, each with some belly to it
  const [T, L, R, B, M]: P2[] = [[192, 2], [48, 124], [334, 112], [178, 266], [190, 118]];
  k.P(red, 0, [T, M, L], 12, 16); k.P(light, 6, [T, R, M], 12, 18); k.P(light, 0, [L, M, B], 12, 16); k.P(red, 8, [M, R, B], 12, 18);
  k.P(cream, 18, [[178, 18], [192, 2], [206, 18], [198, 36], [186, 36]], 4, 4); k.P(cream, 18, [[48, 124], [74, 104], [78, 142]], 4, 4); k.P(cream, 22, [[334, 112], [304, 92], [302, 134]], 4, 4); k.P(cream, 18, [[178, 266], [164, 238], [196, 238]], 4, 4);
  k.P(patch, 30, [[104, 142], [136, 136], [142, 164], [112, 172]], 4, 5); k.P(patch2, 32, [[232, 52], [258, 60], [250, 84], [226, 76]], 4, 5);
  k.L(spar, [[192, 0, 24, 6], [190, 118, 34, 8], [178, 270, 24, 6]]); k.L(spar, [[44, 124, 20, 6], [190, 116, 36, 8], [338, 112, 26, 6]]); k.B(rope, 190, 117, 44, 13, 11, 9);
  // hands of string: it has learned to tie knots
  k.L(rope, [[62, 128, 40, 5], [34, 180, 54, 5], [70, 226, 60, 4], [36, 268, 62, 3.5]]); k.L(rope, [[322, 118, 44, 5], [340, 168, 58, 5], [300, 204, 64, 4], [328, 246, 64, 3.5]]);
  for (const [x, y] of [[34, 180], [70, 226], [340, 168], [300, 204]] as const) k.B(rope, x, y, 62, 9, 8, 8);
  k.ring(rope, 34, 286, 62, 15, 18, 3.6); k.ring(rope, 326, 264, 64, 15, 18, 3.6);
  // the tail, with a rag for every year
  let [x, y] = [178, 268]; const rags = [patch, patch2, cream, light, patch, patch2, red];
  for (let i = 0; i < 7; i++) { const [nx, ny] = [178 + Math.sin(i * 1.5 + 0.6) * (34 + i * 10), 284 + i * 14]; k.L(rope, [[x, y, 10 + i, 3.4], [nx, ny, 12 + i, 3.4]], { straight: true }); k.P(rags[i], 20 + i, [[nx - 24, ny - 12], [nx, ny - 3], [nx + 24, ny - 12], [nx + 22, ny + 12], [nx, ny + 4], [nx - 22, ny + 12]], 4, 5); [x, y] = [nx, ny]; }
  const p = k.render({ soften: 1, rim: 0xffd8b0 });
  // the face that somebody small once painted on it
  for (const [ex, s] of [[156, -1], [236, 1]] as const) { p.ellipse(ex, 92, 20, 23, 0xfff8e8); p.ellipse(ex + 5, 96, 9, 11, INK); p.ellipse(ex + 8, 92, 3, 4, 0xffffff); p.line(ex - s * 20, 74, ex + s * 22, 58, INK, 6); }
  p.poly([[142, 168], [168, 156], [214, 154], [244, 164], [226, 178], [196, 172], [162, 180]], INK); for (let i = 0; i < 5; i++) p.poly([[154 + i * 17, 163 - (i % 4 ? 3 : 0)], [166 + i * 17, 161 - (i % 4 ? 3 : 0)], [160 + i * 17, 172]], 0xfff8e8);
  p.poly([[138, 118], [146, 118], [143, 136], [137, 134]], 0x7ac0f0); k.lit(140, 128, 0xc8ecff);
  // stitches round the patches
  for (let i = 0; i < 6; i++) { p.line(104 + i * 6, 139 - i, 106 + i * 6, 145 - i, 0xf4e4c4); p.line(230 + i * 5, 50 + i * 2, 229 + i * 5, 56 + i * 2, 0x6a3a18); }
  k.motes(12, [0xfff0d0], 160);
  return k.out(8);
}

/** The Thunderhead: it has a list, and it is most of the way up it. */
export function thunderhead(): Drawn {
  const k = new Kit(380, 350, [4, 4]);
  const dark = mat(0x4a4474, 'fur', { size: 12, bump: 0.7 });
  const mid = mat(0x6c64a0, 'fur', { size: 12, bump: 0.7 });
  const top = mat(0xa8a0d0, 'fur', { size: 12, bump: 0.6 });
  const crown = mat(0xe8e0f4, 'fur', { size: 12, bump: 0.5 });
  const bolt = glass(0xffe060, { gloss: 1.5 });
  // an anvil of cloud, darkest where it is lowest
  for (const [x, y, r] of [[64, 206, 44], [118, 226, 50], [190, 232, 56], [262, 226, 50], [318, 202, 44]] as const) k.B(dark, x, y, -6, r, r * 0.74, r * 0.8);
  for (const [x, y, r] of [[88, 164, 48], [156, 176, 60], [230, 178, 62], [298, 160, 50]] as const) k.B(mid, x, y, 6, r, r * 0.84, r * 0.8);
  for (const [x, y, r] of [[118, 112, 44], [186, 108, 58], [256, 110, 48]] as const) k.B(top, x, y, 8, r, r * 0.84, r * 0.8);
  for (const [x, y, r] of [[60, 72, 28], [108, 62, 40], [172, 54, 50], [240, 58, 46], [298, 70, 34], [338, 78, 21]] as const) k.B(crown, x, y, 4, r, r * 0.7, r * 0.8);
  // brows like two more storms, and cheeks
  k.L(dark, [[132, 126, 62, 14], [166, 138, 72, 18], [192, 156, 74, 11]]); k.L(dark, [[290, 122, 62, 14], [258, 136, 72, 18], [232, 156, 74, 11]]);
  k.B(mid, 138, 196, 52, 28, 21, 20); k.B(mid, 288, 194, 52, 28, 21, 20);
  // fists: one holds a bolt, one is counting on its fingers
  k.L(dark, [[84, 196, 30, 32], [44, 236, 52, 24], [48, 270, 62, 22]]); k.B(mid, 48, 276, 68, 27, 24, 22); for (let i = 0; i < 4; i++) k.B(top, 30 + i * 13, 268 + Math.abs(i - 1.5) * 3, 88, 8, 13, 8);
  k.L(dark, [[304, 190, 30, 32], [340, 220, 52, 24], [330, 252, 62, 20]]); k.hand(mid, 328, 262, 68, 24, 1.2, { len: 1.1, n: 4, spread: 0.55 });
  k.P(bolt, 74, [[34, 232], [58, 226], [50, 262], [72, 258], [30, 342], [40, 288], [18, 292]], 5, 7);
  for (const [x, y, s] of [[150, 268, 1], [206, 276, 1.3], [258, 268, 0.9]] as const) k.P(bolt, 10, [[x, y], [x + 18 * s, y - 2], [x + 10 * s, y + 22 * s], [x + 24 * s, y + 20 * s], [x - 4 * s, y + 62 * s], [x + 2 * s, y + 32 * s], [x - 10 * s, y + 34 * s]], 4, 5);
  const p = k.render({ soften: 2, rim: 0xc8b8ff });
  for (const x of [170, 252]) { k.eye(x, 166, 14, 11, 0xffe060, 0, 1.3); k.lit(x + 3, 166, 0xffffff); }
  // a mouth in the middle of saying something
  k.hole([[170, 214], [190, 200], [236, 198], [258, 210], [246, 236], [214, 244], [184, 236]], 0x1a0c28); p.poly([[190, 232], [214, 224], [240, 230], [216, 241]], 0x8a4a80);
  for (let i = 0; i < 5; i++) p.poly([[182 + i * 14, 206 - (i > 0 && i < 4 ? 4 : 0)], [193 + i * 14, 206 - (i > 0 && i < 4 ? 4 : 0)], [188 + i * 14, 217]], 0xe8e0f4);
  for (let i = 0; i < 40; i++) { const x = 80 + ((i * 53) % 230); const y = 262 + ((i * 31) % 70); if (!k.on(x, y)) p.line(x, y, x - 3, y + 9, 0x90a8e0); }
  k.motes(14, [0xffe890, 0xc8b8ff], 220);
  return k.out(6);
}

/** The Likeness: all of her that could be seen from up there, and it is perfect. */
export function likeness(): Drawn {
  const k = new Kit(330, 420, [4, 4]);
  const gold = GOLD(0xf0b840);
  const pale = GOLD(0xffdc80);
  const deep = GOLD(0xc48428);
  const silk = mat(0xffd468, 'cloth', { bump: 1, gloss: 0.7 });
  const under = mat(0xe09c38, 'cloth', { bump: 1.1, gloss: 0.5 });
  const face = mat(0xfff0c0, 'smooth', { bump: 0.2, gloss: 1.3 });
  const ray = glass(0xffe490, { gloss: 1.5 });
  // rays behind the head, like a clock with too many hands
  for (let i = 0; i < 17; i++) { const a = -3.32 + (i / 16) * 3.5; const r = i % 2 ? 128 : 98; k.S(i % 2 ? ray : gold, 150 + Math.cos(a) * 42, 110 + Math.sin(a) * 42, -34, 7, 150 + Math.cos(a) * r, 110 + Math.sin(a) * r); }
  k.ring(gold, 150, 110, -30, 58, 58, 6); k.ring(pale, 150, 110, -26, 70, 70, 3);
  // the gown runs down the steps
  k.gown(under, 148, 220, 414, 46, 128, -10, 13, 8, 0); k.gown(silk, 150, 206, 396, 40, 98, 8, 11, 6, 0);
  k.P(pale, 46, [[136, 196], [164, 196], [184, 300], [196, 402], [104, 402], [118, 300]], 9, 9, { dir: 1.6 });
  for (let i = 0; i < 6; i++) { k.gem(deep, 150, 236 + i * 30, 62, 7 + i, 9 + i, 7); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.L(gold, [[150 + s * (26 + i * 6), 246 + i * 36, 48, 3.5], [150 + s * (48 + i * 9), 254 + i * 36, 40, 3.5], [150 + s * (70 + i * 10), 246 + i * 38, 24, 3]]);
  k.B(silk, 150, 186, 20, 39, 44, 30); k.B(gold, 150, 222, 30, 37, 9, 27, 4); k.gem(ray, 150, 222, 60, 11, 11, 8);
  // hair, combed by somebody who only knew the parting
  k.L(deep, [[116, 92, 4, 24], [98, 150, 4, 22], [92, 214, 0, 18], [72, 270, -4, 10]]); k.L(deep, [[184, 92, 4, 24], [204, 150, 4, 22], [210, 212, 0, 17], [230, 262, -4, 9]]);
  // one arm down, holding a fold of it; the other has never come down at all
  k.L(silk, [[118, 166, 26, 22], [84, 206, 38, 19], [88, 250, 50, 16]]); k.B(pale, 88, 256, 54, 18, 8, 15, 4); k.hand(face, 92, 272, 58, 13, 1.5, { len: 1.2, n: 4, spread: 0.35 });
  k.L(silk, [[182, 164, 26, 22], [232, 138, 38, 19], [248, 88, 44, 16]]); k.B(pale, 250, 82, 46, 18, 8, 15, 4); k.L(face, [[250, 76, 48, 11], [252, 52, 50, 10]]); k.hand(face, 252, 44, 52, 14, -1.5, { len: 1.5, n: 4, spread: 0.45 });
  // collar, neck, head
  k.P(pale, 34, [[112, 168], [104, 134], [128, 152], [150, 162], [172, 152], [198, 134], [188, 168], [150, 184]], 7, 8);
  k.L(face, [[150, 160, 26, 13], [150, 136, 28, 12]]); k.B(face, 152, 106, 36, 31, 38, 28);
  k.P(gold, 58, [[116, 112], [116, 78], [134, 62], [151, 66], [148, 78], [128, 92], [122, 122]], 8, 8, { dir: 1.3 }); k.P(gold, 58, [[186, 112], [188, 78], [170, 62], [151, 66], [156, 78], [176, 92], [180, 122]], 8, 8, { dir: 1.8 });
  // the crown, which it did see
  k.B(gold, 151, 64, 54, 36, 7, 24, 4); for (let i = 0; i < 7; i++) { const x = 118 + i * 11; const h = i % 2 ? 26 : 17 + (i === 3 ? 20 : 0); k.S(i % 2 ? gold : pale, x, 62 - Math.sin((i / 6) * Math.PI) * 4, 60, 5, x + (i - 3) * 3, 58 - h - (i === 3 ? 6 : 0)); } k.gem(ray, 151, 54, 76, 8, 10, 7);
  const p = k.render({ soften: 1, rim: 0xffffff });
  // nothing on it: only the light, sliding about
  for (let i = 0; i < 26; i++) p.px(140 + (i % 5), 92 + i, 0xffffff);
  p.ellipse(142, 96, 4, 9, 0xffffff); for (const [x, y] of [[142, 92], [142, 98], [143, 104]] as const) k.lit(x, y, 0xffffff);
  for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) if (x * x + y * y < 150) { if (x * x + y * y < 60) p.px(258 + x, 14 + y, 0xffffff); else p.px(258 + x, 14 + y, 0xffe898); k.lit(258 + x, 14 + y, x * x + y * y < 60 ? 0xffffff : 0xffd870); }
  k.motes(34, [0xfff0b0, 0xffd060, 0xffffff], 330);
  return k.out();
}
