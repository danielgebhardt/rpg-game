/**
 * Chapter 7, The Dawnforge: the Kiln Isle. An island that the world map shows once two shards part its mist
 * (flag `isle_shown`), with Cullet (a village of glassblowers), Slagdeep (three floors, the First Flame), Mount
 * Kiln and the Dawnforge inside it (four floors), and the optional Mirror Caverns (three floors and the Oath
 * Hall). Three of the heroes' own quests have a place of their own: Starfall Crater (Lyra), the Quiet House
 * (Tobin) and Blackwater Cove (Vex); Kael's is in the Oath Hall.
 */
import type { MapDef } from './maps';

// ------------------------------------------------------------------ the island on the world map

/** Where the island's top left corner lies on the world map, and its tiles ('~' stays sea). */
export const ISLE_AT = { x: 50, y: 3 };
export const ISLE = [
  '~~~~~~~[[[[[~~~~~~~~~~',
  '~~~~~[[[[3[[[[~~~~~~~~',
  '~~~::[[[[=[[[{:~~~~~~~',
  '~~::{{{{{={{{}7}:~~~~~',
  '~::{1{{{{={{}}}=}{:~~~',
  '~:{{={{{{={{}}}={4{:~~',
  '~:{{=={{{={{}{{=={={:~',
  '~::{{=={2==={{{{=={::~',
  '~~:{{=========={={::~~',
  '~~:::5={{{{}}{==={:~~~',
  '~~~::=::::{{}}6{:::~~~',
  '~~~~~~~:::::::::~~~~~~',
];

/** The island as world map gates: sea until the mist parts. */
export const ISLE_GATES: NonNullable<MapDef['gates']> = ISLE.flatMap((row, y) =>
  [...row].flatMap((ch, x) => (ch === '~' ? [] : [{ x: ISLE_AT.x + x, y: ISLE_AT.y + y, flag: 'isle_shown', to: ch }])),
);
const at = (ch: string) => {
  const y = ISLE.findIndex((r) => r.includes(ch));
  return { x: ISLE_AT.x + ISLE[y].indexOf(ch), y: ISLE_AT.y + y };
};
/** The world map's ways into the island's places, and where each lets the party out again (the tile below). */
const PLACE = { slag: at('1'), cullet: at('2'), kiln: at('3'), crater: at('4'), quiet: at('5'), cove: at('6'), mirrors: at('7') };
const outside = (p: { x: number; y: number }) => ({ to: 'world', tx: p.x, ty: p.y + 1 });
export const ISLE_WARPS: MapDef['warps'] = [
  { ...PLACE.cullet, to: 'cullet', tx: 12, ty: 16, dir: 'up', showIf: 'isle_shown' },
  { ...PLACE.slag, to: 'slag1', tx: 12, ty: 12, dir: 'up', showIf: 'isle_shown' },
  { ...PLACE.kiln, to: 'forge1', tx: 12, ty: 11, dir: 'up', showIf: 'reforged' },
  { ...PLACE.crater, to: 'isle_crater', tx: 11, ty: 11, dir: 'up', showIf: 'isle_shown' },
  { ...PLACE.quiet, to: 'isle_quiet', tx: 9, ty: 10, dir: 'up', showIf: 'quiet_quest' },
  { ...PLACE.cove, to: 'isle_cove', tx: 12, ty: 12, dir: 'up', showIf: 'cove7_quest' },
  { ...PLACE.mirrors, to: 'mirror1', tx: 12, ty: 11, dir: 'up', showIf: 'isle_shown' },
];
/** Doors that are not open yet say why. */
export const ISLE_TRIGGERS: MapDef['triggers'] = [
  { ...PLACE.kiln, script: 'kilnShut', if: 'isle_shown', unless: 'reforged' },
  { ...PLACE.quiet, script: 'quietShut', if: 'isle_shown', unless: 'quiet_quest' },
  { ...PLACE.cove, script: 'coveShut', if: 'isle_shown', unless: 'cove7_quest' },
];
export const ISLE_NPCS: MapDef['npcs'] = [
  { id: 'oldbellows', x: ISLE_AT.x + 13, y: ISLE_AT.y + 5, look: 'mon:oldbellows', talk: 'huntBellows', showIf: 'bounty:oldbellows', hideIf: 'bounty_slain:oldbellows' },
];

// ------------------------------------------------------------------ Cullet

const CULLET = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TP..l.....l.......l.....l.PT',
  'T.rrrrr....RRRRRRR...rrrrr.T',
  'T.rrrrr....RRRRRRR...rrrrr.T',
  'T.hwDwh....hwwhDwh...hwDwh.T',
  'T...=..........=.......=...T',
  'T...====================...T',
  'T.........=..666......1....T',
  'T,........=..666.....S.....T',
  'T..q......=...........,....T',
  'T.rrrrr...=.........rrrrr..T',
  'T.rrrrr...=.........rrrrr..T',
  'T.hwDwh...=..@......hwDwh..T',
  'T...=.....=...........=....T',
  'T...===================....T',
  'T.....,.....=......,.......T',
  'TP..K.......=........K....PT',
  'TTTTTTTTTTTT=TTTTTTTTTTTTTTT',
];

const INN = [
  '############',
  '############',
  '#e.e.e..B.p#',
  '#..........#',
  '#ccc...tt..#',
  '#......tt..#',
  '#p.........#',
  '#k........B#',
  '#####XX#####',
];

const SHOP = [
  '##########',
  '##########',
  '#ssss..pk#',
  '#........#',
  '#cccc....#',
  '#........#',
  '#B......k#',
  '####XX####',
];

const FORGEHALL = [
  '############',
  '############',
  '#s.s666s.s.#',
  '#..........#',
  '#.1......1.#',
  '#..........#',
  '#..........#',
  '#p........p#',
  '#####XX#####',
];

const INFIRMARY = [
  '############',
  '############',
  '#ss.e.e.e.p#',
  '#..........#',
  '#...e.e.e..#',
  '#..........#',
  '#k........p#',
  '#####XX#####',
];

// ------------------------------------------------------------------ Slagdeep, three floors

const SLAG1 = [
  '############################',
  '############################',
  '##......LL........##......##',
  '##..N...LL........##..q...##',
  '##......LL..i.....##......##',
  '##......LL........##......##',
  '##..q...LL................##',
  '##......LL........##......##',
  '##......LL....i...##..$...##',
  '########LL##########......##',
  '##......LL................##',
  '##..@.................q...##',
  '##........................##',
  '############XX##############',
  '############################',
];

const SLAG2 = [
  '############################',
  '############################',
  '##......##........##......##',
  '##..U...##...$....##..$...##',
  '##......##........##......##',
  '##................LL......##',
  '##..i...##....i...##......##',
  '##......##........##..q...##',
  '######################..####',
  '##......##........##......##',
  '##......##..L..L..##......##',
  '##................LL......##',
  '##..N...##..L..L..##......##',
  '##......##........##......##',
  '############################',
];

const SLAG3 = [
  '########################',
  '########################',
  '###i......n.......i#####',
  '###...............######',
  '##LL..I.......I...LL####',
  '##LL..............LL####',
  '##..................####',
  '##....I.......I.....####',
  '##..@...............####',
  '###.......U........#####',
  '########################',
];

// ------------------------------------------------------------------ the Dawnforge, four floors

const FORGE1 = [
  '##########################',
  '##########################',
  '##......###....###......##',
  '##..4...###..N.###...4..##',
  '##......###....###......##',
  '##......####!!####......##',
  '##......................##',
  '##..I....I......I....I..##',
  '##......................##',
  '##..1..q..........q..1..##',
  '##......................##',
  '##..@.................q.##',
  '############XX############',
  '##########################',
];

const FORGE2 = [
  '############################',
  '############################',
  '##......##........##......##',
  '##..U...##..1..1..##..N...##',
  '##......##........##......##',
  '##................!!......##',
  '##..L...##..L..L..##......##',
  '##..L...##........##......##',
  '####..######..######..######',
  '##......##........##......##',
  '##..q...LL........LL..@...##',
  '##......##..K..K..##......##',
  '##......##........##......##',
  '############################',
];

const FORGE3 = [
  '############################',
  '############################',
  '##......###.N..###........##',
  '##..3...###....###.....3..##',
  '##......####!!####........##',
  '##......##........##......##',
  '##..........I.Q.I.........##',
  '##......##........##......##',
  '##..Q...##..3.....##.Q....##',
  '##......##........##......##',
  '##..........q...q.........##',
  '##..U...##........##..@...##',
  '############################',
];

const FORGE4 = [
  '########################',
  '########################',
  '###K.....616......K#####',
  '###...............######',
  '##LL..I.......I...LL####',
  '##LL..............LL####',
  '##..................####',
  '##....I.......I.....####',
  '##..@...............####',
  '###.......U........#####',
  '########################',
];

// ------------------------------------------------------------------ the Mirror Caverns (optional), three floors and the Oath Hall

const MIRROR1 = [
  '##########################',
  '##########################',
  '##......###....###......##',
  '##.3.N.3###...N###..K...##',
  '#####!#####....###......##',
  '##......................##',
  '##..3....3......3....3..##',
  '##......................##',
  '##..q..........q........##',
  '##..3....3......3....3..##',
  '##......................##',
  '##..@...............q...##',
  '############XX############',
  '##########################',
];

const MIRROR2 = [
  '##########################',
  '##########################',
  '##..U.....3.....3.......##',
  '##......................##',
  '####################....##',
  '##......3......3........##',
  '##......................##',
  '##....####################',
  '##.......3.......3......##',
  '##......................##',
  '####################....##',
  '##..N....3......3.......##',
  '##......................##',
  '##########################',
];

const MIRROR3 = [
  '########################',
  '########################',
  '###3.3....3....3..3#####',
  '###...............######',
  '##....3.......3.....####',
  '##..................####',
  '##..................####',
  '##....3.......3.....####',
  '##..@...............####',
  '###.......U........#####',
  '########################',
];

const OATHHALL = [
  '####################',
  '####################',
  '##j......3......j.##',
  '##................##',
  '##..I..........I..##',
  '##......CC........##',
  '##..I...CC.....I..##',
  '##......CC........##',
  '##......CC........##',
  '##.......U........##',
  '####################',
];

// ------------------------------------------------------------------ the heroes' own places

const CRATER = [
  'TTTTTTTTTTTTTTTTTTTTTTTT',
  'TP....,......,........PT',
  'T...q......K.......q...T',
  'T..........,...........T',
  'TP....LL........LL....PT',
  'T....LL....KK....LL....T',
  'T....L............L....T',
  'T......................T',
  'T....LL..........LL....T',
  'T.....LL........LL.....T',
  'T..@....L......L.......T',
  'T.........,............T',
  'TTTTTTTTTTT==TTTTTTTTTTT',
];

const QUIET = [
  '######################',
  '######################',
  '##..e..e..n..e..e..###',
  '##.................###',
  '##.................###',
  '##.................###',
  '##.e..e......e..e..###',
  '##.................###',
  '##.e..e......e..e..###',
  '##.................###',
  '##..@............s.###',
  '#########XX###########',
  '######################',
];

/** Lit ground ('5') is what the watchmen's lanterns see. */
const COVE = [
  '~~~~~~~~~~~~~~~~~~~~~~~~~~',
  '~~~~~~~~~YkYYYBY~~~~~~~~~~',
  '~~~~~~~~~YYYNYYY~~~~~~~~~~',
  '~~~~~~~~~YBYYYkY~~~~~~~~~~',
  '~~~~~~~~~~~YY~~~~~~~~~~~~~',
  'T..........YY.........q.PT',
  'Tq.....55555555......q...T',
  'T..qq..qq..qq..qq...q....T',
  'T...55555.5555555555.....T',
  'T.q..qq.......q....qq....T',
  'T..q.....55555555....q...T',
  'T....q...............@...T',
  'TP..........==..........PT',
  'TTTTTTTTTTTT==TTTTTTTTTTTT',
];

const HOLD = [
  '####################',
  '####################',
  '##kk....ss....BBk.##',
  '##................##',
  '##.B............k.##',
  '##................##',
  '##..t..........t..##',
  '##k..............B##',
  '##kk............kk##',
  '#########XX#########',
  '####################',
];

const ISLE_TROOPS = ['ki1', 'ki2', 'ki3', 'ki4', 'ki5'];
const SLAG = ['sd1', 'sd2', 'sd3', 'sd4', 'sd5'];
const MIRRORS = ['mc1', 'mc2', 'mc3', 'mc4', 'mc5'];
const FORGE = ['df1', 'df2', 'df3', 'df4', 'df5'];
/** The world map's encounter zone over the island. */
export const ISLE_ZONE = { x0: 48, y0: 0, x1: 75, y1: 16, troops: ISLE_TROOPS, battleBg: 'kiln' as const };

const everywhere = (troops: string[]): MapDef['zones'] => [{ x0: 0, y0: 0, x1: 99, y1: 99, troops }];
const span = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** A row of tiles that a boss's scene plays from, so it can't be walked around. */
const line = (y: number, a: number, b: number, script: string, unless: string) => span(a, b).map((x) => ({ x, y, script, unless }));

/** A room of Cullet: one keeper, maybe others, the door back out. */
function room(id: string, name: string, rows: string[], door: [number, number], npcs: MapDef['npcs'], more: Partial<MapDef> = {}): MapDef {
  return { id, name, kind: 'interior', rows, music: 'cullet', battleBg: 'kiln', exit: { to: 'cullet', tx: door[0], ty: door[1] + 1 }, warps: [], npcs, chests: [], triggers: [], ...more };
}

export const MAPS7: Record<string, MapDef> = {
  cullet: {
    id: 'cullet',
    name: 'Cullet',
    kind: 'town',
    theme: 'kiln',
    rows: CULLET,
    music: 'cullet',
    battleBg: 'kiln',
    exit: outside(PLACE.cullet),
    warps: [
      { x: 4, y: 4, to: 'cu_inn', tx: 5, ty: 7, dir: 'up' },
      { x: 15, y: 4, to: 'cu_forge', tx: 5, ty: 7, dir: 'up' },
      { x: 23, y: 4, to: 'cu_infirmary', tx: 5, ty: 6, dir: 'up' },
      { x: 4, y: 12, to: 'cu_shop', tx: 4, ty: 6, dir: 'up' },
      { x: 22, y: 12, to: 'cu_smith', tx: 4, ty: 6, dir: 'up' },
    ],
    npcs: [
      { id: 'cuGate', x: 14, y: 15, look: 'guard', dir: 'left', talk: 'cuGate' },
      { id: 'cuFerry', x: 24, y: 15, look: 'sailor', dir: 'left', talk: 'cuFerry' },
      { id: 'cuBoy', x: 8, y: 9, look: 'boy', wander: true, talk: 'cuBoy' },
      { id: 'cuBlower', x: 16, y: 9, look: 'man', dir: 'up', talk: 'cuBlower' },
      { id: 'cuWoman', x: 18, y: 13, look: 'woman', wander: true, talk: 'cuWoman' },
    ],
    // built with the party's gold (projects.ts)
    gates: [
      ...[[15, 11], [19, 10]].map(([x, y]) => ({ x, y, flag: 'cu_garden', to: 'K' })),
      { x: 17, y: 10, flag: 'cu_garden', to: 'l' },
      ...[[15, 10], [16, 11], [17, 11], [18, 11], [18, 10], [19, 11]].map(([x, y]) => ({ x, y, flag: 'cu_garden', to: '*' })),
    ],
    chests: [{ id: 'cu_crate', x: 26, y: 9, item: 'megatonic', count: 2 }],
    triggers: [],
    arrive: [{ script: 'culletArrive', unless: 'cullet_met' }],
    objects: [
      { x: 13, y: 12, script: 'campfire' },
      { x: 21, y: 8, script: 'culletBoard' },
      // the great kiln is cold until the First Flame is home
      ...[13, 14, 15].flatMap((x) => [7, 8].map((y) => ({ x, y, script: 'coldKiln', emptyIf: 'reforged', emptyTile: 'furnace' }))),
    ],
  },
  cu_inn: room('cu_inn', 'The Warm Pane', INN, [4, 4], [
    { id: 'culletInnkeep', x: 2, y: 3, look: 'innkeep', dir: 'down', talk: 'culletInn' },
    { id: 'ravel', x: 9, y: 5, look: 'ravel', dir: 'left', talk: 'ravel', hideIf: 'ch10_start+heart_vex' },
  ]),
  cu_forge: room('cu_forge', 'Ansa\'s Forge', FORGEHALL, [15, 4], [{ id: 'ansa', x: 5, y: 3, look: 'ansa', dir: 'down', talk: 'ansa', hideIf: 'ch9_start' }], {
    chests: [{ id: 'cu_forge_chest', x: 10, y: 3, item: 'hiether', count: 2 }],
    objects: [4, 5, 6].map((x) => ({ x, y: 2, script: 'coldKiln', emptyIf: 'reforged', emptyTile: 'furnace' })),
  }),
  cu_infirmary: room('cu_infirmary', 'The Infirmary', INFIRMARY, [23, 4], [
    { id: 'brannoc', x: 3, y: 3, look: 'brannoc', dir: 'down', talk: 'brannoc' },
    { id: 'cuPatient', x: 7, y: 3, look: 'oldman', dir: 'down', talk: 'cuPatient' },
  ]),
  cu_shop: room('cu_shop', 'Bubbles & Balms', SHOP, [4, 12], [{ id: 'culletGrocer', x: 2, y: 3, look: 'merchant', dir: 'down', talk: 'culletGrocer' }]),
  cu_smith: room('cu_smith', 'Clearglass Arms', SHOP, [22, 12], [{ id: 'culletSmith', x: 2, y: 3, look: 'woman', dir: 'down', talk: 'culletSmith' }]),

  // ---------------------------------------------------------------- Slagdeep
  slag1: {
    id: 'slag1',
    name: 'Slagdeep: The Tapping Floor',
    kind: 'cave',
    theme: 'slag',
    rows: SLAG1,
    music: 'caldera',
    battleBg: 'forge',
    exit: outside(PLACE.slag),
    warps: [{ x: 4, y: 3, to: 'slag2', tx: 4, ty: 4, dir: 'down' }],
    npcs: [],
    chests: [
      { id: 'slag1_a', x: 12, y: 2, item: 'rimeflask', count: 3 },
      { id: 'slag1_b', x: 25, y: 2, gold: 2400 },
      { id: 'slag1_c', x: 6, y: 8, item: 'elixir' },
    ],
    triggers: [],
    arrive: [{ script: 'slagEnter', unless: 'slag_seen' }],
    objects: [
      { x: 4, y: 11, script: 'campfire' },
      { x: 22, y: 8, script: 'slagLeverA', emptyIf: 'slag_a', emptyTile: 'leverDown' },
    ],
    gates: [
      { x: 8, y: 5, flag: 'slag_a' },
      { x: 9, y: 5, flag: 'slag_a' },
    ],
    zones: everywhere(SLAG),
  },
  slag2: {
    id: 'slag2',
    name: 'Slagdeep: The Cinder Galleries',
    kind: 'cave',
    theme: 'slag',
    rows: SLAG2,
    music: 'caldera',
    battleBg: 'forge',
    dark: true,
    warps: [
      { x: 4, y: 3, to: 'slag1', tx: 4, ty: 4, dir: 'down' },
      { x: 4, y: 12, to: 'slag3', tx: 10, ty: 8, dir: 'up' },
    ],
    npcs: [],
    chests: [
      { id: 'slag2_a', x: 3, y: 6, item: 'megatonic', count: 3 },
      { id: 'slag2_b', x: 25, y: 13, item: 'forgegloves' },
      { id: 'slag2_c', x: 16, y: 2, gold: 2600 },
    ],
    triggers: [],
    objects: [
      { x: 13, y: 3, script: 'slagLeverB', emptyIf: 'slag_b', emptyTile: 'leverDown' },
      { x: 22, y: 3, script: 'slagLeverC', emptyIf: 'slag_c', emptyTile: 'leverDown' },
    ],
    gates: [
      { x: 18, y: 5, flag: 'slag_b' },
      { x: 19, y: 5, flag: 'slag_b' },
      { x: 18, y: 11, flag: 'slag_c' },
      { x: 19, y: 11, flag: 'slag_c' },
    ],
    zones: everywhere(SLAG),
  },
  slag3: {
    id: 'slag3',
    name: 'Slagdeep: The First Hearth',
    kind: 'cave',
    theme: 'slag',
    rows: SLAG3,
    music: 'caldera',
    battleBg: 'forge',
    warps: [{ x: 10, y: 9, to: 'slag2', tx: 4, ty: 11, dir: 'up' }],
    npcs: [{ id: 'slagfather', x: 10, y: 4, look: 'mon:slagfather', talk: 'slagfather', hideIf: 'beat_slagfather' }],
    chests: [{ id: 'slag3_spoils', x: 17, y: 3, item: 'stoneseed' }],
    triggers: line(6, 2, 19, 'slagfather', 'beat_slagfather'),
    objects: [
      { x: 4, y: 8, script: 'campfire' },
      { x: 10, y: 2, script: 'firstHearth' },
    ],
  },

  // ---------------------------------------------------------------- the Dawnforge
  forge1: {
    id: 'forge1',
    name: 'The Dawnforge: Bellows Hall',
    kind: 'tower',
    theme: 'forge',
    rows: FORGE1,
    music: 'dawnforge',
    battleBg: 'forge',
    exit: outside(PLACE.kiln),
    warps: [{ x: 13, y: 3, to: 'forge2', tx: 4, ty: 4, dir: 'down' }],
    npcs: [],
    chests: [
      { id: 'forge1_a', x: 2, y: 2, item: 'megatonic', count: 3 },
      { id: 'forge1_b', x: 23, y: 2, gold: 3000 },
    ],
    triggers: [],
    arrive: [{ script: 'forgeEnter', unless: 'forge_seen' }],
    objects: [
      { x: 4, y: 11, script: 'campfire' },
      { x: 4, y: 3, script: 'bellowsA', emptyIf: 'bellows_a', emptyTile: 'bellowsLit' },
      { x: 21, y: 3, script: 'bellowsB', emptyIf: 'bellows_b', emptyTile: 'bellowsLit' },
    ],
    gates: [
      { x: 12, y: 5, flag: 'bellows_open' },
      { x: 13, y: 5, flag: 'bellows_open' },
    ],
    zones: everywhere(FORGE),
  },
  forge2: {
    id: 'forge2',
    name: 'The Dawnforge: The Hammer Floor',
    kind: 'tower',
    theme: 'forge',
    rows: FORGE2,
    music: 'dawnforge',
    battleBg: 'forge',
    warps: [
      { x: 4, y: 3, to: 'forge1', tx: 13, ty: 4, dir: 'down' },
      { x: 22, y: 3, to: 'forge3', tx: 4, ty: 10, dir: 'up' },
    ],
    npcs: [
      { id: 'flint', x: 16, y: 4, look: 'mon:flint', talk: 'twins', hideIf: 'beat_twins' },
      { id: 'tinder', x: 16, y: 6, look: 'mon:tinder', talk: 'twins', hideIf: 'beat_twins' },
    ],
    chests: [
      { id: 'forge2_a', x: 3, y: 12, item: 'sunseed' },
      { id: 'forge2_b', x: 13, y: 12, item: 'hiether', count: 3 },
      { id: 'forge2_c', x: 25, y: 12, item: 'emberseed' },
    ],
    triggers: span(2, 7).map((y) => ({ x: 14, y, script: 'twins', unless: 'beat_twins' })),
    objects: [{ x: 22, y: 10, script: 'campfire' }],
    gates: [
      { x: 18, y: 5, flag: 'beat_twins' },
      { x: 19, y: 5, flag: 'beat_twins' },
    ],
    zones: everywhere(FORGE),
  },
  forge3: {
    id: 'forge3',
    name: 'The Dawnforge: The Lens Room',
    kind: 'tower',
    theme: 'forge',
    rows: FORGE3,
    music: 'dawnforge',
    battleBg: 'forge',
    dark: true,
    warps: [
      { x: 4, y: 11, to: 'forge2', tx: 22, ty: 4, dir: 'down' },
      { x: 12, y: 2, to: 'forge4', tx: 10, ty: 8, dir: 'up' },
    ],
    npcs: [],
    chests: [
      { id: 'forge3_a', x: 2, y: 2, gold: 3200 },
      { id: 'forge3_b', x: 25, y: 2, item: 'ashleather' },
    ],
    triggers: [],
    objects: [
      { x: 22, y: 11, script: 'campfire' },
      { x: 4, y: 3, script: 'mirrorA', emptyIf: 'mirror_a', emptyTile: 'mirrorLit' },
      { x: 23, y: 3, script: 'mirrorB', emptyIf: 'mirror_b', emptyTile: 'mirrorLit' },
      { x: 12, y: 8, script: 'mirrorC', emptyIf: 'mirror_c', emptyTile: 'mirrorLit' },
      { x: 4, y: 8, script: 'keeperA' },
      { x: 21, y: 8, script: 'keeperB' },
      { x: 14, y: 6, script: 'keeperC' },
    ],
    gates: [
      { x: 12, y: 4, flag: 'lens_open' },
      { x: 13, y: 4, flag: 'lens_open' },
    ],
    zones: everywhere(FORGE),
  },
  forge4: {
    id: 'forge4',
    name: 'The Dawnforge',
    kind: 'tower',
    theme: 'forge',
    rows: FORGE4,
    music: 'dawnforge',
    battleBg: 'forge',
    warps: [{ x: 10, y: 9, to: 'forge3', tx: 12, ty: 3, dir: 'down' }],
    npcs: [{ id: 'glasswyrm', x: 10, y: 4, look: 'mon:glasswyrm', talk: 'glasswyrm', hideIf: 'beat_glasswyrm' }],
    chests: [{ id: 'forge4_spoils', x: 17, y: 3, item: 'sunseed' }],
    triggers: line(6, 2, 19, 'glasswyrm', 'beat_glasswyrm'),
    objects: [
      { x: 4, y: 8, script: 'campfire' },
      { x: 10, y: 2, script: 'dawnforge' },
      ...[9, 11].map((x) => ({ x, y: 2, script: 'dawnforge', emptyIf: 'shards_tier2', emptyTile: 'furnace' })),
    ],
  },

  // ---------------------------------------------------------------- the Mirror Caverns
  mirror1: {
    id: 'mirror1',
    name: 'Mirror Caverns: Hall of Faces',
    kind: 'cave',
    theme: 'mirror',
    rows: MIRROR1,
    music: 'mirrors',
    battleBg: 'mirror',
    exit: outside(PLACE.mirrors),
    warps: [
      { x: 14, y: 3, to: 'mirror2', tx: 4, ty: 3, dir: 'down' },
      { x: 5, y: 3, to: 'mirror_oath', tx: 9, ty: 8, dir: 'up' },
    ],
    npcs: [{ id: 'gaffersfolly', x: 20, y: 9, look: 'mon:gaffersfolly', talk: 'huntFolly', showIf: 'bounty:gaffersfolly', hideIf: 'bounty_slain:gaffersfolly' }],
    chests: [
      { id: 'mirror1_a', x: 23, y: 2, item: 'megatonic', count: 3 },
      { id: 'mirror1_b', x: 23, y: 10, gold: 2400 },
    ],
    triggers: [],
    arrive: [{ script: 'mirrorEnter', unless: 'mirror_seen' }],
    objects: [
      { x: 4, y: 11, script: 'campfire' },
      { x: 5, y: 4, script: 'oathGate' },
    ],
    gates: [{ x: 5, y: 4, flag: 'oath_quest' }],
    zones: everywhere(MIRRORS),
  },
  mirror2: {
    id: 'mirror2',
    name: 'Mirror Caverns: The Long Reflection',
    kind: 'cave',
    theme: 'mirror',
    rows: MIRROR2,
    music: 'mirrors',
    battleBg: 'mirror',
    dark: true,
    warps: [
      { x: 4, y: 2, to: 'mirror1', tx: 14, ty: 4, dir: 'down' },
      { x: 4, y: 11, to: 'mirror3', tx: 10, ty: 8, dir: 'up' },
    ],
    npcs: [],
    chests: [
      { id: 'mirror2_a', x: 2, y: 5, item: 'emberseed' },
      { id: 'mirror2_b', x: 23, y: 9, item: 'elixir' },
      { id: 'mirror2_c', x: 12, y: 8, gold: 2800 },
    ],
    triggers: [],
    zones: everywhere(MIRRORS),
  },
  mirror3: {
    id: 'mirror3',
    name: 'Mirror Caverns: The Queen\'s Court',
    kind: 'cave',
    theme: 'mirror',
    rows: MIRROR3,
    music: 'mirrors',
    battleBg: 'mirror',
    warps: [{ x: 10, y: 9, to: 'mirror2', tx: 4, ty: 12, dir: 'down' }],
    npcs: [{ id: 'mirrorqueen', x: 10, y: 4, look: 'mon:mirrorqueen', talk: 'mirrorqueen', hideIf: 'beat_mirrorqueen' }],
    chests: [
      { id: 'mirror3_spoils', x: 17, y: 3, item: 'queensglass' },
      { id: 'mirror3_gold', x: 3, y: 3, gold: 5000 },
    ],
    triggers: line(6, 2, 19, 'mirrorqueen', 'beat_mirrorqueen'),
    objects: [{ x: 4, y: 8, script: 'campfire' }],
  },
  mirror_oath: {
    id: 'mirror_oath',
    name: 'Mirror Caverns: The Oath Hall',
    kind: 'cave',
    theme: 'mirror',
    rows: OATHHALL,
    music: 'mirrors',
    battleBg: 'mirror',
    warps: [{ x: 9, y: 9, to: 'mirror1', tx: 5, ty: 5, dir: 'down' }],
    npcs: [{ id: 'oathglass', x: 9, y: 3, look: 'mon:oathglass', talk: 'oathglass', showIf: 'oath_woken', hideIf: 'heart_kael' }],
    chests: [],
    triggers: [],
    objects: [{ x: 9, y: 2, script: 'oathMirror' }],
  },

  // ---------------------------------------------------------------- the heroes' own places
  isle_crater: {
    id: 'isle_crater',
    name: 'Starfall Crater',
    kind: 'town',
    theme: 'kiln',
    rows: CRATER,
    music: 'mirrors',
    battleBg: 'kiln',
    exit: outside(PLACE.crater),
    warps: [],
    npcs: [
      { id: 'fallenspark', x: 12, y: 7, look: 'mon:fallenspark', talk: 'fallenSpark', hideIf: 'beat_fallenspark' },
      { id: 'magpie', x: 19, y: 4, look: 'mon:magpie', talk: 'huntMagpie', showIf: 'bounty:magpie', hideIf: 'bounty_slain:magpie' },
    ],
    chests: [
      { id: 'crater_a', x: 2, y: 2, item: 'hiether', count: 2 },
      { id: 'crater_b', x: 21, y: 10, gold: 2400 },
    ],
    triggers: [],
    objects: [{ x: 3, y: 10, script: 'campfire' }],
    zones: everywhere(ISLE_TROOPS),
  },
  isle_quiet: {
    id: 'isle_quiet',
    name: 'The Quiet House',
    kind: 'tower',
    theme: 'mirror',
    rows: QUIET,
    music: 'archive',
    battleBg: 'tower',
    dark: true,
    exit: outside(PLACE.quiet),
    warps: [],
    npcs: [{ id: 'palechoir', x: 10, y: 3, look: 'mon:palechoir', talk: 'paleChoir', hideIf: 'beat_palechoir' }],
    chests: [
      { id: 'quiet_a', x: 2, y: 2, item: 'antidote', count: 5 },
      { id: 'quiet_b', x: 18, y: 9, item: 'salve', count: 3 },
    ],
    triggers: line(5, 2, 18, 'paleChoir', 'beat_palechoir'),
    objects: [
      { x: 4, y: 10, script: 'campfire' },
      { x: 10, y: 2, script: 'quietAltar' },
    ],
    zones: everywhere(['qh1', 'qh2']),
  },
  isle_cove: {
    id: 'isle_cove',
    name: 'Blackwater Cove',
    kind: 'town',
    theme: 'coast',
    wild: true,
    rows: COVE,
    music: 'mine',
    battleBg: 'kiln',
    exit: outside(PLACE.cove),
    warps: [{ x: 12, y: 2, to: 'isle_hold', tx: 9, ty: 8, dir: 'up' }],
    npcs: [
      { id: 'watch1', x: 17, y: 10, look: 'marine', dir: 'left', talk: 'coveSeen', hideIf: 'cove_clear' },
      { id: 'watch2', x: 3, y: 8, look: 'marine', dir: 'right', talk: 'coveSeen', hideIf: 'cove_clear' },
      { id: 'watch3', x: 20, y: 8, look: 'marine', dir: 'left', talk: 'coveSeen', hideIf: 'cove_clear' },
      { id: 'watch4', x: 6, y: 6, look: 'marine', dir: 'right', talk: 'coveSeen', hideIf: 'cove_clear' },
    ],
    chests: [
      { id: 'cove7_a', x: 1, y: 5, item: 'emberseed' },
      { id: 'cove7_b', x: 24, y: 7, gold: 2400 },
    ],
    // every lit tile is one a watchman can see; the light goes when they do
    triggers: COVE.flatMap((r, y) => [...r].flatMap((ch, x) => (ch === '5' ? [{ x, y, script: 'coveSeen', unless: 'cove_clear' }] : []))),
    gates: COVE.flatMap((r, y) => [...r].flatMap((ch, x) => (ch === '5' ? [{ x, y, flag: 'cove_clear' }] : []))),
    arrive: [{ script: 'coveArrive', unless: 'cove7_seen' }],
    objects: [{ x: 21, y: 11, script: 'campfire' }],
  },
  isle_hold: {
    id: 'isle_hold',
    name: 'The Blackwater\'s Hold',
    kind: 'interior',
    rows: HOLD,
    music: 'mine',
    battleBg: 'deep',
    exit: { to: 'isle_cove', tx: 12, ty: 3 },
    warps: [],
    npcs: [{ id: 'nettle', x: 9, y: 3, look: 'mon:nettle', talk: 'nettle', hideIf: 'beat_nettle' }],
    chests: [
      { id: 'hold_a', x: 17, y: 3, item: 'elixir' },
      { id: 'hold_b', x: 2, y: 4, gold: 4000 },
    ],
    triggers: line(5, 2, 17, 'nettle', 'beat_nettle'),
  },
};
