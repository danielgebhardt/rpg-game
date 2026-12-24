/**
 * What each map character means, per map kind: the ground tile, an optional object tile drawn
 * on top, whether it blocks walking, and how likely monsters are there.
 */
import type { MapDef, MapKind, Theme, Warp } from '../data/maps';

/** What the tiles of a map go by: all of it but the ground its battles are fought on, which the second game picks its own way. */
type Plan = Omit<MapDef, 'battleBg'>;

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

/** Ground for a themed map (chapter 4's moor, chapter 6's snow, ice, coast and drowned stone, chapter 7's kiln country, slag, forge and mirrors). */
const THEME_GROUND: Record<Theme, string> = { ash: 'ash', moor: 'moor', snow: 'snow', ice: 'ice', coast: 'sand', sunken: 'sunken', kiln: 'kiln', slag: 'slag', forge: 'forgeFloor', mirror: 'glassFloor', vale: 'vale', manor: 'parquet', crypt: 'crypt', camp: 'ash', dusk: 'duskFloor', hollow: 'hollow', dream: 'dreamFloor' };
/** Rough ground: the second ground tile of a theme. */
const THEME_ROUGH: Record<Theme, string> = { ash: 'ash', moor: 'moor2', snow: 'snow2', ice: 'ice', coast: 'sand2', sunken: 'sunken', kiln: 'kiln2', slag: 'slag', forge: 'forgeFloor', mirror: 'glassFloor', vale: 'vale2', manor: 'parquet', crypt: 'crypt', camp: 'ash', dusk: 'duskFloor', hollow: 'hollow', dream: 'dreamFloor' };
/** Themes with their own walls (the Rimeglass Vault's ice, the Sunken Archive's drowned brick, the glasshouse, the manor, the crypt). */
const THEME_WALLS: Partial<Record<Theme, [string, string]>> = { ice: ['iceTop', 'iceFace'], sunken: ['sunkenTop', 'sunkenFace'], slag: ['slagTop', 'slagFace'], forge: ['forgeTop', 'forgeFace'], mirror: ['mirrorTop', 'mirrorFace'], vale: ['glassTop', 'glassFace'], manor: ['manorTop', 'manorFace'], crypt: ['cryptTop', 'cryptFace'], camp: ['canvasTop', 'canvasFace'], dusk: ['duskTop', 'duskFace'], hollow: ['hollowTop', 'hollowFace'], dream: ['dreamTop', 'dreamFace'] };
const wallsFor = (kind: MapKind, theme?: Theme) => (theme && THEME_WALLS[theme]) || (kind === 'town' && theme === 'ash' ? THEME_WALLS.dusk! : undefined) || WALLS[kind];

function common(kind: MapKind, theme?: Theme): Legend {
  const g = theme ? THEME_GROUND[theme] : GROUND[kind];
  const ash = theme === 'ash' || theme === 'camp';
  // chapter 9's camp: tents where a village has houses
  const camp = theme === 'camp';
  const moorT = theme === 'moor';
  const snowT = theme === 'snow' || theme === 'ice';
  const o = (obj: string, base = g) => ({ base, obj, solid: true });
  return {
    '.': { base: g, solid: false },
    ',': { base: theme ? THEME_ROUGH[theme] : kind === 'world' || kind === 'town' ? 'grass2' : g, solid: false },
    '*': { base: theme === 'vale' ? 'valeflowers' : theme ? THEME_ROUGH[theme] : 'flowers', solid: false },
    '=': { base: 'path', solid: false },
    ':': { base: 'sand', solid: false },
    '~': { base: 'water', solid: true },
    H: { base: 'bridgeH', solid: false },
    V: { base: 'bridgeV', solid: false },
    T: o(ash ? 'deadtree' : moorT ? 'gnarl' : snowT ? 'snowpine' : theme === 'coast' ? 'palm' : theme === 'kiln' ? 'glasstree' : theme === 'vale' ? 'goldtree' : 'tree'),
    P: o(snowT ? 'snowpine' : theme === 'kiln' ? 'glasspine' : 'pine'),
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
    r: { base: camp ? 'canvasTop' : theme === 'vale' ? 'slate' : 'roofTop', solid: true },
    R: { base: camp ? 'canvasTopB' : theme === 'vale' ? 'slate' : 'roofTopB', solid: true },
    h: { base: camp ? 'canvasFace' : theme === 'vale' ? 'vesperFace' : 'houseFace', solid: true },
    w: { base: camp ? 'canvasLit' : theme === 'vale' ? 'vesperWindow' : 'window', solid: true },
    D: { base: camp ? 'canvasFace' : theme === 'vale' ? 'vesperFace' : 'houseFace', obj: camp ? 'tentflap' : 'door', solid: false },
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
    // chapter 4: Hollow Mine props, campfires, bog
    i: o('ore'),
    '|': { base: g, obj: 'rails', solid: false },
    '-': { base: g, obj: 'railsH', solid: false },
    '&': o('cart'),
    $: o('lever'),
    '@': o('campfire'),
    '!': o('portcullis'),
    '%': { base: 'bog', solid: false },
    G: o('gnarl', moorT ? 'moor' : g),
    // chapter 6: frozen ground you can walk on, snow drifts, coral
    _: { base: 'ice', solid: false },
    '^': o('drift'),
    '(': o('coral'),
    // chapter 7: the Dawnforge's tools, mirrors, and ground a watchman's lantern lights
    1: o('anvil'),
    2: o('furnace'),
    3: o('mirror'),
    4: o('bellows'),
    5: { base: 'lamplit', solid: false },
    6: o('furnaceCold'),
    // chapter 8: hedges and black roses, and the furniture of Vesperholt
    '[': o('hedge'),
    ']': o('blackrose'),
    '{': o('candleOut'),
    '<': o('clock'),
    '>': o('cradle'),
    '?': o('portrait'),
    '}': o('cat'),
    '/': o('whitetree'),
    7: o('villagebell'),
    8: o('bellframe'),
    // chapter 9: Duskhold's great lamps, the dark that stands in the way, mirrors, clocks and chains, and Lastlight's gear
    F: o('biglamp'),
    E: o('gloom'),
    J: o('throne'),
    M: o('tallmirror'),
    W: o('banner'),
    Z: o('armsrack'),
    9: o('chainheap'),
    0: o('bigclock'),
    // chapter 10: the open well, the Wyrm's ribs, scales and heart, and the doors and floor of the Dreaming
    ';': o('wellOpen'),
    m: o('rib'),
    ')': { base: 'wyrmscales', solid: true },
    '+': o('heartstone'),
    '¤': o('hooklamp'),
    '"': { base: g, obj: 'dreamdoor', solid: false },
    "'": { base: 'starfloor', solid: false },
    '`': o('membraneOut'),
    '\\': o('membraneIn'),
    '\u00a7': o('gill'),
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
  // the Drowned Lighthouse on its rock in the bay (chapter 5)
  '+': { base: 'sand', obj: 'lighthouseIcon', solid: false, enc: 0 },
  // Thornveil Wood, between Brindle and Lanternrest (chapter 5)
  '$': { base: 'grass', obj: 'woodIcon', solid: false, enc: 0 },
  // the Duskmoor
  ';': { base: 'moor', solid: false, enc: 1.1 },
  '%': { base: 'bog', solid: false, enc: 1.4 },
  '^': { base: 'moorwood', solid: false, enc: 1.6 },
  m: { base: 'moorpeak', solid: true },
  G: { base: 'moor', obj: 'town', solid: false, enc: 0 },
  J: { base: 'moor', obj: 'caveIcon', solid: false, enc: 0 },
  g: { base: 'moor', obj: 'gnarl', solid: true },
  '"': { base: 'ash', obj: 'blackglass', solid: true },
  '=': { base: 'path', solid: false, enc: 0.3 },
  H: { base: 'bridgeH', solid: false, enc: 0 },
  V: { base: 'bridgeV', solid: false, enc: 0 },
  // the Kiln Isle (chapter 7): kiln ground, glass wood, glass peaks, and its seven places
  '{': { base: 'kiln', solid: false, enc: 1 },
  '}': { base: 'glasswood', solid: false, enc: 1.6 },
  '[': { base: 'glasspeak', solid: true },
  1: { base: 'kiln', obj: 'caveIcon', solid: false, enc: 0 },
  2: { base: 'kiln', obj: 'town', solid: false, enc: 0 },
  3: { base: 'kiln', obj: 'forgeIcon', solid: false, enc: 0 },
  4: { base: 'kiln', obj: 'craterIcon', solid: false, enc: 0 },
  5: { base: 'sand', obj: 'quietIcon', solid: false, enc: 0 },
  6: { base: 'kiln', obj: 'coveIcon', solid: false, enc: 0 },
  7: { base: 'glasswood', obj: 'mirrorIcon', solid: false, enc: 0 },
};

/**
 * What fills the screen around a map that is smaller than the view, so small maps don't sit in
 * black bands on tall phones: woods round a town, solid rock round a cave. Rooms and the world
 * map keep their plain background (a lit room in the dark is the classic look).
 */
export function fillerFor(kind: MapKind, theme?: Theme): { base: string; obj?: string } | null {
  if (kind === 'town') {
    if (theme === 'ash' || theme === 'camp') return { base: 'ash', obj: 'deadtree' };
    if (theme === 'moor') return { base: 'moor', obj: 'gnarl' };
    if (theme === 'snow' || theme === 'ice') return { base: 'snow', obj: 'snowpine' };
    if (theme === 'kiln') return { base: 'kiln', obj: 'glasstree' };
    if (theme === 'coast') return { base: 'sand', obj: 'palm' };
    if (theme === 'vale') return { base: 'vale', obj: 'goldtree' };
    return { base: GROUND.town, obj: 'tree' };
  }
  if (kind === 'cave' || kind === 'tower' || kind === 'keep') return { base: wallsFor(kind, theme)[0] };
  return null;
}

export function cellAt(map: Plan, x: number, y: number, flags: Set<string>): Cell {
  const row = map.rows[y];
  if (row === undefined || x < 0 || x >= row.length) return { base: 'void', solid: true, enc: 0 };
  let ch = row[x];
  const gate = map.gates?.find((g) => g.x === x && g.y === y && flags.has(g.flag));
  if (gate) ch = gate.to ?? (map.kind === 'world' ? '=' : '.');
  if (ch === '#') {
    const [top, face] = wallsFor(map.kind, map.theme);
    const below = map.rows[y + 1]?.[x];
    return { base: below === undefined || below === '#' ? top : face, solid: true, enc: 0 };
  }
  const legend = map.kind === 'world' ? { ...common('world'), ...WORLD } : common(map.kind, map.theme);
  const c = legend[ch] ?? { base: 'void', solid: true };
  const enc = c.enc ?? (c.solid ? 0 : (map.kind === 'town' && !map.zones) || map.kind === 'interior' ? 0 : 1);
  return { base: c.base, obj: c.obj, solid: c.solid, enc };
}

export type ExitDir = 'up' | 'down' | 'left' | 'right';

/** One way out of a map: the walkable cells that lead out, side by side, and which way they lead. */
export interface ExitGroup {
  cells: { x: number; y: number }[];
  dir: ExitDir;
}

/**
 * The ways out of a dungeon or room (maps with an `exit`), so they can be marked: 'X' tiles (a gap in the
 * outer wall) and open cells on the map's edge (walking off the edge leaves). Neighbouring cells that lead
 * the same way form one group. Towns and the world map have none (their roads run off the edge); a town's
 * ways into a neighbouring area are `areaExits`.
 */
export function exitGroups(map: Plan, flags: Set<string>): ExitGroup[] {
  if (!map.exit || map.kind === 'world' || map.kind === 'town') return [];
  const H = map.rows.length;
  const W = map.rows[0].length;
  const found: { x: number; y: number; dir: ExitDir }[] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let dir: ExitDir | null = null;
      if (map.rows[y][x] === 'X') {
        // the nearest edge is the way out
        const d: [number, ExitDir][] = [
          [H - 1 - y, 'down'],
          [y, 'up'],
          [x, 'left'],
          [W - 1 - x, 'right'],
        ];
        dir = d.reduce((a, b) => (b[0] < a[0] ? b : a))[1];
      } else if (x === 0 || y === 0 || x === W - 1 || y === H - 1) {
        if (cellAt(map, x, y, flags).solid) continue;
        dir = y === H - 1 ? 'down' : y === 0 ? 'up' : x === 0 ? 'left' : 'right';
      }
      if (dir) found.push({ x, y, dir });
    }
  }
  const groups: ExitGroup[] = [];
  const near = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
  for (const c of found) {
    const g = groups.find((g) => g.dir === c.dir && g.cells.some((o) => near(o, c)));
    if (g) g.cells.push({ x: c.x, y: c.y });
    else groups.push({ cells: [{ x: c.x, y: c.y }], dir: c.dir });
  }
  return groups;
}

/** A way from a town or outdoor map straight into the next area, and the signpost that names it. */
export interface AreaExit extends ExitGroup {
  /** the map beyond */
  to: string;
  /** where the signpost stands: in place of a tree beside the way out, so it never narrows the path */
  sign?: { x: number; y: number };
}

/** scenery at a map's edge that a signpost can replace */
const SIGN_SPOTS = 'TPGdbf[';

/**
 * The edges of a town or outdoor map that lead into another area (warps on edge tiles), so they can be marked
 * and signposted. House doors aren't on the edge, and the plain road out to the world map is `exit`, not a warp.
 */
export function areaExits(map: Plan, flags: Set<string>): AreaExit[] {
  if (map.kind !== 'town') return [];
  const H = map.rows.length;
  const W = map.rows[0].length;
  const out: AreaExit[] = [];
  const shown = (w: Warp) => !w.showIf || flags.has(w.showIf);
  for (const w of map.warps) {
    if (!shown(w) || cellAt(map, w.x, w.y, flags).solid) continue;
    const dir: ExitDir | null = w.y === H - 1 ? 'down' : w.y === 0 ? 'up' : w.x === 0 ? 'left' : w.x === W - 1 ? 'right' : null;
    if (!dir) continue;
    const g = out.find((g) => g.dir === dir && g.to === w.to && g.cells.some((c) => Math.abs(c.x - w.x) + Math.abs(c.y - w.y) === 1));
    if (g) g.cells.push({ x: w.x, y: w.y });
    else out.push({ cells: [{ x: w.x, y: w.y }], dir, to: w.to });
  }
  const taken = (x: number, y: number) => [...map.warps, ...map.chests, ...map.npcs, ...map.triggers, ...(map.objects ?? []), ...(map.gates ?? [])].some((o) => o.x === x && o.y === y);
  // somewhere to stand and read it, other than the way out itself
  const readable = (x: number, y: number) =>
    [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !cellAt(map, x + dx, y + dy, flags).solid && !taken(x + dx, y + dy));
  for (const g of out) {
    const side = g.dir === 'left' || g.dir === 'right';
    const at = g.cells.map((c) => (side ? c.y : c.x));
    const { x: ex, y: ey } = g.cells[0];
    const beside = [Math.min(...at) - 1, Math.max(...at) + 1];
    // up and down roads: the side with more room before the next way out or the corner, as the name goes beside the post
    if (!side) {
      const others = out.filter((o) => o !== g && o.dir === g.dir).flatMap((o) => o.cells.map((c) => c.x));
      const left = beside[0] - Math.max(0, ...others.filter((x) => x < beside[0]));
      const right = Math.min(W - 1, ...others.filter((x) => x > beside[1])) - beside[1];
      if (left < right) beside.reverse();
    }
    // beside the opening first, then a step or two further in
    for (let depth = 0; depth < 3 && !g.sign; depth++)
      for (const across of beside) {
        const x = side ? (g.dir === 'left' ? ex + depth : ex - depth) : across;
        const y = side ? across : g.dir === 'up' ? ey + depth : ey - depth;
        if (!SIGN_SPOTS.includes(map.rows[y]?.[x] ?? ' ') || taken(x, y) || !readable(x, y)) continue;
        g.sign = { x, y };
        break;
      }
  }
  return out;
}

/** A door on a dark floor into a side room, and the name of the room behind it. */
export interface SideDoor {
  x: number;
  y: number;
  /** the map behind it */
  to: string;
}

/**
 * Doors in the walls of dark dungeon floors (not stairs), once nothing bars the way up to them. The gloom swallows
 * a doorway, so these are lit, marked with an arrow and named.
 */
export function sideDoors(map: Plan, flags: Set<string>): SideDoor[] {
  if (!map.dark || map.kind === 'world' || map.kind === 'town' || map.kind === 'interior') return [];
  return map.warps
    .filter((w) => (!w.showIf || flags.has(w.showIf)) && /^(arch|door)$/.test(cellAt(map, w.x, w.y, flags).obj ?? '') && !cellAt(map, w.x, w.y + 1, flags).solid)
    .map((w) => ({ x: w.x, y: w.y, to: w.to }));
}

/** What a side room is called on its door: its own name without the dungeon's ("Duskhold: The Lamp Store"). */
export const roomName = (map: Plan) => map.name.replace(/^.*: /, '').replace(/^The /, '');

/** What a signpost calls a map: its name without the floor or time of day ("Siegeworks: Outer Yard"). */
export const areaName = (map: Plan) => (map.kind === 'world' ? 'World map' : map.name.split(/[:,]/)[0]);
