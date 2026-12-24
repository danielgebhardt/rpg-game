/** Using things from the menu: who would gain, why not, and doing it, so that nothing is wasted. The same in both looks. Pure. */
import type { Item } from './data/items';
import { HEROES } from './data/heroes';
import type { Skill } from './data/skills';
import { addItem, heroStats, type Hero, type NoonState } from './rules/state';

/** What a healing skill gives back outside a battle. */
export const healBy = (s: Skill, h: Hero) => Math.round(heroStats(h).mag * s.power);

/** Any plain heal works outside a battle; duets need the strip. */
export const healsOutside = (s: Skill) => s.kind === 'heal' && !s.pair;

/** Whether something that restores these does anything for this hero. */
function gains(h: Hero, c: { hp?: unknown; mp?: unknown }) {
  const s = heroStats(h);
  return h.hp > 0 && !!((c.hp && h.hp < s.hp) || (c.mp && h.mp < s.mp));
}
/** Why a hero has no use for an item or a healing skill, or ''. */
const noNeed = (h: Hero, c: { hp?: unknown; mp?: unknown }) => (gains(h, c) ? '' : h.hp <= 0 ? 'Has fallen' : c.hp && c.mp ? 'HP and MP are full' : c.hp ? 'HP is full' : 'MP is full');
export const itemNoNeed = (it: Item, h: Hero) => noNeed(h, it);
export const skillNoNeed = (s: Skill, h: Hero) => noNeed(h, { hp: s.kind === 'heal' });
export const itemHelps = (it: Item, h: Hero) => gains(h, it);
export const skillHelps = (s: Skill, h: Hero) => gains(h, { hp: s.kind === 'heal' });

const NOBODY = 'Nobody needs it right now.';
/** Why an item can't be used from the bag right now, or ''. What poisons and fells ends with the battle, and so do its cures. */
export function itemBlock(st: NoonState, it: Item): string {
  if (it.kind === 'key') return 'A key item.';
  if (it.kind !== 'use') return 'Put it on from Gear.';
  if (!it.hp && !it.mp) return 'Only in battle.';
  return st.party.some((h) => itemHelps(it, h)) ? '' : NOBODY;
}
/** Why a hero can't use a skill from the menu right now, or ''. */
export function skillBlock(st: NoonState, h: Hero, s: Skill): string {
  if (!healsOutside(s)) return s.pair ? 'Only in battle, side by side.' : 'Only in battle.';
  if (h.hp <= 0) return `${HEROES[h.id].name} has fallen.`;
  if (h.mp < s.mp) return 'Not enough MP.';
  return (s.target === 'self' ? skillHelps(s, h) : st.party.some((x) => skillHelps(s, x))) ? '' : NOBODY;
}

export function useItem(st: NoonState, it: Item, h: Hero) {
  const s = heroStats(h);
  if (it.hp) h.hp = Math.min(s.hp, h.hp + it.hp);
  if (it.mp) h.mp = Math.min(s.mp, h.mp + it.mp);
  addItem(st, it.id, -1);
}
/** `to`: the one it is meant for, where it isn't for everybody. Returns whoever it was cast on. */
export function castSkill(st: NoonState, h: Hero, s: Skill, to?: Hero): Hero[] {
  const on = to ? [to] : st.party.filter((x) => x.hp > 0);
  h.mp -= s.mp;
  for (const x of on) x.hp = Math.min(heroStats(x).hp, x.hp + healBy(s, h));
  return on;
}
