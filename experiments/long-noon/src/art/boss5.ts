/** The bosses of chapter 7, sculpted for HD-2D: a grand house, its garden, and one very long night. All of them face right, towards the party. */
import { type RGB } from '../../../hd2d/core/engine/pixel';
import type { Drawn } from '../../../hd2d/src/art/mon1';
import { GOLD, INK, Kit, glass, mat } from '../../../hd2d/src/art/monkit';
import { type P2 } from '../../../hd2d/src/art/monsculpt';

const oval = (x: number, y: number, rx: number, ry: number, n = 28): P2[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.283) * rx, y + Math.sin((i / n) * 6.283) * ry]);

/** The Majordomo: tails, white gloves, and a mantel clock where the head should be. */
export function majordomo(): Drawn {
  const k = new Kit(270, 336, [4, 4]);
  const coat = mat(0x34427c, 'cloth', { bump: 0.8 });
  const tails = mat(0x28325e, 'cloth', { bump: 0.9 });
  const lining = mat(0xb03848, 'cloth', { bump: 0.6 });
  const shirt = mat(0xf6f0e4, 'cloth', { bump: 0.5 });
  const white = mat(0xffffff, 'cloth', { bump: 0.35 });
  const wood = mat(0x8c5432, 'wood');
  const gold = GOLD(0xe8b848);
  const shoe = mat(0x1c1a2c, 'smooth', { gloss: 1.2 });
  // long thin legs, one a step in front: already on its way to you
  k.L(mat(0x23284a, 'cloth', { bump: 0.5 }), [[112, 208, 0, 16], [100, 254, 0, 11], [92, 308, 2, 8]]); k.L(shoe, [[90, 314, 6, 9], [116, 320, 12, 6]]);
  k.L(mat(0x2c3258, 'cloth', { bump: 0.5 }), [[134, 208, 14, 16], [152, 252, 18, 12], [158, 306, 18, 8]]); k.L(shoe, [[156, 314, 22, 9], [186, 320, 26, 6]]);
  // the tails, swept back
  k.P(lining, -12, [[104, 176], [78, 214], [44, 262], [22, 290], [52, 288], [92, 256], [116, 214]], 9, 7);
  k.P(tails, -2, [[96, 160], [72, 204], [34, 252], [10, 280], [44, 276], [84, 246], [118, 214], [130, 180]], 12, 8, { dir: 2 });
  // body: a pouter chest and a very straight back
  k.B(coat, 122, 146, 10, 38, 56, 30, 1.6); k.B(coat, 130, 120, 14, 38, 32, 28);
  k.P(shirt, 38, [[128, 94], [160, 96], [168, 128], [156, 172], [142, 178], [130, 136]], 9, 9);
  k.P(coat, 44, [[118, 92], [134, 92], [146, 134], [140, 186], [116, 196], [104, 150]], 9, 8); k.P(coat, 42, [[158, 96], [170, 108], [168, 152], [156, 186], [150, 172], [164, 128]], 7, 6);
  for (const y of [128, 146, 164]) { k.B(gold, 136, y, 56, 4.5); k.B(gold, 158, y - 2, 54, 3.6); }
  k.P(lining, 48, [[126, 168], [164, 158], [166, 172], [130, 184]], 6, 5);
  k.L(gold, [[134, 150, 58, 2], [144, 168, 60, 2], [160, 156, 58, 2]]);
  for (const x of [92, 160]) { k.B(gold, x, 104, 34, 17, 7, 14); for (let i = 0; i < 5; i++) k.L(gold, [[x - 13 + i * 6.5, 108, 42, 2.6], [x - 14 + i * 7, 122, 44, 2]]); }
  // near arm folded behind the cloth of a napkin, far arm out with the bell
  k.L(coat, [[92, 112, 30, 17], [72, 150, 42, 14], [104, 178, 58, 11]]); k.B(white, 108, 180, 62, 10, 9, 9); k.hand(white, 118, 182, 66, 11, 0.1, { len: 1.3, n: 4 });
  k.P(white, 58, [[80, 158], [102, 164], [100, 214], [92, 228], [86, 212], [76, 224], [72, 190]], 6, 6, { dir: 1.5 });
  k.L(coat, [[164, 112, 24, 16], [204, 122, 32, 13], [224, 86, 36, 10]]); k.B(white, 226, 82, 38, 10, 8, 9); k.hand(white, 228, 70, 42, 11, -1.4, { len: 1.2, n: 4 });
  k.L(wood, [[228, 66, 48, 5], [230, 42, 48, 5]], { straight: true }); k.B(gold, 228, 70, 48, 7);
  k.P(gold, 44, [[218, 42], [242, 42], [246, 22], [260, 6], [202, 6], [214, 22]], 15, 16); k.ring(gold, 231, 8, 52, 30, 6, 4); k.B(wood, 240, 0, 50, 6);
  // the head
  k.L(shirt, [[132, 98, 30, 15], [134, 84, 30, 13]]); k.P(lining, 50, [[136, 96], [152, 88], [152, 106]], 5, 5); k.P(lining, 50, [[136, 96], [120, 90], [122, 108]], 5, 5); k.B(gold, 136, 97, 56, 5);
  k.P(wood, 30, [[92, 80], [96, 36], [112, 20], [134, 8], [156, 20], [172, 36], [176, 80]], 20, 14); k.P(wood, 32, [[84, 78], [184, 78], [186, 90], [82, 90]], 8, 7);
  k.ring(gold, 134, 49, 48, 29, 29, 5); k.B(mat(0xfff4dc, 'smooth', { gloss: 0.6 }), 134, 49, 40, 26, 26, 10);
  k.gem(gold, 134, 8, 38, 7, 9, 6); for (const x of [96, 172]) { k.gem(gold, x, 30, 36, 5, 8, 6); }
  for (const x of [84, 184]) k.L(shirt, [[x, 48, 28, 9], [x + (x < 130 ? -5 : 5), 64, 28, 7]]);
  const p = k.render({ soften: 1, rim: 0xffd890 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; const r = i % 3 ? 21 : 19; p.line(134 + Math.cos(a) * r, 49 + Math.sin(a) * r, 134 + Math.cos(a) * 23, 49 + Math.sin(a) * 23, 0x3a2c40, i % 3 ? 1 : 2); }
  // eyebrows are the hands of it, and they aren't pleased
  p.line(134, 53, 118, 41, INK, 3); p.line(134, 53, 151, 44, INK, 3); p.ellipse(134, 53, 3, 3, 0xc89030);
  for (const x of [124, 144]) { p.ellipse(x, 52, 3, 3.6, INK); k.lit(x, 51, 0xffffff); }
  p.line(126, 64, 142, 63, INK, 2);
  k.motes(10, [0xffe0a0], 80);
  return k.out();
}

/** The Imperial Peacock: a hundred eyes, and it would like to know what they are looking at. */
export function peacock(): Drawn {
  const k = new Kit(360, 330, [4, 4]);
  const [ox, oy] = [168, 218];
  const vane = mat(0x1f9068, 'feather', { size: 7, bump: 1 });
  const vane2 = mat(0x2a70a8, 'feather', { size: 6, bump: 0.9 });
  const blue = mat(0x2458d8, 'feather', { size: 5, bump: 0.8, gloss: 0.9 });
  const teal = mat(0x18a0b0, 'feather', { size: 5, bump: 0.9, gloss: 0.8 });
  const gold = GOLD(0xf0bc48);
  const pale = mat(0xf4ecd8, 'feather', { size: 5, bump: 0.8 });
  // two rows of the fan
  const eyes: [number, number, number][] = [];
  for (const [n, r, z, w, m] of [[15, 194, -40, 17, vane], [12, 146, -20, 15, vane2]] as const) for (let i = 0; i < n; i++) {
    const a = -0.1 - (i / (n - 1)) * 2.95;
    const [cx, cy] = [Math.cos(a), Math.sin(a)];
    const [x, y] = [ox + cx * r * 0.86, oy + cy * r];
    k.P(m, z + (i % 2) * 3, [[ox + cx * 40 - cy * 5, oy + cy * 40 + cx * 5], [x - cy * w * 0.8 - cx * 34, y + cx * w * 0.8 - cy * 34], [x - cy * w, y + cx * w], [x + cx * 17, y + cy * 17], [x + cy * w, y - cx * w], [x + cy * w * 0.8 - cx * 34, y - cx * w * 0.8 - cy * 34], [ox + cx * 40 + cy * 5, oy + cy * 40 - cx * 5]], 6, 6, { dir: a });
    k.L(gold, [[ox + cx * 30, oy + cy * 30, z + 9, 2.6], [x, y, z + 10, 1.8]]);
    k.B(gold, x, y, z + 9, w * 0.72, w * 0.72, 5); k.B(teal, x + cx * 1.5, y + cy * 1.5, z + 13, w * 0.52, w * 0.52, 5);
    eyes.push([x + cx * 2, y + cy * 2, w * 0.3]);
  }
  // the small stiff feathers at the back, then the bird
  for (let i = 0; i < 9; i++) { const a = -0.3 - (i / 8) * 2.5; k.P(pale, -4, [[ox + Math.cos(a) * 20, oy + Math.sin(a) * 20], [ox + Math.cos(a - 0.1) * 66, oy + Math.sin(a - 0.1) * 66], [ox + Math.cos(a) * 80, oy + Math.sin(a) * 80], [ox + Math.cos(a + 0.1) * 66, oy + Math.sin(a + 0.1) * 66]], 5, 5, { dir: a }); }
  for (const [x, z] of [[152, 8], [188, 22]] as const) { k.L(gold, [[x, 262, z, 7], [x + 6, 288, z, 5], [x + 2, 312, z + 2, 4.5]]); for (const [d, e] of [[-16, 6], [16, 8], [26, 2]]) k.L(gold, [[x + 2, 312, z + 4, 4.5], [x + 2 + d, 314 + e, z + 8, 3]]); k.S(gold, x + 2, 296, z + 4, 4, x - 14, 290); }
  k.B(blue, 162, 232, 14, 54, 44, 38); k.B(blue, 196, 214, 22, 38, 42, 32);
  k.P(teal, 46, [[122, 208], [168, 204], [188, 226], [166, 256], [122, 262], [84, 250]], 12, 11, { dir: 2.9 }); k.P(vane, 54, [[118, 226], [160, 224], [172, 238], [140, 258], [92, 256]], 7, 7, { dir: 2.9 }); k.L(gold, [[124, 212, 60, 3], [166, 208, 62, 3], [186, 226, 58, 3]]);
  k.L(blue, [[206, 208, 28, 33], [230, 166, 32, 23], [226, 122, 34, 17], [240, 92, 36, 17]]);
  k.L(gold, [[190, 194, 58, 4], [216, 206, 62, 5], [240, 190, 58, 4]]); k.gem(glass(0xff5068, { gloss: 1.4 }), 218, 212, 66, 9, 12, 8);
  k.B(blue, 246, 84, 40, 25, 21, 21); k.B(pale, 256, 82, 54, 13, 8, 9);
  k.S(gold, 268, 88, 46, 9, 306, 102, 0.15); k.L(gold, [[266, 98, 44, 6], [288, 105, 44, 2.6]]);
  // the crown nobody gave it
  k.ring(gold, 240, 64, 42, 20, 7, 5); for (let i = 0; i < 5; i++) { const x = 222 + i * 9; k.L(gold, [[x, 62, 46, 3], [x + (i - 2) * 5, 28 - (i % 2) * 6, 44, 2]]); k.gem(glass(i % 2 ? 0x58d8e8 : 0xff6080, { gloss: 1.4 }), x + (i - 2) * 5, 26 - (i % 2) * 6, 46, 5, 6, 4); }
  const p = k.render({ soften: 1, rim: 0xfff0b0 });
  for (const [x, y, r] of eyes) { p.ellipse(x, y, r + 1.4, r + 1.4, 0x141c60); p.ellipse(x - r * 0.3, y - r * 0.4, r * 0.4, r * 0.4, 0xd8f4ff); k.lit(x - r * 0.3, y - r * 0.4, 0xffffff); }
  p.ellipse(257, 82, 5, 5, 0xffe068); p.ellipse(258, 82, 2.4, 3.4, INK); p.px(257, 80, 0xffffff); p.line(247, 74, 266, 77, 0x101c58, 3);
  k.motes(18, [0xffe890, 0x90f0d8], 90);
  return k.out();
}

/** The Hedge Lion: two hundred years of clipping, and it remembers each one. */
export function hedgelion(): Drawn {
  const k = new Kit(360, 292, [4, 4]);
  const leaf = mat(0x3c8a3a, 'fur', { size: 7, bump: 1.3 });
  const dark = mat(0x276032, 'fur', { size: 7, bump: 1.3 });
  const lite = mat(0x68ac48, 'fur', { size: 6, bump: 1.1 });
  const bark = mat(0x7a5434, 'wood', { bump: 1 });
  const rose = mat(0xf05878, 'smooth', { gloss: 0.5 });
  const iron = mat(0xb8c0cc, 'metal', { gloss: 1.2 });
  // tail: a bare branch with a ball on it
  k.L(bark, [[62, 146, -8, 8], [30, 128, -4, 6], [22, 84, 0, 5], [36, 56, 2, 4]]); k.B(dark, 38, 42, 4, 23, 21, 20); k.B(leaf, 34, 38, 14, 16, 14, 14);
  const leg = (x: number, z: number, m: typeof leaf, fwd: number) => { k.L(m, [[x, 168, z, 27], [x + fwd * 0.4, 212, z + 2, 19], [x + fwd, 254, z + 4, 17]]); k.B(m, x + fwd + 8, 266, z + 8, 25, 13, 18); for (let i = 0; i < 3; i++) k.S(bark, x + fwd + 14 + i * 8, 268, z + 14 - i * 4, 5, x + fwd + 24 + i * 9, 279); };
  leg(100, -22, dark, -10); leg(216, -20, dark, 28);
  // clipped into tiers, a little too square
  k.B(leaf, 142, 146, 0, 84, 46, 40, 2.6); k.B(leaf, 92, 148, 4, 44, 46, 42, 2.4); k.B(lite, 146, 108, 8, 66, 13, 28, 2.4);
  k.P(bark, 40, [[118, 158], [176, 152], [184, 170], [150, 182], [116, 174]], 4, 4); for (let i = 0; i < 6; i++) k.L(bark, [[122 + i * 11, 156, 46, 2.6], [128 + i * 11, 178, 46, 2.6]]);
  leg(78, 28, leaf, -4); leg(198, 32, leaf, 14);
  // the mane: rings of hedge with roses in
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; k.B(i % 2 ? dark : leaf, 244 + Math.cos(a) * 64, 102 + Math.sin(a) * 68, 10 + (i % 3) * 5, 28, 26, 24); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.3; k.B(i % 2 ? lite : leaf, 248 + Math.cos(a) * 45, 102 + Math.sin(a) * 48, 32, 21, 20, 18); }
  for (const [x, y, z] of [[190, 72, 50], [204, 140, 54], [226, 34, 48], [284, 44, 48], [180, 108, 50], [236, 164, 54], [296, 146, 46]] as const) { k.B(rose, x, y, z, 10, 9, 8); k.B(mat(0xffa0b0, 'smooth'), x + 1, y - 2, z + 6, 5, 4.6, 4); }
  // the face
  k.B(leaf, 260, 98, 44, 40, 38, 30); k.B(lite, 286, 116, 56, 28, 19, 22, 2.3); k.B(lite, 262, 72, 62, 26, 9, 12);
  k.B(dark, 282, 142, 48, 23, 11, 16); k.P(bark, 78, [[296, 98], [320, 100], [308, 113]], 7, 6);
  for (const [x, y] of [[226, 60], [286, 56]]) { k.B(leaf, x, y, 40, 14, 15, 9); k.B(rose, x + 2, y + 2, 48, 6, 7, 4); }
  // shears it kept
  k.L(iron, [[132, 118, 40, 6], [156, 64, 44, 5], [170, 40, 44, 1.5]]); k.L(iron, [[136, 116, 34, 6], [132, 62, 38, 5], [138, 36, 38, 1.5]]); k.ring(bark, 126, 130, 46, 11, 14, 4); k.ring(bark, 150, 130, 46, 11, 14, 4);
  const p = k.render({ soften: 1, rim: 0xe8ffb0 });
  k.hole([[270, 130], [290, 127], [312, 128], [306, 142], [286, 148], [272, 142]], 0x140c10);
  for (const x of [276, 288, 300]) p.poly([[x, 128], [x + 7, 128], [x + 3, 137]], 0xe8d0a0); for (const x of [282, 294]) p.poly([[x, 146], [x + 6, 145], [x + 3, 138]], 0xe8d0a0);
  k.eye(258, 90, 8, 7, 0xffc848); k.eye(290, 88, 7, 6, 0xffc848);
  k.motes(20, [0x90d860, 0xffa0b0], 120);
  return k.out();
}

/** The Night She Remembers: as tall as a nursery ceiling, and it never did anything but stand there. */
export function firstnight(): Drawn {
  const k = new Kit(330, 344, [4, 4]);
  const cloak = mat(0x3440a0, 'cloth', { bump: 1.1 });
  const inner = mat(0x1a1c58, 'cloth', { bump: 0.8 });
  const hood = mat(0x2a3288, 'cloth', { bump: 0.9 });
  const pale = mat(0xc8d0ff, 'smooth', { gloss: 0.7 });
  const moon = mat(0xfff0c0, 'smooth', { gloss: 0.8 });
  const wood = mat(0x8a5e4c, 'wood');
  // it fills the corner it stands in
  k.P(inner, -34, [[165, 14], [232, 44], [286, 116], [318, 226], [324, 330], [6, 330], [12, 226], [44, 116], [98, 44]], 22, 14, { dir: 1.57 });
  k.gown(cloak, 165, 120, 330, 62, 138, -8, 11, 18, 0);
  k.P(cloak, 24, [[108, 104], [150, 120], [142, 200], [118, 330], [30, 330], [54, 220], [78, 140]], 18, 12, { dir: 1.7 }); k.P(cloak, 24, [[222, 104], [180, 120], [188, 200], [212, 330], [302, 330], [276, 220], [252, 140]], 18, 12, { dir: 1.4 });
  // hood, and the drop of a long neck
  k.B(hood, 165, 82, 14, 62, 66, 42); k.P(hood, 38, [[165, 6], [206, 26], [226, 74], [216, 126], [196, 118], [198, 76], [165, 42], [132, 76], [134, 118], [114, 126], [104, 74], [124, 26]], 15, 12);
  k.L(hood, [[165, 12, 20, 16], [146, -2, 10, 10], [122, 6, 4, 5]]);
  // arms too long, hands held out: it was only ever asking
  k.L(cloak, [[106, 138, 40, 26], [58, 182, 52, 21], [66, 232, 64, 17]]); k.L(cloak, [[224, 138, 40, 26], [280, 178, 52, 21], [282, 224, 64, 17]]);
  k.hand(pale, 72, 244, 74, 17, 1.0, { len: 1.6, n: 4, spread: 0.7 }); k.hand(pale, 284, 236, 74, 17, 1.4, { len: 1.6, n: 4, spread: 0.7 });
  // the crescent where its heart is
  const cres: P2[] = []; for (let i = 0; i <= 16; i++) { const a = 0.9 + (i / 16) * 4.5; cres.push([170 + Math.cos(a) * 32, 186 + Math.sin(a) * 32]); } for (let i = 16; i >= 0; i--) { const a = 1.15 + (i / 16) * 4.0; cres.push([181 + Math.cos(a) * 25, 186 + Math.sin(a) * 26]); }
  k.P(moon, 62, cres, 7, 8); 
  // what is caught in its hem: blocks, a chair, a horse with one rocker
  k.L(wood, [[112, 286, 78, 4], [112, 326, 78, 4]], { straight: true }); k.L(wood, [[138, 286, 78, 4], [138, 326, 78, 4]], { straight: true }); k.P(wood, 76, [[106, 286], [144, 286], [146, 294], [104, 294]], 4, 4); k.P(wood, 72, [[108, 248], [116, 248], [116, 288], [108, 288]], 4, 3); k.P(wood, 72, [[134, 248], [142, 248], [142, 288], [134, 288]], 4, 3); k.L(wood, [[112, 256, 76, 4], [138, 256, 76, 4]], { straight: true });
  for (const [x, y, c] of [[196, 316, 0xe86878], [220, 318, 0x58b8c8], [208, 294, 0xf0c050]] as const) k.B(mat(c, 'smooth', { bump: 0.2 }), x, y, 78, 11, 11, 10, 5);
  const p = k.render({ soften: 1, rim: 0x98a8ff });
  k.hole(oval(165, 84, 32, 40), 0x06051a);
  for (const x of [153, 181]) { p.ellipse(x, 82, 7, 9, 0x5868e0); p.ellipse(x, 82, 5, 7, 0xe8ecff); for (const d of [-1, 0, 1]) k.lit(x + d, 82, 0xffffff); }
  // stars, all the way down
  for (let i = 0; i < 150; i++) { const a = i * 2.39996; const r = Math.sqrt(i / 150); const x = Math.round(165 + Math.cos(a) * r * 134); const y = Math.round(218 + Math.sin(a) * r * 108); if (y > 326 || Math.hypot(x - 172, y - 186) < 38 || (x > 98 && x < 238 && y > 244)) continue; const b = i % 9 === 0; k.lit(x, y, b ? 0xffffff : 0xa8b4ff); if (b) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.lit(x + u, y + v, 0x8090f0); }
  k.motes(26, [0xc8d0ff, 0xfff0b0], 260);
  return k.out(4);
}
