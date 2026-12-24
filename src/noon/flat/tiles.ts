/**
 * The Long Noon's own ground, walls, trees and props for the 2D look. A map with a `skin` is laid out with the first game's
 * tile names, and each name the skin knows is drawn its own way (the HD-2D look does the same in places.ts and textures.ts).
 * The first game's tileset is left alone.
 */
import { T, TILE_COLS } from '../../art/tiles';
import { PixelCanvas, darken, lighten, mix, rng, shade3, type RGB } from '../../engine/pixel';
import type { NoonMap } from '../data/maps';

type Draw = (p: PixelCanvas) => void;
type Skin = NonNullable<NoonMap['skin']>;
/** the first id of these tiles, well past the shared tileset's */
export const FIRST = 4096;

const speck = (base: RGB, seed: number, spots: [RGB, number][]): Draw => (p) => {
  p.fill(base);
  const r = rng(seed);
  for (const [c, n] of spots) for (let i = 0; i < n; i++) p.px(Math.floor(r() * T), Math.floor(r() * T), c);
};
/** Square paving, worn a little. */
const paving = (c: RGB, seed: number, size = 8): Draw => (p) => {
  const r = rng(seed);
  p.fill(c);
  for (let y = 0; y < T; y += size) for (let x = (y / size) % 2 ? -size / 2 : 0; x < T; x += size) {
    p.rect(x, y, size, size, mix(c, r() < 0.5 ? 0xffffff : 0x000000, r() * 0.07));
    p.rect(x, y + size - 1, size, 1, darken(c, 0.16));
    p.rect(x + size - 1, y, 1, size, darken(c, 0.12));
    p.rect(x, y, size - 1, 1, lighten(c, 0.3));
  }
};
const bricks = (c: RGB, line: RGB, foot: RGB): Draw => (p) => {
  p.fill(c);
  for (let y = 0; y < T; y += 4) {
    p.rect(0, y + 3, T, 1, line);
    for (let x = (y / 4) % 2 ? 4 : 0; x < T; x += 8) p.rect(x, y, 1, 3, line);
    p.rect(0, y, T, 1, lighten(c, 0.22));
  }
  p.rect(0, 15, T, 1, foot);
};
const top = (c: RGB, seed: number): Draw => (p) => {
  speck(c, seed, [[lighten(c, 0.12), 14], [darken(c, 0.12), 12]])(p);
  p.rect(0, 0, T, 1, lighten(c, 0.25));
};
const roof = (c: RGB): Draw => (p) => {
  p.fill(c);
  for (let y = 0; y < T; y += 4) {
    p.rect(0, y + 3, T, 1, darken(c, 0.35));
    for (let x = (y / 4) % 2 ? 0 : 3; x < T; x += 6) { p.rect(x, y, 1, 3, darken(c, 0.22)); p.rect(x + 1, y, 2, 1, lighten(c, 0.45)); }
  }
};
const plaster = (c: RGB, beam: RGB): Draw => (p) => {
  p.fill(c);
  p.rect(0, 0, T, 2, beam);
  p.rect(0, 2, T, 1, darken(c, 0.2));
  p.rect(0, 14, T, 2, darken(c, 0.28));
  p.px(3, 7, darken(c, 0.1)); p.px(11, 10, darken(c, 0.1)); p.px(8, 5, lighten(c, 0.4));
};
const pane = (wall: Draw, frame: RGB, glass: RGB): Draw => (p) => {
  wall(p);
  p.rect(4, 4, 8, 8, frame);
  p.ellipse(7.5, 5, 3.5, 2.5, frame);
  p.rect(5, 5, 6, 6, glass);
  p.rect(5, 5, 2, 2, lighten(glass, 0.6));
  p.rect(7, 4, 1, 8, frame);
  p.rect(3, 12, 10, 1, darken(frame, 0.2));
};
const over = (base: Draw, more: Draw): Draw => (p) => { base(p); more(p); };
/** Little things standing on the ground: `n` of them, wherever they fall. */
const strew = (seed: number, n: number, one: (p: PixelCanvas, x: number, y: number, i: number) => void): Draw => (p) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) one(p, 1 + Math.floor(r() * 12), 2 + Math.floor(r() * 11), i);
};

const marble = paving(0xf0e2c0, 3);
const limewash = plaster(0xfffaf0, 0xe0b048);
const salt = speck(0xe8e4d8, 5, [[0xffffff, 26], [0xd0ccc4, 20], [0xb8dcd8, 5]]);
const meadow = speck(0xb8a83c, 9, [[0xd0c050, 26], [0x98902c, 22], [0x809030, 8]]);
const moss = speck(0x2c3a5c, 13, [[0x3a4c74, 24], [0x222c48, 20], [0x4a6a8c, 5]]);
const inlay = paving(0xfaf0d8, 21, 16);


/** Boards, lying across. */
const planks = (c: RGB, seed: number): Draw => (p) => {
  const r = rng(seed);
  for (let y = 0; y < T; y += 4) {
    p.rect(0, y, T, 4, mix(c, r() < 0.5 ? 0xffffff : 0x000000, r() * 0.09));
    p.rect(0, y + 3, T, 1, darken(c, 0.3));
    p.rect(Math.floor(r() * 14), y, 1, 3, darken(c, 0.24));
    p.rect(0, y, T, 1, lighten(c, 0.12));
  }
};
/** Rock with a lit edge and cracks in it. */
const crag = (c: RGB, seed: number): Draw => (p) => {
  speck(c, seed, [[lighten(c, 0.16), 16], [darken(c, 0.16), 18]])(p);
  for (const [a, b, d, e] of [[2, 1, 5, 7], [5, 7, 3, 14], [10, 2, 9, 8], [9, 8, 13, 13]]) { p.line(a, b, d, e, darken(c, 0.4)); p.line(a + 1, b, d + 1, e, lighten(c, 0.22)); }
  p.rect(0, 0, T, 1, lighten(c, 0.35));
  p.rect(0, 14, T, 2, darken(c, 0.5));
};
const trunk: Draw = (p) => { p.fill(0x78542c); for (const x of [0, 3, 7, 10, 14]) p.rect(x, 0, 1, T, 0x4c3218); for (const x of [1, 8, 11]) p.rect(x, 0, 1, T, 0x9c7244); p.rect(0, 0, T, 2, 0x6e8434); p.rect(0, 14, T, 2, 0x2c1c0e); };
/** Wallpaper over a skirting board. */
const paper = (a: RGB, b: RGB, motif: Draw, skirt: RGB): Draw => (p) => {
  for (let x = 0; x < T; x += 4) p.rect(x, 0, 4, T, (x >> 2) % 2 ? b : a);
  motif(p);
  p.rect(0, 13, T, 3, skirt);
  p.rect(0, 13, T, 1, lighten(skirt, 0.3));
  p.rect(0, 0, T, 1, darken(a, 0.4));
};
const lamp = (post: RGB, lit: boolean, light: RGB = 0xffd070): Draw => (p) => {
  p.rect(7, 6, 2, 9, post); p.rect(5, 14, 6, 2, darken(post, 0.2));
  p.rect(5, 1, 6, 5, lit ? light : 0x3a4058); if (lit) p.rect(6, 2, 3, 3, 0xffffff);
  p.rect(4, 0, 8, 1, post); p.rect(4, 6, 8, 1, post);
  p.outline(0x14101e);
};
const topiary: Draw = (p) => {
  p.rect(5, 12, 6, 4, 0xc87840); p.rect(4, 11, 8, 2, 0xe09858);
  p.rect(7, 8, 2, 4, 0x7a5030);
  p.ellipse(7.5, 5, 5.2, 5, shade3(0x5a9a40, 0.35, 0.3));
  for (const [x, y] of [[5, 3], [9, 5], [6, 7]]) p.rect(x, y, 2, 2, 0xf8a030);
  p.outline(0x20301a);
};
const hedge: Draw = (p) => { p.rect(1, 5, 14, 10, 0x3e7a34); p.rect(1, 5, 14, 3, 0x6cac50); p.rect(1, 13, 14, 2, 0x26522a); strew(61, 9, (q, x, y) => q.px(x, Math.max(6, y), 0x8cc868))(p); p.outline(0x1a3018); };
const cypress: Draw = (p) => { p.rect(7, 13, 2, 3, 0x6a4a2c); p.ellipse(7.5, 7.5, 4, 7.5, shade3(0x2f6a3c, 0.3, 0.35)); for (const [x, y] of [[6, 3], [9, 6], [6, 9], [8, 12]]) p.rect(x, y, 2, 1, 0x4c8e50); p.outline(0x14281a); };
const tallgrass: Draw = (p) => { for (let i = 0; i < 11; i++) p.line(2 + i * 1.2, 15, 1 + i * 1.3, 4 + ((i * 5) % 4), i % 2 ? 0xe0cc58 : 0xa89838); p.outline(0x5c501c); };
const amber: Draw = (p) => { for (const [x, h, w] of [[4, 7, 3], [8, 13, 4], [12, 8, 3]]) p.poly([[x - w / 2, 15], [x - w / 2, 17 - h], [x, 15 - h], [x + w / 2, 17 - h], [x + w / 2, 15]], (a) => (a < x ? 0xffe090 : 0xe88c20)); p.outline(0x6a3808); };
const puff: Draw = (p) => { p.ellipse(5, 11, 4, 4, 0xc8d0e8); p.ellipse(11, 11, 4, 4, 0xdce2f2); p.ellipse(8, 7.5, 5, 5, shade3(0xf0f2fa, 0.8, 0.12)); p.outline(0x98a4cc); };
const ladder: Draw = (p) => { for (const x of [4, 11]) p.rect(x, 0, 1, T, 0xe8dcb8); for (let y = 1; y < T; y += 4) p.rect(4, y, 8, 2, 0xa8784a); p.outline(0x1c1626); };
const sheeted: Draw = (p) => { p.poly([[2, 15], [3, 5], [6, 3], [9, 4], [12, 3], [13, 6], [14, 15]], 0xe4dce8); for (const x of [5, 8, 11]) p.rect(x, 6, 1, 9, 0xb8aec8); p.rect(4, 4, 7, 1, 0xffffff); p.outline(0x3a3048); };
const winch = (metal: RGB, down: boolean): Draw => (p) => { p.ellipse(7.5, 13, 6, 2.6, darken(metal, 0.45)); p.rect(6, 6, 4, 7, metal); p.rect(6, 6, 1, 7, lighten(metal, 0.4)); if (down) { p.line(2, 3, 13, 8, 0xe8c068, 2); p.line(2, 8, 13, 3, 0xe8c068, 2); } else { p.rect(1, 5, 14, 2, 0xe8c068); p.rect(7, 1, 2, 9, 0xe8c068); } p.outline(0x14142a); };
const bell = (down: boolean): Draw => (p) => { p.rect(1, 2, 2, 14, 0x6a5038); p.rect(13, 2, 2, 14, 0x6a5038); p.rect(0, 1, 16, 2, 0x86684a); const x = down ? 9 : 7; p.poly([[x - 1, 3], [x + 2, 3], [x + 4, 9], [x + 5, 12], [x - 4, 12], [x - 3, 9]], (a) => (a < x ? 0x88e0c0 : 0x3c8a74)); p.rect(x - 4, 11, 9, 1, 0xc89a48); p.rect(x, 12, 2, 2, 0x5a4a38); p.outline(0x0c2028); };
const gong = (down: boolean): Draw => (p) => { p.rect(1, 1, 2, 15, 0xe8b848); p.rect(13, 1, 2, 15, 0xe8b848); p.rect(0, 0, 16, 2, 0xf8d878); p.ellipse(7.5, 8, 4.8, 4.8, shade3(down ? 0xf0b050 : 0xc88830, 0.4, 0.3)); p.ellipse(7.5, 8, 1.6, 1.6, 0xffe8a8); p.outline(0x4a2c10); };
const valve = (down: boolean): Draw => (p) => { p.rect(6, 8, 4, 8, 0x8a5a48); p.rect(4, 14, 8, 2, 0x6a4038); p.ellipse(7.5, 5.5, 5.6, 5, 0xf0b848); p.ellipse(7.5, 5.5, 3.8, 3.2, 0x4a2c34); if (down) { p.line(4, 2, 11, 9, 0xffd878, 2); p.line(11, 2, 4, 9, 0xffd878, 2); } else { p.rect(2, 5, 11, 2, 0xffd878); p.rect(7, 1, 2, 9, 0xffd878); } p.outline(0x2a1420); };
const roomlamp = (on: boolean): Draw => (p) => { p.rect(7, 7, 2, 8, 0xe0b050); p.rect(4, 14, 8, 2, 0xb88430); p.poly([[5, 1], [10, 1], [13, 8], [2, 8]], on ? (x) => (x < 8 ? 0xfff0b8 : 0xf8c868) : 0x8a7a98); p.outline(0x2c1c28); };
const DYE: [RGB, RGB][] = [[0xe8a030, 0xffd878], [0xd85038, 0xf89068], [0x8a48a8, 0xc890e0]];
const vat = ([d, l]: [RGB, RGB]): Draw => (p) => { p.poly([[1, 4], [15, 4], [13, 15], [3, 15]], (x) => (x < 5 ? 0xa87c50 : x > 10 ? 0x6a4a34 : 0x8a6440)); p.rect(1, 9, 14, 1, 0x4a4450); p.ellipse(7.5, 4, 6.6, 3, 0x5a4030); p.ellipse(7.5, 4, 5.4, 2.2, d); p.rect(4, 3, 4, 1, l); p.outline(0x241420); };
/** A kite on a post, or a weather vane on its table, both pointing the way the wind blows. */
const WIND: Record<string, [number, number]> = { E: [1, 0], W: [-1, 0], S: [0, 1], N: [0, -1] };
const kite = ([dx, dy]: [number, number]): Draw => (p) => {
  p.rect(7, 9, 2, 7, 0x9a7048);
  const [x, y] = [7.5 + dx * 3.4, 5 + dy * 2.4];
  p.line(8, 10, x, y, 0xfff4dc);
  p.poly([[x, y - 5], [x + 4, y], [x, y + 5], [x - 4, y]], (a, b) => (a < x === b < y ? 0xf8b838 : 0xe04840));
  p.line(x - dx * 4, y + (dy ? -dy * 5 : 3), x - dx * 7, y + (dy ? -dy * 8 : 5), 0xffffff);
  p.outline(0x3a2838);
};
const vane = ([dx, dy]: [number, number]): Draw => (p) => {
  p.ellipse(7.5, 13, 6, 2.6, 0xe0d4b8); p.rect(7, 7, 2, 6, 0x5a6480); p.ellipse(7.5, 9.5, 3.4, 1.4, 0xf0bc48);
  const [x, y] = [7.5, 5];
  p.line(x - dx * 5, y - dy * 4, x + dx * 5, y + dy * 4, 0xf0bc48, 2);
  const [hx, hy] = [x + dx * 7, y + dy * 5];
  p.poly([[hx, hy], [x + dx * 3 + dy * 4, y + dy * 1 + dx * 4], [x + dx * 3 - dy * 4, y + dy * 1 - dx * 4]], 0xffe088);
  p.outline(0x2c2c48);
};
/** A mirror on a turntable, seen from above: like a /, or `over` like a \. */
const turner = (over: boolean): Draw => (p) => {
  p.ellipse(7.5, 8.5, 7, 6.5, 0x5a6a80);
  p.ellipse(7.5, 8.5, 5.4, 5, 0x3c4a60);
  const [a, b] = over ? [2, 13] : [13, 2];
  for (const [d, c] of [[-1, 0xe8b840], [0, 0xffffff], [1, 0xb8ecf8], [2, 0xe8b840]] as const) p.line(a, 2 + d, b, 13 + d, c, 1);
  p.outline(0x14101e);
};
const glassbell = (on: boolean): Draw => (p) => {
  p.rect(1, 1, 2, 15, 0x6a5038); p.rect(13, 1, 2, 15, 0x6a5038); p.rect(0, 0, 16, 2, 0x86684a);
  p.poly([[6, 3], [9, 3], [11, 8], [13, 12], [3, 12], [5, 8]], (x) => (x < 7 ? 0xffffff : on ? 0x90fff0 : 0x5a98a0));
  p.rect(7, 12, 2, 2, on ? 0xffffff : 0x3a6a74);
  p.outline(0x1c2c34);
};
const comb = (on: boolean): Draw => (p) => {
  p.poly([[4, 1], [11, 1], [15, 8], [11, 15], [4, 15], [0, 8]], 0xb87828);
  p.poly([[5, 3], [10, 3], [13, 8], [10, 13], [5, 13], [2, 8]], on ? 0xffc840 : 0x40240c);
  if (on) p.ellipse(7.5, 7, 3, 2.6, 0xfff8c8);
  p.outline(0x2a1808);
};
/** As many petals as it lets the sap up by. */
const bud = (n: number, on: boolean): Draw => (p) => {
  p.rect(7, 9, 2, 7, 0x5a8a30);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const r = on ? 4.6 : 3.2;
    p.ellipse(7.5 + Math.cos(a) * r, 6.5 + Math.sin(a) * r, on ? 2.4 : 1.7, on ? 2.4 : 1.7, on ? 0xffb8d0 : 0x9a4870);
  }
  p.ellipse(7.5, 6.5, 2, 2, on ? 0xffe070 : 0x6a9a38);
  p.outline(0x2c1424);
};
/** Notches, in rows of three. */
const post = (n: number): Draw => (p) => {
  p.rect(1, 1, 14, 15, 0x7a5430); p.rect(1, 1, 14, 1, 0xa88050); p.rect(1, 14, 14, 2, 0x553618);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 3);
    const wide = Math.min(3, n - row * 3);
    p.rect(Math.round(7 + ((i % 3) - (wide - 1) / 2) * 4), 3 + row * 4, 2, 3, 0xfff0a8);
  }
  p.outline(0x2a1808);
};
/** One sheet of glass over a drop (drawn by itself, not a tile). */
export const sheet = () => {
  const p = new PixelCanvas(T, T);
  p.rect(1, 1, 14, 14, 0x78c8c8);
  p.rect(1, 1, 14, 1, 0xe8fffa); p.rect(1, 1, 1, 14, 0xe8fffa); p.rect(1, 14, 14, 1, 0x3c8490); p.rect(14, 1, 1, 14, 0x3c8490);
  p.line(4, 10, 10, 4, 0xc8f4f0); p.line(6, 11, 11, 6, 0xa8e4e0);
  return p;
};
const DEEP: RGB = 0x05050c;
const stars: Draw = (p) => { speck(0x080a1c, 71, [[0x10122c, 40], [0x1a1a40, 18]])(p); p.px(3, 4, 0xffffff); p.px(12, 9, 0xffe8b0); p.px(8, 14, 0x8890e0); };
/** the world, from as high up as there is */
const below: Draw = (p) => { speck(0x74b0e0, 72, [[0x84bce6, 34], [0x68a6d8, 24]])(p); p.rect(2, 5, 7, 1, 0xa8d0ec); p.rect(9, 12, 6, 1, 0xa8d0ec); };
const dyelake: Draw = (p) => { for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const v = Math.sin((y + Math.sin((x / T) * 6.283) * 1.6) * 0.785); p.px(x, y, v > 0.6 ? 0xb85040 : v > -0.2 ? 0x8a3450 : 0x5c2050); } };
const cloud = (c: RGB, seed: number) => speck(c, seed, [[lighten(c, 0.5), 26], [darken(c, 0.06), 22]]);
const cumulus = cloud(0xe8ecf6, 73);
const late = speck(0xa09444, 74, [[0xb8a854, 26], [0x847c34, 22], [0xc8884c, 6]]);
const heath = speck(0x486460, 75, [[0x587870, 26], [0x36504e, 22], [0x8078a0, 5]]);
const sunroad = speck(0xe0ac58, 76, [[0xf0c878, 24], [0xc89040, 18], [0xfff0b8, 5]]);
const nightpaper = paper(0x2c3164, 0x262a58, (p) => { p.ellipse(4, 5, 2.4, 2.4, 0xc8c4e8); p.ellipse(5.4, 4.4, 2, 2, 0x2a2e60); p.px(11, 3, 0xf0e8c0); p.px(13, 9, 0x8a88c0); p.px(8, 10, 0xf0e8c0); }, 0x5a5088);
const sunpaper = paper(0xb8788c, 0xac6c82, (p) => { p.ellipse(4, 6, 1.8, 1.8, 0xffe890); for (const [x, y] of [[4, 2], [4, 10], [0, 6], [8, 6]]) p.px(x, y, 0xf0b848); p.ellipse(12, 10, 1.4, 1.4, 0xffe890); p.px(12, 7, 0xf0b848); }, 0x8a5c40);

const SKINS: Record<Skin | 'all', Record<string, Draw>> = {
  // things that look the same wherever they are: gaps in a floor, what lies across them, kites and vanes
  all: {
    gap: (p) => p.fill(DEEP),
    shade: speck(0x3a2c70, 81, [[0x4a3a88, 40], [0x2a1e58, 30], [0x7060b0, 6]]),
    light: over(speck(0xffe08c, 82, [[0xfff2bc, 40], [0xf8cc60, 20]]), (p) => { p.rect(0, 0, 1, T, 0xffffff); p.rect(15, 0, 1, T, 0xffffff); }),
    leaf: (p) => { speck(0x64902a, 83, [[0x7ca838, 34], [0x4e7820, 24]])(p); p.rect(7, 0, 2, T, 0xb8d060); for (const y of [2, 7, 12]) { p.line(7, y + 2, 1, y - 1, 0x9cc048); p.line(9, y + 2, 14, y - 1, 0x9cc048); } },
    dye: speck(0xf07c40, 84, [[0xf8a850, 36], [0xd85838, 26], [0xffd880, 10]]),
    mast: (p) => { p.rect(5, 0, 6, T, 0x8a6440); p.rect(5, 0, 2, T, 0xb08458); p.rect(10, 0, 1, T, 0x5a3e28); p.rect(4, 11, 8, 2, 0x5a6070); p.outline(0x2a1a14); },
    none: () => {},
    river: (p) => { speck(0x4a98a4, 27, [[0x5cb0b8, 26], [0x3c8494, 22]])(p); for (const [a, b, c, d] of [[0, 4, 5, 0], [3, 12, 11, 4], [9, 15, 15, 9]]) p.line(a, b, c, d, 0xb8f0ec); },
    // the pieces of puzzles (rules/puzzle.ts)
    turnerA: turner(false), turnerB: turner(true), slit: (p) => { p.rect(1, 4, 14, 9, 0xe8b840); p.rect(2, 5, 12, 7, 0xfff4c0); p.rect(3, 7, 10, 3, 0xffffff); },
    chime: glassbell(false), chimeOn: glassbell(true), comb: comb(false), combOn: comb(true),
    rope: (p) => { p.rect(2, 1, 2, 15, 0x86684a); p.rect(12, 1, 2, 15, 0x86684a); p.rect(1, 0, 14, 2, 0xa8784a); p.rect(7, 2, 2, 9, 0xe8c880); p.ellipse(7.5, 12, 1.8, 2.2, 0xd84838); p.outline(0x2a1a14); },
    tablet: (p) => { p.poly([[2, 15], [2, 4], [5, 1], [10, 1], [13, 4], [13, 15]], 0xd8d0b8); for (const [y, w] of [[5, 7], [7, 8], [9, 6], [11, 7]]) p.rect(4, y, w, 1, 0x6a5c50); p.outline(0x2c2630); },
    ...Object.fromEntries([1, 2, 3, 5].flatMap((n) => [[`bud${n}`, bud(n, false)], [`bud${n}On`, bud(n, true)]])),
    ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [`post${n}`, post(n)])),
    ...Object.fromEntries(Object.entries(WIND).flatMap(([k, d]) => [[`kite${k}`, kite(d)], [`vane${k}`, vane(d)]])),
  },

  // Solenne: white walls, gold roofs, and paving nobody has spilled anything on
  gold: {
    grass: marble,
    grass2: over(marble, strew(4, 5, (p, x, y) => p.rect(x, y, 2, 1, 0xc8b480))),
    flowers: over(marble, (p) => { p.rect(2, 3, 12, 10, 0xc89858); p.rect(3, 4, 10, 8, 0x5a7a34); strew(6, 8, (q, x, y, i) => q.rect(Math.min(11, Math.max(3, x)), Math.min(10, Math.max(4, y)), 2, 2, [0xffd040, 0xffffff, 0xf07838][i % 3]))(p); }),
    path: paving(0xe8c070, 8, 4),
    roofTop: roof(0xe8a828),
    roofTopB: roof(0xd08c20),
    houseFace: limewash,
    window: pane(limewash, 0x3a7a9a, 0x8ad0e8),
    brickTop: top(0xfff0cc, 14),
    brickFace: bricks(0xf4e4bc, 0xd0b888, 0xa88850),
    tree: (p) => {
      // clipped to a ball, in a pot
      p.rect(5, 12, 6, 4, 0xc87840); p.rect(4, 11, 8, 2, 0xe09858);
      p.rect(7, 8, 2, 4, 0x7a5030);
      p.ellipse(7.5, 5, 5.2, 5, shade3(0x5a9a40, 0.35, 0.3));
      for (const [x, y] of [[5, 3], [9, 5], [6, 7]]) p.rect(x, y, 2, 2, 0xf8a030);
    },
    bush: (p) => { p.poly([[2, 14], [2, 7], [14, 7], [14, 14]], 0x4a8a3a); p.rect(2, 7, 12, 2, 0x78b858); p.rect(2, 13, 12, 2, 0x2f6028); },
  },
  // the Glass Flats: salt and melted sand under a sun that never moves
  flats: {
    grass: salt,
    // the river that was: glass, thin as a plate, with the sea still moving under it
    water: (p) => { speck(0x4a98a4, 27, [[0x5cb0b8, 26], [0x3c8494, 22]])(p); for (const [a, b, c, d] of [[0, 4, 5, 0], [3, 12, 11, 4], [9, 15, 15, 9]]) p.line(a, b, c, d, 0xb8f0ec); p.px(12, 3, 0xffffff); p.px(4, 7, 0xffffff); },
    bridgeV: (p) => { salt(p); p.rect(0, 0, 2, T, 0xb0a890); p.rect(14, 0, 2, T, 0xb0a890); },
    stone: speck(0xa8c8c8, 28, [[0xbcd8d6, 24], [0x94b4b8, 20], [0xffffff, 3]]), towerTop: top(0x3c6c78, 29), towerFace: over(bricks(0x7ab8bc, 0x4a868e, 0x2c5460), (p) => { p.rect(0, 0, T, 2, 0xe0b048); }),
    grass2: over(salt, (p) => { p.line(0, 5, 6, 8, 0xb0aca4); p.line(6, 8, 5, 15, 0xb0aca4); p.line(6, 8, 15, 4, 0xb0aca4); }),
    flowers: over(salt, strew(17, 3, (p, x, y) => { p.rect(x, y, 2, 3, 0x78d0c8); p.px(x, y, 0xffffff); })),
    path: speck(0xc8b898, 18, [[0xb0a080, 24], [0xe0d4b8, 16]]),
    sand: speck(0x90d0c8, 19, [[0xc0f0e8, 18], [0x68b0b0, 16], [0xffffff, 6]]),
    roofTop: roof(0xc8805a), roofTopB: roof(0xa8603c),
    houseFace: plaster(0xe8c8a0, 0x8a5a38), window: pane(plaster(0xe8c8a0, 0x8a5a38), 0x5a3a28, 0x68c0b8),
    brickTop: top(0x8ab8b8, 24), brickFace: bricks(0x68a0a4, 0x3c6c74, 0x284c58),
    caveTop: top(0x2c4c5c, 25), caveFace: (p) => { bricks(0x4a8890, 0x4a8890, 0x1c3440)(p); for (const [x, h] of [[1, 11], [5, 14], [9, 9], [12, 13]]) p.poly([[x, 15 - h], [x + 3, 15], [x - 1, 15]], (a) => (a <= x ? 0xa8f0e8 : 0x3c7480)); },
    cave: speck(0x587c88, 26, [[0x6c98a0, 22], [0x46646e, 20], [0xa8e0dc, 4]]),
    tree: (p) => { for (const [x, y, h, c] of [[4, 15, 9, 0x68c0b8], [8, 15, 14, 0x90e0d8], [12, 15, 7, 0x58a8a8]] as const) { p.poly([[x - 2, y], [x - 1, y - h + 2], [x, y - h], [x + 2, y]], (a) => (a < x ? lighten(c, 0.45) : darken(c, 0.2))); } p.outline(0x2c5c64); },
    bush: (p) => { p.ellipse(7.5, 11, 5, 4, shade3(0x7a9a5a, 0.3, 0.3)); for (const x of [3, 6, 9, 12]) p.line(x, 11, x - 1, 6, 0xc8c890); p.outline(0x4a5a38); },
  },
  // the Tall Orchard: grass over your head, trunks like towers, light all afternoon
  orchard: {
    grass: meadow,
    grass2: over(meadow, strew(31, 9, (p, x, y) => { p.rect(x, y - 2, 1, 5, 0xe8d868); p.px(x, y - 3, 0xfff0a0); })),
    flowers: over(meadow, strew(32, 4, (p, x, y, i) => { p.ellipse(x + 1, y, 1.6, 1.6, [0xf06848, 0xf8a838, 0xf8e8d8][i % 3]); p.px(x + 1, y, 0x6a3a18); })),
    path: speck(0xa87848, 33, [[0x8a5e34, 24], [0xc89860, 14]]),
    roofTop: roof(0x8a6a2c), roofTopB: roof(0x6a5024),
    houseFace: plaster(0xd8b070, 0x5a3a1c), window: pane(plaster(0xd8b070, 0x5a3a1c), 0x4a2e18, 0xf8d060),
    cave: planks(0x986c36, 35), caveTop: top(0x54381c, 36), caveFace: trunk, crystal: amber,
    brickTop: (p) => { speck(0x5a7a20, 34, [[0x7a9c30, 30], [0x40601a, 28]])(p); p.ellipse(4, 5, 2.4, 2.2, 0xe05030); p.px(3, 4, 0xffb090); },
    brickFace: (p) => { p.fill(0x7a5430); for (const x of [0, 3, 7, 10, 14]) p.rect(x, 0, 1, T, 0x553618); for (const x of [1, 8, 11]) p.rect(x, 0, 1, T, 0x9c7244); p.rect(0, 0, T, 3, 0x40601a); p.rect(0, 14, T, 2, 0x3c2814); },
    tree: (p) => { p.rect(6, 8, 4, 8, 0x7a5030); p.rect(6, 8, 1, 8, 0xa07040); p.ellipse(7.5, 5.5, 7, 5.5, shade3(0x7a9428, 0.35, 0.35)); for (const [x, y] of [[3, 5], [8, 3], [11, 7], [6, 8]]) { p.ellipse(x, y, 1.4, 1.4, 0xe04c2c); p.px(x, y - 1, 0xffc0a0); } p.outline(0x3c3c14); },
    bush: (p) => { for (let i = 0; i < 11; i++) p.line(2 + i * 1.2, 15, 1 + i * 1.3, 4 + ((i * 5) % 4), i % 2 ? 0xd8c848 : 0x9c9830); p.outline(0x5c5a1c); },
  },
  // the Undershade: where all the dark went
  under: {
    grass: moss, cave: moss,
    grass2: over(moss, strew(41, 4, (p, x, y) => { p.rect(x, y + 1, 1, 2, 0xb8a8d8); p.ellipse(x, y, 1.6, 1, 0x88e8d8); })),
    flowers: over(moss, strew(42, 3, (p, x, y) => { p.ellipse(x + 1, y, 1.8, 1.8, 0xd080e8); p.px(x + 1, y, 0xffffff); })),
    // nothing ever stirs it
    water: over(speck(0x16204c, 56, [[0x1c2a5c, 30], [0x111a40, 24]]), strew(57, 2, (p, x, y) => p.rect(x, y, 3, 1, 0x4a78b0))),
    path: speck(0x5a5078, 43, [[0x6c6290, 22], [0x483e60, 20]]),
    roofTop: roof(0x5a3a78), roofTopB: roof(0x44305c),
    houseFace: plaster(0x6a6890, 0x34284c), window: pane(plaster(0x6a6890, 0x34284c), 0x2a2040, 0xf8d070),
    towerTop: top(0x161430, 47), towerFace: bricks(0x403b74, 0x221f42, 0x0c0a1c), stone: paving(0x4a457a, 48), wood: planks(0x4a4070, 49),
    brickTop: top(0x141830, 44), brickFace: bricks(0x343c60, 0x1c2240, 0x0c1024),
    caveTop: top(0x101428, 45), caveFace: over(bricks(0x2c3458, 0x20264a, 0x0a0c1c), strew(46, 3, (p, x, y) => p.rect(x, y, 1, 3, 0x60d0c8))),
    tree: (p) => { p.poly([[6, 15], [6, 7], [10, 7], [10, 15]], (x) => (x < 8 ? 0xc8b8e8 : 0x8878b0)); p.ellipse(7.5, 6, 7, 4.5, shade3(0x7a48a8, 0.4, 0.3)); p.rect(1, 7, 14, 2, 0x5a3480); for (const [x, y] of [[4, 4], [9, 3], [11, 6]]) p.ellipse(x, y, 1.3, 1, 0x88f0e0); p.outline(0x180c28); },
    bush: (p) => { for (const [x, h] of [[3, 5], [7, 9], [11, 6]]) { p.rect(x, 15 - h, 2, h, 0xa8a0d0); p.ellipse(x + 0.5, 15 - h, 2.6, 1.8, 0x50c8c0); } p.outline(0x180c28); },
  },
  // the Noon Palace: one enormous lamp with rooms in it
  palace: {
    grass: inlay, stone: over(inlay, (p) => { p.poly([[8, 4], [12, 8], [8, 12], [4, 8]], 0xe8b848); p.poly([[8, 6], [10, 8], [8, 10], [6, 8]], 0xfff8e0); }),
    path: paving(0xe8b848, 52),
    towerTop: top(0xffe8a8, 53), towerFace: (p) => { bricks(0xfff4d8, 0xe0c890, 0xb88838)(p); p.rect(0, 0, T, 3, 0xe8a828); p.rect(0, 3, T, 1, 0xa87018); },
    brickTop: top(0xffe8a8, 54), brickFace: bricks(0xfff4d8, 0xe0c890, 0xb88838),
    houseFace: over(limewash, (p) => p.rect(0, 0, T, 3, 0xe8a828)), wood: marble,
  },
  // the great house's grounds: clipped, swept, and lit
  garden: {
    path: paving(0xe8c070, 101, 4), tree: topiary, bush: hedge, pine: cypress,
    brickTop: top(0xffe8a8, 102), brickFace: bricks(0xfff4d8, 0xe0c890, 0xb88838),
    roofTop: roof(0x5e3a7a), roofTopB: roof(0x482a60), houseFace: limewash, window: pane(limewash, 0x5a3a78, 0xffd880),
  },
  maze: {
    grass: speck(0xd0b884, 103, [[0xdec898, 26], [0xbca470, 22]]), pine: cypress,
    brickTop: speck(0x4c7c34, 104, [[0x6a9c44, 34], [0x3a6428, 26], [0x8cb858, 8]]),
    brickFace: (p) => { speck(0x34602c, 105, [[0x4c8038, 34], [0x24481f, 28]])(p); p.rect(0, 0, T, 2, 0x78a848); p.rect(0, 14, T, 2, 0x1a3018); },
  },
  dream: {
    stone: planks(0x48406c, 106), wood: planks(0x48406c, 107), towerTop: top(0x201d42, 108), towerFace: nightpaper,
  },
  // the back of the world: heath and grey sand, and houses with every lamp turned low
  shore: {
    grass: heath, grass2: over(heath, strew(111, 5, (p, x, y) => p.rect(x, y - 1, 1, 3, 0x88a894))),
    flowers: over(heath, strew(112, 4, (p, x, y) => { p.rect(x, y, 2, 2, 0xb0a0e0); p.px(x, y, 0xffffff); })),
    path: speck(0x847e88, 113, [[0x9a949c, 22], [0x6c6670, 22]]), sand: speck(0x9a9eac, 114, [[0xb4b6c0, 26], [0x848898, 22]]),
    brickTop: top(0x1c3a40, 115), brickFace: crag(0x2f5a5c, 116),
    roofTop: roof(0x3c4660), roofTopB: roof(0x2c344a), houseFace: plaster(0x687890, 0x283040), window: pane(plaster(0x687890, 0x283040), 0x202838, 0xffc868),
    lamp: lamp(0x5a6078, true), candleOut: lamp(0x5a6078, false), stairsUp: ladder, cart: () => {},
    table: (p) => { p.line(3, 15, 12, 8, 0xb08458); p.line(12, 15, 3, 3, 0xb08458, 2); p.poly([[2, 3], [5, 3], [8, 10], [5, 10]], 0xd86858); p.rect(5, 9, 7, 2, 0xe88878); p.outline(0x241c30); },
  },
  tide: {
    cave: over(paving(0x4c7878, 121, 8), strew(122, 3, (p, x, y) => p.rect(x, y, 2, 1, 0x3a8a54))),
    caveTop: top(0x16303a, 123), caveFace: crag(0x2f5a5c, 124), lever: bell(false), leverDown: bell(true),
  },
  moon: {
    stone: (p) => { speck(0xc4c8de, 131, [[0xd8dcec, 28], [0xaeb2ce, 22]])(p); p.ellipse(4, 5, 2.6, 2.2, 0xa8acca); p.ellipse(4.4, 5.6, 1.8, 1.4, 0xd4d8ea); p.ellipse(12, 12, 1.8, 1.4, 0xa8acca); },
    gap: stars, light: over(speck(0xc8d4ff, 132, [[0xffffff, 34], [0xa8b8ff, 24]]), (p) => { p.rect(0, 0, 1, T, 0xffffff); p.rect(15, 0, 1, T, 0xffffff); }),
    towerTop: top(0xa8acca, 133), towerFace: crag(0xa8acca, 134), lever: winch(0xc8ccec, false), leverDown: winch(0xc8ccec, true), stairsUp: ladder,
    rock: (p) => { p.ellipse(7.5, 10, 6.5, 5.5, shade3(0xb0b4d2, 0.5, 0.35)); p.ellipse(5, 9, 1.6, 1.3, 0x8a8eb2); p.outline(0x3c3e66); },
    shrine: (p) => { p.ellipse(7.5, 7.5, 7, 7, 0xc8ccec); for (let i = 0; i < 8; i++) p.rect(7 + Math.cos(i * 0.785) * 7, 7 + Math.sin(i * 0.785) * 7, 2, 2, 0xe8ecff); p.ellipse(7.5, 7.5, 3.4, 3.4, 0x6a6e98); p.rect(3, 6, 10, 3, 0xe8b850); p.outline(0x2c2e50); },
  },
  // the top of the sky: cloud to stand on, and the world a very long way under it
  cloud: {
    grass: cumulus, grass2: over(cumulus, strew(141, 4, (p, x, y) => p.rect(x, y, 3, 1, 0xc4cce4))), flowers: over(cumulus, strew(142, 3, (p, x, y) => { p.ellipse(x + 1, y, 1.6, 1.2, 0xffffff); p.rect(x, y + 1, 3, 1, 0xb8c0dc); })),
    path: speck(0xecdcbc, 143, [[0xf8eedc, 24], [0xdcc49c, 20]]), gap: below,
    brickTop: cloud(0xf4f4fa, 144), brickFace: bricks(0xf4ecd8, 0xd8ccb0, 0xb0a890),
    roofTop: (p) => { for (let i = 0; i < 4; i++) { const c = [0xc04848, 0x4484b8, 0xdca83c, 0x58a064][i]; p.rect(i * 4, 0, 4, T, c); p.rect(i * 4, 0, 1, T, lighten(c, 0.4)); } p.rect(0, 15, T, 1, 0x4a3c48); },
    roofTopB: (p) => { for (let i = 0; i < 4; i++) { const c = [0x9468b0, 0xdcd4c0, 0xc04848, 0x4484b8][i]; p.rect(i * 4, 0, 4, T, darken(c, 0.14)); p.rect(i * 4, 0, 1, T, c); } p.rect(0, 15, T, 1, 0x4a3c48); },
    houseFace: plaster(0xd4aa66, 0x7a5428), window: pane(plaster(0xd4aa66, 0x7a5428), 0x7a5428, 0xb0e0f8),
    tree: (p) => { p.rect(7, 2, 2, 13, 0x8a6440); p.rect(4, 14, 8, 2, 0x6a4a30); for (const [x, y, c] of [[2, 4, 0xb84848], [11, 3, 0xd8b868], [3, 9, 0x4a78a8], [11, 8, 0x5a8a58], [7, 0, 0x3a3448]] as const) { p.rect(x - 1, y + 2, 6, 1, c); p.rect(x, y, 4, 2, lighten(c, 0.15)); } p.outline(0x2a2030); },
    bush: puff, rock: puff,
  },
  sky: {
    stone: speck(0x68a848, 151, [[0x7cbc58, 26], [0x54903a, 22]]), flowers: over(speck(0x68a848, 152, [[0x7cbc58, 26], [0x54903a, 22]]), strew(153, 5, (p, x, y, i) => p.rect(x, y, 2, 2, [0xffffff, 0xf8d040, 0xf08898][i % 3]))),
    gap: below, tree: topiary, bush: hedge, pine: cypress, rock: puff, towerTop: top(0xecdfba, 154), towerFace: bricks(0xf0e4c4, 0xd0bc8c, 0xb09868),
  },
  // where everybody that matters is seen from above
  court: {
    stone: paving(0xf0e6c8, 161), grass: inlay, path: paving(0xe8b848, 162), towerTop: top(0xffe8a8, 163), towerFace: (p) => { bricks(0xfff4d8, 0xe0c890, 0xb88838)(p); p.rect(0, 0, T, 3, 0xe8a828); },
    pot: topiary, lever: gong(false), leverDown: gong(true),
    statue: (p) => { p.poly([[4, 15], [6, 8], [9, 8], [12, 15]], (x) => (x < 7 ? 0xe06070 : 0xa82c40)); p.rect(5, 7, 6, 2, 0xffffff); p.rect(4, 14, 9, 1, 0xf4c850); p.rect(2, 4, 12, 2, 0xc03848); p.rect(5, 1, 6, 3, 0xd85060); p.rect(5, 3, 6, 1, 0xf4c850); p.line(11, 3, 14, 0, 0xffffff); p.outline(0x3a1420); },
    table: (p) => { p.rect(0, 3, 16, 10, 0xffffff); p.rect(0, 12, 16, 2, 0xf0c050); p.ellipse(5, 7, 3, 2, 0xf0c050); p.ellipse(5, 6.5, 2, 1.4, 0xc88038); p.ellipse(11.5, 7, 1.6, 1.4, 0xd04838); p.outline(0x8a6420); },
  },
  // the end of the afternoon: long grass, and a road that the sun wore smooth
  west: {
    grass: late, grass2: over(late, strew(171, 9, (p, x, y) => { p.rect(x, y - 2, 1, 5, 0xe8cc70); p.px(x, y - 3, 0xfff0a0); })), flowers: over(late, strew(172, 4, (p, x, y, i) => { p.ellipse(x + 1, y, 1.6, 1.6, [0xf06848, 0xf8a838][i % 2]); })),
    path: sunroad, bush: tallgrass, pine: cypress, brickTop: top(0x74585a, 173), brickFace: bricks(0x8c7068, 0x5a4248, 0x3c2c34),
  },
  dusk: {
    grass: late, grass2: over(late, strew(181, 7, (p, x, y) => p.rect(x, y - 2, 1, 4, 0xd8bc64))), flowers: over(late, strew(182, 4, (p, x, y) => { p.rect(x, y, 2, 2, 0xb0a0e0); p.px(x, y, 0xffffff); })),
    path: speck(0xa07848, 183, [[0xb68c5a, 22], [0x8a643a, 22]]), bush: tallgrass, lamp: lamp(0x4a5068, false), lampLit: lamp(0x4a5068, true),
    roofTop: roof(0x5e3a7a), roofTopB: roof(0x363e56), houseFace: plaster(0xa088a4, 0x5a3c50), window: pane(plaster(0xa088a4, 0x5a3c50), 0x3a2838, 0xffd070),
  },
  // vats of evening, a long way down, and floors on legs over them
  works: {
    stone: over(planks(0x94806e, 191), strew(192, 3, (p, x, y, i) => { p.ellipse(x + 1, y, 2.6, 1.6, mix(DYE[i % 3][0], 0x94806e, 0.35)); })), path: planks(0xac9a84, 193), gap: dyelake,
    towerTop: top(0x5a4248, 194), towerFace: bricks(0x8c7068, 0x5a4248, 0x3c2c34), lever: valve(false), leverDown: valve(true),
    crate: vat(DYE[0]), crystal: vat(DYE[1]), barrel: vat(DYE[2]), rock: vat(DYE[1]),
    shrine: (p) => { p.rect(3, 0, 10, 16, 0x8a5a48); p.rect(3, 0, 3, 16, 0xb07c60); for (const y of [2, 8, 13]) p.rect(1, y, 14, 2, 0xf0b848); p.outline(0x2a1420); },
  },
  edge: {
    grass: late, path: sunroad, sand: speck(0xe0bc88, 201, [[0xf4dcac, 26], [0xcca06a, 20]]), bush: tallgrass, lamp: lamp(0x5a6078, true),
    brickTop: roof(0xe0a630), brickFace: limewash,
    arch: (p) => { limewash(p); p.rect(2, 0, 12, 16, 0xf0c050); p.rect(3, 1, 10, 15, 0x88b4e0); p.rect(4, 2, 8, 5, 0xa8d0f4); p.ellipse(7.5, 5, 2, 2, 0xffe070); p.rect(11, 9, 1, 2, 0xf8d878); for (const x of [0, 14]) p.rect(x, 11, 2, 5, 0xffffff); },
  },
  // his own house: wallpaper with little suns on, and dust sheets
  home: {
    stone: planks(0x946c4a, 211), wood: planks(0x946c4a, 212), carpet: (p) => { speck(0xa83c4c, 213, [[0xb84858, 26], [0x8e2e3e, 22]])(p); p.ellipse(7.5, 7.5, 2.6, 2.6, 0xf0b848); for (const [x, y] of [[7, 2], [7, 13], [2, 7], [13, 7]]) p.rect(x, y, 2, 1, 0xd89838); },
    towerTop: top(0x3a2a3c, 214), towerFace: sunpaper, lever: roomlamp(false), leverDown: roomlamp(true),
    statue: (p) => { p.rect(0, 0, 16, 16, 0x07050f); p.rect(5, 6, 2, 2, 0xd8d0ff); p.rect(9, 6, 2, 2, 0xd8d0ff); }, pot: topiary,
    crate: sheeted, barrel: sheeted, bed: sheeted, table: sheeted, crystal: sheeted,
  },
};

const slots = new Map<string, number>();
/** All of them on one sheet, for the texture `noontiles`. */
export function noonTiles(): PixelCanvas {
  const all = Object.entries(SKINS).flatMap(([s, d]) => Object.entries(d).map(([n, draw]) => ({ k: `${s}:${n}`, draw })));
  const sheet = new PixelCanvas(TILE_COLS * T, Math.ceil(all.length / TILE_COLS) * T);
  all.forEach(({ k, draw }, i) => {
    const p = new PixelCanvas(T, T);
    draw(p);
    sheet.blit(p, (i % TILE_COLS) * T, Math.floor(i / TILE_COLS) * T);
    slots.set(k, FIRST + i);
  });
  return sheet;
}
/** The skin's own version of a tile, or the one all skins share, if there is either. */
export const skinned = (skin: Skin | undefined, name: string) => slots.get(`${skin}:${name}`) ?? slots.get(`all:${name}`);

/** One tile by itself, for scenery: the skin's own, or nothing. */
export function drawn(skin: Skin | undefined, name: string): PixelCanvas | undefined {
  const draw = (skin && SKINS[skin][name]) || SKINS.all[name];
  if (!draw) return undefined;
  const p = new PixelCanvas(T, T);
  draw(p);
  return p;
}
