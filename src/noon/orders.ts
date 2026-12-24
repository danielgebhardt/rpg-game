/** Giving orders in a battle, the same in both looks: why something can't be done, whom to aim at, what shows over a head. Pure. */
import { wounds } from '../game/battle';
import { CONTROLS, ROUND_KEYS } from '../game/keys';
import { ITEMS } from './data/items';
import { SKILLS, type Skill, type StatusId } from './data/skills';
import { canAct, canRun, canUse, canWait, duetsLeft, partner, skillCost, type Action, type Battle, type Side, type Unit } from './rules/battle';

/** The first game's keys, and one for the duet. */
export const TURN_KEYS = { ...ROUND_KEYS, duet: 'f' } as const;
export type TurnKey = keyof typeof TURN_KEYS;
export const turnKey = (key: string) => (Object.keys(TURN_KEYS) as TurnKey[]).find((k) => TURN_KEYS[k] === key.toLowerCase());
export const controls: typeof CONTROLS = CONTROLS.map((c) => ({ ...c, lines: c.lines.map(([a, b]): [string, string] => (a === 'Q, E, R' ? ['Q, E, R, F', 'in battle: Auto, All out, Repeat, Duet'] : [a, b])) }));

export type Command = 'attack' | 'skill' | 'item' | 'defend' | 'wait' | 'run';
export const COMMANDS: Command[] = ['attack', 'skill', 'item', 'defend', 'wait', 'run'];
export const bagNow = (b: Battle) => Object.keys(b.inv).filter((id) => ITEMS[id].kind === 'use' && b.inv[id] > 0);

/** Why a command can't be given now, or ''. */
export function commandBlock(b: Battle, u: Unit, c: Command): string {
  if (c === 'skill' && !u.skills.length) return `${u.name} has no skills yet.`;
  if (c === 'item' && !bagNow(b).length) return 'There is nothing in the bag to use.';
  if (c === 'wait' && !canWait(b, u)) return u.waited ? `${u.name} has waited once already.` : 'There is nobody to wait for.';
  if (c === 'run' && !canRun(b)) return 'There is no running from this one.';
  return '';
}

/** Why a skill can't be used this turn, or ''. */
export function battleBlock(b: Battle, u: Unit, s: Skill): string {
  if (canUse(b, u, s)) return '';
  if (b.away.includes(s.id)) return 'It has been put away in a drawer.';
  const mate = partner(b, u, s);
  if (s.pair) {
    if (!mate) return 'Its other half isn\'t here.';
    if (!duetsLeft(b, s.id)) return 'Done already in this battle.';
    if (!canAct(mate)) return `${mate.name} can't join in now.`;
    if (mate.mp < skillCost(b, s)) return `${mate.name} hasn't enough MP.`;
  }
  if (u.mp < skillCost(b, s, u)) return 'Not enough MP.';
  if (s.target === 'deadAlly') return 'Nobody has fallen.';
  return mate ? `${mate.name}'s turn is too far off.` : 'Not right now.';
}

/** Who can be aimed at, and where to start: the last foe aimed at, or whoever of the party is worst hurt. */
export function aims(b: Battle, side: Side, down: boolean, last = -1): { list: number[]; start: number } {
  const units = side === 'foe' ? b.foes : b.heroes;
  const list = units.filter((x) => x.hp > 0 !== down).map((x) => x.idx);
  if (side === 'foe') return { list, start: Math.max(0, list.indexOf(last)) };
  const share = (i: number) => units[i].hp / units[i].mhp;
  return { list, start: list.reduce((best, i, k) => (share(i) < share(list[best]) ? k : best), 0) };
}

/** What a move that needs a target would be. */
export const aimedSkill = (id: string): { side: Side; down: boolean } | undefined => {
  const t = SKILLS[id].target;
  return t === 'enemy' ? { side: 'foe', down: false } : t === 'ally' || t === 'deadAlly' ? { side: 'hero', down: t === 'deadAlly' } : undefined;
};
/** The foe a move was aimed at, to start there next time. */
export const foeOf = (a: Action): number | undefined => (a.kind === 'attack' || (a.kind === 'skill' && SKILLS[a.skill].target === 'enemy') ? a.target : undefined);

/** What the player has been shown of someone so far. */
export interface Shown {
  hp: number;
  mp: number;
  shield: number;
  status: Partial<Record<StatusId, unknown>>;
  charging: boolean;
  guard: boolean;
  /** hurt that it has put off */
  owed: number;
  asleep: boolean;
}
export const shownOf = (u: Unit): Shown => ({ hp: u.hp, mp: u.mp, shield: u.shield, status: { ...u.status }, charging: !!u.charging, guard: u.guard, owed: u.owed ?? 0, asleep: !!u.foe?.dozes && !u.awake });
const MOST_ICONS = 4;
/** The icons over a head, the most pressing first. More than four can't be told apart on a phone. */
export const iconsOf = (s: Shown): string[] =>
  s.hp <= 0 ? [] : [...(s.charging ? ['charge'] : []), ...(s.asleep ? ['sleep'] : []), ...(['bound', 'marked', 'sleep', 'poison', 'slow'] as const).filter((k) => s.status[k]), ...(s.guard ? ['shell'] : []), ...(['atkUp', 'defUp'] as const).filter((k) => s.status[k])].slice(0, MOST_ICONS);
/** How hurt a foe looks: its only sign of health. */
export const hurtLook = (s: Shown, u: Unit) => wounds(s.hp, u.mhp);
