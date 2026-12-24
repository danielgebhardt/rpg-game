/** The battle grounds themselves: one builder per place. The fight stands on x 6..15, z 8..14; the camera looks north over it. */
import type { MapDef, MapKind, Theme } from '../core/data/maps';
import type { Kit, Sky } from './arenakit';
import type { Weather } from './gfx/air';
import { bush, crystal, flat, tuft } from './gfx/props';
import { glowcap } from './gfx/build';
import { clamp, hash2 } from './gfx/noise';
import type { Mood } from './gfx/stage';

export interface Place {
  kind: MapKind;
  theme?: Theme;
  /** the map's character for a tile, where it isn't plain ground */
  tile?: (x: number, z: number) => string | null;
  mood: Partial<Mood>;
  air?: [Weather, number][];
  /** other textures for the ground tiles */
  ground?: Record<string, string>;
  /** the light over the fight: colour and power */
  key?: [number, number];
  /** the sky at night, for places that lie outdoors */
  night?: Sky;
  build: (k: Kit, night: boolean) => void;
}

const scatter = (chars: [string, number][], seed = 1) => (x: number, z: number) => {
  for (const [c, n] of chars) if (hash2(x, z, c.charCodeAt(0) + seed) < n) return c;
  return null;
};
const NIGHTSKY: Sky = { top: 0x0c1434, mid: 0x1c2c5c, low: 0x3a5084, sun: [-3.2, 7.2, 0.62, 3.2], sunColor: 0xc8d8ff, stars: 1, clouds: { cover: 0.56, size: 0.32, speed: 0.02, light: 0x5a6c9c, dark: 0x1c2848 }, ridges: [{ kind: 1, y: 3, amp: 2.8, freq: 0.5, color: 0x24386a }, { kind: 0, y: 2.6, amp: 1.6, freq: 0.5, color: 0x182848 }, { kind: 2, y: 1.8, amp: 1.5, freq: 0.9, color: 0x101c30 }] };

/** a tuft-covered floor edge */
const weeds = (k: Kit, tex: string, n: number, seed: number, s = 0.42) => k.strew(n, seed, [1, 20, 2, 17], (x, z, i, r) => tuft(k.c, tex, x, z, s + r * 0.25, i));
/** boulders at the near corners, out of focus, to look past */
function frame(k: Kit, tex: string, seed = 3, s = 1) {
  const m = k.m(tex);
  for (const [x, z, q] of [[4.4, 16.6, 0.9], [5.6, 17.4, 0.6], [16.6, 16.8, 0.8], [15.4, 17.6, 0.5]]) k.g.rock(m, x, 0, z, 0.9 * q * s, 0.7 * q * s, 0.7 * q * s, seed + x, 1);
}
const VAULT = (y: number) => clamp(0.6 + y * 0.3, 0, 1) * clamp(1.28 - y * 0.11, 0.3, 1);

/** windmill on the hill: the sails turn */
function windmill(k: Kit, x: number, z: number, s: number, night: boolean) {
  const y = k.c.h(x, z) - 0.1;
  k.g.push(x, y, z, 0.25, s);
  k.g.lathe(k.m('plaster'), 0, 0, 0, [[1.05, 0], [0.85, 1.4], [0.68, 2.7]], 10, { uvW: 5 });
  k.g.lathe(k.m('base'), 0, 0, 0, [[1.12, 0], [1.1, 0.4], [1.02, 0.42]], 10, { uvW: 5 });
  k.g.lathe(k.m('thatch'), 0, 2.7, 0, [[0.86, 0], [0.5, 0.6], [0.02, 1.0]], 10, { uvW: 4 });
  k.box(k.m('timber'), 0, 0, 1.0, 0.44, 0.9, 0.12);
  k.box(flat(0x402810, night ? 0xffb050 : 0x503410), 0.1, 1.55, 0.8, 0.26, 0.32, 0.1);
  k.box(k.m('timber'), 0, 2.75, 0.75, 0.14, 0.14, 0.7);
  k.g.pop();
  k.sails(x + Math.sin(0.25) * 1.15 * s, y + 2.82 * s, z + Math.cos(0.25) * 1.15 * s, 2.1 * s);
}

function ruin(k: Kit, x: number, z: number, tex: string, s = 1, moss?: string) {
  const m = k.m(tex);
  for (const [d, h] of [[-1, 3.1], [1, 3.1]]) {
    for (let y = 0; y < h; y += 0.55) k.g.box(m, x + d * 1.15 * s + (hash2(y * 9, d) - 0.5) * 0.06, y * s, z, 0.72 * s, 0.56 * s, 0.7 * s, { uvJ: y });
    k.box(m, x + d * 1.15 * s, 3.25 * s, z, 0.95 * s, 0.2 * s, 0.85 * s);
  }
  for (let i = 0; i <= 6; i++) {
    if (i === 5) continue;
    const a = Math.PI * (i / 6);
    k.g.push(x + Math.cos(a) * 1.15 * s, (3.45 + Math.sin(a) * 0.95) * s, z, 0, 1, 0, a - Math.PI / 2);
    k.g.box(m, 0, 0, 0, 0.62 * s, 0.5 * s, 0.6 * s);
    k.g.pop();
  }
  for (let i = 0; i < 4; i++) k.g.rock(m, x + (hash2(i, 3) - 0.5) * 3 * s, k.c.h(x, z), z + 0.8 + hash2(i, 4) * 0.5, 0.24, 0.2, 0.2, i, 1);
  if (moss) for (let i = 0; i < 12; i++) tuft(k.c, moss, x + (hash2(i, 5) - 0.5) * 3.4 * s, z + 0.5 + hash2(i, 6) * 0.4, 0.5, i);
}

const DUNGEON: Partial<Mood> = { lantern: 0, fogNear: 7, fogFar: 40, cloud: 0, vignette: 0.42, exposure: 1.15 };

export const PLACES: Record<string, Place> = {
  // ------------------------------------------------------------------ outdoors
  field: {
    kind: 'town', tile: scatter([[',', 0.3], ['*', 0.1]]), mood: { fogNear: 8, fogFar: 44, fog: 0xc8dce8, sunPower: 3.2 }, night: NIGHTSKY,
    build(k, night) {
      k.sky(night ? NIGHTSKY : { top: 0x3a80d0, mid: 0x7ab8ea, low: 0xe4eed8, sun: [-3.4, 8.0, 0.0, 4], sunColor: 0xfff0b8, clouds: { cover: 0.47, size: 0.3, speed: 0.025, light: 0xffffff, dark: 0xa4bcd8 }, ridges: [{ kind: 1, y: 2.6, amp: 3.0, freq: 0.55, color: 0x7e9cc4, snow: 0.8 }, { kind: 0, y: 2.7, amp: 1.7, freq: 0.6, color: 0x78a878 }, { kind: 2, y: 1.9, amp: 1.4, freq: 0.9, color: 0x3e7440 }] }, -6.5);
      windmill(k, 12.3, -2.2, 1.05, night);
      for (const [x, z, s, t] of [[3.2, 3.2, 1.35, 'tree'], [5.4, 1.4, 1.25, 'tree'], [1.6, 5.2, 1.2, 'pine'], [7.2, -0.6, 1.0, 'tree'], [2.2, 0.2, 1.3, 'pine'], [17.4, 3.0, 1.35, 'tree'], [15.6, 1.0, 1.2, 'tree'], [19.4, 5.4, 1.2, 'tree'], [18.4, 0.2, 1.4, 'pine'], [-0.6, 3, 1.4, 'tree'], [21.4, 2, 1.4, 'tree']] as const) k.tree(t, x, z, s);
      for (let x = 6.5; x < 16; x += 1) if (x < 10 || x > 12) k.rail(x, 3.4 + Math.sin(x) * 0.12, 1);
      for (const [x, z, s] of [[4.6, 5.6, 1.2], [15.8, 4.8, 1.1], [6.4, 4.4, 0.8], [17.2, 7, 1.2], [3.2, 8.4, 1.1]]) bush(k.c, x, z, s, x * 7 + z);
      k.prop('boulder', 14.2, 4.6);
      weeds(k, 'tuftF', 60, 4);
      weeds(k, 'tuftA', 90, 5, 0.55);
      if (!night) k.shaft(5.2, 9, 2.5, 2.4, 0.42, 0xfff0c0, 0.1), k.shaft(8.4, 9, 1.4, 1.6, 0.42, 0xfff0c0, 0.08);
      else k.mist(0x5a78b0, 0.22, [4, 1], 1.6);
    },
  },
  siege: {
    kind: 'town', tile: scatter([[',', 0.15], [':', 0.12]]), air: [['embers', 1], ['ash', 0.7]],
    mood: { sun: 0xffb080, sunPower: 1.7, sky: 0x5a4a88, ground: 0x4a2a20, ambient: 1.0, fog: 0x6a3428, back: 0x2a1420, fogNear: 6, fogFar: 34, lantern: 0, bloom: 0.7, cloud: 0.2 },
    key: [0xffb070, 16],
    build(k) {
      k.sky({ top: 0x140c28, mid: 0x3c1c3c, low: 0xc0502a, sun: [3, 1.5, 0, 6], sunColor: 0xff7030, clouds: { cover: 0.38, size: 0.3, speed: 0.05, light: 0xa04a3a, dark: 0x2a1428 }, ridges: [{ kind: 0, y: 2.6, amp: 1.8, freq: 0.5, color: 0x3a1c34 }, { kind: 3, y: 2.0, amp: 1.7, freq: 0.7, color: 0x24101c, seed: 3 }, { kind: 2, y: 1.5, amp: 1.2, freq: 0.8, color: 0x180c16 }] });
      for (const [x, z, s] of [[4.2, 0.6, 1.5], [9.6, -0.8, 1.2], [15.6, 0.4, 1.7]]) {
        const y = k.c.h(x, z);
        k.box(k.m('plaster', { color: 0x8a7a74 }), x, y - 0.3, z, 2.4 * s, 1.5 * s, 1.6);
        for (const d of [-1.15, -0.4, 0.4, 1.15]) k.box(k.m('timber'), x + d * s, y - 0.3, z + 0.82, 0.14, 1.6 * s, 0.1);
        for (let i = 0; i < 5; i++) k.limb(k.m('timber'), [x - 1.1 * s + i * 0.55 * s, y + 1.2 * s, z + 0.7], [x - 1.0 * s + i * 0.5 * s, y + (2.1 + (i % 2) * 0.4) * s, z], 0.08, 0.05);
        for (let i = 0; i < 4; i++) k.fire(x - 0.9 * s + i * 0.6 * s, y + (0.7 + hash2(i, x) * 0.9) * s, z + 0.95, 2.4 + hash2(i, z, 3) * 2, i % 2 ? 0xff7020 : 0xff9a30);
        k.glow(x, y + 1.6 * s, z + 1, 6 * s, 0xff6020, 0.28);
        k.lamp(x, 2.2, z + 2, 0xff6a20, 16, 9, 0.35);
      }
      for (let x = 5.5; x < 16.5; x += 1) if (hash2(x * 3, 1) > 0.35) k.rail(x, 4.2, hash2(x * 3, 2) > 0.5 ? 1 : 0);
      for (const [x, z] of [[4.2, 6], [16.4, 6.4], [6.4, 4.8]]) k.prop('barrel', x, z);
      k.prop('crate', 15.4, 5.2);
      k.tree('deadtree', 2.4, 4.6, 1.5);
      k.tree('deadtree', 18.6, 4.2, 1.6);
      k.mist(0x5a2c28, 0.4, [3, 5.5], 3);
    },
  },
  forest: {
    kind: 'town', tile: scatter([[',', 0.55], ['*', 0.08]]), air: [['fireflies', 0.8], ['motes', 1]],
    mood: { sunPower: 2.5, sun: 0xffe6a8, sunFrom: [-0.5, 0.8, 0.4], ambient: 1.05, sky: 0x9ac8b8, ground: 0x3a5a38, fog: 0x5a8a70, back: 0x2c4a3c, fogNear: 3, fogFar: 26, cloud: 0.8, lantern: 0 },
    build(k, night) {
      k.sky({ top: 0x16302a, mid: 0x2c5a48, low: 0x8cc49a, sun: [1.5, 5, 0, 4.4], sunColor: night ? 0x90b8ff : 0xe8f0a0, ridges: [{ kind: 2, y: 4.6, amp: 4, freq: 0.5, color: 0x4a8a6c }, { kind: 2, y: 3.0, amp: 3.6, freq: 0.6, color: 0x2c6250 }, { kind: 2, y: 1.6, amp: 2.6, freq: 0.8, color: 0x1c4438 }], power: night ? 0.45 : 1 }, -8);
      // old giants whose tops are out of sight
      for (const [x, z, r, s] of [[3.4, 3.4, 0.95, 1], [6.9, -0.4, 0.7, 0.7], [14.9, 1.3, 0.8, 0.8], [18.2, 4.6, 1.05, 1], [10.9, -2.6, 0.6, 0.5], [0.4, 0.4, 0.9, 0.7], [21.6, 0.4, 0.9, 0.7]]) {
        k.g.lathe(k.m('bark'), x, k.c.h(x, z) - 0.2, z, [[r * 1.9, 0], [r * 1.3, 0.35], [r, 1.1], [r * 0.86, 4], [r * 0.8, 11]], 11, { uvW: r * 6, shade: s, jitter: (a, y) => 1 + 0.13 * Math.sin(a * 5 + x + y * 0.2) });
        for (let i = 0; i < 4; i++) k.limb(k.m('bark'), [x + Math.cos(i * 1.7) * r * 0.9, 0.5, z + Math.abs(Math.sin(i * 1.7)) * r], [x + Math.cos(i * 1.7) * r * 2.5, -0.1, z + Math.abs(Math.sin(i * 1.7)) * r * 1.9], r * 0.3, 0.06, 5);
        for (let i = 0; i < 9; i++) tuft(k.c, 'tuftMoss', x + Math.cos(i) * r * 1.6, z + Math.abs(Math.sin(i)) * r * 1.5 + 0.2, 0.55, i, s);
        if (z > 2) for (let i = 0; i < 3; i++) glowcap(k.c, x + (i - 1) * r * 0.9, z + r * 1.4 + 0.1, 0.8 + (i % 2) * 0.5, [0x60ffd0, 0xa0ff80, 0x70c8ff][i], i * 7 + 2, i === 1);
      }
      for (const [x, z, s, t] of [[9.4, 0.4, 0.9, 'tree'], [12.8, -0.6, 1.1, 'pine'], [5.0, 0.6, 1.1, 'pine'], [16.8, 0.6, 1.1, 'pine'], [8.6, -3, 1.3, 'tree'], [13.4, -3.4, 1.3, 'tree']] as const) k.tree(t, x, z, s);
      // a fallen log
      k.g.push(13.4, 0.3, 4.4, 0.18, 1, 0, Math.PI / 2 - 0.04);
      k.g.lathe(k.m('bark'), 0, -1.7, 0, [[0.4, 0], [0.42, 1], [0.34, 3.4], [0.2, 3.42], [0.18, 3.2]], 10, { uvW: 3 });
      k.g.pop();
      for (let i = 0; i < 9; i++) tuft(k.c, 'tuftMoss', 11.8 + i * 0.36, 4.75, 0.42, i);
      for (const [x, z, s] of [[5.4, 5.6, 1.1], [7.6, 3.6, 1], [16.2, 6.6, 1.1], [10.2, 3.0, 0.9], [4, 9, 1]]) bush(k.c, x, z, s, x + z * 9, 'leafC');
      weeds(k, 'tuftA', 120, 7, 0.6);
      for (const [x, w, a] of [[6.4, 1.2, 0.3], [8.6, 0.7, 0.24], [11.2, 1.6, 0.34], [14.2, 0.8, 0.22]]) k.shaft(x, 9.4, 1.6 + (x % 2), w, 0.34, night ? 0x90b0ff : 0xe8f8a8, a * 0.6);
      k.mist(0x9cd0b0, 0.3, [-1.5, 1.6, 4.6], 2.4);
    },
  },
  ash: {
    kind: 'town', theme: 'ash', tile: (x, z) => (z === 5 && x > 1 && x < 8) || (z === 4 && x > 2 && x < 10) || (x < 3 && z > 5 && z < 9) ? 'L' : null, air: [['ash', 1], ['embers', 0.8]],
    mood: { sun: 0xffc090, sunPower: 2.7, sunFrom: [-0.55, 0.7, 0.45], sky: 0x8a7890, ground: 0x6a3a28, ambient: 1.15, fog: 0x7a4438, back: 0x3a201e, fogNear: 6, fogFar: 40, cloud: 0.3 },
    build(k) {
      k.sky({ top: 0x201420, mid: 0x5a2c30, low: 0xd8703a, sun: [1.6, 5.4, 0, 3.4], sunColor: 0xff7428, clouds: { cover: 0.42, size: 0.26, speed: 0.03, light: 0x9a5444, dark: 0x2c1a22 }, ridges: [{ kind: 1, y: 2.0, amp: 2.6, freq: 0.5, color: 0x5c2c30 }, { kind: 1, y: 1.4, amp: 2.4, freq: 0.8, color: 0x38191e, seed: 40 }, { kind: 1, y: 0.8, amp: 1.6, freq: 1.4, color: 0x20101a }] });
      k.volcano(11.6, 6.0, -5.2);
      const R = k.m('lavaRock');
      for (const [x, z, h, l] of [[2.6, 2.6, 3.4, 0.2], [4.0, 1.8, 2.3, 0.35], [17.6, 3.2, 3.8, -0.2], [16.2, 2.2, 2.4, -0.4], [19.2, 5.4, 3.0, -0.15], [1.2, 6, 3, 0.2], [9.2, 0.8, 1.6, 0.2], [14.0, 0.6, 1.8, -0.2]]) {
        k.g.push(x, k.c.h(x, z) - 0.2, z, x, 1, 0, l);
        k.g.lathe(R, 0, 0, 0, [[0.95, 0], [0.7, h * 0.3], [0.42, h * 0.7], [0.03, h]], 7, { jitter: (a, y) => 0.75 + 0.5 * hash2(Math.round(a * 3), Math.round(y * 2), Math.round(x)) });
        k.g.pop();
      }
      k.tree('deadtree', 6.2, 2.4, 1.5);
      k.tree('deadtree', 14.9, 4.6, 1.35);
      k.tree('deadtree', 18.4, 8.6, 1.4);
      k.strew(16, 3, [1, 20, 5.4, 17], (x, z, i, r) => k.g.rock(R, x, 0, z, 0.2 + r * 0.35, 0.18 + r * 0.3, 0.2 + r * 0.25, i, 1));
      weeds(k, 'tuftDry', 26, 6, 0.4);
      k.lamp(5.5, 1.0, 5.6, 0xff6020, 14, 8, 0.2);
      k.glow(5.5, 0.4, 4.6, 6, 0xff5010, 0.3);
      k.mist(0x8a4a38, 0.34, [0, 3], 2.6);
      frame(k, 'lavaRock');
    },
  },
  caldera: {
    kind: 'cave', theme: 'ash', tile: (x, z) => (z < 6 && z > 3 && x > 8 && x < 15) || (x > 17 && z < 12) ? 'L' : null, air: [['embers', 1.2], ['ash', 0.4]],
    mood: { ...DUNGEON, sun: 0xffc8a0, sunPower: 1.9, sky: 0x9a6070, ground: 0x7a2c14, ambient: 1.25, fog: 0x3c1410, back: 0x1c0806 }, key: [0xffc890, 22],
    build(k) {
      k.crag('lavaRock', -1.6, { seed: 8, hole: () => false, shade: (x, y) => clamp(0.9 - Math.abs(x - 11.5) * 0.09, 0.25, 1) * clamp(1.2 - y * 0.13, 0.2, 1), color: 0xffb0a0 });
      k.crag('slagFace', 2.6, { seed: 5, hole: (x, y) => Math.abs(x - 11.6) < 3.1 - Math.max(0, y - 3.4) * 1.1 && y < 6.2 });
      k.fall(11.4, -0.9, 1.5, -0.3, 8.6, true);
      k.fall(14.0, -0.5, 0.6, -0.3, 6.2, true);
      k.fall(3.9, 3.5, 0.45, -0.3, 5.4, true);
      for (const [x, z, l] of [[6.2, 3.6, 2.6], [15.4, 3.6, 3.2], [8.2, 3, 2], [17.4, 5, 2.4]]) k.spike('lavaRock', x, 8.6, z, l, 0.5, x), k.spike('lavaRock', x + 0.4, 0, z + 0.6, l * 0.45, 0.45, x + 3);
      k.strew(16, 9, [2, 17, 5.8, 17], (x, z, i, r) => k.g.rock(k.m('lavaRock'), x, 0, z, 0.2 + r * 0.3, 0.2 + r * 0.25, 0.2, i, 1));
      k.mist(0xa04020, 0.3, [2, 4.4], 2.4);
      frame(k, 'lavaRock');
    },
  },
  moor: {
    kind: 'town', theme: 'moor', tile: (x, z) => ((z === 5 || z === 6) && x > 11 && x < 18) || (x < 4 && z > 6 && z < 11) ? '~' : scatter([[',', 0.5], ['%', 0.1]])(x, z), air: [['fireflies', 1.2]],
    mood: { sun: 0xe8dcff, sunPower: 2.3, sunFrom: [0.3, 0.75, 0.5], sky: 0x9a98c8, ground: 0x5a5448, ambient: 1.15, fog: 0x7a7a9c, back: 0x4a4a68, fogNear: 4, fogFar: 32, cloud: 0.5, lantern: 0 },
    key: [0xffe0b8, 9],
    build(k) {
      k.sky({ top: 0x282a4c, mid: 0x5a5880, low: 0xc0a8a8, sun: [2.6, 6.3, 1.35, 3.6], sunColor: 0xe8e4d4, clouds: { cover: 0.45, size: 0.24, speed: 0.03, light: 0xa49cb4, dark: 0x4a4868 }, ridges: [{ kind: 0, y: 2.6, amp: 2.2, freq: 0.5, color: 0x6e6c90 }, { kind: 0, y: 2.2, amp: 1.6, freq: 0.6, color: 0x504e6c, seed: 11 }, { kind: 0, y: 1.0, amp: 1.7, freq: 0.7, color: 0x34323e }] });
      ruin(k, 7.6, 2.6, 'stone', 1.05, 'tuftMoor');
      for (const [x, z, s] of [[2.8, 3.6, 1.7], [17.6, 3.6, 1.9], [0.8, 1, 1.6], [13.6, -0.8, 1.3]]) k.tree('deadtree', x, z, s);
      for (const [x, z, s] of [[19.4, 1, 1.4], [4.4, -1, 1.3]]) k.tree('gnarl', x, z, s);
      for (const [x, z] of [[5.0, 5.2], [10.6, 4.2], [9.4, 5.2], [4.0, 6.8], [15.6, 3.8]]) k.prop('grave', x, z);
      k.strew(80, 6, [1, 20, 2.5, 16.5], (x, z, i, r) => tuft(k.c, r > 0.5 ? 'tuftReed' : 'tuftMoor', x, z, 0.5 + r * 0.45, i, 1, r > 0.5 ? 6 : 8));
      k.prop('lamp', 16.4, 7.2);
      k.mist(0xb8b8d8, 0.42, [-1, 2, 4.6, 6.8], 1.9);
    },
  },
  snow: {
    kind: 'town', theme: 'snow', tile: scatter([[',', 0.25]]), air: [['snow', 1.1]],
    mood: { sun: 0xffe4c4, sunPower: 2.1, sunFrom: [-0.7, 0.62, 0.42], sky: 0x88b0f0, ground: 0x7a8cb4, ambient: 0.95, fog: 0xa8c0e0, back: 0x90a8cc, fogNear: 7, fogFar: 40, exposure: 0.9, cloud: 0.35 },
    build(k, night) {
      const sky: Sky = { top: 0x2c5aa0, mid: 0x78a8dc, low: 0xf0dcd0, sun: [-2.8, 5.6, 0.0, 3.6], sunColor: 0xffe0b0, clouds: { cover: 0.5, size: 0.28, speed: 0.03, light: 0xfff4ec, dark: 0x98b0d4 }, ridges: [{ kind: 1, y: 2.6, amp: 4.4, freq: 0.45, color: 0x6e8cc0, snow: 2.4 }, { kind: 1, y: 1.8, amp: 3.0, freq: 0.7, color: 0x54709c, snow: 1.3, seed: 31 }, { kind: 2, y: 1.5, amp: 1.7, freq: 0.9, color: 0x3c5c78 }] };
      k.sky(night ? { ...NIGHTSKY, aurora: 1.1, ridges: sky.ridges, power: 0.6 } : sky);
      for (const [x, z, s] of [[3.0, 3.4, 1.5], [4.8, 1.4, 1.3], [1.2, 5.6, 1.4], [17.8, 3.4, 1.5], [16.0, 1.2, 1.25], [19.8, 6, 1.4], [7.0, -0.8, 1.1], [14.0, -1.2, 1.0], [0, 1.6, 1.5], [21, 2, 1.5]]) k.tree('snowpine', x, z, s);
      // standing stones under the snow
      for (const [x, z, h, l] of [[8.6, 3.0, 2.3, 0.05], [10.6, 2.2, 2.8, -0.04], [12.7, 3.0, 2.2, -0.08]]) {
        k.g.push(x, k.c.h(x, z) - 0.1, z, 0.2, 1, 0, l);
        k.g.box(k.m('mountain', { color: 0xc8d4ec }), 0, 0, 0, 0.75, h, 0.5);
        k.g.rock(k.m('snow'), 0, h - 0.02, 0, 0.5, 0.2, 0.36, x, 2);
        for (let i = 0; i < 3; i++) k.box(flat(0x3a6090, 0x3878b0), 0, 0.6 + i * 0.5, 0.26, 0.1 + (i % 2) * 0.16, 0.26, 0.02);
        k.g.pop();
        k.glow(x, 1.4, z + 0.4, 1.8, 0x60b0ff, 0.18);
      }
      for (const [x, z] of [[5.2, 5.2], [15.6, 5.2], [9.6, 3.8], [3.4, 8.6], [17.2, 8.4], [13.6, 4.2]]) k.prop('drift', x, z);
      weeds(k, 'tuftSnow', 34, 5, 0.45);
      k.mist(0xe0ecff, 0.3, [0, 3.4], 2);
      frame(k, 'snow', 3, 1.2);
    },
  },
  icecave: {
    kind: 'cave', theme: 'ice', air: [['snow', 0.25], ['motes', 1]],
    mood: { ...DUNGEON, sun: 0xe8f4ff, sunPower: 1.9, sky: 0x7ab8f0, ground: 0x3a5a90, ambient: 1.05, fog: 0x2c5a8c, back: 0x14304c }, key: [0xfff0dc, 14],
    build(k) {
      k.sky({ top: 0x1c4888, mid: 0x3c80bc, low: 0x8cc4e4, sun: [0.6, 4.6, 0, 2.6], sunColor: 0x90c8e8, ridges: [{ kind: 1, y: 2.0, amp: 3.4, freq: 0.6, color: 0x3c78b0, snow: 1.4 }] }, -5);
      k.crag('iceFace', -1.8, { seed: 4, hole: (x, y) => (x - 11) ** 2 / 6 + (y - 3.4) ** 2 / 8 < 1, shade: (_x, y) => clamp(1.1 - y * 0.08, 0.3, 1) });
      k.crag('iceFace', 2.8, { seed: 2, hole: (x, y) => Math.abs(x - 10.8) < 3.6 - Math.max(0, y - 3) * 0.9 && y < 6.6 });
      k.strew(20, 5, [4.5, 17, -0.6, 3.4], (x, _z, i, r) => k.spike('ice', x, 9.4 - r * 1.4, 1.2 + r * 2.2, 1.4 + r * 2.4, 0.2 + r * 0.2, i, 1.05));
      for (const [x, z, h] of [[6.0, 4.4, 2.2], [15.6, 4.2, 2.6], [4.6, 7, 1.7], [16.9, 7.4, 1.9], [8.4, 2.6, 1.3]]) {
        for (let i = 0; i < 5; i++) crystal(k.c, x + (i - 2) * 0.32, -0.05, z + (i % 2) * 0.3, h * (1 - Math.abs(i - 2) * 0.24), 0x68c0f8, (2 - i) * 0.24);
        k.glow(x, h * 0.4, z + 0.3, 3, 0x60c0ff, 0.26);
      }
      k.lamp(6.2, 1.4, 5.2, 0x60b8ff, 12, 7);
      k.lamp(15.6, 1.4, 5.2, 0x60b8ff, 12, 7);
      k.shaft(10.2, 9, 1.4, 2.2, 0.2, 0xc8f0ff, 0.34);
      k.shaft(12.6, 9, 0.6, 1.2, 0.2, 0xc8f0ff, 0.26);
      for (const [x, z] of [[9.4, 4], [13.2, 4.6], [3.4, 10]]) k.prop('drift', x, z);
      k.mist(0xa8d8ff, 0.3, [0.4, 3.6], 2);
      frame(k, 'ice');
    },
  },
  kiln: {
    kind: 'town', theme: 'kiln', tile: scatter([[',', 0.35]]), air: [['embers', 0.4], ['motes', 1]],
    mood: { sun: 0xffc898, sunPower: 2.8, sunFrom: [-0.62, 0.6, 0.45], sky: 0x9098d0, ground: 0x80604c, ambient: 1.05, fog: 0xd0a0a0, back: 0x886878, fogNear: 8, fogFar: 44, cloud: 0.3 },
    build(k, night) {
      const sky: Sky = { top: 0x40489c, mid: 0xb878a4, low: 0xffc890, sun: [-2.6, 4.5, 0.85, 3.6], sunColor: 0xffd090, clouds: { cover: 0.46, size: 0.22, speed: 0.02, light: 0xffc0a0, dark: 0x9068a0 }, ridges: [{ kind: 4, y: 3.4, amp: 0, freq: 1, color: 0x6070a8 }, { kind: 1, y: 1.6, amp: 3.0, freq: 0.5, color: 0x7a5078, seed: 9 }, { kind: 0, y: 1.6, amp: 1.0, freq: 1, color: 0x8a5c5c }] };
      k.sky(night ? { ...NIGHTSKY, ridges: sky.ridges, power: 0.7 } : sky);
      // bottle kilns, fire in their mouths
      for (const [x, z, s] of [[14.6, 0.6, 1.25], [17.6, 2.2, 1.0], [5.0, 0.2, 1.05]]) {
        const y = k.c.h(x, z) - 0.1;
        k.g.lathe(k.m('brick', { color: 0xe0a088 }), x, y, z, [[1.3 * s, 0], [1.42 * s, 0.9 * s], [1.15 * s, 2.0 * s], [0.6 * s, 3.1 * s], [0.42 * s, 4.2 * s], [0.5 * s, 4.3 * s], [0.36 * s, 4.32 * s]], 14, { uvW: 9 });
        for (const h of [0.5, 1.6, 2.7]) k.g.lathe(k.m('metal', { color: 0x7a6860 }), x, y + h * s, z, [[(h < 1 ? 1.4 : h < 2 ? 1.3 : 0.86) * s, 0], [(h < 1 ? 1.43 : h < 2 ? 1.26 : 0.8) * s, 0.12]], 14);
        k.box(flat(0x401000, 0xff7020), x - 0.1, y + 0.1, z + 1.34 * s, 0.6 * s, 0.62 * s, 0.14);
        k.box(k.m('base'), x - 0.1, y + 0.72 * s, z + 1.38 * s, 0.9 * s, 0.18, 0.2);
        k.glow(x - 0.1, y + 0.5, z + 1.6 * s, 3, 0xff7020, 0.42);
        k.lamp(x - 0.1, 0.9, z + 2.2 * s, 0xff7830, 10, 6, 0.25);
        k.puff(x, y + 4.3 * s, z);
      }
      for (const [x, z, s, t] of [[2.6, 3.6, 1.4, 'glasstree'], [8.2, -1.6, 1.0, 'glasspine'], [19.6, 5.6, 1.3, 'glasstree'], [1.0, 1.0, 1.4, 'glasspine'], [10.4, -2.6, 1.1, 'glasstree']] as const) k.tree(t, x, z, s);
      for (const [x, z, h] of [[4.6, 5.2, 1.2], [16.6, 6.4, 1.4], [8.4, 2.8, 0.9], [3.4, 9.4, 1]]) {
        for (let i = 0; i < 4; i++) crystal(k.c, x + (i - 1.5) * 0.3, 0, z + (i % 2) * 0.25, h * (1 - Math.abs(i - 1.5) * 0.25), 0x70e0c8, (1.5 - i) * 0.3);
        k.glow(x, 0.5, z + 0.3, 2.2, 0x70e8d0, 0.2);
      }
      for (const [x, z] of [[11.8, 3.4], [12.7, 3.6], [12.2, 4.2]]) k.prop('pot', x, z);
      weeds(k, 'tuftDry', 44, 8);
      k.mist(0xf0b8a8, 0.24, [0, 3], 2);
    },
  },
  vale: {
    kind: 'town', theme: 'vale', tile: scatter([[',', 0.4], ['*', 0.12]]), air: [['leaves', 1], ['motes', 0.7]],
    mood: { sun: 0xffc080, sunPower: 2.6, sunFrom: [-0.72, 0.55, 0.45], sky: 0x9088c4, ground: 0x7a5434, ambient: 1.05, fog: 0xc88c78, back: 0x6a4a58, fogNear: 7, fogFar: 42, cloud: 0.3 },
    build(k, night) {
      const sky: Sky = { top: 0x3c3470, mid: 0xa85c78, low: 0xffb060, sun: [-2.4, 4.8, 1.05, 4], sunColor: 0xffc878, clouds: { cover: 0.42, size: 0.2, speed: 0.015, light: 0xff9c78, dark: 0x704a80 }, ridges: [{ kind: 0, y: 2.7, amp: 2.0, freq: 0.5, color: 0x7e4a6c }, { kind: 0, y: 2.0, amp: 1.5, freq: 0.8, color: 0x6a3c4a, seed: 4 }, { kind: 2, y: 1.1, amp: 1.3, freq: 0.8, color: 0x4a2830 }] };
      k.sky(night ? { ...NIGHTSKY, ridges: sky.ridges, power: 0.7 } : sky);
      k.manor(12.4, 1.5, -5.4);
      for (const [x, z, s] of [[2.8, 3.2, 1.45], [4.9, 1.0, 1.2], [18.0, 3.4, 1.45], [16.4, 0.8, 1.2], [0.8, 6, 1.3], [20.4, 6.4, 1.3], [7.4, -2.2, 1.0]]) k.tree('goldtree', x, z, s);
      // rows of vines up the slope
      for (let r = 0; r < 4; r++) for (let x = 7.6; x < 16; x += 0.8) {
        const z = 2.6 - r * 1.35;
        const y = k.c.h(x, z);
        k.box(k.m('timber'), x, y, z, 0.07, 0.75, 0.07, 0.8);
        bush(k.c, x + 0.35, z, 0.62, x * 9 + r, 'leafGold', x % 1.6 < 0.8 ? 0x7a2a5a : undefined);
      }
      const W = k.m('base');
      for (let x = 4.4; x < 16.8; x += 0.62) if (x < 9.6 || x > 11.4) k.g.rock(W, x, k.c.h(x, 4), 4 + hash2(x * 9, 2) * 0.1, 0.36, 0.42 + hash2(x * 7, 1) * 0.12, 0.26, x * 3, 1), k.g.rock(W, x + 0.3, k.c.h(x, 4) + 0.44, 4, 0.33, 0.22, 0.22, x * 5, 1);
      for (const x of [9.5, 11.5]) k.box(k.m('stone'), x, 0, 4, 0.5, 1.3, 0.5), k.box(k.m('stone'), x, 1.3, 4, 0.66, 0.16, 0.66), k.g.rock(k.m('stone'), x, 1.65, 4, 0.22, 0.24, 0.22, 3, 2);
      for (const [x, z] of [[4.6, 5.6], [15.8, 5.4], [3.2, 9]]) k.prop('blackrose', x, z);
      k.prop('lamp', 16.6, 7.4);
      weeds(k, 'tuftGold', 110, 9, 0.5);
      k.mist(0xffb890, 0.24, [-0.6, 3.2], 2);
    },
  },
  coast: {
    kind: 'town', theme: 'coast', tile: (x, z) => (z < 5 && !(x < 4) ? '~' : z < 7 || hash2(x, z, 3) < 0.6 ? ':' : null),
    mood: { sun: 0xffecc8, sunPower: 2.8, sky: 0x98d0ff, ground: 0x9a9070, ambient: 1.0, fog: 0xbcdcec, back: 0x90c0d8, fogNear: 10, fogFar: 50, cloud: 0.4, exposure: 0.95 },
    build(k, night) {
      const sky: Sky = { top: 0x2a74c4, mid: 0x74bce8, low: 0xf4ecd4, sun: [-2.4, 6.2, 0.0, 4], sunColor: 0xfff0c0, clouds: { cover: 0.47, size: 0.24, speed: 0.03, light: 0xffffff, dark: 0x9cc0dc }, ridges: [{ kind: 1, y: 3.7, amp: 1.6, freq: 0.3, color: 0x90b0d0, seed: 6 }, { kind: 4, y: 3.7, amp: 0, freq: 1, color: 0x2c80a8 }] };
      k.sky(night ? { ...NIGHTSKY, ridges: sky.ridges } : sky, -8);
      const R = k.m('mountain');
      for (const [x, z, a, b] of [[2.2, 2.4, 1.7, 2.6], [3.6, 4.2, 1.0, 1.4], [17.8, 0.6, 1.5, 3.2], [16.4, 1.8, 0.7, 1.1], [19.4, 3, 1.4, 1.7]]) k.g.rock(R, x, -0.4, z, a, b, a * 0.8, x * 3, 2);
      const y = -0.3;
      k.g.rock(R, 13.2, y - 0.2, -4.4, 2.6, 1.7, 1.6, 9, 2);
      k.g.rock(R, 8.2, y - 0.4, -2.6, 0.9, 0.8, 0.7, 4, 2);
      for (let i = 0; i < 5; i++) k.g.lathe(k.m(i % 2 ? 'cloth' : 'linen'), 13.2, 0.9 + i * 0.78, -4.4, [[0.86 - i * 0.075, 0], [0.86 - (i + 1) * 0.075, 0.78]], 14);
      k.g.lathe(k.m('metal'), 13.2, 4.8, -4.4, [[0.7, 0], [0.7, 0.12], [0.1, 0.12]], 14);
      k.g.lathe(flat(0x806020, 0xffe090), 13.2, 4.92, -4.4, [[0.34, 0], [0.34, 0.6]], 10);
      k.g.lathe(k.m('roofRed'), 13.2, 5.5, -4.4, [[0.56, 0], [0.02, 0.6]], 12);
      k.glow(13.2, 5.2, -4, 3.4, 0xffe090, 0.4);
      k.tree('palm', 5.6, 4.6, 1.6);
      k.tree('palm', 3.0, 6.8, 1.3);
      k.prop('boat', 9.4, 5.6);
      for (const [x, z, h] of [[8.0, 3.8, 1.3], [8.9, 3.6, 1.0], [9.8, 3.4, 1.4]]) k.limb(k.m('timber'), [x, -0.8, z], [x + 0.05, h, z], 0.11, 0.09);
      k.strew(20, 6, [2, 19, 5.6, 17], (x, z, i, r) => (i % 3 ? k.g.rock(R, x, 0, z, 0.14 + r * 0.2, 0.12 + r * 0.16, 0.14, i, 1) : tuft(k.c, 'tuftReed', x, z, 0.7, i, 1, 6)));
      frame(k, 'mountain', 5);
    },
  },
  camp: {
    kind: 'town', theme: 'ash', air: [['ash', 0.6], ['embers', 0.8]],
    mood: { sun: 0xc0a8ff, sunPower: 1.7, sky: 0x6a5a98, ground: 0x4a3440, ambient: 1.1, fog: 0x4a3468, back: 0x1c1430, fogNear: 6, fogFar: 40, cloud: 0.3 }, key: [0xffc080, 20],
    build(k) {
      k.sky({ top: 0x0e0a24, mid: 0x35235c, low: 0x9a5478, sun: [0.6, 6.6, 0.95, 3], sunColor: 0xd8b0ff, stars: 0.7, clouds: { cover: 0.42, size: 0.26, speed: 0.04, light: 0x6c4a86, dark: 0x1c1236 }, ridges: [{ kind: 1, y: 2.2, amp: 2.6, freq: 0.6, color: 0x3a2858 }, { kind: 3, y: 2.0, amp: 3.6, freq: 0.6, color: 0x1e1434, seed: 5 }, { kind: 1, y: 0.8, amp: 1.4, freq: 1.2, color: 0x140e22 }] });
      const R = k.m('lavaRock');
      for (const [x, z, h] of [[2.6, 2.6, 3.2], [17.8, 2.8, 3.4], [4.3, 1.4, 2], [16.2, 1.2, 2.2], [1, 6, 2.6], [20, 6, 2.6]]) k.g.lathe(R, x, k.c.h(x, z) - 0.2, z, [[0.95, 0], [0.7, h * 0.3], [0.42, h * 0.7], [0.03, h]], 7, { jitter: (a, y) => 0.75 + 0.5 * hash2(Math.round(a * 3), Math.round(y * 2), Math.round(x)) });
      // the broken causeway's wall, with stakes and torches
      const W = k.m('keepFace', { color: 0xd8c8f0 });
      for (let x = 5; x < 16.6; x += 1.1) if (hash2(x * 5, 1) > 0.22) k.g.box(W, x, k.c.h(x, 3) - 0.1, 3 + hash2(x, 3) * 0.2, 1.04, 0.8 + hash2(x * 3, 2) * 0.9, 0.6);
      for (const [x, l] of [[4.6, 0.5], [6.8, 0.5], [13.4, -0.5], [15.6, -0.5]]) for (let i = 0; i < 3; i++) k.limb(k.m('timber'), [x + i * 0.35, -0.1, 5 + (i % 2) * 0.2], [x + i * 0.35 + l * 1.2, 1.5, 5.6], 0.08, 0.02);
      k.prop('torch', 9.2, 4.2);
      k.prop('torch', 12.0, 4.2);
      k.banner(10.6, 3.3, 2.6, 0.9, 1.7, 0x5a3a98, 0xe8c060);
      k.box(k.m('timber'), 10.6, 0, 2.5, 0.12, 3.4, 0.12);
      k.strew(14, 3, [1, 20, 5.4, 17], (x, z, i, r) => k.g.rock(R, x, 0, z, 0.2 + r * 0.35, 0.18 + r * 0.3, 0.2 + r * 0.25, i, 1));
      weeds(k, 'tuftDry', 24, 6, 0.4);
      k.mist(0x7a5a98, 0.34, [0, 3.6], 2.4);
      frame(k, 'lavaRock');
    },
  },

  // ------------------------------------------------------------------ under the ground
  cave: {
    kind: 'cave', air: [['spores', 1.2]],
    mood: { ...DUNGEON, sun: 0xa8c0ff, sunPower: 1.9, sky: 0x86a0e0, ground: 0x5a4640, ambient: 1.6, fog: 0x1a3c58, back: 0x0a1420, vignette: 0.45 }, key: [0xffc890, 32],
    build(k) {
      k.lamp(5.6, 3.4, 5.4, 0xffa060, 22, 8);
      k.lamp(16.2, 3.2, 5.6, 0xffa868, 18, 8);
      k.sky({ top: 0x081a2c, mid: 0x123c58, low: 0x2c7c90, sun: [1.0, 5.6, 0, 2.2], sunColor: 0x50b0b8, ridges: [{ kind: 1, y: 1.6, amp: 3.2, freq: 0.8, color: 0x0e3048 }] }, -5.4);
      k.crag('caveFace', -2.2, { seed: 6, hole: (x, y) => (x - 11.4) ** 2 / 3.6 + (y - 4.4) ** 2 / 11 < 1, shade: (_x, y) => clamp(0.95 - y * 0.08, 0.2, 1), color: 0xa8c8f0 });
      k.crag('caveFace', 2.6, { seed: 1, hole: (x, y) => Math.abs(x - 11.2) < 3.1 - Math.max(0, y - 4.4) ** 2 * 0.35 && y < 7.2 });
      k.fall(11.5, -1.4, 0.8, -0.2, 9.5, false, 0x70d0e0);
      k.caustics(11.4, 2.4, -0.9, 7, 5, 0x60d0d8, 0.35);
      k.shaft(10.4, 9, 0.6, 1.5, 0.16, 0x90e8f0, 0.3);
      k.strew(16, 5, [3.5, 18, 0, 3], (x, _z, i, r) => k.spike('caveFace', x, 9 - r, 1.4 + r * 2.4, 1.4 + r * 2.6, 0.24 + r * 0.22, i));
      for (const [x, z, h] of [[5.4, 3.9, 1.5], [6.2, 4.2, 0.8], [15.0, 3.8, 1.8], [15.8, 4.6, 1.0], [8.5, 3.1, 0.8], [3.6, 7.5, 1.4], [17.6, 8.2, 1.5]]) k.spike('caveFace', x, 0, z, h, 0.36, x, 1);
      const COL = [0x40ffd0, 0x58c8ff, 0xa0ff70];
      for (const [x, z, s, c] of [[4.6, 5.0, 1.4, 0], [7.2, 3.9, 1.0, 1], [14.2, 4.0, 1.3, 2], [16.2, 6, 1.5, 0], [3.8, 9.6, 1.2, 2], [17.2, 10.4, 1.2, 1], [12.9, 3.5, 0.8, 0]]) glowcap(k.c, x, z, s, COL[c], Math.floor(x * 9), true);
      for (const [x, z, h] of [[9.3, 3.2, 0.9], [16.9, 4.8, 1.3], [4.0, 6.2, 1.1]]) for (let i = 0; i < 4; i++) crystal(k.c, x + (i - 1.5) * 0.24, 0, z + (i % 2) * 0.2, h * (1 - Math.abs(i - 1.5) * 0.22), 0x60c8ff, (1.5 - i) * 0.32);
      weeds(k, 'tuftMoss', 44, 3, 0.36);
      k.strew(16, 9, [2, 19, 5, 17], (x, z, i, r) => k.g.rock(k.m('mountain'), x, 0, z, 0.14 + r * 0.26, 0.12 + r * 0.22, 0.16, i, 1));
      k.mist(0x3a90a8, 0.28, [0, 3.2], 2.2);
      frame(k, 'caveFace');
    },
  },
  grotto: {
    kind: 'cave', tile: (x, z) => (z > 2 && z < 6 && x > 7 && x < 16) || (x > 16 && z < 11) || (x < 4 && z > 8 && z < 14) ? '~' : null, air: [['spores', 0.6], ['motes', 1]],
    mood: { ...DUNGEON, sun: 0xc8f0ff, sunPower: 1.9, sky: 0x5ab0c8, ground: 0x3a4a48, ambient: 1.25, fog: 0x1c5464, back: 0x0a2430 }, key: [0xffd8a8, 20],
    build(k, night) {
      k.sky(night ? NIGHTSKY : { power: 0.5, top: 0x2c78b0, mid: 0x58a4c4, low: 0xd8c8a0, sun: [0.9, 4.0, 0, 3], sunColor: 0xc8a868, clouds: { cover: 0.58, size: 0.3, speed: 0.02, light: 0xd8e4e4, dark: 0x88b0c4 }, ridges: [{ kind: 1, y: 2.6, amp: 1.8, freq: 0.5, color: 0x5c88a4 }, { kind: 4, y: 3.0, amp: 0, freq: 1, color: 0x1c6c8c }] }, -5);
      k.crag('caveFace', 1.4, { seed: 9, hole: (x, y) => (x - 11.4) ** 2 / 9 + (y - 2.4) ** 2 / 12 < 1, color: 0xa8d0d0 });
      k.shaft(10.8, 6.4, -1, 4, 0.05, 0xfff0c8, 0.12, 0.9);
      k.caustics(5.6, 2.4, 3.0, 6, 5, 0x70f0e8, 0.45);
      k.caustics(16.4, 2.4, 3.0, 5, 5, 0x70f0e8, 0.4);
      k.strew(14, 5, [3, 18, 0, 3], (x, _z, i, r) => k.spike('caveFace', x, 9 - r, 2.2 + r * 1.6, 1.0 + r * 2.4, 0.24 + r * 0.2, i));
      for (const [x, z] of [[5.6, 5.0], [16.0, 6.6], [4.4, 7.2], [7.4, 4.0]]) k.prop('coral', x, z);
      for (const [x, z, r] of [[6.4, 3.6, 0.8], [14.6, 2.8, 0.9], [10.2, 3.6, 0.4], [3.6, 5, 1.1], [17.4, 5, 1]]) k.g.rock(k.m('caveFace', { color: 0xb0d0d0 }), x, -0.3, z, r, r * 1.1, r * 0.8, x, 2);
      for (const [x, z] of [[4.9, 6.0], [15.2, 5.8]]) glowcap(k.c, x, z, 1.2, 0x50e0ff, x * 3, true);
      weeds(k, 'tuftMoss', 24, 3, 0.36);
      k.mist(0x90e0e0, 0.24, [2.4], 1.6);
      frame(k, 'caveFace');
    },
  },
  mine: {
    kind: 'cave', air: [['motes', 1.2]],
    mood: { ...DUNGEON, sun: 0xb0b8f0, sunPower: 1.5, sky: 0x7a80b8, ground: 0x5a4030, ambient: 1.1, fog: 0x2a2434, back: 0x100c14 }, key: [0xffc078, 30],
    build(k) {
      k.crag('caveFace', -3.6, { seed: 12, shade: (x, y) => clamp(1 - Math.hypot(x - 11, y - 1.6) * 0.17, 0.12, 1), color: 0xffd0a0 });
      k.crag('caveFace', 2.4, { seed: 14, hole: (x, y) => Math.abs(x - 11) < 1.75 && y < 3.7 });
      const T = k.m('timber');
      const TH = k.m('timberH');
      // the mouth of the gallery, and the frames going back into it
      for (const [z, s] of [[3.0, 1], [1.2, 0.8], [-0.6, 0.6], [-2.2, 0.5]]) {
        for (const d of [-1.65, 1.65]) k.box(T, 11 + d, 0, z, 0.36, 3.5, 0.36, s);
        k.box(TH, 11, 3.45, z, 4.3, 0.38, 0.42, s);
        for (const d of [-1, 1]) k.limb(T, [11 + d * 1.6, 2.7, z + 0.1], [11 + d * 0.9, 3.5, z + 0.1], 0.1, 0.1);
      }
      // pit props along the wall
      for (const x of [4.2, 7.0, 15.0, 17.8]) k.box(T, x, 0, 3.4, 0.34, 6.2, 0.34), k.box(TH, x, 5.0, 3.3, 3.2, 0.3, 0.36, 0.7), k.limb(T, [x, 4.1, 3.5], [x + 0.9, 5.0, 3.5], 0.09, 0.09);
      for (let z = -3; z < 6.4; z += 0.5) k.box(TH, 11, 0.0, z, 1.35, 0.07, 0.2, 0.9);
      for (const d of [-0.45, 0.45]) k.box(k.m('metal', { color: 0xa89890 }), 11 + d, 0.06, 1.7, 0.09, 0.09, 9.4);
      k.prop('cart', 11, 4.9);
      for (const [x, y, z, p] of [[9.0, 2.9, 3.7, 13], [13.1, 2.9, 3.7, 13], [5.6, 3.8, 3.9, 10], [16.4, 3.8, 3.9, 10], [11, 2.8, -1.2, 9]]) {
        k.chain(x, y + 0.3, y + 1.6, z, 0.035);
        k.box(k.m('metal', { color: 0x4a4440 }), x, y + 0.26, z, 0.26, 0.06, 0.26);
        k.box(flat(0x402000, 0xffb450), x, y, z, 0.18, 0.26, 0.18);
        k.glow(x, y + 0.1, z + 0.1, 2.8, 0xffa040, 0.55);
        k.lamp(x, y, z + 0.4, 0xffa048, p, 8, 0.12);
      }
      for (const [x, z] of [[5.6, 4.4], [16.2, 4.6], [3.8, 6.8]]) k.prop('ore', x, z);
      for (const [x, y] of [[5.4, 2.4], [8.2, 4.4], [14.2, 4.6], [16.6, 2.2], [13.4, 1.4]]) for (let i = 0; i < 4; i++) crystal(k.c, x + (i - 1.5) * 0.22, y + (i % 2) * 0.16, 3.0, 0.42, 0x60d0f0, (1.5 - i) * 0.5), i === 1 && k.glow(x, y + 0.2, 3.3, 1.3, 0x60d0ff, 0.3);
      for (const [x, z] of [[14.4, 4.6], [15.2, 4.2], [7.0, 4.6]]) k.prop('barrel', x, z);
      k.prop('crate', 17.2, 6.8);
      k.strew(26, 9, [2, 19, 4.6, 17], (x, z, i, r) => k.g.rock(k.m('mountain'), x, 0, z, 0.14 + r * 0.26, 0.12 + r * 0.22, 0.16, i, 1));
      k.mist(0x8a6a50, 0.22, [0, 3.8], 2);
      frame(k, 'caveFace');
    },
  },
  deep: {
    kind: 'cave', theme: 'sunken', tile: (x, z) => (z > 2 && z < 6 && x > 5 && x < 16) || (x > 17 && z < 13) || (x < 3 && z < 12) ? '~' : null, air: [['spores', 0.7], ['motes', 1]],
    mood: { ...DUNGEON, sun: 0xd0fff0, sunPower: 1.8, sky: 0x50a0c0, ground: 0x2a4a48, ambient: 1.2, fog: 0x0e4a5c, back: 0x062028, saturation: 1.02 }, key: [0xffe0b8, 22],
    build(k) {
      // tall windows onto the bottom of the sea
      k.sky({ top: 0x062c4c, mid: 0x107088, low: 0x40c8b8, sun: [0.6, 8.4, 0, 5], sunColor: 0x90ffe8, ridges: [{ kind: 1, y: 1.2, amp: 2.2, freq: 0.6, color: 0x125a70, seed: 5 }, { kind: 2, y: 0.8, amp: 3.0, freq: 0.6, color: 0x0c4454 }] }, -2);
      k.arcade('sunkenFace', 1.4, -1, 23, 11.6, [[5.2, 2.2, 6.4, 1.2], [8.35, 2.2, 6.4, 1.2], [11.5, 2.2, 6.4, 1.2], [14.65, 2.2, 6.4, 1.2], [17.8, 2.2, 6.4, 1.2]], { trim: 'sunken', point: 0.35, deep: 0.8, shade: VAULT });
      const bar = k.m('metal', { color: 0x3a6a60 });
      for (const cx of [5.2, 8.35, 11.5, 14.65, 17.8]) {
        for (const d of [-0.36, 0.36]) k.box(bar, cx + d, 1.2, 1.0, 0.07, 5, 0.07);
        for (const y of [2.4, 3.6, 4.8]) k.box(bar, cx, y, 1.0, 2.2, 0.07, 0.07);
        k.shaft(cx, 6.2, 1.5, 1.8, 0.12, 0x70f0e0, 0.2, 0.75);
      }
      for (const [x, z, h, b] of [[3.8, 4.0, 5.6, 0], [6.8, 3.2, 8.2, 0], [13.1, 3.0, 8.2, 0], [16.4, 3.8, 3.0, 1], [18.6, 6.4, 6, 0], [2.4, 7.2, 2.6, 1]] as const) k.column('sunkenFace', x, z, 0.46, h, { cap: 'sunken', broken: !!b, flute: true });
      k.g.push(9.7, 0.3, 4.3, 0.35, 1, 0, Math.PI / 2 - 0.05);
      k.g.lathe(k.m('sunkenFace'), 0, -1.4, 0, [[0.44, 0], [0.45, 1.4], [0.4, 2.8], [0, 2.8]], 14, { uvW: 3, jitter: (a) => 1 + 0.045 * Math.cos(a * 14) });
      k.g.pop();
      for (const [x, z] of [[4.8, 6.2], [16.0, 6.4], [3.6, 9.2], [12.6, 4.8]]) k.prop('coral', x, z);
      k.strew(34, 5, [2.5, 19, 1.8, 7], (x, z, i, r) => tuft(k.c, 'tuftReed', x, z, 0.8 + r * 0.9, i, 1, 6));
      k.caustics(10.5, 0.04, 9, 16, 9, 0x60e8d8, 0.2, true);
      k.caustics(10.5, 7.8, 1.5, 20, 3, 0x60e8d8, 0.4);
      k.mist(0x50c0b8, 0.22, [2.6, 5.4], 1.8);
      frame(k, 'sunken');
    },
  },
  wreck: {
    kind: 'tower', ground: { stone: 'lumberFloor', stoneDark: 'lumberFloor' }, air: [['motes', 1]],
    mood: { ...DUNGEON, sun: 0xc0e8f0, sunPower: 1.7, sky: 0x70a0b0, ground: 0x5a4030, ambient: 1.1, fog: 0x1c4048, back: 0x0a1c20 }, key: [0xffc888, 24],
    build(k) {
      k.sky({ power: 0.6, top: 0x0c3450, mid: 0x1c7088, low: 0x3c9898, sun: [2, 5, 0, 3], sunColor: 0x70d8c8, ridges: [{ kind: 1, y: 1.6, amp: 2.6, freq: 0.9, color: 0x0c4858 }] }, -2);
      const P = k.m('lumberH', { color: 0xa89888 });
      const T = k.m('timber');
      // planks of the hull, with a hole the sea looks in through
      for (let r = 0; r < 36; r++) {
        const y = r * 0.32;
        const wide = Math.max(0, 1.9 - (y - 2.9) ** 2 * 0.42);
        const gap = wide > 0.3 ? wide * (0.75 + hash2(r, 2) * 0.55) : 0;
        const z = 2.0 + Math.max(0, y - 5) * 0.2;
        const S = clamp(1.1 - y * 0.07, 0.4, 1) * (0.86 + hash2(r, 5) * 0.2);
        const a = 13.2 - gap - hash2(r, 8) * 0.5;
        const b = 13.2 + gap + hash2(r, 9) * 0.5;
        if (!gap) k.g.box(P, 10.5, y, z, 26, 0.305, 0.16, { shade: S, uvJ: r * 1.7 });
        else k.g.box(P, (-2.5 + a) / 2, y, z, a + 2.5, 0.305, 0.16, { shade: S, uvJ: r * 1.7 }), k.g.box(P, (23.5 + b) / 2, y, z, 23.5 - b, 0.305, 0.16, { shade: S, uvJ: r * 2.3 });
      }
      for (const x of [2.6, 5.4, 8.2, 11.0, 15.8, 18.6]) k.limb(T, [x, 0, 2.4], [x, 5.4, 2.5], 0.24, 0.22, 6), k.limb(T, [x, 5.4, 2.5], [x, 8.6, 5.6], 0.22, 0.2, 6);
      for (const z of [3.6, 5.4]) k.box(k.m('timberH'), 10.5, 7.4, z, 24, 0.4, 0.4, 0.5);
      k.shaft(13.2, 4.8, 2.2, 2.6, -0.1, 0x90f0e0, 0.4, 0.9);
      for (const [x, z] of [[4.8, 4.2], [5.8, 3.8], [16.4, 4.6], [15.4, 4.0], [3.8, 6.4]]) k.prop('barrel', x, z);
      k.prop('crate', 8.4, 3.8);
      k.prop('crate', 17.4, 6.6);
      // a net and two lamps
      for (let i = 0; i < 7; i++) k.limb(k.m('leather'), [6.6 + i * 0.4, 6.8 - Math.sin((i / 6) * 3.1) * 0.9, 3.4], [6.9 + i * 0.36, 3.8 + (i % 3) * 0.3, 3.2], 0.025, 0.02, 3);
      for (const x of [7.2, 10.6]) k.chain(x, 4.2, 7.2, 3.8, 0.035), k.box(flat(0x402000, 0xffb450), x, 3.9, 3.8, 0.2, 0.28, 0.2), k.glow(x, 4, 4, 3, 0xffa040, 0.5), k.lamp(x, 3.9, 4.3, 0xffa048, 12, 8, 0.12);
      k.caustics(10.5, 0.05, 9, 16, 9, 0x60d8d0, 0.12, true);
      k.strew(14, 5, [2.5, 19, 3, 7], (x, z, i, r) => tuft(k.c, 'tuftReed', x, z, 0.6 + r * 0.5, i, 1, 6));
      k.mist(0x60b0a8, 0.18, [3], 1.6);
    },
  },

  // ------------------------------------------------------------------ halls
  tower: {
    kind: 'tower', air: [['motes', 1.4], ['petals', 0.4]],
    mood: { ...DUNGEON, sun: 0xfff0d8, sunPower: 2.5, sunFrom: [-0.45, 0.8, 0.45], sky: 0x90b0e8, ground: 0x6a6478, ambient: 1.0, fog: 0x7890c0, back: 0x283448, exposure: 1.02, bloom: 0.55 },
    build(k, night) {
      // high up: a gallery open to the wind, with the clouds below
      k.sky(night ? { ...NIGHTSKY, ridges: [] } : { top: 0x2454a4, mid: 0x6ca4e0, low: 0xf4e0c8, sun: [2.2, 6.2, 0.0, 4], sunColor: 0xffeec0, clouds: { cover: 0.48, size: 0.24, speed: 0.07, light: 0xf0f4ff, dark: 0x88a4d0 }, ridges: [{ kind: 1, y: 2.0, amp: 4.4, freq: 0.5, color: 0x6484bc, snow: 2.4 }, { kind: 1, y: 1.6, amp: 2.6, freq: 0.8, color: 0x4c6a9c, snow: 1, seed: 12 }] }, -5);
      k.arcade('towerFace', 1.6, 9.0, 12, 0.9, [], { trim: 'stone' });
      k.box(k.m('stone'), 10.5, 0.9, 1.6, 3.2, 0.18, 0.5);
      k.arcade('towerFace', 2.0, -2, 23, 11.6, [[2.9, 2.6, 6.2, 0.7], [6.7, 2.6, 6.2, 0.7], [10.5, 2.9, 6.8], [14.3, 2.6, 6.2, 0.7], [18.1, 2.6, 6.2, 0.7]], { trim: 'stone', deep: 0.9, shade: (y) => clamp(0.6 + y * 0.3, 0, 1) * clamp(1.2 - y * 0.05, 0.6, 1) });
      for (const x of [4.8, 8.6, 12.4, 16.2]) k.column('stone', x, 2.7, 0.36, 7.4, { flute: true }), k.box(k.m('stone'), x, 7.3, 2.6, 0.9, 0.3, 0.9);
      k.box(k.m('stone'), 10.5, 7.6, 2.5, 26, 0.34, 0.7);
      for (const x of [4.8, 16.2]) k.banner(x, 6.4, 3.3, 1.15, 3.0, 0x3c5cb0, 0xf0d890);
      for (const x of [6.7, 10.5, 14.3]) k.shaft(x, 6.0, 1.6, 2.0, 0.22, 0xffecc0, 0.24, 0.8);
      for (const [x, z] of [[8.6, 3.9], [12.4, 3.9]]) k.prop('torch', x, z);
      k.prop('statue', 5.0, 5.0);
      k.prop('statue', 16.0, 5.0);
      for (const [x, z] of [[3.6, 7.6], [17.4, 9.4], [14.4, 4.0]]) k.prop('rubble', x, z);
      k.column('stone', 18.4, 7, 0.4, 2.4, { broken: true });
      k.column('stone', 2.4, 6, 0.4, 3.2, { broken: true });
      weeds(k, 'tuftMoss', 14, 12, 0.34);
      frame(k, 'stone');
    },
  },
  keep: {
    kind: 'keep', air: [['ash', 0.4], ['embers', 0.5]],
    mood: { ...DUNGEON, sun: 0xd0c8ff, sunPower: 1.9, sky: 0x7868b8, ground: 0x5a3038, ambient: 1.15, fog: 0x3a2858, back: 0x120c20, saturation: 1.0 }, key: [0xffc898, 24],
    build(k) {
      k.sky({ top: 0x181038, mid: 0x42307c, low: 0xb06c98, sun: [0, 6.2, 1.1, 3], sunColor: 0xf0d8f8, clouds: { cover: 0.44, size: 0.3, speed: 0.04, light: 0x7c5ca4, dark: 0x281a4c }, ridges: [{ kind: 1, y: 0.6, amp: 2.8, freq: 0.7, color: 0x2c1e50 }] }, -3);
      k.arcade('keepFace', 1.8, -2, 23, 11.6, [[5.0, 1.5, 6.8, 2.2], [7.6, 1.5, 6.8, 2.2], [10.5, 2.8, 5.2], [13.4, 1.5, 6.8, 2.2], [16.0, 1.5, 6.8, 2.2]], { trim: 'stoneDark', point: 0.6, deep: 0.8, shade: VAULT, color: 0xd8d0f0 });
      // the great gate
      const D = k.m('timber', { color: 0x9a8088 });
      for (const s of [-1, 1]) k.box(D, 10.5 + s * 0.7, 0, 1.2, 1.36, 5, 0.2);
      const I = k.m('metal', { color: 0x8a80a0 });
      for (const y of [0.7, 2.0, 3.3]) k.box(I, 10.5, y, 1.34, 2.7, 0.16, 0.08);
      for (const x of [9.6, 10.2, 10.8, 11.4]) for (const y of [0.4, 1.5, 2.7]) k.box(I, x, y, 1.36, 0.12, 0.12, 0.08);
      for (const cx of [5.0, 7.6, 13.4, 16.0]) {
        for (const y of [3.4, 4.6, 5.6]) k.box(I, cx, y, 1.3, 1.5, 0.06, 0.06);
        k.box(I, cx, 2.2, 1.3, 0.07, 4.6, 0.07);
        k.shaft(cx, 6.6, 1.9, 1.3, 0.16, 0xc8b8ff, 0.24, 0.62);
      }
      for (const x of [3.6, 9.0, 12.0, 17.4]) k.column('keepFace', x, 2.8, 0.42, 9, { cap: 'stoneDark', shade: 1.05 });
      k.banner(6.3, 6.2, 2.3, 1.0, 3.2, 0x8c2838, 0xf0c860);
      k.banner(14.7, 6.2, 2.3, 1.0, 3.2, 0x8c2838, 0xf0c860);
      for (const x of [7.7, 13.3]) k.prop('torch', x, 4.2);
      k.prop('armsrack', 5.2, 4.4);
      k.prop('armsrack', 16.0, 4.4);
      for (const [x, y] of [[4.4, 6.6], [17, 6.2]]) k.chain(x, y - 1.6, 9.4, 3.6, 0.06);
      k.prop('crate', 3.4, 7.4);
      k.prop('chainheap', 17.4, 7.6);
      k.carpet(10.5, 3, 18, 2.4, 0x8c2838);
      k.mist(0x6a5098, 0.16, [3.4], 1.4);
      frame(k, 'stoneDark');
    },
  },
  forge: {
    kind: 'cave', theme: 'forge', tile: (x, z) => (z === 5 || z === 4) && x > 3 && x < 18 ? 'L' : null, air: [['embers', 1.1]],
    mood: { ...DUNGEON, sun: 0xffe0c8, sunPower: 2.0, sky: 0x8878a0, ground: 0x7a3014, ambient: 1.15, fog: 0x4a1c10, back: 0x1a0a06, saturation: 0.98 }, key: [0xffd8b0, 20],
    build(k) {
      k.arcade('forgeFace', 1.6, -2, 23, 11.6, [[10.5, 4.2, 5.4, 0.5], [4.6, 2.0, 4.6], [16.4, 2.0, 4.6]], { trim: 'forgeFloor', deep: 1.1, shade: VAULT });
      // the furnace's fire behind the arch
      k.furnace(10.5, 0.3, 3.0, 5.6);
      k.lamp(10.5, 2.2, 3.4, 0xff7a28, 30, 12, 0.14);
      k.glow(10.5, 2.4, 2, 9, 0xff6a20, 0.32);
      for (const x of [4.6, 16.4]) k.fall(x, 0.9, 1.1, -0.3, 4.6, true);
      const I = k.m('metal', { color: 0x9a7868 });
      const DK = k.m('metal', { color: 0x584840 });
      for (const x of [7.4, 13.6]) k.column('forgeFace', x, 2.5, 0.6, 9.6, { cap: 'forgeFloor' });
      k.gear(7.2, 7.4, 2.2, 1.35, 0.35);
      k.gear(9.2, 8.3, 2.0, 0.9, -0.52);
      k.gear(14.2, 7.6, 2.2, 1.5, 0.3);
      for (const y of [6.3, 6.75]) k.g.push(-2, y, 2.1, 0, 1, 0, -Math.PI / 2), k.g.lathe(I, 0, 0, 0, [[0.16, 0], [0.16, 26]], 9), k.g.pop();
      for (const x of [2.8, 5.8, 15.2, 18.2]) k.g.lathe(DK, x, 4.8, 2.3, [[0.2, 0], [0.2, 5]], 9), k.g.lathe(I, x, 5.6, 2.3, [[0.28, 0], [0.28, 0.2]], 9);
      // buckets on their chains
      for (const [x, y] of [[6.4, 3.3], [15.0, 3.8]]) {
        k.chain(x, y + 0.9, 9.6, 3.6, 0.07, 0x8a7870);
        k.g.lathe(DK, x, y, 3.6, [[0.34, 0], [0.5, 0.66], [0.55, 0.7], [0.44, 0.68], [0.4, 0.55], [0, 0.55]], 12);
        k.g.lathe(flat(0x802000, 0xff8030), x, y + 0.6, 3.6, [[0.42, 0], [0, 0.01]], 12);
        k.glow(x, y + 0.8, 3.7, 2.2, 0xff7828, 0.4);
      }
      k.prop('anvil', 5.4, 6.8);
      k.prop('anvil', 16.4, 7.2);
      k.prop('bellows', 17.4, 9.6);
      k.prop('crate', 3.4, 9);
      for (const x of [9.6, 11.4]) k.box(k.m('forgeFloor'), x, -0.1, 4.6, 0.7, 0.3, 2.6);
      k.mist(0xb05028, 0.2, [3, 5.6], 2);
      frame(k, 'forgeFloor');
    },
  },
  slag: {
    kind: 'cave', theme: 'slag', tile: (x, z) => (z < 6 && z > 2 && x > 11 && x < 18) || (x < 4 && z > 5) ? 'L' : null, air: [['embers', 1.2]],
    mood: { ...DUNGEON, sun: 0xffd8b8, sunPower: 1.9, sky: 0x9078a8, ground: 0x7a2c14, ambient: 1.2, fog: 0x44180e, back: 0x1a0806 }, key: [0xffd0a0, 22],
    build(k) {
      k.crag('slagFace', -2.4, { seed: 18, shade: (x, y) => clamp(1.1 - Math.abs(x - 9) * 0.1, 0.25, 1) * clamp(1.1 - y * 0.1, 0.25, 1) });
      k.crag('slagFace', 2.4, { seed: 15, hole: (x, y) => Math.abs(x - 9.4) < 3 - Math.max(0, y - 3) * 0.9 && y < 6 });
      k.fall(8.2, -1.6, 1.1, -0.3, 8.4, true);
      k.fall(15.2, 3.4, 1.2, -0.3, 6.6, true);
      // an old crane over the pit
      const T = k.m('timber');
      k.limb(T, [12.6, 0, 3.8], [12.6, 6.4, 3.8], 0.2, 0.18);
      k.limb(T, [12.6, 5.6, 3.8], [16.4, 7.2, 4.2], 0.16, 0.12);
      k.limb(T, [12.6, 4.0, 3.8], [14.6, 6.4, 4.0], 0.1, 0.1);
      k.chain(16.0, 3.8, 7.0, 4.3, 0.06);
      k.g.lathe(k.m('metal', { color: 0x584840 }), 16, 3.0, 4.3, [[0.34, 0], [0.5, 0.66], [0.55, 0.7], [0.4, 0.55], [0, 0.55]], 12);
      k.glow(16, 3.8, 4.4, 2.2, 0xff7828, 0.4);
      for (const [x, z, l] of [[5.0, 3.6, 2.6], [7.0, 3, 2], [17.4, 5, 2.4], [11.6, 3.0, 1.8]]) k.spike('slagFace', x, 8.6, z, l, 0.5, x), k.spike('slagFace', x + 0.3, 0, z + 0.8, l * 0.4, 0.45, x + 3);
      k.prop('cart', 6.0, 5.6);
      k.strew(20, 9, [4, 19, 5.8, 17], (x, z, i, r) => k.g.rock(k.m('slagFace'), x, 0, z, 0.2 + r * 0.3, 0.2 + r * 0.25, 0.2, i, 1));
      k.lamp(9, 2, 1.6, 0xff7028, 18, 10, 0.12);
      k.mist(0xa84820, 0.26, [1, 4.4], 2.2);
      frame(k, 'slagFace');
    },
  },
  mirror: {
    kind: 'tower', theme: 'mirror', air: [['motes', 2]],
    mood: { ...DUNGEON, sun: 0xfff4ec, sunPower: 1.7, sky: 0x90a8f0, ground: 0x586890, ambient: 0.9, fog: 0x7088c8, back: 0x202c50, exposure: 0.98, saturation: 1.05 }, key: [0xffe4d0, 10],
    build(k) {
      k.sky({ top: 0x1c2c74, mid: 0x5058b0, low: 0xa88cc8, sun: [0, 4.6, 0.7, 2.6], sunColor: 0xd8c8ff, stars: 1, clouds: { cover: 0.52, size: 0.4, speed: 0.02, light: 0x9c90dc, dark: 0x4450a0 } }, -4);
      k.arcade('mirrorFace', 1.6, -2, 23, 11.6, [[10.5, 3.2, 6.6]], { trim: 'gold', point: 0.3, deep: 0.8, shade: VAULT });
      // tall glasses in gold frames, each holding a different light
      for (const [x, c] of [[4.0, 0x90a8f0], [6.9, 0xc8a0f0], [14.1, 0x90e0e8], [17.0, 0xf0b0c8]] as const) k.glass(x, 0.5, 2.0, 1.9, 5.6, c);
      for (const x of [2.5, 5.45, 8.4, 12.6, 15.55, 18.5]) k.column('glassFloor', x, 2.5, 0.34, 8.6, { cap: 'gold', flute: true });
      for (const [x, z, h, c] of [[4.4, 5.2, 2.3, 0x90b8ff], [16.6, 5.4, 2.6, 0xc098ff], [3.4, 9.0, 1.8, 0x80e8f0], [17.6, 9.6, 1.9, 0x90b8ff], [8.6, 3.6, 1.2, 0xf0a8d8], [12.8, 3.6, 1.3, 0x80e8f0]] as const) {
        for (let i = 0; i < 5; i++) crystal(k.c, x + (i - 2) * 0.3, -0.05, z + (i % 2) * 0.28, h * (1 - Math.abs(i - 2) * 0.24), c, (2 - i) * 0.26);
        k.glow(x, h * 0.4, z + 0.3, 2.8, c, 0.2);
      }
      for (const [x, c] of [[9.2, 0xffc8f0], [10.5, 0xfff4d8], [11.8, 0xb8e0ff]] as const) k.shaft(x, 7.4, 1.0, 0.9, (x - 10.5) * 0.12, c, 0.3, 0.75);
      k.lamp(5, 1.6, 5.8, 0x90a8ff, 9, 7);
      k.lamp(16, 1.6, 5.8, 0xb890ff, 9, 7);
      k.mist(0xc8d0ff, 0.16, [2.8], 1.4);
      frame(k, 'glassFloor');
    },
  },
  silver: {
    kind: 'keep', theme: 'dusk', air: [['motes', 1.4]],
    mood: { ...DUNGEON, sun: 0xe8ecff, sunPower: 1.8, sky: 0x7888c8, ground: 0x3a3450, ambient: 1.05, fog: 0x38406c, back: 0x0c0c1c }, key: [0xfff0e0, 18],
    build(k) {
      k.arcade('duskFace', 1.4, -2, 23, 11.6, [], { shade: VAULT, color: 0xd0d4ff });
      [3.0, 5.7, 8.4, 12.6, 15.3, 18.0].forEach((x, i) => k.glass(x, 0.3, 1.9, 2.0, 6.4, i % 2 ? 0xa0b4e0 : 0xc0ccf0));
      k.glass(10.5, 0.3, 1.9, 1.7, 7.2, 0xe0e8ff);
      for (const x of [4.35, 7.05, 9.45, 11.55, 13.95, 16.65]) k.column('duskFace', x, 2.5, 0.3, 9, { cap: 'metal' });
      for (const x of [7.05, 13.95]) k.candles(x, 4.2, 0xd0e0ff);
      k.carpet(10.5, 3, 18, 2.4, 0x40508c);
      for (const x of [5.7, 10.5, 15.3]) k.shaft(x, 7.6, 2.2, 1.4, 0.1, 0xc8d8ff, 0.24, 0.6);
      k.prop('tallmirror', 3.8, 6.2);
      k.prop('tallmirror', 17.2, 6.2);
      k.mist(0x8898d8, 0.2, [3], 1.6);
      frame(k, 'duskFloor');
    },
  },
  manor: {
    kind: 'keep', theme: 'manor', air: [['motes', 1]],
    mood: { ...DUNGEON, sun: 0xc8ccff, sunPower: 1.6, sunFrom: [0.35, 0.8, 0.5], sky: 0xa088b0, ground: 0x6a4030, ambient: 1.0, fog: 0x3a2030, back: 0x140a10 }, key: [0xffd098, 26],
    build(k) {
      k.sky({ top: 0x141c44, mid: 0x2c4480, low: 0x7898c8, sun: [2.6, 6.4, 0.9, 2.6], sunColor: 0xe0e8ff, stars: 1, clouds: { cover: 0.5, size: 0.3, speed: 0.02, light: 0x6880b0, dark: 0x1c2850 }, ridges: [{ kind: 2, y: 2, amp: 2, freq: 0.7, color: 0x101c38 }] }, -3);
      k.arcade('manorFace', 2.0, -2, 23, 11.6, [[5.4, 1.9, 6.4, 1.7], [15.6, 1.9, 6.4, 1.7]], { trim: 'timber', deep: 0.5, shade: VAULT });
      const T = k.m('timberH');
      const V = k.m('timber');
      const G = k.m('gold');
      k.box(T, 10.5, 0, 2.06, 26, 1.35, 0.14);
      k.box(T, 10.5, 1.35, 2.1, 26, 0.12, 0.24);
      k.box(T, 10.5, 7.5, 2.1, 26, 0.36, 0.36);
      k.box(T, 10.5, 0, 2.1, 26, 0.26, 0.24);
      for (let x = 0.2; x < 22; x += 1.6) k.box(V, x, 0.3, 2.14, 0.12, 1.05, 0.12);
      for (const cx of [5.4, 15.6]) {
        for (const d of [-0.32, 0.32]) k.box(V, cx + d, 1.7, 1.7, 0.07, 4.6, 0.07);
        for (const y of [2.8, 3.9, 5.0]) k.box(T, cx, y, 1.7, 1.9, 0.07, 0.07);
        k.shaft(cx, 6.2, 2.1, 1.7, -0.14, 0xb8c8ff, 0.32, 0.72);
        const C = k.m('cloth', { color: 0xa05068, double: true });
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.g.quad(C, [cx + s * (0.85 + i * 0.16), 6.9, 2.3 + (i % 2) * 0.12], [cx + s * (0.85 + (i + 1) * 0.16), 6.9, 2.3 + ((i + 1) % 2) * 0.12], [cx + s * (1.0 + (i + 1) * 0.15), 0.1, 2.36 + ((i + 1) % 2) * 0.12], [cx + s * (1.0 + i * 0.15), 0.1, 2.36 + (i % 2) * 0.12], { n: [0, 0, 1], shade: 0.8 + (i % 2) * 0.3 });
        k.box(G, cx, 6.86, 2.34, 3.2, 0.12, 0.12);
      }
      // the hearth
      const S = k.m('stone', { color: 0xd8c8c0 });
      for (const s of [-1, 1]) k.box(S, 10.5 + s * 1.3, 0, 2.5, 0.5, 2.0, 0.9);
      k.box(S, 10.5, 2.0, 2.5, 3.4, 0.34, 1.05);
      k.box(S, 10.5, 2.34, 2.3, 2.6, 5.2, 0.6, 0.72);
      k.box(flat(0x140808), 10.5, 0, 2.12, 2.2, 2.0, 0.2);
      for (let i = 0; i < 3; i++) k.limb(k.m('bark'), [9.9 + i * 0.4, 0.12, 2.6], [10.5 + i * 0.2, 0.3, 2.8], 0.1, 0.09);
      for (const [x, s] of [[10.1, 2.6], [10.5, 3.6], [10.9, 2.8]]) k.fire(x, 0.35, 2.75, s, 0xff8a30);
      k.lamp(10.5, 1.3, 4.0, 0xff9040, 22, 10, 0.3);
      k.portrait(10.5, 3.1, 2.64, 1.5, 1.9);
      for (const x of [8.0, 13.0]) k.portrait(x, 3.2, 2.12, 1.05, 1.4, x);
      for (const x of [2.6, 3.7, 17.3, 18.4]) k.prop('shelf', x, 3.0);
      k.prop('clock', 7.6, 3.2);
      k.candles(13.2, 3.6, 0xffc070);
      k.chandelier(10.5, 6.6, 6.2);
      k.carpet(10.5, 5.2, 17, 6, 0xffffff, 'carpet');
      k.prop('table', 17, 7.2);
      k.prop('pot', 3.8, 7.4);
    },
  },
  crypt: {
    kind: 'keep', theme: 'crypt', air: [['motes', 1], ['spores', 0.4]],
    mood: { ...DUNGEON, sun: 0xd0e0ff, sunPower: 1.7, sky: 0x6880b8, ground: 0x3a3440, ambient: 1.15, fog: 0x283c64, back: 0x0a101c }, key: [0xffd8a8, 23],
    build(k) {
      k.arcade('cryptFace', -1.8, -2, 23, 11.6, [[10.5, 2.0, 3.8]], { trim: 'crypt', point: 0.4, shade: (y) => clamp(0.75 - y * 0.05, 0.2, 1) });
      k.rose(10.5, 6.0, -1.6, 1.3, [0x5878f0, 0xc070e8, 0xf0c060]);
      k.arcade('cryptFace', 2.0, -2, 23, 11.6, [[10.5, 5.4, 7.6], [4.9, 2.0, 3.4, 0.8], [16.1, 2.0, 3.4, 0.8]], { trim: 'crypt', point: 0.35, deep: 1.2, shade: VAULT });
      // the dead in their niches
      const S = k.m('stone', { color: 0xc0d0e8 });
      for (const x of [4.9, 16.1]) {
        k.box(k.m('cryptFace'), x, 0.8, 0.7, 2.2, 3, 0.1, 0.4);
        k.box(S, x, 0.8, 1.4, 1.8, 0.5, 0.8);
        k.g.push(x - 0.6, 1.44, 1.45, 0, 1, 0, -Math.PI / 2);
        k.g.lathe(S, 0, 0, 0, [[0.1, -0.2], [0.24, 0.1], [0.3, 0.5], [0.18, 1.3], [0, 1.35]], 9);
        k.g.pop();
        k.g.rock(S, x - 0.75, 1.5, 1.45, 0.16, 0.16, 0.16, 2, 2);
        k.fire(x + 0.8, 1.5, 1.9, 1.2, 0x70a8ff);
        k.lamp(x + 0.5, 2.0, 2.6, 0x6898ff, 8, 6, 0.2);
      }
      for (const z of [0, -1]) for (const s of [-1, 1]) k.column('crypt', 10.5 + s * 2.1, z, 0.3, 6, { shade: 0.7 });
      for (const x of [7.2, 13.8]) k.column('cryptFace', x, 2.8, 0.52, 9.4, { cap: 'crypt', flute: true });
      for (const [x, z] of [[6.0, 4.6], [15.0, 4.6]]) k.brazier(x, z, 0x78a8ff);
      k.g.box(S, 10.5, 0, 1.4, 1.9, 0.9, 0.9, {});
      k.box(S, 10.5, 0.9, 1.4, 2.2, 0.16, 1.1);
      for (const [x, h] of [[9.8, 0.3], [10.1, 0.42], [10.9, 0.36], [11.2, 0.26]]) k.box(flat(0xe8e0c8, 0x282418), x, 1.06, 1.5, 0.12, h, 0.12), k.fire(x, 1.1 + h, 1.5, 0.7, 0xffc070);
      k.lamp(10.5, 2.0, 2.4, 0xffb060, 10, 7, 0.2);
      for (const [x, z] of [[4.2, 6.6], [17.0, 6.4], [3.4, 9.6]]) k.prop('grave', x, z);
      for (const x of [3.4, 17.6]) k.chain(x, 4.6, 9.4, 3.2, 0.06);
      k.shaft(10.5, 6.4, -1.2, 2.2, 0.08, 0xb0b0ff, 0.3, 0.8);
      k.carpet(10.5, 2.6, 18, 2.2, 0x2c3a78);
      k.mist(0x7090c8, 0.26, [0.4, 3.4], 1.6);
      frame(k, 'crypt');
    },
  },
  barrow: {
    kind: 'keep', theme: 'crypt', air: [['motes', 1.4]],
    mood: { ...DUNGEON, sun: 0xffe0b8, sunPower: 1.7, sky: 0x8a90a0, ground: 0x5a4430, ambient: 1.1, fog: 0x3c3428, back: 0x14100c }, key: [0xffc888, 26],
    build(k) {
      k.crag('mountain', 0.4, { seed: 7, hole: (x, y) => Math.abs(x - 10.5) < 1.6 && y < 4, shade: (_x, y) => clamp(0.9 - y * 0.08, 0.2, 1), color: 0xd0b898 });
      // slabs set on end under great lintels, and the lamp-lit way behind
      const S = k.m('mountain', { color: 0xf0dcc0 });
      for (const x of [2.6, 5.6, 8.4, 12.6, 15.4, 18.4]) k.g.box(S, x + (hash2(x, 1) - 0.5) * 0.2, -0.1, 2.6, 1.15, 4.4 + hash2(x, 2) * 0.5, 0.8, { uvJ: x });
      for (const x of [4.1, 10.5, 16.9]) k.g.box(S, x, 4.5, 2.7, 4.6, 0.95, 1.05, { uvJ: x * 2, shade: 0.95 });
      k.g.box(S, 10.5, 5.5, 2.2, 22, 1.4, 0.8, { shade: 0.55 });
      for (const [x, y] of [[5.6, 2.4], [8.4, 2.6], [12.6, 2.4], [15.4, 2.6]]) {
        for (let i = 0; i < 9; i++) {
          const a = i * 0.8;
          const r = 0.08 + i * 0.035;
          k.box(flat(0x6a4a20, 0x7a4a14), x + Math.cos(a) * r, y + Math.sin(a) * r, 3.03, 0.07, 0.07, 0.03);
        }
        k.glow(x, y, 3.1, 1.2, 0xffa040, 0.16);
      }
      k.fire(10.5, 1.0, -0.4, 3, 0xffb050);
      k.lamp(10.5, 1.8, 0.6, 0xffa850, 16, 8, 0.2);
      k.glow(10.5, 1.4, 0, 5, 0xffa040, 0.4);
      for (const [x, z] of [[6.9, 4.2], [14.1, 4.2]]) k.brazier(x, z, 0xffa048);
      for (const [x, z] of [[4.6, 5.2], [16.4, 5.4], [3.6, 9]]) k.prop('pot', x, z);
      for (const [x, z] of [[5.2, 4.0], [15.8, 4.0]]) k.prop('grave', x, z);
      k.strew(26, 4, [3, 18, 0, 2.4], (x, _z, _i, r) => k.limb(k.m('bark'), [x, 9, 2 + r], [x + (r - 0.5) * 1.6, 7 - r * 2.2, 2.6 + r], 0.09, 0.02, 4));
      k.strew(20, 9, [2, 19, 4.6, 17], (x, z, i, r) => k.g.rock(k.m('mountain'), x, 0, z, 0.14 + r * 0.26, 0.12 + r * 0.2, 0.16, i, 1));
      weeds(k, 'tuftDry', 20, 5, 0.34);
      k.mist(0xa88860, 0.2, [1.2, 3.8], 1.6);
      frame(k, 'mountain');
    },
  },
  glasshouse: {
    kind: 'town', theme: 'vale', tile: scatter([[',', 0.3], ['*', 0.16]]), air: [['petals', 1], ['motes', 1.2]],
    mood: { sun: 0xffdca8, sunPower: 2.3, sunFrom: [-0.5, 0.75, 0.45], sky: 0x90b0b8, ground: 0x5a6040, ambient: 1.1, fog: 0x98a888, back: 0x4a5a50, fogNear: 6, fogFar: 40, cloud: 0.15 },
    build(k) {
      k.sky({ top: 0x5c5890, mid: 0xc08c94, low: 0xffd094, sun: [-1.6, 5.4, 0.8, 4], sunColor: 0xffe0a0, clouds: { cover: 0.5, size: 0.24, speed: 0.015, light: 0xffc0a0, dark: 0x9078a0 }, ridges: [{ kind: 2, y: 2.4, amp: 2.2, freq: 0.7, color: 0x7a5a5c }, { kind: 2, y: 1.6, amp: 1.6, freq: 0.9, color: 0x584a40 }] });
      const I = k.m('metal', { color: 0xb8d0c0 });
      const panes = k.m('flat', { color: 0x90c8b8, opacity: 0.16 });
      for (let x = 1.5; x < 21; x += 1.5) {
        k.box(I, x, 0, 1.4, 0.12, 6.4, 0.12);
        k.limb(I, [x, 6.4, 1.4], [x, 9.4, 4.6], 0.06, 0.06, 5);
      }
      for (const y of [1.2, 2.8, 4.4, 6.3]) k.box(I, 10.5, y, 1.4, 22, 0.1, 0.12);
      k.box(k.m('brick'), 10.5, 0, 1.4, 22, 1.0, 0.4);
      k.g.quad(panes, [0, 6.3, 1.38], [21, 6.3, 1.38], [21, 1, 1.38], [0, 1, 1.38], { cast: false });
      for (const [x, z, s] of [[3.0, 3.4, 1.5], [17.8, 3.4, 1.6]]) k.tree('palm', x, z, s);
      // briars climbing the iron
      k.strew(40, 6, [1.5, 20, 2, 3], (x, _z, i, r) => bush(k.c, x, 1.9 + r * 0.5, 0.7 + r * 0.5, i, i % 3 ? 'leafC' : 'leafRose', i % 3 ? undefined : 0xd03050));
      for (const x of [4.6, 8.9, 12.2, 16.4]) {
        let p: [number, number, number] = [x, 0, 2.2];
        for (let i = 0; i < 8; i++) {
          const q: [number, number, number] = [x + Math.sin(i * 1.3 + x) * 0.5, (i + 1) * 0.82, 1.7];
          k.limb(k.m('bark', { color: 0x9ab080 }), p, q, 0.17 - i * 0.012, 0.16 - i * 0.012, 5);
          for (const d of [-1, 1]) k.g.push(q[0] + d * 0.22, q[1] - 0.2, 1.85, 0, 1, 0, d * 0.9), k.g.lathe(k.m('leafC', { cut: true }), 0, 0, 0, [[0.05, 0], [0.24, 0.2], [0.02, 0.5]], 5), k.g.pop();
          k.box(flat(i % 2 ? 0xc02848 : 0x4a7a3c, i % 2 ? 0x400810 : undefined), q[0] + 0.14, q[1], 1.9, 0.2, 0.18, 0.12);
          p = q;
        }
      }
      k.prop('pot', 6.2, 4.2);
      k.prop('pot', 14.8, 4.2);
      k.prop('well', 10.5, 3.4);
      for (const [x, z] of [[4.8, 5.6], [16.0, 5.8], [3.4, 9]]) k.prop('blackrose', x, z);
      weeds(k, 'tuftF', 60, 9, 0.46);
      weeds(k, 'tuftA', 50, 3, 0.5);
      for (const x of [5.6, 9, 13]) k.shaft(x, 9, 1.8, 1.7, 0.3, 0xffe0b0, 0.2, 0.4);
      k.mist(0xe8c8a0, 0.2, [2.8], 1.8);
    },
  },
  dusk: {
    kind: 'keep', theme: 'dusk', air: [['ash', 0.5], ['embers', 0.4]],
    mood: { ...DUNGEON, sun: 0xe0d0ff, sunPower: 1.8, sky: 0x7060b8, ground: 0x4a2848, ambient: 1.2, fog: 0x3c2468, back: 0x0e0818, saturation: 1.0 }, key: [0xffd0b0, 23],
    build(k) {
      // Duskhold: windows as high as houses, and the sun behind a black disc
      k.sky({ top: 0x100828, mid: 0x3a1c64, low: 0xa04c78, sun: [0, 5.1, 0, 2.4], sunColor: 0xd07898, clouds: { cover: 0.42, size: 0.26, speed: 0.05, light: 0x8a4c90, dark: 0x22124a }, ridges: [{ kind: 3, y: 0.6, amp: 3.4, freq: 0.5, color: 0x2a1650, seed: 7 }] }, -3);
      k.eclipse(10.5, 5.1, -2.8, 1.1);
      k.arcade('duskFace', 1.6, -2, 23, 11.6, [[3.8, 1.9, 7.4, 1.4], [6.8, 1.9, 7.4, 1.4], [10.5, 3.6, 8.8, 1.0], [14.2, 1.9, 7.4, 1.4], [17.2, 1.9, 7.4, 1.4]], { trim: 'stoneDark', point: 0.7, deep: 0.8, shade: VAULT, color: 0xe0d0ff });
      const I = k.m('metal', { color: 0x6a5a88 });
      for (const cx of [3.8, 6.8, 14.2, 17.2]) {
        k.box(I, cx, 1.4, 1.2, 0.08, 6, 0.08);
        for (const y of [2.8, 4.2, 5.6]) k.box(I, cx, y, 1.2, 1.9, 0.07, 0.07);
        k.shaft(cx, 6.8, 1.7, 1.6, 0.1 * Math.sign(cx - 10.5), 0xd090e0, 0.24, 0.62);
      }
      for (const d of [-0.9, 0, 0.9]) k.box(I, 10.5 + d, 1, 1.2, 0.09, 7.6, 0.09);
      for (const y of [2.8, 4.4]) k.box(I, 10.5, y, 1.2, 3.6, 0.09, 0.09);
      k.shaft(10.5, 3.4, 1.8, 3.2, 0, 0xffa8c8, 0.24, 0.9);
      for (const x of [5.3, 8.3, 12.7, 15.7]) k.column('duskFace', x, 2.5, 0.44, 9.6, { cap: 'gold', shade: 1.1 });
      k.banner(8.3, 6.8, 3.1, 0.8, 3.4, 0x5a2c90, 0xf0c860);
      k.banner(12.7, 6.8, 3.1, 0.8, 3.4, 0x5a2c90, 0xf0c860);
      for (const [x, z] of [[6.6, 4.4], [14.4, 4.4]]) k.brazier(x, z, 0xb878ff);
      k.brazier(3.8, 7.4, 0xb878ff);
      k.brazier(17.4, 7.6, 0xb878ff);
      for (let i = 0; i < 3; i++) k.box(k.m('duskFloor'), 10.5, 0, 2.6 + i * 0.5, 4.6 - i * 0.2, 0.42 - i * 0.14, 0.5);
      k.carpet(10.5, 3.6, 18, 2.4, 0x5a2470);
      k.mist(0x7850b0, 0.2, [3.2], 1.6);
      frame(k, 'duskFloor');
    },
  },
};

/** A bone as thick as a tree, up from the ground and over the fight. */
function greatRib(k: Kit, x: number, z: number, to: number, h: number, r: number, reach = 2.6) {
  const m = k.m('bone');
  let p: [number, number, number] = [x, -0.4, z];
  const N = 11;
  for (let i = 1; i <= N; i++) {
    const t = i / N;
    const q: [number, number, number] = [x + to * (-Math.sin(t * Math.PI) * reach * 0.42 + t ** 2.6 * reach), t * h, z - Math.sin(t * 2.4) * 0.35];
    k.limb(m, p, q, r * (1.05 - ((i - 1) / N) * 0.62), r * (1.05 - (i / N) * 0.62), 9);
    if (i % 3 === 0) k.g.rock(m, q[0], q[1], q[2], r * 0.98, r * 0.5, r * 0.98, i + x, 1);
    p = q;
  }
  k.g.rock(k.m('hollow'), x, -0.2, z, r * 2.4, r * 1.3, r * 1.9, x * 3 + z, 1);
}
/** Light running down the rock in veins. */
function veins(k: Kit, x: number, z: number, h: number, color: number, seed: number) {
  const m = flat(0x1c0c30, color);
  let p: [number, number, number] = [x, h, z];
  for (let i = 1; i <= 9; i++) {
    const q: [number, number, number] = [p[0] + (hash2(i, seed, 1) - 0.5) * 0.9, h * (1 - i / 9), z + 0.1 + hash2(i, seed, 2) * 0.3];
    k.limb(m, p, q, 0.055, 0.05, 4);
    if (hash2(i, seed, 3) < 0.6) k.limb(m, q, [q[0] + (hash2(i, seed, 4) - 0.5) * 1.6, q[1] - 0.6, q[2]], 0.04, 0.012, 4);
    p = q;
  }
  k.glow(x, h * 0.4, z + 0.5, h * 0.8, color, 0.16);
}
/** A length of something very large lying asleep behind the fight. */
function coil(k: Kit, pts: [number, number, number, number][]) {
  const m = k.m('wyrmscales');
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    for (let j = 0; j < 5; j++) {
      const at = (t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      const t = j / 5;
      k.limb(m, at(t), at(t + 0.2), a[3] + (b[3] - a[3]) * t, a[3] + (b[3] - a[3]) * (t + 0.2), 14);
      const q = at(t + 0.1);
      k.spike('bone', q[0], 0.001 + q[1] + (a[3] + (b[3] - a[3]) * t) * 0.86, q[2], 0.55, 0.17, i * 7 + j, 1);
    }
  }
}

Object.assign(PLACES, {
  // ------------------------------------------------------------------ chapter 10
  hollow: {
    kind: 'cave', theme: 'hollow', air: [['spores', 1], ['motes', 0.6]],
    mood: { ...DUNGEON, sun: 0xe0c8ff, sunPower: 1.7, sky: 0x8068b8, ground: 0x4a3040, ambient: 1.25, fog: 0x30184c, back: 0x0a0414 }, key: [0xffd8c0, 24],
    build(k) {
      k.sky({ top: 0x0a0418, mid: 0x28104c, low: 0x7a3cb8, sun: [0, 3, 0, 5], sunColor: 0xa060ff, clouds: { cover: 0.4, size: 0.35, speed: 0.03, light: 0x5a2c90, dark: 0x180830 } }, -4);
      k.crag('hollow', 0.4, { rough: 1.1, seed: 6, hole: (x, y) => ((x - 10.5) / 3.4) ** 2 + ((y - 3.4) / 3.2) ** 2 < 1 });
      for (const [x, z, to, h, r] of [[4.6, 2.6, 1, 9, 0.52], [16.4, 2.6, -1, 9, 0.52], [6.9, 0.2, 1, 7.6, 0.4], [14.1, 0.2, -1, 7.6, 0.4], [2.2, 5.6, 1, 10, 0.6], [18.8, 5.6, -1, 10, 0.6], [8.6, -1.8, 1, 6.4, 0.3], [12.4, -1.8, -1, 6.4, 0.3]]) greatRib(k, x, z, to, h, r);
      for (const [x, s] of [[3.4, 1], [8, 2], [13.2, 3], [17.6, 4]]) veins(k, x, 1.3, 7.5, 0xa050f0, s);
      for (const [x, z] of [[5.6, 4.6], [15.6, 4.8], [3.4, 8.2]]) for (let i = 0; i < 4; i++) crystal(k.c, x + (i - 1.5) * 0.3, 0, z + (i % 2) * 0.24, 1.3 - Math.abs(i - 1.5) * 0.3, 0xb070ff, (1.5 - i) * 0.3);
      k.lamp(4.6, 1.8, 5.4, 0xa050ff, 13, 8, 0.2);
      k.lamp(16.6, 1.8, 5.6, 0xa050ff, 13, 8, 0.2);
      k.mist(0x8050c0, 0.24, [2.8, 5], 1.8);
      frame(k, 'hollow');
    },
  },
  dream: {
    kind: 'cave', theme: 'dream', air: [['petals', 1], ['motes', 1.6]],
    mood: { ...DUNGEON, sun: 0xffe0ec, sunPower: 2, sky: 0xb8a8f0, ground: 0x8a6a98, ambient: 1.15, fog: 0xa890d0, back: 0x5a4c98, exposure: 1.05 }, key: [0xffe4d0, 16],
    build(k) {
      k.sky({ top: 0x2a2868, mid: 0x7a68c0, low: 0xf0b0c4, sun: [2.8, 6.6, 0.8, 3.4], sunColor: 0xfff0d0, stars: 1, clouds: { cover: 0.42, size: 0.24, speed: 0.03, light: 0xffe0e8, dark: 0x8a78c4 }, ridges: [{ kind: 3, y: 2.2, amp: 2.4, freq: 0.5, color: 0x9a84cc, seed: 4 }, { kind: 0, y: 1.6, amp: 1.2, freq: 0.6, color: 0x8070b8 }] }, -4);
      // doors and windows standing about with no walls to them, and stairs to nowhere
      const F = k.m('base', { color: 0xfff0f6 });
      const gate = (x: number, z: number, w: number, h: number, lit: number) => {
        for (const s of [-1, 1]) k.box(F, x + (s * w) / 2, 0, z, 0.22, h, 0.24);
        for (let i = 0; i <= 10; i++) k.box(F, x + (Math.cos((i / 10) * Math.PI) * w) / 2, h - 0.08 + (Math.sin((i / 10) * Math.PI) * w) / 2, z, 0.26, 0.22, 0.24);
        k.box(flat(lit, lit), x, 0, z - 0.06, w - 0.1, h + w * 0.28, 0.03);
        k.glow(x, h * 0.55, z + 0.3, h * 1.7, lit, 0.3);
      };
      gate(4.8, 2.2, 1.5, 3, 0xb08868);
      gate(16.4, 2.6, 1.4, 2.8, 0x6c8cb8);
      gate(10.6, -0.6, 2, 4.2, 0xa87898);
      for (let i = 0; i < 8; i++) k.box(F, 12.7 + i * 0.42, i * 0.42 + 0.4, 0.4 - i * 0.1, 0.62, 0.18, 1.3);
      for (let i = 0; i < 16; i++) {
        const [x, y, z] = [3 + hash2(i, 1, 60) * 15, 3.6 + hash2(i, 2, 60) * 4.2, 0.6 + hash2(i, 3, 60) * 2.4];
        const c = [0xffe8a0, 0xffb0d0, 0xb0c8ff][i % 3];
        k.box(flat(0xe0d8f4), x, y, z, 0.02, 9 - y, 0.02);
        k.g.push(x, y, z, 0, 1, 0, Math.PI / 4);
        k.box(flat(0x605040, c), 0, -0.13, 0, 0.26, 0.26, 0.08);
        k.g.pop();
        k.glow(x, y, z + 0.1, 1.5, c, 0.3);
      }
      for (const [x, z, s] of [[3.2, 5.8, 1], [17.8, 6, 1.1], [6.6, 3.2, 0.7]]) for (let i = 0; i < 4; i++) k.g.rock(k.m('dreamFace'), x + (i - 1.5) * 0.7 * s, 0, z + (i % 2) * 0.3, 0.75 * s, (0.5 + (i % 2) * 0.24) * s, 0.5 * s, i + x, 2, 1.1);
      weeds(k, 'tuftF', 60, 11, 0.5);
      k.shaft(5.6, 8, 2.6, 1.6, 0.3, 0xffe8c0, 0.2, 0.5);
      k.shaft(14, 8, 2, 1.2, 0.3, 0xffd0e8, 0.18, 0.5);
      k.mist(0xf0d0e8, 0.26, [2, 4.4], 1.6);
    },
  },
  /** under everything: the foot of the well, with the night far up at the top of it */
  cradle: {
    kind: 'cave', theme: 'hollow', air: [['spores', 0.8], ['ash', 0.6]],
    mood: { ...DUNGEON, sun: 0xc8a8ff, sunPower: 1.5, sky: 0x6a50a8, ground: 0x40283c, ambient: 1.15, fog: 0x200c38, back: 0x06020e }, key: [0xffd0b0, 24],
    build(k) {
      k.sky({ top: 0x0c1034, mid: 0x1a1448, low: 0x401c70, stars: 1, clouds: { cover: 0.52, size: 0.3, speed: 0.02, light: 0x4a3a80, dark: 0x120c2c } }, -4);
      // the shaft of the well, open above
      k.crag('hollow', 0.6, { rough: 1.2, seed: 11, bow: 0.05, hole: (x, y) => y > 6.4 - ((x - 10.8) / 4.4) ** 2 * 2.2 + Math.sin(x * 2.3) * 0.35 && Math.abs(x - 10.8) < 7 });
      for (const [x, z, to, h, r, q] of [[3.6, 2.4, 1, 10, 0.66, 3.2], [17.6, 2.4, -1, 10, 0.66, 3.2], [1.4, 6, 1, 11, 0.72, 3], [19.6, 6, -1, 11, 0.72, 3], [6.0, 1.0, 1, 5.6, 0.42, 1.4], [15.4, 1.0, -1, 5.6, 0.42, 1.4]]) greatRib(k, x, z, to, h, r, q);
      coil(k, [[20, -0.2, 3.2, 1.2], [15.8, 0.5, 2.7, 1.5], [11.4, 0.3, 3.0, 1.6], [7.2, 0.6, 2.8, 1.5], [3.4, 0.1, 3.8, 1.2], [1.4, -0.4, 6.4, 0.9]]);
      for (const [x, s] of [[4.4, 5], [8.8, 6], [12.6, 7], [16.8, 8]]) veins(k, x, 1.7, 5.4, 0x9040e8, s);
      k.lamp(3.6, 2, 5.8, 0x9040ff, 15, 9, 0.2);
      k.lamp(17.2, 2, 5.8, 0x9040ff, 15, 9, 0.2);
      k.shaft(10.8, 8.6, 2.4, 2.6, 0, 0xb0a8ff, 0.12, 0.5);
      k.mist(0x6a3cb0, 0.26, [4.4, 6], 1.8);
      frame(k, 'hollow');
    },
  },
} satisfies Record<string, Place>);

/** The ground for a fight: a place on the map may have one of its own. */
export function placeFor(bg: string, map?: MapDef): string {
  const id = map?.id ?? '';
  const t = map?.theme;
  if (bg === 'field') return t === 'coast' ? 'coast' : id === 'brindle_siege' ? 'siege' : 'field';
  if (bg === 'cave') return /^barrow/.test(id) ? 'barrow' : /^(grotto|cove|lighthouse)/.test(id) ? 'grotto' : 'cave';
  if (bg === 'snow') return t === 'ice' && map?.kind === 'cave' ? 'icecave' : 'snow';
  if (bg === 'ash') return map?.kind === 'cave' ? 'caldera' : /^(causeway|lastlight)/.test(id) || t === 'camp' ? 'camp' : 'ash';
  if (bg === 'kiln' && t === 'coast') return 'coast';
  if (bg === 'forge' && t === 'slag') return 'slag';
  if (bg === 'mirror' && t === 'dusk') return 'silver';
  if (bg === 'hollow' && id === 'hollow5') return 'cradle';
  if (bg === 'deep' && /^(gullwreck|isle_hold)/.test(id)) return 'wreck';
  if (bg === 'vale' && id === 'glasshouse') return 'glasshouse';
  return bg in PLACES ? bg : 'field';
}
