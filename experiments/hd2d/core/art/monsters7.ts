/**
 * Chapter 7's sprites. Every named boss, hero-quest foe and bounty here has a shape of its own that no
 * other monster uses; `glassstag`, `kilnling` and `mirrorling` are the island's ordinary creatures.
 */
import { PixelCanvas, darken, lighten, mix, rng, shade3, type RGB } from '../engine/pixel';
import { INK, eye, glowEye, type Art } from './monsterparts';

/** Cut glass: bright on the upper left facets, deep on the lower right. */
const facet = (c: RGB, cx: number, cy: number) => (x: number, y: number) => {
  const d = (x - cx) * 0.7 + (y - cy);
  const band = Math.floor((x + y * 1.7) / 5) % 3;
  return d < -4 ? lighten(c, 0.5 - band * 0.12) : d > 5 ? darken(c, 0.32 - band * 0.06) : lighten(c, 0.12 * band);
};
const shard = (p: PixelCanvas, pts: [number, number][], c: RGB) => {
  const cx = pts.reduce((s, q) => s + q[0], 0) / pts.length;
  const cy = pts.reduce((s, q) => s + q[1], 0) / pts.length;
  p.poly(pts, facet(c, cx, cy));
};
const crack = (p: PixelCanvas, pts: [number, number][], c: RGB, thick = 1) => {
  for (let i = 0; i + 1 < pts.length; i++) p.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c, thick);
};

export const ART7: Record<string, Art> = {
  glassstag(t) {
    const p = new PixelCanvas(50, 48);
    p.ellipse(27, 46, 17, 2, 0x201820);
    // legs
    for (const [x, d] of [[17, 0.1], [22, 0.35], [34, 0.1], [39, 0.35]]) {
      p.line(x, 32, x - 1, 45, darken(t, d), 2);
      p.px(x - 1, 45, INK);
    }
    // body, neck and head, facing left
    shard(p, [[14, 24], [22, 20], [38, 20], [43, 25], [41, 33], [30, 36], [17, 33]], t);
    shard(p, [[14, 27], [9, 13], [15, 11], [23, 22], [21, 30]], lighten(t, 0.08));
    shard(p, [[3, 16], [8, 9], [15, 9], [15, 15], [7, 19]], lighten(t, 0.15));
    shard(p, [[42, 22], [47, 18], [46, 27]], darken(t, 0.1));
    // antlers of coloured glass
    const horn = (x: number, dx: number, c: RGB) => {
      p.line(x, 9, x + dx, 1, c, 2);
      p.line(x + dx * 0.4, 6, x + dx * 0.4 - 5, 2, c);
      p.line(x + dx * 0.7, 4, x + dx * 0.7 + 5, 0, c);
    };
    horn(11, -3, 0xe0a0f0);
    horn(14, 7, 0xf0d080);
    glowEye(p, 8, 12, 0xfff0a0);
    p.line(24, 23, 34, 23, 0xffffff);
    p.outline(INK);
    return p;
  },

  kilnling(t) {
    // a squat walking kiln with a fire for a mouth
    const p = new PixelCanvas(32, 34);
    p.ellipse(16, 32, 11, 2, 0x201820);
    p.rect(9, 27, 5, 5, darken(t, 0.4));
    p.rect(18, 27, 5, 5, darken(t, 0.5));
    p.ellipse(16, 19, 12, 11, shade3(t, 0.3, 0.35));
    p.rect(13, 3, 6, 7, darken(t, 0.2));
    p.rect(12, 2, 8, 2, lighten(t, 0.15));
    for (const [x, y] of [[7, 14], [20, 11], [24, 20], [8, 24]]) p.rect(x, y, 4, 1, darken(t, 0.3));
    p.ellipse(16, 22, 7, 5, 0x1a0c0a);
    p.ellipse(16, 23.5, 5.5, 3, 0xf07020);
    p.ellipse(16, 24.5, 3, 1.6, 0xffe080);
    glowEye(p, 10, 14, 0xffd040);
    glowEye(p, 20, 14, 0xffd040);
    p.px(15, 1, 0xf0a040);
    p.px(17, 0, 0xc8c8d0);
    p.ellipse(3.5, 20, 2.5, 4, darken(t, 0.15));
    p.ellipse(28.5, 20, 2.5, 4, darken(t, 0.35));
    p.outline(INK);
    return p;
  },

  mirrorling(t) {
    // a jagged person-shaped splinter with one bright eye
    const p = new PixelCanvas(30, 42);
    p.ellipse(15, 40, 9, 1.6, 0x201820);
    shard(p, [[10, 28], [14, 27], [13, 40], [9, 40]], darken(t, 0.15));
    shard(p, [[16, 27], [21, 28], [21, 40], [17, 40]], darken(t, 0.3));
    shard(p, [[7, 15], [15, 11], [24, 15], [21, 30], [9, 30]], t);
    shard(p, [[7, 15], [2, 25], [0, 35], [6, 27], [10, 20]], lighten(t, 0.12));
    shard(p, [[23, 15], [27, 24], [29, 36], [24, 28], [20, 20]], darken(t, 0.12));
    shard(p, [[9, 9], [14, 0], [21, 6], [20, 13], [12, 14]], lighten(t, 0.2));
    p.line(11, 18, 17, 28, 0xffffff);
    p.ellipse(15, 8, 2, 2, 0x202848);
    p.px(15, 7, 0xff80c0);
    p.px(14, 7, 0xffffff);
    p.outline(INK);
    return p;
  },

  slagfather(t) {
    // a mountain of cooling slag that has stood up: molten seams, a hearth for a mouth, two huge fists
    const p = new PixelCanvas(76, 66);
    p.ellipse(38, 63, 34, 3, 0x1a1010);
    const crust = darken(t, 0.52);
    const rock = (cx: number, cy: number, rx: number, ry: number, c: RGB) => p.ellipse(cx, cy, rx, ry, shade3(c, 0.18, 0.35));
    rock(26, 56, 11, 8, darken(crust, 0.2));
    rock(50, 56, 11, 8, darken(crust, 0.3));
    p.poly([[13, 54], [10, 34], [18, 18], [30, 8], [46, 8], [58, 18], [66, 34], [63, 54], [48, 60], [28, 60]], (x, y) => {
      const n = ((x * 7 + y * 13) % 11) / 11;
      return y < 20 ? lighten(crust, 0.16 - n * 0.1) : x > 50 ? darken(crust, 0.2 + n * 0.1) : mix(crust, darken(crust, 0.25), n);
    });
    // fists
    rock(9, 44, 9, 10, crust);
    rock(67, 44, 9, 10, darken(crust, 0.15));
    p.line(16, 26, 8, 38, crust, 7);
    p.line(60, 26, 68, 38, darken(crust, 0.15), 7);
    // molten seams
    const hot = 0xf07020;
    const white = 0xffe080;
    for (const s of [
      [[30, 10], [27, 18], [32, 24]], [[46, 11], [50, 19], [46, 25]], [[14, 36], [20, 42], [18, 52]],
      [[62, 34], [56, 42], [59, 52]], [[5, 40], [10, 46], [7, 52]], [[70, 39], [66, 46], [70, 51]], [[38, 47], [36, 54], [40, 60]],
    ] as [number, number][][]) {
      crack(p, s, hot, 2);
      crack(p, s, white);
    }
    // the hearth of its mouth, and white-hot eyes
    p.ellipse(38, 38, 14, 8, 0x1c0a08);
    p.ellipse(38, 40, 12, 5.5, 0xd84a14);
    p.ellipse(38, 41.5, 8, 3, 0xffb040);
    p.ellipse(38, 42, 4, 1.4, 0xfff4c0);
    for (let i = 0; i < 5; i++) p.poly([[26 + i * 5, 31], [29 + i * 5, 31], [27.5 + i * 5, 35]], crust);
    for (const x of [28, 46]) {
      p.poly([[x - 4, 20], [x + 4, 22], [x + 3, 26], [x - 3, 25]], 0xfff0b0);
      p.rect(x - 1, 22, 2, 2, 0xffffff);
    }
    // smoke stacks of slag on its back
    p.rect(24, 3, 5, 8, darken(crust, 0.1));
    p.rect(48, 4, 5, 8, darken(crust, 0.25));
    p.rect(25, 2, 3, 2, hot);
    p.rect(49, 3, 3, 2, hot);
    p.outline(INK);
    return p;
  },

  flint(t) {
    // the cold twin: a square iron smith with a hammer
    const p = new PixelCanvas(46, 52);
    p.ellipse(22, 50, 17, 2, 0x201820);
    p.rect(12, 36, 8, 13, darken(t, 0.25));
    p.rect(24, 36, 8, 13, darken(t, 0.38));
    p.rect(10, 47, 11, 3, darken(t, 0.1));
    p.rect(23, 47, 11, 3, darken(t, 0.25));
    p.rect(8, 16, 28, 21, t);
    p.rect(8, 16, 28, 3, lighten(t, 0.25));
    p.rect(8, 19, 4, 18, lighten(t, 0.12));
    p.rect(31, 19, 5, 18, darken(t, 0.25));
    // apron and rivets
    p.poly([[14, 22], [30, 22], [32, 41], [12, 41]], 0x6a4a30);
    for (const [x, y] of [[10, 18], [33, 18], [10, 34], [33, 34]]) p.px(x, y, 0xe0e4f0);
    // head: an upturned anvil
    p.rect(15, 5, 14, 11, lighten(t, 0.08));
    p.rect(11, 3, 22, 4, lighten(t, 0.2));
    p.rect(11, 6, 22, 1, darken(t, 0.25));
    p.rect(17, 9, 10, 3, INK);
    glowEye(p, 18, 10, 0x9ad0ff);
    glowEye(p, 24, 10, 0x9ad0ff);
    // arms
    p.line(6, 20, 4, 34, darken(t, 0.05), 6);
    p.line(38, 20, 40, 30, darken(t, 0.25), 6);
    // the hammer, held upright
    p.line(41, 38, 41, 10, 0x7a5a3a, 2);
    p.rect(35, 2, 11, 9, 0x8a90a0);
    p.rect(35, 2, 11, 2, 0xc8d0e0);
    p.outline(INK);
    return p;
  },

  tinder(t) {
    // the burning twin: a lean iron frame with fire where its body should be
    const p = new PixelCanvas(42, 56);
    p.ellipse(21, 54, 12, 2, 0x201820);
    const iron = 0x5a4a4e;
    p.line(17, 38, 13, 52, iron, 3);
    p.line(25, 38, 29, 52, darken(iron, 0.2), 3);
    p.rect(9, 51, 7, 3, iron);
    p.rect(26, 51, 7, 3, darken(iron, 0.2));
    // the fire
    const flame = (x: number, y: number) => {
      const d = Math.hypot((x - 21) / 11, (y - 30) / 20);
      return d < 0.35 ? 0xfff4b0 : d < 0.65 ? 0xffc040 : lighten(t, 0.05);
    };
    p.poly([[21, 0], [25, 8], [31, 4], [30, 14], [35, 18], [31, 28], [29, 39], [21, 43], [13, 39], [11, 28], [7, 17], [12, 14], [12, 5], [17, 9]], flame);
    // ribs of the cage
    for (const y of [24, 29, 34]) {
      p.line(11, y - 2, 21, y, iron, 2);
      p.line(21, y, 31, y - 2, darken(iron, 0.2), 2);
    }
    p.line(21, 21, 21, 40, iron, 2);
    // a laughing face in the flame
    p.poly([[14, 13], [18, 15], [14, 17]], 0x3a0c08);
    p.poly([[28, 13], [24, 15], [28, 17]], 0x3a0c08);
    p.ellipse(21, 19, 4, 1.6, 0x3a0c08);
    // arms with tongs and a brand
    p.line(11, 23, 3, 31, iron, 3);
    p.line(3, 31, 1, 40, 0x9a9aa8);
    p.line(3, 31, 5, 40, 0x9a9aa8);
    p.line(31, 23, 38, 17, darken(iron, 0.15), 3);
    p.line(38, 20, 40, 6, 0x6a4a30, 2);
    p.ellipse(40, 5, 2, 3, 0xffc040);
    p.outline(INK);
    return p;
  },

  glasswyrm(t) {
    // a coiled dragon of clear glass, forge light caught inside it, head reared to the left
    const p = new PixelCanvas(108, 78);
    p.ellipse(56, 75, 46, 3, 0x1a1420);
    // fan of glass fins behind
    for (let i = 0; i < 6; i++) {
      const a = -2.05 + i * 0.3;
      const cx = 70;
      const cy = 58;
      const r = 48 + (i % 2) * 6;
      const c = [0xb0a0f0, 0x90c8f0, 0x90f0d8, 0xe0f0a0, 0xf8d090, 0xf0a0b0][i];
      shard(p, [[cx + Math.cos(a - 0.3) * 13, cy + Math.sin(a - 0.3) * 13], [cx + Math.cos(a) * r, cy + Math.sin(a) * r], [cx + Math.cos(a + 0.34) * 14, cy + Math.sin(a + 0.34) * 14]], c);
    }
    // coils, back to front
    const coil = (cx: number, cy: number, rx: number, ry: number, c: RGB) =>
      p.ellipse(cx, cy, rx, ry, (nx, ny) => {
        const k = Math.floor((nx * 6 + ny * 3 + 20) % 3);
        const d = nx * 0.6 + ny * 0.8;
        return d < -0.5 ? lighten(c, 0.55 - k * 0.12) : d > 0.4 ? darken(c, 0.32 - k * 0.06) : lighten(c, k * 0.1);
      });
    coil(76, 56, 24, 15, darken(t, 0.2));
    p.ellipse(76, 58, 10, 5, 0x241a30);
    coil(50, 62, 30, 12, t);
    shard(p, [[92, 60], [106, 44], [103, 58], [96, 68]], darken(t, 0.05));
    // forge light inside
    p.ellipse(48, 62, 13, 4.5, mix(t, 0xffd080, 0.6));
    p.ellipse(48, 62, 6, 2, 0xfff4c8);
    // neck rising in plates
    const neck: [number, number, number][] = [[36, 54, 11], [30, 45, 10], [27, 36, 9], [27, 27, 8], [30, 19, 7]];
    neck.forEach(([x, y, r], i) => coil(x, y, r, r * 0.8, lighten(t, i * 0.04)));
    for (const [x, y] of [[44, 47], [38, 38], [35, 29], [37, 20]]) shard(p, [[x - 3, y + 3], [x + 7, y - 6], [x + 2, y + 5]], 0xc0b0f8);
    // head, jaw open
    shard(p, [[36, 12], [28, 6], [14, 10], [2, 17], [12, 19], [26, 23], [36, 22]], lighten(t, 0.12));
    shard(p, [[26, 23], [12, 22], [6, 25], [16, 28], [28, 27]], darken(t, 0.08));
    for (let i = 0; i < 5; i++) p.poly([[8 + i * 4, 18], [10 + i * 4, 18], [9 + i * 4, 22]], 0xffffff);
    shard(p, [[33, 9], [46, 0], [40, 11]], 0xf0e0a0);
    shard(p, [[30, 7], [38, -2], [35, 9]], 0xe0c0f0);
    p.rect(20, 12, 4, 3, 0x2a1440);
    p.rect(21, 12, 2, 2, 0xffe060);
    p.px(21, 12, 0xffffff);
    // glints
    for (const [x, y] of [[62, 50], [34, 58], [84, 48], [24, 34], [16, 13]]) {
      p.px(x, y, 0xffffff);
      p.px(x + 1, y, 0xffffff);
      p.px(x, y - 1, 0xffffff);
    }
    p.outline(INK);
    return p;
  },

  oathglass(t) {
    // Ser Aldric in the mirror: a tall bearded knight, cloak and sun badge, sword point down
    const p = new PixelCanvas(46, 64);
    p.ellipse(23, 62, 14, 2, 0x182038);
    // cloak
    p.poly([[13, 17], [33, 17], [40, 58], [6, 58]], (x) => (x < 15 ? 0x5a78b8 : x > 32 ? 0x2e4478 : 0x3e5a98));
    p.rect(16, 42, 6, 17, darken(t, 0.12));
    p.rect(24, 42, 6, 17, darken(t, 0.28));
    p.rect(14, 57, 8, 3, t);
    p.rect(24, 57, 8, 3, darken(t, 0.2));
    // breastplate with a sun in a ring
    p.poly([[13, 18], [33, 18], [31, 43], [15, 43]], (x) => (x < 18 ? lighten(t, 0.35) : x > 28 ? darken(t, 0.25) : t));
    p.ellipse(23, 28, 5, 5, 0xe8c050);
    p.ellipse(23, 28, 3.6, 3.6, darken(t, 0.1));
    p.ellipse(23, 28, 2, 2, 0xfff0a0);
    p.rect(15, 40, 16, 2, 0x8a6a3a);
    p.ellipse(11, 20, 5, 4, shade3(t, 0.4, 0.3));
    p.ellipse(35, 20, 5, 4, shade3(t, 0.4, 0.3));
    // head: silver hair and beard, calm eyes
    p.ellipse(23, 9, 6.5, 7, 0xe8d0c0);
    p.poly([[16, 9], [17, 2], [23, 0], [29, 2], [30, 9], [28, 5], [18, 5]], 0xc8d0dc);
    p.poly([[17, 11], [29, 11], [27, 18], [23, 21], [19, 18]], 0xd8dfe8);
    p.rect(20, 13, 6, 1, 0x8a6a68);
    p.rect(19, 8, 2, 1, 0x2a4a8a);
    p.rect(25, 8, 2, 1, 0x2a4a8a);
    // both hands on the pommel, blade to the ground
    p.line(10, 22, 20, 34, darken(t, 0.05), 4);
    p.line(36, 22, 26, 34, darken(t, 0.25), 4);
    p.rect(21, 32, 4, 4, 0xb08a4a);
    p.rect(17, 36, 12, 2, 0xe8c050);
    p.rect(22, 38, 3, 22, 0xe8f4ff);
    p.rect(24, 38, 1, 22, 0x9ab0d0);
    // the glass he is made of
    p.line(8, 50, 16, 36, 0xc8dcff);
    p.line(33, 24, 38, 14, 0xf0f8ff);
    p.outline(0x20305a);
    return p;
  },

  fallenspark(t) {
    // a piece of a star: a hard white core, long uneven rays, a ring of splinters
    const p = new PixelCanvas(64, 64);
    const c = 32;
    const rays = 12;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 - Math.PI / 2;
      const r = i % 3 === 0 ? 31 : i % 3 === 1 ? 20 : 24;
      const w = 0.16;
      p.poly(
        [[c + Math.cos(a - w) * 11, c + Math.sin(a - w) * 11], [c + Math.cos(a) * r, c + Math.sin(a) * r], [c + Math.cos(a + w) * 11, c + Math.sin(a + w) * 11]],
        (x, y) => mix(0xffffff, i % 2 ? darken(t, 0.12) : t, Math.min(1, 0.35 + Math.hypot(x - c, y - c) / r)),
      );
    }
    p.ellipse(c, c, 14, 14, (nx, ny) => mix(0xffffff, t, Math.min(1, 0.4 + Math.hypot(nx, ny))));
    p.ellipse(c, c, 9, 9, lighten(t, 0.72));
    // a sleeping child's face in the light
    p.line(27, 31, 30, 32, 0xc89040);
    p.line(34, 32, 37, 31, 0xc89040);
    p.rect(31, 36, 3, 1, 0xd8a050);
    // splinters
    const r = rng(77);
    for (let i = 0; i < 9; i++) {
      const a = r() * Math.PI * 2;
      const d = 22 + r() * 6;
      const x = Math.round(c + Math.cos(a) * d);
      const y = Math.round(c + Math.sin(a) * d);
      p.poly([[x, y - 2], [x + 2, y], [x, y + 2], [x - 2, y]], i % 2 ? 0x9ad8ff : 0xffb0e0);
    }
    p.outline(darken(t, 0.6));
    return p;
  },

  palechoir(t) {
    // five grey singers in one long shroud, mouths open
    const p = new PixelCanvas(72, 60);
    p.poly([[8, 58], [4, 40], [12, 24], [26, 14], [46, 14], [60, 24], [68, 40], [64, 58], [56, 53], [48, 59], [38, 54], [28, 59], [18, 53]], (x, y) => {
      const fold = Math.sin(x * 0.55 + y * 0.05);
      return mix(darken(t, 0.45), darken(t, 0.12), (fold + 1) / 2 - Math.max(0, (y - 44) / 40));
    });
    const singer = (x: number, y: number, s: number, d: number) => {
      const c = darken(t, d);
      p.ellipse(x, y + 1, 7 * s, 9 * s, darken(c, 0.4));
      p.ellipse(x, y + 1, 5.4 * s, 7 * s, shade3(c, 0.3, 0.25));
      // hollow eyes with tear tracks, and an open mouth
      p.rect(Math.round(x - 3 * s), Math.round(y - 1), 2, 2, 0x14101e);
      p.rect(Math.round(x + 1.4 * s), Math.round(y - 1), 2, 2, 0x14101e);
      p.line(Math.round(x - 3 * s), Math.round(y + 1), Math.round(x - 3 * s), Math.round(y + 4 * s), 0x7088b0);
      p.line(Math.round(x + 2.4 * s), Math.round(y + 1), Math.round(x + 2.4 * s), Math.round(y + 4 * s), 0x7088b0);
      p.ellipse(x, y + 5 * s, 1.7 * s, 2.4 * s, 0x14101e);
    };
    singer(13, 25, 0.85, 0.25);
    singer(59, 25, 0.85, 0.3);
    singer(24, 15, 1, 0.14);
    singer(48, 15, 1, 0.18);
    singer(36, 11, 1.15, 0);
    // folded hands, a candle that gives no light
    p.ellipse(33, 36, 3, 4, lighten(t, 0.05));
    p.ellipse(39, 36, 3, 4, darken(t, 0.08));
    p.rect(35, 27, 3, 8, 0xe8e0c8);
    p.poly([[36.5, 21], [39, 26], [34, 26]], 0x6a70c0);
    p.outline(INK);
    return p;
  },

  nettle(t) {
    // Quartermaster Nettle: a wide man in a long green coat, tricorn, spectacles, two pistols, a ledger at his belt
    const p = new PixelCanvas(54, 60);
    p.ellipse(27, 58, 17, 2, 0x201820);
    p.rect(18, 44, 7, 13, 0x2a2228);
    p.rect(29, 44, 7, 13, 0x1e181e);
    p.rect(15, 55, 10, 3, 0x120e12);
    p.rect(29, 55, 10, 3, 0x120e12);
    // coat
    p.poly([[12, 18], [42, 18], [46, 50], [36, 48], [27, 40], [18, 48], [8, 50]], (x) => (x < 17 ? lighten(t, 0.2) : x > 37 ? darken(t, 0.35) : t));
    // waistcoat over a belly
    p.ellipse(27, 32, 9, 11, shade3(0xc8b088, 0.2, 0.3));
    for (const y of [25, 30, 35]) p.px(27, y, 0xf0d060);
    p.rect(17, 39, 20, 3, 0x4a2e1e);
    p.rect(25, 38, 4, 5, 0xe0b040);
    // the ledger on its chain
    p.rect(35, 41, 8, 10, 0x8a2a2a);
    p.rect(36, 42, 6, 1, 0xd0a060);
    p.line(33, 40, 36, 42, 0xe0b040);
    // epaulettes
    p.rect(9, 17, 8, 3, 0xe0b040);
    p.rect(37, 17, 8, 3, 0xb08a30);
    // head
    p.ellipse(27, 12, 7, 7, shade3(0xe0a890, 0.2, 0.3));
    p.poly([[20, 13], [34, 13], [32, 21], [27, 23], [22, 21]], 0x7a4a2a);
    p.rect(24, 16, 6, 1, 0xf0d8c8);
    p.rect(21, 10, 5, 3, 0xd8f0ff);
    p.rect(28, 10, 5, 3, 0xd8f0ff);
    p.px(23, 11, INK);
    p.px(30, 11, INK);
    p.rect(26, 10, 2, 1, 0xe0b040);
    // tricorn with a gull feather
    p.poly([[12, 8], [20, 3], [27, 1], [34, 3], [42, 8], [34, 8], [27, 6], [20, 8]], 0x24303a);
    p.line(13, 8, 27, 5, 0xe0b040);
    p.line(27, 5, 41, 8, 0xe0b040);
    p.line(36, 5, 45, -1, 0xf0f0f0, 2);
    // arms and pistols
    p.line(11, 21, 6, 33, t, 6);
    p.line(43, 21, 48, 33, darken(t, 0.3), 6);
    for (const s of [-1, 1]) {
      const x = s < 0 ? 5 : 48;
      p.line(x, 34, x + s * 5, 28, 0x8a909c, 2);
      p.rect(x - 1, 34, 4, 5, 0x6a4024);
    }
    p.outline(INK);
    return p;
  },

  mirrorqueen(t) {
    // a tall crowned figure of hanging mirrors; an oval of glass where the face should be
    const p = new PixelCanvas(66, 72);
    p.ellipse(33, 70, 24, 2, 0x181428);
    // gown of long shards
    for (let i = 0; i < 7; i++) {
      const x = 8 + i * 8;
      shard(p, [[29 + i * 1.2, 30], [x + 9, 60], [x + 4, 69], [x - 2, 60]], i % 2 ? darken(t, 0.14) : t);
    }
    shard(p, [[24, 20], [42, 20], [38, 36], [28, 36]], lighten(t, 0.08));
    // a halo of hand mirrors
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6) * Math.PI;
      const x = 33 + Math.cos(a) * 27;
      const y = 24 + Math.sin(a) * 21;
      p.line(33 + Math.cos(a) * 12, 20 + Math.sin(a) * 9, x, y, 0x9a7a30);
      p.ellipse(x, y, 4.2, 5, 0xd8b050);
      p.ellipse(x, y, 2.8, 3.6, [0xf0b0c0, 0xb0d0f0, 0xb0f0d0, 0xffffff, 0xf0e0a0, 0xd0b0f0, 0xa0c8e8][i]);
      p.px(x - 1, y - 2, 0xffffff);
    }
    // arms, long fingers of glass
    p.line(25, 23, 13, 38, lighten(t, 0.15), 3);
    p.line(41, 23, 53, 38, darken(t, 0.1), 3);
    for (const [s, x] of [[-1, 13], [1, 53]]) for (let i = -1; i <= 1; i++) shard(p, [[x - 1, 38], [x + 1, 38], [x + s * 2 + i * 4, 50 - Math.abs(i) * 2]], 0xe8f4ff);
    // head: an empty mirror in a gold frame, and a crown of knives
    p.ellipse(33, 13, 7, 8.5, 0xe0b850);
    p.ellipse(33, 13, 5.4, 7, (nx, ny) => mix(0xf0f8ff, 0x7088c0, (nx + ny + 1.4) / 2.8));
    p.line(30, 15, 34, 8, 0xffffff);
    for (let i = -2; i <= 2; i++) p.poly([[33 + i * 3 - 1.6, 7], [33 + i * 4.6, 1 + Math.abs(i)], [33 + i * 3 + 1.6, 7]], i % 2 ? 0xb8a8e0 : 0xf8f0ff);
    p.outline(INK);
    return p;
  },

  magpie(t) {
    // the thief: a fat blue-black bird with a white front, a bell for a hat and a necklace of loot
    const p = new PixelCanvas(56, 52);
    p.ellipse(28, 50, 13, 2, 0x201820);
    // long tail to the right, glinting
    p.poly([[36, 32], [55, 40], [54, 46], [34, 42]], (x, y) => ((x + y) % 5 < 2 ? 0x4ac0b0 : darken(t, 0.2)));
    p.line(24, 43, 23, 49, 0x3a3a44, 2);
    p.line(31, 43, 32, 49, 0x3a3a44, 2);
    p.ellipse(28, 32, 13, 12, shade3(t, 0.25, 0.4));
    p.ellipse(23, 35, 8, 8, shade3(0xf0f0f8, 0.1, 0.2));
    // wing, a white bar and stolen glass set in it
    p.poly([[28, 24], [44, 28], [48, 38], [36, 40], [28, 34]], (x) => (x > 40 ? darken(t, 0.35) : lighten(t, 0.12)));
    p.line(31, 28, 43, 33, 0xf0f0f8, 2);
    p.rect(35, 35, 3, 3, 0xf070a0);
    p.rect(40, 35, 3, 3, 0x70e0c0);
    // head and beak
    p.ellipse(20, 18, 8.5, 8, shade3(t, 0.3, 0.35));
    p.poly([[13, 16], [1, 20], [13, 22]], 0x3a3a44);
    p.line(2, 20, 13, 19, 0x6a6a78);
    eye(p, 16, 15, 0xffe060, 3);
    // the church bell
    p.poly([[13, 11], [16, 2], [24, 2], [28, 11]], (x) => (x < 18 ? 0xf0d070 : x > 23 ? 0x9a7428 : 0xd0a040));
    p.rect(12, 10, 18, 2, 0xe0b850);
    p.rect(18, 0, 4, 2, 0x9a7428);
    // necklace: rings, teeth, a key
    for (const [x, y, c] of [[14, 27, 0xf0d060], [17, 29, 0xffffff], [20, 30, 0xf070a0], [24, 30, 0xf0d060], [28, 28, 0xffffff]]) p.rect(x, y, 2, 2, c);
    p.outline(INK);
    return p;
  },

  gaffersfolly(t) {
    // a jar as big as a cottage, with a cork, a painted face and something dark knocking about inside
    const p = new PixelCanvas(52, 62);
    p.ellipse(26, 60, 19, 2, 0x201820);
    p.ellipse(26, 38, 21, 21, shade3(t, 0.45, 0.35));
    p.rect(17, 10, 18, 12, lighten(t, 0.1));
    p.rect(17, 10, 4, 12, lighten(t, 0.45));
    p.rect(31, 10, 4, 12, darken(t, 0.25));
    p.rect(14, 8, 24, 4, lighten(t, 0.25));
    p.rect(19, 1, 14, 8, 0xb8854a);
    p.rect(19, 1, 14, 2, 0xd8a868);
    for (const [x, y] of [[22, 5], [28, 6], [25, 4]]) p.px(x, y, 0x7a5228);
    // the thing inside
    p.ellipse(26, 42, 14, 13, mix(t, 0x101828, 0.55));
    p.ellipse(25, 44, 9, 8, 0x14182a);
    for (const [x, y] of [[21, 41], [28, 41], [24, 46], [31, 46]]) glowEye(p, x, y, 0xffb040);
    // painted brows and grin on the glass
    p.line(12, 28, 20, 31, 0xf0f0e0, 2);
    p.line(40, 28, 32, 31, 0xf0f0e0, 2);
    p.line(15, 52, 26, 56, 0xf0f0e0, 2);
    p.line(26, 56, 37, 52, 0xf0f0e0, 2);
    // highlight, and stubby glass feet
    p.poly([[9, 32], [13, 24], [16, 24], [11, 42]], 0xffffff);
    p.ellipse(14, 58, 5, 2.5, darken(t, 0.1));
    p.ellipse(38, 58, 5, 2.5, darken(t, 0.3));
    p.outline(INK);
    return p;
  },

  oldbellows(t) {
    // a huge boar with a brick chimney on its back and fire in its cheeks, facing left
    const p = new PixelCanvas(74, 58);
    p.ellipse(38, 56, 28, 2, 0x201820);
    for (const [x, d] of [[24, 0.3], [34, 0.45], [50, 0.3], [59, 0.45]]) {
      p.rect(x, 43, 6, 12, darken(t, d));
      p.rect(x, 53, 6, 2, INK);
    }
    // body and bristled ridge
    p.ellipse(42, 33, 25, 16, shade3(t, 0.22, 0.4));
    for (let i = 0; i < 11; i++) p.line(24 + i * 3.6, 20 - Math.sin(i / 3.2) * 4, 27 + i * 3.6, 13 - Math.sin(i / 3.2) * 4, darken(t, 0.45), 2);
    // the chimney
    p.rect(44, 4, 11, 16, 0xa8604a);
    for (let y = 6; y < 20; y += 4) p.rect(44, y, 11, 1, 0x6a382c);
    p.rect(48, 4, 1, 16, 0x6a382c);
    p.rect(43, 2, 13, 3, 0xc88a6a);
    p.rect(46, 1, 7, 2, 0xf08030);
    p.ellipse(52, -1, 3, 2, 0x9a9aa8);
    // glowing belly seams like a stove door
    p.ellipse(45, 36, 7, 6, 0x2a1210);
    p.ellipse(45, 37, 5.5, 4, 0xe86020);
    for (let i = 0; i < 4; i++) p.rect(40 + i * 3, 31, 1, 11, 0x3a1c18);
    // head, snout, tusks
    p.ellipse(17, 34, 13, 12, shade3(lighten(t, 0.06), 0.22, 0.38));
    p.ellipse(6, 38, 6, 5, shade3(0xc88a78, 0.2, 0.3));
    p.rect(3, 37, 2, 2, 0x3a1c18);
    p.rect(7, 37, 2, 2, 0x3a1c18);
    p.poly([[9, 42], [6, 30], [12, 40]], 0xf8f0d8);
    p.poly([[15, 44], [14, 31], [19, 42]], 0xe8dcc0);
    p.ellipse(20, 38, 4, 3, 0xf09040);
    p.poly([[20, 24], [26, 14], [29, 25]], darken(t, 0.25));
    p.rect(13, 28, 4, 3, 0xffe080);
    p.rect(13, 29, 2, 2, INK);
    p.line(11, 25, 18, 28, darken(t, 0.55), 2);
    p.line(66, 30, 72, 24, darken(t, 0.3), 2);
    p.outline(INK);
    return p;
  },
};
