/** The bosses of chapters 3 and 4, sculpted for HD-2D. All of them face right, towards the party. */
import { mix, type RGB } from '../../../hd2d/core/engine/pixel';
import { boneMat, type Drawn } from '../../../hd2d/src/art/mon1';
import { GOLD, INK, Kit, glass, mat } from '../../../hd2d/src/art/monkit';
import { eyeball, type Mat, type P2, type P4 } from '../../../hd2d/src/art/monsculpt';
import { IRON, WOOD, barnacle } from './boss1';

const round = (cx: number, cy: number, rx: number, ry = rx, n = 28): P2[] => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * 6.283) * rx, cy + Math.sin((i / n) * 6.283) * ry]);
/** a cog: teeth, a rim, spokes */
function gear(k: Kit, m: Mat, x: number, y: number, z: number, r: number, teeth: number, turn = 0) {
  for (let i = 0; i < teeth; i++) { const a = (i / teeth) * 6.283 + turn; k.L(m, [[x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, z, r * 0.16], [x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2, z, r * 0.13]], { straight: true, flat: 0.5 }); }
  k.ring(m, x, y, z + 2, r * 0.86, r * 0.86, r * 0.17);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283 + turn; k.L(m, [[x, y, z, r * 0.11], [x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, z, r * 0.11]], { straight: true }); }
  k.B(m, x, y, z + 2, r * 0.26);
}

/** Captain Aurel: all in gold, and very pleased with it. */
export function aurel(): Drawn {
  const k = new Kit(252, 246, [4, 12]);
  const gold = GOLD(0xe2ac34);
  const deep = GOLD(0xa87420);
  const cape = mat(0xf2ece0, 'cloth', { bump: 0.8 });
  const red = mat(0xb8402e, 'cloth', { bump: 0.9 });
  const skin = mat(0xe0a884, 'smooth', { shade: 0.3 });
  const cx = 106;
  // cape, caught by a wind that is not there
  k.P(cape, -26, [[74, 74], [138, 74], [150, 120], [134, 226], [92, 232], [40, 236], [6, 214], [34, 150]], 10, 7);
  for (const [x, X, y] of [[80, 18, 212], [88, 46, 226], [100, 74, 224], [116, 102, 222]]) k.L(cape, [[x, 82, -14, 7], [(x + X) / 2 + 4, 150, -12, 12], [X, y, -14, 12]], { flat: 0.8 });
  // legs astride
  k.L(gold, [[92, 154, 0, 18], [80, 190, 4, 14]]); k.L(gold, [[80, 186, 6, 13], [74, 224, 4, 11]]); k.B(gold, 80, 188, 18, 12, 11, 8); k.L(deep, [[66, 232, 6, 8], [88, 234, 12, 7]]);
  k.L(gold, [[122, 154, 4, 18], [140, 188, 10, 14]]); k.L(gold, [[140, 186, 12, 13], [146, 224, 12, 11]]); k.B(gold, 142, 186, 24, 12, 11, 8); k.L(deep, [[140, 232, 14, 8], [164, 234, 18, 7]]);
  // tassets and sash over a cuirass
  k.gown(red, cx, 134, 178, 30, 42, 6, 7, 3);
  k.P(gold, 16, [[72, 134], [104, 138], [102, 170], [72, 164]], 6, 6); k.P(gold, 18, [[110, 138], [142, 134], [144, 164], [114, 170]], 6, 6);
  k.B(gold, cx, 108, 8, 44, 40, 30);
  k.L(deep, [[66, 134, 20, 5], [cx, 143, 38, 6], [146, 134, 20, 5]]);
  // a sun on his chest
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; k.S(gold, cx + Math.cos(a) * 9, 106 + Math.sin(a) * 9, 38, 3.6, cx + Math.cos(a) * 23, 106 + Math.sin(a) * 22); }
  k.B(GOLD(0xfff0b0), cx, 106, 40, 12, 12, 8);
  // far arm on hip, shoulders
  k.L(gold, [[62, 90, 2, 14], [42, 118, 6, 11], [64, 138, 20, 10]]); k.B(deep, 66, 138, 26, 9);
  k.both((d) => { k.B(gold, cx + d * 46, 80, 12, 25, 19, 20); k.B(deep, cx + d * 48, 92, 8, 21, 12, 18); for (let i = 0; i < 3; i++) k.S(gold, cx + d * (42 + i * 8), 68 + i * 3, 16, 5, cx + d * (56 + i * 13), 46 + i * 12); });
  // sword arm out towards you
  k.L(gold, [[158, 88, 14, 13], [180, 108, 26, 11], [196, 96, 40, 11]]); k.B(deep, 182, 110, 32, 10); k.B(deep, 198, 94, 48, 10);
  k.L(deep, [[190, 108, 48, 4], [206, 78, 50, 4]], { straight: true }); k.L(gold, [[190, 78, 52, 4], [206, 84, 54, 5], [222, 90, 52, 4]]);
  k.P(GOLD(0xfff0b8), 46, [[199, 80], [211, 85], [246, 6], [242, -2], [234, 2]], 4, 5, { slope: [0.4, 0] });
  // the head: proud chin, rays standing out of the helmet
  k.L(deep, [[cx, 72, 16, 13], [cx + 2, 60, 18, 12]]);
  for (let i = 0; i < 9; i++) { const a = Math.PI * (1.04 + i * 0.115); k.S(GOLD(i % 2 ? 0xffe28c : 0xe2ac34), cx + 2 + Math.cos(a) * 22, 38 + Math.sin(a) * 22, 14, 6, cx + 2 + Math.cos(a) * (i % 2 ? 44 : 56), 38 + Math.sin(a) * (i % 2 ? 42 : 52)); }
  k.B(gold, cx + 2, 36, 20, 27, 29, 24); k.B(skin, cx + 10, 45, 30, 17, 18, 15); k.B(skin, cx + 14, 57, 32, 10, 8, 9);
  k.L(gold, [[cx - 18, 32, 34, 5], [cx + 8, 26, 46, 6], [cx + 29, 32, 34, 4]]); k.P(gold, 34, [[cx - 14, 34], [cx - 4, 34], [cx - 2, 62], [cx - 12, 58]], 4, 4); k.S(skin, cx + 16, 40, 45, 4, cx + 22, 50);
  k.L(mat(0x5a3424, 'fur'), [[cx + 4, 53, 46, 1], [cx + 15, 51, 50, 3], [cx + 28, 48, 46, 1]]);
  const p = k.render({ soften: 1, rim: 0xfff0c0 });
  for (const x of [cx + 8, cx + 21]) { p.ellipse(x, 40, 4, 3, 0xfff8ec); p.ellipse(x + 1, 40, 1.8, 2.2, 0x4a2c18); p.line(x - 5, 35, x + 4, 36, 0x5a3424, 2); }
  p.line(cx + 12, 58, cx + 21, 57, 0x7a2c24, 2);
  // light along the blade
  for (let i = 0; i < 82; i++) for (let w = -2; w <= 2; w++) { const x = 205 + i * 0.44 + w; const y = 82 - i; if (k.on(x, y)) k.lit(x, y, Math.abs(w) < 2 ? 0xffffff : 0xfff0a0); }
  k.wash(238, 24, 50, 0xfff0a0, 0.4); k.wash(cx, 106, 30, 0xffe890, 0.5);
  k.motes(16, [0xfff0a0, 0xffffff], 150);
  return k.out();
}

/** The Drain: teeth, all the way down. */
export function drain(): Drawn {
  const k = new Kit(292, 226, [4, 4]);
  const S = mat(0x4a8088, 'skin', { bump: 1.1, gloss: 0.9 });
  const pale = mat(0x8ab8b0, 'skin', { bump: 0.7, gloss: 0.8 });
  const gum = mat(0x8a3c56, 'goo', { gloss: 1 });
  const bone = boneMat(0xf4ecd4);
  const cx = 144;
  const cy = 118;
  // arms coming up out of the water, suckers and all
  for (const [x, h, d, z] of [[36, 150, -20, -10], [252, 164, 22, -10], [66, 78, -34, 26], [226, 72, 34, 26]]) {
    const at = (t: number): P4 => [x + Math.sin(t * 5) * 13 + d * t, 206 - t * h, z + t * 8, 14 * (1 - t * 0.78)];
    k.L(S, Array.from({ length: 12 }, (_, i) => at(i / 11)));
    for (let i = 1; i < 9; i++) { const [X, Y, Z, r] = at(i / 10); k.B(pale, X + (d > 0 ? -1 : 1) * r * 0.5, Y, Z + r * 0.85, r * 0.4, r * 0.34, 2); }
  }
  // a body like a boulder in a pipe
  k.B(S, cx, cy + 14, 0, 104, 88, 34);
  for (const [x, y, r] of [[62, 84, 15], [224, 92, 16], [84, 176, 17], [206, 180, 18], [52, 138, 13], [238, 142, 12]]) k.B(S, x, y, 26, r, r * 0.8, r * 0.7);
  k.ring(S, cx, cy, 46, 82, 66, 15); k.ring(gum, cx, cy, 54, 70, 55, 8);
  // rings of teeth, each smaller and further in
  k.P(mat(0x5a2440, 'goo', { gloss: 0.8 }), 42, round(cx, cy, 66, 52), 5, 1);
  for (const [R, z, n, c, tl] of [[68, 56, 18, 0xf4ecd4, 21], [47, 49, 14, 0xd8c8b8, 16], [29, 46, 10, 0xa89098, 11]] as const) {
    if (R < 60) k.ring(mat(R > 40 ? 0x6a2a4a : 0x481a38, 'goo', { gloss: 0.7 }), cx, cy, z - 6, R, R * 0.8, 6);
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + R; k.S(R > 60 ? bone : boneMat(c), cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.8, z, R * 0.09, cx + Math.cos(a) * (R - tl), cy + Math.sin(a) * (R - tl) * 0.8); }
  }
  // the grating it wears for a hat
  k.L(IRON, [[88, 32, 34, 5], [cx, 22, 44, 6], [200, 32, 34, 5]]); k.L(IRON, [[82, 46, 34, 5], [cx, 38, 46, 6], [206, 46, 34, 5]]);
  for (let i = 0; i < 7; i++) k.L(IRON, [[96 + i * 16, 14 + Math.abs(i - 3) * 2, 44, 4], [94 + i * 16.6, 50 + Math.abs(i - 3), 46, 4]], { straight: true });
  for (const [x, y] of [[50, 66], [92, 58], [196, 58], [238, 68]]) { k.L(S, [[x, y + 24, 28, 14], [x, y + 4, 36, 13]]); k.B(pale, x, y, 40, 14, 13, 11); }
  barnacle(k, 60, 156, 44, 7); barnacle(k, 232, 164, 42, 6); barnacle(k, 76, 164, 46, 5);
  const p = k.render({ soften: 1, rim: 0x90f0e0 });
  p.ellipse(cx, cy, 17, 14, 0x0a040a);
  for (let i = 0; i < 40; i++) { const a = i * 0.5; const r = i * 0.36; p.px(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.8), 0x40a0a8); }
  for (const [x, y] of [[50, 65], [92, 57], [196, 57], [238, 67]]) eyeball(p, x + 1, y, 9.5, 0xe8d860, { pupil: 'slit', glow: k.glow, look: [0.25, 0.2] });
  // the water it stands in
  for (let y = 200; y < 216; y++) for (let x = -4; x < 288; x++) if (((x - cx) / 144) ** 2 + ((y - 203) / 12) ** 2 < 1) p.px(x, y, (x + y * 3) % 17 < 5 && y % 3 === 0 ? 0xa8e0e8 : mix(0x3c7488, 0x1c3a58, (y - 198) / 16));
  return k.out();
}

/** The Collector: a counting engine, with somewhere to put your money. */
export function taxman(): Drawn {
  const k = new Kit(262, 252, [6, 6]);
  const cab = mat(0x86402e, 'wood', { bump: 0.9, gloss: 0.4 });
  const brass = GOLD(0xdca43c);
  const steel = mat(0x8c949e, 'metal', { bump: 0.7, gloss: 0.8 });
  const cx = 124;
  // two short legs in spats
  k.both((d) => { k.L(steel, [[cx + d * 40, 192, 0, 12], [cx + d * 48, 214, 4, 11]]); k.ring(brass, cx + d * 48, 214, 6, 11, 4, 4); k.B(mat(0x3a3038, 'smooth', { gloss: 0.9 }), cx + d * 52 + 4, 230, 10, 25, 11, 16); });
  // the cabinet, with pillars and mouldings
  k.P(cab, 10, [[52, 78], [196, 78], [186, 196], [62, 196]], 8, 8);
  k.both((d) => { k.L(brass, [[cx + d * 66, 84, 24, 6], [cx + d * 59, 190, 24, 6]], { straight: true }); for (const y of [92, 184]) k.B(brass, cx + d * (y < 100 ? 66 : 59), y, 28, 9, 6, 7); });
  k.L(brass, [[46, 78, 22, 8], [202, 78, 22, 8]], { straight: true }); k.L(brass, [[56, 196, 24, 8], [192, 196, 24, 8]], { straight: true });
  k.P(brass, 24, [[74, 94], [176, 94], [176, 132], [74, 132]], 5, 5); k.P(mat(0x1c1418, 'smooth'), 31, [[80, 100], [170, 100], [170, 126], [80, 126]], 2, 1);
  // keys: rows of them, none agreeing with the others
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) { k.L(steel, [[80 + i * 11, 142 + j * 9, 26, 2], [80 + i * 11, 139 + j * 9, 33, 2]]); k.B(boneMat(0xf0e4c8), 80 + i * 11, 140 + j * 9, 36 + j * 3, 4.6, 3.6, 3); }
  // a drawer for a mouth
  k.P(mat(0x1c1014, 'smooth'), 26, [[66, 160], [182, 160], [182, 180], [66, 180]], 3, 1);
  for (let i = 0; i < 26; i++) k.B(GOLD(i % 3 ? 0xe8b440 : 0xffe28c), 72 + ((i * 37) % 104), 165 + ((i * 7) % 9), 40 + (i % 5), 6.4, 4, 3);
  k.P(cab, 46, [[60, 173], [188, 173], [184, 194], [64, 194]], 5, 6); k.B(brass, cx, 183, 56, 12, 6, 5);
  // arms on elbows: a stamp, and an open hand
  k.L(steel, [[52, 98, 10, 11], [22, 124, 20, 9], [30, 162, 34, 8]]); k.B(brass, 22, 124, 28, 11, 11, 9); k.B(brass, 54, 96, 16, 15);
  k.L(WOOD, [[30, 156, 42, 7], [30, 178, 44, 8]]); k.P(WOOD, 42, [[6, 176], [54, 176], [58, 190], [2, 190]], 4, 5); k.P(mat(0xb82c24, 'goo', { gloss: 1 }), 44, [[2, 190], [58, 190], [58, 199], [2, 199]], 3, 3);
  k.L(steel, [[196, 98, 10, 11], [226, 118, 22, 9], [220, 146, 38, 8]]); k.B(brass, 226, 118, 30, 11, 11, 9); k.B(brass, 194, 96, 16, 15);
  k.hand(steel, 222, 154, 44, 10, 0.9, { len: 2.6, spread: 0.42, thumb: -1.6 });
  // a bell for a head, a visor, a slot in the top
  k.L(brass, [[cx, 74, 10, 18], [cx, 64, 12, 15]]); k.P(steel, 0, [[cx - 9, 0], [cx + 9, 0], [cx + 9, 16], [cx - 9, 16]], 3, 4);
  k.B(brass, cx, 44, 16, 44, 34, 32); k.L(brass, [[cx - 47, 64, 18, 6], [cx, 72, 40, 7], [cx + 47, 64, 18, 6]]);
  k.P(mat(0x18101a, 'smooth'), 42, [[cx - 38, 40], [cx + 40, 40], [cx + 36, 60], [cx - 34, 60]], 5, 3);
  k.L(mat(0x2c6a4a, 'smooth', { gloss: 0.9 }), [[cx - 44, 38, 34, 5], [cx + 4, 33, 58, 6], [cx + 48, 38, 34, 5]]);
  const p = k.render({ soften: 1, rim: 0xffe0a0 });
  p.rect(cx - 6, 0, 12, 3, INK);
  k.eye(cx - 16, 50, 9, 6, 0xff5040, 0.15); k.eye(cx + 18, 50, 9, 6, 0xff5040, -0.15);
  // the number it is up to
  const SEG = [0x77, 0x24, 0x5d, 0x6d, 0x2e, 0x6b, 0x7b, 0x25, 0x7f, 0x6f];
  [4, 9, 9, 7, 1].forEach((n, i) => {
    const x = 84 + i * 17;
    p.rect(x, 102, 14, 22, 0xf4ecd4);
    p.rect(x, 113, 14, 1, 0xc0b498);
    const s = SEG[n];
    const c = 0xa82820;
    if (s & 1) p.rect(x + 4, 104, 6, 2, c); if (s & 2) p.rect(x + 3, 105, 2, 7, c); if (s & 4) p.rect(x + 9, 105, 2, 7, c); if (s & 8) p.rect(x + 4, 112, 6, 2, c);
    if (s & 16) p.rect(x + 3, 113, 2, 7, c); if (s & 32) p.rect(x + 9, 113, 2, 7, c); if (s & 64) p.rect(x + 4, 120, 6, 2, c);
  });
  // the receipt, still coming
  for (let i = 0; i < 96; i++) { const x = 160 + Math.round(Math.sin(i / 13) * 7 + i * 0.12); const y = 134 + i; for (let j = 0; j < 26; j++) p.px(x + j, y, i % 7 === 3 && j > 3 && j < 22 && (j * 5 + i) % 11 > 2 ? (i % 21 === 3 ? 0xb82c24 : 0x8a8070) : j < 2 ? 0xd8d0b8 : Math.cos(i / 13) > 0.3 ? 0xfffaec : 0xece2cc); }
  return k.out();
}

/** The One Clock: a nail for the sun, with a face. */
export function engine(): Drawn {
  const k = new Kit(332, 286, [4, 6]);
  const brass = GOLD(0xdca43c);
  const old = GOLD(0xa67c42);
  const wood = mat(0x7c4c30, 'wood', { bump: 1, gloss: 0.35 });
  const ivory = mat(0xfaf0d2, 'smooth', { gloss: 0.5 });
  const cx = 162;
  const cy = 112;
  gear(k, old, 48, 206, -8, 40, 12, 0.1); gear(k, old, 278, 206, -8, 40, 12, 0.4); gear(k, brass, 58, 66, -14, 30, 10, 0.2); gear(k, brass, 268, 66, -14, 30, 10, 0); gear(k, old, 98, 172, -2, 20, 8, 0.3); gear(k, old, 228, 172, -2, 20, 8, 0.1);
  // the cabinet: pillars, and a pendulum behind glass
  k.P(wood, 0, [[84, 150], [240, 150], [254, 262], [70, 262]], 8, 8);
  k.both((d) => { k.L(wood, [[cx + d * 66, 160, 14, 9], [cx + d * 74, 252, 14, 10]], { straight: true }); k.B(brass, cx + d * 66, 160, 20, 13, 8, 9); k.B(brass, cx + d * 75, 248, 20, 14, 8, 9); });
  k.P(brass, 10, [[128, 180], [196, 180], [200, 252], [124, 252]], 6, 6); k.P(mat(0x1c1422, 'smooth', { gloss: 0.6 }), 15, [[134, 186], [190, 186], [193, 247], [131, 247]], 3, 1);
  k.L(brass, [[cx, 180, 22, 2.6], [cx - 14, 226, 24, 2.6]], { straight: true }); k.B(brass, cx - 15, 230, 26, 14, 14, 8);
  k.P(wood, 6, [[54, 260], [270, 260], [278, 276], [46, 276]], 5, 6);
  // rays, then the face
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; const R = i % 2 ? 114 : 132; k.S(i % 2 ? brass : GOLD(0xffe28c), cx + Math.cos(a) * 88, cy + Math.sin(a) * 84, 2, 10, cx + Math.cos(a) * R, cy + Math.sin(a) * (R - 12)); }
  k.B(brass, cx, cy, 0, 98, 94, 28); k.ring(brass, cx, cy, 28, 86, 82, 8);
  k.P(ivory, 28, round(cx, cy, 79, 75, 40), 8, 5);
  for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.283; if (i % 5) k.B(old, cx + Math.cos(a) * 74, cy + Math.sin(a) * 70, 33, 1.5); }
  for (let i = 1; i < 12; i++) { const a = (i / 12) * 6.283 - 1.571; k.L(mat(0x4a3020, 'smooth'), [[cx + Math.cos(a) * 60, cy + Math.sin(a) * 57, 35, i % 3 ? 2.2 : 3.6], [cx + Math.cos(a) * 71, cy + Math.sin(a) * 67, 35, i % 3 ? 2.2 : 3.6]], { straight: true }); }
  // cheeks and brows of brass
  k.both((s) => { k.L(brass, [[cx + s * 14, 96, 36, 3], [cx + s * 34, 88, 40, 5], [cx + s * 54, 98, 36, 2.4]]); k.ring(brass, cx + s * 34, 114, 38, 17, 17, 3.6); });
  // both hands nailed to twelve
  const black = mat(0x32222e, 'metal', { bump: 0.5, gloss: 0.8 });
  k.P(black, 46, [[cx - 8, cy + 14], [cx - 5, 60], [cx - 12, 56], [cx, 34], [cx + 12, 56], [cx + 5, 60], [cx + 8, cy + 14]], 3, 4); k.P(mat(0xb82c24, 'metal', { gloss: 0.8, bump: 0.4 }), 51, [[cx - 4, cy + 10], [cx, 66], [cx + 4, cy + 10]], 2, 3);
  k.L(IRON, [[cx, 50, 52, 6], [cx, 50, 62, 3]]); k.B(IRON, cx, 50, 66, 9, 8, 4); k.B(brass, cx, cy + 6, 54, 10, 10, 7);
  const p = k.render({ soften: 1, rim: 0xffe8a0 });
  for (const s of [-1, 1]) { const x = cx + s * 34; p.ellipse(x, 114, 14, 14, 0x3a2418); for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) { const d = Math.hypot(i, j); if (d < 11) k.lit(x + i, 114 + j, d < 5 ? 0xfff4c0 : d < 8 ? 0xffc840 : 0xe08820); } p.ellipse(x + 2, 114, 3, 9, INK); for (let j = -9; j <= 9; j++) for (let i = -3; i <= 3; i++) k.unglow(x + 2 + i, 114 + j); }
  // the mouth is a keyhole; XII in red
  p.ellipse(cx, 142, 10, 9, INK); p.poly([[cx - 5, 146], [cx + 5, 146], [cx + 12, 170], [cx - 12, 170]], INK);
  for (let y = 150; y < 168; y++) for (let i = -2; i <= 2; i++) k.lit(cx + i, y, 0xd06020);
  for (const x of [-18, 16]) { p.rect(cx + x, 38, 3, 14, 0xb82c24); if (x > 0) p.rect(cx + x + 5, 40, 3, 13, 0xb82c24); else { p.line(cx + x - 8, 40, cx + x + 1, 53, 0xb82c24, 3); p.line(cx + x + 1, 40, cx + x - 8, 53, 0xb82c24, 3); } }
  k.wash(cx, 112, 80, 0xffc050, 0.18); k.ember([[200, 60], [208, 74], [203, 86], [212, 98]], 0xffb040);
  return k.out();
}

/** The Dust Devil: a wind with other people's things in it. */
export function dustdevil(): Drawn {
  const k = new Kit(262, 264, [4, 4]);
  const sand = [0xd8c4a0, 0xc0a880, 0xa89070].map((c) => mat(c, 'smooth', { shade: 0.3 }));
  const pale = mat(0xf6ecd8, 'smooth');
  const steel = mat(0xc8d0d8, 'metal', { bump: 0.4, gloss: 1.1 });
  const cx = 128;
  const at = (i: number): [number, number, number] => [cx + Math.sin(i * 0.6) * 15, 246 - i * 13, 18 + i * 5.6];
  // coils: each a tilted ring, wider the higher it goes
  for (let i = 0; i < 18; i++) {
    const [x, y, w] = at(i);
    k.B(sand[2], x, y, -6, w * 0.86, 9, w * 0.4);
    const pts: P4[] = [];
    for (let j = 0; j <= 18; j++) { const a = Math.PI * (j / 18) * 1.16 - 0.25; pts.push([x + Math.cos(a) * w, y + Math.sin(a) * 8 - Math.cos(a) * 5, Math.sin(a) * w * 0.42, 5 + Math.sin((j / 18) * Math.PI) * 4.4]); }
    k.L(sand[i % 2], pts);
    k.L(pale, pts.slice(5, 15).map(([a, b, z]) => [a, b - 5, z + 5, 1.8] as P4));
  }
  // loose streamers
  for (const [x, y, d] of [[24, 60, -1], [236, 90, 1], [40, 130, -1], [222, 154, 1], [70, 208, -1]]) k.L(pale, [[x, y, 10, 3.4], [x + d * 12, y - 9, 12, 2.4], [x + d * 17, y - 22, 8, 0.7]]);
  // what it has picked up: spoons, a hat, a hen
  for (const [x, y, d] of [[30, 98, 1], [222, 128, -1], [58, 176, 1], [196, 196, -1]]) { k.L(steel, [[x, y, 52, 2.4], [x + d * 24, y - 22, 54, 2.2]], { straight: true }); k.B(steel, x + d * 29, y - 27, 55, 7.6, 6, 3, 0, d * -0.8); }
  k.B(mat(0x7a4030, 'cloth'), 212, 58, 46, 30, 8, 14); k.L(mat(0x9a5038, 'cloth'), [[212, 52, 50, 17], [214, 36, 50, 14]]); k.L(mat(0xe8b840, 'cloth'), [[196, 52, 62, 3.4], [212, 56, 68, 3.6], [229, 52, 62, 3.4]]);
  const hen = mat(0xf8f0e4, 'feather', { size: 5, bump: 0.7 });
  k.B(hen, 40, 44, 46, 24, 18, 15); k.L(hen, [[52, 38, 50, 10], [60, 24, 52, 8.6]]); k.P(hen, 42, [[24, 44], [2, 16], [14, 20], [10, 8], [30, 32]], 4, 4); k.P(hen, 60, [[46, 38], [24, 26], [8, 32], [22, 48], [42, 54]], 5, 5); k.S(GOLD(0xf0a030), 67, 24, 54, 3.6, 78, 27); for (const x of [55, 60, 65]) k.B(mat(0xd83030, 'smooth', { gloss: 0.6 }), x, 14, 54, 3.4, 5, 3); k.L(GOLD(0xf0a030), [[38, 60, 52, 2], [34, 74, 54, 1.6]]); k.L(GOLD(0xf0a030), [[46, 60, 54, 2], [50, 74, 56, 1.6]]);
  // brows made of the same bad mood
  k.both((s) => k.L(sand[2], [[cx + s * 12, 78, 60, 6], [cx + s * 34, 62, 62, 9], [cx + s * 62, 46, 54, 5]]));
  const p = k.render({ soften: 2, rim: 0xffe8c0 });
  for (const s of [-1, 1]) k.eye(cx + s * 34, 82, 13, 10, 0xffc850, s * -0.3, 5);
  p.poly([[cx - 36, 112], [cx - 14, 120], [cx + 12, 118], [cx + 38, 110], [cx + 24, 138], [cx + 2, 130], [cx - 22, 140]], 0x3a2c24);
  for (const x of [-22, -4, 14]) p.poly([[cx + x, 119], [cx + x + 10, 118], [cx + x + 4, 128]], 0xf0e4cc);
  p.ellipse(62, 22, 2, 2, INK);
  k.motes(60, [0xe8d4ac, 0xc8b088, 0xfff0d0], 260, 0.5);
  return k.out();
}

/** Old Thornglass: a hedgehog as big as a cart, and every spine a lens. */
export function thornglass(): Drawn {
  const k = new Kit(304, 232, [4, 8]);
  const G = [glass(0x3c98a4), glass(0x68c8c4), glass(0xa0ece2)];
  const fur = mat(0xc4aa84, 'fur', { bump: 1 });
  const pale = mat(0xe4d4b4, 'fur', { bump: 0.8 });
  const tips: P2[] = [];
  k.B(mat(0x4a7078, 'stone', { bump: 0.8 }), 132, 158, -6, 108, 52, 40);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 15 - row; i++) {
    const a = Math.PI * (1.0 + ((i + (row & 1) * 0.5) / (14 - row)) * 0.92);
    const R = 112 - row * 27;
    const q = (i * 7 + row * 3) % 5;
    const ox = 130 + row * 5;
    const oy = 172 + row * 4;
    const tx = ox + Math.cos(a) * (R + 26 + q * 4);
    const ty = oy + Math.sin(a) * (R + 26 + q * 4) * 0.98;
    k.shard(G[(i + row) % 3], ox + Math.cos(a) * (R - 44), oy + Math.sin(a) * (R - 44), row * 14 - 10, 9 + row, tx, ty, 0.8);
    if ((i + row) % 3 === 0) tips.push([tx, ty + 5]);
  }
  // feet and a long wet nose
  for (const x of [66, 108, 164, 206]) { k.L(fur, [[x, 186, 28, 14], [x + 3, 206, 32, 12]]); for (const d of [-6, 2, 10]) k.S(boneMat(0xf0e8d4), x + d + 2, 212, 42, 3.4, x + d + 7, 220); }
  k.B(fur, 150, 184, 26, 92, 24, 26);
  k.B(fur, 222, 168, 36, 36, 34, 30, 0.2); k.L(fur, [[232, 172, 44, 25], [262, 184, 46, 14], [282, 188, 46, 8]]); k.L(pale, [[220, 192, 48, 14], [250, 199, 48, 9], [270, 199, 46, 4]]); k.B(pale, 224, 174, 58, 14, 12, 8);
  k.B(mat(0x241a20, 'smooth', { gloss: 1.2 }), 288, 185, 50, 9, 8, 8);
  k.B(fur, 198, 142, 54, 13, 15, 8); k.B(mat(0xd89a80, 'skin'), 199, 144, 61, 7, 9, 3);
  for (let i = 0; i < 5; i++) k.shard(G[2], 206 + i * 8, 144 + i * 2, 50, 5, 202 + i * 13, 108 + i * 7);
  const p = k.render({ soften: 1, rim: 0xc0fff4 });
  eyeball(p, 236, 166, 8, 0x40b0a8, { glow: k.glow, look: [0.4, 0.1] }); p.line(224, 153, 249, 162, 0x4a3828, 4);
  p.line(248, 197, 276, 193, 0x4a3030, 2); for (const [x, y] of [[258, 188], [264, 191], [270, 190]]) p.px(x, y, 0x5a4634);
  // sun caught in the tips
  for (const [x, y] of tips) { for (let i = -7; i <= 7; i++) { const c = Math.abs(i) < 3 ? 0xffffff : 0xfff0a0; k.lit(x + i, y, c); k.lit(x, y + i, c); } for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) k.lit(x + i, y + j, 0xffffff); }
  return k.out();
}

/** The Undertow: one wave, standing up, that never got to fall over. */
export function undertow(): Drawn {
  const k = new Kit(326, 272, [4, 6]);
  const W = (c: RGB, o: Partial<Mat> = {}) => mat(c, 'goo', { gloss: 1.2, bump: 0.5, ...o });
  const foam = mat(0xecfaff, 'moss', { bump: 0.8 });
  // the back of it, the curl, the lip
  k.P(W(0x24587a), -10, [[4, 250], [16, 176], [52, 104], [112, 46], [186, 18], [250, 36], [288, 88], [286, 130], [256, 108], [222, 100], [200, 128], [204, 176], [246, 216], [310, 250]], 40, 26);
  for (let i = 0; i < 9; i++) { const t = i / 8; k.L(W(i % 3 === 1 ? 0x3c88a8 : i % 3 ? 0x2c6c90 : 0x4aa0b8), [[14 + i * 25, 246, 12, 13], [30 + i * 21, 190, 20, 14], [66 + i * 16, 120, 24, 13], [122 + i * 12, 62 + t * 14, 22, 10], [186 + i * 9, 34 + i * 6, 16, 7]]); }
  k.L(W(0x68c0cc), [[196, 40, 30, 12], [244, 52, 34, 15], [272, 88, 34, 13], [276, 122, 30, 7]]);
  for (const [x, y, r] of [[172, 24, 15], [198, 18, 18], [226, 22, 19], [252, 36, 19], [274, 58, 18], [288, 86, 16], [290, 114, 13], [280, 134, 9], [260, 116, 9], [238, 104, 9]]) { k.B(foam, x, y, 40, r, r * 0.85, r * 0.8); }
  k.both((d) => { for (const [x, y, r] of [[52, 246, 26], [98, 252, 24], [140, 250, 28]]) k.B(foam, 158 + d * x, y, 34, r, 11, 12); }); k.B(foam, 158, 254, 38, 40, 11, 12);
  // things it kept: a boat, an oar, a lamp
  k.P(WOOD, 36, [[40, 192], [128, 178], [116, 214], [64, 222]], 8, 9); for (const d of [0, 11]) k.L(mat(0x5a3c28, 'wood'), [[46 + d * 0.4, 198 + d, 48, 2], [122 - d * 0.6, 186 + d, 48, 2]], { straight: true });
  k.L(WOOD, [[88, 184, 34, 3.4], [82, 124, 32, 2.6]], { straight: true }); k.P(mat(0xc4baa4, 'cloth', { bump: 1.1 }), 32, [[82, 126], [120, 172], [90, 178]], 4, 4);
  k.L(WOOD, [[184, 184, 38, 3.4], [230, 232, 44, 3.4]], { straight: true }); k.B(WOOD, 178, 178, 40, 10, 7, 4, 0, 0.8);
  // brows of dark water
  k.L(W(0x1c4a6a), [[94, 104, 44, 5], [116, 90, 50, 10], [142, 98, 46, 7]]); k.L(W(0x1c4a6a), [[160, 96, 46, 7], [184, 82, 50, 10], [208, 92, 42, 5]]);
  const p = k.render({ soften: 2, limit: 4, rim: 0xc0f8ff });
  for (const [x, y] of [[118, 114], [184, 106]]) { p.ellipse(x, y, 20, 16, 0x0a1c2e); k.eye(x + 3, y + 1, 9, 9, 0x90f8ec); }
  p.poly([[112, 150], [138, 138], [180, 136], [200, 154], [186, 176], [146, 172], [126, 178]], 0x0a1c2e);
  for (let i = 0; i < 6; i++) p.poly([[120 + i * 12, 146 - Math.min(i, 3) * 3], [131 + i * 12, 144 - Math.min(i, 3) * 2], [126 + i * 12, 158]], 0xd8f4fc);
  // streaks running up the face, spray off the top
  for (let i = 0; i < 26; i++) { const x = 30 + ((i * 47) % 220); const y = 70 + ((i * 31) % 170); for (let j = 0; j < 14; j++) if (k.on(x + j * 0.6, y - j) && (y < 86 || y > 184 || x < 90)) p.px(Math.round(x + j * 0.6), y - j, 0xa8e4ee); }
  k.motes(44, [0xe8fcff, 0xa8e4ee], 150, 0.6);
  return k.out();
}

/** The Burning Glass: one great eye that has only ever looked at one thing. */
export function burningglass(): Drawn {
  const k = new Kit(346, 318, [4, 6]);
  const brass = GOLD(0xd8a040);
  const deep = GOLD(0x946420);
  const cx = 169;
  const cy = 138;
  // the stand, like a claw
  k.L(deep, [[cx, 226, -4, 24], [cx, 262, 0, 18]]); k.B(brass, cx, 266, 6, 27, 14, 16);
  for (const s of [-1, 1]) { k.L(brass, [[cx + s * 10, 268, 8, 14], [cx + s * 56, 268, 14, 12], [cx + s * 84, 298, 18, 9]]); k.B(brass, cx + s * 57, 266, 20, 14, 12, 10); k.S(brass, cx + s * 80, 294, 18, 8, cx + s * 104, 304); }
  k.L(brass, [[cx, 270, 16, 12], [cx + 4, 302, 34, 9]]);
  // arms with smaller lenses, folded round it
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + 0.3;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const [x, y] = [cx + c * 130, cy + s * 117];
    k.L(deep, [[cx + c * 92, cy + s * 88, -6, 11], [x, y, 0, 8]], { straight: true });
    k.B(brass, x, y, 4, 16, 16, 13); k.B(deep, x, y, 17, 6, 6, 3);
    const [ex, ey] = [x + Math.cos(a + 1.1) * 30, y + Math.sin(a + 1.1) * 27];
    k.L(brass, [[x, y, 6, 7], [ex, ey, 10, 5]], { straight: true });
    k.ring(brass, ex, ey, 12, 12, 12, 3.4); k.B(glass(0xa0e4e8), ex, ey, 12, 10, 10, 4);
  }
  // the great ring, and the lens
  k.ring(brass, cx, cy, 6, 98, 94, 17); k.ring(deep, cx, cy, 20, 100, 96, 5); k.ring(brass, cx, cy, 18, 84, 80, 6);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; k.B(deep, cx + Math.cos(a) * 99, cy + Math.sin(a) * 95, 25, 4.4); }
  k.B(glass(0x88d4dc, { gloss: 0.9 }), cx, cy, -14, 82, 78, 40);
  const p = k.render({ soften: 2, rim: 0xe0ffff });
  // the sky in it, upside down, and the burning point
  for (let j = -76; j <= 76; j++) for (let i = -80; i <= 80; i++) { const d = Math.hypot(i / 80, j / 76); if (d > 1) continue; const o = p.get(cx + i, cy + j); if (o === null) continue; const band = i - j; p.px(cx + i, cy + j, mix(o, d > 0.9 ? 0x28486c : band > 74 ? 0x3c5890 : band > 48 ? 0x6890b8 : band < -52 ? 0xf0ffff : 0xa8e8ec, 0.55)); }
  for (let j = -40; j <= 40; j++) for (let i = -40; i <= 40; i++) {
    const d = Math.hypot(i, j) + (Math.sin(Math.atan2(j, i) * 9) + 1) * 2.4;
    if (d < 40) { const c = d < 14 ? 0xfffce8 : d < 22 ? 0xffe880 : d < 30 ? 0xffb840 : 0xe87828; if (d < 34 || (i + j) & 1) k.lit(cx - 4 + i, cy + 4 + j, c); }
  }
  p.ellipse(cx - 4, cy + 4, 6, 16, 0x6a1c10); for (let j = -16; j <= 16; j++) for (let i = -6; i <= 6; i++) if ((i / 6) ** 2 + (j / 16) ** 2 < 1) k.unglow(cx - 4 + i, cy + 4 + j);
  p.ellipse(cx - 42, cy - 46, 21, 10, 0xffffff); p.ellipse(cx - 60, cy - 24, 6, 9, 0xffffff); p.ellipse(cx + 40, cy + 48, 12, 4, 0xd8fcff);
  k.wash(cx, cy, 110, 0xffc050, 0.3); k.wash(cx, 262, 50, 0xffa030, 0.3);
  k.motes(24, [0xffe080, 0xffffff], 260);
  return k.out();
}
