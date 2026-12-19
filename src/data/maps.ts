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
  gates?: { x: number; y: number; flag: string; /** the map character shown once open (default: ground) */ to?: string }[];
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
    '~~MF.......=.........MMMMMMMMMMF~~~~~~~~~~~~~M~~',
    '~~MF..**...=.........MMMMMMMMMF~~~~~~~~~~~~~~~~~',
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

// ------------------------------------------------------------------ chapter 2: Port Wyn and Windspire Tower

const PORT_WYN = [
    'TTTTTTTTTTTTTTTTTTTTTTTT~~~~~~',
    'TPP...,.......,........:~~~~~~',
    'T..rrrrrr....RRRRRRR...:~~~~~~',
    'T..rrrrrr....RRRRRRR...::~~~~~',
    'T..hwhDwh....hwwDwwh....:~~~~~',
    'T.....=.........=.......:YYY~~',
    'T,....===========.......:Y~~~~',
    'T...........=...........:Y~y~~',
    'T..*........=...b...*...:YYYY~',
    'T....l......=...........:~~~Y~',
    'T...........=...ccc..l..:~~~Y~',
    '=========================YYYY~',
    'T.......................:~~~~~',
    'T..k.B..............kk..:YYY~~',
    'T.rrrrrrr...rrrrrrr.....:Y~y~~',
    'T.rrrrrrr...rrrrrrr.....:Y~~~~',
    'T.hwhDwhh...hwhDwhh..*..:~~~~~',
    'T,...=.........=...,....:~~~~~',
    'TPP..=====......=..,..PP:~~~~~',
    'TTTTTTTTTTTTTTTTTTTTTTTT~~~~~~',
  ];

const WYN_CHAPEL = [
  '############',
  '############',
  '#I...nn...I#',
  '#....CC....#',
  '#tt..CC..tt#',
  '#....CC....#',
  '#tt..CC..tt#',
  '#j...CC...j#',
  '#####XX#####',
];

const HARBOUR_HOUSE = [
  '##########',
  '##########',
  '#ss..t.pe#',
  '#....t...#',
  '#........#',
  '#k.......#',
  '#kB....pp#',
  '####XX####',
];

const TOWER1 = [
    '######################',
    '######################',
    '###.....j....j.....###',
    '##........U.........##',
    '##..I...........I...##',
    '##.......####.......##',
    '##..##...#..#...##..##',
    '##..##...#..#...##..##',
    '##.......####.......##',
    '##..I...........I...##',
    '##..................##',
    '###..j..........j..###',
    '#####.....aa.....#####',
    '######...........#####',
    '#######.........######',
    '########..XX..########',
    '######################',
  ];

const TOWER2 = [
    '######################',
    '######################',
    '#########U############',
    '##j......u........j.##',
    '##..####.....####...##',
    '##..#..#.....#..#...##',
    '##..####.....####...##',
    '##..................##',
    '##.I..............I.##',
    '##.......#####......##',
    '##.......#...#......##',
    '##.......#...#......##',
    '##..................##',
    '###j......N.......j###',
    '######################',
  ];

const TOWER3 = [
    '####################',
    '####################',
    '#####....K.....#####',
    '####............####',
    '###...I......I...###',
    '###..............###',
    '###..............###',
    '###...I......I...###',
    '####............####',
    '#####j...N....j#####',
    '####################',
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
      { x: 39, y: 16, to: 'wyn', tx: 1, ty: 11, dir: 'right' },
      { x: 38, y: 2, to: 'tower1', tx: 10, ty: 14, dir: 'up' },
    ],
    chests: [],
    triggers: [],
    gates: [
      { x: 21, y: 16, flag: 'pass_open' },
      // the storm tore down the bridge north of Port Wyn; Bram's crew rebuilds it
      { x: 38, y: 10, flag: 'bridge_fixed', to: 'V' },
      { x: 38, y: 11, flag: 'bridge_fixed', to: 'V' },
    ],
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
  // ------------------------------------------------------------------ chapter 2
  wyn: {
    id: 'wyn',
    name: 'Port Wyn',
    kind: 'town',
    rows: PORT_WYN,
    music: 'harbor',
    battleBg: 'field',
    exit: { to: 'world', tx: 39, ty: 16 },
    warps: [
      { x: 6, y: 4, to: 'wyn_inn', tx: 5, ty: 7, dir: 'up' },
      { x: 16, y: 4, to: 'wyn_shop', tx: 4, ty: 6, dir: 'up' },
      { x: 5, y: 16, to: 'wyn_chapel', tx: 5, ty: 7, dir: 'up' },
      { x: 15, y: 16, to: 'harbour_house', tx: 4, ty: 6, dir: 'up' },
    ],
    npcs: [
      { id: 'wynGuard', x: 1, y: 10, look: 'guard', dir: 'right', talk: 'wynGuard' },
      { id: 'ilse', x: 17, y: 9, look: 'merchant', dir: 'down', talk: 'wynSmith' },
      { id: 'fisher', x: 26, y: 8, look: 'woman', dir: 'right', talk: 'fisher' },
      { id: 'oldsalt', x: 27, y: 11, look: 'sailor', dir: 'down', talk: 'oldsalt' },
      { id: 'tess', x: 9, y: 8, look: 'girl', wander: true, talk: 'tess' },
      { id: 'rowan', x: 19, y: 13, look: 'boy', wander: true, talk: 'rowan' },
      { id: 'netter', x: 22, y: 6, look: 'man', wander: true, talk: 'netter' },
      { id: 'gran', x: 9, y: 17, look: 'oldwoman', dir: 'down', talk: 'gran' },
      { id: 'homeSailor', x: 13, y: 12, look: 'sailor', wander: true, talk: 'homeSailor' },
    ],
    chests: [{ id: 'wyn_dock', x: 27, y: 5, item: 'tonic', count: 2 }],
    triggers: [],
  },
  wyn_inn: {
    id: 'wyn_inn',
    name: 'The Salted Gull',
    kind: 'interior',
    rows: INN,
    music: 'harbor',
    battleBg: 'field',
    exit: { to: 'wyn', tx: 6, ty: 5 },
    warps: [],
    npcs: [
      { id: 'wynInnkeep', x: 2, y: 3, look: 'innkeep', dir: 'down', talk: 'wynInn' },
      { id: 'bard', x: 8, y: 6, look: 'man', dir: 'left', talk: 'bard' },
    ],
    chests: [],
    triggers: [],
  },
  wyn_shop: {
    id: 'wyn_shop',
    name: 'Harbour Market',
    kind: 'interior',
    rows: SHOP,
    music: 'harbor',
    battleBg: 'field',
    exit: { to: 'wyn', tx: 16, ty: 5 },
    warps: [],
    npcs: [{ id: 'wynGrocer', x: 2, y: 3, look: 'woman', dir: 'down', talk: 'wynGrocer' }],
    chests: [],
    triggers: [],
  },
  wyn_chapel: {
    id: 'wyn_chapel',
    name: 'Chapel of the Tide',
    kind: 'interior',
    rows: WYN_CHAPEL,
    music: 'harbor',
    battleBg: 'field',
    exit: { to: 'wyn', tx: 5, ty: 17 },
    warps: [],
    npcs: [
      { id: 'odile', x: 5, y: 3, look: 'priest', dir: 'down', talk: 'odile' },
      { id: 'tobin', x: 7, y: 4, look: 'tobin', dir: 'left', talk: 'odile', hideIf: 'met_odile' },
    ],
    chests: [{ id: 'chapel_chest', x: 10, y: 3, item: 'ether', count: 2 }],
    triggers: [
      { x: 5, y: 6, script: 'odileIntro', unless: 'met_odile' },
      { x: 6, y: 6, script: 'odileIntro', unless: 'met_odile' },
    ],
  },
  harbour_house: {
    id: 'harbour_house',
    name: 'Harbourmaster',
    kind: 'interior',
    rows: HARBOUR_HOUSE,
    music: 'harbor',
    battleBg: 'field',
    exit: { to: 'wyn', tx: 15, ty: 17 },
    warps: [],
    npcs: [{ id: 'bram', x: 4, y: 3, look: 'sailor', dir: 'down', talk: 'bram' }],
    chests: [{ id: 'harbour_chest', x: 8, y: 3, gold: 150 }],
    triggers: [],
  },
  tower1: {
    id: 'tower1',
    name: 'Windspire Tower',
    kind: 'tower',
    rows: TOWER1,
    music: 'tower',
    battleBg: 'tower',
    exit: { to: 'world', tx: 38, ty: 3 },
    warps: [{ x: 10, y: 3, to: 'tower2', tx: 10, ty: 12, dir: 'up' }],
    npcs: [],
    chests: [
      { id: 'tower1_a', x: 10, y: 6, item: 'plume' },
      { id: 'tower1_b', x: 3, y: 3, item: 'scale' },
      { id: 'tower1_c', x: 19, y: 10, gold: 200 },
    ],
    triggers: [],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['t1', 't2', 't4'] }],
  },
  tower2: {
    id: 'tower2',
    name: 'Windspire, Upper Hall',
    kind: 'tower',
    rows: TOWER2,
    music: 'tower',
    battleBg: 'tower',
    warps: [
      { x: 10, y: 13, to: 'tower1', tx: 10, ty: 4, dir: 'down' },
      { x: 9, y: 2, to: 'tower3', tx: 9, ty: 8, dir: 'up' },
    ],
    npcs: [
      { id: 'vex', x: 11, y: 10, look: 'vex', dir: 'down', talk: 'vexScene', hideIf: 'vex_joined' },
      { id: 'rustknight', x: 11, y: 8, look: 'mon:rustknight', talk: 'vexScene', hideIf: 'vex_joined' },
    ],
    chests: [
      { id: 'tower2_a', x: 6, y: 5, item: 'bracer' },
      { id: 'tower2_b', x: 15, y: 5, item: 'tonic', count: 3 },
      { id: 'tower2_c', x: 3, y: 12, item: 'ether', count: 2 },
    ],
    triggers: [
      { x: 10, y: 8, script: 'vexScene', unless: 'vex_joined' },
      { x: 12, y: 8, script: 'vexScene', unless: 'vex_joined' },
      { x: 11, y: 7, script: 'vexScene', unless: 'vex_joined' },
    ],
    gates: [{ x: 9, y: 3, flag: 'vex_joined' }],
    objects: [{ x: 9, y: 3, script: 'rubble' }],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['t2', 't3', 't4', 't5'] }],
  },
  tower3: {
    id: 'tower3',
    name: 'Windspire Summit',
    kind: 'tower',
    rows: TOWER3,
    music: 'tower',
    battleBg: 'tower',
    warps: [{ x: 9, y: 9, to: 'tower2', tx: 10, ty: 3, dir: 'down' }],
    npcs: [{ id: 'stormwing', x: 9, y: 4, look: 'mon:stormwing', talk: 'stormwing', hideIf: 'beat_stormwing' }],
    chests: [],
    triggers: [
      { x: 8, y: 6, script: 'stormwing', unless: 'beat_stormwing' },
      { x: 9, y: 6, script: 'stormwing', unless: 'beat_stormwing' },
      { x: 10, y: 6, script: 'stormwing', unless: 'beat_stormwing' },
    ],
    objects: [{ x: 9, y: 2, script: 'crystal2', emptyIf: 'shard2', emptyTile: 'pedestal' }],
  },
};
