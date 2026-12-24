/**
 * Maps as text. Each character is a tile; see src/world/legend.ts for what each means per map kind.
 * Entities (people, chests, doors, triggers) are listed by tile coordinate (x right, y down).
 */
import type { Look } from '../art/chars';
import { ELDER_HOUSE, INN, KAEL_HOUSE, SHOP } from './interiors';
import { MAPS4 } from './maps4';
import { MAPS5 } from './maps5';
import { MAPS6 } from './maps6';
import { ISLE_GATES, ISLE_NPCS, ISLE_TRIGGERS, ISLE_WARPS, ISLE_ZONE, MAPS7 } from './maps7';
import { MAPS8 } from './maps8';
import { LASTLIGHT_AT, MAPS9 } from './maps9';
import { MAPS10 } from './maps10';
import { MORNING } from './people10';
import { STAND_INS } from './standins';
import { VISITORS } from './built';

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
  /** battle backdrop here, when it isn't the map's own */
  battleBg?: MapDef['battleBg'];
}

/** Ground themes: ash country, the Duskmoor, chapter 6's snow, ice, coast and drowned stone, chapter 7's kiln country,
 * slag, forge and mirrors, and chapter 8's autumn vale (its walls are a glasshouse's), manor and crypt,
 * and chapter 9's camp (tents for houses) and Duskhold's black glass. */
export type Theme = 'ash' | 'moor' | 'snow' | 'ice' | 'coast' | 'sunken' | 'kiln' | 'slag' | 'forge' | 'mirror' | 'vale' | 'manor' | 'crypt' | 'camp' | 'dusk' | 'hollow' | 'dream';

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
  /** story scenes that play as soon as the map is entered (from any side), so they can't be walked around or
   * stumbled on when leaving; the first whose conditions hold runs */
  arrive?: Omit<Trigger, 'x' | 'y'>[];
  /** encounter tables; on non-world maps a single zone covering everything */
  zones?: Zone[];
  /** tiles that run a script when examined (signs, crystals) */
  objects?: { x: number; y: number; script: string; /** once this flag is set the tile shows `emptyTile` instead (a taken crystal) */ emptyIf?: string; emptyTile?: string }[];
  /** walking off the edge of the map (towns) */
  exit?: { to: string; tx: number; ty: number };
  /** tiles hidden (made ordinary ground) once a flag is set, such as a boulder */
  gates?: { x: number; y: number; flag: string; /** the map character shown once open (default: ground) */ to?: string }[];
  /** a way into the next area that is not on the map's edge (the well in Brindle): marked and named like one that is */
  marks?: { x: number; y: number; dir: Dir; to: string; showIf?: string }[];
  /** water that steams once its flag is set (Hearthwick's warm spring) */
  steam?: { x: number; y: number; flag: string }[];
  dark?: boolean;
  /** an outdoor place without random battles that is still the wilds: its campfire lets the party rest */
  wild?: boolean;
  /** ash country: ash underfoot and dead trees instead of grass and green trees */
  theme?: Theme;
  battleBg: 'field' | 'forest' | 'cave' | 'tower' | 'ash' | 'keep' | 'moor' | 'mine' | 'snow' | 'deep' | 'kiln' | 'forge' | 'mirror' | 'vale' | 'manor' | 'crypt' | 'dusk' | 'hollow' | 'dream';
}

const WORLD = [
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~~~~MMMMMMMMMMMMM~~~~~~~~~~~~~~~~MMMMMMMMMM~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~~~MMMMMMMCMMMMMMM~~~~~~~~~~~~~~MMMMMZMMMMMM~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~~MMMMMMMM=MMMMMMMM~~~~~~~~~~~~MMMMMM=MMMMMMM~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~~MMMFFFFF=FFFFMMMMM~~~~~~~~~~~MMFFFF=FFFFMMM~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~MMFFFFFFF=FFFFFFMMMM~~~~~~~~~~MFFFFF=FFFFFMM~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~MFFFF,,..=..,,FFFMMMM~~~~~~~~MMFF,..=..,FFFM~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~MFF,....,=,....,FFMMM~~~~~~~~MFF,...=...,FFM~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~MF,......=.......FFMMMM~~~~~MMF,....=....,FM~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~MF...,...=...,....FMMMMM~~~MMMF.....=.....FM~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~MF.......=.........MMMMMMMMMMF~~~~~~~~~~~~~M~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~MF..**...=.........MMMMMMMMMF~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~MF.......=........FMMMMMMMMF,.......=.......~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~MF,......=........FMMF..MM,.........=.......~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~MFF......=....,,..FMMF...........,..=....,..~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~MFF,.....=....,...FMMF...................,..~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~MFF......B=========o=================W......~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~MF,..........,....FMMF.CMM.................,~~~~~~~~~~mmmmmmmmmmm~~~~~~~~~',
    '~~MF.......,........FMMF...............::::::.~~~~~~~~mmm;;;;;;;;;mmm~~~~~~~',
    '~~MFF...,.....**....FMMF.MMMM.........:::::::~~~~~~~mmm;;;;;;^^^^^^^mmm~~~~~',
    '~~MFFF..............FMMF.MMM........:::::::~~~~~~~mmm^^^^;;;;^^^^^^^;;Jmm~~~',
    '~~~MFFF..,.....,....FMMF.MM.......::::::~~~:::~~~mm;^^^^^;g;;^^^^^^^;;;;mm~~',
    '~~~MMFFFF............MMFFMM.....:::::~~~~~~:+:~~mm;;^^^^^;;;;^^^^^^^;;;;;mm~',
    '~~~~MMFFFFFF......FFFMMFMMM~~~::::~~~~~~~~~:::~~m;;;^^^^^;;;;^^^^^^^;;;;;;m~',
    '~~~~~MMMMFFFFFFFFFFFFMMMMM~~~~~~~~~~~~~~~~~~~~~mmg;;;;;;;;;;;;;;;;;;;;;;;;mm',
    '~~~~~~~MMMMMMMMMMMMMMMMM~~~~~~~~~~~~~~~~~~~~~~~m;;;;;;;;;;;;g;;;;;;;%%%%;;;m',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~mmm~~~~mm;;;;g;;;;;;;;;mm;;;;%%%%;;;m',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~x::::::xxxAAAAKAAAAAmm;;;;;;;;;G;;;;m;;;;;%%%%;;;m',
    '~~~~~~~~~~~~~~~~~~~~~~xxxxxxxxxxxxxxAALL=LLLAA;;;;;;;;;;;=;;;;;g;;;;;;;;;;;m',
    '~~~~~~~~~~~~~~~~~~~xxxxxxxxxxxxxxxxxAALL==================;;;;;;;;g;;;;;;;;m',
    '~~~~~~~~~~~~~~~~~~xxxxxdxxxxhxxxxxxxAALL=LLLAA;;;;=;;;;;;;;;;;;;;;;;;;g;;;;m',
    '~~~~~~~~~~~~~~~~~xdxxxxxxAAx=xxxxxxxAAAA"AAAEAmm;;=;;;g;;;;g;;;;;^^^^^^;;;;m',
    '~~~~~~~~~~~~~~~LLxxxxxxxxxxx=============xxxxx~mmm=;;%%%%%;;;;;;;^^^^^^;;;;m',
    '~~~~~~~~~~~~~~~LLxxEAdxxxxxxxxxxxx=xxxxxxxxxdx~mm;=;;%%%%%;;%%%%;^^^^^^;;;mm',
    '~~~~~~~~~~~~~~~~xxxxxxxxxxdxxxxxxx=xdxxxxdxxxx~~m;=;;%%%%%;;%%%%;^^^^^^;;;m~',
    '~~~~~~~~~~~~~~~~xdxxxxAxxxxxxxxxxx=xxxxxxxxxxx~~mmJ;;%%%%%;;%%%%;^^^^^^;;mm~',
    '~~~~~~~~~~~~~~~~~xxxxxxxdxxxxxAAAA=AAAAxxxdxx~~~~mm;;%%%%%;;%%%%;;;;;;;;mm~~',
    '~~~~~~~~~~~~~~~~~~xxdxxxxxxxxxAALLELLAAdxxxx~~~~~~mmm;;;;;;;%%%%;;;;;;mmm~~~',
    '~~~~~~~~~~~~~~~~~~~xxxxxxxxdxxAALLLLLAAxxxx~~~~~~~~~mmm;;;;;;;;;;;;;mmm~~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~xxxxxxxxAALLLLLAAx~~~~~~~~~~~~~~mmm;;;;;;;;;mmm~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~xxxxAAAAAAAAA~~~~~~~~~~~~~~~~~mmmmmmmmmmm~~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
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

const GROTTO1 = [
    '############################',
    '############################',
    '###.....####~~~~~####....###',
    '##.......##~~~~~~~##......##',
    '##..q.....#~~~~~~~#...N...##',
    '###.......##~~~~~##.......##',
    '####.......#######.......###',
    '#####......................#',
    '####...~~~.......q.....~~..#',
    '###...~~~~~............~~~.#',
    '###...~~~~~...######.......#',
    '####...~~~...########...####',
    '#####.......#########...####',
    '######.....##########....###',
    '#######...###########.....##',
    '######.....##~~~~###...q..##',
    '#####...q...#~~~~~#.......##',
    '#####........~~~~.......####',
    '######...............#######',
    '########.....###############',
    '###########..###############',
    '###########XX###############',
    '############################',
  ];

const GROTTO2 = [
    '########################',
    '########################',
    '#######..........#######',
    '######....~~~~....######',
    '#####....~~~~~~....#####',
    '#####....~~~~~~....#####',
    '######....~~~~....######',
    '#######..........#######',
    '#########......#########',
    '####.....##..##.....####',
    '###.......#..#.......###',
    '###..q...........q...###',
    '###..~~..........~~..###',
    '####.~~....U.....~~.####',
    '#####..............#####',
    '########################',
  ];

const BARROW1 = [
    '########################',
    '########################',
    '#######j....N.....j#####',
    '######.g..........g.####',
    '######..............####',
    '########....##....######',
    '##g..g##....##....##g..#',
    '##.....#..........#....#',
    '##.....I..........I....#',
    '##.....................#',
    '###....#..........#..###',
    '####..##...g..g...##..##',
    '###....#..........#...##',
    '##..g..I...####...I.g.##',
    '##.....#...####...#...##',
    '###...##..........##.###',
    '#########........#######',
    '##########......########',
    '###########XX###########',
    '########################',
  ];

const BARROW2 = [
    '######################',
    '######################',
    '########j....j########',
    '#######..........#####',
    '#######....N.....#####',
    '#######..........#####',
    '########........######',
    '##g...###......###..g#',
    '##....#..........#...#',
    '##....I..........I...#',
    '##...................#',
    '###...#....U.....#..##',
    '####..##........##..##',
    '######################',
  ];

const BARROW3 = [
    '####################',
    '####################',
    '#######j....j#######',
    '######....Q...######',
    '######........######',
    '#######......#######',
    '##g..##......##..g##',
    '##....#......#....##',
    '##....I......I....##',
    '##................##',
    '###......U.......###',
    '####............####',
    '####################',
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
    '##.......#..#.......##',
    '##..I...........I...##',
    '##..................##',
    '###..j..........j..###',
    '#####.....CC.....#####',
    '######....CC.....#####',
    '#######...CC....######',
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
    '##..#..#.....#..#...##',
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

// ------------------------------------------------------------------ chapter 3: Cinder Hamlet and Emberdeep Caldera

const CINDER = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTT',
  'T....,.....LL.......,....T',
  'T.rrrrrr...LL..RRRRRRRR..T',
  'T.rrrrrr...LL..RRRRRRRR..T',
  'T.hwhDwh...LL..hwwhDwwh..T',
  'T....=.....LL......=.....T',
  'T....======HH=======..j..T',
  'T.,.......=LL............T',
  'T.........=LL...S........T',
  'T.rrrrr...=LL..rrrrrr....T',
  'T.rrrrr...=LL..rrrrrr..,.T',
  'T.hwDwh...=LL..hwhDwh....T',
  'T...=.....=LL.....=......T',
  'T...=======HH======......T',
  'T.....,....LL.=......k.B.T',
  'T..O.......LL.=......@...T',
  'T.....d....LL.=....,.....T',
  'TT.........LL.=.........TT',
  'TTTTTTTTTTTTTT=TTTTTTTTTTT',
];

const CINDER_HALL = [
  '############',
  '############',
  '#Q...ss...Q#',
  '#..........#',
  '#...tttt...#',
  '#...tttt...#',
  '#..........#',
  '#l........l#',
  '#####XX#####',
];

const CALDERA1 = [
  '##########################',
  '##########################',
  '####....#..............###',
  '##......#..q.........N.###',
  '##.....................###',
  '##......#..............###',
  '##......#........q.....###',
  '####...................###',
  '###LLL.................###',
  '###LLLLLLLLLVLLLLLLLLLLLL#',
  '###.................LLLLL#',
  '##.....................###',
  '##.............q.......###',
  '##....q............L...###',
  '###................LL..###',
  '###....................###',
  '###########XX#############',
  '##########################',
];

const CALDERA2 = [
  '############################',
  '############################',
  '##.......LL......LL.......##',
  '##..U....LL......LL.......##',
  '##.......LL......LL.....q.##',
  '##.....z.LL......LL.......##',
  '##.......LL..q...LL.......##',
  '##.......LL......LL...q...##',
  '##.......LL......LL.......##',
  '##.q.....LL......LL.......##',
  '##.......LL..LL..LL.......##',
  '##.......LL......LL.......##',
  '##...LL..LL......LL.......##',
  '##...L...LL...z..LL....N..##',
  '##.......LL......LL.......##',
  '##.......LL......LL.......##',
  '############################',
  '############################',
];

const CALDERA3 = [
  '########################',
  '########################',
  '###LLL.....n......LLL###',
  '###LLL............LLL###',
  '##....................##',
  '##....................##',
  '##.....q..............##',
  '##....................##',
  '##..............q.....##',
  '##....................##',
  '##LL..q.............LL##',
  '##LL................LL##',
  '###..................###',
  '###........U.........###',
  '########################',
  '########################',
];

export const MAPS: Record<string, MapDef> = {
  world: {
    id: 'world',
    name: 'Aldmere',
    kind: 'world',
    rows: WORLD,
    music: 'field',
    battleBg: 'field',
    npcs: [
      // chapter 5: a lamplighter pedlar on the Brindle road during the Long Night
      { id: 'nightPedlar', x: 12, y: 12, look: 'merchant', dir: 'left', talk: 'nightPedlar', showIf: 'long_night', hideIf: 'long_night_over' },
      // bounty: Saltjaw lurks on the beach south of Port Wyn once the hunt is on
      { id: 'saltjaw', x: 41, y: 19, look: 'mon:saltjaw', talk: 'huntSaltjaw', showIf: 'bounty:saltjaw', hideIf: 'bounty_slain:saltjaw' },
      // chapter 4: bounties on the Duskmoor, and Lord Morvane waiting at the gate of Duskhold
      { id: 'bogking', x: 55, y: 34, look: 'mon:bogking', talk: 'huntBogking', showIf: 'bounty:bogking', hideIf: 'bounty_slain:bogking' },
      { id: 'nightmare', x: 67, y: 33, look: 'mon:nightmare', talk: 'huntNightmare', showIf: 'bounty:nightmare', hideIf: 'bounty_slain:nightmare' },
      { id: 'morvane', x: 40, y: 27, look: 'mon:morvane_gate', talk: 'duskGate', showIf: 'dusk_found', hideIf: 'dusk_taken' },
      ...ISLE_NPCS,
    ],
    warps: [
      { x: 11, y: 16, to: 'brindle', tx: 15, ty: 19, dir: 'up' },
      { x: 11, y: 2, to: 'cave1', tx: 7, ty: 21, dir: 'up' },
      { x: 39, y: 16, to: 'wyn', tx: 1, ty: 11, dir: 'right' },
      { x: 38, y: 2, to: 'tower1', tx: 10, ty: 14, dir: 'up' },
      { x: 25, y: 17, to: 'grotto1', tx: 11, ty: 20, dir: 'up' },
      { x: 28, y: 30, to: 'cinder', tx: 14, ty: 17, dir: 'up' },
      { x: 34, y: 37, to: 'caldera1', tx: 11, ty: 15, dir: 'up' },
      // chapter 5: the Drowned Lighthouse on its rock south-east of Port Wyn, open once the Long Night falls
      { x: 44, y: 22, to: 'lighthouse1', tx: 10, ty: 8, dir: 'up', showIf: 'long_night' },
      // chapter 5: Moonwell Hollow opens in the western mountains when the night falls; Lanternrest, once found
      { x: 3, y: 11, to: 'moon1', tx: 11, ty: 15, dir: 'up', showIf: 'long_night' },
      { x: 17, y: 9, to: 'lanternrest', tx: 12, ty: 15, dir: 'up', showIf: 'lantern_met' },
      // Thornveil Wood, once the party has been in it
      { x: 15, y: 13, to: 'thornveil', tx: 18, ty: 17, dir: 'up', showIf: 'thornveil_seen' },
      { x: 19, y: 33, to: 'barrow1', tx: 11, ty: 17, dir: 'up' },
      { x: 44, y: 31, to: 'mine1', tx: 10, ty: 17, dir: 'up', showIf: 'mine_key' },
      { x: 50, y: 35, to: 'mine4', tx: 10, ty: 1, dir: 'down' },
      { x: 57, y: 27, to: 'greyfen', tx: 12, ty: 17, dir: 'up' },
      { x: 70, y: 20, to: 'cove1', tx: 5, ty: 17, dir: 'up' },
      // chapter 7: the Kiln Isle, once the mist parts
      ...ISLE_WARPS,
      // chapter 9: the camp under Duskhold
      { x: 40, y: 27, to: LASTLIGHT_AT.map, tx: LASTLIGHT_AT.x, ty: LASTLIGHT_AT.y, dir: LASTLIGHT_AT.dir, showIf: 'chapter8_done' },
    ],
    chests: [],
    // the caldera's heat turns travellers back until the hamlet has told them what lives there
    triggers: [
      { x: 34, y: 36, script: 'calderaHeat', unless: 'met_marra' },
      { x: 44, y: 31, script: 'mineSealed', unless: 'mine_key' },
      { x: 40, y: 28, script: 'duskGate', if: 'dusk_found', unless: 'dusk_taken' },
      ...ISLE_TRIGGERS,
    ],
    gates: [
      { x: 21, y: 16, flag: 'pass_open' },
      // the storm tore down the bridge north of Port Wyn; Bram's crew rebuilds it
      { x: 38, y: 10, flag: 'bridge_fixed', to: 'V' },
      { x: 38, y: 11, flag: 'bridge_fixed', to: 'V' },
      // a wall of black glass seals the road to Duskhold (chapter 4 breaks it)
      { x: 40, y: 31, flag: 'duskroad_open', to: '=' },
      // chapter 5
      { x: 3, y: 11, flag: 'long_night', to: 'C' },
      { x: 17, y: 9, flag: 'lantern_met', to: 'B' },
      { x: 15, y: 13, flag: 'thornveil_seen', to: '$' },
      ...[[14, 12], [15, 12], [16, 12], [14, 13], [16, 13]].map(([x, y]) => ({ x, y, flag: 'thornveil_seen', to: 'F' })),
      ...ISLE_GATES,
    ],
    zones: [
      ISLE_ZONE,
      // chapter 4: the Duskmoor, and the Duskhold valley under the black glass
      { x0: 46, y0: 17, x1: 75, y1: 41, troops: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8'] },
      { x0: 36, y0: 26, x1: 45, y1: 30, troops: ['k1', 'k2', 'k3', 'k4'] },
      { x0: 0, y0: 0, x1: 23, y1: 24, troops: F_TROOPS },
      { x0: 24, y0: 0, x1: 47, y1: 24, troops: ['w1', 'w2', 'w3', 'w4', 'w5'] },
      { x0: 0, y0: 25, x1: 47, y1: 45, troops: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'] },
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
      { id: 'smith', x: 13, y: 12, look: 'garrick', dir: 'down', talk: 'smith' },
      { id: 'farmer', x: 9, y: 7, look: 'man', wander: true, talk: 'farmer' },
      { id: 'weaver', x: 18, y: 9, look: 'woman', wander: true, talk: 'weaver' },
      { id: 'pip', x: 6, y: 17, look: 'girl', wander: true, talk: 'pip' },
      { id: 'tam', x: 20, y: 17, look: 'boy', wander: true, talk: 'tam' },
      { id: 'nan', x: 24, y: 6, look: 'oldwoman', dir: 'down', talk: 'nan' },
      { id: 'gardener', x: 23, y: 15, look: 'man', dir: 'down', talk: 'gardener' },
    ],
    chests: [{ id: 'brindle_pond', x: 1, y: 18, gold: 30 }],
    triggers: [],
    arrive: [{ script: 'brindleHome', if: 'beat_sable', unless: 'brindle_home' }],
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
    npcs: [{ id: 'mom', x: 5, y: 3, look: 'mother', dir: 'down', talk: 'mom' }],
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
      { id: 'elder', x: 5, y: 3, look: 'elder', dir: 'down', talk: 'elder', hideIf: 'long_night_over' },
      // on the last morning she is out by the well (`crowd` in maps10.ts), and the lamplighter from the evening before is in here
      { id: 'dawnSage', x: 5, y: 3, look: 'lamplighter', dir: 'down', talk: 'dawnSage', showIf: 'long_night_over' },
      { id: 'lyra', x: 8, y: 4, look: 'lyra', dir: 'left', talk: 'elder', hideIf: 'met_elder' },
    ],
    chests: [{ id: 'elder_chest', x: 10, y: 3, item: 'ether' }],
    triggers: [],
    arrive: [{ script: 'elderIntro', unless: 'met_elder' }],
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
      { id: 'traveler', x: 8, y: 6, look: 'sailor', dir: 'left', talk: 'traveler', hideIf: 'met_odile' },
      // the cook of the last evening's supper: in the morning it is breakfast
      { id: 'dawnCook', x: 8, y: 6, look: 'woman', dir: 'left', talk: 'vgSupper', showIf: 'long_night_over' },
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
    warps: [{ x: 24, y: 17, to: 'cave2', tx: 12, ty: 12, dir: 'up' }],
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
    npcs: [
      { id: 'mossback', x: 12, y: 6, look: 'mon:mossback', talk: 'mossback', hideIf: 'beat_mossback' },
      { id: 'gravewing', x: 19, y: 10, look: 'mon:gravewing', talk: 'huntGravewing', showIf: 'bounty:gravewing', hideIf: 'bounty_slain:gravewing' },
    ],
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
  // ------------------------------------------------------------------ chapter 3 side dungeon
  barrow1: {
    id: 'barrow1',
    name: 'The Glass Barrow',
    kind: 'keep',
    rows: BARROW1,
    music: 'dungeon',
    battleBg: 'cave',
    dark: true,
    exit: { to: 'world', tx: 19, ty: 34 },
    warps: [{ x: 12, y: 2, to: 'barrow2', tx: 11, ty: 11, dir: 'up' }],
    npcs: [],
    chests: [
      { id: 'barrow1_a', x: 3, y: 7, item: 'salve' },
      { id: 'barrow1_b', x: 22, y: 7, item: 'runeblade' },
      { id: 'barrow1_c', x: 3, y: 14, item: 'frostflask', count: 3 },
      { id: 'barrow1_d', x: 21, y: 12, gold: 800 },
    ],
    triggers: [],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['b1', 'b2', 'b3', 'b5'] }],
  },
  barrow2: {
    id: 'barrow2',
    name: 'Barrow, Hall of Names',
    kind: 'keep',
    rows: BARROW2,
    music: 'dungeon',
    battleBg: 'cave',
    dark: true,
    warps: [
      { x: 11, y: 11, to: 'barrow1', tx: 12, ty: 3, dir: 'down' },
      { x: 11, y: 4, to: 'barrow3', tx: 9, ty: 10, dir: 'up' },
    ],
    npcs: [],
    chests: [
      { id: 'barrow2_a', x: 3, y: 8, item: 'elixir' },
      { id: 'barrow2_b', x: 20, y: 8, item: 'sagerobe' },
      { id: 'barrow2_c', x: 15, y: 3, item: 'ether', count: 3 },
    ],
    triggers: [],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['b2', 'b3', 'b4', 'b5'] }],
  },
  barrow3: {
    id: 'barrow3',
    name: 'Barrow, Keeper\'s Rest',
    kind: 'keep',
    rows: BARROW3,
    music: 'dungeon',
    battleBg: 'cave',
    dark: true,
    warps: [{ x: 9, y: 10, to: 'barrow2', tx: 11, ty: 5, dir: 'down' }],
    npcs: [{ id: 'warden', x: 9, y: 4, look: 'mon:warden', talk: 'warden', hideIf: 'beat_warden' }],
    chests: [
      { id: 'barrow_lamp', x: 9, y: 2, item: 'keeperlamp' },
      { id: 'barrow3_a', x: 3, y: 7, item: 'plume', count: 2 },
      { id: 'barrow3_b', x: 16, y: 7, gold: 600 },
    ],
    triggers: [7, 8, 9, 10, 11, 12].map((x) => ({ x, y: 5, script: 'warden', unless: 'beat_warden' })),
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['b3', 'b4', 'b5'] }],
  },
  // ------------------------------------------------------------------ chapter 2 side dungeon
  grotto1: {
    id: 'grotto1',
    name: 'Gullcliff Grotto',
    kind: 'cave',
    rows: GROTTO1,
    music: 'dungeon',
    battleBg: 'cave',
    exit: { to: 'world', tx: 25, ty: 18 },
    warps: [{ x: 22, y: 4, to: 'grotto2', tx: 11, ty: 13, dir: 'up' }],
    npcs: [],
    chests: [
      { id: 'grotto1_a', x: 4, y: 3, item: 'ether', count: 2 },
      { id: 'grotto1_b', x: 26, y: 9, gold: 250 },
      { id: 'grotto1_c', x: 3, y: 9, item: 'moonstaff' },
      { id: 'grotto1_d', x: 25, y: 14, item: 'plume' },
    ],
    triggers: [],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['g1', 'g2', 'g3', 'g4', 'g5', 'g6'] }],
  },
  grotto2: {
    id: 'grotto2',
    name: 'Gullcliff, Tide Pool',
    kind: 'cave',
    rows: GROTTO2,
    music: 'dungeon',
    battleBg: 'cave',
    dark: true,
    warps: [{ x: 11, y: 13, to: 'grotto1', tx: 22, ty: 5, dir: 'down' }],
    npcs: [
      { id: 'tidemaw', x: 11, y: 8, look: 'mon:tidemaw', talk: 'tidemaw', hideIf: 'beat_tidemaw' },
      { id: 'corin', x: 8, y: 2, look: 'boy', dir: 'down', talk: 'corin', hideIf: 'corin_home' },
    ],
    chests: [
      { id: 'grotto2_a', x: 4, y: 13, item: 'tonic', count: 3 },
      { id: 'grotto2_b', x: 19, y: 13, item: 'scale' },
      { id: 'grotto2_c', x: 15, y: 2, gold: 400 },
    ],
    triggers: [
      { x: 11, y: 10, script: 'tidemaw', unless: 'beat_tidemaw' },
      { x: 12, y: 10, script: 'tidemaw', unless: 'beat_tidemaw' },
    ],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['g4', 'g5', 'g6', 'g7'] }],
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
      { id: 'fisher', x: 26, y: 8, look: 'nell', dir: 'right', talk: 'fisher', hideIf: 'ch10_start+grotto_reward' },
      { id: 'oldsalt', x: 27, y: 11, look: 'sailor', dir: 'down', talk: 'oldsalt' },
      { id: 'tess', x: 9, y: 8, look: 'girl', wander: true, talk: 'tess' },
      { id: 'rowan', x: 19, y: 13, look: 'boy', wander: true, talk: 'rowan' },
      { id: 'netter', x: 22, y: 6, look: 'man', wander: true, talk: 'netter' },
      { id: 'gran', x: 9, y: 17, look: 'oldwoman', dir: 'down', talk: 'gran' },
      { id: 'homeSailor', x: 13, y: 12, look: 'sailor', wander: true, talk: 'homeSailor', showIf: 'met_odile' },
      { id: 'corinHome', x: 24, y: 9, look: 'boy', dir: 'left', talk: 'corinHome', showIf: 'corin_home', hideIf: 'ch10_start+grotto_reward' },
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
      { id: 'odile', x: 5, y: 3, look: 'odile', dir: 'down', talk: 'odile', hideIf: 'ch10_start' },
      { id: 'tobin', x: 7, y: 4, look: 'tobin', dir: 'left', talk: 'odile', hideIf: 'met_odile' },
    ],
    chests: [{ id: 'chapel_chest', x: 10, y: 3, item: 'ether', count: 2 }],
    triggers: [],
    arrive: [{ script: 'odileIntro', unless: 'met_odile' }],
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
    npcs: [{ id: 'bram', x: 4, y: 3, look: 'bram', dir: 'down', talk: 'bram', hideIf: 'ch10_start' }],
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
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['t1', 't2', 't4', 't6'] }],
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
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['t2', 't3', 't4', 't5', 't7', 't8'] }],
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
  // ------------------------------------------------------------------ chapter 3
  cinder: {
    id: 'cinder',
    name: 'Cinder Hamlet',
    kind: 'town',
    theme: 'ash',
    rows: CINDER,
    music: 'cinder',
    battleBg: 'ash',
    exit: { to: 'world', tx: 28, ty: 31 },
    warps: [
      { x: 5, y: 4, to: 'cinder_inn', tx: 5, ty: 7, dir: 'up' },
      { x: 19, y: 4, to: 'cinder_hall', tx: 5, ty: 7, dir: 'up' },
      { x: 4, y: 11, to: 'cinder_shop', tx: 4, ty: 6, dir: 'up' },
      { x: 18, y: 11, to: 'cinder_smith', tx: 4, ty: 6, dir: 'up' },
    ],
    npcs: [
      { id: 'corran', x: 15, y: 16, look: 'guard', dir: 'left', talk: 'corran' },
      { id: 'ashwife', x: 7, y: 8, look: 'woman', wander: true, talk: 'ashwife' },
      { id: 'miner', x: 21, y: 8, look: 'man', wander: true, talk: 'miner' },
      { id: 'cinderGirl', x: 17, y: 15, look: 'girl', wander: true, talk: 'cinderGirl' },
      { id: 'oldhal', x: 4, y: 15, look: 'hal', dir: 'right', talk: 'oldhal' },
      { id: 'pilgrim', x: 18, y: 8, look: 'priest', dir: 'left', talk: 'pilgrim' },
    ],
    chests: [{ id: 'cinder_well', x: 2, y: 16, item: 'frostflask', count: 2 }],
    triggers: [],
    arrive: [{ script: 'cinderArrive', unless: 'cinder_met' }],
    objects: [
      { x: 16, y: 8, script: 'bountyBoard' },
      { x: 21, y: 15, script: 'campfire' },
    ],
  },
  cinder_inn: {
    id: 'cinder_inn',
    name: 'The Banked Fire',
    kind: 'interior',
    rows: INN,
    music: 'cinder',
    battleBg: 'ash',
    exit: { to: 'cinder', tx: 5, ty: 5 },
    warps: [],
    npcs: [
      { id: 'cinderInnkeep', x: 2, y: 3, look: 'innkeep', dir: 'down', talk: 'cinderInn' },
      { id: 'gull', x: 8, y: 6, look: 'sailor', dir: 'left', talk: 'gull', hideIf: 'met_greyfen' },
    ],
    chests: [],
    triggers: [],
  },
  cinder_hall: {
    id: 'cinder_hall',
    name: 'Long Hall',
    kind: 'interior',
    rows: CINDER_HALL,
    music: 'cinder',
    battleBg: 'ash',
    exit: { to: 'cinder', tx: 19, ty: 5 },
    warps: [],
    npcs: [{ id: 'marra', x: 5, y: 3, look: 'marra9', dir: 'down', talk: 'marra', hideIf: 'ch9_start' }],
    chests: [{ id: 'hall_chest', x: 10, y: 6, item: 'ether', count: 2 }],
    triggers: [],
  },
  cinder_shop: {
    id: 'cinder_shop',
    name: 'Cinder Stores',
    kind: 'interior',
    rows: SHOP,
    music: 'cinder',
    battleBg: 'ash',
    exit: { to: 'cinder', tx: 4, ty: 12 },
    warps: [],
    npcs: [{ id: 'cinderGrocer', x: 2, y: 3, look: 'merchant', dir: 'down', talk: 'cinderGrocer' }],
    chests: [],
    triggers: [],
  },
  cinder_smith: {
    id: 'cinder_smith',
    name: 'Ashforge',
    kind: 'interior',
    rows: SHOP,
    music: 'cinder',
    battleBg: 'ash',
    exit: { to: 'cinder', tx: 18, ty: 12 },
    warps: [],
    npcs: [{ id: 'cinderSmith', x: 2, y: 3, look: 'man', dir: 'down', talk: 'cinderSmith' }],
    chests: [],
    triggers: [],
  },
  caldera1: {
    id: 'caldera1',
    name: 'Emberdeep Caldera',
    kind: 'cave',
    theme: 'ash',
    rows: CALDERA1,
    music: 'caldera',
    battleBg: 'ash',
    exit: { to: 'world', tx: 34, ty: 36 },
    warps: [{ x: 21, y: 3, to: 'caldera2', tx: 4, ty: 4, dir: 'down' }],
    npcs: [{ id: 'smolder', x: 4, y: 4, look: 'mon:smolder', talk: 'huntSmolder', showIf: 'bounty:smolder', hideIf: 'bounty_slain:smolder' }],
    chests: [
      { id: 'cal1_a', x: 3, y: 12, item: 'tonic', count: 3 },
      { id: 'cal1_b', x: 22, y: 12, item: 'frostflask', count: 2 },
      { id: 'cal1_c', x: 3, y: 3, gold: 400 },
    ],
    triggers: [],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['v1', 'v2', 'v3', 'v4'] }],
  },
  caldera2: {
    id: 'caldera2',
    name: 'Emberdeep: Magma Vents',
    kind: 'cave',
    theme: 'ash',
    rows: CALDERA2,
    music: 'caldera',
    battleBg: 'ash',
    warps: [
      { x: 4, y: 3, to: 'caldera1', tx: 21, ty: 4, dir: 'down' },
      { x: 23, y: 13, to: 'caldera3', tx: 11, ty: 12, dir: 'up' },
    ],
    npcs: [],
    chests: [
      { id: 'cal2_a', x: 3, y: 14, item: 'ether', count: 2 },
      { id: 'cal2_b', x: 15, y: 2, item: 'amulet' },
      { id: 'cal2_c', x: 25, y: 2, item: 'salve' },
    ],
    triggers: [],
    objects: [
      { x: 7, y: 5, script: 'sluiceA' },
      { x: 14, y: 13, script: 'sluiceB' },
    ],
    // turning a sluice wheel lets the lava drain from one crossing, which cools to stone
    gates: [
      { x: 9, y: 8, flag: 'sluice_a' },
      { x: 10, y: 8, flag: 'sluice_a' },
      { x: 17, y: 4, flag: 'sluice_b' },
      { x: 18, y: 4, flag: 'sluice_b' },
    ],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['v2', 'v3', 'v5', 'v6'] }],
  },
  caldera3: {
    id: 'caldera3',
    name: 'Pyreclaw\'s Nest',
    kind: 'cave',
    theme: 'ash',
    rows: CALDERA3,
    music: 'caldera',
    battleBg: 'ash',
    warps: [{ x: 11, y: 13, to: 'caldera2', tx: 23, ty: 12, dir: 'up' }],
    npcs: [{ id: 'pyreclaw', x: 11, y: 5, look: 'mon:pyreclaw', talk: 'pyreclaw', hideIf: 'beat_pyreclaw' }],
    chests: [{ id: 'nest_hoard', x: 16, y: 3, item: 'drakescale' }],
    triggers: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21].map((x) => ({ x, y: 9, script: 'pyreclaw', unless: 'beat_pyreclaw' })),
    objects: [{ x: 11, y: 2, script: 'nestAltar' }],
  },
  ...MAPS4,
  // ------------------------------------------------------------------ chapter 5 (src/data/maps5.ts)
  ...MAPS5,
  ...MAPS6,
  ...MAPS7,
  ...MAPS8,
  ...MAPS9,
  ...MAPS10,
};

// the morning after chapter 10, a new voice in every town
for (const m of MORNING) MAPS[m.map].npcs.push({ id: `morning_${m.map}`, x: m.x, y: m.y, look: m.look, dir: m.dir, talk: `morning:${m.map}`, showIf: 'long_night_over' });
for (const s of STAND_INS) MAPS[s.map].npcs.push({ id: `stand_${s.id}`, x: s.x, y: s.y, look: s.look, dir: s.dir, talk: `stand:${s.id}`, showIf: s.showIf });
for (const v of VISITORS) MAPS[v.map].npcs.push({ id: `built_${v.id}`, x: v.x, y: v.y, look: v.look, dir: v.dir, talk: `built:${v.id}`, showIf: v.flag });

/** the arrival scene to play on entering a map, if any (see MapDef.arrive) */
export function arrivalScript(map: MapDef, flags: readonly string[]): string | null {
  const a = map.arrive?.find((t) => (!t.unless || !flags.includes(t.unless)) && (!t.if || flags.includes(t.if)));
  return a?.script ?? null;
}
