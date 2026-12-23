/** Chapter 7 bounties, all three on Cullet's board. Each is fought its own way: one flees, one has a shell, one can be startled. */
import type { Bounty } from './bounties';

export const BOUNTIES7: Bounty[] = [
  {
    id: 'magpie',
    name: 'The Glass Magpie',
    troop: 'bounty_magpie',
    where: 'the rim of Starfall Crater, in the east of the Kiln Isle',
    blurb: 'Four windows, a church bell and my good teeth. On a clear day you can see your own face in its feathers. If it gets bored it flies away. The only day it stayed at home was the day of the big storm.',
    gold: 3000,
    item: 'magpiefeather',
    board: 'cullet',
  },
  {
    id: 'gaffersfolly',
    name: 'Gaffer\'s Folly',
    troop: 'bounty_gaffersfolly',
    where: 'the first hall of the Mirror Caverns, in the north-east of the Kiln Isle',
    blurb: 'Great-grandfather blew a jar so big it woke up. Every knock leaves a little crack in it, and it doesn\'t like people counting them.',
    gold: 3000,
    item: 'follystopper',
    board: 'cullet',
  },
  {
    id: 'oldbellows',
    name: 'Old Bellows',
    troop: 'bounty_oldbellows',
    where: 'the glass wood in the middle of the Kiln Isle',
    blurb: 'A boar that ate a kiln and liked it. It swells up before it blows. Somebody\'s cat knocked over a tray once, and it forgot what it was doing.',
    gold: 3400,
    item: 'bellowstusk',
    board: 'cullet',
  },
];
