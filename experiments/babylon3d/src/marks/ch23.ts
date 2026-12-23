/** Chapters 2 and 3: Port Wyn and its harbour, Windspire Tower above the clouds, Gullcliff Grotto, Cinder Hamlet, Emberdeep, the Glass Barrow. */
import { B, hex, scene } from '../engine';
import type { Kit } from '../world/kit';
import { crystals } from '../world/objects';
import { LANDMARKS, SPECIAL, type Place } from '../world/place';
import { cloudSea, shaft } from '../world/sky';
import { liquidMat } from '../world/placemat';
import { PLACES } from '../world/styles';

const TAU = Math.PI * 2;

// ------------------------------------------------------------------ small things used here and there

/** Floor tiles with nothing on them right in front of a wall. */
function alongWalls(p: Place, f: (x: number, y: number) => void) {
  for (let y = 1; y < p.H; y++) for (let x = 0; x < p.W; x++) {
    const c = p.cells[y][x], up = p.cells[y - 1][x];
    if (c.solid || c.obj || !up.solid || up.obj || p.map.warps.some((w) => Math.abs(w.x - x) < 2 && Math.abs(w.y - y) < 2)) continue;
    f(x, y);
  }
}

/** Birds going round in the sky, small and white. */
export function gulls(k: Kit, x: number, z: number, n: number, high = 4.5, wide = 5) {
  const mat = new B.StandardMaterial('gull', scene);
  mat.diffuseColor = hex(0xf8f8fc);
  mat.emissiveColor = hex(0x606870);
  mat.specularColor = B.Color3.Black();
  mat.backFaceCulling = false;
  const wing = () => {
    const m = new B.Mesh('gull', scene);
    const d = new B.VertexData();
    d.positions = [0, 0, 0.09, 0, 0, -0.09, 0.42, 0.05, -0.05, 0.24, 0.07, 0.07];
    d.indices = [0, 1, 2, 0, 2, 3];
    d.normals = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0];
    d.applyToMesh(m);
    m.material = mat;
    return m;
  };
  for (let i = 0; i < n; i++) {
    const body = B.MeshBuilder.CreateSphere('gull', { diameterX: 0.12, diameterY: 0.1, diameterZ: 0.36, segments: 5 }, scene);
    body.material = mat;
    k.mesh(body, false);
    const [l, r] = [wing(), wing()];
    l.parent = r.parent = body;
    l.scaling.x = -1;
    const a0 = k.r() * TAU, w = wide * k.R(0.6, 1), h = high * k.R(0.85, 1.15), sp = k.R(0.28, 0.42), ph = k.r() * TAU;
    k.tick((_, now) => {
      const a = a0 + (now / 1000) * sp;
      body.position.set(x + Math.cos(a) * w, h + Math.sin(a * 2.3 + ph) * 0.3, z + Math.sin(a) * w * 0.7);
      body.rotation.set(0, -a, 0.25);
      const flap = Math.sin(now / 1000 * 7 + ph) * (Math.sin(now / 1000 * 0.7 + ph) > 0 ? 0.55 : 0.1);
      l.rotation.z = -flap;
      r.rotation.z = flap;
    });
  }
  k.onDispose(() => mat.dispose());
}

const beamTex = new Map<number, B.DynamicTexture>();
function beamOf(color: number) {
  let t = beamTex.get(color);
  if (t) return t;
  t = new B.DynamicTexture('beam', { width: 4, height: 64 }, scene, false);
  const g = t.getContext() as unknown as CanvasRenderingContext2D;
  const q = g.createLinearGradient(0, 0, 0, 64);
  const at = (f: number) => `rgb(${((color >> 16) & 255) * f},${((color >> 8) & 255) * f},${(color & 255) * f})`;
  for (const [o, f] of [[0, 0], [0.35, 0.6], [0.8, 1], [1, 0]]) q.addColorStop(o, at(f));
  g.fillStyle = q;
  g.fillRect(0, 0, 4, 64);
  t.update();
  beamTex.set(color, t);
  return t;
}
/** A shaft of light falling through the dark. */
export function beam(k: Kit, x: number, z: number, wide = 1.2, color = 0xbfe8ff, power = 0.22, high = 6) {
  const m = new B.StandardMaterial('beam', scene);
  m.disableLighting = true;
  m.emissiveTexture = beamOf(color);
  m.alpha = power;
  m.alphaMode = B.Engine.ALPHA_ADD;
  m.backFaceCulling = false;
  m.disableDepthWrite = true;
  m.fogEnabled = false;
  const c = B.MeshBuilder.CreateCylinder('beam', { height: high, diameterTop: wide * 0.45, diameterBottom: wide * 1.5, tessellation: 14, cap: B.Mesh.NO_CAP }, scene);
  c.position.set(x + high * 0.12, high / 2, z + high * 0.12);
  c.rotation.set(0.12, 0, -0.24);
  c.material = m;
  k.mesh(c, false);
  c.receiveShadows = false;
  k.tick((_, now) => { m.alpha = power * (0.8 + 0.2 * Math.sin(now / 1300 + x)); });
  k.lamp(x, 1.6, z, color, 0.7, 4.5);
  k.halo(x, 0.1, z, color, wide * 1.6, 0.25);
  k.onDispose(() => m.dispose());
}
/** Pennants on a line. */
function bunting(k: Kit, x0: number, x1: number, y: number, z: number) {
  const n = Math.round((x1 - x0) * 2.2);
  for (const x of [x0, x1]) k.box('wood', x, 0, z, 0.09, y + 0.12, 0.09, { color: 0x7a5434 });
  const sag = (t: number) => y - Math.sin(t * Math.PI) * 0.35;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, h = sag(t);
    const c = [0xe85848, 0xf4d060, 0x5a9ad8, 0xf4f0e4, 0x68b468][i % 5];
    k.face('cloth', [[x - 0.16, h, z], [x, h - 0.34, z], [x + 0.16, h, z]], [[0, 1], [0.5, 0], [1, 1]], c, true);
    k.box('plain', x, h - 0.01, z, (x1 - x0) / n + 0.02, 0.025, 0.025, { color: 0x5a4a3a, shadow: false });
  }
}

/** Fish drying on a rack, and a net. */
function rack(k: Kit, x: number, z: number) {
  for (const e of [-0.45, 0.45]) { k.box('wood', x + e, 0, z, 0.08, 1.05, 0.08, { color: 0x8a6440 }); }
  k.box('wood', x, 1, z, 1.1, 0.07, 0.07, { color: 0xa07850 });
  for (let i = 0; i < 5; i++) k.ball('smooth', x - 0.36 + i * 0.18, 0.62, z, 0.06, { color: [0x9ab8c8, 0xc8a890][i % 2], tall: 3, sides: 6 });
}

const steam = (k: Kit, x: number, z: number, color = 0xd8c8c0, every = 420) => {
  let left = k.r() * every;
  k.tick((dt) => {
    left -= dt;
    if (left > 0) return;
    left = every * (0.7 + Math.random() * 0.6);
    k.puff({ pos: [x + (Math.random() - 0.5) * 0.3, 0.1, z], vel: [0.12, 0.7, 0], life: 2200, size: 0.3, size1: 1.1, color, alpha: 0.28, add: false, fadeIn: 0.25, spin: 0.2, tex: 'smoke' });
  });
};

// ------------------------------------------------------------------ Port Wyn

PLACES.wyn = { liquid: { kind: 'water', deep: 0x1a70b8, shallow: 0x4cd0dc }, m: { sun: 0xfff2d8, sky: 0xb0dcff }, air: [{ kind: 'dust', rate: 0.4 }] };
LANDMARKS.wyn = (k) => {
  // a merchantman at the north pier, small boats further out
  k.prop('sh_Sail_ship', 27.6, -2.5, { s: 0.72, y: -0.22, yaw: Math.PI / 2 + 0.08 });
  k.prop('sh_Viking_boat', 28.4, -14.6, { s: 0.62, y: -0.16, yaw: 0.2 });
  k.prop('sh_Boat', 25.6, -9.2, { w: 1.1, y: -0.12, yaw: 0.35 });
  k.prop('sh_BoatWSail', 33, -6, { h: 2.2, y: -0.12, yaw: 2 });
  k.prop('sh_BoatWSail', 34.5, -13, { h: 2.4, y: -0.12, yaw: 0.8 });
  // the harbour light on its rock
  const [lx, lz] = [27.8, -17.6];
  for (let i = 0; i < 6; i++) k.prop('mg_Rock_Medium_' + (1 + (i % 3)), lx + Math.sin(i) * 0.75, lz + Math.cos(i) * 0.6, { w: 1.3, y: -0.35, yaw: i, tint: 0xd0c8c0 });
  for (let i = 0; i < 4; i++) k.lathe('plaster', lx, 0.35 + i * 0.6, lz, [[0.56 - i * 0.055, 0], [0.505 - i * 0.055, 0.6]], { color: i % 2 ? 0xd84c40 : 0xfaf4e8, sides: 14 });
  k.lathe('stone', lx, 2.75, lz, [[0.3, 0], [0.52, 0.08], [0.52, 0.16], [0.3, 0.16]], { color: 0x8a8898, sides: 14 });
  k.lathe('glow', lx, 2.92, lz, [[0.2, 0], [0.2, 0.36]], { color: 0xffe8a0, sides: 10, shadow: false });
  for (let i = 0; i < 6; i++) k.box('metal', lx + Math.sin((i / 6) * TAU) * 0.27, 2.9, lz + Math.cos((i / 6) * TAU) * 0.27, 0.04, 0.4, 0.04, { color: 0x4a4858 });
  k.lathe('smooth', lx, 3.3, lz, [[0.4, 0], [0.24, 0.22], [0.02, 0.44]], { color: 0xc04038, sides: 14 });
  k.lamp(lx, 3.1, lz - 0.6, 0xffe0a0, 1.6, 7, 0.02);
  k.halo(lx, 3.1, lz, 0xffe0a0, 2.4, 0.5);
  // the chapel's steeple and its sign of the tide
  k.box('plaster', 3.2, 2.2, -14.5, 0.95, 1.75, 0.95, { color: 0xf4ecdc });
  for (const e of [-0.47, 0.47]) k.box('wood', 3.2 + e, 2.2, -14.98, 0.1, 1.75, 0.08, { color: 0x6a5040 });
  k.box('plain', 3.2, 3.1, -14.99, 0.46, 0.6, 0.04, { color: 0x342838 });
  k.prop('mv_Bell', 3.2, -14.99, { h: 0.42, y: 3.12 });
  k.lathe('slate', 3.2, 3.95, -14.5, [[0.86, 0], [0.02, 1.5]], { color: 0x4a7ac0, sides: 4, smooth: false, yaw: Math.PI / 4 });
  k.lathe('metal', 3.2, 5.4, -14.5, [[0.03, 0], [0.03, 0.36]], { color: 0xffd870, sides: 6 });
  k.ball('metal', 3.2, 5.72, -14.5, 0.1, { color: 0xffd870 });
  // the harbour house flies its flag
  k.box('wood', 18.2, 2.2, -14.4, 0.07, 1.5, 0.07, { color: 0x8a6440 });
  const flag = B.MeshBuilder.CreateGround('flag', { width: 0.8, height: 0.46, subdivisionsX: 8, subdivisionsY: 1, updatable: true }, scene);
  const fm = new B.StandardMaterial('flag', scene);
  fm.diffuseColor = hex(0xf0f0f0);
  fm.emissiveColor = hex(0x303438);
  fm.specularColor = B.Color3.Black();
  fm.backFaceCulling = false;
  flag.material = fm;
  flag.rotation.x = -Math.PI / 2;
  flag.position.set(18.62, 3.4, -14.4);
  k.mesh(flag);
  const base = flag.getVerticesData(B.VertexBuffer.PositionKind)!;
  const pos = new Float32Array(base);
  k.tick((_, now) => {
    for (let i = 0; i < pos.length; i += 3) pos[i + 1] = Math.sin(base[i] * 5 - now / 170) * 0.09 * (base[i] + 0.4);
    flag.updateVerticesData(B.VertexBuffer.PositionKind, pos);
  });
  k.onDispose(() => fm.dispose());
  bunting(k, 9.4, 12.6, 2.5, -2.9);
  bunting(k, 9, 15.6, 2.7, -12.5);
  rack(k, 23.4, -2.2);
  rack(k, 23.4, -3.4);
  rack(k, 20.8, -17.2);
  k.prop('dg_barrel_large', 27.9, -9.9, { h: 0.7, y: -0.01 });
  k.prop('hx_crate_open', 27.3, -7.8, { w: 0.5, y: 0, yaw: 0.4, boost: 1.1 });
  gulls(k, 26.5, -8, 4, 4.2, 5);
  gulls(k, 14, -8, 2, 5.2, 8);
  // surf stones
  for (let i = 0; i < 18; i++) k.prop('mg_Pebble_Round_' + (1 + (i % 5)), 24.45 + k.R(-0.2, 0.3), -k.R(0, 18), { w: k.R(0.18, 0.4), y: -0.08, tint: 0xe0d8c8 });
};

// ------------------------------------------------------------------ Windspire Tower: above the clouds

const STORM = { low: 0x2c3a5c, mid: 0x5a6c94, high: 0xa4b4d4 };
const CLEAR = { low: 0x5a9ce0, mid: 0xb8d8f4, high: 0xffffff };
for (const [i, id] of ['tower1', 'tower2', 'tower3'].entries())
  PLACES[id] = {
    aloft: true,
    m: { sun: 0xe8f0ff, sunPower: 1.7, sky: 0xb4ccf4, ground: 0x7484a8, ambient: 0.86, fog: 0x8ca4cc, fogNear: 26, fogFar: 74, dome: [0x3a5a9c, 0xa8c0e4, 0x8ca4cc], clouds: 1, vignette: 1.8, bloom: 0.3 },
    wall: i === 2 ? { mat: 'brick', color: 0xccd0dc, top: 0x7c8498, trim: 0xb0b8cc, trimMat: 'stone', high: 0.72, uv: 0.4, crenel: true } : { mat: 'brick', color: 0xc4c8d4, top: 0x646c80, trim: 0x9aa4bc, trimMat: 'stone', high: 2.3, uv: 0.4, window: 0xd0e8ff },
    crystal: 0x90f0c8,
    air: [{ kind: 'mist', rate: 1.2, color: 0xdce8fc }, { kind: 'dust', rate: 0.4 }],
  };
const spire = (k: Kit, p: Place, level: number) => {
  cloudSea(k, p, () => (p.has('beat_stormwing') ? CLEAR : STORM), { y: [-6, -9, -13][level], speed: 1 + level * 0.5 });
  shaft(k, p, 0xa8aec0, 16);
  // blue banners with the sign of the wind
  if (level < 2) {
    let n = 0;
    alongWalls(p, (x, y) => {
      if (n++ % 5 !== 2 || !p.cells[y - 1]?.[x + 1]?.solid || !p.cells[y - 1]?.[x - 1]?.solid || y > 4) return;
      const z = -y + 0.44;
      k.box('cloth', x, 0.62, z, 0.62, 1.4, 0.03, { color: 0x3a6cb8 });
      k.box('metal', x, 1.98, z - 0.02, 0.78, 0.06, 0.06, { color: 0xe0c070 });
      for (let j = 0; j < 3; j++) k.box('plain', x + (j - 1) * 0.05, 1.1 + j * 0.2, z - 0.02, 0.34 - j * 0.05, 0.06, 0.01, { color: 0xe8f4ff, shadow: false });
    });
  }
  // wind chimes of old glass
  gulls(k, p.W / 2, -p.H / 2, 2, 3.4, 9);
};
LANDMARKS.tower1 = (k, p) => spire(k, p, 0);
LANDMARKS.tower2 = (k, p) => spire(k, p, 1);
LANDMARKS.tower3 = (k, p) => {
  spire(k, p, 2);
  // the nest: broken beams and straw around the shard
  for (let i = 0; i < 26; i++) {
    const a = Math.PI * (0.02 + (i / 25) * 0.96), r = k.R(1.5, 2);
    k.box('wood', 9 + Math.cos(a) * r, k.R(0, 0.28), -2.5 + Math.sin(a) * r * 0.55 - 0.1, k.R(0.7, 1.2), 0.09, 0.09, { color: k.pick([0x8a6a48, 0xa8865c, 0x6a5038]), yaw: k.r() * 3, roll: k.R(-0.3, 0.3) });
  }
  // four spires at the corners, with old lightning rods
  for (const [x, y] of [[3.1, 2.2], [15.9, 2.2]]) {
    k.lathe('brick', x, -4, -y + 1, [[0.8, 0], [0.8, 6.4], [0.96, 6.6], [0.96, 6.9]], { color: 0xb8bccc, sides: 12 });
    k.lathe('slate', x, 2.9, -y + 1, [[1.05, 0], [0.04, 2]], { color: 0x5a74a8, sides: 12 });
    k.lathe('metal', x, 4.8, -y + 1, [[0.03, 0], [0.03, 0.8]], { color: 0xffe090, sides: 5 });
    k.ball('metal', x, 5.5, -y + 1, 0.1, { color: 0xffe090 });
  }
};

// ------------------------------------------------------------------ Gullcliff Grotto: a sea cave open to the sky

for (const id of ['grotto1', 'grotto2'])
  PLACES[id] = { rock: 0x9cb0b4, rockTop: 0x2c4854, crystal: 0x60f0d8, liquid: { kind: 'water', deep: 0x0c5c84, shallow: 0x40e0d0 }, m: { sun: 0xd8f0f8, sunPower: 1.05, sky: 0x88c4d4, ground: 0x4c6470, ambient: 0.74, fog: 0x0a1c2a }, air: [{ kind: 'motes', color: 0x90fff0, rate: 0.8 }, { kind: 'sparkle', rate: 0.4, color: 0xa0fff0 }] };
const shore = (k: Kit, p: Place) => {
  const wet = (x: number, y: number) => p.cells[y]?.[x]?.base === 'water';
  for (let y = 1; y < p.H - 1; y++) for (let x = 1; x < p.W - 1; x++) {
    if (wet(x, y)) {
      if (k.r() < 0.1) k.prop(k.pick(['hx_waterplant_A', 'hx_waterplant_B', 'hx_waterplant_C']), x, -y, { h: k.R(0.4, 0.7), y: -0.3, yaw: k.r() * 6, wind: 0.04, shadow: false, tint: 0xa0ffd8 });
      if ((x * 7 + y * 3) % 11 === 0) k.lamp(x, 0.4, -y, 0x40e0d0, 0.8, 4.5, 0.05);
      continue;
    }
    if (p.cells[y][x].solid || p.cells[y][x].obj) continue;
    const by = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => wet(x + a, y + b));
    if (!by || k.r() > 0.5) continue;
    const X = x + by[0] * 0.38 + k.R(-0.3, 0.3) * (by[1] ? 1 : 0), Z = -y - by[1] * 0.38 + k.R(-0.3, 0.3) * (by[0] ? 1 : 0);
    if (k.r() < 0.5) { const c = k.pick([0xff8a70, 0xffc080, 0xf0a0b8]); for (let i = 0; i < 5; i++) k.box('smooth', X + Math.sin((i / 5) * TAU) * 0.07, 0.01, Z + Math.cos((i / 5) * TAU) * 0.07, 0.06, 0.05, 0.16, { color: c, yaw: (i / 5) * TAU }); } else k.lathe('smooth', X, 0, Z, [[0.11, 0], [0.09, 0.06], [0.01, 0.13]], { color: 0xfff0e0, sides: 8 });
  }
};
LANDMARKS.grotto1 = (k, p) => {
  shore(k, p);
  beam(k, 7, -4, 1.6);
  beam(k, 21, -9, 1.8);
  beam(k, 14, -4, 1.4, 0xa0fff0);
  beam(k, 13, -17, 1.4);
  gulls(k, 13, -9, 2, 3.6, 6);
  // a wreck's ribs on the far bank
  for (let i = 0; i < 4; i++) k.box('wood', 14.6 + i * 0.5, 0, -16.7 - i * 0.1, 0.12, 1 - i * 0.15, 0.12, { color: 0x6a5040, roll: 0.35, tilt: 0.2 });
};
LANDMARKS.grotto2 = (k, p) => {
  shore(k, p);
  beam(k, 11.5, -4.5, 2.6, 0xb8fff4, 0.3);
  beam(k, 5, -12, 1.4);
  beam(k, 18.5, -12, 1.4);
  // the boy has been keeping a little camp
  k.prop('dg_box_small', 7.6, -1.66, { h: 0.34, yaw: 0.3 });
  k.prop('dg_candle_lit', 7.6, -1.66, { h: 0.22, y: 0.34, shadow: false });
  k.lamp(7.6, 0.8, -1.9, 0xffb060, 0.9, 4, 0.1);
};

// ------------------------------------------------------------------ Cinder Hamlet, between ash and fire

PLACES.cinder = { m: { sun: 0xffc090, sunPower: 1.9, sky: 0xa8a4c0, ground: 0x7a5048, ambient: 0.95, saturation: -4 } };
LANDMARKS.cinder = (k, p) => {
  // black stone along the channel, and the heat above it
  for (let y = 0; y < p.H; y++) for (const [x, s] of [[10, 1], [13, -1]]) {
    if (y > 5 && y < 7 || y > 12 && y < 14 || p.cells[y][x].obj || !['ash', 'path', 'dirt'].includes(p.cells[y][x].base) && p.cells[y][x].solid) continue;
    for (let i = 0; i < 2; i++) k.prop('mg_Rock_Medium_' + (1 + Math.floor(k.r() * 3)), x + s * k.R(0.44, 0.6), -y + k.R(-0.5, 0.5), { w: k.R(0.3, 0.6), yaw: k.r() * 6, y: -0.12, tint: 0x5a4844 });
  }
  for (const [x, y] of [[22, 1], [23, 6], [1.4, 7.4], [21.6, 16.4]]) {
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; k.prop('mg_Rock_Medium_' + (1 + (i % 3)), x + Math.sin(a) * 0.36, -y + Math.cos(a) * 0.3, { w: 0.34, yaw: a, y: -0.08, tint: 0x6a5450 }); }
    k.box('glow', x, 0.01, -y, 0.4, 0.02, 0.34, { color: 0xff7830, shadow: false });
    k.lamp(x, 0.6, -y, 0xff7030, 0.9, 4, 0.1);
    steam(k, x, -y);
  }
  // the smithy's yard
  k.prop('dg_barrel_large', 21.4, -12.2, { h: 0.7 });
  k.prop('mv_Cart', 23.5, -11.6, { h: 0.9, yaw: 0.6 });
  // laundry gone grey
  for (const x of [1.4, 3.6]) k.box('wood', x, 0, -7.6, 0.08, 1.3, 0.08, { color: 0x6a5040 });
  k.box('plain', 2.5, 1.24, -7.6, 2.2, 0.02, 0.02, { color: 0xb0a090 });
  for (let i = 0; i < 4; i++) k.box('cloth', 1.75 + i * 0.5, 0.68, -7.6, 0.36, 0.56, 0.02, { color: [0xc8beb4, 0x9a6a58, 0xb8b0a8, 0x7a8490][i] });
};

// ------------------------------------------------------------------ Emberdeep

const BASALT = { tex: 'rock' as const, color: 0x7a5c5c, color2: 0x9a5038, scale: 4 };
for (const id of ['caldera1', 'caldera2', 'caldera3'])
  PLACES[id] = { rock: 0x8a6058, rockTop: 0x2a1a1c, crystal: 0xff9040, kinds: { ash: BASALT, cave: BASALT }, m: { sun: 0xffb888, sunPower: 1.1, sky: 0xb87868, ground: 0x7a3420, ambient: 0.72, fog: 0x1c0a0a, dome: undefined, bloom: 0.55, vignette: 2.4, saturation: 6 }, air: [{ kind: 'embers', rate: 1.2 }, { kind: 'ash', rate: 0.6 }] };
const ember = (k: Kit, p: Place) => {
  alongWalls(p, (x, y) => {
    const q = k.r();
    if (q < 0.1) { k.prop('mg_Rock_Medium_2', x, -y + 0.44, { w: 0.9, yaw: q * 60, tint: 0x4a3430 }); for (let i = 0; i < 3; i++) k.prop('rp_Crystal3', x + (i - 1) * 0.24, -y + 0.36, { h: k.R(0.3, 0.55), tilt: -0.3, yaw: i, tint: 0xff9050, glow: 0x8a3410 }); } else if (q < 0.17) steam(k, x, -y + 0.4, 0xc8a898, 700);
  });
};
LANDMARKS.caldera1 = LANDMARKS.caldera2 = ember;
LANDMARKS.caldera3 = (k, p) => {
  ember(k, p);
  // bones of a hundred years of dinners
  for (const [x, y] of [[6, 3.7], [16.8, 5.4], [5.2, 7.6], [17.5, 11.4], [8, 12.4]]) {
    for (let i = 0; i < 5; i++) k.prop('rp_Bone', x + k.R(-0.5, 0.5), -y + k.R(-0.35, 0.35), { w: k.R(0.4, 0.7), yaw: k.r() * 6, tint: 0xe8d8c0, centre: true });
    k.prop('rp_Skull', x + 0.3, -y - 0.1, { h: 0.36, yaw: k.r() * 6, tint: 0xf0e4d0, centre: true });
  }
  // a hoard
  for (let i = 0; i < 40; i++) { const a = k.r() * TAU, r = Math.sqrt(k.r()) * 1.1; k.lathe('metal', 17 + Math.cos(a) * r * 0.9, 0.02 + (1.1 - r) * 0.16 * k.r(), -2.55 + Math.sin(a) * r * 0.35, [[0.07, 0], [0.07, 0.03], [0, 0.03]], { color: k.pick([0xffd060, 0xf0b840]), sides: 7, shadow: false }); }
  k.halo(17, 0.4, -2.6, 0xffd070, 1.8, 0.3);
};

// ------------------------------------------------------------------ the Glass Barrow

for (const id of ['barrow1', 'barrow2', 'barrow3'])
  PLACES[id] = { crystal: 0x70ffd0, shiny: 0x506068, wall: { mat: 'brick', color: 0x9cb8b0, top: 0x3a5054, trim: 0x5a7470, trimMat: 'stone', high: 2.3, uv: 0.4 }, m: { sun: 0xd8f4ec, sunPower: 1.7, sky: 0xa4ccc8, ground: 0x587070, ambient: 0.86, fog: 0x081416, bloom: 0.55, vignette: 2.6 }, air: [{ kind: 'mist', rate: 0.9, color: 0x6aa098 }, { kind: 'motes', color: 0x80ffd8, rate: 0.7 }] };
const barrow = (k: Kit, p: Place) => {
  const near = () => true;
  let n = 0;
  alongWalls(p, (x, y) => {
    n++;
    const z = -y + 0.42;
    if (n % 6 === 1) {
      // black glass that came up through the floor when the sky cracked
      for (let i = 0; i < 4; i++) k.prop('rp_Crystal3', x + k.R(-0.32, 0.32), z - k.R(0, 0.12), { h: k.R(0.45, 1.15), yaw: k.r() * 6, tilt: k.R(-0.35, 0.1), tint: 0x3a6a68, boost: 1.2, glow: 0x105040 });
      if (n % 12 === 1) crystals(k, x + 0.2, z - 0.05, 0.4, 0x70ffd0, near, 0.9);
    } else if (n % 6 === 4) {
      // a name stone let into the wall, with a candle before it
      k.box('stone', x, 0.5, z + 0.06, 0.7, 1.1, 0.08, { color: 0xa8beb8 });
      for (let i = 0; i < 4; i++) k.box('plain', x, 0.8 + i * 0.17, z + 0.015, 0.44 - (i % 2) * 0.1, 0.05, 0.01, { color: 0x3c5450, shadow: false });
      k.prop('dg_candle_lit', x + 0.2, z - 0.05, { h: 0.24, shadow: false });
      k.prop('dg_candle_melted', x - 0.12, z - 0.02, { h: 0.12, shadow: false });
    }
  });
};
LANDMARKS.barrow1 = LANDMARKS.barrow2 = barrow;
LANDMARKS.barrow3 = (k, p) => {
  barrow(k, p);
  beam(k, 9.5, -3, 2.2, 0xc0ffe8, 0.28);
};

// ------------------------------------------------------------------ the world: smoke over Emberdeep, sails off Port Wyn

LANDMARKS.world = (k, p) => {
  // the burning lakes, in strips
  const white = B.RawTexture.CreateRGBATexture(new Uint8Array([255, 255, 255, 255]), 1, 1, scene, false);
  const lava = liquidMat({ kind: 'lava', deep: 0xffa060, shallow: 0xffc060 }, white, [0, 0, 1, 1]);
  k.onDispose(() => { white.dispose(); lava.dispose(); });
  for (let y = 0; y < p.H; y++) for (let x = 0; x < p.W; x++) {
    if (p.cells[y][x].base !== 'lava') continue;
    let e = x;
    while (p.cells[y][e + 1]?.base === 'lava') e++;
    const m = B.MeshBuilder.CreateGround('lava', { width: e - x + 1.3, height: 1.3 }, scene);
    m.position.set((x + e) / 2, 0.03 + (y % 2) * 0.004, -y);
    m.material = lava;
    k.mesh(m, false);
    if (y % 3 === 0) k.lamp((x + e) / 2, 1, -y, 0xff6a28, 1.2, 5, 0.08);
    x = e;
  }
  // the caldera smokes until the drake is gone
  const smoky = !p.has('beat_pyreclaw');
  for (const [x, y, s] of [[34, 38.4, 1], [37, 30, 0.6]] as const) {
    let left = 0;
    k.tick((dt) => {
      left -= dt;
      if (left > 0) return;
      left = smoky ? 240 : 900;
      k.puff({ pos: [x + Math.random() * 0.6 - 0.3, 0.8, -y], vel: [0.35, 1.1 * s, 0.15], life: 4200, size: 0.6 * s, size1: 2.6 * s, color: smoky ? 0x5a4846 : 0xb0a8a8, alpha: 0.5, fadeIn: 0.15, spin: 0.2, tex: 'smoke', add: false });
    });
  }
  // the coast at work
  k.prop('hx_building_windmill_red', 35.2, -14.6, { h: 1.7, yaw: Math.PI - 0.4 });
  k.prop('hx_building_grain', 33.6, -14.4, { w: 1.5, yaw: 0.2 });
  k.prop('hx_building_grain', 32, -17.6, { w: 1.4, yaw: 1.2 });
  k.prop('sh_BoatWSail', 47.4, -14.4, { h: 0.9, y: -0.12, yaw: 0.7 });
  k.prop('sh_BoatWSail', 48.6, -17.8, { h: 0.8, y: -0.12, yaw: 2.2 });
  k.prop('sh_BoatWSail', 30.5, -24.8, { h: 0.8, y: -0.12, yaw: 1.4 });
  k.prop('sh_Boat', 46.6, -16, { w: 0.6, y: -0.12, yaw: 1 });
  gulls(k, 44, -17, 3, 2.6, 3.5);
  gulls(k, 26, -19, 3, 3, 3);
  // surf rocks off the Ashlands
  for (const [x, y] of [[17.6, 27.6], [24, 25.6], [31.5, 25.4], [15.4, 36.4], [21, 40.4], [45.4, 31.4], [14.6, 31.4], [14.4, 33.6], [16.4, 33.8]]) for (let i = 0; i < 3; i++) k.prop('mg_Rock_Medium_' + (1 + i), x + k.R(-0.7, 0.7), -y + k.R(-0.5, 0.5), { w: k.R(0.4, 0.9), y: -0.25, yaw: i * 2, tint: 0x6a5a58 });
};

// ------------------------------------------------------------------ the Ashforge: a hearth, and an anvil by it

SPECIAL.cinder_smith = {
  pot: (k, s) => {
    if (s.at(1, 0)?.obj === 'pot') {
      k.lathe('wood', s.x, 0, s.z, [[0.26, 0], [0.24, 0.4], [0, 0.4]], { color: 0x6a4630, sides: 9 });
      k.box('metal', s.x, 0.4, s.z, 0.3, 0.12, 0.22, { color: 0x585c68 });
      k.box('metal', s.x, 0.52, s.z, 0.56, 0.14, 0.24, { color: 0x70747e });
      k.box('glow', s.x + 0.06, 0.665, s.z - 0.02, 0.44, 0.03, 0.05, { color: 0xff9040, yaw: 0.25, shadow: false });
      return;
    }
    const z = s.z + 0.12;
    k.box('stone', s.x, 0, z, 1.02, 0.62, 0.74, { color: 0x6a5450 });
    k.box('stone', s.x, 0.62, z + 0.3, 1.02, 0.6, 0.16, { color: 0x5a4644 });
    for (const e of [-0.44, 0.44]) k.box('stone', s.x + e, 0.62, z, 0.14, 0.6, 0.7, { color: 0x5a4644 });
    k.box('stone', s.x, 1.22, z, 1.12, 0.16, 0.8, { color: 0x7a625c });
    k.box('stone', s.x, 1.38, z + 0.1, 0.6, 0.9, 0.46, { color: 0x5a4644 });
    for (let i = 0; i < 9; i++) k.ball(i % 3 ? 'glow' : 'stone', s.x + k.R(-0.3, 0.3), 0.6, z + k.R(-0.24, 0.16), k.R(0.05, 0.1), { color: i % 3 ? 0xff7a28 : 0x2a2022, sides: 6 });
    k.fire(s.x, 0.72, z, 0.42, 0xff9a40, s.near);
    k.halo(s.x, 0.85, z - 0.2, 0xff9040, 2.2, 0.5, s.near);
    k.lamp(s.x, 1.1, z - 0.7, 0xff9048, 2, 6, 0.12);
  },
};
