/**
 * Bosses of chapters 2 to 6 that used to borrow a common foe's body: sculpted for themselves. Keyed by the foe's id, not by its art.
 * Each takes the tint the rules give it, which is the cue for its weak spot where that moves.
 */
import { darken, lighten, mix, type RGB } from '../../core/engine/pixel';
import { boneMat, type Drawn, type HdArt } from './mon1';
import { GOLD, INK, Kit, glass, mat } from './monkit';
import { hash, type Mat, type P2, type P4 } from './monsculpt';

const BLACK = mat(0x140e1e, 'smooth');
const WOOD = mat(0x6a4426, 'wood', { bump: 1.1 });

/** Ser Grimmald: a knight who went down for the Dusk Shard and came back up with it in his chest. */
function grimmald(t: RGB): Drawn {
  const k = new Kit(230, 236, [4, 6]);
  const plate = mat(mix(t, 0x4a4660, 0.5), 'metal', { bump: 1.1, gloss: 0.7, range: 1.35 });
  const deep = mat(mix(darken(t, 0.35), 0x201a30, 0.4), 'metal', { bump: 1.1, gloss: 0.4 });
  const trim = mat(0xa88a58, 'metal', { bump: 0.5, gloss: 0.9 });
  const cloth = mat(0x6a1c34, 'cloth', { bump: 0.6 });
  const steel = mat(0xa0a4c0, 'metal', { bump: 0.8, gloss: 1 });
  const horn = boneMat(0xb8a890);
  const dusk = 0xb060ff;
  const x = 104;
  // a cloak in rags
  k.P(cloth, -26, [[x - 40, 62], [x + 40, 60], [x + 66, 130], [x + 78, 206], [x + 60, 196], [x + 50, 218], [x + 28, 200], [x + 6, 216], [x - 14, 200], [x - 36, 222], [x - 48, 198], [x - 70, 212], [x - 60, 128]], 10, 9);
  for (const [a, b, c] of [[-28, -60, 205], [-12, -30, 208], [18, 40, 208], [32, 68, 200]]) k.L(cloth, [[x + a, 72, -20, 8], [x + (a + b) / 2, 140, -17, 8], [x + b, c, -18, 3]]);
  // legs
  k.both((d) => {
    k.L(deep, [[x + d * 18, 134, 0, 16], [x + d * 28, 168, 4, 13]]);
    k.L(plate, [[x + d * 28, 170, 8, 13], [x + d * 32, 206, 6, 11]]);
    k.B(plate, x + d * 28, 168, 16, 13, 12, 11), k.S(trim, x + d * 28, 166, 26, 6, x + d * 32, 148);
    k.L(deep, [[x + d * 32, 214, 8, 12], [x + d * 46, 220, 16, 8]]), k.S(plate, x + d * 48, 219, 18, 6, x + d * 62, 222);
    k.L(trim, [[x + d * 32 - 12, 186, 16, 2.2], [x + d * 31, 190, 21, 2.2], [x + d * 32 + 12, 186, 16, 2.2]]);
  });
  // skirt of plates
  k.both((d) => { for (let i = 0; i < 3; i++) k.P(i % 2 ? deep : plate, 10 + i * 4, [[x + d * (6 + i * 2), 124 + i * 9], [x + d * (34 - i * 2), 122 + i * 9], [x + d * (40 - i * 2), 142 + i * 9], [x + d * (8 + i), 146 + i * 9]], 4, 4); });
  k.P(cloth, 20, [[x - 9, 126], [x + 9, 126], [x + 12, 176], [x + 3, 190], [x, 178], [x - 6, 188], [x - 12, 170]], 4, 5);
  // cuirass, split open round the shard
  k.B(plate, x, 92, 2, 42, 40, 28);
  k.P(plate, 18, [[x - 34, 62], [x + 34, 62], [x + 40, 88], [x + 24, 118], [x, 126], [x - 24, 118], [x - 40, 88]], 14, 16);
  k.L(trim, [[x - 36, 64, 24, 3], [x, 72, 36, 3.4], [x + 36, 64, 24, 3]]);
  k.L(trim, [[x - 28, 118, 22, 4], [x, 128, 34, 5], [x + 28, 118, 22, 4]]);
  k.B(BLACK, x, 96, 27, 14, 19, 12);
  k.shard(glass(dusk, { glow: 0.62 }), x, 112, 40, 9, x + 2, 76, 0.8);
  for (const [a, b, c, e] of [[-14, 84, -5, 90], [-15, 100, -5, 99], [14, 82, 6, 88], [15, 102, 6, 100], [-10, 112, -3, 106], [10, 112, 4, 106]]) k.S(plate, x + a, b, 42, 4, x + c, e);
  // greatsword, point down before him, both hands on the hilt
  k.P(steel, 48, [[x + 54, 92], [x + 74, 92], [x + 73, 204], [x + 64, 222], [x + 55, 204]], 5, 6);
  k.L(deep, [[x + 64, 96, 56, 2.4], [x + 64, 196, 55, 2]], { straight: true });
  k.S(plate, x + 56, 92, 52, 7, x + 34, 82, 0.1), k.S(plate, x + 72, 92, 52, 7, x + 96, 82, -0.1), k.B(trim, x + 64, 92, 56, 9, 8, 6);
  k.L(WOOD, [[x + 64, 88, 50, 4], [x + 64, 48, 50, 4]], { straight: true }), k.B(trim, x + 64, 43, 51, 7, 7, 6);
  // arms
  k.L(deep, [[x - 42, 74, 8, 14], [x - 40, 108, 26, 12], [x + 6, 84, 50, 10], [x + 50, 74, 54, 9]]);
  k.L(plate, [[x - 40, 104, 28, 13], [x - 6, 92, 48, 11], [x + 42, 76, 56, 9.6]]);
  k.L(deep, [[x + 44, 72, 8, 14], [x + 66, 92, 16, 12], [x + 68, 66, 46, 9]]), k.L(plate, [[x + 68, 92, 26, 12], [x + 68, 68, 48, 10]]);
  for (const [a, b] of [[56, 74], [62, 62]]) { k.B(deep, x + a + 6, b, 58, 10, 7, 7); for (let i = 0; i < 4; i++) k.L(plate, [[x + a, b - 5 + i * 3.4, 63, 2.3], [x + a + 13, b - 4 + i * 3.4, 63, 2.1]]); }
  // pauldrons, horned
  k.both((d) => {
    for (let i = 2; i >= 0; i--) k.B(i % 2 ? deep : plate, x + d * (44 + i * 5), 64 + i * 10, 16 - i * 3, 23 - i * 2, 15, 18);
    k.S(horn, x + d * 46, 54, 26, 8, x + d * 74, 22, d * 0.16), k.S(horn, x + d * 58, 62, 22, 6, x + d * 86, 46, d * 0.16);
    k.L(trim, [[x + d * 26, 62, 30, 2.4], [x + d * 46, 74, 34, 2.6], [x + d * 64, 66, 26, 2.2]]);
  });
  // the helm: a beaked great helm between two broken horns
  k.B(deep, x, 48, 12, 20, 18, 16);
  k.P(plate, 24, [[x - 20, 22], [x, 10], [x + 20, 22], [x + 23, 42], [x + 12, 60], [x, 70], [x - 12, 60], [x - 23, 42]], 9, 13);
  k.L(trim, [[x, 8, 32, 3], [x + 1, 34, 44, 3], [x, 68, 36, 2.4]]);
  k.S(horn, x - 18, 24, 26, 8, x - 34, -6, -0.35), k.S(horn, x + 18, 24, 26, 8, x + 24, 4, 0.2);
  for (const i of [-1, 0, 1]) k.S(steel, x + i * 9, 14, 30, 3.6, x + i * 12, 0 - (i ? 0 : 4));
  const p = k.render({ soften: 1, limit: 2.6, rim: 0xc0a0ff });
  k.both((d) => { p.poly([[x + d * 3, 40], [x + d * 18, 35], [x + d * 17, 41], [x + d * 4, 45]], INK); for (let i = 6; i < 16; i++) k.lit(x + d * i, 41 - i * 0.24, i > 8 && i < 13 ? 0xffffff : 0xd090ff), k.lit(x + d * i, 42 - i * 0.24, 0x9040e0); });
  for (let j = 0; j < 3; j++) for (const i of [-8, -4, 4, 8]) p.rect(x + i, 50 + j * 5, 1, 3, INK);
  for (const [a, b, c, e] of [[-16, 84, -36, 72], [-16, 104, -34, 112], [16, 80, 34, 70], [16, 106, 30, 116]]) k.ember([[x + a, b], [x + (a + c) / 2, (b + e) / 2 + 3], [x + c, e]], dusk);
  for (let y = 104; y < 200; y += 12) k.lit(x + 64, y, dusk), k.lit(x + 63, y + 1, dusk), k.lit(x + 65, y + 1, 0xe8c8ff), k.lit(x + 64, y + 2, dusk);
  k.wash(x, 96, 40, dusk, 0.9);
  k.motes(18, [dusk, 0xe0b0ff], 200);
  return k.out();
}

/** The Barrow Warden: the first king's guard, dead a long while and still on watch. */
function warden(t: RGB): Drawn {
  const k = new Kit(214, 230, [4, 6]);
  const bronze = mat(mix(t, 0xa87840, 0.4), 'metal', { bump: 1.2, gloss: 0.6, range: 1.3 });
  const verd = mat(0x4a8a78, 'metal', { bump: 1.4, gloss: 0.3 });
  const bone = boneMat(0xd8ccb0);
  const hide = mat(0x5a4838, 'fur', { bump: 1, size: 6 });
  const mail = mat(0x4a4a50, 'scale', { size: 5 });
  const fire = 0x60ffb8;
  const x = 108;
  // bearskin behind
  k.P(hide, -20, [[x - 50, 66], [x + 48, 64], [x + 62, 130], [x + 58, 196], [x + 40, 186], [x + 24, 202], [x, 190], [x - 22, 204], [x - 42, 188], [x - 60, 198], [x - 64, 130]], 12, 12);
  // legs: shin bones in greaves
  k.both((d) => {
    k.L(bone, [[x + d * 16, 132, 0, 8], [x + d * 24, 160, 6, 6], [x + d * 26, 200, 4, 5.4]]);
    k.B(bone, x + d * 24, 162, 10, 9, 8, 8);
    k.P(bronze, 10, [[x + d * 16, 168], [x + d * 36, 166], [x + d * 34, 202], [x + d * 20, 204]], 5, 7);
    k.L(verd, [[x + d * 26, 170, 22, 2], [x + d * 27, 200, 19, 2]]);
    k.L(bone, [[x + d * 26, 206, 8, 7], [x + d * 40, 211, 14, 4.6]]); for (const q of [0, 5, 10]) k.S(bone, x + d * (34 + q * 0.6), 208 + q * 0.4, 15, 3, x + d * (46 + q * 0.4), 211 + q * 0.4);
  });
  k.P(mail, 6, [[x - 30, 112], [x + 30, 112], [x + 40, 160], [x + 20, 168], [x, 160], [x - 20, 168], [x - 40, 160]], 8, 8);
  k.P(mat(0x7a2a28, 'cloth', { bump: 0.6 }), 16, [[x - 12, 118], [x + 12, 118], [x + 16, 172], [x + 6, 184], [x, 174], [x - 8, 184], [x - 15, 170]], 4, 5);
  // ribs under an old breastplate
  k.B(BLACK, x, 92, 0, 30, 32, 18);
  k.L(bone, [[x, 60, 8, 6], [x, 118, 10, 7]]);
  k.both((d) => { for (let i = 0; i < 5; i++) k.L(bone, [[x + d * 3, 76 + i * 9, 18, 3.6], [x + d * 26, 78 + i * 9, 14, 4], [x + d * 30, 86 + i * 8, 0, 2.6]]); });
  k.P(bronze, 20, [[x - 34, 62], [x + 34, 62], [x + 36, 84], [x + 14, 92], [x + 4, 86], [x - 16, 94], [x - 36, 84]], 9, 10);
  k.ring(verd, x, 76, 33, 9, 9, 2.6), k.B(verd, x, 76, 34, 4);
  k.L(bronze, [[x - 32, 118, 16, 6], [x, 126, 26, 7], [x + 32, 118, 16, 6]]), k.ring(bronze, x, 124, 34, 10, 9, 3.4);
  // shield arm: a great round shield with a spiral
  k.L(bone, [[x - 40, 76, 8, 7], [x - 56, 104, 14, 6], [x - 58, 126, 22, 5]]);
  k.B(WOOD, x - 62, 128, 24, 40, 44, 10), k.ring(bronze, x - 62, 128, 34, 38, 42, 4.6), k.B(bronze, x - 62, 128, 34, 12, 13, 9);
  const sp: P4[] = [];
  for (let i = 0; i < 26; i++) { const a = i * 0.5; const r = 14 + i * 0.8; sp.push([x - 62 + Math.cos(a) * r, 128 + Math.sin(a) * r * 1.1, 36, 2]); }
  k.L(verd, sp, { straight: true });
  for (let i = 0; i < 8; i++) k.B(bronze, x - 62 + Math.cos(i * 0.785) * 37, 128 + Math.sin(i * 0.785) * 41, 39, 3.4);
  // spear arm
  k.L(bone, [[x + 40, 76, 8, 7], [x + 58, 100, 16, 6], [x + 66, 82, 30, 5.4]]), k.P(bronze, 24, [[x + 52, 92], [x + 66, 96], [x + 74, 78], [x + 62, 72]], 4, 5);
  k.L(WOOD, [[x + 56, 214, 34, 4], [x + 76, 20, 34, 4]], { straight: true });
  k.shard(bronze, x + 76, 26, 38, 11, x + 80, -22, 0.8), k.S(bronze, x + 70, 26, 38, 6, x + 56, 14, 0.2), k.S(bronze, x + 82, 26, 38, 6, x + 96, 16, -0.2);
  k.L(mat(0x7a2a28, 'cloth'), [[x + 74, 36, 40, 3.4], [x + 90, 54, 36, 5], [x + 86, 76, 34, 1.4]]);
  k.hand(bone, x + 68, 80, 40, 7, 3.1, { len: 1.7, spread: 0.5 });
  // shoulders and collar
  k.both((d) => { for (let i = 1; i >= 0; i--) k.B(bronze, x + d * (40 + i * 7), 62 + i * 11, 14 - i * 4, 20 - i * 2, 13, 15); k.L(verd, [[x + d * 26, 62, 26, 2.2], [x + d * 40, 72, 30, 2.4], [x + d * 58, 66, 22, 2]]); k.S(bone, x + d * 46, 54, 24, 6, x + d * 58, 34, d * 0.2); });
  for (let i = -4; i <= 4; i++) k.L(hide, [[x + i * 9, 56 + Math.abs(i), 22, 7], [x + i * 10, 74 - Math.abs(i) * 2, 28, 1.6]]);
  // skull in a crested helm
  k.B(bone, x, 36, 14, 19, 20, 17), k.B(bone, x, 52, 18, 13, 9, 11);
  k.P(bronze, 26, [[x - 22, 32], [x - 19, 12], [x, 2], [x + 19, 12], [x + 22, 32], [x + 5, 30], [x + 4, 46], [x - 4, 46], [x - 5, 30]], 6, 8);
  k.both((d) => k.P(bronze, 24, [[x + d * 14, 34], [x + d * 23, 30], [x + d * 21, 56], [x + d * 14, 60]], 4, 5));
  k.L(verd, [[x - 21, 28, 32, 2.2], [x, 24, 38, 2.4], [x + 21, 28, 32, 2.2]]);
  k.both((d) => k.S(boneMat(0xc8b890), x + d * 19, 16, 22, 8, x + d * 44, -12, d * -0.28));
  const p = k.render({ soften: 1, limit: 2.6 });
  k.both((d) => k.eye(x + d * 9, 38, 5, 4.4, fire, d * 0.14, 2));
  p.rect(x - 9, 53, 18, 6, INK); for (let i = -4; i <= 4; i++) p.rect(x + i * 2, 53, 1, 5, 0xe8dcc0), p.px(x + i * 2, 55, INK);
  for (const [a, b, w, h] of [[-8, 104, 6, 26], [6, 108, 7, 30], [0, 112, 5, 22]]) k.flame(x + a, b, w, h, fire, 0, a);
  k.wash(x, 94, 34, fire, 0.8), k.wash(x, 38, 22, fire, 0.5);
  k.motes(16, [fire, 0xc0ffe0], 200);
  return k.out();
}

/** The Glass Sentinel: panes from the gallery that stood up. It turns the colour of the light inside it. */
function glasssentinel(t: RGB): Drawn {
  const k = new Kit(236, 236, [4, 6]);
  const hot = ((t >> 16) & 255) > 180;
  const g1 = glass(mix(t, 0xffffff, 0.12), { gloss: 1.2 });
  const g2 = glass(mix(t, 0x20183a, 0.32), { gloss: 1 });
  const g3 = glass(mix(t, hot ? 0xffd080 : 0xa0e8ff, 0.5), { gloss: 1.3, glow: 0.42 });
  const lead = mat(0x34303e, 'metal', { bump: 0.6, gloss: 0.5 });
  const x = 116;
  const core = hot ? 0xffa030 : 0x80e0ff;
  // panes standing behind it like a broken window
  for (const [a, b, c, e, w] of [[-34, 86, -74, 6, 15], [-16, 74, -36, -14, 14], [34, 86, 76, 8, 15], [16, 74, 38, -12, 14], [0, 70, 2, -22, 13]]) k.shard(Math.abs(a) > 20 ? g2 : g1, x + a, b, -26, w, x + c, e, 0.6);
  // legs
  k.both((d) => {
    k.shard(g2, x + d * 24, 134, 0, 20, x + d * 42, 186, 0.7);
    k.gem(g1, x + d * 38, 170, 12, 15, 13, 6), k.shard(g1, x + d * 40, 166, 8, 19, x + d * 46, 222, 0.8);
    k.P(g2, 14, [[x + d * 24, 206], [x + d * 60, 204], [x + d * 72, 220], [x + d * 22, 222]], 6, 8, { slope: [-0.1, 0] });
    k.L(lead, [[x + d * 24, 186, 20, 3], [x + d * 44, 192, 28, 3], [x + d * 60, 186, 20, 3]]);
  });
  // body: a rose window
  k.gem(g2, x, 100, 2, 58, 54, 8, 0.7, 0.39);
  k.ring(lead, x, 96, 36, 36, 34, 5);
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.2; k.shard(i % 2 ? g1 : g3, x + Math.cos(a) * 8, 96 + Math.sin(a) * 8, 32, 9, x + Math.cos(a) * 33, 96 + Math.sin(a) * 31, 0.7); k.L(lead, [[x + Math.cos(a + 0.39) * 8, 96 + Math.sin(a + 0.39) * 8, 42, 1.8], [x + Math.cos(a + 0.39) * 34, 96 + Math.sin(a + 0.39) * 32, 38, 2]], { straight: true }); }
  k.gem(glass(core, { glow: 0.8 }), x, 96, 44, 12, 12, 8);
  k.P(g1, 24, [[x - 26, 134], [x + 26, 134], [x + 14, 162], [x, 170], [x - 14, 162]], 7, 9);
  // shoulders and arms: one a blade, one a fist
  k.both((d) => { k.gem(g1, x + d * 66, 70, 14, 27, 24, 7); for (const [a, b] of [[12, -44], [26, -30], [0, -40]]) k.shard(d * a > 10 ? g3 : g1, x + d * (62 + a * 0.6), 58, 18, 7, x + d * (66 + a), 58 + b, 0.8); });
  k.shard(g2, x - 74, 82, 10, 17, x - 92, 132, 0.7), k.gem(g1, x - 92, 128, 16, 14, 13, 6), k.shard(g1, x - 92, 122, 18, 16, x - 84, 172, 0.8), k.gem(g2, x - 84, 176, 26, 21, 18, 7, 0.9);
  for (const q of [-12, -3, 6, 15]) k.shard(g1, x - 86 + q, 182, 34, 5.4, x - 82 + q * 1.3, 204, 0.8);
  k.shard(g2, x + 74, 82, 10, 17, x + 90, 124, 0.7), k.gem(g1, x + 90, 122, 16, 14, 13, 6), k.shard(g3, x + 90, 116, 24, 17, x + 104, 214, 0.9), k.L(lead, [[x + 72, 132, 34, 3.4], [x + 91, 140, 42, 3.6], [x + 108, 130, 34, 3.4]]);
  // the head
  k.gem(g2, x, 42, 20, 22, 26, 6, 0.8, 0.52), k.shard(g1, x, 56, 34, 9, x, 18, 0.9);
  k.L(lead, [[x - 20, 36, 34, 2.6], [x, 42, 46, 2.8], [x + 20, 36, 34, 2.6]]);
  const p = k.render({ soften: 0, contrast: 1.1 });
  k.both((d) => k.eye(x + d * 10, 46, 5.6, 3, core, d * -0.3, 1.4));
  if (hot) for (const [a, b, c, e] of [[-40, 70, -14, 116], [24, 62, 44, 112], [-90, 126, -80, 170], [30, 140, 44, 200], [-44, 150, -36, 196], [80, 60, 92, 118]]) k.ember([[x + a, b], [x + (a + c) / 2 + 5, (b + e) / 2 - 4], [x + (a + c) / 2 - 3, (b + e) / 2 + 5], [x + c, e]], 0xff8030);
  void p;
  k.wash(x, 96, 60, core, 0.7);
  k.motes(16, [core, 0xffffff], 200);
  return k.out();
}

/** The Hollow Queen: a moon moth crowned under the hill; when the moon turns, so does she. */
function hollowqueen(t: RGB): Drawn {
  const k = new Kit(286, 232, [4, 6]);
  const dark = ((t >> 8) & 255) < 110;
  const wing = mat(t, 'scale', { size: 5, bump: 0.7, range: 1.2 });
  const hem = mat(darken(t, 0.4), 'scale', { size: 5, bump: 0.7 });
  const pale = mat(mix(t, dark ? 0x8a78b8 : 0xf0f0ff, 0.6), 'scale', { size: 5, bump: 0.5 });
  const gown = mat(dark ? 0x3a3058 : 0xd4d4f0, 'cloth', { bump: 0.35 });
  const skin = mat(dark ? 0xa8a0c8 : 0xd8d4ec, 'skin', { bump: 0.2, shade: 0.5 });
  const hair = mat(dark ? 0x5a4a80 : 0xf0ecff, 'fur', { bump: 0.7 });
  const fluff = mat(dark ? 0x6a5a98 : 0xf4f0ff, 'fur', { bump: 0.9, size: 5 });
  const silver = mat(0xc8d0e8, 'metal', { gloss: 1.2, bump: 0.3 });
  const moon = dark ? 0xc060ff : 0xa8e0ff;
  const x = 138;
  // four wings, moon-marked, with long tails
  k.both((d) => {
    const w = (a: number, b: number): P2 => [x + d * a, b];
    k.P(hem, -16, [w(8, 106), w(50, 112), w(92, 130), w(112, 160), w(100, 176), w(108, 214), w(94, 222), w(84, 184), w(58, 178), w(30, 150), w(10, 126)], 9, 6);
    k.P(wing, -13, [w(12, 110), w(50, 118), w(84, 134), w(100, 158), w(88, 170), w(58, 168), w(32, 144)], 8, 6);
    k.P(hem, -8, [w(8, 96), w(20, 56), w(52, 22), w(96, 2), w(132, 4), w(126, 28), w(134, 54), w(118, 78), w(118, 102), w(84, 116), w(40, 114)], 9, 7);
    k.P(wing, -5, [w(12, 94), w(26, 60), w(56, 30), w(96, 12), w(122, 14), w(116, 34), w(122, 54), w(106, 74), w(104, 94), w(78, 106), w(40, 106)], 8, 7);
    k.B(pale, x + d * 82, 52, 0, 22, 22, 8), k.B(hem, x + d * 82, 52, 5, 15, 15, 6), k.B(mat(moon, 'smooth', { glow: 0.75 }), x + d * 86, 50, 8, 9.4, 9.4, 5);
    k.B(pale, x + d * 68, 142, -8, 13, 13, 6), k.B(mat(moon, 'smooth', { glow: 0.6 }), x + d * 70, 141, -4, 6, 6, 4);
    for (const [a, b, r] of [[30, 58, 2.6], [58, 32, 2.6], [100, 14, 2]]) void r, k.L(silver, [[x + d * 14, 92, 4, 2.4], [x + d * (a + 8) * 0.7, (b + 92) / 2, 4, 1.8], [x + d * a * 1.05, b, 3, 1]]);
    for (const [a, b] of [[122, 28], [124, 62], [110, 88], [84, 108]]) k.L(silver, [[x + d * 16, 96, 3, 2], [x + d * (a * 0.6), 90 + (b - 90) * 0.4, 3, 1.5], [x + d * a, b, 2, 0.8]]);
  });
  // hair down to the ground, gown of moonlight
  k.both((d) => { k.L(hair, [[x + d * 14, 52, 0, 11], [x + d * 28, 92, -2, 11], [x + d * 24, 140, 0, 9], [x + d * 42, 184, 2, 3]]); });
  k.gown(gown, x, 112, 224, 15, 48, 2, 9, 9);
  k.P(pale, 22, [[x - 7, 114], [x + 7, 114], [x + 17, 176], [x + 6, 206], [x, 194], [x - 6, 206], [x - 17, 176]], 4, 4);
  k.B(gown, x, 96, 8, 18, 22, 13);
  k.P(silver, 20, [[x - 14, 82], [x, 90], [x + 14, 82], [x + 10, 104], [x, 118], [x - 10, 104]], 4, 4), k.gem(glass(moon, { glow: 0.7 }), x, 98, 26, 5, 6.4, 6);
  for (let i = -4; i <= 4; i++) k.L(fluff, [[x + i * 6, 70 + Math.abs(i) * 1.6, 18, 8], [x + i * 8, 84 + Math.abs(i) * 1.4, 20, 2]]);
  // arms: one open, one with a crescent staff
  k.L(skin, [[x - 22, 80, 12, 6], [x - 42, 104, 20, 5], [x - 58, 92, 30, 4]]), k.hand(skin, x - 60, 88, 32, 4.4, -1.9, { len: 2.6, spread: 0.3 });
  k.L(skin, [[x + 22, 80, 12, 6], [x + 40, 106, 24, 5], [x + 56, 104, 36, 4]]);
  k.L(silver, [[x + 50, 220, 36, 2.6], [x + 62, 46, 36, 2.6]], { straight: true });
  k.L(silver, [[x + 56, 48, 38, 2], [x + 44, 32, 40, 5], [x + 50, 12, 40, 6], [x + 70, 4, 40, 4.6], [x + 84, 14, 40, 0.8]]), k.B(mat(moon, 'smooth', { glow: 0.85 }), x + 65, 28, 40, 8, 8, 7);
  k.hand(skin, x + 58, 103, 42, 4.6, 0, { len: 1.6, spread: 0.6 });
  // head
  k.B(hair, x, 42, 8, 21, 21, 15);
  k.L(skin, [[x, 72, 14, 5], [x, 58, 16, 6]]), k.B(skin, x, 47, 17, 13.5, 15.5, 13);
  k.both((d) => { k.L(hair, [[x + d * 2, 30, 30, 5], [x + d * 12, 38, 28, 5.4], [x + d * 15, 58, 22, 3.4]]); k.L(fluff, [[x + d * 7, 26, 22, 2.4], [x + d * 18, 6, 18, 3.4], [x + d * 40, -6, 12, 1.4]]); for (let i = 0; i < 5; i++) k.L(fluff, [[x + d * (11 + i * 6), 18 - i * 5.4, 18, 1.4], [x + d * (15 + i * 6), 26 - i * 5, 18, 0.6]]); });
  for (const [a, h] of [[-12, 12], [-6, 17], [0, 24], [6, 17], [12, 12]]) k.shard(silver, x + a, 30, 32, 3.4, x + a * 1.3, 30 - h, 0.9);
  k.L(silver, [[x - 14, 32, 30, 2.4], [x, 29, 35, 2.8], [x + 14, 32, 30, 2.4]]), k.gem(glass(moon, { glow: 0.8 }), x, 28, 38, 3.6, 4.4, 6);
  const p = k.render({ soften: 1, limit: 2.4, rim: 0xd0e0ff });
  k.both((d) => { p.poly([[x + d * 3, 47], [x + d * 10, 44], [x + d * 10, 49], [x + d * 4, 50]], INK); for (let i = 4; i < 9; i++) k.lit(x + d * i, 47, i === 6 ? 0xffffff : moon), k.lit(x + d * i, 48, moon); p.line(x + d * 3, 43, x + d * 11, 40, darken(t, 0.5)); });
  p.line(x - 3, 56, x + 3, 56, dark ? 0x5a2858 : 0x8a6a98), p.px(x, 57, dark ? 0x5a2858 : 0x8a6a98);
  k.wash(x + 65, 28, 34, moon, 0.7);
  k.motes(30, [moon, 0xffffff, mix(t, 0xffffff, 0.4)], 210);
  return k.out();
}

/** The Drowned Keeper: he went down with the light and still carries it. */
function drownedkeeper(t: RGB): Drawn {
  const k = new Kit(226, 238, [4, 6]);
  const coat = mat(mix(t, 0x2a4a5a, 0.35), 'cloth', { bump: 0.5, gloss: 0.4 });
  const deep = mat(mix(darken(t, 0.45), 0x102030, 0.4), 'cloth', { bump: 0.5 });
  const skin = mat(mix(t, 0xb8d8c8, 0.62), 'skin', { bump: 0.8, gloss: 0.6 });
  const kelp = mat(0x4a7a3c, 'skin', { bump: 0.7, gloss: 0.7 });
  const barn = boneMat(0xc8c4b0);
  const brass = GOLD(0xb08a48);
  const rope = mat(0xa89468, 'wood');
  const x = 106;
  // the coat, dragging water with it
  k.gown(deep, x, 110, 222, 28, 62, -8, 9, 12);
  k.both((d) => k.P(coat, 6, [[x + d * 2, 104], [x + d * 32, 98], [x + d * 44, 150], [x + d * 60, 214], [x + d * 44, 206], [x + d * 32, 220], [x + d * 14, 160]], 8, 9));
  k.both((d) => { for (const [a, b] of [[18, 40], [30, 54]]) k.L(coat, [[x + d * (a - 4), 108, 17, 7], [x + d * (a + 6), 160, 20, 8], [x + d * b, 210, 14, 4]]); });
  k.B(coat, x, 86, 4, 38, 42, 25);
  k.P(deep, 24, [[x - 10, 62], [x + 10, 62], [x + 7, 118], [x - 7, 118]], 4, 5);
  k.both((d) => { k.P(coat, 24, [[x + d * 4, 64], [x + d * 30, 58], [x + d * 28, 84], [x + d * 8, 104]], 6, 6); for (let i = 0; i < 4; i++) k.B(brass, x + d * 15, 90 + i * 14, 32 - i, 3.4); });
  k.L(rope, [[x - 32, 116, 18, 5], [x, 124, 32, 6], [x + 32, 116, 18, 5]]), k.L(rope, [[x + 6, 124, 36, 4], [x + 14, 146, 34, 4], [x + 8, 164, 32, 2]]);
  // kelp and barnacles
  for (const [a, b, c, e, f] of [[-34, 64, -48, 100, 142], [30, 60, 40, 108, 150], [-14, 120, -22, 160, 198], [22, 128, 26, 170, 204]]) k.L(kelp, [[x + a, b, 28, 4], [x + c, e, 30, 5], [x + (a + c) / 2, f, 26, 1]]);
  for (const [a, b, r] of [[-30, 74, 6], [-22, 82, 4.4], [-36, 86, 4], [28, 98, 5], [34, 90, 4], [-34, 170, 6], [-42, 180, 4.6], [38, 186, 6], [30, 194, 4]]) k.B(barn, x + a, b, 28, r, r * 0.9, r), k.B(BLACK, x + a, b - 1, 29 + r * 0.6, r * 0.45, r * 0.4, 3);
  // left arm raises the lantern
  k.L(coat, [[x - 36, 70, 8, 16], [x - 62, 86, 18, 13], [x - 70, 54, 34, 11]]), k.L(brass, [[x - 80, 58, 40, 3], [x - 70, 62, 46, 3], [x - 60, 58, 40, 3]]);
  k.hand(skin, x - 71, 42, 38, 7, -1.6, { len: 1.9, spread: 0.4 });
  k.ring(brass, x - 72, 36, 48, 10, 9, 2.6);
  k.B(brass, x - 72, 48, 48, 17, 6, 10), k.S(brass, x - 72, 44, 48, 9, x - 72, 34), k.B(brass, x - 72, 88, 48, 18, 6.4, 11);
  k.B(mat(0xb0ffe0, 'smooth', { glow: 0.95 }), x - 72, 68, 44, 13, 18, 9);
  for (const i of [-14, -5, 5, 14]) k.L(brass, [[x - 72 + i, 50, 56 - Math.abs(i) * 0.6, 2], [x - 72 + i * 1.05, 87, 56 - Math.abs(i) * 0.6, 2]], { straight: true });
  // right arm leans on an anchor's shank
  k.L(coat, [[x + 36, 70, 8, 16], [x + 60, 100, 18, 13], [x + 72, 116, 34, 11]]), k.L(brass, [[x + 62, 116, 42, 3], [x + 73, 122, 46, 3], [x + 84, 116, 40, 3]]);
  const iron = mat(0x5a6a70, 'metal', { bump: 1.6, gloss: 0.4 });
  k.ring(iron, x + 80, 106, 44, 10, 10, 4), k.L(iron, [[x + 80, 116, 42, 6], [x + 82, 214, 42, 7]], { straight: true }), k.L(iron, [[x + 60, 134, 43, 5], [x + 101, 132, 43, 5]], { straight: true });
  k.L(iron, [[x + 46, 188, 42, 2], [x + 56, 210, 43, 8], [x + 82, 220, 45, 9], [x + 106, 210, 43, 8], [x + 116, 188, 42, 2]]);
  k.hand(skin, x + 79, 124, 48, 8, 1.2, { len: 1.8, spread: 0.4 });
  k.L(kelp, [[x + 84, 136, 50, 4], [x + 92, 160, 50, 5], [x + 78, 184, 50, 1.4]]);
  // head: sou'wester, beard of weed, one dead eye
  k.B(skin, x, 42, 16, 19, 22, 17), k.B(skin, x + 1, 46, 32, 5, 7, 6);
  k.L(mat(mix(t, 0x9ab8a8, 0.4), 'skin', { gloss: 0.6 }), [[x - 14, 56, 24, 6], [x, 60, 34, 7], [x + 14, 56, 24, 6]]);
  for (let i = -5; i <= 5; i++) k.L(i % 2 ? kelp : mat(0x7a9a80, 'skin', { gloss: 0.7 }), [[x + i * 3.4, 56 + Math.abs(i), 30 - Math.abs(i), 5], [x + i * 5 + (i % 2) * 3, 78, 36 - Math.abs(i), 4.6], [x + i * 5.4 - (i % 3) * 3, 98 + (i % 3) * 7 - Math.abs(i) * 3, 34, 1]]);
  k.B(deep, x, 28, 14, 38, 9, 26), k.B(coat, x, 20, 14, 23, 19, 20), k.L(deep, [[x - 34, 30, 22, 4], [x, 36, 42, 5], [x + 34, 30, 22, 4]]);
  k.L(brass, [[x - 22, 24, 26, 2], [x, 28, 36, 2.2], [x + 22, 24, 26, 2]]), k.B(barn, x + 14, 14, 30, 5, 4.4, 4);
  const p = k.render({ soften: 1, limit: 2.6, rim: 0xa0fff0 });
  k.eye(x - 8, 43, 4.6, 3.4, 0x90ffd8, 0.14, 2), k.eye(x + 9, 43, 4.6, 3.4, 0x90ffd8, -0.14, 2);
  void p;
  k.wash(x - 72, 68, 58, 0xa0ffe0, 1), k.motes(12, [0xb0ffe8, 0x70d0e0], 220);
  k.mist(206, 224, 0.7);
  return k.out();
}

/** Thornmaw: a thicket with a throat. */
function thornmaw(t: RGB): Drawn {
  const k = new Kit(262, 218, [4, 6]);
  const vine = mat(mix(t, 0x4a6a30, 0.35), 'wood', { bump: 1.1, range: 1.3 });
  const old = mat(mix(t, 0x4a3420, 0.6), 'wood', { bump: 1.3 });
  const leaf = mat(mix(t, 0x5a9a3a, 0.6), 'skin', { bump: 0.6, gloss: 0.4 });
  const thorn = boneMat(0xd8b890);
  const gum = mat(0xa02c4a, 'goo', { gloss: 1.1 });
  const rose = mat(0xc83050, 'cloth', { bump: 0.4, size: 4 });
  const x = 126;
  const bramble = (pts: P4[], m = vine, n = 6) => { k.L(m, pts); for (let i = 0; i < n; i++) { const f = ((i + 0.5) / n) * (pts.length - 1); const j = Math.floor(f); const q = f - j; const [a, b] = [pts[j], pts[j + 1]]; const px = a[0] + (b[0] - a[0]) * q; const py = a[1] + (b[1] - a[1]) * q; const r = a[3] + (b[3] - a[3]) * q; const an = Math.atan2(b[1] - a[1], b[0] - a[0]) + (i % 2 ? 1.57 : -1.57); k.S(thorn, px + Math.cos(an) * r * 0.7, py + Math.sin(an) * r * 0.7, a[2] + r * 0.4, r * 0.42 + 1, px + Math.cos(an + 0.4) * (r + 11), py + Math.sin(an + 0.4) * (r + 11)); } };
  // creepers reared up behind, one with a rose
  bramble([[x - 58, 130, -20, 14], [x - 96, 96, -18, 11], [x - 104, 46, -16, 8], [x - 74, 14, -14, 5], [x - 52, 26, -12, 2]], vine, 9);
  bramble([[x + 58, 130, -20, 14], [x + 98, 90, -18, 11], [x + 100, 40, -16, 8], [x + 72, 16, -14, 5]], vine, 8);
  bramble([[x - 20, 70, -20, 10], [x - 30, 26, -20, 8], [x - 6, 0, -18, 5], [x + 18, 6, -16, 2]], old, 6);
  for (let i = 0; i < 9; i++) k.B(rose, x + 70 + Math.cos(i * 0.9) * 9, 16 + Math.sin(i * 0.9) * 8, -8 + (i % 3) * 3, 7, 5, 6, i, i);
  k.B(rose, x + 70, 15, 2, 6, 6, 7);
  // the body: a knot of roots
  k.B(old, x, 124, -6, 78, 66, 38, 0);
  for (let i = 0; i < 9; i++) { const f = (i - 4) / 4; k.L(i % 2 ? vine : old, [[x + f * 20, 62 + Math.abs(f) * 14, 18, 12], [x + f * 74, 96, 22 - Math.abs(f) * 12, 13], [x + f * 86, 150, 18 - Math.abs(f) * 8, 13], [x + f * 66, 188, 22, 11]]); }
  // the maw, upright petals of wood with teeth
  const [mx, my, rw, rh] = [x, 118, 58, 46];
  k.B(BLACK, mx, my, 20, rw, rh, 24), k.ring(gum, mx, my, 39, rw - 4, rh - 4, 7), k.ring(vine, mx, my, 40, rw + 6, rh + 6, 10);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + 0.1; const L = 16 + (i % 3) * 7; const [c, s] = [Math.cos(a), Math.sin(a)]; k.S(thorn, mx + c * (rw - 2), my + s * (rh - 2), 50, 5.4, mx + c * (rw - 4 - L), my + s * (rh - 4 - L * 0.9), i % 2 ? 0.08 : -0.08); }
  k.L(gum, [[mx - 14, my + 34, 42, 12], [mx + 6, my + 20, 50, 11], [mx + 22, my + 28, 58, 8], [mx + 34, my + 46, 64, 5], [mx + 30, my + 62, 62, 1.4]]);
  // brows of bark
  k.both((d) => { k.L(old, [[x + d * 14, 66, 34, 8], [x + d * 40, 58, 34, 10], [x + d * 64, 68, 24, 7]]); k.S(thorn, x + d * 44, 52, 34, 6, x + d * 58, 28, d * 0.2), k.S(thorn, x + d * 30, 54, 36, 5, x + d * 34, 34, d * 0.2); });
  // rooty legs with leaves
  for (const [a, b, c, e] of [[-70, 160, -108, 206], [-44, 176, -58, 212], [-14, 182, -18, 214], [18, 182, 26, 214], [46, 176, 64, 210], [72, 160, 112, 204]]) bramble([[x + a, b, 20, 15], [x + (a + c) / 2, (b + e) / 2 - 4, 28, 11], [x + c, e, 26, 4]], a % 4 ? vine : old, 4);
  for (const [a, b, r] of [[-82, 104, 0.4], [-90, 118, 1.2], [84, 100, 2.6], [92, 116, 2], [-40, 46, -1.2], [44, 44, -1.8], [-64, 186, 0.8], [70, 184, 2.3], [4, 48, -1.6]]) k.B(leaf, x + a, b, 26, 13, 6.4, 5, r, r);
  const p = k.render({ soften: 1, limit: 3 });
  k.both((d) => { k.eye(x + d * 34, 74, 7.6, 4.2, 0xf0ff50, d * -0.35, 2); k.eye(x + d * 54, 80, 3.6, 2.6, 0xf0ff50, d * -0.2, 1.4); });
  for (const [a, b] of [[-20, 30], [6, 40], [24, 24]]) p.line(mx + a, my + b, mx + a + 1, my + b + 9, 0xe8f0a0);
  k.motes(14, [0xd8f060, 0x90d050], 200);
  return k.out();
}

/** The Hoarwraith: a bishop of the frozen chapel, under its own icicles. */
function hoarwraith(t: RGB): Drawn {
  const k = new Kit(232, 244, [4, 6]);
  const cracked = ((t >> 8) & 255) < 120;
  const shroud = mat(mix(t, 0x6888b0, 0.25), 'cloth', { bump: 0.7 });
  const deep = mat(mix(darken(t, 0.45), 0x283858, 0.4), 'cloth', { bump: 0.7 });
  const ice = glass(cracked ? 0x9a78e0 : 0x90d8ff, { glow: 0.3 });
  const bone = boneMat(0xd8dce8);
  const silver = mat(0xb8c4d8, 'metal', { gloss: 1, bump: 0.6 });
  const cold = cracked ? 0xd080ff : 0x80f0ff;
  const x = 112;
  // back spines of ice, a broken halo
  for (const [a, b, w] of [[-78, 10, 9], [-50, -14, 10], [-22, -24, 9], [24, -24, 9], [52, -12, 10], [80, 14, 9]]) k.shard(ice, x + a * 0.42, 74, -22, w, x + a, b, 0.7);
  k.ring(silver, x, 40, -14, 46, 46, 3.6, 3.5, 8.6);
  // robe floating into rags
  k.gown(deep, x, 108, 230, 26, 66, -8, 9, 26);
  k.gown(shroud, x, 100, 214, 24, 48, 6, 8, 26);
  k.P(mat(cracked ? 0x5a3a88 : 0x3868a8, 'cloth', { bump: 0.4 }), 26, [[x - 10, 80], [x + 10, 80], [x + 13, 182], [x + 5, 196], [x, 186], [x - 5, 196], [x - 13, 182]], 4, 5);
  for (let i = 0; i < 4; i++) k.gem(silver, x, 104 + i * 21, 34, 5, 6, 4, 0.8, 0);
  k.B(shroud, x, 84, 4, 38, 34, 24);
  // mantle hung with icicles
  k.P(shroud, 18, [[x - 50, 70], [x - 26, 54], [x + 26, 54], [x + 50, 70], [x + 46, 92], [x + 20, 102], [x, 96], [x - 20, 102], [x - 46, 92]], 10, 10);
  for (let i = -6; i <= 6; i++) k.shard(ice, x + i * 7.6, 90 + (6 - Math.abs(i)) * 1.2, 30, 3.6, x + i * 8, 108 + (Math.abs(i * 7) % 5) * 5, 0.9);
  k.L(silver, [[x - 48, 72, 28, 3], [x, 66, 36, 3.4], [x + 48, 72, 28, 3]]);
  // sleeves and claws; a censer on a chain, a crook of ice
  k.L(shroud, [[x - 44, 76, 10, 17], [x - 74, 106, 20, 17], [x - 84, 104, 30, 14]]), k.P(deep, 14, [[x - 96, 96], [x - 66, 104], [x - 60, 134], [x - 78, 162], [x - 84, 142], [x - 98, 152]], 7, 8);
  k.hand(bone, x - 90, 100, 34, 7, 3.5, { claw: ice, len: 2.6, spread: 0.36 });
  k.chain(silver, [[x - 92, 104, 42, 0], [x - 90, 146, 42, 0]], 3.2);
  k.B(silver, x - 90, 162, 42, 14, 14, 11), k.S(silver, x - 90, 152, 42, 9, x - 90, 138), k.L(silver, [[x - 103, 162, 50, 2.4], [x - 90, 166, 55, 2.6], [x - 77, 162, 50, 2.4]]), k.B(silver, x - 90, 177, 42, 8, 4, 6);
  k.L(shroud, [[x + 44, 76, 10, 17], [x + 70, 100, 20, 16], [x + 80, 90, 32, 13]]), k.P(deep, 14, [[x + 60, 94], [x + 94, 86], [x + 100, 130], [x + 88, 120], [x + 78, 152], [x + 64, 126]], 7, 8);
  k.L(mat(0x8898b0, 'wood', { gloss: 0.5 }), [[x + 74, 232, 38, 4.4], [x + 88, 40, 38, 4]], { straight: true });
  for (const [a, b, c, e, w] of [[88, 44, 96, -10, 8], [86, 44, 64, 14, 6], [92, 40, 118, 16, 6], [88, 50, 70, 40, 4.4], [90, 50, 112, 44, 4.4]]) k.shard(ice, x + a, b, 44, w, x + c, e, 0.9);
  k.hand(bone, x + 83, 88, 46, 7, 0.4, { len: 1.8, spread: 0.45 });
  // hood and face: a long skull under a mitre of ice
  k.B(deep, x, 40, 6, 27, 32, 20), k.L(shroud, [[x - 24, 66, 18, 8], [x - 25, 36, 18, 8], [x, 10, 20, 9], [x + 25, 36, 18, 8], [x + 24, 66, 18, 8]]);
  k.B(BLACK, x, 42, 18, 18, 24, 8), k.B(bone, x, 38, 20, 14, 14, 11), k.B(bone, x, 54, 21, 9, 11, 9);
  for (const [a, b] of [[-14, 2], [-7, -10], [0, -20], [7, -10], [14, 2]]) k.shard(ice, x + a, 22, 32, 5, x + a * 1.4, b, 0.9);
  k.L(silver, [[x - 18, 24, 32, 3], [x, 20, 38, 3.4], [x + 18, 24, 32, 3]]);
  const p = k.render({ soften: 1, limit: 2.6, rim: 0xd8f4ff });
  k.both((d) => k.eye(x + d * 6.4, 40, 4.4, 4, cold, d * 0.2, 1.6));
  p.poly([[x - 1, 46], [x + 2, 46], [x + 3, 50], [x - 2, 50]], INK), p.ellipse(x, 57, 4, 5, INK);
  for (const i of [-3, -1, 1, 3]) p.rect(x + i, 53, 1, 2, 0xe8ecf8), p.rect(x + i, 60, 1, 2, 0xe8ecf8);
  k.flame(x - 90, 164, 6, 16, cold, 6, 3);
  if (cracked) for (const [a, b, c, e] of [[-26, 72, -40, 96], [20, 70, 36, 98], [-20, 130, -34, 190], [18, 124, 30, 176]]) k.ember([[x + a, b], [x + (a + c) / 2 + 4, (b + e) / 2], [x + c, e]], 0xc070ff);
  k.wash(x - 90, 160, 32, cold, 0.8), k.wash(x, 44, 28, cold, 0.6);
  k.mist(196, 230, 0.8), k.motes(34, [0xffffff, cold], 230);
  return k.out();
}

/** Bellshade: the bell of a drowned church, and whoever still pulls the rope. */
function bellshade(t: RGB): Drawn {
  const k = new Kit(226, 240, [4, 6]);
  const veil = mat(mix(t, 0x6a5890, 0.3), 'cloth', { bump: 0.7 });
  const deep = mat(darken(mix(t, 0x3a2c58, 0.4), 0.35), 'cloth', { bump: 0.7 });
  const bronze = mat(0x9a7a48, 'metal', { bump: 1.4, gloss: 0.7, range: 1.35 });
  const verd = mat(0x5a8a7a, 'metal', { bump: 1.5, gloss: 0.3 });
  const bone = boneMat(0xc8c0d0);
  const eye = 0xffd070;
  const x = 110;
  // veils
  k.gown(deep, x, 120, 234, 34, 64, -14, 9, 30);
  k.gown(veil, x, 124, 222, 28, 46, 0, 8, 34);
  // four long arms: two hold the bell up, two pull ropes
  k.both((d) => {
    k.L(deep, [[x + d * 30, 128, -6, 13], [x + d * 78, 108, -2, 10], [x + d * 92, 56, 6, 7]]), k.L(bone, [[x + d * 90, 62, 10, 5], [x + d * 92, 40, 12, 4]]), k.hand(bone, x + d * 92, 36, 14, 6, -1.57, { claw: bone, len: 2.6, spread: 0.34 });
    k.L(veil, [[x + d * 28, 138, 10, 13], [x + d * 58, 164, 22, 11], [x + d * 74, 148, 34, 8]]), k.P(veil, 14, [[x + d * 40, 148], [x + d * 78, 142], [x + d * 82, 176], [x + d * 70, 170], [x + d * 58, 196], [x + d * 46, 176]], 6, 7);
    k.hand(bone, x + d * 78, 142, 38, 6.4, d > 0 ? -0.8 : -2.3, { claw: bone, len: 2.4, spread: 0.36 });
    k.L(mat(0xa89468, 'wood'), [[x + d * 60, 22, 4, 2.6], [x + d * 76, 84, 24, 2.6], [x + d * 78, 146, 44, 2.6], [x + d * 88, 204, 36, 2.6]]), k.B(mat(0xa89468, 'fur'), x + d * 88, 210, 36, 5, 8, 4);
  });
  // the yoke
  k.L(WOOD, [[x - 66, 20, -4, 8], [x, 10, 0, 10], [x + 66, 20, -4, 8]]), k.both((d) => k.L(verd, [[x + d * 20, 6, 8, 3], [x + d * 18, 26, 14, 3]]));
  // the bell for a head and chest
  k.ring(bronze, x, 18, 12, 11, 10, 5);
  for (let i = 0; i < 28; i++) { const f = i / 27; const y = 32 + f * 94; const r = f < 0.12 ? 24 + f * 90 : f < 0.7 ? 35 + (f - 0.12) * 20 : 46.6 + (f - 0.7) ** 1.5 * 100; k.B(i === 8 || i === 9 || i > 25 ? verd : bronze, x, y, 0, r, 5, r * 0.62); }
  k.B(BLACK, x, 130, 20, 52, 8, 20);
  k.L(verd, [[x - 38, 56, 22, 2.4], [x, 62, 34, 2.6], [x + 38, 56, 22, 2.4]]), k.L(verd, [[x - 54, 114, 26, 3], [x, 124, 42, 3.4], [x + 54, 114, 26, 3]]);
  // clapper like a tongue
  k.L(bronze, [[x + 2, 122, 34, 5], [x + 10, 146, 42, 6]]), k.B(bronze, x + 12, 156, 44, 12, 12, 11);
  const p = k.render({ soften: 1, limit: 3 });
  // a face the metal remembers
  k.both((d) => { p.poly([[x + d * 6, 80], [x + d * 24, 72], [x + d * 25, 84], [x + d * 9, 90]], INK); k.eye(x + d * 16, 81, 5.4, 3.8, eye, d * -0.35, 1.2); });
  p.poly([[x - 17, 100], [x - 8, 96], [x, 99], [x + 8, 96], [x + 17, 100], [x + 12, 112], [x, 116], [x - 12, 112]], INK);
  for (const i of [-12, -6, 0, 6, 12]) p.poly([[x + i - 3, 98 + Math.abs(i) * 0.1], [x + i + 3, 98 + Math.abs(i) * 0.1], [x + i, 106]], 0xd8b878);
  k.ember([[x + 26, 34], [x + 20, 52], [x + 32, 66], [x + 28, 74]], 0xc080ff), k.ember([[x - 44, 96], [x - 34, 104], [x - 38, 116]], 0xc080ff);
  k.wash(x, 84, 34, eye, 0.6);
  k.mist(204, 236, 0.85), k.motes(18, [0xc090ff, eye], 220);
  return k.out();
}

interface Beast { mane: 'ice' | 'smoke' | 'bone'; eyes: number; eye: RGB; sabre: boolean; bulk: number }
/** Great wolves, half again the size of a horse: three of them, each gone wrong in its own way. */
const beast = (o: Beast): HdArt => (t) => {
  const k = new Kit(270, 196, [4, 6]);
  const fur = mat(t, 'fur', { bump: 1.15, size: 6, range: 1.2 });
  const back = mat(mix(darken(t, 0.35), o.mane === 'ice' ? 0x5888c0 : 0x201830, 0.35), 'fur', { bump: 1.1, size: 6 });
  const pale = mat(mix(lighten(t, 0.4), o.mane === 'smoke' ? 0x6a5a90 : 0xf0f0f4, 0.5), 'fur', { bump: 0.8, size: 5 });
  const claw = boneMat(o.mane === 'smoke' ? 0x8a80a0 : 0xe0d8c8);
  const tooth = boneMat(0xf4ecd8);
  const ice = glass(0x78c8f8, { glow: 0.3 });
  const b = o.bulk;
  const leg = (pts: P4[], m: Mat) => {
    k.L(m, pts);
    const [x, y, z] = pts[pts.length - 1];
    k.B(m, x + 6, y + 3, z + 4, 13, 8, 10);
    for (const q of [0, 6, 12]) k.S(claw, x + 6 + q, y + 5 + (q === 6 ? 2 : 0), z + 11, 3, x + 14 + q * 1.1, y + 11, 0.1);
  };
  // far legs
  leg([[74, 112, -18, 19 * b], [58, 140, -18, 12], [74, 160, -18, 8], [66, 174, -18, 7.4]], back);
  leg([[176, 112, -18, 17 * b], [196, 138, -18, 11], [190, 172, -18, 8]], back);
  // tail
  k.L(fur, [[46, 88, -6, 10], [22, 78, -8, 15], [6, 92, -8, 12], [-2, 116, -8, 2]]);
  for (let i = 0; i < 5; i++) k.L(back, [[36 - i * 7, 78 + i * 3, 0, 7], [20 - i * 6, 94 + i * 8, 0, 1.4]]);
  // body
  k.B(fur, 76, 100, 0, 42, 32 * b, 28, 3), k.B(fur, 120, 98, 0, 50, 29 * b, 27, 3), k.B(fur, 168, 94, 6, 43, 39 * b, 33, 2.6), k.B(pale, 172, 118, 14, 28, 20, 20, 1.7);
  if (o.mane === 'bone') {
    // the ribs show, and there is nothing in there but light
    k.B(BLACK, 116, 104, 22, 27, 20, 8);
    for (let i = 0; i < 5; i++) k.L(tooth, [[96 + i * 11, 84, 28, 3], [94 + i * 11, 104, 34, 3.2], [100 + i * 11, 124, 26, 2]]);
  }
  // near legs
  leg([[82, 108, 20, 26 * b], [60, 138, 26, 14], [82, 156, 26, 9], [74, 174, 26, 8]], fur);
  leg([[170, 112, 24, 20 * b], [160, 142, 28, 13], [172, 174, 28, 9]], fur);
  // neck, ruff
  k.L(fur, [[172, 86, 12, 34 * b], [196, 66, 20, 27]]);
  for (let i = 0; i < 16; i++) { const f = i / 15; const [px, py] = [66 + f * 128, 74 - f * 38 + Math.sin(f * 5) * 6]; const h = hash(i, 3); k.L(i % 2 ? back : fur, [[px + 6, py + 10, 6 + f * 8, 11], [px - 8, py - 4, 6 + f * 8, 7], [px - 24 - h * 10, py - 12 - h * 10, 3, 1]]); }
  for (let i = 0; i < 7; i++) k.L(pale, [[186 - i * 5, 86 + i * 5, 36 - i, 9], [184 - i * 6, 112 + i * 4, 40 - i, 1.6]]);
  if (o.mane === 'ice') {
    for (let i = 0; i < 9; i++) { const f = i / 8; k.shard(ice, 62 + f * 118, 76 - f * 34, 14, 7.4 - Math.abs(f - 0.5) * 4, 44 + f * 122 - (1 - f) * 6, 44 - f * 40 + (i % 2) * 10, 0.9); }
    for (const [a, c] of [[160, 104], [170, 114]]) k.shard(ice, a, c, 44, 5, a - 4, c + 28, 0.9);
  }
  // head: heavy brow, open jaws
  const [hx, hy] = [208, 58];
  k.B(fur, hx, hy, 24, 25, 23, 21, 3);
  k.L(fur, [[hx + 8, hy + 2, 30, 16], [hx + 28, hy + 8, 34, 12.4], [hx + 44, hy + 12, 34, 9]]);
  k.B(BLACK, hx + 24, hy + 25, 28, 20, 10, 9);
  k.L(pale, [[hx + 2, hy + 24, 26, 12], [hx + 20, hy + 39, 30, 8.4], [hx + 38, hy + 40, 30, 5]]);
  k.L(mat(0xb84a5a, 'goo'), [[hx + 8, hy + 31, 34, 6], [hx + 28, hy + 34, 37, 5]]);
  k.B(pale, hx - 12, hy + 14, 30, 15, 15, 12, 2.4);
  k.B(BLACK, hx + 50, hy + 9, 36, 6, 5, 6);
  k.P(back, 28, [[hx - 18, hy - 8], [hx - 32, hy - 48], [hx - 8, hy - 36], [hx + 6, hy - 12]], 7, 8, { dir: -1.8 }), k.P(fur, 18, [[hx + 4, hy - 16], [hx + 2, hy - 52], [hx + 18, hy - 34], [hx + 22, hy - 12]], 6, 7, { dir: -1.6 });
  k.L(back, [[hx + 2, hy - 12, 42, 6], [hx + 20, hy - 3, 46, 6], [hx + 30, hy + 2, 42, 3]]);
  for (const [a, l] of [[16, 9], [24, 7], [31, 8], [38, 10], [44, 14]] as const) k.S(o.sabre && a === 38 ? ice : tooth, hx + a, hy + 17, 42, o.sabre && a === 38 ? 5.4 : 3.2, hx + a + 1, hy + 17 + (o.sabre && a === 38 ? 40 : l));
  for (const a of [18, 26, 34]) k.S(tooth, hx + a, hy + 36, 40, 2.8, hx + a, hy + 26);
  if (o.mane === 'bone') k.P(tooth, 40, [[hx - 6, hy - 12], [hx + 14, hy - 14], [hx + 34, hy - 2], [hx + 50, hy + 6], [hx + 44, hy + 14], [hx + 20, hy + 13], [hx + 2, hy + 8]], 6, 8, { slope: [0.02, -0.06] });
  const p = k.render({ soften: 1, limit: 3.2, rim: o.mane === 'smoke' ? 0xb080ff : 0xc0d8ff });
  k.eye(hx + 16, hy - 1, 6.4, 3.8, o.eye, 0.3, 2.2);
  if (o.eyes > 1) for (const [a, c, r] of [[4, -9, 4], [27, 2, 3.4], [-8, 0, 3], [8, 9, 2.8], [-34, 26, 3], [-52, 12, 3.4], [-88, 30, 3], [-44, 46, 2.6]].slice(0, o.eyes - 1)) k.eye(hx + a, hy + c, r, r * 0.66, o.eye, 0.25, 1.4);
  if (o.mane === 'smoke') {
    for (let i = 0; i < 9; i++) { const f = i / 8; k.flame(70 + f * 124, 78 - f * 36, 13, 30 + (i % 3) * 8, 0x7a3ac8, -26, i); }
    for (const [a, c] of [[66, 182], [82, 184], [178, 184], [196, 180]]) k.flame(a, c + 3, 9, 17, 0x7a3ac8, -8, a);
    k.flame(6, 104, 12, 30, 0x7a3ac8, -18, 4), k.wash(130, 60, 60, 0x9048f0, 0.5), k.motes(22, [0xa060ff, 0xe0b0ff], 170);
  } else if (o.mane === 'bone') {
    for (const [a, c] of [[104, 122], [116, 124], [130, 122]]) k.flame(a, c, 7, 28, 0x80d0ff, 0, a);
    k.wash(116, 104, 34, 0x90d8ff, 0.9), k.motes(14, [0xa0e0ff], 170);
  } else {
    for (const [a, c] of [[hx + 58, hy + 28], [hx + 60, hy + 36]]) for (let i = 0; i < 9; i++) if (hash(i, c) < 0.6) k.lit(a + i * 1.4 - 14, c + Math.sin(i) * 3, 0xd0f0ff);
    k.motes(26, [0xffffff, 0xa0e0ff], 170);
  }
  void p;
  return k.out();
};

interface Shell { crown: 'coral' | 'salt' }
/** Two crabs that outgrew their beaches. */
const crabking = (o: Shell): HdArt => (t) => {
  const k = new Kit(272, 210, [4, 6]);
  const shell = mat(t, 'stone', { bump: 0.7, gloss: 0.5, range: 1.25 });
  const under = mat(mix(t, 0xf0dcc0, 0.6), 'skin', { bump: 0.8, gloss: 0.4 });
  const dark = mat(darken(t, 0.35), 'stone', { bump: 0.7, gloss: 0.4 });
  const tip = mat(mix(darken(t, 0.5), 0x2a1c28, 0.4), 'smooth', { gloss: 0.8 });
  const tooth = boneMat(0xf0e4cc);
  const x = 136;
  const salt = glass(0xe8f0ff, { gloss: 1.3 });
  const cor = [mat(0xe85a6a, 'skin', { bump: 0.8 }), mat(0xf0a050, 'skin', { bump: 0.8 }), mat(0xb868c8, 'skin', { bump: 0.8 })];
  // walking legs
  k.both((d) => { for (const [a, b, c, e, f, g, z] of [[62, 126, 104, 118, 124, 178, -14], [58, 138, 92, 144, 104, 194, -4], [48, 148, 72, 164, 78, 202, 8]]) { k.L(dark, [[x + d * a, b, z, 13], [x + d * c, e, z + 4, 11]]); k.L(shell, [[x + d * c, e, z + 5, 10], [x + d * (c + f) / 2 + d * 3, (e + g) / 2, z + 5, 7]]), k.S(tip, x + d * (c + f) / 2 + d * 3, (e + g) / 2, z + 6, 6.4, x + d * f, g, d * 0.1); } });
  // carapace
  k.B(under, x, 134, 4, 66, 36, 32);
  k.B(shell, x, 104, 4, 84, 48, 42);
  k.L(shell, [[x - 82, 112, 18, 9], [x - 44, 124, 40, 10], [x, 128, 48, 10], [x + 44, 124, 40, 10], [x + 82, 112, 18, 9]]);
  k.both((d) => { for (const [a, b, r] of [[84, 100, 8], [76, 82, 8], [60, 68, 8]]) k.S(tooth, x + d * a, b, 10, r, x + d * (a + 22), b - 12, d * 0.1); for (const [a, b] of [[20, 74], [46, 84], [30, 98], [62, 100]]) k.B(dark, x + d * a, b, 40 - a * 0.24, 8, 6, 6); });
  k.L(dark, [[x, 60, 24, 4], [x, 90, 46, 5], [x, 122, 50, 4]]);
  if (o.crown === 'coral') {
    const branch = (px: number, py: number, a: number, l: number, r: number, n: number, m: Mat) => { const [qx, qy] = [px + Math.cos(a) * l, py + Math.sin(a) * l]; k.L(m, [[px, py, 14, r], [qx, qy, 16, r * 0.8]]); if (n) branch(qx, qy, a - 0.5, l * 0.75, r * 0.75, n - 1, m), branch(qx, qy, a + 0.45, l * 0.7, r * 0.75, n - 1, m); else k.B(mat(mix(m.ramp[4], 0xffffff, 0.3), 'smooth'), qx, qy, 18, r); };
    [[-48, 68, -2.1, 1], [-26, 60, -1.8, 0], [0, 56, -1.57, 2], [28, 60, -1.3, 1], [50, 68, -1.05, 0]].forEach(([a, b, c, m]) => branch(x + a, b, c, a ? 21 : 26, 7, 2, cor[m]));
    for (const [a, b, c] of [[-60, 78, 1], [14, 66, 0], [-12, 68, 2], [62, 80, 2]]) k.B(cor[c], x + a, b, 34, 9, 7, 8);
  } else for (const [a, b, c, e, w] of [[-54, 70, -74, 30, 9], [-36, 64, -44, 8, 11], [-14, 60, -20, -10, 12], [10, 60, 12, 0, 11], [32, 64, 42, -6, 12], [54, 70, 76, 28, 9], [-26, 74, -34, 40, 8], [24, 74, 26, 38, 8]]) k.shard(b > 72 ? salt : glass(0xc0dcf8, { gloss: 1.2 }), x + a, b, b > 72 ? 36 : 14, w, x + c, e, 0.8);
  // mouth: plates and a proper set of teeth
  k.B(BLACK, x, 146, 26, 34, 14, 12);
  for (let i = -5; i <= 5; i++) k.S(tooth, x + i * 6, 136 + Math.abs(i) * 0.6, 42, 4, x + i * 5.6, 150 - Math.abs(i)), i % 2 && k.S(tooth, x + i * 6, 160 - Math.abs(i) * 0.8, 40, 3.6, x + i * 5.8, 148);
  k.both((d) => k.L(under, [[x + d * 38, 134, 30, 9], [x + d * 40, 152, 34, 8], [x + d * 22, 164, 38, 6]]));
  // eyes on stalks
  k.both((d) => { k.L(dark, [[x + d * 20, 108, 44, 6], [x + d * 24, 88, 54, 5]]), k.B(mat(0x201420, 'smooth', { gloss: 1.4 }), x + d * 25, 82, 56, 11, 11, 10); });
  // claws: a small one, and the great one
  const claw = (d: number, cx: number, cy: number, s: number, m: Mat) => {
    k.L(dark, [[x + d * 66, 122, 20, 14], [x + d * 98, 112, 30, 12 * s], [cx, cy + 34 * s, 40, 13 * s]]);
    k.B(m, cx, cy + 8 * s, 40, 27 * s, 31 * s, 19 * s);
    k.L(m, [[cx - d * 14 * s, cy - 8 * s, 44, 17 * s], [cx - d * 25 * s, cy - 36 * s, 46, 13 * s], [cx - d * 9 * s, cy - 62 * s, 46, 2]]);
    k.L(shell, [[cx + d * 15 * s, cy - 6 * s, 42, 13 * s], [cx + d * 24 * s, cy - 32 * s, 42, 9 * s], [cx + d * 7 * s, cy - 54 * s, 42, 1.6]]);
    for (let i = 0; i < 4; i++) k.S(tooth, cx - d * (12 - i * 1) * s, cy - (18 + i * 10) * s, 56, 4 * s, cx - d * (1 - i) * s, cy - (18 + i * 10) * s), k.S(tooth, cx + d * 14 * s, cy - (14 + i * 9) * s, 50, 3.4 * s, cx + d * 5 * s, cy - (16 + i * 9) * s);
    for (const [a, b] of [[-10, 14], [8, 20], [2, 2]]) k.B(dark, cx + a * s, cy + b * s, 40 + 17 * s, 5 * s, 4 * s, 4);
  };
  claw(-1, x - 104, 72, 0.72, shell), claw(1, x + 100, 74, 1.06, shell);
  const p = k.render({ soften: 1, limit: 3 });
  k.both((d) => k.eye(x + d * 26, 82, 5, 5, o.crown === 'salt' ? 0x80e8ff : 0xffe060, 0, 1));
  void p;
  k.motes(10, [0xffffff, 0xa0e0ff], 160);
  return k.out();
};

/** Gravewing: it nests in the oldest barrow, and wears it. */
function gravewing(t: RGB): Drawn {
  const k = new Kit(292, 206, [4, 6]);
  const pelt = mat(mix(t, 0x4a3a68, 0.3), 'fur', { bump: 1, size: 5 });
  const mem = mat(mix(t, 0x7a3a6a, 0.35), 'membrane', { bump: 1.2, range: 1.2 });
  const arm = mat(darken(mix(t, 0x3a3050, 0.4), 0.2), 'skin', { bump: 0.8, gloss: 0.3 });
  const bone = boneMat(0xd8d0c0);
  const x = 142;
  k.both((d) => {
    const w = (a: number, b: number): P2 => [x + d * a, b];
    // the sail, scalloped, torn
    k.P(mem, -14, [w(14, 78), w(44, 38), w(76, 8), w(104, 26), w(140, 66), w(128, 74), w(134, 116), w(116, 104), w(106, 142), w(90, 116), w(74, 160), w(56, 126), w(38, 162), w(20, 120)], 7, 6);
    k.L(arm, [w(16, 80), w(46, 40), w(76, 10)].map(([a, b], i): P4 => [a, b, -4, 9 - i * 2]));
    for (const [a, b, r] of [[141, 66, 3], [134, 116, 3], [106, 142, 3], [74, 160, 3.4], [38, 160, 3.4]]) k.L(arm, [[x + d * 75, 12, -5, r + 1], [x + d * (75 + a) * 0.52, (10 + b) * 0.46, -4, r], [x + d * a, b, -7, 0.8]]);
    k.S(bone, x + d * 76, 12, 0, 6, x + d * 86, -14, d * 0.2);
  });
  // legs folded under, claws
  k.both((d) => { k.L(pelt, [[x + d * 14, 138, 8, 13], [x + d * 24, 160, 14, 8]]), k.L(arm, [[x + d * 24, 160, 14, 6], [x + d * 22, 176, 18, 4.6]]); for (const q of [-9, 0, 9]) k.S(bone, x + d * 22 + q * 0.7, 176, 20, 3.6, x + d * 22 + q * 1.4, 192, 0.1); });
  // body with a coffin plate of bones on it
  k.B(pelt, x, 112, 4, 30, 42, 26);
  k.B(BLACK, x, 112, 20, 17, 26, 10);
  k.both((d) => { for (let i = 0; i < 5; i++) k.L(bone, [[x + d * 2, 92 + i * 10, 34, 3], [x + d * 16, 92 + i * 10, 30, 3.4], [x + d * 20, 100 + i * 9, 18, 2]]); }), k.L(bone, [[x, 88, 34, 3.6], [x, 136, 32, 3.4]]);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; k.L(pelt, [[x + Math.cos(a) * 14, 76 + Math.sin(a) * 8, 24, 10], [x + Math.cos(a) * 32, 80 + Math.sin(a) * 18, 18, 1.6]]); }
  // head: a horse's skull for a mask
  k.both((d) => { k.P(pelt, 6, [[x + d * 8, 40], [x + d * 40, 36], [x + d * 52, -8], [x + d * 30, 4], [x + d * 12, 20]], 6, 7), k.P(mem, 13, [[x + d * 16, 36], [x + d * 34, 32], [x + d * 46, 2], [x + d * 28, 14]], 4, -2); });
  k.B(pelt, x, 50, 12, 29, 27, 21);
  k.P(bone, 30, [[x - 22, 32], [x, 24], [x + 22, 32], [x + 21, 50], [x + 12, 64], [x + 10, 84], [x, 90], [x - 10, 84], [x - 12, 64], [x - 21, 50]], 8, 10);
  k.L(bone, [[x, 28, 42, 3], [x, 62, 46, 4], [x, 84, 44, 5]]);
  for (const q of [-8, -3, 3, 8]) k.S(bone, x + q, 84, 40, 3, x + q * 1.1, 98);
  const p = k.render({ soften: 1, limit: 3, rim: 0xc0a0ff });
  k.both((d) => { p.ellipse(x + d * 11, 48, 7, 8, INK), k.eye(x + d * 11, 49, 4.4, 4, 0xff5a70, 0, 0.6); p.ellipse(x + d * 4, 80, 2, 3.4, INK); });
  p.line(x + 4, 28, x + 9, 38, INK), p.line(x + 9, 38, x + 6, 44, INK);
  for (const a of [-6, 6]) k.flame(x + a, 132, 5, 24, 0x9a60ff, 0, a);
  k.wash(x, 112, 30, 0xa060ff, 0.8), k.motes(14, [0xb080ff, 0xffa0b0], 190);
  return k.out();
}

/** Old Smolder: a slime that ate a hearth a hundred years ago and never went out. */
function smolder(t: RGB): Drawn {
  const k = new Kit(238, 196, [4, 6]);
  const lava = mat(t, 'goo', { gloss: 1.2, range: 1.3, glow: 0.36 });
  const crust = mat(0x4a302c, 'stone', { bump: 1.4, range: 1.2 });
  const coal = mat(0x2c1e22, 'stone', { bump: 1.6, range: 1.2 });
  const iron = mat(0x5a5058, 'metal', { bump: 1.2, gloss: 0.5 });
  const x = 118;
  // the heap
  k.B(lava, x, 176, 0, 104, 18, 30), k.B(lava, x, 116, 0, 80, 76, 48), k.B(lava, x - 26, 146, 6, 74, 44, 40), k.B(lava, x + 34, 150, 4, 68, 40, 40);
  for (const [a, b, c, r] of [[-86, 160, 184, 14], [-52, 168, 190, 16], [12, 172, 192, 15], [58, 170, 190, 15], [92, 162, 184, 13]]) k.L(lava, [[x + a, b - 20, 30, r], [x + a * 1.06, c - 6, 26, r * 0.9]]);
  // crust floating on it, like armour and a cap
  for (const [a, b, rx, ry, r, z] of [[-52, 82, 26, 18, -0.7, 28], [54, 84, 26, 18, 0.7, 28], [-74, 122, 22, 22, 0.2, 24], [76, 124, 22, 22, -0.2, 24], [-40, 160, 25, 12, 0.1, 44], [44, 162, 27, 12, -0.1, 42], [0, 172, 18, 9, 0, 48], [0, 48, 40, 16, 0, 20], [-26, 58, 22, 14, -0.4, 26], [26, 58, 22, 14, 0.4, 26]]) void r, k.block(b % 3 ? crust : coal, x + a, b, z, rx, ry, a);
  // the hearth it ate: a grate, a poker, a kettle
  k.L(iron, [[x + 38, 60, 16, 4], [x + 66, 8, 10, 4]], { straight: true }), k.L(iron, [[x + 66, 8, 10, 4], [x + 76, 2, 10, 4], [x + 80, 12, 10, 2]]);
  k.B(iron, x - 40, 34, 14, 19, 15, 14), k.B(BLACK, x - 40, 24, 18, 13, 5, 8), k.ring(iron, x - 40, 22, 14, 17, 17, 2.4, 3.3, 6.1), k.S(iron, x - 54, 36, 18, 6, x - 72, 24, 0.2);
  for (const [a, h] of [[-12, 26], [8, 34], [24, 22]]) k.shard(coal, x + a, 44, 16, 9, x + a * 1.2, 44 - h, 0.8);
  // brows and a drooping moustache of ash
  k.both((d) => { k.L(coal, [[x + d * 10, 88, 48, 8], [x + d * 32, 80, 48, 9], [x + d * 48, 88, 40, 5]]); k.L(mat(0x9a8c88, 'fur', { bump: 1.1 }), [[x + d * 3, 120, 54, 8], [x + d * 24, 122, 54, 8], [x + d * 44, 140, 48, 6], [x + d * 52, 156, 44, 1.4]]); });
  const p = k.render({ soften: 2, limit: 3 });
  k.both((d) => k.eye(x + d * 26, 98, 10, 8, 0xffe070, d * -0.16, 3));
  k.both((d) => p.ellipse(x + d * 25, 99, 2.4, 4, INK));
  p.poly([[x - 26, 132], [x, 126], [x + 26, 132], [x + 18, 146], [x, 150], [x - 18, 146]], 0x4a0c08);
  for (let i = -20; i <= 20; i++) k.lit(x + i, 143 - Math.abs(i) * 0.3 + hash(i, 4) * 2, 0xffc040), k.lit(x + i, 144 - Math.abs(i) * 0.3 + hash(i, 4) * 2, 0xff8020);
  for (const [a, b, c, e] of [[-70, 66, -44, 100], [62, 68, 46, 104], [-88, 130, -56, 140], [86, 132, 60, 142], [-10, 44, 4, 62], [-60, 154, -20, 166], [24, 158, 66, 172]]) k.ember([[x + a, b], [x + (a + c) / 2 + 4, (b + e) / 2 - 3], [x + (a + c) / 2 - 2, (b + e) / 2 + 4], [x + c, e]], 0xffa030);
  for (const [a, b, w, h, l] of [[-10, 38, 10, 34, -4], [6, 32, 12, 42, 4], [22, 38, 9, 28, 6], [-62, 74, 8, 22, -6], [66, 74, 8, 24, 6], [-40, 26, 6, 18, 0]]) k.flame(x + a, b, w, h, 0xff7a20, l, a);
  k.motes(26, [0xffb040, 0xff6020, 0xffe080], 160);
  return k.out();
}

/** Tidemaw: what the grotto's deep end had been keeping. */
function tidemaw(t: RGB): Drawn {
  const k = new Kit(276, 226, [4, 6]);
  const skin = mat(t, 'skin', { bump: 1.2, gloss: 0.8, range: 1.25 });
  const deep = mat(mix(darken(t, 0.4), 0x102040, 0.3), 'skin', { bump: 1.2, gloss: 0.6 });
  const belly = mat(mix(t, 0xd8f0e0, 0.62), 'skin', { bump: 0.8, gloss: 0.6 });
  const fin = mat(mix(t, 0x30c0b0, 0.5), 'membrane', { bump: 1.2, gloss: 0.4 });
  const gum = mat(0x8a2c58, 'goo', { gloss: 1.2 });
  const tooth = boneMat(0xf0ecd8);
  const lure = 0xa0ffe0;
  const x = 132;
  // sail along the back, tail curling round behind
  k.P(fin, -26, [[x - 60, 70], [x - 78, 14], [x - 48, 36], [x - 36, -8], [x - 10, 28], [x + 10, -14], [x + 24, 28], [x + 52, 2], [x + 48, 44], [x + 72, 40], [x + 62, 80]], 8, 6);
  for (const [a, b, c] of [[-50, -76, 18], [-26, -36, -4], [4, 10, -10], [32, 50, 6], [50, 70, 42]]) k.L(deep, [[x + a, 72, -18, 5], [x + b, c, -20, 1.2]], { straight: true });
  k.L(deep, [[x + 62, 150, -26, 24], [x + 104, 160, -26, 16], [x + 128, 130, -26, 10], [x + 122, 100, -26, 6]]), k.P(fin, -24, [[x + 122, 110], [x + 96, 82], [x + 112, 84], [x + 122, 62], [x + 130, 84], [x + 142, 80], [x + 130, 112]], 5, 4);
  // body
  k.B(skin, x, 118, -4, 92, 70, 46), k.B(belly, x, 166, 14, 66, 34, 32), k.B(skin, x, 82, 4, 72, 44, 40);
  // gills and spots
  k.both((d) => { for (let i = 0; i < 3; i++) k.L(deep, [[x + d * (70 + i * 5), 96 + i * 4, 28 - i * 7, 3], [x + d * (78 + i * 5), 118 + i * 3, 22 - i * 6, 3.4], [x + d * (72 + i * 5), 138 + i * 2, 22 - i * 6, 2]]); for (const [a, b, r] of [[50, 56, 6], [62, 70, 5], [36, 48, 4.4]]) k.B(mat(mix(t, 0x80ffe8, 0.6), 'smooth', { gloss: 1, glow: 0.4 }), x + d * a, b, 34, r, r * 0.8, 4); });
  // side fins and webbed forefeet
  k.both((d) => {
    k.P(fin, 2, [[x + d * 74, 112], [x + d * 118, 84], [x + d * 112, 104], [x + d * 130, 118], [x + d * 114, 128], [x + d * 122, 148], [x + d * 88, 146]], 7, 6);
    for (const [a, b] of [[116, 86], [128, 118], [120, 146]]) k.L(deep, [[x + d * 74, 126, 10, 5], [x + d * a, b, 6, 1]], { straight: true });
    k.L(skin, [[x + d * 64, 150, 24, 24], [x + d * 82, 184, 34, 15], [x + d * 78, 204, 40, 11]]);
    k.P(fin, 38, [[x + d * 66, 200], [x + d * 88, 200], [x + d * 112, 214], [x + d * 90, 220], [x + d * 70, 222], [x + d * 48, 216]], 4, 4);
    for (const q of [-26, -6, 12, 32]) k.L(skin, [[x + d * 78, 204, 44, 6], [x + d * (78 + q), 216 - Math.abs(q) * 0.06, 46, 4]]), k.S(tooth, x + d * (78 + q), 216, 48, 3.4, x + d * (80 + q * 1.3), 223);
  });
  // the maw, wide as the body
  const [mx, my, rw, rh] = [x, 122, 66, 31];
  k.B(BLACK, mx, my, 24, rw, rh, 24), k.ring(gum, mx, my, 42, rw - 3, rh - 3, 6), k.ring(skin, mx, my, 40, rw + 5, rh + 5, 9);
  for (let i = 0; i < 13; i++) { const f = (i - 6) / 6; const w = Math.sqrt(1 - f * f * 0.92); k.S(tooth, mx + f * 62, my - rh * w + 2, 50, 4.6, mx + f * 57 + 2, my - rh * w + 15 + (i % 3) * 5 * w); k.S(tooth, mx + f * 60 + 4, my + rh * w - 2, 50, 4.8, mx + f * 56 + 3, my + rh * w - 17 - ((i + 1) % 3) * 6 * w); }
  k.L(gum, [[mx - 22, my + 20, 42, 9], [mx, my + 13, 48, 10], [mx + 24, my + 20, 42, 8]]);
  // eyes set wide, heavy lids; the lure
  k.both((d) => { k.B(skin, x + d * 46, 66, 34, 18, 16, 15), k.B(mat(0xf0c040, 'smooth', { gloss: 1.4 }), x + d * 48, 67, 42, 12, 11, 10), k.L(deep, [[x + d * 30, 64, 50, 5], [x + d * 46, 55, 56, 6], [x + d * 62, 62, 48, 4]]); });
  k.L(deep, [[x, 48, 36, 6], [x + 6, 14, 44, 4.4], [x + 40, -8, 50, 3], [x + 66, 14, 54, 2.4]]), k.B(mat(lure, 'smooth', { glow: 0.95 }), x + 68, 22, 56, 9.4, 10, 8);
  const p = k.render({ soften: 2, limit: 3, rim: 0xa0f0ff });
  k.both((d) => { p.ellipse(x + d * 49, 68, 3, 8, INK); k.lit(x + d * 46, 63, 0xffffff), k.lit(x + d * 47, 63, 0xffffff), k.lit(x + d * 46, 64, 0xffffff); });
  for (const [a, b, l] of [[-40, 26, 12], [-12, 32, 16], [30, 28, 10]]) p.line(mx + a, my + b, mx + a, my + b + l, 0xb0f0f0);
  k.wash(x + 68, 22, 40, lure, 0.8), k.motes(20, [lure, 0x80d0ff, 0xffffff], 210);
  return k.out();
}

export const BOSSES: Record<string, HdArt> = {
  grimmald, warden, glasssentinel, hollowqueen, drownedkeeper, thornmaw, hoarwraith, bellshade, gravewing, smolder, tidemaw,
  hollowfang: beast({ mane: 'bone', eyes: 1, eye: 0x80d8ff, sabre: false, bulk: 1 }),
  frostjaw: beast({ mane: 'ice', eyes: 1, eye: 0x60c8ff, sabre: true, bulk: 1.12 }),
  nightmare: beast({ mane: 'smoke', eyes: 7, eye: 0xff4a70, sabre: false, bulk: 1 }),
  saltjaw: crabking({ crown: 'salt' }),
  reefking: crabking({ crown: 'coral' }),
};
