/**
 * Chapter 5, The Long Night: maps. A scaffold, to be tuned once chapter 4 has landed.
 * Brindle under siege, Thornveil Wood (a night forest east of Brindle), Lanternrest (the lamplighters'
 * refuge in the hills), the four-floor Siegeworks (Sable's fortress) and the optional Drowned Lighthouse.
 *
 * Nothing here is reachable in normal play yet: the world map's Brindle tile only leads to
 * `brindle_siege` once the Long Night has begun (see src/game/night.ts), and nothing sets that flag
 * until chapter 4's ending calls the `ch5Begin` script (itself closed until CH5_OPEN). The Drowned
 * Lighthouse stands on a rock in the bay south-east of Port Wyn; its world warp opens with the night.
 */
import type { MapDef } from './maps';

// ------------------------------------------------------------------ Brindle under siege

const BRINDLE_SIEGE = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TPP..,....x.....,.....,.PPPT',
  'TP..rrrrr.......RRRRRRR..PPT',
  'T...rrrrr..u..j.RRRRRRR...PT',
  'T...hwhDh.......hwwhDwh....T',
  'T.,....=..x.........=..xx..T',
  'T......==============......T',
  'T..x.........=......u......T',
  'T.....u......=.......rrrrr.T',
  'T,...........=.......rrrrr.T',
  'TT.rrrrrr....=..j....hwDwh.T',
  'T..rrrrrr....=..........=..T',
  'T..hwhDwh....=.....=====...T',
  'T......=....ccc....=.......T',
  'T......=========O===========',
  'T.~~~~.........=...........T',
  'T.~~~~~.x......=.....ffff..T',
  'T..~~~.........=.....fxxf..T',
  'T,....u...k....=.....ffff..T',
  'TP.......kB....=..j.......PT',
  'TPP...,........=......,..PPT',
  'TTTTTTTTTTTTTTT=TTTTTTTTTTTT',
];

const SIEGE_ELDER = [
  '############',
  '############',
  '#ss.e..e.ss#',
  '#..........#',
  '#p..tt....p#',
  '#...tt.....#',
  '#..........#',
  '#B........k#',
  '#####XX#####',
];

// ------------------------------------------------------------------ Thornveil Wood (night forest, random encounters)

const THORNVEIL = [
  'TTTTTTTTTTTTTTTTTaTTTTTTTTTTTTTTTT',
  'TPP....T..,....TT=TT...,..PP...PPT',
  'TP..b.....TT.....=....TT....b...PT',
  'T...TT......,....=..,......TT....T',
  'T.,.TT.....TTT...=.....b........PT',
  'T......,...TT....=....TTTT..,....T',
  'TTT..b...........=..,.TTTT......TT',
  'TT.....TTT..,....=..........b....T',
  'T...,..TTT.....TT=TT.....,.......T',
  'T.............TTT=TTT...TT.......T',
  '==================================',
  'T......,.......TT...TT......TT...T',
  'T..TT......b..........,...b..TT..T',
  'TT.TT..,....TTTT.....TT.........PT',
  'T........,..TTTT..g..TT...,......T',
  'T..b..TT..........,......TTT..b..T',
  'TP....TT.....b........,..TTT.....T',
  'TPP.......,.....TT=............PPT',
  'TTTTTTTTTTTTTTTTTT=TTTTTTTTTTTTTTT',
];

// ------------------------------------------------------------------ Lanternrest, the lamplighters' refuge

const LANTERNREST = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTT',
  'T..l.....l......l.....l..T',
  'T.rrrrr....RRRRRRR..rrrr.T',
  'T.rrrrr....RRRRRRR..rrrr.T',
  'T.hwDwh....hwwhDwh..hDwh.T',
  'T...=..........=......=..T',
  'T...===================..T',
  'T.........=.....l........T',
  'T,........=..........S...T',
  '======================...T',
  'T.........=..............T',
  'T.rrrrr...=....O...rrrrr.T',
  'T.rrrrr...=........rrrrr.T',
  'T.hwDwh...=........hwDwh.T',
  'T...=.....=..*...,...=...T',
  'T...=======..........=...T',
  'T.....,.....=*.....,.....T',
  'TTTTTTTTTTTT=TTTTTTTTTTTTT',
];

const L_INN = [
  '############',
  '############',
  '#e.e.e..B.l#',
  '#..........#',
  '#ccc...tt..#',
  '#......tt..#',
  '#p.........#',
  '#l........B#',
  '#####XX#####',
];

const L_SHOP = [
  '##########',
  '##########',
  '#ssss..pl#',
  '#........#',
  '#cccc....#',
  '#........#',
  '#B......k#',
  '####XX####',
];

const L_HALL = [
  '############',
  '############',
  '#l...ss...l#',
  '#..........#',
  '#...tttt...#',
  '#...tttt...#',
  '#..........#',
  '#l..e..e..l#',
  '#####XX#####',
];

const L_HOUSE = [
  '##########',
  '##########',
  '#ss...p.e#',
  '#.......e#',
  '#..tt....#',
  '#........#',
  '#l......p#',
  '####XX####',
];

// ------------------------------------------------------------------ the Siegeworks (Sable's fortress), four floors

const SIEGE1 = [
  '##########################',
  '##########################',
  '###j.......#U#........j###',
  '##.........#.#..........##',
  '##..k.k....#u#....k..B..##',
  '##.........#.#..........##',
  '##..I...I.......I...I...##',
  '##......................##',
  '##..k..........q.....k..##',
  '###..................z..##',
  '##......I.......I.......##',
  '##..B.k.......k.....kB..##',
  '###.........XX.........###',
  '##########################',
];

const SIEGE2 = [
  '############################',
  '############################',
  '##j.e.e.##.......##.e.e.j.##',
  '##......##...N...##.......##',
  '##......##.......##.......##',
  '##..t...uu.......##...t...##',
  '##......##.......uu.......##',
  '####.######.....######.#####',
  '##........................##',
  '##..k.......I.I.......k...##',
  '##...............@........##',
  '##..ff................ff..##',
  '##..ff.......U........ff..##',
  '############################',
];

const SIEGE3 = [
  '############################',
  '############################',
  '##j.......LL......LL.....j##',
  '##..n.....LL......LL..U...##',
  '##........LL......LL......##',
  '##..q.....LL......LL..q...##',
  '##........LL..n...LL......##',
  '##........LL......LL......##',
  '##..k.....LL......LL...k..##',
  '##........LL......LL......##',
  '##...N....LL......LL......##',
  '############################',
];

const SIEGE4 = [
  '########################',
  '########################',
  '###j......Q.......j#####',
  '###...............######',
  '##....I.......I.....####',
  '##..................####',
  '##..................####',
  '##....I.......I.....####',
  '##...@..............####',
  '###.......N........#####',
  '########################',
];

// ------------------------------------------------------------------ the Drowned Lighthouse (optional)

const LIGHT1 = [
  '######################',
  '######################',
  '######j.........######',
  '#####....~~~.....#####',
  '####....~~~~~..U..####',
  '###.....~~~~~....@.###',
  '###..q...~~~.......###',
  '###.............q..###',
  '####..............####',
  '#####.....XX.....#####',
  '######################',
];

const LIGHT2 = [
  '####################',
  '####################',
  '######....K...######',
  '#####..........#####',
  '####..I......I..####',
  '####............####',
  '####..I......I..####',
  '#####.....N....#####',
  '####################',
];

// ------------------------------------------------------------------ the Glass Gallery (Siegeworks, floor 4) and Moonwell Hollow (optional)

const SIEGE5 = [
  '##########################',
  '##########################',
  '##j......#......#......j##',
  '##....z..#...z..#....U..##',
  '##.......#......#.......##',
  '##.......#......#.......##',
  '##...I...#..I...#.......##',
  '##.......K......K.......##',
  '##.......#......#..I..I.##',
  '##...I...#..I...#.......##',
  '##.......#......#...@...##',
  '##.N.....#......#.......##',
  '##.....k.#....k.#.......##',
  '##########################',
];

const MOON1 = [
  '########################',
  '########################',
  '####....@..N........####',
  '###................K.###',
  '##...~~~.......~~~....##',
  '##...~~~...K...~~~....##',
  '##....................##',
  '##.......#####........##',
  '##.......#####....K...##',
  '##...K...........~~...##',
  '##...............~~...##',
  '##....~~......K.......##',
  '##....~~..............##',
  '##...........#####....##',
  '###..........#####...###',
  '###..................###',
  '###########..###########',
  '###########XX###########',
];

const MOON2 = [
  '####################',
  '####################',
  '####.....n......####',
  '###..............###',
  '##...K........K...##',
  '##................##',
  '##................##',
  '##................##',
  '##................##',
  '##...K........K...##',
  '###..............###',
  '####......U.....####',
  '####################',
  '####################',
];

const NIGHT_FOREST = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'];

export const MAPS5: Record<string, MapDef> = {
  brindle_siege: {
    id: 'brindle_siege',
    name: 'Brindle, by Night',
    kind: 'town',
    rows: BRINDLE_SIEGE,
    music: 'siege',
    battleBg: 'field',
    exit: { to: 'world', tx: 11, ty: 16 },
    warps: [
      { x: 20, y: 4, to: 'siege_elder', tx: 5, ty: 7, dir: 'up' },
      // the east lane runs out into Thornveil Wood
      { x: 27, y: 14, to: 'thornveil', tx: 1, ty: 10, dir: 'right' },
    ],
    npcs: [
      // Sable's soldiers hold the town until the party cuts through them (hidden once beaten)
      { id: 'siegeA', x: 15, y: 15, look: 'mon:duskblade', talk: 'siegeA', hideIf: 'siege_a' },
      { id: 'siegeB', x: 20, y: 5, look: 'mon:duskblade', talk: 'siegeB', hideIf: 'siege_b' },
      { id: 'siegeC', x: 7, y: 5, look: 'mon:shadowmage', talk: 'siegeC', hideIf: 'siege_c' },
      // after the shards are taken, a patrol keeps watch over the square until Sable falls
      { id: 'patrol', x: 13, y: 7, look: 'mon:duskblade', talk: 'siegePatrol', showIf: 'shards_taken', hideIf: 'beat_sable' },
    ],
    chests: [
      { id: 'siege_well', x: 1, y: 18, item: 'tonic', count: 3 },
      { id: 'siege_cart', x: 11, y: 19, gold: 600 },
      { id: 'siege_garden', x: 25, y: 19, item: 'sunflask', count: 2 },
    ],
    arrive: [
      { script: 'siegeArrive', unless: 'siege_seen' },
      // stepping out of the Elder's house: Sable and Morvane are waiting, whichever way the party means to go
      { script: 'sableStrike', if: 'night_maren', unless: 'shards_taken' },
    ],
    triggers: [
      { x: 14, y: 16, script: 'siegeA', unless: 'siege_a' },
      { x: 16, y: 16, script: 'siegeA', unless: 'siege_a' },
      { x: 15, y: 16, script: 'siegeA', unless: 'siege_a' },
      // nobody leaves by the east lane before that, either
      { x: 26, y: 14, script: 'siegeEast', unless: 'shards_taken' },
      // (a save made outside the Elder's door before this scene moved there meets them in the square)
      ...[12, 13, 14, 15, 16].map((x) => ({ x, y: 9, script: 'sableStrike', if: 'night_maren', unless: 'shards_taken' })),
    ],
    objects: [
      { x: 7, y: 4, script: 'barredDoor' },
      { x: 6, y: 12, script: 'barredDoor' },
      { x: 23, y: 10, script: 'barredDoor' },
    ],
  },
  siege_elder: {
    id: 'siege_elder',
    name: 'Elder\'s House',
    kind: 'interior',
    rows: SIEGE_ELDER,
    music: 'longnight',
    battleBg: 'field',
    exit: { to: 'brindle_siege', tx: 20, ty: 5 },
    warps: [],
    npcs: [
      { id: 'nightMaren', x: 4, y: 3, look: 'elder', dir: 'down', talk: 'nightMaren', hideIf: 'lantern_met' },
      { id: 'nightMom', x: 7, y: 3, look: 'mother', dir: 'down', talk: 'nightMom', hideIf: 'lantern_met' },
    ],
    chests: [{ id: 'siege_elder_chest', x: 10, y: 3, item: 'plume', count: 2 }],
    triggers: [],
  },
  thornveil: {
    id: 'thornveil',
    name: 'Thornveil Wood',
    kind: 'town',
    rows: THORNVEIL,
    music: 'longnight',
    battleBg: 'forest',
    dark: true,
    warps: [
      { x: 0, y: 10, to: 'brindle_siege', tx: 26, ty: 14, dir: 'left' },
      { x: 33, y: 10, to: 'lanternrest', tx: 1, ty: 9, dir: 'right' },
      { x: 17, y: 0, to: 'siege1', tx: 12, ty: 11, dir: 'up' },
      // the south path comes out on the world map, between Brindle and Lanternrest
      { x: 18, y: 18, to: 'world', tx: 15, ty: 14, dir: 'down' },
    ],
    npcs: [
      { id: 'wick', x: 19, y: 14, look: 'boy', dir: 'left', talk: 'wick', showIf: 'wick_quest', hideIf: 'wick_found' },
      { id: 'thornmaw', x: 4, y: 15, look: 'mon:thornmaw', talk: 'huntThornmaw', showIf: 'bounty:thornmaw', hideIf: 'bounty_slain:thornmaw' },
      { id: 'hollowfang', x: 29, y: 3, look: 'mon:hollowfang', talk: 'huntHollowfang', showIf: 'bounty:hollowfang', hideIf: 'bounty_slain:hollowfang' },
    ],
    chests: [
      { id: 'thorn_a', x: 4, y: 1, item: 'sunflask', count: 2 },
      { id: 'thorn_b', x: 32, y: 16, gold: 900 },
      { id: 'thorn_c', x: 9, y: 4, item: 'ether', count: 3 },
      { id: 'thorn_d', x: 27, y: 12, item: 'sunseed' },
      { id: 'thorn_e', x: 12, y: 7, item: 'megatonic', count: 2 },
      { id: 'thorn_f', x: 22, y: 16, item: 'hiether' },
    ],
    triggers: [],
    arrive: [{ script: 'thornveilEnter', unless: 'thornveil_seen' }],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: NIGHT_FOREST }],
    objects: [{ x: 18, y: 14, script: 'wayshrine' }],
  },
  lanternrest: {
    id: 'lanternrest',
    name: 'Lanternrest',
    kind: 'town',
    rows: LANTERNREST,
    music: 'lanterns',
    battleBg: 'forest',
    // the south gate leads out onto the world map (north-east of Brindle)
    exit: { to: 'world', tx: 17, ty: 10 },
    warps: [
      { x: 0, y: 9, to: 'thornveil', tx: 32, ty: 10, dir: 'left' },
      { x: 4, y: 4, to: 'lantern_inn', tx: 5, ty: 7, dir: 'up' },
      { x: 15, y: 4, to: 'lantern_hall', tx: 5, ty: 7, dir: 'up' },
      { x: 21, y: 4, to: 'lantern_house', tx: 4, ty: 6, dir: 'up' },
      { x: 4, y: 13, to: 'lantern_shop', tx: 4, ty: 6, dir: 'up' },
      { x: 21, y: 13, to: 'lantern_smith', tx: 4, ty: 6, dir: 'up' },
    ],
    npcs: [
      { id: 'lampGuard', x: 2, y: 8, look: 'guard', dir: 'right', talk: 'lampGuard' },
      { id: 'pipNight', x: 13, y: 10, look: 'girl', wander: true, talk: 'pipNight', hideIf: 'beat_sable' },
      { id: 'tamNight', x: 17, y: 15, look: 'boy', wander: true, talk: 'tamNight', hideIf: 'beat_sable' },
      { id: 'weaverNight', x: 8, y: 7, look: 'woman', wander: true, talk: 'weaverNight', hideIf: 'beat_sable' },
      { id: 'momNight', x: 16, y: 11, look: 'mother', dir: 'left', talk: 'nightMom', hideIf: 'beat_sable' },
      { id: 'lamplighter', x: 16, y: 8, look: 'lamplighter', dir: 'down', talk: 'lamplighter' },
      { id: 'keeperFen', x: 23, y: 9, look: 'fen', dir: 'left', talk: 'keeperFen' },
      // chapter 6: once the pairs are back, the lamplighters' sled and barge still run north and south
      { id: 'lampCarter', x: 12, y: 8, look: 'man', dir: 'down', talk: 'lampCarter', showIf: 'chapter6_done' },
    ],
    // built with the party's gold (projects.ts)
    gates: [
      ...[[13, 12], [14, 12], [15, 12]].map(([x, y]) => ({ x, y, flag: 'lr_kitchen', to: 't' })),
      ...[[17, 12]].map(([x, y]) => ({ x, y, flag: 'lr_kitchen', to: 'p' })),
    ],
    chests: [{ id: 'lantern_crate', x: 24, y: 16, item: 'sunflask', count: 2 }],
    triggers: [],
    arrive: [
      { script: 'lanternArrive', unless: 'lantern_met' },
      { script: 'lateTheft', if: 'lantern_met', unless: 'shards_taken' },
    ],
    objects: [{ x: 21, y: 8, script: 'lanternBoard' }],
  },
  lantern_inn: {
    id: 'lantern_inn',
    name: 'The Wick and Willow',
    kind: 'interior',
    rows: L_INN,
    music: 'lanterns',
    battleBg: 'forest',
    exit: { to: 'lanternrest', tx: 4, ty: 5 },
    warps: [],
    npcs: [
      { id: 'lanternInnkeep', x: 2, y: 3, look: 'innkeep', dir: 'down', talk: 'lanternInn' },
      { id: 'brindleFarmer', x: 8, y: 6, look: 'man', dir: 'left', talk: 'brindleFarmer', hideIf: 'beat_sable' },
      { id: 'millerInn', x: 9, y: 3, look: 'man', dir: 'down', talk: 'millerInn', showIf: 'freed_prisoners', hideIf: 'ch10_start' },
    ],
    chests: [],
    triggers: [],
  },
  lantern_hall: {
    id: 'lantern_hall',
    name: 'Lamplighters\' Hall',
    kind: 'interior',
    rows: L_HALL,
    music: 'lanterns',
    battleBg: 'forest',
    exit: { to: 'lanternrest', tx: 15, ty: 5 },
    warps: [],
    npcs: [
      { id: 'ysolde', x: 5, y: 3, look: 'ysolde', dir: 'down', talk: 'ysolde', hideIf: 'ch9_start' },
      { id: 'marenRest', x: 9, y: 6, look: 'elder', dir: 'left', talk: 'marenRest', showIf: 'lantern_met', hideIf: 'beat_sable' },
    ],
    chests: [{ id: 'lantern_hall_chest', x: 10, y: 3, item: 'ether', count: 2 }],
    triggers: [],
  },
  lantern_house: {
    id: 'lantern_house',
    name: 'Wick\'s House',
    kind: 'interior',
    rows: L_HOUSE,
    music: 'lanterns',
    battleBg: 'forest',
    exit: { to: 'lanternrest', tx: 21, ty: 5 },
    warps: [],
    npcs: [
      { id: 'wickMother', x: 5, y: 3, look: 'woman', dir: 'down', talk: 'wickMother' },
      { id: 'wickHome', x: 3, y: 5, look: 'boy', dir: 'right', talk: 'wickHome', showIf: 'wick_found', hideIf: 'ch10_start+wick_reward' },
    ],
    chests: [],
    triggers: [],
  },
  lantern_shop: {
    id: 'lantern_shop',
    name: 'Lamp & Larder',
    kind: 'interior',
    rows: L_SHOP,
    music: 'lanterns',
    battleBg: 'forest',
    exit: { to: 'lanternrest', tx: 4, ty: 14 },
    warps: [],
    npcs: [{ id: 'lanternGrocer', x: 2, y: 3, look: 'oldwoman', dir: 'down', talk: 'lanternGrocer' }],
    chests: [],
    triggers: [],
  },
  lantern_smith: {
    id: 'lantern_smith',
    name: 'Brindle Forge (in exile)',
    kind: 'interior',
    rows: L_SHOP,
    music: 'lanterns',
    battleBg: 'forest',
    exit: { to: 'lanternrest', tx: 21, ty: 14 },
    warps: [],
    npcs: [{ id: 'lanternSmith', x: 2, y: 3, look: 'hilde', dir: 'down', talk: 'lanternSmith' }],
    chests: [],
    triggers: [],
  },
  siege1: {
    id: 'siege1',
    name: 'Siegeworks: Outer Yard',
    kind: 'keep',
    rows: SIEGE1,
    music: 'siege',
    battleBg: 'keep',
    exit: { to: 'thornveil', tx: 17, ty: 1 },
    warps: [{ x: 12, y: 2, to: 'siege2', tx: 13, ty: 4, dir: 'down' }],
    npcs: [],
    chests: [
      { id: 'siege1_a', x: 3, y: 3, item: 'tonic', count: 3 },
      { id: 'siege1_b', x: 23, y: 7, gold: 1200 },
      { id: 'siege1_c', x: 3, y: 9, item: 'sunflask', count: 2 },
    ],
    triggers: [],
    arrive: [{ script: 'siegeworksEnter', unless: 'siegeworks_seen' }],
    // the portcullis in front of the keep stairs rises once the winch is turned
    gates: [{ x: 12, y: 4, flag: 'siege_winch' }],
    objects: [
      { x: 12, y: 4, script: 'portcullis' },
      { x: 21, y: 9, script: 'siegeWinch' },
    ],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['s1', 's2', 's3', 's4'] }],
  },
  siege2: {
    id: 'siege2',
    name: 'Siegeworks: Barracks',
    kind: 'keep',
    rows: SIEGE2,
    objects: [{ x: 17, y: 10, script: 'campfire' }],
    music: 'siege',
    battleBg: 'keep',
    warps: [
      { x: 13, y: 3, to: 'siege1', tx: 12, ty: 3, dir: 'down' },
      { x: 13, y: 12, to: 'siege3', tx: 5, ty: 9, dir: 'down' },
    ],
    npcs: [
      // townsfolk of Brindle held in the barracks cells; freeing them is optional
      { id: 'prisoners', x: 3, y: 11, look: 'man', dir: 'right', talk: 'prisoners', hideIf: 'freed_prisoners' },
      { id: 'jailer', x: 7, y: 11, look: 'mon:duskblade', talk: 'jailer', hideIf: 'freed_prisoners' },
      { id: 'bellshade', x: 20, y: 9, look: 'mon:bellshade', talk: 'huntBellshade', showIf: 'bounty:bellshade', hideIf: 'bounty_slain:bellshade' },
    ],
    chests: [
      { id: 'siege2_a', x: 3, y: 3, item: 'nightplate' },
      { id: 'siege2_b', x: 24, y: 3, item: 'ether', count: 3 },
      { id: 'siege2_c', x: 24, y: 10, item: 'salve', count: 2 },
      { id: 'siege2_d', x: 22, y: 3, item: 'emberseed' },
    ],
    triggers: [],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['s2', 's3', 's4', 's5', 's6'] }],
  },
  siege3: {
    id: 'siege3',
    name: 'Siegeworks: Shadow Foundry',
    kind: 'keep',
    rows: SIEGE3,
    music: 'siege',
    battleBg: 'keep',
    dark: true,
    warps: [
      { x: 5, y: 10, to: 'siege2', tx: 13, ty: 11, dir: 'up' },
      { x: 22, y: 3, to: 'siege5', tx: 3, ty: 10, dir: 'up' },
    ],
    npcs: [],
    chests: [
      { id: 'siege3_a', x: 3, y: 9, item: 'elixir' },
      { id: 'siege3_b', x: 24, y: 9, item: 'lanterncharm' },
      { id: 'siege3_c', x: 7, y: 3, gold: 1500 },
    ],
    triggers: [],
    // two black-fire braziers keep the glass molten; snuffing each one cools a crossing
    objects: [
      { x: 4, y: 3, script: 'brazierA', emptyIf: 'brazier_a', emptyTile: 'pedestal' },
      { x: 14, y: 6, script: 'brazierB', emptyIf: 'brazier_b', emptyTile: 'pedestal' },
    ],
    gates: [
      { x: 10, y: 6, flag: 'brazier_a' },
      { x: 11, y: 6, flag: 'brazier_a' },
      { x: 18, y: 4, flag: 'brazier_b' },
      { x: 19, y: 4, flag: 'brazier_b' },
    ],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['s3', 's5', 's6', 's7', 's8'] }],
  },
  siege4: {
    id: 'siege4',
    name: 'Sable\'s Watch',
    kind: 'keep',
    rows: SIEGE4,
    music: 'siege',
    battleBg: 'keep',
    warps: [{ x: 10, y: 9, to: 'siege5', tx: 21, ty: 4, dir: 'down' }],
    npcs: [{ id: 'sable', x: 10, y: 4, look: 'mon:sable', talk: 'sable', hideIf: 'beat_sable' }],
    chests: [{ id: 'sable_spoils', x: 16, y: 3, item: 'nightedge' }],
    triggers: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19].map((x) => ({ x, y: 6, script: 'sable', unless: 'beat_sable' })),
    objects: [
      { x: 5, y: 8, script: 'campfire' },
      { x: 10, y: 2, script: 'sableBanner' },
    ],
  },
  siege5: {
    id: 'siege5',
    name: 'Siegeworks: Glass Gallery',
    kind: 'keep',
    rows: SIEGE5,
    music: 'siege',
    battleBg: 'keep',
    warps: [
      { x: 3, y: 11, to: 'siege3', tx: 22, ty: 4, dir: 'down' },
      { x: 21, y: 3, to: 'siege4', tx: 10, ty: 8, dir: 'up' },
    ],
    npcs: [{ id: 'sentinel', x: 20, y: 5, look: 'mon:glasssentinel', talk: 'sentinel', hideIf: 'beat_sentinel' }],
    chests: [
      { id: 'siege5_a', x: 2, y: 12, item: 'megatonic', count: 3 },
      { id: 'siege5_b', x: 18, y: 12, item: 'hiether', count: 2 },
      { id: 'siege5_c', x: 23, y: 12, item: 'glassmail' },
      { id: 'siege5_d', x: 8, y: 2, gold: 1800 },
    ],
    // two winches lower the black glass plates between the galleries
    gates: [
      { x: 9, y: 7, flag: 'gallery_a' },
      { x: 16, y: 7, flag: 'gallery_b' },
    ],
    objects: [
      { x: 20, y: 10, script: 'campfire' },
      { x: 6, y: 3, script: 'galleryA' },
      { x: 13, y: 3, script: 'galleryB' },
      { x: 9, y: 7, script: 'glassPlate' },
      { x: 16, y: 7, script: 'glassPlate' },
    ],
    triggers: [17, 18, 19, 20, 21, 22, 23].map((x) => ({ x, y: 6, script: 'sentinel', unless: 'beat_sentinel' })),
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['s3', 's5', 's6', 's7', 's8'] }],
  },
  moon1: {
    id: 'moon1',
    name: 'Moonwell Hollow',
    kind: 'cave',
    rows: MOON1,
    objects: [{ x: 8, y: 2, script: 'campfire' }],
    music: 'longnight',
    battleBg: 'cave',
    dark: true,
    exit: { to: 'world', tx: 4, ty: 11 },
    warps: [{ x: 11, y: 2, to: 'moon2', tx: 10, ty: 10, dir: 'up' }],
    npcs: [],
    chests: [
      { id: 'moon1_a', x: 2, y: 4, item: 'megatonic', count: 2 },
      { id: 'moon1_b', x: 21, y: 4, gold: 1400 },
      { id: 'moon1_c', x: 2, y: 13, item: 'hiether', count: 2 },
      { id: 'moon1_d', x: 21, y: 12, item: 'plume', count: 2 },
    ],
    triggers: [],
    arrive: [{ script: 'moonwellEnter', unless: 'moonwell_seen' }],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['mw1', 'mw2', 'mw3', 'mw4'] }],
  },
  moon2: {
    id: 'moon2',
    name: 'The Moonwell',
    kind: 'cave',
    rows: MOON2,
    music: 'longnight',
    battleBg: 'cave',
    warps: [{ x: 10, y: 11, to: 'moon1', tx: 11, ty: 3, dir: 'down' }],
    npcs: [{ id: 'hollowqueen', x: 9, y: 5, look: 'mon:hollowqueen', talk: 'hollowQueen', hideIf: 'beat_hollowqueen' }],
    chests: [{ id: 'moon2_hoard', x: 16, y: 5, item: 'elixir', count: 2 }],
    triggers: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map((x) => ({ x, y: 7, script: 'hollowQueen', unless: 'beat_hollowqueen' })),
    objects: [{ x: 9, y: 2, script: 'moonwellShrine' }],
  },
  lighthouse1: {
    id: 'lighthouse1',
    name: 'Drowned Lighthouse',
    kind: 'tower',
    rows: LIGHT1,
    objects: [{ x: 17, y: 5, script: 'campfire' }],
    music: 'longnight',
    battleBg: 'cave',
    dark: true,
    // a rock in the bay south-east of Port Wyn, reached by ship (the world map's lighthouse tile, +);
    // sand all round it, so the party can walk back to the ship wherever it is moored
    exit: { to: 'world', tx: 44, ty: 23 },
    warps: [{ x: 15, y: 4, to: 'lighthouse2', tx: 10, ty: 6, dir: 'up' }],
    npcs: [],
    chests: [
      { id: 'light1_a', x: 4, y: 5, item: 'sunflask', count: 2 },
      { id: 'light1_b', x: 18, y: 6, gold: 1100 },
    ],
    triggers: [],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['l1', 'l2', 'l3', 'l4'] }],
  },
  lighthouse2: {
    id: 'lighthouse2',
    name: 'Lighthouse: Lamp Room',
    kind: 'tower',
    rows: LIGHT2,
    music: 'longnight',
    battleBg: 'tower',
    warps: [{ x: 10, y: 7, to: 'lighthouse1', tx: 15, ty: 5, dir: 'down' }],
    npcs: [{ id: 'drownedkeeper', x: 10, y: 4, look: 'mon:drownedkeeper', talk: 'drownedKeeper', hideIf: 'beat_drownedkeeper' }],
    chests: [{ id: 'light2_a', x: 14, y: 3, item: 'elixir' }],
    triggers: [7, 8, 9, 10, 11, 12].map((x) => ({ x, y: 6, script: 'drownedKeeper', unless: 'beat_drownedkeeper' })),
    objects: [{ x: 10, y: 2, script: 'beaconLamp' }],
  },
};

/** The Drowned Lighthouse's tile on the world map, and the warp onto it (open only during the Long Night). */
export const LIGHTHOUSE_TILE = { x: 44, y: 22 };
