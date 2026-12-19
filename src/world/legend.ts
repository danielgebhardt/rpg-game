/**
 * What each map character means, per map kind: the ground tile, an optional object tile drawn
 * on top, whether it blocks walking, and how likely monsters are there.
 */
import type { MapDef, MapKind } from '../data/maps';

export interface Cell {
  base: string;
  obj?: string;
  solid: boolean;
  /** encounter weight, 0 = never */
  enc: number;
}

type Legend = Record<string, Omit<Cell, 'enc'> & { enc?: number }>;

const GROUND: Record<MapKind, string> = {
  world: 'grass',
  town: 'grass',
  interior: 'wood',
  cave: 'cave',
  tower: 'stone',
  keep: 'stoneDark',
};

const WALLS: Record<MapKind, [string, string]> = {
  world: ['caveTop', 'caveFace'],
  town: ['brickTop', 'brickFace'],
  interior: ['brickTop', 'houseFace'],
  cave: ['caveTop', 'caveFace'],
  tower: ['towerTop', 'towerFace'],
  keep: ['keepTop', 'keepFace'],
};

function common(kind: MapKind, theme?: 'ash'): Legend {
  const g = theme === 'ash' ? 'ash' : GROUND[kind];
  const ash = theme === 'ash';
  const o = (obj: string, base = g) => ({ base, obj, solid: true });
  return {
    '.': { base: g, solid: false },
    ',': { base: ash ? 'ash' : kind === 'world' || kind === 'town' ? 'grass2' : g, solid: false },
    '*': { base: ash ? 'ash' : 'flowers', solid: false },
    '=': { base: 'path', solid: false },
    ':': { base: 'sand', solid: false },
    '~': { base: 'water', solid: true },
    H: { base: 'bridgeH', solid: false },
    V: { base: 'bridgeV', solid: false },
    T: o(ash ? 'deadtree' : 'tree'),
    P: o('pine'),
    b: o('bush'),
    q: o('rock'),
    u: o('rubble'),
    o: o('boulder'),
    f: o('fence'),
    S: o('sign'),
    O: o('well'),
    c: o('counter'),
    k: o('crate'),
    B: o('barrel'),
    p: o('pot'),
    t: o('table'),
    e: o('bed'),
    s: o('shelf'),
    I: o('pillar'),
    Q: o('statue'),
    g: o('grave'),
    l: o('lamp'),
    K: o('crystal'),
    r: { base: 'roofTop', solid: true },
    R: { base: 'roofTopB', solid: true },
    h: { base: 'houseFace', solid: true },
    w: { base: 'window', solid: true },
    D: { base: 'houseFace', obj: 'door', solid: false },
    X: { base: g, solid: false },
    C: { base: 'carpet', solid: false },
    U: { base: g, obj: 'stairsUp', solid: false },
    N: { base: g, obj: 'stairsDown', solid: false },
    x: { base: 'ash', solid: false },
    A: { base: 'ashpeak', solid: true },
    L: { base: 'lava', solid: true },
    d: { base: 'ash', obj: 'deadtree', solid: true },
    v: o('vines'),
    Y: { base: 'dock', solid: false },
    y: { base: 'water', obj: 'boat', solid: true },
    j: o('torch'),
    a: { base: g, obj: 'arch', solid: false },
    n: o('shrine'),
    z: o('sluice'),
  };
}

const WORLD: Legend = {
  F: { base: 'forest', solid: false, enc: 1.6 },
  M: { base: 'mountain', solid: true },
  B: { base: 'grass', obj: 'town', solid: false, enc: 0 },
  W: { base: 'grass', obj: 'town', solid: false, enc: 0 },
  C: { base: 'grass', obj: 'caveIcon', solid: false, enc: 0 },
  Z: { base: 'grass', obj: 'towerIcon', solid: false, enc: 0 },
  h: { base: 'ash', obj: 'hamlet', solid: false, enc: 0 },
  K: { base: 'ash', obj: 'castle', solid: false, enc: 0 },
  E: { base: 'ash', obj: 'caveIcon', solid: false, enc: 0 },
  '=': { base: 'path', solid: false, enc: 0.3 },
  H: { base: 'bridgeH', solid: false, enc: 0 },
  V: { base: 'bridgeV', solid: false, enc: 0 },
};

/**
 * What fills the screen around a map that is smaller than the view, so small maps don't sit in
 * black bands on tall phones: woods round a town, solid rock round a cave. Rooms and the world
 * map keep their plain background (a lit room in the dark is the classic look).
 */
export function fillerFor(kind: MapKind, theme?: 'ash'): { base: string; obj?: string } | null {
  if (kind === 'town') return theme === 'ash' ? { base: 'ash', obj: 'deadtree' } : { base: GROUND.town, obj: 'tree' };
  if (kind === 'cave' || kind === 'tower' || kind === 'keep') return { base: WALLS[kind][0] };
  return null;
}

export function cellAt(map: MapDef, x: number, y: number, flags: Set<string>): Cell {
  const row = map.rows[y];
  if (row === undefined || x < 0 || x >= row.length) return { base: 'void', solid: true, enc: 0 };
  let ch = row[x];
  const gate = map.gates?.find((g) => g.x === x && g.y === y && flags.has(g.flag));
  if (gate) ch = gate.to ?? (map.kind === 'world' ? '=' : '.');
  if (ch === '#') {
    const [top, face] = WALLS[map.kind];
    const below = map.rows[y + 1]?.[x];
    return { base: below === undefined || below === '#' ? top : face, solid: true, enc: 0 };
  }
  const legend = map.kind === 'world' ? { ...common('world'), ...WORLD } : common(map.kind, map.theme);
  const c = legend[ch] ?? { base: 'void', solid: true };
  const enc = c.enc ?? (c.solid ? 0 : map.kind === 'town' || map.kind === 'interior' ? 0 : 1);
  return { base: c.base, obj: c.obj, solid: c.solid, enc };
}
