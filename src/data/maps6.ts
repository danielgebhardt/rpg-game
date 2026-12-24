/**
 * Chapter 6, Scattered: maps.
 * The party splits at Lanternrest. Kael and Tobin go north to the Frostmarch (Hearthwick village, the
 * three-floor Rimeglass Vault, and the optional frozen chapel). Lyra and Vex go south to Tidewell (the
 * Saltmere shallows, the three-floor Sunken Archive, and the optional Black Gull wreck).
 *
 * Each half is a region of its own, reached by the lamplighters' sled road and barge: neither has a way
 * onto the world map, so the two pairs can't wander into each other's story. Nothing here is reachable
 * until the `ch6Begin` script runs.
 */
import type { MapDef } from './maps';

// ------------------------------------------------------------------ the Frostmarch (Kael and Tobin)

const FROSTMARCH = [
  'TTTTaTTTTTTTTTTTTTaTTTTTTTTTTTTTTTTT',
  'TP..=...,..TT.....=......,....PP..PT',
  'T...=..^^.......,.=...TT.......^...T',
  'T,..=.......TT....=...TT..,........T',
  'T...=====.........=...........qq...T',
  'TT......=....^^...=....,....____..TT',
  'T...,...=....^^...=........______..T',
  'T.......===========.......,______..T',
  'T..TT.....,.......=..........____..T',
  'T..TT.............=.....^^.........T',
  'T===================================',
  'T......,.....TT.......,......TT....T',
  'T..@.........TT..^^........,.TT....T',
  'T.....q..,.........^^..............T',
  'TT.........TTT.......,....TTT....,TT',
  'T..^^..,...TTT.............TT......T',
  'T......................,...........T',
  'TP...,......^^.......TT.......q...PT',
  'TPP..........^^......TT........,.PPT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
];

const HEARTHWICK = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TP..j.....j.......j.....j.PT',
  'T.rrrrr....RRRRRRR...rrrrr.T',
  'T.rrrrr....RRRRRRR...rrrrr.T',
  'T.hwDwh....hwwhDwh...hwDwh.T',
  'T...=..........=.......=...T',
  'T...====================...T',
  'T..........=...............T',
  'T,.........=...@.....S.....T',
  '============...............T',
  'T..........=...............T',
  'T.rrrrr....=........rrrrr..T',
  'T.rrrrr....=........rrrrr..T',
  'T.hwDwh....=........hwDwh..T',
  'T...=......=..,.......=....T',
  'T...========..........=....T',
  'TP...,.......^^.........,.PT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
];

// rooms shared by both villages
export const INN = [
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

export const SHOP = [
  '##########',
  '##########',
  '#ssss..pk#',
  '#........#',
  '#cccc....#',
  '#........#',
  '#B......k#',
  '####XX####',
];

export const HALL = [
  '############',
  '############',
  '#j...ss...j#',
  '#..........#',
  '#...tttt...#',
  '#...tttt...#',
  '#..........#',
  '#p..e..e..p#',
  '#####XX#####',
];

export const HOUSE = [
  '##########',
  '##########',
  '#ss...p.e#',
  '#.......e#',
  '#..tt....#',
  '#........#',
  '#k......p#',
  '####XX####',
];

// ------------------------------------------------------------------ the Rimeglass Vault, three floors

const RIME1 = [
  '##########################',
  '##########################',
  '###K.......#N#........K###',
  '##.........#.#..........##',
  '##..q.q....#!#....q..K..##',
  '##.........#.#..........##',
  '##..I...I.......I...I...##',
  '##..____________........##',
  '##..q..........q.....q..##',
  '###..................$..##',
  '##..@...I.......I.......##',
  '##..K.q.......q.....qK..##',
  '###.........XX.........###',
  '##########################',
];

const RIME2 = [
  '############################',
  '############################',
  '##K.......##......##.....K##',
  '##..$.....##......##..N...##',
  '##........##......!!......##',
  '##..q.....##......##..q...##',
  '##........!!..$...##......##',
  '##..__....##..__..##..__..##',
  '##..K.....##......##...K..##',
  '##........##......##......##',
  '##...U....##......##......##',
  '############################',
];

const RIME3 = [
  '########################',
  '########################',
  '###K......n.......K#####',
  '###...............######',
  '##....I.......I.....####',
  '##..................####',
  '##..................####',
  '##....I.......I.....####',
  '##..@...............####',
  '###.......U........#####',
  '########################',
];

const CHAPEL = [
  '####################',
  '####################',
  '###j.....n......j###',
  '##................##',
  '##.I...I....I...I.##',
  '##................##',
  '##.kkk..____..kkk.##',
  '##................##',
  '##.I...I....I...I.##',
  '##................##',
  '#########XX#########',
  '####################',
];

// ------------------------------------------------------------------ Tidewell and the Saltmere (Lyra and Vex)

const TIDEWELL = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'T...j.....j.......j.....j..T',
  'T.rrrrr....RRRRRRR...rrrrr.T',
  'T.rrrrr....RRRRRRR...rrrrr.T',
  'T.hwDwh....hwwhDwh...hwDwh.T',
  'T...=..........=.......=...T',
  'T...====================...T',
  'T..........=...............T',
  'T,..@......=.......S.......T',
  'T..........=================',
  'T.rrrrr....=....rrrrr......T',
  'T.rrrrr....=....rrrrr......T',
  'T.hwDwh....=....hwDwh......T',
  'T...=......=......=........T',
  'T...============..=...,....T',
  '~~~~~~~~~~~~YYY~~~~~~~~~~~~~',
  '~~~~~~~~~~~~YYY~~~y~~~~~~~~~',
  '~~~~~~~~~~~~~Y~~~~~~~~~~~~~~',
];

const SALTMERE = [
  'TTTTTTTTTTTTTTTTaTTTTTTTTTTTTTTTTT',
  'TP....,..~~~~...~...~~~~...,....PT',
  'T.......~~~~~...=...~~~~~........T',
  'T..((...~~~~....=....~~~~...((...T',
  'T.......,.......=.......,........T',
  'T...~~~~~~......=......~~~~~~....T',
  'T...~~~~~~~.....=.....~~~~~~~....T',
  'T....~~~~~......=......~~~~~.....T',
  'T.......,.......=.......,........T',
  '=================................T',
  'T.......,......~~~~.......,......T',
  'T...((.......~~~~~~~......((.....T',
  'T.............~~~~~...........,..T',
  'T..,.....((.........,.....~~~~...T',
  'T.....~~~~.................~~~~..T',
  'T....~~~~~~.....,.....((.........T',
  'TP.......,..............,.....PPPT',
  'TTTTTTTTTTTTTTTTTTTTTTTTaTTTTTTTTT',
];

// ------------------------------------------------------------------ the Sunken Archive, three floors

const ARCHIVE1 = [
  '##########################',
  '##########################',
  '###s.s.s...#N#..s.s.s.(###',
  '##.........#.#..........##',
  '##..s.s....#~#....(.....##',
  '##.........#~#..........##',
  '##..I...I...~...I...I...##',
  '##..~~~~~~......~~~~~~..##',
  '##..(..........(........##',
  '###..................$..##',
  '##..@...I.......I.......##',
  '##..s.(.......(.....s(..##',
  '###.........XX.........###',
  '##########################',
];

const ARCHIVE2 = [
  '############################',
  '############################',
  '##s.s.....##s....s##.....(##',
  '##........##......##..N...##',
  '##..(.....##......~~......##',
  '##........##..(...##..s...##',
  '##..$.....~~......##......##',
  '##..~~....##..~~..##..~~..##',
  '##..s.....##..$...##...s..##',
  '##........##......##......##',
  '##...U....##......##......##',
  '############################',
];

const ARCHIVE3 = [
  '########################',
  '########################',
  '###(......n.......(#####',
  '###...............######',
  '##~~..I.......I...~~####',
  '##~~..............~~####',
  '##..................####',
  '##....I.......I.....####',
  '##..@...............####',
  '###.......U........#####',
  '########################',
];

const WRECK = [
  '######################',
  '######################',
  '##B.k...##....k.B...##',
  '##......##..........##',
  '##..k...##..t..t....##',
  '##..................##',
  '##..B...##.....k....##',
  '##......##..........##',
  '##.k....##..B.....k.##',
  '##......##..........##',
  '##########XX##########',
  '######################',
];

const FROST = ['fm1', 'fm2', 'fm3', 'fm4', 'fm5'];
const VAULT = ['rv1', 'rv2', 'rv3', 'rv4', 'rv5'];
const SALT = ['sm1', 'sm2', 'sm3', 'sm4'];
const DEEP = ['sa1', 'sa2', 'sa3', 'sa4'];

/** A room of a village: one keeper, maybe a second person, the door back out. */
export function room(id: string, name: string, rows: string[], town: string, door: [number, number], music: string, battleBg: MapDef['battleBg'], npcs: MapDef['npcs'], chests: MapDef['chests'] = []): MapDef {
  return { id, name, kind: 'interior', rows, music, battleBg, exit: { to: town, tx: door[0], ty: door[1] + 1 }, warps: [], npcs, chests, triggers: [] };
}

export const MAPS6: Record<string, MapDef> = {
  // ---------------------------------------------------------------- north
  frostmarch: {
    id: 'frostmarch',
    name: 'The Frostmarch',
    kind: 'town',
    theme: 'snow',
    rows: FROSTMARCH,
    music: 'frostmarch',
    battleBg: 'snow',
    warps: [
      { x: 35, y: 10, to: 'hearthwick', tx: 1, ty: 9, dir: 'right' },
      { x: 18, y: 0, to: 'rime1', tx: 12, ty: 11, dir: 'up', showIf: 'met_thane' },
      { x: 4, y: 0, to: 'frost_chapel', tx: 9, ty: 9, dir: 'up' },
    ],
    npcs: [{ id: 'frostjaw', x: 30, y: 16, look: 'mon:frostjaw', talk: 'huntFrostjaw', showIf: 'bounty:frostjaw', hideIf: 'bounty_slain:frostjaw' }],
    chests: [
      { id: 'fm_a', x: 33, y: 2, item: 'megatonic', count: 2 },
      { id: 'fm_b', x: 2, y: 17, gold: 1400 },
      { id: 'fm_c', x: 25, y: 8, item: 'fireflask', count: 3 },
      { id: 'fm_d', x: 12, y: 16, item: 'furmantle' },
      { id: 'fm_e', x: 33, y: 13, item: 'hiether', count: 2 },
    ],
    triggers: [{ x: 18, y: 0, script: 'vaultSealed', unless: 'met_thane' }],
    arrive: [{ script: 'frostmarchEnter', unless: 'frostmarch_seen' }],
    objects: [{ x: 3, y: 12, script: 'campfire' }],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: FROST }],
  },
  hearthwick: {
    id: 'hearthwick',
    name: 'Hearthwick',
    kind: 'town',
    theme: 'snow',
    rows: HEARTHWICK,
    music: 'hearthwick',
    battleBg: 'snow',
    warps: [
      { x: 0, y: 9, to: 'frostmarch', tx: 34, ty: 10, dir: 'left' },
      { x: 4, y: 4, to: 'hw_inn', tx: 5, ty: 7, dir: 'up' },
      { x: 15, y: 4, to: 'hw_hall', tx: 5, ty: 7, dir: 'up' },
      { x: 23, y: 4, to: 'hw_house', tx: 4, ty: 6, dir: 'up' },
      { x: 4, y: 13, to: 'hw_shop', tx: 4, ty: 6, dir: 'up' },
      { x: 22, y: 13, to: 'hw_smith', tx: 4, ty: 6, dir: 'up' },
    ],
    npcs: [
      { id: 'hwGate', x: 2, y: 8, look: 'guard', dir: 'right', talk: 'hwGate' },
      { id: 'hwChild', x: 13, y: 10, look: 'girl', wander: true, talk: 'hwChild' },
      { id: 'hwHunter', x: 18, y: 15, look: 'man', wander: true, talk: 'hwHunter' },
      { id: 'hwWoman', x: 8, y: 7, look: 'woman', wander: true, talk: 'hwWoman' },
    ],
    // built with the party's gold (projects.ts)
    gates: [
      ...[[14, 11], [15, 11], [16, 11], [14, 12], [15, 12], [16, 12]].map(([x, y]) => ({ x, y, flag: 'hw_spring', to: '~' })),
      ...[[13, 11], [17, 11]].map(([x, y]) => ({ x, y, flag: 'hw_spring', to: 'j' })),
    ],
    steam: [[14, 11], [15, 11], [16, 11], [14, 12], [15, 12], [16, 12]].map(([x, y]) => ({ x, y, flag: 'hw_spring' })),
    chests: [{ id: 'hw_crate', x: 26, y: 15, item: 'tonic', count: 3 }],
    triggers: [],
    arrive: [{ script: 'hearthArrive', unless: 'hearth_met' }],
    objects: [
      { x: 15, y: 8, script: 'campfire' },
      { x: 21, y: 8, script: 'hearthBoard' },
    ],
  },
  hw_inn: room('hw_inn', 'The Horn and Hearth', INN, 'hearthwick', [4, 4], 'hearthwick', 'snow', [
    { id: 'hearthInnkeep', x: 2, y: 3, look: 'innkeep', dir: 'down', talk: 'hearthInn' },
    { id: 'hwTrapper', x: 8, y: 6, look: 'oldman', dir: 'left', talk: 'hwTrapper' },
  ]),
  hw_hall: room('hw_hall', 'The Thane\'s Longhouse', HALL, 'hearthwick', [15, 4], 'hearthwick', 'snow', [{ id: 'thane', x: 5, y: 3, look: 'brynja', dir: 'down', talk: 'thane', hideIf: 'ch10_start' }], [
    { id: 'hw_hall_chest', x: 10, y: 3, item: 'ether', count: 3 },
  ]),
  hw_house: room('hw_house', 'Sigrun\'s House', HOUSE, 'hearthwick', [23, 4], 'hearthwick', 'snow', [{ id: 'sigrun', x: 5, y: 3, look: 'sigrun', dir: 'down', talk: 'sigrun' }]),
  hw_shop: room('hw_shop', 'Furs & Flasks', SHOP, 'hearthwick', [4, 13], 'hearthwick', 'snow', [{ id: 'hearthGrocer', x: 2, y: 3, look: 'merchant', dir: 'down', talk: 'hearthGrocer' }]),
  hw_smith: room('hw_smith', 'Ice-Forge', SHOP, 'hearthwick', [22, 13], 'hearthwick', 'snow', [{ id: 'hearthSmith', x: 2, y: 3, look: 'man', dir: 'down', talk: 'hearthSmith' }]),
  rime1: {
    id: 'rime1',
    name: 'Rimeglass Vault: Antechamber',
    kind: 'cave',
    theme: 'ice',
    rows: RIME1,
    music: 'rimeglass',
    battleBg: 'snow',
    exit: { to: 'frostmarch', tx: 18, ty: 1 },
    warps: [{ x: 12, y: 2, to: 'rime2', tx: 5, ty: 9, dir: 'down' }],
    npcs: [],
    chests: [
      { id: 'rime1_a', x: 3, y: 3, item: 'megatonic', count: 2 },
      { id: 'rime1_b', x: 23, y: 5, gold: 1600 },
      { id: 'rime1_c', x: 3, y: 9, item: 'fireflask', count: 2 },
    ],
    triggers: [],
    arrive: [{ script: 'vaultEnter', unless: 'vault_seen' }],
    objects: [
      { x: 4, y: 10, script: 'campfire' },
      { x: 12, y: 4, script: 'rimeGate' },
      { x: 21, y: 9, script: 'rimeLeverA', emptyIf: 'rime_a', emptyTile: 'leverDown' },
    ],
    gates: [{ x: 12, y: 4, flag: 'rime_a' }],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: VAULT }],
  },
  rime2: {
    id: 'rime2',
    name: 'Rimeglass Vault: Hall of Frost',
    kind: 'cave',
    theme: 'ice',
    rows: RIME2,
    music: 'rimeglass',
    battleBg: 'snow',
    dark: true,
    warps: [
      { x: 5, y: 10, to: 'rime1', tx: 12, ty: 3, dir: 'down' },
      { x: 22, y: 3, to: 'rime3', tx: 10, ty: 8, dir: 'up' },
    ],
    npcs: [],
    chests: [
      { id: 'rime2_a', x: 3, y: 2, item: 'rimeplate' },
      { id: 'rime2_b', x: 16, y: 2, item: 'elixir' },
      { id: 'rime2_c', x: 25, y: 9, item: 'stoneseed' },
      { id: 'rime2_d', x: 13, y: 9, gold: 2000 },
    ],
    triggers: [],
    objects: [
      { x: 4, y: 3, script: 'rimeLeverB', emptyIf: 'rime_b', emptyTile: 'leverDown' },
      { x: 14, y: 6, script: 'rimeLeverC', emptyIf: 'rime_c', emptyTile: 'leverDown' },
    ],
    gates: [
      { x: 10, y: 6, flag: 'rime_b' },
      { x: 11, y: 6, flag: 'rime_b' },
      { x: 18, y: 4, flag: 'rime_c' },
      { x: 19, y: 4, flag: 'rime_c' },
    ],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: VAULT }],
  },
  rime3: {
    id: 'rime3',
    name: 'Rimeglass Vault: The Cold Heart',
    kind: 'cave',
    theme: 'ice',
    rows: RIME3,
    music: 'rimeglass',
    battleBg: 'snow',
    warps: [{ x: 10, y: 9, to: 'rime2', tx: 22, ty: 4, dir: 'down' }],
    npcs: [{ id: 'rimehorn', x: 10, y: 4, look: 'mon:rimehorn', talk: 'rimehorn', hideIf: 'beat_rimehorn' }],
    chests: [{ id: 'rime3_spoils', x: 17, y: 3, item: 'wintersedge' }],
    triggers: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19].map((x) => ({ x, y: 6, script: 'rimehorn', unless: 'beat_rimehorn' })),
    objects: [
      { x: 4, y: 8, script: 'campfire' },
      { x: 10, y: 2, script: 'frostShrine' },
    ],
  },
  frost_chapel: {
    id: 'frost_chapel',
    name: 'Chapel of Saint Aldine',
    kind: 'tower',
    theme: 'ice',
    rows: CHAPEL,
    music: 'rimeglass',
    battleBg: 'snow',
    exit: { to: 'frostmarch', tx: 4, ty: 1 },
    warps: [],
    npcs: [{ id: 'hoarwraith', x: 9, y: 3, look: 'mon:hoarwraith', talk: 'hoarwraith', hideIf: 'beat_hoarwraith' }],
    chests: [
      { id: 'chapel_a', x: 2, y: 3, item: 'hiether', count: 2 },
      { id: 'chapel_b', x: 17, y: 9, item: 'sunseed' },
    ],
    triggers: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map((x) => ({ x, y: 5, script: 'hoarwraith', unless: 'beat_hoarwraith' })),
    objects: [{ x: 9, y: 2, script: 'censerAltar' }],
  },

  // ---------------------------------------------------------------- south
  tidewell: {
    id: 'tidewell',
    name: 'Tidewell',
    kind: 'town',
    theme: 'coast',
    rows: TIDEWELL,
    music: 'tidewell',
    battleBg: 'field',
    warps: [
      { x: 27, y: 9, to: 'saltmere', tx: 1, ty: 9, dir: 'right' },
      { x: 4, y: 4, to: 'tw_inn', tx: 5, ty: 7, dir: 'up' },
      { x: 15, y: 4, to: 'tw_hall', tx: 5, ty: 7, dir: 'up' },
      { x: 23, y: 4, to: 'tw_house', tx: 4, ty: 6, dir: 'up' },
      { x: 4, y: 12, to: 'tw_shop', tx: 4, ty: 6, dir: 'up' },
      { x: 18, y: 12, to: 'tw_smith', tx: 4, ty: 6, dir: 'up' },
    ],
    npcs: [
      { id: 'twDockhand', x: 14, y: 16, look: 'sailor', dir: 'left', talk: 'twDockhand' },
      { id: 'twKid', x: 9, y: 9, look: 'boy', wander: true, talk: 'twKid' },
      { id: 'twFisher', x: 22, y: 13, look: 'man', wander: true, talk: 'twFisher' },
      { id: 'twNetter', x: 18, y: 7, look: 'woman', wander: true, talk: 'twNetter' },
    ],
    chests: [{ id: 'tw_barrel', x: 26, y: 13, item: 'tonic', count: 3 }],
    triggers: [],
    arrive: [{ script: 'tideArrive', unless: 'tidewell_met' }],
    objects: [
      { x: 4, y: 8, script: 'campfire' },
      { x: 19, y: 8, script: 'tideBoard' },
    ],
  },
  tw_inn: room('tw_inn', 'The Salt Lantern', INN, 'tidewell', [4, 4], 'tidewell', 'field', [
    { id: 'tideInnkeep', x: 2, y: 3, look: 'innkeep', dir: 'down', talk: 'tideInn' },
    { id: 'twOldSalt', x: 8, y: 6, look: 'oldman', dir: 'left', talk: 'twOldSalt' },
  ]),
  tw_hall: room('tw_hall', 'Archivist\'s House', HALL, 'tidewell', [15, 4], 'tidewell', 'field', [{ id: 'pell', x: 5, y: 3, look: 'pell', dir: 'down', talk: 'pell', hideIf: 'ch10_start' }], [
    { id: 'tw_hall_chest', x: 10, y: 3, item: 'ether', count: 3 },
  ]),
  tw_house: room('tw_house', 'Net Loft', HOUSE, 'tidewell', [23, 4], 'tidewell', 'field', [{ id: 'marrow', x: 5, y: 3, look: 'sailor', dir: 'down', talk: 'marrow' }]),
  tw_shop: room('tw_shop', 'Tide & Tackle', SHOP, 'tidewell', [4, 12], 'tidewell', 'field', [{ id: 'tideGrocer', x: 2, y: 3, look: 'oldwoman', dir: 'down', talk: 'tideGrocer' }]),
  tw_smith: room('tw_smith', 'Shell & Steel', SHOP, 'tidewell', [18, 12], 'tidewell', 'field', [{ id: 'tideSmith', x: 2, y: 3, look: 'merchant', dir: 'down', talk: 'tideSmith' }]),
  saltmere: {
    id: 'saltmere',
    name: 'The Saltmere',
    kind: 'town',
    theme: 'coast',
    rows: SALTMERE,
    music: 'tidewell',
    battleBg: 'field',
    warps: [
      { x: 0, y: 9, to: 'tidewell', tx: 26, ty: 9, dir: 'left' },
      { x: 16, y: 0, to: 'archive1', tx: 12, ty: 11, dir: 'up' },
      { x: 24, y: 17, to: 'gullwreck', tx: 10, ty: 9, dir: 'up' },
    ],
    npcs: [{ id: 'reefking', x: 29, y: 12, look: 'mon:reefking', talk: 'huntReefking', showIf: 'bounty:reefking', hideIf: 'bounty_slain:reefking' }],
    chests: [
      { id: 'sm_a', x: 2, y: 2, item: 'megatonic', count: 2 },
      { id: 'sm_b', x: 31, y: 4, gold: 1400 },
      { id: 'sm_c', x: 13, y: 15, item: 'smokeball', count: 3 },
      { id: 'sm_d', x: 21, y: 12, item: 'tidecharm' },
      { id: 'sm_e', x: 3, y: 13, item: 'hiether', count: 2 },
    ],
    triggers: [],
    arrive: [{ script: 'saltmereEnter', unless: 'saltmere_seen' }],
    // the sea gate in front of the Archive steps drains once the Archivist's key is turned
    gates: [{ x: 16, y: 1, flag: 'archive_open', to: '=' }],
    objects: [{ x: 16, y: 1, script: 'seaGate' }],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: SALT }],
  },
  archive1: {
    id: 'archive1',
    name: 'Sunken Archive: Reading Room',
    kind: 'tower',
    theme: 'sunken',
    rows: ARCHIVE1,
    music: 'archive',
    battleBg: 'deep',
    exit: { to: 'saltmere', tx: 16, ty: 2 },
    warps: [{ x: 12, y: 2, to: 'archive2', tx: 5, ty: 9, dir: 'down' }],
    npcs: [],
    chests: [
      { id: 'arch1_a', x: 3, y: 3, item: 'megatonic', count: 2 },
      { id: 'arch1_b', x: 23, y: 5, gold: 1600 },
      { id: 'arch1_c', x: 3, y: 9, item: 'smokeball', count: 2 },
    ],
    triggers: [],
    arrive: [{ script: 'archiveEnter', unless: 'archive_seen' }],
    objects: [
      { x: 4, y: 10, script: 'campfire' },
      { x: 21, y: 9, script: 'archLeverA', emptyIf: 'arch_a', emptyTile: 'leverDown' },
    ],
    // the stair well is flooded until the first lever opens the drains
    gates: [
      { x: 12, y: 4, flag: 'arch_a' },
      { x: 12, y: 5, flag: 'arch_a' },
      { x: 12, y: 6, flag: 'arch_a' },
    ],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: DEEP }],
  },
  archive2: {
    id: 'archive2',
    name: 'Sunken Archive: The Stacks',
    kind: 'tower',
    theme: 'sunken',
    rows: ARCHIVE2,
    music: 'archive',
    battleBg: 'deep',
    dark: true,
    warps: [
      { x: 5, y: 10, to: 'archive1', tx: 12, ty: 3, dir: 'down' },
      { x: 22, y: 3, to: 'archive3', tx: 10, ty: 8, dir: 'up' },
    ],
    npcs: [],
    chests: [
      { id: 'arch2_a', x: 3, y: 2, item: 'pearlrobe' },
      { id: 'arch2_b', x: 13, y: 2, item: 'elixir' },
      { id: 'arch2_c', x: 25, y: 9, item: 'emberseed' },
      { id: 'arch2_d', x: 16, y: 9, gold: 2000 },
    ],
    triggers: [],
    objects: [
      { x: 4, y: 6, script: 'archLeverB', emptyIf: 'arch_b', emptyTile: 'leverDown' },
      { x: 14, y: 8, script: 'archLeverC', emptyIf: 'arch_c', emptyTile: 'leverDown' },
    ],
    gates: [
      { x: 10, y: 6, flag: 'arch_b' },
      { x: 11, y: 6, flag: 'arch_b' },
      { x: 18, y: 4, flag: 'arch_c' },
      { x: 19, y: 4, flag: 'arch_c' },
    ],
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: DEEP }],
  },
  archive3: {
    id: 'archive3',
    name: 'Sunken Archive: The Drowned Vault',
    kind: 'tower',
    theme: 'sunken',
    rows: ARCHIVE3,
    music: 'archive',
    battleBg: 'deep',
    warps: [{ x: 10, y: 9, to: 'archive2', tx: 22, ty: 4, dir: 'down' }],
    npcs: [{ id: 'murkmother', x: 10, y: 4, look: 'mon:murkmother', talk: 'murkmother', hideIf: 'beat_murkmother' }],
    chests: [{ id: 'arch3_spoils', x: 17, y: 3, item: 'tidestaff' }],
    triggers: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19].map((x) => ({ x, y: 6, script: 'murkmother', unless: 'beat_murkmother' })),
    objects: [
      { x: 4, y: 8, script: 'campfire' },
      { x: 10, y: 2, script: 'tideShrine' },
    ],
  },
  gullwreck: {
    id: 'gullwreck',
    name: 'Wreck of the Black Gull',
    kind: 'interior',
    rows: WRECK,
    music: 'archive',
    battleBg: 'deep',
    dark: true,
    exit: { to: 'saltmere', tx: 24, ty: 16 },
    warps: [],
    npcs: [{ id: 'gristle', x: 15, y: 3, look: 'mon:gristle', talk: 'gristle', hideIf: 'beat_gristle' }],
    chests: [
      { id: 'wreck_a', x: 3, y: 3, item: 'megatonic', count: 2 },
      { id: 'wreck_b', x: 19, y: 3, gold: 2400 },
      { id: 'wreck_c', x: 3, y: 9, item: 'stoneseed' },
    ],
    triggers: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19].map((x) => ({ x, y: 5, script: 'gristle', unless: 'beat_gristle' })),
    zones: [{ x0: 0, y0: 0, x1: 99, y1: 99, troops: ['gw1', 'gw2'] }],
  },
};

/** Where each pair starts the chapter (the split), and where the reunion happens. */
export const NORTH_START = { map: 'frostmarch', x: 2, y: 10, dir: 'right' as const };
export const SOUTH_START = { map: 'tidewell', x: 13, y: 16, dir: 'up' as const };
