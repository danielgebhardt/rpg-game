/**
 * Bounties: named monsters posted on town boards. Taking one makes the monster appear where the
 * board says; beating it and coming back to the board pays the reward. State lives in flags:
 * `bounty:<id>` (taken), `bounty_slain:<id>`, `bounty_paid:<id>`.
 */
import { hasFlag, type GameState } from '../game/state';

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

export const BOUNTIES: Bounty[] = [
  {
    id: 'saltjaw',
    name: 'Saltjaw',
    troop: 'bounty_saltjaw',
    where: 'the beach south of Port Wyn',
    blurb: 'A crab as big as a cart. Sank two fishing boats and ate half a pier. Shell like a castle wall: lightning cracks it.',
    gold: 1000,
    item: 'tidering',
    board: 'cinder',
  },
  {
    id: 'gravewing',
    name: 'Gravewing',
    troop: 'bounty_gravewing',
    where: 'the depths of Mosslight Cave, near Brindle',
    blurb: 'A great bat that roosts where the Ember Shard once lay. Its shriek puts grown miners to sleep.',
    gold: 800,
    item: 'featherboots',
    board: 'cinder',
  },
  {
    id: 'smolder',
    name: 'Old Smolder',
    troop: 'bounty_smolder',
    where: 'the west chamber of Emberdeep Caldera',
    blurb: 'A slime the size of a house, fat on lava. It has swallowed three miners\' carts, and one miner. He got out. He is not happy.',
    gold: 1200,
    item: 'emberheart',
    board: 'cinder',
  },
];

export type BountyStatus = 'open' | 'hunting' | 'slain' | 'paid';

export function bountyStatus(st: GameState, id: string): BountyStatus {
  if (hasFlag(st, `bounty_paid:${id}`)) return 'paid';
  if (hasFlag(st, `bounty_slain:${id}`)) return 'slain';
  if (hasFlag(st, `bounty:${id}`)) return 'hunting';
  return 'open';
}

export const bountiesOn = (board: string) => BOUNTIES.filter((b) => b.board === board);
