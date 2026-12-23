/**
 * Chapter 9, Duskhold: maps. Lastlight, the allied camp under the keep (the castle on the world map leads into it, and
 * the only road on goes through it), the Black Causeway, and the five floors of Duskhold. Optional: the Rider's
 * stables and the Answering Well, both off the causeway.
 *
 * The Sleepless Floor's corridor (dk4n) is one map walked again and again: its north and south ends are trigger lines
 * (`nightOn`, `nightBack` in scripts9.ts), and whatever is wrong with it this time is a gate or a person shown by an
 * `odd_<n>` flag.
 */
import type { MapDef } from './maps';
import { HALL, INN, SHOP, room } from './maps6';

const LASTLIGHT = [
  'TTTTTTTTTTTTTT=TTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTT=TTTTTTTTTTTTTTT',
  'TT.........q.W=W.q..........TT',
  'T..RRRRR......=......rrrr....T',
  'T..RRRRR......=......rrrr..Z.T',
  'T..hwDwh..j...=...j..hDwh..Z.T',
  'T....=........=.......=......T',
  'T....=........=.......=...k..T',
  'T....==================...kk.T',
  'T..*.......l..=..l...........T',
  'T.......tt....=......B.......T',
  'T..@....tt....=..S...B..rrrr.T',
  'T.............=.........rrrr.T',
  'T..rrrr.......=.........whDh.T',
  'T..rrrr....l..=..l........=..T',
  'T..hDwh.......=...........=..T',
  'T...=.........=...........=..T',
  'T...=======================..T',
  'T.....k.......=......q.......T',
  'TT..k.........=...........q.TT',
  'TTTTTTTTTTTTTT=TTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTT=TTTTTTTTTTTTTTT',
];

const CAUSEWAY = [
  'TTTTTTTTT####a####TTTTTTTTT',
  'TTTTTTTTT####!####TTTTTTTTT',
  'TTLL...TT.j..=d.j.TT.LLLLTT',
  'TLLL........W=W.......LLLLT',
  'TLLL.q.......=........LLLLT',
  'TLLLLL....T..=....q....LLLT',
  'TLLLLLLL.....=.........LLLT',
  'TLLLLLLLLLL===....@......LT',
  'TLLLLLLLLL.=...T.........LT',
  'T.........q==============!a',
  'T..LLLL....=.....q........T',
  'T..LLLLL...=...LLLLLL.....T',
  'T...LLLL...=..LLLLLLLLL...T',
  'T...LLL....==..LLLLLLLLLLLT',
  'T...........=...LLLLLLLLLLT',
  'T.q.........=....LLLLLLLLLT',
  'T......T....=......LLLLLLLT',
  'TLL.........===......LLLLLT',
  'TLLLL.....q...=........LLLT',
  'TLLLLLL.......=..........LT',
  'TLLLLLLLL.....=..T........T',
  'TLLLLLL.......=.....####..T',
  'TLLLL......====.....#N!...T',
  'TLL........=........####..T',
  'T....q.....=..............T',
  'T..........=...T.......q..T',
  'TT.........===...........TT',
  'TTTTT........=.......TTTTTT',
  'TTTTTTTTTTTTT=TTTTTTTTTTTTT',
  'TTTTTTTTTTTTT=TTTTTTTTTTTTT',
];

// ------------------------------------------------------------------ Duskhold, floor by floor

const IRON = [
  '##############################',
  '##############################',
  '##.9....#....U.....#......$.##',
  '##......#..........#........##',
  '##......#####!######..9.....##',
  '##......#..........#........##',
  '##..I...#..j....j..#...I....##',
  '##......!....CC....#........##',
  '##......#....CC....#........##',
  '####!####....CC....####.######',
  '##......#..I.CC.I..#........##',
  '##......#....CC....#..I..9..##',
  '##.$....#....CC....#........##',
  '##..9...#....CC.............##',
  '##......#....CC....#........##',
  '##j.....#..I.CC.I..#.......j##',
  '#############XX###############',
  '##############################',
];

const LAMPS = [
  '################################',
  '################################',
  '##........#.........#....U....##',
  '##........#.........#.........##',
  '##..t.....#....I....#.........##',
  '##........E.........#..I...I..##',
  '##........#..F......#.........##',
  '##........#.........#.........##',
  '##........#.........#.........##',
  '################E#######E#######',
  '##........#.........#.......a.##',
  '##........#.........#.........##',
  '##..F.....E.........#.....F...##',
  '##........#....F....E.........##',
  '##........#.........#.........##',
  '##...I....#.........#..I......##',
  '##........#.........#.........##',
  '##..N.....#.........#.........##',
  '################################',
  '################################',
];

const LAMPSTORE = [
  '######################',
  '######################',
  '##ssss.ssss.ssss.sss##',
  '##..................##',
  '##..B..........B....##',
  '##..................##',
  '##ssss........ssss..##',
  '##..................##',
  '##.B.............k..##',
  '##..................##',
  '##########XX##########',
  '######################',
];

const SILVER = [
  '############################',
  '############################',
  '##...........U............##',
  '##........................##',
  '##...I................I...##',
  '##........................##',
  '#######M######M######M######',
  '##........................##',
  '##..I....Q......Q....I....##',
  '##........................##',
  '##........................##',
  '##........................##',
  '#######M######M######M######',
  '##........................##',
  '##..Q..................Q..##',
  '##.......I......I.........##',
  '##........................##',
  '##........................##',
  '#######M######M######M######',
  '##........................##',
  '##...I................I...##',
  '##........................##',
  '##..N.....................##',
  '############################',
  '############################',
];

const GUARDROOM = [
  '##############################',
  '##############################',
  '##e.e.e.e.#........#...U....##',
  '##........#..0..0..#........##',
  '##........#........#........##',
  '##........#........!........##',
  '##.tt.....#........#........##',
  '##.tt.....#........#........##',
  '####..#####........#........##',
  '##.................#........##',
  '##.......I.........###########',
  '##..........................##',
  '##..........................##',
  '##....I..........I........$.##',
  '##..N.......................##',
  '##############################',
  '##############################',
];

const CORRIDOR = [
  '###..CCCCC..###',
  '###..CCCCC..###',
  '###j.CCCCC.j###',
  '###..CCCCC..###',
  '###Q.CCCCC.Q###',
  '###..CCCCC..###',
  '###0.CCCCC.?###',
  '###..CCCCC..###',
  '###j.CCCCC.j###',
  '###..CCCCC..###',
  '###?.CCCCC.Q###',
  '###..CCCCC..###',
  '###j.CCCCC.j###',
  '###..CCCCC..###',
  '###..CCCCC..###',
  '###..CCCCC..###',
  '###..CCCCC..###',
];

const STUDY = [
  '##########################',
  '##########################',
  '##ssss.#....U....#.e...?##',
  '##.....#.........#......##',
  '##.tt..#..j...j..#......##',
  '##.tt..#.........#..0...##',
  '##.....#...CCC...#......##',
  '####.###...CCC...###.#####',
  '##.........CCC..........##',
  '##...I.....CCC.....I....##',
  '##.........CCC..........##',
  '##..@......CCC........M.##',
  '##..........N...........##',
  '##########################',
  '##########################',
];

const THRONE = [
  '############################',
  '############################',
  '####....F....J.....F....####',
  '###.........CCC..........###',
  '###..I......CCC......I...###',
  '###.........CCC..........###',
  '###.........CCC..........###',
  '###..I......CCC......I...###',
  '###.........CCC..........###',
  '###.........CCC..........###',
  '###..W......CCC......W...###',
  '###.........CCC..........###',
  '###..I......CCC......I...###',
  '###.........CCC..........###',
  '####........CCC.........####',
  '####.........N..........####',
  '############################',
  '############################',
];

/** A boss's hall: `prop` stands about in it, `top` is the way on (if there is one). */
const arena = (prop: string, top = 'U') =>
  [
    '##########################',
    '##########################',
    `####.p..j...${top}...j..p..####`,
    '###........CCC.........###',
    '###...I....CCC....I....###',
    '###........CCC.........###',
    '###........CCC.........###',
    '###........CCC.........###',
    '###.p.I....CCC....I.p..###',
    '###........CCC.........###',
    '###..@.................###',
    '####........N.........####',
    '##########################',
    '##########################',
  ].map((r) => r.replaceAll('p', prop));

// ------------------------------------------------------------------ the side dungeons

const STABLES = [
  '############################',
  '############################',
  '##..k.#.....#..$..#.....U.##',
  '##....#.....#.....#.......##',
  '##....#.....#.....#.......##',
  '##f..f#f...f#f...f###!######',
  '##........................##',
  '##........................##',
  '##..B..I........I.........##',
  '##........................##',
  '##f..f#f...f#f...f#f...f..##',
  '##....#.....#.....#.......##',
  '##..k.#..B..#..k..#....k..##',
  '#############XX#############',
  '############################',
];

const WELL = [
  '##########################',
  '##########################',
  '##U....#.........#......##',
  '##.....#.........#......##',
  '##.....#...~~~...#..I...##',
  '##.....#..~~~~~..#......##',
  '##..I.....~~~~~.........##',
  '##.....#...~~~...#......##',
  '##.....#.........#......##',
  '#####.######!#######.#####',
  '##........#.....#.......##',
  '##........#.....#.......##',
  '##...I....#..N..#....$..##',
  '##........#.....#.......##',
  '##........#.....#.......##',
  '##########################',
  '##########################',
];

const everywhere = (troops: string[]) => [{ x0: 0, y0: 0, x1: 99, y1: 99, troops }];
const span = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** A line across a room or a corridor: it can't be walked around. */
const line = (y: number, x0: number, x1: number, script: string, unless?: string) => span(x0, x1).map((x) => ({ x, y, script, unless }));

/** Where the road, the coach and Teleport bring the party into the camp. */
export const LASTLIGHT_AT = { map: 'lastlight', x: 14, y: 19, dir: 'up' } as const;
/** Where each turn of the Sleepless corridor starts, and the hall it lets out in. */
export const CORRIDOR_AT = { map: 'dk4n', x: 7, y: 12, dir: 'up' } as const;
export const CLOCK_HALL_AT = { map: 'dk4b', x: 12, y: 10, dir: 'up' } as const;

type Hall = Pick<MapDef, 'id' | 'name' | 'rows' | 'npcs' | 'warps' | 'chests'> & Partial<MapDef>;
const keep = (m: Hall): MapDef => ({ kind: 'keep', theme: 'dusk', music: 'duskhold', battleBg: 'dusk', triggers: [], ...m });
const tent = (id: string, name: string, rows: string[], door: [number, number], npcs: MapDef['npcs'], chests: MapDef['chests'] = []): MapDef => ({ ...room(id, name, rows, 'lastlight', door, 'lastlight', 'ash', npcs, chests), theme: 'camp' });

export const MAPS9: Record<string, MapDef> = {
  lastlight: {
    id: 'lastlight',
    name: 'Lastlight',
    kind: 'town',
    theme: 'camp',
    rows: LASTLIGHT,
    music: 'lastlight',
    battleBg: 'ash',
    exit: { to: 'world', tx: 40, ty: 28 },
    warps: [
      { x: 14, y: 0, to: 'causeway', tx: 13, ty: 28, dir: 'up' },
      { x: 5, y: 5, to: 'll_command', tx: 5, ty: 7, dir: 'up' },
      { x: 22, y: 5, to: 'll_forge', tx: 4, ty: 6, dir: 'up' },
      { x: 4, y: 15, to: 'll_inn', tx: 5, ty: 7, dir: 'up' },
      { x: 26, y: 13, to: 'll_store', tx: 4, ty: 6, dir: 'up' },
    ],
    npcs: [
      { id: 'llCoach', x: 16, y: 18, look: 'coachman', dir: 'left', talk: 'valeCoach' },
      { id: 'llMarra', x: 11, y: 11, look: 'marra9', dir: 'down', talk: 'llMarra', hideIf: 'ch10_start' },
      { id: 'llAnsel', x: 19, y: 10, look: 'ansel', dir: 'left', talk: 'llAnsel', hideIf: 'ch10_start' },
      { id: 'llGuard', x: 12, y: 3, look: 'guard', dir: 'down', talk: 'llGuard' },
      { id: 'llSailor', x: 7, y: 18, look: 'sailor', wander: true, talk: 'llSailor' },
      { id: 'llLamplighter', x: 9, y: 7, look: 'priest', wander: true, talk: 'llLamplighter' },
      { id: 'llBoy', x: 20, y: 15, look: 'boy', wander: true, talk: 'llBoy' },
      // the lost scouts, once they are back
      { id: 'llScout1', x: 6, y: 11, look: 'scout', dir: 'left', talk: 'llScout1', showIf: 'scout_1' },
      { id: 'llScout2', x: 4, y: 12, look: 'scout', dir: 'left', talk: 'llScout2', showIf: 'scout_2' },
      { id: 'llScout3', x: 23, y: 9, look: 'scout', dir: 'down', talk: 'llScout3', showIf: 'scout_3' },
      { id: 'llScout4', x: 19, y: 13, look: 'scout', dir: 'down', talk: 'llScout4', showIf: 'scout_4' },
    ],
    chests: [
      { id: 'll_a', x: 27, y: 9, item: 'megatonic', count: 3 },
      { id: 'll_b', x: 2, y: 18, item: 'plume', count: 3 },
    ],
    triggers: [],
    arrive: [{ script: 'lastlightArrive', unless: 'ch9_start' }],
    objects: [
      { x: 3, y: 11, script: 'campfire' },
      { x: 17, y: 11, script: 'lastlightBoard' },
    ],
  },
  ll_command: tent('ll_command', 'The Command Tent', HALL, [5, 5], [
    { id: 'llSable', x: 5, y: 3, look: 'sable9', dir: 'down', talk: 'llSable', hideIf: 'ch10_start' },
    { id: 'llReeve', x: 2, y: 4, look: 'oldman', dir: 'right', talk: 'llReeve', hideIf: 'ch10_start' },
    { id: 'llYsolde', x: 9, y: 4, look: 'priest', dir: 'left', talk: 'llYsolde', hideIf: 'ch10_start' },
  ]),
  ll_forge: tent('ll_forge', 'Ansa\'s Field Forge', SHOP, [22, 5], [{ id: 'llAnsa', x: 2, y: 3, look: 'ansa', dir: 'down', talk: 'llAnsa', hideIf: 'ch10_start' }]),
  ll_inn: tent('ll_inn', 'Granny Wren\'s Tent', INN, [4, 15], [
    { id: 'llWren', x: 2, y: 3, look: 'oldwoman', dir: 'down', talk: 'llWren' },
    { id: 'llMorvane', x: 9, y: 6, look: 'morvane9', dir: 'left', talk: 'llMorvane', showIf: 'morvane_home', hideIf: 'ch10_start' },
  ], [{ id: 'll_inn_chest', x: 10, y: 5, item: 'hiether', count: 3 }]),
  ll_store: tent('ll_store', 'The Quartermaster', SHOP, [26, 13], [
    { id: 'llArms', x: 2, y: 3, look: 'guard', dir: 'down', talk: 'llArms' },
    { id: 'llItems', x: 7, y: 4, look: 'merchant', dir: 'left', talk: 'llItems' },
  ]),

  causeway: {
    id: 'causeway',
    name: 'Black Causeway',
    kind: 'town',
    theme: 'ash',
    rows: CAUSEWAY,
    music: 'duskhold',
    battleBg: 'ash',
    warps: [
      { x: 13, y: 0, to: 'dk1', tx: 13, ty: 14, dir: 'up' },
      { x: 13, y: 29, to: 'lastlight', tx: 14, ty: 1, dir: 'down' },
      { x: 26, y: 9, to: 'ride1', tx: 14, ty: 12, dir: 'up' },
      { x: 21, y: 22, to: 'well1', tx: 2, ty: 3, dir: 'down' },
    ],
    npcs: [{ id: 'gatebreaker', x: 7, y: 15, look: 'mon:gatebreaker', talk: 'huntGatebreaker', showIf: 'bounty:gatebreaker', hideIf: 'bounty_slain:gatebreaker' }],
    chests: [
      { id: 'cw_a', x: 5, y: 2, item: 'megatonic', count: 3 },
      { id: 'cw_b', x: 1, y: 10, gold: 4200 },
      { id: 'cw_c', x: 25, y: 12, item: 'hiether', count: 3 },
      { id: 'cw_d', x: 24, y: 24, item: 'rimeflask', count: 4 },
    ],
    triggers: [],
    arrive: [{ script: 'causewayEnter', unless: 'causeway_seen' }],
    objects: [
      { x: 18, y: 7, script: 'campfire' },
      { x: 13, y: 1, script: 'gatehouse' },
      { x: 25, y: 9, script: 'riderGate' },
      { x: 22, y: 22, script: 'wellGate' },
    ],
    gates: [
      { x: 13, y: 1, flag: 'gatehouse_open', to: '=' },
      { x: 25, y: 9, flag: 'rider_quest', to: '=' },
      { x: 22, y: 22, flag: 'well_quest', to: '.' },
    ],
    marks: [{ x: 21, y: 22, dir: 'left', to: 'well1', showIf: 'well_quest' }],
    zones: everywhere(['cw1', 'cw2', 'cw3', 'cw4', 'cw5']),
  },

  // ---------------------------------------------------------------- the first floor: iron
  dk1: keep({
    id: 'dk1',
    name: 'Duskhold: The Iron Floor',
    rows: IRON,
    exit: { to: 'causeway', tx: 13, ty: 2 },
    warps: [{ x: 13, y: 2, to: 'dk1b', tx: 12, ty: 10, dir: 'up' }],
    npcs: [{ id: 'scout1', x: 3, y: 6, look: 'scout', dir: 'down', talk: 'scout1', hideIf: 'scout_1' }],
    chests: [
      { id: 'dk1_a', x: 6, y: 2, item: 'gatemail' },
      { id: 'dk1_b', x: 26, y: 14, item: 'megatonic', count: 3 },
      { id: 'dk1_c', x: 20, y: 2, gold: 5000 },
      { id: 'dk1_d', x: 7, y: 14, item: 'elixir' },
      { id: 'dk1_e', x: 17, y: 2, item: 'plume', count: 2 },
    ],
    arrive: [{ script: 'ironEnter', unless: 'iron_seen' }],
    objects: [
      { x: 26, y: 2, script: 'ironLeverA', emptyIf: 'iron_a', emptyTile: 'leverDown' },
      { x: 3, y: 12, script: 'ironLeverB', emptyIf: 'iron_b', emptyTile: 'leverDown' },
      { x: 22, y: 4, script: 'ironChains' },
    ],
    gates: [
      { x: 8, y: 7, flag: 'iron_a' },
      { x: 4, y: 9, flag: 'iron_a' },
      { x: 13, y: 4, flag: 'iron_b' },
    ],
    zones: everywhere(['dka1', 'dka2', 'dka3', 'dka4']),
  }),
  dk1b: keep({
    id: 'dk1b',
    name: 'Duskhold: The Great Door',
    rows: arena('9'),
    warps: [
      { x: 12, y: 11, to: 'dk1', tx: 13, ty: 3, dir: 'down' },
      { x: 12, y: 2, to: 'dk2', tx: 4, ty: 16, dir: 'up' },
    ],
    npcs: [{ id: 'chainwarden', x: 12, y: 4, look: 'mon:chainwarden', talk: 'chainwarden', hideIf: 'beat_chainwarden' }],
    chests: [{ id: 'd1b_a', x: 20, y: 5, item: 'chainlink' }],
    triggers: line(6, 3, 22, 'chainwarden', 'beat_chainwarden'),
    objects: [{ x: 5, y: 10, script: 'campfire' }],
  }),

  // ---------------------------------------------------------------- the second floor: lamps
  dk2: keep({
    id: 'dk2',
    name: 'Duskhold: The Lamp Floor',
    rows: LAMPS,
    dark: true,
    warps: [
      { x: 4, y: 17, to: 'dk1b', tx: 12, ty: 3, dir: 'down' },
      { x: 25, y: 2, to: 'dk2b', tx: 12, ty: 10, dir: 'up' },
      { x: 28, y: 10, to: 'dk2s', tx: 10, ty: 9, dir: 'up' },
    ],
    npcs: [{ id: 'scout2', x: 4, y: 5, look: 'scout', dir: 'up', talk: 'scout2', hideIf: 'scout_2' }],
    chests: [
      { id: 'dk2_a', x: 2, y: 2, item: 'silverstaff' },
      { id: 'dk2_b', x: 18, y: 2, item: 'hiether', count: 3 },
      { id: 'dk2_c', x: 18, y: 17, item: 'fireflask', count: 5 },
      { id: 'dk2_d', x: 28, y: 16, gold: 5200 },
      { id: 'dk2_e', x: 29, y: 3, item: 'megatonic', count: 3 },
    ],
    arrive: [{ script: 'lampsEnter', unless: 'lamps_seen' }],
    objects: [
      { x: 4, y: 12, script: 'lampA', emptyIf: 'lamp_a', emptyTile: 'biglampLit' },
      { x: 15, y: 13, script: 'lampB', emptyIf: 'lamp_b', emptyTile: 'biglampLit' },
      { x: 13, y: 6, script: 'lampC', emptyIf: 'lamp_c', emptyTile: 'biglampLit' },
      { x: 26, y: 12, script: 'lampD', emptyIf: 'lamp_d', emptyTile: 'biglampLit' },
      { x: 10, y: 12, script: 'gloomWall' },
      { x: 20, y: 13, script: 'gloomWall' },
      { x: 16, y: 9, script: 'gloomWall' },
      { x: 10, y: 5, script: 'gloomWall' },
      { x: 24, y: 9, script: 'gloomWall' },
    ],
    gates: [
      { x: 10, y: 12, flag: 'lamp_a' },
      { x: 20, y: 13, flag: 'lamp_b' },
      { x: 16, y: 9, flag: 'lamp_b' },
      { x: 10, y: 5, flag: 'lamp_c' },
      { x: 24, y: 9, flag: 'lamp_d' },
    ],
    zones: everywhere(['dkb1', 'dkb2', 'dkb3', 'dkb4']),
  }),
  dk2s: keep({
    id: 'dk2s',
    name: 'Duskhold: The Lamp Store',
    rows: LAMPSTORE,
    dark: true,
    exit: { to: 'dk2', tx: 28, ty: 11 },
    warps: [],
    npcs: [{ id: 'sootmother', x: 10, y: 6, look: 'mon:sootmother', talk: 'huntSoot', showIf: 'bounty:sootmother', hideIf: 'bounty_slain:sootmother' }],
    chests: [
      { id: 'd2s_a', x: 2, y: 4, item: 'lamplighterring' },
      { id: 'd2s_b', x: 19, y: 4, item: 'sunflask', count: 5 },
    ],
    objects: [{ x: 7, y: 2, script: 'lampLedger' }],
    zones: everywhere(['dkb1', 'dkb3', 'dkb4']),
  }),
  dk2b: keep({
    id: 'dk2b',
    name: 'Duskhold: The Lamp Gallery',
    rows: arena('F'),
    warps: [
      { x: 12, y: 11, to: 'dk2', tx: 25, ty: 3, dir: 'down' },
      { x: 12, y: 2, to: 'dk3', tx: 4, ty: 21, dir: 'up' },
    ],
    npcs: [{ id: 'lampeater', x: 12, y: 4, look: 'mon:lampeater', talk: 'lampeater', hideIf: 'beat_lampeater' }],
    chests: [{ id: 'd2b_a', x: 20, y: 5, item: 'silverrobe' }],
    triggers: line(6, 3, 22, 'lampeater', 'beat_lampeater'),
    objects: [
      { x: 5, y: 10, script: 'campfire' },
      ...[[5, 2], [19, 2], [4, 8], [20, 8]].map(([x, y]) => ({ x, y, script: 'galleryLamp', emptyIf: 'beat_lampeater', emptyTile: 'biglampLit' })),
    ],
  }),

  // ---------------------------------------------------------------- the third floor: silver
  dk3: keep({
    id: 'dk3',
    name: 'Duskhold: The Silver Floor',
    rows: SILVER,
    battleBg: 'mirror',
    warps: [
      { x: 4, y: 22, to: 'dk2b', tx: 12, ty: 3, dir: 'down' },
      { x: 13, y: 2, to: 'dk3b', tx: 12, ty: 10, dir: 'up' },
    ],
    npcs: [{ id: 'scout3', x: 24, y: 8, look: 'scout', dir: 'right', talk: 'scout3', hideIf: 'scout_3' }],
    chests: [
      { id: 'd3_a', x: 25, y: 22, item: 'megatonic', count: 3 },
      { id: 'd3_b', x: 2, y: 13, item: 'lastwordmace' },
      { id: 'd3_c', x: 25, y: 13, item: 'hiether', count: 3 },
      { id: 'd3_d', x: 2, y: 7, gold: 5600 },
      { id: 'd3_e', x: 25, y: 2, item: 'elixir' },
    ],
    arrive: [{ script: 'silverEnter', unless: 'silver_seen' }],
    objects: [
      { x: 7, y: 18, script: 'mirrorA1' },
      { x: 14, y: 18, script: 'mirrorA2' },
      { x: 21, y: 18, script: 'mirrorA3' },
      { x: 7, y: 12, script: 'mirrorB1' },
      { x: 14, y: 12, script: 'mirrorB2' },
      { x: 21, y: 12, script: 'mirrorB3' },
      { x: 7, y: 6, script: 'mirrorC1' },
      { x: 14, y: 6, script: 'mirrorC2' },
      { x: 21, y: 6, script: 'mirrorC3' },
    ],
    // the true mirror of each three opens, and the way on is where it stood
    gates: [
      { x: 21, y: 18, flag: 'silver_a', to: 'C' },
      { x: 7, y: 12, flag: 'silver_b', to: 'C' },
      { x: 14, y: 6, flag: 'silver_c', to: 'C' },
    ],
    zones: everywhere(['dkc1', 'dkc2', 'dkc3', 'dkc4']),
  }),
  dk3b: keep({
    id: 'dk3b',
    name: 'Duskhold: The Dressing Room',
    rows: arena('M'),
    battleBg: 'mirror',
    warps: [
      { x: 12, y: 11, to: 'dk3', tx: 13, ty: 3, dir: 'down' },
      { x: 12, y: 2, to: 'dk4', tx: 5, ty: 14, dir: 'up' },
    ],
    npcs: [
      { id: 'silverkael', x: 10, y: 4, look: 'mon:silverkael', talk: 'silverFour', hideIf: 'beat_silver' },
      { id: 'silverlyra', x: 14, y: 4, look: 'mon:silverlyra', talk: 'silverFour', hideIf: 'beat_silver' },
      { id: 'silvertobin', x: 8, y: 5, look: 'mon:silvertobin', talk: 'silverFour', hideIf: 'beat_silver' },
      { id: 'silvervex', x: 16, y: 5, look: 'mon:silvervex', talk: 'silverFour', hideIf: 'beat_silver' },
    ],
    chests: [{ id: 'd3b_a', x: 20, y: 5, item: 'duskiron' }],
    triggers: line(7, 3, 22, 'silverFour', 'beat_silver'),
    objects: [{ x: 5, y: 10, script: 'campfire' }],
  }),

  // ---------------------------------------------------------------- the fourth floor: sleepless
  dk4: keep({
    id: 'dk4',
    name: 'Duskhold: The Night Watch',
    rows: GUARDROOM,
    music: 'sleepless',
    warps: [
      { x: 4, y: 14, to: 'dk3b', tx: 12, ty: 3, dir: 'down' },
      { x: 23, y: 2, to: 'dk4n', tx: CORRIDOR_AT.x, ty: CORRIDOR_AT.y, dir: 'up' },
    ],
    npcs: [
      { id: 'scout4', x: 13, y: 9, look: 'scout', dir: 'down', talk: 'scout4', hideIf: 'scout_4' },
      { id: 'gaunt', x: 5, y: 5, look: 'mon:gaunt', talk: 'huntNightshift', showIf: 'bounty:nightshift', hideIf: 'bounty_slain:nightshift' },
      { id: 'grim', x: 8, y: 5, look: 'mon:grim', talk: 'huntNightshift', showIf: 'bounty:nightshift', hideIf: 'bounty_slain:nightshift' },
    ],
    chests: [
      { id: 'd4_a', x: 9, y: 7, item: 'sleeplesscoat' },
      { id: 'd4_b', x: 27, y: 3, item: 'megatonic', count: 4 },
      { id: 'd4_c', x: 17, y: 2, gold: 6000 },
      { id: 'd4_d', x: 27, y: 11, item: 'plume', count: 3 },
    ],
    arrive: [{ script: 'watchEnter', unless: 'watch_seen' }],
    objects: [
      { x: 26, y: 13, script: 'watchLever', emptyIf: 'watch_open', emptyTile: 'leverDown' },
      { x: 3, y: 6, script: 'watchTable' },
      { x: 13, y: 3, script: 'watchClock' },
      { x: 16, y: 3, script: 'watchClock' },
    ],
    gates: [{ x: 19, y: 5, flag: 'watch_open' }],
    zones: everywhere(['dkd1', 'dkd2', 'dkd3', 'dkd4']),
  }),
  dk4n: keep({
    id: 'dk4n',
    name: 'Duskhold: The Sleepless Floor',
    rows: CORRIDOR,
    music: 'sleepless',
    warps: [],
    npcs: [
      { id: 'oddSable', x: 9, y: 5, look: 'sable9', dir: 'down', talk: 'oddSable', showIf: 'odd_5' },
      { id: 'oddGuard', x: 5, y: 10, look: 'guard', dir: 'up', talk: 'oddGuard', showIf: 'odd_8' },
    ],
    chests: [],
    triggers: [...line(1, 3, 11, 'nightOn'), ...line(15, 3, 11, 'nightBack')],
    arrive: [{ script: 'nightEnter', unless: 'night_seen' }],
    objects: [
      { x: 3, y: 6, script: 'nightClock' },
      { x: 11, y: 6, script: 'nightPortrait' },
      { x: 3, y: 10, script: 'nightPortrait' },
      { x: 11, y: 4, script: 'nightStatue' },
      { x: 11, y: 10, script: 'nightStatue' },
      { x: 3, y: 4, script: 'nightStatue' },
    ],
    // what can be wrong with it (see `ODDS` in scripts9.ts; 5 and 8 are people)
    gates: [
      { x: 3, y: 8, flag: 'odd_1', to: '{' },
      { x: 11, y: 8, flag: 'odd_1', to: '{' },
      { x: 11, y: 4, flag: 'odd_2', to: '}' },
      { x: 3, y: 6, flag: 'odd_3', to: 'M' },
      { x: 11, y: 10, flag: 'odd_4', to: ']' },
      { x: 11, y: 5, flag: 'odd_6', to: '0' },
      { x: 11, y: 7, flag: 'odd_6', to: '0' },
      ...[[6, 8], [7, 8], [8, 8], [6, 9], [7, 9], [8, 9]].map(([x, y]) => ({ x, y, flag: 'odd_7', to: '.' })),
    ],
  }),
  dk4b: keep({
    id: 'dk4b',
    name: 'Duskhold: The Clock Hall',
    rows: arena('0'),
    music: 'sleepless',
    warps: [
      { x: 12, y: 11, to: 'dk4', tx: 23, ty: 3, dir: 'down' },
      { x: 12, y: 2, to: 'dk5', tx: 12, ty: 11, dir: 'up' },
    ],
    npcs: [{ id: 'stoppedhour', x: 12, y: 4, look: 'mon:stoppedhour', talk: 'stoppedHour', hideIf: 'beat_stoppedhour' }],
    chests: [{ id: 'd4b_a', x: 20, y: 5, item: 'minutehand' }],
    triggers: line(6, 3, 22, 'stoppedHour', 'beat_stoppedhour'),
    objects: [{ x: 5, y: 10, script: 'campfire' }],
  }),

  // ---------------------------------------------------------------- the fifth floor
  dk5: keep({
    id: 'dk5',
    name: 'Duskhold: The Keeper\'s Rooms',
    rows: STUDY,
    warps: [
      { x: 12, y: 12, to: 'dk4b', tx: 12, ty: 3, dir: 'down' },
      { x: 12, y: 2, to: 'dk6', tx: 13, ty: 14, dir: 'up' },
    ],
    npcs: [],
    chests: [
      { id: 'd5_a', x: 6, y: 2, item: 'elixir', count: 2 },
      { id: 'd5_b', x: 23, y: 6, item: 'stoppedwatch' },
      { id: 'd5_c', x: 22, y: 8, item: 'hiether', count: 4 },
    ],
    arrive: [{ script: 'studyEnter', unless: 'study_seen' }],
    objects: [
      { x: 4, y: 11, script: 'campfire' },
      { x: 3, y: 4, script: 'keeperDesk' },
      { x: 4, y: 2, script: 'keeperShelf' },
      { x: 19, y: 2, script: 'keeperBed' },
      { x: 23, y: 2, script: 'keeperPortrait' },
      { x: 20, y: 5, script: 'keeperClock' },
      { x: 22, y: 11, script: 'keeperMirror' },
    ],
  }),
  dk6: keep({
    id: 'dk6',
    name: 'Duskhold: The Last Door',
    rows: THRONE,
    warps: [{ x: 13, y: 15, to: 'dk5', tx: 12, ty: 3, dir: 'down' }],
    npcs: [{ id: 'keepermorvane', x: 13, y: 5, look: 'mon:keepermorvane', talk: 'lastKeeper', hideIf: 'beat_morvane' }],
    chests: [],
    triggers: line(8, 3, 24, 'lastKeeper', 'beat_morvane'),
    objects: [
      { x: 13, y: 2, script: 'lastDoor' },
      { x: 8, y: 2, script: 'throneLamp' },
      { x: 19, y: 2, script: 'throneLamp' },
    ],
  }),

  // ---------------------------------------------------------------- optional: the Rider's stables
  ride1: keep({
    id: 'ride1',
    name: 'The Black Stables',
    rows: STABLES,
    exit: { to: 'causeway', tx: 24, ty: 9 },
    warps: [{ x: 24, y: 2, to: 'ride2', tx: 12, ty: 10, dir: 'up' }],
    npcs: [],
    chests: [
      { id: 'r1_a', x: 3, y: 3, item: 'megatonic', count: 3 },
      { id: 'r1_b', x: 10, y: 2, gold: 5400 },
      { id: 'r1_c', x: 20, y: 12, item: 'elixir' },
      { id: 'r1_d', x: 8, y: 12, item: 'salve', count: 4 },
    ],
    arrive: [{ script: 'stablesEnter', unless: 'stables_seen' }],
    objects: [
      { x: 15, y: 2, script: 'stablesLever', emptyIf: 'stables_open', emptyTile: 'leverDown' },
      { x: 4, y: 12, script: 'stablesTack' },
    ],
    gates: [{ x: 21, y: 5, flag: 'stables_open' }],
    zones: everywhere(['rb1', 'rb2', 'rb3']),
  }),
  ride2: keep({
    id: 'ride2',
    name: 'The Tilting Yard',
    rows: arena('W', '.'),
    warps: [{ x: 12, y: 11, to: 'ride1', tx: 24, ty: 3, dir: 'down' }],
    npcs: [{ id: 'riderblack', x: 12, y: 4, look: 'mon:riderblack', talk: 'riderBlack', hideIf: 'beat_rider' }],
    chests: [{ id: 'r2_a', x: 20, y: 5, gold: 8000 }],
    triggers: line(6, 3, 22, 'riderBlack', 'beat_rider'),
    objects: [{ x: 5, y: 10, script: 'campfire' }],
  }),

  // ---------------------------------------------------------------- optional: the Answering Well
  well1: {
    id: 'well1',
    name: 'The Answering Well',
    kind: 'cave',
    theme: 'sunken',
    rows: WELL,
    music: 'crypt',
    battleBg: 'deep',
    dark: true,
    warps: [
      { x: 2, y: 2, to: 'causeway', tx: 23, ty: 22, dir: 'right' },
      { x: 13, y: 12, to: 'well2', tx: 12, ty: 10, dir: 'up' },
    ],
    npcs: [],
    chests: [
      { id: 'w1_a', x: 23, y: 2, item: 'elixir' },
      { id: 'w1_b', x: 3, y: 14, item: 'megatonic', count: 4 },
      { id: 'w1_c', x: 22, y: 14, gold: 6000 },
    ],
    triggers: [],
    arrive: [{ script: 'wellEnter', unless: 'well_seen' }],
    objects: [{ x: 21, y: 12, script: 'wellLever', emptyIf: 'well_open', emptyTile: 'leverDown' }],
    gates: [{ x: 12, y: 9, flag: 'well_open' }],
    zones: everywhere(['ow1', 'ow2', 'ow3']),
  },
  well2: {
    id: 'well2',
    name: 'The Bottom of the Well',
    kind: 'cave',
    theme: 'sunken',
    rows: arena('(', '.'),
    music: 'crypt',
    battleBg: 'deep',
    warps: [{ x: 12, y: 11, to: 'well1', tx: 13, ty: 13, dir: 'down' }],
    npcs: [{ id: 'answerer', x: 12, y: 4, look: 'mon:answerer', talk: 'answerer', hideIf: 'beat_answerer' }],
    chests: [{ id: 'w2_a', x: 20, y: 5, item: 'elixir', count: 2 }],
    triggers: line(6, 3, 22, 'answerer', 'beat_answerer'),
    objects: [{ x: 5, y: 10, script: 'campfire' }],
  },
};
