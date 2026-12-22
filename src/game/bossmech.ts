/**
 * Boss mechanics of chapter 8 (EnemyDef.mech): small rules that make one boss play differently from the next.
 * Pure, like battle.ts, which calls in at four points: when a foe is hurt (`mechSoak`), when it picks its move
 * (`mechAction`), after each unit's turn (`mechAfterTurn`) and at the end of a round (`mechRoundEnd`).
 * Messages say what the foe does, never what to do about it: the advice belongs in the scene before the fight
 * (or on the bounty board). Daniel, 2026-12-21: hints during a fight take the skill out of it.
 */
import { ITEMS } from '../data/items';
import { SKILLS, type Element } from '../data/skills';
import type { Action, Battle, Ev, Unit } from './battle';

export interface Mech {
  /** while any ally stands, hits on this foe lose this share of their damage; the allies fall when it falls */
  ward?: { cut: number; text: string };
  /** at the end of a round it learns the element that hurt it most (`%` in the text) and resists it until it
   * learns another */
  adapt?: { text: string };
  /** heals this share of its HP each round, unless `stop` damage hit it that round */
  regrow?: { share: number; stop: Element; text: string; stopText: string };
  /** a barrier worth `hp` of its max HP goes up on round `first` and every `every` rounds after; still up
   * `fuse` rounds later, it bursts as `skill`. Broken in time, the foe reels (takes 40% more) for a round */
  barrier?: { first: number; every: number; hp: number; fuse: number; skill: string; text: string; breakText: string; lastText: string };
}

/** A foe's mechanics and where they stand right now. */
export interface MechState {
  def: Mech;
  barrier?: { hp: number; left: number };
  /** reeling from a broken barrier until the end of this round */
  reelUntil?: number;
  /** element damage taken this round */
  taken: Partial<Record<Element, number>>;
  learned?: Element;
  /** the ward has been explained */
  warned?: boolean;
  /** it grew back at the end of the last round */
  grew?: boolean;
}

export const mechState = (def: Mech | undefined): MechState | undefined => (def ? { def, taken: {} } : undefined);

/** A phase swaps the rules: a barrier that is up goes with the old ones. */
export const mechSwap = (m: MechState | undefined, def: Mech): MechState => ({ ...(m ?? { taken: {} }), def, barrier: undefined });

const EL_NAME: Record<Element, string> = { fire: 'fire', ice: 'ice', bolt: 'lightning', holy: 'light', dark: 'shadow', none: 'blows' };

const up = (u: Unit) => u.hp > 0;
const say = (evs: Ev[], text: string, tip: 'state' | 'once') => evs.push({ t: 'msg', text, tip });
const others = (b: Battle, u: Unit) => b.enemies.filter((e) => e !== u);

/** Damage that gets through to a foe's HP (0 = its barrier took it all). */
export function mechSoak(b: Battle, t: Unit, amount: number, evs: Ev[]): number {
  const m = t.m;
  if (!m) return amount;
  if (m.barrier) {
    m.barrier.hp -= amount;
    if (m.barrier.hp <= 0) {
      m.barrier = undefined;
      m.reelUntil = b.round + 1;
      say(evs, m.def.barrier!.breakText, 'once');
    }
    return 0;
  }
  let d = amount;
  if (m.def.ward && others(b, t).some(up)) {
    if (!m.warned) {
      m.warned = true;
      say(evs, m.def.ward.text, 'state');
    }
    d *= 1 - m.def.ward.cut;
  }
  if (m.reelUntil !== undefined && b.round <= m.reelUntil) d *= 1.4;
  return Math.max(1, Math.round(d));
}

/** A move the mechanics force on the foe this turn, if any. */
export function mechAction(u: Unit): Action | null {
  const m = u.m;
  if (m?.barrier && m.barrier.left <= 0) {
    m.barrier = undefined;
    return { kind: 'skill', skill: m.def.barrier!.skill, target: 0 };
  }
  return null;
}

/** A big blow is about to land (its barrier's fuse has run out): time to Defend. */
export const mechBrace = (u: Unit) => !!u.m?.barrier && u.m.barrier.left <= 0;

/** What holds true about this foe right now (battle.ts `standingTips` repeats it while the party chooses). */
export function mechTips(b: Battle, u: Unit): string[] {
  const m = u.m;
  if (!m) return [];
  const d = m.def;
  const out: string[] = [];
  if (d.ward && others(b, u).some(up)) out.push(d.ward.text);
  if (d.barrier && m.barrier) out.push(m.barrier.left <= 0 ? d.barrier.lastText : d.barrier.text);
  if (d.regrow && m.grew) out.push(d.regrow.text);
  if (d.adapt && m.learned) out.push(d.adapt.text.replace('%', EL_NAME[m.learned]));
  return out;
}

const elementOf = (a: Action): Element | undefined => (a.kind === 'skill' ? SKILLS[a.skill]?.element : a.kind === 'item' ? ITEMS[a.item]?.effect?.element : undefined);

/** After a unit's turn (`turn` is what happened in it): notes the elements used, and a fallen master's servants fall. */
export function mechAfterTurn(b: Battle, u: Unit, a: Action, turn: Ev[], evs: Ev[]) {
  if (u.side === 'hero') {
    const el = elementOf(a);
    if (el && el !== 'none')
      for (const t of b.enemies) {
        if (!t.m) continue;
        const got = turn.reduce((n, e) => n + (e.t === 'dmg' && e.side === 'enemy' && e.idx === t.idx ? e.amount : 0), 0);
        if (got) t.m.taken[el] = (t.m.taken[el] ?? 0) + got;
      }
  }
  servantsFall(b, evs);
}

function servantsFall(b: Battle, evs: Ev[]) {
  for (const t of b.enemies) {
    if (!t.m?.def.ward || up(t)) continue;
    for (const o of others(b, t))
      if (up(o)) {
        o.hp = 0;
        o.status = {};
        evs.push({ t: 'ko', side: 'enemy', idx: o.idx });
      }
  }
}

/** The end of a round: lessons are learned, thorns grow back, barriers go up and count down. */
export function mechRoundEnd(b: Battle, evs: Ev[]) {
  servantsFall(b, evs);
  for (const t of b.enemies) {
    const m = t.m;
    if (!m || !up(t)) continue;
    const d = m.def;
    if (d.regrow) {
      m.grew = false;
      if (m.taken[d.regrow.stop]) say(evs, d.regrow.stopText, 'once');
      else if (t.hp < t.mhp) {
        const amount = Math.min(t.mhp - t.hp, Math.round(t.mhp * d.regrow.share));
        t.hp += amount;
        m.grew = true;
        say(evs, d.regrow.text, 'state');
        evs.push({ t: 'heal', side: t.side, idx: t.idx, amount, hp: t.hp });
      }
    }
    if (d.adapt) {
      const top = (Object.entries(m.taken) as [Element, number][]).sort((x, y) => y[1] - x[1])[0]?.[0];
      if (top && top !== m.learned) {
        t.resist = [...t.resist.filter((e) => e !== m.learned), top];
        m.learned = top;
        say(evs, d.adapt.text.replace('%', EL_NAME[top]), 'state');
      }
    }
    if (d.barrier) {
      if (m.barrier) {
        if (--m.barrier.left === 0) say(evs, d.barrier.lastText, 'state');
      } else if (b.round >= d.barrier.first && (b.round - d.barrier.first) % d.barrier.every === 0) {
        m.barrier = { hp: Math.round(t.mhp * d.barrier.hp), left: d.barrier.fuse };
        say(evs, d.barrier.text, 'state');
      }
    }
    m.taken = {};
  }
}
