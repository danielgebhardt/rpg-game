/**
 * Chapters 4, 5 and 6: the Hollow Mine and the Deep Hollow, Greyfen, Gullsnest Cove, Brindle under siege, Thornveil, Lanternrest, the
 * Siegeworks, Moonwell, the Drowned Lighthouse, the Frostmarch, Hearthwick, the Rimeglass Vault, Tidewell, the Saltmere, the Sunken Archive
 * and the Black Gull. How each is lit is in PLACES, what stands in it in LANDMARKS.
 */
import { B, hex, scene } from '../engine';
import type { Kit } from '../world/kit';
import { crystals, dim } from '../world/objects';
import { LANDMARKS, type Place } from '../world/place';
import { PLACES, type WallStyle } from '../world/styles';
import { beam, gulls } from './ch23';

const TAU = Math.PI * 2;
type Mark = (k: Kit, p: Place) => void;
/** Adds to whatever another file has already put on a map. */
const mark = (ids: string, f: Mark) => {
  for (const id of ids.split(' ')) {
    const old = LANDMARKS[id];
    LANDMARKS[id] = old ? (k, p) => (old(k, p), f(k, p)) : f;
  }
};
const near = (p: Place, x: number, z: number, r = 13) => () => {
  const t = p.root.getScene().activeCamera!.position;
  return Math.abs(t.x - x) < r && Math.abs(t.z + 8 - z) < r + 5;
};

// ------------------------------------------------------------------ pieces used in several places

/** Two posts and a beam across a passage, with a lantern under it. */
function pitFrame(k: Kit, p: Place, x: number, y: number, wide: number, lit = true) {
  const z = -y;
  const h = 1.95;
  for (const e of [-1, 1]) {
    k.box('wood', x + (e * wide) / 2, 0, z, 0.2, h, 0.22, { color: 0x8a6440, roll: e * 0.04 });
    k.box('wood', x + e * (wide / 2 - 0.26), h - 0.46, z, 0.1, 0.62, 0.12, { color: 0x7a5434, roll: -e * 0.75 });
  }
  k.box('wood', x, h - 0.02, z, wide + 0.5, 0.22, 0.26, { color: 0x9a7048 });
  if (lit) hang(k, p, x, h - 0.42, z, 0xffb860, 1.4);
}
/** A lantern hanging in the air at height y. */
function hang(k: Kit, p: Place, x: number, y: number, z: number, color = 0xffc070, power = 1.1, size = 1, rope = 0.24) {
  if (rope) k.box('plain', x, y + 0.3 * size, z, 0.02, rope, 0.02, { color: 0x3a3030, shadow: false });
  k.box('metal', x, y + 0.26 * size, z, 0.2 * size, 0.05 * size, 0.2 * size, { color: 0x3a3640 });
  k.box('glow', x, y + 0.03 * size, z, 0.14 * size, 0.23 * size, 0.14 * size, { color: color, shadow: false });
  k.box('metal', x, y, z, 0.18 * size, 0.04 * size, 0.18 * size, { color: 0x3a3640 });
  if (power) k.lamp(x, y + 0.1, z - 0.2, color, power, 6, 0.05);
  k.halo(x, y + 0.12, z, color, 1.2 * size, 0.4, near(p, x, z));
}
/** A paper lantern: a round of coloured light. */
function paper(k: Kit, p: Place, x: number, y: number, z: number, color: number, size = 0.17, glow = true) {
  k.lathe('glow', x, y - size, z, [[0.02, 0], [size * 0.75, size * 0.25], [size, size], [size * 0.75, size * 1.75], [0.02, size * 2]], { color, sides: 9, shadow: false });
  k.box('plain', x, y + size, z, size * 0.7, 0.03, size * 0.7, { color: 0x4a2c20, shadow: false });
  k.box('plain', x, y - size - 0.09, z, 0.02, 0.1, 0.02, { color: 0xd84a40, shadow: false });
  if (glow) k.halo(x, y, z, color, size * 5, 0.28, near(p, x, z));
}
const PAPER = [0xffb050, 0xff7848, 0xffd070, 0xf89068, 0xffc060];
/** Paper lanterns on a sagging line between two points. */
function lanternLine(k: Kit, p: Place, x0: number, z0: number, x1: number, z1: number, y = 2.3, o: { n?: number; sag?: number; light?: number } = {}) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = o.n ?? Math.max(3, Math.round(len * 1.1));
  const at = (t: number): [number, number, number] => [x0 + (x1 - x0) * t, y - Math.sin(t * Math.PI) * (o.sag ?? 0.45), z0 + (z1 - z0) * t];
  const seg = 12;
  const yaw = Math.atan2(-(z1 - z0), x1 - x0);
  for (let i = 0; i < seg; i++) {
    const a = at(i / seg), b = at((i + 1) / seg);
    k.box('plain', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, len / seg + 0.03, 0.02, 0.02, { color: 0x4a3a34, yaw, roll: Math.atan2(b[1] - a[1], len / seg), shadow: false });
  }
  for (let i = 0; i < n; i++) {
    const [x, h, z] = at((i + 0.5) / n);
    paper(k, p, x, h - 0.26, z, PAPER[i % PAPER.length], 0.15 + (i % 3) * 0.025, i % 2 === 0);
  }
  if (o.light !== 0) { const [x, h, z] = at(0.5); k.lamp(x, h - 0.4, z - 0.2, 0xffb868, o.light ?? 1.2, 7, 0.02); }
}
const pole = (k: Kit, x: number, z: number, h: number, color = 0x7a5434, w = 0.12) => { k.box('wood', x, 0, z, w, h, w, { color }); k.box('wood', x, h, z, w * 1.5, 0.06, w * 1.5, { color }); };

/** Icicles along the walls that face the camera. */
function icicles(k: Kit, p: Place, y0 = 1.6, every = 0.55) {
  walls(p, (x, y) => {
    if (k.r() > every) return;
    for (let i = 0; i < 4; i++) { const h = k.R(0.25, 0.8), r = k.R(0.04, 0.09); k.lathe('smooth', x + k.R(-0.5, 0.5), y0 + k.R(0, 0.3) - h, -y + 0.42, [[0.002, 0], [r, h]], { color: 0xd4f0ff, sides: 5, shadow: false }); }
  });
}
/** Free floor tiles below a wall or a rock face. */
function walls(p: Place, f: (x: number, y: number) => void) {
  for (let y = 1; y < p.H; y++) for (let x = 0; x < p.W; x++) {
    const c = p.cells[y][x], up = p.cells[y - 1][x];
    if (c.solid || c.obj || !up.solid || up.obj || p.map.warps.some((w) => Math.abs(w.x - x) < 2 && Math.abs(w.y - y) < 2)) continue;
    f(x, y);
  }
}
/** A sheet of light that wanders: aurora, or light through water. */
function veil(k: Kit, x: number, y: number, z: number, wide: number, high: number, colors: [number, number], speed = 1, power = 0.5) {
  const N = 48;
  const m = new B.Mesh('veil', scene);
  const mat = new B.StandardMaterial('veil', scene);
  mat.disableLighting = true;
  mat.emissiveColor = B.Color3.White();
  mat.alpha = power;
  mat.alphaMode = B.Engine.ALPHA_ADD;
  mat.backFaceCulling = false;
  mat.disableDepthWrite = true;
  mat.fogEnabled = false;
  const pos = new Float32Array((N + 1) * 9), col = new Float32Array((N + 1) * 12);
  const idx: number[] = [];
  for (let i = 0; i < N; i++) for (const r of [0, 1]) { const a = i * 3 + r; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
  const [c0, c1] = colors.map(hex);
  const d = new B.VertexData();
  const place = (t: number) => {
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const X = x + (u - 0.5) * wide, w = Math.sin(u * 9 + t * 0.5) * 0.9 + Math.sin(u * 21 - t * 0.8) * 0.35;
      const f = Math.sin(u * Math.PI) * (0.55 + 0.45 * Math.sin(u * 34 + t * 1.7) * Math.sin(u * 13 - t));
      for (let r = 0; r < 3; r++) {
        pos.set([X + r * 0.3, y + (r * high) / 2, z + w + r * 0.5], (i * 3 + r) * 3);
        const c = B.Color3.Lerp(c0, c1, r / 2), v = r === 0 ? 0.1 : r === 1 ? 0.75 : 0;
        col.set([c.r * v * f, c.g * v * f, c.b * v * f, 1], (i * 3 + r) * 4);
      }
    }
  };
  place(0);
  d.positions = pos;
  d.colors = col;
  d.indices = idx;
  d.normals = Array.from({ length: (N + 1) * 9 }, (_, i) => (i % 3 === 2 ? -1 : 0));
  d.applyToMesh(m, true);
  m.material = mat;
  k.mesh(m, false);
  m.receiveShadows = false;
  m.alwaysSelectAsActiveMesh = true;
  k.tick((_, now) => { place((now / 1000) * speed); m.updateVerticesData('position', pos); m.updateVerticesData('color', col); });
  k.onDispose(() => mat.dispose());
}
/** Something that turns or rocks; built from its own boxes. */
function moving(k: Kit, x: number, y: number, z: number, build: (box: (w: number, h: number, d: number, px: number, py: number, pz: number, color: number, o?: { roll?: number; yaw?: number; tilt?: number; glow?: boolean }) => void) => void, turn: (n: B.Mesh, t: number) => void) {
  const parts: B.Mesh[] = [];
  const mats: B.StandardMaterial[] = [];
  build((w, h, d, px, py, pz, color, o = {}) => {
    const b = B.MeshBuilder.CreateBox('part', { width: w, height: h, depth: d }, scene);
    b.position.set(px, py, pz);
    b.rotation.set(o.tilt ?? 0, o.yaw ?? 0, o.roll ?? 0);
    const m = new B.StandardMaterial('part', scene);
    m.diffuseColor = hex(color);
    m.specularColor = B.Color3.Black();
    m.maxSimultaneousLights = 5;
    if (o.glow) m.emissiveColor = hex(color);
    b.material = m;
    mats.push(m);
    parts.push(b);
  });
  const root = B.Mesh.MergeMeshes(parts, true, true, undefined, false, true)!;
  root.position.set(x, y, z);
  k.mesh(root);
  k.tick((_, now) => turn(root, now / 1000));
  k.onDispose(() => mats.forEach((m) => m.dispose()));
}
/** Two pale eyes in the dark that open and shut. */
function eyes(k: Kit, x: number, y: number, z: number, color = 0xc890ff, wide = 0.2) {
  const mat = new B.StandardMaterial('eyes', scene);
  mat.disableLighting = true;
  mat.emissiveColor = hex(color);
  const pair = [-1, 1].map((e) => { const s = B.MeshBuilder.CreateSphere('eye', { diameterX: wide * 0.6, diameterY: wide * 0.42, diameterZ: 0.05, segments: 6 }, scene); s.position.set(x + e * wide * 0.55, y, z); s.material = mat; k.mesh(s, false); return s; });
  const ph = k.r() * 9;
  k.tick((_, now) => { const t = (now / 1000 + ph) % 7; const o = t < 4.4 ? 1 : t < 4.6 || (t > 4.8 && t < 5) ? 0.05 : t < 4.8 ? 1 : t < 6.2 ? 0.02 : 1; for (const s of pair) s.scaling.y = o; });
  k.onDispose(() => mat.dispose());
}
/** Banner of the Dusk Legion hanging on a wall face. */
function legion(k: Kit, x: number, z: number, h = 1.5, y = 0.55) {
  k.box('wood', x, y + h, z, 0.86, 0.07, 0.07, { color: 0x3a2c30 });
  k.box('cloth', x, y + 0.16, z, 0.7, h - 0.14, 0.03, { color: 0x4a1a44 });
  for (const e of [-1, 1]) k.box('cloth', x + e * 0.33, y + 0.1, z - 0.005, 0.05, h - 0.1, 0.035, { color: 0xc09040 });
  k.face('cloth', [[x - 0.35, y + 0.17, z - 0.005], [x, y - 0.12, z - 0.005], [x + 0.35, y + 0.17, z - 0.005]], [[0, 1], [0.5, 0], [1, 1]], 0x4a1a44, true);
  // a dark sun with one shard missing
  for (let i = 0; i < 7; i++) { const a = (i / 8) * TAU; k.box('plain', x + Math.sin(a) * 0.15, y + h * 0.56 + Math.cos(a) * 0.15 - 0.04, z - 0.03, 0.05, 0.13, 0.015, { color: 0xe0b050, roll: -a, shadow: false }); }
}
/** Rolling smoke from something burnt. */
function smoulder(k: Kit, p: Place, x: number, y: number, z: number, size = 0.8, color = 0x3a3440) {
  let left = k.r() * 500;
  const is = near(p, x, z, 15);
  k.tick((dt) => { if ((left -= dt) > 0) return; left = 420; if (is()) k.puff({ pos: [x + (Math.random() - 0.5) * 0.4, y, z], vel: [0.25, 0.75, 0.1], life: 3200, size, size1: size * 2.6, color, alpha: 0.42, tex: 'smoke', add: false, fadeIn: 0.15 }); });
}
function catapult(k: Kit, x: number, z: number, yaw = 0) {
  const c = 0x7a5a3c, s = Math.sin(yaw), co = Math.cos(yaw);
  const at = (a: number, b: number): [number, number] => [x + a * co + b * s, z - a * s + b * co];
  const b = (a: number, y: number, e: number, w: number, h: number, d: number, color = c, o: { tilt?: number; roll?: number } = {}) => { const [X, Z] = at(a, e); k.box('wood', X, y, Z, w, h, d, { color, yaw, ...o }); };
  for (const e of [-0.5, 0.5]) { b(e, 0.25, 0, 0.16, 0.18, 2); b(e, 0.4, 0.2, 0.14, 1.05, 0.16, 0x6a4a30); b(e, 0.4, 0.5, 0.1, 0.95, 0.1, 0x6a4a30, { tilt: 0.5 }); }
  for (const e of [-0.8, 0.8]) b(0, 0.27, e, 1.1, 0.14, 0.14);
  b(0, 1.35, 0.2, 1.2, 0.14, 0.16, 0x5a4030);
  b(0, 1.0, -0.35, 0.14, 0.14, 1.9, 0x9a7048, { tilt: 0.55 });
  const [bx, bz] = at(0, -1.1);
  k.lathe('wood', bx, 0.52, bz, [[0.14, 0], [0.3, 0.16], [0.26, 0.16]], { color: 0x5a4030 });
  k.ball('stone', bx, 0.6, bz, 0.2, { color: 0x8a8494 });
  for (const e of [-0.62, 0.62]) for (const f of [-0.7, 0.7]) { const [X, Z] = at(e, f); k.lathe('wood', X, 0.04, Z, [[0.28, 0], [0.28, 0.5], [0.2, 0.5]], { color: 0x4a3626, sides: 12, stretch: [0.28, 1] }); }
}
function stakes(k: Kit, x: number, z: number, wide: number) {
  for (let i = 0; i < wide * 2.4; i++) k.lathe('wood', x - wide / 2 + (i / (wide * 2.4)) * wide + 0.15, 0, z, [[0.07, 0], [0.065, 0.75], [0.001, 1]], { color: k.pick([0x7a5c40, 0x6a4c34]), sides: 6 });
  k.box('wood', x, 0.45, z - 0.07, wide, 0.09, 0.06, { color: 0x5a4030 });
}
const heap = (k: Kit, x: number, z: number, n: number, color = 0x7a7488) => { for (let l = 0; l < n; l++) for (let i = 0; i < n - l; i++) for (let j = 0; j < n - l; j++) k.ball('stone', x + (i - (n - l - 1) / 2) * 0.3, l * 0.22, z + (j - (n - l - 1) / 2) * 0.3, 0.16, { color, sides: 8 }); };

/** A fishing boat with things in it, lying at a quay. */
const boat = (k: Kit, x: number, z: number, yaw: number, w = 1.7, sail = false) => k.prop(sail ? 'sh_BoatWSail' : 'sh_Boat', x, z, { w, yaw, y: -0.12 });

// ================================================================== chapter 4

const EARTH = { cave: { tex: 'dirt' as const, color: 0xa8845e, color2: 0x7a5c44, scale: 4 }, caveTop: { color: 0x4a3a30 } };
const MINE = { rock: 0xa8886c, rockTop: 0x463628, crystal: 0xffc060, kinds: EARTH, m: { fog: 0x140d0a, sunPower: 1.05 }, air: [{ kind: 'dust' as const, rate: 1.4 }, { kind: 'motes' as const, color: 0xffc880, rate: 0.35 }] };
PLACES.mine1 = PLACES.mine2 = PLACES.mine4 = MINE;
// the deeper, the colder
PLACES.mine3 = { ...MINE, rock: 0x8a7c90, rockTop: 0x342c40, crystal: 0xb080ff, kinds: { cave: { tex: 'dirt', color: 0x82708a, color2: 0x564a66, scale: 4 }, caveTop: { color: 0x342c40 } }, m: { fog: 0x0e0a16 }, air: [{ kind: 'mist', color: 0x7a6a98, rate: 0.7 }, { kind: 'motes', color: 0xc090ff, rate: 0.6 }] };
PLACES.deep1 = PLACES.deep2 = { rock: 0x76648e, rockTop: 0x261c38, crystal: 0xd070ff, kinds: { cave: { color: 0x6a5a82, color2: 0x4a2c5c }, caveTop: { color: 0x261c38 } }, m: { sun: 0xc8a8ff, sky: 0x8468b8, ground: 0x4a2450, fog: 0x0c0616, bloom: 0.65 }, air: [{ kind: 'motes', color: 0xd080ff, rate: 1.3 }, { kind: 'mist', color: 0x5a3a78, rate: 0.9 }] };

mark('mine1', (k, p) => {
  pitFrame(k, p, 3.9, 9.5, 2.2);
  pitFrame(k, p, 23.5, 12.6, 3.2);
  // the winding gear on the rock between the two workings
  const x = 14, z = -3.6, y = 2.2;
  for (const e of [-1, 1]) for (const f of [-1, 1]) k.box('wood', x + e * 0.75, y - 0.6, z + f * 0.6, 0.2, 3.3, 0.2, { color: 0x8a6440, roll: e * 0.16, tilt: -f * 0.12 });
  for (const h of [0.6, 1.6]) for (const f of [-1, 1]) k.box('wood', x, y + h, z + f * (0.62 - h * 0.08), 1.6 - h * 0.3, 0.12, 0.1, { color: 0x7a5434 });
  k.box('wood', x, y + 2.5, z, 1.3, 0.16, 1.2, { color: 0x9a7048 });
  moving(k, x, y + 2.9, z, (b) => {
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; b(0.42, 0.1, 0.16, Math.sin(a) * 0.85, Math.cos(a) * 0.85, 0, 0x6a6470, { roll: -a }); }
    for (let i = 0; i < 4; i++) b(1.66, 0.07, 0.07, 0, 0, 0, 0x8a8490, { roll: (i / 4) * Math.PI });
    b(0.22, 0.22, 0.4, 0, 0, 0, 0x4a4650);
  }, (n, t) => { n.rotation.z = -t * 0.5; });
  k.box('plain', x + 0.86, y - 0.6, z, 0.03, 3.5, 0.03, { color: 0x2a2424, shadow: false });
  hang(k, p, x, y + 1.9, z - 0.7, 0xffb860, 2, 1.5);
  // timber and tools by the wall
  k.prop('hx_resource_lumber', 9.6, -1.75, { w: 1.1, yaw: 0.1 });
  k.prop('hx_wheelbarrow', 16.3, -13.1, { w: 0.8, yaw: 2.2 });
  k.prop('hx_ladder', 12.2, -2, { h: 1.9, tilt: 0.25, yaw: Math.PI });
});
mark('mine2', (k, p) => {
  pitFrame(k, p, 3, 5.5, 1.1);
  pitFrame(k, p, 11, 9.4, 1.1);
  pitFrame(k, p, 24, 7.5, 1.1);
  pitFrame(k, p, 9.5, 14.7, 3.6);
  k.prop('hx_resource_stone', 14.8, -12.8, { w: 1, yaw: 1 });
  k.prop('hx_ladder', 12.1, -6, { h: 1.9, tilt: 0.25, yaw: Math.PI });
});
mark('mine3', (k, p) => {
  for (const [x, y, w] of [[3.5, 5.4, 2.1], [4.6, 11, 1.8], [23, 9.6, 1.1], [16, 11.5, 1.1]]) pitFrame(k, p, x, y, w, y !== 9.6);
  // something is watching from the rock
  for (const [x, y, h] of [[8.4, 3, 1.5], [9, 11, 1.3], [17.4, 14, 1.4], [13, 6, 1.6], [6, 15.6, 1.2], [20.6, 6, 1.5], [12, 19, 1.2]]) eyes(k, x, h, -y + 0.48, 0xc890ff, k.R(0.16, 0.26));
  for (const [x, y] of [[20.6, 4.2], [2.6, 18.6], [23.6, 15.5]]) crystals(k, x, -y + 0.3, 0.6, 0xb080ff, near(p, x, -y), 1);
  for (const [x, y] of [[13.5, 9.4], [22.7, 17.4], [5.6, 9.2]]) { k.prop('hw_ribcage', x, -y, { w: 0.6, yaw: k.r() * TAU, y: -0.05 }); k.prop('hw_skull', x + 0.45, -y - 0.2, { w: 0.2, yaw: k.r() * TAU }); }
});
mark('mine4', (k, p) => {
  pitFrame(k, p, 10.5, 8.5, 4.3);
  pitFrame(k, p, 5, 8.5, 1.1);
  // daylight at last, from the top of the shaft
  beam(k, 10.5, -0.6, 2.4, 0xffe8c0, 0.4, 7);
  beam(k, 11.4, -2.6, 1.4, 0xffe8c0, 0.22, 7);
  k.lamp(10.5, 2.6, 0, 0xffe0b0, 2.6, 9);
  k.prop('mv_Cart', 7, -14.2, { w: 1.5, yaw: 0.7 });
  k.prop('hx_resource_lumber', 6.6, -10.3, { w: 1, yaw: 1.5 });
});
mark('deep1 deep2', (k, p) => {
  // black roots with a light in them
  walls(p, (x, y) => {
    if (k.r() < 0.42) {
      let a = x + k.R(-0.4, 0.4), h = 2.1;
      for (let i = 0; i < 6; i++) { const b = a + k.R(-0.28, 0.28), w = 0.15 - i * 0.015; k.box('smooth', (a + b) / 2, h - 0.42, -y + 0.42 - i * 0.05, w, 0.46, w, { color: 0x2a1c34, roll: (a - b) * 1.7 }); a = b; h -= 0.38; }
      if (k.r() < 0.6) k.ball('glow', a + 0.03, k.R(0.7, 1.5), -y + 0.26, k.R(0.05, 0.1), { color: 0xe080ff });
    }
    if (k.r() < 0.16) eyes(k, x + 0.2, k.R(1, 1.7), -y + 0.47, 0xff80d0, k.R(0.14, 0.3));
  });
  if (p.map.id === 'deep2') {
    // the ribs of something far larger lie half in the floor
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) {
      const y = 3.2 + i * 1.45;
      let px = 9.5 + e * 6.3, py = -0.2, a = e * 0.2;
      for (let j = 0; j < 9; j++) { const w = 0.34 - j * 0.028; k.box('smooth', px, py, -y, w, 0.46, w, { color: 0xd8ccd8, roll: a }); px -= Math.sin(a) * 0.42 ; py += Math.cos(a) * 0.4; a += e * 0.16; }
    }
    for (const [x, y] of [[4, 8.3], [15, 8.4], [2.6, 5], [16.5, 5]]) k.prop('hw_skull', x, -y, { w: 0.42, yaw: k.r() * TAU });
    k.lamp(9.5, 2.4, -2, 0xe060ff, 2.2, 9, 0.12);
    beam(k, 9.5, -3, 3.4, 0xb060ff, 0.18, 7);
  } else for (const [x, y] of [[4, 12.6], [20.6, 13], [15.6, 17.4], [3.8, 17.6]]) { k.prop('hw_ribcage', x, -y, { w: 0.7, yaw: k.r() * TAU, y: -0.05 }); k.prop(k.pick(['hw_skull', 'rp_Skull2']), x + 0.5, -y - 0.1, { w: 0.25, yaw: k.r() * TAU }); }
});

mark('greyfen', (k, p) => {
  // bog pools with lilies; reeds round them
  for (let y = 1; y < p.H - 1; y++) for (let x = 1; x < p.W - 1; x++) {
    const c = p.cells[y][x];
    if (c.base !== 'bog') continue;
    if (k.r() < 0.75) k.prop(k.pick(['hx_waterlily_A', 'hx_waterlily_B']), x + k.R(-0.3, 0.3), -y + k.R(-0.3, 0.3), { w: k.R(0.3, 0.5), y: 0.03, yaw: k.r() * TAU, shadow: false });
    if (k.r() < 0.6) k.prop(k.pick(['hx_waterplant_A', 'hx_waterplant_B', 'hx_waterplant_C']), x + k.R(-0.5, 0.5), -y + k.R(-0.5, 0.5), { h: k.R(0.25, 0.42), yaw: k.r() * TAU, wind: 0.08, tint: 0xb8a878 });
    if (k.r() < 0.5) { let left = k.r() * 4000; const ok = near(p, x, -y); k.tick((dt) => { if ((left -= dt) > 0) return; left = 3000 + Math.random() * 3000; if (ok()) k.puff({ pos: [x, 0.5, -y], vel: [0.1, 0.12, 0], life: 3400, size: 0.16, size1: 0.3, color: 0x90ffc8, power: 1.2, fadeIn: 0.4 }); }); }
  }
  // lanterns against the mist, and old willows beyond the hedge
  for (const [x, y] of [[10.35, 7.35], [12.65, 3.4], [13.4, 13.4], [4.4, 7.4], [20.4, 11.6]]) { k.box('wood', x, 0, -y, 0.12, 1.9, 0.12, { color: 0x5a4a44 }); k.box('wood', x + 0.2, 1.75, -y, 0.5, 0.08, 0.08, { color: 0x5a4a44 }); hang(k, p, x + 0.38, 1.36, -y, 0xffc070, 1.4, 1.1, 0.1); }
  for (const [x, y, h] of [[-2, 6, 5], [27.4, 8, 5.2], [9, -2, 5.4], [18.6, -1.6, 5], [-1.6, 14, 4.8]]) k.prop(k.pick(['np_Willow_1', 'np_Willow_2']), x, -y, { h, yaw: k.r() * TAU, tint: 0x8a9470, wind: 0.02 });
  // peat stacked to dry
  for (const [x, y] of [[2.4, 12.8], [8.6, 14.6], [22.8, 12.6]]) for (let l = 0; l < 3; l++) for (let i = 0; i < 3 - l; i++) k.box('plain', x + (i - (2 - l) / 2) * 0.34, l * 0.17, -y, 0.3, 0.16, 0.5, { color: k.pick([0x3e2c22, 0x4a3628]) });
});

// ---- Gullsnest
const COVE = { rock: 0x8a98a8, rockTop: 0x34404e, crystal: 0x60e0d0, kinds: { cave: { tex: 'sand' as const, color: 0xb8a888, color2: 0x7c8a8a, scale: 4 }, caveTop: { color: 0x303c48 } }, liquid: { kind: 'water' as const, deep: 0x0c4a68, shallow: 0x3ab0b0 }, m: { sun: 0xcfe4f0, sky: 0x8cc0cc, ground: 0x4a4c50, fog: 0x081820 }, air: [{ kind: 'mist' as const, color: 0x7aa8b0, rate: 0.6 }, { kind: 'dust' as const, rate: 0.6 }] };
PLACES.cove1 = PLACES.cove2 = PLACES.cove3 = COVE;
mark('cove1 cove2 cove3', (k, p) => {
  const id = p.map.id;
  const rope = (y: number, x0: number, x1: number, n: number) => { for (let i = 0; i <= n; i++) pole(k, x0 + ((x1 - x0) * i) / n, -y, 1.9, 0x6a5038, 0.1); for (let i = 0; i < n; i++) lanternLine(k, p, x0 + ((x1 - x0) * i) / n, -y, x0 + ((x1 - x0) * (i + 1)) / n, -y, 1.95, { n: 3, sag: 0.35, light: 1.1 }); };
  if (id === 'cove1') {
    rope(5.45, 2.2, 7.6, 1);
    rope(5.45, 14.4, 19.6, 1);
    k.prop('sh_Sail_ship', 10.6, 0.2 - 3, { h: 4.6, yaw: Math.PI / 2 + 0.12, y: -0.35, tint: 0xc0a890 });
    boat(k, 16.4, -3.4, 0.4, 1.8);
    beam(k, 11, -2.2, 3, 0xbfe8ff, 0.3, 8);
  } else if (id === 'cove2') {
    lanternLine(k, p, 3, -1.9, 8, -1.9, 2.2);
    lanternLine(k, p, 14.6, -1.9, 21.6, -1.9, 2.2);
    for (const [x, y] of [[10.6, 6.3], [16.2, 12.3], [5.2, 13.3], [12, 16.6]]) k.prop(k.pick(['mv_Bags', 'mv_Package_1', 'mv_Package_2']), x, -y, { w: 0.7, yaw: k.r() * TAU });
    for (const [x, y] of [[9.4, 1.7], [18.4, 1.7]]) k.prop('dg_coin_stack_large', x, -y - 0.4, { w: 0.42 });
  } else {
    // the smugglers' ship, black sails and all
    k.prop('sh_Sail_ship', 10.6, -1.2, { h: 5.4, yaw: Math.PI / 2, y: -0.4, tint: 0x5a4c58 });
    rope(5.45, 2.4, 8, 1);
    rope(5.45, 13.4, 19.2, 1);
    for (const x of [4.6, 16.4]) { k.box('wood', x, 0, -10.2, 0.16, 1.7, 0.16, { color: 0x5a4030 }); legionless(k, x, -10.3); }
    beam(k, 10.5, -4, 3.2, 0x9ad0ff, 0.22, 8);
  }
});
/** A pirate's flag. */
function legionless(k: Kit, x: number, z: number) {
  k.box('cloth', x + 0.42, 1, z, 0.8, 0.6, 0.03, { color: 0x1c1822 });
  k.ball('smooth', x + 0.42, 1.24, z - 0.03, 0.1, { color: 0xf0ece4, sides: 7 });
  for (const e of [-0.6, 0.6]) k.box('smooth', x + 0.42, 1.14, z - 0.03, 0.44, 0.05, 0.03, { color: 0xf0ece4, roll: e, shadow: false });
}

// ================================================================== chapter 5

PLACES.brindle_siege = { m: {}, air: [{ kind: 'ash', rate: 1.2 }, { kind: 'embers', rate: 0.7 }] };
mark('brindle_siege', (k, p) => {
  for (const [x, y] of [[15, 1.6], [8.6, 5], [26, 6.4], [2, 9]]) catapult(k, x, -y, k.R(-0.5, 0.5) + Math.PI);
  for (const [x, y] of [[11, 1.7], [18.2, 8], [2.2, 13.6], [18, 15.5]]) { pole(k, x, -y, 2.6, 0x3a2c30, 0.1); k.box('wood', x + 0.4, 2.4, -y, 0.9, 0.07, 0.07, { color: 0x3a2c30 }); legion(k, x + 0.42, -y - 0.02, 1.6, 0.8); }
  stakes(k, 11, -14.7, 3.4);
  stakes(k, 18.2, -14.8, 2);
  stakes(k, 12.4, -20.4, 3);
  stakes(k, 18, -20.4, 3);
  // fires still burning
  for (const [x, y, s] of [[10.4, 1.4, 0.7], [25.4, 4.6, 0.6], [7.2, 16.3, 0.6], [23, 17, 0.7], [18.4, 5.3, 0.5]]) {
    for (let i = 0; i < 4; i++) k.box('wood', x + k.R(-0.4, 0.4), k.R(0, 0.12), -y + k.R(-0.3, 0.3), 0.9, 0.1, 0.12, { color: 0x1c1414, yaw: k.r() * TAU });
    k.fire(x, 0.1, -y, s, 0xff8030, near(p, x, -y));
    k.fire(x + 0.25, 0.1, -y + 0.1, s * 0.8, 0xff6020, near(p, x, -y));
    k.lamp(x, 0.8, -y - 0.2, 0xff7028, 2, 7, 0.16);
    smoulder(k, p, x, 0.8, -y);
  }
  // roofs hit by stones
  for (const [x, y, h] of [[6, 2.6, 2.4], [22, 2.6, 2.4], [23.6, 8.8, 2.4], [5, 11, 2.4]]) { smoulder(k, p, x, h, -y, 0.9); k.fire(x, h - 0.3, -y - 0.6, 0.5, 0xff7028, near(p, x, -y)); k.lamp(x, h + 0.3, -y - 1, 0xff6828, 1.3, 6, 0.18); }
});

const FEY = 0x80ffd8;
PLACES.thornveil = { m: {}, moonlit: true, air: [{ kind: 'fireflies', color: 0xb8ffb0, rate: 1.6 }, { kind: 'mist', color: 0x5a7ab8, rate: 0.7 }] };
mark('thornveil', (k, p) => {
  // brambles as thick as a man, arching out of the wood
  const bramble = (x: number, y: number, dir: number, size: number) => {
    let a = 0.2 * dir, px = x, py = -0.1;
    const z = -y;
    for (let i = 0; i < 13; i++) {
      const w = (0.3 - i * 0.02) * size;
      k.box('smooth', px, py, z + i * 0.03, w, 0.42 * size, w, { color: 0x3c2a34, roll: -a });
      if (i % 2) k.lathe('smooth', px + dir * 0.1, py + 0.2, z - w * 0.6, [[0.07 * size, 0], [0.001, 0.28 * size]], { color: 0x8a5a6a, sides: 4 });
      px += Math.sin(a) * 0.4 * size;
      py += Math.cos(a) * 0.4 * size;
      a += dir * 0.2;
    }
  };
  for (const [x, y, d, s] of [[14.6, 9.4, -1, 1.1], [19.4, 8.3, 1, 1], [9.6, 11.4, 1, 1], [24, 11.4, -1, 1.1], [2, 8.6, 1, 1.1], [31.6, 8.5, -1, 1], [15.5, 3.6, 1, 0.9], [15.6, 17.4, 1, 1], [21.4, 17.3, -1, 0.9]]) bramble(x, y, d, s);
  // mushrooms that shine
  for (let i = 0; i < 44; i++) {
    const x = Math.floor(k.R(1, p.W - 1)), y = Math.floor(k.R(1, p.H - 1));
    const c = p.cells[y][x];
    if (c.solid || c.obj || c.base === 'path') continue;
    if (![[1, 0], [-1, 0], [0, -1]].some(([a, b]) => p.cells[y + b]?.[x + a]?.solid)) continue;
    const col = k.pick([0x80ffd8, 0x90c8ff, 0xc8a0ff]);
    for (let j = 0; j < 4; j++) k.prop('mg_Mushroom_Common', x + k.R(-0.4, 0.4), -y + k.R(-0.35, 0.35), { h: k.R(0.18, 0.4), yaw: k.r() * TAU, tint: col, glow: dim(col, 0.55), shadow: false });
    k.halo(x, 0.3, -y, col, 1.6, 0.3, near(p, x, -y));
    if (i % 3 === 0) k.lamp(x, 0.6, -y, col, 0.9, 4);
  }
  for (const [x, y, w] of [[18, 13, 1.7], [7.5, 6.5, 1.8], [27, 6, 1.8], [10, 15, 1.6], [28.5, 13.4, 1.7]]) beam(k, x, -y, w, 0x9ab8ff, 0.24, 7);
  k.lamp(18, 1, -13.6, FEY, 1.3, 5);
});

PLACES.lanternrest = { m: {}, air: [{ kind: 'fireflies', color: 0xffd080, rate: 1.4 }, { kind: 'sparkle', color: 0xffc070, rate: 0.4 }] };
mark('lanternrest', (k, p) => {
  const line = (x0: number, y0: number, x1: number, y1: number, h = 2.7) => lanternLine(k, p, x0, -y0, x1, -y1, h);
  // poles along the street, strung from side to side
  for (const [x, y] of [[4.6, 7.4], [9.4, 5.4], [14.4, 7.4], [19.4, 5.4], [4.6, 10.4], [9.4, 8.4], [16.4, 10.4], [21.5, 6.8], [9.4, 14.4], [14.5, 14.4], [19, 15.6]]) pole(k, x, -y, 2.7, 0x6a4a34, 0.13);
  line(4.6, 7.4, 9.4, 5.4); line(9.4, 5.4, 14.4, 7.4); line(14.4, 7.4, 19.4, 5.4); line(4.6, 10.4, 9.4, 8.4); line(9.4, 8.4, 14.4, 7.4); line(14.4, 7.4, 16.4, 10.4); line(9.4, 14.4, 14.5, 14.4); line(14.5, 14.4, 19, 15.6); line(19.4, 5.4, 21.5, 6.8);
  // under the eaves
  for (const [x, y, w] of [[4, 4, 5], [14, 4, 7], [21.5, 4, 4], [4, 13, 5], [21, 13, 5]]) for (let i = 0; i < w; i++) paper(k, p, x - w / 2 + 0.5 + i, 1.62, -y - 0.72, PAPER[(i + x) % 5 | 0], 0.12, i % 2 === 0);
  // the lantern tree by the well: a hundred small lights
  const tx = 17.6, tz = -9.7;
  let turn = 0;
  k.lathe('stone', tx, 0, tz, [[0.7, 0], [0.7, 0.2], [0.55, 0.2]], { color: 0xb8a898, sides: 12 });
  k.lathe('wood', tx, 0.2, tz, [[0.16, 0], [0.09, 3.3]], { color: 0x6a4a34, sides: 8 });
  for (let l = 0; l < 5; l++) {
    const r = 1.15 - l * 0.2, y = 1.35 + l * 0.46;
    for (let i = 0; i < 6 - Math.floor(l / 2); i++) { const a = (i / (6 - Math.floor(l / 2))) * TAU + (turn += 0.37); const x = tx + Math.sin(a) * r, z = tz + Math.cos(a) * r; k.box('wood', (tx + x) / 2, y + 0.18, (tz + z) / 2, r, 0.05, 0.05, { color: 0x6a4a34, yaw: a - Math.PI / 2, shadow: false }); paper(k, p, x, y - 0.06, z, PAPER[(i + l) % 5], 0.14, i % 2 === 0); }
  }
  k.lamp(tx, 2.2, tz - 0.7, 0xffb868, 2.6, 9, 0.02);
  // wishes let go into the night
  let left = 0;
  k.tick((dt) => { if ((left -= dt) > 0) return; left = 1500; k.puff({ pos: [6 + Math.random() * 14, 0.5, -10 - Math.random() * 6], vel: [0.12, 0.55, 0.08], life: 8000, size: 0.22, size1: 0.2, color: 0xffa850, power: 1.7, fadeIn: 0.2 }); });
});

// ---- the Siegeworks
const IRON: WallStyle = { mat: 'brick', color: 0x7a7088, top: 0x282230, trim: 0x524a5c, trimMat: 'stone', high: 2.5, uv: 0.4, crenel: true };
PLACES.siege1 = { wall: IRON, crystal: 0xff7040, m: { sun: 0xa8b0f0, sunPower: 1.25, sky: 0x7880b8, ground: 0x5a3c40, fog: 0x0e0c18 }, air: [{ kind: 'ash', rate: 0.9 }, { kind: 'embers', rate: 0.4 }] };
PLACES.siege2 = { wall: { ...IRON, crenel: false }, m: { sun: 0xffd8b0, ground: 0x6a4a44, fog: 0x120c12 }, air: [{ kind: 'dust', rate: 1 }] };
PLACES.siege3 = { wall: { ...IRON, crenel: false, color: 0x7c6468, top: 0x2a1c20, trim: 0x5a4446 }, m: { sun: 0xffc0a0, sunPower: 1.2, sky: 0xa87c90, ground: 0x7a3020, fog: 0x160a0c, bloom: 0.55 }, air: [{ kind: 'embers', rate: 1.6 }, { kind: 'ash', rate: 0.6 }] };
PLACES.siege4 = { wall: { ...IRON, color: 0x6a6290, trim: 0x8a80b8, window: 0x90a8ff }, m: { sun: 0xb0b8ff, sunPower: 1.3, sky: 0x8088d0, ground: 0x4a3460, fog: 0x0c0a1c }, air: [{ kind: 'motes', color: 0xc0a0ff, rate: 0.8 }] };
PLACES.siege5 = { wall: { ...IRON, crenel: false, color: 0x7c7ca0, trim: 0x9a98c4 }, shiny: 0x606078, kinds: { stoneDark: { tex: 'ice', color: 0x9088c0, color2: 0x6a74b8, hard: false, scale: 6 } }, m: { sun: 0xd8d8ff, sky: 0xa0a0e0, ground: 0x4a4068, fog: 0x0e0c1c, bloom: 0.55 }, air: [{ kind: 'sparkle', rate: 1.2 }] };

mark('siege1', (k, p) => {
  catapult(k, 17.4, -4.6, 0.3);
  catapult(k, 15.8, -10.4, -0.25);
  heap(k, 19.3, -4.9, 3);
  heap(k, 13.6, -11, 3);
  k.prop('hx_weaponrack', 7.2, -1.9, { w: 1.1, yaw: Math.PI, centre: true });
  for (const x of [5, 8.6, 15.4, 18.8]) legion(k, x, -1.56, 1.5, 0.6);
  // a siege tower against the north wall
  const x = 4.6, z = -7.6;
  for (let l = 0; l < 3; l++) { const w = 1.5 - l * 0.12; k.box('wood', x, 0.3 + l * 1.05, z, w, 1, w, { color: [0x6a4a34, 0x7a5a3c, 0x6a4a34][l], uv: 0.8 }); k.box('wood', x, 1.27 + l * 1.05, z, w + 0.12, 0.1, w + 0.12, { color: 0x4a3428 }); k.box('plain', x, 0.62 + l * 1.05, z - w / 2 - 0.01, 0.36, 0.42, 0.03, { color: 0x140c10 }); }
  for (const a of [-0.6, 0, 0.6]) for (const b of [-0.6, 0.6]) k.box('wood', x + a, 3.45, z + b, 0.24, 0.3, 0.12, { color: 0x6a4a34 });
  for (const a of [-0.8, 0.8]) for (const b of [-0.5, 0.5]) k.lathe('wood', x + a, 0, z + b, [[0.3, 0], [0.3, 0.6], [0.2, 0.6]], { color: 0x3a2a20, sides: 12, stretch: [0.25, 1] });
  legion(k, x, z - 0.8, 1.2, 1.5);
});
mark('siege2', (k, p) => {
  for (const x of [5, 13.6, 22.4]) legion(k, x, -1.56, 1.4, 0.7);
  for (const [x, y] of [[4.4, 6.2], [22.6, 6.2]]) k.prop('hx_weaponrack', x, -y - 0.2, { w: 1, yaw: 0, centre: true });
  for (const x of [10, 17]) { k.box('wood', x, 0, -8.6, 0.5, 0.8, 0.5, { color: 0x5a4434 }); k.prop('dg_candle_triple', x, -8.6, { h: 0.4, y: 0.8, shadow: false }); k.lamp(x, 1.6, -8.8, 0xffb060, 1.3, 6, 0.08); }
  // iron cages for the prisoners
  for (let i = 0; i < 9; i++) k.box('metal', 2 + i * 0.36, 0, -10.62, 0.05, 1.5, 0.05, { color: 0x5a5666 });
  k.box('metal', 3.44, 1.5, -10.62, 3.1, 0.07, 0.08, { color: 0x5a5666 });
});
mark('siege3', (k, p) => {
  // crucibles on chains above the channels, pouring
  for (const [x, y] of [[10.5, 3.4], [18.5, 5.4], [10.5, 8.6]]) {
    const z = -y;
    k.lathe('metal', x, 1.7, z, [[0.12, 0], [0.42, 0.14], [0.52, 0.62], [0.58, 0.7], [0.46, 0.66]], { color: 0x4a4450, sides: 14 });
    k.lathe('glow', x, 2.3, z, [[0.45, 0], [0.001, 0.02]], { color: 0xffa040, sides: 14, shadow: false });
    for (const e of [-0.5, 0.5]) for (let i = 0; i < 9; i++) k.box('metal', x + e * (1 - i * 0.09), 2.3 + i * 0.2, z, i % 2 ? 0.1 : 0.04, 0.2, i % 2 ? 0.04 : 0.1, { color: 0x3a3642, shadow: false });
    k.box('glow', x + 0.42, 0, z, 0.1, 2.1, 0.1, { color: 0xff9030, shadow: false });
    k.halo(x + 0.42, 0.2, z, 0xff8030, 1.8, 0.6, near(p, x, z));
    k.lamp(x, 1.5, z - 0.5, 0xff7830, 2.2, 8, 0.1);
    let left = 0; const ok = near(p, x, z);
    k.tick((dt) => { if ((left -= dt) > 0) return; left = 130; if (ok()) k.puff({ pos: [x + 0.42, 0.1, z], vel: [(Math.random() - 0.5) * 1.6, 1.4 + Math.random(), (Math.random() - 0.5) * 1.6], life: 520, size: 0.1, size1: 0.02, color: 0xffb050, power: 2 }); });
  }
  for (const [x, y] of [[6.4, 1.9], [15, 1.9]]) legion(k, x, -y + 0.34, 1.4, 0.7);
  for (const [x, y] of [[7.6, 8.7], [20.4, 8.8]]) { k.prop('hx_weaponrack', x, -y, { w: 1, yaw: k.r(), centre: true }); }
});
mark('siege4', (k, p) => {
  // the great round window behind her chair
  const x = 9.5, z = -1.56;
  for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; k.box('stone', x + Math.sin(a) * 1.02, 1.42 + Math.cos(a) * 1.02 - 0.09, z, 0.38, 0.18, 0.16, { color: 0x9a90c8, roll: -a }); }
  for (let i = 0; i < 8; i++) { const a0 = (i / 8) * TAU, a1 = ((i + 1) / 8) * TAU; k.face('glow', [[x, 1.42, z - 0.03], [x + Math.sin(a0) * 0.94, 1.42 + Math.cos(a0) * 0.94, z - 0.03], [x + Math.sin(a1) * 0.94, 1.42 + Math.cos(a1) * 0.94, z - 0.03]], [[0, 0], [1, 0], [1, 1]], [0x7888e8, 0x9c70d8, 0x6aa0f0, 0xb888e8][i % 4], true); k.box('metal', x + Math.sin(a0) * 0.47, 1.42 + Math.cos(a0) * 0.47 - 0.47, z - 0.05, 0.04, 0.94, 0.03, { color: 0x3a3450, roll: -a0 }); }
  beam(k, x, -4, 3, 0x90a0ff, 0.32, 6);
  k.lamp(x, 1.6, -2.6, 0x90a0ff, 2.2, 9);
  for (const e of [5, 14.4, 16.4]) legion(k, e, -1.56, 1.7, 0.5);
  // a war table with the map she plans on
  k.box('wood', 16.6, 0, -8.4, 1.7, 0.62, 1.1, { color: 0x5a3c30 });
  k.box('cloth', 16.6, 0.62, -8.4, 1.5, 0.02, 0.95, { color: 0xd8c49a });
  for (let i = 0; i < 7; i++) k.lathe('smooth', 16.6 + k.R(-0.6, 0.6), 0.64, -8.4 + k.R(-0.35, 0.35), [[0.05, 0], [0.03, 0.12], [0.05, 0.16], [0.001, 0.2]], { color: i < 4 ? 0x6a2c70 : 0xe0c070, sides: 7 });
});
mark('siege5', (k, p) => {
  // coloured glass from floor to ceiling, and its colours on the floor
  const hues = [0xff6a70, 0xffc050, 0x60d890, 0x60a8ff, 0xc070ff];
  let n = 0;
  walls(p, (x, y) => {
    if (y > 3 || x % 2) return;
    const z = -y + 0.44;
    const c = hues[n++ % 5];
    k.box('stone', x, 0.2, z, 0.98, 2.1, 0.1, { color: 0x9a98c4 });
    for (let r = 0; r < 5; r++) for (const e of [-1, 1]) k.box('glow', x + e * 0.2, 0.32 + r * 0.38, z - 0.055, 0.35, 0.34, 0.02, { color: dim(r % 2 === (e > 0 ? 0 : 1) ? c : hues[(n + r) % 5], k.R(0.7, 1)), shadow: false });
    beam(k, x, z - 1.3, 0.7, c, 0.16, 4);
    k.halo(x, 0.05, z - 1.4, c, 1.6, 0.35, near(p, x, z));
  });
});

// ---- light in the long night
PLACES.moon1 = PLACES.moon2 = { rock: 0xa4b0d0, rockTop: 0x3c4668, crystal: 0xa8d0ff, kinds: { cave: { color: 0x98a4c4, color2: 0xc0ccec }, caveTop: { color: 0x39425f } }, liquid: { kind: 'water', deep: 0x3a68b0, shallow: 0xb8e4ff, foam: 0xffffff }, m: { sun: 0xd8e4ff, sunPower: 1.2, sky: 0x98b0e8, ground: 0x505a80, ambient: 0.72, fog: 0x0c1226, bloom: 0.65 }, air: [{ kind: 'motes', color: 0xd0e4ff, rate: 1.4 }, { kind: 'mist', color: 0x8098c8, rate: 0.7 }] };
mark('moon1 moon2', (k, p) => {
  const big = p.map.id === 'moon2';
  const flower = (x: number, y: number) => { k.prop(k.pick(['mg_Flower_3_Group', 'mg_Flower_4_Group']), x, -y, { h: k.R(0.35, 0.55), yaw: k.r() * TAU, tint: 0xd8e8ff, glow: 0x5a78b0, shadow: false, wind: 0.05 }); };
  if (big) {
    beam(k, 9.4, -3.2, 3.6, 0xc8dcff, 0.42, 9);
    // the well's ring, cut into the floor
    const cx = 9.5, cz = -6.4;
    for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; k.box('glow', cx + Math.sin(a) * 3.6, 0.012, cz + Math.cos(a) * 2.9, 0.34, 0.012, 0.07, { color: 0x90b4f0, yaw: a, shadow: false }); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; const x = cx + Math.sin(a) * 4.5, z = cz + Math.cos(a) * 3.5; k.lathe('glow', x, 0.012, z, [[0.24, 0], [0.24, 0.012], [0.16, 0.012]], { color: 0xb8d0ff, sides: 14, stretch: [1, 1], shadow: false }); }
    for (const [x, y] of [[3.4, 3.6], [15.6, 3.6], [2.6, 8], [16.4, 8], [5, 10.4], [14, 10.4], [7.4, 2.4], [11.6, 2.4]]) for (let i = 0; i < 3; i++) flower(x + k.R(-0.4, 0.4), y + k.R(-0.3, 0.3));
  } else {
    for (const [x, y, w] of [[5.6, 4.6, 1.9], [16, 4.6, 1.9], [17.6, 9.6, 1.6], [6.6, 11.6, 1.6]]) beam(k, x, -y, w, 0xc0d8ff, 0.3, 8);
    for (let i = 0; i < 40; i++) { const x = k.R(3, 21), y = k.R(3, 15); const c = p.cells[Math.round(y)]?.[Math.round(x)]; if (c && !c.solid && !c.obj && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => p.cells[Math.round(y) + b]?.[Math.round(x) + a]?.base === 'water')) flower(x, y); }
    for (const [x, y] of [[5.3, 4.3], [16.4, 4.8], [17.4, 9.4]]) k.prop('hx_waterlily_A', x, -y, { w: 0.6, y: -0.12, tint: 0xe8f0ff, glow: 0x304a78, shadow: false });
  }
});
const DROWNED: WallStyle = { mat: 'brick', color: 0x8aa4a8, top: 0x2a3c44, trim: 0xb8b0a0, trimMat: 'stone', high: 2.6, uv: 0.4, window: 0x7098e0 };
PLACES.lighthouse1 = { wall: DROWNED, crystal: 0x70e0ff, liquid: { kind: 'water', deep: 0x0a4058, shallow: 0x3a98a8 }, kinds: { stone: { color: 0xa0b0ac, color2: 0x6a8a80 } }, m: { sun: 0xa8d0e8, sunPower: 1.15, sky: 0x80a8c0, ground: 0x3a4c58, fog: 0x08141c }, air: [{ kind: 'mist', color: 0x7098a8, rate: 0.9 }, { kind: 'dust' }] };
PLACES.lighthouse2 = { ...PLACES.lighthouse1, wall: { ...DROWNED, color: 0x9aa8b4, window: undefined }, m: { ...PLACES.lighthouse1.m, sun: 0xc0d4ff } };
mark('lighthouse1', (k, p) => {
  // weed on the walls to the height the sea once stood at
  walls(p, (x, y) => { for (let i = 0; i < 2; i++) if (k.r() < 0.7) k.prop(k.pick(['hx_waterplant_A', 'hx_waterplant_C', 'mg_Fern_1']), x + k.R(-0.4, 0.4), -y + 0.36, { h: k.R(0.3, 0.6), y: k.R(0, 0.5), tint: 0x6a9880, wind: 0.02, shadow: false }); });
  boat(k, 11, -5.2, 0.9, 1.7);
  k.prop('np_WoodLog_Moss', 5.6, -7.4, { w: 0.9, yaw: 0.6, centre: true });
  for (const [x, y] of [[13, 7.5], [6.6, 4], [16.4, 7.4]]) k.prop(k.pick(['mv_Barrel', 'mv_Bag']), x, -y, { h: 0.6, yaw: k.r() * TAU, tilt: 1.3, y: 0.2, tint: 0x90b0a8 });
  beam(k, 10.6, -4.6, 2.6, 0x90d0f0, 0.28, 8);
});
mark('lighthouse2', (k, p) => {
  // the lamp's great lens, dark until the keeper is gone
  const lit = p.has('lighthouse_lit');
  const x = 10, z = -1.7;
  k.lathe('metal', x, 0, z, [[0.75, 0], [0.75, 0.2], [0.5, 0.3]], { color: 0x6a6048, sides: 16 });
  for (let i = 0; i < 5; i++) k.lathe(lit ? 'glow' : 'glass', x, 0.3 + i * 0.4, z, [[0.5 + Math.sin((i / 4) * Math.PI) * 0.25, 0], [0.62 + Math.sin((i / 4) * Math.PI) * 0.25, 0.18], [0.5 + Math.sin((i / 4) * Math.PI) * 0.25, 0.36]], { color: lit ? 0xfff0b8 : 0xb0d8e8, sides: 16 });
  k.lathe('metal', x, 2.3, z, [[0.7, 0], [0.4, 0.2], [0.001, 0.5]], { color: 0x7a6a50, sides: 16 });
  if (lit) { k.lamp(x, 1.6, z - 0.8, 0xffe8a0, 3, 12); k.halo(x, 1.3, z, 0xffe8a0, 5, 0.6); }
  // the night sky through broken panes
  walls(p, (wx, y) => { if (y > 3 || wx === 10) return; k.box('glow', wx, 0.7, -y + 0.44, 0.84, 1.4, 0.02, { color: 0x2c3c78, shadow: false }); k.box('metal', wx, 0.7, -y + 0.42, 0.05, 1.4, 0.03, { color: 0x4a4a50 }); k.box('metal', wx, 1.36, -y + 0.42, 0.9, 0.05, 0.03, { color: 0x4a4a50 }); for (let i = 0; i < 4; i++) k.box('glow', wx + k.R(-0.36, 0.36), k.R(0.8, 2), -y + 0.425, 0.035, 0.035, 0.01, { color: 0xf0f4ff, shadow: false }); });
});

// ================================================================== chapter 6

const FROST_AIR = [{ kind: 'snow' as const, rate: 1.4 }, { kind: 'sparkle' as const, color: 0xc0e0ff, rate: 0.4 }];
PLACES.frostmarch = PLACES.hearthwick = { m: {}, air: FROST_AIR };
const aurora = (k: Kit, p: Place, z: number) => {
  for (let x = 4; x < p.W; x += 13) { veil(k, x, 1.5, z, 17, 3.4, [0x50ffb0, 0x6a60ff], 0.55, 0.8); veil(k, x + 6, 2, z + 1.2, 15, 3.4, [0x40e8d8, 0xb060ff], 0.4, 0.6); }
  // and what it does to the snow
  for (let x = 6; x < p.W; x += 12) { const l = k.lamp(x, 3.4, -3, 0x60ffc0, 1.4, 9); const ph = x; const a = hex(0x50ffb0), b = hex(0x8a70ff); k.tick((_, now) => { const t = 0.5 + 0.5 * Math.sin(now / 2600 + ph); B.Color3.LerpToRef(a, b, t, l.color); }); }
};
mark('frostmarch', (k, p) => {
  aurora(k, p, -0.7);
  // standing stones with runes, older than the road
  for (const [x, y] of [[21.4, 8.6], [15, 8.6], [21.4, 11.6], [15, 11.6]]) { k.box('stone', x, -0.1, -y, 0.62, 1.7, 0.34, { color: 0x9ab0cc, roll: k.R(-0.08, 0.08), yaw: k.R(-0.3, 0.3) }); k.ball('smooth', x, 1.46, -y, 0.34, { color: 0xf0f6ff, tall: 0.4 }); for (let i = 0; i < 3; i++) k.box('glow', x + k.R(-0.06, 0.06), 0.4 + i * 0.32, -y - 0.19, k.R(0.1, 0.24), 0.05, 0.02, { color: 0x80e0ff, roll: k.R(-0.7, 0.7), shadow: false }); k.halo(x, 0.8, -y - 0.2, 0x70d0ff, 1.5, 0.3, near(p, x, -y)); k.lamp(x, 0.9, -y - 0.5, 0x70d0ff, 0.8, 4); }
  // a mammoth of ice on the lake shore: ribs and tusks
  for (let i = 0; i < 5; i++) for (const e of [-1, 1]) { let a = e * 0.1, px = 24 + e * 0.8, py = -0.2; for (let j = 0; j < 6; j++) { const w = 0.2 - j * 0.02; k.box('smooth', px, py, -5 - i * 0.62, w, 0.36, w, { color: 0xe4ecf8, roll: a }); px -= Math.sin(a) * 0.33; py += Math.cos(a) * 0.32; a += e * 0.24; } }
  k.lamp(29.4, 1, -6.4, 0x70c8ff, 1.5, 7);
  k.prop('np_WoodLog_Snow', 6.8, -11.6, { w: 1.3, yaw: 1.7, centre: true });
  for (let i = 0; i < 26; i++) { const x = k.R(1, p.W - 1), y = k.R(1, p.H - 1), c = p.cells[Math.round(y)]?.[Math.round(x)]; if (c && !c.solid && !c.obj && c.base !== 'path' && c.base !== 'ice') k.prop(k.pick(['np_Bush_Snow_1', 'np_Bush_Snow_2']), x, -y, { h: k.R(0.25, 0.4), yaw: k.r() * TAU, shadow: false }); }
});
mark('hearthwick', (k, p) => {
  aurora(k, p, -0.7);
  // the fire that never goes out: a ring of carved seats round it
  const fx = 15, fz = -8;
  k.fire(fx, 0.5, fz, 1, 0xff8a30, near(p, fx, fz));
  k.lamp(fx, 1.9, fz - 0.3, 0xffa050, 3, 11, 0.1);
  for (const a of [0.9, 2.2, 4.1, 5.4]) k.prop('np_WoodLog_Snow', fx + Math.sin(a) * 1.7, fz + Math.cos(a) * 1.3, { w: 0.9, yaw: a + Math.PI / 2, centre: true });
  for (const [x, y] of [[12.6, 7.4], [18.4, 7.4], [12.6, 10.4], [18.6, 11]]) { // carved posts with a beast's head
    k.box('wood', x, 0, -y, 0.24, 2, 0.24, { color: 0x7a4c30 });
    for (const h of [0.4, 0.9, 1.4]) k.box('wood', x, h, -y, 0.32, 0.12, 0.32, { color: 0xb04a34 });
    k.box('wood', x, 1.95, -y - 0.12, 0.26, 0.3, 0.5, { color: 0x8a5838 });
    for (const e of [-1, 1]) k.lathe('smooth', x + e * 0.13, 2.2, -y + 0.05, [[0.05, 0], [0.001, 0.34]], { color: 0xf0e4c8, sides: 5 });
    hang(k, p, x, 1.0, -y - 0.34, 0xffb060, 1, 0.9, 0);
  }
  lanternLine(k, p, 12.6, -7.4, 18.4, -7.4, 2.5, { sag: 0.5 });
  // sleds, wood for the winter, skins stretched to dry
  const sled = (x: number, y: number, yaw: number) => { const c = Math.cos(yaw), s = Math.sin(yaw); for (const e of [-0.28, 0.28]) k.box('wood', x + e * c, 0.03, -y - e * s, 0.07, 0.08, 1.4, { color: 0x6a4428, yaw }); k.box('wood', x, 0.16, -y, 0.66, 0.06, 1.1, { color: 0xb07c4c, yaw }); k.box('cloth', x, 0.22, -y, 0.56, 0.22, 0.6, { color: 0xa84a3c, yaw }); };
  sled(9.6, 8, 0.5); sled(24.6, 9, -0.7);
  for (const [x, y] of [[9.4, 3.6], [19.3, 3.8], [8.4, 12.8]]) for (let l = 0; l < 4; l++) for (let i = 0; i < 4 - l; i++) k.lathe('wood', x - 0.45 + i * 0.3 + l * 0.15, 0.02 + l * 0.24, -y, [[0.13, 0], [0.13, 0.02]], { color: 0xc89a68 }), k.box('wood', x - 0.45 + i * 0.3 + l * 0.15, 0.02 + l * 0.24, -y, 0.24, 0.24, 0.8, { color: k.pick([0x8a5c3a, 0x7a4e30]) });
  for (const [x, y] of [[24.8, 6.8], [8.2, 15.6 - 1.4]]) { for (const e of [-0.55, 0.55]) k.box('wood', x + e, 0, -y, 0.09, 1.5, 0.09, { color: 0x7a5434 }); k.box('wood', x, 1.45, -y, 1.25, 0.08, 0.08, { color: 0x7a5434 }); k.box('cloth', x, 0.4, -y, 0.86, 0.96, 0.03, { color: 0xc8a078 }); }
  // smoke from every chimney is already there; the thane's hall gets antlers
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) k.box('smooth', 14 + e * (0.2 + i * 0.22), 2.0 + i * 0.13, -5.0, 0.26, 0.07, 0.07, { color: 0xf0e4c8, roll: e * 0.6 });
});

const RIME = { shiny: 0x8098b0, kinds: { ice: { tex: 'ice' as const, color: 0x9cc8ec, color2: 0x74a8dc, scale: 5, z: 7 } } };
PLACES.rime1 = PLACES.rime2 = PLACES.rime3 = { ...RIME, rock: 0xa4cdf0, rockTop: 0x4a7cb4, crystal: 0x90e8ff, m: { sunPower: 1.15, ambient: 0.68, fog: 0x0e2240 } };
PLACES.frost_chapel = { ...RIME, kinds: { ice: { tex: 'slabs', color: 0xa8bcd4, color2: 0xd8ecff, hard: true, scale: 4 } }, m: { sun: 0xd8e8ff, sunPower: 1.15, ambient: 0.66, fog: 0x101e38 } };
/** A block of clear ice with something in it. */
const frozen = (k: Kit, p: Place, x: number, z: number, model: string, h: number, w: number, yaw = Math.PI) => {
  k.prop(model, x, z, { h, yaw, y: 0.1, tint: 0x8ab8e8, boost: 1.4, glow: 0x18344e });
  k.box('glass', x, 0, z, w, h + 0.75, w * 0.8, { color: 0xa8e0ff, yaw: 0.12 });
  k.box('glass', x + w * 0.3, 0, z - 0.2, w * 0.6, h * 0.7, w * 0.6, { color: 0xc8f0ff, yaw: 0.7, roll: 0.08 });
  for (let i = 0; i < 6; i++) k.prop('rp_Crystal3', x + k.R(-0.6, 0.6) * w, z - k.R(0.3, 0.5) * w, { h: k.R(0.3, 0.8), tint: 0xb8e8ff, boost: 1.2, glow: 0x18405a, yaw: k.r() * TAU, tilt: k.R(-0.4, 0.4), centre: true });
  k.lamp(x, h * 0.6, z - 1, 0x80d8ff, 1.5, 6);
  k.halo(x, h * 0.6, z - 0.4, 0x80d0ff, w * 2, 0.3, near(p, x, z));
};
mark('rime1 rime2 rime3 frost_chapel', (k, p) => {
  const id = p.map.id;
  icicles(k, p, id === 'frost_chapel' ? 1.8 : 1.5);
  // columns of blue ice in the corners of the rock
  walls(p, (x, y) => { if (id === 'frost_chapel' || k.r() > 0.18) return; const h = k.R(1.6, 2.6); k.lathe('smooth', x, 0, -y + 0.5, [[0.45, 0], [0.24, 0.3], [0.16, h * 0.5], [0.26, h * 0.85], [0.4, h]], { color: 0xb0def8, sides: 7, smooth: false }); });
  if (id === 'rime1') { frozen(k, p, 6.4, -1.75, 'an_Stag', 1.8, 1.6, Math.PI - 0.8); frozen(k, p, 18.4, -1.75, 'an_Wolf', 1.3, 1.6, Math.PI + 0.8); }
  if (id === 'rime2') { frozen(k, p, 6.4, -1.75, 'an_Bull', 1.4, 1.7, Math.PI - 0.8); frozen(k, p, 14.6, -1.75, 'an_Horse', 1.8, 1.7, Math.PI + 0.7); frozen(k, p, 22.6, -1.75, 'an_Wolf', 1.3, 1.6, Math.PI - 0.8); }
  if (id === 'rime3') { frozen(k, p, 4.8, -1.2, 'mo_Dragon_Evolved', 2.2, 2.6); frozen(k, p, 15.4, -1.75, 'an_Bull', 1.5, 1.8, Math.PI + 0.8); beam(k, 10, -2.6, 2.8, 0x90e0ff, 0.34, 8); k.lamp(10, 1.8, -3.4, 0x80e0ff, 2, 8); }
  if (id === 'frost_chapel') {
    // a rose window, and pews under the snow (the crates in the old plan stand for them)
    const x = 9, z = -1.56;
    for (let i = 0; i < 12; i++) { const a0 = (i / 12) * TAU, a1 = ((i + 1) / 12) * TAU; k.face('glow', [[x, 1.55, z], [x + Math.sin(a0) * 0.8, 1.55 + Math.cos(a0) * 0.8, z], [x + Math.sin(a1) * 0.8, 1.55 + Math.cos(a1) * 0.8, z]], [[0, 0], [1, 0], [1, 1]], [0x80c8ff, 0xf0f8ff, 0xa0a0ff][i % 3], true); k.box('stone', x + Math.sin(a0) * 0.86, 1.48 + Math.cos(a0) * 0.86, z - 0.03, 0.46, 0.14, 0.12, { color: 0xd8f0ff, roll: -a0 }); }
    beam(k, x, -4.4, 2.4, 0xa8d8ff, 0.36, 7);
    for (const [bx, y] of [[4.4, 3.4], [13.6, 3.4], [4.6, 7.6], [13.4, 7.6]]) k.ball('smooth', bx, -0.14, -y, k.R(0.5, 0.7), { color: 0xf0f6ff, tall: 0.5, sides: 12 });
  }
});

PLACES.tidewell = PLACES.saltmere = { m: {}, air: [{ kind: 'fireflies', color: 0x90ffe8, rate: 0.6 }, { kind: 'mist', color: 0x6a90b8, rate: 0.5 }] };
mark('tidewell', (k, p) => {
  // boats at the quay, sails furled
  boat(k, 9.6, -16.2, 0.2, 2);
  boat(k, 17, -15.9, -0.6, 1.8, true);
  k.prop('sh_Viking_boat', 4.6, -16.4, { w: 3.4, yaw: Math.PI / 2 + 0.1, y: -0.2 });
  k.prop('sh_Sail_ship', 23.4, -17.2, { h: 4, yaw: Math.PI / 2 - 0.3, y: -0.3 });
  for (const [x, y] of [[11.55, 14.6], [14.45, 14.6], [11.55, 16.4], [14.45, 16.4]]) { pole(k, x, -y, 1.6, 0x7a5a40, 0.12); }
  lanternLine(k, p, 11.55, -14.6, 14.45, -14.6, 1.75, { n: 4, sag: 0.25 });
  // nets on racks, floats, pots
  for (const [x, y] of [[8, 14.4 - 1.2], [20.6, 13.4], [24.4, 12.4]]) {
    for (const e of [-0.9, 0.9]) k.box('wood', x + e, 0, -y, 0.09, 1.35, 0.09, { color: 0x8a6a4a });
    k.box('wood', x, 1.3, -y, 2, 0.07, 0.07, { color: 0x8a6a4a });
    for (let i = 0; i < 9; i++) k.box('plain', x - 0.8 + i * 0.2, 0.3, -y, 0.018, 1, 0.018, { color: 0xc8c0a0, roll: 0.12, shadow: false });
    for (let i = 0; i < 5; i++) k.box('plain', x, 0.36 + i * 0.2, -y, 1.7, 0.018, 0.018, { color: 0xc8c0a0, shadow: false });
    for (let i = 0; i < 4; i++) k.ball('smooth', x - 0.6 + i * 0.4, 0.2, -y - 0.03, 0.08, { color: k.pick([0xe86a4a, 0xf0c050]), sides: 7 });
  }
  for (const [x, y] of [[10.4, 14.3 - 1], [12.6, 13.3], [23.6, 13.6]]) k.prop(k.pick(['hx_barrel', 'mv_Bags']), x, -y, { h: 0.6, yaw: k.r() * TAU });
  // the archivists' tide clock on the green
  k.lathe('stone', 14.6, 0, -8, [[0.5, 0], [0.5, 0.16], [0.2, 0.2], [0.17, 0.9], [0.5, 1]], { color: 0xc8c0b0, sides: 12 });
  k.lathe('glow', 14.6, 1, -8, [[0.4, 0], [0.001, 0.03]], { color: 0x60e0e0, sides: 16, shadow: false });
  k.lamp(14.6, 1.6, -8, 0x60e0e0, 1.2, 6);
  k.halo(14.6, 1.1, -8, 0x60e0e0, 1.6, 0.4, near(p, 14.6, -8));
  if (!p.night) gulls(k, 14, -12, 6);
  for (let i = 0; i < 26; i++) { const x = k.R(0, 27); if (x > 10 && x < 16) continue; k.prop(k.pick(['mg_Pebble_Round_1', 'mg_Pebble_Round_3']), x, -14.4 + k.R(-0.25, 0.25), { w: k.R(0.12, 0.3), tint: k.pick([0xf0e8d8, 0xe0b8a8, 0xc8d8e0]), shadow: false }); }
});
mark('saltmere', (k, p) => {
  // what is left of a drowned city: columns standing in the pools
  const col = (x: number, y: number, h: number, fallen = false) => { if (fallen) { for (let i = 0; i < 3; i++) k.box('stone', x + i * 0.62, -0.05, -y - i * 0.1, 0.56, 0.46, 0.46, { color: 0xa8b8b8, yaw: 0.15 + i * 0.2 }); return; } k.box('stone', x, -0.5, -y, 0.7, 0.6, 0.7, { color: 0xa8b8b8 }); k.lathe('stone', x, 0, -y, [[0.27, 0], [0.24, h]], { color: 0xb8c4c4, sides: 10 }); k.prop('mg_Fern_1', x, -y - 0.2, { h: 0.4, tint: 0x60b8a0, wind: 0.03, shadow: false }); };
  for (const [x, y, h] of [[6, 5.6, 1.9], [8.6, 5.4, 1.2], [9.6, 2.4, 2.1], [21.6, 2.4, 1.7], [23.6, 5.4, 2.2], [26.4, 6, 1.1], [15.4, 11, 2], [17.6, 11.2, 1.3], [7.4, 14.6, 1.6], [28, 14.2, 1.9]]) col(x, y, h);
  col(12.6, 7.4, 0, true); col(19, 12.8, 0, true);
  // the head of a statue, up to its chin in salt
  k.ball('plaster', 27.6, -0.35, -8.4, 0.75, { color: 0xb8c4c0, tall: 1.25, sides: 14 });
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.1 + (i / 8) * 0.8); k.ball('plaster', 27.6 + Math.cos(a) * 0.6, 0.55 + Math.sin(a) * 0.75, -8.5, 0.2, { color: 0xa8b4b4, sides: 7 }); }
  for (const e of [-1, 1]) k.box('plain', 27.6 + e * 0.26, 0.72, -9.1, 0.2, 0.08, 0.1, { color: 0x3a4a50 });
  k.box('stone', 27.6, 0.36, -9.16, 0.16, 0.42, 0.18, { color: 0xb8c4c0 });
  // salt crystals and corals that light the pools
  for (let i = 0; i < 30; i++) { const x = Math.floor(k.R(1, p.W - 1)), y = Math.floor(k.R(1, p.H - 1)), c = p.cells[y][x]; if (c.solid || c.obj || c.base === 'path' || ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => p.cells[y + b]?.[x + a]?.base === 'water')) continue; const h = k.pick([0xffffff, 0xf0f8ff, 0xffe8f0]); for (let j = 0; j < 4; j++) k.prop('rp_Crystal3', x + k.R(-0.35, 0.35), -y + k.R(-0.35, 0.35), { h: k.R(0.12, 0.32), tint: h, glow: 0x304850, boost: 1.3, yaw: k.r() * TAU, tilt: k.R(-0.4, 0.4), centre: true, shadow: false }); }
  for (const [x, y] of [[10, 2.6], [22.6, 2.6], [7, 6], [26, 6], [16, 11], [7, 15], [28, 14]]) { k.lamp(x, 0.3, -y, 0x50e8d0, 1.3, 6); k.halo(x, 0, -y, 0x50e8d0, 3, 0.3, near(p, x, -y)); }
  // the Black Gull, broken on the southern bar
  k.prop('sh_Sail_ship', 27.6, -18.6, { h: 4.4, yaw: 0.7, roll: 0.35, y: -0.5, tint: 0x6a5a58 });
  if (!p.night) gulls(k, 22, -12, 5);
});

mark('archive1 archive2 archive3', (k, p) => {
  const id = p.map.id;
  // books adrift, pages open
  const book = (x: number, y: number, z: number, c: number) => {
    const ph = k.r() * TAU;
    moving(k, x, y, z, (b) => { b(0.17, 0.03, 0.24, -0.09, 0.02, 0, c, { roll: 0.35 }); b(0.17, 0.03, 0.24, 0.09, 0.02, 0, c, { roll: -0.35 }); b(0.15, 0.035, 0.21, -0.08, 0.045, 0, 0xf4ecd4, { roll: 0.3 }); b(0.15, 0.035, 0.21, 0.08, 0.045, 0, 0xf4ecd4, { roll: -0.3 }); }, (n, t) => { n.position.set(x + Math.sin(t * 0.3 + ph) * 0.25, y + Math.sin(t * 0.8 + ph) * 0.16, z); n.rotation.set(-0.5 + Math.sin(t * 0.5 + ph) * 0.2, t * 0.2 + ph, 0); });
  };
  const spots: [number, number][] = id === 'archive1' ? [[6, 5], [19, 5], [9, 9], [16.4, 9.4], [13.6, 4], [21, 7.6]] : id === 'archive2' ? [[5, 5], [8, 3.4], [14, 6.6], [16, 3], [23, 6], [21.4, 9]] : [[6, 3], [14, 3], [5, 7], [16, 7.4], [10, 5]];
  spots.forEach(([x, y], i) => book(x, 1.3 + (i % 3) * 0.3, -y, [0xa83a32, 0x2f5f9a, 0x3a7a4a, 0xc09038, 0x6a3a7a][i % 5]));
  // shelves up to the ceiling along the back wall, and kelp in front of them
  walls(p, (x, y) => {
    const q = k.r();
    if (y <= 3 && q < 0.5) { const z = -y + 0.46; k.box('books', x, 0.1, z, 0.94, 2, 0.12, { uv: 0.65, color: 0xb0e0d8 }); for (const e of [-0.47, 0.47]) k.box('wood', x + e, 0, z, 0.07, 2.2, 0.18, { color: 0x4a6a60 }); }
    else if (q > 0.62) for (let i = 0; i < 3; i++) { const h = k.R(0.9, 1.9), kx = x + k.R(-0.4, 0.4); k.prop('hx_waterplant_B', kx, -y + 0.3, { h, tint: 0x3aa880, wind: 0.09, shadow: false }); }
  });
  // light from far above, moving with the water
  for (const [x, y] of id === 'archive3' ? [[10, 3], [6, 6], [15, 6]] : [[5, 5], [12.6, 8.4], [20, 5]]) beam(k, x, -y, 1.9, 0x80fff0, 0.24, 8);
  // fish
  const fish = (x: number, y: number, z: number, r: number, c: number) => { const ph = k.r() * TAU; moving(k, x, y, z, (b) => { b(0.3, 0.16, 0.08, 0, 0, 0, c); b(0.18, 0.1, 0.07, 0.17, 0, 0, dim(c, 0.9)); b(0.12, 0.2, 0.03, -0.2, 0, 0, dim(c, 0.8), { roll: 0.78 }); b(0.04, 0.05, 0.1, 0.18, 0.03, 0, 0x101820); }, (n, t) => { const a = t * 0.5 + ph; n.position.set(x + Math.cos(a) * r, y + Math.sin(a * 1.7) * 0.2, z + Math.sin(a) * r * 0.6); n.rotation.y = -a - Math.PI / 2 + Math.sin(t * 9 + ph) * 0.12; }); };
  for (let i = 0; i < 7; i++) fish(k.R(4, p.W - 5), k.R(1.1, 1.9), -k.R(4, p.H - 4), k.R(1.2, 2.6), k.pick([0xff9850, 0xffd060, 0x60c8ff, 0xff7090]));
  if (id === 'archive3') { // ribs of a whale that came to read
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { let a = e * 0.1, px = 10 + e * 7.2, py = -0.2; for (let j = 0; j < 8; j++) { const w = 0.3 - j * 0.026; k.box('smooth', px, py, -3.4 - i * 1.5, w, 0.42, w, { color: 0xc8e0d8, roll: a }); px -= Math.sin(a) * 0.38; py += Math.cos(a) * 0.36; a += e * 0.17; } }
    k.lamp(10, 1.8, -3.4, 0x60ffe8, 2, 8);
  }
});

PLACES.gullwreck = { wall: { mat: 'wood', color: 0x7a5c4c, top: 0x2c2420, trim: 0x4c3a30, trimMat: 'wood', high: 2.1, window: 0x4a90a8 }, m: { sun: 0xa8d0e0, sky: 0x80a8b8, ground: 0x4a3c34, ambient: 0.8 }, air: [{ kind: 'dust', rate: 0.8 }, { kind: 'mist', color: 0x6090a0, rate: 0.6 }] };
mark('gullwreck', (k, p) => {
  // the ship's ribs, and the sea coming in
  walls(p, (x, y) => { if (x % 2) return; for (let i = 0; i < 4; i++) k.box('wood', x, i * 0.55, -y + 0.42 - i * 0.03, 0.18, 0.6, 0.16, { color: 0x5a4436 }); if (k.r() < 0.4) k.prop('mg_Fern_1', x + 0.5, -y + 0.35, { h: 0.5, tint: 0x5aa890, wind: 0.02, shadow: false }); });
  for (const [x, y, w] of [[4.6, 7.4, 1.6], [13.6, 7.6, 2.2], [17, 5.4, 1.4]]) k.lathe('glass', x, 0.006, -y, [[w / 2, 0], [0.001, 0.012]], { color: 0x2c4a50, sides: 14, stretch: [1.3, 0.8], shadow: false });
  hang(k, p, 5, 1.5, -4.4, 0xffb060, 1.6, 1.2, 0.5);
  hang(k, p, 14.6, 1.5, -5.6, 0xffb060, 1.8, 1.2, 0.5);
  for (const [x, y] of [[12.6, 2.5], [18.6, 6.4]]) { k.lathe('metal', x, 0.24, -y, [[0.16, 0], [0.2, 0.3], [0.13, 0.75], [0.17, 0.84], [0.1, 0.84]], { color: 0x3a3a44 }); k.prop('dg_coin_stack_medium', x + 0.5, -y, { w: 0.3 }); }
  for (const [x, y] of [[6, 5.2], [10.6, 8.2 - 2]]) k.box('wood', x, 0.02, -y, 1.6, 0.06, 0.2, { color: 0x4a382c, yaw: k.R(-0.8, 0.8) });
});

// ---- rooms: each village builds its own way
const room = (ids: string, wall: WallStyle, m: object = {}, extra: object = {}) => { for (const id of ids.split(' ')) PLACES[id] = { wall, m, ...extra }; };
room('greyfen_inn greyfen_hall greyfen_shop greyfen_house', { mat: 'plaster', color: 0xb8b4b0, top: 0x2c2628, trim: 0x4a3c3c, trimMat: 'wood', dado: { mat: 'stone', color: 0x8a8890 }, high: 2.1, window: 0xc8c8e8 }, { sun: 0xffd0a0, sky: 0xd0c8d8, ground: 0x6a5658 }, { kinds: { wood: { color: 0x94725a } } });
room('lantern_inn lantern_hall lantern_house lantern_shop lantern_smith', { mat: 'plaster', color: 0xf8d8a0, top: 0x4a2c20, trim: 0x8a4a2c, trimMat: 'wood', dado: { mat: 'wood', color: 0xb0643c }, high: 2.1, window: 0x5a70c0 }, { sun: 0xffc888, sunPower: 1.5, sky: 0xffd0a0, bloom: 0.35 });
room('siege_elder', { mat: 'plaster', color: 0xd8c4a0, top: 0x3a281e, trim: 0x6a4430, trimMat: 'wood', dado: { mat: 'wood', color: 0x8a5c38 }, high: 2.1, window: 0x5a4a78 }, { sun: 0xffc080, sunPower: 1.1, ambient: 0.6 });
room('hw_inn hw_hall hw_house hw_shop hw_smith', { mat: 'wood', color: 0xb87c4c, top: 0x3c2418, trim: 0x6a3c24, trimMat: 'wood', high: 2.2, uv: 0.9, window: 0xa8d0f8 }, { sun: 0xffc890, ground: 0x8a5438 }, { kinds: { wood: { color: 0xa87048 } } });
room('tw_inn tw_hall tw_house tw_shop tw_smith', { mat: 'plaster', color: 0xf4f8f4, top: 0x2c4a58, trim: 0x4a90a0, trimMat: 'wood', dado: { mat: 'wood', color: 0x88c0c4 }, high: 2.1, window: 0x90d8f0 }, { sun: 0xffeccc, sky: 0xd8f0f4, ground: 0x7a8078 }, { kinds: { wood: { color: 0xd8b488 } } });

mark('lantern_inn lantern_hall lantern_house lantern_shop lantern_smith', (k, p) => {
  lanternLine(k, p, 1.2, -3.4, p.W - 2.2, -3.4, 2.5, { sag: 0.35, light: 1.2 });
});
mark('hw_inn hw_hall hw_house hw_shop hw_smith', (k, p) => {
  // a hearth in the back wall, and a fur on the floor
  const free = (x: number) => !p.cells[1][x] ? false : !p.cells[2]?.[x]?.solid && !p.cells[2]?.[x + 1]?.solid && !p.cells[2][x].obj && !p.map.npcs.some((n) => Math.abs(n.x - x) < 2 && n.y === 2);
  const y0 = [0, 1, 2, 3].find((y) => !p.cells[y][Math.floor(p.W / 2)].solid) ?? 2;
  const x = [...Array(p.W).keys()].find((i) => i > 1 && i < p.W - 3 && !p.cells[y0][i].solid && !p.cells[y0][i + 1].solid && !p.cells[y0][i].obj && !p.cells[y0][i + 1].obj && !p.map.npcs.some((n) => Math.abs(n.x - i - 0.5) < 1 && n.y === y0));
  void free;
  if (x === undefined) return;
  const cx = x + 0.5, z = -y0 + 0.5;
  k.box('brick', cx, 0, z, 1.5, 2.3, 0.3, { color: 0xa8a0a4 });
  k.box('plain', cx, 0.12, z - 0.16, 0.8, 0.72, 0.02, { color: 0x140a08 });
  k.box('stone', cx, 0.9, z - 0.08, 1.6, 0.14, 0.4, { color: 0xc0b8bc });
  k.fire(cx, 0.16, z - 0.22, 0.45, 0xff8a30);
  k.lamp(cx, 0.8, z - 0.8, 0xff9848, 2.2, 7, 0.12);
  k.halo(cx, 0.5, z - 0.3, 0xff8a30, 1.8, 0.45);
});
mark('tw_inn tw_hall tw_house tw_shop tw_smith', (k, p) => {
  // floats and a net on the wall
  const y0 = [0, 1, 2, 3].find((y) => !p.cells[y][Math.floor(p.W / 2)].solid) ?? 2;
  const z = -y0 + 0.4;
  for (let i = 0; i < 7; i++) { k.ball('smooth', 2 + i * ((p.W - 5) / 6), 1.72 - Math.sin((i / 6) * Math.PI) * 0.2, z, 0.1, { color: [0xe86a4a, 0xf0e8d0, 0x4a90a0][i % 3], sides: 8 }); }
});
mark('greyfen_inn greyfen_hall greyfen_shop greyfen_house', (k, p) => {
  // herbs hung to dry
  const y0 = [0, 1, 2, 3].find((y) => !p.cells[y][Math.floor(p.W / 2)].solid) ?? 2;
  for (let i = 0; i < 6; i++) k.prop(k.pick(['mg_Plant_1', 'mg_Fern_1', 'mg_Flower_4_Group']), 2 + i * ((p.W - 5) / 5), -y0 + 0.36, { h: 0.3, y: 1.98, roll: Math.PI, tint: k.pick([0xc8d090, 0xe0c890, 0xd0a8c4]), boost: 1.8, glow: 0x3a4a20, shadow: false });
});

// ---- the Duskmoor on the world map
mark('world', (k, p) => {
  // stones in rings on the moor, and mist lying in the low ground
  for (const [x, y] of [[60, 22], [66, 30], [52, 24]] as [number, number][]) {
    if (p.cells[y]?.[x]?.base !== 'moor') continue;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.box('stone', x + Math.sin(a) * 0.42, -0.05, -y + Math.cos(a) * 0.36, 0.12, k.R(0.35, 0.55), 0.09, { color: 0x9a96a8, yaw: a, roll: k.R(-0.1, 0.1) }); }
  }
  for (let y = 18; y < p.H - 2; y += 3) for (let x = 46; x < p.W - 1; x += 4) {
    const b = p.cells[y]?.[x]?.base;
    if (b !== 'moor' && b !== 'bog') continue;
    const ok = near(p, x, -y, 12);
    let left = k.r() * 4000;
    k.tick((dt) => { if ((left -= dt) > 0) return; left = 4200; if (ok()) k.puff({ pos: [x + k.r(), 0.35, -y], vel: [0.14, 0, 0], life: 6500, size: 2.2, size1: 3.2, color: 0xa8a0c4, alpha: 0.16, tex: 'smoke', add: false, fadeIn: 0.4 }); });
  }
});
