/**
 * Turn-based battle rules (pure TS, no Phaser). Each round the player picks an action for every
 * hero who can act; then everyone acts in speed order. `runRound` mutates the battle and returns
 * the events in order, which the battle scene animates.
 */
import { CLASSES } from '../data/classes';
import { ENEMIES, TROOPS, type EnemyDef } from '../data/enemies';
import { ITEMS } from '../data/items';
import type { Perk } from '../data/shards';
import { SKILLS, type Element, type Fx, type Skill } from '../data/skills';
import { addItem, heroAffinities, heroPerks, heroStats, type GameState, type Hero } from './state';

export interface Status {
  poison?: boolean;
  sleep?: number;
  atkUp?: number;
  defUp?: number;
}

export interface Unit {
  side: 'hero' | 'enemy';
  /** index within its side */
  idx: number;
  id: string;
  name: string;
  hp: number;
  mhp: number;
  mp: number;
  mmp: number;
  atk: number;
  def: number;
  mag: number;
  spd: number;
  weak: Element[];
  resist: Element[];
  status: Status;
  defending: boolean;
  hero?: Hero;
  enemy?: EnemyDef;
  stolen?: boolean;
  /** boss phases passed so far (EnemyDef.phases) */
  phase?: number;
  moves?: [string, number][];
  charge?: EnemyDef['charge'];
  /** gathering a wind-up attack: it lands on this unit's next turn */
  charging?: boolean;
  /** elements this unit deals 25% more of (shard affinity) */
  boost?: Element[];
  /** attuned to a shard: plain attacks pull harder toward the Dawn */
  attuned?: boolean;
  /** Gale Shard capstone: gets back up once */
  secondWind?: boolean;
  /** Dusk Shard capstone: plain attacks drink a quarter of the damage dealt */
  umbra?: boolean;
  /** shard capstone passives (Resonance), read where they apply */
  perks?: Perk[];
  /** Quickcast: the first skill this battle is still free */
  quickcast?: boolean;
}

export type Action =
  | { kind: 'attack'; target: number }
  | { kind: 'skill'; skill: string; target: number }
  | { kind: 'item'; item: string; target: number }
  | { kind: 'defend' }
  | { kind: 'run' }
  /** an enemy spends its turn winding up its charge attack */
  | { kind: 'charge' }
  /** this hero's turn goes to a Dawn Art started by hero `by` */
  | { kind: 'assist'; by: number };

export type Ev =
  | { t: 'act'; side: Unit['side']; idx: number; label: string; fx: Fx | 'attack' | 'item' | 'defend'; targets: { side: Unit['side']; idx: number }[] }
  | { t: 'dmg'; side: Unit['side']; idx: number; amount: number; hp: number; crit?: boolean; weak?: boolean; resist?: boolean }
  | { t: 'miss'; side: Unit['side']; idx: number }
  | { t: 'heal'; side: Unit['side']; idx: number; amount: number; hp: number }
  | { t: 'mp'; side: Unit['side']; idx: number; amount: number; mp: number }
  | { t: 'spend'; side: Unit['side']; idx: number; mp: number }
  | { t: 'ko'; side: Unit['side']; idx: number }
  | { t: 'revive'; side: Unit['side']; idx: number; hp: number }
  | { t: 'status'; side: Unit['side']; idx: number; status: keyof Status | 'cure'; on: boolean }
  | { t: 'msg'; text: string }
  | { t: 'escape' }
  | { t: 'fail'; text: string }
  | { t: 'tide'; tide: number; from: number };

export interface Battle {
  heroes: Unit[];
  enemies: Unit[];
  boss: boolean;
  canRun: boolean;
  over: null | 'win' | 'lose' | 'escape';
  rand: () => number;
  round: number;
  /** the Dawn Tide, -100 (Dusk) .. 100 (Dawn) */
  tide: number;
  /** Guardian Wind (Gale Shard on Tobin): the first hero to fall this battle gets back up */
  guardian?: boolean;
}

// ------------------------------------------------------------------ the Dawn Tide

export type TidePhase = 'dawn' | 'dusk' | 'twilight';
export const TIDE_PHASE = 50;
export const tidePhase = (v: number): TidePhase => (v >= TIDE_PHASE ? 'dawn' : v <= -TIDE_PHASE ? 'dusk' : 'twilight');

/** How far actions move the Tide. */
export const TIDE = {
  heroAttack: 4,
  attunedAttack: 8,
  enemyAttack: -6,
  light: 12,
  shadow: -12,
  support: 6,
  enemyDown: 8,
  heroDown: -12,
  kindle: 30,
};

function shiftTide(b: Battle, d: number, evs: Ev[]) {
  if (!d) return;
  const from = b.tide;
  b.tide = Math.max(-100, Math.min(100, b.tide + d));
  if (b.tide !== from) evs.push({ t: 'tide', tide: b.tide, from });
}

/** Damage/heal multiplier the Tide gives a unit's action. */
function tideMul(b: Battle, a: Unit, el?: Element) {
  const p = tidePhase(b.tide);
  let m = 1;
  if (a.side === 'hero') {
    if (p === 'dawn') m *= 1.2;
    if (p === 'dusk' && el === 'dark') m *= 1.3;
  } else {
    if (p === 'dusk') m *= 1.2;
    if (p === 'dawn') m *= 0.9;
  }
  if (el && a.boost?.includes(el)) m *= 1.25;
  return m;
}

/** Which way a skill pushes the Tide when used. */
export function skillTide(u: Unit, sk: Skill) {
  if (sk.push !== undefined) return sk.push;
  if (u.side === 'enemy' && u.enemy?.tide !== undefined) return u.enemy.tide;
  if (sk.element === 'fire' || sk.element === 'holy' || sk.kind === 'heal') return TIDE.light;
  if (sk.element === 'ice' || sk.element === 'dark') return TIDE.shadow;
  if (u.side === 'hero' && sk.kind === 'status' && sk.status !== 'poison' && sk.status !== 'sleep') return TIDE.support;
  if (u.side === 'enemy') return TIDE.enemyAttack / 2;
  return 0;
}

export function heroUnit(h: Hero, idx: number): Unit {
  const s = heroStats(h);
  const cls = CLASSES[h.id];
  return {
    side: 'hero',
    idx,
    id: h.id,
    name: cls.hero,
    hp: h.hp,
    mhp: s.hp,
    mp: h.mp,
    mmp: s.mp,
    atk: s.atk,
    def: s.def,
    mag: s.mag,
    spd: s.spd,
    weak: [],
    resist: heroAffinities(h),
    status: { poison: h.poison },
    defending: false,
    hero: h,
    boost: heroAffinities(h),
    attuned: !!h.attuned,
    secondWind: heroPerks(h).includes('secondWind'),
    umbra: heroPerks(h).includes('umbra'),
    perks: heroPerks(h),
    quickcast: heroPerks(h).includes('quickcast'),
  };
}

export function enemyUnits(troop: string): Unit[] {
  const ids = TROOPS[troop] ?? [troop];
  const counts: Record<string, number> = {};
  for (const id of ids) counts[id] = (counts[id] ?? 0) + 1;
  const seen: Record<string, number> = {};
  return ids.map((id, idx) => {
    const d = ENEMIES[id];
    seen[id] = (seen[id] ?? 0) + 1;
    const suffix = counts[id] > 1 ? ' ' + 'ABCDE'[seen[id] - 1] : '';
    return {
      side: 'enemy' as const,
      idx,
      id,
      name: d.name + suffix,
      hp: d.hp,
      mhp: d.hp,
      mp: 999,
      mmp: 999,
      atk: d.atk,
      def: d.def,
      mag: d.mag,
      spd: d.spd,
      weak: d.weak ?? [],
      resist: d.resist ?? [],
      moves: d.moves,
      charge: d.charge,
      phase: 0,
      status: {},
      defending: false,
      enemy: d,
    };
  });
}

export function startBattle(st: GameState, troop: string, rand: () => number = Math.random, opts: { tide?: number } = {}): Battle {
  const enemies = enemyUnits(troop);
  const boss = enemies.some((e) => e.enemy?.boss);
  const kindle = st.party.filter((h) => h.hp > 0 && heroPerks(h).includes('kindle')).length * TIDE.kindle;
  const tide = Math.max(-100, Math.min(100, (opts.tide ?? 0) + kindle));
  const guardian = st.party.some((h) => h.hp > 0 && heroPerks(h).includes('guardianWind'));
  return { heroes: st.party.map(heroUnit), enemies, boss, canRun: !boss, over: null, rand, round: 0, tide, guardian };
}

const alive = (u: Unit) => u.hp > 0;
export const canAct = (u: Unit) => alive(u) && !u.status.sleep;
const living = (us: Unit[]) => us.filter(alive);
const sideOf = (b: Battle, side: Unit['side']) => (side === 'hero' ? b.heroes : b.enemies);
const foesOf = (b: Battle, u: Unit) => (u.side === 'hero' ? b.enemies : b.heroes);
const friendsOf = (b: Battle, u: Unit) => (u.side === 'hero' ? b.heroes : b.enemies);
const hasPerk = (u: Unit, p: Perk) => !!u.perks?.includes(p);

function eff(u: Unit, stat: 'atk' | 'def') {
  // Last Light (Dusk Shard on Kael): below half HP, ATK and DEF +30%
  const last = hasPerk(u, 'lastLight') && u.hp > 0 && u.hp < u.mhp / 2 ? 1.3 : 1;
  if (stat === 'atk') return u.atk * (u.status.atkUp ? 1.4 : 1) * last;
  return u.def * (u.status.defUp ? 1.6 : 1) * last;
}

function elementMul(t: Unit, el?: Element) {
  if (!el || el === 'none') return { mul: 1, weak: false, resist: false };
  if (t.weak.includes(el)) return { mul: 1.6, weak: true, resist: false };
  if (t.resist.includes(el)) return { mul: 0.4, weak: false, resist: true };
  return { mul: 1, weak: false, resist: false };
}

/** Physical damage (power 1 = a plain attack). */
export function physDamage(b: Battle, a: Unit, t: Unit, power: number, el?: Element) {
  const missChance = 0.04 + Math.max(0, (t.spd - a.spd) * 0.004);
  if (b.rand() < missChance) return { miss: true as const };
  const critChance = a.id === 'vex' ? 0.15 : 0.06;
  const crit = b.rand() < critChance;
  const def = crit ? eff(t, 'def') * 0.5 : eff(t, 'def');
  let d = (eff(a, 'atk') * power - def / 3) * (0.88 + b.rand() * 0.12);
  // Shatter (Frost Shard on Vex): critical hits deal double instead of 1.6x
  if (crit) d *= hasPerk(a, 'shatter') ? 2 : 1.6;
  // Stillness (Frost Shard on Tobin): 20% less damage taken
  if (hasPerk(t, 'stillness')) d *= 0.8;
  const e = elementMul(t, el);
  d *= e.mul * tideMul(b, a, el);
  if (t.defending) d *= 0.5;
  return { miss: false as const, amount: Math.max(1, Math.round(d)), crit, weak: e.weak, resist: e.resist };
}

export function magicDamage(b: Battle, a: Unit, t: Unit, power: number, el?: Element) {
  let d = (power + a.mag * 1.1) * (0.9 + b.rand() * 0.1) - eff(t, 'def') * 0.2;
  const e = elementMul(t, el);
  d *= e.mul * tideMul(b, a, el);
  if (t.defending) d *= 0.7;
  if (hasPerk(t, 'stillness')) d *= 0.8;
  return { amount: Math.max(1, Math.round(d)), weak: e.weak, resist: e.resist };
}

function hurt(b: Battle, t: Unit, amount: number, evs: Ev[], extra: Partial<Extract<Ev, { t: 'dmg' }>> = {}) {
  t.hp = Math.max(0, t.hp - amount);
  evs.push({ t: 'dmg', side: t.side, idx: t.idx, amount, hp: t.hp, ...extra });
  if (t.status.sleep && b.rand() < 0.5) {
    t.status.sleep = 0;
    evs.push({ t: 'status', side: t.side, idx: t.idx, status: 'sleep', on: false });
  }
  if (t.hp <= 0) {
    t.status = {};
    evs.push({ t: 'ko', side: t.side, idx: t.idx });
    if (t.secondWind) {
      t.secondWind = false;
      t.hp = Math.max(1, Math.round(t.mhp * 0.25));
      evs.push({ t: 'msg', text: `${t.name} gets a second wind!` });
      evs.push({ t: 'revive', side: t.side, idx: t.idx, hp: t.hp });
      return;
    }
    if (t.side === 'hero' && b.guardian) {
      b.guardian = false;
      t.hp = Math.max(1, Math.round(t.mhp * 0.25));
      evs.push({ t: 'msg', text: `A guardian wind lifts ${t.name} back up!` });
      evs.push({ t: 'revive', side: t.side, idx: t.idx, hp: t.hp });
      return;
    }
    shiftTide(b, t.side === 'enemy' ? TIDE.enemyDown : TIDE.heroDown, evs);
  } else if (t.enemy?.phases) nextPhase(b, t, evs);
}

/** A boss that has fallen far enough moves on to its next phase(s). */
function nextPhase(b: Battle, t: Unit, evs: Ev[]) {
  const phases = t.enemy?.phases ?? [];
  while ((t.phase ?? 0) < phases.length && t.hp <= t.mhp * phases[t.phase ?? 0].below) {
    const p = phases[t.phase ?? 0];
    t.phase = (t.phase ?? 0) + 1;
    evs.push({ t: 'msg', text: p.text });
    if (p.moves) t.moves = p.moves;
    if (p.weak) t.weak = p.weak;
    if (p.resist) t.resist = p.resist;
    if (p.power) {
      t.atk = Math.round(t.atk * p.power);
      t.mag = Math.round(t.mag * p.power);
    }
    if (p.charge !== undefined) {
      t.charge = p.charge ?? undefined;
      t.charging = false;
    }
    if (p.push) shiftTide(b, p.push, evs);
  }
}

/** How much a heal restores: power plus MAG, more at Dawn, and with Vigil more at Dusk. */
export function healPower(b: Battle, u: Unit, power: number) {
  let m = 1;
  if (u.side === 'hero' && tidePhase(b.tide) === 'dawn') m *= 1.2;
  if (hasPerk(u, 'vigil') && tidePhase(b.tide) === 'dusk') m *= 1.5;
  return Math.round((power + u.mag) * m);
}

function gainMp(u: Unit, amount: number, evs: Ev[]) {
  const before = u.mp;
  u.mp = Math.min(u.mmp, u.mp + amount);
  if (u.mp !== before) evs.push({ t: 'mp', side: u.side, idx: u.idx, amount: u.mp - before, mp: u.mp });
}

function heal(t: Unit, amount: number, evs: Ev[]) {
  const before = t.hp;
  t.hp = Math.min(t.mhp, t.hp + amount);
  evs.push({ t: 'heal', side: t.side, idx: t.idx, amount: t.hp - before, hp: t.hp });
}

/** Pick targets for a skill/item: single targets retarget if the chosen one fell. */
function resolveTargets(b: Battle, u: Unit, target: Skill['target'], chosen: number): Unit[] {
  const foes = foesOf(b, u);
  const friends = friendsOf(b, u);
  switch (target) {
    case 'enemy': {
      const t = foes[chosen];
      if (t && alive(t)) return [t];
      const l = living(foes);
      return l.length ? [l[0]] : [];
    }
    case 'enemies':
      return living(foes);
    case 'ally': {
      const t = friends[chosen];
      if (t && alive(t)) return [t];
      return [];
    }
    case 'allies':
      return living(friends);
    case 'self':
      return [u];
    case 'deadAlly': {
      const t = friends[chosen];
      return t && !alive(t) ? [t] : [];
    }
  }
}

function applySkill(b: Battle, u: Unit, sk: Skill, chosen: number, evs: Ev[]) {
  if (sk.id === 'secondchance') {
    // raise every fallen ally first, so the heal reaches them too
    for (const t of friendsOf(b, u)) if (!alive(t)) tryStatus(b, t, 'revive', 1, evs);
  }
  const targets = resolveTargets(b, u, sk.target, chosen);
  evs.push({ t: 'act', side: u.side, idx: u.idx, label: sk.name, fx: sk.fx, targets: targets.map((t) => ({ side: t.side, idx: t.idx })) });
  if (!targets.length) {
    evs.push({ t: 'fail', text: 'But nothing happened.' });
    return;
  }
  for (const t of targets) {
    if (sk.kind === 'phys') {
      for (let h = 0; h < (sk.hits ?? 1); h++) {
        if (!alive(t)) break;
        const r = physDamage(b, u, t, sk.power, sk.element);
        if (r.miss) evs.push({ t: 'miss', side: t.side, idx: t.idx });
        else hurt(b, t, r.amount, evs, { crit: r.crit, weak: r.weak, resist: r.resist });
      }
      if (sk.status && alive(t)) tryStatus(b, t, sk.status, sk.chance ?? 1, evs);
      if (sk.id === 'siphon' && alive(u)) {
        const last = evs[evs.length - 1];
        if (last && last.t === 'dmg' && last.side === t.side) heal(u, Math.round(last.amount / 3), evs);
      }
    } else if (sk.kind === 'magic') {
      const r = magicDamage(b, u, t, sk.power, sk.element);
      hurt(b, t, r.amount, evs, { weak: r.weak, resist: r.resist });
      if (sk.id === 'drain' && alive(u)) heal(u, Math.round(r.amount / 2), evs);
      if (sk.id === 'lifetap') {
        const weakest = living(friendsOf(b, u)).sort((x, y) => x.hp / x.mhp - y.hp / y.mhp)[0];
        if (weakest) heal(weakest, r.amount, evs);
      }
      if (sk.status && alive(t)) tryStatus(b, t, sk.status, sk.chance ?? 1, evs);
    } else if (sk.kind === 'heal') {
      heal(t, healPower(b, u, sk.power), evs);
      if (sk.status) tryStatus(b, t, sk.status, sk.chance ?? 1, evs);
    } else if (sk.kind === 'status' && sk.status) {
      tryStatus(b, t, sk.status, sk.chance ?? 1, evs);
      if (sk.id === 'tailwind') tryStatus(b, t, 'defUp', 1, evs);
    } else if (sk.id === 'steal') {
      const item = t.enemy?.steal;
      if (!item || t.stolen) evs.push({ t: 'fail', text: 'Nothing to steal.' });
      else if (b.rand() < 0.55) {
        t.stolen = true;
        stolenItems.push(item);
        evs.push({ t: 'msg', text: `Stole ${ITEMS[item]?.name ?? item}!` });
      } else evs.push({ t: 'fail', text: 'Couldn\'t steal anything.' });
    } else if (sk.id === 'smoke') {
      if (b.canRun) {
        b.over = 'escape';
        evs.push({ t: 'escape' });
      } else evs.push({ t: 'fail', text: 'There is no escape!' });
    }
  }
}

/** Items stolen this battle; the scene adds them to the inventory. */
let stolenItems: string[] = [];
export const takeStolen = () => {
  const s = stolenItems;
  stolenItems = [];
  return s;
};

/** `quiet`: a side effect (Smolder) that says nothing when it doesn't land */
function tryStatus(b: Battle, t: Unit, status: NonNullable<Skill['status']>, chance: number, evs: Ev[], quiet = false) {
  if (status === 'cure') {
    t.status.poison = false;
    t.status.sleep = 0;
    evs.push({ t: 'status', side: t.side, idx: t.idx, status: 'cure', on: true });
    return;
  }
  if (status === 'revive') {
    t.hp = Math.max(1, Math.round(t.mhp * 0.4));
    evs.push({ t: 'revive', side: t.side, idx: t.idx, hp: t.hp });
    return;
  }
  if (status === 'atkUp' || status === 'defUp') {
    t.status[status] = 4;
    evs.push({ t: 'status', side: t.side, idx: t.idx, status, on: true });
    return;
  }
  if (status === 'sleep' && t.enemy?.boss) {
    evs.push({ t: 'miss', side: t.side, idx: t.idx });
    return;
  }
  if (b.rand() >= chance) {
    if (!quiet) evs.push({ t: 'miss', side: t.side, idx: t.idx });
    return;
  }
  if (status === 'poison') t.status.poison = true;
  if (status === 'sleep') t.status.sleep = 2 + Math.floor(b.rand() * 2);
  evs.push({ t: 'status', side: t.side, idx: t.idx, status, on: true });
}

function useItem(b: Battle, st: GameState, u: Unit, itemId: string, chosen: number, evs: Ev[]) {
  const it = ITEMS[itemId];
  if (!it || !st.inv[itemId]) {
    evs.push({ t: 'fail', text: 'Nothing left to use.' });
    return;
  }
  addItem(st, itemId, -1);
  const fx = it.effect ?? {};
  if (fx.damage) {
    const targets = living(b.enemies);
    evs.push({ t: 'act', side: u.side, idx: u.idx, label: it.name, fx: fx.element === 'fire' ? 'fire' : fx.element === 'holy' ? 'holy' : fx.element === 'ice' ? 'ice' : 'slash', targets: targets.map((t) => ({ side: t.side, idx: t.idx })) });
    for (const t of targets) {
      const e = elementMul(t, fx.element);
      hurt(b, t, Math.round(fx.damage * e.mul * (0.9 + b.rand() * 0.2)), evs, { weak: e.weak, resist: e.resist });
    }
    if (fx.element === 'fire' || fx.element === 'holy') shiftTide(b, TIDE.light, evs);
    return;
  }
  if (fx.escape) {
    evs.push({ t: 'act', side: u.side, idx: u.idx, label: it.name, fx: 'smoke', targets: [] });
    if (b.canRun) {
      b.over = 'escape';
      evs.push({ t: 'escape' });
    } else evs.push({ t: 'fail', text: 'There is no escape!' });
    return;
  }
  const t = b.heroes[chosen];
  evs.push({ t: 'act', side: u.side, idx: u.idx, label: it.name, fx: 'item', targets: t ? [{ side: t.side, idx: t.idx }] : [] });
  if (!t) return;
  if (fx.revive) {
    if (alive(t)) evs.push({ t: 'fail', text: 'It had no effect.' });
    else {
      t.hp = Math.max(1, Math.round(t.mhp * fx.revive));
      evs.push({ t: 'revive', side: t.side, idx: t.idx, hp: t.hp });
    }
    return;
  }
  if (!alive(t)) {
    evs.push({ t: 'fail', text: 'It had no effect.' });
    return;
  }
  if (fx.hp) heal(t, fx.hp, evs);
  if (fx.mp) {
    const before = t.mp;
    t.mp = Math.min(t.mmp, t.mp + fx.mp);
    evs.push({ t: 'mp', side: t.side, idx: t.idx, amount: t.mp - before, mp: t.mp });
  }
  if (fx.cure) tryStatus(b, t, 'cure', 1, evs);
}

function enemyAction(b: Battle, u: Unit): Action {
  const anyHero = () => {
    const targets = living(b.heroes);
    return targets.length ? targets[Math.floor(b.rand() * targets.length)].idx : 0;
  };
  if (u.charge) {
    if (u.charging) return { kind: 'skill', skill: u.charge.skill, target: anyHero() };
    if (b.round % u.charge.every === 0) return { kind: 'charge' };
  }
  const moves = u.moves ?? u.enemy?.moves ?? [['attack', 1]];
  const total = moves.reduce((s, [, w]) => s + w, 0);
  let r = b.rand() * total;
  let pick = moves[0][0];
  for (const [m, w] of moves) {
    r -= w;
    if (r <= 0) {
      pick = m;
      break;
    }
  }
  const target = anyHero();
  if (pick === 'attack') return { kind: 'attack', target };
  return { kind: 'skill', skill: pick, target };
}

/** Plays one round. `actions[i]` is hero i's action (ignored if they can't act). */
export function runRound(b: Battle, st: GameState, actions: (Action | undefined)[]): Ev[] {
  const evs: Ev[] = [];
  b.round++;
  for (const u of [...b.heroes, ...b.enemies]) u.defending = false;
  // defending takes effect before anyone moves
  b.heroes.forEach((u, i) => {
    if (canAct(u) && actions[i]?.kind === 'defend') u.defending = true;
  });

  type Turn = { u: Unit; a: Action; init: number };
  const turns: Turn[] = [];
  b.heroes.forEach((u, i) => {
    const a = actions[i];
    if (canAct(u) && a) turns.push({ u, a, init: u.spd * (0.8 + b.rand() * 0.4) + (a.kind === 'defend' ? 100 : 0) + (b.round === 1 && hasPerk(u, 'vanguard') ? 1000 : 0) });
  });
  for (const u of b.enemies) if (canAct(u)) turns.push({ u, a: enemyAction(b, u), init: u.spd * (0.8 + b.rand() * 0.4) });
  // sleepers lose their turn but count down
  for (const u of [...b.heroes, ...b.enemies]) {
    if (alive(u) && u.status.sleep) {
      u.status.sleep--;
      if (u.status.sleep <= 0) {
        u.status.sleep = 0;
        evs.push({ t: 'status', side: u.side, idx: u.idx, status: 'sleep', on: false });
      } else evs.push({ t: 'msg', text: `${u.name} is fast asleep.` });
    }
  }
  turns.sort((x, y) => y.init - x.init);

  // running away is decided first, as in the classics
  const runner = turns.find((t) => t.u.side === 'hero' && t.a.kind === 'run');
  if (runner) {
    evs.push({ t: 'act', side: 'hero', idx: runner.u.idx, label: 'Run', fx: 'smoke', targets: [] });
    if (!b.canRun) evs.push({ t: 'fail', text: 'There is no escape!' });
    else {
      const hs = living(b.heroes);
      const es = living(b.enemies);
      const hsp = hs.reduce((s, u) => s + u.spd, 0) / Math.max(1, hs.length);
      const esp = es.reduce((s, u) => s + u.spd, 0) / Math.max(1, es.length);
      const chance = Math.min(0.95, Math.max(0.25, 0.55 + (hsp - esp) * 0.03 + b.round * 0.05));
      if (b.rand() < chance) {
        b.over = 'escape';
        evs.push({ t: 'escape' });
        return evs;
      }
      evs.push({ t: 'fail', text: 'Couldn\'t get away!' });
    }
  }

  for (const { u, a } of turns) {
    if (b.over) break;
    if (!canAct(u)) continue;
    if (a.kind === 'run' || a.kind === 'assist') continue;
    if (a.kind === 'charge') {
      if (!u.charge) continue;
      u.charging = true;
      evs.push({ t: 'act', side: u.side, idx: u.idx, label: '', fx: 'defend', targets: [] });
      evs.push({ t: 'msg', text: u.charge.text });
      continue;
    }
    if (a.kind === 'defend') {
      evs.push({ t: 'act', side: u.side, idx: u.idx, label: 'Defend', fx: 'defend', targets: [] });
      continue;
    }
    if (a.kind === 'attack') {
      const ts = resolveTargets(b, u, 'enemy', a.target);
      if (!ts.length) continue;
      const t = ts[0];
      evs.push({ t: 'act', side: u.side, idx: u.idx, label: '', fx: 'attack', targets: [{ side: t.side, idx: t.idx }] });
      const r = physDamage(b, u, t, 1);
      if (r.miss) evs.push({ t: 'miss', side: t.side, idx: t.idx });
      else {
        hurt(b, t, r.amount, evs, { crit: r.crit, weak: r.weak, resist: r.resist });
        if (u.umbra && alive(u)) heal(u, Math.max(1, Math.round(r.amount / 4)), evs);
        if (hasPerk(u, 'smolder') && alive(t) && !t.enemy?.boss && !t.status.poison) tryStatus(b, t, 'poison', 0.3, evs, true);
      }
      const push = u.side === 'enemy' ? (u.enemy?.tide ?? TIDE.enemyAttack) : u.attuned ? TIDE.attunedAttack : TIDE.heroAttack;
      shiftTide(b, push, evs);
    } else if (a.kind === 'skill') {
      const sk = SKILLS[a.skill];
      if (!sk) continue;
      // a wound-up attack lands now
      if (u.charging && a.skill === u.charge?.skill) u.charging = false;
      if (u.side === 'hero') {
        if (sk.tide && tidePhase(b.tide) !== sk.tide) {
          evs.push({ t: 'act', side: u.side, idx: u.idx, label: sk.name, fx: 'defend', targets: [] });
          evs.push({ t: 'fail', text: sk.tide === 'dawn' ? 'The Tide has turned from the Dawn.' : 'The Tide has turned from the Dusk.' });
          continue;
        }
        const cost = skillCost(b, sk, u);
        const partner = sk.pair ? artPartner(b, u, sk) : undefined;
        if (sk.pair && (!partner || !canAct(partner) || partner.mp < cost)) {
          evs.push({ t: 'act', side: u.side, idx: u.idx, label: sk.name, fx: 'defend', targets: [] });
          evs.push({ t: 'fail', text: partner && alive(partner) && partner.mp < cost ? 'Not enough MP.' : `${partner?.name ?? 'The partner'} can't join in!` });
          continue;
        }
        if (u.mp < cost) {
          evs.push({ t: 'act', side: u.side, idx: u.idx, label: sk.name, fx: 'defend', targets: [] });
          evs.push({ t: 'fail', text: 'Not enough MP.' });
          continue;
        }
        u.mp -= cost;
        if (u.quickcast && sk.mp > 0 && !sk.pair) u.quickcast = false;
        evs.push({ t: 'spend', side: u.side, idx: u.idx, mp: u.mp });
        if (partner) {
          partner.mp -= cost;
          evs.push({ t: 'spend', side: partner.side, idx: partner.idx, mp: partner.mp });
          // the pair strikes with the better of their two arms
          applySkill(b, { ...u, atk: Math.max(u.atk, partner.atk), mag: Math.max(u.mag, partner.mag), status: { ...u.status, atkUp: u.status.atkUp || partner.status.atkUp } }, sk, a.target, evs);
          shiftTide(b, -b.tide, evs);
          checkOver(b);
          continue;
        }
      }
      applySkill(b, u, sk, a.target, evs);
      // a Shard Art spends the Tide it needed; anything else pushes it
      if (sk.tide) shiftTide(b, -b.tide, evs);
      else shiftTide(b, skillTide(u, sk) * (sk.kind === 'heal' && hasPerk(u, 'hearthlight') ? 2 : 1), evs);
    } else if (a.kind === 'item') {
      useItem(b, st, u, a.item, a.target, evs);
    }
    checkOver(b);
  }

  // end of round: poison and countdowns
  if (!b.over) {
    for (const u of [...b.heroes, ...b.enemies]) {
      if (!alive(u)) continue;
      if (u.status.poison) {
        const d = Math.max(1, Math.round(u.mhp / (u.enemy?.boss ? 40 : 12)));
        evs.push({ t: 'msg', text: `${u.name} is hurt by poison.` });
        hurt(b, u, d, evs);
      }
      if (hasPerk(u, 'moonMind')) gainMp(u, 2, evs);
      // Wellspring (Tide Shard on Tobin): 3 MP a round; Undercurrent (Tide Shard on Kael): 5% of max HP a round
      if (hasPerk(u, 'wellspring')) gainMp(u, 3, evs);
      if (hasPerk(u, 'undercurrent') && u.hp < u.mhp) {
        const amount = Math.min(u.mhp - u.hp, Math.max(1, Math.round(u.mhp * 0.05)));
        u.hp += amount;
        evs.push({ t: 'heal', side: u.side, idx: u.idx, amount, hp: u.hp });
      }
      for (const k of ['atkUp', 'defUp'] as const) {
        if (u.status[k]) {
          u.status[k]!--;
          if (!u.status[k]) evs.push({ t: 'status', side: u.side, idx: u.idx, status: k, on: false });
        }
      }
    }
    checkOver(b);
  }
  syncHeroes(b);
  return evs;
}

/** MP a hero pays for a skill: shadow skills cost half at Dusk; Pyre Mind takes 2 off fire; Quickcast makes the first one free. */
export function skillCost(b: Battle, sk: Skill, u?: Unit) {
  if (u?.quickcast && !sk.pair) return 0;
  let mp = sk.mp;
  if (sk.element === 'dark' && tidePhase(b.tide) === 'dusk') mp = Math.ceil(mp / 2);
  if (u && sk.element === 'fire' && hasPerk(u, 'pyreMind')) mp = Math.max(0, mp - 2);
  if (u && sk.element === 'ice' && hasPerk(u, 'rimeMind')) mp = Math.max(0, mp - 2);
  return mp;
}

/** The other hero of a Dawn Art. */
export function artPartner(b: Battle, u: Unit, sk: Skill): Unit | undefined {
  if (!sk.pair) return undefined;
  const other = sk.pair[0] === u.id ? sk.pair[1] : sk.pair[0];
  return b.heroes.find((h) => h.id === other);
}

/** Can a hero use this skill right now (Tide phase and MP; a Dawn Art also needs its partner ready)? */
export function canUseSkill(b: Battle, u: Unit, sk: Skill) {
  if (sk.fieldOnly) return false;
  if (sk.tide && tidePhase(b.tide) !== sk.tide) return false;
  if (sk.pair) {
    const p = artPartner(b, u, sk);
    if (!p || !canAct(p) || p.mp < skillCost(b, sk)) return false;
  }
  return u.mp >= skillCost(b, sk, u);
}

function checkOver(b: Battle) {
  if (b.over) return;
  if (!living(b.enemies).length) b.over = 'win';
  else if (!living(b.heroes).length) b.over = 'lose';
}

/** Copy HP/MP/poison back to the saved heroes. */
export function syncHeroes(b: Battle) {
  for (const u of b.heroes) {
    if (!u.hero) continue;
    u.hero.hp = u.hp;
    u.hero.mp = u.mp;
    u.hero.poison = !!u.status.poison;
  }
}

export function rewards(b: Battle) {
  let xp = 0;
  let gold = 0;
  const drops: string[] = [];
  for (const e of b.enemies) {
    const d = e.enemy!;
    xp += d.xp;
    gold += d.gold;
    if (d.drop && b.rand() < d.drop[1]) drops.push(d.drop[0]);
  }
  return { xp, gold, drops };
}

export const unitOf = (b: Battle, side: Unit['side'], idx: number) => sideOf(b, side)[idx];
