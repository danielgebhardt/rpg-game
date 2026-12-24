/**
 * Maps of The Long Noon, as text (src/world/legend.ts says what each character means), with who and what stands on them.
 * Foes are visible: they roam near where they start and give chase. Dungeon floors have shutters: a lever toggles its
 * flag, and `gates` lay a shadow across a gap, or take it away.
 */
import type { MapDef, NpcDef } from '../../data/maps';
import type { Panes, Puzzle, Rolls } from '../rules/puzzle';

export interface FoeSpot {
  id: string;
  x: number;
  y: number;
  troop: string;
  /** how far it strays from its place */
  roam?: number;
  showIf?: string;
  hideIf?: string;
  /** stands still and is fought by talking to it: a boss or a bounty */
  still?: string;
  /** beating it sets this, then plays that script */
  flag?: string;
  then?: string;
}
export interface Lever {
  x: number;
  y: number;
  flag: string;
  /** drawn as something other than a lever */
  as?: 'mirror' | 'chime' | 'comb' | 'bud' | 'rope';
  /** a bud's petals: what it adds */
  n?: number;
  /** a mirror that stands like a \\ until it is turned, not like a / */
  over?: boolean;
}
export interface NoonMap extends Omit<MapDef, 'npcs' | 'battleBg'> {
  npcs: (NpcDef & { look: string })[];
  foes?: FoeSpot[];
  /** several may share a flag: any of them turns it */
  levers?: Lever[];
  /** what those levers do beyond turning their flag (rules/puzzle.ts) */
  puzzles?: Puzzle[];
  /** floors of thin panes, to be crossed in one go */
  panes?: Panes[];
  /** rooms of apples and hollows, and where a game that was closed among them goes on */
  rolls?: Rolls[];
  wayIn?: [number, number];
  /** the tiles a beam falls on while their flag is set */
  lit?: { x: number; y: number; flag: string }[];
  /** posts and stones with something to read on them; `n`: that many notches, to be seen from afar */
  notes?: { x: number; y: number; text: string; n?: number }[];
  /**
   * kites on posts, that carry the party over a gap the way the wind blows: to `on` while `flag` is set, to `off` while it
   * isn't, nowhere if there is nothing that way. `axis`: which way it pulls (x: on = east, y: on = south).
   */
  rides?: { x: number; y: number; flag: string; axis: 'x' | 'y'; on?: [number, number]; off?: [number, number] }[];
  /** gate cells that are shadows lying over a gap */
  shadows?: { x: number; y: number }[];
  /** what its `shadows` are, when they aren't shadows */
  span?: 'light' | 'leaf' | 'dye';
  /** the backdrop of its battles, when its kind doesn't say enough */
  bg?: 'desert' | 'coast' | 'cave' | 'tower' | 'stage' | 'sea' | 'beach' | 'night' | 'moon' | 'shore' | 'cloud' | 'court' | 'west' | 'works' | 'home';
  /** how its tiles are drawn (art/tiles.ts) */
  skin?: 'gold' | 'flats' | 'orchard' | 'under' | 'palace' | 'garden' | 'maze' | 'dream' | 'shore' | 'tide' | 'moon' | 'cloud' | 'sky' | 'court' | 'west' | 'dusk' | 'works' | 'edge' | 'home';
  /** ships and rafts: open water all round */
  sea?: boolean;
  /** columns where it is always night */
  night?: { x: number; w: number };
  /** campfires here let the party rest and change callings */
  camp?: boolean;
}

/** A shadow over these cells while `flag` is set (or, with `not`, while it isn't). */
export const bridge = (flag: string, cells: [number, number][], not = false) => cells.map(([x, y]) => ({ x, y, flag, to: not ? ' ' : '.' }));
export const at = (cells: [number, number][]) => cells.map(([x, y]) => ({ x, y }));
const POOL: [number, number][] = [[8, 6], [9, 6], [10, 6], [24, 21], [24, 22]];
const L1 = { a: [[5, 11], [5, 12]], b: [[11, 11], [11, 12]], c: [[11, 5], [11, 6]] } as Record<string, [number, number][]>;
const L2 = { a: [[10, 11], [10, 12]], b: [[7, 15], [8, 15], [9, 15]], c: [[4, 6], [4, 7], [5, 7]], d: [[11, 8], [12, 8]], e: [[12, 6], [12, 7]] } as Record<string, [number, number][]>;

/** Spells a gate's starting state into the rows: a shadow that is there until its lever is pulled. */
export function open(rows: string[], cells: [number, number][]) {
  return rows.map((r, y) => [...r].map((c, x) => (cells.some(([a, b]) => a === x && b === y) ? '.' : c)).join(''));
}

export const MAPS1: Record<string, NoonMap> = {
  portwyn: {
    id: 'portwyn', name: 'Port Wyn', kind: 'town', music: 'noonTown',
    rows: [
      'TTTTTTTTTTTTTTTTTTTTTT==TTTTTTTTTT',
      'T.....................==.........T',
      'T...........*.........==.....*...T',
      'T..rrrrrrrr..P........==b........T',
      'T..RRRRRRRR....rrrrrr.==..rrrrrr.T',
      'T..hwhwDwhw....RRRRRR.==..RRRRRR.T',
      'T......=.......hwDwhw.==..hwDwhw.T',
      'T......=.........=....==....=....T',
      'T.P.=========================....T',
      'T..*........=l....*..l==......b..T',
      'T...........=.........==.........T',
      'T...rrrrrr..=..rrrrr..==..rrrrr..T',
      'T...RRRRRR..=..RRRRR..==..RRRRR..T',
      'T...hwhDhw..=..hwhwh..==..hwhwh..T',
      'T......=....=....=...l==....=....T',
      'T...===========================..T',
      'T.P........O=.........==.........T',
      'T....b....*.=..kB.....==...*...P.T',
      'T...........=.........==l........T',
      'T,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,T',
      'T,,,,,,,,,,,=,,,,,,,,,==,,,,,,,,,T',
      'q:::k:::::::=:::::::::==:kB::::::q',
      'q:::::::::::::::::::::==:::::::::q',
      '~~~~~~~~YY~~~~~~~~~~~~YY~~~~~~~~~~',
      '~~~~~~~~YY~y~~~~~~~~~~YY~~~~~~~~~~',
      '~~~~~~~~YY~~~~~~y~~~~~YY~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~YYYYYYYYYY~y~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~YY~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    ],
    npcs: [
      { id: 'mags', x: 13, y: 16, look: 'nw_woman', wander: true, talk: 'mags' },
      { id: 'boy', x: 19, y: 16, look: 'nw_boy', wander: true, talk: 'boy' },
      { id: 'nell', x: 9, y: 25, look: 'nw_nell', dir: 'left', talk: 'nell' },
      { id: 'dockhand', x: 23, y: 25, look: 'nw_sailor', dir: 'down', talk: 'dockhand' },
      { id: 'bram_dock', x: 20, y: 26, look: 'nw_bram', dir: 'right', talk: 'sailOut', showIf: 'ch1_done' },
      { id: 'farmer', x: 9, y: 9, look: 'nw_farmer', talk: 'farmer' },
      { id: 'watch', x: 24, y: 2, look: 'nw_guard', dir: 'left', talk: 'watch' },
    ],
    warps: [
      { x: 7, y: 5, to: 'pw_chapel', tx: 6, ty: 11, dir: 'up' },
      { x: 17, y: 6, to: 'pw_store', tx: 6, ty: 7, dir: 'up' },
      { x: 28, y: 6, to: 'pw_inn', tx: 6, ty: 9, dir: 'up' },
      { x: 7, y: 13, to: 'pw_home', tx: 5, ty: 8, dir: 'up' },
      { x: 22, y: 0, to: 'headland', tx: 20, ty: 38, dir: 'up' },
      { x: 23, y: 0, to: 'headland', tx: 21, ty: 38, dir: 'up' },
    ],
    chests: [{ id: 'n_dock', x: 27, y: 26, item: 'coolwater' }, { id: 'n_beach', x: 2, y: 22, item: 'seaglass' }],
    triggers: [{ x: 22, y: 1, script: 'notYet', unless: 'met_tobin' }, { x: 23, y: 1, script: 'notYet', unless: 'met_tobin' }],
    objects: [{ x: 17, y: 13, script: 'lockedHouse' }, { x: 28, y: 13, script: 'lockedHouse' }, { x: 11, y: 16, script: 'well' }],
    // for a game that was closed in the middle of the last scene
    arrive: [{ script: 'homeAgain', if: 'first_morning', unless: 'ch10_done' }],
  },
  pw_home: {
    id: 'pw_home', name: 'Bram\'s house', kind: 'interior', music: 'noonTown',
    rows: [
      '###########',
      '###########',
      '#.ss....e.#',
      '#.........#',
      '#...CtC...#',
      '#...CCC.e.#',
      '#.k.CCC...#',
      '#.........#',
      '#.........#',
      '#####X#####',
    ],
    npcs: [{ id: 'bram', x: 5, y: 3, look: 'nw_bram', talk: 'bram', hideIf: 'ch1_done' }],
    warps: [], exit: { to: 'portwyn', tx: 7, ty: 14 },
    chests: [{ id: 'n_home', x: 9, y: 8, item: 'tonic', count: 2 }], triggers: [],
    objects: [{ x: 2, y: 2, script: 'bookshelf' }, { x: 3, y: 2, script: 'bookshelf' }],
  },
  pw_chapel: {
    id: 'pw_chapel', name: 'Port Wyn Chapel', kind: 'interior', music: 'noonTown',
    rows: [
      '#############',
      '#############',
      '#....lnl....#',
      '#.....C.....#',
      '#.....C.....#',
      '#.....C.....#',
      '#.ttt.C.ttt.#',
      '#.....C.....#',
      '#.ttt.C.ttt.#',
      '#.....C.....#',
      '#.....C.....#',
      '#.....C.....#',
      '######X######',
    ],
    npcs: [{ id: 'tobin', x: 6, y: 4, look: 'nw_tobin', talk: 'tobin' }, { id: 'ringer', x: 10, y: 4, look: 'nw_ringer', talk: 'ringer' }],
    warps: [], exit: { to: 'portwyn', tx: 7, ty: 6 }, chests: [], triggers: [],
  },
  pw_store: {
    id: 'pw_store', name: 'Harbor Store', kind: 'interior', music: 'noonTown',
    rows: [
      '############',
      '############',
      '#ss.ss.s..B#',
      '#.........k#',
      '#cccccccc..#',
      '#..........#',
      '#p.........#',
      '#..........#',
      '######X#####',
    ],
    npcs: [{ id: 'keeper', x: 5, y: 3, look: 'nw_merchant', talk: 'store' }],
    warps: [], exit: { to: 'portwyn', tx: 17, ty: 7 }, chests: [], triggers: [],
  },
  pw_inn: {
    id: 'pw_inn', name: 'The Second Breakfast', kind: 'interior', music: 'noonTown',
    rows: [
      '#############',
      '#############',
      '#ss.....e.e.#',
      '#...........#',
      '#cccc.......#',
      '#.......t...#',
      '#...........#',
      '#..t........#',
      '#........t..#',
      '#...........#',
      '######X######',
    ],
    npcs: [
      // he goes along as the ship's cook, and somebody minds the beds
      { id: 'baker', x: 3, y: 3, look: 'nw_baker', talk: 'baker', hideIf: 'ch2_start+!ch10_done' }, { id: 'guest', x: 8, y: 6, look: 'nw_oldman', dir: 'up', talk: 'guest', hideIf: 'ch2_start+!ch10_done' },
      { id: 'guest2', x: 3, y: 3, look: 'nw_oldman', talk: 'guestMinds', showIf: 'ch2_start+!ch10_done' },
    ],
    warps: [], exit: { to: 'portwyn', tx: 28, ty: 7 }, chests: [], triggers: [],
  },
  headland: {
    id: 'headland', name: 'The Headland', kind: 'town', wild: true, camp: true, music: 'noonWild',
    rows: [
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
      '~~~~~~~~~~~~~~:::rrrrrrrr:::~~~~~~~~~~',
      '~~~~~~~~~~~~~~:...RRRRRR...:~~~~~~~~~~',
      '~~~~~~~~~~~~~~:*..##ww##..*:~~~~~~~~~~',
      '~~~~~~~~~~~~~~:...######...:~~~~~~~~~~',
      '~~~~~~~~~~~~~~:...#w##w#...:~~~~~~~~~~',
      '~~~~~~~~~~~~~~:T..######b.P:~~~~~~~~~~',
      '~~~~~~~~~~~~~~:...##D###...:~~~~~~~~~~',
      '~~~~~~~~~~~~~~:.b..====....:~~~~~~~~~~',
      '~~~~~~~~~~~~~~:....====.T..:~~~~~~~~~~',
      '~~~~~~~~~~~~~~:..*.====....:~~~~~~~~~~',
      '~~~~~~~~~~~~~~:.T...==.....:~~~~~~~~~~',
      '~~~~~~~~~~~~~~:.....==...P.:~~~~~~~~~~',
      '~~~~~~~~~~~~~~:...b.==......::::::~~~~',
      '~~~~~~~~~~~~~~:.T...==.*....::::::~~~~',
      '~~~~~~::::::::......==.@....::::::~~~~',
      '~~~#####.........T..==....T.::::::~~~~',
      '~~~##a##.P..P.......==......::::::~~~~',
      '~~~~::::..b.....*...=========:::::~~~~',
      '~~~~::::....*.......==......::::::~~~~',
      '~~~~::::==============......::::::~~~~',
      '~~~~::::............==...P..::::::~~~~',
      '~~~~::::.....q......==.q....::::::~~~~',
      '~~~~::::..T....P....==....P.::::::~~~~',
      '~~~~::..P...........==..*.....::::~~~~',
      '~~~~~~:....T.P...b..==.......:~~~~~~~~',
      '~~~~~~::::::........==...T..::~~~~~~~~',
      '~~~~~~~~~~~~:.......==.....:~~~~~~~~~~',
      '~~~~~~~~~~~~:.T.....==..P..:~~~~~~~~~~',
      '~~~~~~~~~~~~:......*==....P:~~~~~~~~~~',
      '~~~~~~~~~~~~:....P..==.....:~~~~~~~~~~',
      '~~~~~~~~~~~~:P......==.b...:~~~~~~~~~~',
      '~~~~~~~~~~~~:..q..*.==...T.:~~~~~~~~~~',
      '~~~~~~~~~~~~:...P...==.....:~~~~~~~~~~',
      '~~~~~~~~~~~~:P......==..P.T:~~~~~~~~~~',
      '~~~~~~~~~~~~:.......==.....:~~~~~~~~~~',
      '~~~~~~~~~~~~TTTTTTTT==TTTTTT~~~~~~~~~~',
    ],
    npcs: [
      { id: 'admiral', x: 9, y: 27, look: 'nw_rooster', talk: 'admiral', hideIf: 'got_rooster' },
      { id: 'orrin_out', x: 23, y: 12, look: 'nw_orrin', talk: 'orrin', showIf: 'ch1_done' },
    ],
    foes: [
      { id: 'h1', x: 16, y: 33, troop: 'gull1', roam: 3 }, { id: 'h2', x: 24, y: 30, troop: 'gull1', roam: 3 }, { id: 'h3', x: 13, y: 24, troop: 'gull2', roam: 3 },
      { id: 'h4', x: 30, y: 21, troop: 'pinch2', roam: 3 }, { id: 'h5', x: 8, y: 23, troop: 'pinch1', roam: 2 }, { id: 'h6', x: 25, y: 14, troop: 'gullpinch', roam: 3 }, { id: 'h7', x: 17, y: 15, troop: 'gull2', roam: 3 },
      { id: 'oldpinch', x: 31, y: 18, troop: 'oldpinch', still: 'oldpinch', showIf: 'pinch_quest', hideIf: 'beat_oldpinch' },
    ],
    warps: [
      { x: 20, y: 39, to: 'portwyn', tx: 22, ty: 1, dir: 'down' }, { x: 21, y: 39, to: 'portwyn', tx: 23, ty: 1, dir: 'down' },
      { x: 5, y: 20, to: 'tidestair', tx: 15, ty: 28, dir: 'up' },
      { x: 20, y: 10, to: 'light1', tx: 8, ty: 16, dir: 'up', showIf: 'light_open' },
    ],
    chests: [{ id: 'n_head1', x: 26, y: 7, item: 'coolwater' }, { id: 'n_head2', x: 13, y: 38, item: 'seaglass', count: 2 }, { id: 'n_head3', x: 33, y: 26, item: 'strongtonic' }],
    triggers: [],
    objects: [{ x: 23, y: 18, script: 'campfire' }, { x: 20, y: 10, script: 'lightDoor', emptyIf: 'light_open' }],
    arrive: [{ script: 'headlandArrive', unless: 'saw_headland' }],
  },
  tidestair: {
    id: 'tidestair', name: 'The Tidestair', kind: 'cave', dark: true, music: 'noonDeep',
    rows: [
      '##############################',
      '##############################',
      '##############################',
      '###.....~~~.....####.......###',
      '###.q...~~~...U.####.q.....###',
      '###.....~~~.....####.....K.###',
      '###.....~~~.....####.......###',
      '###.....~~~.....####.......###',
      '###.....~~~.....####.......###',
      '###..p..~~~.....####.......###',
      '###.....###.....######...#####',
      '#####.################...#####',
      '#####.#########..........#####',
      '#####.#########.........######',
      '#####...................######',
      '#####.......K...........######',
      '#####.~~~...........q...######',
      '#####.~~~..................###',
      '#####............#####..K..###',
      '#####............#####.....###',
      '###......#####...#####.....###',
      '###.~~~..#####...#####~~~~~###',
      '###.~~~..#####...#####~~~~~###',
      '###......#####...#####.....###',
      '###.K....###.......###########',
      '############.q.....###########',
      '############.......###########',
      '############.....p.###########',
      '############.......###########',
      '###############X##############',
    ],
    npcs: [{ id: 'smudge', x: 23, y: 5, look: 'smudge', talk: 'smudgeMeet', hideIf: 'smudge' }],
    foes: [
      { id: 't1', x: 15, y: 20, troop: 'jelly1', roam: 2 }, { id: 't2', x: 18, y: 15, troop: 'jellypinch', roam: 3 }, { id: 't3', x: 9, y: 17, troop: 'jelly2', roam: 3 },
      { id: 't4', x: 24, y: 19, troop: 'glim1', roam: 2 }, { id: 't5', x: 13, y: 8, troop: 'glim2', roam: 2 },
    ],
    warps: [{ x: 14, y: 4, to: 'light1', tx: 9, ty: 15, dir: 'left', showIf: 'smudge' }], exit: { to: 'headland', tx: 5, ty: 21 },
    chests: [{ id: 'n_tide1', x: 24, y: 23, item: 'tallow' }, { id: 'n_tide2', x: 4, y: 20, item: 'smelling' }, { id: 'n_tide3', x: 3, y: 3, item: 'seaglass' }, { id: 'clapper', x: 3, y: 23, item: 'clapper' }],
    triggers: [],
    gates: POOL.map(([x, y]) => ({ x, y, flag: 'smudge', to: '.' })), shadows: at(POOL),
    objects: [{ x: 8, y: 6, script: 'pool', emptyIf: 'smudge' }],
  },
  light1: {
    id: 'light1', name: 'Lighthouse: The Store Rooms', kind: 'tower', music: 'noonDeep',
    rows: open([
      '#################',
      '#################',
      '#    s..U..s    #',
      '#    .......    #',
      '#    .......    #',
      '#               #',
      '#               #',
      '# .....   ...kB #',
      '# $....   ..... #',
      '# .....   ..... #',
      '# .....   ..... #',
      '#               #',
      '#               #',
      '#    .......    #',
      '#    ...$...    #',
      '#    .....N.    #',
      '#    B......    #',
      '#     ##k##     #',
      '########X########',
    ], L1.a),
    npcs: [],
    foes: [{ id: 'l1', x: 4, y: 9, troop: 'wick2', roam: 2 }, { id: 'l2', x: 12, y: 9, troop: 'lamp1', roam: 2 }],
    warps: [{ x: 10, y: 15, to: 'tidestair', tx: 14, ty: 5, dir: 'down' }, { x: 8, y: 2, to: 'light2', tx: 14, ty: 15, dir: 'up' }],
    exit: { to: 'headland', tx: 20, ty: 11 },
    chests: [{ id: 'n_light1', x: 6, y: 10, item: 'tonic', count: 2 }],
    triggers: [],
    levers: [{ x: 8, y: 14, flag: 'sh1a' }, { x: 2, y: 8, flag: 'sh1b' }],
    gates: [...bridge('sh1a', L1.a, true), ...bridge('sh1a', L1.b), ...bridge('sh1b', L1.c), { x: 8, y: 17, flag: 'light_open', to: '.' }],
    shadows: at([...L1.a, ...L1.b, ...L1.c]),
    objects: [{ x: 8, y: 17, script: 'unbar', emptyIf: 'light_open' }, { x: 5, y: 2, script: 'log1' }, { x: 11, y: 2, script: 'log1' }],
  },
  light2: {
    id: 'light2', name: 'Lighthouse: The Keeper\'s Rooms', kind: 'tower', music: 'noonDeep',
    rows: open([
      '#################',
      '#################',
      '# $..      s.U. #',
      '# ...      .... #',
      '# ...      .... #',
      '# ...      .... #',
      '#               #',
      '#     .....     #',
      '#     .....     #',
      '#     .....     #',
      '#     .....     #',
      '#               #',
      '#               #',
      '# .ts..   ..$.. #',
      '# $....   ..... #',
      '# .....   ..... #',
      '# e....   ....N #',
      '#               #',
      '#################',
    ], [...L2.a, ...L2.c]),
    npcs: [],
    foes: [{ id: 'l3', x: 8, y: 9, troop: 'lamp1', roam: 2 }, { id: 'l4', x: 4, y: 15, troop: 'wickglim', roam: 2 }, { id: 'l5', x: 11, y: 5, troop: 'wick3', roam: 1 }],
    warps: [{ x: 14, y: 16, to: 'light1', tx: 8, ty: 3, dir: 'down' }, { x: 13, y: 2, to: 'light3', tx: 7, ty: 13, dir: 'up' }],
    chests: [{ id: 'n_light2', x: 4, y: 2, item: 'keeperspole' }, { id: 'n_light3', x: 6, y: 13, item: 'coolwater', count: 2 }],
    triggers: [],
    levers: [{ x: 12, y: 13, flag: 'sh2a' }, { x: 2, y: 2, flag: 'sh2b' }, { x: 2, y: 14, flag: 'sh2c' }],
    gates: [...bridge('sh2a', L2.a, true), ...bridge('sh2a', L2.b), ...bridge('sh2c', L2.c, true), ...bridge('sh2c', L2.d), ...bridge('sh2b', L2.e)],
    shadows: at([...L2.a, ...L2.b, ...L2.c, ...L2.d, ...L2.e]),
    objects: [{ x: 4, y: 13, script: 'log2' }, { x: 11, y: 2, script: 'log2' }],
  },
  light3: {
    id: 'light3', name: 'Lighthouse: The Lamp', kind: 'tower', music: 'noonDeep',
    rows: [
      '###############',
      '###############',
      '# I..w...w.kI #',
      '# ........... #',
      '# .....F..... #',
      '# ........... #',
      '# ........... #',
      '# ........... #',
      '# ........... #',
      '# ........... #',
      '# ........... #',
      '# ........... #',
      '# ........... #',
      '# I.........I #',
      '#   ...N...   #',
      '###############',
    ],
    npcs: [{ id: 'orrin', x: 12, y: 3, look: 'nw_orrin', talk: 'orrin', showIf: 'beat_wickmoth', hideIf: 'ch1_done' }],
    foes: [{ id: 'wickmoth', x: 7, y: 7, troop: 'wickmoth', still: 'wickmoth', hideIf: 'beat_wickmoth' }],
    warps: [{ x: 7, y: 14, to: 'light2', tx: 13, ty: 3, dir: 'down' }],
    chests: [], triggers: [],
    objects: [{ x: 7, y: 4, script: 'lamp' }],
  },
};
