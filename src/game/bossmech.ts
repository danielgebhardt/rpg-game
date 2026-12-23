/**
 * Boss mechanics of chapters 8 to 10 (EnemyDef.mech): small rules that make one boss play differently from the next.
 * Pure, like battle.ts, which calls in at four points: when a foe is hurt (`mechSoak`), when it picks its move
 * (`mechAction`), after each unit's turn (`mechAfterTurn`) and at the end of a round (`mechRoundEnd`).
 * Messages say what the foe does, never what to do about it: the advice belongs in the scene before the fight
 * (or on the bounty board). Daniel, 2026-12-21: hints during a fight take the skill out of it.
 */
import { ITEMS } from '../data/items';
import { SKILLS, type Element } from '../data/skills';
import type { Action, Battle, Ev, TidePhase, Unit } from './battle';

export interface Mech {
  /** while any ally stands, hits on this foe lose this share of their damage; the allies fall when it falls */
  ward?: { cut: number; text: string };
  /** at the end of a round it learns the element that hurt it most and resists it until it learns another. The
   * text doesn't name the element: only the foe's glow (the `learn` event) shows it */
  adapt?: { text: string };
  /** heals this share of its HP each round, unless `stop` damage hit it that round */
  regrow?: { share: number; stop: Element; text: string; stopText: string };
  /** a barrier worth `hp` of its max HP goes up on round `first` and every `every` rounds after; still up
   * `fuse` rounds later, it bursts as `skill`. Broken in time, the foe reels (takes 40% more) for a round */
  barrier?: { first: number; every: number; hp: number; fuse: number; skill: string; text: string; breakText: string; lastText: string };
  // ---- chapter 9
  /** chains a hero (`%` in the text) for `rounds` rounds: they can't act and lose `squeeze` of their HP a round,
   * until `hp` of the foe's max HP is dealt to it */
  bind?: { first: number; every: number; rounds: number; hp: number; squeeze: number; text: string; freeText: string };
  /** how much it can be hurt goes by the Dawn Tide: damage taken at Dusk, at twilight and at Dawn. It changes colour with it */
  veil?: Record<'dusk' | 'twilight' | 'dawn', { mul: number; tint: number; text: string }>;
  /** turns the hour back: announced (`text`), and at the end of the next round it has the HP it had two rounds before,
   * unless `need` of its max HP is dealt in that round; then the clock jams, and it reels and loses a turn */
  rewind?: { first: number; every: number; need: number; text: string; back: string; jam: string };
  /** singles out a hero (`%` in the text) a round ahead; `skill` lands on them on its next turn */
  mark?: { first: number; every: number; skill: string; text: string };
  /** answers with the last skill the party used in the round (`%` in the text), as an extra turn */
  echo?: { text: string };
  /** something inside fights back: it loses its turn and takes half as much again for a round, in another colour */
  struggle?: { first: number; every: number; text: string; tint: number; back: number };
  /** chapter 10. It has many eyes: every blow that lands shuts one, and at the end of a round each eye still open burns
   * one hero for `burn` of its plain magic. Then `more` open again, up to `max` */
  eyes?: { start: number; more: number; max: number; burn: number; stare: string; shut: string };
  /** at the end of a round it heals this share of its HP for every hero who is asleep */
  feast?: { share: number; text: string };
  /** at the end of a round it takes every Ward, Frost Ward and Battle Cry off the heroes and puts them on itself */
  borrow?: { text: string };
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
  /** the hero it holds in chains, and the damage left to deal to free them */
  bound?: { idx: number; hp: number };
  /** the Tide phase its veil shows, and the one it last spoke of */
  veil?: TidePhase;
  veilSaid?: TidePhase;
  /** its HP at the end of the last round, and a rewind under way: the HP it goes back to and the damage dealt so far */
  last?: number;
  rewind?: { to: number; dealt: number };
  /** the hero it has marked, and the one its marked blow is landing on this turn */
  mark?: number;
  struck?: number;
  /** the last skill heard this round, and the one it will answer with */
  heard?: string;
  echo?: string;
  /** the round it can't move in, and the round its struggle lasts through */
  stun?: number;
  held?: number;
  /** eyes open right now */
  eyes?: number;
  /** the hero it has swallowed, and the damage left until it lets go */
  gulp?: { idx: number; left: number; bite: number; freeText: string };
}

export const mechState = (def: Mech | undefined): MechState | undefined => (def ? { def, taken: {}, ...(def.eyes ? { eyes: def.eyes.start } : {}) } : undefined);

/** A phase swaps the rules: a barrier that is up, a chain, a mark or a turning clock goes with the old ones (a swallowed hero stays where they are). */
export function mechSwap(b: Battle, m: MechState | undefined, def: Mech, evs: Ev[]): MechState {
  if (m) {
    unchain(b, m, evs);
    if (m.mark !== undefined) unmark(b, m.mark, evs);
  }
  return { def, taken: m?.taken ?? {}, learned: m?.learned, last: m?.last, reelUntil: m?.reelUntil, gulp: m?.gulp, eyes: def.eyes ? (m?.eyes ?? def.eyes.start) : undefined };
}

/** The Tide's phase, as `tidePhase` in battle.ts (which imports this file). */
const phaseOf = (tide: number): TidePhase => (tide >= 50 ? 'dawn' : tide <= -50 ? 'dusk' : 'twilight');

function unchain(b: Battle, m: MechState, evs: Ev[]) {
  if (!m.bound) return;
  const h = b.heroes[m.bound.idx];
  m.bound = undefined;
  if (!h.status.bound) return;
  h.status.bound = 0;
  evs.push({ t: 'status', side: 'hero', idx: h.idx, status: 'bound', on: false });
}

function unmark(b: Battle, idx: number, evs: Ev[]) {
  const h = b.heroes[idx];
  if (!h.status.marked) return;
  h.status.marked = false;
  evs.push({ t: 'status', side: 'hero', idx, status: 'marked', on: false });
}

/** Is it this foe's lost turn (its clock jammed, or it is fighting itself)? */
export const mechStunned = (b: Battle, u: Unit) => u.m?.stun === b.round;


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
  if (m.held !== undefined && b.round <= m.held) d *= 1.5;
  if (m.def.veil) d *= m.def.veil[phaseOf(b.tide)].mul;
  d = Math.max(1, Math.round(d));
  if (m.rewind) m.rewind.dealt += d;
  if (m.bound) {
    m.bound.hp -= d;
    if (m.bound.hp <= 0) {
      unchain(b, m, evs);
      say(evs, m.def.bind!.freeText);
    }
  }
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
export function mechAction(b: Battle, u: Unit): Action | null {
  const m = u.m;
  if (m?.mark !== undefined && m.def.mark) {
    const target = m.mark;
    m.mark = undefined;
    m.struck = target;
    return { kind: 'skill', skill: m.def.mark.skill, target };
  }
  if (m?.barrier && m.barrier.left <= 0) {
    m.barrier = undefined;
    return { kind: 'skill', skill: m.def.barrier!.skill, target: 0 };
  }
  return null;
}

/** What an echo gives back this round, on top of the foe's own move. */
export function mechEcho(b: Battle, u: Unit): Action | null {
  const skill = u.m?.echo;
  if (!skill) return null;
  u.m!.echo = undefined;
  const heroes = b.heroes.filter(up);
  return { kind: 'skill', skill, target: SKILLS[skill].target === 'ally' ? u.idx : (heroes[Math.floor(b.rand() * heroes.length)]?.idx ?? 0) };
}

/** A big blow is about to land (its barrier's fuse has run out): time to Defend. */
export const mechBrace = (u: Unit) => !!u.m?.barrier && u.m.barrier.left <= 0;

/** Skills a foe can answer with: not a Dawn Art (it has no partner), nor one that needs a fallen friend. */
const echoes = (id: string) => {
  const sk = SKILLS[id];
  return !!sk && !sk.pair && sk.kind !== 'special' && sk.target !== 'deadAlly' && sk.status !== 'cure';
};

/** A veiled foe takes the colour of the Tide as it turns. */
function veilLook(b: Battle, evs: Ev[]) {
  for (const t of b.enemies) {
    const v = t.m?.def.veil;
    const p = phaseOf(b.tide);
    if (!v || !up(t) || t.m!.veil === p) continue;
    t.m!.veil = p;
    evs.push({ t: 'look', idx: t.idx, tint: v[p].tint });
  }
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
    if (a.kind === 'skill' && echoes(a.skill)) for (const t of b.enemies) if (t.m?.def.echo) t.m.heard = a.skill;
  } else if (u.m?.struck !== undefined) {
    unmark(b, u.m.struck, evs);
    u.m.struck = undefined;
  }
  veilLook(b, evs);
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
      // its weak spot can't be learned away, so it doesn't claim to
      if (top && top !== m.learned && !t.weak.includes(top)) {
        // forgets the last lesson, but not what it resisted from the start
        const was = m.learned ? t.resist.lastIndexOf(m.learned) : -1;
        t.resist = [...t.resist.filter((_, i) => i !== was), top];
        m.learned = top;
        evs.push({ t: 'learn', idx: t.idx, element: top });
        say(evs, d.adapt.text);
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
    if (d.borrow) {
      let took = false;
      for (const h of b.heroes)
        for (const k of ['atkUp', 'defUp', 'frostUp'] as const) {
          if (!up(h) || h.inside || !h.status[k]) continue;
          t.status[k] = Math.max(t.status[k] ?? 0, h.status[k]!);
          h.status[k] = 0;
          took = true;
          evs.push({ t: 'status', side: 'hero', idx: h.idx, status: k, on: false });
          evs.push({ t: 'status', side: t.side, idx: t.idx, status: k, on: true });
        }
      if (took) say(evs, d.borrow.text);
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
    roundEnd9(b, t, m, evs);
  }
  veilLook(b, evs);
  for (const t of b.enemies) {
    const m = t.m;
    if (!m?.def.veil || !up(t) || m.veilSaid === m.veil) continue;
    m.veilSaid = m.veil;
    say(evs, m.def.veil[m.veil!].text);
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

const due = (b: Battle, r: { first: number; every: number }) => b.round >= r.first && (b.round - r.first) % r.every === 0;

/** Chapter 9's rules at the end of a round. */
function roundEnd9(b: Battle, t: Unit, m: MechState, evs: Ev[]) {
  const d = m.def;
  const icons = [!!m.rewind, m.echo];
  const standing = b.heroes.filter(up);
  const pick = (from: Unit[]) => from[Math.floor(b.rand() * from.length)];
  // chains: a turn of the screw, and they fall off in time
  if (m.bound) {
    const h = b.heroes[m.bound.idx];
    if (!up(h) || !h.status.bound) m.bound = undefined;
    else {
      const amount = Math.min(h.hp - 1, Math.round(h.mhp * d.bind!.squeeze));
      if (amount > 0) {
        h.hp -= amount;
        evs.push({ t: 'dmg', side: 'hero', idx: h.idx, amount, hp: h.hp });
      }
      if (--h.status.bound <= 0) unchain(b, m, evs);
    }
  } else if (d.bind && due(b, d.bind) && standing.length > 1) {
    const h = pick(standing);
    h.status.bound = d.bind.rounds;
    m.bound = { idx: h.idx, hp: Math.round(t.mhp * d.bind.hp) };
    say(evs, d.bind.text.replace('%', h.name));
    evs.push({ t: 'status', side: 'hero', idx: h.idx, status: 'bound', on: true });
  }
  if (d.rewind) {
    const r = d.rewind;
    if (m.rewind) {
      if (m.rewind.dealt >= t.mhp * r.need) {
        m.reelUntil = m.stun = b.round + 1;
        say(evs, r.jam);
      } else {
        say(evs, r.back);
        const amount = m.rewind.to - t.hp;
        if (amount > 0) {
          t.hp += amount;
          evs.push({ t: 'heal', side: t.side, idx: t.idx, amount, hp: t.hp });
        }
      }
      m.rewind = undefined;
    } else if (due(b, r)) {
      m.rewind = { to: m.last ?? t.mhp, dealt: 0 };
      say(evs, r.text);
    }
  }
  m.last = t.hp;
  // a mark that never landed (it lost its turn) is looked for again
  if (d.mark && m.mark === undefined && due(b, d.mark) && standing.length) {
    const h = pick(standing);
    m.mark = h.idx;
    h.status.marked = true;
    say(evs, d.mark.text.replace('%', h.name));
    evs.push({ t: 'status', side: 'hero', idx: h.idx, status: 'marked', on: true });
  }
  if (d.echo) {
    m.echo = m.heard;
    m.heard = undefined;
    if (m.echo) say(evs, d.echo.text.replace('%', SKILLS[m.echo].name));
  }
  if (d.struggle) {
    if (m.held !== undefined && b.round >= m.held) {
      m.held = undefined;
      evs.push({ t: 'look', idx: t.idx, tint: d.struggle.back });
    } else if (m.held === undefined && due(b, d.struggle)) {
      m.held = m.stun = b.round + 1;
      evs.push({ t: 'look', idx: t.idx, tint: d.struggle.tint });
      say(evs, d.struggle.text);
    }
  }
  if (icons[0] !== !!m.rewind || icons[1] !== m.echo) evs.push({ t: 'guard', idx: t.idx });
}
