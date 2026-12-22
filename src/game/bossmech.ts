/**
 * Boss mechanics of chapters 8 and 10 (EnemyDef.mech): small rules that make one boss play differently from the next.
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
  /** chapter 10. It has many eyes: every blow that lands shuts one, and at the end of a round each eye still open burns
   * one hero for `burn` of its plain magic. Then `more` open again, up to `max` */
  eyes?: { start: number; more: number; max: number; burn: number; stare: string; shut: string };
  /** at the end of a round it heals this share of its HP for every hero who is asleep */
  feast?: { share: number; text: string };
  /** drags the Tide `pull` toward Dusk every round; at full Dusk night falls on everyone with a spell of `power`, and
   * the Tide springs back to `reset` */
  nightfall?: { pull: number; power: number; reset: number; text: string };
  /** at the end of round `first`, and every `every` rounds after, it swallows a hero: out of reach of friend and foe, and
   * losing `bite` of their max HP a round, until it has taken `hold` of its own max HP in damage */
  swallow?: { first: number; every: number; hold: number; bite: number; text: string; freeText: string };
}

/** What these rules borrow from battle.ts (passed in, so the two files don't import each other in a circle). */
export interface MechTools {
  hurt(t: Unit, amount: number): void;
  magic(a: Unit, t: Unit, power: number, el?: Element): number;
  tide(d: number): void;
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
  /** eyes open right now */
  eyes?: number;
  /** the hero it has swallowed, and the damage left until it lets go */
  gulp?: { idx: number; left: number; bite: number; freeText: string };
}

export const mechState = (def: Mech | undefined): MechState | undefined => (def ? { def, taken: {}, ...(def.eyes ? { eyes: def.eyes.start } : {}) } : undefined);

/** A phase swaps the rules: a barrier that is up goes with the old ones (a swallowed hero stays where they are). */
export const mechSwap = (m: MechState | undefined, def: Mech): MechState => ({ ...(m ?? { taken: {} }), def, barrier: undefined, eyes: def.eyes ? (m?.eyes ?? def.eyes.start) : undefined });

const EL_NAME: Record<Element, string> = { fire: 'fire', ice: 'ice', bolt: 'lightning', holy: 'light', dark: 'shadow', none: 'blows' };

const up = (u: Unit) => u.hp > 0;
const say = (evs: Ev[], text: string) => evs.push({ t: 'msg', text, long: true });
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
      say(evs, m.def.barrier!.breakText);
    }
    return 0;
  }
  let d = amount;
  if (m.def.ward && others(b, t).some(up)) {
    if (!m.warned) {
      m.warned = true;
      say(evs, m.def.ward.text);
    }
    d *= 1 - m.def.ward.cut;
  }
  if (m.reelUntil !== undefined && b.round <= m.reelUntil) d *= 1.4;
  d = Math.max(1, Math.round(d));
  if (m.eyes) {
    m.eyes--;
    evs.push({ t: 'guard', idx: t.idx });
    if (!m.eyes) say(evs, m.def.eyes!.shut);
  }
  if (m.gulp && (m.gulp.left -= d) <= 0) letGo(b, t, evs);
  return d;
}

/** Whoever it swallowed is back on their feet (or on the floor) beside the others. */
function letGo(b: Battle, t: Unit, evs: Ev[]) {
  const gulp = t.m?.gulp;
  if (!gulp) return;
  t.m!.gulp = undefined;
  const h = b.heroes[gulp.idx];
  h.inside = false;
  evs.push({ t: 'swallow', idx: h.idx, by: t.idx, on: false });
  if (up(h)) say(evs, gulp.freeText.replace('%', h.name));
}

/** A swallowed hero comes out when the foe falls, when they fall themselves, or when nobody is left outside to help. */
function checkHeld(b: Battle, evs: Ev[]) {
  for (const t of b.enemies) {
    if (!t.m?.gulp) continue;
    if (!up(t) || !up(b.heroes[t.m.gulp.idx]) || !b.heroes.some((h) => up(h) && !h.inside)) letGo(b, t, evs);
  }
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
  checkHeld(b, evs);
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
export function mechRoundEnd(b: Battle, evs: Ev[], tools: MechTools) {
  servantsFall(b, evs);
  checkHeld(b, evs);
  const outside = () => b.heroes.filter((h) => up(h) && !h.inside);
  for (const t of b.enemies) {
    const m = t.m;
    if (!m || !up(t)) continue;
    const d = m.def;
    if (d.regrow) {
      if (m.taken[d.regrow.stop]) say(evs, d.regrow.stopText);
      else if (t.hp < t.mhp) {
        const amount = Math.min(t.mhp - t.hp, Math.round(t.mhp * d.regrow.share));
        t.hp += amount;
        say(evs, d.regrow.text);
        evs.push({ t: 'heal', side: t.side, idx: t.idx, amount, hp: t.hp });
      }
    }
    if (d.adapt) {
      const top = (Object.entries(m.taken) as [Element, number][]).sort((x, y) => y[1] - x[1])[0]?.[0];
      if (top && top !== m.learned) {
        t.resist = [...t.resist.filter((e) => e !== m.learned), top];
        m.learned = top;
        evs.push({ t: 'learn', idx: t.idx, element: top });
        say(evs, d.adapt.text.replace('%', EL_NAME[top]));
      }
    }
    if (d.barrier) {
      if (m.barrier) {
        if (--m.barrier.left === 0) say(evs, d.barrier.lastText);
      } else if (b.round >= d.barrier.first && (b.round - d.barrier.first) % d.barrier.every === 0) {
        m.barrier = { hp: Math.round(t.mhp * d.barrier.hp), left: d.barrier.fuse };
        say(evs, d.barrier.text);
      }
    }
    if (d.eyes) {
      if (m.eyes) {
        say(evs, d.eyes.stare);
        for (let i = 0; i < m.eyes; i++) {
          const hs = outside();
          if (!hs.length) break;
          const h = hs[Math.floor(b.rand() * hs.length)];
          tools.hurt(h, Math.max(1, Math.round(tools.magic(t, h, 0) * d.eyes.burn)));
        }
      }
      m.eyes = Math.min(d.eyes.max, (m.eyes ?? 0) + d.eyes.more);
      evs.push({ t: 'guard', idx: t.idx });
    }
    if (d.feast) {
      const asleep = b.heroes.filter((h) => up(h) && h.status.sleep).length;
      const amount = Math.min(t.mhp - t.hp, Math.round(t.mhp * d.feast.share * asleep));
      if (amount > 0) {
        t.hp += amount;
        say(evs, d.feast.text);
        evs.push({ t: 'heal', side: t.side, idx: t.idx, amount, hp: t.hp });
      }
    }
    if (d.nightfall) {
      tools.tide(-d.nightfall.pull);
      if (b.tide <= -100) {
        say(evs, d.nightfall.text);
        const hs = outside();
        evs.push({ t: 'act', side: t.side, idx: t.idx, label: 'Nightfall', fx: 'dark', targets: hs.map((h) => ({ side: h.side, idx: h.idx })) });
        for (const h of hs) tools.hurt(h, tools.magic(t, h, d.nightfall.power, 'dark'));
        tools.tide(d.nightfall.reset - b.tide);
      }
    }
    if (m.gulp) {
      const h = b.heroes[m.gulp.idx];
      tools.hurt(h, Math.max(1, Math.round(h.mhp * m.gulp.bite)));
    } else if (d.swallow && b.round >= d.swallow.first && (b.round - d.swallow.first) % d.swallow.every === 0) {
      const hs = outside();
      if (hs.length > 1) {
        const h = hs[Math.floor(b.rand() * hs.length)];
        h.inside = true;
        m.gulp = { idx: h.idx, left: Math.round(t.mhp * d.swallow.hold), bite: d.swallow.bite, freeText: d.swallow.freeText };
        say(evs, d.swallow.text.replace('%', h.name));
        evs.push({ t: 'swallow', idx: h.idx, by: t.idx, on: true });
      }
    }
    m.taken = {};
  }
  checkHeld(b, evs);
  lightLamps(b, evs, tools);
}

/** How the Lights of Aldmere help: every other round a town lights its lamps, which pushes the Tide and mends everyone. */
export const LIGHTS = { every: 2, push: 30, heal: 0.1 };

function lightLamps(b: Battle, evs: Ev[], tools: MechTools) {
  if (!b.lights?.length || b.round % LIGHTS.every || !b.enemies.some(up) || !b.heroes.some(up)) return;
  const town = b.lights.shift()!;
  evs.push({ t: 'light', town });
  say(evs, `${town} lights its lamps.`);
  for (const h of b.heroes) {
    if (!up(h) || h.inside) continue;
    const amount = Math.min(h.mhp - h.hp, Math.round(h.mhp * LIGHTS.heal));
    if (amount <= 0) continue;
    h.hp += amount;
    evs.push({ t: 'heal', side: 'hero', idx: h.idx, amount, hp: h.hp });
  }
  tools.tide(LIGHTS.push);
}
