/** How each kind of place looks: its light, its grounds, its walls, its water and what hangs in the air. */
import type { MapDef } from '@game/data/maps';
import type { Mood } from '../engine';
import type { Air } from '../fx';
import type { MatName } from './kit';
import type { GroundKind } from './land';
import type { Liquid } from './placemat';
import type { Tex } from './textures';

export interface WallStyle {
  mat: MatName;
  color: number;
  /** the cut top of the wall */
  top: number;
  /** boards along the foot and the top, and posts */
  trim: number;
  trimMat?: MatName;
  /** the lower half, if clad */
  dado?: { mat: MatName; color: number };
  high: number;
  uv?: number;
  /** windows let into the far walls: pane colour */
  window?: number;
  /** battlements along the top */
  crenel?: boolean;
}
export interface Style {
  mood: Mood;
  liquid?: Liquid;
  /** the ground reflects light a little */
  shiny?: number;
  rock?: number;
  rockTop?: number;
  rockTex?: Tex;
  rockHigh?: number;
  wall?: WallStyle;
  air: { kind: Air; rate?: number; color?: number }[];
  /** carried by the party in the dark */
  lantern?: { color: number; power: number; range: number };
  /** high above the ground: no land around the floor, only sky below (sky.ts) */
  aloft?: boolean;
  /** colour of the crystals growing here */
  crystal?: number;
  /** grounds painted another way here than elsewhere */
  /** leaves by moonlight, on a map that is always dark */
  moonlit?: boolean;
  kinds?: Record<string, Partial<GroundKind>>;
}

const G = (tex: Tex, color: number, z: number, o: Partial<GroundKind> = {}): GroundKind => ({ tex, color, z, ...o });
/** Every ground the maps use (names from the game's legend). */
export const KINDS: Record<string, GroundKind> = {
  water: G('sand', 0xb0a070, 0),
  lava: G('dirt', 0x4a2c28, 0),
  bog: G('dirt', 0x585a3a, 1, { color2: 0x6a7040, loose: true }),
  grass: G('grass', 0x84bc58, 2, { color2: 0xb0cc60, scale: 3.4 }),
  grass2: G('grass', 0x68a44c, 3, { color2: 0x8cb858, scale: 3 }),
  flowers: G('grass', 0x86c850, 3, { color2: 0xb8dc60, scale: 3 }),
  forest: G('grass', 0x4c8c38, 3, { color2: 0x3c7430, scale: 3 }),
  mountain: G('dirt', 0x9c968c, 3, { color2: 0x7c9a5a, scale: 3 }),
  moor: G('grass', 0x7e7c58, 2, { color2: 0x90707e, scale: 3.4 }),
  moor2: G('grass', 0x6a6c50, 3, { color2: 0x846478, scale: 3 }),
  moorwood: G('grass', 0x5c5c48, 3, { color2: 0x4c4c44, scale: 3 }),
  moorpeak: G('dirt', 0x6a6472, 3),
  ash: G('dirt', 0x86766e, 2, { color2: 0x5e5254, scale: 4 }),
  ashpeak: G('dirt', 0x6e5c58, 3),
  snow: G('snow', 0xeef4ff, 2, { color2: 0xc8daf4, scale: 5 }),
  snow2: G('snow', 0xd4e2f6, 3, { color2: 0xb8cce8, scale: 4 }),
  ice: G('ice', 0xc4e4f8, 4, { color2: 0x8cc4ec, scale: 5 }),
  sand: G('sand', 0xecd8a0, 4, { color2: 0xf8ecc0, scale: 4 }),
  sand2: G('sand', 0xd8c08a, 5, { color2: 0xc8ae78, scale: 4 }),
  kiln: G('dirt', 0xc08a64, 2, { color2: 0x9a644a, scale: 4 }),
  kiln2: G('dirt', 0xa87050, 3, { color2: 0x86543e, scale: 4 }),
  glasswood: G('dirt', 0x9a7a70, 3, { color2: 0x5a8a8a, scale: 4 }),
  glasspeak: G('dirt', 0x8a7a80, 3),
  slag: G('rock', 0x6c5450, 2, { color2: 0x8a4a34, scale: 4 }),
  vale: G('grass', 0xb0a04a, 2, { color2: 0xd09840, scale: 3.4 }),
  vale2: G('grass', 0x9a8c40, 3, { color2: 0xc07838, scale: 3 }),
  valeflowers: G('grass', 0xb8a850, 3, { color2: 0xe0b050, scale: 3 }),
  path: G('dirt', 0xd8b482, 6, { color2: 0xe8cc9c, scale: 3 }),
  lamplit: G('sand', 0xffe8a0, 7, { color2: 0xffffff, scale: 4 }),
  cave: G('rock', 0x8a84a0, 2, { color2: 0x6c8a84, scale: 4 }),
  caveTop: G('rock', 0x3a3650, 1, { scale: 4 }),
  stone: G('slabs', 0xc4bcae, 6, { color2: 0xa8b098, hard: true, scale: 4 }),
  stoneDark: G('slabs', 0x7c7690, 6, { color2: 0x5c5876, hard: true, scale: 4 }),
  wood: G('planks', 0xc88a54, 6, { hard: true, scale: 4 }),
  parquet: G('planks', 0xa0603c, 6, { hard: true, scale: 3 }),
  dock: G('planks', 0xb08a60, 8, { hard: true, scale: 3, rim: 0x5a3c26 }),
  bridgeH: G('planks', 0xb8905e, 8, { hard: true, scale: 3 }),
  bridgeV: G('planks', 0xb8905e, 8, { hard: true, scale: 3 }),
  carpet: G('cloth' as Tex, 0xb02c3c, 9, { hard: true, scale: 2, rim: 0xe8c060 }),
  sunken: G('slabs', 0x6ca8a0, 6, { color2: 0x4a8a78, hard: true, scale: 4 }),
  forgeFloor: G('slabs', 0x8c6a60, 6, { color2: 0xa85a3a, hard: true, scale: 4 }),
  glassFloor: G('mirror', 0xb0bce4, 6, { color2: 0xd8c0f0, hard: true, scale: 6 }),
  crypt: G('slabs', 0x8c94a0, 6, { color2: 0x6a7c80, hard: true, scale: 4 }),
  duskFloor: G('mirror', 0x5c5480, 6, { color2: 0x3c3460, hard: true, scale: 6 }),
  dark: G('dirt', 0x1a1622, 1),
};

const DAY: Mood = { sun: 0xfff0cc, sunPower: 2.15, sunDir: [0.5, -0.95, 0.5], sky: 0xb8d6ff, ground: 0x8a9a60, ambient: 0.92, fog: 0xc4e0f4, fogNear: 30, fogFar: 90, dome: [0x3a7edc, 0xaed8fa, 0xe4f0e0], clouds: 1, exposure: 1.04, contrast: 1.16, bloom: 0.22, vignette: 1.5, saturation: 4, shadowSpan: 13, shadowDark: 0.28 };
const NIGHT: Mood = { ...DAY, sun: 0x8ca8ff, sunPower: 0.88, sky: 0x4260c4, ground: 0x242c50, ambient: 0.6, fog: 0x1a2450, dome: [0x0a1030, 0x24346c, 0x1a2450], stars: 1, clouds: 0.3, exposure: 1.2, bloom: 0.45, vignette: 2.6, saturation: -6 };
/** Snow throws the moonlight back: paler, less blue, or it turns violet. */
const NIGHT_SNOW: Partial<Mood> = { sun: 0xc4d4f4, sunPower: 0.8, sky: 0x7088b8, ground: 0x4a5880, ambient: 0.56, fog: 0x24345c, saturation: -6 };
const mixed = (a: number, b: number, k: number) => [16, 8, 0].reduce((v, i) => v | (Math.round(((a >> i) & 255) * (1 - k) + ((b >> i) & 255) * k) << i), 0);
/** the Vesper Vale keeps the last of its autumn glow */
const NIGHT_VALE: Partial<Mood> = { sun: 0xf0c8b8, sunPower: 1.25, sky: 0x8a78b8, ground: 0x6a5048, ambient: 0.74, fog: 0x3a2c58, dome: [0x1a1440, 0x6a4478, 0x3a2c58] };
const CAVE: Mood = { sun: 0xb8c8f0, sunPower: 0.95, sunDir: [0.4, -1, 0.35], sky: 0x8a9ccc, ground: 0x4a3c5c, ambient: 0.62, fog: 0x0e1024, fogNear: 26, fogFar: 52, exposure: 1.2, contrast: 1.18, bloom: 0.55, vignette: 2.8, saturation: 10, shadowSpan: 12, shadowDark: 0.22 };
const ROOM: Mood = { sun: 0xffdca8, sunPower: 1.45, sunDir: [0.55, -1, 0.5], sky: 0xffe2c0, ground: 0x8a6048, ambient: 0.72, fog: 0x120c14, fogNear: 60, fogFar: 120, exposure: 1.08, contrast: 1.14, bloom: 0.2, vignette: 2.4, saturation: 8, shadowSpan: 9, shadowDark: 0.3 };
const HALL: Mood = { ...CAVE, sun: 0xffecd0, sunPower: 1.5, sky: 0xb8c4e8, ground: 0x7a7080, ambient: 0.75, fog: 0x14141e, bloom: 0.36, vignette: 2.3, exposure: 1.1 };

const INN: WallStyle = { mat: 'plaster', color: 0xf2dcb4, top: 0x4a3024, trim: 0x7a4c2c, trimMat: 'wood', dado: { mat: 'wood', color: 0xa8703f }, high: 2.1, window: 0xffe9b0 };
const TOWER: WallStyle = { mat: 'brick', color: 0xc8c0b4, top: 0x5c5a66, trim: 0x9a98a4, trimMat: 'stone', high: 2.3, uv: 0.4, window: 0xb8dcff };
const KEEP: WallStyle = { mat: 'brick', color: 0x8078a0, top: 0x2e2a40, trim: 0x565074, trimMat: 'stone', high: 2.3, uv: 0.4 };
const WATER: Liquid = { kind: 'water', deep: 0x1c5cae, shallow: 0x58bcd8 };
const LAVA: Liquid = { kind: 'lava', deep: 0xffa060, shallow: 0xffc060 };

type S = Partial<Style> & { m?: Partial<Mood> };
/** Places with a look of their own, on top of their kind and theme (filled by src/marks/). */
export const PLACES: Record<string, S> = {};
const THEME: Record<string, S> = {
  ash: { m: { sun: 0xffb070, sunPower: 1.75, sky: 0xc08a80, ground: 0x6a3a30, ambient: 0.85, fog: 0x8a4a3a, fogNear: 28, fogFar: 80, dome: [0x3a1a24, 0xd0582c, 0x7a3426], bloom: 0.4, vignette: 2.1 }, air: [{ kind: 'embers', rate: 0.6 }, { kind: 'ash' }], liquid: LAVA },
  moor: { m: { sun: 0xd0c8f4, sunPower: 1.4, sky: 0x9a90c0, ground: 0x5a5a4c, ambient: 0.82, fog: 0x7a7494, fogNear: 24, fogFar: 62, vignette: 2.2, saturation: 0 }, air: [{ kind: 'mist', rate: 1.6, color: 0x9a94b8 }, { kind: 'motes', color: 0xc8a0e8, rate: 0.5 }], liquid: { ...WATER, deep: 0x3a4a5a, shallow: 0x6a7a7c } },
  snow: { m: { sun: 0xffe8d0, sunPower: 1.35, sky: 0xa8c4f4, ground: 0x8898c8, ambient: 0.68, fog: 0xc0d0ea, fogNear: 26, fogFar: 74, exposure: 0.9, saturation: 10, shadowDark: 0.36 }, air: [{ kind: 'snow', rate: 1.2 }], liquid: { ...WATER, deep: 0x2a5a9a, shallow: 0x90d0ec } },
  coast: { air: [{ kind: 'dust', rate: 0.5 }], liquid: { ...WATER, deep: 0x1878b8, shallow: 0x50d8d8 } },
  kiln: { m: { sun: 0xffd0a0, sky: 0xe8b8a0, ground: 0x9a6048, fog: 0xe0a888, dome: [0x7a5a8a, 0xf0a080, 0xe0a888], saturation: 10 }, air: [{ kind: 'embers', rate: 0.4 }, { kind: 'sparkle', rate: 0.6, color: 0xffd0a0 }], liquid: LAVA },
  vale: { m: { sun: 0xffd890, sunPower: 2, sunDir: [0.75, -0.75, 0.35], sky: 0xd0c8e8, ground: 0x9a7a48, fog: 0xe8d0a8, dome: [0x5a78c0, 0xf0d0a0, 0xf0dcb8], saturation: 10 }, air: [{ kind: 'leaves', rate: 1.2 }, { kind: 'dust' }] },
  camp: { m: { sun: 0xb0a8f0, sunPower: 1.1, sky: 0x7a70a8, ground: 0x4a3c48, ambient: 0.74, fog: 0x34304e, fogNear: 24, fogFar: 60, dome: [0x14102c, 0x4a3a64, 0x34304e], stars: 0.6, bloom: 0.45, vignette: 2.6, saturation: 2 }, air: [{ kind: 'ash', rate: 0.7 }] },
  ice: { m: { sun: 0xd8f0ff, sunPower: 1.4, sky: 0xa8d4ff, ground: 0x5a7ab0, ambient: 0.8, fog: 0x142a48, bloom: 0.5 }, rock: 0xa8d0f0, rockTop: 0x5a86b4, crystal: 0x90e0ff, air: [{ kind: 'sparkle' }, { kind: 'snow', rate: 0.3 }], shiny: 0x506070, wall: { mat: 'brick', color: 0xb0d4f0, top: 0x6a94c0, trim: 0xd8f0ff, high: 2.2, uv: 0.4 } },
  slag: { m: { sun: 0xffb080, sunPower: 1.1, sky: 0xc08070, ground: 0x7a2c18, ambient: 0.7, fog: 0x200c0c }, rock: 0x86605a, rockTop: 0x33201f, crystal: 0xff8040, air: [{ kind: 'embers', rate: 1 }], liquid: LAVA },
  forge: { m: { sun: 0xffc090, sky: 0xd8a090, ground: 0x7a3420, fog: 0x1c0e10 }, wall: { mat: 'brick', color: 0xa87464, top: 0x3a2624, trim: 0x6a4a44, trimMat: 'stone', high: 2.3, uv: 0.4, window: 0xff9040 }, crystal: 0xff9850, air: [{ kind: 'embers', rate: 0.7 }], liquid: LAVA },
  mirror: { m: { sun: 0xe8e0ff, sunPower: 1.3, sky: 0xc0b8f8, ground: 0x6a5a90, ambient: 0.8, fog: 0x1a1838, bloom: 0.5 }, rock: 0xa8a4d8, rockTop: 0x4c4880, crystal: 0xc8b0ff, shiny: 0x707090, air: [{ kind: 'sparkle', rate: 1 }], wall: { mat: 'brick', color: 0xb8b4e0, top: 0x5a5690, trim: 0xe0dcff, high: 2.2, uv: 0.4, window: 0xe8e0ff } },
  sunken: { m: { sun: 0x90f0e0, sunPower: 1.1, sky: 0x70c8c0, ground: 0x205058, ambient: 0.75, fog: 0x08262e, bloom: 0.5 }, wall: { mat: 'brick', color: 0x6aa8a0, top: 0x1e4a50, trim: 0x4a8a84, trimMat: 'stone', high: 2.3, uv: 0.4 }, crystal: 0x50f0d0, air: [{ kind: 'bubbles', rate: 0.8 }, { kind: 'motes', color: 0x80ffe0, rate: 0.6 }], liquid: { ...WATER, deep: 0x0e4a5a, shallow: 0x3aa89a } },
  manor: { m: { sun: 0xffd8a0, sunPower: 1.1, sky: 0xc0a0b0, ground: 0x5a3438, ambient: 0.66, fog: 0x140a12, bloom: 0.45 }, wall: { mat: 'cloth', color: 0x7a3a50, top: 0x2c1620, trim: 0x5a3020, trimMat: 'wood', dado: { mat: 'wood', color: 0x70402a }, high: 2.4, window: 0x9ab0e0 }, shiny: 0x302018, air: [{ kind: 'dust', rate: 1.2 }] },
  crypt: { m: { sun: 0xb8d0e8, sunPower: 1, sky: 0x90a8c0, ground: 0x3c4450, ambient: 0.62, fog: 0x0c1218, bloom: 0.5 }, wall: { mat: 'brick', color: 0x8a94a4, top: 0x2a323c, trim: 0x5e6a78, trimMat: 'stone', high: 2.2, uv: 0.4 }, crystal: 0x90c8ff, air: [{ kind: 'mist', rate: 0.8, color: 0x7088a0 }, { kind: 'motes', color: 0xa0d0ff, rate: 0.6 }] },
  dusk: { m: { sun: 0xc0acff, sunPower: 1.5, sky: 0xa498e0, ground: 0x4c4070, ambient: 0.84, exposure: 1.28, fog: 0x0e0a1c, bloom: 0.55 }, wall: { mat: 'brick', color: 0x7468a4, top: 0x2a2444, trim: 0x8a78c0, high: 2.4, uv: 0.4, window: 0xa080ff }, crystal: 0xb080ff, shiny: 0x504878, air: [{ kind: 'motes', color: 0xb088ff, rate: 0.8 }], liquid: LAVA },
};

export function styleOf(map: MapDef, night: boolean): Style {
  const t: S = (map.theme && THEME[map.theme]) || {};
  const open = map.kind === 'town' || map.kind === 'world';
  let base: Style;
  if (map.kind === 'world') base = { mood: { ...DAY, fogNear: 34, fogFar: 78, shadowSpan: 15 }, liquid: { ...WATER, deep: 0x1a5cb4, shallow: 0x4cc0dc }, rockTop: 0xf6faff, rockHigh: 2.6, air: [] };
  else if (map.kind === 'town') base = { mood: DAY, liquid: { ...WATER, deep: 0x2a78c0, shallow: 0x6cd0dc }, air: [{ kind: 'petals', rate: 0.7 }, { kind: 'dust', rate: 0.4 }] };
  else if (map.kind === 'interior') base = { mood: ROOM, wall: INN, air: [{ kind: 'dust', rate: 0.8 }] };
  else if (map.kind === 'cave') base = { mood: CAVE, rock: 0x9a90b4, rockTop: 0x3c3856, rockHigh: 2.4, crystal: 0x48d8f8, liquid: { ...WATER, deep: 0x103a70, shallow: 0x3a90b8 }, air: [{ kind: 'motes', color: 0x80d8ff, rate: 0.7 }, { kind: 'dust', rate: 0.5 }] };
  else base = { mood: HALL, wall: map.kind === 'tower' ? TOWER : KEEP, crystal: 0x70c0ff, liquid: { ...WATER, deep: 0x103a70, shallow: 0x3a90b8 }, air: [{ kind: 'dust', rate: 0.8 }] };
  const { m, ...rest } = { ...t, ...PLACES[map.id], m: { ...t.m, ...PLACES[map.id]?.m } };
  const s: Style = { ...base, ...rest, mood: { ...base.mood, ...(m ?? {}) } } as Style;
  if (map.kind === 'cave' && map.battleBg === 'mine') Object.assign(s, { rock: 0x9a8a80, rockTop: 0x3a322e, mood: { ...s.mood, sun: 0xffe0b8, sky: 0xa8a0a8, ground: 0x5a4434 } });
  // rooms of a themed land keep their homely light, a shade colder or warmer
  if (map.kind === 'interior' && map.battleBg === 'deep') s.mood = { ...s.mood, sun: 0x90c0e0, sky: 0x7098b0, ground: 0x204050 };
  if (night && open) {
    s.mood = { ...s.mood, ...NIGHT, ...(map.theme === 'snow' ? NIGHT_SNOW : map.theme === 'vale' ? NIGHT_VALE : {}), shadowSpan: s.mood.shadowSpan };
    // the sea goes dark with the sky
    if (s.liquid?.kind === 'water') s.liquid = { ...s.liquid, deep: mixed(s.liquid.deep, 0x0a1a4a, 0.62), shallow: mixed(s.liquid.shallow, 0x2a4a9a, 0.6), foam: 0xa8bce8 };
  }
  if (map.dark) {
    const k = s.mood;
    s.mood = { ...k, sunPower: k.sunPower * (open ? 0.5 : 0.28), ambient: k.ambient * (open ? 0.62 : 0.76), exposure: 1.3, vignette: 3.2, bloom: 0.6, fogNear: open ? 20 : 25, fogFar: open ? 44 : 44, fog: open ? 0x101c24 : 0x05060e, ...(open ? { dome: undefined } : {}) };
    s.lantern = { color: 0xffc888, power: 2.6, range: 9 };
  }
  // indoors there is only the dark beyond the walls, whatever the sky outside
  if (map.kind === 'interior' && !s.aloft) s.mood.fog = 0x0c0810;
  if (!open && !s.aloft) s.mood.dome = undefined;
  return s;
}
