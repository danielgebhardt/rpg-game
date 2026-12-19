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
