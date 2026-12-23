/**
 * The Long Noon's own ground, walls and trees. A map with a `skin` is laid out with the first game's tile names, and each
 * name the skin knows is drawn its own way. The first game's tileset is left alone.
 */
import { T, TILE_COLS } from '../../art/tiles';
import { PixelCanvas, darken, lighten, mix, rng, shade3, type RGB } from '../../engine/pixel';

type Draw = (p: PixelCanvas) => void;
export type Skin = 'gold' | 'flats' | 'orchard' | 'under' | 'palace';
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

export const SKINS: Record<Skin, Record<string, Draw>> = {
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
    path: speck(0x5a5078, 43, [[0x6c6290, 22], [0x483e60, 20]]),
    roofTop: roof(0x5a3a78), roofTopB: roof(0x44305c),
    houseFace: plaster(0x6a6890, 0x34284c), window: pane(plaster(0x6a6890, 0x34284c), 0x2a2040, 0xf8d070),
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
/** The skin's own version of a tile, if it has one. */
export const skinned = (skin: Skin | undefined, name: string) => (skin ? slots.get(`${skin}:${name}`) : undefined);
