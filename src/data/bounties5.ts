/** Chapter 5 bounties, posted on the Lanternrest board (rewards are first-pass). */
import type { Bounty } from './bounties';

export const BOUNTIES5: Bounty[] = [
  {
    id: 'thornmaw',
    name: 'Thornmaw',
    troop: 'bounty_thornmaw',
    where: 'the south-west thickets of Thornveil Wood',
    blurb: 'Since the sun went out, the briars walk. The biggest one ate the old woodcutters\' road. It goes a long way round the charcoal burners.',
    gold: 1800,
    item: 'glowstone',
    board: 'lanternrest',
  },
  {
    id: 'hollowfang',
    name: 'Old Hollowfang',
    troop: 'bounty_hollowfang',
    where: 'the north-east of Thornveil Wood',
    blurb: 'A white wolf that leads the shade packs. Its howl stops your heart for a beat. Then another. It looks its prey in the eye before it jumps.',
    gold: 1600,
    item: 'fangtooth',
    board: 'lanternrest',
  },
  {
    id: 'bellshade',
    name: 'Bellshade',
    troop: 'bounty_bellshade',
    where: 'the barracks of the Siegeworks',
    blurb: 'A ghost Sable\'s soldiers chained up to ring their alarm bell. It rings on its own now. It hides under the bell until the swing comes round. It only stops when somebody nearby is praying.',
    gold: 2000,
    item: 'bellcharm',
    board: 'lanternrest',
  },
];
