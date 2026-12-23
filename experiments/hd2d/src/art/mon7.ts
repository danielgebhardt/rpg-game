/** Chapter 7's monsters, sculpted: the Kiln Isle's furnaces, glass and mirrors, and the old faces on the hero quests. */
import { darken, mix, type RGB } from '../../core/engine/pixel';
import { boneMat, type Drawn, type HdArt } from './mon1';
import { GOLD, INK, Kit, glass, mat } from './monkit';
import { eyeball, type P2, type P4 } from './monsculpt';

const IRON = (c: RGB = 0x5a5058) => mat(c, 'metal', { bump: 0.9, gloss: 0.4 });

/** Slagfather: a hill of half-cooled slag with a furnace for a mouth and chimneys on his shoulders. */
function slagfather(t: RGB): Drawn {
  const k = new Kit(250, 214, [3, 4]);
  const rock = mat(mix(t, 0x4a3038, 0.42), 'stone', { size: 9, bump: 1.3 });
  const dark = mat(mix(darken(t, 0.45), 0x2a2030, 0.45), 'stone', { size: 8, bump: 1.4 });
  const iron = IRON(mix(0x5a5058, t, 0.12));
  const hot = mix(t, 0xff7a20, 0.72);
  // chimneys, leaning out
  k.both((d) => {
    const x = 122 + d * 60;
    k.L(iron, [[x, 78, -16, 15], [x + d * 7, 22, -16, 13]], { straight: true });
    for (const f of [0.15, 0.5, 0.92]) k.L(iron, [[x + d * 7 * f - 15, 78 - 56 * f, -10, 3], [x + d * 7 * f, 80 - 56 * f, 0, 3.4], [x + d * 7 * f + 15, 78 - 56 * f, -10, 3]]);
    k.B(mat(0x120a10, 'smooth'), x + d * 7, 17, 0, 10, 4, 1);
  });
  // legs
  k.both((d) => {
    k.block(dark, 122 + d * 38, 172, 0, 25, 20, 0.4);
    k.block(rock, 122 + d * 43, 194, 10, 30, 14, 0.9);
  });
  // body
  k.B(dark, 122, 118, -6, 72, 64, 42);
  k.block(rock, 84, 96, 14, 38, 30, 0.2);
  k.block(rock, 160, 96, 14, 38, 30, 1.2);
  k.block(rock, 122, 164, 18, 50, 20, 0.5);
  k.block(rock, 70, 138, 14, 22, 28, 0.7);
  k.block(rock, 175, 138, 14, 22, 28, 2.1);
  // brow and head, sunk between the shoulders
  k.block(rock, 122, 56, 22, 33, 25, 0.1);
  k.block(dark, 122, 38, 26, 27, 11, 0.6);
  k.block(rock, 103, 53, 40, 16, 7, 0.4);
  k.block(rock, 141, 53, 40, 16, 7, 1.4);
  k.block(dark, 122, 76, 38, 24, 9, 0.2);
  // the furnace mouth: an iron arch round a hole
  k.P(mat(0x1a0a0a, 'smooth'), 26, [[86, 152], [84, 122], [96, 102], [122, 95], [148, 102], [160, 122], [158, 152]], 2, 1);
  const arch: P4[] = [[84, 154, 38, 6], [82, 122, 40, 6], [96, 101, 42, 6], [122, 93, 44, 6.5], [148, 101, 42, 6], [162, 122, 40, 6], [160, 154, 38, 6]];
  k.L(iron, arch);
  k.L(iron, [[80, 155, 42, 6], [164, 155, 42, 6]], { straight: true });
  for (const [x, y] of [[82, 138], [86, 114], [106, 97], [138, 97], [158, 114], [162, 138]]) k.B(iron, x, y, 48, 3, 3, 3);
  // arms: shoulder, forearm, fist on the ground
  k.both((d) => {
    k.block(dark, 122 + d * 86, 104, 6, 24, 24, 0.3);
    k.block(rock, 122 + d * 98, 138, 14, 20, 22, 1.1);
    k.block(rock, 122 + d * 97, 176, 24, 25, 24, 0.6);
    for (let i = 0; i < 4; i++) k.block(dark, 122 + d * 97 - 18 + i * 12, 192, 38, 6.6, 9, i);
  });
  const p = k.render({ soften: 2 });
  // fire in the mouth behind iron teeth
  for (let y = 100; y < 152; y++) for (let x = 86; x < 160; x++) {
    const o = p.get(x, y);
    if (o === null || !((o >> 16) < 70 && ((o >> 8) & 255) < 40)) continue;
    const inside = ((x - 122) / 35) ** 2 + Math.max(0, (122 - y) / 24) ** 2;
    if (inside < 1) k.lit(x, y, darken(hot, 0.62));
  }
  for (const [x, w, h, s] of [[98, 9, 26, 1], [112, 11, 38, 2], [128, 11, 42, 3], [143, 10, 28, 4], [120, 8, 26, 5]]) k.flame(x, 151, w, h, hot, 0, s);
  for (const x of [95, 109, 123, 137, 151]) {
    const top = 104 + Math.abs(x - 122) * 0.35;
    p.rect(x - 2, top, 5, 152 - top, 0x2a2028), p.rect(x - 2, top, 1, 152 - top, 0x6a5a60);
    for (let y = Math.ceil(top); y < 152; y++) for (let q = -2; q < 3; q++) k.unglow(x + q, y);
  }
  // cracks
  const E: P2[][] = [
    [[68, 78], [78, 88], [74, 99], [84, 108]], [[176, 76], [168, 88], [174, 100], [164, 108]], [[108, 32], [114, 42], [110, 47]],
    [[18, 122], [28, 134], [22, 146], [32, 154]], [[226, 122], [216, 134], [222, 148], [212, 156]], [[96, 160], [108, 168], [104, 178]],
    [[148, 160], [138, 168], [142, 178]], [[62, 128], [70, 140], [64, 154]], [[184, 128], [176, 142], [182, 156]], [[78, 188], [88, 196], [84, 203]], [[166, 188], [156, 196], [162, 203]],
    [[16, 170], [26, 178], [22, 186]], [[228, 168], [218, 178], [224, 188]],
  ];
  for (const e of E) k.ember(e, hot, 1);
  k.eye(105, 64, 7, 3.6, 0xffe08a, 0.22);
  k.eye(139, 64, 7, 3.6, 0xffe08a, -0.22);
  k.flame(55, 18, 7, 20, hot, -5, 6);
  k.flame(189, 18, 7, 20, hot, 5, 7);
  k.wash(122, 128, 74, hot, 0.5);
  k.motes(26, [hot, 0xffd070], 150);
  return k.out();
}

/** The Mirror Queen: a crowned glass for a face, and six hand mirrors held out like a peacock's tail. */
function mirrorqueen(t: RGB): Drawn {
  const k = new Kit(236, 238, [2, 4]);
  const silver = mat(mix(0xc0c8d8, t, 0.25), 'metal', { bump: 0.4, gloss: 0.9 });
  const gold = GOLD();
  const silk = mat(mix(t, 0x6a58a0, 0.45), 'cloth', { bump: 0.7 });
  const pale = mat(mix(t, 0xffffff, 0.45), 'smooth', { gloss: 0.5 });
  const crystal = glass(mix(t, 0xb0d0ff, 0.3));
  const cx = 117;
  const COL: RGB[] = [0xff7a6a, 0xffc85a, 0x7ae08a, 0x6ad0f0, 0x8a8aff, 0xf08ad8];
  const M: [number, number][] = [[24, 118], [34, 62], [72, 24], [162, 24], [200, 62], [210, 118]];
  // arms of the fan
  M.forEach(([x, y]) => {
    const dx = x - cx;
    k.L(silver, [[cx + Math.sign(dx) * 8, 112, -22, 4], [cx + dx * 0.55, 112 + (y - 112) * 0.42 + 6, -14, 3.2], [x - dx * 0.16, y + (112 - y) * 0.2, -8, 2.8]]);
  });
  M.forEach(([x, y], i) => {
    const m = glass(COL[i], { gloss: 1.4, glow: 0.25 });
    k.ring(gold, x, y, -2, 17, 20, 3.2);
    k.gem(m, x, y, -6, 15, 18, 10, 0.35, i);
    k.shard(crystal, x, y - 21, 0, 3, x, y - 32);
    k.both((d) => k.B(gold, x + d * 17, y, 2, 3, 3, 3));
  });
  // gown of glass panes
  k.gown(silk, cx, 118, 226, 13, 62, 0, 9);
  for (let i = 0; i < 7; i++) {
    const f = (i - 3) / 3;
    k.shard(crystal, cx + f * 14, 124, 20 - Math.abs(f) * 8, 6.5, cx + f * 44, 200 - Math.abs(f) * 14, 0.5);
  }
  for (let i = 0; i < 9; i++) k.shard(crystal, cx + (i - 4) * 14, 226, 14, 4.5, cx + (i - 4) * 15.5, 208 - (i % 2) * 8, 0.6);
  // bodice, waist, shoulders
  k.B(silk, cx, 104, 10, 17, 20, 13);
  k.L(gold, [[cx - 12, 119, 16, 3], [cx, 122, 24, 3.4], [cx + 12, 119, 16, 3]]);
  k.gem(glass(0xff6a9a, { glow: 0.4 }), cx, 101, 22, 6, 8, 8);
  k.both((d) => {
    k.L(gold, [[cx + d * 3, 110, 23, 1.6], [cx + d * 12, 96, 18, 1.8], [cx + d * 18, 88, 10, 2]]);
    k.B(silk, cx + d * 20, 92, 8, 10, 9, 9);
    k.shard(crystal, cx + d * 19, 90, 12, 5, cx + d * 36, 70);
    k.shard(crystal, cx + d * 23, 94, 12, 4, cx + d * 42, 84);
    // long arms, hands open at her sides
    k.L(pale, [[cx + d * 24, 96, 12, 5], [cx + d * 38, 120, 18, 4], [cx + d * 52, 140, 26, 3.4]]);
    k.L(silk, [[cx + d * 24, 96, 14, 6.4], [cx + d * 33, 112, 18, 6]]);
    k.L(gold, [[cx + d * 46, 136, 28, 3], [cx + d * 52, 132, 28, 3]]);
    k.hand(pale, cx + d * 56, 145, 28, 4.6, d > 0 ? 0.9 : 2.24, { len: 4, spread: 0.3, claw: silver });
  });
  // high collar and mirror head
  k.both((d) => k.P(silk, 0, [[cx + d * 4, 92], [cx + d * 22, 88], [cx + d * 36, 56], [cx + d * 24, 62], [cx + d * 14, 78]], 3, 3));
  k.L(pale, [[cx, 92, 12, 6], [cx, 78, 14, 5.4]]);
  k.ring(gold, cx, 52, 18, 20, 26, 4);
  k.P(glass(mix(0xc8e0f4, t, 0.3), { gloss: 1.6 }), 16, Array.from({ length: 20 }, (_, i): P2 => [cx + Math.cos(i * 0.314) * 18, 52 + Math.sin(i * 0.314) * 24]), 5, 3, { slope: [-0.1, -0.12] });
  for (let i = 0; i < 5; i++) k.shard(i % 2 ? gold : crystal, cx + (i - 2) * 9, 30 + Math.abs(i - 2) * 4, 24, 4.4, cx + (i - 2) * 14, 2 + Math.abs(i - 2) * 9);
  k.L(gold, [[cx - 20, 38, 22, 3], [cx, 29, 28, 3.6], [cx + 20, 38, 22, 3]]);
  k.gem(glass(0x6ab0ff, { glow: 0.5 }), cx, 29, 30, 4.5, 5);
  const p = k.render({ soften: 1, limit: 2 });
  // what looks out of the mirror
  k.eye(cx - 8, 50, 5, 2.4, 0xb060ff, 0.3, 1);
  k.eye(cx + 8, 50, 5, 2.4, 0xb060ff, -0.3, 1);
  p.line(cx - 6, 65, cx + 6, 65, 0x5a2a5a), p.line(cx - 3, 66, cx + 3, 66, 0xb04a7a), p.px(cx - 7, 64, 0x5a2a5a), p.px(cx + 7, 64, 0x5a2a5a);
  for (const pts of [[[cx + 5, 30], [cx + 9, 40], [cx + 15, 44]], [[cx + 9, 40], [cx + 8, 46]]] as P2[][]) for (let i = 0; i < pts.length - 1; i++) p.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 0xf8ffff);
  M.forEach(([x, y], i) => {
    for (let j = -9; j < 6; j++) p.line(x - 9, y + j + 5, x - 5, y + j - 1, mix(COL[i], 0xffffff, 0.55));
    p.ellipse(x + 3, y + 3, 4, 3, INK), k.lit(x + 2, y + 3, 0xffffff), k.lit(x + 3, y + 3, mix(COL[i], 0xffffff, 0.4)), k.lit(x + 4, y + 3, mix(COL[i], 0xffffff, 0.4));
  });
  k.motes(16, [0xffffff, mix(t, 0xffffff, 0.5)]);
  return k.out();
}

/** The Glasswyrm: a swan-necked dragon blown from sea glass, with a row of prisms down its back. */
function glasswyrm(t: RGB): Drawn {
  const k = new Kit(292, 236, [4, 4]);
  const body = glass(t, { gloss: 1.3, bump: 0.5 });
  const belly = glass(mix(t, 0xffffff, 0.5), { gloss: 0.9 });
  const deep = glass(mix(darken(t, 0.35), 0x2a5a8a, 0.35));
  const horn = glass(mix(0xf0f8ff, t, 0.15));
  const PR: RGB[] = [0xff6a7a, 0xffa04a, 0xffe05a, 0x6ae07a, 0x5ac8ff, 0x7a7aff, 0xd070f0];
  // wings of leaded panes, the far one behind
  const wing = (ox: number, oy: number, z: number, q: number, m: typeof body) => {
    const tips: P2[] = [[ox - 104 * q, oy - 46 * q], [ox - 74 * q, oy - 84 * q], [ox - 30 * q, oy - 104 * q], [ox + 12 * q, oy - 98 * q]];
    const root: P2 = [ox, oy];
    const wrist: P2 = [ox - 14 * q, oy - 52 * q];
    for (let i = 0; i < 3; i++) {
      const [a, b] = [tips[i], tips[i + 1]];
      const mid: P2 = [(a[0] + b[0]) / 2 + 8 * q, (a[1] + b[1]) / 2 + 12 * q];
      k.P(glass(mix(t, PR[(i * 2 + 4) % 7], 0.3), { gloss: 1 }), z, [wrist, a, mid], 2, 1.4, { slope: [0.12, -0.1] });
      k.P(glass(mix(t, PR[(i * 2 + 3) % 7], 0.3), { gloss: 1 }), z, [wrist, mid, b], 2, 1.4, { slope: [-0.1, 0.14] });
    }
    k.P(glass(mix(t, 0x6a8aff, 0.25)), z, [wrist, tips[0], [ox - 58 * q, oy - 10 * q], root], 2, 1.4, { slope: [0.1, 0.12] });
    for (const e of tips) k.L(m, [[wrist[0], wrist[1], z + 5, 3.6 * q], [e[0], e[1], z + 3, 1.2]], { straight: true });
    k.L(m, [[root[0], root[1], z + 6, 8 * q], [wrist[0] + 4, (root[1] + wrist[1]) / 2, z + 7, 5.5 * q], [wrist[0], wrist[1], z + 7, 5 * q]]);
    k.shard(horn, wrist[0], wrist[1], z + 10, 3.4, wrist[0] + 6, wrist[1] - 20);
  };
  wing(150, 124, -40, 0.86, deep);
  wing(122, 128, -14, 1.05, body);
  // tail curling up to a glass leaf
  const TL: P4[] = [[96, 168, 0, 24], [62, 190, 2, 17], [32, 196, 4, 11], [13, 180, 4, 7], [16, 158, 4, 4.4]];
  k.L(body, TL);
  k.shard(glass(PR[4], { glow: 0.2 }), 16, 160, 8, 9, 22, 126);
  // far legs
  for (const [x, z] of [[104, -20], [176, -16]]) {
    k.L(deep, [[x, 172, z, 15], [x + 4, 196, z, 9], [x + 2, 216, z + 2, 7]]);
    k.L(deep, [[x + 2, 220, z + 2, 7], [x + 14, 222, z + 4, 5]]);
  }
  // body and neck
  k.L(body, [[92, 164, 4, 34], [132, 158, 8, 36], [168, 152, 8, 31]]);
  const NK: P4[] = [[166, 146, 10, 30], [196, 122, 12, 20], [206, 92, 14, 15], [198, 62, 16, 13], [206, 38, 18, 13]];
  k.L(body, NK);
  k.L(belly, [[186, 160, 22, 14], [208, 132, 20, 11], [219, 98, 20, 8], [211, 66, 22, 6.5]]);
  for (let i = 0; i < 8; i++) k.s.groove([[188 + i * 3.6, 168 - i * 12], [212 + i * 1.5, 160 - i * 12]], 1.6, 1.6);
  // near legs
  for (const [x, w] of [[86, 24], [166, 20]]) {
    k.L(body, [[x, 170, 26, w], [x - 4, 194, 30, w * 0.55], [x + 2, 216, 30, w * 0.4]]);
    for (const d of [-7, 1, 9]) k.L(body, [[x + 4, 218, 32, 6], [x + 10 + d, 224, 36, 4.4]]), k.S(horn, x + 13 + d, 224, 38, 3, x + 21 + d, 227);
  }
  // plates of cut glass over haunch, flank and shoulder
  const pl = glass(mix(t, 0xffffff, 0.12), { gloss: 1.5 });
  const pd = glass(mix(t, 0x3a7ac0, 0.3), { gloss: 1.2 });
  for (const [x, y, w, a, b, q] of [[120, 176, 9, 146, 160, 1], [112, 162, 9, 142, 142, 0], [138, 184, 8, 164, 174, 0], [134, 142, 8, 162, 128, 1], [76, 160, 9, 100, 142, 1], [72, 176, 9, 102, 164, 0], [78, 192, 8, 96, 180, 1], [154, 158, 9, 182, 134, 0], [156, 174, 9, 184, 158, 1], [158, 190, 7, 174, 178, 0], [188, 122, 6, 200, 98, 1], [196, 100, 5, 201, 78, 0], [44, 192, 6, 66, 184, 1], [26, 188, 5, 42, 190, 0]] as number[][])
    k.shard(q ? pl : pd, x, y, y > 165 && x < 110 ? 44 : x > 150 && x < 180 ? 42 : x > 185 ? 24 : x < 60 ? 14 : 38, w, a, b, 0.4);
  // prisms down the spine
  const SP: [number, number, number, number][] = [[196, 58, 176, 42], [190, 78, 166, 66], [190, 98, 164, 86], [178, 118, 150, 98], [158, 124, 140, 92], [134, 122, 122, 86], [108, 128, 94, 94], [84, 136, 64, 108], [62, 160, 42, 138], [38, 182, 24, 166]];
  SP.forEach(([x, y, a, b], i) => k.shard(glass(PR[i % 7], { gloss: 1.5, glow: 0.3 }), x + 3, y + 5, 10, i > 7 ? 5 : 7.5, a, b));
  // head: long, fine and sharp
  k.L(body, [[204, 36, 22, 14], [226, 38, 24, 10], [252, 44, 22, 5.5], [262, 47, 21, 3]]);
  k.L(belly, [[214, 50, 18, 7], [236, 55, 20, 5], [252, 56, 20, 2]]);
  k.shard(horn, 198, 32, 26, 5, 162, 10);
  k.shard(horn, 204, 28, 30, 5, 180, 0);
  k.shard(horn, 198, 44, 24, 4, 174, 32);
  k.shard(horn, 214, 30, 34, 3, 226, 14);
  k.L(body, [[206, 31, 34, 5], [220, 31, 36, 4.4], [234, 37, 32, 2.4]]);
  const p = k.render({ soften: 1, limit: 2.2 });
  // mouth, teeth, eye
  p.poly([[222, 49], [260, 50], [250, 53], [230, 52]], 0x1a3040);
  for (let x = 228; x < 258; x += 5) p.poly([[x, 49], [x + 3, 49], [x + 1, 53]], 0xffffff);
  k.eye(222, 38, 5, 3.4, 0xffe060, -0.25);
  p.rect(222, 36, 1, 5, INK);
  p.px(256, 45, INK), p.px(257, 45, INK);
  // light caught inside the glass
  for (const [x, y, rx, ry] of [[128, 150, 22, 12], [96, 158, 14, 10], [170, 146, 12, 14], [204, 100, 4, 14]]) {
    for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) {
      const d = Math.hypot(i / rx, j / ry);
      if (d < 1 && k.on(x + i, y + j) && (i + j + 200) % 4 === 0 && d > 0.35) p.px(x + i, y + j, mix(p.get(x + i, y + j)!, PR[Math.floor((i / rx + 1) * 3.4)], 0.45));
    }
  }
  k.motes(18, [0xffffff, mix(t, 0xffffff, 0.6)]);
  return k.out();
}


/** Flint of the Twins: the smith who hits. Visor, leather apron, and a hammer the size of an anvil. */
function flint(t: RGB): Drawn {
  const k = new Kit(172, 170, [2, 4]);
  const iron = IRON(t);
  const dark = IRON(darken(t, 0.4));
  const hide = mat(0x8a5230, 'skin', { bump: 0.9 });
  const cloth = mat(mix(darken(t, 0.5), 0x3a2a30, 0.4), 'cloth');
  const brass = GOLD(0xc08a3a);
  // boots and legs
  k.both((d) => {
    k.L(cloth, [[78 + d * 17, 112, 0, 13], [78 + d * 21, 146, 2, 10]]);
    k.L(iron, [[78 + d * 21, 134, 8, 11], [78 + d * 22, 152, 8, 10.5]]);
    k.B(iron, 78 + d * 23, 159, 12, 15, 8, 11);
    k.B(dark, 78 + d * 25, 162, 18, 10, 5, 8);
    k.B(iron, 78 + d * 20, 132, 16, 8, 7, 6);
  });
  // barrel body
  k.B(cloth, 78, 88, 0, 36, 36, 24);
  k.B(iron, 78, 74, 8, 37, 25, 22);
  k.P(hide, 24, [[56, 78], [100, 78], [107, 112], [102, 146], [78, 152], [54, 146], [49, 112]], 5, 5, { slope: [0, 0.02] });
  k.L(hide, [[60, 80, 28, 3], [54, 62, 26, 3]], { straight: true });
  k.L(hide, [[96, 80, 28, 3], [102, 62, 26, 3]], { straight: true });
  k.L(mat(0x4a2c1c, 'skin'), [[42, 104, 24, 5], [78, 110, 38, 5.5], [114, 104, 24, 5]]);
  k.P(brass, 41, [[70, 102], [87, 102], [87, 118], [70, 118]], 3, 2.6);
  // tongs and a chisel on the belt
  k.L(dark, [[56, 108, 40, 2], [54, 130, 40, 1.8]]);
  k.L(dark, [[60, 108, 40, 2], [57, 130, 40, 1.8]]);
  k.L(iron, [[98, 108, 40, 2.6], [100, 126, 40, 2.6]], { straight: true });
  // left arm: fist on the hip side, closed
  k.L(hide, [[42, 70, 10, 12], [27, 92, 14, 11], [32, 112, 26, 9.5]]);
  k.L(iron, [[27, 95, 20, 11.5], [32, 111, 28, 11]]);
  k.B(dark, 36, 119, 32, 10, 9, 9);
  for (let i = 0; i < 3; i++) k.B(dark, 32 + i * 5, 124, 38, 3.4, 4, 4);
  k.B(iron, 41, 62, 14, 18, 15, 16);
  k.L(brass, [[25, 68, 18, 2.4], [41, 76, 27, 2.6], [56, 68, 20, 2.2]]);
  // hammer: haft over the shoulder, head up on the right
  k.L(mat(0x6a4426, 'wood'), [[118, 128, 30, 4.6], [140, 34, 26, 4.6]], { straight: true });
  k.P(iron, 24, [[113, 18], [160, 28], [154, 56], [107, 46]], 5, 6, { slope: [-0.1, 0.05] });
  k.P(dark, 28, [[108, 15], [118, 17], [111, 49], [101, 47]], 3, 4);
  k.P(dark, 28, [[155, 25], [166, 27], [159, 59], [148, 57]], 3, 4);
  k.L(brass, [[137, 24, 38, 3], [131, 50, 38, 3]], { straight: true });
  k.L(brass, [[120, 122, 34, 5.6], [117, 134, 34, 5]], { straight: true });
  // right arm gripping it
  k.L(hide, [[114, 70, 10, 12], [132, 84, 18, 11], [130, 88, 30, 9]]);
  k.L(iron, [[136, 86, 26, 11], [129, 84, 36, 10.5]]);
  k.B(dark, 128, 82, 40, 10, 9, 8);
  for (let i = 0; i < 4; i++) k.L(dark, [[121, 75 + i * 4.6, 46, 2.7], [130, 77 + i * 4.6, 49, 2.7]]);
  k.B(iron, 115, 62, 14, 18, 15, 16);
  k.L(brass, [[100, 68, 20, 2.2], [115, 76, 27, 2.6], [131, 68, 18, 2.4]]);
  // helm: a welder's bucket with a brow plate and a stub of chimney
  k.B(dark, 78, 52, 12, 18, 10, 12);
  k.B(iron, 78, 36, 14, 22, 24, 19);
  k.P(iron, 30, [[57, 27], [78, 22], [99, 27], [97, 48], [88, 58], [68, 58], [59, 48]], 5, 6);
  k.L(brass, [[56, 26, 26, 3], [78, 20, 37, 3.4], [100, 26, 26, 3]]);
  k.L(dark, [[78, 14, 14, 6], [78, 3, 14, 5]], { straight: true });
  k.L(brass, [[71, 3, 18, 2], [85, 3, 18, 2]], { straight: true });
  k.both((d) => k.B(brass, 78 + d * 22, 38, 20, 5, 6, 5));
  const p = k.render({ soften: 1, limit: 2.4 });
  p.rect(61, 34, 35, 8, INK);
  for (const x of [68, 88]) for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) if (Math.abs(i) + Math.abs(j) < 6) k.lit(x + i, 38 + j, Math.abs(i) + Math.abs(j) < 2 ? 0xfffbe0 : Math.abs(i) + Math.abs(j) < 4 ? 0xffd060 : 0xf08020);
  for (const x of [70, 74, 78, 82, 86]) p.rect(x, 48, 1, 6, INK), p.rect(x + 1, 48, 1, 6, iron.ramp[6]);
  // a face of the hammer still hot, soot and stitches
  for (let j = 20; j < 58; j += 1) if (k.on(159 - (j - 26) * 0.2, j)) k.lit(163 - (j - 26) * 0.21, j, 0xff9a40);
  for (let y = 84; y < 148; y += 5) p.px(56 - (y - 84) * 0.03, y, 0xe0b070), p.px(101, y, 0xe0b070);
  k.ember([[122, 32], [130, 38], [126, 46]], 0xff8a30, 1);
  k.flame(78, 2, 4, 7, 0xff9040, 1, 3);
  return k.out();
}

/** Tinder of the Twins: the sister who burns. A cage of ribs with the fire kept inside, and more of it for hair. */
function tinder(t: RGB): Drawn {
  const k = new Kit(150, 190, [2, 4]);
  const hot = mix(t, 0xff8a20, 0.5);
  const char = mat(0x4a343c, 'bone', { bump: 0.8 });
  const iron = IRON(0x5a4c56);
  const cloth = mat(mix(0x7a2a2a, t, 0.2), 'cloth');
  const x = 70;
  k.gown(cloth, x, 112, 186, 14, 46, 0, 9, 5);
  k.B(mat(0x240c0c, 'smooth'), x, 90, -4, 22, 26, 10);
  // spine, collarbones and ribs
  k.L(char, [[x, 118, 4, 5], [x, 60, 4, 4.4]], { straight: true });
  for (let i = 0; i < 5; i++) {
    const y = 74 + i * 9;
    const w = 24 - Math.abs(i - 1.4) * 3;
    k.both((d) => k.L(iron, [[x, y - 3, 4, 2], [x + d * w * 0.8, y - 2, 6, 2.6], [x + d * w, y + 5, 14, 2.6], [x + d * w * 0.5, y + 10, 22, 2.4], [x + d * 4, y + 8, 24, 2.2]]));
  }
  k.L(iron, [[x, 78, 24, 3.4], [x, 118, 24, 3.4]], { straight: true });
  k.L(GOLD(), [[x - 16, 117, 16, 3.4], [x, 122, 26, 4], [x + 16, 117, 16, 3.4]]);
  k.both((d) => k.L(char, [[x + d * 3, 70, 14, 3], [x + d * 22, 66, 10, 4.4]]));
  // left arm thrown out with flame in the palm
  k.B(iron, x - 25, 66, 10, 10, 9, 9);
  k.L(char, [[x - 26, 68, 10, 5], [x - 42, 88, 14, 4.4], [x - 52, 74, 24, 3.8]]);
  k.L(iron, [[x - 44, 86, 20, 5.6], [x - 50, 78, 24, 5]]);
  k.hand(char, x - 54, 70, 26, 4.2, -1.7, { len: 3.2, spread: 0.45 });
  // right arm with a long torch
  k.B(iron, x + 25, 66, 10, 10, 9, 9);
  k.L(char, [[x + 26, 68, 10, 5], [x + 44, 86, 16, 4.4], [x + 54, 98, 26, 3.8]]);
  k.L(iron, [[x + 46, 88, 22, 5.6], [x + 52, 95, 26, 5]]);
  k.L(mat(0x6a4426, 'wood'), [[x + 46, 168, 28, 3.4], [x + 60, 62, 28, 4]], { straight: true });
  k.L(iron, [[x + 59, 68, 32, 6], [x + 61, 54, 32, 8.5]], { straight: true });
  k.L(GOLD(), [[x + 52, 54, 36, 2.4], [x + 69, 54, 36, 2.4]], { straight: true });
  k.hand(char, x + 55, 99, 32, 4.4, 2.6, { len: 2, spread: 0.4 });
  // skull face, iron mask over the brow
  k.L(char, [[x, 66, 8, 4.4], [x, 56, 10, 4.4]]);
  k.B(char, x, 42, 12, 16, 17, 14);
  k.B(char, x, 54, 18, 9, 7, 8);
  k.P(iron, 24, [[x - 17, 36], [x - 9, 28], [x, 34], [x + 9, 28], [x + 17, 36], [x + 14, 44], [x, 40], [x - 14, 44]], 3, 4);
  k.shard(iron, x, 36, 30, 4, x, 20);
  const p = k.render({ soften: 1, limit: 2.2 });
  // fire in the ribs, seen through them
  for (let y = 68; y < 116; y++) for (let i = -24; i < 25; i++) {
    const o = p.get(x + i, y);
    if (o === null) continue;
    if ((o >> 16) < 72 && ((o >> 8) & 255) < 30 && (o & 255) < 34) {
      const d = Math.hypot(i / 21, (y - 94) / 24);
      if (d < 1) k.lit(x + i, y, d < 0.35 ? 0xfff0b0 : d < 0.62 ? mix(hot, 0xffd860, 0.6) : d < 0.85 ? hot : darken(hot, 0.35));
    }
  }
  k.wash(x, 94, 46, hot, 0.8);
  // hair of fire
  for (const [a, b, w, h, l, s] of [[-13, 36, 7, 26, -16, 1], [-7, 30, 8, 34, -10, 2], [1, 27, 9, 31, 2, 3], [9, 30, 8, 30, 12, 4], [14, 36, 6, 22, 16, 5]]) k.flame(x + a, b, w, h, hot, l, s);
  k.eye(x - 7, 46, 4, 3, 0xffe070, 0.2, 1.6);
  k.eye(x + 7, 46, 4, 3, 0xffe070, -0.2, 1.6);
  p.rect(x - 1, 51, 3, 3, INK);
  for (let i = -3; i <= 3; i++) p.rect(x + i * 2, 57, 1, 3, INK);
  k.flame(x - 56, 60, 8, 24, hot, -4, 7);
  k.flame(x + 61, 54, 9, 32, hot, 4, 8);
  for (const [i, h] of [[-32, 8], [-18, 11], [-4, 9], [10, 12], [26, 9]]) k.flame(x + i, 184, 4, h, hot, 0, i);
  k.motes(24, [hot, 0xffd070], 170);
  return k.out();
}

/** The Oathglass: a king's likeness in glass, leaning on the sword he swore by. */
function oathglass(t: RGB): Drawn {
  const k = new Kit(164, 214, [2, 4]);
  const g = glass(t, { gloss: 1.4 });
  const lit = glass(mix(t, 0xffffff, 0.45), { gloss: 1.4 });
  const d2 = glass(mix(darken(t, 0.3), 0x4a5a9a, 0.35));
  const gold = GOLD();
  const x = 80;
  // cape in long panes
  for (let i = 0; i < 8; i++) {
    const f = (i - 3.5) / 3.5;
    k.shard(i % 2 ? d2 : glass(mix(darken(t, 0.15), 0x6a6ac0, 0.3)), x + f * 26, 64, -22 + (1 - Math.abs(f)) * 6, 12, x + f * 62, 206 - Math.abs(f) * 10, 0.4);
  }
  // legs
  k.both((d) => {
    k.L(g, [[x + d * 13, 124, 2, 13], [x + d * 17, 160, 6, 9.5], [x + d * 18, 192, 4, 7.5]]);
    k.shard(lit, x + d * 17, 148, 14, 9, x + d * 18, 188, 0.6);
    k.gem(lit, x + d * 17, 158, 16, 9, 10, 6, 0.7, 0.5);
    k.B(g, x + d * 21, 201, 10, 13, 7, 10);
    k.shard(lit, x + d * 14, 203, 18, 6, x + d * 36, 206, 0.6);
  });
  // tassets, cuirass
  k.B(g, x, 116, 4, 25, 16, 16);
  for (let i = 0; i < 5; i++) k.shard(i % 2 ? g : lit, x + (i - 2) * 11, 112, 18 - Math.abs(i - 2) * 4, 8, x + (i - 2) * 15, 146, 0.5);
  k.L(gold, [[x - 24, 111, 14, 3.4], [x, 116, 26, 4], [x + 24, 111, 14, 3.4]]);
  k.B(g, x, 88, 4, 31, 28, 20);
  k.P(lit, 24, [[x, 68], [x, 112], [x - 14, 106], [x - 26, 86], [x - 24, 70]], 2, 2, { slope: [0.24, 0.05] });
  k.P(g, 24, [[x, 68], [x, 112], [x + 14, 106], [x + 26, 86], [x + 24, 70]], 2, 2, { slope: [-0.24, 0.05] });
  // the sun he swore under
  for (let i = 0; i < 12; i++) k.L(gold, [[x + Math.cos(i * 0.5236) * 6, 85 + Math.sin(i * 0.5236) * 6, 33, 1.8], [x + Math.cos(i * 0.5236) * (i % 2 ? 10 : 14), 85 + Math.sin(i * 0.5236) * (i % 2 ? 10 : 14), 31, 0.7]], { straight: true });
  k.B(mat(0xffd060, 'smooth', { glow: 1, gloss: 1 }), x, 85, 33, 6, 6, 5);
  // pauldrons
  k.both((d) => {
    k.B(g, x + d * 34, 70, 8, 17, 14, 15);
    k.shard(lit, x + d * 24, 72, 20, 8, x + d * 54, 58, 0.7);
    k.shard(g, x + d * 26, 80, 18, 7, x + d * 52, 76, 0.7);
    k.shard(lit, x + d * 34, 62, 14, 5, x + d * 46, 40, 0.8);
    // arms bent in to the hilt
    k.L(g, [[x + d * 37, 78, 10, 10], [x + d * 36, 104, 20, 8.5], [x + d * 12, 116, 36, 7]]);
    k.gem(lit, x + d * 37, 104, 24, 8, 8, 6, 0.8);
    k.shard(lit, x + d * 34, 107, 32, 6, x + d * 12, 117, 0.6);
  });
  // the sword, point down
  k.shard(lit, x, 122, 34, 8, x, 210, 0.9);
  k.L(gold, [[x - 24, 124, 42, 3], [x, 121, 46, 4.4], [x + 24, 124, 42, 3]]);
  k.both((d) => k.B(gold, x + d * 25, 124, 43, 4.4, 4.4, 4));
  k.L(mat(0x3a4a8a, 'cloth'), [[x, 118, 42, 3.6], [x, 100, 42, 3.6]], { straight: true });
  k.gem(glass(0xffc050, { glow: 0.6 }), x, 97, 44, 5.4, 5.4, 6);
  k.both((d) => {
    k.B(g, x + d * 6, 110 + (d > 0 ? 4 : -2), 46, 8, 6, 7);
    for (let i = 0; i < 4; i++) k.L(lit, [[x + d * 2 - d * i * 0.6, 105 + (d > 0 ? 6 : 0) + i * 2.6, 51, 1.8], [x - d * 5, 106 + (d > 0 ? 6 : 0) + i * 2.6, 50, 1.6]]);
  });
  // head: a bearded king's face in glass, spiked crown
  k.L(g, [[x, 66, 8, 9], [x, 54, 10, 8]]);
  k.both((d) => k.L(d2, [[x + d * 13, 32, 6, 6], [x + d * 17, 48, 6, 6], [x + d * 16, 62, 10, 3]]));
  k.B(g, x, 40, 12, 15, 18, 14);
  k.P(lit, 25, [[x - 2, 34], [x + 2, 34], [x + 4, 46], [x, 48], [x - 4, 46]], 2, 3.4);
  for (let i = 0; i < 5; i++) k.shard(i % 2 ? lit : g, x + (i - 2) * 5, 50, 24 - Math.abs(i - 2) * 2, 4, x + (i - 2) * 4, 72 - Math.abs(i - 2) * 5, 0.8);
  k.both((d) => k.L(lit, [[x + d * 2, 34, 27, 2.4], [x + d * 12, 32, 22, 2]]));
  for (let i = 0; i < 7; i++) k.shard(gold, x + (i - 3) * 5.4, 27 + Math.abs(i - 3) * 0.6, 24 - Math.abs(i - 3) * 3, 3, x + (i - 3) * 7, i % 2 ? 14 : 4, 0.8);
  k.L(gold, [[x - 17, 27, 14, 3], [x, 30, 28, 3.4], [x + 17, 27, 14, 3]]);
  const p = k.render({ soften: 1, limit: 2 });
  k.eye(x - 7, 39, 3.4, 1.8, 0xffe8a0, 0.1, 1);
  k.eye(x + 7, 39, 3.4, 1.8, 0xffe8a0, -0.1, 1);
  // one crack, from the shoulder to the heart
  const CR: P2[] = [[108, 62], [100, 74], [103, 82], [92, 92], [94, 100]];
  for (let i = 0; i < 4; i++) p.line(...CR[i], ...CR[i + 1], 0xffffff), p.line(CR[i][0] + 1, CR[i][1], CR[i + 1][0] + 1, CR[i + 1][1], d2.ramp[1]);
  k.wash(x, 85, 22, 0xffc050, 0.4);
  k.motes(12, [0xffffff, mix(t, 0xffffff, 0.5)]);
  return k.out();
}

/** The Fallen Spark: a small star that came down and has not forgiven it. */
function fallenspark(t: RGB): Drawn {
  const k = new Kit(210, 210, [2, 2]);
  const core = mat(t, 'smooth', { gloss: 0.9, glow: 0.25, range: 0.95 });
  const ray = glass(mix(t, 0xffffff, 0.1), { glow: 0.35 });
  const deep = glass(mix(darken(t, 0.25), 0x6a3a9a, 0.2));
  const rock = mat(0x5a4a6a, 'stone', { size: 6 });
  const [cx, cy] = [103, 103];
  for (let i = 0; i < 16; i++) {
    const a = i * 0.3927 - 1.571;
    const L = i % 4 === 0 ? 98 : i % 2 ? 62 : 80;
    k.shard(i % 2 ? deep : ray, cx + Math.cos(a) * 34, cy + Math.sin(a) * 34, i % 2 ? -14 : -4, i % 2 ? 9 : 12, cx + Math.cos(a) * L, cy + Math.sin(a) * L, 0.7);
  }
  k.B(core, cx, cy, 6, 46, 46, 40);
  // a crust of night rock it has not shaken off
  for (const [a, r, s] of [[2.2, 38, 13], [2.75, 40, 11], [0.5, 40, 12], [1.0, 40, 9], [-2.7, 41, 9], [-0.35, 42, 8]]) k.block(rock, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 18, s, s * 0.85, a);
  // brow, cheeks, nose
  k.both((d) => {
    k.L(core, [[cx + d * 4, 98, 47, 5], [cx + d * 16, 89, 45, 6], [cx + d * 30, 88, 36, 4]]);
    k.B(core, cx + d * 22, 115, 34, 11, 9, 10);
  });
  k.L(core, [[cx, 96, 46, 3.4], [cx, 110, 49, 5]]);
  // little stones caught in orbit
  for (const [x, y, s] of [[24, 40, 8], [182, 46, 7], [188, 160, 9], [20, 158, 7], [150, 14, 5], [54, 190, 5]]) k.gem(ray, x, y, 10, s, s, 6, 0.9, x);
  const p = k.render({ soften: 1, limit: 2.4 });
  k.both((d) => k.eye(cx + d * 16, 101, 8, 5, mix(t, 0xffffff, 0.7), -d * 0.3, 2.4));
  // a mouth full of light
  const dk = darken(mix(t, 0x5a1a3a, 0.6), 0.5);
  p.poly([[cx - 22, 123], [cx - 10, 127], [cx + 10, 127], [cx + 22, 123], [cx + 12, 140], [cx, 143], [cx - 12, 140]], dk);
  for (let y = 130; y < 141; y++) for (let i = -9; i <= 9; i++) if (Math.hypot(i / 10, (y - 137) / 6) < 1) k.lit(cx + i, y, mix(t, 0xffffff, 0.35));
  for (let i = -3; i <= 3; i++) p.poly([[cx + i * 6 - 3, 125.5 - Math.abs(i) * 0.6], [cx + i * 6 + 3, 125.5 - Math.abs(i) * 0.6], [cx + i * 6, 132 - Math.abs(i)]], 0xffffff);
  for (const e of [[[70, 72], [80, 80], [76, 88]], [[134, 72], [126, 78], [130, 86]], [[96, 62], [102, 70], [98, 78]], [[84, 134], [90, 142]], [[122, 136], [114, 146]]] as P2[][]) k.ember(e, mix(t, 0xffffff, 0.55), 1);
  k.motes(34, [mix(t, 0xffffff, 0.6), t]);
  return k.out(10);
}

/** The Pale Choir: five mouths, one robe, one candle between them. */
function palechoir(t: RGB): Drawn {
  const k = new Kit(232, 200, [2, 2]);
  const robe = mat(t, 'cloth', { bump: 0.4 });
  const shade = mat(mix(darken(t, 0.25), 0x5a5a8a, 0.35), 'cloth', { bump: 0.4 });
  const face = mat(mix(0xf4f0e8, t, 0.2), 'smooth', { shade: 0.35 });
  const F: [number, number, number, number, number][] = [[42, 62, 0.86, -12, -0.2], [190, 62, 0.86, -12, 0.2], [78, 40, 0.94, -2, -0.1], [154, 40, 0.94, -2, 0.1], [116, 52, 1.12, 14, 0]];
  F.forEach(([x, y, q, z], n) => {
    const m = n < 2 ? shade : robe;
    k.gown(m, x, y + 24 * q, 192 - (n === 4 ? 0 : n < 2 ? 14 : 6), 17 * q, (n === 4 ? 44 : 34) * q, z - 6, 6, 16, (x - 116) * 0.1);
    k.B(m, x, y + 32 * q, z, 25 * q, 15 * q, 14);
    // hood
    k.L(m, [[x, y - 26 * q, z - 4, 4 * q], [x - 2, y - 10 * q, z, 20 * q], [x, y + 6 * q, z, 24 * q]]);
    k.B(VOIDISH, x, y + 3 * q, z + 14, 16.5 * q, 20 * q, 10);
    k.ring(m, x, y + 3 * q, z + 20, 18 * q, 22 * q, 4.6 * q);
    k.B(face, x, y + 5 * q, z + 19, 12.5 * q, 16.5 * q, 8);
    k.both((d) => k.L(face, [[x + d * 2, y - 2 * q, z + 28, 1.6], [x + d * 9 * q, y - 4 * q, z + 25, 1.5]]));
    k.L(face, [[x, y - 1, z + 27, 1.6], [x, y + 5 * q, z + 29, 2]]);
  });
  // hands folded round the candle
  k.both((d) => {
    k.L(robe, [[116 + d * 28, 92, 24, 12], [116 + d * 34, 118, 34, 12], [116 + d * 13, 126, 44, 9]]);
    k.L(shade, [[116 + d * 13, 120, 50, 4], [116 + d * 12, 134, 50, 6]]);
  });
  const wax = mat(0xf4e8c8, 'smooth', { gloss: 0.6 });
  k.L(wax, [[116, 142, 50, 5.4], [116, 106, 50, 5]], { straight: true });
  k.L(wax, [[112, 108, 54, 1.8], [111.5, 118, 54, 2]]), k.L(wax, [[120, 108, 54, 1.6], [120.5, 114, 54, 1.8]]);
  k.both((d) => k.hand(face, 116 + d * 7, 128, 54, 4.4, d > 0 ? 3.6 : -0.46, { len: 2.4, spread: 0.32 }));
  const p = k.render({ soften: 2, limit: 3 });
  F.forEach(([x, y, q, , a], n) => {
    const e = n === 4 ? 0x8ac8ff : 0x7aa8e0;
    k.both((d) => {
      const ex = x + d * 5.6 * q;
      const ey = y + 2 * q + d * a * 3;
      p.ellipse(ex, ey, 3.6 * q, 3 * q, 0x141026);
      k.lit(ex, ey, 0xf0f8ff), k.lit(ex - 1, ey, e), k.lit(ex + 1, ey, e), k.lit(ex, ey + 1, e);
      for (let j = 4; j < 13 * q; j++) if ((j * 7) % 5 !== 1) p.px(ex + d * 0.6, ey + j, 0x6a6a96);
    });
    const o = [4.2, 4.2, 5, 5, 6][n] * q;
    p.ellipse(x, y + 14 * q, 3.8 * q, o * 1.15, 0x1a1028);
    p.ellipse(x, y + 14 * q + o * 0.5, 2 * q, o * 0.45, 0x5a2a4a);
  });
  k.flame(116, 104, 4.6, 19, 0x8ab8ff, 0, 2);
  k.wash(116, 96, 58, 0x7aa8ff, 0.55);
  k.mist(172, 198, 0.9);
  k.motes(16, [0xbad4ff, 0xffffff], 150);
  return k.out();
}
const VOIDISH = mat(0x1a1430, 'smooth');


/** Nettle, quartermaster of the gull-marines: feathered hat, green coat, a hook for every argument. */
function nettle(t: RGB): Drawn {
  const k = new Kit(190, 196, [2, 6]);
  const coat = mat(t, 'cloth', { bump: 0.5 });
  const dark = mat(darken(t, 0.35), 'cloth', { bump: 0.5 });
  const plume = mat(0xf0ece0, 'feather', { size: 6 });
  const grey = mat(0x8a90a0, 'feather', { size: 6 });
  const beak = mat(0xf0a838, 'smooth', { gloss: 0.8 });
  const hide = mat(0x6a4028, 'skin');
  const gold = GOLD();
  const steel = mat(0xb8c4d4, 'metal', { bump: 0.4, gloss: 0.9 });
  const x = 88;
  // tail feathers, coat tails
  for (const f of [-1, 0, 1]) k.L(grey, [[x - 18, 132, -20, 9], [x - 40 + f * 5, 158 + f * 6, -20, 7], [x - 56 + f * 9, 172 + f * 8, -20, 2]]);
  k.P(dark, -8, [[x - 24, 104], [x + 24, 104], [x + 42, 164], [x + 20, 158], [x + 8, 168], [x - 10, 160], [x - 24, 170], [x - 42, 160]], 5, 5);
  // legs: breeches and boots
  k.both((d) => {
    k.L(mat(0xd8c8a0, 'cloth'), [[x + d * 14, 124, 4, 14], [x + d * 18, 148, 8, 11]]);
    k.L(hide, [[x + d * 18, 150, 10, 10], [x + d * 19, 176, 10, 8.5]]);
    k.L(hide, [[x + d * 9, 149, 20, 4], [x + d * 28, 149, 20, 4]]);
    k.B(hide, x + d * 23, 182, 14, 14, 7, 10);
  });
  // belly, coat open over a white breast
  k.B(coat, x, 102, 4, 34, 36, 26);
  k.B(plume, x, 96, 14, 21, 32, 19);
  k.both((d) => {
    k.P(coat, 20, [[x + d * 10, 66], [x + d * 32, 70], [x + d * 38, 112], [x + d * 36, 146], [x + d * 16, 142], [x + d * 13, 108]], 5, 6);
    k.L(gold, [[x + d * 11, 68, 29, 1.7], [x + d * 13, 108, 33, 1.7], [x + d * 16, 142, 30, 1.7]]);
    for (let i = 0; i < 4; i++) k.B(gold, x + d * 20, 80 + i * 12, 32, 2.6);
  });
  k.L(hide, [[x - 32, 118, 24, 5], [x, 124, 36, 5.5], [x + 32, 118, 24, 5]]);
  k.P(gold, 38, [[x - 8, 116], [x + 8, 116], [x + 8, 132], [x - 8, 132]], 3, 3);
  k.L(hide, [[x - 24, 72, 28, 3.6], [x, 96, 36, 3.6], [x + 26, 116, 30, 3.6]]);
  // lantern on the hip
  const lx = x - 34;
  k.L(gold, [[lx, 122, 34, 1.6], [lx, 128, 34, 1.6]], { straight: true });
  k.B(gold, lx, 131, 34, 7, 4, 6), k.B(gold, lx, 151, 34, 8, 4, 6);
  k.B(mat(0xffd060, 'smooth', { glow: 1 }), lx, 141, 34, 6.4, 8, 5);
  k.L(gold, [[lx - 6, 132, 38, 1.1], [lx - 6, 150, 38, 1.1]], { straight: true }), k.L(gold, [[lx + 6, 132, 38, 1.1], [lx + 6, 150, 38, 1.1]], { straight: true });
  // arms: one hook low, one cutlass-hook raised
  k.L(coat, [[x - 32, 76, 14, 13], [x - 50, 96, 18, 11], [x - 56, 114, 28, 10]]);
  k.L(gold, [[x - 65, 112, 30, 3], [x - 57, 117, 38, 3.4], [x - 48, 115, 32, 3]]);
  k.L(steel, [[x - 58, 120, 34, 4.4], [x - 62, 136, 36, 4], [x - 76, 142, 36, 3.6], [x - 82, 130, 36, 1]]);
  k.L(coat, [[x + 32, 76, 14, 13], [x + 54, 78, 20, 11], [x + 62, 60, 28, 10]]);
  k.L(gold, [[x + 53, 56, 32, 3], [x + 62, 57, 39, 3.4], [x + 72, 59, 32, 3]]);
  k.L(steel, [[x + 63, 52, 34, 4.4], [x + 66, 32, 34, 5], [x + 82, 22, 34, 5], [x + 92, 34, 34, 4], [x + 88, 44, 34, 1]]);
  k.both((d) => { for (let i = 0; i < 3; i++) k.L(gold, [[x + d * (26 + i * 6), 66 + i, 26 - i * 2, 3], [x + d * (30 + i * 6), 78 + i, 24 - i * 2, 1.4]]); k.L(gold, [[x + d * 22, 66, 28, 3], [x + d * 44, 68, 18, 3]]); });
  // gull's head with a beard of ruffled feathers
  k.B(plume, x, 62, 10, 20, 14, 16);
  k.B(plume, x, 46, 14, 21, 20, 18, 1.57);
  for (let i = 0; i < 7; i++) k.L(i % 2 ? grey : plume, [[x + (i - 3) * 5, 58, 26 - Math.abs(i - 3) * 2, 5], [x + (i - 3) * 6.4, 76 - Math.abs(i - 3) * 3, 28 - Math.abs(i - 3) * 2, 1.4]]);
  k.L(beak, [[x + 3, 47, 32, 7], [x + 15, 51, 38, 6], [x + 25, 58, 38, 3.4], [x + 25, 65, 38, 1]]);
  k.L(beak, [[x + 4, 57, 30, 4], [x + 17, 62, 33, 1.6]]);
  k.both((d) => k.L(grey, [[x + d * 3, 39, 33, 2.6], [x + d * 15, 35, 27, 3.4]]));
  // tricorn
  const felt = mat(mix(darken(t, 0.6), 0x2a2030, 0.4), 'cloth', { bump: 0.4 });
  k.B(felt, x, 22, 14, 19, 14, 15);
  k.L(felt, [[x - 38, 18, 10, 5], [x - 20, 28, 28, 7], [x, 33, 34, 6], [x + 20, 28, 28, 7], [x + 38, 18, 10, 5]]);
  k.L(gold, [[x - 40, 14, 12, 1.8], [x - 20, 23, 34, 1.8], [x, 28, 40, 1.8], [x + 20, 23, 34, 1.8], [x + 40, 14, 12, 1.8]]);
  k.L(mat(0xd04a3a, 'feather', { size: 5 }), [[x + 16, 24, 38, 4], [x + 12, 6, 34, 6], [x - 6, -2, 30, 6], [x - 26, 4, 26, 1.4]]);
  k.L(plume, [[x + 16, 24, 40, 3], [x + 20, 8, 34, 5], [x + 8, 0, 30, 1.4]]);
  k.B(gold, x + 16, 25, 42, 4);
  const p = k.render({ soften: 1, limit: 2.4 });
  eyeball(p, x - 8, 45, 5, 0xe8c040, { glow: k.glow, look: [0.5, 0.1], ry: 4 });
  eyeball(p, x + 9, 43, 4.6, 0xe8c040, { glow: k.glow, look: [0.5, 0.1], ry: 3.8 });
  p.line(x - 15, 39, x - 3, 43, INK, 2);
  p.line(x + 5, 40, x + 14, 37, INK, 2);
  p.line(x + 6, 56, x + 22, 60, 0x5a2a18);
  p.px(x + 13, 48, 0x7a4a18), p.px(x + 14, 48, 0x7a4a18);
  k.wash(lx, 141, 26, 0xffc050, 0.5);
  return k.out();
}

/** The Magpie of Cullet: a thief in a brass bell, wearing what it stole. */
function magpie(t: RGB): Drawn {
  const k = new Kit(206, 178, [2, 4]);
  const blk = mat(mix(0x2a2c3e, t, 0.3), 'feather', { size: 6, gloss: 0.4 });
  const sheen = mat(t, 'feather', { size: 7, gloss: 0.7, bump: 0.8 });
  const teal = mat(mix(t, 0x2ac0b0, 0.6), 'feather', { size: 7, gloss: 0.7, bump: 0.8 });
  const white = mat(0xeceef4, 'feather', { size: 6 });
  const brass = GOLD();
  const horn = mat(0x3a3440, 'smooth', { gloss: 0.8 });
  const GEMS: RGB[] = [0xff5a6a, 0x5ae08a, 0xffc84a, 0x5ac0ff, 0xd080ff];
  // long tail, down and left, set with glass
  [[-1, 14, 172], [0, 6, 156], [1, 8, 138], [2, 20, 122]].forEach(([f, x, y], i) => {
    k.L(i % 2 ? teal : sheen, [[78, 112, -14 + f, 9], [50, (112 + y) / 2, -14 + f, 9], [x, y, -14 + f, 5]]);
    k.gem(glass(GEMS[i], { glow: 0.35 }), x + 10, y - 3, -6, 6, 6, 7);
  });
  // raised wing behind: stained glass between dark quills
  for (let i = 0; i < 6; i++) {
    const a = -2.75 + i * 0.27;
    const L = 84 - Math.abs(i - 2.5) * 5;
    const ex = 96 + Math.cos(a) * L;
    const ey = 84 + Math.sin(a) * L;
    k.shard(glass([0x4a7aff, 0x4ac8d8, 0x6a5aff, 0x4ae0b0, 0x5a9aff, 0x8a6aff][i], { gloss: 1.3, glow: 0.12 }), 96 + Math.cos(a) * 22, 84 + Math.sin(a) * 22, -8 + i, 9.5, ex, ey, 0.4);
    k.L(blk, [[96, 84, -2 + i, 4], [96 + Math.cos(a - 0.13) * L * 0.9, 84 + Math.sin(a - 0.13) * L * 0.9, -2 + i, 1.4]], { straight: true });
  }
  // legs
  for (const [x, z] of [[92, 0], [112, 10]]) {
    k.L(blk, [[x, 124, z, 11], [x + 2, 140, z + 2, 6]]);
    k.L(horn, [[x + 2, 140, z + 3, 3.4], [x, 162, z + 4, 3]]);
    for (const q of [-12, 6, 16]) k.L(horn, [[x, 164, z + 5, 3], [x + q, 169, z + 7, 2]]), k.S(horn, x + q, 169, z + 8, 2, x + q * 1.4, 172);
  }
  k.B(brass, 112, 152, 14, 5, 3, 4);
  // body
  k.B(blk, 96, 104, 2, 32, 28, 24, 2.6, 0.35);
  k.B(white, 116, 114, 10, 22, 21, 18, 1.9);
  k.B(blk, 122, 84, 8, 22, 20, 18, 2.2);
  // folded near wing, tipped in white
  for (let i = 0; i < 5; i++) k.L(i < 2 ? white : i % 2 ? teal : sheen, [[102, 92 + i * 4, 24 - i, 11 - i], [78, 106 + i * 5, 24 - i, 8], [54 + i * 4, 118 + i * 7, 18 - i, 2]]);
  k.gem(glass(0xff5a6a, { glow: 0.4 }), 98, 100, 34, 7, 7, 8);
  // strings of loot round the neck
  k.chain(brass, [[104, 92, 26, 0], [116, 104, 30, 0], [134, 104, 28, 0], [144, 92, 22, 0]], 2.8);
  [[110, 104, 0], [122, 111, 2], [134, 109, 3]].forEach(([x, y, c]) => k.gem(glass(GEMS[c], { glow: 0.4 }), x, y, 32, 5.4, 6, 7));
  // head
  k.B(blk, 138, 62, 14, 21, 20, 18, 2.6);
  k.B(white, 146, 72, 20, 10, 8, 10);
  k.L(horn, [[154, 60, 24, 8], [172, 62, 26, 5.6], [190, 70, 25, 1.4]]);
  k.L(horn, [[154, 70, 22, 5], [170, 73, 23, 3.6], [182, 77, 22, 1]]);
  // a coin held in the beak, and the bell for a helmet
  k.B(brass, 182, 80, 28, 8, 8, 3);
  k.B(brass, 134, 38, 14, 22, 19, 19);
  k.L(brass, [[109, 50, 14, 4], [124, 47, 30, 5], [146, 46, 32, 5], [161, 46, 14, 4]]);
  k.L(brass, [[115, 38, 24, 2], [134, 34, 33, 2.4], [153, 36, 24, 2]]);
  k.ring(brass, 133, 14, 14, 7, 6, 2.6);
  const p = k.render({ soften: 1, limit: 2.4 });
  eyeball(p, 148, 58, 6, 0xffc040, { glow: k.glow, look: [0.4, 0.1] });
  p.line(141, 52, 156, 55, INK, 2);
  p.line(157, 66, 184, 72, 0x100a14);
  p.ellipse(182, 80, 4, 4, brass.ramp[2]), p.px(181, 79, brass.ramp[6]), p.px(182, 78, brass.ramp[6]);
  k.motes(10, [0xffffff], 160, 0);
  return k.out();
}

/** Gaffer's Folly: whatever the old glassblower corked, it is still in there and it is looking out. */
function gaffersfolly(t: RGB): Drawn {
  const k = new Kit(176, 200, [2, 4]);
  const g = glass(t, { gloss: 1.5 });
  const rimg = glass(mix(t, 0xffffff, 0.45), { gloss: 1.3 });
  const cork = mat(0xb07a48, 'wood', { bump: 1.2 });
  const iron = GOLD(0xa87a40);
  const x = 86;
  // stumpy blown legs and arms
  k.both((d) => {
    k.L(g, [[x + d * 34, 162, 2, 14], [x + d * 40, 184, 8, 10]]);
    k.B(rimg, x + d * 42, 189, 12, 15, 7, 10);
    k.L(g, [[x + d * 58, 108, 6, 10], [x + d * 76, 116, 14, 8], [x + d * 74, 138, 24, 7]]);
    k.hand(g, x + d * 73, 143, 26, 7, 1.57 + d * 0.2, { n: 3, len: 2.4, spread: 0.5 });
  });
  // flask
  k.B(g, x, 118, 6, 62, 58, 42);
  k.L(g, [[x, 78, 6, 25], [x, 40, 8, 17]], { straight: true });
  k.L(rimg, [[x - 20, 34, 12, 5.4], [x, 38, 26, 6], [x + 20, 34, 12, 5.4]]);
  k.L(rimg, [[x - 23, 72, 14, 4], [x, 78, 32, 4.6], [x + 23, 72, 14, 4]]);
  k.L(cork, [[x, 30, 12, 13], [x + 2, 10, 12, 14.5]], { straight: true });
  // wire over the cork, a wax seal on a cord
  k.both((d) => k.L(iron, [[x + 2, 0, 24, 1.6], [x + 2 + d * 14, 8, 24, 1.6], [x + d * 17, 36, 26, 1.8]]));
  k.L(iron, [[x - 14, 18, 24, 1.5], [x + 1, 21, 29, 1.6], [x + 17, 18, 24, 1.5]]);
  k.L(iron, [[x + 18, 76, 30, 1.6], [x + 30, 88, 38, 1.6], [x + 36, 100, 42, 1.6]]);
  k.gem(mat(0xc03a3a, 'smooth', { gloss: 0.9 }), x + 37, 107, 40, 9, 9, 10, 0.5);
  const p = k.render({ soften: 1, limit: 2.4 });
  // the dark inside, seen through the wall: a slow whirl of it with eyes
  const cy = 122;
  for (let j = -50; j <= 48; j++) for (let i = -52; i <= 52; i++) {
    const X = x + i;
    const Y = cy + j;
    const o = p.get(X, Y);
    if (o === null) continue;
    const r = Math.hypot(i / 50, j / 47);
    const w = Math.sin(Math.atan2(j, i) * 3 + r * 7) * 0.09;
    if (r + w > 0.93) continue;
    if (X > x + 24 && X < x + 50 && Y > 84 && Y < 119) { if (Math.hypot(X - x - 37, Y - 107) < 11 || (Y < 102 && Math.abs(X - x - 34 + (102 - Y) * 0.5) < 5)) continue; }
    const swirl = Math.sin(Math.atan2(j, i) * 2 + r * 9);
    const c = r + w > 0.84 ? mix(o, 0x1a2050, 0.55) : swirl > 0.75 ? 0x3a2a7a : swirl > 0.2 ? 0x241a52 : 0x160e34;
    p.px(X, Y, mix(c, o, 0.14));
  }
  const EY: [number, number, number][] = [[-17, -8, 8], [15, -10, 9], [-2, 10, 5.4], [-31, 10, 4], [31, 12, 4.4], [2, -28, 4], [-14, 27, 3.4], [18, 27, 4]];
  EY.forEach(([a, b, r], i) => (i < 2 ? eyeball(p, x + a, cy + b, r, 0xffd84a, { glow: k.glow, pupil: 'slit', look: [i ? -0.1 : 0.1, 0] }) : k.eye(x + a, cy + b, r, r * 0.8, 0xffd84a, 0, 1)));
  for (let i = 0; i < 22; i++) { const a = k.rnd() * 6.28, r = k.rnd() * 40; k.lit(x + Math.cos(a) * r, cy + Math.sin(a) * r, i % 2 ? 0xa0f0ff : 0xc0a0ff); }
  // shine back on the glass
  for (let a = 3.5; a < 4.4; a += 0.02) for (const [r, c] of [[0.8, 0xffffff], [0.76, 0xffffff], [0.72, mix(t, 0xffffff, 0.6)]] as const) p.px(x + Math.cos(a) * 60 * r, 118 + Math.sin(a) * 56 * r, c);
  for (let a = 0.4; a < 1.2; a += 0.02) p.px(x + Math.cos(a) * 54, 120 + Math.sin(a) * 50, mix(t, 0xffffff, 0.5));
  p.ellipse(x - 45, 118, 2.4, 4, 0xffffff);
  p.rect(x - 9, 46, 3, 22, 0xffffff), p.rect(x - 5, 50, 1, 14, 0xffffff);
  return k.out();
}

/** Old Bellows: a boar-shaped furnace somebody taught to walk. */
function oldbellows(t: RGB): Drawn {
  const k = new Kit(246, 192, [2, 4]);
  const iron = mat(mix(t, 0x5a4850, 0.4), 'metal', { bump: 1, gloss: 0.4 });
  const plate = mat(mix(darken(t, 0.3), 0x3a3038, 0.4), 'metal', { bump: 1, gloss: 0.4 });
  const brass = GOLD(0xc08a40);
  const horn = boneMat(0xe8d8b0);
  const hot = 0xff8a28;
  // far legs
  for (const x of [70, 164]) k.L(plate, [[x, 140, -20, 16], [x + 4, 164, -20, 11], [x + 6, 178, -18, 11]]);
  // chimney on the back
  k.L(plate, [[82, 70, -4, 16], [74, 22, -4, 13]], { straight: true });
  k.L(iron, [[60, 24, 4, 4], [74, 27, 12, 4.4], [90, 23, 4, 4]]), k.L(iron, [[64, 48, 6, 3.4], [79, 52, 14, 3.6], [94, 47, 6, 3.4]]);
  k.B(mat(0x140a0e, 'smooth'), 73.5, 14, 2, 10, 4, 1);
  // barrel of a body, in hoops
  k.L(iron, [[52, 110, 0, 42], [100, 102, 2, 50], [150, 100, 2, 46]]);
  for (const [x, r] of [[34, 34], [72, 47], [134, 49]]) {
    const pts: P4[] = [];
    for (let i = 0; i <= 10; i++) { const a = -1.5 + i * 0.3; pts.push([x + Math.cos(a) * 9, 104 + Math.sin(a) * r, 6 + Math.cos(a) * r * 0.96, 4]); }
    k.L(plate, pts);
    for (let i = 1; i < 10; i += 2) k.B(brass, pts[i][0] + 1, pts[i][1], pts[i][2] + 3, 2.4);
  }
  // bristles of iron along the spine
  for (let i = 0; i < 9; i++) k.S(plate, 98 + i * 11, 58 + Math.abs(i - 4) * 1.2, -2, 5.4, 88 + i * 11, 34 + Math.abs(i - 3) * 2.4, 0.08);
  // tail: a pull chain with a ring
  k.chain(brass, [[14, 100, 0, 0], [6, 116, 2, 0], [10, 134, 2, 0]], 3.4);
  k.ring(brass, 11, 143, 3, 7, 7, 2.4);
  // near legs
  for (const x of [54, 154]) {
    k.L(iron, [[x, 134, 24, 23], [x + 2, 158, 28, 13], [x + 3, 172, 28, 11]]);
    k.L(brass, [[x - 9, 163, 32, 2.6], [x + 3, 166, 40, 2.8], [x + 15, 163, 32, 2.6]]);
    k.P(plate, 32, [[x - 10, 170], [x + 16, 170], [x + 20, 183], [x - 13, 183]], 4, 5);
    k.s.groove([[x + 4, 172], [x + 4, 184]], 3, 1.4);
  }
  // grate in the flank
  k.B(mat(0x1a080a, 'smooth'), 104, 108, 26, 24, 21, 22);
  k.ring(plate, 104, 108, 48, 25, 22, 5);
  // neck and head
  k.L(iron, [[164, 94, 14, 38], [188, 98, 22, 29]]);
  k.L(iron, [[196, 104, 28, 21], [216, 112, 32, 15], [228, 115, 32, 13]]);
  k.B(plate, 232, 115, 32, 9, 13, 12);
  k.L(plate, [[176, 82, 48, 8], [194, 84, 50, 8], [208, 93, 46, 5]]);
  k.L(iron, [[196, 128, 26, 12], [214, 132, 30, 8]]);
  k.both((d) => k.P(plate, d < 0 ? 10 : 44, [[172 + d * 8, 76], [184 + d * 8, 72], [176 + d * 12, 46]], 4, 4));
  k.L(horn, [[206, 130, 46, 6], [218, 128, 52, 5.4], [230, 112, 54, 4.4], [232, 94, 50, 1]]);
  k.L(horn, [[196, 130, 44, 4.4], [204, 124, 48, 4], [208, 110, 48, 1]]);
  k.L(horn, [[222, 126, 20, 5], [238, 112, 18, 3.4], [240, 98, 16, 1]]);
  const p = k.render({ soften: 1, limit: 3 });
  // the fire behind the grate
  for (let j = -19; j <= 19; j++) for (let i = -22; i <= 22; i++) if (Math.hypot(i / 21.5, j / 18.5) < 1) k.lit(104 + i, 108 + j, darken(hot, 0.6));
  for (const [i, h, w, s] of [[-13, 18, 6, 1], [-4, 30, 7, 2], [6, 33, 7, 3], [14, 20, 6, 4]]) k.flame(104 + i, 124, w, h, hot, -2, s);
  for (const i of [-14, -5, 4, 13]) {
    const h = Math.floor(18 * Math.sqrt(1 - (i / 22) ** 2));
    for (let y = 108 - h; y <= 108 + h; y++) for (let q = 0; q < 3; q++) p.px(104 + i + q, y, q ? 0x2a1c22 : 0x7a5a58), k.unglow(104 + i + q, y);
  }
  k.wash(104, 108, 48, hot, 0.6);
  // face
  k.eye(202, 97, 5, 3.4, 0xffc040, 0.3);
  p.ellipse(233, 110, 2, 2.6, INK), p.ellipse(234, 120, 2, 2.6, INK);
  k.lit(233, 110, hot), k.lit(234, 120, hot);
  p.line(204, 124, 228, 126, INK);
  k.ember([[180, 112], [188, 120], [184, 130]], hot, 1), k.ember([[36, 120], [46, 128], [42, 140]], hot, 1), k.ember([[146, 118], [152, 128], [148, 138]], hot, 1);
  k.flame(73, 14, 8, 17, hot, -4, 9);
  k.motes(14, [hot, 0xffd070], 70);
  return k.out();
}

/** The glass stag: cut, not grown, with a church window for antlers. */
function glassstag(t: RGB): Drawn {
  const k = new Kit(172, 178, [2, 4]);
  const g = glass(t, { gloss: 1.4 });
  const l = glass(mix(t, 0xffffff, 0.4), { gloss: 1.4 });
  const d2 = glass(mix(darken(t, 0.3), 0x3a5a9a, 0.35));
  const PR: RGB[] = [0xff7a7a, 0xffc85a, 0x8ae07a, 0x6ac8ff, 0xb08aff];
  const leg = (x: number, y: number, z: number, m: typeof g, back: boolean) => {
    const kx = back ? x - 7 : x + 3;
    k.shard(m, x, y, z, 9, kx, 138, 0.6);
    k.shard(m, kx, 130, z + 2, 4.6, back ? x - 1 : x + 2, 168, 0.8);
    k.P(d2, z + 4, [[x - 4, 162], [x + 4, 162], [x + 8, 171], [x - 5, 171]], 2, 2);
  };
  leg(52, 106, -20, d2, true), leg(102, 108, -18, d2, false);
  // antlers
  const ant = (bx: number, by: number, s: number, z: number) => {
    const main: P4[] = [[bx, by, z, 3.4], [bx - 12 * s, by - 18, z, 3], [bx - 8 * s, by - 38, z, 2.2], [bx + 2 * s, by - 50, z, 1]];
    k.L(l, main);
    [[-10, -16, -28, -24], [-11, -24, -26, -40], [-8, -36, -18, -54], [-12, -18, 2, -28], [-5, -42, 8, -44]].forEach(([a, b, c, e], i) => k.shard(glass(PR[i], { glow: 0.3, gloss: 1.4 }), bx + a * s, by + b, z + 2, 3.6, bx + c * s, by + e, 0.8));
  };
  ant(122, 54, 1, 0), ant(134, 54, -0.9, 10);
  // haunch, barrel, shoulder: big facets
  k.B(d2, 48, 96, -4, 22, 20, 16), k.B(d2, 78, 96, -4, 32, 17, 16), k.B(d2, 104, 94, -4, 22, 22, 18);
  k.shard(l, 34, 92, 10, 14, 70, 80, 0.5), k.shard(g, 32, 104, 10, 13, 68, 106, 0.5);
  k.shard(g, 62, 86, 11, 10, 98, 78, 0.5), k.shard(l, 60, 97, 12, 9, 100, 94, 0.5), k.shard(g, 62, 107, 10, 8, 98, 110, 0.5);
  k.shard(l, 88, 82, 14, 13, 120, 86, 0.5), k.shard(g, 88, 98, 14, 13, 118, 106, 0.5);
  k.shard(l, 34, 86, 8, 5, 18, 74);
  // neck and head
  k.shard(g, 104, 98, 16, 13, 122, 48, 0.5), k.shard(l, 114, 100, 18, 9, 130, 54, 0.6), k.shard(d2, 98, 88, 8, 8, 112, 50, 0.6);
  k.shard(d2, 118, 62, 10, 5, 102, 52);
  k.shard(g, 120, 56, 24, 11, 154, 74, 0.6), k.shard(l, 118, 52, 28, 7, 148, 64, 0.6);
  leg(46, 104, 14, g, true), leg(110, 106, 16, g, false);
  const p = k.render({ soften: 0, ink: 1 });
  k.eye(131, 58, 3, 2.4, 0xffffff, 0.2, 1.4);
  p.px(149, 71, INK), p.line(140, 73, 150, 74, d2.ramp[1]);
  k.motes(12, [0xffffff, ...PR], 170, 0);
  return k.out();
}

/** A kilnling: a clay oven the size of a dog, never quite cool. */
function kilnling(t: RGB): Drawn {
  const k = new Kit(122, 126, [2, 4]);
  const clay = mat(t, 'stone', { size: 7, bump: 0.8 });
  const dark = mat(mix(darken(t, 0.4), 0x4a2a30, 0.3), 'stone', { size: 6, bump: 0.8 });
  const hot = 0xff9030;
  const x = 58;
  k.both((d) => {
    k.L(dark, [[x + d * 20, 100, 6, 10], [x + d * 24, 113, 12, 9]]);
    for (const q of [-6, 1, 8]) k.B(clay, x + d * 25 + q, 117, 20, 4.4, 4, 4);
    k.L(clay, [[x + d * 40, 72, 8, 8], [x + d * 50, 84, 16, 7], [x + d * 44, 97, 24, 8]]);
    for (const q of [-5, 0, 5]) k.B(dark, x + d * 43 + q, 103, 28, 3.6, 4.4, 4);
  });
  k.B(clay, x, 76, 4, 44, 38, 32);
  k.L(clay, [[x, 46, 4, 26], [x, 26, 6, 15]], { straight: true });
  k.L(dark, [[x - 16, 19, 10, 4.4], [x, 23, 22, 5], [x + 16, 19, 10, 4.4]]);
  k.L(dark, [[x - 29, 46, 12, 3.4], [x, 53, 34, 4], [x + 29, 46, 12, 3.4]]);
  k.B(mat(0x140a0e, 'smooth'), x, 15, 14, 11, 4, 1);
  k.both((d) => k.L(dark, [[x + d * 5, 60, 40, 3.4], [x + d * 20, 54, 35, 4]]));
  const M: P2[] = [[x - 24, 82], [x, 76], [x + 24, 82], [x + 20, 100], [x, 105], [x - 20, 100]];
  k.L(dark, [...M, M[0]].map(([a, b]): P4 => [a, b, 34, 4.4]));
  const p = k.render({ soften: 1, limit: 2.6 });
  p.poly(M.map(([a, b]): P2 => [x + (a - x) * 0.88, 91 + (b - 91) * 0.82]), 0x3a0c08);
  for (const [i, h, s] of [[-13, 12, 1], [-5, 17, 2], [4, 18, 3], [12, 13, 4]]) k.flame(x + i, 101, 5, h, hot, 0, s);
  for (const i of [-15, -5, 5, 15]) p.poly([[x + i - 4, 80 + Math.abs(i) * 0.1], [x + i + 4, 80 + Math.abs(i) * 0.1], [x + i, 88]], dark.ramp[4]);
  k.eye(x - 14, 65, 6, 4.4, 0xffd860, 0.25), k.eye(x + 14, 65, 6, 4.4, 0xffd860, -0.25);
  k.ember([[x - 38, 66], [x - 32, 76], [x - 36, 88]], hot), k.ember([[x + 38, 66], [x + 33, 76], [x + 37, 86]], hot), k.ember([[x - 4, 30], [x + 2, 38], [x - 1, 46]], hot);
  k.wash(x, 92, 34, hot, 0.6);
  k.flame(x, 16, 8, 17, hot, 3, 6);
  k.motes(10, [hot, 0xffd070], 60);
  return k.out();
}

/** A mirrorling: broken looking-glass standing up in the shape of whoever broke it. */
function mirrorling(t: RGB): Drawn {
  const k = new Kit(116, 146, [2, 4]);
  const g = glass(t, { gloss: 1.5 });
  const l = glass(mix(t, 0xffffff, 0.5), { gloss: 1.5 });
  const d2 = glass(mix(darken(t, 0.35), 0x3a3a8a, 0.4));
  const x = 56;
  k.shard(d2, x - 14, 88, -6, 8, x - 22, 138), k.shard(g, x - 10, 86, 2, 8, x - 14, 140);
  k.shard(d2, x + 14, 88, -6, 8, x + 24, 138), k.shard(g, x + 9, 86, 2, 8, x + 14, 140);
  // body: a burst of long slivers
  k.shard(d2, x - 8, 96, 0, 11, x - 34, 36), k.shard(d2, x + 8, 96, 0, 11, x + 32, 40);
  k.shard(g, x - 10, 98, 6, 12, x - 16, 40), k.shard(l, x + 10, 98, 6, 11, x + 15, 42);
  k.shard(l, x, 108, 14, 13, x - 1, 44, 0.5);
  // arms like knives
  k.both((d) => {
    k.shard(g, x + d * 18, 56, 8, 7, x + d * 46, 76), k.shard(l, x + d * 43, 68, 14, 6.4, x + d * 38, 116);
    k.shard(d2, x + d * 45, 72, 10, 4, x + d * 52, 104);
    k.shard(l, x + d * 20, 58, 14, 5, x + d * 34, 36);
  });
  // head: one tilted pane, cracked across
  k.shard(d2, x - 8, 34, 14, 5, x - 24, 8), k.shard(d2, x + 9, 34, 14, 5, x + 22, 4), k.shard(g, x + 2, 26, 12, 5, x + 4, -2);
  k.P(l, 22, [[x - 15, 20], [x + 2, 12], [x + 17, 22], [x + 12, 42], [x, 52], [x - 12, 40]], 2, 1.6, { slope: [-0.15, -0.15] });
  const p = k.render({ soften: 0 });
  const iris = toRed(t);
  k.eye(x + 1, 30, 7, 5, iris, 0, 2);
  p.rect(x, 26, 2, 9, INK);
  for (const [a, b, c, e] of [[x + 8, 28, x + 15, 24], [x - 6, 34, x - 11, 40], [x + 4, 36, x + 6, 46], [x + 6, 46, x + 2, 50], [x - 5, 26, x - 9, 19]]) p.line(a, b, c, e, d2.ramp[2]);
  for (const [a, b] of [[14, 60], [100, 52], [12, 98], [102, 124]]) p.poly([[a, b - 4], [a + 3, b], [a, b + 5], [a - 2, b]], l.ramp[5]);
  k.motes(10, [0xffffff], 140, 0);
  return k.out();
}
const toRed = (t: RGB): RGB => ((t >> 8) & 255) > ((t & 255) + 8) ? 0xffa030 : 0xff5a8a;

export const HD7: Record<string, HdArt> = {
  slagfather, mirrorqueen, glasswyrm, flint, tinder, oathglass, fallenspark, palechoir, nettle, magpie, gaffersfolly, oldbellows, glassstag, kilnling, mirrorling,
};
