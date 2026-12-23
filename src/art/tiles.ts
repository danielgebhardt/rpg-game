/**
 * Every map tile, drawn in code into one tileset (16x16 tiles, 16 per row).
 * Ground tiles are opaque; object tiles are transparent and drawn on a second layer.
 * Animated tiles (water, lava) have several frames; the live tileset slot is redrawn each tick.
 */
import { PixelCanvas, darken, lighten, mix, rng, shade3, type RGB } from '../engine/pixel';

export const T = 16;
const COLS = 16;

type Draw = (p: PixelCanvas, frame: number) => void;
interface TileDef {
  name: string;
  frames: number;
  draw: Draw;
}

const defs: TileDef[] = [];
const def = (name: string, draw: Draw, frames = 1) => defs.push({ name, frames, draw });

// ---------------------------------------------------------------- helpers

function speckle(p: PixelCanvas, base: RGB, seed: number, spots: [RGB, number][]) {
  p.fill(base);
  const r = rng(seed);
  for (const [c, n] of spots) for (let i = 0; i < n; i++) p.px(Math.floor(r() * T), Math.floor(r() * T), c);
}

const GRASS = 0x58a23c;
function grass(p: PixelCanvas, seed = 1) {
  speckle(p, GRASS, seed, [
    [0x4a8f32, 26],
    [0x6cb84a, 18],
  ]);
  const r = rng(seed + 99);
  for (let i = 0; i < 3; i++) {
    const x = Math.floor(r() * 14) + 1;
    const y = Math.floor(r() * 13) + 2;
    p.px(x, y, 0x3f7d2b);
    p.px(x + 1, y - 1, 0x3f7d2b);
    p.px(x - 1, y - 1, 0x76c556);
  }
}

const FLOOR_STONE = 0x8a8a9a;
function stoneFloor(p: PixelCanvas, base = FLOOR_STONE, seed = 3) {
  speckle(p, base, seed, [
    [darken(base, 0.08), 20],
    [lighten(base, 0.08), 14],
  ]);
  const g = darken(base, 0.3);
  p.rect(0, 15, 16, 1, g);
  p.rect(0, 7, 16, 1, g);
  p.rect(7, 0, 1, 7, g);
  p.rect(15, 8, 1, 7, g);
  p.rect(0, 8, 16, 1, lighten(base, 0.12));
  p.rect(0, 0, 16, 1, lighten(base, 0.12));
}

function caveFloor(p: PixelCanvas, seed = 5) {
  speckle(p, 0x6a5a4e, seed, [
    [0x5a4c42, 30],
    [0x7c6c5e, 16],
  ]);
  const r = rng(seed + 7);
  for (let i = 0; i < 2; i++) {
    const x = Math.floor(r() * 12) + 2;
    const y = Math.floor(r() * 12) + 2;
    p.rect(x, y, 2, 1, 0x8a7a6a);
    p.rect(x, y + 1, 2, 1, 0x3e342c);
  }
}

function brickFace(p: PixelCanvas, base: RGB, mortar: RGB) {
  p.fill(mortar);
  for (let row = 0; row < 4; row++) {
    const off = row % 2 ? 4 : 0;
    for (let bx = -1; bx < 3; bx++) {
      const x = bx * 8 + off;
      p.rect(x + 1, row * 4 + 1, 7, 3, base);
      p.rect(x + 1, row * 4 + 1, 7, 1, lighten(base, 0.15));
    }
  }
}

function waterBase(p: PixelCanvas, f: number, deep: RGB, light: RGB) {
  p.fill(deep);
  for (let y = 0; y < 16; y += 4) {
    for (let x = 0; x < 16; x++) {
      const v = Math.sin((x + f * 2 + y * 1.7) * 0.8);
      if (v > 0.82) p.px(x, y + (Math.floor(x / 5 + f) % 2), light);
    }
  }
}

// ---------------------------------------------------------------- ground

def('grass', (p) => grass(p, 1));
def('grass2', (p) => grass(p, 2));
def('flowers', (p) => {
  grass(p, 3);
  const r = rng(77);
  for (let i = 0; i < 5; i++) {
    const x = Math.floor(r() * 13) + 1;
    const y = Math.floor(r() * 13) + 1;
    const c = [0xf06a8a, 0xfff07a, 0xffffff][i % 3];
    p.px(x, y, c);
    p.px(x + 1, y, c);
    p.px(x, y + 1, c);
    p.px(x + 1, y + 1, darken(c, 0.25));
  }
});
def('path', (p) => {
  speckle(p, 0xc9a465, 11, [
    [0xb48f52, 26],
    [0xdcb97a, 16],
  ]);
});
def('sand', (p) => {
  speckle(p, 0xe2cd8c, 12, [
    [0xd0b874, 24],
    [0xf0e0a8, 14],
  ]);
});
def('ash', (p) => {
  speckle(p, 0x5c4c4c, 13, [
    [0x4a3c3c, 30],
    [0x6e5c58, 18],
    [0x8a3a2a, 3],
  ]);
});
def('forest', (p) => {
  grass(p, 4);
  // three rounded tree crowns, packed
  const crown = (cx: number, cy: number, r: number) => {
    p.ellipse(cx, cy + 1, r + 0.5, r + 0.5, 0x1c3a1c);
    p.ellipse(cx, cy, r, r, shade3(0x2f7a32, 0.25, 0.35));
  };
  crown(4, 5, 4);
  crown(12, 4, 4);
  crown(8, 11, 4.5);
  p.rect(7, 14, 2, 2, 0x5a3a1e);
});
def('mountain', (p) => {
  grass(p, 5);
  p.poly(
    [
      [0, 16],
      [8, 1],
      [16, 16],
    ],
    (x, y) => (x < 8 - (16 - y) * 0.1 ? 0x9a8a78 : 0x6e5e50),
  );
  p.poly(
    [
      [5, 6.5],
      [8, 1],
      [11, 6.5],
      [9, 5.5],
      [8, 7],
      [7, 5.5],
    ],
    0xf0f0f4,
  );
  p.line(0, 15, 8, 1, 0x3a3028);
  p.line(8, 1, 15, 15, 0x3a3028);
});
def('ashpeak', (p) => {
  speckle(p, 0x5c4c4c, 14, [[0x4a3c3c, 20]]);
  p.poly(
    [
      [0, 16],
      [8, 2],
      [16, 16],
    ],
    (x, y) => (x < 8 - (16 - y) * 0.1 ? 0x5a4a4a : 0x3a2e2e),
  );
  p.poly(
    [
      [6, 5.5],
      [8, 2],
      [10, 5.5],
    ],
    0xe05a20,
  );
  p.line(0, 15, 8, 2, 0x201818);
  p.line(8, 2, 15, 15, 0x201818);
});
for (let f = 0; f < 3; f++) void f;
def(
  'water',
  (p, f) => {
    waterBase(p, f, 0x2f5fc8, 0x8ab8ff);
  },
  3,
);
def(
  'lava',
  (p, f) => {
    waterBase(p, f, 0xc8401a, 0xffb040);
    const r = rng(40 + f);
    for (let i = 0; i < 6; i++) p.px(Math.floor(r() * 16), Math.floor(r() * 16), 0xffe070);
  },
  3,
);
def('bridgeH', (p) => {
  waterBase(p, 0, 0x2f5fc8, 0x8ab8ff);
  p.rect(0, 2, 16, 12, 0x9a6a3a);
  for (let x = 0; x < 16; x += 4) p.rect(x, 2, 1, 12, 0x6a4422);
  p.rect(0, 2, 16, 1, 0x5a3a1e);
  p.rect(0, 13, 16, 1, 0x5a3a1e);
});
def('bridgeV', (p) => {
  waterBase(p, 0, 0x2f5fc8, 0x8ab8ff);
  p.rect(2, 0, 12, 16, 0x9a6a3a);
  for (let y = 0; y < 16; y += 4) p.rect(2, y, 12, 1, 0x6a4422);
  p.rect(2, 0, 1, 16, 0x5a3a1e);
  p.rect(13, 0, 1, 16, 0x5a3a1e);
});
def('stone', (p) => stoneFloor(p));
def('stoneDark', (p) => stoneFloor(p, 0x5a5a72, 8));
def('cave', (p) => caveFloor(p));
def('wood', (p) => {
  p.fill(0xa8743e);
  for (let y = 0; y < 16; y += 4) {
    p.rect(0, y + 3, 16, 1, 0x7a4e26);
    p.rect(((y * 5) % 16) as number, y, 1, 3, 0x7a4e26);
  }
  const r = rng(9);
  for (let i = 0; i < 10; i++) p.px(Math.floor(r() * 16), Math.floor(r() * 16), 0xb88450);
});
def('carpet', (p) => {
  p.fill(0xa82a3a);
  p.rect(0, 0, 2, 16, 0xe0b040);
  p.rect(14, 0, 2, 16, 0xe0b040);
  p.rect(2, 0, 1, 16, 0x6a1020);
  p.rect(13, 0, 1, 16, 0x6a1020);
  const r = rng(10);
  for (let i = 0; i < 8; i++) p.px(3 + Math.floor(r() * 10), Math.floor(r() * 16), 0xb83a4a);
});
def('void', (p) => p.fill(0x000000));

// walls: a "top" (seen from above) and a "face" (the side facing the camera)
def('caveTop', (p) => {
  speckle(p, 0x2e2622, 21, [
    [0x3a302a, 30],
    [0x241c18, 20],
  ]);
});
def('caveFace', (p) => {
  speckle(p, 0x5a4a40, 22, [
    [0x4a3c34, 30],
    [0x6c5a4e, 18],
  ]);
  p.rect(0, 0, 16, 2, 0x2e2622);
  for (let x = 1; x < 16; x += 5) p.line(x, 3, x + 1, 14, 0x3e322a);
  p.rect(0, 15, 16, 1, 0x2a201a);
});
def('brickTop', (p) => {
  p.fill(0x4a4a5a);
  p.rect(0, 0, 16, 1, 0x6a6a7a);
  p.rect(0, 15, 16, 1, 0x30303c);
  const r = rng(23);
  for (let i = 0; i < 14; i++) p.px(Math.floor(r() * 16), Math.floor(r() * 16), 0x5a5a6a);
});
def('brickFace', (p) => {
  brickFace(p, 0x9a8a7a, 0x4a3e36);
  p.rect(0, 15, 16, 1, 0x2a221e);
});
def('keepTop', (p) => {
  p.fill(0x2a2236);
  const r = rng(24);
  for (let i = 0; i < 14; i++) p.px(Math.floor(r() * 16), Math.floor(r() * 16), 0x3a304a);
  p.rect(0, 0, 16, 1, 0x4a3e5a);
});
def('keepFace', (p) => {
  brickFace(p, 0x5a4a6a, 0x221a2a);
  p.rect(0, 15, 16, 1, 0x120e18);
});
def('towerTop', (p) => {
  p.fill(0x6a6a5a);
  p.rect(0, 0, 16, 1, 0x8a8a78);
});
def('towerFace', (p) => {
  brickFace(p, 0xc8c0a0, 0x7a7260);
  p.rect(0, 15, 16, 1, 0x4a4436);
});
def('roofTop', (p) => {
  p.fill(0xa8442e);
  for (let y = 0; y < 16; y += 3) {
    p.rect(0, y, 16, 1, 0x7a2e1e);
    for (let x = (y / 3) % 2 ? 2 : 0; x < 16; x += 4) p.px(x, y + 1, 0xc85a40);
  }
});
def('roofTopB', (p) => {
  p.fill(0x3a5aa8);
  for (let y = 0; y < 16; y += 3) {
    p.rect(0, y, 16, 1, 0x26407a);
    for (let x = (y / 3) % 2 ? 2 : 0; x < 16; x += 4) p.px(x, y + 1, 0x5a7ac8);
  }
});
def('houseFace', (p) => {
  p.fill(0xe8d8b0);
  p.rect(0, 0, 16, 2, 0x5a3a1e);
  p.rect(0, 0, 1, 16, 0x8a5a2e);
  p.rect(15, 0, 1, 16, 0x8a5a2e);
  p.rect(0, 15, 16, 1, 0x6a4a2a);
  const r = rng(31);
  for (let i = 0; i < 8; i++) p.px(1 + Math.floor(r() * 14), 2 + Math.floor(r() * 13), 0xd8c8a0);
});
def('window', (p) => {
  p.fill(0xe8d8b0);
  p.rect(0, 0, 16, 2, 0x5a3a1e);
  p.rect(0, 15, 16, 1, 0x6a4a2a);
  p.rect(4, 4, 8, 8, 0x5a3a1e);
  p.rect(5, 5, 6, 6, 0x9ad0f0);
  p.rect(5, 5, 3, 3, 0xd0f0ff);
  p.rect(7, 5, 1, 6, 0x5a3a1e);
  p.rect(5, 8, 6, 1, 0x5a3a1e);
});

// ---------------------------------------------------------------- objects (transparent)

def('tree', (p) => {
  p.ellipse(8, 14.5, 6, 2, 0x1e3a18);
  p.rect(7, 10, 3, 5, 0x6a4422);
  p.rect(7, 10, 1, 5, 0x8a5a2e);
  p.ellipse(8, 6.5, 7, 6.5, shade3(0x3a8a3a, 0.25, 0.35));
  const r = rng(51);
  for (let i = 0; i < 8; i++) p.px(3 + Math.floor(r() * 7), 2 + Math.floor(r() * 5), 0x5aaa4a);
  p.outline(0x142a10);
});
def('pine', (p) => {
  p.ellipse(8, 14.5, 5, 1.6, 0x1e3a18);
  p.rect(7, 12, 2, 3, 0x5a3a1e);
  for (let k = 0; k < 3; k++) {
    p.poly(
      [
        [8, 1 + k * 3.5],
        [2 + k * 0.5 - k, 7 + k * 3],
        [14 - k * 0.5 + k, 7 + k * 3],
      ],
      (x) => (x < 8 ? 0x3a7a4a : 0x24583a),
    );
  }
  p.outline(0x10241a);
});
def('deadtree', (p) => {
  p.line(8, 15, 8, 4, 0x3a2e2a, 2);
  p.line(8, 9, 4, 5, 0x3a2e2a);
  p.line(8, 7, 12, 3, 0x3a2e2a);
  p.line(4, 5, 3, 2, 0x3a2e2a);
  p.line(12, 3, 13, 1, 0x3a2e2a);
  p.outline(0x140e0c);
});
def('bush', (p) => {
  p.ellipse(8, 10, 6, 4.5, shade3(0x4a9a3a, 0.25, 0.35));
  p.px(6, 8, 0xe04050);
  p.px(10, 10, 0xe04050);
  p.outline(0x1a3a14);
});
def('rock', (p) => {
  p.ellipse(8, 10, 6, 4.5, shade3(0x8a8a90, 0.25, 0.4));
  p.outline(0x2a2a30);
});
def('boulder', (p) => {
  p.ellipse(8, 9, 7, 6.5, shade3(0x9a8a7a, 0.3, 0.4));
  p.line(5, 6, 8, 9, 0x5a4a3a);
  p.line(8, 9, 11, 8, 0x5a4a3a);
  p.outline(0x2a221a);
});
def('chest', (p) => {
  p.rect(2, 6, 12, 9, 0x9a5a22);
  p.rect(2, 6, 12, 3, 0xb8742e);
  p.rect(2, 9, 12, 1, 0x5a3010);
  p.rect(2, 6, 1, 9, 0xe0b040);
  p.rect(13, 6, 1, 9, 0xe0b040);
  p.rect(7, 8, 2, 3, 0xf0d060);
  p.outline(0x2a1408);
});
def('chestOpen', (p) => {
  p.rect(2, 9, 12, 6, 0x9a5a22);
  p.rect(2, 5, 12, 4, 0x3a1e0a);
  p.rect(2, 3, 12, 2, 0xb8742e);
  p.rect(2, 9, 12, 1, 0x5a3010);
  p.rect(2, 3, 1, 12, 0xe0b040);
  p.rect(13, 3, 1, 12, 0xe0b040);
  p.outline(0x2a1408);
});
def('door', (p) => {
  p.rect(3, 2, 10, 14, 0x7a4a22);
  p.rect(3, 2, 10, 1, 0x5a3010);
  p.rect(7, 2, 1, 14, 0x5a3010);
  p.rect(10, 9, 1, 1, 0xf0d060);
  p.rect(2, 1, 1, 15, 0x3a2410);
  p.rect(13, 1, 1, 15, 0x3a2410);
  p.rect(2, 1, 12, 1, 0x3a2410);
});
def('arch', (p) => {
  p.rect(3, 2, 10, 14, 0x000000);
  p.rect(4, 1, 8, 1, 0x000000);
  p.rect(2, 2, 1, 14, 0x3a3040);
  p.rect(13, 2, 1, 14, 0x3a3040);
});
def('stairsDown', (p) => {
  p.rect(1, 1, 14, 14, 0x1a1418);
  for (let i = 0; i < 4; i++) {
    p.rect(2 + i, 2 + i * 3, 12 - i * 2, 2, mix(0x9a9aa8, 0x2a2a30, i / 4));
  }
});
def('stairsUp', (p) => {
  for (let i = 0; i < 5; i++) {
    p.rect(1, 1 + i * 3, 14, 3, mix(0x5a5a68, 0xb8b8c8, i / 4));
    p.rect(1, 1 + i * 3, 14, 1, mix(0x6a6a78, 0xd8d8e8, i / 4));
  }
  p.rect(0, 0, 1, 16, 0x2a2a30);
  p.rect(15, 0, 1, 16, 0x2a2a30);
});
def('caveHole', (p) => {
  p.ellipse(8, 9, 7, 6, 0x0e0a0a);
  p.ellipse(8, 10, 5, 4, 0x000000);
  p.outline(0x3a302a);
});
def('sign', (p) => {
  p.rect(7, 9, 2, 7, 0x6a4422);
  p.rect(2, 3, 12, 7, 0xb8844a);
  p.rect(3, 5, 10, 1, 0x6a4422);
  p.rect(3, 7, 7, 1, 0x6a4422);
  p.outline(0x2a1a0a);
});
def('well', (p) => {
  p.ellipse(8, 10, 7, 5, shade3(0x9a9aa8, 0.2, 0.35));
  p.ellipse(8, 9.5, 4.5, 3, 0x1a3a8a);
  p.rect(2, 1, 1, 9, 0x6a4422);
  p.rect(13, 1, 1, 9, 0x6a4422);
  p.rect(1, 1, 14, 2, 0xa8442e);
  p.outline(0x1a1a24);
});
def('counter', (p) => {
  p.rect(0, 4, 16, 10, 0x8a5a2e);
  p.rect(0, 4, 16, 3, 0xb8844a);
  p.rect(0, 13, 16, 1, 0x4a2e14);
});
def('table', (p) => {
  p.rect(1, 4, 14, 8, 0xa86a34);
  p.rect(1, 4, 14, 2, 0xc8884a);
  p.rect(2, 12, 2, 3, 0x6a4422);
  p.rect(12, 12, 2, 3, 0x6a4422);
  p.rect(6, 5, 4, 2, 0xf0f0f0);
  p.outline(0x2a1a0a);
});
def('bed', (p) => {
  p.rect(2, 1, 12, 14, 0x8a5a2e);
  p.rect(3, 2, 10, 4, 0xf0f0f0);
  p.rect(3, 6, 10, 8, 0x3a6ad8);
  p.rect(3, 6, 10, 1, 0x5a8af0);
  p.outline(0x2a1a0a);
});
def('barrel', (p) => {
  p.ellipse(8, 9, 5.5, 6.5, shade3(0x9a6a3a, 0.2, 0.35));
  p.rect(3, 5, 11, 1, 0x4a3a3a);
  p.rect(3, 12, 11, 1, 0x4a3a3a);
  p.outline(0x2a1a0a);
});
def('crate', (p) => {
  p.rect(2, 3, 12, 12, 0xb88a4a);
  p.rect(2, 3, 12, 2, 0xd0a060);
  p.line(3, 5, 13, 14, 0x7a5a2a);
  p.line(13, 5, 3, 14, 0x7a5a2a);
  p.outline(0x2a1a0a);
});
def('shelf', (p) => {
  p.rect(1, 0, 14, 16, 0x6a4422);
  for (let y = 2; y < 15; y += 5) {
    const r = rng(y);
    for (let x = 2; x < 14; x += 2) p.rect(x, y, 2, 4, [0xc83a3a, 0x3a6ad8, 0x3a9a5a, 0xe0b040][Math.floor(r() * 4)]);
    p.rect(1, y + 4, 14, 1, 0x3a2410);
  }
});
def('fence', (p) => {
  p.rect(0, 6, 16, 2, 0xc8a070);
  p.rect(0, 11, 16, 2, 0xc8a070);
  p.rect(2, 3, 2, 12, 0xd8b080);
  p.rect(12, 3, 2, 12, 0xd8b080);
  p.outline(0x4a3018);
});
def('torch', (p, f) => {
  p.rect(7, 7, 2, 7, 0x5a3a1e);
  p.rect(6, 6, 4, 2, 0x8a8a9a);
  const h = f % 2 ? 4 : 5;
  p.ellipse(8, 6 - h / 2, 2.2, h / 2 + 0.5, 0xff8a20);
  p.ellipse(8, 6 - h / 2 + 0.5, 1.2, h / 3, 0xfff070);
}, 2);
def('pillar', (p) => {
  p.rect(4, 2, 8, 13, 0xc0c0cc);
  p.rect(4, 2, 2, 13, 0xe0e0ea);
  p.rect(10, 2, 2, 13, 0x8a8a98);
  p.rect(3, 0, 10, 2, 0xd8d8e0);
  p.rect(3, 14, 10, 2, 0xa0a0b0);
  p.outline(0x2a2a34);
});
def('statue', (p) => {
  p.rect(3, 12, 10, 4, 0x8a8a98);
  p.ellipse(8, 4, 3, 3, shade3(0xa8a8b4, 0.2, 0.35));
  p.rect(5, 7, 6, 5, 0xa0a0ac);
  p.line(5, 8, 2, 4, 0xa0a0ac);
  p.outline(0x2a2a34);
});
def('pedestal', (p) => {
  p.rect(3, 9, 10, 6, 0x7a7a8a);
  p.rect(3, 9, 10, 2, 0xa0a0b0);
  p.outline(0x22222a);
});
def('grave', (p) => {
  p.rect(4, 4, 8, 11, 0x8a8a98);
  p.ellipse(8, 4, 4, 3, 0x8a8a98);
  p.rect(7, 6, 2, 6, 0x5a5a68);
  p.rect(5, 8, 6, 1, 0x5a5a68);
  p.outline(0x22222a);
});
def('lamp', (p) => {
  p.rect(7, 4, 2, 11, 0x3a3a44);
  p.rect(5, 1, 6, 4, 0x3a3a44);
  p.rect(6, 2, 4, 2, 0xfff0a0);
  p.rect(5, 14, 6, 2, 0x3a3a44);
});
def('pot', (p) => {
  p.ellipse(8, 10, 5, 5, shade3(0xb86a3a, 0.25, 0.35));
  p.rect(6, 4, 4, 2, 0xa85a2a);
  p.outline(0x2a1408);
});
def('crystal', (p) => {
  p.poly(
    [
      [8, 1],
      [12, 7],
      [8, 15],
      [4, 7],
    ],
    (x, y) => (x < 8 ? (y < 7 ? 0xd0f8ff : 0x7ad8f8) : 0x3a9ad8),
  );
  p.outline(0x1a3a6a);
});
def('vines', (p) => {
  const r = rng(61);
  for (let i = 0; i < 7; i++) {
    const x = 1 + Math.floor(r() * 14);
    p.line(x, 0, x + Math.floor(r() * 3) - 1, 15, 0x2f7a32);
    p.px(x, Math.floor(r() * 14), 0x6aba4a);
  }
  p.outline(0x10301a);
});
def('dock', (p) => {
  p.rect(0, 0, 16, 16, 0x9a6a3a);
  for (let y = 0; y < 16; y += 4) p.rect(0, y, 16, 1, 0x6a4422);
});
def('boat', (p) => {
  p.poly(
    [
      [0, 8],
      [16, 8],
      [13, 15],
      [3, 15],
    ],
    0x8a5a2e,
  );
  p.rect(7, 0, 1, 8, 0x5a3a1e);
  p.poly(
    [
      [8, 1],
      [14, 6],
      [8, 7],
    ],
    0xf0f0f0,
  );
  p.outline(0x2a1a0a);
});
def('sluice', (p) => {
  // a great iron wheel on a stone post that opens a lava sluice
  p.rect(6, 9, 4, 7, 0x4a4450);
  p.ellipse(8, 7, 6, 6, 0x6a5a50);
  p.ellipse(8, 7, 4, 4, 0x2a2228);
  p.line(2, 7, 14, 7, 0x8a7a6a);
  p.line(8, 1, 8, 13, 0x8a7a6a);
  p.ellipse(8, 7, 1.5, 1.5, 0xd8a040);
  p.outline(0x140e10);
});
def('rubble', (p) => {
  const r = rng(71);
  for (let i = 0; i < 5; i++) p.ellipse(3 + r() * 10, 6 + r() * 7, 2.5, 2, shade3(0x6a6a74, 0.2, 0.35));
  p.outline(0x22222a);
});

// the Duskmoor (chapter 4): purple heath, black bog, gnarled trees
const MOOR = 0x5a5a48;
function moor(p: PixelCanvas, seed = 31) {
  speckle(p, MOOR, seed, [
    [0x4a4a3c, 28],
    [0x6a6852, 16],
    [0x7a5a7a, 6],
  ]);
  const r = rng(seed + 7);
  for (let i = 0; i < 3; i++) {
    const x = Math.floor(r() * 14) + 1;
    const y = Math.floor(r() * 13) + 2;
    p.px(x, y, 0x3c3c30);
    p.px(x + 1, y - 1, 0x3c3c30);
  }
}
def('moor', (p) => moor(p, 31));
def('moor2', (p) => {
  moor(p, 32);
  const r = rng(33);
  for (let i = 0; i < 6; i++) {
    const x = Math.floor(r() * 14) + 1;
    const y = Math.floor(r() * 14) + 1;
    p.px(x, y, 0x9a6aa8);
    p.px(x, y + 1, 0x6a4a7a);
  }
});
def('bog', (p) => {
  moor(p, 34);
  p.ellipse(8, 9, 6.5, 4.5, 0x2a3028);
  p.ellipse(7, 8, 4.5, 2.8, 0x3a4a3c);
  p.px(5, 7, 0x6a8a6a);
  p.px(10, 10, 0x6a8a6a);
});
def('moorwood', (p) => {
  moor(p, 35);
  const crown = (cx: number, cy: number, r: number) => {
    p.ellipse(cx, cy + 1, r + 0.5, r + 0.5, 0x141a18);
    p.ellipse(cx, cy, r, r, shade3(0x3a4a3a, 0.25, 0.35));
  };
  crown(4, 5, 4);
  crown(12, 4, 4);
  crown(8, 11, 4.5);
});
def('moorpeak', (p) => {
  moor(p, 36);
  p.poly(
    [
      [0, 16],
      [8, 1],
      [16, 16],
    ],
    (x, y) => (x < 8 - (16 - y) * 0.1 ? 0x6a6478 : 0x484258),
  );
  p.poly(
    [
      [6, 4.5],
      [8, 1],
      [10, 4.5],
    ],
    0xc8c0d8,
  );
  p.line(0, 15, 8, 1, 0x241e2c);
  p.line(8, 1, 15, 15, 0x241e2c);
});
def('gnarl', (p) => {
  // a bare, twisted moor tree
  p.rect(7, 8, 2, 8, 0x3a2a24);
  p.line(8, 9, 3, 4, 0x3a2a24);
  p.line(8, 8, 13, 3, 0x3a2a24);
  p.line(4, 5, 2, 2, 0x3a2a24);
  p.line(12, 4, 14, 1, 0x3a2a24);
  p.line(8, 8, 8, 2, 0x3a2a24);
  p.ellipse(5, 4, 2.5, 1.5, 0x4a5a3a);
  p.ellipse(12, 3, 2.5, 1.5, 0x4a5a3a);
  p.outline(0x140e10);
});
// chapter 6: the Frostmarch (snow, snow pines, drifts), the Rimeglass Vault (ice), the Saltmere coast
// (pale sand, palms) and the Sunken Archive (drowned green stone, coral)
function snow(p: PixelCanvas, seed = 41) {
  speckle(p, 0xe4ecf4, seed, [
    [0xd0dce8, 26],
    [0xf8fcff, 14],
  ]);
  const r = rng(seed + 5);
  for (let i = 0; i < 2; i++) {
    const x = Math.floor(r() * 12) + 2;
    const y = Math.floor(r() * 12) + 2;
    p.rect(x, y, 3, 1, 0xc0cede);
  }
}
def('snow', (p) => snow(p, 41));
def('snow2', (p) => {
  snow(p, 42);
  const r = rng(43);
  for (let i = 0; i < 4; i++) {
    const x = Math.floor(r() * 13) + 1;
    const y = Math.floor(r() * 13) + 2;
    p.px(x, y, 0x8a9a7a);
    p.px(x + 1, y - 1, 0x6a7a5a);
  }
});
def('ice', (p) => {
  speckle(p, 0xa8d0e8, 44, [
    [0x98c0dc, 22],
    [0xc8e4f4, 12],
  ]);
  p.line(2, 12, 7, 7, 0xe8f6ff);
  p.line(9, 14, 13, 10, 0xe8f6ff);
  p.line(4, 3, 6, 1, 0x88b0cc);
});
def('iceTop', (p) => {
  speckle(p, 0x4a6a8a, 45, [
    [0x5a7a9a, 26],
    [0x3a5a7a, 18],
  ]);
  p.rect(0, 0, 16, 1, 0x7a9aba);
});
def('iceFace', (p) => {
  speckle(p, 0x8ab8d8, 46, [
    [0x7aa8c8, 26],
    [0xa8d0ec, 18],
  ]);
  p.rect(0, 0, 16, 2, 0x4a6a8a);
  for (let x = 2; x < 16; x += 5) p.line(x, 3, x - 1, 13, 0xd8f0ff);
  p.rect(0, 15, 16, 1, 0x3a5a7a);
});
def('sunken', (p) => {
  stoneFloor(p, 0x4a7a72, 47);
  p.px(3, 4, 0x8ac0a0);
  p.px(11, 12, 0x8ac0a0);
});
def('sunkenTop', (p) => {
  p.fill(0x1e3a3a);
  const r = rng(48);
  for (let i = 0; i < 16; i++) p.px(Math.floor(r() * 16), Math.floor(r() * 16), 0x2a4a48);
  p.rect(0, 0, 16, 1, 0x3a5a58);
});
def('sunkenFace', (p) => {
  brickFace(p, 0x3a6a64, 0x1a2e2c);
  p.line(3, 0, 3, 6, 0x4a8a5a);
  p.line(12, 0, 12, 9, 0x4a8a5a);
  p.rect(0, 15, 16, 1, 0x0e1a1a);
});
def('sand2', (p) => {
  speckle(p, 0xe2cd8c, 49, [
    [0xd0b874, 24],
    [0xf0e0a8, 14],
  ]);
  p.px(4, 5, 0xf8f0e0);
  p.px(5, 5, 0xc8a8a0);
  p.px(11, 11, 0xf8f0e0);
});
def('snowpine', (p) => {
  p.ellipse(8, 14.5, 5, 1.6, 0x8a9ab0);
  p.rect(7, 12, 2, 3, 0x5a3a1e);
  for (let k = 0; k < 3; k++) {
    p.poly(
      [
        [8, 1 + k * 3.5],
        [2 + k * 0.5 - k, 7 + k * 3],
        [14 - k * 0.5 + k, 7 + k * 3],
      ],
      (x) => (x < 8 ? 0x2a5a4a : 0x1a4232),
    );
    p.line(8, 1 + k * 3.5, 3 + k * 0.5 - k, 6 + k * 3, 0xf0f6ff);
  }
  p.outline(0x0e1e1a);
});
def('drift', (p) => {
  p.ellipse(8, 11, 7, 4.5, 0xc8d6e4);
  p.ellipse(7, 10, 5.5, 3.5, 0xf4f8ff);
  p.px(11, 9, 0xffffff);
  p.outline(0x6a7a8a);
});
def('palm', (p) => {
  p.ellipse(8, 14.5, 4, 1.4, 0xb89a5a);
  p.line(8, 15, 9, 6, 0x8a6a3a, 2);
  const leaf = (x: number, y: number) => p.line(9, 5, x, y, 0x3a8a3a, 2);
  leaf(2, 7);
  leaf(15, 7);
  leaf(4, 2);
  leaf(14, 2);
  leaf(9, 1);
  p.px(8, 6, 0x6a4a2a);
  p.px(10, 6, 0x6a4a2a);
  p.outline(0x142a12);
});
def('coral', (p) => {
  p.line(8, 15, 8, 6, 0xe0705a, 2);
  p.line(8, 10, 4, 5, 0xe0705a, 2);
  p.line(8, 9, 12, 3, 0xf08a6a, 2);
  p.line(4, 5, 3, 2, 0xf08a6a);
  p.px(12, 2, 0xffc0a0);
  p.px(3, 1, 0xffc0a0);
  p.outline(0x3a1a14);
});
// chapter 8: the Vesper Vale (autumn grass, gold trees), Vesperholt (hedges, black roses, parquet, papered
// walls and its furniture), its glasshouse, and the crypts beneath
function vale(p: PixelCanvas, seed = 61) {
  speckle(p, 0x9a8a44, seed, [
    [0x86763a, 26],
    [0xb09c50, 16],
  ]);
  const r = rng(seed + 3);
  for (let i = 0; i < 3; i++) p.px(Math.floor(r() * 15), Math.floor(r() * 15), 0xc8642c);
}
def('vale', (p) => vale(p, 61));
def('vale2', (p) => {
  vale(p, 62);
  const r = rng(63);
  for (let i = 0; i < 7; i++) {
    const x = Math.floor(r() * 14) + 1;
    const y = Math.floor(r() * 14) + 1;
    p.px(x, y, 0xd87a30);
    p.px(x + 1, y, 0xa84a24);
  }
});
def('valeflowers', (p) => {
  vale(p, 64);
  for (const [x, y] of [[3, 4], [10, 2], [6, 10], [13, 12]]) {
    p.rect(x, y, 2, 2, 0xf0ecff);
    p.px(x, y, 0xf0c060);
    p.px(x + 1, y + 2, 0x5a6a2a);
  }
});
/** A round-headed tree with a clear trunk, its crown in ragged clumps of leaf. */
function crown(p: PixelCanvas, trunk: RGB, leaf: RGB, seed: number) {
  p.ellipse(8, 15, 4.5, 1.2, 0x4a3e24);
  p.rect(7, 9, 2, 6, trunk);
  p.px(6, 14, trunk);
  p.px(9, 14, trunk);
  p.line(8, 11, 5, 8, trunk);
  p.line(8, 10, 11, 7, trunk);
  for (const [x, y, r, k] of [[4, 7, 3, -0.2], [12, 6.5, 3, -0.25], [8, 7, 3.5, -0.12], [6, 4, 3.2, 0], [10.5, 3.5, 3, 0], [8, 2.5, 2.5, 0.18]]) p.ellipse(x, y, r, r * 0.85, k < 0 ? darken(leaf, -k) : lighten(leaf, k));
  const r = rng(seed);
  for (let i = 0; i < 22; i++) {
    const x = Math.floor(r() * 14) + 1;
    const y = Math.floor(r() * 9);
    if (p.get(x, y) !== null) p.px(x, y, i % 2 ? lighten(leaf, 0.35) : darken(leaf, 0.35));
  }
  p.outline(0x2a1810);
}
def('goldtree', (p) => crown(p, 0x6a4428, 0xd89430, 67));
def('hedge', (p) => {
  p.rect(0, 0, 16, 16, 0x2e5030);
  const r = rng(65);
  for (let i = 0; i < 34; i++) p.px(Math.floor(r() * 16), Math.floor(r() * 12), i % 2 ? 0x3e6a3c : 0x244226);
  p.rect(0, 0, 16, 1, 0x4a7a46);
  p.rect(0, 13, 16, 3, 0x182e1c);
});
def('blackrose', (p) => {
  p.ellipse(8, 10, 7, 5.5, 0x2a4a2c);
  p.ellipse(7, 8, 5, 3.5, 0x3a5e38);
  for (const [x, y] of [[4, 8], [9, 6], [12, 10], [7, 12]]) {
    p.ellipse(x, y, 1.8, 1.8, 0x3a1028);
    p.px(x, y, 0x8a2848);
  }
  p.outline(0x101a12);
});
def('glassTop', (p) => {
  p.fill(0x3a5a5c);
  p.rect(0, 0, 16, 1, 0x8ab0a8);
  p.rect(7, 0, 2, 16, 0x5a7a78);
});
def('glassFace', (p) => {
  p.fill(0x6a9a98);
  p.poly([[1, 13], [8, 2], [11, 2], [4, 13]], 0x9ac8c0);
  for (const x of [0, 7, 15]) p.rect(x, 0, 1, 16, 0xd0d8d0);
  p.rect(0, 0, 16, 1, 0xd0d8d0);
  p.rect(0, 8, 16, 1, 0xd0d8d0);
  p.rect(0, 13, 16, 3, 0x5a5048);
});
def('parquet', (p) => {
  p.fill(0x7a5236);
  for (let y = 0; y < 16; y += 4) {
    p.rect(0, y, 16, 1, 0x8e6242);
    p.rect(0, y + 3, 16, 1, 0x5c3c28);
    p.rect((y * 2 + 3) % 16, y, 1, 4, 0x5c3c28);
  }
});
def('manorTop', (p) => {
  p.fill(0x24141c);
  p.rect(0, 0, 16, 1, 0x4a2c38);
});
def('manorFace', (p) => {
  p.fill(0x5a2a3a);
  for (let x = 1; x < 16; x += 4) p.rect(x, 1, 1, 9, 0x6e3848);
  for (const [x, y] of [[3, 3], [11, 3], [7, 6], [15, 6]]) p.px(x, y, 0xc09048);
  p.rect(0, 0, 16, 1, 0xa87c40);
  p.rect(0, 10, 16, 1, 0xa87c40);
  p.rect(0, 11, 16, 5, 0x4a2e22);
  for (let x = 2; x < 16; x += 6) p.rect(x, 12, 3, 3, 0x3a2219);
});
def('crypt', (p) => stoneFloor(p, 0x5a6072, 66));
def('cryptTop', (p) => {
  p.fill(0x181c28);
  p.rect(0, 0, 16, 1, 0x363c50);
});
def('cryptFace', (p) => {
  brickFace(p, 0x4a5064, 0x20242f);
  p.ellipse(8, 7, 2, 2, 0xa08a48);
  p.ellipse(8, 7, 1, 1, 0x4a5064);
  p.rect(0, 15, 16, 1, 0x10121a);
});
const stick = (p: PixelCanvas) => {
  p.rect(7, 8, 2, 6, 0xb08838);
  p.rect(5, 14, 6, 1, 0xd0a848);
  p.rect(5, 7, 6, 1, 0xd0a848);
  p.rect(7, 3, 2, 4, 0xece4cc);
};
def('candleOut', (p) => {
  stick(p);
  p.px(8, 2, 0x3a3030);
  p.outline(0x140e10);
});
def('candleLit', (p, f) => {
  stick(p);
  p.ellipse(8, 1.5, 1.5, f % 2 ? 1.6 : 2.2, 0xffb040);
  p.px(8, 1, 0xfff0b0);
  p.outline(0x140e10);
}, 2);
const bellPosts = (p: PixelCanvas) => {
  p.rect(1, 1, 14, 2, 0x7a5030);
  p.rect(2, 3, 2, 13, 0x6a4428);
  p.rect(12, 3, 2, 13, 0x5a3820);
};
def('bellframe', (p) => {
  bellPosts(p);
  // a frayed rope where the bell was
  p.rect(8, 3, 1, 4, 0xb09a70);
  p.outline(0x1e120c);
});
def('villagebell', (p) => {
  bellPosts(p);
  p.rect(7, 3, 2, 1, 0x3a3030);
  p.ellipse(8, 6.5, 2.5, 2.5, 0xe8b84a);
  p.rect(5, 7, 6, 4, 0xd8a038);
  p.rect(4, 11, 8, 1, 0xf0d070);
  p.rect(6, 6, 1, 4, 0xfff0b0);
  p.rect(7, 12, 2, 1, 0x6a4a20);
  p.outline(0x1e120c);
});
def('clock', (p) => {
  p.rect(4, 0, 8, 16, 0x5a3420);
  p.rect(5, 6, 6, 9, 0x2a1810);
  p.rect(7, 7, 1, 5, 0xc89838);
  p.ellipse(7.5, 12, 1.5, 1.5, 0xe8c058);
  p.ellipse(8, 3.5, 2.8, 2.8, 0xf0e8d0);
  p.line(8, 3, 10, 4, 0x140e10);
  p.px(8, 2, 0x140e10);
  p.outline(0x140e10);
});
def('cradle', (p) => {
  p.poly([[1, 6], [14, 6], [12, 12], [3, 12]], 0x8a5a34);
  p.rect(3, 4, 10, 3, 0xe8e0f0);
  p.rect(9, 5, 4, 2, 0x6a4a40);
  p.line(1, 13, 4, 14, 0x6a4024);
  p.line(4, 14, 11, 14, 0x6a4024);
  p.line(11, 14, 14, 13, 0x6a4024);
  p.outline(0x1a1010);
});
def('portrait', (p) => {
  p.rect(2, 0, 12, 14, 0xb88a34);
  p.rect(4, 2, 8, 10, 0x2a201c);
  p.ellipse(8, 6, 2, 2.4, 0xd8b898);
  p.rect(5, 9, 6, 3, 0x5a3a5a);
  p.rect(6, 3, 4, 1, 0x3a2418);
  p.outline(0x140e10);
});
def('cat', (p) => {
  p.ellipse(8, 11, 4, 3.5, 0xe8e0d8);
  p.ellipse(8, 6, 3, 2.6, 0xe8e0d8);
  p.poly([[5, 5], [5, 1], [8, 4]], 0xe8e0d8);
  p.poly([[11, 5], [11, 1], [8, 4]], 0xe8e0d8);
  p.line(12, 12, 14, 7, 0x4a3a3a);
  p.px(7, 6, 0x3a9a4a);
  p.px(9, 6, 0x3a9a4a);
  p.rect(6, 10, 2, 3, 0x4a3a3a);
  p.outline(0x140e10);
});
def('whitetree', (p) => crown(p, 0xd8d4e0, 0xe8e2f6, 68));
// Vesper houses: slate roofs, grey stone, amber light behind the glass
def('slate', (p) => {
  p.fill(0x46425a);
  for (let y = 0; y < 16; y += 4) {
    p.rect(0, y, 16, 1, 0x2c2a3c);
    for (let x = (y / 4) % 2 ? 3 : 0; x < 16; x += 6) p.rect(x, y + 1, 1, 3, 0x34324a);
    p.rect((y * 3) % 13, y + 1, 2, 1, 0x605c78);
  }
});
const vesperWall = (p: PixelCanvas) => {
  brickFace(p, 0x8a8494, 0x5c5868);
  p.rect(0, 0, 16, 2, 0x34303f);
  p.rect(0, 15, 16, 1, 0x3a3644);
};
def('vesperFace', vesperWall);
def('vesperWindow', (p) => {
  vesperWall(p);
  p.ellipse(8, 6, 3.5, 3.5, 0x2a2430);
  p.rect(4, 6, 8, 7, 0x2a2430);
  p.ellipse(8, 6, 2.5, 2.5, 0xe8a848);
  p.rect(5, 6, 6, 6, 0xd08a34);
  p.rect(7, 3, 1, 9, 0x2a2430);
  p.rect(5, 8, 6, 1, 0x2a2430);
});
// chapter 10: the Wyrm's hollow, the Dreaming, and the open well above them
def('hollow', (p) => {
  speckle(p, 0x3e2e4e, 101, [
    [0x34263f, 26],
    [0x4a385c, 16],
  ]);
  p.line(3, 12, 8, 10, 0x2c2038);
  p.line(8, 10, 12, 12, 0x2c2038);
});
def('hollowTop', (p) => {
  p.fill(0x140c1e);
  p.rect(0, 0, 16, 1, 0x32204a);
});
def('hollowFace', (p) => {
  // bone showing through black rock
  p.fill(0x2a1c3a);
  for (const [x, w] of [[1, 4], [7, 3], [12, 3]]) {
    p.rect(x, 1, w, 13, 0x9a8e9a);
    p.rect(x, 1, 1, 13, 0xc8bcc0);
    p.rect(x + w - 1, 1, 1, 13, 0x6a5e72);
  }
  p.rect(0, 5, 16, 1, 0x2a1c3a);
  p.rect(0, 14, 16, 2, 0x140c1e);
});
def('rib', (p) => {
  p.poly([[4, 16], [3, 9], [6, 3], [12, 0], [10, 5], [9, 10], [11, 16]], (x) => (x < 7 ? 0xe8dcd4 : 0xb0a2a8));
  p.outline(0x1a1024);
});
def('wyrmscales', (p) => {
  p.fill(0x1c0e30);
  for (let y = 0; y < 4; y++)
    for (let x = -1; x < 3; x++) {
      const cx = x * 8 + (y % 2 ? 4 : 0) + 4;
      p.ellipse(cx, y * 4 + 1, 4, 3.5, 0x3a2260);
      p.ellipse(cx, y * 4, 3.2, 2.6, 0x28164a);
      p.px(cx - 1, y * 4 + 3, 0x6a48a8);
    }
});
def(
  'heartstone',
  (p, f) => {
    const r = f % 2 ? 5.5 : 6.5;
    p.ellipse(8, 9, r, r - 0.5, 0x6a28a8);
    p.ellipse(8, 9, r * 0.65, r * 0.6, 0xb060f0);
    p.ellipse(7, 8, r * 0.3, r * 0.25, 0xf0d0ff);
    p.line(8, 3, 6, 0, 0x4a1c78, 2);
    p.line(11, 14, 14, 15, 0x4a1c78);
    p.outline(0x1a0a2c);
  },
  2,
);
def('dreamFloor', (p) => {
  speckle(p, 0x9c90c8, 102, [
    [0xa89cd4, 22],
    [0x9084bc, 16],
  ]);
  p.px(4, 5, 0xe8e0ff);
  p.px(12, 11, 0xe8e0ff);
});
def('starfloor', (p) => {
  speckle(p, 0x2c2c64, 103, [
    [0x34347a, 18],
    [0x24244e, 14],
  ]);
  for (const [x, y] of [[3, 4], [11, 2], [8, 10], [14, 13]]) p.px(x, y, 0xfff0c0);
  p.px(7, 10, 0xa0a0e0);
  p.px(9, 10, 0xa0a0e0);
});
def('dreamTop', (p) => {
  p.fill(0x4a4080);
  p.rect(0, 0, 16, 1, 0x8478c0);
});
def('dreamFace', (p) => {
  for (let y = 0; y < 16; y++) p.rect(0, y, 16, 1, mix(0x7a6cb8, 0xe0a8c0, y / 15));
  p.ellipse(4, 11, 4, 2, 0xf0d0dc);
  p.ellipse(12, 7, 3.5, 1.5, 0xc8b0e0);
});
def('dreamdoor', (p) => {
  p.rect(2, 2, 12, 14, 0xf4e8d0);
  p.ellipse(8, 3, 6, 3, 0xf4e8d0);
  p.rect(4, 4, 8, 12, 0xd88aa8);
  p.ellipse(8, 5, 4, 2.5, 0xd88aa8);
  p.rect(4, 4, 1, 12, 0xf0b0c4);
  p.px(10, 10, 0xfff0a0);
  p.outline(0x4a3a6a);
});
// skin across a gap in the Wyrm's lungs: violet ones part when it breathes out, green ones when it breathes in
for (const [name, c] of [['membraneOut', 0xa050c8], ['membraneIn', 0x30a898]] as const)
  def(name, (p) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) p.px(x, y, mix(c, 0x140c1e, 0.25 + 0.35 * Math.abs(Math.sin((x + Math.sin(y / 2.5) * 2) / 2.4))));
    p.line(8, 0, 7, 15, lighten(c, 0.45));
    p.line(8, 5, 14, 2, lighten(c, 0.25));
    p.line(7, 9, 1, 12, lighten(c, 0.25));
  });
def('gill', (p) => {
  p.ellipse(8, 9, 6.5, 6.5, shade3(0x9a5a78, 0.25, 0.35));
  for (const y of [5, 8, 11]) {
    p.line(4, y, 8, y + 1, 0x4a1c34);
    p.line(8, y + 1, 12, y, 0x4a1c34);
    p.line(4, y - 1, 12, y - 1, 0xe0a0b8);
  }
  p.outline(0x1a0a2c);
});
def('wellOpen', (p) => {
  // no roof or bucket any more: a ladder going down into a violet light
  p.ellipse(8, 9, 7.5, 6.5, shade3(0x9a9aa8, 0.2, 0.35));
  p.ellipse(8, 8.5, 5.5, 4.5, 0x1a0c2c);
  p.ellipse(8, 10, 3.5, 2.5, 0x7a38c0);
  p.rect(5, 1, 1, 11, 0xc89858);
  p.rect(10, 1, 1, 11, 0xc89858);
  for (const y of [2, 5, 8]) p.rect(5, y, 6, 1, 0xe0b878);
  p.outline(0x1a1a24);
});
// Hollow Mine props
def('rails', (p) => {
  p.rect(4, 0, 1, 16, 0x8a8a98);
  p.rect(11, 0, 1, 16, 0x8a8a98);
  for (let y = 1; y < 16; y += 4) p.rect(2, y, 12, 2, 0x5a3a24);
  p.rect(4, 0, 1, 16, 0x9a9aa8);
  p.rect(11, 0, 1, 16, 0x9a9aa8);
});
def('railsH', (p) => {
  for (let x = 1; x < 16; x += 4) p.rect(x, 2, 2, 12, 0x5a3a24);
  p.rect(0, 4, 16, 1, 0x9a9aa8);
  p.rect(0, 11, 16, 1, 0x9a9aa8);
});
def('ore', (p) => {
  p.ellipse(8, 9, 7, 6, shade3(0x5a4e48, 0.2, 0.35));
  const r = rng(81);
  for (let i = 0; i < 5; i++) {
    const x = 3 + Math.floor(r() * 10);
    const y = 5 + Math.floor(r() * 8);
    p.rect(x, y, 2, 2, 0x8ad8f0);
    p.px(x, y, 0xe0f8ff);
  }
  p.outline(0x1a1410);
});
def('cart', (p) => {
  p.rect(2, 5, 12, 7, 0x6a5a50);
  p.rect(2, 5, 12, 2, 0x8a7a6a);
  p.rect(3, 3, 10, 3, 0x3a3a44);
  p.ellipse(5, 13, 2, 2, 0x2a2a30);
  p.ellipse(11, 13, 2, 2, 0x2a2a30);
  p.outline(0x140e10);
});
def('lever', (p) => {
  p.rect(4, 11, 8, 4, 0x5a5a66);
  p.line(8, 12, 4, 3, 0x8a6a3a);
  p.ellipse(4, 3, 1.8, 1.8, 0xc83a2a);
  p.outline(0x140e10);
});
def('leverDown', (p) => {
  p.rect(4, 11, 8, 4, 0x5a5a66);
  p.line(8, 12, 12, 3, 0x8a6a3a);
  p.ellipse(12, 3, 1.8, 1.8, 0x3ac84a);
  p.outline(0x140e10);
});
def('portcullis', (p) => {
  for (let x = 1; x < 16; x += 3) p.rect(x, 0, 2, 16, 0x5a5a66);
  p.rect(0, 3, 16, 2, 0x4a4a54);
  p.rect(0, 11, 16, 2, 0x4a4a54);
  for (let x = 1; x < 16; x += 3) p.rect(x, 0, 1, 16, 0x7a7a88);
  p.outline(0x140e10);
});
def('campfire', (p, f) => {
  p.line(3, 14, 13, 11, 0x5a3a1e);
  p.line(3, 11, 13, 14, 0x6a4422);
  p.ellipse(8, 14, 5, 1.5, 0x3a3a3a);
  const h = f % 2 ? 6 : 7;
  p.ellipse(8, 12 - h / 2, 3.5, h / 2 + 0.5, 0xff7a20);
  p.ellipse(8, 12 - h / 2 + 1, 2, h / 3, 0xffd050);
  p.px(8, 12 - h, 0xffd050);
}, 2);
// the Dawnshard at the end of the story: no bigger than a lamp, on a hook
def('hooklamp', (p, f) => {
  p.rect(3, 1, 2, 14, 0x6a4424);
  p.rect(3, 1, 1, 14, 0x8a5a34);
  p.rect(4, 1, 8, 2, 0x6a4424);
  p.rect(4, 1, 8, 1, 0x8a5a34);
  p.rect(11, 3, 1, 2, 0x4a4a54);
  p.poly(
    [
      [11.5, 4],
      [15, 8],
      [11.5, 13],
      [8, 8],
    ],
    (x, y) => (x + y < 18 ? 0xfffbe0 : x < 12 ? 0xffd860 : 0xff9ac0),
  );
  p.outline(0x4a2a14);
  p.px(f % 2 ? 10 : 11, 7, 0xffffff);
  p.px(f % 2 ? 14 : 8, f % 2 ? 4 : 12, 0xfff4b0);
}, 2);
def('blackglass', (p) => {
  p.poly(
    [
      [1, 16],
      [3, 2],
      [7, 6],
      [10, 0],
      [15, 16],
    ],
    (x, y) => (x + y < 16 ? 0x3a2a4a : 0x1a1024),
  );
  p.line(10, 0, 9, 10, 0x8a6ac8);
  p.line(3, 2, 4, 9, 0x6a4aa8);
  p.outline(0x0a0610);
});

// world-map landmarks
def('town', (p) => {
  const house = (x: number, y: number, roof: RGB) => {
    p.rect(x, y + 3, 6, 4, 0xe8d8b0);
    p.rect(x + 2, y + 5, 2, 2, 0x5a3a1e);
    p.poly(
      [
        [x - 1, y + 3.5],
        [x + 3, y - 0.5],
        [x + 7, y + 3.5],
      ],
      roof,
    );
  };
  house(1, 2, 0xc84a32);
  house(9, 1, 0x3a5aa8);
  house(5, 8, 0xc84a32);
  p.outline(0x2a1a10);
});
def('hamlet', (p) => {
  p.rect(3, 8, 10, 6, 0x8a7a6a);
  p.rect(7, 10, 2, 4, 0x2a1a10);
  p.poly(
    [
      [2, 8.5],
      [8, 2],
      [14, 8.5],
    ],
    0x5a4a3a,
  );
  p.rect(11, 2, 2, 4, 0x4a3a3a);
  p.outline(0x1a1010);
});
def('castle', (p) => {
  p.rect(2, 6, 12, 9, 0x4a3a5a);
  p.rect(1, 3, 4, 12, 0x5a4a6a);
  p.rect(11, 3, 4, 12, 0x5a4a6a);
  for (const x of [1, 3, 11, 13]) p.rect(x, 2, 1, 1, 0x5a4a6a);
  p.rect(6, 10, 4, 5, 0x0a0610);
  p.rect(7, 4, 2, 2, 0xd04060);
  p.outline(0x0e0a14);
});
def('towerIcon', (p) => {
  p.rect(5, 3, 6, 12, 0xd8d0b0);
  p.rect(5, 3, 2, 12, 0xf0e8c8);
  p.rect(4, 1, 8, 2, 0xb8b090);
  p.rect(7, 6, 2, 2, 0x2a2a3a);
  p.rect(7, 11, 2, 4, 0x2a2a3a);
  p.outline(0x3a3428);
});
def('lighthouseIcon', (p) => {
  // a striped lighthouse on a dark rock, its lamp cold (chapter 5)
  p.ellipse(8, 14, 7, 2.5, 0x4a4a52);
  p.rect(6, 4, 4, 10, 0xe8e4d8);
  for (const y of [6, 10]) p.rect(6, y, 4, 2, 0xb83a3a);
  p.rect(5, 3, 6, 1, 0x3a3a48);
  p.rect(6, 1, 4, 2, 0x5a6a7a);
  p.rect(7, 0, 2, 1, 0x3a3a48);
  p.outline(0x1a1a22);
});
def('woodIcon', (p) => {
  // Thornveil Wood: tall dark pines round a black gap with a lamp beside it (chapter 5)
  const pine = (x: number, top: number, foot: number, w: number, c: RGB) => {
    p.poly([[x - w, foot], [x, top], [x + w, foot]], c);
    p.line(x, top + 1, x - w + 1, foot - 1, 0x86c4a8);
  };
  pine(8, 0, 11, 5, 0x2c6656);
  pine(3, 3, 15, 4, 0x3a7c6a);
  pine(13, 3, 15, 4, 0x3a7c6a);
  p.ellipse(8, 13, 2.5, 4, 0x06080c);
  p.rect(6, 13, 5, 3, 0x06080c);
  p.rect(10, 10, 2, 2, 0xffe080);
  p.rect(10, 12, 2, 1, 0xffa030);
  p.outline(0x0a1814);
});
def('caveIcon', (p) => {
  p.poly(
    [
      [0, 16],
      [8, 2],
      [16, 16],
    ],
    (x) => (x < 8 ? 0x9a8a78 : 0x6e5e50),
  );
  p.ellipse(8, 13, 3.5, 3.5, 0x0a0606);
  p.rect(4.5, 13, 7, 3, 0x0a0606);
  p.outline(0x2a2018);
});
def('shrine', (p) => {
  p.rect(3, 6, 10, 9, 0xe8e8f0);
  p.poly(
    [
      [1, 6.5],
      [8, 1],
      [15, 6.5],
    ],
    0x5a8ad8,
  );
  p.rect(7, 10, 2, 5, 0x3a3a5a);
  p.outline(0x1a1a2a);
});

// ---------------------------------------------------------------- chapter 7: the Kiln Isle, Slagdeep, the Dawnforge, the Mirror Caverns
const kilnGround = (p: PixelCanvas, seed: number) =>
  speckle(p, 0xb89a7c, seed, [
    [0xa4866a, 26],
    [0xcab090, 16],
    [0x7ac8b8, 2],
  ]);
def('kiln', (p) => kilnGround(p, 61));
def('kiln2', (p) => {
  kilnGround(p, 62);
  // a scatter of broken glass
  for (const [x, y, c] of [[4, 5, 0x9ae8dc], [11, 4, 0xe0b0f0], [8, 11, 0x9ae8dc], [13, 12, 0xf0d890]]) {
    p.px(x, y, c);
    p.px(x + 1, y + 1, lighten(c, 0.5));
    p.px(x, y + 1, darken(c, 0.35));
  }
});
const glassCrown = (p: PixelCanvas, cx: number, cy: number, r: number, c: RGB) => {
  p.poly([[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]], (x, y) => (x < cx ? (y < cy ? lighten(c, 0.45) : c) : y < cy ? lighten(c, 0.12) : darken(c, 0.25)));
  p.px(Math.round(cx - r / 2), Math.round(cy - r / 2), 0xffffff);
};
def('glasswood', (p) => {
  kilnGround(p, 63);
  p.rect(4, 8, 1, 4, 0x6a5a5a);
  p.rect(12, 7, 1, 4, 0x6a5a5a);
  p.rect(8, 13, 1, 3, 0x6a5a5a);
  glassCrown(p, 4, 5, 4, 0x5ac0a8);
  glassCrown(p, 12, 4, 4, 0x5a9ac8);
  glassCrown(p, 8, 10, 4.5, 0x7a8ad0);
});
def('glasspeak', (p) => {
  kilnGround(p, 64);
  p.poly([[0, 16], [7, 1], [15, 16]], (x) => (x < 7 ? 0x9ab8c8 : 0x4a6a80));
  p.poly([[4.5, 6], [7, 1], [9.5, 6]], 0xe8f8ff);
  p.line(7, 1, 5, 15, 0xd0ecf4);
  p.line(7, 1, 11, 15, 0x7a9ab0);
  p.line(0, 15, 7, 1, 0x2a3a4a);
  p.line(7, 1, 15, 15, 0x2a3a4a);
});
def('glasstree', (p) => {
  p.ellipse(8, 14.5, 5, 1.6, 0x7a6450);
  p.rect(7, 9, 2, 6, 0x6a5a5a);
  glassCrown(p, 8, 6, 6, 0x4ab8a0);
  glassCrown(p, 4, 9, 2.5, 0x6ad0b8);
  glassCrown(p, 12, 9, 2.5, 0x3a9a90);
  p.outline(0x1a2a30);
});
def('glasspine', (p) => {
  p.ellipse(8, 14.5, 4, 1.4, 0x7a6450);
  p.rect(7, 12, 2, 3, 0x6a5a5a);
  for (let k = 0; k < 3; k++)
    p.poly([[8, 1 + k * 3.5], [3.5 - k, 6.5 + k * 3], [12.5 + k, 6.5 + k * 3]], (x) => (x < 8 ? lighten(0x7a8ae0, 0.3 - k * 0.1) : darken(0x7a8ae0, 0.2)));
  p.px(6, 4, 0xffffff);
  p.outline(0x1a1a38);
});
def('slag', (p) => {
  speckle(p, 0x5a4840, 65, [
    [0x4a3a34, 28],
    [0x6a564a, 18],
  ]);
  p.line(2, 11, 6, 9, 0x3a2a26);
  p.line(10, 4, 13, 6, 0x3a2a26);
});
const seamTop = (p: PixelCanvas, base: RGB, seed: number, seam: RGB) => {
  speckle(p, base, seed, [
    [lighten(base, 0.1), 26],
    [darken(base, 0.25), 18],
  ]);
  p.line(3, 2, 6, 6, darken(seam, 0.35));
  p.line(12, 9, 10, 13, darken(seam, 0.35));
};
def('slagTop', (p) => seamTop(p, 0x2a1c1a, 66, 0xe05a20));
def('slagFace', (p) => {
  speckle(p, 0x5a3a30, 67, [
    [0x4a2e26, 30],
    [0x6e4a3a, 16],
  ]);
  p.rect(0, 0, 16, 2, 0x2a1c1a);
  p.line(4, 3, 6, 8, 0xf08030);
  p.line(6, 8, 4, 14, 0xe05a20);
  p.line(12, 5, 11, 12, 0xe05a20);
  p.px(6, 8, 0xffe080);
  p.rect(0, 15, 16, 1, 0x1e1210);
});
def('forgeFloor', (p) => {
  stoneFloor(p, 0x8a7668, 68);
  p.px(3, 3, 0xc89a50);
  p.px(11, 11, 0xc89a50);
});
def('forgeTop', (p) => {
  p.fill(0x3a2c2c);
  p.rect(0, 0, 16, 1, 0x6a5040);
  const r = rng(69);
  for (let i = 0; i < 14; i++) p.px(Math.floor(r() * 16), Math.floor(r() * 16), 0x4a3a36);
});
def('forgeFace', (p) => {
  brickFace(p, 0x9a6a4a, 0x4a2e26);
  p.rect(0, 0, 16, 2, 0xc89a50);
  p.rect(0, 15, 16, 1, 0x241614);
});
def('glassFloor', (p) => {
  stoneFloor(p, 0x6a84a0, 70);
  p.line(2, 5, 5, 2, 0xa8c4dc);
  p.line(9, 13, 12, 10, 0xa8c4dc);
});
def('mirrorTop', (p) => {
  speckle(p, 0x2a3650, 71, [
    [0x34425e, 24],
    [0x202a40, 18],
  ]);
});
def('mirrorFace', (p) => {
  p.fill(0x5a7898);
  p.rect(0, 0, 16, 2, 0x2a3650);
  for (const [x, c] of [[0, 0x7a9cc0], [5, 0x9abcd8], [10, 0x6a8cb0]]) {
    p.poly([[x, 2], [x + 5, 2], [x + 4, 15], [x + 1, 15]], c);
    p.line(x + 1, 11, x + 3, 5, lighten(c, 0.6));
  }
  p.rect(0, 15, 16, 1, 0x1c2438);
});
def('lamplit', (p) => {
  speckle(p, 0xf6dc80, 72, [
    [0xffeca8, 26],
    [0xe8c468, 16],
  ]);
});
def('anvil', (p) => {
  p.rect(5, 11, 6, 4, 0x6a4a30);
  p.rect(6, 8, 4, 3, 0x4a4e5c);
  p.poly([[1, 4], [15, 4], [13, 8], [5, 8]], 0x7a8090);
  p.rect(2, 4, 12, 1, 0xb8c0d0);
  p.outline(0x16141e);
});
def('furnace', (p, f) => {
  p.rect(0, 0, 16, 16, 0x7a5848);
  p.rect(0, 0, 16, 2, 0xa07a5a);
  p.rect(0, 14, 16, 2, 0x4a3028);
  for (let y = 4; y < 14; y += 4) p.rect(0, y, 16, 1, 0x5a3e32);
  p.ellipse(8, 9, 5, 4.5, 0x1e1210);
  p.ellipse(8, 10, 4, 3, f === 1 ? 0xf07a28 : 0xe06020);
  p.ellipse(8, 11, 2.5, 1.8, f === 2 ? 0xfff0a0 : 0xffd060);
}, 3);
def('furnaceCold', (p) => {
  p.rect(0, 0, 16, 16, 0x6a5650);
  p.rect(0, 0, 16, 2, 0x8a7468);
  p.rect(0, 14, 16, 2, 0x40302c);
  for (let y = 4; y < 14; y += 4) p.rect(0, y, 16, 1, 0x4a3a36);
  p.ellipse(8, 9, 5, 4.5, 0x14100f);
  p.ellipse(8, 12, 3, 1, 0x4a4648);
});
def('mirror', (p) => {
  p.rect(5, 13, 6, 2, 0x8a7040);
  p.ellipse(8, 7, 5.5, 6.5, 0xb8944a);
  p.ellipse(8, 7, 4, 5, 0x8ab0cc);
  p.line(6, 9, 9, 3, 0xe8f6ff);
  p.line(8, 10, 11, 5, 0xb8d8ea);
  p.outline(0x1e1a28);
});
def('mirrorLit', (p) => {
  p.rect(5, 13, 6, 2, 0x8a7040);
  p.ellipse(8, 7, 5.5, 6.5, 0xe8c060);
  p.ellipse(8, 7, 4, 5, 0xfff4c0);
  p.ellipse(8, 7, 2, 2.5, 0xffffff);
  p.outline(0x3a2a10);
});
const bellows = (p: PixelCanvas, lit: boolean) => {
  p.rect(2, 12, 12, 3, 0x5a3a24);
  p.poly([[2, 11], [12, 4], [14, 11]], 0x9a5a3a);
  for (let i = 0; i < 3; i++) p.line(4 + i * 3, 11, 9 + i * 2, 6 + i, 0x6a3a24);
  p.rect(0, 9, 3, 2, 0x8a8a98);
  p.line(12, 4, 15, 1, 0xc89a50);
  if (lit) {
    p.ellipse(3, 7, 2, 2.5, 0xf08030);
    p.px(3, 7, 0xffe080);
  }
  p.outline(0x1a100c);
};
def('bellows', (p) => bellows(p, false));
def('bellowsLit', (p) => bellows(p, true));
def('forgeIcon', (p) => {
  p.poly([[0, 16], [8, 1], [16, 16]], (x) => (x < 8 ? 0x9a8078 : 0x5e4a4a));
  p.poly([[5.5, 5.5], [8, 1], [10.5, 5.5]], 0xffa040);
  p.px(8, 0, 0xffe080);
  p.ellipse(8, 13, 3, 3, 0x2a1210);
  p.rect(5.5, 13, 5, 3, 0x2a1210);
  p.rect(7, 13, 2, 3, 0xf08030);
  p.outline(0x20140f);
});
def('craterIcon', (p) => {
  p.ellipse(8, 9, 7, 5, 0x8a705a);
  p.ellipse(8, 9.5, 5.5, 3.6, 0x4a3a34);
  p.ellipse(8, 9, 2, 2, 0xffe890);
  p.px(8, 9, 0xffffff);
  p.line(8, 2, 8, 5, 0xfff0b0);
  p.outline(0x20180f);
});
def('quietIcon', (p) => {
  p.rect(3, 7, 10, 8, 0xb8b8c8);
  p.poly([[1, 7.5], [8, 1], [15, 7.5]], 0x4a4a62);
  p.rect(7, 10, 2, 5, 0x1e1e2c);
  p.rect(4, 9, 2, 2, 0x2a2a3c);
  p.rect(10, 9, 2, 2, 0x2a2a3c);
  p.outline(0x14141e);
});
def('coveIcon', (p) => {
  p.ellipse(8, 13, 7, 2.5, 0x3a5ab0);
  p.poly([[2, 10], [14, 10], [12, 14], [4, 14]], 0x4a3226);
  p.rect(7, 1, 1, 9, 0x7a5a3a);
  p.poly([[8, 2], [13, 8], [8, 8]], 0x24242e);
  p.poly([[7, 3], [3, 8], [7, 8]], 0x34343e);
  p.outline(0x101018);
});
def('mirrorIcon', (p) => {
  p.poly([[0, 16], [8, 2], [16, 16]], (x) => (x < 8 ? 0x9ac0d8 : 0x5a7a9a));
  p.line(3, 11, 7, 4, 0xe8f8ff);
  p.ellipse(8, 13, 3.5, 3.5, 0x14203a);
  p.rect(4.5, 13, 7, 3, 0x14203a);
  p.px(8, 12, 0xd8f0ff);
  p.outline(0x182030);
});

// ---------------------------------------------------------------- chapter 9: Lastlight camp and Duskhold

/** Camp canvas: patched cloth pulled over ropes. */
const canvasRoof = (p: PixelCanvas, c: RGB, seed: number) => {
  for (let x = 0; x < 16; x++) p.rect(x, 0, 1, 16, x % 8 < 4 ? c : darken(c, 0.14));
  const r = rng(seed);
  for (let i = 0; i < 10; i++) p.px(Math.floor(r() * 16), Math.floor(r() * 16), darken(c, 0.25));
  p.rect(0, 15, 16, 1, darken(c, 0.45));
};
def('canvasTop', (p) => canvasRoof(p, 0xb09a70, 90));
def('canvasTopB', (p) => canvasRoof(p, 0x5a6a9a, 91));
def('canvasFace', (p) => {
  for (let x = 0; x < 16; x++) p.rect(x, 0, 1, 16, x % 8 < 4 ? 0xd0bc90 : 0xb8a478);
  p.rect(0, 0, 16, 2, 0x7a6644);
  for (let x = 1; x < 16; x += 4) p.rect(x, 2, 2, 2, 0x8a7450);
  p.rect(0, 15, 16, 1, 0x5a4a34);
});
def('canvasLit', (p) => {
  for (let x = 0; x < 16; x++) p.rect(x, 0, 1, 16, x % 8 < 4 ? 0xe8c884 : 0xd8b470);
  p.rect(0, 0, 16, 2, 0x7a6644);
  p.ellipse(8, 9, 5, 5, 0xf8e0a0);
  p.rect(6, 8, 4, 6, 0xc89850);
  p.ellipse(8, 7, 2, 2, 0xc89850);
  p.rect(0, 15, 16, 1, 0x5a4a34);
});
def('tentflap', (p) => {
  p.poly([[8, 1], [14, 16], [2, 16]], 0x241a14);
  p.poly([[8, 1], [3, 16], [0, 16]], 0xe0cc9c);
  p.poly([[8, 1], [16, 16], [12, 16]], 0xa8946a);
  p.px(8, 1, 0x5a4a34);
});
def('duskFloor', (p) => {
  stoneFloor(p, 0x443c58, 92);
  p.px(4, 4, 0x6a5c88);
  p.px(12, 12, 0x6a5c88);
});
def('duskTop', (p) => {
  speckle(p, 0x120c1c, 93, [
    [0x1c1430, 26],
    [0x0c0814, 20],
  ]);
});
def('duskFace', (p) => {
  p.fill(0x2c2240);
  for (const [x, c] of [[0, 0x382c52], [6, 0x443466], [11, 0x30264a]]) {
    p.poly([[x, 1], [x + 5, 1], [x + 4, 15], [x + 1, 15]], c);
    p.line(x + 1, 12, x + 3, 4, lighten(c, 0.35));
  }
  p.rect(0, 0, 16, 1, 0x5a4880);
  p.rect(0, 15, 16, 1, 0x0c0814);
});
const bigLamp = (p: PixelCanvas, lit: boolean, f = 0) => {
  p.rect(3, 13, 10, 3, 0x5a4a34);
  p.rect(6, 10, 4, 3, 0x7a6440);
  p.rect(2, 2, 12, 9, 0x4a3c2c);
  p.rect(3, 3, 10, 7, lit ? 0xffd880 : 0x1a1426);
  if (lit) {
    p.ellipse(8, 7, 3, 3, 0xfff4c8);
    p.ellipse(8, 6.5 - (f % 2) * 0.5, 1.4, 2.4, 0xffffff);
  } else p.line(4, 9, 7, 4, 0x3a3050);
  p.rect(7, 3, 1, 7, 0x4a3c2c);
  p.poly([[2, 2], [8, 0], [14, 2]], 0x8a7448);
  p.outline(0x0e0a14);
};
def('biglamp', (p) => bigLamp(p, false));
def('biglampLit', (p, f) => bigLamp(p, true, f), 2);
def('gloom', (p, f) => {
  // the dark standing up in the way: it breathes, and it has eyes
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if ((x * 7 + y * 13 + f * 5) % 11 > 1) p.px(x, y, (x + y + f) % 5 ? 0x08050e : 0x160e24);
  const [a, b] = f === 1 ? [5, 10] : f === 2 ? [4, 9] : [5, 9];
  if (f !== 2) {
    p.rect(3, a, 2, 1, 0xd8b8ff);
    p.rect(7, a, 2, 1, 0xd8b8ff);
  }
  p.rect(10, b, 2, 1, 0x9070c0);
  p.rect(13, b, 1, 1, 0x9070c0);
}, 3);
def('throne', (p) => {
  p.poly([[2, 16], [2, 3], [5, 0], [8, 3], [11, 0], [14, 3], [14, 16]], (x) => (x < 8 ? 0x5a4a80 : 0x3a2e5a));
  p.rect(5, 4, 6, 7, 0x8a1c3c);
  p.rect(4, 11, 8, 2, 0xa82c4c);
  p.rect(2, 9, 2, 5, 0x7a68a8);
  p.rect(12, 9, 2, 5, 0x4a3c70);
  p.ellipse(8, 2.5, 1.5, 1, 0xc8a0ff);
  p.outline(0x0c0814);
});
def('tallmirror', (p) => {
  p.rect(2, 0, 12, 16, 0xa8acc0);
  p.rect(3, 1, 10, 14, 0x5a6078);
  p.rect(4, 2, 8, 12, 0x9ac0d8);
  p.line(5, 11, 10, 3, 0xe8f8ff);
  p.line(6, 13, 11, 6, 0xc8e4f4);
  p.ellipse(8, 0.5, 2, 1, 0xd8dcec);
  p.outline(0x141624);
});
def('banner', (p) => {
  p.rect(7, 0, 2, 16, 0x5a4230);
  p.poly([[2, 2], [14, 2], [14, 11], [11, 9], [8, 12], [5, 9], [2, 11]], (x) => (x < 8 ? 0x3a6ac0 : 0x2c5098));
  p.ellipse(8, 6, 2.5, 2.5, 0xffd860);
  p.px(8, 6, 0xfff8d0);
  p.rect(1, 1, 14, 1, 0x7a5a3a);
  p.outline(0x140e14);
});
def('armsrack', (p) => {
  p.rect(1, 5, 14, 2, 0x7a5a38);
  p.rect(1, 12, 14, 2, 0x6a4c2e);
  p.rect(2, 4, 1, 12, 0x5a4028);
  p.rect(13, 4, 1, 12, 0x5a4028);
  p.line(5, 14, 5, 1, 0xd0d8e4);
  p.line(8, 14, 8, 0, 0xb8c0d0);
  p.poly([[7, 0], [10, 2], [7, 4]], 0xd0d8e4);
  p.line(11, 14, 11, 2, 0x8a5a30);
  p.rect(10, 1, 3, 3, 0xa0a8b8);
  p.outline(0x140e14);
});
def('chainheap', (p) => {
  p.ellipse(8, 12, 7, 3.5, 0x4a4e5c);
  for (const [x, y] of [[4, 11], [8, 9], [12, 11], [6, 13], [10, 13], [8, 12]]) {
    p.ellipse(x, y, 2.2, 1.6, 0x8a90a4);
    p.px(x, y, 0x20222c);
  }
  p.line(8, 8, 8, 0, 0x7a8094);
  for (let y = 0; y < 8; y += 3) p.rect(7, y, 3, 2, 0xa0a8bc);
  p.outline(0x101018);
});
def('bigclock', (p) => {
  p.rect(2, 1, 12, 15, 0x3a2230);
  p.ellipse(8, 6, 5, 5, 0xc09848);
  p.ellipse(8, 6, 4, 4, 0xf0e8d0);
  p.line(8, 6, 8, 3, 0x8a1c2c);
  p.line(8, 6, 11, 7, 0x140e10);
  p.rect(5, 12, 6, 3, 0x140c14);
  p.px(8, 13, 0xe8c058);
  p.outline(0x100a10);
});

// ---------------------------------------------------------------- build

export interface Tileset {
  canvas: PixelCanvas;
  index: Record<string, number>;
  /** for each animated tile: its slot index and its frame canvases */
  animated: { slot: number; frames: PixelCanvas[] }[];
}

export function buildTileset(): Tileset {
  const index: Record<string, number> = {};
  const animated: Tileset['animated'] = [];
  const canvas = new PixelCanvas(COLS * T, Math.ceil((defs.length + 1) / COLS) * T);
  // slot 0 stays empty (Phaser uses -1 for none, but an empty slot 0 is handy for debugging)
  defs.forEach((d, i) => {
    const slot = i + 1;
    index[d.name] = slot;
    const frames: PixelCanvas[] = [];
    for (let f = 0; f < d.frames; f++) {
      const p = new PixelCanvas(T, T);
      d.draw(p, f);
      frames.push(p);
    }
    canvas.blit(frames[0], (slot % COLS) * T, Math.floor(slot / COLS) * T);
    if (d.frames > 1) animated.push({ slot, frames });
  });
  return { canvas, index, animated };
}

export const TILE_COLS = COLS;
