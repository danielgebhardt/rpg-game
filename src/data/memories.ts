/**
 * The bosses as the Dawnshard remembers them: after the end they can be fought again from the lamp by Kael's door (src/game/rematch.ts), as strong as
 * the end of the game. `hp` and `power` were set by simulated fights at level 46 with the last chapter's gear: about 10 rounds, with the party down
 * to about half its HP at the worst moment (`tests/rematch.test.ts` checks it). A new boss needs a row.
 */
import type { Memory } from '../game/battle';
import { hasFlag, type GameState } from '../game/state';

export interface Remembered {
  /** its troop, without the `boss_` */
  id: string;
  name: string;
  /** set once it was beaten the first time */
  beat: string;
  /** where it was fought: the backdrop */
  map: string;
  hp: number;
  power: number;
}

const m = (id: string, name: string, map: string, hp: number, power: number, beat = `beat_${id}`): Remembered => ({ id, name, map, hp, power, beat });

/** By chapter, 1 to 10. */
export const MEMORIES: Remembered[][] = [
  [m('mossback', 'Old Mossback', 'cave2', 70, 32)],
  [m('tidemaw', 'Tidemaw', 'grotto2', 12, 13.2), m('stormwing', 'Stormwing', 'tower3', 10.8, 11.5)],
  [m('warden', 'Barrow Warden', 'barrow3', 7, 8.6), m('pyreclaw', 'Pyreclaw', 'caldera3', 5.3, 7.6)],
  [m('rockworm', 'Rockworm', 'mine2', 4.25, 5.4), m('grimmald', 'Ser Grimmald', 'mine4', 4.3, 7.4), m('merrow', 'Captain Merrow', 'cove3', 2.6, 8.5), m('gloamheart', 'Gloamheart', 'deep2', 3.5, 5.4)],
  [m('sentinel', 'Glass Sentinel', 'siege5', 2.8, 3.55), m('sable', 'Sable', 'siege4', 3.2, 4.2), m('hollowqueen', 'The Hollow Queen', 'moon2', 3.5, 3.8), m('drownedkeeper', 'The Drowned Keeper', 'lighthouse2', 3.8, 5.3)],
  [m('rimehorn', 'Rimehorn', 'rime3', 9, 3.15), m('murkmother', 'Murkmother', 'archive3', 6.5, 4), m('hoarwraith', 'The Hoarwraith', 'frost_chapel', 10.6, 2.8), m('gristle', 'Captain Gristle', 'gullwreck', 6.4, 5.1)],
  [m('slagfather', 'The Slagfather', 'slag3', 2.3, 3.1), m('twins', 'Flint and Tinder', 'forge2', 2.65, 2.3), m('glasswyrm', 'The Glasswyrm', 'forge4', 1.75, 1.95), m('nettle', 'Quartermaster Nettle', 'isle_hold', 2.6, 2.85), m('palechoir', 'The Pale Choir', 'isle_quiet', 3, 2.15), m('fallenspark', 'The Fallen Spark', 'isle_crater', 2.7, 2.7), m('mirrorqueen', 'The Mirror Queen', 'mirror3', 2.2, 2.7)],
  [m('wray', 'Madam Wray', 'manor_hall', 1.4, 1.7), m('duet', 'The Painted Pair', 'manor_gallery', 2.2, 1.85), m('codex', 'The Inkbound Codex', 'manor_library', 1.5, 1.6), m('shadow', 'Morvane\'s Shadow', 'sanctum3', 1.7, 1.3), m('briarheart', 'Briarheart', 'glasshouse', 1.65, 1.95), m('firstkeeper', 'The First Keeper', 'keepers3', 1.55, 1.8)],
  [m('chainwarden', 'The Chainwarden', 'dk1b', 1, 1.08), m('lampeater', 'The Lampeater', 'dk2b', 1.45, 1.02), m('silver', 'The Silver Four', 'dk3b', 1.3, 1.3), m('stoppedhour', 'The Stopped Hour', 'dk4b', 1.1, 1.08), m('keepermorvane', 'Lord Morvane', 'dk6', 1.2, 1.06, 'beat_morvane'), m('riderblack', 'The Rider in Black', 'ride2', 1.2, 1.25, 'beat_rider'), m('answerer', 'The Answerer', 'well2', 1, 1.3)],
  [m('thousandeyed', 'The Thousand-Eyed', 'hollow2', 1, 1), m('kinddream', 'The Kind Dream', 'hollow3', 1, 1), m('goodneighbour', 'The Good Neighbour', 'oldhall', 1, 1, 'beat_neighbour'), m('firstfour', 'The First Four', 'first_hall', 1, 1.2), m('wyrmunbound', 'The Umbral Wyrm', 'hollow5', 1, 1, 'beat_wyrm')],
];

/** The level the table was made for, and how much stronger or weaker a memory is for each level the party is off it. */
const AT = 46;
const STEP = 0.035;

/** How strong this one comes back, for the party as it is. */
export function memoryOf(st: GameState, r: Remembered): Memory {
  const lv = st.party.reduce((a, h) => a + h.level, 0) / st.party.length;
  const k = Math.min(1.16, Math.max(0.7, 1 + (lv - AT) * STEP));
  return { hp: r.hp * k, power: r.power * k, xp: 4000 };
}

/** Won again, at the lamp. */
export const wonAgain = (st: GameState, r: Remembered) => hasFlag(st, `mem:${r.id}`);
export const chapterWon = (st: GameState, n: number) => MEMORIES[n].every((r) => wonAgain(st, r));
