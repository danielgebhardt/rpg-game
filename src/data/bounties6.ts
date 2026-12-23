/** Chapter 6 bounties: one on each half's board, Hearthwick in the north and Tidewell in the south (rewards are first-pass). */
import type { Bounty } from './bounties';

export const BOUNTIES6: Bounty[] = [
  {
    id: 'frostjaw',
    name: 'Frostjaw',
    troop: 'bounty_frostjaw',
    where: 'the snowfields south-east of the Frostmarch road',
    blurb: 'A white wolf the size of a pony has been taking our goats. And our fences. And one sled. It has never yet come near the bonfire.',
    gold: 2200,
    item: 'frostfang',
    board: 'hearthwick',
  },
  {
    id: 'reefking',
    name: 'The Reef King',
    troop: 'bounty_reefking',
    where: 'the eastern shallows of the Saltmere',
    blurb: 'A crab with a shell like a crown has claimed the oyster beds. Our knives just bounce off. It goes down deep when there\'s thunder about.',
    gold: 2200,
    item: 'reefcrown',
    board: 'tidewell',
  },
];
