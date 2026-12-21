/** Chapter 7 bounties, all three on Cullet's board. Each is fought its own way: one flees, one has a shell, one can be startled. */
import type { Bounty } from './bounties';

export const BOUNTIES7: Bounty[] = [
  {
    id: 'magpie',
    name: 'The Glass Magpie',
    troop: 'bounty_magpie',
    where: 'the rim of Starfall Crater, in the east of the Kiln Isle',
    blurb: 'Four windows, a church bell and my good teeth. If it gets bored it flies away, so hit it fast. Lightning, for preference.',
    gold: 3000,
    item: 'magpiefeather',
    board: 'cullet',
  },
  {
    id: 'gaffersfolly',
    name: 'Gaffer\'s Folly',
    troop: 'bounty_gaffersfolly',
    where: 'the first hall of the Mirror Caverns, in the north-east of the Kiln Isle',
    blurb: 'Great-grandfather blew a jar so big it woke up. Tap it often enough and it will crack. Then run at it.',
    gold: 3000,
    item: 'follystopper',
    board: 'cullet',
  },
  {
    id: 'oldbellows',
    name: 'Old Bellows',
    troop: 'bounty_oldbellows',
    where: 'the glass wood in the middle of the Kiln Isle',
    blurb: 'A boar that ate a kiln and liked it. When it swells up, make a loud noise. A thunderclap does nicely.',
    gold: 3400,
    item: 'bellowstusk',
    board: 'cullet',
  },
];
