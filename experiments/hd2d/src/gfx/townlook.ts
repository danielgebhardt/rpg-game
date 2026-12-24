/**
 * The look of each outdoor place beyond its houses: roads and undergrowth, light by day and by night, what stands in for the
 * plain trees at its borders, its own street furniture, landmarks on the horizon and the small life about it.
 * Rules kept throughout: nothing here stands on a tile people can walk on, unless it is above their heads or flat underfoot.
 */
import * as THREE from 'three';
import type { MapDef } from '../../core/data/maps';
import type { Cell } from '../../core/world/legend';
import type { Weather } from './air';
import { shaft } from './air';
import { glowcap } from './build';
import type { Geo, V3 } from './geo';
import { beam, flocks, mist, moving, type Flock } from './life';
import { U } from './patch';
import { fbm, hash2, smooth, vnoise } from './noise';
import { bush, crystal, flame, flat, limb, PROPS, roof, TREES, tuft, W, type At, type Ctx3 } from './props';
import type { Mood } from './stage';
import { definePix, leafCluster } from './tex';
import { bottleKiln, glassLamps } from './towns';
import { clothM, cube, hipRoof, lampM, lanterns, outline, perched, PLAIN, quiet, rope, shell, slab, tint, window3, pennant } from './townkit';

export interface Scene3 {
  c: Ctx3 & { smoke?: V3[] };
  g: Geo;
  map: MapDef;
  cells: Cell[][];
  W: number;
  H: number;
  night: boolean;
  group: THREE.Group;
  flags: Set<string>;
}
type Prop = (c: Ctx3, a: At) => void;
export interface Look {
  ground?: Record<string, string>;
  grows?: Record<string, [string, number] | null>;
  /** always night here, whatever the hour */
  dark?: boolean;
  day?: Partial<Mood>;
  night?: Partial<Mood>;
  air?: (night: boolean) => [Weather, number][];
  /** by day once the Long Night is over, on top of `day` */
  dawn?: { mood?: Partial<Mood>; air?: [Weather, number][] };
  /** another kind of tree (or prop) for one of the map's: null leaves it as it is */
  tree?: (x: number, y: number, kind: string) => string | null;
  /** what grows outside the map, instead of the usual */
  wild?: (x: number, y: number) => string | null;
  /** nothing of the woods round about in here */
  clear?: (x: number, y: number) => boolean;
  props?: Record<string, Prop>;
  dress?: (d: Scene3) => void;
}

// ------------------------------------------------------------------ more kinds of tree

const leaf = (name: string, ramp: number[], seed: number, n = 70, lw = 5, lh = 3) => definePix(name, () => leafCluster(48, ramp, seed, n, lw, lh));
leaf('leafAmber', [0x6a3c14, 0x945a1c, 0xbc7a24, 0xdc9c34, 0xf0bc4c, 0xfcdc78], 201);
leaf('leafRust', [0x4a1a14, 0x702818, 0x983c1e, 0xbc5626, 0xd87434, 0xec9850], 202);
leaf('leafDark', [0x14281c, 0x1e3a26, 0x2a4c30, 0x3a6038, 0x4c7844, 0x649054], 203);
leaf('leafBlossom', [0x7a4a58, 0xa46a78, 0xc88c98, 0xe4b0b4, 0xf6d0cc, 0xfff0ea], 204);
Object.assign(TREES, {
  't:amber': { leaf: ['leafAmber'], bark: 'barkPale', kind: 'round' },
  't:rust': { leaf: ['leafRust'], bark: 'bark', kind: 'round' },
  't:oak': { leaf: ['leafDark', 'leafA'], bark: 'bark', kind: 'round' },
  't:blossom': { leaf: ['leafBlossom'], bark: 'bark', kind: 'round' },
  't:darkpine': { leaf: ['pineA'], bark: 'bark', kind: 'pine' },
});

// ------------------------------------------------------------------ pieces

/** hexagonal columns of black stone, as lava leaves them */
export function columns(c: Ctx3, x: number, z: number, s: number, seed: number, hex = 0xffffff) {
  const y = c.h(x, z) - 0.1;
  const m = W('t:basalt');
  tint(c.g, hex, () => {
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4;
      const d = k ? 0.24 * s * (k > 3 ? 1.55 : 1) : 0;
      const h = s * (0.5 + hash2(k, seed) * 1.5) * (k > 3 ? 0.55 : 1);
      c.g.lathe(m, x + Math.cos(a) * d, y, z + Math.sin(a) * d * 0.8, [[0.17 * s, 0], [0.165 * s, h], [0, h + 0.02]], 6, { uvW: 1.2 });
    }
  });
}
export function standing(c: Ctx3, x: number, z: number, h: number, seed: number, rune = 0) {
  const y = c.h(x, z) - 0.12;
  const lean = (hash2(seed, 1) - 0.5) * 0.2;
  c.g.push(x, y, z, (hash2(seed, 2) - 0.5) * 0.6, 1, 0, lean);
  const w = 0.26 + hash2(seed, 3) * 0.1;
  slab(c.g, W('t:fieldstone', { color: 0xc8c8cc }), [[-w, 0], [w, 0], [w * 0.86, h * 0.7], [w * 0.3, h], [-w * 0.55, h * 0.94], [-w * 0.95, h * 0.55]], -0.16, 0.16);
  if (rune) {
    const m = flat(new THREE.Color(rune).multiplyScalar(0.3).getHex(), rune);
    for (let k = 0; k < 3; k++) {
      c.g.box(m, 0, h * (0.28 + k * 0.17), 0.165, 0.03, h * 0.13, 0.01);
      c.g.box(m, 0.05 * (k % 2 ? -1 : 1), h * (0.33 + k * 0.17), 0.165, 0.12, 0.03, 0.01);
    }
  }
  c.g.pop();
  if (rune) c.glow(x, y + h * 0.5, z + 0.2, 1.2, rune, 0.4);
}
/**
 * The camera looks down steeply, so a horizon far away would never be seen. Mountains, a burning peak and castles stand instead
 * as small ones on the crest of the hill behind the town, where the haze and the soft focus make them far.
 */
export function range(d: Scene3, o: { z?: number; x0?: number; x1?: number; h: number; seed: number; hex?: number; snow?: boolean }) {
  const { z = -9.2, x0 = -12, x1 = d.W + 12, h, seed } = o;
  const top = (x: number) => h * (0.35 + 0.9 * (1 - Math.abs(fbm(x * 0.24, seed, 2, seed) * 2 - 1)) ** 2.4);
  const at = (x: number, zz: number) => {
    const k = Math.max(0, 1 - Math.abs(zz - z) / 2.6);
    return 1.2 + top(x) * k * (0.7 + 0.6 * (1 - Math.abs(fbm(x * 0.95, zz * 0.95, 2, seed + 5) * 2 - 1)));
  };
  const lin = (hex: number) => {
    const t = new THREE.Color(hex);
    return [t.r, t.g, t.b] as [number, number, number];
  };
  const [rock, white] = [lin(o.hex ?? 0xffffff), lin(0xe4ecfa)];
  quiet(d.g, () => shell(d.g, W(o.snow ? 'snow2' : 'mountain'), x0, x1, z - 0.6, z + 2.6, [Math.round((x1 - x0) * 2), 8], at, {
    hue: (x, zz) => (o.snow && at(x, zz) > 1.5 + h * (0.34 + fbm(x * 0.9, zz, 2, 9) * 0.34) ? white : rock), vy: 1.8,
  }));
}
/** a burning mountain far off */
function volcano(d: Scene3, x: number, z: number, r: number, h: number, hex: number, fire = 0xff6a28) {
  const { g, c } = d;
  const y = 1.2;
  quiet(g, () => {
    tint(g, hex, () => g.lathe(W('lavaRock'), x, y, z, [[r, 0], [r * 0.6, h * 0.34], [r * 0.34, h * 0.7], [r * 0.2, h], [r * 0.14, h * 0.95]], 20, { uvW: 9, jitter: (a, yy) => 1 + 0.1 * Math.sin(a * 5 + yy) + 0.05 * Math.sin(a * 11) }));
    const hot = flat(0x401008, fire);
    g.lathe(hot, x, y + h * 0.955, z, [[r * 0.16, 0], [0, 0.01]], 10);
    for (const [a, l] of [[1.4, 0.7], [1.85, 0.45], [1.0, 0.36]]) {
      let p: V3 | null = null;
      for (let k = 0; k <= 6; k++) {
        const t = (k / 6) * l;
        const rr = r * (t < 0.3 ? 0.2 + (t / 0.3) * 0.14 : t < 0.66 ? 0.34 + ((t - 0.3) / 0.36) * 0.26 : 0.6 + ((t - 0.66) / 0.34) * 0.4) * 1.08;
        const aa = a + Math.sin(k * 2.1) * 0.07;
        const q: V3 = [x + Math.cos(aa) * rr, y + h * (1 - t) + 0.03, z + Math.sin(aa) * rr];
        if (p) limb(g, hot, p, q, 0.05, 0.04, 4);
        p = q;
      }
    }
  });
  c.glow(x, y + h + 0.1, z + 0.4, r * 1.3, fire, 0.5);
  for (const dx of [-0.2, 0.2]) c.smoke?.push([x + dx, y + h, z]);
}
/** signal flags or bunting between two points, high over the street */
const flags = (d: Scene3, a: V3, b: V3, n: number, hues: number[], sag = 0.3) => {
  const m = clothM();
  quiet(d.g, () => rope(d.g, a, b, sag, n, (x, y, z, k) => tint(d.g, hues[k % hues.length], () => d.g.tri(d.g.buf(m), [[x - 0.13, y, z], [x, y - 0.3, z + 0.02], [x + 0.13, y, z]], [0, 0.2, 1], [[0, 0], [0.07, 0.15], [0.13, 0]], [1, 0.9, 1]))));
};
const strung = (d: Scene3, a: V3, b: V3, n: number, sag = 0.35, glass?: ReturnType<typeof glassLamps>) => quiet(d.g, () => lanterns(d.c, a, b, n, sag, glass));
/** a boat of planks, bow to the right, for moving about on water */
/** all a boat's woodwork is one material in different colours, so it stays a few draw calls */
const WOOD = () => W('t:clap');
const wl = (g: Geo, a: V3, b: V3, r0: number, r1: number, n?: number) => tint(g, 0x8a6040, () => limb(g, WOOD(), a, b, r0, r1, n));
const wb = (g: Geo, x: number, y: number, z: number, w: number, h: number, d: number) => tint(g, 0x9a7048, () => g.box(WOOD(), x, y, z, w, h, d));
function hull(g: Geo, L: number, B: number, D: number, hex: number, deck = true) {
  const n = 10;
  const half = (t: number) => B * 0.5 * Math.min(1, Math.sin(Math.min(1, t * 2.4 + 0.42) * 1.571)) * (t > 0.6 ? Math.sqrt(Math.max(0, 1 - ((t - 0.6) / 0.4) ** 2)) : 1);
  const sheer = (t: number) => D * (0.62 + 0.55 * (t * 2 - 1) ** 2 * (t > 0.5 ? 1.25 : 0.8));
  const P = (t: number, s: number, k: number): V3 => [(t - 0.5) * L, -0.24 + (sheer(t) + 0.24) * k, s * half(t) * (0.45 + 0.55 * k)];
  tint(g, hex, () => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1) / n];
      for (const [k0, k1, q] of [[0.55, 1, 1], [0, 0.55, 0.8]]) {
        g.quad(W('t:clap'), P(a, 1, k1), P(b, 1, k1), P(b, 1, k0), P(a, 1, k0), { shade: q });
        g.quad(W('t:clap'), P(b, -1, k1), P(a, -1, k1), P(a, -1, k0), P(b, -1, k0), { shade: q });
      }
    }
    g.quad(W('t:clap'), P(0, -1, 1), P(0, 1, 1), P(0, 1, 0), P(0, -1, 0));
  });
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n];
    for (const s of [-1, 1]) wl(g, P(a, s, 1.03), P(b, s, 1.03), 0.035 * Math.max(1, B), 0.035 * Math.max(1, B), 4);
    const k = deck ? 0.78 : 0.4;
    tint(g, 0xa87c50, () => g.quad(WOOD(), P(a, -1, k), P(b, -1, k), P(b, 1, k), P(a, 1, k), { shade: deck ? 0.9 : 0.6 }));
  }
  return { half, sheer };
}
const bob = (x: number, y: number, z: number, ry: number, amp = 1, s = 1) => (m: THREE.Matrix4, t: number) =>
  m.compose(new THREE.Vector3(x, y + Math.sin(t * 0.9 + x) * 0.035 * amp, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t * 0.7 + z) * 0.03 * amp, ry + Math.sin(t * 0.23 + x) * 0.03, Math.sin(t * 0.8 + x * 2) * 0.022 * amp, 'YXZ')), new THREE.Vector3(s, s, s));

function fishingBoat(d: Scene3, x: number, z: number, ry: number, hex: number, sail: number, s = 1) {
  d.group.add(
    moving((g) => {
      hull(g, 1.9, 0.74, 0.34, hex, false);
      for (const dx of [-0.4, 0.12]) wb(g, dx, 0.16, 0, 0.16, 0.05, 0.6);
      wl(g, [0.3, 0, 0], [0.26, 1.7, 0], 0.04, 0.028, 5);
      // the sail, furled along its yard
      wl(g, [-0.35, 0.85, 0.02], [0.75, 1.55, 0.02], 0.028, 0.022, 4);
      tint(g, sail, () => {
        for (let k = 0; k < 5; k++) g.rock(W('t:weave', { double: true }), -0.2 + k * 0.2, 0.88 + k * 0.127, 0.03, 0.13, 0.075, 0.07, k, 0);
      });
      tint(g, 0xd8c8a0, () => g.rock(W('t:weave', { double: true }), -0.62, 0.2, 0.02, 0.2, 0.12, 0.2, 5, 1));
    }, bob(x, -0.14, z, ry, 1, s)),
  );
}
function sailingShip(d: Scene3, x: number, z: number, ry: number, o: { hull: number; band: number; sail: number; furled?: boolean; black?: boolean; s?: number; lamp?: boolean }) {
  d.group.add(
    moving((g) => {
      hull(g, 5.2, 1.5, 0.95, o.hull);
      cube(g, o.band, -0.2, 0.36, 0.735, 3.4, 0.09, 0.03);
      // cabin aft
      tint(g, o.hull, () => g.box(W('t:clap'), -1.9, 0.6, 0, 1.05, 0.72, 1.16));
      wb(g, -1.9, 1.32, 0, 1.2, 0.07, 1.3);
      for (const dx of [-0.26, 0.26]) g.box(flat(0x503818, 0xffb450), -1.9 + dx, 0.86, 0.585, 0.24, 0.24, 0.02);
      for (const [mx, h] of [[1.05, 3.6], [-0.5, 4.1]]) {
        wl(g, [mx, 0.4, 0], [mx, h, 0], 0.075, 0.045, 6);
        for (const [yy, w] of [[h - 0.6, 1.5], [h - 1.9, 2.1]]) {
          wb(g, mx, yy, 0.02, w, 0.06, 0.06);
          tint(g, o.sail, () => {
            if (o.furled) for (let k = 0; k < 7; k++) g.rock(W('t:weave', { double: true }), mx - w * 0.42 + (k * w * 0.84) / 6, yy - 0.05, 0.05, w * 0.09, 0.1, 0.09, k, 0);
            else {
              // a belly of wind in four strips
              for (let k = 0; k < 4; k++) {
                const [t0, t1] = [k / 4, (k + 1) / 4];
                const p = (t: number, s: number): V3 => [mx + s * w * (0.48 + t * 0.05), yy - t * 1.12, 0.06 + Math.sin(t * Math.PI) * 0.32];
                g.quad(W('t:weave', { double: true }), p(t0, -1), p(t0, 1), p(t1, 1), p(t1, -1), { shade: 0.9 + 0.12 * Math.cos(t0 * 3) });
              }
            }
          });
        }
        for (const s of [-1, 1]) for (const zz of [-0.6, 0.6]) wl(g, [mx, h - 0.4, 0], [mx + s * 0.5, 0.75, zz], 0.012, 0.012, 3);
        tint(g, o.black ? 0x282430 : 0xc84838, () => g.tri(g.buf(clothM()), [[mx, h + 0.02, 0], [mx, h - 0.24, 0], [mx - 0.7, h - 0.12, 0.05]], [0, 0.2, 1], [[0, 0], [0, 0.1], [0.3, 0.05]], [1, 1, 0.9]));
      }
      wl(g, [2.3, 0.9, 0], [3.4, 1.5, 0], 0.06, 0.03, 5);
      for (const dx of [0.3, 1.7]) wb(g, dx, 0.72, 0.1, 0.4, 0.3, 0.4);
      if (o.lamp !== false) {
        g.box(lampM(), -2.5, 1.45, 0, 0.12, 0.18, 0.12);
        wb(g, -2.5, 1.63, 0, 0.18, 0.05, 0.18);
      }
    }, bob(x, -0.16, z, ry, 0.7, o.s ?? 1)),
  );
  if (o.lamp !== false) d.c.glow(x - 2.5 * Math.cos(ry), 1.4, z + 0.3, 1.8, 0xffa648, d.night ? 0.6 : 0.2);
}
function lighthouse(d: Scene3, x: number, z: number, y: number, s: number) {
  const { g, c } = d;
  for (let k = 0; k < 9; k++) g.rock(W('mountain'), x + Math.cos(k * 0.7) * 1.3 * s, y - 0.4, z + Math.sin(k * 0.7) * 1.0 * s, 0.75 * s, 0.7 * s, 0.7 * s, k, 1);
  g.rock(W('mountain'), x, y - 0.3, z, 1.5 * s, 0.75 * s, 1.2 * s, 21, 2);
  const P: [number, number][] = [[0.78, 0], [0.7, 0.9], [0.62, 1.8], [0.55, 2.7], [0.5, 3.6]].map(([r, h]) => [r * s, h * s]);
  for (let k = 0; k + 1 < P.length; k++) tint(g, k % 2 ? 0xc85040 : 0xfaf6ee, () => g.lathe(W('t:adobe'), x, y + 0.3 * s, z, [P[k], P[k + 1]], 16, { uvW: 4 }));
  g.lathe(W('metal', { color: 0x4a5058 }), x, y + 3.9 * s, z, [[0.5 * s, 0], [0.72 * s, 0.08 * s], [0.72 * s, 0.14 * s], [0.4 * s, 0.14 * s]], 16);
  g.lathe(flat(0x605030, 0xffd080), x, y + 4.04 * s, z, [[0.34 * s, 0], [0.34 * s, 0.52 * s]], 10);
  for (let k = 0; k < 6; k++) cube(g, 0x3a4048, x + Math.cos(k * 1.047) * 0.36 * s, y + 4.04 * s, z + Math.sin(k * 1.047) * 0.36 * s, 0.05 * s, 0.54 * s, 0.05 * s);
  tint(g, 0xc85040, () => g.lathe(W('t:adobe'), x, y + 4.56 * s, z, [[0.5 * s, 0], [0.3 * s, 0.24 * s], [0.06 * s, 0.42 * s], [0.03 * s, 0.7 * s], [0, 0.72 * s]], 12));
  slab(g, flat(0x3a2a20), outline(x, y + 0.42 * s, 0.34 * s, 0.7 * s, 'round'), z + 0.66 * s, z + 0.76 * s);
  c.glow(x, y + 4.3 * s, z + 0.3, 3.4 * s, 0xffd890, d.night ? 0.8 : 0.3);
  if (d.night) d.group.add(beam(x, y + 4.3 * s, z, 15, 0xffe0a0, 0.5));
}
function windmill(d: Scene3, x: number, z: number, s: number, o: { wall: string; cap: string; hex?: number; sail?: number; ragged?: boolean }) {
  const { g } = d;
  const y = d.c.h(x, z) - 0.2;
  tint(g, o.hex ?? 0xffffff, () => g.lathe(W(o.wall), x, y, z, [[1.25 * s, 0], [1.05 * s, 1.2 * s], [0.84 * s, 2.7 * s]], 8, { uvW: 7 }));
  g.lathe(W(o.cap), x, y + 2.66 * s, z, [[1.08 * s, 0], [0.86 * s, 0.4 * s], [0.4 * s, 0.86 * s], [0, 1.0 * s]], 8, { uvW: 6 });
  window3(d.c, x, y + 1.5 * s, z + 0.92 * s, { w: 0.34 * s, h: 0.44 * s, sill: false });
  slab(g, W('lumber', { color: 0xa08060 }), outline(x, y + 0.2, 0.6 * s, 0.95 * s, 'round'), z + 1.0 * s, z + 1.2 * s);
  const hub: V3 = [x, y + 2.62 * s, z + 1.18 * s];
  limb(g, W('timber'), [x, hub[1], z], hub, 0.09 * s, 0.09 * s, 6);
  d.group.add(
    moving((q) => {
      q.rock(W('timber'), 0, 0, 0, 0.16 * s, 0.16 * s, 0.12 * s, 1, 1);
      for (let k = 0; k < 4; k++) {
        q.push(0, 0, 0.03, 0, 1, 0, (k * Math.PI) / 2);
        q.box(W('timber'), 0, 0, 0, 0.07 * s, 2.1 * s, 0.05 * s);
        for (let j = 0; j < 6; j++) q.box(W('timberH'), 0.17 * s, (0.5 + j * 0.3) * s, 0, 0.36 * s, 0.035 * s, 0.03 * s);
        tint(q, o.sail ?? 0xe8dcc0, () => {
          for (let j = 0; j < 5; j++) if (!o.ragged || hash2(k, j, 5) > 0.36) q.quad(W('t:weave', { double: true }), [0.02 * s, (0.82 + j * 0.3) * s, 0.03], [0.35 * s, (0.82 + j * 0.3) * s, 0.03], [0.35 * s, (0.5 + j * 0.3) * s, 0.03], [0.02 * s, (0.5 + j * 0.3) * s, 0.03]);
        });
        q.pop();
      }
    }, (m, t) => m.makeRotationZ(-t * (o.ragged ? 0.12 : 0.3)).setPosition(...hub)),
  );
}
/** an old giant of the forest with lights in its boughs */
function greatTree(d: Scene3, x: number, z: number, s: number, o: { leaf: string; lamps?: boolean; bark?: string; platform?: boolean }) {
  const { g, c } = d;
  const y = c.h(x, z) - 0.3;
  const bark = W(o.bark ?? 'bark');
  g.lathe(bark, x, y, z, [[1.15 * s, 0], [0.78 * s, 0.5 * s], [0.62 * s, 1.4 * s], [0.56 * s, 2.6 * s], [0.7 * s, 3.3 * s]], 12, { uvW: 5, jitter: (a, yy) => 1 + (0.16 / (1 + yy)) * Math.sin(a * 5) + 0.05 * Math.sin(a * 3 + yy) });
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05 + 0.3;
    limb(g, bark, [x + Math.cos(a) * 0.6 * s, y + 0.5 * s, z + Math.sin(a) * 0.5 * s], [x + Math.cos(a) * 1.7 * s, y + 0.02, z + Math.sin(a) * 1.3 * s], 0.24 * s, 0.07 * s, 5);
  }
  const Q: Ctx3 = { ...c, h: () => 0 };
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05;
    const e: V3 = [x + Math.cos(a) * 1.7 * s, y + (3.9 + (k % 2) * 0.5) * s, z + Math.sin(a) * 1.0 * s];
    limb(g, bark, [x, y + 2.7 * s, z], e, 0.3 * s, 0.14 * s, 6);
    bush({ ...Q, h: () => e[1] - 0.5 * s }, e[0], e[2], 2.9 * s, k + 3, o.leaf);
  }
  bush({ ...Q, h: () => y + 4.4 * s }, x, z, 3.6 * s, 11, o.leaf);
  if (o.platform) {
    g.lathe(W('lumberH'), x, y + 2.05 * s, z, [[1.2 * s, 0], [1.2 * s, 0.09], [0, 0.1]], 12, { uvW: 6 });
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      cube(g, 0x7a5434, x + Math.cos(a) * 1.13 * s, y + 2.1 * s, z + Math.sin(a) * 1.13 * s, 0.06, 0.42 * s, 0.06);
    }
    g.lathe(W('timberH'), x, y + 2.46 * s, z, [[1.16 * s, 0], [1.16 * s, 0.06]], 12);
    slab(g, flat(0x503010, 0xffb450), outline(x + 0.1, y + 2.15 * s, 0.4 * s, 0.7 * s, 'round'), z + 0.5 * s, z + 0.66 * s);
    // rungs up the trunk
    for (let k = 0; k < 8; k++) g.box(W('lumberH'), x - 0.42 * s, y + (0.35 + k * 0.22) * s, z + 0.62 * s - k * 0.012, 0.36 * s, 0.05, 0.05);
  }
  if (o.lamps)
    for (let k = 0; k < 9; k++) {
      const a = k * 0.75;
      const [px, py, pz] = [x + Math.cos(a) * (1.1 + (k % 3) * 0.45) * s, y + (2.9 + (k % 4) * 0.32) * s, z + 0.35 * s + Math.sin(a) * 1.1 * s];
      cube(g, 0x3a3028, px, py, pz, 0.02, 0.7, 0.02);
      g.lathe(lampM(), px, py - 0.24, pz, [[0.06, 0], [0.12, 0.09], [0.11, 0.18], [0.05, 0.26]], 6);
      c.glow(px, py - 0.12, pz + 0.1, 1.5, 0xffa648, d.night ? 0.55 : 0.32);
    }
}

/** rounded rocks and one or two bigger ones where land meets water */
const seaRock = (c: Ctx3, x: number, z: number, s: number, seed: number, weed = 0x5a6a3a) => {
  const m = W('mountain');
  c.g.rock(m, x, -0.35, z, 0.5 * s, 0.85 * s, 0.42 * s, seed, 1);
  c.g.rock(m, x + 0.42 * s, -0.35, z + 0.14, 0.3 * s, 0.5 * s, 0.26 * s, seed + 1, 1);
  tint(c.g, weed, () => c.g.rock(PLAIN(), x, -0.3, z + 0.02, 0.53 * s, 0.24, 0.45 * s, seed, 0));
};
/** every tile of a kind, with what lies beside it */
function each(d: Scene3, f: (x: number, y: number, k: Cell) => void) {
  for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) f(x, y, d.cells[y][x]);
}
const base = (d: Scene3, x: number, y: number) => d.cells[y]?.[x]?.base ?? '';
/** crusts of black stone along a lava bank, inside the lava's own tiles */
function banks(d: Scene3) {
  quiet(d.g, () =>
    each(d, (x, y, k) => {
      if (k.base !== 'lava') return;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = d.cells[y + dy]?.[x + dx];
        if (!n || n.base === 'lava' || /^bridge/.test(n.base)) continue;
        for (let i = 0; i < 2; i++) {
          const t = 0.25 + i * 0.5 + (hash2(x + i, y, 4) - 0.5) * 0.3;
          d.g.rock(W('t:basalt'), dx ? x + (dx > 0 ? 0.86 : 0.14) : x + t, -0.16, dy ? y + (dy > 0 ? 0.86 : 0.14) : y + t, 0.17 + hash2(x, y + i, 5) * 0.12, 0.2 + hash2(x, y + i, 6) * 0.2, 0.17, x * 7 + y + i, 0);
        }
      }
    }),
  );
}
/** little flat things on the ground: shells, leaves, pebbles */
function strewn(d: Scene3, on: RegExp, chance: number, f: (x: number, z: number, y: number, r: number) => void) {
  quiet(d.g, () =>
    each(d, (x, y, k) => {
      if (!on.test(k.base) || k.obj) return;
      for (let i = 0; i < 2; i++) {
        const r = hash2(x * 3 + i, y, 91);
        if (r > chance) continue;
        const [px, pz] = [x + hash2(x, y * 3 + i, 92), y + hash2(x + i, y, 93)];
        f(px, pz, d.c.h(px, pz), r / chance);
      }
    }),
  );
}

// ------------------------------------------------------------------ street furniture of each place

const roofedWell = (wall: string, cover: (g: Geo, x: number, z: number, y: number) => void, posts = 'timber'): Prop => (c, a) => {
  const y = c.h(a.x, a.z);
  const { g } = c;
  g.lathe(W(wall), a.x, y, a.z, [[0.52, 0], [0.5, 0.5], [0.54, 0.52], [0.54, 0.6], [0.38, 0.6], [0.36, 0.2], [0, 0.2]], 14, { uvW: 4 });
  g.lathe(flat(0x16324a), a.x, y + 0.3, a.z, [[0.37, 0], [0, 0.005]], 14);
  for (const s of [-1, 1]) g.box(W(posts), a.x + s * 0.47, y + 0.4, a.z, 0.1, 1.05, 0.12);
  g.box(W('timberH'), a.x, y + 1.05, a.z, 0.95, 0.08, 0.08);
  g.lathe(W('lumber'), a.x + 0.05, y + 0.68, a.z, [[0.07, 0], [0.1, 0.17]], 8);
  g.box(flat(0xb8a070), a.x + 0.05, y + 0.85, a.z, 0.03, 0.22, 0.03);
  cover(g, a.x, a.z, y + 1.38);
};
const gable = (tex: string, hex: number, trim = 'timberH') => (g: Geo, x: number, z: number, y: number) => tint(g, hex, () => roof(g, W(tex), W(trim), x - 0.7, x + 0.7, z - 0.52, z + 0.52, y, 0.46));
const thatchCap = (g: Geo, x: number, z: number, y: number) => g.lathe(W('t:thatch'), x, y - 0.12, z, [[0.82, 0], [0.78, 0.1], [0.44, 0.42], [0.06, 0.72], [0, 0.74]], 12, { uvW: 4 });
const snowCap = (g: Geo, x: number, z: number, y: number) => {
  gable('t:shake', 0xa07c66)(g, x, z, y);
  shell(g, W('snow'), x - 0.72, x + 0.72, z - 0.54, z + 0.56, [6, 6], (px, pz) => y + 0.56 - Math.abs(pz - z) * 0.88 + vnoise(px * 4, pz * 4) * 0.05, { rim: 0.08 });
};
const wellRoof = { wyn: gable('t:shake', 0x7aa0c4), lanternrest: gable('t:mossroof', 0xffffff), candlemere: gable('t:slates', 0xffffff) };

interface LampStyle {
  post: number;
  hex?: number;
  glass?: THREE.Material;
  head: 'box' | 'round' | 'cage';
  arm: 'crook' | 'straight' | 'none';
  h?: number;
  snow?: boolean;
}
const lampOf = (o: LampStyle): Prop => (c, a) => {
  const { g } = c;
  const y = c.h(a.x, a.z);
  const h = o.h ?? 1.75;
  const hex = o.hex ?? 0xffa648;
  const side = a.tx % 2 ? 1 : -1;
  tint(g, o.post, () => {
    g.lathe(PLAIN(), a.x, y, a.z, [[0.17, 0], [0.15, 0.12], [0.06, 0.2], [0.05, h]], 7);
  });
  let [lx, ly] = [a.x, y + h];
  if (o.arm === 'crook') {
    // bends over like a shepherd's staff
    const P: V3[] = [0, 1, 2, 3, 4].map((k) => [a.x + side * (0.26 - Math.cos((k / 4) * Math.PI) * 0.26), y + h + Math.sin((k / 4) * Math.PI) * 0.24, a.z]);
    tint(g, o.post, () => {
      for (let k = 0; k < 4; k++) limb(g, PLAIN(), P[k], P[k + 1], 0.045, 0.04, 5);
    });
    lx = a.x + side * 0.52;
    ly = y + h - 0.42;
  } else if (o.arm === 'straight') {
    cube(g, o.post, a.x + side * 0.16, y + h - 0.04, a.z, 0.5, 0.07, 0.07);
    limb(g, W('timber'), [a.x, y + h - 0.3, a.z], [a.x + side * 0.24, y + h - 0.03, a.z], 0.025, 0.025, 4);
    lx = a.x + side * 0.34;
    ly = y + h - 0.44;
  }
  const m = o.glass ?? lampM();
  const dark = 0x3a3634;
  if (o.head === 'round') g.lathe(m, lx, ly, a.z, [[0.06, 0], [0.14, 0.1], [0.15, 0.2], [0.06, 0.32]], 8);
  else {
    g.box(m, lx, ly + 0.02, a.z, 0.18, 0.26, 0.18);
    if (o.head === 'cage') for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cube(g, dark, lx + dx * 0.1, ly, a.z + dz * 0.1, 0.03, 0.3, 0.03);
  }
  cube(g, dark, lx, ly - 0.03, a.z, 0.24, 0.05, 0.24);
  g.lathe(W('metal', { color: 0x4a4440 }), lx, ly + 0.28, a.z, [[0.2, 0], [0.07, 0.1], [0.02, 0.2]], 6);
  if (o.snow) tint(g, 0xffffff, () => g.rock(W('snow'), lx, ly + 0.38, a.z, 0.15, 0.07, 0.15, 3, 0));
  c.glow(lx, ly + 0.15, a.z, 2.1, hex, c.night ? 0.55 : 0.28);
  c.emit({ x: lx, y: ly + 0.1, z: a.z + 0.15, color: hex, power: c.night ? 9 : 3.5, range: 7, flicker: 0.15 });
};
const fireBasket = (stone: string, hex: number, snow = false, day = 5): Prop => (c, a) => {
  const y = c.h(a.x, a.z);
  const { g } = c;
  g.lathe(W(stone), a.x, y, a.z, [[0.34, 0], [0.3, 0.14], [0.16, 0.26], [0.14, 0.72], [0.3, 0.92], [0.36, 1.08], [0.28, 1.06], [0, 0.98]], 10, { uvW: 2 });
  if (snow) g.rock(W('snow'), a.x, y - 0.06, a.z, 0.5, 0.2, 0.42, a.seed, 1);
  flame(c, a.x, y + 1.1, a.z, 1.6, hex);
  g.lathe(flat(0x401000, hex), a.x, y + 1.02, a.z, [[0.2, 0], [0.13, 0.14], [0, 0.38]], 6);
  c.emit({ x: a.x, y: y + 1.6, z: a.z + 0.15, color: hex, power: c.night ? 12 : day, range: 9, flicker: 0.35 });
};
const stallOf = (hues: [number, number], goods: (c: Ctx3, x: number, y: number, z: number, k: number) => void): Prop => (c, a) => {
  const { g } = c;
  const y = c.h(a.x, a.z);
  g.box(W('timber'), a.x, y, a.z, 1, 0.62, 0.6);
  g.box(W('lumberH'), a.x, y + 0.62, a.z, 1.02, 0.09, 0.78);
  for (let k = 0; k < 4; k++) goods(c, a.x - 0.36 + k * 0.24, y + 0.71, a.z + 0.04, k + a.tx * 4);
  if (a.same(-1, 0)) return;
  let n = 1;
  while (a.same(n, 0)) n++;
  const [x0, x1] = [a.x - 0.56, a.x + n - 0.44];
  for (const x of [x0 + 0.05, x1 - 0.05]) for (const z of [a.z - 1.25, a.z + 0.42]) g.box(W('timber'), x, y, z, 0.08, z > a.z ? 1.62 : 2.05, 0.08);
  const m = clothM();
  const s = Math.round((x1 - x0) / 0.36);
  for (let i = 0; i < s; i++) {
    const [p, q] = [x0 + ((x1 - x0) * i) / s, x0 + ((x1 - x0) * (i + 1)) / s];
    tint(g, hues[i % 2], () => {
      g.quad(m, [p, y + 2.1, a.z - 1.35], [q, y + 2.1, a.z - 1.35], [q, y + 1.62, a.z + 0.62], [p, y + 1.62, a.z + 0.62]);
      g.quad(m, [p, y + 1.62, a.z + 0.62], [q, y + 1.62, a.z + 0.62], [(p + q) / 2 + 0.1, y + 1.4, a.z + 0.64], [(p + q) / 2 - 0.1, y + 1.4, a.z + 0.64], { shade: 0.9 });
    });
  }
};
const fish = (c: Ctx3, x: number, y: number, z: number, k: number) => {
  if (k % 4 === 3) return void c.g.lathe(W('t:thatch'), x, y, z, [[0.09, 0], [0.12, 0.12], [0.09, 0.1]], 7);
  for (let j = 0; j < 3; j++) {
    const hex = [0xa8c4d0, 0xd8907a, 0x88a8b8][(k + j) % 3];
    tint(c.g, hex, () => c.g.rock(PLAIN(), x, y + 0.03, z - 0.18 + j * 0.16, 0.1, 0.035, 0.045, j, 0));
    cube(c.g, hex, x + 0.12, y + 0.02, z - 0.18 + j * 0.16, 0.04, 0.03, 0.08);
  }
};
/** wrought iron between stone posts */
const ironFence: Prop = (c, a) => {
  const { g } = c;
  const y = c.h(a.x, a.z);
  const m = W('metal', { color: 0x4a4650 });
  const [L, R, U, D] = [a.same(-1, 0), a.same(1, 0), a.same(0, -1), a.same(0, 1)];
  const along = L || R;
  const post = (a.tx + a.ty) % 3 === 0 || (L ? 1 : 0) + (R ? 1 : 0) + (U ? 1 : 0) + (D ? 1 : 0) < 2;
  if (post) {
    g.box(W('t:valestone'), a.x, y - 0.1, a.z, 0.3, 0.98, 0.3);
    g.box(W('base', { color: 0xa898a8 }), a.x, y + 0.88, a.z, 0.38, 0.08, 0.38);
    g.rock(W('base', { color: 0xa898a8 }), a.x, y + 1.02, a.z, 0.11, 0.12, 0.11, 2, 0);
  }
  const w: [number, number] = [L ? -0.5 : 0, R ? 0.5 : 0];
  if (along) {
    for (const yy of [0.16, 0.66]) g.box(m, a.x + (w[0] + w[1]) / 2, y + yy, a.z, w[1] - w[0], 0.04, 0.04);
    for (let t = w[0] + 0.08; t < w[1]; t += 0.17) {
      g.box(m, a.x + t, y + 0.02, a.z, 0.03, 0.78, 0.03);
      g.lathe(m, a.x + t, y + 0.8, a.z, [[0.035, 0], [0, 0.1]], 4);
    }
  } else if (U || D) {
    const v: [number, number] = [U ? -0.5 : 0, D ? 0.5 : 0];
    for (const yy of [0.16, 0.66]) g.box(m, a.x, y + yy, a.z + (v[0] + v[1]) / 2, 0.04, 0.04, v[1] - v[0]);
    for (let t = v[0] + 0.08; t < v[1]; t += 0.17) g.box(m, a.x, y + 0.02, a.z + t, 0.03, 0.8, 0.03);
  }
};
/** split hazel woven between stakes */
const wattle: Prop = (c, a) => {
  const { g } = c;
  const y = c.h(a.x, a.z);
  const dirs = ([[-1, 0], [1, 0], [0, -1], [0, 1]] as const).filter(([dx, dy]) => a.same(dx, dy));
  g.box(W('timber'), a.x, y - 0.05, a.z, 0.09, 0.78, 0.09);
  for (const [dx, dy] of dirs) {
    g.box(W('timber'), a.x + dx * 0.33, y - 0.05, a.z + dy * 0.33, 0.06, 0.7, 0.06);
    for (let k = 0; k < 5; k++) limb(g, W('lumber', { color: 0xd8c0a0 }), [a.x, y + 0.1 + k * 0.11, a.z + (dx ? (k % 2 ? 0.05 : -0.05) : 0)], [a.x + dx * 0.5, y + 0.11 + k * 0.11, a.z + dy * 0.5 + (dx ? (k % 2 ? -0.05 : 0.05) : 0)], 0.032, 0.032, 4);
  }
};
const mooredBoat: Prop = () => {};

const seaFlags = [0xd84a3a, 0xf0d048, 0x3a6ab0, 0xf4f0e8, 0x3a8a6a];
const day = (d: Scene3) => (d.night ? 0.32 : 1);
const life = (d: Scene3, l: Flock[]) => {
  const o = flocks(l, day(d));
  if (o) d.group.add(o);
};

// ------------------------------------------------------------------ the places

const NIGHT_SEA: Partial<Mood> = { sun: 0x80a0f0, sunPower: 1.25, sky: 0x3a62a8, ground: 0x2a3048, fog: 0x1c2c54, back: 0x16244a };

export const LOOKS: Record<string, Look> = {
  wyn: {
    ground: { path: 't:setts' },
    day: { back: 0xb4d0dc, fog: 0xc8dce0, fogNear: 12 },
    night: NIGHT_SEA,
    props: {
      lamp: lampOf({ post: 0x3e6f9c, head: 'cage', arm: 'straight' }),
      counter: stallOf([0x3e78a8, 0xf6f0e4], fish),
      boat: mooredBoat,
      well: roofedWell('t:fieldstone', wellRoof.wyn),
    },
    tree: (x, y) => (hash2(x, y, 5) < 0.28 ? 'pine' : null),
    dress: (d) => {
      const { c, g } = d;
      lighthouse(d, 31.6, -1.2, -0.2, 1.0);
      sailingShip(d, 28.1, 3.1, 0.12, { hull: 0xd8c8a8, band: 0x3e6f9c, sail: 0xf4ecd8, furled: true });
      fishingBoat(d, 27.5, 7.5, 0.2, 0xc8584a, 0xe8c890, 0.62);
      fishingBoat(d, 27.3, 14.4, -0.3, 0x5a9ab0, 0xf0ead8, 0.9);
      flags(d, [8.9, 2.75, 4.4], [13.1, 2.75, 4.4], 9, seaFlags);
      flags(d, [8.9, 2.75, 16.2], [12.1, 2.75, 16.2], 7, seaFlags);
      // rope and floats along the pier, a gull on every other post
      each(d, (x, y, k) => {
        if (k.base !== 'dock') return;
        if (base(d, x + 1, y) === 'water' && (x + y) % 2 === 0) {
          limb(g, W('timber'), [x + 0.96, -0.7, y + 0.5], [x + 0.96, 0.62, y + 0.5], 0.08, 0.07, 6);
          tint(g, 0xc8b080, () => g.lathe(W('t:weave'), x + 0.96, 0.34, y + 0.5, [[0.11, 0], [0.12, 0.05], [0.11, 0.1]], 7));
          if (hash2(x, y, 3) < 0.5) perched(c, x + 0.96, 0.62, y + 0.5, 0xf8f8f4, 0x9aa4ac, 1, hash2(x, y, 4) < 0.5 ? 1 : -1);
        }
      });
      for (const [x, z, s] of [[25.4, 1.4, 0.7], [26.4, 18.6, 1], [28.7, 17.2, 0.8], [30.5, 9.5, 1.1], [31, 13.2, 0.8]]) seaRock(c, x, z, s, Math.round(x * 9));
      strewn(d, /^sand/, 0.35, (x, z, y, r) => cube(g, [0xf4e4d8, 0xe8a898, 0xf8f8f0][Math.floor(r * 3)], x, y, z, 0.07, 0.035, 0.06));
      life(d, [{ kind: 'gull', at: [26.5, 5.2, 7], r: 5, n: 7 }, { kind: 'gull', at: [14, 6.2, 1], r: 6, n: 3 }, ...(d.night ? [] : [{ kind: 'butterfly' as const, at: [9, 0.9, 8.4] as V3, r: 2.4, n: 5 }, { kind: 'butterfly' as const, at: [20, 0.8, 8] as V3, r: 1.8, n: 4 }])]);
    },
  },

  cinder: {
    ground: { path: 't:clinker' },
    day: { sun: 0xffb078, sunPower: 2.3, sky: 0x8888a8, ground: 0x6a4438, ambient: 1.05, fog: 0x7a5650, back: 0x6a4a50, saturation: 1.02 },
    night: { sun: 0x8888d0, sunPower: 0.95, sky: 0x48406a, ground: 0x4a2420, fog: 0x2c1828, back: 0x1c1020 },
    props: {
      torch: fireBasket('t:basalt', 0xff8a38),
      well: roofedWell('t:basalt', gable('t:plates', 0xffffff)),
    },
    tree: (x, y) => (hash2(x, y, 5) < 0.55 ? 't:columns' : null),
    wild: (x, y) => (hash2(x, y, 6) < 0.4 ? 't:columns' : null),
    clear: (x, y) => y < 0 && Math.abs(x - 11.5) < 4.2 - (y + 1) * 0.1,
    dress: (d) => {
      const { c, g } = d;
      volcano(d, 12, -8.4, 4.4, 3.4, 0xb09aa0);
      banks(d);
      // the old sluice where the fire comes out of the hill
      const m = W('t:basalt');
      for (const x of [10.75, 13.25]) g.box(m, x, -0.2, 0.9, 0.55, 2.5, 0.8);
      g.box(m, 12, 1.75, 0.9, 3.0, 0.5, 0.9);
      for (let k = 0; k < 5; k++) g.box(W('metal', { color: 0x5a4c48 }), 11.2 + k * 0.4, 0.65, 0.95, 0.08, 1.2, 0.08);
      for (const x of [10.75, 13.25]) g.lathe(flat(0x401008, 0xff7a30), x, 2.3, 0.9, [[0.16, 0], [0.1, 0.16], [0, 0.34]], 6), c.glow(x, 2.45, 1, 1.8, 0xff7a30, 0.45);
      for (const y of [3, 9, 15]) c.glow(12, 0.1, y, 3.2, 0xff6020, d.night ? 0.32 : 0.16);
      life(d, [{ kind: 'bat', at: [13, 5, 3], r: 6, n: 4 }]);
    },
  },

  greyfen: {
    ground: { path: 't:peatpath' },
    day: { sun: 0xe0d0e0, sunPower: 1.9, sky: 0x9098b8, ground: 0x5a5444, ambient: 1.05, fog: 0x8a8ca4, back: 0x8488a0 },
    night: { sun: 0x8098d8, sky: 0x3a5488, fog: 0x243048, back: 0x182038 },
    // the fog has lifted off the moor
    dawn: { mood: { sun: 0xffd49a, sunPower: 3.1, sky: 0xa0b0dc, ground: 0x6a6048, fog: 0xd8c8b8, back: 0xb8b4b8, fogNear: 14, fogFar: 60, cloud: 0.3 }, air: [['motes', 1], ['petals', 0.4]] },
    props: {
      well: roofedWell('t:fieldstone', thatchCap),
      lamp: lampOf({ post: 0x4a4038, head: 'round', arm: 'crook' }),
      fence: wattle,
    },
    tree: (x, y) => (hash2(x, y, 5) < 0.2 ? 'deadtree' : hash2(x, y, 5) < 0.3 ? 't:stone' : null),
    wild: (x, y) => (hash2(x, y, 6) < 0.25 ? 'deadtree' : null),
    clear: (x, y) => Math.hypot(x - 9.5, (y + 2.6) * 1.1) < 3.1 || Math.hypot(x - 22, (y + 3.8) * 1.1) < 3,
    dress: (d) => {
      const { c, g } = d;
      windmill(d, 9.5, -2.4, 1.6, { wall: 't:boards', cap: 't:thatch', hex: 0xd0c8c0, sail: 0xa89c88, ragged: true });
      // a ring of old stones on the hill, still faintly awake
      for (let k = 0; k < 6; k++) standing(c, 22.5 + Math.cos(k * 1.05) * 2.2, -4.2 + Math.sin(k * 1.05) * 1.2, 1.5 + (k % 3) * 0.3, k + 40, k % 2 ? 0x70d0c0 : 0);
      // rushes round the bog, and lights that lead nowhere
      quiet(g, () => each(d, (x, y, k) => {
        if (k.base !== 'bog') return;
        for (let i = 0; i < 5; i++) tuft(c, 'tuftReed', x + hash2(x, i, 41), y + hash2(y, i + x, 42), 0.7, i + x, 0.9, 6);
        if (hash2(x, y, 7) < 0.3) c.glow(x + 0.5, 0.5 + hash2(x, y, 8) * 0.3, y + 0.4, 0.8, 0x80f0c0, 0.5);
      }));
      if (!d.flags.has('long_night_over')) d.group.add(mist(-3, -3, d.W + 3, d.H + 2, (x, z) => (z < 0 ? c.h(x, z) : 0), d.night ? 0x7088b0 : 0xc0c4d4, d.night ? 0.24 : 0.22, (x, z) => 0.5 + 0.5 * smooth(0.35, 0.7, vnoise(x * 0.18, z * 0.18, 4))));
      life(d, [{ kind: 'crow', at: [15, 5.4, 4], r: 5, n: 6 }, { kind: 'moth', at: [12.5, 1.3, 9.6], r: 0.8, n: 4 }]);
    },
  },

  lanternrest: {
    ground: { path: 't:leaflitter' },
    day: { sunPower: 2.9, sun: 0xffe0a0, sky: 0x90c0a0, ground: 0x5a6a38, fog: 0xa8c098, back: 0x90b090, ambient: 1.0 },
    night: { sun: 0x78a0d0, sky: 0x2e5a78, ground: 0x283828, fog: 0x142a34, back: 0x0c1c28 },
    air: (n) => (n ? [['fireflies', 1.4]] : [['motes', 1], ['fireflies', 0.5]]),
    props: {
      lamp: lampOf({ post: 0x5a4028, head: 'round', arm: 'crook' }),
      well: roofedWell('t:fieldstone', wellRoof.lanternrest),
    },
    tree: (x, y) => (hash2(x, y, 5) < 0.5 ? 't:oak' : hash2(x, y, 5) < 0.68 ? 't:darkpine' : null),
    wild: (x, y) => (hash2(x, y, 6) < 0.6 ? 't:oak' : null),
    clear: (x, y) => Math.hypot(x - 9.2, (y + 2.4) * 1.1) < 2.8,
    dress: (d) => {
      const { c } = d;
      greatTree(d, 9.2, -2.2, 1.15, { leaf: 'leafA', lamps: true, platform: true });
      // strings of light from roof to roof, over the lanes
      const Y = 2.55;
      strung(d, [6.9, Y, 4.5], [11.1, Y, 4.5], 6);
      strung(d, [18, Y, 4.5], [20, Y, 4.5], 3, 0.2);
      strung(d, [6.9, Y + 0.1, 13.4], [19.1, Y + 0.1, 13.4], 13, 0.6);
      strung(d, [0.7, Y, 7.4], [2.2, Y, 4.5], 3, 0.2);
      for (const x of [0.5, 25.5]) for (const z of [7.5, 13.5]) glowcap(c, x + (x < 1 ? 0.3 : -0.3), z, 1.1, 0xffb060, Math.round(z), false);
      if (!d.night) for (const [x, z] of [[1.5, 9], [8.6, 5.6], [24, 9]]) d.group.add(shaft(x + 2.0, 5.2, z - 3, 1.3, 5, -0.4, 0.42, 0xfff0b0, 0.11));
      life(d, [{ kind: 'moth', at: [13, 2.3, 13.2], r: 2.4, n: 7 }, { kind: d.night ? 'bat' : 'swallow', at: [13, 5.4, 5], r: 6, n: 5 }, ...(d.night ? [] : [{ kind: 'butterfly' as const, at: [16, 0.8, 11] as V3, r: 2.4, n: 6 }])]);
    },
  },

  hearthwick: {
    ground: { path: 't:snowpath' },
    day: { sunPower: 1.55, sun: 0xffdcb8, sky: 0x9cc0f4, ground: 0x7c90b8, ambient: 0.92, fog: 0xb4c8e4, back: 0xa0b8d8 },
    night: { sun: 0x90b0f8, sunPower: 1.05, sky: 0x4668b0, ground: 0x34406a, ambient: 0.72, fog: 0x203058, back: 0x101c3c },
    // it has stopped snowing, and it drips
    dawn: { mood: { sun: 0xffd09a, sunPower: 1.9 }, air: [['motes', 1]] },
    props: { torch: fireBasket('t:fieldstone', 0xff9a40, true, 2), well: roofedWell('t:fieldstone', snowCap) },
    tree: (x, y) => (hash2(x, y, 5) < 0.14 ? 't:snowrock' : null),
    clear: (x, y) => y < -5 || Math.hypot(x - 20, (y + 3.4) * 1.1) < 2.4,
    dress: (d) => {
      const { c } = d;
      range(d, { h: 3.6, seed: 12, snow: true, hex: 0x6a7ca8 });
      // the rune stone on the hill, and a ring of small ones
      standing(c, 20, -3.4, 3.1, 7, 0x70c8ff);
      for (let k = 0; k < 5; k++) standing(c, 20 + Math.cos(0.4 + k * 0.6) * 2.1, -3.2 + Math.sin(0.4 + k * 0.6) * 1.2, 0.9, 50 + k);
      flags(d, [7, 3.1, 4.4], [11.1, 3.1, 4.4], 9, [0xb84038, 0xe0a840, 0x3a5a8a, 0xf0e8d8]);
      flags(d, [18, 3.1, 4.4], [21.1, 3.1, 4.4], 7, [0xb84038, 0xe0a840, 0x3a5a8a, 0xf0e8d8]);
      // fish drying behind the shop
      if (d.night) {
        aurora(d, 14, -10, 34, 5.5);
      }
      life(d, [{ kind: 'crow', at: [17, 6, 2], r: 6, n: 4 }]);
    },
  },

  tidewell: {
    ground: { path: 't:shellpath' },
    day: { sun: 0xfff0cc, sunPower: 2.75, sky: 0x9cd4f8, ground: 0xb89a68, ambient: 1.0, fog: 0xb8e0ec, back: 0x90ccdc },
    night: { ...NIGHT_SEA, sky: 0x2e6a98, ground: 0x3a3a48, back: 0x123048, fog: 0x18405c },
    grows: { sand: ['tuftDry', 0.5], sand2: ['tuftReed', 1] },
    props: { torch: fireBasket('t:adobe', 0xffa040), boat: mooredBoat, well: roofedWell('t:adobe', (g, x, z, y) => tint(g, 0x4a92c4, () => g.lathe(W('t:adobe'), x, y - 0.1, z, [[0.62, 0], [0.5, 0.3], [0.2, 0.48], [0, 0.5]], 14, { uvW: 4 }))) },
    dress: (d) => {
      const { c, g } = d;
      fishingBoat(d, 19.4, 16.5, 0.25, 0x3a86b8, 0xf4ecd8, 1.05);
      fishingBoat(d, 6.4, 16.6, -0.2, 0xe0a048, 0xe8dcc0, 0.95);
      sailingShip(d, 27.5, 20.5, -0.3, { hull: 0xa87850, band: 0xe8dcc0, sail: 0xe8d0a0 });
      // the drowned gate the town drew its salt from
      const m = W('t:fieldstone', { color: 0xf0e8d8 });
      for (const x of [23.1, 25.3]) {
        g.box(m, x, -1, 16.6, 0.5, 2.6, 0.5);
        g.box(m, x, 1.5, 16.6, 0.7, 0.18, 0.7);
      }
      slab(g, m, [[23.0, 1.68], [24.3, 1.68], [24.2, 2.1], [23.6, 2.2], [23.0, 2.05]], 16.38, 16.82);
      for (const x of [23.1, 25.3]) tint(g, 0x5a7a48, () => g.box(PLAIN(), x, -0.3, 16.6, 0.54, 0.34, 0.54));
      perched(c, 25.3, 1.68, 16.6, 0xf8f8f4, 0x9aa4ac, 1.1, -1);
      for (const [x, z, s] of [[2.4, 16.5, 1], [10.2, 16.8, 0.6], [16.5, 17.4, 0.7], [0.5, 15.6, 0.9], [27.2, 15.8, 0.6]]) seaRock(c, x, z, s, Math.round(x * 9));
      flags(d, [7, 2.7, 4.5], [11.1, 2.7, 4.5], 9, [0x3a90c0, 0xf8f4e8, 0xe89048, 0xf8f4e8]);
      strung(d, [18, 2.7, 4.5], [21.1, 2.7, 4.5], 4, 0.25);
      strung(d, [7, 2.7, 12.5], [16.1, 2.7, 12.5], 9, 0.5);
      strewn(d, /^sand/, 0.12, (x, z, y, r) => {
        if (r < 0.2) for (let k = 0; k < 5; k++) cube(g, 0xe88858, x + Math.cos(k * 1.257) * 0.07, y, z + Math.sin(k * 1.257) * 0.07, 0.06, 0.03, 0.06);
        else cube(g, [0xf4e4d8, 0xe8a898, 0xf8f8f0][Math.floor(r * 3)], x, y, z, 0.08, 0.04, 0.06);
      });
      life(d, [{ kind: 'parrot', at: [9.5, 4.2, 1.5], r: 4, n: 5 }, { kind: 'gull', at: [16, 4.6, 15], r: 5.5, n: 6 }]);
    },
  },

  cullet: {
    ground: { path: 't:brickpath' },
    day: { sun: 0xffc890, sunPower: 2.7, sky: 0xa8a8d8, ground: 0x9a6a50, fog: 0xc0a0a0, back: 0xa890a8 },
    night: { sun: 0x9898f0, sky: 0x50509a, ground: 0x4a3040, fog: 0x2a2450, back: 0x1a1638 },
    air: () => [['embers', 0.5], ['motes', 0.6]],
    props: {
      lamp: (c, a) => {
        const g = glassLamps()[a.seed % 4];
        lampOf({ post: 0x6a5040, head: 'round', arm: 'none', h: 1.6, glass: g.m, hex: g.hex })(c, a);
      },
      furnaceCold: (c, a) => {
        // the town's great furnace: three mouths under one brick shoulder
        if (a.same(-1, 0) || a.same(0, -1)) return;
        const { g } = c;
        const [x, z] = [a.x + 1, a.z + 0.5];
        const y = c.h(x, z) - 0.05;
        const b = W('t:kilnbrick');
        g.box(W('base', { color: 0xc8a890 }), x, y, z, 2.96, 0.24, 1.9);
        g.box(b, x, y + 0.24, z, 2.8, 0.92, 1.74);
        g.box(W('base', { color: 0xc8a890 }), x, y + 1.16, z, 2.96, 0.14, 1.88);
        shell(g, b, x - 1.4, x + 1.4, z - 0.85, z + 0.85, [8, 8], (px, pz) => y + 1.28 + 0.52 * Math.sqrt(Math.max(0, 1 - ((px - x) / 1.42) ** 2)) * Math.sqrt(Math.max(0, 1 - ((pz - z) / 0.88) ** 2)));
        bottleKiln(c, x, z - 0.2, y + 1.5, 0.5, 1.5, (px, py, pz) => (c as Scene3['c']).smoke?.push([px, py, pz]));
        const l = glassLamps();
        for (let k = -1; k <= 1; k++) {
          slab(g, W('base', { color: 0xc8a890 }), outline(x + k * 0.9, y + 0.26, 0.66, 0.76, 'round'), z + 0.8, z + 0.92);
          slab(g, flat(0x501408, 0xf06820), outline(x + k * 0.9, y + 0.3, 0.46, 0.6, 'round'), z + 0.86, z + 0.94);
          c.glow(x + k * 0.9, y + 0.55, z + 1.05, 1.5, 0xff7830, c.night ? 0.5 : 0.3);
          g.lathe(l[k + 1].m, x + k * 0.9 + 0.44, y + 1.3, z + 0.76, [[0.06, 0], [0.1, 0.12], [0.03, 0.24], [0.04, 0.32]], 8);
        }
        if (c.night) c.emit({ x, y: y + 0.8, z: z + 1.7, color: 0xff8a40, power: 9, range: 7, flicker: 0.2 });
      },
      well: roofedWell('t:kilnbrick', gable('t:panes', 0xffffff)),
    },
    tree: (x, y) => (hash2(x, y, 5) < 0.2 ? 'glasspine' : hash2(x, y, 5) < 0.3 ? 't:shards' : null),
    clear: (x, y) => y < -2 && Math.abs(x - 8.5) < 4.2,
    dress: (d) => {
      volcano(d, 9, -8.4, 4.2, 3.4, 0xc8a8b8, 0xff9050);
      const L = glassLamps();
      strung(d, [7, 2.7, 4.5], [11.1, 2.7, 4.5], 6, 0.35, L);
      strung(d, [18, 2.7, 4.5], [21.1, 2.7, 4.5], 5, 0.3, L);
      strung(d, [7, 2.7, 12.5], [20.1, 2.7, 12.5], 14, 0.65, L);
      strewn(d, /^kiln/, 0.2, (x, z, y, r) => d.g.rock(L[Math.floor(r * 4)].m, x, y + 0.01, z, 0.05, 0.04, 0.05, Math.round(r * 90), 0));
      life(d, [{ kind: 'swallow', at: [13, 5.8, 4], r: 6, n: 5 }, { kind: 'moth', at: [13.5, 2.3, 12.4], r: 2, n: 5 }]);
    },
  },

  candlemere: {
    ground: { path: 't:flags' },
    day: { sun: 0xffb878, sunPower: 2.75, sky: 0x9c90c0, ground: 0x7a5a38, ambient: 1.05, fog: 0xc09078, back: 0xa88088 },
    night: { sun: 0x9a98e8, sunPower: 1.1, sky: 0x4c4a90, ground: 0x4a3430, fog: 0x2a2048, back: 0x1c1634 },
    air: () => [['leaves', 1]],
    props: { well: roofedWell('t:valestone', wellRoof.candlemere), fence: wattle, lamp: lampOf({ post: 0x3a3440, head: 'cage', arm: 'none', h: 1.55 }) },
    tree: (x, y, k) => (k === 'pine' ? null : hash2(x, y, 5) < 0.3 ? 't:amber' : hash2(x, y, 5) < 0.6 ? 't:rust' : null),
    wild: (x, y) => (hash2(x, y, 6) < 0.3 ? 't:amber' : hash2(x, y, 6) < 0.62 ? 't:rust' : null),
    clear: (x, y) => y < -2 && Math.abs(x - 20.5) < 3,
    dress: (d) => {
      const { g } = d;
      manorOnTheHill(d, 21, -7.4, 0.5);
      strung(d, [7, 2.8, 4.4], [12.1, 2.8, 4.4], 7);
      strung(d, [19, 2.8, 4.4], [23.1, 2.8, 4.4], 6);
      strung(d, [7, 2.8, 14.4], [23.1, 2.8, 14.4], 15, 0.7);
      strewn(d, /^(vale|path)/, 0.4, (x, z, y, r) => cube(g, [0xd88830, 0xb84a24, 0xe8b440, 0x9a5a2c][Math.floor(r * 4)], x, y + 0.01, z, 0.09, 0.012, 0.07));
      life(d, [{ kind: 'crow', at: [16, 6, 3], r: 6, n: 6 }, { kind: d.night ? 'bat' : 'swallow', at: [10, 5, 10], r: 5, n: 4 }]);
    },
  },

  lastlight: {
    dark: true,
    ground: { path: 't:mud' },
    night: { sun: 0xa88ae8, sunPower: 1.15, sky: 0x503f80, ground: 0x4a3038, ambient: 0.85, fog: 0x2a1c40, back: 0x1a1030 },
    props: { lamp: lampOf({ post: 0x6a5038, head: 'cage', arm: 'crook', h: 1.7 }), torch: fireBasket('t:basalt', 0xff9a48) },
    // stakes where a village would have woods
    tree: (x, y) => (y === 1 || (y >= 2 && y < 19 && (x === 0 || x === 29)) || (y === 20) ? 't:stakes' : hash2(x, y, 5) < 0.3 ? 't:columns' : null),
    clear: (x, y) => y < 0 && Math.abs(x - 14) < 3.6 - y * 0.2,
    dress: (d) => {
      castleAfar(d, 14.5, -7.6, 0.5);
      watchtower(d, 1.6, 0.4);
      watchtower(d, 27.6, 0.4);
      strung(d, [8.1, 2.55, 5.4], [13.0, 2.75, 2.7], 6, 0.35);
      strung(d, [15.9, 2.75, 2.7], [21.1, 2.55, 5.4], 6, 0.35);
      life(d, [{ kind: 'moth', at: [14.4, 1.8, 9.3], r: 3, n: 7 }, { kind: 'bat', at: [14, 5.5, 4], r: 7, n: 5 }]);
      d.group.add(mist(-3, -2, d.W + 3, d.H + 2, () => 0, 0x5a4880, 0.24));
    },
  },

  thornveil: {
    dark: true,
    ground: { path: 't:leaflitter' },
    night: { sun: 0x80b0e8, sunPower: 1.3, sky: 0x2c5a80, ground: 0x24342c, fog: 0x14303c, back: 0x0c1c28 },
    air: () => [['fireflies', 1.3], ['spores', 0.4]],
    tree: (x, y) => (hash2(x, y, 5) < 0.5 ? 't:oak' : hash2(x, y, 5) < 0.62 ? 'deadtree' : null),
    wild: (x, y) => (hash2(x, y, 6) < 0.5 ? 't:darkpine' : 't:oak'),
    dress: (d) => {
      const { c, g } = d;
      // toadstools that shine at the foot of the trees, and eyes between the trunks
      let n = 0;
      quiet(g, () => each(d, (x, y, k) => {
        if (k.obj !== 'tree' && k.obj !== 'pine') return;
        const open = d.cells[y + 1]?.[x] && !d.cells[y + 1][x].solid;
        if (!open || y >= d.H - 2) return;
        const r = hash2(x, y, 61);
        if (r < 0.3) glowcap(c, x + 0.25 + r, y + 0.86, 0.55 + r, [0x40ffd0, 0x70b0ff, 0xb0ff80][(x >> 3) % 3], Math.floor(r * 999), n++ % 3 === 0);
        else if (r > 0.9) for (const s of [-1, 1]) g.box(flat(0x302000, 0xffd040), x + 0.5 + s * 0.06, c.h(x, y) + 0.72, y + 0.62, 0.045, 0.045, 0.02);
      }));
      for (const [x, z] of [[9, 9], [17.5, 7], [22, 14], [27, 5], [12, 14]]) d.group.add(shaft(x + 1.8, 5.4, z - 3, 1.7, 5, -0.36, 0.4, 0x90c0ff, 0.16));
      d.group.add(mist(-2, -2, d.W + 2, d.H + 1, () => 0, 0x6a98b0, 0.26));
      life(d, [{ kind: 'bat', at: [17, 4.5, 8], r: 8, n: 6 }, { kind: 'moth', at: [17.5, 1.2, 10], r: 6, n: 8 }]);
    },
  },

  frostmarch: {
    ground: { path: 't:snowpath' },
    day: { sunPower: 1.6, sun: 0xffdcb8, sky: 0x98c0f8, ground: 0x7c90b8, ambient: 0.9, fog: 0xb4c8e4, back: 0xa0b8d8 },
    night: { sun: 0x90b0f8, sunPower: 1.1, sky: 0x4668b0, ground: 0x34406a, ambient: 0.75, fog: 0x203058, back: 0x101c3c },
    tree: (x, y) => (hash2(x, y, 5) < 0.12 ? 't:snowrock' : hash2(x, y, 5) < 0.2 ? 't:icespire' : null),
    clear: (_x, y) => y < -5,
    dress: (d) => {
      range(d, { h: 4.0, seed: 5, snow: true, hex: 0x6a7ca8 });
      // the frozen tarn: cracks, and a rim of heaped ice
      quiet(d.g, () => each(d, (x, y, k) => {
        if (k.base !== 'ice') return;
        if (hash2(x, y, 9) < 0.5) limb(d.g, flat(0xe8f8ff), [x + hash2(x, y, 1), 0.03, y + 0.1], [x + hash2(x, y, 2), 0.03, y + 0.95], 0.014, 0.008, 3);
      }));
      if (d.night) aurora(d, 18, -10, 40, 5.5);
      life(d, [{ kind: 'crow', at: [18, 6, 8], r: 8, n: 5 }]);
      strewn(d, /^snow/, 0.05, (x, z, y) => d.g.rock(W('snow'), x, y - 0.02, z, 0.16, 0.08, 0.13, Math.round(x * 7), 0));
    },
  },

  saltmere: {
    ground: { path: 't:shellpath' },
    day: { sun: 0xfff0cc, sunPower: 2.75, sky: 0x9cd4f8, ground: 0xb89a68, ambient: 1.0, fog: 0xb8e0ec, back: 0x90ccdc },
    night: { ...NIGHT_SEA, sky: 0x2e6a98, ground: 0x3a3a48, back: 0x123048, fog: 0x18405c },
    grows: { sand: ['tuftDry', 0.6], sand2: ['tuftReed', 1.6] },
    tree: (x, y) => (hash2(x, y, 5) < 0.2 ? 'boulder' : null),
    wild: (x, y) => (hash2(x, y, 6) < 0.2 ? 'boulder' : null),
    clear: (x, y) => Math.hypot(x - 24.5, y - 19.6) < 3.4,
    dress: (d) => {
      const { c, g } = d;
      // stones and lilies in the pools
      quiet(g, () => each(d, (x, y, k) => {
        if (k.base !== 'water') return;
        const r = hash2(x, y, 63);
        const shore = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => base(d, x + dx, y + dy) !== 'water');
        if (r < 0.18) seaRock(c, x + 0.5, y + 0.5, 0.36 + r, x * 5 + y);
        else if (r > 0.72 && !shore) for (let i = 0; i < 3; i++) tint(g, 0x5a9a58, () => g.lathe(PLAIN(), x + 0.25 + i * 0.25, -0.18, y + hash2(x, i, 3), [[0.13, 0], [0, 0.012]], 7)), i === 1 && cube(g, 0xf4c0d0, x + 0.5, -0.16, y + hash2(x, 1, 3), 0.08, 0.07, 0.08);
        else if (shore && r > 0.4) for (let i = 0; i < 2; i++) tuft({ ...c, h: () => -0.28 }, 'tuftReed', x + 0.3 + i * 0.4, y + 0.5, 0.8, i + x, 1, 6);
      }));
      strewn(d, /^sand/, 0.14, (x, z, y, r) => {
        if (r < 0.25) for (let k = 0; k < 5; k++) cube(g, 0xe88858, x + Math.cos(k * 1.257) * 0.07, y, z + Math.sin(k * 1.257) * 0.07, 0.06, 0.03, 0.06);
        else cube(g, [0xf4e4d8, 0xe8a898, 0xf8f8f0][Math.floor(r * 3)], x, y, z, 0.08, 0.04, 0.06);
      });
      // the wreck, stern up in the sand below the road's end
      const y = c.h(24.5, 19.6) - 0.3;
      for (let k = 0; k < 7; k++) for (const s of [-1, 1]) {
        const x = 21.4 + k * 0.8;
        const h = 0.9 + Math.sin((k / 6) * Math.PI) * 0.4;
        limb(g, W('timber'), [x, y, 20.2 + s * 0.25], [x, y + h * 0.6, 20.2 + s * 0.8], 0.1, 0.08, 5);
        limb(g, W('timber'), [x, y + h * 0.6, 20.2 + s * 0.8], [x + 0.06, y + h * 1.15, 20.2 + s * 0.72], 0.08, 0.04, 5);
      }
      life(d, [{ kind: 'gull', at: [16, 5, 7], r: 8, n: 8 }, { kind: 'parrot', at: [28, 4, 2], r: 4, n: 3 }]);
    },
  },

  isle_crater: {
    ground: { path: 't:brickpath' },
    night: { sun: 0x9898f0, sky: 0x50509a, ground: 0x4a3040, fog: 0x2a2450, back: 0x1a1638 },
    tree: (x, y) => (hash2(x, y, 5) < 0.3 ? 't:shards' : hash2(x, y, 5) < 0.5 ? 't:columns' : null),
    clear: (x, y) => y < -1 && Math.abs(x - 17) < 4,
    dress: (d) => {
      volcano(d, 17.5, -7.4, 4, 3.2, 0xc8a8b8, 0xff9050);
      banks(d);
      // glass thrown out when the star came down
      strewn(d, /^kiln/, 0.3, (x, z, y, r) => d.g.rock(flat(0x203838, [0x3aa89a, 0x58c0d0, 0x9ae0d0][Math.floor(r * 3)]), x, y, z, 0.07, 0.07, 0.06, Math.round(r * 90), 0));
      life(d, [{ kind: 'swallow', at: [12, 5.4, 4], r: 5, n: 4 }]);
    },
  },

  isle_cove: {
    dark: true,
    night: { ...NIGHT_SEA, sunPower: 1.3, back: 0x101c3a, fog: 0x182848 },
    grows: { sand: ['tuftDry', 0.5], sand2: ['tuftReed', 1] },
    tree: (x, y) => (hash2(x, y, 5) < 0.25 ? 'boulder' : null),
    dress: (d) => {
      const { c, g } = d;
      // the deck is a ship's: give it a hull, a stem and stern, and bare black masts
      const plank = W('t:clap');
      const dark = 0x4a4048;
      tint(g, dark, () => {
        g.box(plank, 12.5, -0.7, 4.03, 7.1, 1.02, 0.1);
        g.quad(plank, [16, 0.32, 4.08], [18.5, 0.75, 2.5], [17.5, -0.7, 2.5], [16, -0.7, 4.08]);
        g.quad(plank, [18.5, 0.75, 2.5], [16, 0.32, 0.9], [16, -0.7, 0.9], [17.5, -0.7, 2.5]);
        g.quad(W('lumberH'), [16, 0.12, 0.95], [18.4, 0.5, 2.5], [18.4, 0.5, 2.5], [16, 0.12, 4.05]);
        g.box(plank, 8.1, -0.7, 2.5, 1.8, 1.9, 3.1);
        g.box(plank, 8.1, 1.2, 2.5, 2.0, 0.1, 3.3);
      });
      for (const z of [1.4, 2.5, 3.6]) g.box(flat(0x503818, 0xffa040), 7.18, 0.5, z, 0.03, 0.3, 0.3);
      for (const x of [7.6, 8.6]) g.box(flat(0x503818, 0xffa040), x, 0.45, 4.06, 0.3, 0.34, 0.03);
      c.glow(8.1, 0.7, 4.3, 2.4, 0xffa040, 0.4);
      for (const [mx, mz, h] of [[10.5, 1.12, 5.2], [14.3, 1.12, 4.7]]) {
        limb(g, W('timber'), [mx, 0, mz], [mx, h, mz], 0.1, 0.05, 6);
        for (const [yy, w] of [[h - 0.8, 1.9], [h - 2.2, 2.7]]) {
          g.box(W('timberH'), mx, yy, mz + 0.05, w, 0.07, 0.07);
          tint(g, 0x3a3642, () => {
            for (let k = 0; k < 7; k++) g.rock(W('t:weave'), mx - w * 0.42 + (k * w * 0.84) / 6, yy - 0.06, mz + 0.08, w * 0.09, 0.12, 0.1, k, 0);
          });
        }
        for (const s of [-1, 1]) limb(g, W('linen', { color: 0x6a6258 }), [mx, h - 0.5, mz], [mx + s * 1.5, 0.1, mz - 0.1], 0.013, 0.013, 3);
        pennant(c, mx, h - 0.4, mz, 0.7, 0x2a2430, 0.8);
      }
      for (const [x, z, s] of [[4, 2.5, 1.4], [2, 4.2, 0.8], [21.5, 1.6, 1.6], [23.4, 3.7, 0.9], [19.6, 4.3, 0.5]]) seaRock(c, x, z, s, Math.round(x * 7));
      d.group.add(mist(-3, -4, d.W + 3, d.H + 1, () => 0, 0x5a78a8, 0.2));
      life(d, [{ kind: 'gull', at: [13, 5.5, 2], r: 5, n: 4 }]);
    },
  },

  vesper_vale: {
    ground: { path: 't:flags' },
    day: { sun: 0xffb878, sunPower: 2.75, sky: 0x9c90c0, ground: 0x7a5a38, ambient: 1.05, fog: 0xc09078, back: 0xa88088 },
    night: { sun: 0x9a98e8, sunPower: 1.15, sky: 0x4c4a90, ground: 0x4a3430, fog: 0x2a2048, back: 0x1c1634 },
    props: { fence: wattle },
    tree: (x, y, k) => (k === 'pine' ? null : hash2(x, y, 5) < 0.3 ? 't:amber' : hash2(x, y, 5) < 0.6 ? 't:rust' : null),
    wild: (x, y) => (hash2(x, y, 6) < 0.3 ? 't:amber' : hash2(x, y, 6) < 0.62 ? 't:rust' : null),
    clear: (x, y) => Math.hypot(x - 8, (y + 2.6) * 1.2) < 2.8 || (y < -2 && Math.abs(x - 22.5) < 3),
    dress: (d) => {
      const { g } = d;
      windmill(d, 8, -2.4, 1.35, { wall: 't:valestone', cap: 't:slates', hex: 0xf0e4e0, sail: 0xe8d8b8 });
      manorOnTheHill(d, 23, -7.4, 0.5);
      // stubble in rows, and the flowers of the walled field
      quiet(g, () => each(d, (x, y, k) => {
        if (x > 4 && x < 10 && y > 4 && y < 9 && !k.obj) for (let i = 0; i < 6; i++) tuft(d.c, 'tuftGold', x + 0.1 + (i % 3) * 0.33, y + 0.3 + (i > 2 ? 0.5 : 0), 0.42, i + x, 1.1);
      }));
      strewn(d, /^(vale|path)/, 0.3, (x, z, y, r) => cube(g, [0xd88830, 0xb84a24, 0xe8b440, 0x9a5a2c][Math.floor(r * 4)], x, y + 0.01, z, 0.09, 0.012, 0.07));
      if (!d.night) for (const [x, z] of [[6, 11], [16, 8], [26, 10], [32, 14]]) d.group.add(shaft(x + 2.4, 5.2, z - 3, 1.8, 5, -0.5, 0.42, 0xffc070, 0.17));
      life(d, [{ kind: 'crow', at: [27, 5, 6], r: 6, n: 6 }, { kind: d.night ? 'bat' : 'swallow', at: [10, 5, 10], r: 7, n: 5 }, ...(d.night ? [] : [{ kind: 'butterfly' as const, at: [27.5, 0.9, 6] as V3, r: 3, n: 8 }])]);
    },
  },

  manor_grounds: {
    ground: { path: 't:flags' },
    day: { sun: 0xffb478, sunPower: 2.4, sky: 0x9088b8, ground: 0x6a5038, fog: 0xa88078, back: 0x907888 },
    night: { sun: 0x9a98e8, sunPower: 1.15, sky: 0x4a4890, ground: 0x40303a, fog: 0x241c42, back: 0x181230 },
    props: { torch: fireBasket('t:valestone', 0xffa050) },
    tree: (x, y) => (hash2(x, y, 5) < 0.35 ? 't:rust' : hash2(x, y, 5) < 0.55 ? 'deadtree' : null),
    wild: (x, y) => (hash2(x, y, 6) < 0.4 ? 't:rust' : hash2(x, y, 6) < 0.6 ? 'deadtree' : null),
    dress: (d) => {
      strewn(d, /^(vale|path)/, 0.3, (x, z, y, r) => cube(d.g, [0xc87830, 0xa84424, 0x7a4a2c][Math.floor(r * 3)], x, y + 0.01, z, 0.09, 0.012, 0.07));
      d.group.add(mist(-1, 4, d.W + 1, d.H + 1, () => 0, d.night ? 0x7870b0 : 0xd0a8a0, 0.2));
      // clipped yews on the hedge corners
      each(d, (x, y, k) => {
        if (k.obj !== 'hedge') return;
        const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => d.cells[y + dy]?.[x + dx]?.obj === 'hedge');
        if ((n[0] !== n[1] && n[2] !== n[3]) && hash2(x, y, 3) < 0.6) {
          tint(d.g, 0x9ac08a, () => d.g.lathe(W('hedge'), x + 0.5, 0.95, y + 0.5, [[0.12, 0], [0.34, 0.12], [0.3, 0.4], [0.12, 0.78], [0, 0.9]], 9, { uvW: 2 }));
        }
      });
      life(d, [{ kind: d.night ? 'bat' : 'crow', at: [17, 6, 4], r: 7, n: 6 }]);
    },
  },

  family_plot: {
    ground: { path: 't:flags' },
    day: { sun: 0xffb478, sunPower: 2.2, sky: 0x9088b8, ground: 0x6a5038, fog: 0xa88078, back: 0x907888 },
    night: { sun: 0x9a98e8, sunPower: 1.2, sky: 0x4a4890, ground: 0x40303a, fog: 0x241c42, back: 0x181230 },
    props: { fence: ironFence, lamp: lampOf({ post: 0x3a3440, head: 'cage', arm: 'none', h: 1.45 }) },
    tree: (x, y) => (x >= 8 && x <= 12 && y <= 1 ? 't:none' : hash2(x, y, 5) < 0.4 ? 't:rust' : hash2(x, y, 5) < 0.6 ? 'deadtree' : null),
    wild: (x, y) => (hash2(x, y, 6) < 0.4 ? 't:rust' : hash2(x, y, 6) < 0.55 ? 'deadtree' : null),
    clear: (x, y) => Math.abs(x - 10) < 4 && y > -4,
    dress: (d) => {
      const { g } = d;
      // the vault of the house: a stone front round the way down
      const m = W('t:valestone');
      const pale = W('base', { color: 0xb0a0b0 });
      for (const s of [-1, 1]) {
        g.box(m, 10.5 + s * 1.75, -0.2, 0.2, 2.3, 2.4, 1.5);
        g.box(pale, 10.5 + s * 1.75, 2.2, 0.2, 2.5, 0.16, 1.7);
        for (const k of [0.75, 2.75]) g.lathe(pale, 10.5 + s * k, 0, 1.16, [[0.2, 0], [0.15, 0.14], [0.13, 1.9], [0.2, 2.1], [0.2, 2.2]], 9);
      }
      g.box(m, 10.5, 2.1, 0.2, 1.4, 0.3, 1.5);
      slab(g, m, [[7.5, 2.36], [13.5, 2.36], [10.5, 3.7]], -0.5, 1.0);
      for (const s of [-1, 1]) limb(g, pale, [10.5 + s * 3.15, 2.36, 1.06], [10.5, 3.82, 1.06], 0.09, 0.09, 4);
      slab(g, W('gold', { color: 0xb09870 }), outline(10.5, 2.62, 0.56, 0, 'circle'), 1.0, 1.06);
      slab(g, flat(0x2a2030), outline(10.62, 2.68, 0.42, 0, 'circle'), 1.02, 1.08);
      strewn(d, /^(vale|path)/, 0.4, (x, z, y, r) => cube(g, [0xc87830, 0xa84424, 0x7a4a2c][Math.floor(r * 3)], x, y + 0.01, z, 0.09, 0.012, 0.07));
      each(d, (x, y, k) => {
        if (k.obj === 'grave' && hash2(x, y, 8) < 0.5) quiet(g, () => (cube(g, 0xe8dcc8, x + 0.5, 0.1, y + 0.76, 0.05, 0.09, 0.05), g.box(flat(0x000000, 0xffc070), x + 0.5, 0.19, y + 0.76, 0.03, 0.05, 0.03), d.c.glow(x + 0.5, 0.25, y + 0.8, 0.9, 0xffa850, 0.45)));
        if (k.obj === 'grave' && hash2(x, y, 9) < 0.3) perched(d.c, x + 0.5, 0.84, y + 0.5, 0x1a161e, 0x2a2432, 1, x % 2 ? 1 : -1);
      });
      d.group.add(mist(-1, 1, d.W + 1, d.H + 1, () => 0, d.night ? 0x8078b8 : 0xd8b0a8, 0.3));
      life(d, [{ kind: 'crow', at: [11, 5, 5], r: 5, n: 4 }]);
    },
  },

  causeway: {
    ground: { path: 't:flags' },
    day: { sun: 0xd89880, sunPower: 1.7, sky: 0x6a5a80, ground: 0x5a3430, ambient: 0.95, fog: 0x4a3040, back: 0x3a2438 },
    night: { sun: 0xa088e0, sunPower: 1.1, sky: 0x4a3a70, ground: 0x4a2424, fog: 0x2a1a30, back: 0x180e20 },
    props: { torch: fireBasket('t:basalt', 0xb878ff) },
    tree: (x, y) => (hash2(x, y, 5) < 0.6 ? 't:columns' : null),
    wild: (x, y) => (hash2(x, y, 6) < 0.6 ? 't:columns' : null),
    clear: (x, y) => y < 0 && Math.abs(x - 13) < 5,
    dress: (d) => {
      castleAfar(d, 13.5, -5.6, 0.72);
      banks(d);
      // broken posts of the old road stand out of the fire
      each(d, (x, y, k) => {
        if (k.base !== 'lava' || hash2(x, y, 14) > 0.1) return;
        const h = 0.7 + hash2(x, y, 15) * 1.1;
        d.g.box(W('duskFace'), x + 0.5, -0.5, y + 0.5, 0.42, h + 0.5, 0.42);
        d.g.box(W('duskFace'), x + 0.5, h, y + 0.5, 0.52, 0.12, 0.52);
      });
      life(d, [{ kind: 'crow', at: [13, 5.5, 8], r: 7, n: 7 }]);
    },
  },

  brindle_siege: {
    dress: (d) => {
      const { c, g } = d;
      quiet(g, () => each(d, (x, y, k) => {
        if (k.base !== 'ash' || k.obj) return;
        const r = hash2(x, y, 31);
        // arrows in the scorched ground, embers still alive
        limb(g, W('lumber'), [x + 0.3 + r * 0.4, c.h(x, y), y + 0.3], [x + 0.2 + r * 0.4, c.h(x, y) + 0.42, y + 0.2], 0.014, 0.014, 3);
        cube(g, 0xd8d0c0, x + 0.2 + r * 0.4, c.h(x, y) + 0.36, y + 0.2, 0.05, 0.09, 0.02);
        for (let i = 0; i < 3; i++) g.box(flat(0x200804, 0xff6020), x + hash2(x, i, 32), c.h(x, y) + 0.01, y + hash2(y, i, 33), 0.05, 0.02, 0.05);
        c.glow(x + 0.5, 0.2, y + 0.5, 1.6, 0xff6020, 0.24);
        c.smoke?.push([x + 0.5, 0.1, y + 0.5]);
      }));
      life(d, [{ kind: 'crow', at: [14, 5.5, 8], r: 8, n: 7 }]);
    },
  },

  // chapter 10: the last evening, and the morning after it
  brindle_vigil: {
    dress: (d) => {
      const hues = glassLamps();
      // lanterns over the green and along both roads, everyone's own colours between them
      strung(d, [12.2, 3.1, 7.4], [21.4, 3.2, 8.6], 11, 0.5, hues);
      strung(d, [1.6, 3.0, 13.4], [11.4, 3.1, 12.8], 11, 0.5, hues);
      strung(d, [18.2, 3.1, 12.4], [26.4, 3.1, 15.8], 9, 0.5, hues);
      strung(d, [3.6, 2.9, 7.2], [12.4, 3.1, 7.2], 9, 0.45, hues);
      for (const [x, z] of [[12.3, 7.3], [21.5, 8.6], [11.5, 12.7], [18.1, 12.3]]) limb(d.g, W('timber'), [x, 0, z], [x, 3.25, z], 0.07, 0.05, 5);
      [[1.4, 7.4, 0x3a6488], [26.6, 6.4, 0x58b0a8], [1.4, 14.2, 0xb86048], [26.6, 17.4, 0x8a5080], [9.3, 1.3, 0xe8c050], [14.6, 1.4, 0xa8483c]].forEach(([x, z, hex]) => pennant(d.c, x, d.c.h(x, z), z, 3.1, hex, 1.0));
      life(d, [{ kind: 'moth', at: [16.6, 1.4, 10.2], r: 0.8, n: 5 }, { kind: 'moth', at: [11.5, 1.2, 15.4], r: 0.9, n: 5 }]);
    },
  },
  brindle_dawn: {
    day: { sun: 0xffb060, sunPower: 4.2, sunFrom: [0.85, 0.36, 0.3], sky: 0xb0b0f0, ground: 0x8a6a5a, ambient: 1.05, fog: 0xf4c8a0, back: 0xf0b890, exposure: 1.05, bloom: 0.62 },
    air: () => [['petals', 1.2], ['motes', 1.2]],
    dress: (d) => {
      [[1.4, 7.4, 0x3a6488], [26.6, 6.4, 0x58b0a8], [1.4, 14.2, 0xb86048], [26.6, 17.4, 0x8a5080], [9.3, 1.3, 0xe8c050], [14.6, 1.4, 0xa8483c]].forEach(([x, z, hex]) => pennant(d.c, x, d.c.h(x, z), z, 3.1, hex, 1.0));
      d.group.add(mist(-1, 1, d.W + 1, d.H + 1, () => 0, 0xffc890, 0.12));
      life(d, [{ kind: 'butterfly', at: [17, 0.8, 8.6], r: 2.4, n: 6 }, { kind: 'butterfly', at: [5, 0.8, 8], r: 2, n: 5 }, { kind: 'swallow', at: [14, 5.4, 6], r: 7, n: 9 }]);
    },
  },
  oldbrindle: {
    ground: { hollow: 'ash', sand: 'path', path: 'path', grass: 'ash' },
    dress: (d) => {
      d.group.add(mist(1, 1, d.W - 1, d.H - 1, () => 0, 0x8098c8, 0.2));
    },
  },

  brindle: {
    dress: (d) => {
      // chapter 1 stays as it is, but for a little more on the wing
      life(d, d.night ? [{ kind: 'moth', at: [16.6, 1.4, 10.2], r: 0.8, n: 5 }] : [{ kind: 'butterfly', at: [17, 0.8, 8.6], r: 2.4, n: 6 }, { kind: 'butterfly', at: [5, 0.8, 8], r: 2, n: 4 }, { kind: 'swallow', at: [14, 5.4, 6], r: 7, n: 5 }]);
    },
  },
};

// ------------------------------------------------------------------ far things

function manorOnTheHill(d: Scene3, x: number, z: number, s: number) {
  const { g, c } = d;
  const y = c.h(x, z) - 0.15;
  quiet(g, () => {
    g.push(x, y, z, 0, s);
    const m = W('t:valestone', { color: 0xa89cb0 });
    const r = W('t:slates', { color: 0xa89cb0 });
    const box = (dx: number, w: number, h: number) => g.box(m, dx, -1, 1, w, h + 1, 1.6);
    box(0, 5.4, 1.7);
    hipRoof(g, r, r, -2.9, 2.9, 0, 2, 1.7, 1.1, 1);
    for (const [dx, w, h, t] of [[-2.7, 1, 2.6, 1.6], [2.7, 1, 2.6, 1.6], [0, 1.2, 3.1, 2.1]]) {
      box(dx, w, h);
      g.lathe(r, dx, h, 1, [[w * 0.8, 0], [w * 0.3, t * 0.55], [0, t]], 6);
    }
    const lit = flat(0x503818, 0xf0a048);
    for (let k = -5; k <= 5; k++) if (hash2(k, 3) < 0.75) g.box(lit, k * 0.46, 0.6 + (k & 1) * 0.55, 1.82, 0.18, 0.36, 0.03);
    for (const dx of [-2.7, 2.7, 0]) g.box(lit, dx, 2.05, 1.82, 0.18, 0.38, 0.03);
    g.pop();
  });
  c.glow(x, y + s, z + 1.2 * s, 5 * s, 0xffa050, 0.24);
}
export function castleAfar(d: Scene3, x: number, z: number, s: number) {
  const { g, c } = d;
  const y = c.h(x, z) + 0.1;
  quiet(g, () => {
    g.push(x, y, z, 0, s);
    const m = W('duskFace', { color: 0xc8b8e0 });
    const r = W('t:slates', { color: 0x9080b4 });
    g.rock(W('lavaRock', { color: 0xb0a0c0 }), 0, -1.6, 0.6, 6.4, 1.7, 2.6, 9, 2);
    g.box(m, 0, -1, 1, 8, 3.2, 1.6);
    for (let k = -6; k <= 6; k++) g.box(m, k * 0.62, 2.2, 1.7, 0.34, 0.32, 0.24);
    const eye = flat(0x301030, 0xc070ff);
    for (const [dx, w, h] of [[-4, 1.3, 3.6], [4, 1.3, 3.6], [-2.2, 1.0, 4.6], [2.2, 1.0, 4.6], [0, 1.7, 5.8]]) {
      g.lathe(m, dx, -1, 1, [[w * 0.56, 0], [w * 0.5, h + 1], [w * 0.66, h + 1.2], [w * 0.66, h + 1.6]], 9, { uvW: 5 });
      g.lathe(r, dx, h + 0.5, 1, [[w * 0.74, 0], [w * 0.3, 1.0], [0, 2.0]], 9, { uvW: 4 });
      for (let k = 0; k < 3; k++) g.box(eye, dx, h * (0.38 + k * 0.22), 1 + w * 0.56, 0.16, 0.42, 0.05);
    }
    g.box(flat(0x0a0610, 0x502080), 0, -0.2, 1.8, 0.9, 1.3, 0.06);
    g.pop();
  });
  c.glow(x, y + 3 * s, z + 1.5 * s, 8 * s, 0x9050e0, 0.3);
}
function watchtower(d: Scene3, x: number, z: number) {
  const { g, c } = d;
  const t = W('timber');
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) limb(g, t, [x + dx * 0.75, -0.2, z + dz * 0.6], [x + dx * 0.55, 3.0, z + dz * 0.45], 0.09, 0.07, 5);
  for (const [a, b] of [[0.3, 1.5], [1.5, 2.8]]) for (const s of [-1, 1]) limb(g, t, [x - s * 0.7, a, z + 0.56], [x + s * 0.62, b, z + 0.5], 0.045, 0.045, 4);
  g.box(W('lumberH'), x, 2.9, z, 1.6, 0.12, 1.4);
  for (const [dx, dz, w, dd] of [[0, 0.66, 1.6, 0.08], [0, -0.66, 1.6, 0.08], [-0.76, 0, 0.08, 1.4], [0.76, 0, 0.08, 1.4]]) g.box(W('lumberH'), x + dx, 3.0, z + dz, w, 0.55, dd);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(t, x + dx * 0.7, 3, z + dz * 0.6, 0.09, 1.3, 0.09);
  tint(g, 0xa85048, () => g.lathe(W('t:weave'), x, 4.25, z, [[1.25, 0], [0.6, 0.35], [0, 0.95]], 4, { uvW: 4 }));
  g.box(lampM(), x, 3.75, z + 0.2, 0.18, 0.26, 0.18);
  c.glow(x, 3.85, z + 0.3, 3.2, 0xffa648, 0.6);
  pennant(c, x, 5.1, z, 0.8, 0xe0a83c);
}
/** curtains of green and violet light over the snow */
function aurora(d: Scene3, x: number, z: number, w: number, y: number) {
  const n = 40;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    const px = x - w / 2 + t * w;
    const pz = z + Math.sin(t * 9) * 1.6;
    pos.push(px, y - 3, pz, px, y + 6, pz - 2);
    uv.push(t, 0, t, 1);
    if (k < n) idx.push(k * 2, k * 2 + 2, k * 2 + 1, k * 2 + 1, k * 2 + 2, k * 2 + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const fly = d.group;
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: TIME },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime; void main(){ float r = 0.5+0.5*sin(vUv.x*46.0+uTime*0.5+sin(vUv.x*13.0-uTime*0.3)*2.0); float b = 0.45+0.55*sin(vUv.x*7.0+uTime*0.21);
      float a = smoothstep(0.0,0.14,vUv.y)*pow(1.0-vUv.y,1.6)*(0.35+0.65*r)*max(0.0,b)*smoothstep(0.0,0.15,vUv.x)*smoothstep(1.0,0.85,vUv.x);
      gl_FragColor = vec4(mix(vec3(0.10,0.75,0.42), vec3(0.45,0.22,0.85), smoothstep(0.1,0.8,vUv.y))*a*0.62, 1.0); }`,
  });
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = false;
  fly.add(o);
}
const TIME = U.uTime;

// ------------------------------------------------------------------ props that stand where a tree would

Object.assign(PROPS, {
  't:none': () => {},
  't:columns': ((c, a) => columns(c, a.x, a.z, 0.85 + (a.seed % 100) / 220, a.seed)) as Prop,
  't:stone': ((c, a) => standing(c, a.x, a.z, 1.1 + (a.seed % 100) / 130, a.seed)) as Prop,
  't:shards': ((c, a) => {
    const hex = [0x50c8b8, 0x68b0e0, 0xe0a050][a.seed % 3];
    c.g.rock(W('kiln'), a.x, c.h(a.x, a.z) - 0.1, a.z, 0.5, 0.3, 0.44, a.seed, 1);
    for (let k = 0; k < 5; k++) crystal(c, a.x + (hash2(k, a.seed) - 0.5) * 0.7, c.h(a.x, a.z), a.z + (hash2(k, a.seed, 1) - 0.5) * 0.5, 0.6 + hash2(k, a.seed, 2) * 1.1, hex, (hash2(k, a.seed, 3) - 0.5) * 0.9);
    c.glow(a.x, c.h(a.x, a.z) + 0.6, a.z + 0.2, 1.8, hex, 0.2);
  }) as Prop,
  't:snowrock': ((c, a) => {
    const y = c.h(a.x, a.z) - 0.1;
    c.g.rock(W('mountain', { color: 0xb8c4dc }), a.x, y, a.z, 0.56, 0.85, 0.46, a.seed, 1);
    c.g.rock(W('snow'), a.x, y + 0.55, a.z - 0.03, 0.46, 0.4, 0.38, a.seed + 1, 1);
    c.g.rock(W('snow'), a.x + 0.3, y, a.z + 0.24, 0.34, 0.24, 0.28, a.seed + 2, 1);
  }) as Prop,
  't:icespire': ((c, a) => {
    const y = c.h(a.x, a.z) - 0.1;
    for (let k = 0; k < 4; k++) c.g.lathe(W('iceFace', { color: 0xd8f0ff }), a.x + (hash2(k, a.seed) - 0.5) * 0.6, y, a.z + (hash2(k, a.seed, 1) - 0.5) * 0.5, [[0.22, 0], [0.18, 0.4 + hash2(k, a.seed, 2) * 0.6], [0, 0.9 + hash2(k, a.seed, 2) * 1.2]], 5, { uvW: 1 });
    c.g.rock(W('snow'), a.x, y, a.z + 0.1, 0.5, 0.26, 0.4, a.seed, 1);
  }) as Prop,
  't:stakes': ((c, a) => {
    // sharpened logs, lashed together
    for (let k = 0; k < 4; k++) {
      const x = a.x - 0.375 + k * 0.25;
      const h = 1.35 + hash2(a.tx * 4 + k, a.ty) * 0.35;
      const z = a.z + (hash2(a.tx * 4 + k, a.ty, 2) - 0.5) * 0.08;
      c.g.lathe(W('bark', { color: 0xc8a890 }), x, c.h(x, z) - 0.2, z, [[0.13, 0], [0.12, h], [0.01, h + 0.3]], 6);
    }
    cube(c.g, 0x6a5440, a.x, c.h(a.x, a.z) + 0.85, a.z + 0.13, 1.02, 0.07, 0.05);
  }) as Prop,
});

export function lookOf(map: string, skin: { cells?: unknown; ground?: unknown; house?: unknown; sea?: unknown }): Look | undefined {
  return skin.cells || skin.ground || skin.house || skin.sea ? undefined : LOOKS[map];
}
