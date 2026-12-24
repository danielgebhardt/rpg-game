/**
 * Giving a round's orders, without any drawing: whose turn it is to choose, stepping back, Dawn Arts that take a partner's
 * turn, the last of an item, Repeat and Auto. Both looks' battle screens ask here, so they can't drift apart.
 */
import { heroArts } from '../data/bonds';
import { ITEMS } from '../data/items';
import type { Skill } from '../data/skills';
import { allOutActs } from './allout';
import { artFree, artPartner, battleSkill, canAct, canUseSkill, reach, skillCost, type Action, type Battle, type Unit } from './battle';
import { heroSkills, type GameState } from './state';

export type Orders = (Action | undefined)[];
export type AutoMode = 'attack' | 'allout';

/** Foes a hero can aim at. */
export const foesUp = (b: Battle) => b.enemies.filter(reach).map((e) => e.idx);
export const firstFoe = (b: Battle) => foesUp(b)[0] ?? 0;
/** Heroes a skill or item for friends can reach: the standing, or for Raise the fallen. */
export const friendsFor = (b: Battle, dead: boolean) => b.heroes.filter((h) => (dead ? h.hp <= 0 : reach(h))).map((h) => h.idx);

const isArt = (b: Battle, a: Action | undefined): a is Extract<Action, { kind: 'skill' }> => a?.kind === 'skill' && !!battleSkill(b, a.skill)?.pair;

/** What is left of an item once the others' orders this round are counted. */
export const itemLeft = (st: GameState, id: string, orders: Orders, who: number) => (st.inv[id] ?? 0) - orders.filter((a, i) => i !== who && a?.kind === 'item' && a.item === id).length;

/** The bag as the battle's item list shows it. `why`: it can't be used now, and the reason. */
export function battleBag(b: Battle, st: GameState, orders: Orders, who: number): { id: string; left: number; why?: string }[] {
  return Object.keys(st.inv)
    .filter((id) => ITEMS[id]?.kind === 'use' && !ITEMS[id].fieldOnly && st.inv[id] > 0)
    .map((id) => {
      const left = itemLeft(st, id, orders, who);
      const fx = ITEMS[id].effect;
      const why = left <= 0 ? 'Someone else is using the last one.' : fx?.escape && !b.canRun ? 'There is no escape from this fight.' : fx?.revive && !friendsFor(b, true).length ? 'Nobody has fallen.' : undefined;
      return why ? { id, left, why } : { id, left };
    });
}

/** Why a command is grey, or ''. */
export const commandWhy = (b: Battle, command: string, bag: unknown[]): string =>
  command === 'run' && !b.canRun ? 'There is no running from this fight.' : command === 'item' && !bag.length ? 'Nothing in the bag to use here.' : '';

/** What an order costs whoever gives it. */
const costOf = (b: Battle, u: Unit, a: Action | undefined) => (a?.kind === 'skill' ? skillCost(b, battleSkill(b, a.skill), u) : 0);

/** Does the partner of hero `by`'s Dawn Art keep a turn of their own: the pair's first this battle, and MP for both? */
function lends(b: Battle, orders: Orders, by: number): boolean {
  const a = orders[by];
  if (!isArt(b, a)) return false;
  const sk = battleSkill(b, a.skill);
  const p = artPartner(b, b.heroes[by], sk);
  if (!p || !artFree(b, sk)) return false;
  const own = orders[p.idx];
  // a second Art in the round would find the Tide spent
  if (own?.kind === 'assist' || (own?.kind === 'skill' && battleSkill(b, own.skill).tide)) return false;
  return p.mp >= costOf(b, b.heroes[by], a) + costOf(b, p, own);
}

/** The orders of one round as they are given, hero by hero. */
export class Round {
  readonly orders: Orders;
  constructor(private b: Battle) {
    this.orders = b.heroes.map(() => undefined);
    b.plan = this.orders;
  }

  /** The hero to ask next: the first who can act and has no order, or -1 when everyone has one. */
  get who() {
    return this.b.heroes.findIndex((u, i) => canAct(u) && !this.orders[i]);
  }
  /** Nobody has chosen yet: Auto, All out and Repeat are offered. */
  get fresh() {
    return this.orders.every((a) => !a);
  }
  /** The hero that Back returns to, or -1. A partner in a Dawn Art has no order of their own to change. */
  private get last() {
    const now = this.who < 0 ? this.orders.length : this.who;
    for (let i = now - 1; i >= 0; i--) if (this.orders[i] && this.orders[i]!.kind !== 'assist') return i;
    return -1;
  }
  get canBack() {
    return this.last >= 0;
  }

  /** Takes an order back. A Dawn Art frees its partner too, who is then asked again. */
  private clear(i: number) {
    this.orders[i] = undefined;
    this.orders.forEach((a, k) => {
      if (a?.kind === 'assist' && a.by === i) this.orders[k] = undefined;
    });
  }

  back() {
    const i = this.last;
    if (i >= 0) this.clear(i);
  }

  give(a: Action) {
    const i = this.who;
    if (i < 0) return;
    this.orders[i] = a;
    const partner = isArt(this.b, a) ? artPartner(this.b, this.b.heroes[i], battleSkill(this.b, a.skill)) : undefined;
    if (!partner || lends(this.b, this.orders, i)) return;
    // joining this one takes the place of whatever the partner was going to do, another Dawn Art and its partner's part included
    const had = this.orders[partner.idx];
    if (had?.kind === 'assist' && had.by !== i) this.orders[had.by] = undefined;
    this.clear(partner.idx);
    this.orders[partner.idx] = { kind: 'assist', by: i };
  }
}

/** Heals and the like aimed at one friend: at `t` if that still does something, else at whoever needs it most, or null. */
function friendFor(b: Battle, dead: boolean, t: number): number | null {
  const list = friendsFor(b, dead);
  if (list.includes(t)) return t;
  return list.sort((x, y) => b.heroes[x].hp / b.heroes[x].mhp - b.heroes[y].hp / b.heroes[y].mhp)[0] ?? null;
}

/** Last round's orders again, changed where they would do nothing now (a fallen foe, no MP, an item that ran out, nobody left to raise). */
export function repeatOrders(b: Battle, st: GameState, last: Orders): Orders {
  const attack: Action = { kind: 'attack', target: firstFoe(b) };
  const foe = (t: number) => (foesUp(b).includes(t) ? t : firstFoe(b));
  const out: Orders = [];
  b.heroes.forEach((u, i) => {
    const redo = (): Action => {
      const a = last[i];
      if (!a) return attack;
      if (a.kind === 'attack') return { ...a, target: foe(a.target) };
      if (a.kind === 'run') return b.canRun ? a : attack;
      if (a.kind === 'skill') {
        const sk = battleSkill(b, a.skill);
        if (!canUseSkill(b, u, sk)) return attack;
        if (sk.target === 'enemy') return { ...a, target: foe(a.target) };
        if (sk.target !== 'ally' && sk.target !== 'deadAlly') return a;
        const t = friendFor(b, sk.target === 'deadAlly', a.target);
        return t === null ? attack : { ...a, target: t };
      }
      if (a.kind === 'item') {
        const fx = ITEMS[a.item].effect;
        if (itemLeft(st, a.item, out, i) <= 0 || (fx?.escape && !b.canRun)) return attack;
        if (fx?.damage || fx?.escape) return a;
        const t = friendFor(b, !!fx?.revive, a.target);
        return t === null ? attack : { ...a, target: t };
      }
      return a;
    };
    out[i] = canAct(u) ? redo() : undefined;
  });
  // a Dawn Art takes the partner's turn again unless it is the pair's first
  out.forEach((a, i) => {
    if (!isArt(b, a) || lends(b, out, i)) return;
    const p = artPartner(b, b.heroes[i], battleSkill(b, a.skill));
    if (p) out[p.idx] = { kind: 'assist', by: i };
  });
  // a partner goes on joining in only while the Dawn Art they joined is still on
  return out.map((a, i) => (a?.kind === 'assist' && !isArt(b, out[a.by]) ? (canAct(b.heroes[i]) ? attack : undefined) : a));
}

// ------------------------------------------------------------------ Auto

/** The most MP Auto spends on an attack. */
export const AUTO_MP = 4;
/** Auto heals whoever is below this share of their HP. */
const HURT = 0.4;
/** Auto hands the round back when two heroes are below this share. */
const LOW = 1 / 3;

const heals = (b: Battle, st: GameState, u: Unit): Skill[] =>
  [...heroSkills(u.hero!), ...heroArts(st, u.id)]
    .map((id) => battleSkill(b, id))
    .filter((s) => s.kind === 'heal' && !s.pair && !s.tide && (s.target === 'ally' || s.target === 'allies') && s.power > 0 && canUseSkill(b, u, s));

/** Auto: heal whoever is badly hurt, and otherwise attack, with skills that cost next to nothing. All out: the most damage, whatever it costs, but no Dawn Arts. */
export function autoOrders(b: Battle, st: GameState, mode: AutoMode): Orders {
  if (mode === 'allout') return allOutActs(b);
  const given: Orders = b.heroes.map(() => undefined);
  const hurt = b.heroes.filter((h) => reach(h) && h.hp < h.mhp * HURT).sort((x, y) => x.hp / x.mhp - y.hp / y.mhp);
  let all = false;
  for (const t of hurt) {
    if (all) break;
    const best = b.heroes
      .filter((u) => canAct(u) && !given[u.idx])
      .flatMap((u) => heals(b, st, u).map((s) => ({ u, s, cost: skillCost(b, s, u) })))
      // one for the whole party is worth it only when several need it
      .filter((o) => o.s.target === 'ally' || hurt.length > 1)
      .sort((x, y) => (hurt.length > 1 ? Number(y.s.target === 'allies') - Number(x.s.target === 'allies') : 0) || x.cost - y.cost || y.u.mag - x.u.mag)[0];
    if (!best) break;
    given[best.u.idx] = { kind: 'skill', skill: best.s.id, target: t.idx };
    all = best.s.target === 'allies';
  }
  return allOutActs(b, { given, maxMp: AUTO_MP });
}

/** How the party stood when Auto was switched on. */
export interface Standing { fallen: number; low: number }
export const standing = (b: Battle): Standing => ({ fallen: b.heroes.filter((h) => h.hp <= 0).length, low: b.heroes.filter((h) => h.hp > 0 && h.hp < h.mhp * LOW).length });
/** With only one hero on their feet nobody else can fall first: how they stand. Undefined with more. */
export const alone = (b: Battle): Standing | undefined => {
  const now = standing(b);
  return b.heroes.length - now.fallen === 1 ? now : undefined;
};
/** Things have gone wrong since: Auto stops, and the player chooses again. */
export function autoShouldStop(b: Battle, from: Standing): boolean {
  const now = standing(b);
  return now.fallen > from.fallen || (now.low >= (alone(b) ? 1 : 2) && now.low > from.low);
}
