/**
 * Chapters 7, 8 and 9: the Kiln Isle and its forges, Vesperholt and the vale, Lastlight, the Black Causeway and Duskhold.
 * Scenery only: what a tile is and does comes from the game's maps.
 */
import { B, hex, scene } from '../engine';
import type { Kit } from '../world/kit';
import { crystals, dim, OBJECTS } from '../world/objects';
import { CLEAR, LANDMARKS, SPECIAL, type Place } from '../world/place';
import { PLACES } from '../world/styles';

const TAU = Math.PI * 2;
type P3 = [number, number, number];

// ------------------------------------------------------------------ parts

/** A round face standing upright, looking south. */
function disc(k: Kit, x: number, y: number, z: number, r: number, color: number, mat: 'glow' | 'smooth' | 'metal' = 'glow', n = 20) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, b = ((i + 1) / n) * TAU;
    k.face(mat, [[x, y, z], [x + Math.sin(a) * r, y + Math.cos(a) * r, z], [x + Math.sin(b) * r, y + Math.cos(b) * r, z]], [[0, 0], [1, 0], [0, 1]], color, true);
  }
}
/** A clock's face with its hands. */
export function dial(k: Kit, x: number, y: number, z: number, r: number, h: number, m: number, o: { face?: number; ink?: number; rim?: number } = {}) {
  const ink = o.ink ?? 0x201828;
  disc(k, x, y, z, r * 1.12, o.rim ?? 0xc8a050, 'metal');
  disc(k, x, y, z - 0.02, r, o.face ?? 0xf6ecc8);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    k.box('plain', x + Math.sin(a) * r * 0.83, y + Math.cos(a) * r * 0.83 - r * 0.06, z - 0.03, r * 0.05, r * (i % 3 ? 0.1 : 0.17), 0.01, { color: ink, roll: -a, shadow: false });
  }
  const hand = (a: number, l: number, w: number) => k.box('plain', x + Math.sin(a) * l * 0.45, y + Math.cos(a) * l * 0.45 - l / 2, z - 0.045, w, l, 0.012, { color: ink, roll: -a, shadow: false });
  hand(((h % 12) + m / 60) / 12 * TAU, r * 0.55, r * 0.1);
  hand((m / 60) * TAU, r * 0.82, r * 0.06);
}
/** The sign of the sun: a ring with rays. */
function sun(k: Kit, x: number, y: number, z: number, r: number, color: number, mat: 'metal' | 'glow' = 'metal', rays = 12) {
  const n = 24;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    k.box(mat, x + Math.sin(a) * r, y + Math.cos(a) * r - r * 0.07, z, ((TAU * r) / n) * 1.12, r * 0.14, 0.09, { color, roll: -a, shadow: false });
  }
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * TAU, l = r * (i % 2 ? 0.3 : 0.5);
    const q = (d: number, s: number): P3 => [x + Math.sin(a) * d + Math.cos(a) * s, y + Math.cos(a) * d - Math.sin(a) * s, z];
    k.face(mat, [q(r * 1.1, -r * 0.09), q(r * 1.1 + l, 0), q(r * 1.1, r * 0.09)], [[0, 0], [0.5, 1], [1, 0]], color, true);
  }
}
/** A line of light through the air. */
function ray(k: Kit, a: P3, b: P3, color: number, wide = 0.12) {
  const m = new B.StandardMaterial('ray', scene);
  m.disableLighting = true;
  m.emissiveColor = hex(color);
  m.alpha = 0.55;
  m.alphaMode = B.Engine.ALPHA_ADD;
  m.disableDepthWrite = true;
  const c = B.MeshBuilder.CreateTube('ray', { path: [new B.Vector3(...a), new B.Vector3(...b)], radius: wide, tessellation: 8 }, scene);
  c.material = m;
  k.mesh(c, false);
  c.receiveShadows = false;
  k.tick((_, now) => { m.alpha = 0.45 + 0.1 * Math.sin(now / 260); });
  k.onDispose(() => m.dispose());
}
/** A chain hanging from the dark. */
function chain(k: Kit, x: number, y0: number, y1: number, z: number, color = 0x7a7490) {
  let i = 0;
  for (let y = y0; y < y1; y += 0.13) k.box('metal', x, y, z, i % 2 ? 0.035 : 0.1, 0.16, i++ % 2 ? 0.1 : 0.035, { color, shadow: false });
}
/** A round tower with a pointed roof and lit slits. */
function spire(k: Kit, x: number, z: number, r: number, h: number, o: { stone?: number; roof?: number; pane?: number; cone?: number } = {}) {
  const stone = o.stone ?? 0x4c4668, pane = o.pane ?? 0xb890ff;
  k.lathe('brick', x, -0.1, z, [[r * 1.16, 0], [r * 1.04, 0.5], [r, 0.7], [r * 0.96, h], [r * 1.22, h + 0.22], [r * 1.22, h + 0.5]], { color: stone, sides: 12 });
  k.lathe('slate', x, h + 0.38, z, [[r * 1.36, 0], [r * 0.5, (o.cone ?? r * 2.6) * 0.62], [0.02, o.cone ?? r * 2.6]], { color: o.roof ?? 0x2c2844, sides: 12 });
  k.ball('metal', x, h + 0.34 + (o.cone ?? r * 2.6), z, 0.07, { color: 0xc8a8ff, sides: 6 });
  for (let y = 1.3, i = 0; y < h - 0.4; y += 1.15, i++) {
    const dx = ((i % 3) - 1) * r * 0.42;
    k.box('glow', x + dx, y, z - Math.sqrt(r * r - dx * dx) * 0.985, r * 0.17, 0.4, 0.05, { color: pane, shadow: false });
  }
}
/** Battlements on a wall from x0 to x1. */
function crenels(k: Kit, x0: number, x1: number, y: number, z: number, color: number) {
  for (let x = x0 + 0.25; x < x1; x += 0.62) k.box('brick', x, y, z, 0.34, 0.3, 0.3, { color });
}

// ------------------------------------------------------------------ the Kiln Isle

const Z = -7.5;
function greatKiln(k: Kit, lit: boolean) {
  const [x, z] = [14, Z];
  const brick = 0xd89070;
  k.lathe('stone', x, 0, z, [[1.62, 0], [1.62, 0.2], [1.5, 0.24]], { color: 0x9a7a6c, sides: 18, stretch: [1, 0.7] });
  k.lathe('brick', x, 0.2, z, [[1.46, 0], [1.5, 0.45], [1.36, 0.95], [1, 1.4], [0.56, 1.66], [0.44, 1.7]], { color: brick, sides: 18, stretch: [1, 0.7] });
  for (const [r, y] of [[1.52, 0.55], [1.38, 1.05]]) k.lathe('metal', x, y, z, [[r, 0], [r, 0.09]], { color: 0x6a5450, sides: 18, stretch: [1, 0.7] });
  // chimney to one side, clear of the forge's door
  k.lathe('brick', x - 0.75, 1.1, z + 0.35, [[0.34, 0], [0.26, 1.9], [0.36, 2], [0.36, 2.16]], { color: brick, sides: 12 });
  k.lathe('plain', x - 0.75, 3.27, z + 0.35, [[0.26, 0], [0, 0.001]], { color: 0x1a1010, sides: 10 });
  // three mouths
  for (const [e, w, h] of [[-0.86, 0.38, 0.5], [0, 0.66, 0.72], [0.86, 0.38, 0.5]]) {
    const f = z - (e ? 0.98 : 1.06);
    k.box('stone', x + e, 0.14, f, w + 0.2, h + 0.14, 0.16, { color: 0xb8907c });
    k.box(lit ? 'glow' : 'plain', x + e, 0.18, f - 0.09, w, h, 0.02, { color: lit ? 0xff8a30 : 0x140a0a, shadow: false });
    if (lit) { k.fire(x + e, 0.22, f - 0.14, w * 0.75, 0xff9038); k.lamp(x + e, 0.7, f - 0.6, 0xff8838, e ? 0.9 : 2.2, e ? 4 : 8, 0.1); }
  }
  // the glassblowers' racks: finished pieces waiting for a fire
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) k.lathe('smooth', x + e * 1.72 + (i % 2) * 0.2 * e, 0, z - 0.5 + i * 0.26, [[0.05, 0], [0.09, 0.08], [0.03, 0.2], [0.05, 0.27]], { color: [0x60d0c8, 0xf08aa0, 0xf4c060, 0x80a8f0][i], sides: 7 });
  if (lit) {
    k.halo(x, 0.6, z - 1.3, 0xff8030, 3.4, 0.4);
    let left = 0;
    k.tick((dt) => { if ((left -= dt) > 0) return; left = 420; k.puff({ pos: [x - 0.75, 3.35, z + 0.35], vel: [0.2, 0.6, 0], life: 3200, size: 0.3, size1: 1.1, color: 0xb8a8a8, alpha: 0.32, tex: 'smoke', add: false, fadeIn: 0.15 }); });
  }
}
SPECIAL.cullet = {
  furnaceCold: (k, s) => { if (s.cx === 13 && s.cy === 7) greatKiln(k, false); },
  furnace: (k, s) => { if (s.cx === 13 && s.cy === 7) greatKiln(k, true); },
};
/** Chimes of coloured glass on a line between two posts. */
function chimes(k: Kit, x0: number, x1: number, z: number, y = 1.9) {
  for (const x of [x0, x1]) k.box('wood', x, 0, z, 0.09, y + 0.1, 0.09, { color: 0x6a4838 });
  const n = Math.round((x1 - x0) * 2.4);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, h = y - Math.sin(t * Math.PI) * 0.34;
    k.box('plain', x, h, z, (x1 - x0) / n + 0.02, 0.02, 0.02, { color: 0x3a2a28, shadow: false });
    const c = [0xff9a70, 0x70e0d0, 0xffd070, 0xf080a8, 0x88a8ff][i % 5];
    k.box('glow', x, h - 0.2 - (i % 3) * 0.06, z, 0.07, 0.17, 0.03, { color: dim(c, 0.85), shadow: false, roll: Math.PI / 4 });
    if (i % 4 === 2) k.halo(x, h - 0.15, z, c, 0.7, 0.3);
  }
}
LANDMARKS.cullet = (k) => {
  chimes(k, 5.5, 9.5, -9.2);
  chimes(k, 16.6, 21.4, -9.5);
  chimes(k, 6.4, 10.4, -1.4, 1.7);
  for (const [x, y] of [[7, 6.9], [22.4, 7.8], [8.4, 15.3], [23.2, 15.2]]) crystals(k, x, -y - 0.25, 0.62, k.pick([0x70e0d0, 0xffa070, 0xf080a8]), () => true, 0.7);
};

SPECIAL.slag3 = {
  shrine: (k, s) => {
    // the First Hearth: a bowl of old stone with the first fire in it
    for (const [r, y] of [[1.15, 0], [0.92, 0.16], [0.7, 0.32]]) k.lathe('stone', s.x, y, s.z + 0.1, [[r, 0], [r, 0.16], [0, 0.161]], { color: 0xb8a098, sides: 10, smooth: false });
    k.lathe('stone', s.x, 0.48, s.z + 0.1, [[0.2, 0], [0.24, 0.25], [0.56, 0.5], [0.62, 0.64], [0.46, 0.56]], { color: 0xd8c0a8, sides: 12 });
    k.lathe('glow', s.x, 1.02, s.z + 0.1, [[0.46, 0], [0, 0.02]], { color: 0xfff0a0, sides: 12, shadow: false });
    k.fire(s.x, 1.05, s.z + 0.1, 0.85, 0xffd880, s.near);
    k.fire(s.x, 1.05, s.z + 0.1, 0.5, 0xffffff, s.near);
    k.halo(s.x, 1.5, s.z, 0xffd070, 4, 0.45, s.near);
    k.lamp(s.x, 1.8, s.z - 0.8, 0xffd890, 2.6, 10, 0.06);
  },
};
LANDMARKS.slag3 = (k) => {
  sun(k, 10, 2.5, -1.42, 0.85, 0xe0a050);
  for (const x of [6, 14]) { k.lathe('stone', x, 0, -2.2, [[0.34, 0], [0.22, 0.2], [0.2, 0.8], [0.36, 1.02], [0.26, 1]], { color: 0x8a6a60 }); k.fire(x, 1.02, -2.2, 0.4, 0xff8038); k.lamp(x, 1.4, -2.6, 0xff8038, 1.4, 6, 0.1); }
};

const bigBellows = (lit: boolean) => (k: Kit, s: { x: number; z: number; near: () => boolean }) => {
  const [x, z] = [s.x, s.z + 0.2];
  const dir = x < 13 ? 1 : -1;
  k.box('wood', x, 0, z, 1.9, 0.16, 1.15, { color: 0x6a4630 });
  for (let i = 0; i < 6; i++) k.box('cloth', x, 0.16 + i * 0.16, z, 1.66 - (i % 2) * 0.16, 0.17, 1 - (i % 2) * 0.12, { color: i % 2 ? 0x8a3e28 : 0xb85a38 });
  k.box('wood', x, 1.1, z, 1.8, 0.14, 1.1, { color: 0x9a6a44, roll: dir * 0.06 });
  for (const e of [-0.6, 0, 0.6]) k.box('metal', x + e, 0.05, z - 0.56, 0.1, 1.16, 0.05, { color: 0xc89858 });
  k.lathe('metal', x + dir * 1.35, 0.42, z + 0.12, [[0.26, 0], [0.26, 0.34]], { color: 0x8a7a78, sides: 10 });
  k.box('metal', x + dir * 1.15, 0.5, z + 0.12, 0.6, 0.2, 0.2, { color: 0x8a7a78 });
  k.lathe('metal', x + dir * 1.35, 0.7, z + 0.3, [[0.15, 0], [0.15, 1.9]], { color: 0x7a6a68, sides: 10 });
  // the lever that starts it
  k.box('wood', x - dir * 1.15, 0, z - 0.2, 0.1, lit ? 0.8 : 1.35, 0.1, { color: 0xa87a50, roll: lit ? dir * 0.7 : 0 });
  k.ball('smooth', x - dir * (lit ? 1.5 : 1.15), lit ? 0.72 : 1.32, z - 0.2, 0.1, { color: lit ? 0x60d070 : 0xe85040 });
  k.halo(x, 0.9, z - 0.6, lit ? 0xff9040 : 0xffd080, lit ? 2.6 : 1.2, lit ? 0.4 : 0.2, s.near);
  if (lit) k.lamp(x, 1, z - 0.8, 0xff9040, 2, 7, 0.12);
};
SPECIAL.forge1 = { bellows: bigBellows(false), bellowsLit: bigBellows(true) };
LANDMARKS.forge1 = (k, p) => {
  const lit = p.has('bellows_open') || (p.has('bellows_a') && p.has('bellows_b'));
  // the main flue over the inner door
  sun(k, 12.5, 2.2, -1.42, 0.72, lit ? 0xffc060 : 0x9a8078, lit ? 'glow' : 'metal');
  if (lit) k.lamp(12.5, 2.2, -2.4, 0xffb050, 1.8, 7, 0.08);
  for (const x of [3, 22]) for (const y of [7.4, 9.7]) { k.box('brick', x, 0, -y, 0.7, 0.4, 0.7, { color: 0x8a5a4c }); k.box('glow', x, 0.4, -y, 0.5, 0.03, 0.5, { color: 0xff7028, shadow: false }); k.lamp(x, 0.9, -y, 0xff7830, 1, 4.5, 0.12); }
};
/** A trip hammer falling on an anvil, over and over. */
function hammer(k: Kit, x: number, z: number, wait: number) {
  for (const e of [-0.72, 0.72]) k.box('wood', x + e, 0, z + 0.35, 0.18, 2.5, 0.18, { color: 0x6a4a38 });
  k.box('wood', x, 2.4, z + 0.35, 1.8, 0.2, 0.26, { color: 0x7a5640 });
  const m = B.MeshBuilder.CreateBox('hammer', { width: 0.5, height: 0.62, depth: 0.44 }, scene);
  const sm = new B.StandardMaterial('hammer', scene);
  sm.diffuseColor = hex(0x6c6878);
  sm.specularColor = hex(0x606060);
  m.material = sm;
  const shaft = B.MeshBuilder.CreateBox('hammer', { width: 0.12, height: 1.5, depth: 0.12 }, scene);
  shaft.parent = m;
  shaft.position.y = 0.9;
  shaft.material = sm;
  k.mesh(m);
  let t = wait;
  const rest = 1.75;
  m.position.set(x, rest, z);
  k.tick((dt) => {
    const was = t;
    t = (t + dt) % 2600;
    m.position.y = t < 160 ? rest - (rest - 1.02) * (t / 160) ** 2 : 1.02 + (rest - 1.02) * Math.min(1, (t - 160) / 1500);
    if (was < 160 && t >= 160) for (let i = 0; i < 7; i++) k.puff({ pos: [x, 0.76, z - 0.1], vel: [(Math.random() - 0.5) * 2.4, 0.6 + Math.random() * 1.4, -Math.random() * 1.4], life: 480, size: 0.09, size1: 0.02, color: 0xffb050, power: 2 });
  });
  k.onDispose(() => sm.dispose());
}
LANDMARKS.forge2 = (k) => {
  hammer(k, 12, -3, 0);
  hammer(k, 15, -3, 1300);
  sun(k, 13.5, 1.75, -1.42, 0.42, 0xe0a050);
};
LANDMARKS.forge3 = (k, p) => {
  // the great lens over the inner door; each mirror sends it a beam once turned
  const at: P3 = [12.5, 2.62, -3.55];
  sun(k, at[0], at[1], at[2], 0.66, 0xe8b860);
  disc(k, at[0], at[1], at[2] + 0.02, 0.62, p.has('lens_open') ? 0xfff4d0 : 0x7a8cb0);
  k.halo(at[0], at[1], at[2] - 0.2, 0xfff0c0, 2.2, p.has('lens_open') ? 0.6 : 0.2);
  for (const [f, x, y] of [['mirror_a', 4, 3], ['mirror_b', 23, 3], ['mirror_c', 12, 8]] as const) if (p.has(f)) ray(k, [x, 1.15, -y], at, 0xffe8b0);
  if (p.has('lens_open')) k.lamp(at[0], 1.6, at[2] - 1, 0xfff0c8, 2, 8);
};
SPECIAL.forge4 = {
  anvil: (k, s) => {
    for (const [w, y] of [[2.3, 0], [1.8, 0.14]]) k.box('stone', s.x, y, s.z + 0.1, w, 0.14, 1.1, { color: 0xb09088 });
    k.box('metal', s.x, 0.28, s.z, 0.62, 0.34, 0.4, { color: 0x8a6a40 });
    k.box('metal', s.x, 0.62, s.z, 1.3, 0.24, 0.5, { color: 0xf0c060 });
    k.halo(s.x, 0.9, s.z, 0xffd880, 1.6, 0.35, s.near);
  },
};
LANDMARKS.forge4 = (k, p) => {
  const lit = p.has('shards_tier2');
  sun(k, 10, 2.55, -1.42, 1.12, lit ? 0xffe090 : 0xd8a048, lit ? 'glow' : 'metal', 16);
  disc(k, 10, 2.55, -1.4, 0.98, lit ? 0xfff0b0 : 0x5a2c20, lit ? 'glow' : 'smooth');
  k.lamp(10, 2.4, -2.6, 0xffc070, lit ? 3 : 1.5, 9, 0.05);
  if (lit) k.halo(10, 2.55, -1.8, 0xffd880, 5, 0.5);
};

/** A mirror in an arched frame: the pane is a dusky sky with a gleam across it. */
function pane(k: Kit, x: number, y: number, z: number, w: number, h: number, o: { frame?: number; low?: number; high?: number; lit?: boolean } = {}) {
  const frame = o.frame ?? 0xd8b468;
  const n = 7;
  const shape = (t: number) => (t < 0.62 ? 1 : Math.sqrt(Math.max(0, 1 - ((t - 0.62) / 0.4) ** 2)));
  const mix = (a: number, b: number, t: number) => [16, 8, 0].reduce((c, s) => c | (Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s), 0);
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n;
    const [a, b] = [shape(t0) * w * 0.5, shape(t1) * w * 0.5];
    const c = mix(o.low ?? 0x6878b0, o.high ?? 0xd8e4ff, t0);
    k.face('glow', [[x - a, y + t0 * h, z], [x + a, y + t0 * h, z], [x + b, y + t1 * h, z], [x - b, y + t1 * h, z]], [[0, 0], [1, 0], [1, 1], [0, 1]], c, true);
    const m = 0.075;
    k.face('metal', [[x - a - m, y + t0 * h - (i ? 0 : m), z + 0.02], [x + a + m, y + t0 * h - (i ? 0 : m), z + 0.02], [x + b + m, y + t1 * h + (i === n - 1 ? m : 0), z + 0.02], [x - b - m, y + t1 * h + (i === n - 1 ? m : 0), z + 0.02]], [[0, 0], [1, 0], [1, 1], [0, 1]], frame, true);
  }
  for (const [e, q] of [[-0.12, 0.13], [0.14, 0.05]]) k.face('glow', [[x + (e - 0.16) * w, y + h * 0.2, z - 0.01], [x + (e - 0.16 + q) * w, y + h * 0.2, z - 0.01], [x + (e + 0.12 + q) * w, y + h * 0.62, z - 0.01], [x + (e + 0.12) * w, y + h * 0.62, z - 0.01]], [[0, 0], [1, 0], [1, 1], [0, 1]], 0xf4f8ff, true);
}
const caveMirror = (k: Kit, s: { x: number; z: number; near: () => boolean }) => {
  k.lathe('metal', s.x, 0, s.z, [[0.34, 0], [0.26, 0.08], [0.08, 0.14], [0.07, 0.3]], { color: 0xa88850 });
  k.box('metal', s.x, 0.27, s.z + 0.05, 0.8, 0.06, 0.1, { color: 0xc8a058 });
  pane(k, s.x, 0.34, s.z, 0.72, 1.25);
  k.ball('metal', s.x, 1.62, s.z + 0.02, 0.07, { color: 0xffe0a0, sides: 6 });
  k.halo(s.x, 0.95, s.z - 0.1, 0xb0c0ff, 1.5, 0.2, s.near);
};
for (const id of ['mirror1', 'mirror2', 'mirror3']) {
  SPECIAL[id] = { mirror: caveMirror };
  LANDMARKS[id] = (k, p) => {
    // violet crystal along the walls
    let n = 0;
    for (let y = 2; y < p.H - 1; y++) for (let x = 1; x < p.W - 1; x++) {
      const c = p.cells[y][x], up = p.cells[y - 1][x];
      if (c.solid || c.obj || !up.solid || up.obj || p.map.warps.some((w) => Math.abs(w.x - x) < 2 && Math.abs(w.y - y) < 2) || n++ % 5 !== 1) continue;
      crystals(k, x + 0.3, -y + 0.44, k.R(0.5, 0.9), k.pick([0xc8a0ff, 0x90b0ff, 0xf0b0e8]), () => true, n % 10 === 2 ? 1 : 0);
    }
    if (id !== 'mirror3') return;
    // the Queen's dais: glass rising in a fan
    for (let i = 0; i < 11; i++) {
      const a = (i - 5) * 0.23;
      k.prop('rp_Crystal3', 10 + Math.sin(a) * 1.5, -1.75 + Math.abs(i - 5) * 0.05, { h: 2.9 - Math.abs(i - 5) * 0.28, roll: -a, tint: i % 2 ? 0xd8c8ff : 0xb0c0ff, boost: 1.3, glow: 0x4a4080, centre: true, y: 0.1, stretch: [0.8, 1, 0.6] });
    }
    k.lamp(10, 2.2, -2.8, 0xd0c0ff, 2, 8);
    k.halo(10, 1.8, -2, 0xd0c0ff, 4.4, 0.3);
  };
}
SPECIAL.mirror_oath = { mirror: (k, s) => { k.box('stone', s.x, 0, s.z + 0.1, 2.3, 0.24, 0.9, { color: 0xc8c0e0 }); pane(k, s.x, 0.3, s.z + 0.2, 1.5, 2.5, { frame: 0xf0d080, low: 0x8898d0 }); sun(k, s.x, 3.02, s.z + 0.2, 0.24, 0xffe0a0); k.halo(s.x, 1.5, s.z, 0xc8d4ff, 3.4, 0.35, s.near); k.lamp(s.x, 1.8, s.z - 0.9, 0xd8e0ff, 1.8, 8); } };

PLACES.isle_crater = { crystal: 0xffe0a0 };
LANDMARKS.isle_crater = (k, p) => {
  // the scar of the fall: burnt glass and light still in the cracks
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + 0.15;
    let x = 12 + Math.sin(a) * 1.7, z = -6.2 + Math.cos(a) * 1.3, d = a;
    for (let j = 0; j < 4; j++) {
      const c = p.cells[Math.round(-z)]?.[Math.round(x)];
      if (!c || c.solid) break;
      const l = 0.7 - j * 0.1;
      k.box('glow', x + (Math.sin(d) * l) / 2, 0.004, z + (Math.cos(d) * l) / 2, 0.09 - j * 0.018, 0.015, l, { color: [0xfff0b0, 0xffd070, 0xf0a040, 0xa85a28][j], yaw: d, shadow: false });
      x += Math.sin(d) * l;
      z += Math.cos(d) * l;
      d = a + k.R(-0.5, 0.5);
    }
  }
  k.lamp(12, 1.6, -7, 0xffe0a0, 2.2, 9, 0.04);
  for (const [x, y] of [[4.2, 1.6], [19.6, 2.7], [21.6, 8.2], [2.2, 7.6]]) crystals(k, x, -y, 1, 0xffd890, () => true, 0.8);
};

PLACES.isle_quiet = { rock: 0xc8c0d0, rockTop: 0x504a68, m: { sun: 0xfff0e0, sky: 0xd0c8e8, ground: 0x7a6a80 }, air: [{ kind: 'dust', rate: 1 }] };
LANDMARKS.isle_quiet = (k) => {
  // a window of coloured glass over the altar, and its light on the floor
  const cols = [0xf0a070, 0x70c8d0, 0xf0d070, 0xc080c8, 0x80a8f0, 0xe07890];
  const [x, y, z, r] = [10, 1.72, -1.36, 0.95];
  disc(k, x, y, z + 0.03, r * 1.14, 0xd8d0e0, 'smooth');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, b = ((i + 0.9) / 12) * TAU;
    for (const [q0, q1, s] of [[0.24, 0.6, 0], [0.64, 1, 3]]) k.face('glow', [[x + Math.sin(a) * r * q0, y + Math.cos(a) * r * q0, z], [x + Math.sin(a) * r * q1, y + Math.cos(a) * r * q1, z], [x + Math.sin(b) * r * q1, y + Math.cos(b) * r * q1, z], [x + Math.sin(b) * r * q0, y + Math.cos(b) * r * q0, z]], [[0, 0], [0, 1], [1, 1], [1, 0]], cols[(i + s) % 6], true);
  }
  disc(k, x, y, z, r * 0.2, 0xfff4d0);
  k.lamp(x, 1.6, -3, 0xffe0c0, 1.6, 8);
  // curtains between the beds
  for (const [cx, cy] of [[5.1, 2], [15.4, 2], [4.6, 6], [14.9, 6], [4.6, 8], [14.9, 8]]) { k.box('metal', cx, 0, -cy, 0.05, 1.5, 0.05, { color: 0xb8a878 }); k.box('cloth', cx, 0.2, -cy, 0.04, 1.25, 0.72, { color: 0xf0ecf4 }); }
};

// ---- Blackwater Cove
PLACES.isle_cove = { kinds: { lamplit: { color: 0xffd860, color2: 0xfff0a0 } } };
LANDMARKS.isle_cove = (k, p) => {
  const hull = 0x3c2c30;
  // the Blackwater, moored: hull, masts and black sails
  for (const [y, d, c] of [[-0.95, 0.42, 0x2c2024], [-0.55, 0.3, hull], [-0.2, 0.2, 0x5a3c34]]) {
    for (const [a, b] of [[8.3, 10.46], [12.54, 15.7]]) k.box('wood', (a + b) / 2, y, -3.6 + d * 0.3, b - a, 0.42, 0.24, { color: c });
    k.box('wood', 12, y, -0.42, 7.4, 0.42, 0.24, { color: c });
    k.box('wood', 8.3, y, -2, 0.24, 0.42, 3.2, { color: c });
  }
  k.box('wood', 11.5, -0.95, -3.6, 2.1, 0.6, 0.2, { color: hull });
  // the bow
  for (const y of [-0.95, -0.5, -0.1]) for (const s of [-1, 1]) k.box('wood', 16.5, y, -2 + s * 0.8, 2.3, 0.42, 0.2, { color: y < -0.6 ? 0x2c2024 : hull, yaw: s * 0.72 });
  k.box('wood', 16.4, -0.12, -2, 1.5, 0.08, 1.5, { color: 0x7a5a44, yaw: Math.PI / 4 });
  k.box('wood', 18, 0.35, -2, 2.6, 0.12, 0.12, { color: 0x6a4a38, roll: 0.3 });
  // rails, and the captain's cabin aft
  for (const [a, b] of [[8.4, 10.4], [12.6, 15.6]]) k.box('wood', (a + b) / 2, 0.32, -3.52, b - a, 0.07, 0.08, { color: 0xa07a50 });
  k.box('wood', 12, 0.3, -0.48, 7.2, 0.07, 0.08, { color: 0xa07a50 });
  for (const [x, w, h] of [[9.9, 2.2, 4.4], [14, 2.6, 5.2]] as const) {
    k.lathe('wood', x, -0.1, -0.62, [[0.13, 0], [0.09, h]], { color: 0x7a5840, sides: 8 });
    k.box('wood', x, h - 0.5, -0.66, w, 0.09, 0.09, { color: 0x8a6848 });
    k.box('wood', x, h - 2.4, -0.7, w * 1.1, 0.09, 0.09, { color: 0x8a6848 });
    for (let i = 0; i < 4; i++) k.box('cloth', x, h - 2.32 + i * 0.46, -0.72 - Math.sin(((i + 0.5) / 4) * Math.PI) * 0.26, w * (1.06 - i * 0.03), 0.48, 0.05, { color: 0x34303c, tilt: (i - 1.5) * 0.2 });
    k.box('cloth', x + 0.3, h - 0.1, -0.6, 0.6, 0.34, 0.03, { color: 0x201c28 });
  }
  k.prop('rp_Skull', 14, -1.02, { h: 0.5, y: 3.55, yaw: Math.PI, shadow: false });
  // the watch's lanterns: every tile they light glows, so you can see where not to tread
  const lit: [number, number][] = [];
  p.cells.forEach((r, y) => r.forEach((c, x) => { if (c.base === 'lamplit') lit.push([x, y]); }));
  for (const [x, y] of lit) {
    k.box('glass', x, 0.012, -y, 0.98, 0.012, 0.98, { color: 0xffe070, shadow: false });
    if (x % 3 === 0) { k.lamp(x, 1.1, -y, 0xffd870, 1.5, 4, 0.02); k.halo(x, 0.4, -y, 0xffd060, 2.2, 0.2); }
  }
  if (lit.length) for (const [x, y] of [[6.5, 6], [14.6, 6], [3.5, 8], [19.6, 8], [8.5, 10], [16.6, 10]]) { k.box('wood', x, 0, -y + 0.42, 0.08, 1.4, 0.08, { color: 0x5a4030 }); k.prop('hw_lantern_hanging', x, -y + 0.3, { h: 0.42, y: 1.02, shadow: false }); }
};

// ---- Mount Kiln on the world map
const wasWorld = LANDMARKS.world;
LANDMARKS.world = (k, p) => {
  wasWorld?.(k, p);
  if (!p.has('isle_shown')) return;
  const near = () => true;
  const lit = p.has('flame_taken') || p.has('reforged');
  k.halo(59, 2.4, -2.4, lit ? 0xffa040 : 0xff7040, lit ? 4 : 2.4, 0.4, near);
  k.lamp(59, 2, -3.6, 0xff8840, 1.6, 6, 0.08);
  let left = 0;
  k.tick((dt) => { if ((left -= dt) > 0) return; left = 500; k.puff({ pos: [59, 2.9, -2.4], vel: [0.25, 0.7, 0.1], life: 4200, size: 0.5, size1: 2, color: 0xa08c90, alpha: 0.4, tex: 'smoke', add: false, fadeIn: 0.15, spin: 0.2 }); });
};

// ------------------------------------------------------------------ the Vesper Vale

const DEADLAMP = (k: Kit, s: { x: number; z: number }) => {
  k.lathe('metal', s.x, 0, s.z, [[0.18, 0], [0.14, 0.08], [0.05, 0.16], [0.045, 1.5]], { color: 0x3c3a48, sides: 8 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('metal', s.x + a * 0.12, 1.55, s.z + b * 0.12, 0.03, 0.28, 0.03, { color: 0x3c3a48 });
  k.box('metal', s.x, 1.5, s.z, 0.3, 0.05, 0.3, { color: 0x3c3a48 });
  k.box('smooth', s.x, 1.55, s.z, 0.18, 0.26, 0.18, { color: 0x4a5468 });
  k.lathe('metal', s.x, 1.83, s.z, [[0.25, 0], [0.02, 0.2]], { color: 0x3c3a48, sides: 4, smooth: false, yaw: Math.PI / 4 });
};
SPECIAL.candlemere = { candleOut: DEADLAMP };
LANDMARKS.candlemere = (k) => {
  // candles in every window ledge and pumpkins by the doors: a village that keeps lights for the dead
  for (const [x, y] of [[2.2, 5], [6, 5.1], [13, 5.1], [17.8, 5.1], [23.3, 5], [27, 5.1], [2.2, 15], [23.2, 15]]) { k.prop(k.pick(['hw_pumpkin_orange', 'hw_pumpkin_yellow', 'hw_pumpkin_orange_jackolantern']), x, -y + 0.1, { h: 0.42, yaw: Math.PI + k.R(-0.4, 0.4), centre: true }); k.prop('hw_candle_triple', x + 0.36, -y, { h: 0.24, shadow: false }); k.lamp(x + 0.3, 0.6, -y - 0.3, 0xffb060, 0.7, 3.2, 0.08); }
  k.prop('hw_bench', 17.6, -11.2, { w: 1, yaw: Math.PI, centre: true });
  k.prop('mv_Hay', 6.4, -17.4, { h: 0.6 });
  k.prop('mv_Cart', 27.8, -15.8, { h: 0.9, yaw: 0.7 });
};
LANDMARKS.vesper_vale = (k) => {
  // scarecrows' field edges and the long road's old lamps
  for (const x of [5, 12, 23, 31]) k.prop('hw_post_lantern', x, -13.1, { h: 1.5, yaw: Math.PI, shadow: true });
  for (const x of [5, 12, 23, 31]) k.lamp(x, 1.3, -13.4, 0xffb860, 1, 5, 0.04);
  for (const [x, y] of [[8.6, 5.6], [22.5, 7.5], [33, 4.8]]) k.prop('mv_Hay', x, -y, { h: 0.55, yaw: k.r() * 6 });
  for (const [x, y] of [[19.3, 3.2], [16.7, 3.2]]) k.prop('hw_pillar', x, -y, { h: 1.7 });
};

LANDMARKS.manor_grounds = (k, p) => {
  // the manor: towers at the ends, a clock over the door
  const stone = 0xc0b4bc, roof = 0x4c5674, paneC = 0xffd890;
  for (const x of [8.2, 24.8]) {
    k.box('stone', x, 0, -3.4, 2.5, 4.3, 2.5, { color: stone });
    k.box('stone', x, 4.24, -3.4, 2.8, 0.2, 2.8, { color: 0x9a909c });
    k.lathe('slate', x, 4.42, -3.4, [[2.05, 0], [0.9, 1.7], [0.03, 3]], { color: roof, sides: 4, smooth: false, yaw: Math.PI / 4 });
    k.lathe('metal', x, 7.35, -3.4, [[0.03, 0], [0.03, 0.6]], { color: 0xd8b870, sides: 5 });
    for (const y of [0.75, 2.05, 3.2]) for (const e of [-0.55, 0.55]) { k.box('wood', x + e, y - 0.06, -4.67, 0.58, 0.84, 0.05, { color: 0x5a4a50 }); k.box('glow', x + e, y, -4.71, 0.46, 0.72, 0.02, { color: y > 3 ? 0x5a6080 : paneC, shadow: false }); k.box('wood', x + e, y, -4.73, 0.04, 0.72, 0.02, { color: 0x5a4a50 }); k.box('wood', x + e, y + 0.34, -4.73, 0.46, 0.04, 0.02, { color: 0x5a4a50 }); }
    k.lamp(x, 1.4, -5.4, 0xffc880, 0.8, 4);
  }
  // the middle bay, its gable and the clock
  k.box('stone', 16, 1.7, -3.2, 3.1, 2.1, 2.4, { color: stone });
  for (const s of [-1, 1]) k.box('slate', 16 + s * 0.92, 4.42, -3.2, 2.36, 0.12, 2.7, { color: roof, roll: -s * 0.72 });
  k.face('stone', [[14.45, 3.8, -4.41], [17.55, 3.8, -4.41], [16, 5.2, -4.41]], [[0, 0], [1.5, 0], [0.75, 0.7]], stone, true);
  dial(k, 16, 3.72, -4.46, 0.62, 4, 10);
  k.halo(16, 3.72, -4.8, 0xffe8b0, 1.8, 0.3);
  for (const e of [-0.95, 0.95]) { k.box('glow', 16 + e, 2.1, -4.43, 0.5, 0.74, 0.03, { color: paneC, shadow: false }); k.box('wood', 16 + e, 2.1, -4.45, 0.04, 0.74, 0.02, { color: 0x5a4a50 }); }
  // steps and lamps at the door
  for (let i = 0; i < 2; i++) k.box('stone', 16, 0, -4.62 - i * 0.24, 1.7 + i * 0.4, 0.14 - i * 0.07, 0.4, { color: 0xb0a8b0 });
  // the far glint of the glasshouse
  k.halo(5, 1, -7, 0x90e0c0, 2.4, 0.25);
};

PLACES.glasshouse = {
  wall: { mat: 'glass', color: 0xb8f0e0, top: 0x5e8a80, trim: 0xc0ccc4, trimMat: 'metal', high: 2.7 },
  kinds: { vale: { color: 0x5c9a48, color2: 0x8cb850 }, vale2: { color: 0x4c8a40, color2: 0x7cb048 } },
  m: { sun: 0xe8f4ff, sunPower: 1.7, sky: 0xb0d8e8, ground: 0x4a7050, ambient: 0.86, fog: 0x0c1a22, bloom: 0.4, vignette: 2.4 },
  air: [{ kind: 'petals', rate: 0.9 }, { kind: 'motes', color: 0xc8ffb0, rate: 0.8 }],
};
LANDMARKS.glasshouse = (k) => {
  const rib = 0xe4ece4;
  // iron ribs curving in from the back wall
  for (let x = 2; x <= 26; x += 3) for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 1.1, b = ((i + 1) / 5) * 1.1;
    const q = (t: number): [number, number] => [2.5 + Math.sin(t) * 1.7, -1.6 - (1 - Math.cos(t)) * 1.9];
    const [y0, z0] = q(a), [y1, z1] = q(b);
    const l = Math.hypot(y1 - y0, z1 - z0);
    k.box('metal', x - 0.5, (y0 + y1) / 2 - 0.04, (z0 + z1) / 2, 0.08, 0.08, l + 0.05, { color: rib, tilt: Math.atan2(y1 - y0, z0 - z1), shadow: false });
  }
  for (let i = 0; i < 26; i++) { const x = k.R(2, 25), y = k.pick([2.4, 8.6, 13.4, 15.2]); k.prop(k.pick(['mg_Fern_1', 'mg_Plant_1_Big', 'mg_Plant_7_Big', 'mg_Flower_3_Group', 'mg_Flower_4_Group']), x, -y + k.R(-0.2, 0.2), { h: k.R(0.4, 0.75), yaw: k.r() * 6, wind: 0.03, shadow: false, boost: 1.2 }); }
  for (const x of [5.5, 20.5]) { chain(k, x, 1.9, 3.6, -8.6, 0xc8c0a0); k.lathe('metal', x, 1.72, -8.6, [[0.05, 0], [0.24, 0.08], [0.2, 0.2]], { color: 0xd8c080 }); k.prop('mg_Fern_1', x, -8.6, { h: 0.5, y: 1.78, wind: 0.04 }); }
};
LANDMARKS.family_plot = (k) => {
  k.prop('hw_crypt', 10, 0.4, { h: 2.9, yaw: Math.PI, boost: 1.1 });
  k.lamp(10, 1.4, -1.4, 0x90b8ff, 1, 5);
  for (const [x, y] of [[8.8, 1.9], [11.2, 1.9]]) { k.prop('hw_post_lantern', x, -y, { h: 1.4, yaw: Math.PI }); k.lamp(x, 1.2, -y - 0.3, 0xffb860, 0.9, 4, 0.04); }
  k.prop('hw_bench', 16.8, -7.6, { w: 1.1, yaw: Math.PI * 0.75, centre: true });
};
CLEAR.family_plot = (x, y) => y < 0 && Math.abs(x - 10) < 4;
SPECIAL.family_plot = { goldtree: (k, s) => { if (s.z < -2.5 || Math.abs(s.x - 10) > 2.9) OBJECTS.goldtree(k, s); } };

LANDMARKS.manor_hall = (k) => {
  // a double stair's banisters, and candle stands between the pillars
  for (const x of [6, 19.6]) for (const y of [4, 9]) { k.lathe('metal', x, 0, -y, [[0.2, 0], [0.05, 0.08], [0.04, 1.15], [0.2, 1.2]], { color: 0xc8a050 }); for (const e of [-0.13, 0, 0.13]) k.fire(x + e, 1.3, -y, 0.13, 0xffc060); k.lamp(x, 1.6, -y - 0.2, 0xffc070, 1.2, 5.5, 0.05); }
  sun(k, 13.5, 2.5, -1.42, 0.5, 0xc8a050);
};
LANDMARKS.manor_library = (k) => {
  for (const [x, y] of [[3, 9.6], [12.4, 9.5], [21, 12.6], [28, 9.6], [9, 6.6]]) for (let i = 0; i < 4; i++) k.prop(k.pick(['rp_Book1_Closed', 'rp_Book2_Closed', 'rp_Book3_Closed', 'rp_Book4_Open']), x + k.R(-0.12, 0.12), -y + k.R(-0.08, 0.08), { w: 0.42, y: i * 0.09, yaw: k.r() * 6, centre: true, shadow: i === 0 });
  for (const x of [6.4, 24.4]) k.lamp(x, 1.8, -10, 0xffc080, 1.1, 6.5, 0.04);
};
LANDMARKS.manor_upper = (k) => { for (const x of [7, 14, 20]) k.lamp(x, 1.8, -7.5, 0xffa868, 0.9, 6, 0.06); };

for (const id of ['sanctum1', 'sanctum2', 'sanctum3', 'keepers1', 'keepers2', 'keepers3'])
  LANDMARKS[id] = (k, p) => {
    let n = 0;
    for (let y = 2; y < p.H - 1; y++) for (let x = 2; x < p.W - 2; x++) {
      const c = p.cells[y][x], up = p.cells[y - 1][x];
      if (c.solid || c.obj || !up.solid || up.obj || p.map.warps.some((w) => Math.abs(w.x - x) < 2 && Math.abs(w.y - y) < 2)) continue;
      // graves in the walls, with candles
      if (n++ % 4 === 1) {
        k.box('plain', x, 0.22, -y + 0.47, 0.86, 0.5, 0.05, { color: 0x10141a });
        k.box('stone', x, 0.14, -y + 0.42, 1, 0.09, 0.16, { color: 0x9aa4b0 });
        k.prop(k.pick(['rp_Skull', 'hw_bone_A', 'hw_candle_melted', 'hw_candle_triple']), x + k.R(-0.2, 0.2), -y + 0.4, { h: 0.2, y: 0.23, yaw: Math.PI, shadow: false, centre: true });
        if (n % 8 === 2) { k.prop('hw_candle_triple', x + 0.3, -y + 0.36, { h: 0.26, y: 0.23, shadow: false }); k.lamp(x, 0.9, -y - 0.1, 0x90c0ff, 0.9, 4.2, 0.06); }
      }
    }
    if (id === 'sanctum3') { sun(k, 12.5, 2.3, -1.42, 0.95, 0x8a94a8, 'metal', 16); disc(k, 12.5, 2.3, -1.4, 0.8, 0x0c1016, 'smooth'); k.lamp(12.5, 2, -3, 0xa0c0ff, 1.8, 8); }
    if (id === 'keepers3') {
      for (const e of [-1.3, 1.3]) k.box('stone', 11 + e, 0, -1.75, 0.34, 3, 0.34, { color: 0xa8b0bc });
      k.box('stone', 11, 2.95, -1.75, 3.3, 0.32, 0.5, { color: 0xa8b0bc });
      k.prop('mv_Bell', 11, -1.8, { h: 1.35, y: 1.55, tint: 0xffe0a0, boost: 1.3 });
      k.lamp(11, 2, -3, 0xffe0a0, 2, 8);
      k.halo(11, 2.2, -2.1, 0xffe0a0, 3, 0.3);
    }
  };

// ------------------------------------------------------------------ Lastlight and the Black Causeway

LANDMARKS.lastlight = (k) => {
  // flags of everyone who came
  for (const [x, y, c] of [[9.4, 3.4, 0x3aa0b0], [18.8, 3.2, 0x7a5ab0], [1.6, 9.6, 0xd8a040], [26.6, 9.8, 0xc04848], [10.4, 18.4, 0x4a7ac0], [18.6, 18.6, 0x58a058]] as const) {
    k.box('wood', x, 0, -y, 0.08, 2.6, 0.08, { color: 0x6a4a34 });
    k.box('cloth', x + 0.42, 1.8, -y, 0.8, 0.52, 0.03, { color: c });
    k.box('cloth', x + 0.42, 2, -y - 0.02, 0.8, 0.1, 0.03, { color: 0xf4e8d0 });
  }
  for (const [x, y] of [[9.6, 11.8], [6.2, 12.4], [20.6, 7.3], [9.6, 6.6]]) k.prop('np_WoodLog', x, -y, { w: 1, yaw: k.r() * 3, centre: true });
  k.prop('mv_Cauldron', 8.6, -13.6, { h: 0.7 });
  k.lamp(8.6, 0.5, -13.9, 0xff8838, 1.2, 4.5, 0.12);
  k.fire(8.6, 0.02, -13.6, 0.4, 0xff8838);
  for (const [x, y] of [[23.4, 17.6], [25.2, 18.2]]) k.prop('hx_target', x, -y, { h: 1.1, yaw: Math.PI });
};

CLEAR.causeway = (x, y) => y < 0 && x > -2 && x < 28;
LANDMARKS.causeway = (k) => {
  // Duskhold over the gate: walls, the keep and its spires
  const stone = 0x544c74, dark = 0x3e385a;
  for (const [a, b] of [[-1.5, 11.6], [14.4, 27.5]]) { k.box('brick', (a + b) / 2, 0, 1.1, b - a, 2.7, 0.9, { color: stone, top: 0x2a263c }); crenels(k, a, b, 2.7, 0.8, stone); }
  k.box('brick', 13, 2.1, 1, 3, 1.2, 1.1, { color: stone });
  crenels(k, 11.5, 14.5, 3.3, 0.6, stone);
  for (const x of [10.7, 15.3]) spire(k, x, 0.7, 1.05, 4, { stone });
  for (const x of [1.4, 24.6]) spire(k, x, 1.3, 1.1, 3.4, { stone });
  k.box('brick', 13, 0, 5.6, 7, 6.6, 4, { color: dark, top: 0x1c1830 });
  crenels(k, 9.5, 16.5, 6.6, 3.7, dark);
  for (let i = 0; i < 5; i++) for (const y of [3.7, 5]) k.box('glow', 10.4 + i * 1.3, y, 3.58, 0.3, 0.72, 0.04, { color: (i * 3 + y) % 2 < 1 ? 0xb890ff : 0x584890, shadow: false });
  spire(k, 8.6, 5.4, 1.35, 7.6, { stone: dark, cone: 4 });
  spire(k, 17.4, 5.4, 1.35, 6.6, { stone: dark, cone: 4 });
  spire(k, 13, 7.6, 1.7, 9.4, { stone: dark, cone: 5 });
  spire(k, 4.4, 6.2, 0.95, 5, { stone: dark });
  spire(k, 21.8, 6.2, 0.95, 5.6, { stone: dark });
  k.lamp(13, 2.6, -1.6, 0xb088ff, 1.6, 7, 0.05);
  k.halo(13, 6, 3, 0x8058e0, 11, 0.16);
  // broken walls and old spears along the road
  for (const [x, y] of [[9.4, 6.2], [15.9, 10], [9.6, 16.4], [17.2, 21.3], [8.4, 24.6]]) { k.prop('hx_rock_single_' + k.pick(['A', 'B', 'C']), x, -y, { w: 0.8, tint: 0x6a6078, yaw: k.r() * 6 }); k.box('metal', x + 0.4, 0, -y + 0.1, 0.05, 1.3, 0.05, { color: 0x8a8498, roll: k.R(-0.4, 0.4) }); }
};

// ------------------------------------------------------------------ Duskhold

/** Free wall north of a floor tile. */
const facing = (p: Place, x: number, y: number) => {
  const c = p.cells[y]?.[x], up = p.cells[y - 1]?.[x];
  return !!c && !!up && !c.solid && !c.obj && up.solid && !up.obj && !p.map.warps.some((w) => Math.abs(w.x - x) < 2 && Math.abs(w.y - y) < 2);
};
const hall = (k: Kit, p: Place, o: { chains?: boolean; cloth?: number } = {}) => {
  let n = 0;
  for (let y = 1; y < p.H; y++) for (let x = 1; x < p.W - 1; x++) {
    if (!facing(p, x, y) || !facing(p, x - 1, y) || !facing(p, x + 1, y)) continue;
    n++;
    if (n % 6 === 2) {
      // the house's colours
      const z = -y + 0.44;
      k.box('metal', x, 2.05, z, 0.82, 0.06, 0.06, { color: 0xc8a860, shadow: false });
      k.box('cloth', x, 0.72, z, 0.64, 1.36, 0.03, { color: o.cloth ?? 0x7a2450 });
      k.face('cloth', [[x - 0.32, 0.72, z], [x, 0.44, z], [x + 0.32, 0.72, z]], [[0, 1], [0.5, 0], [1, 1]], o.cloth ?? 0x7a2450, true);
      sun(k, x, 1.42, z - 0.03, 0.13, 0xe8c878, 'metal', 8);
    } else if (o.chains && n % 6 === 5) { chain(k, x - 0.16, 0.9, 2.2, -y + 0.4); chain(k, x + 0.16, 0.5, 2.2, -y + 0.4); }
  }
};
for (const id of ['dk1', 'dk1b']) LANDMARKS[id] = (k, p) => hall(k, p, { chains: true, cloth: 0x4a3a78 });
for (const id of ['dk2', 'dk2b', 'dk2s']) LANDMARKS[id] = (k, p) => hall(k, p, { cloth: 0x5a4a28 });
for (const id of ['dk3', 'dk3b', 'dk4', 'dk4b', 'dk5', 'dk6', 'ride1', 'ride2']) LANDMARKS[id] = (k, p) => hall(k, p);
const more = (id: string, f: (k: Kit, p: Place) => void) => { const was = LANDMARKS[id]; LANDMARKS[id] = (k, p) => { was?.(k, p); f(k, p); }; };
more('dk1b', (k) => { for (const x of [9, 10.4, 14, 15.4]) chain(k, x, 1.3, 3.6, -1.9); });
more('dk4b', (k, p) => { dial(k, 12, 3.35, -1.3, 1.15, 4, p.has('beat_stoppedhour') ? 11 : 10, { face: 0xd8c8ff, rim: 0x8a78c0 }); k.lamp(12, 2.6, -2.8, 0xc0a8ff, 2, 8); k.halo(12, 3.35, -1.8, 0xc0a8ff, 3.6, 0.3); });
more('dk6', (k, p) => {
  // the door nobody has opened, behind the seat
  k.box('stone', 13, 0, -1.4, 4.2, 3.6, 0.24, { color: 0x3a3454 });
  for (const e of [-0.86, 0.86]) k.box('metal', 13 + e, 0, -1.56, 1.66, 3.2, 0.12, { color: 0x5c5078 });
  k.box('glow', 13, 0.05, -1.6, p.has('beat_morvane') ? 0.14 : 0.05, 3.1, 0.1, { color: 0xffe0a0, shadow: false });
  sun(k, 13, 2.45, -1.66, 0.62, 0xe8c070, 'metal', 16);
  k.lamp(13, 2.4, -2.7, 0xffe0b0, 1.6, 7);
  k.halo(13, 2.2, -2, 0xffe0a0, 3, 0.25);
});
more('ride1', (k) => { for (const [x, y] of [[3, 3], [9, 3], [15, 3], [3.4, 11.8], [10.6, 11.6], [16.4, 11.6]]) k.prop('mv_Hay', x, -y, { h: 0.5, yaw: k.r() * 6 }); });
more('ride2', (k) => { for (let x = 5; x < 20; x += 2) if (Math.abs(x - 12) > 2) { k.box('wood', x, 0, -6, 0.1, 0.9, 0.1, { color: 0x4a3a58 }); } });
LANDMARKS.well1 = LANDMARKS.well2 = (k, p) => {
  for (let i = 0; i < 26; i++) { const x = 2 + Math.floor(k.r() * (p.W - 4)), y = 2 + Math.floor(k.r() * (p.H - 4)); const c = p.cells[y][x]; if (c.solid || c.obj || c.base === 'carpet') continue; k.lathe('metal', x + k.R(-0.4, 0.4), 0.005, -y + k.R(-0.4, 0.4), [[0.08, 0], [0.08, 0.02], [0, 0.021]], { color: k.pick([0xe8c060, 0xc8ccd8]), sides: 8, shadow: false }); }
};

// clocks everywhere in the last chapters share the round face
OBJECTS.bigclock = (k, s) => { k.box('stone', s.x, 0, s.z + 0.2, 0.96, 2.25, 0.5, { color: 0x5a5084 }); k.box('stone', s.x, 2.2, s.z + 0.2, 1.1, 0.16, 0.62, { color: 0x7a6cac }); if (s.map.id !== 'dk4n') dial(k, s.x, 1.6, s.z - 0.07, 0.38, 4, 10, { face: 0xe0d4ff, rim: 0x9a88d0 }); k.box('plain', s.x, 0.3, s.z - 0.06, 0.5, 0.8, 0.02, { color: 0x181028 }); k.lathe('metal', s.x, 0.4, s.z - 0.09, [[0, 0], [0.11, 0.11], [0, 0.22]], { color: 0xe0b860, sides: 10 }); k.halo(s.x, 1.6, s.z - 0.2, 0xc8b0ff, 1.2, 0.25, s.near); };
OBJECTS.clock = (k, s) => { const z = s.z + 0.2; k.box('wood', s.x, 0, z, 0.52, 1.75, 0.36, { color: 0x6a3a24 }); k.box('wood', s.x, 1.75, z, 0.64, 0.1, 0.46, { color: 0x8a5230 }); dial(k, s.x, 1.44, z - 0.19, 0.18, 4, 10); k.box('plain', s.x, 0.25, z - 0.185, 0.3, 0.8, 0.02, { color: 0x2a1812 }); k.ball('metal', s.x, 0.4, z - 0.2, 0.08, { color: 0xf0c050 }); };
OBJECTS.tallmirror = (k, s) => { k.box('metal', s.x, 0, s.z + 0.08, 0.95, 0.12, 0.34, { color: 0xb0a0d8 }); pane(k, s.x, 0.12, s.z, 0.8, 1.85, { frame: 0xe0d8f8, low: 0x5868a8, high: 0xe0ecff }); k.halo(s.x, 1, s.z - 0.12, 0xa8bcff, 1.7, 0.25, s.near); k.lamp(s.x, 1.2, s.z - 0.8, 0xa8b8ff, 0.7, 3.6); };

// the corridor's things must be easy to tell apart at a glance: pictures hang turned on the side walls, and a cat is a cat
SPECIAL.dk4n = {
  portrait: (k, s) => {
    const e = s.x > 7 ? 1 : -1, yaw = e * 0.85, nx = -Math.sin(e * 0.85), nz = -Math.cos(0.85);
    const at = (mat: 'wood' | 'plain', y: number, w: number, h: number, out: number, color: number) => k.box(mat, s.x + e * 0.28 + nx * out, y, s.z + 0.3 + nz * out, w, h, 0.05, { color, yaw });
    at('wood', 0.75, 0.86, 1.06, 0, 0xd0a050);
    at('plain', 0.83, 0.7, 0.9, 0.03, 0x3a2c3c);
    at('plain', 0.86, 0.48, 0.4, 0.05, 0x8a2a3c);
    k.ball('smooth', s.x + e * 0.28 + nx * 0.07, 1.3, s.z + 0.3 + nz * 0.07, 0.13, { color: 0xe0b898, sides: 8 });
  },
  cat: (k, s) => {
    const c = 0x6a6078, x = s.x, z = s.z;
    k.box('stone', x, 0, z, 0.8, 0.34, 0.8, { color: 0x9a90a8 });
    k.ball('smooth', x, 0.34, z, 0.3, { color: c, tall: 1.1 });
    k.ball('smooth', x, 0.84, z - 0.12, 0.21, { color: c });
    for (const e of [-1, 1]) {
      k.lathe('smooth', x + e * 0.115, 1.17, z - 0.12, [[0.08, 0], [0.004, 0.18]], { color: c, sides: 4 });
      k.ball('glow', x + e * 0.08, 1.0, z - 0.31, 0.035, { color: 0xc8ff60 });
    }
    k.lathe('smooth', x + 0.3, 0.34, z + 0.14, [[0.06, 0], [0.05, 0.5], [0.004, 0.66]], { color: c, sides: 6 });
  },
};
PLACES.dk4n = { m: { ambient: 1.05, sunPower: 1.7 } };
// its clocks strike on, one hour for every corridor passed
LANDMARKS.dk4n = (k, p) => {
  const h = p.has('night_3') ? 3 : p.has('night_2') ? 2 : p.has('night_1') ? 1 : 12;
  for (const [x, y] of p.has('odd_3') ? [] : p.has('odd_6') ? [[3, 6], [11, 5], [11, 7]] : [[3, 6]]) dial(k, x, 1.6, -y - 0.07, 0.38, h, 0, { face: 0xe0d4ff, rim: 0x9a88d0 });
};
