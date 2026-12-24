/**
 * Bosses with a drawing of their own, by enemy id. Each was first met as a bigger or recoloured common monster, and still names that
 * family as its `art`; the 2D look draws them from here instead (`foeArt` in monsters.ts). HD-2D has its own sculptures of them.
 * `t` is the boss's colour, which a phase may change.
 */
import { PixelCanvas, darken, lighten, mix, rng, shade3, type RGB } from '../engine/pixel';
import { INK, type Art } from './monsterparts';

type P = [number, number][];
const BONE = 0xe4dcc4;
const STEEL = 0xc8d0e0;
const GOLD = 0xe0b04c;
const WOOD = 0x8a5a34;

/** The shadow it stands in. */
const ground = (p: PixelCanvas, x: number, y: number, r: number) => p.ellipse(x, y, r, 2, 0x18121c);
/** Lit from the upper left: lighter on that side, darker on the other. */
const lit = (c: RGB, x0: number, x1: number) => (x: number) => (x < x0 + (x1 - x0) * 0.25 ? lighten(c, 0.22) : x > x0 + (x1 - x0) * 0.68 ? darken(c, 0.3) : c);
/** A spike from its base (two points) to its tip, half light and half dark. */
function spike(p: PixelCanvas, x0: number, y0: number, x1: number, y1: number, tx: number, ty: number, c: RGB) {
  const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
  p.poly([[x0, y0], [tx, ty], [mx, my]], lighten(c, 0.25));
  p.poly([[mx, my], [tx, ty], [x1, y1]], darken(c, 0.25));
  p.line(Math.round(mx), Math.round(my), tx, ty, c);
}
/** A row of teeth pointing down (1) or up (-1). */
function teeth(p: PixelCanvas, x0: number, x1: number, y: number, dir: 1 | -1, len = 2, c: RGB = BONE) {
  for (let x = x0; x < x1; x += 3) {
    p.rect(x, dir > 0 ? y : y - 1, 2, 1, c);
    for (let k = 1; k < len; k++) p.px(x, y + dir * k + (dir > 0 ? 0 : 0), c);
  }
}
/** Eyes that shine out of the dark. */
function glare(p: PixelCanvas, x: number, y: number, c: RGB, w = 3) {
  p.rect(x, y, w, 2, c);
  p.rect(x + 1, y, 1, 1, lighten(c, 0.8));
}

/** Two pirate captains of one build: hat with a feather, long coat, hook and cutlass. */
const captain = (o: { skin: RGB; beard: RGB; plume: RGB; drowned?: boolean }): Art => (t) => {
  const p = new PixelCanvas(46, 52);
  ground(p, 21, 50, 13);
  // boots, breeches, coat tails
  for (const x of [13, 23]) {
    p.rect(x, 37, 6, 6, o.drowned ? 0x3a4440 : 0x4a3a34);
    p.rect(x - 1, 42, 8, 7, o.drowned ? 0x2c3230 : 0x5a3820);
    p.rect(x - 1, 42, 8, 2, o.drowned ? 0x44504c : 0x7a5030);
  }
  p.poly([[11, 22], [30, 22], [35, 43], [28, 41], [24, 33], [17, 33], [13, 41], [6, 43]], lit(t, 6, 35));
  p.rect(16, 21, 9, 12, 0xe0d8c4);
  p.rect(20, 21, 1, 12, 0xb0a48c);
  p.rect(11, 32, 19, 3, 0x3a281c);
  p.rect(18, 31, 5, 5, GOLD);
  p.rect(19, 33, 3, 1, 0x3a281c);
  for (const y of [24, 27, 30]) p.px(14, y, GOLD), p.px(26, y, GOLD);
  // the arm with the hook, and the one with the cutlass
  p.poly([[8, 22], [13, 21], [12, 32], [6, 33]], lighten(t, 0.12));
  p.rect(5, 32, 7, 2, GOLD);
  p.line(8, 34, 8, 36, STEEL);
  p.line(8, 37, 5, 38, STEEL);
  p.line(4, 37, 4, 35, STEEL);
  p.poly([[28, 21], [33, 22], [38, 29], [34, 32], [28, 27]], darken(t, 0.25));
  p.rect(35, 28, 4, 4, o.skin);
  p.poly([[37, 27], [41, 8], [45, 5], [44, 13], [40, 28]], STEEL);
  p.line(41, 24, 44, 9, 0xffffff);
  p.rect(34, 26, 8, 2, GOLD);
  // head
  p.rect(15, 11, 12, 10, o.skin);
  p.rect(15, 11, 2, 9, darken(o.beard, 0.2));
  p.poly([[14, 16], [28, 16], [26, 23], [21, 27], [16, 23]], o.beard);
  p.rect(19, 17, 6, 1, o.drowned ? 0x0a1814 : 0x8a3a30);
  if (o.drowned) {
    glare(p, 18, 13, 0x90ffe0, 2);
    glare(p, 23, 13, 0x90ffe0, 2);
    // weed and barnacles
    for (const [x, y, n] of [[12, 24, 8], [27, 26, 9], [17, 24, 5], [31, 34, 6]]) for (let k = 0; k < n; k++) p.px(x + (k % 3 === 1 ? 1 : 0), y + k, 0x5a9a4a);
    for (const [x, y] of [[9, 26], [30, 29], [24, 38]]) p.rect(x, y, 2, 2, 0xd8d8c8);
  } else {
    p.rect(18, 13, 2, 2, 0x18121c);
    p.rect(22, 11, 5, 1, 0x18121c);
    p.rect(23, 12, 3, 4, 0x18121c);
  }
  // the hat
  p.poly([[7, 11], [12, 5], [16, 2], [26, 2], [30, 5], [35, 11], [27, 9], [21, 11], [15, 9]], lit(darken(t, 0.25), 7, 35));
  p.line(8, 11, 15, 9, GOLD);
  p.line(15, 9, 21, 11, GOLD);
  p.line(21, 11, 27, 9, GOLD);
  p.line(27, 9, 34, 11, GOLD);
  p.poly([[14, 5], [8, 0], [2, 1], [0, 6], [6, 4]], o.plume);
  p.line(13, 5, 3, 3, darken(o.plume, 0.25));
  p.outline(INK);
  return p;
};

/** Three great wolves of one build, told apart by what grows on their backs. Heads to the right. */
const wolf = (o: { back: 'smoke' | 'bone' | 'ice'; eye: RGB }): Art => (t) => {
  const p = new PixelCanvas(54, 42);
  const d = darken(t, 0.3);
  const l = lighten(t, 0.18);
  ground(p, 25, 40, 21);
  // tail, far legs, body
  p.poly([[8, 20], [2, 13], [0, 6], [5, 9], [12, 17]], d);
  for (const x of [13, 33]) p.poly([[x, 25], [x + 6, 25], [x + 5, 32], [x + 7, 39], [x + 1, 39], [x + 1, 32]], darken(t, 0.45));
  p.poly([[7, 19], [14, 14], [26, 15], [36, 11], [43, 16], [42, 27], [34, 31], [25, 27], [15, 28], [8, 26]], (x, y) => (y < 17 + (x % 5) ? l : y > 24 + (x % 3) ? d : t));
  p.poly([[6, 21], [14, 20], [15, 28], [11, 33], [12, 39], [5, 39], [6, 32]], t);
  p.poly([[32, 21], [40, 21], [40, 32], [42, 39], [35, 39], [34, 31]], t);
  for (const x of [5, 8, 11, 35, 38, 41]) p.px(x, 38, BONE);
  // head with the jaws open
  p.poly([[35, 12], [38, 5], [40, 1], [42, 6], [47, 9], [53, 13], [53, 16], [45, 18], [39, 21]], (_x, y) => (y < 9 ? l : t));
  p.poly([[40, 19], [46, 19], [51, 21], [50, 24], [43, 24]], d);
  p.rect(44, 17, 8, 3, 0x6a1a2a);
  teeth(p, 44, 53, 16, 1, 3);
  teeth(p, 45, 51, 21, -1, 2);
  p.px(53, 12, INK);
  p.px(52, 12, INK);
  glare(p, 43, 10, o.eye);
  if (o.back === 'smoke') {
    for (const [x, y, h] of [[10, 18, 9], [16, 15, 11], [22, 15, 12], [28, 15, 11], [33, 12, 10]]) {
      p.poly([[x - 2, y], [x - 4, y - h + 2], [x - 1, y - h + 5], [x, y - h], [x + 3, y - 4], [x + 3, y]], (_, yy) => (yy < y - h * 0.5 ? 0xb070f0 : 0x6a38a8));
    }
    for (const [x, y] of [[7, 36], [38, 36], [16, 37], [2, 9]]) p.rect(x, y, 3, 1, 0xb070f0);
    glare(p, 46, 12, o.eye, 2);
    glare(p, 40, 8, o.eye, 2);
  } else if (o.back === 'bone') {
    for (let k = 0; k < 7; k++) spike(p, 9 + k * 4, 18 - (k > 4 ? k - 2 : 1), 12 + k * 4, 18 - (k > 4 ? k - 2 : 1), 7 + k * 4, 9 - (k > 4 ? k - 4 : 0), BONE);
    // ribs show through the hide, with a cold light inside
    p.ellipse(24, 22, 6, 4.5, 0x142430);
    p.ellipse(24, 22, 3, 2, 0x4aa8d0);
    for (const x of [19, 22, 25, 28]) p.line(x, 18, x + 1, 26, BONE);
    p.poly([[42, 8], [48, 9], [53, 13], [45, 14], [41, 12]], BONE);
    p.ellipse(44.5, 11, 1.8, 1.8, INK);
    p.px(44, 10, o.eye);
    p.px(45, 11, o.eye);
  } else {
    for (const [x, y, tx, ty] of [[8, 19, 3, 6], [13, 16, 10, 2], [19, 16, 18, 0], [25, 16, 26, 1], [31, 14, 33, 0]]) spike(p, x, y, x + 5, y - 1, tx, ty, 0x90d0f4);
    for (const x of [46, 50]) spike(p, x, 17, x + 2, 17, x + 1, 25, 0xc8ecff);
    p.poly([[36, 17], [42, 20], [40, 27], [37, 23], [35, 28], [33, 21]], 0xffffff);
    for (const x of [6, 36]) p.rect(x, 34, 5, 1, 0x90d0f4);
  }
  p.outline(INK);
  return p;
};

/** Two crabs as big as boats: what they wear on their backs tells whose shore it is. */
const crab = (crown: 'salt' | 'coral'): Art => (t) => {
  const p = new PixelCanvas(54, 42);
  const d = darken(t, 0.3);
  ground(p, 27, 40, 22);
  for (const k of [-1, 1] as const)
    for (const [a, b] of [[14, 24], [11, 20], [8, 16]]) {
      p.line(27 + k * a, 29, 27 + k * b, 31, d, 3);
      p.line(27 + k * b, 31, 27 + k * (b + 2), 39, d, 2);
    }
  if (crown === 'salt') for (const [x, tx, ty] of [[12, 8, 7], [17, 15, 2], [23, 24, 0], [29, 33, 1], [35, 41, 6]]) spike(p, x, 19, x + 6, 19, tx, ty, 0xb8e4fa);
  else {
    const c = 0xf05878;
    for (const [x, y, tx, ty] of [[14, 18, 9, 7], [20, 16, 18, 3], [27, 16, 28, 1], [33, 16, 37, 4], [39, 18, 45, 8]]) {
      p.line(x, y, tx, ty, c, 2);
      p.line(Math.round((x + tx) / 2), Math.round((y + ty) / 2), tx + 3, Math.round((y + ty) / 2) - 3, lighten(c, 0.2), 2);
      p.rect(tx - 1, ty - 1, 3, 3, lighten(c, 0.45));
    }
    for (const [x, y] of [[23, 14], [31, 14]]) p.ellipse(x, y, 2.5, 2, 0xf4ecd8);
  }
  p.ellipse(27, 24, 18, 9.5, shade3(t, 0.25, 0.3));
  for (const [x, y] of [[17, 20], [24, 17], [33, 18], [38, 23], [14, 25]]) p.rect(x, y, 2, 2, lighten(t, 0.35));
  // eyes on stalks, and the mouth
  for (const x of [22, 32]) {
    p.rect(x - 1, 17, 2, 6, d);
    p.ellipse(x, 17, 2.6, 2.6, 0xffffff);
    p.rect(x, 16, 2, 3, 0xb02020);
  }
  p.poly([[17, 26], [37, 26], [33, 33], [21, 33]], 0x301018);
  teeth(p, 19, 36, 26, 1, 3);
  teeth(p, 22, 33, 33, -1, 2);
  // the claws: one of them far too big
  const claw = (x: number, y: number, k: 1 | -1, s: number) => {
    p.line(27 + k * 16, 25, x, y + 6 * s, t, 4);
    p.ellipse(x, y + 3 * s, 5 * s, 4.6 * s, shade3(t, 0.3, 0.3));
    p.poly([[x - 4 * s, y + 2 * s], [x - 5 * s, y - 4 * s], [x - 1 * s, y - 7 * s], [x - 1 * s, y]] as P, lighten(t, 0.12));
    p.poly([[x + 4 * s, y + 2 * s], [x + 5 * s, y - 4 * s], [x + 1.6 * s, y - 7 * s], [x + 1 * s, y]] as P, d);
    for (const q of [-5, -3, -1]) p.px(Math.round(x - 1), Math.round(y + q * s), BONE), p.px(Math.round(x + 1), Math.round(y + (q + 1) * s), BONE);
  };
  claw(8, 13, -1, 1.3);
  claw(47, 17, 1, 0.95);
  p.outline(INK);
  return p;
};

export const BOSS_ART: Record<string, Art> = {
  merrow: captain({ skin: 0xd09868, beard: 0x3a241c, plume: 0xf0e4d0 }),
  gristle: captain({ skin: 0x7ab09a, beard: 0x4a7a5a, plume: 0x9ab8a0, drowned: true }),
  nightmare: wolf({ back: 'smoke', eye: 0xff4a70 }),
  hollowfang: wolf({ back: 'bone', eye: 0x80d8ff }),
  frostjaw: wolf({ back: 'ice', eye: 0x40b0ff }),
  saltjaw: crab('salt'),
  reefking: crab('coral'),

  /** a slime gone to crust and embers, with a cook-pot it swallowed and a white moustache of ash */
  smolder(t) {
    const p = new PixelCanvas(48, 40);
    ground(p, 24, 38, 21);
    for (const [x, h, w] of [[14, 9, 5], [22, 13, 7], [31, 8, 5]]) {
      p.poly([[x - w / 2, 13], [x - w / 2 - 1, 13 - h * 0.5], [x, 13 - h], [x + w / 2 + 1, 13 - h * 0.6], [x + w / 2, 13]], 0xff9a30);
      p.poly([[x - w / 4, 13], [x, 13 - h * 0.6], [x + w / 4, 13]], 0xffe880);
    }
    p.poly([[2, 37], [4, 25], [10, 15], [18, 10], [30, 10], [38, 15], [44, 25], [46, 37]], (x, y) => shade3(t, 0.25, 0.35)((x - 24) / 20, (y - 24) / 14));
    // plates of cooled crust, with the heat between them
    const r = rng(5);
    for (const [x, y, w] of [[14, 13, 8], [27, 11, 9], [37, 19, 6], [6, 25, 6], [40, 30, 5], [9, 34, 7], [30, 35, 8], [20, 36, 5]]) {
      p.poly([[x - w / 2, y], [x - w / 4, y - 3], [x + w / 3, y - 2 - r()], [x + w / 2, y + 1], [x + w / 4, y + 3], [x - w / 3, y + 3]], (_, yy) => (yy < y ? 0x6a5450 : 0x3e3030));
      p.px(Math.round(x + w / 2 + 1), y + 1, 0xffd060);
      p.px(Math.round(x - w / 2 - 1), y, 0xffd060);
    }
    for (const x of [15, 28]) {
      p.ellipse(x + 2, 21, 4, 3.4, 0xffe060);
      p.rect(x + 2, 19, 2, 5, INK);
    }
    p.line(11, 16, 19, 18, 0x3e3030, 2);
    p.line(37, 16, 29, 18, 0x3e3030, 2);
    p.poly([[11, 31], [15, 26], [24, 25], [33, 26], [37, 31], [32, 29], [24, 28], [16, 29]], 0xd8d0cc);
    p.rect(19, 30, 11, 2, 0x4a1008);
    p.outline(INK);
    return p;
  },

  /** a bat with a skull for a face and a grave-light where its heart was */
  gravewing(t) {
    const p = new PixelCanvas(54, 42);
    const c = mix(t, 0x7a50a0, 0.35);
    for (const k of [-1, 1]) {
      const X = (x: number) => 27 + k * x;
      p.poly([[X(4), 16], [X(12), 5], [X(21), 1], [X(26), 14], [X(26), 30], [X(21), 24], [X(18), 32], [X(13), 25], [X(9), 31], [X(5), 26]], k < 0 ? c : darken(c, 0.22));
      for (const [x, y] of [[26, 29], [18, 31], [9, 30]]) p.line(X(20), 3, X(x), y, darken(c, 0.45));
      p.line(X(4), 16, X(12), 5, lighten(c, 0.25), 2);
      p.line(X(12), 5, X(21), 1, lighten(c, 0.25), 2);
      p.rect(X(21) - 1, 0, 2, 3, BONE);
      p.poly([[X(3), 10], [X(9), 1], [X(8), 11]], darken(c, 0.1));
      p.line(X(3), 36, X(4), 40, BONE);
      p.line(X(5), 35, X(7), 39, BONE);
    }
    p.ellipse(27, 25, 6.5, 11, darken(c, 0.2));
    p.ellipse(27, 27, 4, 6, 0x1a1024);
    p.ellipse(27, 27, 2, 4, 0xb060ff);
    for (const y of [22, 25, 28, 31]) p.line(23, y, 31, y, BONE);
    p.rect(27, 21, 1, 12, BONE);
    p.ellipse(27, 11, 5.5, 5.5, BONE);
    p.poly([[23, 14], [32, 14], [30, 21], [25, 21]], darken(BONE, 0.12));
    p.ellipse(24.5, 11, 1.8, 2, INK);
    p.ellipse(30, 11, 1.8, 2, INK);
    p.px(24, 11, 0xff5a70);
    p.px(30, 11, 0xff5a70);
    p.px(27, 14, INK);
    p.px(25, 21, 0xffffff);
    p.px(29, 21, 0xffffff);
    p.px(25, 22, 0xffffff);
    p.px(29, 22, 0xffffff);
    p.outline(INK);
    return p;
  },

  /** half toad, half deep-sea angler */
  tidemaw(t) {
    const p = new PixelCanvas(72, 58);
    const d = darken(t, 0.3);
    const fin = mix(t, 0x30c0b0, 0.6);
    ground(p, 36, 56, 30);
    for (const k of [-1, 1]) {
      const X = (x: number) => 36 + k * x;
      p.poly([[X(24), 26], [X(35), 18], [X(33), 27], [X(36), 34], [X(31), 37], [X(26), 40]], fin);
      p.line(X(25), 30, X(34), 20, darken(fin, 0.35));
      p.line(X(25), 34, X(35), 33, darken(fin, 0.35));
      p.poly([[X(14), 42], [X(28), 38], [X(30), 50], [X(33), 55], [X(17), 55]], k < 0 ? t : d);
      for (const x of [19, 24, 29]) p.rect(X(x), 54, 2, 2, BONE);
    }
    for (const [x, tx, ty] of [[17, 13, 8], [24, 23, 3], [40, 45, 3], [47, 54, 8]]) p.poly([[x, 17], [tx, ty], [x + 9, 15]], fin);
    p.ellipse(36, 33, 27, 20, shade3(t, 0.25, 0.3));
    p.ellipse(36, 47, 19, 7, lighten(t, 0.45));
    for (const [x, y] of [[16, 26], [52, 24], [58, 33], [13, 35], [29, 17], [44, 17]]) p.ellipse(x, y, 2, 1.4, lighten(t, 0.3));
    // a mouth that goes most of the way round
    p.ellipse(36, 37, 21, 9, 0x1c0a20);
    p.ellipse(36, 42, 11, 3.4, 0xb84860);
    for (let x = 18; x < 54; x += 4) {
      const e = Math.sqrt(1 - ((x + 1 - 36) / 21) ** 2) * 9;
      p.poly([[x, 37 - e], [x + 4, 37 - e], [x + 2, 37 - e + 7]], 0xfff6e0);
      p.poly([[x, 37 + e], [x + 4, 37 + e], [x + 2, 37 + e - 5]], 0xe8dcc0);
    }
    for (const x of [22, 50]) {
      p.ellipse(x, 21, 5, 4.4, 0xffb030);
      p.rect(x - 1, 18, 2, 7, INK);
      p.line(x - 5, 16, x + 5, 16 + (x < 36 ? 3 : -3), d, 2);
    }
    // the lure
    p.line(36, 14, 40, 5, d, 2);
    p.line(40, 5, 50, 3, d, 2);
    p.line(50, 3, 54, 8, d, 2);
    p.ellipse(55, 10, 3.6, 3.6, 0x8ff0ff);
    p.ellipse(54.5, 9.5, 1.8, 1.8, 0xffffff);
    p.outline(INK);
    return p;
  },

  /** an old toad that a whole marsh has grown over */
  bogking(t) {
    const p = new PixelCanvas(72, 60);
    const c = lighten(t, 0.14);
    const d = darken(c, 0.35);
    ground(p, 36, 58, 31);
    for (const k of [-1, 1]) {
      p.ellipse(36 + k * 25, 45, 9, 11, k < 0 ? c : d);
      p.poly([[36 + k * 12, 42], [36 + k * 22, 42], [36 + k * 25, 57], [36 + k * 10, 57]], k < 0 ? lighten(c, 0.1) : c);
    }
    p.ellipse(36, 38, 27, 19, shade3(c, 0.2, 0.35));
    p.ellipse(36, 48, 16, 8.5, 0xc8b888);
    for (const y of [44, 48, 52]) p.line(24, y, 48, y, 0xa09064);
    // moss, reeds and toadstools on its back and brow, worn like a crown
    const r = rng(9);
    for (let i = 0; i < 60; i++) {
      const a = Math.PI * (1.05 + r() * 0.9);
      p.ellipse(36 + Math.cos(a) * (20 + r() * 7), 34 + Math.sin(a) * (12 + r() * 6), 2.4, 1.8, r() < 0.5 ? 0x4a8a34 : 0x6aa844);
    }
    for (const [x, y, tx] of [[20, 20, 16], [28, 16, 27], [45, 16, 47], [53, 21, 58]]) {
      p.line(x, y, tx, y - 13, 0x8a9a4a);
      p.rect(tx - 1, y - 15, 3, 6, 0x6a4024);
    }
    for (const [x, y, s] of [[36, 13, 6], [12, 28, 4], [60, 29, 4]]) {
      p.rect(x - 1, y, 3, 5, 0xe8dcc4);
      p.poly([[x - s, y + 1], [x - s + 1, y - s * 0.5], [x, y - s], [x + s - 1, y - s * 0.5], [x + s, y + 1]] as P, 0xc83c34);
      p.px(x - 2, y - 2, 0xffffff);
      p.px(x + 2, y - 1, 0xffffff);
    }
    // heavy-lidded eyes and a long, wide frown
    for (const x of [21, 51]) {
      p.ellipse(x, 27, 7, 6, c);
      p.ellipse(x, 28, 4.6, 3.6, 0xf0a030);
      p.rect(x - 3, 28, 7, 2, INK);
      p.rect(x - 5, 24, 11, 3, d);
    }
    p.line(12, 41, 22, 38, INK);
    p.line(22, 38, 50, 38, INK);
    p.line(50, 38, 60, 41, INK);
    for (const x of [24, 46]) p.poly([[x, 38], [x + 1, 33], [x + 4, 38]], BONE);
    for (const [x, y] of [[30, 32], [41, 31], [36, 34], [15, 36], [57, 36]]) p.ellipse(x, y, 1.6, 1.3, lighten(c, 0.3));
    p.outline(INK);
    return p;
  },

  /** pale, crowned, on a moth's wings; there is nothing behind the face */
  hollowqueen(t) {
    const p = new PixelCanvas(54, 52);
    for (const k of [-1, 1]) {
      const X = (x: number) => 27 + k * x;
      const w = k < 0 ? mix(t, 0x5060d0, 0.35) : darken(mix(t, 0x5060d0, 0.35), 0.2);
      p.poly([[X(3), 20], [X(12), 6], [X(24), 3], [X(26), 14], [X(20), 27], [X(4), 28]], w);
      p.poly([[X(4), 26], [X(19), 29], [X(22), 41], [X(14), 47], [X(5), 34]], darken(w, 0.18));
      p.ellipse(X(17), 13, 4.4, 4.4, darken(w, 0.35));
      p.ellipse(X(17), 13, 2.2, 2.2, 0xd0f4ff);
      p.ellipse(X(14), 37, 3, 3, darken(w, 0.35));
      p.ellipse(X(14), 37, 1.4, 1.4, 0xd0f4ff);
      p.line(X(4), 22, X(23), 4, lighten(w, 0.3));
      p.line(X(4), 26, X(24), 18, lighten(w, 0.3));
      p.line(X(2), 7, X(5), 2, 0xf0ecff);
      p.line(X(5), 2, X(9), 1, 0xf0ecff);
    }
    // gown in rags, a ruff, long pale hair
    p.poly([[23, 22], [31, 22], [33, 32], [38, 49], [33, 46], [30, 51], [27, 47], [24, 51], [21, 46], [16, 49], [21, 32]], lit(lighten(t, 0.3), 16, 38));
    p.poly([[25, 24], [29, 24], [30, 44], [27, 48], [24, 44]], darken(t, 0.25));
    p.poly([[21, 9], [33, 9], [35, 30], [31, 25], [23, 25], [19, 30]], 0xe8e4fa);
    p.poly([[19, 22], [27, 19], [35, 22], [31, 25], [23, 25]], 0xffffff);
    p.ellipse(27, 14, 4.4, 5.4, 0xf4f0ff);
    p.rect(24, 13, 2, 3, INK);
    p.rect(28, 13, 2, 3, INK);
    p.rect(26, 18, 2, 1, 0x6a5a90);
    for (const [x, h] of [[22, 4], [25, 6], [27, 8], [29, 6], [32, 4]]) p.line(x, 9, x, 9 - h, 0xd0ecff);
    p.rect(22, 8, 11, 2, 0xd0ecff);
    p.px(27, 8, 0x4060ff);
    // the staff with the moon in it
    p.line(38, 14, 39, 48, 0xd8d8f0);
    p.ellipse(38, 10, 4.6, 4.6, 0xe8f4ff);
    p.ellipse(39.6, 9.4, 3, 3, 0x2a2a60);
    p.line(31, 25, 38, 29, 0xf4f0ff, 2);
    p.line(22, 25, 17, 31, 0xf4f0ff, 2);
    p.outline(INK);
    return p;
  },

  /** an old king who never left his grave: horns, round shield, bones, and a green light between the ribs */
  warden(t) {
    const p = new PixelCanvas(50, 54);
    const d = darken(t, 0.3);
    const v = 0x60f0b0;
    ground(p, 25, 52, 16);
    p.poly([[14, 22], [36, 22], [40, 47], [35, 44], [31, 48], [25, 45], [19, 48], [15, 44], [10, 47]], 0x5a1c22);
    for (const x of [17, 27]) {
      p.rect(x + 1, 38, 4, 8, BONE);
      p.rect(x, 43, 6, 6, t);
      p.rect(x - 1, 48, 8, 3, d);
    }
    p.poly([[16, 21], [34, 21], [32, 35], [36, 40], [14, 40], [18, 35]], lit(t, 14, 36));
    p.poly([[20, 23], [30, 23], [28, 34], [22, 34]], 0x101c18);
    p.ellipse(25, 28, 2.2, 4, v);
    for (const y of [24, 27, 30]) p.line(20, y, 30, y, BONE);
    p.rect(25, 23, 1, 12, BONE);
    p.rect(16, 35, 18, 2, GOLD);
    for (const k of [-1, 1]) {
      const X = 25 + k * 12;
      p.ellipse(X, 22, 5, 4, shade3(t, 0.3, 0.3));
      p.poly([[X - 2, 19], [X + k * 3, 12], [X + 3, 19]], BONE);
    }
    // the skull and its helm
    p.ellipse(25, 14, 5.6, 6, BONE);
    p.rect(22, 18, 7, 4, darken(BONE, 0.1));
    for (const x of [23, 25, 27]) p.rect(x, 19, 1, 3, INK);
    p.ellipse(22.8, 14, 1.9, 1.9, INK);
    p.ellipse(27.6, 14, 1.9, 1.9, INK);
    p.px(22, 13, v);
    p.px(27, 13, v);
    p.poly([[18, 12], [20, 7], [25, 5], [30, 7], [32, 12], [25, 10]], lit(t, 18, 32));
    p.rect(25, 5, 1, 9, GOLD);
    for (const k of [-1, 1]) {
      p.poly([[25 + k * 6, 11], [25 + k * 11, 9], [25 + k * 12, 2], [25 + k * 15, 7], [25 + k * 12, 13]], BONE);
    }
    // spear and shield
    p.line(43, 6, 43, 51, WOOD, 2);
    p.poly([[42, 9], [39, 5], [42, 0], [46, 5], [43, 9]], STEEL);
    p.line(35, 24, 42, 30, d, 3);
    p.rect(41, 28, 4, 4, BONE);
    p.ellipse(10, 32, 9.5, 10, shade3(darken(t, 0.1), 0.25, 0.3));
    p.ellipse(10, 32, 7, 7.4, darken(t, 0.3));
    p.ellipse(10, 32, 5, 5.4, t);
    p.ellipse(10, 32, 2.6, 2.6, GOLD);
    p.outline(INK);
    return p;
  },

  /** the commander of Morvane's riders: horned black plate, a red cloak, both hands on a greatsword */
  grimmald(t) {
    const p = new PixelCanvas(52, 56);
    const c = lighten(t, 0.06);
    const d = darken(c, 0.35);
    ground(p, 25, 54, 18);
    p.poly([[13, 18], [37, 18], [44, 50], [38, 47], [34, 52], [16, 52], [12, 47], [6, 50]], lit(0x8a1c30, 6, 44));
    for (const x of [16, 27]) {
      p.poly([[x, 35], [x + 7, 35], [x + 7, 50], [x, 50]], lit(c, x, x + 7));
      p.poly([[x - 1, 40], [x + 3, 36], [x + 8, 40], [x + 3, 44]], lighten(c, 0.2));
      p.rect(x - 1, 49, 9, 4, d);
    }
    p.poly([[14, 18], [36, 18], [34, 33], [37, 40], [25, 37], [13, 40], [16, 33]], lit(c, 13, 37));
    p.line(25, 19, 25, 33, 0xb060f0);
    p.line(18, 24, 25, 28, lighten(c, 0.3));
    p.line(32, 24, 25, 28, lighten(c, 0.3));
    p.rect(16, 33, 18, 2, GOLD);
    for (const k of [-1, 1]) {
      const X = 25 + k * 13;
      p.ellipse(X, 20, 6, 5, shade3(c, 0.3, 0.3));
      p.poly([[X - 2, 17], [X + k * 6, 8], [X + 3, 17]], BONE);
      p.line(X, 24, 25 + k * 6, 29, k < 0 ? c : d, 4);
    }
    p.poly([[19, 16], [18, 8], [21, 3], [25, 1], [29, 3], [32, 8], [31, 16], [25, 19]], lit(c, 18, 32));
    p.rect(25, 1, 1, 17, lighten(c, 0.35));
    p.poly([[19, 9], [24, 11], [24, 12], [19, 11]], 0xff4050);
    p.poly([[31, 9], [26, 11], [26, 12], [31, 11]], 0xff4050);
    for (const k of [-1, 1]) p.poly([[25 + k * 6, 9], [25 + k * 11, 7], [25 + k * 11, 0], [25 + k * 15, 5], [25 + k * 12, 12], [25 + k * 7, 13]], BONE);
    // the sword stands point down in front of him
    p.poly([[23, 29], [28, 29], [28, 49], [25.5, 54], [23, 49]], STEEL);
    p.rect(25, 29, 1, 22, 0xffffff);
    p.rect(27, 29, 1, 20, 0x8890a8);
    p.rect(18, 27, 15, 2, GOLD);
    p.rect(24, 21, 3, 6, 0x5a3a24);
    p.rect(24, 19, 3, 3, GOLD);
    p.rect(22, 22, 7, 4, d);
    p.outline(INK);
    return p;
  },

  /** cut glass on the march, with a rose window for a heart and a blade for one hand */
  glasssentinel(t) {
    const p = new PixelCanvas(54, 54);
    const c = lighten(t, 0.12);
    const d = darken(c, 0.3);
    const facet = (pts: P, k = 0) => p.poly(pts, k > 0 ? lighten(c, 0.28) : k < 0 ? d : c);
    ground(p, 27, 52, 19);
    for (const [x, tx, ty] of [[13, 8, 4], [19, 17, 0], [29, 32, 0], [35, 43, 4]]) spike(p, x, 16, x + 7, 15, tx, ty, lighten(c, 0.15));
    for (const x of [15, 28]) {
      facet([[x, 37], [x + 5, 36], [x + 3, 51], [x - 2, 51]], 1);
      facet([[x + 5, 36], [x + 11, 38], [x + 12, 51], [x + 3, 51]], -1);
    }
    facet([[13, 15], [27, 12], [27, 41], [18, 40]], 1);
    facet([[27, 12], [41, 15], [36, 40], [27, 41]], -1);
    facet([[13, 15], [27, 12], [41, 15], [27, 19]]);
    // shoulders, a fist and a blade
    facet([[3, 17], [10, 12], [14, 16], [12, 25], [4, 25]], 1);
    facet([[40, 16], [45, 12], [51, 17], [50, 25], [42, 25]], -1);
    facet([[4, 26], [11, 26], [10, 36], [3, 36]]);
    facet([[1, 36], [12, 36], [11, 44], [6, 46], [2, 43]], 1);
    p.poly([[43, 26], [51, 26], [52, 38], [46, 50], [43, 38]], 0x90d8f8);
    p.poly([[47, 26], [51, 26], [52, 38], [46, 50]], 0x5098c8);
    p.line(45, 27, 45, 43, 0xffffff);
    // the rose window
    p.ellipse(27, 28, 9, 9, INK);
    const col = [0x80e0ff, 0xf080c0, 0xffe080, 0x90a0ff];
    p.ellipse(27, 28, 7.6, 7.6, (x, y) => col[Math.floor(((Math.atan2(y, x) + Math.PI) / (Math.PI * 2)) * 8) % 4]);
    for (let k = 0; k < 4; k++) p.line(Math.round(27 + Math.cos((k * Math.PI) / 4) * 7), Math.round(28 + Math.sin((k * Math.PI) / 4) * 7), Math.round(27 - Math.cos((k * Math.PI) / 4) * 7), Math.round(28 - Math.sin((k * Math.PI) / 4) * 7), INK);
    p.ellipse(27, 28, 2.6, 2.6, 0xffffff);
    facet([[21, 5], [27, 2], [33, 5], [32, 12], [27, 15], [22, 12]]);
    facet([[27, 2], [33, 5], [32, 12], [27, 15]], -1);
    glare(p, 23, 8, 0x80f0ff);
    glare(p, 29, 8, 0x80f0ff);
    p.outline(INK);
    return p;
  },

  /** a bramble thicket that learned to bite */
  thornmaw(t) {
    const p = new PixelCanvas(54, 52);
    const c = lighten(t, 0.12);
    const d = darken(t, 0.25);
    ground(p, 27, 50, 24);
    const vine = (pts: P) => {
      for (let i = 0; i + 1 < pts.length; i++) p.line(...pts[i], ...pts[i + 1], c, 4);
      for (let i = 0; i + 1 < pts.length; i++) {
        const [mx, my] = [Math.round((pts[i][0] + pts[i + 1][0]) / 2), Math.round((pts[i][1] + pts[i + 1][1]) / 2)];
        p.line(mx + 2, my, mx + 5, my - 3, 0xe8c0a0);
        p.line(mx - 2, my, mx - 5, my - 2, 0xe8c0a0);
      }
    };
    vine([[10, 24], [4, 15], [6, 6], [12, 4]]);
    vine([[24, 16], [22, 8], [28, 3]]);
    vine([[43, 24], [49, 16], [47, 9]]);
    for (const [a, b] of [[0, 3], [3, 0], [0, -3], [-3, 0]]) p.ellipse(46 + a, 6 + b, 2.4, 2.4, 0xe84a78);
    p.ellipse(46, 6, 1.8, 1.8, 0xffe070);
    for (const [x, tx] of [[8, 1], [16, 12], [36, 40], [45, 52]]) p.line(x, 40, tx, 49, d, 4), p.px(tx, 48, 0xe8c0a0);
    p.ellipse(27, 31, 22, 17, shade3(t, 0.25, 0.35));
    const r = rng(3);
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2;
      const [x, y] = [Math.round(27 + Math.cos(a) * 19), Math.round(31 + Math.sin(a) * 14.5)];
      p.poly([[x - 3, y], [x, y - 3], [x + 3, y], [x, y + 2]], r() < 0.5 ? c : lighten(c, 0.15));
    }
    p.ellipse(27, 33, 15, 11, 0x1c0a14);
    p.poly([[25, 38], [32, 36], [36, 45], [31, 48], [27, 44]], 0xd04868);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const at = (q: number, rr: number): [number, number] => [27 + Math.cos(q) * 15 * rr, 33 + Math.sin(q) * 11 * rr];
      p.poly([at(a - 0.14, 1), at(a, 0.55), at(a + 0.14, 1)], i % 2 ? 0xf4dcc0 : 0xe0b898);
    }
    for (const [x, y] of [[13, 20], [21, 17], [32, 17], [40, 20]]) glare(p, x, y, 0xffe040);
    p.outline(INK);
    return p;
  },

  /** the lighthouse's last keeper, come back up with the tide in his coat */
  drownedkeeper(t) {
    const p = new PixelCanvas(50, 54);
    const d = darken(t, 0.3);
    const weed = 0x5aa050;
    ground(p, 25, 52, 15);
    p.poly([[16, 20], [34, 20], [38, 47], [34, 50], [30, 47], [25, 51], [20, 47], [15, 50], [12, 47]], lit(t, 12, 38));
    p.line(25, 22, 25, 46, d);
    for (const y of [26, 31, 36]) p.rect(27, y, 2, 2, GOLD);
    p.rect(15, 34, 21, 2, 0x9a8458);
    // arms: the lamp held up, the anchor dragged along
    p.line(17, 23, 9, 17, t, 5);
    p.line(33, 23, 40, 32, d, 5);
    p.rect(5, 14, 4, 4, 0x8ac0a8);
    p.line(7, 13, 7, 4, 0x3a3a40);
    p.rect(3, 2, 9, 2, GOLD);
    p.rect(4, 4, 7, 9, 0xfff0a0);
    p.rect(6, 5, 3, 7, 0xffffff);
    p.rect(3, 13, 9, 2, GOLD);
    for (const x of [3, 11]) p.rect(x, 4, 1, 9, GOLD);
    p.rect(40, 26, 2, 22, 0x7a8890);
    p.ellipse(41, 25, 3, 3, 0x7a8890);
    p.ellipse(41, 25, 1.2, 1.2, INK);
    p.rect(37, 29, 8, 2, 0x7a8890);
    p.poly([[33, 41], [36, 46], [41, 48], [46, 46], [49, 41], [48, 48], [41, 52], [34, 48]], 0x8a98a0);
    // a beard of weed under a sou'wester
    p.ellipse(25, 14, 6, 6.5, 0x7ab0a0);
    p.poly([[19, 15], [31, 15], [33, 26], [30, 24], [28, 31], [25, 26], [22, 31], [20, 24], [17, 26]], weed);
    for (const x of [21, 25, 29]) p.line(x, 17, x, 25, darken(weed, 0.3));
    glare(p, 21, 12, 0x80ffe0);
    glare(p, 27, 12, 0x80ffe0);
    p.poly([[14, 11], [18, 9], [20, 3], [30, 3], [32, 9], [36, 11], [35, 13], [15, 13]], lit(darken(t, 0.12), 14, 36));
    p.rect(19, 8, 13, 2, d);
    for (const [x, y, n] of [[18, 37, 9], [32, 38, 8], [36, 30, 7], [10, 19, 6]]) for (let k = 0; k < n; k++) p.px(x + (k % 4 === 2 ? 1 : 0), y + k, weed);
    p.outline(INK);
    return p;
  },

  /** a ghost that lives in a cracked bell, and is never far from its rope */
  bellshade(t) {
    const p = new PixelCanvas(52, 54);
    const B = 0xc8a04a;
    for (const k of [-1, 1]) {
      const X = (x: number) => 26 + k * x;
      p.line(X(10), 27, X(20), 20, t, 3);
      p.line(X(20), 20, X(21), 12, t, 3);
      for (const dx of [-2, 0, 2]) p.line(X(21) + dx, 10, X(21) + dx, 7, lighten(t, 0.35));
      p.line(X(17), 4, X(18), 44, 0xa88858);
      p.rect(X(18) - 1, 43, 3, 4, 0xe0c890);
    }
    p.poly([[14, 31], [38, 31], [41, 44], [37, 42], [35, 52], [31, 45], [27, 53], [23, 45], [18, 52], [15, 43], [10, 46]], (x, y) => (y > 42 ? darken(t, 0.3) : x < 22 ? lighten(t, 0.2) : t));
    p.rect(5, 2, 42, 4, WOOD);
    p.rect(5, 2, 42, 1, lighten(WOOD, 0.3));
    p.rect(23, 5, 6, 4, 0x8a6a2a);
    p.poly([[20, 8], [32, 8], [36, 14], [37, 26], [42, 33], [10, 33], [15, 26], [16, 14]], lit(B, 10, 42));
    p.rect(16, 14, 21, 1, darken(B, 0.35));
    p.rect(11, 31, 31, 2, lighten(B, 0.3));
    p.line(33, 9, 31, 13, INK);
    p.line(31, 13, 34, 17, INK);
    // the face the crack let out
    p.poly([[18, 18], [25, 21], [24, 24], [19, 23]], 0x2a1020);
    p.poly([[35, 18], [28, 21], [29, 24], [34, 23]], 0x2a1020);
    p.rect(21, 21, 2, 2, 0xffe860);
    p.rect(30, 21, 2, 2, 0xffe860);
    p.poly([[19, 26], [34, 26], [31, 30], [22, 30]], 0x2a1020);
    teeth(p, 21, 33, 26, 1, 2, 0xffe860);
    p.rect(25, 33, 3, 6, 0x8a6a2a);
    p.ellipse(26.5, 40, 3, 3, darken(B, 0.15));
    p.outline(INK);
    return p;
  },

  /** the singer of the frozen chapel: robes of ice, a halo, and a censer that swings by itself */
  hoarwraith(t) {
    const p = new PixelCanvas(52, 56);
    const ice = 0x90d4f8;
    const d = darken(t, 0.3);
    for (const [x, tx, ty] of [[11, 6, 7], [16, 14, 1], [29, 34, 1], [34, 43, 7]]) spike(p, x, 17, x + 6, 16, tx, ty, ice);
    p.poly([[16, 19], [35, 19], [38, 34], [42, 51], [37, 48], [34, 54], [30, 49], [26, 55], [22, 49], [17, 54], [14, 48], [9, 51], [13, 34]], lit(t, 9, 42));
    p.poly([[23, 21], [28, 21], [30, 48], [26, 53], [22, 48]], lighten(t, 0.45));
    for (const y of [26, 32, 38, 44]) p.poly([[25.5, y - 2], [28, y], [25.5, y + 3], [23, y]], 0x5aa8d8);
    // sleeves hung with icicles
    p.poly([[16, 20], [18, 28], [8, 36], [3, 32]], t);
    p.poly([[35, 20], [33, 28], [42, 35], [46, 30]], d);
    for (const [x, y] of [[5, 34], [9, 35], [13, 32], [38, 33], [42, 35]]) p.poly([[x - 1, y], [x + 2, y], [x + 0.5, y + 6]], 0xd8f4ff);
    p.rect(2, 30, 4, 3, 0xe8f0f8);
    p.rect(44, 28, 4, 4, 0xe8f0f8);
    p.line(4, 33, 4, 40, 0xa0a8b8);
    p.poly([[1, 41], [4, 39], [8, 41], [7, 46], [2, 46]], 0xd0d8e8);
    p.rect(3, 42, 3, 2, 0x80f0ff);
    p.line(46, 10, 46, 52, 0xb8c8d8);
    for (const [tx, ty] of [[42, 4], [46, 0], [50, 4]]) spike(p, 45, 10, 48, 10, tx, ty, ice);
    // a skull in a wide hood
    p.poly([[16, 20], [17, 9], [21, 5], [30, 5], [34, 9], [35, 20], [25.5, 24]], lit(lighten(t, 0.12), 16, 35));
    p.ellipse(25.5, 14, 5.8, 6.4, 0x14243a);
    p.ellipse(25.5, 13.6, 4, 4.6, 0xeef4fa);
    p.rect(22, 12, 3, 3, 0x14243a);
    p.rect(27, 12, 3, 3, 0x14243a);
    p.px(23, 13, 0x60e0ff);
    p.px(28, 13, 0x60e0ff);
    p.ellipse(25.5, 18.5, 1.6, 2.2, 0x14243a);
    p.outline(INK);
    return p;
  },

  /** a worm in rings of old mine iron, with a drill's mouth */
  ironjaw(t) {
    const p = new PixelCanvas(52, 56);
    const c = lighten(t, 0.1);
    p.ellipse(20, 52, 19, 3.6, 0x3a3030);
    for (const [x, y] of [[4, 49], [12, 51], [30, 50], [36, 52]]) p.ellipse(x, y, 3.4, 2.4, 0x5a4a48);
    const rings: [number, number, number][] = [[17, 47, 11], [14, 41, 11], [13, 35, 10.6], [14, 29, 10.2], [18, 23, 10], [24, 18, 9.8]];
    for (const [i, [x, y, r]] of rings.entries()) {
      spike(p, x - r + 1, y - 3, x - r + 2, y + 2, Math.round(x - r - 5), y - 4, STEEL);
      p.ellipse(x, y, r, 5.6, shade3(i % 2 ? c : mix(c, 0x8a5038, 0.35), 0.3, 0.35));
      for (const k of [-6, 0, 6]) p.px(x + k, y + 2, 0xe0e0e8);
    }
    // iron teeth round a furnace throat
    p.ellipse(33, 15, 14, 13.4, shade3(c, 0.35, 0.35));
    p.ellipse(34, 15, 10.6, 10.4, 0x2a0c10);
    p.ellipse(34, 15, 3.6, 3.6, 0xff8030);
    p.ellipse(34, 15, 1.8, 1.8, 0xfff0a0);
    for (const [n, r0, r1, col] of [[14, 10.6, 6.2, STEEL], [9, 6.4, 3.8, 0x98a0b4]] as const)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const at = (q: number, r: number): [number, number] => [34 + Math.cos(q) * r, 15 + Math.sin(q) * r];
        p.poly([at(a - 0.17, r0), at(a, r1), at(a + 0.17, r0)], col);
      }
    for (const [x, y, tx, ty] of [[22, 4, 17, 0], [30, 1, 30, -2], [43, 4, 49, 0], [47, 14, 51, 15], [43, 25, 49, 31]]) p.line(x, y, tx, ty, STEEL, 2);
    for (const [x, y] of [[24, 5], [29, 3], [38, 3]]) p.rect(x, y, 2, 2, 0xffc040);
    p.outline(INK);
    return p;
  },

  /** the eye in the crystal: it looked back, and grew */
  gloamheart(t) {
    const p = new PixelCanvas(54, 54);
    const c = mix(t, 0x7a48c0, 0.5);
    const d = darken(c, 0.35);
    ground(p, 27, 52, 14);
    for (const [x, tx, ty] of [[14, 6, 50], [20, 16, 52], [27, 27, 50], [34, 39, 52], [40, 49, 49]]) {
      p.line(x, 38, Math.round((x + tx) / 2) + (x < 27 ? -3 : 3), 46, c, 4);
      p.line(Math.round((x + tx) / 2) + (x < 27 ? -3 : 3), 46, tx, ty, d, 3);
    }
    for (const [x, y, tx, ty] of [[13, 13, 7, 4], [22, 9, 20, 0], [32, 9, 35, 0], [41, 13, 48, 5]]) {
      p.line(x, y, tx, ty + 2, d, 2);
      p.ellipse(tx, ty + 2, 2.8, 2.8, 0xf4f0ff);
      p.rect(tx, ty + 2, 2, 2, 0xd03070);
    }
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.95 + (i / 8) * 1.1);
      const at = (q: number, r: number): [number, number] => [27 + Math.cos(q) * r, 26 + Math.sin(q) * r];
      const [tx, ty] = at(a, i % 2 ? 23 : 26);
      spike(p, ...at(a - 0.16, 16), ...at(a + 0.16, 16), Math.round(tx), Math.round(ty), 0xb890ff);
    }
    p.ellipse(27, 27, 18, 16.5, shade3(c, 0.22, 0.35));
    p.ellipse(27, 27, 13, 10.5, 0xf8ecf4);
    for (const [x, y, x1, y1] of [[15, 24, 20, 26], [16, 31, 21, 29], [39, 23, 34, 25], [38, 32, 33, 30], [27, 37, 27, 33]]) p.line(x, y, x1, y1, 0xe08098);
    p.ellipse(28, 27, 7, 7.4, 0xd02878);
    p.ellipse(28, 27, 5, 5.6, 0xff70c0);
    p.poly([[28, 20], [30.5, 27], [28, 34.5], [25.5, 27]], INK);
    p.rect(24, 22, 3, 2, 0xffffff);
    p.poly([[13, 24], [18, 15], [27, 12], [36, 15], [41, 24], [34, 18], [27, 16.6], [20, 18]], d);
    p.outline(INK);
    return p;
  },
};
