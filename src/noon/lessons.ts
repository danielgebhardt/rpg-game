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
/** The lessons as the Help page has them, at any time. */
export const HELP = [
  LESSONS[0].text,
  'Some turns are in the sun: you hit a quarter harder there, but you are easier to hurt until you act again.',
  'Turns in the shade cost half the MP, and one blow in five misses you until you act again.',
  'Wait lets the next one in line go first, so you can step into the shade, or out of it.',
  LESSONS[4].text,
  'A boss gives less ground each time it is set back, until it has had a turn.',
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
