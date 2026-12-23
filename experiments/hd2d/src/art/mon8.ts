/** Chapter 8's monsters, sculpted: the household of Vesperholt and what has moved in with it. */
import { darken, mix, type RGB } from '../../core/engine/pixel';
import { batWing, boneMat, type Drawn, type HdArt } from './mon1';
import { GOLD, INK, Kit, glass, mat } from './monkit';
import { eyeball, type Mat, type P2, type P4 } from './monsculpt';

const VOIDISH = mat(0x161024, 'smooth');
const GHOST = 0x7ac0ff;

/** Mistress Wray: housekeeper of an empty house. Every key, every candle, every hour. */
function wray(t: RGB): Drawn {
  const k = new Kit(186, 212, [2, 4]);
  const dress = mat(t, 'cloth', { bump: 0.4 });
  const linen = mat(0xe4e2ee, 'cloth', { bump: 0.4 });
  const skin = mat(0xb8c0d8, 'smooth', { shade: 0.45 });
  const hair = mat(0x8a8ca4, 'fur', { bump: 0.8 });
  const silver = mat(0xb0b4c8, 'metal', { bump: 0.4, gloss: 0.9 });
  const x = 80;
  k.gown(dress, x, 104, 208, 15, 56, 0, 9, 10);
  // apron with a scalloped hem
  k.P(linen, 22, [[x - 13, 106], [x + 13, 106], [x + 26, 176], [x + 13, 182], [x, 178], [x - 13, 182], [x - 26, 176]], 4, 4);
  for (let i = 0; i < 6; i++) k.B(linen, x - 24 + i * 9.6, 178 + (i % 2) * 2, 26, 6, 5, 4);
  for (const f of [-0.5, 0.05, 0.55]) k.L(linen, [[x + f * 14, 112, 27, 2], [x + f * 34, 172, 28, 3]]);
  k.L(linen, [[x - 17, 104, 14, 4], [x, 108, 26, 4.4], [x + 17, 104, 14, 4]]);
  // bodice with jet buttons, white collar, brooch
  k.B(dress, x, 86, 4, 21, 24, 15);
  for (let i = 0; i < 4; i++) k.B(silver, x, 78 + i * 7, 20, 2.2);
  k.both((d) => {
    k.P(linen, 20, [[x + d, 66], [x + d * 15, 66], [x + d * 12, 78], [x + d * 3, 72]], 2, 2);
    k.B(dress, x + d * 23, 74, 6, 12, 11, 11);
  });
  k.gem(glass(0x7a5aff, { glow: 0.3 }), x, 70, 26, 4, 4.6, 8);
  // left hand out with a ring of keys
  k.L(dress, [[x - 25, 76, 8, 10], [x - 40, 100, 14, 8], [x - 48, 116, 24, 7]]);
  k.L(linen, [[x - 54, 116, 26, 3.4], [x - 47, 121, 31, 3.6], [x - 41, 118, 28, 3.4]]);
  k.hand(skin, x - 52, 127, 28, 5, 1.8, { len: 2.8, spread: 0.24 });
  k.ring(silver, x - 54, 143, 32, 10, 10, 1.8);
  for (const [a, l] of [[2.2, 20], [1.75, 25], [1.3, 21], [0.85, 17]]) {
    const [a0, b0] = [x - 54 + Math.cos(a) * 10, 143 + Math.sin(a) * 10];
    const [a1, b1] = [a0 + Math.cos(a) * l * 0.5 + 0.5, b0 + l];
    k.ring(silver, a0, b0 + 3, 34, 3, 3, 1.4);
    k.L(silver, [[a0, b0 + 5, 35, 1.6], [a1, b1, 35, 1.6]], { straight: true });
    k.L(silver, [[a1, b1, 35, 1.7], [a1 + 5, b1 - 1, 35, 1.7]], { straight: true }), k.L(silver, [[a1 - 0.5, b1 - 4, 35, 1.4], [a1 + 3.6, b1 - 5, 35, 1.4]], { straight: true });
  }
  // candelabra raised in the right
  k.L(dress, [[x + 25, 76, 8, 10], [x + 44, 88, 16, 8], [x + 56, 74, 26, 7]]);
  k.L(linen, [[x + 50, 70, 28, 3.4], [x + 57, 73, 32, 3.6], [x + 63, 77, 28, 3.4]]);
  const cx = x + 62;
  k.L(silver, [[cx, 92, 30, 4.4], [cx, 40, 30, 3]], { straight: true });
  k.B(silver, cx, 94, 32, 7, 3.4, 6), k.B(silver, cx, 54, 32, 5, 5, 5);
  k.both((d) => k.L(silver, [[cx, 56, 32, 2.6], [cx + d * 14, 58, 32, 2.4], [cx + d * 23, 48, 32, 2.4], [cx + d * 23, 42, 32, 2.6]]));
  const wax = mat(0xe8e4f0, 'smooth', { gloss: 0.6 });
  for (const [a, b] of [[-23, 40], [0, 36], [23, 40]]) k.B(silver, cx + a, b + 2, 34, 6.4, 2.6, 5), k.L(wax, [[cx + a, b, 34, 3.4], [cx + a, b - 14, 34, 3.2]], { straight: true });
  k.hand(skin, x + 60, 68, 36, 5, -0.4, { len: 1.9, spread: 0.4 });
  // neck, long severe face, bun and cap
  k.L(skin, [[x, 72, 8, 5], [x, 58, 10, 5]]);
  k.B(hair, x, 34, 2, 19, 19, 14), k.B(hair, x, 14, 0, 10, 9, 9);
  k.B(skin, x, 42, 12, 13.5, 18, 13);
  k.L(skin, [[x, 38, 26, 1.8], [x + 0.5, 47, 29, 2.8]]);
  k.both((d) => {
    k.B(skin, x + d * 8, 48, 19, 3.6, 4, 4);
    k.L(hair, [[x, 25, 22, 4], [x + d * 12, 30, 17, 5], [x + d * 16, 44, 8, 4]]);
  });
  k.L(linen, [[x - 16, 22, 10, 4], [x, 16, 20, 5], [x + 16, 22, 10, 4]]);
  for (let i = 0; i < 5; i++) k.B(linen, x + (i - 2) * 6.6, 14 + Math.abs(i - 2) * 1.6, 20 - Math.abs(i - 2) * 2, 4.4, 4.4, 4);
  const p = k.render({ soften: 1, limit: 2.4 });
  k.both((d) => {
    p.line(x + d * 3, 37, x + d * 11, 34, hair.ramp[1], 2);
    k.eye(x + d * 6, 41, 3.4, 2.2, 0x9ad8ff, 0, 1.4);
  });
  p.line(x - 4, 53, x + 4, 53, 0x4a2a4a), p.px(x - 5, 54, 0x4a2a4a), p.px(x + 5, 54, 0x4a2a4a), p.line(x - 2, 55, x + 2, 55, skin.ramp[1]);
  for (const [a, b, s] of [[-23, 26, 1], [0, 22, 2], [23, 26, 3]]) k.flame(cx + a, b, 4.4, 17, GHOST, 0, s);
  k.wash(cx, 26, 60, GHOST, 0.7);
  k.mist(180, 210, 0.95);
  k.motes(16, [GHOST, 0xd0ecff], 160);
  return k.out();
}

/** a carved and gilded frame with someone leaning out of it */
function framed(k: Kit, x: number, y: number, w: number, h: number, oval: boolean) {
  const gold = GOLD(0xc8923a);
  const canvas = mat(0x2a2430, 'cloth', { bump: 0.5 });
  if (oval) {
    k.B(canvas, x, y, -30, w, h, 4);
    k.ring(gold, x, y, -22, w, h, 8), k.ring(gold, x, y, -13, w - 1, h - 1, 3), k.ring(gold, x, y, -18, w - 8, h - 8, 2);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283; k.B(gold, x + Math.cos(a) * (w + 5), y + Math.sin(a) * (h + 5), -18, 5, 5, 4); }
  } else {
    k.P(canvas, -34, [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]], 2, 1);
    for (const [r, z, o] of [[8, -22, 0], [3, -13, 1], [2, -18, -8]]) k.L(gold, [[x - w - o, y - h - o, z, r], [x + w + o, y - h - o, z, r], [x + w + o, y + h + o, z, r], [x - w - o, y + h + o, z, r], [x - w - o, y - h - o, z, r]], { straight: true });
    for (let i = 1; i < 9; i++) k.both((d) => k.B(gold, x + d * (w + 5), y - h + (i * h) / 4.5, -18, 4.4, 5, 4));
    k.both((d) => { for (const s of [-1, 1]) { k.B(gold, x + d * w, y + s * h, -14, 11, 11, 8); k.ring(gold, x + d * w, y + s * h, -6, 6, 6, 2); } });
  }
  // crest
  k.B(gold, x, y - h - 3, -12, 11, 8, 8);
  k.both((d) => { k.L(gold, [[x + d * 6, y - h - 4, -10, 4], [x + d * 20, y - h - 9, -12, 4], [x + d * 26, y - h - 2, -12, 2]]); });
  k.shard(gold, x, y - h - 2, -4, 5, x, y - h - 18);
}
/** paint that has begun to run */
function drips(k: Kit, pts: [number, number, number, RGB][]) {
  for (const [x, y, n, c] of pts) for (let j = 0; j < n; j++) if (k.on(x, y + j - 1) || j < n) k.p.px(x, y + j, j > n - 3 ? mix(c, 0xffffff, 0.25) : c), k.p.px(x + 1, y + j, darken(c, 0.3));
}

/** The Painted Lord: half out of his frame, and offering his hand. */
function paintedlord(t: RGB): Drawn {
  const k = new Kit(170, 200, [3, 4]);
  framed(k, 74, 96, 52, 76, false);
  const coat = mat(t, 'cloth', { bump: 0.4 });
  const vest = mat(0xc8a860, 'cloth', { bump: 0.7 });
  const lace = mat(0xf0ece0, 'cloth', { bump: 0.6 });
  const skin = mat(0xe8c8a8, 'smooth', { shade: 0.45 });
  const gold = GOLD();
  const hose = mat(0xe0d8c8, 'cloth', { bump: 0.3 });
  const shoe = mat(0x2a2028, 'smooth', { gloss: 0.9 });
  const x = 78;
  // one leg stepping over the frame
  k.L(coat, [[x - 10, 126, -4, 12], [x - 13, 156, -10, 9]]);
  k.L(coat, [[x + 8, 128, 6, 13], [x + 20, 146, 20, 11]]);
  k.L(hose, [[x + 20, 148, 20, 9], [x + 24, 180, 22, 6.4]]);
  k.L(gold, [[x + 11, 152, 26, 2.4], [x + 20, 155, 31, 2.6], [x + 29, 151, 26, 2.4]]);
  k.L(shoe, [[x + 23, 187, 24, 8], [x + 36, 190, 26, 6.4], [x + 44, 190, 26, 4]]);
  k.B(gold, x + 33, 185, 32, 4, 3.4, 3);
  // coat skirts
  k.P(coat, 2, [[x - 22, 104], [x + 22, 104], [x + 40, 148], [x + 24, 146], [x + 6, 126], [x - 14, 150], [x - 34, 150]], 5, 6);
  k.B(coat, x, 90, 4, 26, 32, 18);
  k.P(vest, 18, [[x - 11, 64], [x + 11, 64], [x + 13, 108], [x, 120], [x - 13, 108]], 4, 4);
  for (let i = 0; i < 5; i++) k.B(gold, x, 82 + i * 7.4, 25, 2.2);
  k.both((d) => {
    k.P(coat, 20, [[x + d * 7, 62], [x + d * 22, 62], [x + d * 20, 88], [x + d * 13, 112]], 3, 4);
    k.L(gold, [[x + d * 8, 64, 26, 1.5], [x + d * 13, 88, 27, 1.5], [x + d * 13, 114, 25, 1.5]]);
    k.B(coat, x + d * 26, 70, 6, 11, 12, 11);
  });
  // far arm behind his back, near arm offered
  k.L(coat, [[x - 27, 74, 6, 10], [x - 38, 98, 6, 9], [x - 26, 116, -2, 8]]);
  k.L(coat, [[x + 28, 74, 10, 10], [x + 42, 94, 22, 9], [x + 58, 92, 36, 8.4]]);
  k.L(gold, [[x + 58, 84, 40, 2.4], [x + 61, 92, 44, 2.6], [x + 60, 100, 40, 2.4]]);
  k.B(lace, x + 66, 92, 38, 7, 9, 6);
  k.hand(skin, x + 73, 92, 40, 5, 0.1, { len: 2.9, spread: 0.24, thumb: -1.1 });
  // rose, cravat
  for (let i = 0; i < 3; i++) k.L(lace, [[x - 5, 62 + i * 6, 26 + i, 4], [x, 65 + i * 6, 28 + i, 4.4], [x + 5, 62 + i * 6, 26 + i, 4]]);
  k.B(mat(0xd03048, 'smooth'), x + 17, 78, 27, 6, 6, 5), k.ring(mat(0xf05868, 'smooth'), x + 17, 78, 31, 3.4, 3.2, 1.6);
  k.S(mat(0x4a7a3a, 'smooth'), x + 13, 83, 28, 2.6, x + 6, 88);
  // head: powdered hair, long nose, smile
  k.L(skin, [[x, 64, 10, 6], [x + 1, 54, 12, 6]]);
  const wig = mat(0xd8d4e0, 'fur', { bump: 0.8 });
  k.B(wig, x - 2, 32, 4, 19, 17, 14);
  k.L(wig, [[x - 14, 50, -2, 6], [x - 20, 66, -2, 5], [x - 18, 80, -2, 2]]);
  k.L(mat(0x1a1626, 'cloth'), [[x - 20, 58, 6, 3], [x - 12, 58, 6, 3]]);
  k.B(skin, x + 2, 40, 13, 14, 17, 13);
  k.L(skin, [[x + 4, 36, 26, 2], [x + 6, 45, 30, 3]]);
  k.both((d) => { for (let i = 0; i < 2; i++) k.L(wig, [[x + d * 17 - 5, 40 + i * 8, 12, 4], [x + d * 17 + 5, 40 + i * 8, 12, 4]]); });
  k.L(wig, [[x - 15, 32, 14, 6], [x - 3, 22, 21, 7], [x + 14, 27, 18, 6], [x + 18, 34, 12, 4]]);
  const p = k.render({ soften: 1, limit: 2.4 });
  for (const [a, w] of [[-4, 3], [10, 3]]) {
    p.ellipse(x + a, 39, w + 0.6, 2.4, 0xf8f0e8), p.ellipse(x + a + 1, 39, 1.8, 2, 0x2a4a9a), k.lit(x + a + 1, 39, 0xa8e0ff);
    p.line(x + a - 4, 36, x + a + 4, 36, 0x2a1a20), p.line(x + a - 4, 32, x + a + 3, 31, 0x9a90a0, 2);
  }
  p.line(x, 51, x + 9, 50, 0x7a2030), p.px(x + 10, 49, 0x7a2030), p.px(x - 1, 50, 0x7a2030), p.px(x + 12, 46, 0x3a1a20);
  drips(k, [[x - 30, 150, 10, t], [x - 22, 151, 17, t], [x + 38, 148, 9, darken(t, 0.2)], [x + 5, 126, 9, vest.ramp[3]], [40, 172, 14, 0x3a3048], [58, 174, 9, 0x5a2a3a]]);
  return k.out();
}

/** The Painted Lady: kinder in the picture. */
function paintedlady(t: RGB): Drawn {
  const k = new Kit(176, 208, [3, 4]);
  const x = 84;
  framed(k, 86, 96, 56, 76, true);
  const silk = mat(t, 'cloth', { bump: 0.45 });
  const under = mat(mix(t, 0xf0d0d8, 0.65), 'cloth', { bump: 0.6 });
  const skin = mat(0xf0d0b8, 'smooth', { shade: 0.45 });
  const hair = mat(0xb8442a, 'fur', { bump: 0.7 });
  const gold = GOLD();
  const nail = mat(0x8a1a30, 'smooth', { gloss: 1 });
  // gown spilling over the frame
  k.gown(silk, x, 110, 202, 14, 58, 6, 9, 4, 6);
  k.P(under, 24, [[x - 5, 114], [x + 5, 114], [x + 22, 194], [x + 4, 200], [x - 12, 195]], 4, 4);
  for (let i = 0; i < 5; i++) k.L(under, [[x - 4 - i * 1.6, 128 + i * 14, 30, 2.4], [x + 1 + i * 0.4, 133 + i * 14, 32, 3], [x + 7 + i * 2.4, 128 + i * 14, 30, 2.4]]);
  // bodice
  k.B(silk, x, 92, 8, 18, 24, 14);
  k.P(under, 20, [[x - 8, 78], [x + 8, 78], [x, 114]], 3, 3);
  for (let i = 0; i < 4; i++) k.L(gold, [[x - 6 + i, 84 + i * 6, 26, 1.2], [x + 6 - i, 88 + i * 6, 26, 1.2]]);
  k.B(skin, x, 74, 10, 17, 10, 10);
  k.L(under, [[x - 18, 78, 16, 3], [x, 80, 24, 3.4], [x + 18, 78, 16, 3]]);
  k.both((d) => k.B(silk, x + d * 23, 82, 10, 12, 12, 11));
  // left arm holding a fan shut, right arm reaching with long nails
  k.L(silk, [[x - 25, 88, 12, 9], [x - 36, 106, 18, 8]]);
  k.L(under, [[x - 42, 104, 22, 4], [x - 35, 111, 26, 5], [x - 28, 110, 20, 4]]);
  k.L(skin, [[x - 36, 108, 24, 5], [x - 22, 124, 32, 4]]);
  for (let i = 0; i < 6; i++) k.L(i % 2 ? gold : silk, [[x - 18, 126, 34, 2], [x - 52 + i * 5, 142 + i * 5, 34 + i * 0.6, 3.4]], { straight: true });
  k.hand(skin, x - 19, 125, 36, 4.4, 2.4, { len: 2, spread: 0.3 });
  k.L(silk, [[x + 25, 86, 14, 9], [x + 42, 98, 24, 8]]);
  k.L(under, [[x + 40, 90, 28, 4], [x + 47, 98, 32, 5], [x + 42, 106, 28, 4]]);
  k.L(skin, [[x + 44, 98, 28, 5], [x + 62, 84, 38, 4]]);
  k.hand(skin, x + 65, 80, 40, 4.6, -0.7, { len: 3.4, spread: 0.36, claw: nail, thumb: -1.4 });
  // neck, face
  k.L(skin, [[x, 74, 14, 5.4], [x, 58, 14, 5]]);
  k.L(gold, [[x - 7, 66, 17, 1.8], [x, 70, 22, 2], [x + 7, 66, 17, 1.8]]), k.gem(glass(0x4ae0a0, { glow: 0.4 }), x, 74, 24, 3.4, 4.4, 8);
  k.B(hair, x, 34, 0, 23, 22, 14);
  k.both((d) => k.L(hair, [[x + d * 18, 40, 4, 8], [x + d * 23, 60, 6, 7], [x + d * 17, 78, 14, 6], [x + d * 22, 94, 18, 2]]));
  k.B(skin, x, 43, 13, 13.5, 16.5, 13);
  k.L(skin, [[x, 42, 26, 1.8], [x, 48, 28, 2.4]]);
  k.L(hair, [[x - 15, 42, 14, 5], [x - 11, 28, 22, 7], [x + 4, 23, 24, 8], [x + 15, 32, 17, 6], [x + 16, 44, 12, 4]]);
  k.B(hair, x - 5, 14, 4, 13, 10, 11), k.B(hair, x + 9, 17, 4, 9, 8, 9);
  k.L(gold, [[x - 13, 20, 18, 2], [x, 15, 24, 2.4], [x + 14, 19, 18, 2]]);
  for (const i of [-1, 0, 1]) k.gem(glass(0xff6a80, { glow: 0.3 }), x + i * 8, 14 + Math.abs(i) * 2, 25, 3.4, 3.4, 7);
  const p = k.render({ soften: 1, limit: 2.4 });
  for (const a of [-6, 6]) {
    p.ellipse(x + a, 42, 3.8, 2.6, 0xfff4f0), p.ellipse(x + a + 0.5, 42, 2, 2.2, 0x2a8a5a), k.lit(x + a, 42, 0xa0ffd0);
    p.line(x + a - 4, 39, x + a + 4, 39, 0x2a1018), p.px(x + a + Math.sign(a) * 5, 38, 0x2a1018), p.line(x + a - 3, 35, x + a + 3, 34, hair.ramp[1]);
  }
  p.line(x - 3, 53, x + 3, 53, 0xb02040), p.line(x - 2, 54, x + 2, 54, 0xe05068), p.px(x - 4, 52, 0x8a1a30), p.px(x + 4, 52, 0x8a1a30);
  // the varnish has crazed down one cheek
  for (const [a, b, c, e] of [[x + 9, 45, x + 7, 50], [x + 7, 50, x + 10, 54], [x + 7, 50, x + 4, 57]]) p.line(a, b, c, e, 0x5a3038);
  drips(k, [[x - 40, 196, 8, darken(t, 0.2)], [x + 64, 194, 10, t], [116, 170, 12, 0x3a3048], [52, 168, 9, 0x3a3048]]);
  return k.out();
}

/** The Inkbound Codex: a book that has read everyone who opened it. The cover takes the colour of the open page. */
function codex(t: RGB): Drawn {
  const k = new Kit(226, 200, [2, 4]);
  const cover = mat(t, 'skin', { bump: 0.8, gloss: 0.3 });
  const page = mat(mix(0xf0e4c4, t, 0.2), 'smooth', { range: 0.8 });
  const edge = mat(0xc8b48a, 'wood', { bump: 1.2 });
  const ink = mat(0x241c3c, 'goo', { gloss: 1.2 });
  const gold = GOLD();
  const cx = 110;
  // ink legs and arms
  k.both((d) => {
    k.L(ink, [[cx + d * 24, 148, 0, 10], [cx + d * 40, 164, 10, 8], [cx + d * 34, 186, 12, 7]]);
    k.B(ink, cx + d * 40, 191, 16, 15, 5.4, 9);
    k.L(ink, [[cx + d * 86, 104, -4, 8], [cx + d * 101, 126, 4, 6.4], [cx + d * 94, 150, 16, 5.6]]);
    k.hand(ink, cx + d * 93, 155, 20, 6.4, 1.57 + d * 0.15, { len: 3, spread: 0.4, claw: ink });
  });
  // boards, leaning open
  k.both((d) => {
    k.P(cover, -6, [[cx, 26], [cx + d * 96, 11], [cx + d * 107, 148], [cx, 172]], 5, 5, { slope: [d * 0.12, 0] });
    // the block of pages
    for (let i = 0; i < 5; i++) k.L(edge, [[cx + d * (90 - i * 1.6), 28 + i, 6 + i * 2.6, 2], [cx + d * (97 - i * 1.6), 137 - i, 6 + i * 2.6, 2]], { straight: true }), k.L(edge, [[cx + d * (97 - i * 1.6), 138 - i, 6 + i * 2.6, 2], [cx + d * 4, 157 - i * 1.4, 6 + i * 2, 2]], { straight: true });
    k.P(page, 18, [[cx + d * 2, 44], [cx + d * 30, 31], [cx + d * 84, 27], [cx + d * 90, 130], [cx + d * 34, 138], [cx + d * 2, 152]], 7, 7, { slope: [d * 0.05, 0] });
    // brass corners
    for (const [a, b] of [[93, 16], [103, 144]]) k.B(gold, cx + d * a, b, 6, 9, 9, 7);
    // eye sockets swelling out of the paper
    k.ring(page, cx + d * 46, 78, 26, 24, 19, 5);
    k.L(page, [[cx + d * 22, 66, 32, 4], [cx + d * 44, 56, 36, 5.4], [cx + d * 68, 62, 32, 4]]);
  });
  // spine: gums and teeth
  k.L(cover, [[cx, 34, 10, 8], [cx, 28, 14, 7]], { straight: true });
  const gum = mat(0x8a2a44, 'goo', { gloss: 1.1 });
  k.L(gum, [[cx - 6, 50, 26, 6], [cx - 9, 100, 28, 7], [cx - 6, 150, 26, 6]]), k.L(gum, [[cx + 6, 50, 26, 6], [cx + 9, 100, 28, 7], [cx + 6, 150, 26, 6]]);
  k.L(VOIDISH, [[cx, 54, 28, 4], [cx, 100, 32, 8], [cx, 148, 28, 4]]);
  const tooth = boneMat();
  for (let i = 0; i < 8; i++) k.both((d) => k.S(tooth, cx + d * 10, 60 + i * 11 + (d > 0 ? 5 : 0), 36, 3.4, cx - d * 3, 62 + i * 11 + (d > 0 ? 5 : 0)));
  // tongue as a ribbon marker
  k.L(mat(0xd03a5a, 'goo', { gloss: 1 }), [[cx, 118, 38, 5], [cx + 3, 146, 48, 6.4], [cx - 6, 166, 46, 6.4], [cx + 2, 184, 42, 4], [cx + 10, 188, 42, 1.4]]);
  // straps and a broken clasp
  k.both((d) => { k.L(mat(0x4a2c1c, 'skin'), [[cx + d * 93, 78, 6, 5], [cx + d * 104, 82, 8, 5], [cx + d * 106, 94, 8, 4]]); k.B(gold, cx + d * 106, 97, 11, 5.4, 6.4, 4); });
  const p = k.render({ soften: 1, limit: 2.4 });
  // writing, in lines that dodge the eyes
  const R = k.rnd;
  for (const d of [-1, 1]) for (let y = 40; y < 134; y += 6) {
    let i = 20;
    while (i < 82) {
      const w = 2 + Math.floor(R() * 7);
      const X = cx + d * i;
      const Y = y + (i > 30 ? -4 : 2) + Math.round((y - 80) * 0.02 * (i / 40));
      if (Math.hypot((X - cx - d * 46) / 31, (Y - 78) / 27) > 1 && Y > 34 && Y < 130) for (let q = 0; q < w; q++) if (k.on(X + d * q, Y)) p.px(X + d * q, Y, R() < 0.8 ? 0x3a2c44 : 0x7a6a70), R() < 0.4 && p.px(X + d * q, Y + 1, 0x5a4a58);
      i += w + 2;
    }
  }
  // the eyes burn in the colour of the page
  const iris = mix(t, 0xffffff, 0.12);
  k.both((d) => {
    p.ellipse(cx + d * 46, 80, 20, 15, 0x1a1228);
    eyeball(p, cx + d * 46, 80, 18, iris, { glow: k.glow, pupil: 'slit', white: 0xf4ecd8, look: [d * -0.12, 0.05], ry: 13 });
    for (let i = 0; i < 5; i++) p.line(cx + d * (46 + 17 - i), 73 + i * 3.4, cx + d * (46 + 11 - i * 0.6), 75 + i * 3, 0xc04a4a);
    p.line(cx + d * 24, 68, cx + d * 44, 63, INK, 2), p.line(cx + d * 44, 63, cx + d * 66, 68, INK, 2);
  });
  for (const [a, b, n] of [[-70, 130, 16], [-52, 136, 9], [62, 132, 20], [26, 142, 8], [78, 130, 11]]) for (let j = 0; j < n; j++) p.px(cx + a, b + j, 0x1c1430), p.px(cx + a + 1, b + j, 0x3a2c5a), j > n - 4 && p.px(cx + a - 1, b + j, 0x1c1430);
  // letters come loose
  for (let i = 0; i < 16; i++) { const X = 10 + R() * 200, Y = 2 + R() * 22; if (!k.on(X, Y)) k.lit(X, Y, iris), k.lit(X + 1, Y, iris), k.lit(X, Y + 1, iris), i % 2 && k.lit(X + 1, Y + 2, iris); }
  return k.out();
}

/** Morvane's Shadow: the part of him that stayed at the house. */
function morvaneshadow(t: RGB): Drawn {
  const k = new Kit(250, 238, [3, 4]);
  const sh = mat(mix(darken(t, 0.55), 0x14101e, 0.35), 'cloth', { bump: 0.35, range: 1.25 });
  const skin = mat(mix(darken(t, 0.45), 0x241838, 0.3), 'membrane', { size: 9 });
  const horn = mat(mix(0x4a3a5a, t, 0.25), 'bone', { gloss: 0.8 });
  const steel = mat(mix(0x8a84a8, t, 0.25), 'metal', { gloss: 0.9 });
  const cx = 122;
  const hot = mix(t, 0xd080ff, 0.5);
  k.both((d) => batWing(k.s, cx + d * 20, 80, d, 2.05, skin, sh, 19));
  // body running to smoke
  k.gown(sh, cx, 116, 232, 24, 62, 0, 9, 34);
  k.B(sh, cx, 98, 6, 40, 36, 26);
  k.both((d) => {
    k.B(sh, cx + d * 38, 82, 12, 20, 17, 17);
    for (let i = 0; i < 3; i++) k.S(horn, cx + d * (30 + i * 9), 74 + i * 4, 22 - i * 3, 5, cx + d * (38 + i * 16), 48 + i * 10, d * 0.12);
  });
  // half a mask of white in the chest, mouth open
  const bone = mat(0xe8e4f0, 'smooth', { shade: 0.5 });
  k.P(bone, 32, [[cx, 82], [cx + 14, 80], [cx + 23, 88], [cx + 22, 104], [cx + 14, 122], [cx, 130], [cx - 3, 118], [cx + 2, 110], [cx - 4, 98], [cx + 2, 90]], 7, 9);
  k.L(bone, [[cx + 5, 92, 42, 2.4], [cx + 18, 89, 40, 2.6]]), k.L(bone, [[cx + 2, 94, 42, 2], [cx + 3, 106, 45, 3]]);
  // arms: blade right, lantern left
  k.L(sh, [[cx + 42, 86, 14, 13], [cx + 62, 112, 24, 10], [cx + 74, 126, 34, 8]]);
  k.hand(sh, cx + 80, 131, 42, 7, 3.4, { len: 1.7, claw: horn });
  k.L(steel, [[cx + 74, 146, 40, 3], [cx + 84, 118, 40, 3]], { straight: true });
  k.L(horn, [[cx + 70, 114, 42, 3], [cx + 85, 117, 46, 4.4], [cx + 100, 124, 42, 3]]);
  k.P(steel, 38, [[cx + 80, 114], [cx + 92, 116], [cx + 98, 86], [cx + 90, 66], [cx + 104, 36], [cx + 98, 10], [cx + 88, 34], [cx + 78, 62], [cx + 86, 88]], 3, 4, { slope: [-0.2, 0] });
  k.L(sh, [[cx - 42, 86, 14, 13], [cx - 64, 106, 24, 10], [cx - 76, 102, 34, 8]]);
  k.hand(sh, cx - 81, 103, 38, 7, 2.6, { len: 2.2, claw: horn });
  const lx = cx - 84;
  const iron = mat(0x5a5068, 'metal', { gloss: 0.7 });
  k.chain(iron, [[lx, 112, 42, 0], [lx, 136, 42, 0]], 2.8);
  k.B(iron, lx, 140, 40, 10, 5, 8), k.B(iron, lx, 170, 40, 11, 5, 8);
  k.B(mat(hot, 'smooth', { glow: 1 }), lx, 155, 36, 9, 13, 6);
  for (const i of [-10, 0, 10]) k.L(iron, [[lx + i, 141, 46 - Math.abs(i) * 0.6, 1.5], [lx + i * 1.06, 169, 46 - Math.abs(i) * 0.6, 1.5]], { straight: true });
  k.S(iron, lx, 172, 40, 3, lx, 182);
  // head and great horns
  k.L(sh, [[cx, 82, 16, 16], [cx, 56, 22, 16]]);
  k.B(sh, cx, 50, 24, 20, 22, 17);
  k.S(sh, cx, 66, 34, 9, cx, 86);
  k.both((d) => {
    k.L(horn, [[cx + d * 12, 38, 30, 8], [cx + d * 32, 28, 28, 7], [cx + d * 44, 8, 24, 4.4], [cx + d * 36, -4, 22, 1]]);
    k.L(horn, [[cx + d * 16, 46, 28, 5], [cx + d * 32, 46, 26, 4], [cx + d * 40, 38, 24, 1]]);
    k.L(sh, [[cx + d * 2, 46, 42, 4], [cx + d * 16, 39, 38, 5]]);
  });
  for (let i = 0; i < 3; i++) k.S(horn, cx + (i - 1) * 7, 32, 34, 3.4, cx + (i - 1) * 10, 12 + Math.abs(i - 1) * 5);
  const p = k.render({ soften: 1, limit: 3, rim: 1.4 });
  k.eye(cx - 9, 51, 6.4, 3, hot, 0.35, 1.6), k.eye(cx + 9, 51, 6.4, 3, hot, -0.35, 1.6);
  p.ellipse(cx + 12, 97, 5, 3.4, INK), k.lit(cx + 12, 97, 0xffffff), k.lit(cx + 11, 97, hot), k.lit(cx + 13, 97, hot);
  p.poly([[cx + 3, 112], [cx + 14, 111], [cx + 9, 122]], 0x2a1030);
  for (const [a, b, c, e] of [[cx + 17, 101, cx + 15, 108], [cx + 15, 108, cx + 18, 113], [cx + 8, 84, cx + 11, 89]]) p.line(a, b, c, e, 0x6a5a80);
  k.ember([[cx - 26, 92], [cx - 18, 102], [cx - 22, 114], [cx - 12, 126]], hot, 1);
  k.wash(lx, 155, 50, hot, 0.9);
  k.mist(192, 236, 1.05);
  k.motes(26, [hot, mix(hot, 0xffffff, 0.5)]);
  return k.out();
}

/** Briarheart: the rose garden, let go, with something still beating in it. */
function briarheart(t: RGB): Drawn {
  const k = new Kit(214, 214, [3, 4]);
  const vine = mat(mix(t, 0x5a4a30, 0.35), 'wood', { bump: 0.9 });
  const dark = mat(darken(mix(t, 0x3a2a30, 0.4), 0.3), 'wood', { bump: 0.9 });
  const leaf = mat(mix(t, 0x5a9a3a, 0.45), 'membrane', { size: 4 });
  const thorn = mat(0xc8a878, 'smooth', { gloss: 0.6 });
  const cx = 104;
  const vineT = (m: Mat, pts: P4[], every = 2) => {
    k.L(m, pts);
    for (let i = 0; i < pts.length - 1; i++) for (let q = 0; q < every; q++) {
      const f = (q + 0.5) / every;
      const [a, b] = [pts[i], pts[i + 1]];
      const X = a[0] + (b[0] - a[0]) * f;
      const Y = a[1] + (b[1] - a[1]) * f;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const s = (i + q) % 2 ? 1 : -1;
      const r = a[3] + (b[3] - a[3]) * f;
      const [nx, ny] = [(-(b[1] - a[1]) / L) * s, ((b[0] - a[0]) / L) * s];
      k.S(thorn, X + nx * r * 0.7, Y + ny * r * 0.7, a[2] + r * 0.6, Math.min(3, r * 0.5), X + nx * (r + 7) + 2, Y + ny * (r + 7));
    }
  };
  const rose = (x: number, y: number, z: number, r: number, c: RGB) => {
    const m = mat(c, 'smooth', { gloss: 0.4 });
    k.both((d) => k.P(leaf, z - 2, [[x + d * r * 0.5, y + r * 0.4], [x + d * r * 1.7, y + r * 0.2], [x + d * r * 1.3, y + r * 1.1]], 2, 2));
    for (let i = 0; i < 6; i++) k.B(m, x + Math.cos(i * 1.047) * r * 0.62, y + Math.sin(i * 1.047) * r * 0.58, z, r * 0.56, r * 0.5, r * 0.42);
    k.ring(m, x, y, z + r * 0.45, r * 0.52, r * 0.46, r * 0.2), k.ring(m, x + 0.6, y - 0.4, z + r * 0.6, r * 0.22, r * 0.2, r * 0.17);
  };
  // root legs
  for (const [a, b, c, e] of [[-14, -34, -50, -72], [-8, -16, -26, -30], [8, 18, 26, 34], [14, 36, 54, 74]]) vineT(Math.abs(a) > 10 ? vine : dark, [[cx + a, 144, 6, 12], [cx + b, 166, 10, 9], [cx + c, 186, 14, 7], [cx + e, 204, 14, 2.4]]);
  // back brambles, like a peacock
  for (const [ax, ay, bx, by] of [[-30, 40, -58, 14], [-12, 26, -18, 0], [16, 26, 22, 2], [32, 40, 62, 18]]) vineT(dark, [[cx + ax * 0.4, 96, -20, 9], [cx + ax, ay + 12, -18, 7], [cx + bx, by, -18, 2]]);
  // the heart
  k.B(mat(0x1a0a12, 'smooth'), cx, 118, 0, 32, 34, 14);
  const heart = mat(0xe02a44, 'goo', { gloss: 1.1, glow: 0.55 });
  k.B(heart, cx - 7, 112, 14, 13, 12, 11), k.B(heart, cx + 8, 112, 14, 13, 12, 11), k.L(heart, [[cx, 116, 16, 14], [cx + 1, 136, 14, 2]]);
  k.L(heart, [[cx - 4, 104, 16, 4], [cx - 8, 92, 10, 3.4]]), k.L(heart, [[cx + 7, 103, 16, 3.4], [cx + 14, 92, 10, 3]]);
  // rib cage of briars
  for (const [y, w] of [[86, 34], [102, 40], [120, 41], [138, 34]]) k.both((d) => vineT(vine, [[cx + d * 3, y - 8, -4, 5], [cx + d * w, y, 8, 6.4], [cx + d * (w - 6), y + 12, 26, 5], [cx + d * 13, y + 10, 34, 2]], 1));
  k.L(vine, [[cx - 38, 80, 6, 9], [cx - 20, 72, 18, 11], [cx, 70, 24, 12], [cx + 20, 72, 18, 11], [cx + 38, 80, 6, 9]]);
  k.L(vine, [[cx - 26, 148, 12, 9], [cx, 153, 24, 11], [cx + 26, 148, 12, 9]]);
  // arms: whips of thorn ending in grasping twigs
  k.both((d) => {
    vineT(vine, [[cx + d * 36, 80, 10, 11], [cx + d * 62, 74, 16, 9.5], [cx + d * 78, 98, 22, 8], [cx + d * 84, 126, 28, 6.4]], 2);
    for (const a of [-0.6, -0.1, 0.4, 0.9]) k.L(vine, [[cx + d * 84, 126, 30, 4], [cx + d * (84 + Math.sin(a) * 14), 126 + Math.cos(a) * 14, 33, 3], [cx + d * (84 + Math.sin(a) * 18 - 4), 126 + Math.cos(a) * 28, 32, 0.8]]);
    k.L(dark, [[cx + d * 60, 74, 24, 3], [cx + d * 72, 84, 32, 3], [cx + d * 74, 104, 32, 3], [cx + d * 88, 118, 34, 2]]);
  });
  // head: a mask of bark under a crown of roses
  k.B(dark, cx, 50, 16, 24, 26, 18);
  k.both((d) => {
    k.L(vine, [[cx + d * 2, 44, 36, 4], [cx + d * 14, 38, 33, 5], [cx + d * 25, 42, 20, 4]]);
    k.L(vine, [[cx + d * 24, 44, 20, 5], [cx + d * 21, 62, 24, 5], [cx + d * 6, 76, 30, 4]]);
    k.L(vine, [[cx + d * 3, 48, 36, 3], [cx + d * 5, 60, 36, 3]]);
  });
  rose(cx - 27, 32, 18, 12, 0xc8283c), rose(cx + 27, 32, 18, 12, 0xd83448), rose(cx, 22, 26, 15, 0xe83a50);
  rose(cx - 46, 74, 24, 12, 0xd83448), rose(cx + 48, 76, 24, 11, 0xc8283c), rose(cx - 57, 12, -8, 9, 0xb82438), rose(cx + 61, 16, -8, 9, 0xb82438), rose(cx + 22, 3, -8, 7, 0xb82438), rose(cx - 34, 152, 26, 9, 0xc8283c), rose(cx + 38, 156, 22, 8, 0xd83448);
  const p = k.render({ soften: 1, limit: 2.6 });
  k.eye(cx - 11, 52, 5, 3.4, 0xffd84a, 0.3, 1.8), k.eye(cx + 11, 52, 5, 3.4, 0xffd84a, -0.3, 1.8);
  for (let i = -3; i <= 3; i++) p.poly([[cx + i * 3.4 - 2, 66], [cx + i * 3.4 + 2, 66], [cx + i * 3.4, 71 - Math.abs(i) * 0.6]], 0x140a10);
  k.wash(cx, 116, 46, 0xff3a50, 0.9);
  for (const [a, b] of [[-90, 40], [84, 46], [-74, 176], [90, 160], [-40, 8]]) for (const [i, j] of [[0, 0], [1, 0], [2, 1], [1, 1], [3, 1]]) p.px(cx + a + i, b + j, j ? 0x9a1c30 : 0xe04a5a);
  k.motes(8, [0xffd84a], 180, 0);
  return k.out();
}

/** The First Keeper: a saint nobody dared to bury twice. */
function firstkeeper(t: RGB): Drawn {
  const k = new Kit(236, 236, [3, 4]);
  const robe = mat(t, 'cloth', { bump: 0.4 });
  const deep = mat(darken(t, 0.4), 'cloth', { bump: 0.4 });
  const ivory = mat(0xe8dcc0, 'cloth', { bump: 0.5 });
  const gold = GOLD(0xe0a83a);
  const bone = boneMat(0xe8dcc0);
  const cx = 116;
  // halo with long rays
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; k.shard(gold, cx + Math.cos(a) * 54, 62 + Math.sin(a) * 54, -30, i % 2 ? 2.6 : 4, cx + Math.cos(a) * (i % 2 ? 62 : 72), 62 + Math.sin(a) * (i % 2 ? 62 : 72)); }
  k.ring(gold, cx, 62, -24, 55, 55, 5), k.ring(gold, cx, 62, -24, 40, 40, 2.6);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; k.L(gold, [[cx + Math.cos(a) * 20, 62 + Math.sin(a) * 20, -28, 2], [cx + Math.cos(a) * 54, 62 + Math.sin(a) * 54, -26, 2]], { straight: true }); k.gem(glass(i % 2 ? 0x6ac8ff : 0xff8a5a, { glow: 0.4 }), cx + Math.cos(a) * 47.5, 62 + Math.sin(a) * 47.5, -20, 4, 4, 6); }
  // robe and cope
  k.gown(deep, cx, 104, 230, 24, 66, -4, 9, 6);
  k.both((d) => {
    k.P(robe, 10, [[cx + d * 12, 88], [cx + d * 38, 90], [cx + d * 58, 140], [cx + d * 72, 224], [cx + d * 36, 228], [cx + d * 22, 150]], 8, 9);
    for (const f of [0.3, 0.7]) k.L(robe, [[cx + d * (18 + f * 18), 100, 20, 5], [cx + d * (28 + f * 26), 160, 22, 6], [cx + d * (38 + f * 30), 222, 20, 6]], { flat: 0.8 });
    k.L(gold, [[cx + d * 13, 90, 24, 2.6], [cx + d * 23, 150, 27, 2.6], [cx + d * 37, 226, 24, 2.6]]);
  });
  k.B(robe, cx, 98, 4, 36, 24, 20);
  // stole with signs
  k.P(ivory, 26, [[cx - 9, 88], [cx + 9, 88], [cx + 13, 196], [cx, 204], [cx - 13, 196]], 3, 4);
  k.L(gold, [[cx - 10, 90, 31, 1.6], [cx - 13, 195, 31, 1.6], [cx, 203, 32, 1.6], [cx + 13, 195, 31, 1.6], [cx + 10, 90, 31, 1.6]], { straight: true });
  for (const y of [112, 140, 168]) { k.ring(gold, cx, y, 33, 6, 6, 1.7); for (let i = 0; i < 4; i++) k.B(gold, cx + Math.cos(i * 1.571) * 9, y + Math.sin(i * 1.571) * 9, 32, 1.8); }
  k.gem(glass(0xffc040, { glow: 0.5 }), cx, 188, 33, 5, 6, 8);
  // mantle collar
  k.L(gold, [[cx - 38, 90, 16, 5], [cx - 20, 98, 28, 6], [cx, 101, 34, 6.4], [cx + 20, 98, 28, 6], [cx + 38, 90, 16, 5]]);
  k.gem(glass(0x6ac8ff, { glow: 0.5 }), cx, 100, 39, 6, 6, 8);
  // arms and hanging sleeves, bone hands
  k.both((d) => {
    k.B(robe, cx + d * 40, 98, 10, 17, 16, 15);
    k.L(robe, [[cx + d * 42, 102, 14, 13], [cx + d * 62, 122, 24, 11], [cx + d * 76, 108, 32, 11]]);
    k.P(robe, 22, [[cx + d * 56, 122], [cx + d * 84, 104], [cx + d * 86, 142], [cx + d * 74, 168], [cx + d * 62, 146]], 5, 6);
    k.L(gold, [[cx + d * 84, 104, 32, 2.6], [cx + d * 87, 140, 29, 2.6], [cx + d * 75, 167, 28, 2.2]]);
    k.L(bone, [[cx + d * 78, 108, 36, 3.4], [cx + d * 88, 96, 40, 3]]);
    k.hand(bone, cx + d * 90, 92, 42, 4.6, -1.57 + d * 0.3, { len: 2.4, spread: 0.3 });
  });
  // bell in one hand
  const bx = cx - 92;
  k.L(mat(0x6a4426, 'wood'), [[bx, 98, 46, 3], [bx, 82, 46, 3]], { straight: true });
  k.L(gold, [[bx, 102, 46, 7], [bx, 112, 46, 9], [bx, 122, 46, 13]]), k.L(gold, [[bx - 14, 126, 46, 3], [bx, 130, 54, 3.4], [bx + 14, 126, 46, 3]]);
  k.B(gold, bx, 134, 44, 4);
  // sceptre with a caged star
  const sx = cx + 93;
  k.L(gold, [[sx - 6, 228, 38, 3.4], [sx, 48, 44, 3]], { straight: true });
  for (const y of [84, 130, 180]) k.B(gold, sx - (y - 48) * 0.033, y, 43, 5, 3, 4);
  k.ring(gold, sx, 32, 42, 14, 15, 2.6), k.gem(glass(0xffe08a, { glow: 0.8 }), sx, 32, 42, 9, 10, 8);
  k.S(gold, sx, 16, 42, 3.4, sx, 3), k.both((d) => k.S(gold, sx + d * 14, 30, 42, 3, sx + d * 21, 22));
  // skull, veil, tall crown
  k.both((d) => k.L(ivory, [[cx + d * 14, 46, 4, 9], [cx + d * 22, 68, 8, 8], [cx + d * 20, 92, 18, 6]]));
  k.L(bone, [[cx, 92, 14, 5], [cx, 76, 16, 5]]);
  k.B(bone, cx, 54, 16, 18, 18, 16), k.B(bone, cx, 72, 22, 11, 9, 9);
  k.both((d) => { k.L(bone, [[cx + d * 3, 50, 33, 3], [cx + d * 14, 48, 28, 3.4]]); k.B(bone, cx + d * 12, 64, 26, 5, 4, 5); });
  k.L(gold, [[cx - 20, 40, 18, 4], [cx, 44, 34, 4.6], [cx + 20, 40, 18, 4]]);
  for (let i = 0; i < 5; i++) { const q = i - 2; k.shard(gold, cx + q * 8, 40 - 0, 30 - Math.abs(q) * 5, 5, cx + q * 11, q === 0 ? 2 : q % 2 ? 16 : 10); }
  k.gem(glass(0xff5a5a, { glow: 0.5 }), cx, 34, 38, 4.4, 6, 8);
  const p = k.render({ soften: 1, limit: 2.4 });
  k.eye(cx - 8, 57, 5.4, 5, 0xffd060, 0, 1.2), k.eye(cx + 8, 57, 5.4, 5, 0xffd060, 0, 1.2);
  p.poly([[cx, 63], [cx - 3, 69], [cx + 3, 69]], INK);
  p.line(cx - 8, 74, cx + 8, 74, INK);
  for (let i = -3; i <= 3; i++) p.line(cx + i * 2.4, 72, cx + i * 2.4, 77, bone.ramp[1]);
  k.wash(sx, 32, 48, 0xffe08a, 0.6), k.wash(cx, 58, 30, 0xffd060, 0.3);
  k.motes(22, [0xffe08a, 0xfff4d0]);
  return k.out();
}

/** The Gallows Crow: it wears the rope because nobody else would. */
function gallowscrow(t: RGB): Drawn {
  const k = new Kit(222, 190, [3, 4]);
  const blk = mat(mix(t, 0x3a3a5a, 0.3), 'feather', { size: 7, gloss: 0.35 });
  const dk = mat(darken(t, 0.3), 'feather', { size: 8, gloss: 0.3 });
  const sheen = mat(mix(t, 0x4a4a9a, 0.45), 'feather', { size: 7, gloss: 0.5 });
  const flesh = mat(0xa86a6a, 'skin', { bump: 1.2 });
  const horn = mat(0xb8a478, 'smooth', { gloss: 0.7 });
  const rope = mat(0xc8a468, 'wood', { bump: 1.2 });
  // far wing raised, near wing half open
  const wing = (sx: number, sy: number, z: number, q: number, a0: number, a1: number, n: number, m1: Mat, m2: Mat) => {
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / (n - 1);
      const L = (96 - i * 5) * q;
      const [ex, ey] = [sx + Math.cos(a) * L, sy + Math.sin(a) * L];
      k.L(i % 2 ? m1 : m2, [[sx + Math.cos(a) * 16, sy + Math.sin(a) * 16, z + i, 8 * q], [sx + Math.cos(a) * L * 0.6, sy + Math.sin(a) * L * 0.6 - 3, z + i, 8.4 * q], [ex, ey, z + i, 1.6]]);
    }
    for (let i = 0; i < n - 1; i++) {
      const a = a0 + ((a1 - a0) * (i + 0.5)) / (n - 1);
      k.L(m1, [[sx, sy, z + 10, 9 * q], [sx + Math.cos(a) * 44 * q, sy + Math.sin(a) * 44 * q, z + 9 + i, 4]]);
    }
  };
  wing(96, 88, -30, 1, -2.95, -1.35, 8, dk, dk);
  // tail
  for (const [x, y] of [[26, 168], [18, 156], [20, 142]]) k.L(dk, [[72, 124, -8, 12], [46, (y + 124) / 2 + 4, -8, 10], [x, y, -8, 4]]);
  // legs
  for (const [x, z] of [[88, 2], [116, 12]]) {
    k.L(blk, [[x, 134, z, 16], [x + 3, 152, z + 4, 8]]);
    k.L(horn, [[x + 3, 152, z + 6, 4], [x + 1, 172, z + 8, 3.6]]);
    for (const q of [-13, 5, 13, 21]) { k.L(horn, [[x + 1, 174, z + 9, 4], [x + q * 0.7, 178, z + 12, 3.4], [x + q, 180, z + 12, 2.4]]); k.S(mat(0x2a2430, 'smooth', { gloss: 1 }), x + q, 180, z + 13, 2.6, x + q * 1.3 + 2, 184); }
  }
  k.B(blk, 98, 112, 4, 38, 32, 28, 2.5, 0.3);
  k.B(sheen, 122, 116, 12, 22, 26, 20, 1.8);
  wing(100, 98, 24, 0.78, 2.9, 1.75, 6, sheen, blk);
  // bald neck, ruff, rope
  k.L(flesh, [[126, 96, 14, 14], [146, 80, 18, 11], [150, 60, 20, 10], [156, 46, 22, 10]]);
  for (let i = 0; i < 8; i++) k.L(i % 2 ? blk : dk, [[112 + i * 5, 92 + (i > 3 ? (i - 3) * 3 : 0), 26, 7], [106 + i * 7, 108 + (i > 3 ? (i - 3) * 3 : 0), 28, 2]]);
  k.L(rope, [[130, 70, 24, 4], [144, 77, 36, 4.6], [162, 73, 26, 4]]);
  k.L(rope, [[131, 64, 22, 3.6], [145, 70, 34, 4], [161, 67, 24, 3.6]]);
  k.L(rope, [[148, 76, 40, 7], [150, 98, 42, 6.4]], { straight: true });
  for (let i = 0; i < 5; i++) k.L(rope, [[142, 80 + i * 4.4, 44, 2.6], [149, 82 + i * 4.4, 50, 2.8], [157, 79 + i * 4.4, 44, 2.6]]);
  k.L(rope, [[150, 98, 42, 3.4], [154, 122, 42, 3.2], [148, 142, 40, 3]]);
  for (const q of [-5, 0, 5]) k.L(rope, [[148, 141, 40, 2], [147 + q, 153, 40, 0.8]]);
  // head
  k.B(flesh, 162, 38, 24, 18, 15, 14);
  for (const [a, b] of [[142, 14], [150, 8], [160, 7]]) k.L(blk, [[156, 28, 22, 5], [a + 4, b + 10, 20, 4], [a, b, 18, 1]]);
  k.L(horn, [[174, 36, 32, 9], [190, 36, 34, 7.4], [203, 44, 33, 5], [205, 57, 32, 1.2]]);
  k.L(horn, [[172, 47, 28, 5], [188, 50, 28, 4], [198, 52, 28, 1.4]]);
  k.L(flesh, [[154, 32, 36, 4], [166, 28, 38, 4], [176, 32, 36, 3]]);
  const p = k.render({ soften: 1, limit: 2.6 });
  k.eye(166, 36, 5, 4, 0xffd030, 0.1, 1.8);
  p.rect(166, 34, 1, 5, INK);
  p.poly([[176, 43], [200, 46], [190, 48], [178, 46]], 0x3a0c14);
  p.ellipse(184, 34, 2.4, 1, INK);
  // rope twist
  for (let y = 100; y < 140; y += 4) p.line(149, y + 2, 155, y, rope.ramp[1]);
  for (const [a, b] of [[14, 60], [196, 100], [206, 130], [30, 20]]) p.line(a, b, a + 7, b + 4, 0x3a3650, 2), p.px(a + 3, b + 1, 0x6a668a);
  return k.out();
}

/** The Weeping Suit: nobody inside, and still it cries. */
function weepingsuit(t: RGB): Drawn {
  const k = new Kit(186, 216, [2, 4]);
  const st = mat(t, 'metal', { bump: 0.7, gloss: 0.8 });
  const dk = mat(darken(t, 0.4), 'metal', { bump: 0.8, gloss: 0.5 });
  const trim = GOLD(0xa88a50);
  const blue = mat(0x3a5ab0, 'feather', { size: 5 });
  const cloth = mat(0x34487e, 'cloth', { bump: 0.5 });
  const x = 80;
  k.P(cloth, -14, [[x - 30, 66], [x + 30, 66], [x + 48, 176], [x + 28, 168], [x + 10, 182], [x - 12, 170], [x - 34, 182], [x - 50, 172]], 6, 6);
  k.both((d) => {
    k.L(dk, [[x + d * 14, 122, 0, 13], [x + d * 18, 156, 2, 9]]);
    k.L(st, [[x + d * 15, 126, 6, 13], [x + d * 18, 148, 8, 10.5]]);
    k.L(st, [[x + d * 19, 164, 8, 10], [x + d * 20, 192, 6, 8]]);
    k.B(st, x + d * 18, 158, 14, 10, 8, 8), k.S(st, x + d * 21, 157, 16, 6, x + d * 34, 151);
    for (let i = 0; i < 3; i++) k.L(st, [[x + d * 20, 200 + i * 2, 12 + i * 3, 9 - i], [x + d * (25 + i * 5), 204 + i, 14 + i * 3, 7.4 - i]]);
    k.L(trim, [[x + d * 12, 170, 18, 1.6], [x + d * 20, 173, 20, 1.8], [x + d * 28, 170, 16, 1.6]]);
  });
  // fauld and tabard
  for (let i = 0; i < 3; i++) k.L(st, [[x - 25 - i * 3, 112 + i * 9, 12, 6], [x, 118 + i * 9, 24 + i, 7], [x + 25 + i * 3, 112 + i * 9, 12, 6]]);
  k.P(cloth, 28, [[x - 11, 112], [x + 11, 112], [x + 14, 156], [x, 166], [x - 14, 156]], 3, 3);
  k.gem(mat(0xb8d0f8, 'smooth', { gloss: 0.9 }), x, 138, 32, 6, 9, 8, 0.6);
  // breastplate with a keel, dented
  k.B(dk, x, 88, 0, 33, 32, 18), k.B(st, x, 86, 6, 32, 30, 22);
  k.L(st, [[x, 62, 24, 3], [x, 88, 31, 4], [x, 110, 24, 3]]);
  k.L(trim, [[x - 26, 64, 18, 2.4], [x, 70, 28, 2.8], [x + 26, 64, 18, 2.4]]);
  k.s.groove([[x - 20, 84], [x - 12, 92], [x - 16, 102]], 4, 5), k.s.groove([[x + 12, 78], [x + 22, 90]], 2.4, 2);
  // pauldrons in lames
  k.both((d) => { for (let i = 2; i >= 0; i--) k.B(st, x + d * (32 + i * 3), 66 + i * 8, 14 - i * 3, 17 - i * 2, 11, 14); k.L(trim, [[x + d * 18, 60, 22, 2.2], [x + d * 32, 57, 28, 2.4], [x + d * 47, 62, 18, 2.2]]); });
  // left arm hanging, empty glove; right with spear
  k.L(dk, [[x - 38, 82, 6, 8], [x - 44, 106, 8, 7], [x - 42, 130, 16, 6]]);
  k.L(st, [[x - 44, 110, 12, 9], [x - 43, 128, 18, 8]]), k.B(st, x - 45, 104, 16, 8, 7, 7);
  k.hand(st, x - 42, 138, 18, 7, 1.6, { len: 2.5, spread: 0.28 });
  k.L(mat(0x5a3a2a, 'wood'), [[x + 70, 210, 20, 3.4], [x + 64, 34, 20, 3.4]], { straight: true });
  k.shard(st, x + 63.5, 38, 24, 9, x + 62, -2, 0.9), k.both((d) => k.S(st, x + 63.5, 38, 24, 4, x + 63 + d * 17, 28, d * 0.2));
  k.L(cloth, [[x + 64, 44, 26, 4], [x + 78, 54, 24, 5], [x + 74, 70, 22, 4], [x + 86, 82, 22, 1.4]]), k.L(trim, [[x + 58, 42, 28, 3], [x + 70, 42, 28, 3]], { straight: true });
  k.L(dk, [[x + 38, 82, 6, 8], [x + 50, 104, 12, 7], [x + 66, 100, 24, 6]]);
  k.L(st, [[x + 51, 104, 18, 9], [x + 62, 101, 26, 8.4]]), k.B(st, x + 49, 104, 20, 8, 7, 7);
  k.B(st, x + 66, 98, 28, 9, 9, 7);
  for (let i = 0; i < 4; i++) k.L(st, [[x + 60, 92 + i * 4.4, 34, 2.6], [x + 70, 93 + i * 4.4, 35, 2.6]]);
  // helm bowed a little, plume falling forward
  k.B(dk, x, 60, 10, 16, 9, 12);
  k.L(blue, [[x + 2, 14, 10, 6], [x - 10, 2, 8, 8], [x - 28, 8, 4, 8], [x - 38, 26, 0, 7], [x - 42, 46, -2, 2]]);
  k.L(blue, [[x + 2, 16, 12, 4], [x - 12, 10, 12, 6], [x - 26, 20, 8, 5], [x - 31, 36, 4, 1.6]]);
  k.B(st, x, 38, 14, 19, 23, 18);
  k.P(st, 30, [[x - 18, 34], [x, 28], [x + 18, 34], [x + 14, 54], [x, 64], [x - 14, 54]], 6, 8);
  k.L(trim, [[x, 14, 24, 2], [x, 30, 38, 2.4], [x, 62, 38, 2]]);
  k.L(trim, [[x - 18, 33, 28, 2.4], [x, 27, 38, 2.6], [x + 18, 33, 28, 2.4]]);
  const p = k.render({ soften: 1, limit: 2.6 });
  // eye slots, and what runs from them
  k.both((d) => {
    p.poly([[x + d * 3, 38], [x + d * 15, 35], [x + d * 15, 40], [x + d * 4, 43]], INK);
    k.lit(x + d * 9, 38, 0xa8d8ff), k.lit(x + d * 8, 38, 0xa8d8ff), k.lit(x + d * 9, 39, 0x5a90e0), k.lit(x + d * 7, 39, 0x5a90e0);
    for (const [a, y0, y1] of [[6, 42, 74], [10, 40, 92], [13, 39, 60]]) for (let y = y0; y < y1; y++) {
      const X = x + d * (a + Math.sin(y * 0.2 + a) * 1.2);
      p.px(X, y, y > y1 - 4 ? 0x6a8ad8 : 0x1c2450), p.px(X + 1, y, 0x2e3c80);
    }
  });
  for (const [a, b] of [[-46, 152], [-42, 160], [-6, 110], [12, 104]]) p.line(x + a, b, x + a, b + 3, 0x4a6ac0), p.px(x + a, b + 3, 0xa8d0ff);
  for (let i = 0; i < 5; i++) p.line(x - 6 + i * 3, 52, x - 6 + i * 3, 57, INK);
  k.motes(8, [0xa8d8ff], 200, 0);
  return k.out();
}

/** The Lantern Thief: a great moth that never once paid for a light. */
function lanternthief(t: RGB): Drawn {
  const k = new Kit(230, 186, [3, 4]);
  const w1 = mat(t, 'fur', { bump: 0.45, size: 4 });
  const w2 = mat(mix(t, 0xf0e0d0, 0.5), 'fur', { bump: 0.45, size: 4 });
  const w3 = mat(mix(darken(t, 0.45), 0x3a2050, 0.35), 'fur', { bump: 0.45, size: 4 });
  const fluff = mat(mix(0xf4e8d8, t, 0.15), 'fur', { size: 5, bump: 1.3 });
  const body = mat(mix(0x8a5a4a, t, 0.35), 'fur');
  const leg = mat(0x4a3040, 'smooth', { gloss: 0.6 });
  const cx = 112;
  k.both((d) => {
    const X = (a: number) => cx + d * a;
    // hind wing
    k.P(w3, -20, [[X(12), 84], [X(54), 88], [X(74), 112], [X(66), 140], [X(50), 146], [X(42), 164], [X(30), 142], [X(14), 120]], 4, 4);
    k.P(w1, -16, [[X(12), 86], [X(50), 92], [X(66), 112], [X(56), 134], [X(42), 136], [X(16), 116]], 3, 3);
    // fore wing: dark rim, pale band, colour
    k.P(w3, -10, [[X(8), 62], [X(36), 30], [X(78), 10], [X(107), 12], [X(102), 34], [X(108), 52], [X(96), 66], [X(94), 84], [X(72), 94], [X(40), 96], [X(10), 90]], 4, 4);
    k.P(w2, -6, [[X(8), 64], [X(40), 34], [X(78), 17], [X(98), 20], [X(94), 36], [X(98), 50], [X(86), 64], [X(82), 78], [X(66), 86], [X(38), 90], [X(10), 86]], 3, 3);
    k.P(w1, -2, [[X(8), 66], [X(42), 38], [X(76), 24], [X(88), 28], [X(84), 46], [X(76), 66], [X(60), 80], [X(36), 85], [X(10), 84]], 3, 3);
    for (const [a, b] of [[96, 16], [88, 48], [74, 74], [44, 84]]) k.L(w2, [[X(12), 74, 4, 2.4], [X(a * 0.55), b * 0.55 + 32, 6, 1.7], [X(a * 0.92), b, 4, 1]]);
    k.L(body, [[X(8), 66, 6, 5], [X(38), 34, 5, 3.6], [X(76), 14, 2, 2.4], [X(104), 13, 0, 1.4]]);
    // antennae like combs
    const A: P4[] = [[X(6), 40, 26, 2.4], [X(16), 20, 24, 2.2], [X(34), 6, 22, 1.8], [X(50), 4, 20, 1]];
    k.L(body, A);
    for (let i = 1; i < 9; i++) { const f = i / 8.5; const ax = 6 + 44 * f; const ay = 40 - 36 * Math.sin(f * 1.571); k.L(body, [[X(ax), ay, 22, 1.2], [X(ax + 4), ay - 8 + f * 3, 20, 0.7]]); k.L(body, [[X(ax), ay, 22, 1.2], [X(ax + 6), ay + 6, 20, 0.7]]); }
    // arms, carrying
    k.L(leg, [[X(12), 92, 22, 3.4], [X(34), 104, 28, 3], [X(42), 116, 32, 2.6]]);
    k.L(leg, [[X(10), 104, 20, 3], [X(22), 124, 20, 2.6], [X(16), 144, 18, 1.6]]);
    const iron = GOLD(0x9a7a48);
    const lx = X(43);
    k.ring(iron, lx, 122, 34, 6, 6, 1.7);
    k.B(iron, lx, 130, 34, 11, 4.4, 8), k.B(iron, lx, 159, 34, 12, 4.4, 8), k.B(iron, lx, 127, 34, 6, 4, 6);
    k.B(mat(0xffc850, 'smooth', { glow: 1 }), lx, 145, 30, 10, 12, 6);
    for (const i of [-10, 0, 10]) k.L(iron, [[lx + i, 131, 41 - Math.abs(i) * 0.5, 1.4], [lx + i * 1.08, 158, 41 - Math.abs(i) * 0.5, 1.4]], { straight: true });
  });
  // abdomen, thorax ruff, head
  for (let i = 5; i >= 0; i--) k.B(i % 2 ? body : w2, cx, 104 + i * 11, 8 - i, 14 - i * 1.5, 8, 11 - i);
  k.B(fluff, cx, 78, 14, 23, 20, 18);
  for (let i = 0; i < 9; i++) { const a = 0.2 + i * 0.34; k.L(fluff, [[cx + Math.cos(a) * 12, 78 + Math.sin(a) * 9, 26, 5], [cx + Math.cos(a) * 25, 80 + Math.sin(a) * 20, 24, 1.4]]); }
  k.B(body, cx, 52, 18, 16, 14, 14);
  k.B(fluff, cx, 42, 20, 10, 6, 8);
  k.both((d) => k.B(mat(0x2a1630, 'smooth', { gloss: 1.4 }), cx + d * 10, 53, 26, 8, 9, 8));
  k.L(leg, [[cx, 62, 32, 2], [cx + 3, 69, 36, 1.8], [cx - 2, 72, 36, 1.6], [cx - 3, 68, 36, 1]]);
  const p = k.render({ soften: 1, limit: 2.4 });
  // eye spots on the wings
  k.both((d) => {
    for (const [a, b, r] of [[62, 50, 13], [57, 117, 7]]) {
      const X = cx + d * a;
      p.ellipse(X, b, r, r * 0.92, w3.ramp[1]), p.ellipse(X, b, r * 0.82, r * 0.75, 0xf0c050), p.ellipse(X, b, r * 0.6, r * 0.55, 0xc0502a), p.ellipse(X, b, r * 0.4, r * 0.38, 0x1a1024);
      for (let i = 0; i < 3; i++) p.px(X - r * 0.25 + i, b - r * 0.3, 0xffffff);
      for (let q = 0; q < 6.28; q += 0.12) if (Math.sin(q * 5) > 0) k.glow.px(X + Math.cos(q) * r * 0.7, b + Math.sin(q) * r * 0.64, 0xf0a040);
    }
    k.lit(cx + d * 10 - 3, 49, 0xffffff), k.lit(cx + d * 10 - 2, 49, 0xffffff), k.lit(cx + d * 10 - 3, 50, 0xffffff), k.lit(cx + d * 10 + 2, 57, 0xc080ff), k.lit(cx + d * 10 + 3, 56, 0xc080ff);
    k.flame(cx + d * 43, 154, 4.4, 17, 0xff9a30, 0, d + 2);
    k.wash(cx + d * 43, 145, 46, 0xffb850, 0.7);
  });
  k.motes(20, [0xffd880, 0xe8c0ff], 170, 0.2);
  return k.out(12);
}

/** A dust maid: a sheet, a cap, and years of what was swept under things. */
function dustmaid(t: RGB): Drawn {
  const k = new Kit(126, 154, [2, 4]);
  const dust = mat(t, 'fur', { size: 5, bump: 1 });
  const dress = mat(mix(darken(t, 0.4), 0x3a3450, 0.4), 'cloth', { bump: 0.4 });
  const linen = mat(0xe8e6f0, 'cloth', { bump: 0.4 });
  const x = 58;
  k.gown(dress, x, 74, 148, 14, 40, 0, 7, 8);
  for (let i = 0; i < 9; i++) k.B(dust, x + (i - 4) * 10, 142 + (i % 2) * 3, 12 + (i % 3) * 4, 9, 7, 8);
  k.P(linen, 20, [[x - 11, 78], [x + 11, 78], [x + 20, 124], [x, 131], [x - 20, 124]], 4, 4);
  for (let i = 0; i < 5; i++) k.B(linen, x - 18 + i * 9, 125 + (i % 2 ? 3 : 1), 23, 5, 4.4, 4);
  k.L(linen, [[x - 14, 76, 14, 3.4], [x, 79, 24, 3.6], [x + 14, 76, 14, 3.4]]);
  k.B(dress, x, 64, 4, 18, 17, 13);
  k.both((d) => { k.B(linen, x + d * 18, 58, 8, 8, 8, 8); k.P(linen, 18, [[x + d, 50], [x + d * 10, 50], [x + d * 8, 59], [x + d * 2, 55]], 2, 2); });
  // arms of dust: one with a feather duster
  k.L(dress, [[x + 20, 62, 8, 6.4], [x + 34, 72, 14, 6], [x + 42, 62, 22, 5]]);
  k.L(mat(0x6a4426, 'wood'), [[x + 40, 74, 26, 2.4], [x + 50, 36, 26, 2.4]], { straight: true });
  for (let i = 0; i < 9; i++) { const a = -2.6 + i * 0.27; k.L(mat(i % 2 ? 0xd8b0c8 : 0xb88aa8, 'feather', { size: 4 }), [[x + 50, 36, 26 + (i % 3), 4], [x + 50 + Math.cos(a) * 12, 34 + Math.sin(a) * 14, 28 + (i % 3), 5], [x + 50 + Math.cos(a) * 20, 38 + Math.sin(a) * 25, 24, 1.4]]); }
  k.B(dust, x + 43, 60, 30, 6, 6, 6);
  k.L(dress, [[x - 20, 62, 8, 6.4], [x - 32, 82, 12, 6], [x - 26, 96, 22, 5]]), k.B(dust, x - 25, 100, 26, 6, 6, 6);
  for (const q of [-4, 0, 4]) k.L(dust, [[x - 25 + q, 102, 30, 2.4], [x - 26 + q * 1.5, 111, 30, 1]]);
  // head: a ball of fluff under a mob cap
  k.B(dust, x, 34, 10, 18, 18, 15);
  for (let i = 0; i < 7; i++) k.L(dust, [[x + (i - 3) * 4.6, 44, 18, 4], [x + (i - 3) * 6.6, 55 - Math.abs(i - 3), 18, 1]]);
  k.B(linen, x, 17, 10, 19, 13, 15);
  for (let i = 0; i < 8; i++) k.B(linen, x + (i - 3.5) * 6, 26 + Math.abs(i - 3.5) * 1, 26 - Math.abs(i - 3.5) * 2.6, 4.6, 4.4, 4.4);
  k.L(mat(0x6a4a9a, 'cloth'), [[x - 18, 21, 16, 2.4], [x, 20, 27, 2.6], [x + 18, 21, 16, 2.4]]);
  const p = k.render({ soften: 1, limit: 2.4 });
  k.eye(x - 7, 38, 4, 4, 0xb8e0ff, 0, 1.6), k.eye(x + 7, 38, 4, 4, 0xb8e0ff, 0, 1.6);
  p.ellipse(x, 47, 3, 2, 0x201830);
  for (const [a, b, c, e] of [[x - 34, 120, x - 26, 126], [x + 26, 116, x + 34, 124]]) p.line(a, b, c, e, 0x8a86a8);
  k.mist(132, 152, 0.6);
  k.motes(16, [mix(t, 0xffffff, 0.4)], 150, 0.2);
  return k.out();
}

/** A scarecrow off its pole (and, in darker cloth, the grooms who never left the stable). */
function scarecrow(t: RGB): Drawn {
  const k = new Kit(160, 164, [2, 4]);
  const coat = mat(t, 'cloth', { bump: 1 });
  const dark = mat(darken(t, 0.4), 'cloth', { bump: 0.9 });
  const straw = mat(0xe0b850, 'fur', { size: 4, bump: 1.3 });
  const sack = mat(0xc8a878, 'cloth', { bump: 1.2 });
  const wood = mat(0x7a5636, 'wood', { bump: 1.2 });
  const x = 76;
  const tuft = (X: number, Y: number, a: number, n = 6, L = 14, z = 14) => { for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * 0.24; k.L(straw, [[X, Y, z, 2.6], [X + Math.cos(b) * L * (0.8 + k.rnd() * 0.4), Y + Math.sin(b) * L * (0.8 + k.rnd() * 0.4), z + (i % 2) * 2, 0.8]]); } };
  // broken pole still through the sleeves
  k.L(wood, [[8, 62, -4, 4], [148, 54, -4, 4]], { straight: true });
  // legs, one peg
  k.L(dark, [[x - 10, 106, 0, 10], [x - 16, 128, 4, 8.4], [x - 14, 144, 4, 7.4]]), tuft(x - 14, 146, 1.57, 7, 13, 6);
  k.L(dark, [[x + 11, 106, 0, 10], [x + 15, 126, 4, 8]]), tuft(x + 15, 128, 1.57, 6, 9, 8);
  k.L(wood, [[x + 15, 124, 2, 4], [x + 18, 157, 4, 3.4]], { straight: true });
  // ragged coat
  k.P(coat, -2, [[x - 24, 56], [x + 24, 56], [x + 28, 100], [x + 34, 124], [x + 20, 118], [x + 12, 130], [x, 116], [x - 12, 130], [x - 20, 118], [x - 34, 124], [x - 28, 100]], 8, 10);
  k.B(coat, x, 78, 4, 25, 28, 16);
  k.L(dark, [[x, 58, 20, 2], [x + 2, 114, 18, 2]]);
  k.L(mat(0xb89a60, 'wood', { bump: 1.4 }), [[x - 25, 95, 14, 3], [x, 99, 24, 3.4], [x + 25, 95, 14, 3]]), k.L(mat(0xb89a60, 'wood'), [[x + 6, 99, 26, 2.4], [x + 11, 113, 24, 1.6]]);
  const patch = mat(0xa84a3a, 'cloth', { bump: 1 });
  k.P(patch, 17, [[x - 19, 74], [x - 7, 72], [x - 6, 85], [x - 18, 87]], 1.5, 1.5), k.P(mat(0x4a6aa0, 'cloth', { bump: 1 }), 12, [[x + 10, 104], [x + 21, 105], [x + 20, 114], [x + 11, 113]], 1.5, 1.5);
  // arms and straw hands, one with a sickle
  k.L(coat, [[x - 22, 62, 8, 10], [x - 42, 66, 10, 9], [x - 54, 78, 16, 8.4]]), tuft(x - 57, 82, 2.0, 7, 16, 20);
  k.L(coat, [[x + 22, 62, 8, 10], [x + 44, 62, 10, 9], [x + 56, 52, 16, 8.4]]), tuft(x + 59, 48, -0.9, 6, 13, 20);
  k.L(wood, [[x + 60, 60, 26, 3], [x + 62, 30, 26, 2.8]], { straight: true });
  k.L(mat(0xa8b0c0, 'metal', { gloss: 0.8 }), [[x + 62, 30, 28, 3.4], [x + 54, 10, 28, 4], [x + 34, 6, 28, 3.6], [x + 22, 20, 28, 0.8]]);
  // sack head, rope collar, hat
  tuft(x, 54, 1.57, 11, 15, 16);
  k.B(sack, x, 38, 12, 18, 19, 15);
  k.L(mat(0xb89a60, 'wood'), [[x - 13, 54, 16, 2.4], [x, 57, 26, 2.8], [x + 13, 54, 16, 2.4]]);
  k.s.groove([[x + 2, 22], [x + 4, 34]], 1.6, 1.2);
  const hat = mat(mix(0x5a4430, t, 0.25), 'cloth', { bump: 1 });
  k.L(hat, [[x - 32, 30, 10, 4], [x - 14, 26, 24, 6], [x, 26, 28, 6], [x + 14, 24, 24, 6], [x + 33, 20, 10, 4]]);
  k.L(hat, [[x, 24, 14, 17], [x + 3, 8, 12, 11], [x + 12, 0, 8, 6]]);
  k.L(patch, [[x - 16, 19, 22, 3], [x, 20, 32, 3], [x + 17, 16, 22, 3]]);
  tuft(x - 16, 32, 2.2, 4, 10, 20), tuft(x + 16, 30, 0.9, 4, 10, 20);
  const p = k.render({ soften: 1, limit: 2.4 });
  k.eye(x - 7, 38, 4, 3.6, 0xffa030, 0.35, 1.8), k.eye(x + 7, 38, 4, 3.6, 0xffa030, -0.35, 1.8);
  // stitched grin
  const G: P2[] = [[x - 12, 45], [x - 6, 49], [x, 50], [x + 6, 49], [x + 12, 44]];
  for (let i = 0; i < 4; i++) p.line(...G[i], ...G[i + 1], INK, 2);
  for (let i = -5; i <= 5; i++) p.line(x + i * 2.2, 46 - Math.abs(i) * 0.3, x + i * 2.2, 52 - Math.abs(i) * 0.6, 0x3a2418);
  for (const [a, b] of [[-19, 76], [-19, 82], [-6, 75], [-6, 81], [-14, 72], [-13, 87]]) p.line(x + a - 1, b, x + a + 1, b, 0xe8d8b0);
  return k.out();
}

export const HD8: Record<string, HdArt> = {
  wray, paintedlord, paintedlady, codex, morvaneshadow, briarheart, firstkeeper, gallowscrow, weepingsuit, lanternthief, dustmaid, scarecrow,
};
