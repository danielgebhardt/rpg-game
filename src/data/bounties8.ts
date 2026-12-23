/** Chapter 8 bounties, on the Candlemere board. Each has a trick of its own (see enemies8.ts). */
import type { Bounty } from './bounties';

export const BOUNTIES8: Bounty[] = [
  {
    id: 'gallowscrow',
    name: 'The Gallows Crow',
    troop: 'bounty_gallowscrow',
    where: 'the Vesper Vale, east of the Keepers\' road',
    blurb: 'A crow that wears its own noose. It climbs, and then it comes down on somebody\'s neck. It has never climbed in a thunderstorm.',
    gold: 3400,
    item: 'ropecharm',
    board: 'candlemere',
  },
  {
    id: 'weepingsuit',
    name: 'The Weeping Suit',
    troop: 'bounty_weepingsuit',
    where: 'the south-east corner of the hedge garden',
    blurb: 'Empty armour that walks the hedges, crying. Its dents fill in as fast as we make them. The one dent that stayed was from the night the oak was struck.',
    gold: 3400,
    item: 'weepinghelm',
    board: 'candlemere',
  },
  {
    id: 'lanternthief',
    name: 'The Lantern Thief',
    troop: 'bounty_lanternthief',
    where: 'the fallow field in the west of the Vesper Vale',
    blurb: 'A moth the size of a cart that steals our lanterns. While they burn round it you can hardly touch it.',
    gold: 3400,
    item: 'mothlamp',
    board: 'candlemere',
  },
];
