/** Using things from the field menu: who would gain, why not, and doing it. Shared by both looks. Pure. */
import { CLASSES, type Stats } from '../data/classes';
import type { Item } from '../data/items';
import type { Skill } from '../data/skills';
import { healAmount } from './quickheal';
import { addItem, heroStats, type GameState, type Hero } from './state';

/** What something does to one hero. */
interface Care {
  hp?: boolean;
  mp?: boolean;
  cure?: boolean;
  revive?: boolean;
}

/** Why it would do nothing for this hero, or '' if it helps. */
function noNeed(c: Care, h: Hero): string {
  if (c.revive) return h.hp > 0 ? 'Not fallen' : '';
  if (h.hp <= 0) return 'Fallen';
  const s = heroStats(h);
  if ((c.hp && h.hp < s.hp) || (c.mp && h.mp < s.mp) || (c.cure && h.poison)) return '';
  return c.hp && c.mp ? 'HP and MP are full' : c.hp ? 'HP is full' : c.mp ? 'MP is full' : c.cure ? 'Not poisoned' : '';
}

const itemCare = (it: Item): Care => ({ hp: !!it.effect?.hp, mp: !!it.effect?.mp, cure: !!it.effect?.cure, revive: !!it.effect?.revive });
const skillCare = (s: Skill): Care => ({ hp: s.kind === 'heal', cure: s.status === 'cure', revive: s.status === 'revive' });

export const itemNoNeed = (it: Item, h: Hero) => noNeed(itemCare(it), h);
export const skillNoNeed = (s: Skill, h: Hero) => noNeed(skillCare(s), h);

/** Why an item can't be used from the bag right now, or ''. */
export function itemBlock(st: GameState, it: Item): string {
  if (it.kind === 'key') return 'A key item.';
  if (it.kind !== 'use') return 'Put it on from Equip.';
  if (it.battleOnly) return 'Only in battle.';
  return st.party.some((h) => !itemNoNeed(it, h)) ? '' : 'Nobody needs it right now.';
}

/** Why a healing spell would be wasted on everyone, or ''. */
export const skillWasted = (st: GameState, s: Skill) => (st.party.some((h) => !skillNoNeed(s, h)) ? '' : 'Nobody needs it right now.');

const now = (h: Hero) => {
  const s = heroStats(h);
  return `${CLASSES[h.id].hero}: HP ${h.hp}/${s.hp}, MP ${h.mp}/${s.mp}`;
};

/** What a seed would do to a hero, to look at before it is gone: "HP 320>335, for good". */
export function seedText(it: Item, h: Hero): string {
  const s = heroStats(h);
  return `${Object.entries(it.effect?.grow ?? {}).map(([k, n]) => `${k.toUpperCase()} ${s[k as keyof Stats]}>${s[k as keyof Stats] + n}`).join(', ')}, for good`;
}

/** Uses one on a hero; returns what to tell the player, or '' if it would be wasted (then nothing is used). */
export function useItem(st: GameState, it: Item, h: Hero): string {
  if (!(st.inv[it.id] > 0) || itemNoNeed(it, h)) return '';
  const fx = it.effect ?? {};
  const s = heroStats(h);
  if (fx.revive) h.hp = Math.max(1, Math.round(s.hp * fx.revive));
  if (fx.hp) h.hp = Math.min(s.hp, h.hp + fx.hp);
  if (fx.mp) h.mp = Math.min(s.mp, h.mp + fx.mp);
  if (fx.cure) h.poison = false;
  if (fx.grow) {
    h.grown ??= {};
    for (const [k, n] of Object.entries(fx.grow) as [keyof Stats, number][]) h.grown[k] = (h.grown[k] ?? 0) + n;
    if (fx.grow.hp) h.hp += fx.grow.hp;
  }
  addItem(st, it.id, -1);
  if (fx.grow) return `${CLASSES[h.id].hero}: ${Object.entries(fx.grow).map(([k, n]) => `${k.toUpperCase()} +${n}`).join(', ')} for good`;
  return now(h);
}

/** Casts a healing spell from the menu; returns what to tell the player. The targets are chosen already. */
export function castInField(s: Skill, caster: Hero, targets: Hero[]): string {
  caster.mp -= s.mp;
  for (const h of targets) {
    const m = heroStats(h);
    if (s.kind === 'heal') h.hp = Math.min(m.hp, h.hp + healAmount(s, caster));
    if (s.status === 'cure') h.poison = false;
    if (s.status === 'revive') h.hp = Math.max(1, Math.round(m.hp * 0.4));
  }
  return targets.map((h) => `${CLASSES[h.id].hero}: HP ${h.hp}/${heroStats(h).hp}`).join('\n');
}
