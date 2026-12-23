/**
 * What a piece of gear would change for a hero, in the order that matters to them: Lyra's MAG comes before her ATK. Used
 * by the shops and the gear lists of both looks, so they always agree. Pure.
 */
import { CLASSES, type Stats } from '../data/classes';
import { ITEMS, type Item } from '../data/items';
import { canEquip, heroStats, statsWith, type GameState, type Hero } from './state';

export type Slot = 'weapon' | 'armor' | 'accessory';
export type StatKey = keyof Stats;

export const isGear = (it?: Item): it is Item & { kind: Slot } => it?.kind === 'weapon' || it?.kind === 'armor' || it?.kind === 'accessory';

/** How much one point of each stat is worth to a hero. Only for sorting and for "better or worse", never shown. */
const COMMON = { def: 1, spd: 0.6, hp: 0.14, mp: 0.15 };
const WORTH: Record<string, Stats> = {
  kael: { ...COMMON, atk: 1.2, mag: 0.1 },
  lyra: { ...COMMON, atk: 0.05, mag: 1.2, mp: 0.25 },
  tobin: { ...COMMON, atk: 0.4, mag: 1, mp: 0.25 },
  vex: { ...COMMON, atk: 1.2, mag: 0.1 },
};
const worthOf = (heroId: string) => WORTH[heroId] ?? { ...COMMON, atk: 1, mag: 1 };

export interface Change {
  stat: StatKey;
  from: number;
  to: number;
}

const KEYS: StatKey[] = ['atk', 'def', 'mag', 'spd', 'hp', 'mp'];

/** Every stat that changes if the hero wore `id` in this slot (undefined: nothing), what matters most to them first. */
export function changes(h: Hero, slot: Slot, id: string | undefined): Change[] {
  const a = heroStats(h);
  const b = statsWith(h, slot, id);
  const w = worthOf(h.id);
  return KEYS.filter((k) => a[k] !== b[k])
    .map((stat) => ({ stat, from: a[stat], to: b[stat] }))
    .sort((x, y) => Math.abs(y.to - y.from) * w[y.stat] - Math.abs(x.to - x.from) * w[x.stat]);
}

/** What a rule of its own and a point of `cut` are worth beside DEF +1. */
const RULE = 10;
const CUT = 150;
const extra = (id?: string) => (ITEMS[id ?? '']?.perk ? RULE : 0) + (ITEMS[id ?? '']?.cut ?? 0) * CUT;

/** Better (above 0) or worse (below 0) for this hero, all stats and rules taken together. */
export function gain(h: Hero, slot: Slot, id: string | undefined): number {
  const w = worthOf(h.id);
  return changes(h, slot, id).reduce((n, c) => n + (c.to - c.from) * w[c.stat], 0) + extra(id) - extra(h.equip[slot]);
}

/** "+14 MAG +2 ATK": at most `max` changes, then "..". '' when nothing changes. */
export function shortChanges(cs: Change[], max = 9): string {
  const parts = cs.slice(0, max).map((c) => `${c.to > c.from ? '+' : ''}${c.to - c.from} ${c.stat.toUpperCase()}`);
  return parts.join(' ') + (cs.length > max ? '..' : '');
}

/** "MAG 57>71 ATK 28>30". */
export const longChanges = (cs: Change[]) => cs.map((c) => `${c.stat.toUpperCase()} ${c.from}>${c.to}`).join(' ');

/** The party members a piece of gear would help, most helped first. */
export function betterFor(st: GameState, id: string): Hero[] {
  const it = ITEMS[id];
  if (!isGear(it)) return [];
  return st.party
    .filter((h) => canEquip(h.id, id))
    .map((h) => ({ h, n: gain(h, it.kind, id) }))
    .filter((e) => e.n > 0.01)
    .sort((a, b) => b.n - a.n)
    .map((e) => e.h);
}

/** "Better for Vex and Kael.", or that it helps no one. '' for things that aren't gear. */
export function betterForText(st: GameState, id: string): string {
  if (!isGear(ITEMS[id])) return '';
  const names = betterFor(st, id).map((h) => CLASSES[h.id].hero);
  if (!names.length) return 'Nobody here would gain from it.';
  return `Better for ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]}.`;
}

/** What a stat point of found gear fetches: these pieces have no shop price of their own. */
const PER_POINT = { atk: 30, mag: 30, def: 30, spd: 30, hp: 4, mp: 6 };

/** What a shop pays for one: half its price, or by its stats for gear that was only ever found. 0: it can't be sold. */
export function sellPrice(id: string): number {
  const it = ITEMS[id];
  if (!it || it.kind === 'key') return 0;
  if (it.price > 0) return Math.floor(it.price / 2);
  if (!isGear(it) || !it.bonus) return 0;
  const n = KEYS.reduce((s, k) => s + Math.max(0, it.bonus![k] ?? 0) * PER_POINT[k], 0);
  return Math.floor(n / 10) * 10;
}

/** Amounts to offer when buying or selling: a few round ones, and as many as can be had. */
export const amounts = (most: number): number[] => [...new Set([1, 5, 10, most])].filter((n) => n >= 1 && n <= most).sort((a, b) => a - b);

/** The chance to dodge, in words (the rule is in battle.ts, `strike`). */
export const DODGE_TEXT = 'SPD: act sooner, and dodge more blows from slower foes.';
