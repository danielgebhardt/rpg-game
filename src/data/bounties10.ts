/** Chapter 10 bounties, on the vigil board in Brindle. Each has a trick of its own (see enemies10.ts). */
import type { Bounty } from './bounties';

export const BOUNTIES10: Bounty[] = [
  {
    id: 'gulpjaw',
    name: 'Gulpjaw',
    troop: 'bounty_gulpjaw',
    where: 'the flooded landing on the Well Stair, under Brindle',
    blurb: 'It ate the bucket, the rope, and very nearly Tam. You can hear the bucket when it moves.',
    gold: 9000,
    item: 'gulptooth',
    board: 'brindle',
  },
  {
    id: 'tallyman',
    name: 'The Tallyman',
    troop: 'bounty_tallyman',
    where: 'the west side of the Ribs',
    blurb: 'It writes your name down, and three breaths later you fall. When a sum goes against it, it shuts itself up in its ledger and adds you up again.',
    gold: 9000,
    item: 'abacusbead',
    board: 'brindle',
  },
  {
    id: 'unlitrider',
    name: 'The Unlit Rider',
    troop: 'bounty_unlitrider',
    where: 'the Heart Road, east side',
    blurb: 'A rider with no lamp and no face. Three people have run it through, and all three watched the hole close up.',
    gold: 9000,
    item: 'unlitspur',
    board: 'brindle',
  },
];
