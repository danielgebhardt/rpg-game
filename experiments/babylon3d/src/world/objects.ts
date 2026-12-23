/**
 * Everything that can stand on a tile (the object names of the game's legend), built from pack models and our own shapes.
 * Each builder gets the tile it stands on; things that span tiles (tables, beds, counters, fences) are told their whole extent.
 */
import type { MapDef } from '@game/data/maps';
import type { Cell } from '@game/world/legend';
import type { Style } from './styles';
import type { Kit } from './kit';

export interface Spot {
  /** middle of the thing, in world units (z = -row) */
  x: number;
  z: number;
  /** tiles it spans */
  w: number;
  d: number;
  map: MapDef;
  style: Style;
  /** the cell at an offset from its first tile */
  at(dx: number, dy: number): Cell | undefined;
  /** its first tile */
  cx: number;
  cy: number;
  /** is the party near enough to see it (for sparks and glows) */
  near: () => boolean;
}
type Builder = (k: Kit, s: Spot) => void;

const T = (n: string, a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => n + (a + i));
export const TREES = T('lt_CommonTree_', 3, 5);
const PINES = ['lt_Pine_2', 'lt_Pine_4', 'lt_Pine_5'];
const ROCKS = T('mg_Rock_Medium_', 1, 3);
const PEBBLES = T('mg_Pebble_Round_', 1, 5);
const CRYSTALS = ['rp_Crystal1', 'rp_Crystal2', 'rp_Crystal3'];
const TAU = Math.PI * 2;

const tree = (k: Kit, s: Spot, of: string[], h: [number, number], o: { tint?: number[]; wind?: number; spread?: number; lean?: number; boost?: number; warm?: boolean } = {}) =>
  k.prop(k.pick(of), s.x + k.R(-0.12, 0.12), s.z + k.R(-0.12, 0.12), { h: k.R(...h) * (s.map.kind === 'world' ? 0.5 : s.cy >= s.map.rows.length - 2 ? 0.62 : 1), yaw: k.r() * TAU, wind: o.wind ?? 0.018, tint: o.tint && k.pick(o.tint), stretch: o.spread ? [o.spread, 1, o.spread] : undefined, tilt: k.R(-1, 1) * (o.lean ?? 0.03), boost: o.boost, warm: o.warm });

const rockTint = (s: Spot) => s.style.rock ?? ({ ash: 0x7a6864, snow: 0xe0ecff, kiln: 0xb07a62, moor: 0x9a96a8, coast: 0xe0d0b0, camp: 0x6a5c60 } as Record<string, number>)[s.map.theme ?? ''] ?? 0xd0d0d0;

/** A cluster of glowing crystals growing out of the floor. */
export function crystals(k: Kit, x: number, z: number, size: number, color: number, near: () => boolean, light = 1.5) {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + k.r();
    const lean = i ? k.R(0.25, 0.6) : 0.06;
    const h = size * (i ? k.R(0.4, 0.7) : 1);
    k.prop(k.pick(CRYSTALS), x + Math.sin(a) * (i ? 0.2 : 0) * size, z + Math.cos(a) * (i ? 0.2 : 0) * size, { h, stretch: [1.15, 1, 1.15], yaw: a, tilt: lean, y: -0.04, tint: color, boost: 1.3, glow: dim(color, 0.62), centre: true });
  }
  if (light) k.lamp(x, size * 0.8, z, color, light, 6.5, 0.04);
  k.halo(x, size * 0.6, z, color, size * 1.8, 0.35, near);
}
export const dim = (c: number, k: number) => (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k);

function torchPole(k: Kit, s: Spot, color = 0xffa048) {
  // against a wall it hangs there, elsewhere it stands on a pole
  const wall = s.at(0, -1)?.solid && !s.at(0, -1)?.obj;
  if (wall) {
    const z = s.z + 0.42;
    k.prop('dg_torch_mounted', s.x, z + 0.06, { h: 0.7, y: 0.95, yaw: Math.PI, shadow: false });
    k.fire(s.x, 1.58, z - 0.22, 0.34, color, s.near);
    k.lamp(s.x, 1.7, z - 0.6, color, 1.7, 7, 0.1);
  } else {
    k.lathe('metal', s.x, 0, s.z, [[0.2, 0], [0.18, 0.06], [0.05, 0.1], [0.045, 1.05], [0.17, 1.2], [0.19, 1.32], [0.12, 1.32]], { color: 0x4c4650, sides: 8 });
    k.fire(s.x, 1.36, s.z, 0.4, color, s.near);
    k.lamp(s.x, 1.6, s.z, color, 1.7, 7, 0.1);
  }
  k.halo(s.x, 1.5, wall ? s.z + 0.2 : s.z, color, 1.5, 0.3, s.near);
}

function stairs(k: Kit, s: Spot, up: boolean) {
  const c = s.style.wall ? s.style.wall.color : (s.style.rock ?? 0x9a90b0);
  if (up) {
    for (let i = 0; i < 5; i++) k.box('stone', s.x, 0, s.z - 0.34 + i * 0.2, 0.96, 0.1 + i * 0.17, 0.2, { color: c });
    for (const e of [-1, 1]) k.box('stone', s.x + e * 0.52, 0, s.z + 0.1, 0.1, 1, 1, { color: dim(c, 0.8) });
    k.halo(s.x, 1.3, s.z + 0.3, 0xfff0c8, 1.7, 0.4, s.near);
    k.lamp(s.x, 1.5, s.z + 0.2, 0xffe8c0, 0.8, 4);
  } else {
    // a dark well with steps going down into it
    k.box('plain', s.x, 0.012, s.z, 0.92, 0.01, 0.92, { color: 0x08060c, shadow: false });
    for (let i = 0; i < 4; i++) k.box('stone', s.x, 0.015 - i * 0.002, s.z - 0.36 + i * 0.2, 0.86, 0.02, 0.17, { color: dim(c, 0.75 - i * 0.2), shadow: false });
    for (const e of [-1, 1]) k.box('stone', s.x + e * 0.52, 0, s.z, 0.12, 0.2, 1.1, { color: c });
    k.box('stone', s.x, 0, s.z + 0.52, 1.14, 0.2, 0.12, { color: c });
  }
}

const cushion = (k: Kit, x: number, z: number, y: number, r: number, c: number) => k.ball('smooth', x, y, z, r, { color: c, tall: 0.5, sides: 8 });

export const OBJECTS: Record<string, Builder> = {
  // ------------------------------------------------------------ green things
  tree: (k, s) => tree(k, s, TREES, [2.9, 3.9], { spread: 1.25, tint: [0xffffff, 0xf0ffe0, 0xe4ffd0] }),
  pine: (k, s) => tree(k, s, PINES, [3, 4], { spread: 0.95 }),
  goldtree: (k, s) => tree(k, s, TREES, [2.9, 3.9], { spread: 1.2, tint: [0xff7c1c, 0xff6414, 0xff9a24, 0xf04c1c], boost: 2.4, warm: true }),
  whitetree: (k, s) => { tree(k, s, ['lt_DeadTree_1'], [3.6, 3.8], { tint: [0xfaf6ff], boost: 1.9, wind: 0.006 }); k.halo(s.x, 2, s.z, 0xf0e8ff, 3, 0.25, s.near); k.lamp(s.x, 2, s.z - 0.6, 0xe8e0ff, 0.8, 6); },
  deadtree: (k, s) => tree(k, s, ['lt_DeadTree_1', 'lt_DeadTree_2', 'lt_DeadTree_4'], [2.4, 3.5], { tint: [0x8a7470, 0x6a5a5c], wind: 0.006 }),
  gnarl: (k, s) => tree(k, s, ['lt_DeadTree_3', 'lt_DeadTree_4', 'lt_DeadTree_5'], [2.8, 3.8], { tint: [0xa090a0, 0x88788c], wind: 0.008, spread: 1.2 }),
  snowpine: (k, s) => tree(k, s, T('np_PineTree_Snow_', 1, 5), [2.6, 3.7], { wind: 0.008, spread: 1.1 }),
  palm: (k, s) => tree(k, s, T('np_PalmTree_', 1, 4), [2.8, 3.6], { wind: 0.03, spread: 1.15 }),
  glasstree: (k, s) => {
    const c = k.pick([0xff9a70, 0xffc070, 0xe87890, 0x90d8d0]);
    tree(k, s, ['lt_DeadTree_1', 'lt_DeadTree_2'], [2.2, 2.8], { tint: [0xc0a0a0], wind: 0.004 });
    for (let i = 0; i < 9; i++) { const a = k.r() * TAU, r = k.R(0.15, 0.62); k.prop('rp_Crystal3', s.x + Math.sin(a) * r, s.z + Math.cos(a) * r, { h: k.R(0.3, 0.6), y: k.R(1.3, 2.4), yaw: a, tilt: k.R(-0.8, 0.8), tint: c, boost: 1.3, glow: dim(c, 0.4) }); }
  },
  glasspine: (k, s) => { const c = k.pick([0x70c8c0, 0x90b8e8, 0xffb080]); k.lathe('plain', s.x, 0, s.z, [[0.12, 0], [0.09, 0.6]], { color: 0x7a5a50 }); for (let i = 0; i < 4; i++) k.lathe('smooth', s.x, 0.4 + i * 0.5, s.z, [[0.62 - i * 0.13, 0], [0.02, 0.85]], { color: dim(c, 0.8 + i * 0.08), sides: 6, smooth: false, yaw: i }); k.halo(s.x, 1.4, s.z, c, 1.6, 0.14, s.near); },
  bush: (k, s) => { k.prop(k.pick(['np_BushBerries_1', 'np_BushBerries_2']), s.x, s.z, { h: k.R(0.75, 0.95), yaw: k.r() * TAU, wind: 0.02, stretch: [1.1, 1, 1.1], tint: k.pick([0x8cc860, 0x7ab850]) }); },
  drift: (k, s) => { for (let i = 0; i < 3; i++) k.ball('smooth', s.x + k.R(-0.25, 0.25), -0.12, s.z + k.R(-0.2, 0.2), k.R(0.34, 0.5), { color: 0xf0f6ff, tall: 0.6, sides: 10 }); },
  coral: (k, s) => { const c = k.pick([0xff7a8a, 0xffa060, 0xe070c8, 0x60d0e0]); for (let i = 0; i < 7; i++) { const a = k.r() * TAU; const r = k.R(0.05, 0.32); const h = k.R(0.35, 1); k.lathe('smooth', s.x + Math.sin(a) * r, 0, s.z + Math.cos(a) * r, [[0.07, 0], [0.05, h * 0.6], [0.09, h * 0.92], [0.01, h]], { color: dim(c, k.R(0.75, 1)), sides: 6 }); } k.prop('mg_Fern_1', s.x, s.z, { h: 0.5, tint: c, wind: 0.05, shadow: false }); },
  hedge: (k, s) => { k.box('plain', s.x, 0, s.z, s.w * 0.98, 0.5, s.d * 0.98, { color: 0x3a4a26 }); for (let i = 0; i < s.w * s.d * 3; i++) k.prop('mg_Bush_Common', s.x + k.R(-s.w / 2 + 0.3, s.w / 2 - 0.3), s.z + k.R(-s.d / 2 + 0.3, s.d / 2 - 0.3), { h: k.R(0.8, 1.05), yaw: k.r() * TAU, tint: 0x9ad858, boost: 1.7, warm: true, wind: 0.01 }); },
  blackrose: (k, s) => { k.prop('np_BushBerries_1', s.x, s.z, { h: 0.85, yaw: k.r() * TAU, tint: 0x5a4a6a, wind: 0.015 }); for (let i = 0; i < 9; i++) { const a = k.r() * TAU, r = k.R(0.1, 0.42); k.ball('smooth', s.x + Math.sin(a) * r, k.R(0.5, 0.9), s.z + Math.cos(a) * r, 0.075, { color: k.pick([0x2a1030, 0x501838, 0x3a1448]), sides: 6 }); } },
  vines: (k, s) => { for (let i = 0; i < 5; i++) k.prop('mg_Plant_7_Big', s.x + k.R(-0.3, 0.3), s.z + k.R(-0.3, 0.3), { h: 0.35, y: k.R(0, 0.9), yaw: k.r() * TAU, wind: 0.03 }); k.prop('mg_Fern_1', s.x, s.z, { h: 0.7, wind: 0.03 }); for (const e of [-0.3, 0, 0.3]) k.lathe('plain', s.x + e, 0, s.z + k.R(-0.1, 0.1), [[0.05, 0], [0.03, 1.6]], { color: 0x4a6a2c, sides: 5 }); },

  // ------------------------------------------------------------ stone
  rock: (k, s) => { k.prop(k.pick(ROCKS), s.x, s.z, { w: k.R(0.9, 1.15), yaw: k.r() * TAU, tint: rockTint(s), boost: 1.5, y: -0.05 }); for (let i = 0; i < 3; i++) k.prop(k.pick(PEBBLES), s.x + k.R(-0.5, 0.5), s.z + k.R(-0.5, 0.5), { w: k.R(0.14, 0.26), tint: rockTint(s), shadow: false }); },
  boulder: (k, s) => k.prop('mg_Rock_Medium_1', s.x, s.z, { w: 1.3, yaw: 1, tint: rockTint(s), boost: 1.6 }),
  rubble: (k, s) => { for (let i = 0; i < 5; i++) k.prop(k.pick(ROCKS), s.x + k.R(-0.3, 0.3), s.z + k.R(-0.3, 0.3), { w: k.R(0.4, 0.75), yaw: k.r() * TAU, y: i > 2 ? 0.25 : -0.02, tint: rockTint(s) }); k.box('wood', s.x, 0.3, s.z - 0.2, 1, 0.1, 0.14, { color: 0x7a5434, yaw: 0.4, roll: 0.3 }); },
  pillar: (k, s) => {
    const w = s.style.wall;
    const c = w ? w.trim : (s.style.rock ?? 0xa8a0b8);
    const wood = s.map.kind === 'interior';
    if (wood) k.box('wood', s.x, 0, s.z, 0.3, 2, 0.3, { color: 0x7a4c2c });
    else {
      k.box('stone', s.x, 0, s.z, 0.84, 0.22, 0.84, { color: c });
      k.lathe('stone', s.x, 0.2, s.z, [[0.36, 0], [0.3, 0.1], [0.27, 1], [0.29, 1.75], [0.4, 1.9]], { color: c, sides: 12 });
      k.box('stone', s.x, 2.08, s.z, 0.84, 0.2, 0.84, { color: c, top: w?.top });
    }
  },
  statue: (k, s) => {
    const c = 0xb8b4c4;
    k.box('stone', s.x, 0, s.z, 0.9, 0.36, 0.9, { color: c });
    k.box('stone', s.x, 0.36, s.z, 0.7, 0.14, 0.7, { color: c });
    k.lathe('stone', s.x, 0.5, s.z, [[0.3, 0], [0.24, 0.35], [0.17, 0.72], [0.26, 0.98], [0.1, 1.12]], { color: c });
    k.ball('stone', s.x, 1.58, s.z, 0.15, { color: c });
    k.box('stone', s.x, 0.62, s.z - 0.28, 0.07, 1.05, 0.04, { color: 0xd0ccd8 });
    k.box('stone', s.x, 1.42, s.z - 0.28, 0.34, 0.06, 0.06, { color: 0xd0ccd8 });
  },
  grave: (k, s) => k.prop(k.pick(['hw_gravestone', 'hw_gravemarker_A', 'hw_gravemarker_B', 'hw_grave_B']), s.x, s.z, { h: k.R(0.7, 0.9), yaw: Math.PI + k.R(-0.12, 0.12), roll: k.R(-0.07, 0.07), centre: true }),
  shrine: (k, s) => {
    if (s.map.id === 'caldera3') {
      // a cradle of black glass, melted out of the rock; what lay in it is gone
      k.prop('mg_Rock_Medium_3', s.x, s.z + 0.1, { w: 1.25, yaw: 0.6, tint: 0x4a3438 });
      k.lathe('smooth', s.x, 0.42, s.z, [[0.2, 0], [0.42, 0.1], [0.5, 0.26], [0.4, 0.24], [0.26, 0.14], [0, 0.1]], { color: 0x241a2c });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.3;
        k.prop('rp_Crystal3', s.x + Math.cos(a) * 0.42, s.z + Math.sin(a) * 0.36, { h: 0.34 + (i % 3) * 0.14, y: 0.42, yaw: a, tint: 0x3a2c48, glow: 0x180828 });
      }
      k.halo(s.x, 0.7, s.z, 0xb070ff, 1.1, 0.22, s.near);
      return;
    }
    const c = s.style.crystal ?? 0xffe0a0;
    k.box('stone', s.x, 0, s.z, 0.94, 0.24, 0.8, { color: 0xc0b8c8 });
    k.box('stone', s.x, 0.24, s.z, 0.66, 0.5, 0.52, { color: 0xd8d0dc });
    k.box('stone', s.x, 0.74, s.z, 0.84, 0.1, 0.66, { color: 0xc8b070 });
    k.ball('glow', s.x, 0.95, s.z, 0.13, { color: c });
    for (const e of [-0.32, 0.32]) k.prop('dg_candle_lit', s.x + e, s.z - 0.16, { h: 0.3, y: 0.84, shadow: false });
    k.halo(s.x, 1.05, s.z, c, 1.4, 0.4, s.near);
    k.lamp(s.x, 1.3, s.z - 0.4, c, 1, 5, 0.05);
  },
  ore: (k, s) => { k.prop('mg_Rock_Medium_2', s.x, s.z, { w: 1, yaw: k.r() * TAU, tint: rockTint(s) }); for (let i = 0; i < 4; i++) { const a = k.R(1.6, 4.7); k.prop('rp_Crystal3', s.x + Math.sin(a) * 0.3, s.z + Math.cos(a) * 0.3, { h: k.R(0.25, 0.45), y: 0.2, yaw: a, tilt: 0.7, tint: 0xffc050, glow: 0x7a5010 }); } },
  crystal: (k, s) => crystals(k, s.x, s.z, s.map.objects?.some((o) => o.x === s.cx && o.y === s.cy && o.emptyIf) ? 2.3 : 1.6, s.style.crystal ?? 0x50d8ff, s.near),
  pedestal: (k, s) => { k.box('stone', s.x, 0, s.z, 0.9, 0.2, 0.9, { color: 0xb8b0c8 }); k.lathe('stone', s.x, 0.2, s.z, [[0.34, 0], [0.24, 0.12], [0.24, 0.42], [0.36, 0.56], [0.3, 0.56]], { color: 0xc8c0d4 }); },

  // ------------------------------------------------------------ village
  well: (k, s) => k.prop('mv_Well', s.x, s.z, { h: 1.9, yaw: 0.3 }),
  sign: (k, s) => {
    k.box('wood', s.x, 0, s.z, 0.11, 0.95, 0.11, { color: 0x7a5434 });
    k.box('wood', s.x, 0.52, s.z - 0.07, 0.82, 0.44, 0.07, { color: 0xc89a62 });
    for (const y of [0.63, 0.73, 0.83]) k.box('plain', s.x, y, s.z - 0.108, 0.5, 0.03, 0.01, { color: 0x6a4426, shadow: false });
  },
  fence: (k, s) => {
    const c = s.map.theme === 'dusk' ? 0x4a4464 : 0xc08a58;
    const h = 0.62;
    k.box('wood', s.x, 0, s.z, 0.14, h + 0.1, 0.14, { color: c });
    k.box('wood', s.x, h + 0.1, s.z, 0.19, 0.06, 0.19, { color: c });
    for (const [dx, dy] of [[1, 0], [0, 1]]) if (s.at(dx, dy)?.obj === 'fence') for (const y of [0.22, 0.46]) k.box('wood', s.x + dx / 2, y, s.z - dy / 2, dx ? 1 : 0.06, 0.1, dx ? 0.06 : 1, { color: c });
    for (const [dx, dy] of [[1, 0], [0, 1]]) if (s.at(dx, dy)?.obj === 'fence') k.box('wood', s.x + dx / 2, 0, s.z - dy / 2, 0.12, h, 0.12, { color: c });
  },
  counter: (k, s) => {
    const out = s.map.kind === 'town';
    const long = s.w >= s.d;
    if (out) {
      // a market stall with a striped awning
      k.box('wood', s.x, 0, s.z, s.w - 0.06, 0.62, 0.62, { color: 0xb07a48 });
      k.box('wood', s.x, 0.62, s.z, s.w + 0.06, 0.07, 0.76, { color: 0xd8a870 });
      for (const e of [-1, 1]) { k.box('wood', s.x + e * (s.w / 2 - 0.06), 0, s.z + 0.34, 0.1, 1.75, 0.1, { color: 0x7a5030 }); k.box('wood', s.x + e * (s.w / 2 - 0.06), 0, s.z - 0.34, 0.08, 1.45, 0.08, { color: 0x7a5030 }); }
      const n = s.w * 3;
      for (let i = 0; i < n; i++) {
        const x = s.x - s.w / 2 + ((i + 0.5) / n) * s.w;
        const col = i % 2 ? 0xf6ecd8 : 0xd84a42;
        k.box('cloth', x, 1.55, s.z - 0.02, s.w / n, 0.05, 1.02, { color: col, tilt: -0.36 });
        k.box('cloth', x, 1.22, s.z - 0.5, s.w / n, 0.2, 0.03, { color: col });
      }
      const goods = [0xe85040, 0xf0a030, 0x70b040, 0xf0d050, 0xa050a0];
      for (let c = 0; c < s.w; c++) { const x = s.x - s.w / 2 + c + 0.5; k.box('wood', x, 0.69, s.z - 0.04, 0.7, 0.12, 0.44, { color: 0x8a5c38 }); const col = goods[(c + s.cx) % goods.length]; for (let i = 0; i < 12; i++) k.ball('smooth', x + k.R(-0.27, 0.27), 0.74 + k.R(0, 0.06), s.z - 0.04 + k.R(-0.15, 0.15), 0.07, { color: dim(col, k.R(0.85, 1)), sides: 6 }); }
      return;
    }
    const camp = s.map.theme === 'camp';
    k.box('wood', s.x, 0, s.z, long ? s.w : 0.62, 0.72, long ? 0.62 : s.d, { color: camp ? 0x7a5c44 : 0x9a6238 });
    k.box('wood', s.x, 0.72, s.z, (long ? s.w : 0.62) + 0.1, 0.08, (long ? 0.62 : s.d) + 0.14, { color: camp ? 0x9a7a5a : 0xcc9258 });
    for (let i = 0; i < Math.max(s.w, s.d); i++) {
      const x = long ? s.x - s.w / 2 + i + 0.5 : s.x;
      const z = long ? s.z : s.z + s.d / 2 - i - 0.5;
      if (long) k.box('wood', x, 0.12, s.z - 0.32, 0.72, 0.48, 0.03, { color: 0xb4784a });
      if (k.r() < 0.6) k.prop(k.pick(['rp_Potion1_Filled', 'rp_Potion2_Filled', 'rp_Potion3_Filled', 'dg_bottle_A_green', 'dg_bottle_C_brown', 'rp_Book2_Closed', 'dg_candle_lit']), x + k.R(-0.25, 0.25), z + k.R(-0.1, 0.1), { h: k.R(0.2, 0.32), y: 0.8, yaw: k.r() * TAU, centre: true, shadow: false });
    }
  },
  crate: (k, s) => { const y = k.R(-0.12, 0.12); k.prop('dg_box_large', s.x, s.z, { h: 0.74, yaw: y, centre: true }); if (k.r() < 0.5) k.prop('dg_box_small', s.x + 0.08, s.z + 0.05, { h: 0.42, y: 0.74, yaw: y + 0.5, centre: true }); },
  barrel: (k, s) => { k.prop('dg_barrel_large', s.x, s.z, { h: 0.95, yaw: k.r() * TAU }); },
  lamp: (k, s) => {
    const inside = s.map.kind !== 'town';
    k.lathe('metal', s.x, 0, s.z, [[0.18, 0], [0.14, 0.08], [0.05, 0.16], [0.045, inside ? 1.1 : 1.5]], { color: 0x3c3a48, sides: 8 });
    const y = inside ? 1.1 : 1.5;
    k.box('metal', s.x, y, s.z, 0.3, 0.05, 0.3, { color: 0x3c3a48 });
    k.box('glow', s.x, y + 0.05, s.z, 0.2, 0.28, 0.2, { color: 0xffd890, shadow: false });
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('metal', s.x + a * 0.12, y + 0.05, s.z + b * 0.12, 0.03, 0.28, 0.03, { color: 0x3c3a48 });
    k.lathe('metal', s.x, y + 0.33, s.z, [[0.25, 0], [0.02, 0.2]], { color: 0x3c3a48, sides: 4, smooth: false, yaw: Math.PI / 4 });
    k.lamp(s.x, y + 0.3, s.z - 0.3, 0xffc070, 1.3, 6, 0.03);
    k.halo(s.x, y + 0.18, s.z, 0xffc070, 1.5, 0.4, s.near);
  },
  torch: (k, s) => torchPole(k, s, s.map.theme === 'dusk' ? 0xb080ff : s.map.theme === 'crypt' || s.map.theme === 'ice' ? 0x80c8ff : 0xffa048),
  campfire: (k, s) => {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.prop(k.pick(PEBBLES), s.x + Math.sin(a) * 0.42, s.z + Math.cos(a) * 0.42, { w: 0.24, yaw: a, stretch: [1, 1.6, 1], tint: 0xc0b8b8 }); }
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI + 0.3; k.box('wood', s.x, 0.06, s.z, 0.66, 0.1, 0.1, { color: 0x6a4428, yaw: a, roll: 0.22 }); }
    k.fire(s.x, 0.16, s.z, 0.55, 0xff9038, s.near);
    k.lamp(s.x, 0.9, s.z - 0.2, 0xff9848, 2.2, 8, 0.13);
    k.halo(s.x, 0.7, s.z, 0xff9040, 2.6, 0.35, s.near);
    if (s.map.kind !== 'interior') k.prop('np_WoodLog', s.x + 0.72, s.z + 0.1, { w: 0.85, yaw: 0.25, centre: true, tint: 0xa08878, boost: 0.8 });
  },
  arch: (k, s) => { const c = s.map.theme === 'dusk' || s.map.theme === 'ash' ? 0x5a5080 : 0xb8b0b4; for (const e of [-1, 1]) k.box('brick', s.x + e * 0.62, 0, s.z, 0.34, 2, 0.5, { color: c }); k.box('stone', s.x, 1.9, s.z, 1.8, 0.36, 0.62, { color: c }); },
  boat: (k, s) => k.prop('sh_BoatWSail', s.x, s.z, { h: 1.9, y: 0.34, yaw: 0.5 + k.R(-0.4, 0.4) }),
  bellframe: (k, s) => { for (const e of [-1, 1]) k.box('wood', s.x + e * 0.5, 0, s.z, 0.16, 2, 0.16, { color: 0x7a5030 }); k.box('wood', s.x, 1.9, s.z, 1.4, 0.18, 0.2, { color: 0x7a5030 }); },
  villagebell: (k, s) => { OBJECTS.bellframe(k, s); k.prop('mv_Bell', s.x, s.z, { h: 0.85, y: 1.02 }); },

  // ------------------------------------------------------------ rooms
  table: (k, s) => {
    const c = s.map.theme === 'manor' ? 0x7a3c28 : 0xc08850;
    k.box('wood', s.x, 0.6, s.z, s.w - 0.1, 0.09, s.d - 0.1, { color: c });
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('wood', s.x + a * (s.w / 2 - 0.2), 0, s.z + b * (s.d / 2 - 0.2), 0.12, 0.6, 0.12, { color: dim(c, 0.8) });
    if (s.w * s.d >= 2 && k.r() < 0.7) k.box('cloth', s.x, 0.692, s.z, s.w > s.d ? s.w * 0.92 : 0.5, 0.012, s.w > s.d ? 0.5 : s.d * 0.92, { color: k.pick([0xd8574a, 0x4a78b8, 0xf0e4c8]), shadow: false });
    const things = ['dg_bottle_A_green', 'dg_bottle_B_brown', 'dg_candle_lit', 'rp_Chalice', 'rp_Book1_Open', 'rp_Book3_Closed'];
    for (let i = 0; i < s.w * s.d + 1; i++) { const n = k.pick(things); k.prop(n, s.x + k.R(-s.w / 2 + 0.25, s.w / 2 - 0.25), s.z + k.R(-s.d / 2 + 0.25, s.d / 2 - 0.25), n.startsWith('rp_Book') ? { w: 0.34, y: 0.7, yaw: k.r() * TAU, centre: true, shadow: false } : { h: k.R(0.2, 0.32), y: 0.7, yaw: k.r() * TAU, centre: true, shadow: false }); }
  },
  bed: (k, s) => {
    const c = k.pick([0x5a86d0, 0xd05a5a, 0x5aa878, 0xc09040]);
    const l = Math.max(1, s.d);
    k.box('wood', s.x, 0.08, s.z, 0.84, 0.24, l - 0.1, { color: 0x9a6238 });
    k.box('smooth', s.x, 0.3, s.z, 0.76, 0.16, l - 0.2, { color: 0xf4ecdc });
    k.box('cloth', s.x, 0.34, s.z - l * 0.14, 0.82, 0.16, l * 0.68, { color: c });
    k.box('cloth', s.x, 0.5, s.z + l * 0.16, 0.83, 0.03, 0.16, { color: 0xfff8ea });
    k.box('wood', s.x, 0, s.z + l / 2 - 0.05, 0.9, 0.86, 0.1, { color: 0x8a5430 });
    k.box('wood', s.x, 0, s.z - l / 2 + 0.05, 0.9, 0.46, 0.1, { color: 0x8a5430 });
    cushion(k, s.x, s.z + l / 2 - 0.28, 0.4, 0.26, 0xffffff);
  },
  shelf: (k, s) => {
    const c = s.map.theme === 'manor' ? 0x5e3020 : 0x8a5834;
    const z = s.z + 0.2;
    k.box('wood', s.x, 0, z + 0.16, s.w, 1.62, 0.08, { color: dim(c, 0.6) });
    for (const e of [-1, 1]) k.box('wood', s.x + e * (s.w / 2 - 0.04), 0, z, 0.08, 1.66, 0.4, { color: c });
    k.box('wood', s.x, 1.62, z, s.w + 0.06, 0.08, 0.46, { color: c });
    const smith = /smith|arms/.test(s.map.id), shop = /shop|store/.test(s.map.id);
    if (!smith && !shop) k.box('books', s.x, 0.06, z + 0.02, s.w - 0.12, 1.54, 0.24, { uv: 0.65 });
    // a shop's shelves hold what it sells
    for (let row = 0; row < 4 && shop; row++) for (let x = s.x - s.w / 2 + 0.2; x < s.x + s.w / 2 - 0.12; x += k.R(0.17, 0.24)) {
      const y = 0.065 + row * 0.385, q = k.r(), col = k.pick([0xd8503c, 0x4a8ad8, 0x58b060, 0xe0b040, 0xa060c0, 0xe8e0d0]);
      if (q < 0.6) k.lathe('smooth', x, y, z - 0.08, [[0.055, 0], [0.07, 0.04], [0.07, 0.1], [0.025, 0.15], [0.025, 0.2], [0.04, 0.2], [0.04, 0.24], [0, 0.24]], { color: col, sides: 8, shadow: false });
      else if (q < 0.85) k.ball('cloth', x, y, z - 0.06, 0.09, { color: k.pick([0xc8a878, 0xb89060, 0xd8c8a0]), tall: 1.3, sides: 8 });
      else k.box('wood', x, y, z - 0.06, 0.16, 0.16, 0.18, { color: 0xb07a48, shadow: false });
    }
    // and a smith's a row of blades
    for (let x = s.x - s.w / 2 + 0.24; x < s.x + s.w / 2 - 0.15 && smith; x += 0.3) k.prop(k.pick(['rp_Sword', 'rp_Sword', 'rp_Sword_big']), x, z - 0.1, { h: k.R(1.1, 1.35), y: 0.12, shadow: false });
    for (let i = 0; i < (smith ? 1 : 4); i++) k.box('wood', s.x, 0.02 + i * 0.385, z - 0.02, s.w - 0.1, 0.045, 0.36, { color: c });
  },
  pot: (k, s) => {
    k.lathe('smooth', s.x, 0, s.z, [[0.16, 0], [0.27, 0.16], [0.26, 0.3], [0.17, 0.42], [0.21, 0.48], [0.15, 0.46]], { color: k.pick([0xc8704a, 0x4a7ab0, 0xd8a860]), sides: 12 });
    if (s.map.kind === 'interior' || s.map.theme === 'vale') k.prop(k.pick(['mg_Fern_1', 'mg_Plant_1_Big', 'mg_Flower_3_Group']), s.x, s.z, { h: 0.55, y: 0.4, yaw: k.r() * TAU, wind: 0.01 });
  },
  portrait: (k, s) => { const z = s.z + 0.4; k.box('wood', s.x, 0.85, z, 0.78, 0.98, 0.08, { color: 0xd0a050 }); k.box('plain', s.x, 0.93, z - 0.045, 0.62, 0.82, 0.02, { color: 0x3a2c3c }); k.ball('smooth', s.x, 1.32, z - 0.05, 0.12, { color: 0xe0b898, sides: 8 }); k.box('plain', s.x, 0.96, z - 0.06, 0.42, 0.36, 0.02, { color: 0x6a2a3c }); },
  clock: (k, s) => { const z = s.z + 0.2; k.box('wood', s.x, 0, z, 0.5, 1.75, 0.36, { color: 0x6a3a24 }); k.box('wood', s.x, 1.75, z, 0.62, 0.1, 0.46, { color: 0x8a5230 }); k.lathe('smooth', s.x, 1.38, z - 0.19, [[0.001, -0.17], [0.001, 0.17]], {}); k.box('glow', s.x, 1.24, z - 0.19, 0.34, 0.34, 0.02, { color: 0xf4e8c0, shadow: false }); k.box('plain', s.x, 1.4, z - 0.205, 0.03, 0.14, 0.01, { color: 0x201820 }); k.box('plain', s.x + 0.05, 1.4, z - 0.205, 0.1, 0.03, 0.01, { color: 0x201820 }); k.box('glass', s.x, 0.25, z - 0.18, 0.3, 0.8, 0.02, { color: 0xc8d8f0 }); k.ball('metal', s.x, 0.4, z - 0.18, 0.08, { color: 0xf0c050 }); },
  cradle: (k, s) => { k.box('wood', s.x, 0.12, s.z, 0.56, 0.34, 0.86, { color: 0xa86a40 }); k.box('cloth', s.x, 0.44, s.z - 0.08, 0.5, 0.06, 0.64, { color: 0xf0d8e8 }); k.box('wood', s.x, 0.4, s.z + 0.36, 0.56, 0.42, 0.08, { color: 0xa86a40 }); for (const e of [-0.32, 0.32]) k.box('wood', s.x, 0, s.z + e, 0.8, 0.1, 0.07, { color: 0x7a4a2c }); },
  cat: (k, s) => { k.ball('smooth', s.x, 0, s.z, 0.17, { color: 0x3a3440, tall: 1.05 }); k.ball('smooth', s.x, 0.27, s.z - 0.08, 0.12, { color: 0x3a3440 }); for (const e of [-1, 1]) { k.lathe('smooth', s.x + e * 0.065, 0.45, s.z - 0.08, [[0.045, 0], [0.002, 0.1]], { color: 0x3a3440, sides: 4 }); k.ball('glow', s.x + e * 0.045, 0.37, s.z - 0.19, 0.016, { color: 0xb8f060 }); } k.lathe('smooth', s.x + 0.16, 0, s.z + 0.1, [[0.035, 0], [0.03, 0.35], [0.002, 0.42]], { color: 0x3a3440, sides: 6 }); },
  candleOut: (k, s) => { k.lathe('metal', s.x, 0, s.z, [[0.24, 0], [0.18, 0.06], [0.05, 0.12], [0.05, 0.85], [0.2, 0.95], [0.18, 0.99]], { color: 0xb89048 }); for (const [e, h] of [[-0.12, 0.3], [0, 0.42], [0.12, 0.3]]) k.lathe('smooth', s.x + e, 0.97, s.z, [[0.045, 0], [0.045, h], [0.01, h]], { color: 0xf0e8d8, sides: 8 }); },
  candleLit: (k, s) => { OBJECTS.candleOut(k, s); for (const [e, h] of [[-0.12, 0.34], [0, 0.46], [0.12, 0.34]]) k.fire(s.x + e, 0.97 + h, s.z, 0.17, 0xffc060, s.near); k.lamp(s.x, 1.7, s.z - 0.3, 0xffc070, 1.6, 7, 0.06); k.halo(s.x, 1.45, s.z, 0xffc070, 1.8, 0.4, s.near); },
  door: (k, s) => { k.box('wood', s.x, 0, s.z + 0.42, 0.8, 1.6, 0.1, { color: 0x8a5230 }); for (const e of [-1, 1]) k.box('wood', s.x + e * 0.46, 0, s.z + 0.4, 0.14, 1.75, 0.22, { color: 0x5a3420 }); k.box('wood', s.x, 1.62, s.z + 0.4, 1.1, 0.16, 0.24, { color: 0x5a3420 }); k.ball('metal', s.x + 0.26, 0.74, s.z + 0.34, 0.05, { color: 0xf0c050 }); },
  tentflap: () => {},
  tallmirror: (k, s) => { k.box('metal', s.x, 0.05, s.z + 0.1, 0.8, 1.75, 0.1, { color: 0xc8a860 }); k.box('glow', s.x, 0.15, s.z + 0.04, 0.62, 1.55, 0.02, { color: 0x9ab0e8, shadow: false }); k.halo(s.x, 1, s.z - 0.1, 0xa0b8ff, 1.3, 0.25, s.near); },
  throne: (k, s) => { k.box('stone', s.x, 0, s.z, 1.2, 0.2, 1.1, { color: 0x6a5e90 }); k.box('stone', s.x, 0.2, s.z, 0.86, 0.4, 0.7, { color: 0x3c3458 }); k.box('stone', s.x, 0.2, s.z + 0.36, 0.96, 2, 0.18, { color: 0x3c3458 }); k.box('cloth', s.x, 0.6, s.z - 0.02, 0.66, 0.08, 0.56, { color: 0x9a2c58 }); k.box('cloth', s.x, 0.7, s.z + 0.25, 0.6, 1.2, 0.05, { color: 0x9a2c58 }); for (const e of [-1, 1]) k.box('stone', s.x + e * 0.42, 0.6, s.z, 0.14, 0.24, 0.6, { color: 0x4c4270 }); },
  bigclock: (k, s) => { k.box('stone', s.x, 0, s.z + 0.2, 1, 2.3, 0.5, { color: 0x4a4270 }); k.lathe('glow', s.x, 1.55, s.z - 0.07, [[0.001, 0], [0.001, 0.01]], {}); k.box('glow', s.x, 1.2, s.z - 0.07, 0.72, 0.72, 0.03, { color: 0xd8c8ff, yaw: 0, shadow: false }); k.box('plain', s.x, 1.55, s.z - 0.1, 0.04, 0.3, 0.02, { color: 0x181028 }); k.box('plain', s.x + 0.1, 1.55, s.z - 0.1, 0.2, 0.04, 0.02, { color: 0x181028 }); },

  // ------------------------------------------------------------ dungeons
  stairsUp: (k, s) => stairs(k, s, true),
  stairsDown: (k, s) => stairs(k, s, false),
  portcullis: (k, s) => { for (let i = 0; i < 5; i++) k.box('metal', s.x - 0.4 + i * 0.2, 0, s.z, 0.06, 1.8, 0.06, { color: 0x6a6878 }); for (const y of [0.3, 0.85, 1.4]) k.box('metal', s.x, y, s.z, 1, 0.07, 0.08, { color: 0x6a6878 }); k.box('stone', s.x, 1.8, s.z, 1.04, 0.3, 0.4, { color: s.style.wall?.trim ?? 0x8a84a0 }); },
  lever: (k, s) => { k.box('stone', s.x, 0, s.z, 0.56, 0.3, 0.44, { color: 0x9a94a8 }); k.box('metal', s.x - 0.1, 0.25, s.z, 0.07, 0.7, 0.07, { color: 0xb8b0b8, roll: 0.6 }); k.ball('smooth', s.x - 0.34, 0.86, s.z, 0.1, { color: 0xe04a40 }); k.halo(s.x, 0.6, s.z, 0xffd080, 0.9, 0.25, s.near); },
  leverDown: (k, s) => { k.box('stone', s.x, 0, s.z, 0.56, 0.3, 0.44, { color: 0x9a94a8 }); k.box('metal', s.x + 0.1, 0.25, s.z, 0.07, 0.7, 0.07, { color: 0xb8b0b8, roll: -0.8 }); k.ball('smooth', s.x + 0.38, 0.8, s.z, 0.1, { color: 0x50c070 }); },
  sluice: (k, s) => { k.box('stone', s.x, 0, s.z + 0.2, 0.9, 1.1, 0.3, { color: 0x8a7a7a }); k.lathe('metal', s.x, 0.7, s.z - 0.02, [[0.36, 0], [0.36, 0.06], [0.28, 0.06], [0.28, 0]], { color: 0xc06a40, sides: 12 }); k.box('metal', s.x, 0.7, s.z - 0.02, 0.62, 0.05, 0.08, { color: 0xc06a40 }); k.box('metal', s.x, 0.7, s.z - 0.02, 0.08, 0.05, 0.62, { color: 0xc06a40 }); k.box('metal', s.x, 0.2, s.z, 0.1, 0.5, 0.1, { color: 0x6a6068 }); },
  rails: (k, s) => { for (const e of [-0.24, 0.24]) k.box('metal', s.x + e, 0.05, s.z, 0.06, 0.07, 1, { color: 0x9a94a0 }); for (const z of [-0.34, 0, 0.34]) k.box('wood', s.x, 0.005, s.z + z, 0.76, 0.05, 0.16, { color: 0x7a5434 }); },
  railsH: (k, s) => { for (const e of [-0.24, 0.24]) k.box('metal', s.x, 0.05, s.z + e, 1, 0.07, 0.06, { color: 0x9a94a0 }); for (const x of [-0.34, 0, 0.34]) k.box('wood', s.x + x, 0.005, s.z, 0.16, 0.05, 0.76, { color: 0x7a5434 }); },
  cart: (k, s) => { k.box('wood', s.x, 0.24, s.z, 0.78, 0.44, 0.6, { color: 0x8a5c38 }); k.box('metal', s.x, 0.66, s.z, 0.84, 0.05, 0.66, { color: 0x6a6470 }); for (const a of [-0.24, 0.24]) for (const b of [-0.33, 0.33]) k.ball('metal', s.x + a, 0.03, s.z + b, 0.12, { color: 0x4a4650 }); for (let i = 0; i < 6; i++) k.prop('rp_Mineral', s.x + k.R(-0.25, 0.25), s.z + k.R(-0.16, 0.16), { h: 0.26, y: 0.6, yaw: k.r() * TAU, tint: 0xffc060 }); },
  anvil: (k, s) => { k.lathe('wood', s.x, 0, s.z, [[0.28, 0], [0.26, 0.4], [0.001, 0.4]], { color: 0x7a5030 }); k.box('metal', s.x, 0.4, s.z, 0.34, 0.12, 0.22, { color: 0x5a5664 }); k.box('metal', s.x, 0.52, s.z, 0.72, 0.16, 0.26, { color: 0x7a7684 }); },
  furnaceCold: (k, s) => { k.box('brick', s.x, 0, s.z + 0.05, 0.96, 1.1, 0.84, { color: 0x9a7a72 }); k.box('stone', s.x, 1.1, s.z + 0.05, 1.06, 0.12, 0.94, { color: 0x7a686a }); k.box('brick', s.x, 1.2, s.z + 0.12, 0.5, 0.8, 0.5, { color: 0x9a7a72 }); k.box('plain', s.x, 0.2, s.z - 0.375, 0.5, 0.46, 0.02, { color: 0x120a0c }); },
  furnace: (k, s) => { OBJECTS.furnaceCold(k, s); k.box('glow', s.x, 0.22, s.z - 0.39, 0.44, 0.4, 0.02, { color: 0xff8030, shadow: false }); k.fire(s.x, 0.26, s.z - 0.4, 0.34, 0xff8030, s.near); k.lamp(s.x, 0.7, s.z - 0.8, 0xff8038, 2, 7, 0.12); k.halo(s.x, 0.5, s.z - 0.5, 0xff7028, 1.6, 0.4, s.near); },
  bellows: (k, s) => { k.box('wood', s.x, 0, s.z, 0.8, 0.12, 0.9, { color: 0x7a5030 }); for (let i = 0; i < 4; i++) k.box('cloth', s.x, 0.12 + i * 0.12, s.z, 0.66 - (i % 2) * 0.08, 0.12, 0.76 - (i % 2) * 0.08, { color: 0xa05a3a }); k.box('wood', s.x, 0.6, s.z, 0.76, 0.1, 0.86, { color: 0x9a6a40 }); k.box('metal', s.x, 0.3, s.z + 0.5, 0.14, 0.14, 0.3, { color: 0x6a6470 }); },
  bellowsLit: (k, s) => { OBJECTS.bellows(k, s); k.lamp(s.x, 1, s.z, 0xff9040, 1.4, 6, 0.1); k.halo(s.x, 0.8, s.z, 0xff9040, 1.5, 0.45, s.near); },
  mirror: (k, s) => { k.lathe('metal', s.x, 0, s.z, [[0.3, 0], [0.24, 0.08], [0.06, 0.16], [0.06, 0.6]], { color: 0x8a7a60 }); k.box('metal', s.x, 0.6, s.z, 0.86, 0.96, 0.08, { color: 0xc8a860, yaw: 0.5 }); k.box('smooth', s.x - 0.022, 0.67, s.z - 0.04, 0.72, 0.82, 0.03, { color: 0x98a8c8, yaw: 0.5 }); },
  mirrorLit: (k, s) => { k.lathe('metal', s.x, 0, s.z, [[0.3, 0], [0.24, 0.08], [0.06, 0.16], [0.06, 0.6]], { color: 0x8a7a60 }); k.box('metal', s.x, 0.6, s.z, 0.86, 0.96, 0.08, { color: 0xffe090, yaw: -0.5 }); k.box('glow', s.x + 0.022, 0.67, s.z - 0.04, 0.72, 0.82, 0.03, { color: 0xfff4d0, yaw: -0.5, shadow: false }); k.lamp(s.x, 1.2, s.z - 0.3, 0xfff0c0, 1.6, 7); k.halo(s.x, 1.05, s.z, 0xfff0c0, 2, 0.5, s.near); },
  biglamp: (k, s) => { k.lathe('stone', s.x, 0, s.z, [[0.44, 0], [0.4, 0.14], [0.16, 0.26], [0.13, 1.1], [0.4, 1.36], [0.42, 1.48], [0.3, 1.44]], { color: 0x6a6090, sides: 10 }); },
  biglampLit: (k, s) => { OBJECTS.biglamp(k, s); k.fire(s.x, 1.5, s.z, 0.75, 0xffd890, s.near); k.lamp(s.x, 2, s.z, 0xffe0a0, 2.8, 11, 0.06); k.halo(s.x, 1.8, s.z, 0xffe0a0, 3.4, 0.45, s.near); },
  gloom: (k, s) => { let left = k.r() * 200; k.tick((dt) => { if ((left -= dt) > 0) return; left = 160; if (s.near()) k.puff({ pos: [s.x + Math.random() * 0.8 - 0.4, 0.2 + Math.random() * 1.3, s.z + Math.random() * 0.6 - 0.3], vel: [0, 0.2, 0], life: 1900, size: 0.8, size1: 1.2, color: 0x120a24, alpha: 0.62, tex: 'smoke', add: false, fadeIn: 0.3, spin: 0.5 }); }); },
  banner: (k, s) => { const c = s.map.theme === 'dusk' || s.map.theme === 'ash' ? 0x6a2c70 : 0x3a62b0; k.box('wood', s.x, 0, s.z + 0.1, 0.09, 2.2, 0.09, { color: 0x6a4a30 }); k.box('wood', s.x, 2.1, s.z + 0.04, 0.86, 0.07, 0.07, { color: 0x6a4a30 }); k.box('cloth', s.x, 0.85, s.z, 0.72, 1.26, 0.03, { color: c }); k.box('cloth', s.x, 1.25, s.z - 0.02, 0.3, 0.3, 0.02, { color: 0xf0c860 }); },
  armsrack: (k, s) => { k.prop('hx_weaponrack', s.x, s.z, { w: 0.95, yaw: Math.PI, centre: true }); for (const e of [-0.2, 0.05, 0.3]) { k.box('metal', s.x + e, 0.12, s.z - 0.08, 0.06, 0.95, 0.03, { color: 0xd0d0dc, tilt: 0.18 }); k.box('metal', s.x + e, 0.32, s.z - 0.14, 0.2, 0.05, 0.05, { color: 0xc09040, tilt: 0.18 }); } },
  chainheap: (k, s) => { for (let i = 0; i < 26; i++) { const a = k.r() * TAU, r = k.R(0, 0.4); k.lathe('metal', s.x + Math.sin(a) * r, (0.42 - r) * k.R(0.2, 1), s.z + Math.cos(a) * r, [[0.1, 0], [0.1, 0.05], [0.06, 0.05], [0.06, 0]], { color: 0x6c6880, sides: 6, stretch: [1.3, 0.8], yaw: a }); } },

  // ------------------------------------------------------------ the world map's places
  town: (k, s) => {
    const red = (s.cx + s.cy) % 2 === 0;
    const c = red ? 'red' : 'blue';
    k.prop(`hx_building_church_${c}`, s.x + 0.1, s.z + 0.42, { h: 1.45, yaw: Math.PI });
    k.prop(`hx_building_home_B_${c}`, s.x - 0.58, s.z + 0.14, { h: 0.95, yaw: Math.PI + 0.5 });
    k.prop(`hx_building_home_A_${c}`, s.x + 0.66, s.z + 0.1, { h: 0.78, yaw: Math.PI - 0.5 });
    k.prop(`hx_building_windmill_${c}`, s.x - 0.72, s.z + 0.72, { h: 1.2, yaw: Math.PI + 0.3 });
    k.lamp(s.x, 0.8, s.z - 0.2, 0xffc880, 0.7, 3);
  },
  hamlet: (k, s) => { k.prop('hx_building_home_A_red', s.x - 0.4, s.z + 0.3, { h: 0.8, yaw: Math.PI + 0.4 }); k.prop('hx_building_home_B_red', s.x + 0.45, s.z + 0.35, { h: 1.05, yaw: Math.PI - 0.4 }); k.prop('hx_building_blacksmith_red', s.x - 0.1, s.z + 0.9, { h: 0.95, yaw: Math.PI }); smokeAt(k, s.x - 0.1, 1, s.z + 0.9); },
  castle: (k, s) => { k.prop('hx_building_castle_blue', s.x, s.z + 0.55, { h: 3.8, yaw: Math.PI, tint: 0x6a5e90 }); k.halo(s.x, 1.8, s.z, 0x9060ff, 4, 0.25, s.near); k.lamp(s.x, 1.8, s.z - 0.8, 0xa070ff, 1.6, 6, 0.05); },
  caveIcon: (k, s) => caveMouth(k, s),
  towerIcon: (k, s) => { k.prop('hx_building_tower_A_blue', s.x, s.z + 0.35, { h: 3.1, yaw: Math.PI }); for (let i = 0; i < 5; i++) k.prop(k.pick(ROCKS), s.x + k.R(-0.7, 0.7), s.z + 0.5 + k.R(-0.1, 0.4), { w: 0.5, yaw: k.r() * TAU }); },
  lighthouseIcon: (k, s) => { k.lathe('plaster', s.x, 0, s.z + 0.2, [[0.4, 0], [0.26, 1.7]], { color: 0xf4ece0, sides: 14 }); k.lathe('plain', s.x, 0.55, s.z + 0.2, [[0.366, 0], [0.33, 0.45]], { color: 0xd84a40, sides: 14 }); k.lathe('metal', s.x, 1.7, s.z + 0.2, [[0.36, 0], [0.36, 0.08], [0.2, 0.08]], { color: 0x4a4650 }); k.lathe('glow', s.x, 1.78, s.z + 0.2, [[0.18, 0], [0.18, 0.3]], { color: 0xffe8a0 }); k.lathe('smooth', s.x, 2.08, s.z + 0.2, [[0.27, 0], [0.01, 0.3]], { color: 0xd84a40 }); k.halo(s.x, 1.95, s.z + 0.1, 0xffe090, 2, 0.4, s.near); },
  woodIcon: (k, s) => { for (const [x, z] of [[-0.6, 0.3], [0.6, 0.35], [-0.3, 0.75], [0.35, 0.8], [0, 0.95]]) k.prop('lt_CommonTree_3', s.x + x, s.z + z, { h: k.R(1.4, 1.8), tint: 0x88b890, yaw: k.r() * TAU, wind: 0.01 }); k.box('plain', s.x, 0, s.z + 0.55, 0.5, 0.7, 0.3, { color: 0x0c1410 }); },
  forgeIcon: (k, s) => { k.prop('hx_building_blacksmith_red', s.x, s.z + 0.4, { h: 1.5, yaw: Math.PI }); smokeAt(k, s.x, 1.5, s.z + 0.4); k.lamp(s.x, 0.7, s.z - 0.3, 0xff8038, 1.5, 4, 0.1); },
  craterIcon: (k, s) => { k.lathe('plain', s.x, 0, s.z + 0.2, [[0.85, 0], [0.5, 0.55], [0.36, 0.5], [0.2, 0.2], [0.001, 0.2]], { color: 0x9a6450, sides: 9, smooth: false }); k.halo(s.x, 0.6, s.z + 0.2, 0xffb060, 1.6, 0.4, s.near); },
  quietIcon: (k, s) => { k.prop('hx_building_home_B_blue', s.x, s.z + 0.3, { h: 1.25, yaw: Math.PI, tint: 0xc8c0d8 }); k.prop('lt_DeadTree_1', s.x + 0.7, s.z + 0.4, { h: 1.4, tint: 0xb0a0b0 }); },
  coveIcon: (k, s) => { caveMouth(k, s); k.prop('sh_Boat', s.x + 0.7, s.z - 0.2, { w: 0.7, yaw: 1 }); },
  mirrorIcon: (k, s) => { caveMouth(k, s); crystals(k, s.x + 0.6, s.z + 0.1, 1.3, 0xc8b0ff, s.near, 1); },
  blackglass: (k, s) => { for (let i = 0; i < 4; i++) k.prop('rp_Crystal3', s.x + k.R(-0.35, 0.35), s.z + k.R(-0.3, 0.3), { h: k.R(0.7, 1.4), tint: 0x3a3048, yaw: k.r() * TAU, tilt: k.R(-0.3, 0.3), centre: true, boost: 1 }); },
};
function smokeAt(k: Kit, x: number, y: number, z: number) {
  let left = 0;
  k.tick((dt) => { if ((left -= dt) > 0) return; left = 600; k.puff({ pos: [x, y, z], vel: [0.12, 0.35, 0], life: 3000, size: 0.2, size1: 0.7, color: 0xb0a8a8, alpha: 0.3, tex: 'smoke', add: false, fadeIn: 0.2 }); });
}
function caveMouth(k: Kit, s: Spot) {
  const c = s.map.kind === 'world' ? ({ ash: 0x7a6460, moor: 0x8a84a0, kiln: 0xb08070 } as Record<string, number>)[s.at(0, 0)?.base ?? ''] ?? 0xb0aeb4 : 0xb0aeb4;
  k.prop('mg_Rock_Medium_3', s.x, s.z + 0.72, { w: 2, h: undefined, yaw: 0.2, tint: c, y: -0.05, boost: 1.7 });
  for (const e of [-1, 1]) k.prop('mg_Rock_Medium_2', s.x + e * 0.6, s.z + 0.32, { w: 0.85, yaw: e, tint: c, boost: 1.7 });
  k.prop('mg_Rock_Medium_1', s.x, s.z + 0.45, { w: 1.25, y: 0.62, yaw: 2, tint: c, boost: 1.7 });
  k.box('plain', s.x, 0, s.z + 0.22, 0.62, 0.78, 0.4, { color: 0x05040a, shadow: false });
}

/** Objects whose neighbouring tiles make one thing. */
export const MERGE = new Set(['table', 'counter', 'bed', 'shelf', 'hedge']);
/** Those that aren't walked around but lie flat or hang: no shade at their foot. */
export const LIGHT = new Set(['rails', 'railsH', 'stairsDown', 'arch', 'gloom', 'tentflap', 'door', 'boat']);
