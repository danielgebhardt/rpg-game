/** Chapter 9 bounties, on Lastlight's board. Each has a trick of its own (see enemies9.ts). */
import type { Bounty } from './bounties';

export const BOUNTIES9: Bounty[] = [
  {
    id: 'gatebreaker',
    name: 'Old Gatebreaker',
    troop: 'bounty_gatebreaker',
    where: 'the slag field west of the Black Causeway',
    blurb: 'A siege beast nobody told the siege was over. It wears a crust of slag. Lots of small knocks crack it, and ice cracks it sooner.',
    gold: 5000,
    item: 'ramhorn',
    board: 'lastlight',
  },
  {
    id: 'sootmother',
    name: 'The Soot Mother',
    troop: 'bounty_sootmother',
    where: 'the lamp store on Duskhold\'s second floor',
    blurb: 'She swept the lamp floor until the dark got into her. Soot fills any wound we give her. Only holy light seems to keep one open.',
    gold: 5000,
    item: 'sootveil',
    board: 'lastlight',
  },
  {
    id: 'nightshift',
    name: 'Gaunt and Grim',
    troop: 'bounty_nightshift',
    where: 'the guardroom on Duskhold\'s fourth floor',
    blurb: 'Two sentries who were never relieved. Drop one and the other shouts him back onto his feet. When Gaunt points at you, get your guard up.',
    gold: 5000,
    item: 'watchmedal',
    board: 'lastlight',
  },
];
