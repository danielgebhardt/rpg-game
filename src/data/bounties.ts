/**
 * Bounties: named monsters posted on town boards. Taking one makes the monster appear where the
 * board says; beating it and coming back to the board pays the reward. State lives in flags:
 * `bounty:<id>` (taken), `bounty_slain:<id>`, `bounty_paid:<id>`.
 */
import type { MapDef } from './maps';
import { hasFlag, type GameState } from '../game/state';
import { BOUNTIES5 } from './bounties5';
import { BOUNTIES6 } from './bounties6';
import { BOUNTIES7 } from './bounties7';
import { BOUNTIES8 } from './bounties8';
import { BOUNTIES9 } from './bounties9';
import { BOUNTIES10 } from './bounties10';

export interface Bounty {
  id: string;
  name: string;
  troop: string;
  where: string;
  blurb: string;
  gold: number;
  item: string;
  /** the board that posts it */
  board: string;
}

/** What each board's town is called. */
export const BOARD_TOWN: Record<string, string> = { cinder: 'Cinder Hamlet', greyfen: 'Greyfen', lanternrest: 'Lanternrest', hearthwick: 'Hearthwick', tidewell: 'Tidewell', cullet: 'Cullet', candlemere: 'Candlemere', lastlight: 'Lastlight', brindle: 'Brindle' };

export const BOUNTIES: Bounty[] = [
  {
    id: 'saltjaw',
    name: 'Saltjaw',
    troop: 'bounty_saltjaw',
    where: 'the beach south of Port Wyn',
    blurb: 'A crab as big as a cart. Sank two fishing boats and ate half a pier. Shell like a castle wall. The only crack in it is from the night of the thunderstorm.',
    gold: 1000,
    item: 'tidering',
    board: 'cinder',
  },
  {
    id: 'gravewing',
    name: 'Gravewing',
    troop: 'bounty_gravewing',
    where: 'the depths of Mosslight Cave, near Brindle',
    blurb: 'A great bat that roosts where the Ember Shard once lay. Its shriek puts grown miners to sleep, and calls its whole brood down on whoever is left.',
    gold: 800,
    item: 'featherboots',
    board: 'cinder',
  },
  {
    id: 'smolder',
    name: 'Old Smolder',
    troop: 'bounty_smolder',
    where: 'the west chamber of Emberdeep Caldera',
    blurb: 'A slime the size of a house, fat on lava. It has swallowed three miners\' carts, and one miner. He got out. He is not happy. Cut it and it closes up again. The winter the well froze was the only time it shrank.',
    gold: 1200,
    item: 'emberheart',
    board: 'cinder',
  },
  {
    id: 'ironjaw',
    name: 'Ironjaw',
    troop: 'bounty_ironjaw',
    where: 'the Whispering Deep in Hollow Mine',
    blurb: 'A rockworm with a jaw of iron ore. It chewed through the mine\'s south gallery and three pit ponies. Its plates hum whenever there\'s a storm coming.',
    gold: 1800,
    item: 'ironheart',
    board: 'greyfen',
  },
  {
    id: 'bogking',
    name: 'The Bog King',
    troop: 'bounty_bogking',
    where: 'the black bogs south of Greyfen',
    blurb: 'A toad as wide as a cottage that sits in the south bog and eats whatever wades in. Peat-cutters won\'t go out any more.',
    gold: 2000,
    item: 'bogcharm',
    board: 'greyfen',
  },
  {
    id: 'nightmare',
    name: 'Nightmare',
    troop: 'bounty_nightmare',
    where: 'the dark woods east of the bogs',
    blurb: 'A black hound with eyes like coals that runs the moor road at night. Where it passes, the Dusk comes early.',
    gold: 2200,
    item: 'nightcloak',
    board: 'greyfen',
  },
  ...BOUNTIES5,
  ...BOUNTIES6,
  ...BOUNTIES7,
  ...BOUNTIES8,
  ...BOUNTIES9,
  ...BOUNTIES10,
];

/** The script of each board on a map, and the board it opens. */
const BOARD_SCRIPTS: Record<string, string> = {
  bountyBoard: 'cinder',
  greyfenBoard: 'greyfen',
  lanternBoard: 'lanternrest',
  hearthBoard: 'hearthwick',
  tideBoard: 'tidewell',
  culletBoard: 'cullet',
  candleBoard: 'candlemere',
  lastlightBoard: 'lastlight',
  vigilBoard: 'brindle',
};

/** Where the bounty boards stand on a map. */
export const boardsOf = (map: MapDef) => (map.objects ?? []).filter((o) => o.script in BOARD_SCRIPTS).map((o) => ({ x: o.x, y: o.y, board: BOARD_SCRIPTS[o.script] }));

export type BountyStatus = 'open' | 'hunting' | 'slain' | 'paid';

export function bountyStatus(st: GameState, id: string): BountyStatus {
  if (hasFlag(st, `bounty_paid:${id}`)) return 'paid';
  if (hasFlag(st, `bounty_slain:${id}`)) return 'slain';
  if (hasFlag(st, `bounty:${id}`)) return 'hunting';
  return 'open';
}

export const bountiesOn = (board: string) => BOUNTIES.filter((b) => b.board === board);

/** Is there something to do at this board: a notice not taken yet, or a reward to claim? */
export const boardCalls = (st: GameState, board: string) => bountiesOn(board).some((b) => ['open', 'slain'].includes(bountyStatus(st, b.id)));
