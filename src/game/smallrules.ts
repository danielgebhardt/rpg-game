/**
 * The small rules of the gear that the smiths of chapters 8 to 10 sell (gifts.ts, `SMALL`): each is worth about a tenth, in
 * the situation it is made for. Pure; battle.ts asks here for what they do to a blow, a hit taken or a heal.
 */
import type { Perk } from '../data/shards';
import type { Element } from '../data/skills';
import { tidePhase, type Battle, type Unit } from './battle';

const has = (u: Unit, p: Perk) => !!u.perks?.includes(p);
/** The rounds that count as the opening of a fight. */
const OPENING = 2;
const opening = (b: Battle) => b.round <= OPENING;
const dusk = (b: Battle) => tidePhase(b.tide) === 'dusk';

/** What the attacker's gear makes of a blow or a spell. */
export function edge(b: Battle, a: Unit, t: Unit, kind: 'phys' | 'magic'): number {
  if (a.side !== 'hero') return 1;
  let m = 1;
  if (has(a, 'lamplit') && dusk(b)) m *= 1.1;
  if (kind === 'magic') return has(a, 'kindling') && t.hp >= t.mhp / 2 ? m * 1.1 : m;
  if (has(a, 'finisher') && t.hp < t.mhp / 2) m *= 1.1;
  if (has(a, 'venomous') && t.status.poison) m *= 1.15;
  if (has(a, 'together') && b.heroes.every((h) => h.hp > 0)) m *= 1.08;
  if (has(a, 'ambush') && opening(b)) m *= 1.15;
  return m;
}

/** What gets through the wearer's armour. */
export function guard(b: Battle, t: Unit, el?: Element): number {
  if (t.side !== 'hero') return 1;
  let m = 1;
  if (has(t, 'steadfast') && t.hp < t.mhp / 2) m *= 0.9;
  if (has(t, 'shieldwork') && t.defending) m *= 0.85;
  if (has(t, 'duskproof') && dusk(b)) m *= 0.9;
  if (has(t, 'wary') && opening(b)) m *= 0.9;
  if (has(t, 'allweather') && (el === 'fire' || el === 'ice' || el === 'bolt')) m *= 0.9;
  return m;
}

/** What a heal gains between the one who casts it and the one it is for. */
export function mend(b: Battle, u: Unit, t: Unit): number {
  let m = 1;
  if (has(u, 'mender')) m *= 1.1;
  if (has(u, 'mercy') && t.hp < t.mhp / 3) m *= 1.2;
  if (has(u, 'lamplit') && dusk(b)) m *= 1.1;
  if (has(t, 'welcome')) m *= 1.1;
  return m;
}

/** MP for the bearer of `harvest` when a foe falls, and for the wearer of `absorb` when hit. */
export const HARVEST = 4;
export const ABSORB = 2;
