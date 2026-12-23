/**
 * The battlefields: one 3D set per BattleBg. The fight happens around the origin, the party on the near side (-z) and the foes on the
 * far side (+z), so nothing tall may stand between the camera's half and the middle.
 */
import { B, hex, lamps, scene, setMood, shadows, sky as skyLight, sun, V, type Lamp, type Mood } from './engine';
import { clock, lerp, onTick, rng } from './clock';
import { ambient, puff, type Air } from './fx';
import { prop } from './models';
import { LEAVES, MOONLEAF } from './world/kit';
import type { BattleBg } from './types';

export interface Arena {
  root: B.TransformNode;
  mood: Mood;
  /** -1 (dusk) to 1 (dawn): washes the light of the place */
  tide(v: number): void;
  /** the colour of dust kicked up from the floor */
  dust: number;
  dispose(): void;
}

// ------------------------------------------------------------------ painted floors

export type Floor = 'grass' | 'dirt' | 'rock' | 'slabs' | 'snow' | 'planks' | 'sand' | 'mirror' | 'brick';

/** A tileable texture, near white on average so that vertex colours decide the hue. */
export function paintFloor(kind: Floor): B.DynamicTexture {
  const S = 512;
  const t = new B.DynamicTexture('floor', S, scene, true);
  const g = t.getContext() as CanvasRenderingContext2D;
  const r = rng(kind);
  const R = (a: number, b: number) => a + r() * (b - a);
  const tone = (v: number, a = 1, warm = 0) => `rgba(${v + warm},${v},${v - warm},${a})`;
  /** draws at every wrap of the edge */
  const wrap = (x: number, y: number, rad: number, f: () => void) => {
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      if (x + dx < -rad || x + dx > S + rad || y + dy < -rad || y + dy > S + rad) continue;
      g.save();
      g.translate(x + dx, y + dy);
      f();
      g.restore();
    }
  };
  const blot = (rad: number, col: string) => {
    const q = g.createRadialGradient(0, 0, 0, 0, 0, rad);
    q.addColorStop(0, col);
    q.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
    g.fillStyle = q;
    g.fillRect(-rad, -rad, rad * 2, rad * 2);
  };
  g.fillStyle = tone(205);
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { const rad = R(30, 110); const v = r() < 0.5 ? 150 : 245; wrap(R(0, S), R(0, S), rad, () => blot(rad, tone(v, 0.22))); }
  const stone = (x: number, y: number, rad: number, v: number) => {
    const n = 7 + Math.floor(r() * 3);
    const pts = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; const q = rad * R(0.78, 1.08); return [Math.cos(a) * q, Math.sin(a) * q * 0.8]; });
    wrap(x, y, rad * 1.4, () => {
      const path = (o: number) => { g.beginPath(); pts.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a, b + o)); g.closePath(); };
      g.fillStyle = 'rgba(60,55,60,.45)'; path(3); g.fill();
      g.fillStyle = tone(v); path(0); g.fill();
      g.save(); path(0); g.clip(); g.translate(-rad * 0.3, -rad * 0.4); blot(rad * 1.2, 'rgba(255,255,255,.45)'); g.restore();
    });
  };
  if (kind === 'grass') {
    for (let i = 0; i < 5200; i++) {
      const v = R(135, 255);
      const h = R(8, 20);
      const lean = R(-5, 5);
      wrap(R(0, S), R(0, S), 24, () => {
        g.strokeStyle = tone(v, 0.5, v > 215 ? 14 : 0);
        g.lineWidth = R(1.2, 2.8);
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0, -h * 0.6, lean, -h); g.stroke();
      });
    }
  } else if (kind === 'dirt' || kind === 'sand') {
    for (let i = 0; i < 1500; i++) { const v = R(140, 245); const s = R(1, kind === 'sand' ? 2.4 : 5); wrap(R(0, S), R(0, S), 9, () => { g.fillStyle = tone(v, 0.5); g.beginPath(); g.ellipse(0, 0, s * 1.3, s * 0.8, r() * 3, 0, 7); g.fill(); }); }
    if (kind === 'dirt') for (let i = 0; i < 46; i++) stone(R(0, S), R(0, S), R(5, 14), R(170, 235));
    else for (let i = 0; i < 34; i++) { const y = R(0, S); const a = R(3, 8); wrap(R(0, S), y, 150, () => { g.strokeStyle = 'rgba(120,110,110,.22)'; g.lineWidth = 3; g.beginPath(); for (let x = -140; x <= 140; x += 10) g[x === -140 ? 'moveTo' : 'lineTo'](x, Math.sin(x * 0.045) * a); g.stroke(); }); }
  } else if (kind === 'rock') {
    for (let i = 0; i < 120; i++) stone(R(0, S), R(0, S), R(18, 62), R(165, 225));
    for (let i = 0; i < 90; i++) stone(R(0, S), R(0, S), R(4, 10), R(190, 245));
  } else if (kind === 'snow') {
    g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 60; i++) { const rad = R(20, 70); wrap(R(0, S), R(0, S), rad, () => blot(rad, r() < 0.5 ? 'rgba(170,190,225,.25)' : 'rgba(255,255,255,.6)')); }
    for (let i = 0; i < 500; i++) wrap(R(0, S), R(0, S), 3, () => { g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(0, 0, 2, 2); });
  } else if (kind === 'planks') {
    for (let y = 0; y < 8; y++) {
      const off = R(0, S);
      for (const x of [off, off + S / 2]) {
        const v = R(165, 235);
        wrap(x % S, y * 64, S, () => {
          g.fillStyle = tone(v, 1, 6); g.fillRect(1, 1, S / 2 - 3, 61);
          for (let k = 0; k < 16; k++) { g.strokeStyle = tone(v - R(10, 45), 0.5, 6); g.lineWidth = R(0.8, 2.5); const q = R(3, 60); g.beginPath(); g.moveTo(1, q); g.bezierCurveTo(80, q + R(-5, 5), 170, q + R(-5, 5), S / 2 - 3, q); g.stroke(); }
          g.fillStyle = 'rgba(40,24,18,.75)'; g.fillRect(0, 61, S / 2, 3); g.fillRect(S / 2 - 3, 0, 3, 64);
          for (const q of [10, S / 2 - 14]) { g.beginPath(); g.arc(q, 32, 3, 0, 7); g.fill(); }
        });
      }
    }
  } else {
    // slabs (floor), brick (walls), mirror (polished tiles)
    const n = kind === 'brick' ? 8 : 4;
    const h = S / n;
    const w = kind === 'brick' ? S / 4 : S / 4;
    for (let y = 0; y < n; y++) for (let x = 0; x < 4; x++) {
      const v = kind === 'mirror' ? ((x + y) % 2 ? 250 : 165) : R(165, 232);
      const ox = kind === 'mirror' ? 0 : (y % 2) * (w / 2);
      wrap(x * w + ox, y * h, w * 1.2, () => {
        g.fillStyle = 'rgba(52,48,58,1)'; g.fillRect(0, 0, w, h);
        g.fillStyle = tone(v); g.beginPath(); g.roundRect(2.5, 2.5, w - 5, h - 5, kind === 'mirror' ? 1 : 7); g.fill();
        g.save(); g.clip();
        g.translate(w * 0.3, h * 0.25); blot(w * 0.7, 'rgba(255,255,255,.35)');
        g.restore();
        if (kind !== 'mirror') for (let k = 0; k < 12; k++) { g.fillStyle = tone(R(120, 250), 0.25); g.beginPath(); g.ellipse(R(8, w - 8), R(8, h - 8), R(1, 6), R(1, 4), 0, 0, 7); g.fill(); }
        if (kind !== 'mirror' && r() < 0.3) { g.strokeStyle = 'rgba(50,46,56,.7)'; g.lineWidth = 1.6; g.beginPath(); let a = R(10, w - 10); g.moveTo(a, 3); for (let q = 1; q < 5; q++) g.lineTo((a += R(-9, 9)), (h / 5) * q); g.stroke(); }
      });
    }
  }
  t.update();
  t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE;
  t.anisotropicFilteringLevel = 8;
  return t;
}

const noise2 = (seed: number) => {
  const h = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + seed * 17.3) * 43758.5453; return s - Math.floor(s); };
  return (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v);
  };
};

// ------------------------------------------------------------------ the sets

interface Strew {
  /** model names to pick from */
  of: string[];
  n: number;
  /** distance from the middle */
  r: [number, number];
  /** height in tiles */
  h: [number, number];
  tint?: number[];
  /** glows in this colour */
  glow?: number;
  /** only the far side: how wide a fan, in radians around north (default: everywhere but behind the camera) */
  arc?: number;
  sink?: number;
  /** leave the middle of the view open */
  sides?: boolean;
  tilt?: number;
  shadow?: boolean;
  /** stretch across */
  wide?: number;
  /** brighter than painted */
  boost?: number;
}
interface Def {
  mood: Mood;
  floor: Floor;
  /** floor colours: main, patches, far */
  tones: [number, number, number];
  tile?: number;
  /** how much the land rises away from the fight */
  hills?: number;
  strew: Strew[];
  air: { kind: Air; rate?: number; color?: number }[];
  dust: number;
  room?: { wall: number; brick?: Floor; high: number; deep?: number };
  lamps?: { at: [number, number, number]; color: number; power: number; range?: number; flicker?: number; fire?: boolean }[];
  shafts?: { color: number; n: number; alpha?: number };
  extra?: (k: Kit) => void;
}
interface Kit {
  put(name: string, x: number, z: number, h: number, o?: { yaw?: number; tint?: number; boost?: number; glow?: number; y?: number; tilt?: number; shadow?: boolean; wide?: number }): void;
  root: B.TransformNode;
  r: () => number;
  mat(color: number, glow?: number, alpha?: number): B.StandardMaterial;
  lamp(l: NonNullable<Def['lamps']>[number]): void;
  off: (() => void)[];
}

const T = (n: string, a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => n + (a + i));
const ROCKS = T('mg_Rock_Medium_', 1, 3);
const PEBBLES = T('mg_Pebble_Round_', 1, 5);
const GRASS = ['mg_Grass_Common_Short', 'mg_Grass_Common_Tall', 'mg_Grass_Wispy_Short'];
const CRYSTALS = ['rp_Crystal1', 'rp_Crystal2', 'rp_Crystal2', 'rp_Crystal3', 'rp_Mineral', 'rp_Mineral'];

/** Torches on tall stands with real fire. */
const braziers = (color = 0xff9040, z = 5.2, x = 3.4): Def['lamps'] => [
  { at: [-x, 1.75, z], color, power: 2.2, range: 11, flicker: 0.12, fire: true },
  { at: [x, 1.75, z], color, power: 2.2, range: 11, flicker: 0.12, fire: true },
];
/** A cloth hanging from a rod, with a gold edge and a sun on it. */
function banner(k: Kit, x: number, y: number, z: number, color: number) {
  const box = (w: number, h: number, d: number, dy: number, dz: number, c: number) => { const b = B.MeshBuilder.CreateBox('banner', { width: w, height: h, depth: d }, scene); b.material = k.mat(c); b.position.set(x, y + dy, z + dz); b.parent = k.root; b.receiveShadows = true; };
  box(1.2, 2.5, 0.05, 0.6, 0, 0xc09a50);
  box(1.04, 2.4, 0.05, 0.62, -0.02, color);
  box(1.5, 0.09, 0.09, 1.88, 0, 0x8a6a3a);
  const s = B.MeshBuilder.CreateDisc('banner', { radius: 0.3, tessellation: 8 }, scene);
  s.material = k.mat(0xe0b860);
  s.position.set(x, y + 0.85, z - 0.06);
  s.parent = k.root;
}

const colonnade = (name: string, h: number, tint?: number) => (k: Kit) => {
  for (const z of [-0.5, 3.5, 7.5]) for (const x of [-5, 5]) k.put(name, x, z, h, { tint });
  for (const x of [-1.9, 1.9]) k.put(name, x, 9.3, h, { tint });
};

/** A backdrop without one of its own here (chapter 10's: this look stops at chapter 9, see vite.config.ts) gets the field. */
const DEFS: Partial<Record<BattleBg, Def>> & Record<'field', Def> = {
  field: {
    mood: { sun: 0xfff0cc, sunPower: 2.1, sunDir: [0.55, -0.9, 0.5], sky: 0xb4d4ff, ground: 0x7a8a50, ambient: 0.95, fog: 0xbfdcf4, fogNear: 22, fogFar: 95, dome: [0x3a7edc, 0xaed8fa, 0xe4f0e0], clouds: 1, exposure: 1.05, contrast: 1.15, bloom: 0.22, vignette: 1.4, saturation: 12, shadowSpan: 11, shadowDark: 0.3 },
    floor: 'grass', tones: [0x74b838, 0x9ccc48, 0x5a9a3a], hills: 1, dust: 0xc8b890,
    strew: [
      { of: GRASS, n: 260, r: [2.4, 14], h: [0.2, 0.46], boost: 1.7, tint: [0xf0ffb0, 0xffffff], shadow: false },
      { of: ['mg_Flower_3_Group', 'mg_Flower_4_Group', 'mg_Flower_3_Single', 'mg_Flower_4_Single'], n: 46, r: [3, 12], h: [0.3, 0.55], shadow: false },
      { of: ['mg_Clover_1', 'mg_Clover_2'], n: 30, r: [1, 9], h: [0.08, 0.14], shadow: false },
      { of: ['mg_Bush_Common_Flowers', 'np_BushBerries_1', 'np_BushBerries_2'], n: 14, r: [7, 15], h: [0.8, 1.4] },
      { of: ROCKS, n: 7, r: [6, 15], h: [0.5, 1.2] },
      { of: T('mg_CommonTree_', 1, 5), n: 30, r: [11, 27], h: [4.5, 7], arc: 6.28, sides: true },
      { of: T('np_BirchTree_', 1, 3), n: 8, r: [11, 22], h: [4, 5.5], arc: 6.28, sides: true },
      { of: T('np_Rock_Snow_', 1, 7), n: 16, r: [58, 86], h: [9, 17], tint: [0xc8d4ec, 0xb0c0e0], arc: 3, shadow: false, sink: 1 },
    ],
    air: [{ kind: 'petals', rate: 0.8 }, { kind: 'dust', rate: 0.6 }],
  },
  forest: {
    mood: { sun: 0xffe6a0, sunPower: 1.8, sunDir: [0.6, -1, -0.15], sky: 0x8ac8a0, ground: 0x2c4a2c, ambient: 0.72, fog: 0x4c8468, fogNear: 10, fogFar: 36, dome: [0x2c6a5a, 0x7ab890, 0x4c8468], exposure: 1.12, contrast: 1.2, bloom: 0.36, vignette: 2.6, saturation: 14, shadowSpan: 11, shadowDark: 0.25 },
    floor: 'grass', tones: [0x4c8a34, 0x7a7a3c, 0x2e6030], hills: 0.7, dust: 0x9a8a60,
    strew: [
      { of: GRASS, n: 130, r: [2.6, 12], h: [0.25, 0.55], boost: 1.4, tint: [0xa8d8a0, 0xffffff], shadow: false },
      { of: ['mg_Fern_1'], n: 34, r: [3.4, 12], h: [0.5, 0.9], shadow: false },
      { of: ['mg_Mushroom_Common'], n: 14, r: [3.4, 9], h: [0.25, 0.6] },
      { of: ['mg_Plant_1_Big'], n: 14, r: [5, 12], h: [0.4, 0.8] },
      { of: ['np_TreeStump_Moss', 'np_WoodLog_Moss'], n: 5, r: [5, 9], h: [0.5, 0.8] },
      { of: T('np_Rock_Moss_', 1, 7), n: 10, r: [5, 13], h: [0.5, 1.4] },
      { of: T('mg_TwistedTree_', 1, 5), n: 9, r: [7.5, 13], h: [6, 9], arc: 3.4, sides: true },
      { of: [...T('mg_CommonTree_', 1, 5), ...T('mg_Pine_', 1, 5)], n: 46, r: [11, 25], h: [7, 12], arc: 2.8 },
      { of: T('mg_CommonTree_', 1, 5), n: 16, r: [16, 24], h: [7, 11] },
    ],
    air: [{ kind: 'fireflies', rate: 1.6 }, { kind: 'leaves', rate: 0.5, color: 0x9ac850 }, { kind: 'dust' }],
    shafts: { color: 0xfff0b0, n: 5, alpha: 0.16 },
  },
  cave: {
    mood: { sun: 0x9ab4e8, sunPower: 0.8, sunDir: [0.35, -1, 0.35], sky: 0x6a86c0, ground: 0x3c2c50, ambient: 0.62, fog: 0x10142c, fogNear: 9, fogFar: 30, exposure: 1.25, contrast: 1.2, bloom: 0.62, vignette: 2.8, saturation: 12, shadowSpan: 10, shadowDark: 0.25 },
    floor: 'rock', tones: [0x6c6a80, 0x4e7064, 0x3a3850], hills: 1.6, dust: 0x8a86a0,
    strew: [
      { of: ROCKS, n: 26, r: [8.5, 13], h: [2.6, 6.5], tint: [0x9088a8, 0x7a80a0, 0x8a7a94], arc: 4.4, sink: 0.6 },
      { of: ROCKS, n: 14, r: [4.6, 9], h: [0.4, 1.1], tint: [0xa8a0bc, 0x90a0a8] },
      { of: PEBBLES, n: 40, r: [2, 9], h: [0.08, 0.2], tint: [0xa8a0bc], shadow: false },
      { of: CRYSTALS, n: 9, r: [5.6, 9.5], h: [0.7, 2], glow: 0x40d8f0, arc: 4.2, tilt: 0.35 },
      { of: CRYSTALS, n: 6, r: [6, 10], h: [0.6, 1.5], glow: 0xb060ff, arc: 3.4, tilt: 0.35 },
      { of: ['mg_Mushroom_Common'], n: 20, r: [3.8, 9], h: [0.35, 1.4], glow: 0x28a878 },
      { of: ['mg_Fern_1'], n: 14, r: [4.2, 9], h: [0.4, 0.7], tint: [0x70c0b0], shadow: false },
    ],
    air: [{ kind: 'spores', rate: 1.6 }, { kind: 'motes', rate: 1.2, color: 0x70d8ff }, { kind: 'mist', rate: 1, color: 0x5068a8 }],
    lamps: [
      { at: [-3.8, 1.6, 4.6], color: 0x30d0e8, power: 1.7, range: 10 },
      { at: [4, 1.4, 5], color: 0xa050f0, power: 1.6, range: 10 },
      { at: [3.2, 1.2, -2.2], color: 0x40f0a0, power: 0.8, range: 7 },
    ],
    shafts: { color: 0xb8dcff, n: 3, alpha: 0.28 },
    extra: (k) => {
      const m = k.mat(0x4a4664);
      for (let i = 0; i < 44; i++) {
        const a = k.r() * Math.PI * 2;
        const d = lerp(4.5, 13, k.r());
        const len = lerp(1.2, 4.6, k.r());
        const c = B.MeshBuilder.CreateCylinder('stal', { height: len, diameterTop: len * 0.42, diameterBottom: 0.02, tessellation: 7, subdivisions: 1 }, scene);
        c.convertToFlatShadedMesh();
        c.material = m;
        c.position.set(Math.sin(a) * d, 8.6 - len / 2 + k.r(), Math.cos(a) * d + 1);
        c.parent = k.root;
      }
    },
  },
  tower: {
    mood: { sun: 0xffe8c8, sunPower: 1.9, sunDir: [0.7, -0.8, 0.35], sky: 0xa8c4f0, ground: 0x6a6a80, ambient: 0.85, fog: 0xa0b8dc, fogNear: 16, fogFar: 70, dome: [0x3a68b8, 0xa8c8f0, 0xd8e0ec], clouds: 1, exposure: 1.05, bloom: 0.26, vignette: 1.8, saturation: 6, shadowSpan: 11 },
    floor: 'slabs', tones: [0xc8c0b0, 0xa8b098, 0x9098a8], dust: 0xc8c4b8,
    strew: [{ of: ['dg_rubble_half', 'dg_rubble_large'], n: 6, r: [5.5, 8], h: [0.5, 1] }, { of: GRASS, n: 30, r: [4, 8.5], h: [0.15, 0.35], shadow: false }, { of: ['hx_cloud_big', 'hx_cloud_small'], n: 14, r: [26, 50], h: [2, 5], shadow: false, sink: 6 }],
    air: [{ kind: 'dust' }, { kind: 'petals', rate: 0.6, color: 0xffffff }],
    extra: (k) => { colonnade('dg_pillar', 4.6)(k); for (const x of [-3.6, 0, 3.6]) k.put('dg_wall_archedwindow_gated', x, 10.6, 3.8); for (const x of [-5, 5]) banner(k, x * 0.38, 2.4, 9.2, 0x3a5a9a); },
  },
  ash: {
    mood: { sun: 0xffa060, sunPower: 1.6, sunDir: [0.5, -0.7, -0.45], sky: 0xb0665a, ground: 0x5a2418, ambient: 0.8, fog: 0x7a3426, fogNear: 14, fogFar: 62, dome: [0x3a1a24, 0xd0582c, 0x7a3426], clouds: 0.6, exposure: 1.1, contrast: 1.2, bloom: 0.5, vignette: 2.4, saturation: 8, shadowSpan: 11 },
    floor: 'dirt', tones: [0x7c6864, 0x584a4c, 0x4a3838], hills: 1.2, dust: 0x9a8078,
    strew: [{ of: ROCKS, n: 18, r: [6, 16], h: [0.6, 2.8], tint: [0x6a5654, 0x504246] }, { of: T('mg_DeadTree_', 1, 5), n: 13, r: [7, 18], h: [3, 6], tint: [0x4a3a3a], arc: 6.28, sides: true }, { of: PEBBLES, n: 40, r: [2, 10], h: [0.08, 0.22], tint: [0x6a5a58], shadow: false }, { of: ROCKS, n: 16, r: [48, 80], h: [9, 17], tint: [0x7a4a44], arc: 3, shadow: false }, { of: ['hw_ribcage', 'hw_skull'], n: 4, r: [5, 9], h: [0.5, 1] }],
    air: [{ kind: 'embers', rate: 1.2 }, { kind: 'ash' }],
    lamps: [{ at: [0, 1, 9], color: 0xff6020, power: 2, range: 14, flicker: 0.1 }],
  },
  keep: {
    mood: { sun: 0x9a80e0, sunPower: 0.9, sunDir: [0.5, -1, 0.3], sky: 0x7a68a8, ground: 0x2c2040, ambient: 0.62, fog: 0x1a1030, fogNear: 10, fogFar: 36, exposure: 1.2, contrast: 1.2, bloom: 0.5, vignette: 2.8, saturation: 6, shadowSpan: 10 },
    floor: 'slabs', tones: [0x7a7090, 0x605880, 0x504870], dust: 0x8a80a0,
    strew: [{ of: ['dg_rubble_half', 'dg_crates_stacked', 'dg_barrel_large'], n: 6, r: [5.6, 7.4], h: [0.7, 1.1] }],
    air: [{ kind: 'motes', color: 0xc080ff }, { kind: 'dust' }],
    room: { wall: 0x6a608a, high: 7 }, lamps: braziers(0xb070ff),
    extra: (k) => { colonnade('dg_pillar_decorated', 4.8, 0xb8acd8)(k); for (const x of [-3.6, 0, 3.6]) banner(k, x, 2.2, 10.75, 0x6a2a6e); },
  },
  moor: {
    mood: { sun: 0xc0b8f0, sunPower: 1.2, sunDir: [0.5, -0.9, -0.3], sky: 0x8a80b0, ground: 0x4a4a40, ambient: 0.8, fog: 0x6a6484, fogNear: 9, fogFar: 42, dome: [0x2a2848, 0x7e7098, 0x6a6484], clouds: 0.9, exposure: 1.15, bloom: 0.36, vignette: 2.5, saturation: -4, shadowSpan: 11 },
    floor: 'grass', tones: [0x7a7a58, 0x8a6a80, 0x5a5a4c], hills: 1, dust: 0x9a9080,
    strew: [{ of: GRASS, n: 150, r: [2.4, 12], h: [0.25, 0.6], boost: 1.4, tint: [0xd0a8c8, 0xc8c090], shadow: false }, { of: T('mg_DeadTree_', 1, 5), n: 9, r: [8, 18], h: [3.5, 6], arc: 6.28, sides: true }, { of: ROCKS, n: 12, r: [5.5, 14], h: [0.6, 2.4], tint: [0x9a96a8] }, { of: ['hw_gravestone', 'hw_gravemarker_A', 'hw_grave_B'], n: 6, r: [6, 10], h: [0.7, 1.1] }, { of: ['hx_hills_A', 'hx_hills_B', 'hx_hills_C'], n: 10, r: [34, 50], h: [6, 11], arc: 3, tint: [0x8a80a0], shadow: false }],
    air: [{ kind: 'mist', rate: 2, color: 0x9a94b8 }, { kind: 'motes', color: 0xc8a0e8 }],
  },
  mine: {
    mood: { sun: 0xa8c0e0, sunPower: 0.65, sunDir: [0.35, -1, 0.3], sky: 0x7a86a0, ground: 0x4a3828, ambient: 0.6, fog: 0x141218, fogNear: 9, fogFar: 32, exposure: 1.25, contrast: 1.18, bloom: 0.5, vignette: 2.8, saturation: 8, shadowSpan: 10 },
    floor: 'dirt', tones: [0x86766a, 0x6a6064, 0x4c4448], hills: 1.4, dust: 0x9a8c7c,
    strew: [{ of: ROCKS, n: 26, r: [8.5, 13], h: [2.6, 6], tint: [0x8a8084, 0x7a7470], arc: 4.4, sink: 0.6 }, { of: CRYSTALS, n: 12, r: [5.6, 9.5], h: [0.5, 1.6], glow: 0x50c8f0, arc: 4.2, tilt: 0.4 }, { of: ['hx_resource_stone', 'mv_Crate', 'dg_barrel_large', 'hx_pallet'], n: 7, r: [5.4, 8], h: [0.6, 1] }, { of: PEBBLES, n: 40, r: [2, 9], h: [0.08, 0.22], tint: [0xa09890], shadow: false }],
    air: [{ kind: 'dust', rate: 2 }, { kind: 'motes', color: 0x8ad8f0 }],
    lamps: [{ at: [-3.5, 2.3, 3.6], color: 0xffa050, power: 2, range: 10, flicker: 0.08 }, { at: [3.5, 2.3, 3.6], color: 0xffa050, power: 2, range: 10, flicker: 0.08 }],
    extra: (k) => {
      const wood = k.mat(0x7a5434);
      const beam = (x: number, y: number, z: number, w: number, h: number, d: number) => { const b = B.MeshBuilder.CreateBox('beam', { width: w, height: h, depth: d }, scene); b.material = wood; b.position.set(x, y, z); b.parent = k.root; b.receiveShadows = true; shadows.addShadowCaster(b); };
      for (const z of [3.6, 8.2]) { for (const x of [-3.9, 3.9]) beam(x, 2.2, z, 0.35, 4.4, 0.35); beam(0, 4.5, z, 8.6, 0.4, 0.45); }
      for (const x of [-3.5, 3.5]) k.put('hw_lantern_hanging', x, 3.6, 0.7, { y: 2 });
      for (const x of [-0.42, 0.42]) beam(x * 1.2, 0.09, 4, 0.08, 0.1, 18);
      for (let z = -3; z < 12; z += 0.9) beam(0, 0.03, z, 1.7, 0.08, 0.22);
    },
  },
  snow: {
    mood: { sun: 0xfff0e0, sunPower: 1.5, sunDir: [0.6, -0.8, 0.3], sky: 0xb0ccf4, ground: 0x8a9cc8, ambient: 0.9, fog: 0xa8bcdc, fogNear: 14, fogFar: 62, dome: [0x3c5a9a, 0x9cb8e4, 0xc8d8ec], clouds: 0.8, exposure: 0.98, contrast: 1.15, bloom: 0.26, vignette: 1.9, saturation: 4, shadowSpan: 11, shadowDark: 0.4 },
    floor: 'snow', tones: [0xe8f0fc, 0xc8d8f0, 0xb8cce8], hills: 1.2, dust: 0xf0f6ff,
    strew: [{ of: T('np_PineTree_Snow_', 1, 5), n: 26, r: [9, 24], h: [4, 7.5], arc: 6.28, sides: true }, { of: T('np_Rock_Snow_', 1, 7), n: 14, r: [5.5, 14], h: [0.5, 2] }, { of: T('np_Bush_Snow_', 1, 2), n: 10, r: [5, 11], h: [0.5, 0.9] }, { of: ['np_TreeStump_Snow', 'np_WoodLog_Snow'], n: 4, r: [5, 8], h: [0.5, 0.7] }, { of: T('np_Rock_Snow_', 1, 7), n: 18, r: [50, 84], h: [9, 18], tint: [0xe8f0ff], arc: 3, shadow: false }],
    air: [{ kind: 'snow', rate: 1.4 }],
  },
  ice: {
    mood: { sun: 0xd8ecff, sunPower: 0.95, sunDir: [0.35, -1, 0.35], sky: 0x8cb8ec, ground: 0x4a70a0, ambient: 0.74, fog: 0x18304e, fogNear: 10, fogFar: 34, exposure: 1.12, contrast: 1.18, bloom: 0.5, vignette: 2.5, saturation: 8, shadowSpan: 10, shadowDark: 0.3 },
    floor: 'mirror', tones: [0x9cc4e8, 0x88b0dc, 0x6890c4], hills: 1.4, dust: 0xe8f6ff,
    strew: [
      { of: ROCKS, n: 26, r: [8.5, 13], h: [2.8, 6.5], tint: [0x9cc8f0, 0x80b0e0, 0xb8dcf8], arc: 4.4, sink: 0.6 },
      { of: T('np_Rock_Snow_', 1, 7), n: 12, r: [5, 9], h: [0.4, 1.2] },
      { of: CRYSTALS, n: 16, r: [5.4, 9.5], h: [0.8, 2.8], tint: [0xb0e0ff], glow: 0x3890d8, arc: 4.4, tilt: 0.3 },
    ],
    air: [{ kind: 'sparkle', rate: 1.2 }, { kind: 'mist', rate: 1, color: 0x90b8e8 }],
    lamps: [
      { at: [-3.8, 1.8, 4.6], color: 0x60c0ff, power: 1.7, range: 11 },
      { at: [4, 1.6, 5], color: 0x90a0ff, power: 1.4, range: 11 },
    ],
    shafts: { color: 0xc8e8ff, n: 4, alpha: 0.24 },
    extra: (k) => {
      const m = k.mat(0xa8d4f8, 0x183858, 0.86);
      m.specularColor = hex(0xffffff);
      for (let i = 0; i < 52; i++) {
        const a = k.r() * Math.PI * 2, d = lerp(4.8, 13, k.r()), len = lerp(0.8, 4.4, k.r());
        const c = B.MeshBuilder.CreateCylinder('icicle', { height: len, diameterTop: len * 0.24, diameterBottom: 0.01, tessellation: 6, subdivisions: 1 }, scene);
        c.convertToFlatShadedMesh();
        c.material = m;
        c.position.set(Math.sin(a) * d, 8.4 - len / 2 + k.r(), Math.cos(a) * d + 1);
        c.parent = k.root;
      }
    },
  },
  deep: {
    mood: { sun: 0x80f0e0, sunPower: 0.9, sunDir: [0.3, -1, 0.3], sky: 0x58b0a8, ground: 0x184048, ambient: 0.7, fog: 0x0a2c34, fogNear: 9, fogFar: 34, exposure: 1.2, contrast: 1.18, bloom: 0.55, vignette: 2.6, saturation: 12, shadowSpan: 10 },
    floor: 'slabs', tones: [0x6aa098, 0x4a8a78, 0x2c5a60], hills: 0.6, dust: 0x70c0b0,
    strew: [{ of: ROCKS, n: 18, r: [8.5, 13], h: [2.4, 5.5], tint: [0x5a9090, 0x487a84], arc: 4.4, sink: 0.5 }, { of: ['mg_Fern_1', 'mg_Plant_7_Big'], n: 34, r: [3.8, 9], h: [0.5, 1.3], tint: [0x50e0c0, 0xe07090, 0x60b0e0], shadow: false }, { of: CRYSTALS, n: 7, r: [5.6, 9], h: [0.6, 1.5], glow: 0x40f0c8, tilt: 0.3, arc: 4 }, { of: ['dg_rubble_large', 'dg_rubble_half'], n: 4, r: [5.4, 7.5], h: [0.6, 1.1], tint: [0x70a8a0] }],
    air: [{ kind: 'bubbles', rate: 1.6 }, { kind: 'motes', color: 0x80ffe0 }],
    lamps: [{ at: [-3.8, 1.6, 4.6], color: 0x30f0c0, power: 1.7, range: 10 }, { at: [4, 1.4, 5], color: 0x40a0ff, power: 1.6, range: 10 }],
    shafts: { color: 0x90fff0, n: 4, alpha: 0.24 },
    extra: (k) => { for (const [x, z, h] of [[-5, 2.5, 4.4], [5, 3.5, 2.2], [-3, 9, 4.4], [2.6, 9, 4.4]]) k.put(h < 3 ? 'dg_pillar' : 'dg_pillar_decorated', x, z, h, { tint: 0x80b8b0 }); },
  },
  kiln: {
    mood: { sun: 0xffc890, sunPower: 1.7, sunDir: [0.6, -0.65, -0.35], sky: 0xc898a8, ground: 0x7a5a50, ambient: 0.8, fog: 0xa06a6a, fogNear: 14, fogFar: 64, dome: [0x3a2a54, 0xe08a60, 0xa06a6a], clouds: 0.8, exposure: 1.08, bloom: 0.4, vignette: 2.2, saturation: 6, shadowSpan: 11 },
    floor: 'sand', tones: [0xccb498, 0xb09480, 0x94786c], hills: 1.2, dust: 0xd8c0a0,
    strew: [{ of: ROCKS, n: 18, r: [6, 16], h: [0.6, 3], tint: [0xb09484, 0x8a7068] }, { of: T('np_Cactus_', 1, 3), n: 8, r: [6, 13], h: [0.8, 1.8] }, { of: PEBBLES, n: 40, r: [2, 10], h: [0.08, 0.22], tint: [0xc0a890], shadow: false }, { of: CRYSTALS, n: 6, r: [6, 10], h: [0.5, 1.2], glow: 0xff9040, tilt: 0.4 }, { of: ROCKS, n: 16, r: [48, 80], h: [8, 16], tint: [0xb07a70], arc: 3, shadow: false }],
    air: [{ kind: 'embers', rate: 0.8 }, { kind: 'dust', rate: 1.5 }],
  },
  forge: {
    mood: { sun: 0xff9060, sunPower: 0.8, sunDir: [0.4, -1, 0.3], sky: 0xa06050, ground: 0x6a2412, ambient: 0.65, fog: 0x2a0e0a, fogNear: 9, fogFar: 34, exposure: 1.2, contrast: 1.2, bloom: 0.6, vignette: 2.7, saturation: 10, shadowSpan: 10 },
    floor: 'slabs', tones: [0x8a6a5c, 0x6a4a44, 0x4a302c], dust: 0xa08070,
    strew: [{ of: ROCKS, n: 14, r: [8.5, 12], h: [2, 5], tint: [0x6a4840], arc: 4.2, sink: 0.5 }, { of: ['mv_Cauldron', 'hx_resource_stone', 'dg_barrel_large', 'hx_weaponrack'], n: 7, r: [5.4, 7.6], h: [0.8, 1.2] }],
    air: [{ kind: 'embers', rate: 2.2 }],
    lamps: [{ at: [-4.2, 0.8, 4], color: 0xff6020, power: 2.4, range: 11, flicker: 0.1 }, { at: [4.2, 0.8, 4], color: 0xff7028, power: 2.4, range: 11, flicker: 0.1 }],
    extra: (k) => {
      colonnade('dg_pillar', 4.6, 0xb08878)(k);
      const lava = k.mat(0x000000, 0xff6a18);
      for (const x of [-3.9, 3.9]) { const b = B.MeshBuilder.CreateGround('lava', { width: 0.9, height: 22 }, scene); b.material = lava; b.position.set(x, 0.03, 3); b.parent = k.root; }
    },
  },
  mirror: {
    mood: { sun: 0xd0e8ff, sunPower: 1.1, sunDir: [0.4, -1, 0.3], sky: 0x9cc0e8, ground: 0x40587a, ambient: 0.8, fog: 0x20304c, fogNear: 10, fogFar: 40, exposure: 1.15, bloom: 0.55, vignette: 2.3, saturation: 2, shadowSpan: 10 },
    floor: 'mirror', tones: [0x9ab4d0, 0x86a4c8, 0x607ca4], dust: 0xd8ecff,
    strew: [{ of: CRYSTALS, n: 14, r: [5.6, 9], h: [0.7, 2.4], glow: 0xa8dcff, tilt: 0.35, arc: 4.2 }],
    air: [{ kind: 'sparkle', rate: 1.6 }],
    room: { wall: 0x88a4c8, high: 7 }, lamps: [{ at: [-4, 2, 4.5], color: 0x80c8ff, power: 1.8, range: 11 }, { at: [4, 2, 4.5], color: 0xc0a8ff, power: 1.6, range: 11 }],
    extra: (k) => {
      colonnade('dg_column', 4.8, 0xd8ecff)(k);
      const glass = k.mat(0x587ca8, 0x5a88b8, 0.75);
      glass.specularColor = hex(0xffffff);
      for (const x of [-3.5, 0, 3.5]) { const p = B.MeshBuilder.CreatePlane('pane', { width: 2, height: 4 }, scene); p.material = glass; p.position.set(x, 2.5, 10.3); p.parent = k.root; }
    },
    shafts: { color: 0xd0ecff, n: 4, alpha: 0.2 },
  },
  vale: {
    mood: { sun: 0xffc080, sunPower: 1.6, sunDir: [0.6, -0.6, -0.4], sky: 0xa08ab8, ground: 0x6a4a34, ambient: 0.78, fog: 0x8a6474, fogNear: 12, fogFar: 56, dome: [0x26284e, 0xc07a70, 0x8a6474], clouds: 0.8, stars: 0.4, exposure: 1.1, bloom: 0.42, vignette: 2.3, saturation: 10, shadowSpan: 11 },
    floor: 'grass', tones: [0xa8883c, 0x8a6a30, 0x6a5430], hills: 1, dust: 0xb89a70,
    strew: [{ of: GRASS, n: 130, r: [2.4, 12], h: [0.22, 0.5], boost: 1.5, tint: [0xffd070, 0xf0a060], shadow: false }, { of: [...T('np_CommonTree_Autumn_', 1, 3), ...T('np_BirchTree_Autumn_', 1, 3)], n: 34, r: [9, 24], h: [4.5, 7], arc: 3.2 }, { of: ['hw_pumpkin_orange', 'hw_pumpkin_yellow', 'hw_pumpkin_orange_jackolantern'], n: 9, r: [4.4, 9], h: [0.35, 0.7] }, { of: ['hw_fence', 'hw_fence_broken'], n: 7, r: [7, 9], h: [0.8, 1], arc: 3.4 }, { of: ['hw_tree_pine_orange_large', 'hw_tree_pine_yellow_large'], n: 12, r: [14, 26], h: [6, 9], arc: 4 }, { of: ['hx_hills_A_trees', 'hx_hills_B', 'hx_hills_C'], n: 10, r: [36, 54], h: [7, 12], tint: [0xc08a70], arc: 3, shadow: false }],
    air: [{ kind: 'leaves', rate: 1.5 }, { kind: 'fireflies', color: 0xffb860 }],
  },
  manor: {
    mood: { sun: 0xffd0a0, sunPower: 0.9, sunDir: [0.5, -1, 0.3], sky: 0xa8707c, ground: 0x4a2a24, ambient: 0.68, fog: 0x240e18, fogNear: 10, fogFar: 36, exposure: 1.2, contrast: 1.16, bloom: 0.5, vignette: 2.6, saturation: 8, shadowSpan: 10 },
    floor: 'planks', tones: [0xa87850, 0x8c6040, 0x6a4430], tile: 5, dust: 0xc0a080,
    strew: [],
    air: [{ kind: 'dust', rate: 2.4 }, { kind: 'motes', color: 0xffd890, rate: 0.8 }],
    room: { wall: 0x7a3440, high: 6.4, brick: 'planks' },
    lamps: braziers(0xffb060, 4.6, 4),
    extra: (k) => {
      for (const x of [-3.7, 0, 3.7]) { k.put('dg_wall_archedwindow_gated', x, 10.2, 3.6, { tint: 0xc0a0a0 }); }
      for (const [n, x, z, h, yaw] of [['fu_shelf_B_large_decorated', -5.6, 2, 2.4, Math.PI / 2], ['fu_cabinet_medium_decorated', 5.6, 2.4, 1.5, -Math.PI / 2], ['fu_armchair', -4.6, 5.6, 1.1, 2.2], ['fu_armchair', 4.6, 6, 1.1, -2.2], ['fu_shelf_B_large_decorated', 5.6, 5.6, 2.4, -Math.PI / 2], ['fu_lamp_standing', 5, -0.4, 1.8, 0], ['fu_table_medium_long', -5.2, -0.6, 0.8, 1.57], ['fu_pictureframe_large_A', -1.85, 9.9, 1.5, Math.PI], ['fu_pictureframe_large_B', 1.85, 9.9, 1.5, Math.PI]] as [string, number, number, number, number][]) k.put(n, x, z, h, { yaw: n.includes('picture') ? 0 : yaw, y: n.includes('picture') ? 2.2 : 0 });
      const rug = B.MeshBuilder.CreateGround('rug', { width: 5.4, height: 9 }, scene);
      rug.material = k.mat(0x5a3236);
      rug.position.set(0, 0.025, 0.4);
      rug.parent = k.root;
      rug.receiveShadows = true;
      const edge = B.MeshBuilder.CreateGround('rug', { width: 5.8, height: 9.4 }, scene);
      edge.material = k.mat(0x9a7c48);
      edge.position.set(0, 0.015, 0.4);
      edge.parent = k.root;
    },
  },
  crypt: {
    mood: { sun: 0x90b0f0, sunPower: 0.8, sunDir: [0.4, -1, 0.3], sky: 0x6a80b0, ground: 0x283048, ambient: 0.62, fog: 0x0e1424, fogNear: 9, fogFar: 34, exposure: 1.22, contrast: 1.18, bloom: 0.55, vignette: 2.8, saturation: 0, shadowSpan: 10 },
    floor: 'slabs', tones: [0x7c88a0, 0x68807c, 0x4a5470], dust: 0x90a0b8,
    strew: [{ of: ['hw_coffin', 'hw_coffin_decorated', 'hw_shrine_candles', 'hw_gravestone', 'hw_plaque_candles'], n: 9, r: [5.4, 7.6], h: [0.7, 1.5] }, { of: ['hw_skull', 'hw_bone_A', 'hw_bone_B', 'hw_skull_candle', 'hw_candle_triple'], n: 14, r: [3.6, 7], h: [0.15, 0.4] }],
    air: [{ kind: 'mist', rate: 1.6, color: 0x7090c0 }, { kind: 'motes', color: 0x90c0ff }],
    room: { wall: 0x68748c, high: 6.6 }, lamps: braziers(0x60a8ff),
    extra: (k) => { colonnade('dg_pillar', 4.6, 0xa8b8d8)(k); k.put('hw_crypt', 0, 9.6, 4, { yaw: Math.PI }); },
  },
  dusk: {
    mood: { sun: 0xc080f0, sunPower: 1, sunDir: [0.5, -0.9, -0.3], sky: 0x8060b0, ground: 0x301c48, ambient: 0.66, fog: 0x1a0c2c, fogNear: 10, fogFar: 44, dome: [0x06040c, 0x4a2058, 0x1a0c2c], stars: 1, exposure: 1.2, contrast: 1.2, bloom: 0.6, vignette: 2.7, saturation: 6, shadowSpan: 10 },
    floor: 'slabs', tones: [0x74649c, 0x584a84, 0x3c3060], dust: 0x9a80c0,
    strew: [{ of: CRYSTALS, n: 12, r: [5.8, 10], h: [0.7, 2.4], glow: 0xb050ff, tilt: 0.4, arc: 4.2 }, { of: ['dg_rubble_large', 'dg_rubble_half'], n: 6, r: [5.4, 8], h: [0.5, 1.2], tint: [0x9080c0] }, { of: ROCKS, n: 12, r: [11, 20], h: [2, 6], tint: [0x504070], arc: 4 }],
    air: [{ kind: 'motes', color: 0xc080ff, rate: 2 }, { kind: 'embers', rate: 0.6, color: 0xc060ff }],
    lamps: braziers(0xa040ff),
    extra: colonnade('dg_pillar_decorated', 5.2, 0xa898d8),
  },
};

// ------------------------------------------------------------------ building

/** The same place under the moon (chapter 5's long night). */
const moonlit = (m: Mood): Mood => {
  const mix = (a: number, b: number, k: number) => parseInt(B.Color3.Lerp(hex(a), hex(b), k).toHexString().slice(1), 16);
  return { ...m, sun: 0xa4baff, sunPower: Math.max(1.1, m.sunPower * 0.62), sky: mix(m.sky, 0x4a66d0, 0.75), ground: mix(m.ground, 0x20284a, 0.6), ambient: Math.max(0.72, m.ambient * 0.78), fog: 0x1c2a58, dome: [0x060a24, 0x32488c, 0x1c2a58], stars: 1, clouds: 0.35, exposure: 1.15, bloom: 0.45, vignette: 2.3, saturation: 4 };
};

export async function buildArena(bg: BattleBg, night = false): Promise<Arena> {
  const def = DEFS[bg] ?? DEFS.field;
  const d: Def = night && def.mood.dome && bg !== 'dusk' ? { ...def, mood: moonlit(def.mood), air: [...(def.air ?? []).filter((a) => a.kind !== 'petals'), { kind: 'fireflies', rate: 1 }] } : def;
  // coloured light on coloured things turns everything one hue: keep the tint of a place mostly in its air
  const pale = (c: number, k: number) => { const q = B.Color3.Lerp(hex(c), B.Color3.White(), k); return parseInt(q.toHexString().slice(1), 16); };
  const mood: Mood = d.mood.dome && bg !== 'dusk' && bg !== 'ash' ? { ...d.mood } : { ...d.mood, sun: pale(d.mood.sun, 0.4), sky: pale(d.mood.sky, 0.45), ground: pale(d.mood.ground, 0.15) };
  const root = new B.TransformNode('arena', scene);
  const r = rng('arena' + bg);
  const own: { dispose(): void }[] = [];
  const off: (() => void)[] = [];
  const myLamps: Lamp[] = [];
  const mats = new Map<string, B.StandardMaterial>();
  const mat = (color: number, glow = 0, alpha = 1) => {
    const key = `${color}/${glow}/${alpha}`;
    let m = mats.get(key);
    if (!m) {
      m = new B.StandardMaterial('set', scene);
      m.diffuseColor = hex(color);
      m.emissiveColor = hex(glow);
      m.specularColor = B.Color3.Black();
      m.alpha = alpha;
      m.maxSimultaneousLights = 5;
      mats.set(key, m);
      own.push(m);
    }
    return m;
  };

  // ---- the ground: one grid, coloured by noise, rising away from the fight
  const N = 72;
  const span = 110;
  const gm = new B.Mesh('floor', scene);
  {
    const n1 = noise2(3);
    const pos: number[] = [];
    const col: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const [c0, c1, c2] = d.tones.map((c) => (d === def ? hex(c) : B.Color3.Lerp(hex(c), hex(0x1c3064), 0.45)));
    const tile = d.tile ?? 4;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      // finer in the middle
      const w = (t: number) => { const q = t * 2 - 1; return Math.sign(q) * (0.22 * Math.abs(q) + 0.78 * Math.abs(q) ** 2.6) * (span / 2); };
      const x = w(i / N);
      const z = w(j / N) + 2;
      const dist = Math.hypot(x, z - 1);
      const far = Math.max(0, dist - 5.5);
      const y = (d.hills ?? 0) * Math.min(3.2, far * 0.16) * (0.15 + n1(x * 0.16, z * 0.16) * 1.1) * (z < -4 ? 0.3 : 1) + (n1(x * 0.7 + 9, z * 0.7) - 0.5) * 0.05 * (d.hills ? 1 : 0);
      pos.push(x, y, z);
      uv.push(x / tile, z / tile);
      const k = B.Scalar.SmoothStep(0.35, 0.75, n1(x * 0.55 + 20, z * 0.55) * 0.65 + n1(x * 1.7, z * 1.7 + 5) * 0.35);
      const f = B.Scalar.Clamp((dist - 7) / 12, 0, 1);
      const c = B.Color3.Lerp(B.Color3.Lerp(c0, c1, k), c2, f);
      const shade = 0.86 + n1(x * 1.1 + 40, z * 1.1) * 0.24;
      col.push(c.r * shade, c.g * shade, c.b * shade, 1);
      if (i < N && j < N) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
    }
    const vd = new B.VertexData();
    vd.positions = pos;
    vd.indices = idx.reverse();
    vd.colors = col;
    vd.uvs = uv;
    vd.normals = [];
    B.VertexData.ComputeNormals(pos, vd.indices, vd.normals);
    if (vd.normals[1] < 0) { vd.indices = [...vd.indices].reverse(); B.VertexData.ComputeNormals(pos, vd.indices, vd.normals); }
    vd.applyToMesh(gm);
    const m = new B.StandardMaterial('floor', scene);
    m.diffuseTexture = paintFloor(d.floor);
    m.specularColor = d.floor === 'mirror' ? hex(0x8090a8) : hex(0x080808);
    m.specularPower = d.floor === 'mirror' ? 60 : 10;
    m.maxSimultaneousLights = 5;
    gm.material = m;
    gm.receiveShadows = true;
    gm.parent = root;
    gm.isPickable = false;
    own.push(m.diffuseTexture, m);
  }
  const n1 = noise2(3);
  const groundAt = (x: number, z: number) => {
    const dist = Math.hypot(x, z - 1);
    return (d.hills ?? 0) * Math.min(3.2, Math.max(0, dist - 5.5) * 0.16) * (0.15 + n1(x * 0.16, z * 0.16) * 1.1) * (z < -4 ? 0.3 : 1);
  };

  // ---- props as thin instances, one mesh per model part
  interface Slot { m: number[]; c: number[]; glow?: number; shadow: boolean }
  const slots = new Map<string, Slot>();
  const waits: Promise<void>[] = [];
  const kit: Kit = {
    root, r, mat, off,
    put(name, x, z, h, o = {}) {
      waits.push(prop(name).then((p) => {
        const size = Math.max(0.01, p.max.y - p.min.y);
        const s = h / size;
        const w = s * (o.wide ?? 1);
        const M = B.Matrix.Translation(0, -p.min.y, 0)
          .multiply(B.Matrix.Compose(new B.Vector3(w, s, w), B.Quaternion.RotationYawPitchRoll(o.yaw ?? 0, o.tilt ?? 0, 0), V(x, (o.y ?? 0) + groundAt(x, z), z)));
        const key = `${name}|${o.glow ?? ''}|${o.shadow === false ? 0 : 1}`;
        let q = slots.get(key);
        if (!q) slots.set(key, (q = { m: [], c: [], glow: o.glow, shadow: o.shadow !== false }));
        q.m.push(...M.asArray());
        const t = hex(o.tint ?? 0xffffff).scale(o.boost ?? 1);
        if (d !== def && LEAVES.test(name)) t.multiplyInPlace(MOONLEAF);
        q.c.push(t.r, t.g, t.b, 1);
      }).catch(() => undefined));
    },
    lamp(l) {
      const q: Lamp = { pos: V(...l.at), color: hex(l.color), power: l.power, range: l.range ?? 9, flicker: l.flicker };
      lamps.add(q);
      myLamps.push(q);
      if (!l.fire) return;
      // a bowl of fire on a stand
      const st = B.MeshBuilder.CreateCylinder('stand', { height: l.at[1] - 0.25, diameterTop: 0.1, diameterBottom: 0.3, tessellation: 8 }, scene);
      st.position.set(l.at[0], (l.at[1] - 0.25) / 2, l.at[2]);
      const bowl = B.MeshBuilder.CreateCylinder('bowl', { height: 0.26, diameterTop: 0.62, diameterBottom: 0.26, tessellation: 10 }, scene);
      bowl.position.set(l.at[0], l.at[1] - 0.2, l.at[2]);
      for (const m of [st, bowl]) { m.material = mat(0x4a4450); m.parent = root; shadows.addShadowCaster(m); }
      let left = 0;
      off.push(onTick((dt) => {
        left -= dt;
        if (left > 0) return;
        left = 45;
        const a = r() * 6.3;
        puff({ pos: V(l.at[0] + Math.cos(a) * 0.13, l.at[1] - 0.02, l.at[2] + Math.sin(a) * 0.13), vel: V(0, lerp(0.7, 1.5, r()), 0), life: lerp(300, 560, r()), size: 0.42, size1: 0.08, color: l.color, tex: 'flame', power: 1.5 });
      }));
    },
  };

  for (const s of d.strew) {
    let tries = 0;
    for (let i = 0; i < s.n && tries < 4000; tries++) {
      const arc = s.arc ?? Math.PI * 2;
      const a = (r() - 0.5) * arc;
      const dist = lerp(s.r[0], s.r[1], Math.sqrt(r()));
      const h = lerp(s.h[0], s.h[1], r());
      const x = Math.sin(a) * dist;
      const z = Math.cos(a) * dist + 0.8;
      // keep the camera's side clear of anything tall, and the middle of the view open where asked
      if (dist < 15 && h > 0.6 && z < -1 && Math.abs(x) < 7.5) continue;
      if (h > 0.35 && z < -3.5 && Math.abs(x) < 3.5) continue;
      if (s.sides && z > 0 && Math.abs(x) < 3.4 + z * 0.13) continue;
      i++;
      kit.put(s.of[Math.floor(r() * s.of.length)], x, z, h, { yaw: r() * 6.28, tint: s.tint?.[Math.floor(r() * s.tint.length)], glow: s.glow, boost: s.boost, y: -(s.sink ?? 0.02), tilt: s.tilt ? (r() - 0.5) * 2 * s.tilt : 0, shadow: s.shadow !== false && dist < 14 });
    }
  }
  for (const l of d.lamps ?? []) kit.lamp(l);

  if (d.room) {
    const t = paintFloor(d.room.brick ?? 'brick');
    t.uScale = 5;
    t.vScale = d.room.high / 4;
    const m = new B.StandardMaterial('wall', scene);
    m.diffuseTexture = t;
    m.diffuseColor = hex(pale(d.room.wall, 0)).scale(0.6).add(new B.Color3(0.4, 0.4, 0.4).scale(hex(d.room.wall).toLuminance()));
    m.specularColor = B.Color3.Black();
    m.maxSimultaneousLights = 5;
    m.backFaceCulling = false;
    own.push(t, m);
    const H = d.room.high;
    for (const [x, z, yaw, w] of [[0, 11, 0, 20], [-7, 2, -Math.PI / 2, 20], [7, 2, Math.PI / 2, 20]]) {
      const p = B.MeshBuilder.CreatePlane('wall', { width: w, height: H }, scene);
      p.material = m;
      p.position.set(x, H / 2, z);
      p.rotation.y = yaw;
      p.parent = root;
      p.receiveShadows = true;
      const trim = B.MeshBuilder.CreateBox('trim', { width: w, height: 0.35, depth: 0.3 }, scene);
      trim.material = mat(d.room.wall);
      trim.position.set(x, 0.17, z);
      trim.rotation.y = yaw;
      trim.parent = root;
    }
  }
  if (d.shafts) {
    const t = new B.DynamicTexture('shaft', { width: 64, height: 128 }, scene, true);
    const g = t.getContext() as CanvasRenderingContext2D;
    const im = g.createImageData(64, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) {
      const u = 1 - Math.abs(x / 31.5 - 1);
      const v = Math.min(1, (y / 127) * 6) * (1 - y / 127) ** 0.8;
      const a = u * u * (3 - 2 * u) * v * 255;
      im.data.set([255, 255, 255, a], (y * 64 + x) * 4);
    }
    g.putImageData(im, 0, 0);
    t.update();
    t.hasAlpha = true;
    const m = new B.StandardMaterial('shaft', scene);
    m.opacityTexture = t;
    m.emissiveColor = hex(d.shafts.color);
    m.disableLighting = true;
    m.alphaMode = B.Engine.ALPHA_ADD;
    m.backFaceCulling = false;
    m.disableDepthWrite = true;
    m.alpha = d.shafts.alpha ?? 0.2;
    m.fogEnabled = false;
    own.push(t, m);
    for (let i = 0; i < d.shafts.n; i++) {
      const p = B.MeshBuilder.CreatePlane('shaft', { width: lerp(1.6, 3, r()), height: 10 }, scene);
      p.material = m;
      p.position.set(lerp(-5, 5, (i + 0.5) / d.shafts.n) + (r() - 0.5), 4.4, lerp(2.5, 8, r()));
      p.rotation.z = -0.32;
      p.parent = root;
      p.isPickable = false;
      p.alphaIndex = 800;
      const px = p.position.x;
      const ph = r() * 9;
      off.push(onTick(() => { p.position.x = px + Math.sin(clock.now / 4000 + ph) * 0.25; p.visibility = 0.8 + 0.2 * Math.sin(clock.now / 1700 + ph); }));
    }
  }
  d.extra?.(kit);
  await Promise.all(waits);

  for (const [key, s] of slots) {
    const p = await prop(key.split('|')[0]);
    for (const part of p.parts) {
      const m = new B.Mesh('prop', scene);
      part.geo.applyToMesh(m);
      if (s.glow !== undefined) {
        const g = part.mat.clone('glow') as B.StandardMaterial;
        g.emissiveColor = hex(s.glow).scale(0.32);
        g.diffuseColor = B.Color3.Lerp(g.diffuseColor, hex(s.glow), 0.6);
        g.emissiveFresnelParameters = new B.FresnelParameters({ leftColor: B.Color3.Lerp(hex(s.glow), B.Color3.White(), 0.35), rightColor: hex(s.glow).scale(0.3), power: 1.6, bias: 0.1 });
        g.emissiveColor = B.Color3.White();
        g.specularColor = hex(0x606060);
        m.material = g;
        own.push({ dispose: () => g.dispose(false, false) });
      } else m.material = part.mat;
      m.parent = root;
      m.isPickable = false;
      m.receiveShadows = true;
      m.thinInstanceSetBuffer('matrix', new Float32Array(s.m), 16, true);
      m.thinInstanceSetBuffer('color', new Float32Array(s.c), 4, true);
      m.thinInstanceRefreshBoundingInfo(false);
      if (s.shadow) shadows.addShadowCaster(m, false);
    }
  }

  setMood(mood);
  const area = { center: V(0, 0, 1.5), size: [13, 5.5, 13] as [number, number, number] };
  for (const a of d.air) off.push(ambient(a.kind, { ...area, rate: a.rate, color: a.color }));

  const sun0 = sun.diffuse.clone();
  const sky0 = skyLight.diffuse.clone();
  const fog0 = scene.fogColor.clone();
  return {
    root, mood, dust: d.dust,
    tide(v) {
      const c = v > 0 ? hex(0xffc860) : hex(0x7a30d8);
      const k = Math.min(1, Math.abs(v));
      sun.diffuse = B.Color3.Lerp(sun0, c, k * 0.5);
      sun.intensity = d.mood.sunPower * (1 + (v > 0 ? 0.3 : -0.25) * k);
      skyLight.diffuse = B.Color3.Lerp(sky0, c, k * 0.3);
      scene.fogColor = B.Color3.Lerp(fog0, c.scale(0.7), k * 0.25);
    },
    dispose() {
      off.forEach((f) => f());
      myLamps.forEach((l) => lamps.delete(l));
      for (const m of root.getChildMeshes()) shadows.removeShadowCaster(m, false);
      root.dispose(false, false);
      own.forEach((x) => x.dispose());
    },
  };
}
