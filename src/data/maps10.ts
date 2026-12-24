/**
 * Chapter 10, Daybreak: maps. Brindle on the last evening of the Long Night (`brindle_vigil`), the Wyrm's hollow under
 * its old well (`hollow1` to `hollow5`, with a dream for each hero and the optional First Hall), and Brindle in the
 * morning (`brindle_dawn`), where the game goes on after the credits.
 *
 * Nothing here is reachable until `ch10Begin` has run: `brindleNow` in night.ts then sends every way into Brindle here.
 * Both evening and morning keep Brindle's own layout, so its doors and roads line up.
 */
import type { MapDef, NpcDef } from './maps';
import { HALL, HOUSE, INN, SHOP, room } from './maps6';
import { PEOPLE10 } from './people10';

const VIGIL = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TPP..,....*.....,.....,.PPPT',
  'TP..rrrrr.......RRRRRRR..PPT',
  'T...rrrrr..b..b.RRRRRRR...PT',
  'T...hwhDh..l....hwwhDwh....T',
  'T.,....=............=..**..T',
  'T......==============......T',
  'T..*..l......=....l........T',
  'T.....b......=.......rrrrr.T',
  'T,...........=.......rrrrr.T',
  'TT.rrrrrr....=..l....hwDwh.T',
  'T..rrrrrr....=..........=..T',
  'T..hwhDwh....=.....=====...T',
  'T......=....ccc.j..=..S....T',
  'T......=========;===========',
  'T.~~~~.....@...=j......l...T',
  'T.~~~~~.,......=.....ffff..T',
  'T..~~~....l....=.....f**f..T',
  'T,....b...k....=.....ffff..T',
  'TP.......kB....=..l.......PT',
  'TPP...,........=......,..PPT',
  'TTTTTTTTTTTTTTT=TTTTTTTTTTTT',
];

/** Brindle in the morning: the lamps are out, and the well is only a well. */
const DAWN = VIGIL.map((r, y) => r.replace(/[lj]/g, '.').replace(';', 'O').replace(/^(.{8})./, y === 5 ? '$1¤' : '$&'));
// (¤ = the Dawnshard on its hook, by Kael's door)

/**
 * Old Brindle, under the new one: the village as it was the night the Wyrm was sung to sleep. It is Brindle the wrong
 * way round, its lamps out, and only one of its houses has a door.
 */
const OLD_BRINDLE = VIGIL.map((r, y) => {
  let row = [...r].reverse().join('').replace(/[TP]/g, '#').replace(/[j*]/g, '.').replace(/l/g, '{').replace(';', 'O');
  if (y !== 4) row = row.replace('D', 'h');
  else row = row.slice(0, 14) + row.slice(14).replace('D', 'h');
  if (y === 14) row = '#' + row.slice(1);
  if (y === 20) row = row.slice(0, 12) + 'U' + row.slice(13);
  return y === 0 || y === 21 ? '#'.repeat(28) : row;
});

const OLD_HALL = [
  '####################',
  '####################',
  '##ss.e.e.e..e.e.ss##',
  '##................##',
  '##.{............{.##',
  '##................##',
  '##....CCCCCCCC....##',
  '##....CCCCCCCC....##',
  '##.tt.CCCCCCCC.tt.##',
  '##................##',
  '########..##########',
  '########..##########',
  '####{........{######',
  '####..........######',
  '####....U..@..######',
  '####################',
];

const WELL_STAIR = [
  '############################',
  '############################',
  '##j....j####m.......m#######',
  '##..U...####.........##....#',
  '##............~~~~~..##....#',
  '##............~~~~~........#',
  '##@.....####..~~~~~........#',
  '############..~~~~~..##....#',
  '############.........##....#',
  '############m.......m#######',
  '###############..###########',
  '###############..###########',
  '##.N.##########..###########',
  '##...###j...........j##j..j#',
  '##...................##....#',
  '##.........q.............N.#',
  '##...###.........q.........#',
  '##...###.............##....#',
  '############################',
  '############################',
];

const RIBS = [
  '################################',
  '################################',
  '#############..N...#############',
  '##......#####......#####......##',
  '##.j....#####m....m#####....j.##',
  '##............................##',
  '##............................##',
  '##......#####......#####......##',
  '##......#####m....m#####......##',
  '###############!!###############',
  '##......#####m....m#####......##',
  '##............................##',
  '##.$..........................##',
  '##......#####......#####......##',
  '##......#####m....m#####......##',
  '###############!!###############',
  '##......#####m....m#####......##',
  '##.j........................j.##',
  '##............................##',
  '##......#####......#####....$.##',
  '##......#####m.U..m#####......##',
  '##......#####....@.#####......##',
  '################################',
  '################################',
];

const DREAMING = [
  '##############################',
  '##############################',
  '#########.....N......#########',
  '#########.K........K.#########',
  '#########............#########',
  '#########............#########',
  '#########............#########',
  '#########............#########',
  '##############!!##############',
  '##############..##############',
  '#####K..................K#####',
  '#####.......\'\'\'\'\'\'.......#####',
  '#####.."...\'\'\'\'\'\'\'\'..."..#####',
  '#####.....\'\'\'\'\'\'\'\'\'\'.....#####',
  '#####.....\'\'\'\'\'\'\'\'\'\'.....#####',
  '#####.....\'\'\'\'\'\'\'\'\'\'.....#####',
  '#####......\'\'\'\'\'\'\'\'......#####',
  '#####.."....\'\'\'\'\'\'...."..#####',
  '#####.........U.@........#####',
  '#####K..................K#####',
  '##############################',
  '##############################',
];

/** Six rooms that open and shut as the Wyrm breathes: violet skin parts when it breathes out, green when it breathes in. */
const LUNGS = [
  '##################################',
  '##################################',
  '##j.......j##........##.....#...##',
  '##..N......##.....§..##.....#...##',
  '##.........##........##.....\\...##',
  '##.........``........\\\\.....#...##',
  '##.........``........\\\\.....#...##',
  '##.........##........##.§...#...##',
  '##j.......j##m......m##j....#...##',
  '##########################``######',
  '##########################``######',
  '##j.......j##m......m##.....#...##',
  '##.........##......§.##.§...#...##',
  '##.........``........\\\\.....#...##',
  '##.........``........\\\\.....#...##',
  '##.........##........##.....#...##',
  '##.........#####\\######.....\\...##',
  '##..U...@..##........##.....#...##',
  '##.........##........##j....#...##',
  '##################################',
  '##################################',
];

const HEART_ROAD = [
  '##################################',
  '##################################',
  '##################################',
  '##...#####...........####j......j#',
  '##...................####...N....#',
  '##..........+.....+..####........#',
  '##...#####...........####........#',
  '##...#####...........####........#',
  '##...###########..##########..####',
  '##.......#######..##########..####',
  '##.......#######..#######j......j#',
  '##.."....#######..#######........#',
  '##.......######m....m####........#',
  '##.......######..................#',
  '##.......######..................#',
  '###############......####........#',
  '###############......####........#',
  '##........#####......####........#',
  '##.U.................#############',
  '##...................#############',
  '##......@.#####m....m#############',
  '##################################',
];

const CRADLE = [
  '######################',
  '######################',
  '######################',
  '###)).m.))++)).m.))###',
  '###)..............)###',
  '###................###',
  '###................###',
  '###................###',
  '###................###',
  '###................###',
  '###................###',
  '###m..............m###',
  '#########....#########',
  '#########....#########',
  '#########....#########',
  '######j........j######',
  '######.......@..######',
  '######....U.....######',
  '######..........######',
  '######################',
];

const FIRST_HALL = [
  '########################',
  '########################',
  '########################',
  '####....g.g..g.g....####',
  '####.I............I.####',
  '####................####',
  '####................####',
  '####................####',
  '####.I............I.####',
  '####................####',
  '###########..###########',
  '###########..###########',
  '#########j....j#########',
  '#########......#########',
  '#########......#########',
  '#########....@.#########',
  '#########.."...#########',
  '########################',
];

/** The four dreams: a kitchen, a nursery, a chapel whose eleven candles nobody has lit, and a ship's cabin. */
const DREAM_ROOMS = {
  kael: [
    '##########',
    '##########',
    '#ss...pee#',
    '#........#',
    '#..tt....#',
    '#p.CCCC..#',
    '#B.CCCC.k#',
    '####XX####',
  ],
  lyra: [
    '##########',
    '##########',
    '#*l.?>?.l#',
    '#*......*#',
    '#..CCCC..#',
    '#..CCCC..#',
    '#p*....*p#',
    '####XX####',
  ],
  tobin: [
    '##########',
    '##########',
    '#{{{{{{{{#',
    '#{..CC..{#',
    '#I..CC..I#',
    '#...CC..{#',
    '#I..CC..I#',
    '####XX####',
  ],
  vex: [
    '##########',
    '##########',
    '#BB.e.e.s#',
    '#k......s#',
    '#.YYYYYY.#',
    '#ttYYYYY.#',
    '#ttYYYYkB#',
    '####XX####',
  ],
};

const everywhere = (troops: string[]) => [{ x0: 0, y0: 0, x1: 99, y1: 99, troops }];
/** A boss's line across a room: it can't be walked around. */
const line = (y: number, x0: number, x1: number, script: string, unless: string) => Array.from({ length: x1 - x0 + 1 }, (_, i) => ({ x: x0 + i, y, script, unless }));

const STAIR = ['wy1', 'wy2', 'wy3', 'wy4'];
const SLEEP = ['wy5', 'wy6', 'wy7'];
const LUNG = ['wy11', 'wy12', 'wy4'];
const OLD = ['wy5', 'wy13', 'wy14'];
const HEART = ['wy8', 'wy9', 'wy10'];

/** Everyone who comes to Brindle for the last evening, and is still there in the morning. */
const crowd = (when: 'vigil' | 'dawn'): NpcDef[] =>
  PEOPLE10.map((p) => ({ id: `${when}_${p.id}`, x: p.x, y: p.y, look: p.look, talk: `${when}:${p.id}`, ...(p.dir ? { dir: p.dir } : {}), ...(p.showIf ? { showIf: p.showIf } : {}) }));

/** Where chapter 10 begins, and where the party wakes to the morning. */
export const VIGIL_START = { map: 'brindle_vigil', x: 15, y: 19, dir: 'up' } as const;
export const DAWN_START = { map: 'brindle_dawn', x: 15, y: 16, dir: 'up' } as const;

const DOORS = { home: [7, 4], elder: [20, 4], inn: [6, 12], shop: [23, 10] } as const;

/** One hero's dream: a small room behind a door in the Dreaming. */
const dream = (hero: keyof typeof DREAM_ROOMS, name: string, door: [number, number], look: string) =>
  ({
    ...room(`dream_${hero}`, name, DREAM_ROOMS[hero], 'hollow3', door, 'dreaming', 'dream', [{ id: `dreamer_${hero}`, x: 5, y: 3, look, dir: 'down', talk: `dream:${hero}`, hideIf: `woke_${hero}` }]),
    theme: 'dream',
  }) satisfies MapDef;

export const MAPS10: Record<string, MapDef> = {
  // ---------------------------------------------------------------- the last evening
  brindle_vigil: {
    id: 'brindle_vigil',
    name: 'Brindle, the Last Evening',
    kind: 'town',
    rows: VIGIL,
    music: 'vigil',
    battleBg: 'field',
    exit: { to: 'world', tx: 11, ty: 16 },
    warps: [
      { x: DOORS.home[0], y: DOORS.home[1], to: 'vg_home', tx: 4, ty: 6, dir: 'up' },
      { x: DOORS.elder[0], y: DOORS.elder[1], to: 'vg_elder', tx: 5, ty: 7, dir: 'up' },
      { x: DOORS.inn[0], y: DOORS.inn[1], to: 'vg_inn', tx: 5, ty: 7, dir: 'up' },
      { x: DOORS.shop[0], y: DOORS.shop[1], to: 'vg_shop', tx: 4, ty: 6, dir: 'up' },
    ],
    npcs: crowd('vigil'),
    chests: [
      { id: 'vg_a', x: 1, y: 18, item: 'elixir', count: 2 },
      { id: 'vg_b', x: 25, y: 19, item: 'plume', count: 3 },
    ],
    triggers: [],
    arrive: [{ script: 'vigilArrive', unless: 'vigil_seen' }],
    objects: [
      { x: 16, y: 14, script: 'oldWell' },
      { x: 11, y: 15, script: 'campfire' },
      { x: 22, y: 13, script: 'vigilBoard' },
    ],
    marks: [{ x: 16, y: 14, dir: 'down', to: 'hollow1', showIf: 'oldwell_open' }],
  },
  vg_home: room('vg_home', 'Kael\'s House', HOUSE, 'brindle_vigil', [...DOORS.home], 'vigil', 'field', [{ id: 'vgMother', x: 5, y: 3, look: 'mother', dir: 'down', talk: 'vgMother' }]),
  vg_elder: room('vg_elder', 'Elder\'s House', HALL, 'brindle_vigil', [...DOORS.elder], 'vigil', 'field', [{ id: 'vgSage', x: 5, y: 3, look: 'lamplighter', dir: 'down', talk: 'vgSage' }], [
    { id: 'vg_elder_chest', x: 10, y: 3, item: 'hiether', count: 4 },
  ]),
  vg_inn: room('vg_inn', 'Brindle Inn', INN, 'brindle_vigil', [...DOORS.inn], 'vigil', 'field', [
    { id: 'vgInnkeep', x: 2, y: 3, look: 'innkeep', dir: 'down', talk: 'vgInn' },
    { id: 'vgCook', x: 8, y: 6, look: 'woman', dir: 'left', talk: 'vgSupper' },
  ]),
  vg_shop: room('vg_shop', 'General Store', SHOP, 'brindle_vigil', [...DOORS.shop], 'vigil', 'field', [
    { id: 'vgGrocer', x: 2, y: 3, look: 'man', dir: 'down', talk: 'vgGrocer' },
    { id: 'vgOil', x: 7, y: 5, look: 'merchant', dir: 'left', talk: 'vgOil' },
  ]),

  // ---------------------------------------------------------------- the Wyrm's hollow
  hollow1: {
    id: 'hollow1',
    name: 'The Wyrm\'s Hollow: Well Stair',
    kind: 'cave',
    theme: 'hollow',
    rows: WELL_STAIR,
    music: 'hollow',
    battleBg: 'hollow',
    dark: true,
    warps: [
      { x: 4, y: 3, to: 'brindle_vigil', tx: 15, ty: 15, dir: 'down' },
      { x: 25, y: 15, to: 'hollow2', tx: 15, ty: 19, dir: 'up' },
      { x: 3, y: 12, to: 'oldbrindle', tx: 12, ty: 19, dir: 'up' },
    ],
    npcs: [{ id: 'gulpjaw', x: 24, y: 5, look: 'mon:gulpjaw', talk: 'huntGulpjaw', showIf: 'bounty:gulpjaw', hideIf: 'bounty_slain:gulpjaw' }],
    chests: [
      { id: 'h1_a', x: 26, y: 3, item: 'elixir', count: 2 },
      { id: 'h1_b', x: 2, y: 17, item: 'sunseed' },
      { id: 'h1_c', x: 20, y: 17, gold: 6000 },
    ],
    triggers: [],
    arrive: [{ script: 'hollowEnter', unless: 'hollow_seen' }],
    marks: [{ x: 3, y: 12, dir: 'up', to: 'oldbrindle' }],
    objects: [{ x: 2, y: 6, script: 'campfire' }],
    zones: everywhere(STAIR),
  },
  hollow2: {
    id: 'hollow2',
    name: 'The Wyrm\'s Hollow: The Ribs',
    kind: 'cave',
    theme: 'hollow',
    rows: RIBS,
    music: 'hollow',
    battleBg: 'hollow',
    warps: [
      { x: 15, y: 20, to: 'hollow1', tx: 24, ty: 15, dir: 'left' },
      { x: 15, y: 2, to: 'hollow3', tx: 14, ty: 17, dir: 'up' },
    ],
    npcs: [
      { id: 'thousandeyed', x: 15, y: 5, look: 'mon:thousandeyed', talk: 'thousandEyed', hideIf: 'beat_thousandeyed' },
      { id: 'tallyman', x: 4, y: 6, look: 'mon:tallyman', talk: 'huntTallyman', showIf: 'bounty:tallyman', hideIf: 'bounty_slain:tallyman' },
    ],
    chests: [
      { id: 'h2_a', x: 2, y: 20, item: 'hiether', count: 3 },
      { id: 'h2_b', x: 29, y: 11, item: 'ribleather' },
      { id: 'h2_c', x: 29, y: 7, gold: 7000 },
      { id: 'h2_d', x: 2, y: 3, item: 'stoneseed' },
    ],
    triggers: line(8, 14, 17, 'thousandEyed', 'beat_thousandeyed'),
    arrive: [{ script: 'ribsEnter', unless: 'ribs_seen' }],
    objects: [
      { x: 17, y: 21, script: 'campfire' },
      { x: 28, y: 19, script: 'ribsLeverA', emptyIf: 'ribs_a', emptyTile: 'leverDown' },
      { x: 3, y: 12, script: 'ribsLeverB', emptyIf: 'ribs_b', emptyTile: 'leverDown' },
    ],
    gates: [
      { x: 15, y: 15, flag: 'ribs_a' },
      { x: 16, y: 15, flag: 'ribs_a' },
      { x: 15, y: 9, flag: 'ribs_b' },
      { x: 16, y: 9, flag: 'ribs_b' },
    ],
    zones: everywhere(STAIR),
  },
  hollow3: {
    id: 'hollow3',
    name: 'The Wyrm\'s Hollow: The Dreaming',
    kind: 'cave',
    theme: 'dream',
    rows: DREAMING,
    music: 'dreaming',
    battleBg: 'dream',
    warps: [
      { x: 14, y: 18, to: 'hollow2', tx: 15, ty: 3, dir: 'down' },
      { x: 7, y: 12, to: 'dream_kael', tx: 4, ty: 6, dir: 'up' },
      { x: 22, y: 12, to: 'dream_lyra', tx: 4, ty: 6, dir: 'up' },
      { x: 7, y: 17, to: 'dream_tobin', tx: 4, ty: 6, dir: 'up' },
      { x: 22, y: 17, to: 'dream_vex', tx: 4, ty: 6, dir: 'up' },
      { x: 14, y: 2, to: 'lungs', tx: 4, ty: 16, dir: 'up' },
    ],
    npcs: [{ id: 'kinddream', x: 14, y: 5, look: 'mon:kinddream', talk: 'kindDream', hideIf: 'beat_kinddream' }],
    chests: [
      { id: 'h3_a', x: 20, y: 6, item: 'starwoven' },
      { id: 'h3_b', x: 9, y: 6, item: 'sunseed' },
    ],
    triggers: line(7, 14, 15, 'kindDream', 'beat_kinddream'),
    arrive: [{ script: 'dreamingEnter', unless: 'dreaming_seen' }],
    objects: [
      { x: 16, y: 18, script: 'campfire' },
      { x: 14, y: 8, script: 'dreamGate' },
      { x: 15, y: 8, script: 'dreamGate' },
    ],
    gates: [
      { x: 14, y: 8, flag: 'all_awake' },
      { x: 15, y: 8, flag: 'all_awake' },
    ],
    zones: everywhere(SLEEP),
  },
  dream_kael: dream('kael', 'A Morning in Brindle', [7, 12], 'aldric'),
  dream_lyra: dream('lyra', 'The Nursery, With the Sun In', [22, 12], 'elianne'),
  dream_tobin: dream('tobin', 'The Quiet House, Singing', [7, 17], 'girl'),
  dream_vex: dream('vex', 'A Cabin on a Good Ship', [22, 17], 'boy'),
  lungs: {
    id: 'lungs',
    name: 'The Wyrm\'s Hollow: The Lungs',
    kind: 'cave',
    theme: 'hollow',
    rows: LUNGS,
    music: 'hollow',
    battleBg: 'hollow',
    warps: [
      { x: 4, y: 17, to: 'hollow3', tx: 14, ty: 3, dir: 'down' },
      { x: 4, y: 3, to: 'hollow4', tx: 3, ty: 19, dir: 'up' },
    ],
    npcs: [],
    chests: [
      { id: 'lu_a', x: 14, y: 18, item: 'emberseed' },
      { id: 'lu_b', x: 30, y: 12, gold: 8000 },
      { id: 'lu_c', x: 30, y: 3, item: 'hiether', count: 4 },
      { id: 'lu_d', x: 9, y: 7, item: 'sunseed' },
    ],
    triggers: [],
    arrive: [{ script: 'lungsEnter', unless: 'lungs_seen' }],
    objects: [{ x: 8, y: 17, script: 'campfire' }, ...LUNGS.flatMap((r, y) => [...r].flatMap((ch, x) => (ch === '§' ? [{ x, y, script: 'lungsGill' }] : [])))],
    gates: LUNGS.flatMap((r, y) => [...r].flatMap((ch, x) => (ch === '`' ? [{ x, y, flag: 'breath_out' }] : ch === '\\' ? [{ x, y, flag: 'breath_in' }] : []))),
    zones: everywhere(LUNG),
  },
  hollow4: {
    id: 'hollow4',
    name: 'The Wyrm\'s Hollow: The Heart Road',
    kind: 'cave',
    theme: 'hollow',
    rows: HEART_ROAD,
    music: 'hollow',
    battleBg: 'hollow',
    warps: [
      { x: 3, y: 18, to: 'lungs', tx: 4, ty: 4, dir: 'down' },
      { x: 28, y: 4, to: 'hollow5', tx: 10, ty: 16, dir: 'up' },
      { x: 4, y: 11, to: 'first_hall', tx: 11, ty: 15, dir: 'up' },
    ],
    npcs: [{ id: 'unlitrider', x: 29, y: 14, look: 'mon:unlitrider', talk: 'huntRider', showIf: 'bounty:unlitrider', hideIf: 'bounty_slain:unlitrider' }],
    chests: [
      { id: 'h4_a', x: 19, y: 19, item: 'wyrmscale' },
      { id: 'h4_b', x: 32, y: 16, item: 'hiether', count: 4 },
      { id: 'h4_c', x: 10, y: 3, gold: 9000 },
      { id: 'h4_d', x: 32, y: 6, item: 'emberseed' },
    ],
    triggers: [],
    arrive: [{ script: 'heartEnter', unless: 'heart_seen' }],
    marks: [{ x: 4, y: 11, dir: 'up', to: 'first_hall' }],
    objects: [
      { x: 8, y: 20, script: 'campfire' },
      { x: 12, y: 5, script: 'heartStone' },
      { x: 18, y: 5, script: 'heartStone' },
    ],
    zones: everywhere(HEART),
  },
  hollow5: {
    id: 'hollow5',
    name: 'The Wyrm\'s Hollow: The Cradle',
    kind: 'cave',
    theme: 'hollow',
    rows: CRADLE,
    music: 'hollow',
    battleBg: 'hollow',
    warps: [{ x: 10, y: 17, to: 'hollow4', tx: 28, ty: 5, dir: 'down' }],
    npcs: [{ id: 'umbralwyrm', x: 10, y: 7, look: 'mon:umbralwyrm', talk: 'theWyrm', hideIf: 'beat_wyrm' }],
    chests: [],
    triggers: line(10, 3, 18, 'theWyrm', 'beat_wyrm'),
    arrive: [{ script: 'cradleEnter', unless: 'cradle_seen' }],
    objects: [{ x: 13, y: 16, script: 'campfire' }],
  },
  // ---------------------------------------------------------------- Old Brindle (optional)
  oldbrindle: {
    id: 'oldbrindle',
    name: 'Old Brindle',
    kind: 'cave',
    theme: 'hollow',
    rows: OLD_BRINDLE,
    music: 'oldbrindle',
    battleBg: 'dream',
    warps: [
      { x: 12, y: 20, to: 'hollow1', tx: 3, ty: 13, dir: 'down' },
      { x: 7, y: 4, to: 'oldhall', tx: 8, ty: 13, dir: 'up' },
    ],
    npcs: [
      { id: 'obBaker', x: 14, y: 8, look: 'woman', dir: 'down', talk: 'obBaker', hideIf: 'beat_neighbour' },
      { id: 'obMan', x: 18, y: 6, look: 'man', dir: 'left', talk: 'obMan', hideIf: 'beat_neighbour' },
      { id: 'obGirl', x: 9, y: 9, look: 'girl', dir: 'right', talk: 'obGirl', hideIf: 'beat_neighbour' },
      { id: 'obOld', x: 14, y: 17, look: 'oldman', dir: 'left', talk: 'obOld', hideIf: 'beat_neighbour' },
    ],
    chests: [
      { id: 'ob_a', x: 24, y: 18, item: 'sunseed' },
      { id: 'ob_b', x: 2, y: 18, gold: 8000 },
      { id: 'ob_c', x: 25, y: 2, item: 'plume', count: 4 },
    ],
    triggers: [],
    arrive: [{ script: 'oldBrindleEnter', unless: 'oldbrindle_seen' }],
    objects: [
      { x: 16, y: 15, script: 'campfire' },
      { x: 11, y: 14, script: 'obWell' },
      { x: 5, y: 13, script: 'obSign' },
    ],
    zones: everywhere(OLD),
  },
  oldhall: {
    id: 'oldhall',
    name: 'The House With a Door',
    kind: 'cave',
    theme: 'hollow',
    rows: OLD_HALL,
    music: 'oldbrindle',
    battleBg: 'dream',
    warps: [{ x: 8, y: 14, to: 'oldbrindle', tx: 7, ty: 5, dir: 'down' }],
    npcs: [
      { id: 'goodneighbour', x: 9, y: 5, look: 'mon:goodneighbour', talk: 'goodNeighbour', hideIf: 'beat_neighbour' },
      { id: 'pim', x: 14, y: 3, look: 'girl', dir: 'down', talk: 'pimFound', hideIf: 'pim_found' },
    ],
    chests: [
      { id: 'oh_a', x: 2, y: 9, item: 'stoneseed' },
      { id: 'oh_b', x: 17, y: 9, gold: 12000 },
    ],
    triggers: line(10, 8, 9, 'goodNeighbour', 'beat_neighbour'),
    objects: [{ x: 11, y: 14, script: 'campfire' }],
  },

  // ---------------------------------------------------------------- the First Hall (optional)
  first_hall: {
    id: 'first_hall',
    name: 'The First Hall',
    kind: 'cave',
    theme: 'crypt',
    rows: FIRST_HALL,
    music: 'crypt',
    battleBg: 'crypt',
    warps: [{ x: 11, y: 16, to: 'hollow4', tx: 4, ty: 12, dir: 'down' }],
    npcs: (
      [
        ['firstknight', 8, 6],
        ['firstwitch', 11, 5],
        ['firstsinger', 13, 6],
        ['firstrogue', 16, 5],
      ] as const
    ).map(([id, x, y]) => ({ id, x, y, look: `mon:${id}`, talk: 'firstFour', hideIf: 'beat_firstfour' })),
    chests: [],
    triggers: line(9, 11, 12, 'firstFour', 'beat_firstfour'),
    arrive: [{ script: 'firstEnter', unless: 'first_seen' }],
    objects: [
      { x: 13, y: 15, script: 'campfire' },
      ...[8, 10, 13, 15].map((x) => ({ x, y: 3, script: 'firstGraves' })),
    ],
  },

  // ---------------------------------------------------------------- the morning
  brindle_dawn: {
    id: 'brindle_dawn',
    name: 'Brindle',
    kind: 'town',
    rows: DAWN,
    music: 'daybreak',
    battleBg: 'field',
    exit: { to: 'world', tx: 11, ty: 16 },
    warps: [
      { x: DOORS.home[0], y: DOORS.home[1], to: 'kael_house', tx: 4, ty: 6, dir: 'up' },
      { x: DOORS.elder[0], y: DOORS.elder[1], to: 'elder_house', tx: 5, ty: 7, dir: 'up' },
      { x: DOORS.inn[0], y: DOORS.inn[1], to: 'inn', tx: 5, ty: 7, dir: 'up' },
      { x: DOORS.shop[0], y: DOORS.shop[1], to: 'shop', tx: 4, ty: 6, dir: 'up' },
    ],
    npcs: crowd('dawn'),
    chests: [
      { id: 'vg_a', x: 1, y: 18, item: 'elixir', count: 2 },
      { id: 'vg_b', x: 25, y: 19, item: 'plume', count: 3 },
    ],
    triggers: [],
    arrive: [{ script: 'dawnArrive', unless: 'dawn_seen' }],
    objects: [
      { x: 16, y: 14, script: 'oldWell' },
      { x: 11, y: 15, script: 'campfire' },
      { x: 8, y: 5, script: 'hookLamp' },
      { x: 22, y: 13, script: 'vigilBoard' },
    ],
  },
};
