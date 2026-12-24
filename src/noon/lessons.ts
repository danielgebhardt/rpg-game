/** How the turn strip, the sun and the shade are taught: a line at a time in the first fights, each when it is there to see. Both looks. */
import { SKILLS } from './data/skills';
import { canUse, canWait, inShade, shadeAt, type Battle, type Unit } from './rules/battle';
import { has, set, type NoonState } from './rules/state';

interface Lesson { id: string; text: string; /** is this turn a good one to say it? */ now: (b: Battle, u: Unit) => boolean }
const LESSONS: Lesson[] = [
  { id: 'strip', text: 'The strip at the top shows who acts next, heroes and foes together. Blue is yours, red is theirs.', now: () => true },
  { id: 'sun', text: 'This turn is in the sun: you hit a quarter harder, but you are easier to hurt until you act again.', now: (b) => !inShade(b) },
  { id: 'shade', text: 'This turn is in the shade: skills cost half the MP, and one blow in five misses you until you act again.', now: inShade },
  { id: 'wait', text: 'The next turn stands in another light. Wait lets whoever is next go first, so that you can choose where you act.', now: (b, u) => canWait(b, u) && inShade(b) !== shadeAt(b, b.turn + 1) },
  { id: 'push', text: 'Some skills move turns. Pick one and the strip shows what it would change before you agree to it.', now: (b, u) => u.skills.some((id) => SKILLS[id].push && canUse(b, u, SKILLS[id])) },
];
/** The Help page: how turns work and what else the game explains once, to read again. Never how to beat anyone. */
export const HELP_LESSONS: { title: string; text: string }[] = [
  { title: 'The strip', text: `${LESSONS[0].text} ${LESSONS[4].text}` },
  { title: 'Sun', text: 'Some turns are in the sun: you hit a quarter harder there, but you are easier to hurt until you act again.' },
  { title: 'Shade', text: 'Turns in the shade cost half the MP, and one blow in five misses you until you act again.' },
  { title: 'Wait', text: 'Wait lets the next one in line go first, so you can step into the shade, or out of it.' },
  { title: 'Setting foes back', text: 'A boss gives less ground each time it is set back, until it has had a turn.' },
  { title: 'Callings', text: 'A hero has a main calling, for stats and skills, and a second one, for its skills. Won battles earn calling points (CP): all of them for the main calling, half for the second. What is learned stays learned. Change them at a campfire.' },
  { title: 'Charms', text: 'Each one is a rule of its own, and each hero carries one. Sea glass makes a charm stronger, at a campfire.' },
  { title: 'Campfires', text: 'Rest, save, change callings, and talk. A mark over the fire says that somebody would like a word. A talk can teach two heroes a duet.' },
];
/** The status icons in battle . `met`: only after this flag. */
export const HELP_ICONS: { icon: string; name: string; text: string; met?: string }[] = [
  { icon: 'poison', name: 'Poison', text: 'Loses some HP at each of its turns. It ends with the battle.' },
  { icon: 'sleep', name: 'Asleep', text: 'Loses turns until it wakes, or is hit.' },
  { icon: 'atkUp', name: 'Attack up', text: 'Hits harder.' },
  { icon: 'defUp', name: 'Guarded', text: 'Takes a quarter less damage.' },
  { icon: 'slow', name: 'Slow', text: 'Its turns come round later.' },
  { icon: 'bound', name: 'Tied', text: 'Tied to another hero.', met: 'beat_kite' },
  { icon: 'marked', name: 'Marked', text: 'A great blow is meant for this one.', met: 'beat_thunder' },
];
/** The most said in one battle. */
const AT_ONCE = 2;

/** What to say at the start of this hero's turn, if anything: each line comes once in a game. `said`: how many this battle has had. */
export function lesson(st: NoonState, b: Battle, u: Unit, said: number): string | undefined {
  if (said >= AT_ONCE) return undefined;
  const l = LESSONS.find((x) => !has(st, `taught:${x.id}`) && x.now(b, u));
  if (l) set(st, `taught:${l.id}`);
  return l?.text;
}
