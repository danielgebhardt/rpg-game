/**
 * What stands behind a battle: one picture, painted once for the fight, so nothing back there costs anything to draw.
 * The place gives the shapes, its skin the colours and the things standing about.
 */
import type Phaser from 'phaser';
import { T, TILE_COLS } from '../../art/tiles';
import type { MapDef, Theme } from '../../data/maps';
import { PixelCanvas, darken, lighten, mix, rng, type RGB } from '../../engine/pixel';
import { addTexture } from '../../engine/textures';
import { TILESET } from '../../game/scenes/BootScene';
import { cellAt } from '../../world/legend';
import type { NoonMap } from '../data/maps';
import type { Wash } from './places';
import { drawn } from './tiles';

export interface Ground { bg: NonNullable<NoonMap['bg']>; skin?: NoonMap['skin']; theme?: Theme; /** the colour of the day outside */ wash?: Wash }

/** sky: top and bottom, and what hangs in it. `far`: hills, or a sea out to the horizon. `floor`: the tile that is underfoot */
interface Outdoors { sky: [RGB, RGB]; hang?: 'sun' | 'low' | 'moon' | 'stars'; sea?: [RGB, RGB]; hills?: RGB; clouds?: boolean; floor: string; props: string[]; deck?: boolean }
const OUT: Partial<Record<Ground['bg'], Outdoors>> = {
  desert: { sky: [0x58b0d8, 0xffe8a8], hang: 'sun', hills: 0xd88a4a, floor: 'sand', props: ['rock', 'tree', 'bush'] },
  coast: { sky: [0x78c0ec, 0xe8f4e4], hang: 'sun', hills: 0x6a9a58, floor: 'grass', props: ['tree', 'bush', 'rock', 'tree'], clouds: true },
  night: { sky: [0x101a40, 0x5a5a88], hang: 'stars', sea: [0x2a3a68, 0x3a5a80], floor: 'grass', props: ['bush', 'tree', 'lamp'] },
  beach: { sky: [0x4aa8d8, 0xd8f0f0], hang: 'sun', sea: [0x3a90b0, 0x58b8c0], floor: 'sand', props: ['rock', 'crate', 'barrel'], clouds: true },
  shore: { sky: [0x0c1230, 0x2c3c78], hang: 'stars', sea: [0x141c44, 0x2c4070], floor: 'sand', props: ['rock', 'crate', 'rock'] },
  sea: { sky: [0x4aa8d8, 0xd8f0f0], hang: 'sun', sea: [0x3a90b0, 0x58b8c0], floor: 'wood', props: [], clouds: true, deck: true },
  cloud: { sky: [0x5aa4e8, 0xe4f0fc], hang: 'sun', floor: 'grass', props: ['bush', 'rock', 'tree'], clouds: true },
  west: { sky: [0x90a8dc, 0xffd8a0], hang: 'low', hills: 0x9a8048, floor: 'grass', props: ['bush', 'tree', 'bush', 'rock'] },
};
/** under the ground, where it only looks like outdoors */
const BELOW: Outdoors = { sky: [0x0c0a24, 0x342c68], hang: 'stars', hills: 0x2a2458, floor: 'grass', props: ['tree', 'bush', 'rock', 'tree'] };
/** inside: what stands along the wall, and the light in there */
const IN: Partial<Record<Ground['bg'], { kind: 'cave' | 'tower' | 'interior'; props: string[]; glow: RGB; windows?: RGB; floor?: string; /** cloth hanging all along the back */ curtain?: RGB }>> = {
  cave: { kind: 'cave', props: ['rock', 'crystal', 'rock'], glow: 0x60c8ff },
  tower: { kind: 'tower', props: ['pillar', 'lamp', 'pillar'], glow: 0xffd080, windows: 0xfff0c0 },
  moon: { kind: 'tower', props: ['rock', 'crystal', 'rock'], glow: 0xc0d0ff },
  court: { kind: 'tower', props: ['pillar', 'statue', 'pot', 'pillar'], glow: 0xffe8a0, windows: 0xfff8d8 },
  works: { kind: 'tower', props: ['crate', 'barrel', 'crystal'], glow: 0xffb060, windows: 0xffa060 },
  home: { kind: 'tower', props: ['shelf', 'pot', 'crate', 'table'], glow: 0xffc870, windows: 0x5a50a0 },
  stage: { kind: 'interior', props: ['lamp', 'lamp', 'crate'], glow: 0xffc870, floor: 'carpet', curtain: 0xa02c48 },
};

/** A tile as a picture: this skin's, or the shared one. */
function tile(skin: Ground['skin'], name: string): PixelCanvas | undefined {
  const own = drawn(skin, name);
  if (own) return own;
  const i = TILESET.index[name];
  if (i === undefined) return undefined;
  const p = new PixelCanvas(T, T);
  const [x0, y0] = [(i % TILE_COLS) * T, Math.floor(i / TILE_COLS) * T];
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const c = TILESET.canvas.get(x0 + x, y0 + y);
    if (c !== null) p.px(x, y, c);
  }
  return p;
}
/** The middling colour of a tile. */
function hue(p: PixelCanvas): RGB {
  let [r, g, b, n] = [0, 0, 0, 0];
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const c = p.get(x, y);
    if (c === null) continue;
    r += (c >> 16) & 255; g += (c >> 8) & 255; b += c & 255; n++;
  }
  return n ? (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(b / n) : 0x808080;
}

export function paint(g: Ground, W: number, H: number): PixelCanvas {
  const p = new PixelCanvas(W, H);
  const r = rng(g.bg.length * 31 + (g.skin?.length ?? 0) * 7 + (g.skin?.charCodeAt(0) ?? 0));
  const mid = Math.floor(H * 0.45);
  // colours in bands with a ragged seam, the way everything else is shaded
  const band = (y0: number, y1: number, a: RGB, b: RGB, steps = 9) => {
    for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) {
      const t = ((y - y0) / Math.max(1, y1 - y0)) * steps + ((x + y) % 2) * 0.5;
      p.px(x, y, mix(a, b, Math.min(1, Math.floor(t) / steps)));
    }
  };
  const stand = (name: string, x: number, foot: number, size: number, shade = 0) => {
    const q = tile(g.skin, name);
    if (!q) return;
    for (let y = 0; y < T * size; y++) for (let i = 0; i < T * size; i++) {
      const c = q.get(Math.floor(i / size), Math.floor(y / size));
      if (c !== null) p.px(Math.round(x - (T * size) / 2 + i), Math.round(foot - T * size + y), darken(c, shade));
    }
  };
  const ground = (c: RGB) => {
    band(mid, H, lighten(c, 0.1), darken(c, 0.32));
    for (let i = 0; i < 150; i++) {
      const d = Math.pow(r(), 1.5);
      const w = 2 + Math.floor(d * 8 * r() + r() * 3);
      p.rect(Math.floor(r() * W), mid + 3 + Math.floor(d * (H - mid - 4)), w, d > 0.5 ? 2 : 1, r() < 0.5 ? mix(c, 0x000000, 0.12 + d * 0.2) : mix(c, 0xffffff, 0.2 - d * 0.12));
    }
  };

  const o = g.skin === 'under' && OUT[g.bg] ? BELOW : OUT[g.bg];
  if (o) {
    const horizon = mid - (o.sea ? 34 : 0);
    band(0, horizon, ...o.sky);
    if (o.hang === 'stars') for (let i = 0; i < 60; i++) p.px(Math.floor(r() * W), Math.floor(r() * horizon * 0.9), mix(o.sky[0], 0xffffff, 0.3 + r() * 0.7));
    else if (o.hang) {
      const [x, y, R] = [Math.round(W * 0.7), o.hang === 'low' ? horizon - 26 : Math.round(H * 0.24), o.hang === 'low' ? 17 : 13];
      for (const [k, a] of [[2.2, 0.16], [1.6, 0.26]]) for (let b = -R * k; b <= R * k; b++) for (let a2 = -R * k; a2 <= R * k; a2++) if (a2 * a2 + b * b < R * R * k * k && y + b < horizon) p.px(Math.round(x + a2), Math.round(y + b), 0xfff4c0, Math.round(255 * a));
      p.ellipse(x, y, R, R, o.hang === 'low' ? 0xffb050 : 0xffe880);
      p.ellipse(x, y, R - 2, R - 2, o.hang === 'low' ? 0xffd880 : 0xfffbe4);
    }
    if (o.clouds) for (let i = 0; i < 5; i++) {
      const [x, y] = [i * (W / 4) - 10 + r() * 14, horizon - 24 - r() * 34];
      for (const [dx, dy, rx, ry] of [[0, 0, 22, 5], [8, -4, 12, 6], [-8, -2, 9, 5]]) p.ellipse(x + dx, y + dy, rx, ry, mix(0xffffff, o.sky[1], 0.25));
    }
    if (o.sea) {
      band(horizon, mid, ...o.sea, 5);
      p.rect(0, horizon, W, 1, lighten(o.sea[1], 0.5));
      for (let i = 0; i < 26; i++) p.rect(Math.floor(r() * W), horizon + 3 + Math.floor(r() * 28), 4 + Math.floor(r() * 10), 1, lighten(o.sea[1], 0.35));
    }
    if (o.deck) {
      // the other ships
      for (const k of [0.08, 0.3, 0.52, 0.93]) {
        const x = Math.round(W * k);
        p.rect(x, mid - 66, 2, 34, 0x4a3430);
        p.rect(x - 9, mid - 60, 20, 18, 0xe4d8bc);
        p.rect(x - 9, mid - 46, 20, 4, 0xc4b494);
        p.poly([[x - 13, mid - 34], [x + 14, mid - 34], [x + 9, mid - 27], [x - 9, mid - 27]], 0x5a3e34);
      }
      const c = 0xa8784a;
      band(mid, H, c, darken(c, 0.35));
      for (let i = -14; i <= 14; i++) p.line(W / 2 + i * 13, mid, W / 2 + i * 44, H, darken(c, 0.45));
      p.rect(0, mid - 9, W, 3, 0x7a5434); p.rect(0, mid - 9, W, 1, 0xb88850); p.rect(0, mid - 1, W, 3, 0x5a3a24);
      for (let x = 6; x < W; x += 24) p.rect(x, mid - 7, 3, 8, 0x6a4830);
    } else {
      const floor = tile(g.skin, o.floor) ?? tile(g.skin, 'grass')!;
      const c = hue(floor);
      if (o.hills || !o.sea) for (const [k, up, f, a] of [[0.45, 24, 0.021, 9], [0.22, 11, 0.034, 6]]) {
        const col = mix(o.hills ?? lighten(c, 0.2), o.sky[1], k);
        for (let x = 0; x < W; x++) {
          const y = Math.round(mid - up - Math.sin(x * f + up) * a);
          p.rect(x, y, 1, mid - y + 1, col);
          p.px(x, y, lighten(col, 0.25));
        }
      }
      ground(c);
      // whatever grows here, along the back and out at the sides
      const n = Math.max(1, o.props.length);
      if (n && !o.sea) for (let x = -4; x < W + 8; x += 13 + Math.floor(r() * 12)) stand(o.props[Math.floor(r() * n)], x, mid + 3 + Math.floor(r() * 3), 1, 0.12);
      o.props.forEach((name, i) => stand(name, i % 2 ? W - 8 - r() * 22 : 8 + r() * 26, mid + 16 + i * 5, 2));
    }
  } else {
    const n = IN[g.bg]!;
    // the legend knows which tiles a wall of this kind is made of
    const bit = { kind: n.kind, theme: g.theme, rows: ['#', '#', '.'] } as unknown as MapDef;
    const [topName, faceName] = [0, 1].map((y) => cellAt(bit, 0, y, new Set()).base);
    const face = tile(g.skin, faceName) ?? tile(g.skin, 'towerFace')!;
    const above = tile(g.skin, topName) ?? face;
    const floor = tile(g.skin, n.floor ?? 'stone') ?? tile(undefined, 'stone')!;
    if (g.bg === 'moon') {
      band(0, mid, 0x060818, 0x20264e);
      for (let i = 0; i < 80; i++) p.px(Math.floor(r() * W), Math.floor(r() * mid), mix(0x20264e, 0xffffff, 0.3 + r() * 0.7));
      const R = 26;
      p.ellipse(W * 0.72, mid * 0.52, R, R, (x, y) => (x * 0.7 + y < -0.35 ? 0xd4ecff : x * 0.7 + y < 0.35 ? 0x78b8ec : 0x3c70b8));
    } else {
      // the wall, going up into the dark
      for (let y = 0; y < mid; y++) for (let x = 0; x < W; x++) {
        const row = Math.floor((mid - 1 - y) / 32);
        const c = (row > 3 ? above : face).get((x >> 1) % T, T - 1 - (((mid - 1 - y) >> 1) % T)) ?? 0x101018;
        const dark = Math.min(0.82, 0.18 + (Math.floor(((mid - y) / mid) * 8) / 8) * 0.7);
        p.px(x, y, darken(c, dark));
      }
      if (n.curtain) {
        const c = n.curtain;
        // folds, wider at the foot, and a scalloped edge along the top
        for (let x = 0; x < W; x++) for (let y = Math.round(mid - 104); y < mid; y++) {
          const fold = Math.sin(x * 0.42 + Math.sin(x * 0.09) * 2);
          p.px(x, y, fold > 0.55 ? lighten(c, 0.16) : fold < -0.4 ? darken(c, 0.42) : darken(c, 0.12));
        }
        p.rect(0, mid - 5, W, 2, 0xe0b048);
        for (let x = 0; x < W; x++) {
          const h = 16 + Math.round(Math.abs(Math.sin((x * Math.PI) / 36)) * 8);
          p.rect(x, mid - 104, 1, h, darken(c, 0.28));
          p.rect(x, mid - 104 + h, 1, 2, 0xe0b048);
        }
      }
      if (n.windows) for (const k of [0.18, 0.52, 0.86]) {
        const x = Math.round(W * k);
        const y = mid - 86;
        p.rect(x - 9, y - 2, 18, 56, darken(hue(face), 0.4));
        p.ellipse(x - 0.5, y, 9, 8, darken(hue(face), 0.4));
        p.ellipse(x - 0.5, y, 7, 7, n.windows);
        p.rect(x - 7, y, 14, 52, n.windows);
        p.rect(x - 1, y - 6, 2, 58, darken(hue(face), 0.4));
        p.rect(x - 7, y + 22, 14, 2, darken(hue(face), 0.4));
        for (let q = 0; q < 34; q++) for (let i = -8 - q / 2; i < 8 - q / 3; i++) p.px(Math.round(x + i - q), y + 53 + q, n.windows, 24);
      }
    }
    const c = hue(floor);
    ground(c);
    // courses of the floor, closer together the farther off
    for (let i = 1; i < 9; i++) p.rect(0, Math.floor(mid + Math.pow(i / 9, 1.8) * (H - mid)), W, 1, darken(c, 0.2 + i * 0.035));
    p.rect(0, mid, W, 2, darken(c, 0.5));
    n.props.forEach((name, i) => stand(name, [14, W - 14, W * 0.36, W * 0.68][i % 4], mid + [16, 18, 7, 7][i % 4], 2, i > 1 ? 0.2 : 0));
  }
  // the light of the day, over all of it
  if (g.wash && g.wash[1] > 0) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) p.px(x, y, g.wash[0], Math.round(255 * g.wash[1] * 0.8));
  return p;
}

/** Puts the picture up behind a scene. */
export function backdrop(s: Phaser.Scene, g: Ground, W: number, H: number) {
  addTexture(s, 'nn_field', paint(g, W, H));
  return s.add.image(0, 0, 'nn_field').setOrigin(0).setDepth(-10);
}
