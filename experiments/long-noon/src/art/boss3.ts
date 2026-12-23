/** The bosses of chapter 5, sculpted for HD-2D. All of them face right, towards the party. */
import { darken, mix, type RGB } from '../../../hd2d/core/engine/pixel';
import type { Drawn } from '../../../hd2d/src/art/mon1';
import { GOLD, INK, Kit, glass, mat } from '../../../hd2d/src/art/monkit';
import { eyeball, type P2, type P4 } from '../../../hd2d/src/art/monsculpt';

/** The Sleepless Queen: wide awake for a year, and it shows. */
export function queenbee(): Drawn {
  const k = new Kit(330, 252, [4, 6]);
  const gold = mat(0xf0b42c, 'fur', { bump: 1 });
  const dark = mat(0x4a2c20, 'fur', { bump: 0.9 });
  const ruff = mat(0xfcf0d0, 'fur', { bump: 0.9 });
  const legm = mat(0x3c2418, 'smooth', { gloss: 0.7 });
  const vein = mat(0x8ab4bc, 'smooth');
  const wing = (m: [P2, P2, P2, P2, P2], z: number) => {
    k.P(mat(0xd0ecf0, 'membrane', { gloss: 0.8, bump: 0.5 }), z, m, 10, 4);
    for (const q of [m[1], m[2], m[3]]) k.L(vein, [[m[0][0], m[0][1], z + 5, 3], [(m[0][0] + q[0]) / 2 + 4, (m[0][1] + q[1]) / 2, z + 6, 2], [q[0], q[1], z + 2, 0.8]]);
    k.L(vein, m.slice(1, 4).map(([x, y]) => [(x * 2 + m[0][0]) / 3, (y * 2 + m[0][1]) / 3, z + 5, 1.4] as P4));
  };
  wing([[178, 100], [118, 40], [92, 4], [146, 2], [204, 72]], -30); wing([[166, 112], [62, 62], [20, 26], [62, 12], [184, 84]], -16);
  // far legs
  for (const [x, d] of [[150, -16], [184, 4], [212, 26]]) k.L(legm, [[x, 164, -10, 8], [x + d, 190, -8, 7], [x + d * 1.4, 226, -6, 4]]);
  // the striped weight of her
  k.S(legm, 34, 178, 0, 12, 0, 206, 0.15);
  for (let i = 0; i < 8; i++) { const t = i / 7; k.B(i % 2 ? gold : dark, 40 + t * 104, 164 - Math.sin(t * 1.9) * 22, 2, 18 + Math.sin(t * 2.4) * 5, 28 + Math.sin(t * 2.5 + 0.25) * 32, 26 + Math.sin(t * 2.5) * 22, 1.8); }
  // near legs, with baskets of pollen
  for (const [x, d] of [[144, -26], [186, -4], [216, 22]]) { k.L(legm, [[x, 168, 30, 10], [x + d, 194, 36, 8.4], [x + d * 1.3, 232, 36, 4.6], [x + d * 1.3 + 12, 238, 38, 3]]); if (d < 10) k.B(mat(0xf8c848, 'moss'), x + d * 1.05, 204, 44, 13, 15, 10); }
  // thorax in a robe of fluff
  k.B(dark, 184, 126, 10, 50, 48, 42); k.B(gold, 176, 112, 20, 40, 34, 34, 2.4);
  k.L(ruff, [[196, 80, 34, 14], [214, 104, 46, 17], [216, 136, 46, 17], [200, 160, 38, 13]]);
  // head
  k.B(dark, 254, 126, 26, 45, 44, 36);
  k.B(mat(0x6a4430, 'fur', { bump: 0.8 }), 258, 146, 40, 36, 24, 26);
  for (const [x, y, X, Y, tx, ty] of [[236, 88, 226, 56, 230, 28], [274, 88, 294, 60, 314, 44]]) { k.L(legm, [[x, y, 40, 4.4], [X, Y, 44, 3.4], [tx, ty, 44, 2.6]]); k.B(GOLD(0xffd040), tx, ty, 46, 7); }
  k.S(legm, 240, 172, 56, 7, 254, 188, -0.3); k.S(legm, 278, 172, 56, 7, 266, 188, 0.3);
  // a crown of wax, running a little
  const wax = mat(0xffd24c, 'smooth', { gloss: 1 });
  k.L(wax, [[222, 92, 44, 8], [254, 82, 62, 9], [288, 92, 44, 8]]);
  for (const [x, h] of [[226, 34], [240, 46], [255, 58], [271, 46], [286, 34]]) { k.S(wax, x, 86, 50, 9, x, 86 - h); k.B(glass(x === 255 ? 0xe04838 : 0xffa030), x, 84 - h, 52, 4.6); }
  for (const [x, l] of [[232, 18], [262, 12], [282, 22]]) k.L(wax, [[x, 92, 62, 3], [x, 92 + l, 62, 4]]);
  const p = k.render({ soften: 1, rim: 0xffe8a0 });
  // eyes that have been open for a year
  for (const [x, r] of [[238, 17], [276, 16]]) {
    p.ellipse(x, 126, r + 3, r + 4, 0x6a3850); p.ellipse(x, 126, r, r + 1, 0xfff6ea);
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + x; for (let q = r * 0.55; q < r; q++) p.px(Math.round(x + Math.cos(a + q * 0.03) * q), Math.round(126 + Math.sin(a + q * 0.03) * q), 0xe06858); }
    p.ellipse(x + 3, 128, 6, 7, 0xb02828); p.ellipse(x + 3, 128, 2.6, 3.4, INK); p.rect(x, 122, 3, 3, 0xffffff);
    for (const d of [0, 4]) for (let i = -r; i <= r; i++) p.px(x + i, 126 + r + 4 + d - Math.round((i * i) / r / 3), 0x94587c);
  }
  p.line(221, 104, 248, 112, 0x2a1610, 5); p.line(266, 112, 294, 106, 0x2a1610, 5);
  p.poly([[246, 162], [258, 158], [272, 162], [266, 169], [252, 169]], 0x1a0a0c);
  k.motes(24, [0xffe080, 0xffd040], 240);
  return k.out();
}

/** The Magpie: everything that has gone missing since spring. */
export function magpie(): Drawn {
  const k = new Kit(282, 278, [4, 4]);
  const black = mat(0x2a2f48, 'feather', { size: 6, bump: 0.8, gloss: 0.8 });
  const blue = mat(0x2f7aa8, 'feather', { size: 6, bump: 0.8, gloss: 1 });
  const white = mat(0xf4f2ec, 'feather', { size: 6, bump: 0.7 });
  const legm = mat(0x5a5048, 'scale', { size: 4 });
  const gold = GOLD(0xf0bc40);
  // a long oily tail
  for (const [x, y, m, z] of [[4, 252, black, -20], [22, 266, blue, -16], [44, 268, black, -12], [66, 262, blue, -8]] as const) k.L(m, [[104, 178, z, 12], [(104 + x) / 2, (178 + y) / 2, z + 3, 12], [x, y, z, 8]], { flat: 0.5 });
  // legs, planted
  for (const [x, z] of [[134, -4], [166, 14]]) { k.L(white, [[x, 196, z, 15], [x + 2, 218, z + 2, 8]]); k.L(legm, [[x + 2, 216, z + 4, 5], [x + 2, 250, z + 6, 4.6]], { straight: true }); for (const [dx, dy] of [[24, 3], [17, 9], [-16, 5]]) k.L(legm, [[x + 2, 250, z + 8, 4.6], [x + 2 + dx * 0.6, 252 + dy * 0.5, z + 11, 3.8], [x + 2 + dx, 256 + dy * 0.6, z + 9, 1.6]]); }
  // body: white belly, black bib, a wing folded over what's under it
  k.B(white, 146, 158, 2, 60, 64, 46, 1.6); k.B(black, 146, 108, 12, 52, 38, 40, 1.4); k.B(black, 112, 140, 0, 42, 48, 38, 1.8);
  k.P(black, 34, [[98, 100], [132, 112], [140, 158], [116, 204], [74, 232], [62, 214], [76, 150]], 12, 12, { dir: 2 });
  for (let i = 0; i < 6; i++) k.L(i % 2 ? blue : i === 4 ? white : black, [[112 + i * 4, 136 + i * 6, 48, 7], [96 + i * 3, 178 + i * 5, 52, 8], [66 + i * 7, 224 + i * 2, 46, 3]], { flat: 0.6 });
  k.B(white, 102, 120, 44, 22, 17, 12, 2);
  // head, cocked
  k.L(black, [[150, 96, 20, 36], [172, 66, 26, 36]]); k.B(black, 176, 58, 26, 41, 38, 36, 0.4); k.L(black, [[148, 30, 24, 8], [134, 16, 22, 5], [120, 12, 18, 1]]); k.L(black, [[156, 24, 26, 8], [146, 6, 24, 5], [136, -2, 20, 1]]);
  k.P(mat(0x50525e, 'smooth', { gloss: 1.1 }), 38, [[206, 42], [236, 48], [270, 68], [240, 68], [206, 66]], 8, 11); k.P(mat(0x34363e, 'smooth', { gloss: 0.9 }), 34, [[206, 66], [240, 70], [256, 74], [228, 82], [204, 80]], 6, 8);
  // a ring in the beak, with a stone in it
  k.ring(gold, 244, 90, 46, 15, 15, 3.6); k.gem(glass(0x58d0e8), 244, 109, 48, 9, 8, 7);
  // round its neck: beads, a locket
  for (let i = 0; i < 15; i++) { const t = i / 14; k.B(i % 2 ? glass(0xd84848) : glass(0xf0d068), 112 + t * 88, 110 + Math.sin(t * Math.PI) * 38, 48 + Math.sin(t * Math.PI) * 10, 6); }
  k.gem(glass(0x60d890), 156, 162, 58, 12, 13, 8); k.ring(gold, 156, 162, 58, 14, 15, 2.8);
  // a watch, a spoon, a key, buttons
  k.ring(gold, 176, 190, 52, 17, 17, 4); k.P(mat(0xfff8e8, 'smooth'), 50, Array.from({ length: 18 }, (_, i) => [176 + Math.cos(i * 0.349) * 14, 190 + Math.sin(i * 0.349) * 14] as P2), 3, 2); k.chain(gold, [[176, 172, 52, 0], [182, 152, 52, 0], [192, 130, 48, 0]], 3);
  const silver = mat(0xd0d8e0, 'metal', { bump: 0.4, gloss: 1.1 });
  k.L(silver, [[106, 206, 60, 2.6], [78, 236, 62, 2.6]], { straight: true }); k.B(silver, 72, 243, 63, 11, 8, 4, 0, -0.8);
  k.ring(gold, 124, 214, 60, 7, 7, 2.6); k.L(gold, [[128, 220, 60, 2.6], [142, 240, 60, 2.6]], { straight: true }); k.L(gold, [[140, 238, 60, 2.4], [148, 233, 60, 2.2]], { straight: true });
  for (const [x, y, c] of [[200, 252, 0xd84848], [210, 258, 0xf0f0e0], [218, 252, 0x58a0e0], [104, 258, 0xf0c040]]) k.B(glass(c), x, y, 20, 6, 4.6, 4);
  const p = k.render({ soften: 1, rim: 0x90d8ff });
  eyeball(p, 186, 52, 13, 0xf0c838, { glow: k.glow, look: [0.35, 0.1] });
  p.line(170, 36, 200, 42, 0x0c0e18, 5);
  p.line(208, 66, 246, 68, 0x14141c, 2);
  p.line(176, 190, 176, 181, INK, 2); p.line(176, 190, 183, 194, INK, 2);
  for (const [x, y] of [[238, 78], [150, 154], [186, 178], [68, 240], [196, 128], [120, 208]]) for (let i = -5; i <= 5; i++) { k.lit(x + i, y, 0xffffff); k.lit(x, y + i, 0xffffff); }
  return k.out();
}

/** The Lantern Fly: the lamp came with the job. */
export function lanternfly(): Drawn {
  const k = new Kit(332, 256, [4, 6]);
  const tan = mat(0xd0ac7c, 'membrane', { bump: 0.7 });
  const spot = mat(0x3e2820, 'membrane', { bump: 0.5 });
  const red = mat(0xd84434, 'membrane', { bump: 0.7 });
  const body = mat(0x8a5c38, 'scale', { size: 5, gloss: 0.4 });
  const gold = GOLD(0xe0b048);
  const legm = mat(0x3a2418, 'smooth', { gloss: 0.6 });
  const cx = 162;
  k.both((s) => {
    const X = (x: number) => cx + s * x;
    const Q = (pts: P2[]) => pts.map(([x, y]) => [X(x), y] as P2);
    // hind wing in red and black, fore wing like old paper
    k.P(red, -14, Q([[12, 112], [100, 112], [128, 146], [112, 184], [78, 200], [28, 160]]), 12, 5);
    k.P(spot, -7, Q([[104, 124], [124, 148], [108, 180], [80, 194], [92, 160]]), 5, 3);
    for (const [x, y, r] of [[52, 130, 8], [72, 152, 9], [48, 158, 6], [84, 124, 6]]) k.B(spot, X(x), y, -7, r, r * 0.85, 3);
    k.P(tan, -4, Q([[8, 88], [44, 38], [92, 4], [146, 10], [156, 44], [142, 84], [104, 118], [58, 126], [12, 118]]), 14, 6);
    for (const [a, b] of [[92, 8], [144, 20], [150, 60], [118, 106], [66, 122]]) k.L(body, [[X(10), 98, 8, 4], [X(10 + (a - 10) * 0.55), 98 + (b - 98) * 0.5, 9, 2.4], [X(a), b, 3, 1]]);
    for (const [x, y, r] of [[72, 46, 9], [106, 30, 10], [94, 64, 10], [128, 50, 9], [58, 84, 8], [118, 84, 8], [84, 98, 7]]) k.B(spot, X(x), y, 4, r, r * 0.82, 3);
    for (let i = 0; i < 6; i++) k.B(spot, X(150 - i * 5.5), 58 + i * 9, 4, 3.4, 3, 2);
    // legs, fine as wire
    for (const [y, l, d] of [[96, 40, 26], [112, 48, 40], [130, 40, 52]]) k.L(legm, [[X(16), y, 18, 4], [X(l), y + d * 0.35, 28, 3], [X(l + 10), y + d, 28, 1.4]]);
  });
  // body in bands
  for (let i = 0; i < 7; i++) k.B(i % 2 ? body : gold, cx, 100 + i * 12, 14 - i, 25 - i * 1.4, 10, 20);
  k.B(body, cx, 88, 18, 32, 22, 24);
  // the lamp under its tail: a cage, a collar, a flame's worth of glass
  k.L(gold, [[cx - 24, 180, 16, 6], [cx, 184, 24, 7], [cx + 24, 180, 16, 6]]); k.L(gold, [[cx, 172, 20, 14], [cx, 180, 20, 18]]);
  k.B(glass(0xffe08c, { gloss: 1.2 }), cx, 210, 12, 34, 30, 26);
  for (const a of [-1, -0.34, 0.34, 1]) k.L(gold, [[cx + a * 20, 184, 26, 2.4], [cx + a * 38, 210, 34 - Math.abs(a) * 14, 2.4], [cx + a * 18, 238, 24, 2.4]]);
  k.B(gold, cx, 240, 14, 20, 6, 14); k.S(gold, cx, 242, 16, 5, cx, 251);
  // head, with the horn that gives it away
  k.L(mat(0xb87848, 'scale', { size: 5, gloss: 0.4 }), [[cx, 48, 30, 17], [cx + 3, 22, 34, 11], [cx + 10, 4, 36, 6], [cx + 20, 0, 36, 3]]);
  k.B(body, cx, 62, 28, 32, 27, 25); k.S(legm, cx, 80, 46, 7, cx + 2, 104);
  k.both((s) => { k.B(glass(0xb82c2c), cx + s * 21, 58, 40, 14, 15, 12); k.L(legm, [[cx + s * 14, 42, 40, 2.2], [cx + s * 36, 24, 40, 1.8], [cx + s * 44, 6, 38, 0.8]]); });
  const p = k.render({ soften: 1, rim: 0xffe0a0 });
  for (let j = -26; j <= 26; j++) for (let i = -30; i <= 30; i++) { const d = Math.hypot(i / 30, j / 26); if (d < 1 && k.on(cx + i, 210 + j)) { const o = p.get(cx + i, 210 + j)!; const c = d < 0.36 ? 0xffffff : d < 0.62 ? 0xfff4c4 : 0xffdc80; if (d < 0.62 || (i + j) & 1) k.lit(cx + i, 210 + j, mix(c, o, d < 0.62 ? 0.08 : 0.3)); } }
  for (const s of [-1, 1]) { k.eye(cx + s * 21, 58, 5, 6, 0xffd080, 0, 0); p.rect(cx + s * 21 - 6, 49, 4, 3, 0xffffff); }
  k.wash(cx, 210, 90, 0xffd070, 0.8); k.motes(26, [0xffe8a0, 0xffc860], 250);
  return k.out();
}

/** The Everbloom: a flower that never got to shut. */
export function everbloom(): Drawn {
  const k = new Kit(362, 330, [4, 6]);
  const stem = mat(0x5e8430, 'skin', { bump: 0.9 });
  const thorn = mat(0xe8d8a8, 'bone');
  const leaf = mat(0x6c9c38, 'feather', { size: 8, bump: 0.5 });
  const cx = 178;
  const cy = 136;
  // stems like ropes, wound about each other
  for (const [x, X, z] of [[-34, -96, -6], [34, 98, -6], [-14, -44, 6], [18, 48, 8], [2, 6, 14]]) {
    const at = (t: number): P4 => [cx + x + (X - x) * t + Math.sin(t * 9 + x) * 12, 204 + t * 106, z + Math.cos(t * 9 + x) * 8, 13 - t * 4];
    k.L(stem, Array.from({ length: 14 }, (_, i) => at(i / 13)));
    for (let i = 2; i < 13; i += 3) { const [a, b, c, r] = at(i / 13); const d = i % 2 ? 1 : -1; k.S(thorn, a + d * r * 0.7, b, c + 6, 4.4, a + d * (r + 15), b - 9); }
  }
  k.both((d) => { k.P(leaf, 4, [[cx + d * 40, 250], [cx + d * 92, 216], [cx + d * 160, 226], [cx + d * 172, 260], [cx + d * 120, 284], [cx + d * 62, 278]], 16, 9, { dir: d > 0 ? 0.3 : 2.8 }); k.L(stem, [[cx + d * 40, 254, 16, 4], [cx + d * 104, 250, 20, 3], [cx + d * 166, 248, 10, 1]]); });
  // petals in three rounds: each a cupped plate with a rib
  const ring = (n: number, R: number, w: number, c: RGB, z: number, o: number, tilt: number) => {
    const m = [mat(c, 'feather', { size: 11, bump: 0.35 }), mat(darken(c, 0.12), 'feather', { size: 11, bump: 0.35 })];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + o;
      const at = (d: number, q: number): P2 => [cx + Math.cos(a + d) * R * q * 1.1, cy + Math.sin(a + d) * R * q * 0.92];
      k.P(m[i & 1], z + (i & 1) * 4, [at(-w * 0.6, 0.3), at(-w, 0.62), at(-w * 0.8, 0.88), at(-w * 0.25, 1.02), at(w * 0.25, 1), at(w * 0.8, 0.9), at(w, 0.62), at(w * 0.6, 0.3)], 12, 8, { slope: [Math.cos(a) * tilt, Math.sin(a) * tilt], dir: a });
      const [x0, y0] = at(0, 0.34); const [x1, y1] = at(0, 0.92);
      k.L(m[1], [[x0, y0, z + 13, 3.4], [x1, y1, z + 11, 1.2]]);
    }
  };
  ring(12, 146, 0.3, 0xdc4a34, -6, 0, 0.12); ring(12, 116, 0.31, 0xf07a3c, 8, 0.26, 0.02); ring(10, 86, 0.36, 0xfcac58, 22, 0.1, -0.1);
  // the heart of it, packed with seed
  k.B(mat(0x7c4620, 'moss', { bump: 1 }), cx, cy, 22, 58, 52, 34);
  for (let i = 0; i < 90; i++) { const a = i * 2.39996; const r = 15 + Math.sqrt(i) * 4; if (r < 53 && i > 8) k.B(i % 3 ? GOLD(0xf0c040) : GOLD(0xfff0a8), cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9, 24 + Math.sqrt(Math.max(0, 1 - (r / 58) ** 2)) * 34, 3.4); }
  const lid = mat(0x8c5226, 'moss', { bump: 0.8 });
  k.both((s) => { k.B(lid, cx + s * 23, cy - 10, 50, 19, 18, 13); k.L(lid, [[cx + s * 6, cy - 22, 62, 4], [cx + s * 24, cy - 34, 64, 6], [cx + s * 44, cy - 24, 56, 3]]); });
  k.L(lid, [[cx - 34, cy + 22, 54, 6], [cx, cy + 14, 64, 6], [cx + 34, cy + 22, 54, 6]]); k.L(lid, [[cx - 32, cy + 30, 54, 6], [cx, cy + 46, 60, 7], [cx + 32, cy + 30, 54, 6]]);
  const p = k.render({ soften: 1, rim: 0xffe0a0 });
  for (const s of [-1, 1]) { eyeball(p, cx + s * 23, cy - 9, 14, 0xb82020, { glow: k.glow, look: [0.3, 0.1] }); for (let i = -14; i <= 14; i++) for (const d of [0, 5]) p.px(cx + s * 23 + i, cy + 9 + d - Math.round((i * i) / 26), 0x5a2c14); }
  p.poly([[cx - 34, cy + 25], [cx, cy + 19], [cx + 34, cy + 25], [cx + 20, cy + 38], [cx, cy + 41], [cx - 20, cy + 38]], 0x2a0c08);
  for (let i = 0; i < 8; i++) { const x = cx - 28 + i * 7.4; const y = cy + 24 - Math.round(4 - Math.abs(i - 3.5)); p.poly([[x, y], [x + 6, y], [x + 3, y + 8]], 0xf8f0d4); if (i > 0 && i < 7) p.poly([[x + 2, cy + 38], [x + 7, cy + 38], [x + 4, cy + 31]], 0xdccfac); }
  // edges catch the sun
  k.wash(cx, cy, 150, 0xffc070, 0.16);
  k.motes(50, [0xffe890, 0xfff8d0], 270, 0.5);
  return k.out();
}
