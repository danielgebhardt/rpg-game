/** The bosses of chapter 8, sculpted for HD-2D: what the dark grew, and what turns round in it. All of them face right, towards the party. */
import type { Drawn } from '../../../hd2d/src/art/mon1';
import { GOLD, INK, Kit, glass, mat } from '../../../hd2d/src/art/monkit';
import { type P2 } from '../../../hd2d/src/art/monsculpt';


/** The Little Light: an angler as big as a barn, with a very small and perfect sunrise on a string. */
export function lamplure(): Drawn {
  const k = new Kit(380, 330, [4, 4]);
  const hide = mat(0x34588c, 'scale', { size: 9, bump: 1.1, gloss: 0.7 });
  const back = mat(0x223c6c, 'scale', { size: 9, bump: 1.2, gloss: 0.6 });
  const belly = mat(0x7c98b0, 'smooth', { bump: 0.5, gloss: 0.6 });
  const fin = mat(0x4c70b4, 'cloth', { bump: 1 });
  const tooth = mat(0xf8f0d4, 'smooth', { gloss: 1.1 });
  const lip = mat(0x5a7a9c, 'smooth', { bump: 0.6, gloss: 0.8 });
  // tail and fins, ragged
  k.P(fin, -16, [[92, 190], [48, 140], [8, 110], [26, 158], [4, 190], [30, 212], [10, 268], [54, 246], [96, 224]], 7, 8, { dir: 3.1 });
  k.P(fin, -10, [[104, 128], [120, 78], [138, 96], [156, 58], [174, 86], [198, 56], [208, 96], [226, 112]], 7, 8, { dir: -1.5 });
  k.B(back, 164, 176, 0, 104, 82, 56, 2.1); k.B(hide, 178, 192, 14, 104, 78, 58, 2.1); k.B(belly, 172, 244, 20, 82, 32, 48);
  k.B(back, 208, 126, 24, 66, 34, 46);
  // jaws: the lower one juts
  k.B(hide, 254, 164, 28, 62, 50, 54, 2.2); k.B(lip, 288, 154, 48, 46, 14, 34); k.B(lip, 268, 262, 40, 78, 24, 48, 2.2); k.B(lip, 326, 240, 44, 22, 18, 30);
  k.P(fin, 62, [[132, 210], [166, 206], [158, 262], [134, 284], [130, 254], [106, 270], [112, 236]], 8, 8, { dir: 1.9 });
  for (const [x, y, r] of [[120, 164, 8], [146, 142, 6], [98, 196, 7], [178, 118, 7], [144, 184, 5], [212, 112, 6]] as const) k.B(back, x, y, 60, r, r * 0.8, 6);
  // the rod, and what is on the end of it
  k.L(back, [[214, 104, 50, 9], [226, 50, 54, 6], [262, 20, 56, 4.5], [312, 24, 58, 3], [330, 46, 58, 2]]);
  const sun = mat(0xffb040, 'smooth', { gloss: 0.4 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; k.S(GOLD(0xffc850), 332 + Math.cos(a) * 24, 74 + Math.sin(a) * 24, 56, 5, 332 + Math.cos(a) * 39, 74 + Math.sin(a) * 39); }
  k.B(sun, 332, 74, 60, 26, 26, 22);
  const p = k.render({ soften: 1, rim: 0xffc070 });
  // the way in
  k.hole([[206, 196], [236, 176], [276, 168], [318, 164], [340, 178], [346, 220], [322, 240], [272, 248], [226, 238]], 0x12060f);
  p.poly([[222, 218], [262, 208], [300, 220], [290, 240], [240, 238]], 0x7a2844);
  for (let i = 0; i < 9; i++) { const x = 216 + i * 14; const top = 192 - Math.min(i, 5) * 5; const l = 20 + (i % 3) * 9; p.poly([[x, top], [x + 9, top - 2], [x + 5, top + l]], 0xf8f0d4); p.line(x + 1, top + 1, x + 5, top + l - 2, 0xb8a888); }
  for (let i = 0; i < 9; i++) { const x = 226 + i * 13; const low = 243 - Math.abs(i - 3) * 1.4; const l = 18 + ((i + 1) % 3) * 10; p.poly([[x, low], [x + 9, low], [x + 5, low - l]], 0xfff8e4); p.line(x + 1, low - 1, x + 5, low - l + 2, 0xc0b090); }
  k.eye(240, 134, 13, 12, 0xd8f080); p.line(224, 118, 258, 126, INK, 4);
  p.ellipse(332, 74, 21, 21, 0xffc860); p.ellipse(332, 74, 14, 14, 0xfff0b0); p.ellipse(332, 73, 8, 8, 0xffffff);
  for (let y = -26; y <= 26; y++) for (let x = -26; x <= 26; x++) if (x * x + y * y < 420) k.lit(332 + x, 74 + y, x * x + y * y < 120 ? 0xffffff : 0xffb040);
  // little clouds, to be convincing
  for (const [x, y] of [[312, 88], [350, 84]] as const) for (const d of [-8, 0, 8]) p.ellipse(x + d, y - (d ? 0 : 3), 7, 5, 0xffd8c8);
  for (let i = 0; i < 26; i++) { const x = 84 + ((i * 37) % 140); const y = 150 + ((i * 23) % 80); k.lit(x, y, 0x70e8e0); k.lit(x + 1, y, 0x70e8e0); }
  k.motes(16, [0xffd080, 0x80e8e0], 120);
  return k.out();
}

/** The Wrecklight: it called them in, and then it got up and wore them. */
export function wrecklight(): Drawn {
  const k = new Kit(310, 370, [4, 4]);
  const white = mat(0xe8e2d4, 'stone', { bump: 0.7 });
  const red = mat(0xb03c3c, 'stone', { bump: 0.7 });
  const wood = mat(0x7a5638, 'wood', { bump: 1.2 });
  const dark = mat(0x4c3628, 'wood', { bump: 1.2 });
  const iron = mat(0x4a5268, 'metal', { gloss: 1 });
  const brass = GOLD(0xd8a040);
  const leg = (s: number, z: number, m: typeof wood) => {
    k.L(m, [[146 + s * 24, 256, z, 20], [146 + s * 74, 288, z + 8, 16], [146 + s * 62, 342, z + 12, 13]]);
    k.P(m, z + 18, [[146 + s * 62 - 28, 340], [146 + s * 62 + 34, 338], [146 + s * 62 + 44, 356], [146 + s * 62 - 32, 358]], 8, 8);
    k.L(iron, [[146 + s * 74 - 14, 284, z + 22, 4], [146 + s * 74 + 14, 294, z + 22, 4]]);
  };
  leg(-1, -14, dark); leg(1, 14, wood);
  // the tower, in bands, a little crooked
  for (let i = 0; i < 5; i++) { const y = 246 - i * 33; const w = 52 - i * 4.6; k.P(i % 2 ? red : white, 6, [[146 - w - 3 + i * 1.5, y + 17], [146 + w + 3 + i * 1.5, y + 17], [146 + w - 1.6 + i * 1.5, y - 17], [146 - w + 1.6 + i * 1.5, y - 17]], 40, 26); }
  // ships it has kept: a skirt of ribs, a bowsprit for a nose, an arm of mast
  for (let i = 0; i < 7; i++) { const x = 92 + i * 18; k.L(i % 2 ? wood : dark, [[x, 214 + Math.abs(i - 3) * 5, 40, 6], [x + (i - 3) * 5, 246, 50, 6], [x + (i - 3) * 8, 282 - Math.abs(i - 3) * 4, 46, 4]]); }
  k.L(wood, [[100, 172, 34, 13], [56, 196, 40, 11], [30, 246, 46, 9]]); k.L(iron, [[30, 246, 52, 5], [26, 284, 54, 5]]); k.L(iron, [[2, 268, 54, 5], [10, 292, 54, 7], [28, 300, 54, 7], [44, 290, 54, 7], [50, 266, 54, 5]]);
  k.L(wood, [[196, 172, 34, 13], [238, 190, 42, 11], [262, 160, 48, 8], [280, 116, 48, 4]]);
  k.P(mat(0xb8b098, 'cloth', { bump: 1 }), 44, [[242, 178], [276, 122], [286, 168], [274, 206], [264, 190], [254, 214]], 5, 5, { dir: 1.2 });
  // gallery and lantern room
  k.B(iron, 152, 92, 16, 48, 8, 34, 4); for (let i = 0; i < 9; i++) k.L(iron, [[108 + i * 11, 92, 44, 2.4], [108 + i * 11, 74, 44, 2.4]]); k.L(iron, [[106, 75, 46, 2.6], [198, 75, 46, 2.6]]);
  k.B(glass(0xffd878, { gloss: 1.6 }), 152, 56, 12, 32, 30, 28, 5); for (const x of [122, 142, 164, 183]) k.L(brass, [[x, 28, 38, 3], [x, 84, 38, 3]], { straight: true });
  k.P(red, 20, [[112, 30], [192, 30], [172, 8], [152, -2], [132, 8]], 22, 14); k.gem(brass, 152, 0, 40, 6, 8, 6);
  const p = k.render({ soften: 1, rim: 0xffd890 });
  // a door for a mouth, windows for eyes
  k.hole([[126, 226], [128, 204], [146, 194], [166, 204], [168, 226]], 0x100a14); for (let i = 0; i < 4; i++) p.poly([[130 + i * 10, 204 - (i % 3 ? 4 : 0)], [138 + i * 10, 204 - (i % 3 ? 4 : 0)], [134 + i * 10, 214]], 0xd8c8a0);
  for (const x of [130, 172]) { p.ellipse(x, 154, 9, 12, INK); p.ellipse(x + 1, 156, 5, 7, 0xffb040); p.ellipse(x + 2, 155, 2.4, 3.6, 0xfff0c0); k.lit(x + 2, 155, 0xffffff); }
  p.line(118, 140, 142, 146, INK, 4); p.line(184, 140, 160, 146, INK, 4);
  p.ellipse(154, 57, 14, 16, 0xfff0b0); p.ellipse(154, 57, 8, 10, 0xffffff);
  for (let y = -20; y <= 20; y++) for (let x = -22; x <= 22; x++) if (x * x + y * y < 380) k.lit(154 + x, 57 + y, x * x + y * y < 130 ? 0xffffff : 0xffc050);
  k.motes(16, [0xffd890], 90);
  return k.out();
}

/** The Hare: she has been making the same medicine since before there were people, and she is on a count. */
export function moonhare(): Drawn {
  const k = new Kit(330, 372, [4, 4]);
  const fur = mat(0xeef0fa, 'fur', { size: 6, bump: 0.8 });
  const shade = mat(0xbcc4e4, 'fur', { size: 6, bump: 0.8 });
  const pink = mat(0xf0a8b8, 'smooth', { bump: 0.4 });
  const robe = mat(0x34489c, 'cloth', { bump: 1 });
  const under = mat(0x8a3450, 'cloth', { bump: 0.9 });
  const gold = GOLD(0xe8bc50);
  const wood = mat(0x9a6844, 'wood', { bump: 0.9 });
  // long back legs, folded to go
  k.B(shade, 104, 268, -8, 40, 50, 34); k.L(shade, [[104, 304, -6, 20], [82, 336, -2, 14], [128, 350, 4, 11]]);
  k.gown(under, 150, 196, 318, 34, 66, 0, 9, 14, 0); k.gown(robe, 148, 178, 296, 38, 70, 10, 8, 14, 0);
  k.B(fur, 190, 282, 30, 38, 46, 32); k.L(fur, [[196, 312, 34, 18], [174, 340, 38, 14], [232, 352, 44, 12]]);
  k.B(robe, 152, 186, 18, 44, 48, 36); k.P(under, 48, [[134, 146], [152, 152], [170, 146], [182, 214], [152, 232], [128, 212]], 6, 6); k.B(gold, 154, 220, 34, 47, 8, 26, 4);
  for (const [x, y] of [[112, 262], [150, 272], [186, 256], [130, 292]] as const) { k.B(gold, x, y, 74, 7, 7, 4); k.B(robe, x + 4, y - 2, 78, 6, 6, 3); }
  // pestles, one in each hand, mid-count
  k.L(robe, [[120, 162, 20, 22], [78, 186, 26, 18], [58, 150, 34, 15]]); k.B(fur, 56, 134, 42, 15, 14, 13); k.L(wood, [[42, 64, 44, 8], [58, 134, 46, 7], [70, 196, 44, 8]], { straight: true }); k.B(wood, 40, 56, 44, 15, 19, 14, 3); k.B(wood, 72, 204, 44, 15, 19, 14, 3); k.B(gold, 46, 80, 46, 10, 4, 10, 4);
  k.L(robe, [[188, 162, 34, 22], [234, 172, 46, 18], [262, 134, 54, 15]]); k.B(fur, 266, 120, 60, 15, 14, 13); k.L(wood, [[238, 74, 60, 8], [266, 120, 64, 7], [296, 172, 60, 8]], { straight: true }); k.B(wood, 234, 66, 60, 15, 19, 14, 3); k.B(wood, 300, 180, 60, 15, 19, 14, 3); k.B(gold, 246, 88, 62, 10, 4, 10, 4);
  // ruff, head, and those ears
  k.B(fur, 154, 142, 40, 38, 18, 26);
  k.P(shade, 8, [[142, 74], [112, 36], [104, -2], [116, -6], [136, 20], [162, 66]], 11, 10); k.P(fur, 22, [[158, 70], [168, 20], [190, -8], [202, -2], [198, 34], [182, 74]], 12, 11); k.P(pink, 38, [[166, 64], [176, 22], [191, 4], [192, 32], [178, 68]], 5, 5);
  k.B(fur, 164, 98, 38, 40, 35, 34); k.B(fur, 192, 110, 52, 23, 18, 22); k.B(pink, 212, 104, 70, 6, 5, 5); k.B(shade, 150, 118, 58, 16, 11, 12);
  k.ring(gold, 172, 72, 44, 20, 6, 4); k.gem(glass(0x90c8ff, { gloss: 1.5 }), 178, 66, 62, 7, 9, 6);
  const p = k.render({ soften: 1, rim: 0xc8d8ff });
  k.eye(180, 94, 8, 10, 0xe04868); p.line(168, 80, 192, 86, 0x9aa0c8, 3);
  p.line(196, 120, 210, 118, INK, 2); p.rect(203, 119, 5, 7, 0xffffff);
  for (const [a, b] of [[104, 114], [110, 118], [116, 124]] as const) { p.line(200, a + 6, 236, a, 0xffffff); p.line(198, b - 2, 232, b + 2, 0xdce4ff); }
  k.motes(22, [0xe8ecff, 0xfff0c0], 140);
  return k.out();
}

/** The Dark of the Moon: the same old lady, from the side that nobody drew. */
export function darkmoon(): Drawn {
  const k = new Kit(350, 360, [4, 4]);
  const rock = mat(0xd4d8ec, 'stone', { bump: 1.2 });
  const gown = mat(0x7a84c4, 'cloth', { bump: 1.1 });
  const quilt = mat(0x98a2dc, 'cloth', { bump: 0.8 });
  const lining = mat(0xc4b8e8, 'cloth', { bump: 0.7 });
  const skin = mat(0xb8c0e8, 'smooth', { gloss: 0.6 });
  const hair = mat(0xf0f2ff, 'cloth', { bump: 1.3 });
  const silver = mat(0xe8ecf8, 'metal', { gloss: 1.4 });
  // a crescent of herself, stood up behind her like the back of a chair
  const cres: P2[] = [];
  for (let i = 0; i <= 26; i++) { const a = 0.75 + (i / 26) * 4.8; cres.push([172 + Math.cos(a) * 158, 166 + Math.sin(a) * 158]); }
  for (let i = 26; i >= 0; i--) { const a = 1.02 + (i / 26) * 4.26; cres.push([206 + Math.cos(a) * 128, 166 + Math.sin(a) * 134]); }
  k.P(rock, -30, cres, 16, 16);
  for (const [x, y, r] of [[34, 140, 11], [44, 206, 9], [72, 72, 10], [92, 278, 11], [130, 28, 8], [30, 172, 6]] as const) { k.ring(rock, x, y, 0, r, r, 4); }
  // the dressing gown goes on for ever
  k.gown(gown, 184, 142, 350, 42, 116, 0, 12, 16, 0);
  k.P(quilt, 44, [[156, 142], [186, 150], [174, 240], [150, 350], [96, 350], [124, 240]], 12, 10, { dir: 1.7 }); k.P(quilt, 44, [[214, 142], [188, 150], [200, 240], [222, 350], [272, 350], [246, 240]], 12, 10, { dir: 1.4 });
  k.P(lining, 40, [[176, 150], [196, 150], [208, 260], [218, 350], [154, 350], [166, 260]], 6, 6);
  for (const y of [204, 252, 300]) for (const s of [-1, 1]) { k.B(silver, 187 + s * (26 + (y - 204) * 0.22), y, 68, 5, 5, 4); }
  k.L(lining, [[142, 216, 62, 6], [188, 226, 70, 6], [234, 216, 62, 6]]); k.L(lining, [[190, 226, 74, 5], [182, 270, 74, 5]]); k.L(lining, [[192, 226, 74, 5], [204, 264, 74, 5]]);
  // sleeves, hands: one flat out for you to stop, one behind her ear
  k.L(gown, [[152, 156, 36, 26], [104, 190, 46, 24], [92, 236, 58, 21]]); k.B(lining, 92, 246, 62, 20, 9, 16); k.hand(skin, 96, 262, 66, 14, 1.5, { len: 1.3, n: 4, spread: 0.5 });
  k.L(gown, [[218, 156, 36, 26], [270, 172, 50, 24], [300, 136, 60, 20]]); k.B(lining, 304, 126, 64, 19, 9, 16); k.hand(skin, 310, 106, 68, 15, -1.2, { len: 1.4, n: 4, spread: 0.6 });
  // head, and a great deal of hair let down
  k.L(hair, [[158, 80, 14, 26], [126, 130, 18, 22], [118, 196, 28, 16], [98, 244, 34, 8]]); k.L(hair, [[214, 80, 14, 24], [240, 126, 20, 20], [252, 186, 30, 13], [272, 226, 36, 6]]);
  k.B(hair, 186, 74, 18, 46, 44, 38); k.B(skin, 192, 90, 42, 31, 36, 26); k.B(skin, 208, 98, 68, 8, 8, 9);
  k.P(hair, 62, [[148, 86], [152, 48], [186, 34], [222, 48], [230, 84], [212, 62], [186, 56], [164, 68]], 10, 9, { dir: 0.4 });
  k.gem(glass(0x90a8ff, { gloss: 1.6 }), 188, 46, 74, 8, 10, 7); k.L(silver, [[160, 60, 70, 3], [188, 48, 74, 3], [216, 60, 70, 3]]);
  const p = k.render({ soften: 1, rim: 0xd8e0ff });
  for (const x of [182, 206]) { p.ellipse(x, 90, 6, 5, 0x20265c); p.ellipse(x + 1, 90, 3.4, 3.6, 0xe8f0ff); k.lit(x + 1, 90, 0xffffff); k.lit(x, 90, 0xa8b8ff); k.lit(x + 2, 90, 0xa8b8ff); p.line(x - 7, 82, x + 6, 80, 0x8a92c8, 3); }
  p.line(188, 110, 208, 110, 0x4a4f90, 3); p.line(176, 100, 180, 106, 0x8a92c8); p.line(214, 100, 212, 106, 0x8a92c8);
  k.motes(28, [0xd8e0ff, 0xa8b0ff], 240);
  return k.out(4);
}
