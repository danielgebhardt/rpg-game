/** How the turn strip, the sun and the shade are taught: a line at a time in the first fights, each when it is there to see. Both looks. */
import { SKILLS } from './data/skills';
import { canUse, canWait, inShade, shadeAt, type Battle, type Unit } from './rules/battle';
import { has, set, type NoonState } from './rules/state';

interface Lesson { id: string; text: string | ((b: Battle) => string); /** is this turn a good one to say it? */ now: (b: Battle, u: Unit, st: NoonState) => boolean }
const STRIP = 'The strip at the top shows who acts next: blue edges are yours, red ones are theirs. Yellow turns are in the sun, purple ones in the shade.';
const PUSH = 'Some skills move turns. Pick one and the strip shows what it would change before you agree to it.';
const LESSONS: Lesson[] = [
  { id: 'strip', text: STRIP, now: () => true },
  { id: 'sun', text: 'This turn is in the sun: you hit a quarter harder, but you are easier to hurt until you act again.', now: (b) => !inShade(b) },
  { id: 'shade', text: 'This turn is in the shade: skills cost half the MP, and one blow in five misses you until you act again.', now: inShade },
  { id: 'wait', // it means nothing to anyone who hasn't heard what the sun and the shade do
    text: (b) => `The next turn is in the ${inShade(b) ? 'sun' : 'shade'}. Wait lets whoever is next go first, and you act there.`, now: (b, u, st) => has(st, 'taught:sun') && has(st, 'taught:shade') && canWait(b, u) && inShade(b) !== shadeAt(b, b.turn + 1) },
  { id: 'push', text: PUSH, now: (b, u) => u.skills.some((id) => SKILLS[id].push && canUse(b, u, SKILLS[id])) },
];
/** The Help page: how turns work and what else the game explains once, to read again. Never how to beat anyone. */
export const HELP_LESSONS: { title: string; text: string }[] = [
  { title: 'The strip', text: `${STRIP} ${PUSH}` },
  { title: 'Sun', text: 'Some turns are in the sun: you hit a quarter harder there, but you are easier to hurt until you act again. The same goes for foes.' },
  { title: 'Shade', text: 'Skills cost half the MP there, and one blow in five misses you until you act again. The same goes for foes.' },
  { title: 'Wait', text: 'Wait lets the next one in line go first, so you can step into the shade, or out of it.' },
  { title: 'Commands', text: 'Defend halves every hit until you act again. Auto attacks, spends little MP and heals whoever is badly hurt; it hands the turn back when a hero falls, or when things look bad. All out uses the hardest blows, whatever they cost. Repeat does what this hero did last time.' },
  { title: 'Numbers', text: 'ATK is for blows, MAG for spells and healing. DEF softens blows, MDEF softens spells. SPD brings the next turn round sooner.' },
  { title: 'Foes on the map', text: 'Come up on a foe that hasn\'t seen you, and your side moves first. Foes far below your level fall without a battle, and still give what they have.' },
  { title: 'Boards and travel', text: 'Boards ask for help and pay for it: a mark shows over one that has something new, or a reward for you. Map & travel in the menu takes you back to any town you have been to, from a town or out in the open.' },
  { title: 'Setting foes back', text: 'A boss gives less ground each time it is set back, until it has had a turn.' },
  { title: 'Callings', text: 'A hero has a main calling, for stats and skills, and a second one, for its skills. Won battles earn calling points (CP): all of them for the main calling, half for the second. What is learned stays learned. Change them at a campfire.' },
  { title: 'Charms', text: 'Each one is a rule of its own, and each hero carries one. Sea glass makes a charm stronger, at a campfire.' },
  { title: 'Campfires', text: 'Rest, save, change callings, and talk. A mark over the fire says that somebody would like a word. A talk can teach two heroes a duet.' },
];
/** The status icons in battle. `met`: only after this flag. */
export const HELP_ICONS: { icon: string; name: string; text: string; met?: string }[] = [
  { icon: 'charge', name: 'Winding up', text: 'A great blow is coming on its next turn.' },
  { icon: 'shell', name: 'Defending', text: 'Takes half the damage until its next turn.' },
  { icon: 'poison', name: 'Poison', text: 'Loses some HP at each of its turns. It ends with the battle.' },
  { icon: 'sleep', name: 'Asleep', text: 'Loses turns until it wakes, or is hit.' },
  { icon: 'atkUp', name: 'Attack up', text: 'Hits harder.' },
  { icon: 'defUp', name: 'Warded', text: 'Takes a quarter less damage.' },
  { icon: 'slow', name: 'Slow', text: 'Its turns come round later.' },
  { icon: 'bound', name: 'Tied', text: 'Tied to another hero.', met: 'beat_kite' },
  { icon: 'marked', name: 'Marked', text: 'A great blow is meant for this one.', met: 'beat_thunder' },
];
/** The most said in one battle. */
const AT_ONCE = 2;

/** What to say at the start of this hero's turn, if anything: each line comes once in a game. `said`: how many this battle has had. */
export function lesson(st: NoonState, b: Battle, u: Unit, said: number): string | undefined {
  if (said >= AT_ONCE) return undefined;
  const l = LESSONS.find((x) => !has(st, `taught:${x.id}`) && x.now(b, u, st));
  if (l) set(st, `taught:${l.id}`);
  return typeof l?.text === 'function' ? l.text(b) : l?.text;
}
