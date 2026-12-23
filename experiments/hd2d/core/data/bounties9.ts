/** Chapter 9 bounties, on Lastlight's board. Each has a trick of its own (see enemies9.ts). */
import type { Bounty } from './bounties';

export const BOUNTIES9: Bounty[] = [
  {
    id: 'gatebreaker',
    name: 'Old Gatebreaker',
    troop: 'bounty_gatebreaker',
    where: 'the slag field west of the Black Causeway',
    blurb: 'A siege beast nobody told the siege was over. It wears a crust of slag, and when the crust breaks it grows another.',
    gold: 5000,
    item: 'ramhorn',
    board: 'lastlight',
  },
  {
    id: 'sootmother',
    name: 'The Soot Mother',
    troop: 'bounty_sootmother',
    where: 'the lamp store on Duskhold\'s second floor',
    blurb: 'She swept the lamp floor until the dark got into her. Soot fills any wound we give her, and nobody has found out what stops it.',
    gold: 5000,
    item: 'sootveil',
    board: 'lastlight',
  },
  {
    id: 'nightshift',
    name: 'Gaunt and Grim',
    troop: 'bounty_nightshift',
    where: 'the guardroom on Duskhold\'s fourth floor',
    blurb: 'Two sentries who were never relieved. Drop one and the other shouts him back onto his feet. And Gaunt likes to point.',
    gold: 5000,
    item: 'watchmedal',
    board: 'lastlight',
  },
];
