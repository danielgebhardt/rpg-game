/**
 * Maps as text. Each character is a tile; see src/world/legend.ts for what each means per map kind.
 * Entities (people, chests, doors, triggers) are listed by tile coordinate (x right, y down).
 */
import type { Look } from '../art/chars';

export type MapKind = 'world' | 'town' | 'interior' | 'cave' | 'tower' | 'keep';
export type Dir = 'down' | 'up' | 'left' | 'right';

export interface NpcDef {
  id: string;
  x: number;
  y: number;
  /** a key of LOOKS, or 'mon:<enemy id>' for a monster standing on the map */
  look: string | Look;
  dir?: Dir;
  wander?: boolean;
  /** script id run when talked to */
  talk: string;
  showIf?: string;
  hideIf?: string;
}

export interface Warp {
  x: number;
  y: number;
  to: string;
  tx: number;
  ty: number;
  dir?: Dir;
  showIf?: string;
}

export interface Chest {
  id: string;
  x: number;
  y: number;
  item?: string;
  count?: number;
  gold?: number;
}

export interface Trigger {
  x: number;
  y: number;
  script: string;
  /** runs only while this flag is not set */
  unless?: string;
  if?: string;
}

export interface Zone {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  troops: string[];
}

export interface MapDef {
  id: string;
  name: string;
  kind: MapKind;
  rows: string[];
  music: string;
  npcs: NpcDef[];
  warps: Warp[];
  chests: Chest[];
  triggers: Trigger[];
  /** encounter tables; on non-world maps a single zone covering everything */
  zones?: Zone[];
  /** tiles that run a script when examined (signs, crystals) */
  objects?: { x: number; y: number; script: string; /** once this flag is set the tile shows `emptyTile` instead (a taken crystal) */ emptyIf?: string; emptyTile?: string }[];
  /** walking off the edge of the map (towns) */
  exit?: { to: string; tx: number; ty: number };
  /** tiles hidden (made ordinary ground) once a flag is set, such as a boulder */
  gates?: { x: number; y: number; flag: string }[];
  dark?: boolean;
  battleBg: 'field' | 'forest' | 'cave' | 'tower' | 'ash' | 'keep';
}

const WORLD = [
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~~~~MMMMMMMMMMMMM~~~~~~~~~~~~~~~~MMMMMMMMMM~~~~',
    '~~~~MMMMMMMCMMMMMMM~~~~~~~~~~~~~~MMMMMZMMMMMM~~~',
    '~~~MMMMMMMM=MMMMMMMM~~~~~~~~~~~~MMMMMM=MMMMMMM~~',
    '~~~MMMFFFFF=FFFFMMMMM~~~~~~~~~~~MMFFFF=FFFFMMM~~',
    '~~MMFFFFFFF=FFFFFFMMMM~~~~~~~~~~MFFFFF=FFFFFMM~~',
    '~~MFFFF,,..=..,,FFFMMMM~~~~~~~~MMFF,..=..,FFFM~~',
    '~~MFF,....,=,....,FFMMM~~~~~~~~MFF,...=...,FFM~~',
    '~~MF,......=.......FFMMMM~~~~~MMF,....=....,FM~~',
    '~~MF...,...=...,....FMMMMM~~~MMMF.....=.....FM~~',
    '~~MF.......=.........MMMMMMMMMMF~~~~~~V~~~~~~M~~',
    '~~MF..**...=.........MMMMMMMMMF~~~~~~~V~~~~~~~~~',
    '~~MF.......=........FMMMMMMMMF,.......=.......~~',
    '~~MF,......=........FMMF..MM,.........=.......~~',
    '~~MFF......=....,,..FMMF...........,..=....,..~~',
    '~~MFF,.....=....,...FMMF...................,..~~',
    '~~MFF......B=========o=================W......~~',
    '~~MF,..........,....FMMF.MMM.................,~~',
    '~~MF.......,........FMMF.MMMM..........::::::.~~',
    '~~MFF...,.....**....FMMF.MMMM.........:::::::~~~',
    '~~MFFF..............FMMF.MMM........:::::::~~~~~',
    '~~~MFFF..,.....,....FMMF.MM.......::::::~~~~~~~~',
    '~~~MMFFFF............MMFFMM.....:::::~~~~~~~~~~~',
    '~~~~MMFFFFFF......FFFMMFMMM~~~::::~~~~~~~~~~~~~~',
    '~~~~~MMMMFFFFFFFFFFFFMMMMM~~~~~~~~~~~~~~~~~~~~~~',
    '~~~~~~~MMMMMMMMMMMMMMMMM~~~~~~~~~~~~xxxxxxxx~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~xxxxxxxxxxxxx~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~xxxxAAAAAKAAAxxx~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~xxxxxAALLL=LLAAxx~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~xxxdxxxAAxx=xxAAxx~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~xxxxxxxxxxxx=xxxxxx~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~=====h=======xxdxxx~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~xxxdxxxxxxxxxxxxxxx~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~xxxxxxxxxdxxxxx~~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~xxxxxxxx~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
  ];

const BRINDLE = [
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'TPP..,....*.....,.....,.PPPT',
    'TP..rrrrr.......RRRRRRR..PPT',
    'T...rrrrr..b..b.RRRRRRR...PT',
    'T...hwhDh.......hwwhDwh....T',
    'T.,....=............=..**..T',
    'T......==============......T',
    'T..*.........=.............T',
    'T.....b......=.......rrrrr.T',
    'T,...........=.......rrrrr.T',
    'TT.rrrrrr....=..l....hwDwh.T',
    'T..rrrrrr....=..........=..T',
    'T..hwhDwh....=.....=====...T',
    'T......=....ccc....=.......T',
    'T......=========O===========',
    'T.~~~~.........=...........T',
    'T.~~~~~.,......=.....ffff..T',
    'T..~~~.........=.....f**f..T',
    'T,....b...k....=.....ffff..T',
    'TP.......kB....=..........PT',
    'TPP...,........=......,..PPT',
    'TTTTTTTTTTTTTTT=TTTTTTTTTTTT',
  ];

const CAVE1 = [
    '##############################',
    '##############################',
    '####.....######.......########',
    '###.......####.........#######',
    '###...q....##....q......######',
    '####.....................#####',
    '#####.......####....##....####',
    '######....#######..####...####',
    '######....########.####....###',
    '#####......#######.###......##',
    '####........######.###...q..##',
    '####..q.....######..##......##',
    '#####.......#######..##....###',
    '######.....#########..###.####',
    '#######...###########..##.####',
    '#######...############.....###',
    '######.....###########.....###',
    '#####...q...##########..N..###',
    '#####.......#########......###',
    '######.....##########.....####',
    '#######...####################',
    '#######...####################',
    '#######XX#####################',
    '##############################',
  ];

const CAVE2 = [
    '##########################',
    '##########################',
    '#########........#########',
    '########..........########',
    '########....K.....########',
    '########..........########',
    '#########........#########',
    '##########......##########',
    '###########....###########',
    '#####......#..#......#####',
    '####..................####',
    '####..q.............q.####',
    '####..................####',
    '#####.......U........#####',
    '######..............######',
    '##########################',
  ];

const KAEL_HOUSE = [
  '##########',
  '##########',
  '#ss...p.e#',
  '#.......e#',
  '#..tt....#',
  '#........#',
  '#B......p#',
  '####XX####',
];

const ELDER_HOUSE = [
  '############',
  '############',
  '#ss.CCCC.ss#',
  '#...CCCC...#',
  '#p..CCCC..p#',
  '#...CCCC...#',
  '#t..CCCC..e#',
  '#...CCCC...#',
  '#####XX#####',
];

const INN = [
  '############',
  '############',
  '#e.e.e..B.p#',
  '#..........#',
  '#ccc...tt..#',
  '#......tt..#',
  '#p.........#',
  '#.........B#',
  '#####XX#####',
];

const SHOP = [
  '##########',
  '##########',
  '#ssss..pp#',
  '#........#',
  '#cccc....#',
  '#........#',
  '#B......k#',
  '####XX####',
];

const F_TROOPS = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7'];

export const MAPS: Record<string, MapDef> = {
  world: {
    id: 'world',
    name: 'Aldmere',
    kind: 'world',
    rows: WORLD,
    music: 'field',
    battleBg: 'field',
    npcs: [],
    warps: [
      { x: 11, y: 16, to: 'brindle', tx: 15, ty: 19, dir: 'up' },
      { x: 11, y: 2, to: 'cave1', tx: 7, ty: 21, dir: 'up' },
    ],
    chests: [],
    triggers: [],
    gates: [{ x: 21, y: 16, flag: 'pass_open' }],
    zones: [
      { x0: 0, y0: 0, x1: 23, y1: 24, troops: F_TROOPS },
      { x0: 24, y0: 0, x1: 47, y1: 24, troops: ['w1', 'w2', 'w3', 'w4', 'w5'] },
      { x0: 0, y0: 25, x1: 47, y1: 35, troops: ['a1', 'a2', 'a3', 'a4', 'a5'] },
    ],
  },
  brindle: {
    id: 'brindle',
    name: 'Brindle',
    kind: 'town',
    rows: BRINDLE,
    music: 'town',
    battleBg: 'field',
    exit: { to: 'world', tx: 11, ty: 16 },
    warps: [
      { x: 7, y: 4, to: 'kael_house', tx: 4, ty: 6, dir: 'up' },
      { x: 20, y: 4, to: 'elder_house', tx: 5, ty: 7, dir: 'up' },
      { x: 6, y: 12, to: 'inn', tx: 5, ty: 7, dir: 'up' },
      { x: 23, y: 10, to: 'shop', tx: 4, ty: 6, dir: 'up' },
    ],
    npcs: [
      { id: 'guardS', x: 15, y: 20, look: 'guard', dir: 'up', talk: 'guard', hideIf: 'met_elder' },
      { id: 'guardE', x: 26, y: 14, look: 'guard', dir: 'left', talk: 'guard', hideIf: 'met_elder' },
      { id: 'guardS2', x: 14, y: 20, look: 'guard', dir: 'right', talk: 'guard', showIf: 'met_elder' },
      { id: 'guardE2', x: 26, y: 13, look: 'guard', dir: 'down', talk: 'guard', showIf: 'met_elder' },
      { id: 'smith', x: 13, y: 12, look: 'merchant', dir: 'down', talk: 'smith' },
      { id: 'farmer', x: 9, y: 7, look: 'man', wander: true, talk: 'farmer' },
      { id: 'weaver', x: 18, y: 9, look: 'woman', wander: true, talk: 'weaver' },
      { id: 'pip', x: 6, y: 17, look: 'girl', wander: true, talk: 'pip' },
      { id: 'tam', x: 20, y: 17, look: 'boy', wander: true, talk: 'tam' },
      { id: 'nan', x: 24, y: 6, look: 'oldwoman', dir: 'down', talk: 'nan' },
      { id: 'gardener', x: 23, y: 15, look: 'man', dir: 'down', talk: 'gardener' },
    ],
    chests: [{ id: 'brindle_pond', x: 1, y: 18, gold: 30 }],
    triggers: [],
  },
  kael_house: {
    id: 'kael_house',
    name: "Kael's House",
    kind: 'interior',
    rows: KAEL_HOUSE,
    music: 'town',
    battleBg: 'field',
    exit: { to: 'brindle', tx: 7, ty: 5 },
    warps: [],
    npcs: [{ id: 'mom', x: 5, y: 3, look: 'woman', dir: 'down', talk: 'mom' }],
    chests: [{ id: 'kael_chest', x: 7, y: 5, item: 'herb', count: 2 }],
    triggers: [],
  },
  elder_house: {
    id: 'elder_house',
    name: "Elder's House",
    kind: 'interior',
    rows: ELDER_HOUSE,
    music: 'town',
    battleBg: 'field',
    exit: { to: 'brindle', tx: 20, ty: 5 },
    warps: [],
    npcs: [
      { id: 'elder', x: 5, y: 3, look: 'elder', dir: 'down', talk: 'elder' },
      { id: 'lyra', x: 8, y: 4, look: 'lyra', dir: 'left', talk: 'elder', hideIf: 'met_elder' },
    ],
    chests: [{ id: 'elder_chest', x: 10, y: 3, item: 'ether' }],
    triggers: [{ x: 5, y: 6, script: 'elderIntro', unless: 'met_elder' }],
  },
  inn: {
    id: 'inn',
    name: 'Brindle Inn',
    kind: 'interior',
    rows: INN,
    music: 'town',
    battleBg: 'field',
    exit: { to: 'brindle', tx: 6, ty: 13 },
    warps: [],
    npcs: [
      { id: 'innkeep', x: 2, y: 3, look: 'innkeep', dir: 'down', talk: 'inn' },
      { id: 'traveler', x: 8, y: 6, look: 'sailor', dir: 'left', talk: 'traveler' },
    ],
    chests: [],
    triggers: [],
  },
  shop: {
    id: 'shop',
    name: 'General Store',
    kind: 'interior',
    rows: SHOP,
    music: 'town',
    battleBg: 'field',
    exit: { to: 'brindle', tx: 23, ty: 11 },
    warps: [],
    npcs: [{ id: 'grocer', x: 2, y: 3, look: 'man', dir: 'down', talk: 'grocer' }],
    chests: [],
    triggers: [],
  },
  cave1: {
    id: 'cave1',
    name: 'Mosslight Cave',
    kind: 'cave',
    rows: CAVE1,
    music: 'dungeon',
    battleBg: 'cave',
    dark: true,
    exit: { to: 'world', tx: 11, ty: 3 },
    warps: [{ x: 24, y: 18, to: 'cave2', tx: 12, ty: 13, dir: 'up' }],
    npcs: [],
    chests: [
      { id: 'cave1_a', x: 4, y: 3, item: 'tonic' },
      { id: 'cave1_b', x: 27, y: 10, gold: 80 },
      { id: 'cave1_c', x: 5, y: 11, item: 'antidote', count: 3 },
      { id: 'cave1_d', x: 15, y: 3, item: 'ring' },
    ],
    triggers: [],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'] }],
  },
  cave2: {
    id: 'cave2',
    name: 'Mosslight Depths',
    kind: 'cave',
    rows: CAVE2,
    music: 'dungeon',
    battleBg: 'cave',
    dark: true,
    warps: [{ x: 12, y: 13, to: 'cave1', tx: 24, ty: 16, dir: 'down' }],
    npcs: [{ id: 'mossback', x: 12, y: 6, look: 'mon:mossback', talk: 'mossback', hideIf: 'beat_mossback' }],
    chests: [
      { id: 'cave2_a', x: 5, y: 11, item: 'ether', count: 2 },
      { id: 'cave2_b', x: 21, y: 11, item: 'bronzesword' },
    ],
    triggers: [
      { x: 12, y: 8, script: 'mossback', unless: 'beat_mossback' },
      { x: 13, y: 8, script: 'mossback', unless: 'beat_mossback' },
    ],
    objects: [{ x: 12, y: 4, script: 'crystal1', emptyIf: 'shard1', emptyTile: 'pedestal' }],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['c2', 'c4', 'c6'] }],
  },
};
