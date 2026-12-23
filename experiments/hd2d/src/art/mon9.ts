/** Chapter 9's monsters, sculpted: the castle of Duskhold and everything that keeps it. */
import { darken, mix, type RGB } from '../../core/engine/pixel';
import { boneMat, type Drawn, type HdArt } from './mon1';
import { GOLD, INK, Kit, glass, mat } from './monkit';
import { type Mat, type P2, type P4 } from './monsculpt';

const BLACK = mat(0x120c1e, 'smooth');
const WOOD = mat(0x6a4426, 'wood', { bump: 1.1 });

/** The Chainwarden: a gaol that walks, with a keyhole for a face. */
function chainwarden(t: RGB): Drawn {
  const k = new Kit(246, 234, [3, 4]);
  const iron = mat(t, 'metal', { bump: 1, gloss: 0.5 });
  const dark = mat(darken(t, 0.42), 'metal', { bump: 1.1, gloss: 0.35 });
  const ch = mat(mix(t, 0xb0a898, 0.4), 'metal', { bump: 0.4, gloss: 0.9 });
  const rust = mat(0x8a5438, 'metal', { bump: 1.2, gloss: 0.3 });
  const hide = mat(0x6a5a64, 'skin', { bump: 0.8 });
  const cx = 120;
  // the barred door he carries on his back
  k.P(dark, -30, [[cx - 56, 14], [cx + 56, 14], [cx + 56, 116], [cx - 56, 116]], 3, 3);
  k.L(iron, [[cx - 58, 116, -20, 5], [cx - 58, 12, -20, 5], [cx + 58, 12, -20, 5], [cx + 58, 116, -20, 5]], { straight: true });
  for (let i = 0; i < 6; i++) { const X = cx - 47 + i * 18.8; k.L(iron, [[X, 104, -20, 3], [X, 4, -20, 3]], { straight: true }), k.S(iron, X, 8, -20, 4.4, X, -4); }
  k.L(rust, [[cx - 56, 46, -14, 3], [cx + 56, 46, -14, 3]], { straight: true });
  // legs
  k.both((d) => {
    k.L(hide, [[cx + d * 28, 150, -4, 24], [cx + d * 36, 190, 0, 17]]);
    k.L(iron, [[cx + d * 36, 176, 8, 19], [cx + d * 38, 208, 10, 17]]);
    k.L(rust, [[cx + d * 36 - 18, 182, 18, 3.4], [cx + d * 37, 187, 28, 3.6], [cx + d * 38 + 18, 182, 18, 3.4]]);
    k.B(iron, cx + d * 41, 218, 16, 26, 11, 16);
    for (const q of [-12, 0, 12]) k.B(rust, cx + d * 41 + q, 214 + Math.abs(q) * 0.2, 31, 3);
  });
  // body
  k.B(hide, cx, 112, 0, 58, 60, 36);
  k.B(iron, cx, 92, 10, 56, 42, 32);
  k.L(dark, [[cx, 60, 38, 4], [cx, 92, 46, 5], [cx, 130, 40, 4]]);
  k.L(mat(0x3a2820, 'skin'), [[cx - 54, 140, 18, 8], [cx, 152, 40, 9], [cx + 54, 140, 18, 8]]);
  k.P(rust, 48, [[cx - 14, 138], [cx + 14, 138], [cx + 14, 164], [cx - 14, 164]], 4, 4);
  k.P(iron, 52, [[cx - 8, 143], [cx + 8, 143], [cx + 8, 159], [cx - 8, 159]], 3, 2);
  // chains crossed over the chest, a padlock at the crossing
  k.chain(ch, [[cx - 52, 64, 22, 0], [cx - 20, 84, 50, 0], [cx + 20, 116, 52, 0], [cx + 52, 134, 26, 0]], 6);
  k.chain(ch, [[cx + 52, 64, 22, 0], [cx + 20, 84, 50, 0], [cx - 20, 116, 52, 0], [cx - 52, 134, 26, 0]], 6);
  k.ring(iron, cx, 90, 62, 8, 9, 3), k.P(rust, 60, [[cx - 13, 94], [cx + 13, 94], [cx + 13, 117], [cx - 13, 117]], 4, 5);
  // shoulders and arms
  k.both((d) => {
    k.L(hide, [[cx + d * 62, 78, 6, 22], [cx + d * 84, 108, 14, 18], [cx + d * 84, 138, 24, 15]]);
    k.B(iron, cx + d * 64, 68, 14, 29, 25, 24);
    for (const a of [0.3, 1.0, 1.7]) k.S(rust, cx + d * (64 + Math.cos(a) * 18), 68 - Math.sin(a) * 16, 30, 5, cx + d * (64 + Math.cos(a) * 36), 66 - Math.sin(a) * 34);
    k.L(iron, [[cx + d * 86, 118, 24, 19], [cx + d * 84, 140, 30, 17.5]]);
    k.L(rust, [[cx + d * 84 - 17, 144, 32, 3.4], [cx + d * 84, 149, 46, 3.6], [cx + d * 84 + 17, 144, 32, 3.4]]);
    k.hand(hide, cx + d * 83, 158, 36, 11, 1.57 + d * 0.5, { len: 1.8, spread: 0.36 });
  });
  // hook on one side, anchor on the other
  const lx = cx - 86, rx = cx + 88;
  k.chain(ch, [[lx, 164, 48, 0], [lx - 2, 192, 48, 0]], 5);
  k.L(iron, [[lx - 2, 192, 48, 5], [lx - 2, 206, 48, 5.4], [lx + 10, 218, 48, 5], [lx + 20, 206, 48, 3.6], [lx + 19, 198, 48, 0.8]]);
  k.chain(ch, [[rx, 164, 48, 0], [rx, 180, 48, 0]], 5);
  k.ring(iron, rx, 186, 48, 5, 5, 2.4), k.L(iron, [[rx, 190, 48, 4.4], [rx, 222, 48, 5]], { straight: true }), k.L(iron, [[rx - 11, 197, 48, 3], [rx + 11, 197, 48, 3]], { straight: true });
  k.L(iron, [[rx - 22, 204, 48, 1.6], [rx - 16, 217, 48, 5], [rx, 224, 50, 6], [rx + 16, 217, 48, 5], [rx + 22, 204, 48, 1.6]]);
  // the head: a great lock
  k.L(iron, [[cx - 17, 42, 24, 6], [cx - 16, 16, 24, 6], [cx, 6, 24, 6], [cx + 16, 16, 24, 6], [cx + 17, 42, 24, 6]]);
  k.B(dark, cx, 62, 28, 30, 14, 14);
  k.P(iron, 34, [[cx - 25, 30], [cx + 25, 30], [cx + 30, 52], [cx + 21, 76], [cx, 84], [cx - 21, 76], [cx - 30, 52]], 9, 10);
  k.ring(rust, cx, 50, 47, 12, 12, 3);
  for (const [a, b] of [[-21, 36], [21, 36], [-24, 54], [24, 54], [-15, 73], [15, 73]]) k.B(rust, cx + a, b, 42, 3);
  const p = k.render({ soften: 2, limit: 3 });
  // keyhole, with the ember that turns in it
  p.ellipse(cx, 48, 9, 9, INK), p.poly([[cx - 4, 52], [cx + 4, 52], [cx + 8, 73], [cx - 8, 73]], INK);
  for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const d = Math.hypot(i, j); if (d < 6) k.lit(cx + i, 48 + j, d < 2.4 ? 0xfff0b0 : d < 4.4 ? 0xffa030 : 0xc04a18); }
  for (let y = 56; y < 71; y++) for (let i = -2; i <= 2; i++) if (Math.abs(i) < 1 + (y - 56) * 0.14) k.lit(cx + i, y, y < 63 ? 0xffa030 : 0xc04a18);
  p.ellipse(cx, 103, 3, 3, INK), p.rect(cx - 1, 104, 3, 8, INK);
  k.wash(cx, 50, 34, 0xff9030, 0.5);
  return k.out();
}

/** The Lampeater: it is only a mouth, and the lamp in it is only a taste. */
function lampeater(t: RGB): Drawn {
  const k = new Kit(250, 220, [3, 4]);
  const pelt = mat(mix(t, 0x3a2a5a, 0.4), 'fur', { size: 6, bump: 1.1, range: 1.3 });
  const deep = mat(mix(t, 0x1a1030, 0.4), 'fur', { size: 6, bump: 1 });
  const gum = mat(0x7a2a52, 'goo', { gloss: 1.2 });
  const tooth = boneMat(0xf0e4cc);
  const claw = mat(0xb8a8c0, 'smooth', { gloss: 0.8 });
  const cx = 122;
  // ears like a bat that heard you
  k.both((d) => {
    k.P(pelt, -8, [[cx + d * 26, 60], [cx + d * 64, 78], [cx + d * 84, 34], [cx + d * 82, 2], [cx + d * 60, 18], [cx + d * 40, 36]], 8, 8);
    k.P(mat(mix(0x6a3a6a, t, 0.2), 'membrane', { size: 6 }), -1, [[cx + d * 40, 58], [cx + d * 62, 68], [cx + d * 76, 34], [cx + d * 78, 14], [cx + d * 62, 26], [cx + d * 47, 42]], 5, -3);
  });
  // the heap of it
  k.B(deep, cx, 142, -6, 92, 70, 40);
  k.B(pelt, cx, 104, 2, 78, 68, 40);
  for (let i = 0; i < 17; i++) { const f = (i - 8) / 8; k.L(i % 2 ? pelt : deep, [[cx + f * 74, 168 - Math.abs(f) * 24, 16 - Math.abs(f) * 14, 14], [cx + f * 92, 212 - Math.abs(f) * 14, 14 - Math.abs(f) * 12, 2]]); }
  for (let i = 0; i < 9; i++) { const f = (i - 4) / 4; k.L(pelt, [[cx + f * 30, 48 + Math.abs(f) * 8, 20, 9], [cx + f * 44, 26 + Math.abs(f) * 16, 8, 1.4]]); }
  // jaws
  const [mx, my, rw, rh] = [cx, 128, 62, 48];
  k.B(BLACK, mx, my, 22, rw, rh, 24);
  k.ring(pelt, mx, my, 40, rw + 2, rh + 2, 9);
  k.ring(gum, mx, my, 45, rw - 6, rh - 6, 5);
  const N = 26;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 6.283 + 0.12;
    const L = 15 + (i % 3) * 5;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    k.S(tooth, mx + c * (rw - 6), my + s * (rh - 6), 50, 5, mx + c * (rw - 8 - L), my + s * (rh - 8 - L * 0.95), i % 2 ? 0.06 : -0.06);
  }
  // tongue curled round the lamp
  const tg = mat(0xb03a68, 'goo', { gloss: 1.2 });
  k.L(tg, [[mx - 10, my + 36, 44, 13], [mx + 20, my + 26, 50, 10], [mx + 24, my + 6, 54, 7], [mx + 8, my + 13, 62, 5], [mx - 12, my + 10, 60, 2]]);
  const brass = GOLD(0xc89040);
  k.ring(brass, mx, my - 26, 50, 7, 6, 1.8);
  k.B(brass, mx, my - 17, 50, 10, 4, 7), k.B(brass, mx, my + 17, 50, 12, 4.4, 8);
  k.B(mat(0xffd070, 'smooth', { glow: 1 }), mx, my, 48, 10.5, 14, 7);
  for (const i of [-10.5, 0, 10.5]) k.L(brass, [[mx + i, my - 16, 58 - Math.abs(i) * 0.5, 1.4], [mx + i * 1.06, my + 16, 58 - Math.abs(i) * 0.5, 1.4]], { straight: true });
  // arms planted either side
  k.both((d) => {
    k.L(pelt, [[cx + d * 78, 106, 10, 18], [cx + d * 104, 138, 20, 14], [cx + d * 98, 176, 32, 12]]);
    for (let i = 0; i < 4; i++) k.L(pelt, [[cx + d * (84 + i * 8), 118 + i * 12, 30, 7], [cx + d * (100 + i * 6), 126 + i * 14, 26, 1.2]]);
    for (const q of [-13, -4, 5, 14]) { k.L(pelt, [[cx + d * 97, 182, 36, 9], [cx + d * 97 + q, 196, 42, 5.4]]); k.S(claw, cx + d * 97 + q, 198, 45, 4.4, cx + d * 97 + q * 1.3, 213, 0.05); }
  });
  const p = k.render({ soften: 1, limit: 3, rim: 1.5 });
  for (const [a, b, r, tl] of [[-26, 63, 7, 0.35], [26, 63, 7, -0.35], [-46, 75, 4.6, 0.3], [46, 75, 4.6, -0.3]]) k.eye(cx + a, b, r, r * 0.6, 0xc070ff, tl, 1.8);
  k.flame(mx, my + 11, 5, 21, 0xffa030, 0, 2);
  k.wash(mx, my, 76, 0xffb050, 1);
  p.line(mx - 12, my + 42, mx - 15, my + 30, 0xf0b0c0);
  k.motes(18, [0xffc860, 0xc070ff]);
  return k.out();
}

type Pose = 'kael' | 'lyra' | 'tobin' | 'vex';
/** The silver doubles: what the mirrors kept of the four of them, standing on the glass they came from. */
const silver = (who: Pose): HdArt => (t) => {
  const k = new Kit(172, 182, [3, 6]);
  const st = mat(t, 'metal', { bump: 0.25, gloss: 1.1, range: 1.3 });
  const lt = mat(mix(t, 0xffffff, 0.4), 'metal', { bump: 0.2, gloss: 1.2, range: 1.2 });
  const dk = mat(mix(darken(t, 0.45), 0x3a3a78, 0.35), 'metal', { bump: 0.25, gloss: 0.9, range: 1.2 });
  const cl = mat(mix(darken(t, 0.2), 0x6a78c0, 0.3), 'cloth', { bump: 0.35, gloss: 0.6 });
  const hr = mat(mix(t, 0x9ab0e0, 0.2), 'fur', { bump: 0.6, gloss: 0.7 });
  const x = 80;
  // the pool
  k.B(glass(0x1c2040, { gloss: 1.2 }), x, 164, -30, 72, 10, 3);
  k.ring(lt, x, 164, -28, 70, 9.5, 1.6);
  const legs = (gap = 13) => k.both((d) => {
    k.L(cl, [[x + d * 10, 108, 0, 11], [x + d * gap, 134, 4, 8.6]]);
    k.L(dk, [[x + d * gap, 134, 5, 9], [x + d * (gap + 1), 156, 4, 7]]);
    k.L(st, [[x + d * gap - 7, 135, 12, 2.6], [x + d * gap, 137, 16, 2.8], [x + d * gap + 7, 135, 12, 2.6]]);
    k.B(dk, x + d * (gap + 4), 161, 10, 11, 6, 8);
  });
  const face = (y = 40) => {
    k.L(lt, [[x, 64, 8, 5.4], [x, y + 12, 10, 5.4]]);
    k.B(lt, x, y, 12, 15.5, 17, 14);
    k.L(lt, [[x, y - 2, 26, 1.7], [x, y + 5, 28, 2]]);
    k.both((d) => k.B(lt, x + d * 16, y + 2, 6, 3, 4.4, 3));
  };
  const arm = (d: -1 | 1, ex: number, ey: number, hx: number, hy: number, m: Mat, glove = dk) => {
    k.L(m, [[x + d * 23, 68, 8, 9], [ex, ey, 14, 7.4], [hx, hy, 24, 6.4]]);
    k.L(glove, [[ex + (hx - ex) * 0.4, ey + (hy - ey) * 0.4, 21, 7.4], [hx, hy, 26, 7]]);
    k.B(glove, hx, hy, 32, 6.6, 6.2, 6);
    for (let i = 0; i < 4; i++) k.B(glove, hx + d * 1.5, hy - 5 + i * 3.4, 37, 3.4, 1.8, 2.4);
  };
  if (who === 'kael') {
    k.P(cl, -16, [[x - 26, 60], [x + 24, 60], [x + 30, 120], [x + 12, 142], [x - 8, 132], [x - 30, 150], [x - 48, 138], [x - 36, 100]], 6, 6);
    legs();
    k.B(cl, x, 86, 2, 23, 30, 14);
    k.P(cl, 8, [[x - 20, 100], [x + 20, 100], [x + 27, 126], [x + 7, 122], [x, 128], [x - 7, 122], [x - 27, 126]], 4, 5);
    k.B(st, x, 78, 6, 23, 20, 16);
    k.L(lt, [[x, 60, 20, 2], [x, 78, 25, 2.6], [x, 98, 18, 2]]);
    k.L(dk, [[x - 21, 100, 12, 4], [x, 105, 22, 4.4], [x + 21, 100, 12, 4]]), k.B(lt, x, 105, 27, 5, 5, 3);
    // round shield, sword raised
    arm(-1, x - 38, 90, x - 44, 104, cl);
    k.B(dk, x - 48, 102, 30, 22, 25, 8), k.B(st, x - 48, 102, 36, 18, 21, 6), k.ring(lt, x - 48, 102, 38, 21, 24, 2.4);
    for (let i = 0; i < 8; i++) k.shard(lt, x - 48, 102, 43, 3, x - 48 + Math.cos(i * 0.785) * 15, 102 + Math.sin(i * 0.785) * 18);
    k.shard(lt, x + 52, 74, 30, 7, x + 68, 0, 0.9);
    k.L(dk, [[x + 49, 88, 32, 3], [x + 52, 74, 32, 3]], { straight: true }), k.L(st, [[x + 40, 71, 36, 2.6], [x + 53, 73, 38, 3.4], [x + 65, 77, 36, 2.6]]), k.B(st, x + 48, 92, 33, 4);
    arm(1, x + 40, 90, x + 51, 82, cl);
    k.both((d) => k.B(st, x + d * 25, 64, 12, 13, 10, 12));
    k.L(cl, [[x - 15, 58, 14, 6], [x, 63, 22, 7], [x + 15, 58, 14, 6]]);
    face();
    // wind-blown hair
    k.B(hr, x, 28, 6, 18, 14, 15);
    for (const [a, b, c, e] of [[-14, 30, -27, 44], [-16, 22, -30, 22], [-10, 16, -20, 4], [0, 14, 0, -3], [10, 16, 18, 3], [15, 24, 27, 18]]) k.L(hr, [[x + a * 0.6, b + 4, 14, 7], [x + a, b, 14, 6], [x + c, e, 10, 1]]);
    for (const [a, c, e] of [[-10, -15, 40], [-3, -7, 37], [4, 2, 36], [10, 13, 39]]) k.L(hr, [[x + a, 22, 24, 6], [x + (a + c) / 2, 30, 27, 4.4], [x + c, e, 25, 1]]);
  } else if (who === 'lyra') {
    k.L(hr, [[x - 14, 44, -6, 9], [x - 22, 76, -8, 9], [x - 24, 108, -8, 2]]), k.L(hr, [[x + 14, 44, -6, 9], [x + 21, 74, -8, 9], [x + 24, 102, -8, 2]]);
    k.gown(cl, x, 92, 162, 13, 38, 0, 7, 3);
    k.P(st, 18, [[x - 6, 92], [x + 6, 92], [x + 13, 152], [x, 160], [x - 13, 152]], 3, 3);
    for (let i = 0; i < 3; i++) k.shard(lt, x, 112 + i * 16, 26, 4, x, 100 + i * 16);
    k.B(cl, x, 78, 5, 18, 20, 13);
    k.L(dk, [[x - 14, 92, 12, 3.4], [x, 96, 22, 4], [x + 14, 92, 12, 3.4]]), k.gem(lt, x, 95, 26, 5, 5, 6);
    k.P(st, 14, [[x - 24, 60], [x, 56], [x + 24, 60], [x + 21, 74], [x, 82], [x - 21, 74]], 6, 6);
    // left hand casting
    k.L(cl, [[x - 21, 68, 8, 8], [x - 38, 84, 14, 8], [x - 50, 76, 24, 9]]), k.L(lt, [[x - 54, 68, 26, 3], [x - 57, 77, 32, 3.4], [x - 53, 85, 26, 3]]);
    k.hand(lt, x - 58, 72, 28, 4.4, -2.0, { len: 2.8, spread: 0.32 });
    // staff with a star
    k.L(dk, [[x + 46, 162, 26, 3.2], [x + 54, 28, 26, 3]], { straight: true });
    k.ring(st, x + 55, 16, 28, 13, 13, 2.8, 0.8, 5.6), k.gem(lt, x + 55, 16, 28, 7, 8, 7), k.shard(lt, x + 55, 10, 28, 4, x + 55, -4);
    k.L(cl, [[x + 21, 68, 8, 8], [x + 36, 88, 14, 8], [x + 46, 86, 24, 9]]), k.L(lt, [[x + 42, 78, 26, 3], [x + 49, 86, 32, 3.4], [x + 44, 95, 26, 3]]);
    k.hand(lt, x + 50, 86, 32, 5, 0.1, { len: 1.6, spread: 0.45 });
    face(44);
    k.L(hr, [[x - 3, 28, 24, 7], [x - 13, 36, 21, 6], [x - 17, 56, 12, 4]]), k.L(hr, [[x + 4, 28, 24, 7], [x + 14, 37, 21, 6], [x + 17, 58, 12, 4]]);
    // the hat
    k.L(cl, [[x - 38, 32, 8, 4], [x - 20, 28, 22, 7], [x, 28, 30, 8], [x + 20, 26, 22, 7], [x + 38, 26, 8, 4]]);
    k.L(cl, [[x, 22, 14, 18], [x - 4, 6, 12, 11], [x - 16, -2, 8, 6], [x - 28, 4, 4, 2]]);
    k.L(st, [[x - 17, 18, 24, 3], [x, 21, 33, 3.4], [x + 17, 17, 24, 3]]), k.gem(lt, x + 6, 20, 35, 4.4, 4.4, 6);
    k.B(st, x - 29, 7, 6, 4);
  } else if (who === 'tobin') {
    legs(16);
    k.gown(cl, x, 96, 152, 24, 36, 2, 7, 2);
    k.B(cl, x, 84, 4, 31, 30, 20);
    k.P(st, 20, [[x - 9, 66], [x + 9, 66], [x + 12, 142], [x, 148], [x - 12, 142]], 3, 4);
    k.B(lt, x, 90, 28, 8, 8, 4);
    for (let i = 0; i < 8; i++) k.shard(lt, x + Math.cos(i * 0.785) * 8, 90 + Math.sin(i * 0.785) * 8, 28, 2.6, x + Math.cos(i * 0.785) * 15, 90 + Math.sin(i * 0.785) * 15);
    k.L(dk, [[x - 28, 104, 14, 4], [x, 110, 28, 4.4], [x + 28, 104, 14, 4]]);
    // book under one arm
    arm(-1, x - 42, 88, x - 38, 106, cl, lt);
    k.P(dk, 34, [[x - 58, 92], [x - 34, 88], [x - 29, 118], [x - 53, 122]], 3, 4), k.L(lt, [[x - 32, 90, 38, 2], [x - 27, 117, 38, 2]], { straight: true }), k.gem(lt, x - 44, 105, 40, 5, 6, 6);
    // mace
    k.L(dk, [[x + 48, 120, 28, 3.6], [x + 58, 44, 28, 3.6]], { straight: true });
    k.B(st, x + 60, 34, 28, 11, 12, 11);
    for (let i = 0; i < 6; i++) k.shard(lt, x + 60 + (i - 2.5) * 4.4, 45, 34 - Math.abs(i - 2.5) * 3, 3.6, x + 60 + (i - 2.5) * 5, 20 - (2.5 - Math.abs(i - 2.5)) * 2);
    arm(1, x + 42, 90, x + 51, 98, cl, lt);
    k.both((d) => k.B(cl, x + d * 30, 68, 10, 13, 12, 12));
    // hood and round face with a beard
    k.B(cl, x, 38, 0, 23, 26, 16);
    face(42);
    k.ring(cl, x, 42, 20, 18, 21, 5.4), k.S(cl, x, 18, 12, 10, x - 4, 4);
    for (let i = 0; i < 7; i++) k.L(hr, [[x + (i - 3) * 4, 51, 25 - Math.abs(i - 3), 4.4], [x + (i - 3) * 4, 68 - Math.abs(i - 3) * 3, 27 - Math.abs(i - 3), 1.2]]);
    k.L(cl, [[x - 20, 62, 18, 6], [x, 70, 24, 6], [x + 20, 62, 18, 6]]);
  } else {
    legs(17);
    k.L(cl, [[x + 14, 58, -6, 7], [x + 34, 66, -10, 6], [x + 50, 58, -10, 5], [x + 66, 66, -10, 1.4]]);
    k.B(cl, x, 86, 2, 20, 28, 13);
    k.B(dk, x, 80, 6, 19, 22, 13);
    k.L(st, [[x, 62, 18, 1.6], [x, 100, 18, 1.6]]);
    for (let i = 0; i < 4; i++) k.L(lt, [[x - 6, 68 + i * 8, 20, 1.2], [x + 6, 72 + i * 8, 20, 1.2]]);
    k.L(st, [[x - 19, 102, 12, 3.4], [x, 108, 20, 3.6], [x + 19, 98, 12, 3.4]]), k.L(dk, [[x - 18, 66, 14, 2.4], [x + 18, 100, 16, 2.4]]);
    k.P(dk, 14, [[x + 10, 104], [x + 20, 101], [x + 23, 114], [x + 13, 117]], 3, 4);
    // twin daggers, low and high
    k.shard(lt, x - 56, 106, 30, 5.6, x - 74, 142, 0.9), k.L(st, [[x - 64, 103, 32, 2], [x - 50, 109, 32, 2]], { straight: true });
    arm(-1, x - 36, 90, x - 53, 99, cl);
    k.shard(lt, x + 54, 60, 30, 5.6, x + 40, 20, 0.9), k.L(st, [[x + 46, 63, 32, 2], [x + 61, 58, 32, 2]], { straight: true });
    arm(1, x + 42, 86, x + 56, 68, cl);
    k.both((d) => k.B(st, x + d * 23, 66, 12, 9, 8, 9));
    k.L(cl, [[x - 14, 58, 14, 6], [x, 62, 22, 7], [x + 14, 58, 14, 6]]);
    face();
    k.B(hr, x, 28, 4, 17, 14, 14);
    for (const [a, b, c, e] of [[-12, 18, -20, 6], [-3, 14, -6, -1], [7, 15, 11, 1], [14, 22, 25, 14]]) k.L(hr, [[x + a * 0.6, b + 4, 12, 7], [x + a, b, 12, 5], [x + c, e, 8, 1]]);
    k.L(st, [[x - 17, 29, 14, 4.4], [x, 30, 28, 5], [x + 17, 29, 14, 4.4]]);
    k.L(st, [[x + 17, 29, 10, 4], [x + 28, 36, 4, 4], [x + 38, 50, 2, 1.4]]), k.L(st, [[x + 17, 30, 10, 3], [x + 30, 30, 4, 3.4], [x + 42, 36, 2, 1.2]]);
    k.L(hr, [[x - 6, 25, 27, 4], [x - 13, 38, 25, 1]]);
  }
  const p = k.render({ soften: 1, limit: 2.2, rim: 1.4 });
  const ey = who === 'lyra' ? 46 : who === 'tobin' ? 44 : 42;
  // no pupils: a mirror has none of its own
  k.both((d) => { p.rect(x + d * 6 - 3, ey - 2, 7, 4, INK); for (let i = -2; i <= 2; i++) k.lit(x + d * 6 + i, ey - 1, 0xffffff), k.lit(x + d * 6 + i, ey, 0xb8e0ff); });
  p.line(x - 3, ey + 11, x + 3, ey + 11, dk.ramp[1]);
  // cracks run through all of them, and the light slides across
  const C: P2[][] = [[[x + 14, 34], [x + 8, 44], [x + 10, 52]], [[x - 22, 72], [x - 10, 80], [x - 12, 92], [x - 2, 100]], [[x - 10, 80], [x - 2, 76]], [[x + 18, 112], [x + 10, 122], [x + 14, 134]]];
  for (const c of C) for (let i = 0; i < c.length - 1; i++) p.line(...c[i], ...c[i + 1], 0x20244a), k.glow.line(...c[i], ...c[i + 1], 0x8ac0ff), p.line(c[i][0] + 1, c[i][1], c[i + 1][0] + 1, c[i + 1][1], 0xf4faff);
  for (let y = 24; y < 156; y++) for (let i = 0; i < 9; i++) { const X = x + 26 - (y - 24) * 0.42 + i; if (i !== 6 && k.on(X, y)) p.px(X, y, mix(p.get(X, y)!, 0xffffff, 0.24)); }
  // a faint upside-down glimmer in the pool
  for (let i = -50; i < 50; i += 3) for (const j of [162, 166, 169]) if ((i * 7 + j * 3) % 5 < 2 && k.on(x + i, j) && p.get(x + i, j)! < 0x505080) p.px(x + i, j, 0x5a6aa8), p.px(x + i + 1, j, 0x5a6aa8);
  k.motes(12, [0xffffff, 0xb8e0ff], 150, 0);
  return k.out();
};

/** The Stopped Hour: a long-case clock that will not go past ten past four. */
function stoppedhour(t: RGB): Drawn {
  const k = new Kit(224, 252, [3, 4]);
  const gold = mat(t, 'metal', { bump: 0.5, gloss: 0.9, range: 1.3 });
  const wood = mat(0x5a3426, 'wood', { bump: 1 });
  const dkw = mat(0x34201e, 'wood', { bump: 1 });
  const ivory = mat(0xf0e4c8, 'smooth', { gloss: 0.4, range: 0.9 });
  const steel = mat(0x4a4860, 'metal', { gloss: 0.9 });
  const cx = 110;
  const cy = 66;
  // case: hood, waist, plinth on clawed feet
  k.P(dkw, -10, [[cx - 34, 96], [cx + 34, 96], [cx + 30, 196], [cx - 30, 196]], 3, 3);
  k.P(wood, -2, [[cx - 31, 110], [cx + 31, 110], [cx + 27, 192], [cx - 27, 192]], 4, 4);
  k.P(BLACK, 6, [[cx - 19, 122], [cx - 10, 115], [cx + 10, 115], [cx + 19, 122], [cx + 16, 184], [cx - 16, 184]], 1, 0.5);
  k.L(gold, [[cx - 18, 185, 9, 2.6], [cx - 21, 122, 9, 2.6], [cx - 10, 113, 9, 2.6], [cx + 10, 113, 9, 2.6], [cx + 21, 122, 9, 2.6], [cx + 18, 185, 9, 2.6], [cx - 18, 185, 9, 2.6]], { straight: true });
  k.P(wood, 2, [[cx - 36, 192], [cx + 36, 192], [cx + 44, 226], [cx - 44, 226]], 5, 6);
  k.L(gold, [[cx - 36, 193, 10, 3.6], [cx + 36, 193, 10, 3.6]], { straight: true }), k.L(gold, [[cx - 45, 226, 10, 4], [cx + 45, 226, 10, 4]], { straight: true });
  k.both((d) => { k.L(gold, [[cx + d * 34, 228, 8, 9], [cx + d * 42, 240, 12, 6]]); for (const q of [-7, 0, 7]) k.S(gold, cx + d * 42 + q, 240, 17, 4, cx + d * 46 + q * 1.5, 248); });
  // carved ribs beside the glass
  k.both((d) => { for (let i = 0; i < 6; i++) k.L(dkw, [[cx + d * 25, 126 + i * 10, 6, 2], [cx + d * 36, 130 + i * 10, 2, 3], [cx + d * 30, 135 + i * 10, 8, 1.6]]); });
  // pendulum: swung, and stuck there
  k.L(gold, [[cx, 116, 12, 1.8], [cx + 8, 160, 12, 1.8]], { straight: true }), k.B(gold, cx + 9, 165, 13, 9.6, 9.6, 4), k.ring(gold, cx + 9, 165, 17, 5, 5, 1.4);
  // the dial, with rays like blades
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 - 1.571; k.shard(i % 2 ? steel : gold, cx + Math.cos(a) * 46, cy + Math.sin(a) * 46, -6, i % 2 ? 4 : 5.4, cx + Math.cos(a) * (i % 2 ? 58 : 69), cy + Math.sin(a) * (i % 2 ? 58 : 69)); }
  k.B(dkw, cx, cy, 0, 53, 53, 14);
  k.B(ivory, cx, cy, 9, 44, 44, 9);
  k.ring(gold, cx, cy, 16, 48, 48, 5.6), k.ring(gold, cx, cy, 19, 34, 34, 1);
  // brow, sockets, jaw of teeth like cogs
  k.both((d) => { k.L(gold, [[cx + d * 4, cy - 8, 27, 3.4], [cx + d * 16, cy - 18, 25, 4], [cx + d * 28, cy - 16, 21, 1.6]]); k.ring(gold, cx + d * 14, cy - 3, 21, 9, 8, 2); });
  // arms: jointed hands of the clock
  k.both((d) => {
    k.B(gold, cx + d * 46, 108, 8, 12, 12, 11), k.B(steel, cx + d * 46, 108, 18, 5);
    k.L(steel, [[cx + d * 50, 112, 8, 6], [cx + d * 72, 136, 14, 5]], { straight: true }), k.B(gold, cx + d * 73, 137, 16, 8.4, 8.4, 8), k.B(steel, cx + d * 73, 137, 24, 3.4);
  });
  // the hour hand, a spade; the minute hand, a long blade
  k.L(steel, [[cx - 74, 134, 18, 4], [cx - 84, 108, 24, 4]], { straight: true }), k.P(gold, 24, [[cx - 84, 112], [cx - 98, 100], [cx - 96, 84], [cx - 88, 70], [cx - 90, 46], [cx - 80, 70], [cx - 70, 80], [cx - 71, 96]], 5, 6);
  k.L(steel, [[cx + 74, 140, 18, 4], [cx + 82, 164, 24, 4]], { straight: true }), k.ring(gold, cx + 85, 172, 26, 8, 8, 3), k.shard(gold, cx + 87, 180, 26, 8, cx + 97, 240, 0.9);
  // crest: hourglass between finials
  k.both((d) => k.S(gold, cx + d * 26, 18, 6, 4.4, cx + d * 34, -2));
  const p = k.render({ soften: 1, limit: 2.4 });
  // numerals and minute marks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * 6.283 - 1.571;
    if (i % 5 === 0) for (let r = 36; r < 42; r++) { const X = cx + Math.cos(a) * r; const Y = cy + Math.sin(a) * r; p.rect(X - 1, Y - 1, i % 15 ? 2 : 3, i % 15 ? 2 : 3, 0x2a1a24); }
    else p.px(cx + Math.cos(a) * 41, cy + Math.sin(a) * 41, 0x6a5a50);
  }
  k.eye(cx - 14, cy - 3, 6, 5, 0xff4a30, 0.2, 1.6), k.eye(cx + 14, cy - 3, 6, 5, 0xff4a30, -0.2, 1.6);
  p.poly([[cx - 21, cy + 13], [cx + 21, cy + 13], [cx + 15, cy + 25], [cx, cy + 29], [cx - 15, cy + 25]], 0x1a0c14);
  for (let i = -4; i <= 4; i++) p.rect(cx + i * 4.6 - 1.5, cy + 13, 4, 5 - Math.abs(i) * 0.3, gold.ramp[5]), p.rect(cx + i * 4 - 1, cy + 24 - Math.abs(i), 3, 4, gold.ramp[4]);
  // ten past four, painted on, and the crack that stopped it
  p.line(cx, cy + 6, cx + 23, cy - 9 + 14, 0x2a1a24, 2);
  k.ember([[cx + 6, cy - 44], [cx + 1, cy - 30], [cx + 7, cy - 20], [cx - 1, cy - 8], [cx + 3, cy + 4], [cx - 5, cy + 12]], 0xff3a2a, 1);
  k.ember([[cx + 7, cy - 20], [cx + 18, cy - 26]], 0xff3a2a, 1), k.ember([[cx - 1, cy - 8], [cx - 6, cy - 4]], 0xff3a2a, 1);
  k.ember([[cx - 8, 128], [cx - 2, 140], [cx - 8, 152]], 0xff3a2a, 1);
  k.wash(cx, cy - 6, 40, 0xff5a30, 0.3);
  k.motes(20, [0xffd880, 0xff8a50]);
  return k.out();
}

/** The Dusk-Keeper: Morvane with the crown on, and the hall's whole night for a cloak. */
function keepermorvane(t: RGB): Drawn {
  const k = new Kit(262, 254, [3, 4]);
  const cape = mat(mix(darken(t, 0.45), 0x140e2a, 0.35), 'cloth', { bump: 0.3, range: 1.2 });
  const plate = mat(mix(darken(t, 0.55), 0x201c34, 0.4), 'metal', { bump: 0.5, gloss: 0.9, range: 1.25 });
  const edge = mat(mix(t, 0x8c84a8, 0.45), 'metal', { bump: 0.3, gloss: 1 });
  const gold = GOLD(0xc89a48);
  const pale = mat(0xe8e2ee, 'smooth', { shade: 0.45, gloss: 0.4 });
  const steel = mat(mix(0xa8a4c8, t, 0.2), 'metal', { bump: 0.3, gloss: 1.1 });
  const hot = mix(t, 0xe070ff, 0.5);
  const cx = 126;
  // cloak spread like a night sky
  k.P(cape, -30, [[cx - 20, 60], [cx + 20, 60], [cx + 62, 76], [cx + 98, 140], [cx + 116, 236], [cx + 88, 226], [cx + 66, 246], [cx + 34, 230], [cx, 246], [cx - 34, 230], [cx - 66, 246], [cx - 88, 226], [cx - 116, 236], [cx - 98, 140], [cx - 62, 76]], 9, 10);
  for (let i = 0; i < 8; i++) { const f = (i - 3.5) / 3.5; k.L(cape, [[cx + f * 40, 80, -22, 6], [cx + f * 76, 150, -20, 8], [cx + f * 102, 232, -20, 4]], { flat: 0.7 }); }
  // high collar
  k.both((d) => { k.P(cape, 4, [[cx + d * 10, 86], [cx + d * 34, 84], [cx + d * 52, 44], [cx + d * 38, 50], [cx + d * 22, 66]], 4, 4); k.L(edge, [[cx + d * 34, 84, 8, 2.4], [cx + d * 46, 60, 8, 2.2], [cx + d * 52, 43, 8, 1]]); });
  // legs and skirt of plates
  k.both((d) => {
    k.L(plate, [[cx + d * 17, 160, 0, 17], [cx + d * 22, 196, 4, 13], [cx + d * 24, 226, 2, 10]]);
    k.shard(edge, cx + d * 22, 204, 14, 9, cx + d * 21, 176, 0.7);
    k.L(plate, [[cx + d * 25, 236, 8, 10], [cx + d * 36, 242, 14, 7]]), k.S(edge, cx + d * 36, 242, 18, 6, cx + d * 52, 245);
  });
  for (const q of [-2, 2, -1, 1, 0]) k.shard(q % 2 ? plate : edge, cx + q * 14, 148, 20 - Math.abs(q) * 4, 11, cx + q * 21, 204 - Math.abs(q) * 8, 0.45);
  // cuirass with a mouth in it
  k.B(plate, cx, 112, 4, 42, 42, 28);
  k.both((d) => { k.L(edge, [[cx + d * 4, 82, 30, 3], [cx + d * 28, 92, 26, 4], [cx + d * 36, 116, 20, 3], [cx + d * 24, 140, 22, 2]]); });
  k.L(gold, [[cx - 34, 146, 18, 5], [cx, 154, 34, 5.6], [cx + 34, 146, 18, 5]]);
  k.gem(glass(hot, { glow: 0.6 }), cx, 153, 38, 7, 7, 8);
  k.B(BLACK, cx, 118, 20, 25, 14, 14);
  k.ring(edge, cx, 118, 33, 26, 15, 3.4);
  const tooth = boneMat(0xe8dcd0);
  for (let i = 0; i < 9; i++) { const f = (i - 4) / 4; const yy = Math.sqrt(1 - f * f * 0.9) * 13; k.S(tooth, cx + f * 23, 118 - yy, 36, 3.4, cx + f * 21, 118 - yy + 11), i < 8 && k.S(tooth, cx + (f + 0.125) * 21, 118 + yy, 36, 3.2, cx + (f + 0.125) * 20, 118 + yy - 9); }
  // pauldrons
  k.both((d) => {
    for (let i = 2; i >= 0; i--) k.B(plate, cx + d * (46 + i * 4), 88 + i * 10, 16 - i * 4, 23 - i * 2, 15, 18), k.L(edge, [[cx + d * (28 + i * 5), 94 + i * 11, 24 - i * 3, 2], [cx + d * (48 + i * 4), 101 + i * 10, 30 - i * 4, 2.2], [cx + d * (68 + i * 2), 92 + i * 11, 18 - i * 3, 2]]);
    k.shard(edge, cx + d * 48, 80, 24, 7, cx + d * 66, 44, 0.8), k.shard(plate, cx + d * 60, 86, 20, 6, cx + d * 86, 62, 0.8), k.shard(edge, cx + d * 38, 78, 24, 5, cx + d * 46, 54, 0.8);
  });
  // sword arm, right
  k.L(plate, [[cx + 56, 112, 14, 12], [cx + 78, 136, 26, 11], [cx + 90, 128, 40, 9]]), k.shard(edge, cx + 80, 142, 38, 7, cx + 66, 120, 0.7);
  k.shard(steel, cx + 94, 112, 44, 10, cx + 110, 8, 0.9), k.L(mat(0x2a1a3a, 'smooth'), [[cx + 91, 146, 44, 3.6], [cx + 94, 114, 44, 3.6]], { straight: true });
  k.L(gold, [[cx + 74, 106, 48, 2.4], [cx + 84, 114, 50, 4], [cx + 95, 112, 52, 5], [cx + 106, 117, 50, 4], [cx + 118, 112, 48, 2.4]]), k.gem(glass(hot, { glow: 0.6 }), cx + 95, 112, 56, 4.4, 4.4, 6), k.B(gold, cx + 91, 149, 45, 5);
  k.B(plate, cx + 92, 130, 48, 10, 10, 8); for (let i = 0; i < 4; i++) k.L(edge, [[cx + 85, 123 + i * 4.8, 54, 2.8], [cx + 98, 125 + i * 4.8, 56, 2.6]]);
  // lamp arm, left
  k.L(plate, [[cx - 56, 112, 14, 12], [cx - 80, 128, 26, 11], [cx - 92, 108, 40, 9]]), k.shard(edge, cx - 82, 134, 38, 7, cx - 66, 114, 0.7);
  k.hand(plate, cx - 94, 103, 42, 8, -2.4, { len: 2, claw: edge });
  const lx = cx - 96;
  k.chain(gold, [[lx, 110, 50, 0], [lx, 134, 50, 0]], 3.4);
  k.B(gold, lx, 140, 48, 13, 6, 10), k.B(gold, lx, 178, 48, 14, 6, 10), k.S(gold, lx, 181, 48, 5, lx, 196);
  k.B(mat(hot, 'smooth', { glow: 1 }), lx, 159, 44, 12, 17, 8);
  for (const i of [-13, -5, 5, 13]) k.L(gold, [[lx + i * 0.9, 142, 56 - Math.abs(i) * 0.5, 1.7], [lx + i, 177, 56 - Math.abs(i) * 0.5, 1.7]], { straight: true });
  // hair, mask, crown
  k.both((d) => k.L(mat(0x2a2040, 'fur'), [[cx + d * 14, 40, 6, 9], [cx + d * 22, 66, 12, 7], [cx + d * 18, 90, 24, 2]]));
  k.L(pale, [[cx, 82, 16, 8], [cx, 68, 18, 7]]);
  k.B(pale, cx, 52, 20, 18, 22, 16);
  k.L(pale, [[cx, 48, 37, 2.4], [cx, 59, 40, 3]]);
  k.both((d) => { k.L(pale, [[cx + d * 3, 46, 37, 3], [cx + d * 14, 41, 31, 3.4]]); k.L(pale, [[cx + d * 15, 58, 27, 3], [cx + d * 8, 66, 32, 2.6]]); });
  k.L(gold, [[cx - 21, 34, 20, 4.4], [cx, 38, 38, 5], [cx + 21, 34, 20, 4.4]]);
  for (let i = 0; i < 7; i++) { const q = i - 3; k.shard(q % 2 ? mat(0x3a3050, 'metal', { gloss: 1 }) : gold, cx + q * 7, 35, 34 - Math.abs(q) * 4, 4.4, cx + q * 10.5, q === 0 ? -2 : Math.abs(q) === 1 ? 14 : Math.abs(q) === 2 ? 5 : 17, 0.8); }
  k.gem(glass(hot, { glow: 0.7 }), cx, 34, 44, 5, 6, 8);
  const p = k.render({ soften: 1, limit: 2.6, rim: 1.3 });
  k.eye(cx - 8, 51, 5, 2.6, hot, 0.25, 1.5), k.eye(cx + 8, 51, 5, 2.6, hot, -0.25, 1.5);
  p.line(cx - 6, 67, cx + 6, 67, 0x4a2a50), p.px(cx - 7, 66, 0x4a2a50), p.px(cx + 7, 66, 0x4a2a50);
  p.line(cx + 9, 56, cx + 11, 66, 0x6a4a80), p.line(cx + 11, 66, cx + 9, 71, 0x6a4a80);
  // light behind the teeth
  for (let j = -9; j < 10; j++) for (let i = -20; i <= 20; i++) { const o = p.get(cx + i, 118 + j); if (o !== null && ((o >> 16) & 255) < 46 && (o & 255) < 60 && Math.hypot(i / 20, j / 10) < 1) k.lit(cx + i, 118 + j, mix(darken(hot, 0.45), hot, 1 - Math.hypot(i / 20, j / 10))); }
  // stars caught in the cloak
  for (let i = 0; i < 90; i++) { const X = cx + (k.rnd() - 0.5) * 230; const Y = 90 + k.rnd() * 140; if (Math.abs(X - cx) > 46 && k.on(X, Y) && k.s.height(X, Y) < 0) { k.lit(X, Y, i % 3 ? 0xc8b8ff : 0xffffff); if (i % 7 === 0) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.lit(X + a, Y + b, 0x9080d0); } }
  k.flame(lx, 173, 6, 27, hot, 0, 3);
  k.wash(lx, 159, 62, hot, 0.9);
  k.ember([[cx + 40, 86], [cx + 48, 92], [cx + 44, 100]], hot, 1);
  k.motes(20, [hot, 0xe0d0ff]);
  return k.out();
}

/** The Black Rider: it rode for the castle once, and no one told it to stop. */
function riderblack(t: RGB): Drawn {
  const k = new Kit(272, 238, [3, 4]);
  const coat = mat(mix(t, 0x2e2a40, 0.4), 'skin', { bump: 0.5, gloss: 0.6 });
  const far = mat(darken(mix(t, 0x2e2a40, 0.4), 0.35), 'skin', { bump: 0.5 });
  const plate = mat(mix(t, 0x6a6888, 0.45), 'metal', { bump: 0.6, gloss: 0.8 });
  const trim = mat(0xa07a4a, 'metal', { bump: 0.4, gloss: 0.9 });
  const cloth = mat(0x7a1c30, 'cloth', { bump: 0.5 });
  const steel = mat(0xa8acc4, 'metal', { gloss: 1.1 });
  const hoof = mat(0x1a1424, 'smooth', { gloss: 0.8 });
  const purple = 0xa050f0;
  // horse legs: a hard gallop
  const leg = (pts: P4[], m: Mat, dx: number) => { k.L(m, pts); const e = pts[pts.length - 1]; k.L(plate, [[e[0] - dx * 0.2, e[1] - 12, e[2] + 1, 6], [e[0], e[1] - 5, e[2] + 1, 6]]); k.L(hoof, [[e[0], e[1], e[2], 6.4], [e[0] + dx, e[1] + 6, e[2] + 1, 7]]); };
  leg([[84, 150, -16, 15], [64, 172, -16, 9], [44, 184, -16, 6], [26, 202, -16, 5]], far, -6);
  leg([[178, 148, -16, 14], [206, 162, -16, 9], [222, 184, -16, 6], [216, 206, -16, 5]], far, 2);
  // body
  k.L(coat, [[78, 138, 0, 28], [120, 138, 2, 27], [166, 134, 4, 30]]);
  leg([[78, 146, 16, 23], [72, 176, 20, 12], [54, 194, 20, 7.4], [58, 220, 20, 6]], coat, 3);
  leg([[170, 146, 18, 19], [190, 172, 22, 11], [180, 194, 24, 7], [160, 206, 24, 6]], coat, -7);
  // neck and head
  k.L(coat, [[176, 126, 8, 26], [200, 100, 12, 18], [214, 76, 16, 14]]);
  k.L(coat, [[212, 72, 20, 14], [230, 84, 22, 11], [246, 98, 22, 8], [252, 104, 22, 7]]);
  k.L(coat, [[222, 92, 18, 8], [240, 106, 20, 5]]);
  k.both((d) => k.S(coat, 208 + d * 5, 62, 18 + d * 5, 5, 204 + d * 7, 42));
  // chanfron with a horn
  k.P(plate, 30, [[208, 64], [220, 62], [248, 90], [254, 102], [244, 102], [226, 86], [212, 80]], 4, 5, { slope: [0.05, -0.08] });
  k.S(steel, 226, 72, 38, 4.4, 246, 44), k.L(trim, [[210, 66, 36, 1.8], [226, 78, 38, 1.8], [250, 100, 32, 1.6]]);
  // crinet and barding
  for (let i = 0; i < 5; i++) k.L(plate, [[180 + i * 7, 104 - i * 9, 22, 6], [196 + i * 5, 116 - i * 9, 32, 6.4], [210 + i * 3, 112 - i * 8, 24, 5]]);
  k.P(cloth, 27, [[58, 122], [112, 118], [120, 156], [104, 166], [92, 156], [78, 170], [66, 158], [52, 164]], 6, 8);
  k.L(trim, [[52, 163, 36, 2], [66, 157, 40, 2], [78, 169, 40, 2], [92, 155, 40, 2], [104, 165, 40, 2], [120, 155, 36, 2]], { straight: true });
  k.P(cloth, 30, [[154, 122], [196, 122], [200, 148], [186, 160], [174, 150], [160, 160], [150, 146]], 6, 8);
  k.L(trim, [[150, 146, 38, 2], [160, 159, 42, 2], [174, 149, 43, 2], [186, 159, 42, 2], [200, 147, 38, 2]], { straight: true });
  k.L(trim, [[182, 134, 42, 5], [182, 136, 42, 5]]);
  // saddle, rider's leg
  k.L(mat(0x4a2c24, 'skin'), [[104, 114, 26, 8], [130, 118, 34, 9], [152, 110, 28, 8]]);
  k.L(plate, [[132, 110, 36, 14], [156, 126, 44, 11]]), k.B(plate, 158, 126, 48, 11, 11, 9), k.S(steel, 160, 124, 54, 5, 174, 114);
  k.L(plate, [[157, 132, 44, 9.4], [150, 160, 44, 8]]), k.L(plate, [[150, 166, 44, 7], [164, 170, 46, 5]]), k.L(trim, [[144, 172, 46, 2], [160, 175, 48, 2]], { straight: true });
  // cloak behind
  k.P(cloth, -10, [[116, 44], [140, 44], [130, 100], [106, 112], [86, 106], [68, 118], [40, 104], [56, 96], [34, 82], [74, 74]], 6, 7);
  for (const [a, b] of [[42, 104], [38, 83], [70, 114]]) k.L(cloth, [[126, 54, -4, 6], [92, (54 + b) / 2 + 4, -2, 5], [a + 6, b, -4, 2]]);
  // torso
  k.B(plate, 130, 78, 14, 25, 28, 20), k.L(trim, [[118, 56, 28, 2], [138, 74, 36, 2], [128, 100, 32, 2]]);
  k.L(plate, [[112, 100, 20, 6], [130, 106, 34, 7], [150, 98, 26, 6]]);
  // shield arm holds the reins
  k.L(plate, [[152, 66, 10, 9], [172, 84, 20, 8], [186, 92, 32, 7]]), k.B(plate, 188, 93, 40, 7, 7, 6);
  k.L(mat(0x4a2c24, 'skin'), [[188, 95, 44, 1.8], [214, 104, 42, 1.6], [240, 102, 34, 1.6]]);
  // lance arm
  k.L(steel, [[34, 72, 40, 3.4], [120, 84, 50, 4.4], [200, 62, 52, 4], [246, 26, 50, 3]].map(([a, , c, r]): P4 => [a, 98 - (a - 34) * 0.33, c, r]), { straight: true });
  k.shard(steel, 238, 31, 52, 7, 266, 21, 0.9), k.L(trim, [[230, 25, 54, 2.4], [236, 42, 54, 2.4]], { straight: true });
  k.P(cloth, 46, [[206, 42], [230, 34], [226, 52], [212, 50], [204, 62]], 3, 3);
  k.S(plate, 134, 65, 52, 15, 166, 54), k.ring(trim, 133, 65, 56, 4, 14, 2.4);
  k.L(plate, [[108, 64, 24, 11], [98, 88, 36, 9], [116, 74, 52, 8]]), k.B(plate, 120, 71, 60, 8, 8, 7);
  for (let i = 0; i < 4; i++) k.B(plate, 116 + i * 3.4, 66, 66, 2.4, 4, 3);
  k.B(plate, 106, 58, 30, 16, 13, 15), k.L(trim, [[92, 64, 38, 2], [106, 70, 46, 2.2], [120, 64, 40, 2]]), k.S(steel, 102, 50, 38, 5, 86, 32, 0.1);
  k.B(plate, 150, 60, 16, 12, 11, 11);
  // helm
  k.L(cloth, [[134, 12, 14, 5], [120, 0, 12, 7], [98, 2, 10, 8], [80, 16, 8, 7], [72, 32, 6, 1.6]].map(([a, b, c, r]): P4 => [a, b + 2, c, r]));
  k.B(plate, 136, 32, 18, 17, 20, 17);
  k.P(plate, 32, [[126, 26], [146, 24], [160, 34], [152, 48], [132, 50], [126, 40]], 5, 6, { slope: [0.05, 0] });
  k.L(trim, [[134, 13, 32, 2], [148, 24, 38, 2.2], [160, 34, 36, 1.6]]);
  const p = k.render({ soften: 1, limit: 2.6, rim: 1.4 });
  p.poly([[138, 31], [157, 32], [154, 36], [139, 36]], INK);
  for (let i = 143; i < 153; i++) k.lit(i, 33, 0xff5a40), k.lit(i, 34, i % 3 ? 0xffb090 : 0xff5a40);
  for (const i of [140, 144, 148]) p.rect(i, 41, 1, 5, INK);
  k.eye(222, 80, 4.4, 3, purple, 0.3, 1.6);
  p.ellipse(251, 100, 2, 1.6, INK), k.lit(251, 100, purple), p.line(238, 104, 250, 108, INK);
  // mane and tail burn
  for (const [a, b, w, h, l, s] of [[170, 108, 9, 30, -24, 1], [178, 98, 10, 34, -26, 2], [187, 86, 10, 34, -26, 3], [196, 74, 9, 32, -24, 4], [203, 63, 7, 26, -20, 5]]) k.flame(a, b, w, h, purple, l, s);
  for (const [a, b, w, h, l, s] of [[52, 134, 12, 34, -32, 6], [44, 126, 11, 34, -30, 7], [50, 146, 10, 26, -34, 8]]) k.flame(a, b, w, h, purple, l, s);
  for (const [a, b] of [[22, 210], [64, 228], [156, 214], [220, 214]]) k.flame(a, b + 4, 7, 14, purple, -8, a);
  k.wash(190, 86, 40, purple, 0.6), k.wash(50, 134, 40, purple, 0.6);
  k.motes(22, [purple, 0xe0b0ff]);
  return k.out();
}

/** The Answerer: call down the well long enough and it comes up to reply, in every voice you used. */
function answerer(t: RGB): Drawn {
  const k = new Kit(250, 244, [3, 4]);
  const wat = mat(t, 'goo', { gloss: 1.1, range: 1.25 });
  const deep = mat(darken(t, 0.4), 'goo', { gloss: 0.9 });
  const face = mat(mix(t, 0xe0fff8, 0.62), 'smooth', { gloss: 0.7, shade: 0.45 });
  const stone = mat(0x7a7888, 'stone', { size: 6, bump: 1.1 });
  const moss = mat(0x4a7a4a, 'moss', { size: 4 });
  const cx = 122;
  // back lip of the well
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i + 0.5) * 0.349; k.block(stone, cx + Math.cos(a) * 82, 200 + Math.sin(a) * 20, -46, 16, 10, i); }
  k.B(mat(mix(darken(t, 0.65), 0x081828, 0.5), 'smooth', { gloss: 0.7 }), cx, 200, -40, 72, 17, 6);
  // arms, many, reaching
  const arm = (pts: P4[], m: Mat, a: number, r = 7) => { k.L(m, pts); const e = pts[pts.length - 1]; k.hand(m, e[0], e[1], e[2] + 4, r, a, { len: 2.8, spread: 0.34, thumb: 1.2 }); };
  k.both((d) => {
    arm([[cx + d * 24, 110, -20, 13], [cx + d * 58, 70, -20, 9], [cx + d * 60, 34, -18, 6.4]], deep, -1.57 + d * 0.1, 6.4);
    arm([[cx + d * 28, 134, -14, 14], [cx + d * 76, 118, -12, 10], [cx + d * 96, 76, -10, 7]], deep, -1.57 + d * 0.35);
    arm([[cx + d * 30, 160, 0, 14], [cx + d * 74, 166, 6, 10], [cx + d * 104, 136, 14, 7.4]], wat, -1.57 + d * 0.6, 7.6);
    arm([[cx + d * 26, 176, 16, 12], [cx + d * 48, 178, 26, 9], [cx + d * 62, 200, 32, 7.4]], wat, 1.57 - d * 0.6, 7);
  });
  // the column
  k.L(wat, [[cx, 190, -8, 48], [cx, 160, 0, 44], [cx, 104, 4, 40], [cx, 56, 4, 36], [cx, 34, 4, 30]]);
  for (let i = 0; i < 9; i++) { const f = (i - 4) / 4; k.L(i % 2 ? wat : deep, [[cx + f * 26, 40, 24 - Math.abs(f) * 12, 5], [cx + f * 38 + (i % 2) * 6, 110, 26 - Math.abs(f) * 18, 6], [cx + f * 52, 200, 22 - Math.abs(f) * 20, 8]], { flat: 0.7 }); }
  // crown of standing water
  for (let i = 0; i < 9; i++) { const f = (i - 4) / 4; k.L(wat, [[cx + f * 26, 26 + Math.abs(f) * 8, 14, 8], [cx + f * 38, 12 + Math.abs(f) * 10, 10, 4], [cx + f * 42 + 3, 0 + Math.abs(f) * 14 + (i % 2) * 6, 8, 1]]); }
  // faces: one great one, and the rest talking over it
  const F: [number, number, number, number][] = [[cx, 58, 1.5, 0], [cx - 30, 104, 0.95, 1], [cx + 29, 110, 1, 2], [cx - 5, 122, 0.85, 3], [cx - 27, 148, 0.85, 2], [cx + 22, 154, 0.95, 1], [cx - 4, 172, 0.8, 0], [cx + 44, 184, 0.7, 3], [cx - 42, 186, 0.75, 1]];
  F.forEach(([x, y, q, m]) => {
    const z = (y < 90 ? 46 : 58) - ((x - cx) / 10) ** 2 * 0.8 + (y > 165 ? 8 : 0);
    k.B(face, x, y, z - 8, 15 * q, 19 * q, 11 * q);
    k.L(face, [[x, y - 6 * q, z + 3 * q, 1.6 * q], [x, y + 1 * q, z + 5 * q, 2.4 * q]]);
    k.both((d) => { k.L(face, [[x + d * 2 * q, y - 7 * q, z + 3 * q, 2 * q], [x + d * 10 * q, y - (m === 1 ? 5 : 9) * q, z - 1 * q, 2 * q]]); k.B(face, x + d * 8 * q, y + 4 * q, z - 2, 4 * q, 3.4 * q, 4 * q); });
  });
  // front lip
  for (let i = 0; i < 9; i++) { const a = (i + 0.5) * 0.349; k.block(stone, cx + Math.cos(a) * 88, 206 + Math.sin(a) * 20, 62, 18, 12, i * 1.3); }
  for (let i = 0; i < 8; i++) { const a = (i + 1) * 0.349; k.block(stone, cx + Math.cos(a) * 84, 222 + Math.sin(a) * 9, 54, 17, 10, i * 2.1); }
  for (const [a, b] of [[-66, 212], [-58, 218], [30, 220], [40, 222], [74, 210]]) k.B(moss, cx + a, b, 76, 9, 4.4, 4);
  const p = k.render({ soften: 2, limit: 3, rim: 1.4 });
  F.forEach(([x, y, q, m], n) => {
    const gl = n ? 0xb0fff0 : 0xffffff;
    k.both((d) => {
      const [ex, ey] = [x + d * 6 * q, y - 2 * q];
      p.ellipse(ex, ey, 4 * q, (m === 3 ? 1.2 : 3) * q, 0x08202c);
      if (m !== 3) for (let i = -1; i <= 1; i++) k.lit(ex + i, ey, i ? mix(t, 0xa0fff0, 0.7) : gl), n || (k.lit(ex + i, ey - 1, 0xa0fff0), k.lit(ex + i, ey + 1, 0xa0fff0));
    });
    const [mw, mh] = [[5.4, 5], [3, 5], [5, 1.4], [3.4, 2.4]][m];
    p.ellipse(x, y + 10 * q, mw * q, mh * q, 0x08202c);
    if (!n) p.ellipse(x, y + 12 * q, 4, 3, 0x1a5a60);
  });
  // drips
  for (let i = 0; i < 26; i++) { const a = k.rnd() * 6.28; const X = cx + Math.cos(a) * (60 + k.rnd() * 50); const Y = 30 + k.rnd() * 150; if (!k.on(X, Y)) k.lit(X, Y, 0xa0fff0), p.px(X, Y + 1, t), p.px(X, Y + 2, t); }
  k.wash(cx, 60, 50, 0x80ffe8, 0.4);
  return k.out();
}

/** The Gatebreaker: built to go through walls, and still looking for one. */
function gatebreaker(t: RGB): Drawn {
  const k = new Kit(264, 196, [3, 4]);
  const hide = mat(mix(t, 0x5a4440, 0.3), 'skin', { size: 8, bump: 1.3 });
  const far = mat(darken(mix(t, 0x5a4440, 0.3), 0.4), 'skin', { size: 8, bump: 1.2 });
  const plate = mat(mix(0x6a6870, t, 0.2), 'metal', { bump: 1.1, gloss: 0.5 });
  const dark = mat(mix(0x3a3840, t, 0.15), 'metal', { bump: 1.1, gloss: 0.4 });
  const horn = boneMat(0xd8c8a0);
  const rivet = GOLD(0xa8804a);
  const hot = 0xff8030;
  for (const [x, z] of [[72, -20], [170, -18]]) k.L(far, [[x, 136, z, 22], [x + 4, 164, z, 15], [x + 4, 182, z, 14]]);
  // tail with a wrecking ball
  k.L(hide, [[44, 104, -4, 14], [22, 116, -4, 8], [12, 138, -2, 6]]), k.chain(dark, [[12, 140, 2, 0], [14, 158, 4, 0]], 4), k.B(dark, 15, 172, 6, 13, 13, 12);
  for (const a of [0.4, 1.6, 2.8, 4.2, 5.4]) k.S(plate, 15 + Math.cos(a) * 10, 172 + Math.sin(a) * 10, 12, 3.4, 15 + Math.cos(a) * 20, 172 + Math.sin(a) * 18);
  // bulk
  k.B(hide, 82, 102, 0, 50, 46, 40), k.B(hide, 146, 92, 4, 58, 54, 44);
  // back armour in overlapping courses, with spikes
  for (let i = 0; i < 6; i++) {
    const x = 50 + i * 24;
    const top = 58 - Math.sin((i + 1) * 0.55) * 26;
    k.P(i % 2 ? plate : dark, 34 + i, [[x - 17, top + 10], [x + 6, top], [x + 22, top + 4], [x + 26, top + 46], [x + 12, top + 58], [x - 10, top + 54], [x - 20, top + 34]], 6, 7, { slope: [-0.08, 0.16] });
    k.L(plate, [[x - 10, top + 14, 10, 10], [x + 6, top + 4, 16, 10]]);
    k.S(horn, x + 2, top + 4, 24, 7, x - 14, top - 22, 0.1);
    for (const [a, b] of [[-10, 24], [12, 16], [14, 42], [-4, 48]]) k.B(rivet, x + a, top + b, 47 + i, 2.6);
  }
  // near legs, shod in iron
  for (const [x, w] of [[74, 26], [162, 28]]) {
    k.L(hide, [[x, 126, 26, w], [x + 2, 156, 32, 19], [x + 2, 172, 32, 18]]);
    k.L(dark, [[x - 16, 154, 42, 4.4], [x + 2, 159, 52, 5], [x + 20, 154, 42, 4.4]]);
    k.P(plate, 44, [[x - 15, 160], [x + 19, 160], [x + 24, 184], [x - 19, 184]], 5, 6);
    for (const q of [-12, 2, 16]) k.B(horn, x + q, 185, 52, 6, 5, 6);
  }
  // head: a ram's face in iron, thrust forward
  k.L(hide, [[186, 96, 18, 38], [206, 108, 28, 29]]);
  k.L(horn, [[196, 72, 34, 12], [186, 50, 40, 11], [202, 34, 46, 9], [224, 40, 50, 7], [230, 58, 50, 4.4], [220, 66, 48, 1]]);
  k.L(horn, [[222, 74, 10, 8], [232, 52, 8, 7], [250, 52, 8, 5], [256, 68, 8, 1]]);
  k.P(plate, 42, [[196, 78], [226, 72], [246, 92], [254, 122], [244, 144], [222, 148], [202, 130]], 9, 11, { slope: [-0.04, 0] });
  k.P(dark, 54, [[218, 78], [230, 78], [244, 116], [240, 142], [228, 142], [226, 112]], 4, 6);
  for (const [a, b] of [[204, 86], [208, 122], [218, 140], [246, 104], [248, 126]]) k.B(rivet, a, b, 58, 3);
  k.L(horn, [[212, 142, 46, 6], [226, 154, 52, 6], [244, 146, 52, 4], [250, 132, 50, 1]]);
  const p = k.render({ soften: 1, limit: 3 });
  k.eye(213, 101, 5.4, 3.4, 0xffc040, 0.35, 2);
  p.ellipse(236, 132, 2, 3, INK), k.lit(236, 132, hot), k.lit(236, 133, hot);
  // furnace light between the courses
  for (let i = 0; i < 5; i++) { const x = 73 + i * 24; const top = 60 - Math.sin((i + 1.5) * 0.55) * 26; k.ember([[x, top + 4], [x + 3, top + 24], [x - 1, top + 46]], hot, 1); }
  k.ember([[132, 130], [138, 138], [134, 146]], hot, 1), k.ember([[52, 126], [58, 136], [54, 146]], hot, 1), k.ember([[196, 128], [190, 138]], hot, 1);
  for (let i = 0; i < 5; i++) k.wash(73 + i * 24, 70 - Math.sin((i + 1.5) * 0.55) * 26, 20, hot, 0.45);
  k.motes(12, [hot, 0xffd070], 90);
  return k.out();
}

/** The Soot Mother: cook to a kitchen that has been burning for eleven years. */
function sootmother(t: RGB): Drawn {
  const k = new Kit(228, 226, [2, 4]);
  const soot = mat(mix(t, 0x1e1a22, 0.5), 'fur', { size: 5, bump: 0.9 });
  const dress = mat(mix(t, 0x3a2a34, 0.45), 'cloth', { bump: 0.4 });
  const apron = mat(0xa89a90, 'cloth', { bump: 0.6 });
  const iron = mat(0x5a5862, 'metal', { bump: 0.9, gloss: 0.7 });
  const mitt = mat(0xa0402c, 'cloth', { bump: 0.7 });
  const hot = 0xff7a28;
  const x = 110;
  k.gown(dress, x, 112, 220, 32, 72, 0, 10, 14);
  k.P(apron, 28, [[x - 26, 112], [x + 26, 112], [x + 40, 186], [x + 22, 200], [x + 8, 190], [x - 10, 204], [x - 24, 192], [x - 40, 196]], 5, 6);
  k.B(dress, x, 98, 6, 45, 34, 28);
  k.P(apron, 32, [[x - 22, 80], [x + 22, 80], [x + 27, 118], [x - 27, 118]], 4, 4);
  k.L(apron, [[x - 20, 82, 36, 4], [x - 30, 62, 28, 4]]), k.L(apron, [[x + 20, 82, 36, 4], [x + 30, 62, 28, 4]]);
  k.L(mat(0x6a5a58, 'cloth'), [[x - 42, 114, 22, 5], [x, 121, 42, 5.4], [x + 42, 114, 22, 5]]);
  // ladle and knife hung from the belt
  k.L(iron, [[x - 30, 118, 40, 2.4], [x - 34, 148, 40, 2.4]], { straight: true }), k.B(iron, x - 35, 153, 40, 8, 7, 5);
  k.L(WOOD, [[x + 30, 118, 40, 3], [x + 31, 130, 40, 3]], { straight: true }), k.P(iron, 38, [[x + 26, 130], [x + 37, 130], [x + 39, 158], [x + 29, 152]], 2, 2);
  // arms: rolled sleeves, sooty forearms, one mitt with a pan, one with a poker
  k.both((d) => { k.B(dress, x + d * 45, 80, 10, 19, 18, 17); });
  k.L(soot, [[x - 50, 86, 14, 13], [x - 74, 108, 20, 12], [x - 78, 84, 32, 10]]), k.L(dress, [[x - 48, 84, 16, 15], [x - 64, 98, 20, 14]]);
  k.B(mitt, x - 78, 76, 36, 13, 14, 11), k.L(mitt, [[x - 70, 78, 42, 5], [x - 64, 68, 44, 4.4]]);
  k.L(WOOD, [[x - 80, 80, 48, 4], [x - 82, 50, 48, 4]], { straight: true }), k.B(iron, x - 82, 26, 44, 25, 24, 8), k.B(mat(0x1c1418, 'metal', { bump: 0.6 }), x - 82, 26, 50, 20, 19, 3), k.ring(iron, x - 82, 26, 51, 23, 22, 2.4);
  for (let i = 0; i < 3; i++) k.L(mitt, [[x - 88, 72 + i * 5, 52, 3.4], [x - 74, 73 + i * 5, 53, 3.4]]);
  k.L(soot, [[x + 50, 86, 14, 13], [x + 76, 104, 22, 12], [x + 84, 128, 34, 10]]), k.L(dress, [[x + 48, 84, 16, 15], [x + 66, 96, 22, 14]]);
  k.L(iron, [[x + 80, 92, 44, 3.4], [x + 92, 196, 44, 3.4]], { straight: true }), k.L(iron, [[x + 91, 190, 44, 3.4], [x + 104, 196, 44, 3.4], [x + 106, 184, 44, 1]]), k.ring(iron, x + 79, 86, 44, 6, 6, 2.4);
  k.B(mitt, x + 85, 134, 40, 13, 13, 10); for (let i = 0; i < 3; i++) k.L(mitt, [[x + 78, 129 + i * 5.4, 50, 3.6], [x + 93, 130 + i * 5.4, 50, 3.6]]);
  // head: a cinder in a kerchief
  k.B(soot, x, 72, 14, 22, 12, 14);
  k.B(soot, x, 50, 16, 29, 26, 23);
  k.both((d) => { k.L(soot, [[x + d * 4, 44, 39, 5], [x + d * 22, 38, 32, 5]]); k.B(soot, x + d * 19, 60, 32, 8, 7, 7); });
  k.B(soot, x, 54, 40, 6, 5.4, 6);
  const ker = mat(0xa8362e, 'cloth', { bump: 0.5 });
  k.L(ker, [[x - 30, 38, 14, 7], [x - 16, 24, 30, 9], [x, 20, 34, 10], [x + 16, 24, 30, 9], [x + 30, 38, 14, 7]]), k.B(ker, x, 24, 10, 28, 17, 18);
  k.L(ker, [[x + 28, 34, 16, 6], [x + 42, 26, 14, 6], [x + 52, 32, 12, 1.4]]), k.L(ker, [[x + 28, 38, 14, 5], [x + 40, 46, 12, 5], [x + 46, 58, 10, 1.4]]);
  for (const [a, b, c] of [[-18, 20, 32], [0, 14, 34], [16, 19, 32], [-8, 26, 42], [10, 26, 42]]) k.B(apron, x + a, b, c, 3, 3, 2);
  const p = k.render({ soften: 1, limit: 3 });
  k.eye(x - 12, 49, 6.4, 4.4, 0xffb040, 0.25, 2), k.eye(x + 12, 49, 6.4, 4.4, 0xffb040, -0.25, 2);
  const M: P2[] = [[x - 19, 62], [x - 8, 65], [x + 8, 65], [x + 19, 62], [x + 12, 75], [x, 78], [x - 12, 75]];
  p.poly(M, 0x1c0808);
  for (let y = 66; y < 77; y++) for (let i = -13; i <= 13; i++) if (Math.hypot(i / 14, (y - 74) / 7) < 0.9) k.lit(x + i, y, Math.hypot(i / 14, (y - 74) / 7) < 0.5 ? 0xffd060 : hot);
  for (const i of [-11, -4, 5, 12]) p.rect(x + i - 1, 64, 4, 5, 0x3a2c30);
  // embers in seams, singed hems
  k.ember([[x - 70, 96], [x - 76, 104], [x - 72, 112]], hot), k.ember([[x + 78, 106], [x + 84, 114], [x + 80, 122]], hot);
  for (let X = 0; X < 224; X++) for (let y = 222; y > 150; y--) if (k.on(X, y)) { if (k.rnd() < 0.75) k.lit(X, y, hot), k.rnd() < 0.5 && k.on(X, y - 1) && k.lit(X, y - 1, 0xc04018); break; }
  for (const [a, b, r] of [[-8, 150, 5], [16, 172, 4], [-22, 176, 4], [4, 104, 3]]) { p.ellipse(x + a, b, r, r * 0.8, 0x2a1a1c); for (let q = 0; q < 6.28; q += 0.4) if (Math.sin(q * 3) > -0.2) k.lit(x + a + Math.cos(q) * r, b + Math.sin(q) * r * 0.8, hot); }
  for (const [a, h, s] of [[-92, 14, 1], [-82, 20, 2], [-72, 15, 3]]) k.flame(x + a, 32, 6, h, hot, 2, s);
  k.wash(x, 70, 40, hot, 0.5), k.wash(x - 82, 26, 34, hot, 0.5);
  k.motes(26, [hot, 0xffd070], 200);
  return k.out();
}

/** Sergeant Gaunt: tall, polite, and very good with the long end. */
function gaunt(t: RGB): Drawn {
  const k = new Kit(170, 212, [2, 4]);
  const coat = mat(t, 'cloth', { bump: 0.4 });
  const plate = mat(mix(t, 0x8a88a8, 0.55), 'metal', { bump: 0.5, gloss: 0.8 });
  const dark = mat(mix(darken(t, 0.5), 0x241c34, 0.4), 'cloth', { bump: 0.4 });
  const steel = mat(0xb0b4d0, 'metal', { gloss: 1.1 });
  const brass = GOLD(0xb89048);
  const x = 72;
  k.both((d) => { k.L(dark, [[x + d * 10, 120, 0, 9], [x + d * 13, 160, 4, 7]]); k.L(plate, [[x + d * 13, 154, 6, 8.4], [x + d * 14, 192, 4, 6]]); k.S(plate, x + d * 13, 156, 14, 6, x + d * 15, 144); k.L(plate, [[x + d * 15, 199, 8, 7], [x + d * 26, 203, 12, 4.4]]); });
  // long coat, split
  k.both((d) => k.P(coat, 8, [[x + d * 2, 100], [x + d * 19, 98], [x + d * 27, 140], [x + d * 36, 188], [x + d * 22, 184], [x + d * 14, 192], [x + d * 6, 140]], 5, 6));
  k.both((d) => { k.L(coat, [[x + d * 14, 106, 16, 5], [x + d * 22, 150, 18, 6], [x + d * 29, 186, 14, 3]]); k.L(brass, [[x + d * 4, 108, 18, 1.4], [x + d * 8, 142, 18, 1.4], [x + d * 15, 190, 16, 1.4]]); });
  k.B(coat, x, 86, 4, 21, 28, 15);
  k.P(plate, 16, [[x - 17, 62], [x + 17, 62], [x + 19, 82], [x, 98], [x - 19, 82]], 5, 6);
  k.L(steel, [[x, 62, 26, 1.8], [x, 95, 22, 1.8]]);
  k.L(dark, [[x - 19, 104, 13, 4], [x, 109, 24, 4.4], [x + 19, 104, 13, 4]]), k.L(brass, [[x - 9, 109, 24, 2], [x + 9, 109, 24, 2]]), k.gem(glass(0xa060f0, { glow: 0.55 }), x, 109, 27, 7, 7, 8);
  // left arm: hand behind, politely
  k.L(coat, [[x - 24, 70, 8, 8], [x - 36, 94, 6, 7], [x - 22, 112, -4, 6]]);
  // right: halberd
  k.L(WOOD, [[x + 44, 206, 24, 3], [x + 54, 30, 24, 3]], { straight: true });
  k.shard(steel, x + 54, 34, 28, 5, x + 56, -4, 0.9);
  k.P(steel, 26, [[x + 56, 36], [x + 70, 28], [x + 84, 32], [x + 88, 50], [x + 80, 66], [x + 70, 60], [x + 56, 58]], 6, 6, { slope: [-0.1, 0] });
  k.S(steel, x + 52, 46, 28, 6, x + 30, 40, 0.12), k.L(brass, [[x + 47, 60, 30, 2.4], [x + 60, 61, 30, 2.4]], { straight: true }), k.L(brass, [[x + 48, 34, 30, 2.4], [x + 61, 35, 30, 2.4]], { straight: true });
  k.L(mat(0x7a3a9a, 'cloth'), [[x + 52, 64, 28, 3], [x + 42, 78, 26, 4], [x + 46, 94, 24, 1.2]]);
  k.L(coat, [[x + 24, 70, 8, 8], [x + 40, 92, 14, 7], [x + 50, 84, 26, 6]]), k.L(plate, [[x + 42, 91, 22, 7.4], [x + 48, 86, 28, 7]]);
  k.B(plate, x + 51, 82, 32, 7, 7, 6); for (let i = 0; i < 4; i++) k.L(plate, [[x + 46, 77 + i * 3.4, 37, 2], [x + 56, 78 + i * 3.4, 38, 2]]);
  k.both((d) => { for (let i = 1; i >= 0; i--) k.B(plate, x + d * (25 + i * 3), 64 + i * 7, 14 - i * 3, 12, 8, 11); k.L(brass, [[x + d * 14, 62, 22, 1.6], [x + d * 26, 71, 24, 1.8], [x + d * 37, 64, 16, 1.6]]); });
  // helm with a hood of mail: a long narrow bucket
  k.L(dark, [[x - 15, 56, 10, 7], [x, 62, 18, 8], [x + 15, 56, 10, 7]]);
  k.B(dark, x, 40, 2, 19, 24, 14);
  k.P(plate, 12, [[x - 13, 22], [x, 10], [x + 13, 22], [x + 14, 46], [x + 6, 62], [x - 6, 62], [x - 14, 46]], 6, 10);
  k.L(steel, [[x, 8, 20, 2], [x, 34, 30, 2.4], [x, 61, 24, 2]]);
  k.L(brass, [[x - 14, 32, 20, 1.8], [x, 29, 31, 2], [x + 14, 32, 20, 1.8]]);
  k.L(mat(0x7a3a9a, 'feather', { size: 4 }), [[x, 10, 14, 4], [x - 6, -1, 12, 5], [x - 20, 2, 8, 5], [x - 28, 14, 4, 1.4]]);
  const p = k.render({ soften: 1, limit: 2.4 });
  k.both((d) => { p.poly([[x + d * 2, 38], [x + d * 12, 36], [x + d * 12, 40], [x + d * 3, 42]], INK); for (let i = 5; i < 10; i++) k.lit(x + d * i, 38.5, i === 7 ? 0xffffff : 0xc080ff), i > 5 && i < 9 && k.lit(x + d * i, 39.5, 0x9050e0); });
  for (let j = 0; j < 3; j++) for (const i of [-6, -3, 3, 6]) p.px(x + i, 48 + j * 3, INK);
  for (let y = 48; y < 62; y += 3) for (const d of [-1, 1]) p.px(x + d * 16, y, plate.ramp[5]), p.px(x + d * 18, y + 1, plate.ramp[4]);
  k.motes(6, [0xc080ff], 190, 0);
  return k.out();
}

/** Corporal Grim: short, wide, and carrying the fire. */
function grim(t: RGB): Drawn {
  const k = new Kit(208, 186, [2, 4]);
  const coat = mat(t, 'cloth', { bump: 0.5 });
  const iron = mat(0x5e5a66, 'metal', { bump: 0.9, gloss: 0.6 });
  const dark = mat(0x3a3036, 'cloth', { bump: 0.5 });
  const horn = boneMat(0xe0d0a8);
  const brass = GOLD(0xc08a3a);
  const beard = mat(0xc05a28, 'fur', { bump: 1 });
  const hot = 0xff8a28;
  const x = 102;
  k.both((d) => { k.L(dark, [[x + d * 20, 130, 0, 16], [x + d * 24, 152, 4, 13]]); k.L(iron, [[x + d * 24, 148, 8, 14], [x + d * 25, 164, 8, 12]]); k.B(iron, x + d * 29, 172, 12, 18, 8, 12); });
  k.P(coat, 6, [[x - 40, 112], [x + 40, 112], [x + 48, 146], [x + 20, 142], [x, 150], [x - 20, 142], [x - 48, 146]], 6, 8);
  k.B(coat, x, 98, 2, 45, 38, 30);
  k.B(iron, x, 86, 8, 43, 26, 27);
  k.L(mat(0x4a2c1c, 'skin'), [[x - 44, 116, 20, 6], [x, 125, 40, 7], [x + 44, 116, 20, 6]]);
  k.P(brass, 42, [[x - 13, 114], [x + 13, 114], [x + 15, 126], [x, 138], [x - 15, 126]], 4, 4), k.gem(glass(hot, { glow: 0.5 }), x, 124, 48, 5, 5, 6);
  k.both((d) => k.P(mat(0x5a3422, 'skin'), 32, [[x + d * 24, 118], [x + d * 38, 115], [x + d * 40, 134], [x + d * 26, 137]], 4, 5));
  // left fist with a flail of fire in a cage
  k.L(coat, [[x - 42, 78, 10, 13], [x - 60, 98, 18, 12], [x - 62, 76, 30, 10]]), k.L(iron, [[x - 62, 92, 26, 13], [x - 62, 76, 32, 12]]);
  k.L(WOOD, [[x - 62, 92, 42, 3.4], [x - 64, 40, 42, 3.4]], { straight: true }), k.B(iron, x - 64, 40, 42, 5, 4.4, 5);
  k.chain(iron, [[x - 64, 37, 42, 0], [x - 78, 28, 42, 0], [x - 84, 44, 44, 0]], 3.4);
  k.B(BLACK, x - 84, 58, 40, 10, 10, 6); k.ring(iron, x - 84, 58, 46, 11, 12, 2.4), k.ring(iron, x - 84, 58, 48, 4, 12, 1.8), k.L(iron, [[x - 95, 58, 48, 1.8], [x - 73, 58, 48, 1.8]], { straight: true });
  for (const a of [0.5, 2.6, 3.7, 5.7]) k.S(iron, x - 84 + Math.cos(a) * 11, 58 + Math.sin(a) * 12, 46, 3, x - 84 + Math.cos(a) * 18, 58 + Math.sin(a) * 19);
  k.B(iron, x - 62, 70, 40, 10, 10, 8); for (let i = 0; i < 4; i++) k.L(iron, [[x - 69, 63 + i * 4.6, 47, 2.8], [x - 56, 64 + i * 4.6, 48, 2.8]]);
  // right hand holding a pot of coals
  k.L(coat, [[x + 42, 78, 10, 13], [x + 62, 98, 18, 12], [x + 62, 114, 28, 10]]), k.L(iron, [[x + 63, 100, 24, 13], [x + 63, 114, 30, 12]]);
  k.B(iron, x + 63, 122, 34, 10, 9, 8);
  k.L(iron, [[x + 50, 138, 40, 1.8], [x + 63, 126, 42, 1.8], [x + 77, 138, 40, 1.8]]), k.B(iron, x + 63, 148, 38, 17, 13, 13), k.L(iron, [[x + 47, 139, 42, 3], [x + 63, 143, 52, 3], [x + 80, 139, 42, 3]]);
  k.both((d) => { k.B(iron, x + d * 44, 68, 14, 20, 16, 18); k.L(brass, [[x + d * 26, 74, 26, 2.2], [x + d * 44, 83, 32, 2.4], [x + d * 63, 74, 20, 2.2]]); k.S(iron, x + d * 48, 56, 22, 6, x + d * 58, 36); });
  // helm, horns, beard
  k.B(dark, x, 58, 14, 24, 14, 15);
  k.B(mat(0xd8a080, 'skin', { shade: 0.5 }), x, 52, 20, 19, 17, 15);
  k.B(mat(0xd88a70, 'skin'), x, 54, 36, 6, 5, 5);
  for (let i = 0; i < 9; i++) k.L(beard, [[x + (i - 4) * 4.4, 60, 34 - Math.abs(i - 4) * 1.6, 5.4], [x + (i - 4) * 5.4, 80, 38 - Math.abs(i - 4) * 2, 5], [x + (i - 4) * 4, 100 - Math.abs(i - 4) * 5, 38 - Math.abs(i - 4) * 2, 1.4]]);
  k.both((d) => k.L(beard, [[x + d * 2, 60, 40, 4], [x + d * 13, 63, 38, 4], [x + d * 22, 58, 34, 1.2]]));
  k.B(iron, x, 32, 16, 25, 20, 20), k.L(iron, [[x - 25, 40, 22, 5], [x, 44, 40, 5.4], [x + 25, 40, 22, 5]]), k.L(iron, [[x, 12, 34, 3], [x, 42, 44, 3.4], [x, 53, 42, 2.4]]);
  for (const i of [-19, -10, 10, 19]) k.B(brass, x + i, 41, 38 - Math.abs(i) * 0.4 + 5, 2.4);
  k.both((d) => { k.L(horn, [[x + d * 22, 30, 24, 8.4], [x + d * 40, 26, 24, 7], [x + d * 48, 8, 22, 4.4], [x + d * 42, -3, 20, 1]]); k.ring(brass, x + d * 25, 30, 26, 3, 9, 2.4); });
  const p = k.render({ soften: 1, limit: 2.6 });
  k.eye(x - 9, 51, 4, 3, 0xffc040, 0.25, 1.6), k.eye(x + 9, 51, 4, 3, 0xffc040, -0.25, 1.6);
  k.flame(x - 84, 66, 7, 22, hot, 2, 2);
  for (const q of [-12, 0, 12]) p.line(x - 84 + q * 0.9, 50, x - 84 + q * 0.9, 66, iron.ramp[1]);
  for (const [a, h, s] of [[-9, 12, 3], [0, 19, 4], [9, 13, 5]]) k.flame(x + 63 + a, 141, 6, h, hot, 1, s);
  k.ember([[x + 54, 150], [x + 62, 156], [x + 72, 151]], hot);
  k.wash(x - 84, 58, 38, hot, 0.6), k.wash(x + 63, 138, 38, hot, 0.6);
  k.motes(14, [hot, 0xffd070], 130);
  return k.out();
}

/** The living dark: a piece of the corridor that leans over to see who is there. */
function livingdark(t: RGB): Drawn {
  const k = new Kit(164, 146, [2, 4]);
  const ink = mat(mix(t, 0x1a2244, 0.6), 'cloth', { bump: 0.4, range: 0.95 });
  const deep = mat(mix(t, 0x141a38, 0.75), 'cloth', { bump: 0.4, range: 0.9 });
  const x = 66;
  // a spill on the floor that has stood up
  for (let i = 0; i < 13; i++) { const f = (i - 6) / 6; k.L(i % 2 ? ink : deep, [[x + f * 26, 104, 6 - Math.abs(f) * 8, 12], [x + f * 50, 126, 10 - Math.abs(f) * 6, 7], [x + f * 64 + (i % 3) * 3, 138 - Math.abs(f) * 5, 10 - Math.abs(f) * 6, 1.6]]); }
  k.L(ink, [[x - 4, 112, 0, 29], [x - 14, 90, 2, 32], [x - 2, 58, 6, 33], [x + 24, 40, 12, 27], [x + 48, 44, 16, 15], [x + 60, 58, 18, 6], [x + 58, 70, 18, 1.4]]);
  // rags trailing off the crest and dripping from the overhang
  for (const [a, b, c, e, z] of [[-32, 74, -58, 58, 0], [-30, 56, -52, 32, 0], [-18, 36, -36, 12, 0], [4, 22, -10, 4, 0]]) k.L(deep, [[x + a, b, z, 13], [x + (a + c) / 2, (b + e) / 2 + 4, z - 2, 8], [x + c, e, z - 4, 1]]);
  for (const [a, b, l] of [[28, 62, 26], [38, 58, 34], [47, 54, 22]]) k.L(ink, [[x + a, b, 20, 5], [x + a + 1, b + l * 0.6, 20, 2.4], [x + a - 1, b + l, 20, 1]]);
  // thin arms feeling along the ground
  const arm = (pts: P4[], a: number) => { k.L(ink, pts); const e = pts[pts.length - 1]; k.hand(ink, e[0], e[1], e[2] + 3, 4.6, a, { len: 4, spread: 0.3, claw: mat(0x8a90b0, 'smooth', { gloss: 1 }) }); };
  arm([[x + 18, 84, 24, 7], [x + 46, 92, 30, 4.6], [x + 66, 116, 34, 3.6]], 0.9);
  arm([[x - 26, 92, 20, 7], [x - 46, 100, 26, 4.6], [x - 50, 118, 30, 3.6]], 1.9);
  const p = k.render({ soften: 1, limit: 3, rim: 1.8 });
  // eyes opened anywhere there was room
  for (const [a, b, r, s] of [[26, 38, 6.4, 0.25], [4, 46, 7.4, 0.1], [-14, 62, 4.6, -0.2], [42, 44, 3.6, 0.2], [-22, 86, 3.4, 0], [14, 28, 3, 0], [-6, 34, 2.6, 0], [2, 96, 4, 0.2], [-14, 108, 2.8, 0], [18, 108, 2.6, 0], [-30, 72, 2.2, 0]]) {
    k.eye(x + a, b, r, r * 0.62, 0xbfe8ff, s, 1);
    if (r > 3.2) p.ellipse(x + a + r * 0.25, b + 0.5, Math.max(1, r * 0.26), Math.max(1, r * 0.4), INK), k.glow.ellipse(x + a + r * 0.25, b + 0.5, Math.max(1, r * 0.26), Math.max(1, r * 0.4), 0x000000);
  }
  // a crooked grin down its front, thin as a cut
  for (let i = 0; i <= 44; i++) {
    const f = i / 44;
    const X = x - 18 + i;
    const Y = 78 - f * 12 + Math.sin(f * 3.14) * 9;
    const h = Math.sin(f * 3.14) * 5 + 1;
    for (let j = -h; j <= h; j++) p.px(X, Y + j, 0x04040a);
    const th = h * (1 - Math.abs((i % 5) - 2) / 2.6);
    for (let j = 0; j < th * 0.9; j++) k.lit(X, Y - h + j, 0xd8ecff), k.lit(X, Y + h - j * 0.8, 0x9ab8e0);
  }
  k.mist(122, 144, 0.5);
  k.motes(12, [0x6a80c0, 0x4a4a90], 120);
  return k.out();
}

/** A clockling: eight spare hands and a grudge against anyone on time. */
function clockling(t: RGB): Drawn {
  const k = new Kit(148, 134, [2, 4]);
  const gold = mat(t, 'metal', { bump: 0.5, gloss: 0.9, range: 1.3 });
  const steel = mat(0x6a6c88, 'metal', { gloss: 1 });
  const ivory = mat(0xf0e4c8, 'smooth', { gloss: 0.4, range: 0.9 });
  const x = 71;
  const y = 58;
  // legs: clock hands
  k.both((d) => {
    for (const [kx, ky, fx, fy, z] of [[34, 34, 62, 92, -10], [44, 52, 66, 116, 0], [34, 76, 46, 126, 12], [18, 88, 20, 128, 18]]) {
      k.L(gold, [[x + d * 20, y + 6, z, 4], [x + d * kx, ky, z + 2, 3.4]], { straight: true });
      k.B(steel, x + d * kx, ky, z + 4, 5, 5, 5);
      const [ux, uy] = [(fx - kx) / Math.hypot(fx - kx, fy - ky), (fy - ky) / Math.hypot(fx - kx, fy - ky)];
      k.shard(gold, x + d * (kx + ux * 4), ky + uy * 4, z + 3, 4.4, x + d * fx, fy, 0.9);
    }
  });
  // key in its back, bells on top
  k.L(steel, [[x, 30, -6, 3], [x, 12, -6, 3]], { straight: true }), k.ring(steel, x - 7, 8, -6, 6, 6, 2.4), k.ring(steel, x + 7, 8, -6, 6, 6, 2.4);
  k.both((d) => { k.B(gold, x + d * 23, 26, 2, 12, 10, 10), k.B(steel, x + d * 23, 15, 6, 3); });
  k.B(gold, x, y, 0, 37, 36, 22);
  k.ring(gold, x, y, 20, 31, 31, 5), k.B(ivory, x, y, 12, 28, 28, 10);
  k.both((d) => k.L(gold, [[x + d * 4, y - 6, 26, 2.4], [x + d * 19, y - 15, 22, 2.8]]));
  k.B(steel, x, y + 5, 26, 3.4, 3.4, 3);
  const p = k.render({ soften: 1, limit: 2.4 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; p.rect(x + Math.cos(a) * 23 - 1, y + Math.sin(a) * 23 - 1, i % 3 ? 2 : 3, i % 3 ? 2 : 3, 0x2a1a24); }
  k.eye(x - 10, y - 3, 5, 4, 0xff5a30, 0.25, 1.4), k.eye(x + 10, y - 3, 5, 4, 0xff5a30, -0.25, 1.4);
  p.poly([[x - 12, y + 11], [x + 12, y + 11], [x + 7, y + 19], [x - 7, y + 19]], 0x1a0c14);
  for (let i = -2; i <= 2; i++) p.poly([[x + i * 5 - 2, y + 11], [x + i * 5 + 2, y + 11], [x + i * 5, y + 16]], gold.ramp[5]);
  return k.out();
}

export const HD9: Record<string, HdArt> = {
  chainwarden, lampeater, silverkael: silver('kael'), silverlyra: silver('lyra'), silvertobin: silver('tobin'), silvervex: silver('vex'), stoppedhour, keepermorvane, riderblack, answerer,
  gatebreaker, sootmother, gaunt, grim, livingdark, clockling,
};
