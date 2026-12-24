/**
 * Turn-based battle rules (pure TS, no Phaser). Each round the player picks an action for every
 * hero who can act; then everyone acts in speed order. `runRound` mutates the battle and returns
 * the events in order, which the battle scene animates.
 */
import { CLASSES } from '../data/classes';
import { ENEMIES, TROOPS, type EnemyDef } from '../data/enemies';
import { ITEMS } from '../data/items';
import type { Perk } from '../data/shards';
import { PAIRS, skillFor } from '../data/bonds';
import { shiftTint, SKILLS, type Element, type Fx, type Skill } from '../data/skills';
import { mechAction, mechEcho, mechAfterTurn, mechRoundEnd, mechSoak, mechState, mechStunned, mechSwap, type MechState } from './bossmech';
import { CARRY_MOST, keepTide, openingTide } from './night';
import { ABSORB, edge, guard, HARVEST, mend } from './smallrules';
import { addItem, heroAffinities, heroPerks, heroStats, type GameState, type Hero } from './state';

export interface Status {
  poison?: boolean;
  /** a boss shakes poison off: rounds it still has to run (missing: until cured) */
  poisonLeft?: number;
  sleep?: number;
  atkUp?: number;
  /** rounds of Ward left: takes WARD_CUT less from every hit */
  defUp?: number;
  /** rounds of Frost Ward left: takes FROST_WARD_CUT less instead (it outweighs Ward, the two don't add up) */
  frostUp?: number;
  /** falls when this runs out, unless cured first */
  doom?: number;
  /** held in chains for this many rounds: can't act (bossmech.ts `bind`) */
  bound?: number;
  /** singled out: a foe's next blow is for this hero (bossmech.ts `mark`) */
  marked?: boolean;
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
  /** its last two picks from `moves`, newest first */
  recent?: string[];
  charge?: EnemyDef['charge'];
  /** gathering a wind-up attack: it lands on this unit's next turn */
  charging?: boolean;
  /** the wind-up it began, which lands even if a new phase has brought another since, or none */
  winding?: EnemyDef['charge'];
  /** a hero a boss has swallowed (bossmech.ts `swallow`): can't act, and nobody can reach them */
  inside?: boolean;
  /** boss mechanics (EnemyDef.mech) and where they stand, see bossmech.ts */
  m?: MechState;
  /** chapter 7 boss mechanics, as they stand now (a phase can swap them) */
  summon?: EnemyDef['summon'];
  shellDef?: EnemyDef['shell'];
  stanceDef?: EnemyDef['stance'];
  shift?: EnemyDef['shift'];
  /** hits left before its shell breaks (0 or missing = no shell) */
  shell?: number;
  /** the round its shell grows back */
  shellAt?: number;
  /** its shell just broke: loses its turn and takes 40% more until then */
  reeling?: boolean;
  /** the stance it holds this round */
  stance?: 'blades' | 'mirror';
  stances?: number;
  shiftAt?: number;
  /** a twin that fell: rounds until it gets back up */
  downFor?: number;
  /** a helper that has not been called yet */
  reserve?: boolean;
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
  /** the share of damage late armour takes off every hit (Item.cut) */
  cut?: number;
  /** gifts of gear that work once a battle and are used up */
  spent?: Perk[];
  /** a boss Slumber has made falter: it loses its next turn, so a wind-up lands later. Once a battle (`lulled`) */
  drowsy?: boolean;
  lulled?: boolean;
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
  /** `left`: rounds a doom still has to run (with `on: false` it ticked down, and 0 is the end) */
  | { t: 'status'; side: Unit['side']; idx: number; status: keyof Status | 'cure'; on: boolean; left?: number }
  /** `long`: says what a boss just did (a wind-up, a stance, a new phase), so it stays up longer. It never says how to beat it. */
  | { t: 'msg'; text: string; long?: true }
  /** `foe`: the enemy ran, not the party */
  | { t: 'escape'; foe?: string }
  /** a called helper steps in */
  | { t: 'join'; idx: number; hp: number }
  /** a boss's shell, stance or weak spot changed: redraw its icons */
  | { t: 'guard'; idx: number }
  /** a foe changes colour: its weak spot has moved */
  | { t: 'look'; idx: number; tint: number }
  /** a foe has learned to resist an element (bossmech.ts `adapt`): it is wrapped in that element's light */
  | { t: 'learn'; idx: number; element: Element }
  /** a boss has swallowed a hero, or let them go again (bossmech.ts `swallow`) */
  | { t: 'swallow'; idx: number; by: number; on: boolean }
  /** a town has lit its lamps for the party (the last battle) */
  | { t: 'light'; town: string }
  | { t: 'fail'; text: string }
  | { t: 'tide'; tide: number; from: number };

export interface Battle {
  heroes: Unit[];
  enemies: Unit[];
  boss: boolean;
  canRun: boolean;
  /** items stolen so far: the party's once the battle is won or fled (`takeStolen`) */
  stolen: string[];
  over: null | 'win' | 'lose' | 'escape';
  rand: () => number;
  round: number;
  /** the Dawn Tide, -100 (Dusk) .. 100 (Dawn) */
  tide: number;
  /** Guardian Wind (Gale Shard on Tobin): the first hero to fall this battle gets back up */
  guardian?: boolean;
  /** Dawn Arts as strong as each pair's Bond makes them; read them through `battleSkill` */
  arts?: Record<string, Skill>;
  /** lines said as the battle opens (a boss's shell, or where its weak spot starts) */
  opening?: string[];
  /** Dawn Arts already used: the first time each battle a pair's Art leaves the partner's own turn free */
  joined?: string[];
  /** the orders given so far this round (orders.ts `Round`), so a skill can say why it no longer fits beside them */
  plan?: (Action | undefined)[];
  /** a random fight: the Tide it ends on is where the next one here begins (night.ts) */
  roam?: string;
  /** the last battle: towns that have still to light their lamps (bossmech.ts `LIGHTS`) */
  lights?: string[];
  /** a fight the story means to be lost: it is over after this many rounds, with this line */
  ends?: { after: number; text: string };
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

/** How far the Tide can sink: with Everlight (Dawnbringer) on someone standing, not quite to the Dusk. */
const lowTide = (heroes: Unit[]) => (heroes.some((h) => h.hp > 0 && h.perks?.includes('everlight')) ? TIDE_EVERLIGHT : -100);
const TIDE_EVERLIGHT = -49;

function shiftTide(b: Battle, d: number, evs: Ev[]) {
  if (!d) return;
  const from = b.tide;
  b.tide = Math.max(lowTide(b.heroes), Math.min(100, b.tide + d));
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
  if (el && a.boost?.includes(el)) m *= hasPerk(a, 'mastery') ? 1.5 : 1.25;
  return m;
}

/** Which way a skill pushes the Tide when used. */
export function skillTide(u: Unit, sk: Skill) {
  // a foe answering with a hero's skill (`echo`) doesn't pull the Tide to the Dawn for it as they would
  if (sk.push !== undefined && !(u.side === 'enemy' && sk.push > 0)) return sk.push;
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
    cut: ITEMS[h.equip.armor ?? '']?.cut,
  };
}

export function enemyUnits(troop: string): Unit[] {
  const front = TROOPS[troop] ?? [troop];
  // helpers a boss can call wait at the back of the list, with 0 HP, until it does
  const calls = front.flatMap((id) => [ENEMIES[id]?.summon, ...(ENEMIES[id]?.phases ?? []).map((p) => p.summon)]).filter((s) => !!s);
  const most: Record<string, number> = {};
  for (const s of calls) most[s!.id] = Math.max(most[s!.id] ?? 0, s!.n);
  const ids = [...front, ...Object.entries(most).flatMap(([id, n]) => Array<string>(n).fill(id))];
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
      hp: idx < front.length ? d.hp : 0,
      ...(idx < front.length ? {} : { reserve: true }),
      mhp: d.hp,
      mp: 999,
      mmp: 999,
      atk: d.atk,
      def: d.def,
      mag: d.mag,
      spd: d.spd,
      weak: d.weak ?? [],
      resist: d.resist ?? [],
      charge: d.charge,
      m: mechState(d.mech),
      phase: 0,
      summon: d.summon,
      shellDef: d.shell,
      shell: d.shell?.hits,
      stanceDef: d.stance,
      ...(d.stance?.first && d.stance.kind !== 'both' ? { stance: d.stance.kind } : {}),
      shift: d.shift,
      ...(d.shift ? { weak: d.shift.cycle[0].weak, resist: d.shift.cycle[0].resist, shiftAt: 0 } : {}),
      status: {},
      defending: false,
      enemy: d,
    };
  });
}

/** A boss met again as a memory, long after its day: how much stronger than it was (see src/data/memories.ts). */
export interface Memory {
  /** its HP, and its ATK and MAG, times this */
  hp: number;
  power: number;
  /** what it is worth in XP. It leaves nothing behind: no gold, no finds, nothing to steal */
  xp: number;
}
/** At least this tough and this quick, like the foes at the end of the story. */
const MEMORY_DEF = 44;
const MEMORY_SPD = 22;
function remembered(us: Unit[], m: Memory): Unit[] {
  const front = us.filter((u) => !u.reserve).length;
  return us.map((u) => ({
    ...u,
    hp: Math.round(u.hp * m.hp),
    mhp: Math.round(u.mhp * m.hp),
    atk: Math.round(u.atk * m.power),
    mag: Math.round(u.mag * m.power),
    def: Math.max(u.def, MEMORY_DEF),
    spd: Math.max(u.spd, MEMORY_SPD),
    enemy: { ...u.enemy!, xp: u.reserve ? 0 : Math.round(m.xp / front), gold: 0, drop: undefined, steal: undefined },
  }));
}

export function startBattle(st: GameState, troop: string, rand: () => number = Math.random, opts: { tide?: number; lights?: string[]; noRun?: boolean; roam?: string; memory?: Memory; ends?: Battle['ends'] } = {}): Battle {
  const enemies = opts.memory ? remembered(enemyUnits(troop), opts.memory) : enemyUnits(troop);
  const boss = enemies.some((e) => e.enemy?.boss);
  const kindle = st.party.filter((h) => h.hp > 0 && heroPerks(h).includes('kindle')).length * TIDE.kindle;
  // a random fight has to earn its Dawn, whatever was carried over and kindled before it
  const from = opts.tide ?? (opts.roam !== undefined ? openingTide(st, opts.roam) : 0);
  const tide = Math.max(lowTide(st.party.map(heroUnit)), Math.min(opts.roam !== undefined && opts.tide === undefined ? CARRY_MOST : 100, from + kindle));
  const guardian = st.party.some((h) => h.hp > 0 && heroPerks(h).includes('guardianWind'));
  // (two of a kind say it once)
  const opening = [...new Set(enemies.flatMap((e) => (e.hp > 0 ? [...(e.shell && e.shellDef ? [e.shellDef.text] : []), ...(e.stance && e.stanceDef ? [e.stanceDef[e.stance]!] : []), ...(e.shift ? [e.shift.cycle[0].text] : [])] : [])))];
  const heroes = st.party.map(heroUnit);
  const bell = heroes.some((h) => alive(h) && hasPerk(h, 'wardbell'));
  for (const h of heroes.filter(alive)) {
    if (bell) h.status.defUp = 4;
    if (hasPerk(h, 'warcry')) h.status.atkUp = 4;
  }
  return { heroes, enemies, boss, canRun: !boss && !opts.noRun, stolen: [], over: null, rand, round: 0, tide, guardian, opening, arts: Object.fromEntries(PAIRS.map((p) => [p.art, skillFor(st, p.art)])), ...(opts.lights ? { lights: [...opts.lights] } : {}), ...(opts.roam !== undefined ? { roam: opts.roam } : {}), ...(opts.ends ? { ends: opts.ends } : {}) };
}

/** A skill as it works in this battle: a Dawn Art has its pair's Bond behind it. */
export const battleSkill = (b: Battle, id: string): Skill => b.arts?.[id] ?? SKILLS[id];

const alive = (u: Unit) => u.hp > 0;
/** standing where friend and foe can reach them */
const here = (u: Unit) => alive(u) && !u.inside;
/** can be aimed at: standing, and not inside a boss */
export const reach = here;
/** How a foe looks: 0 well, 1 hurt (under half its HP), 2 badly hurt (under a quarter). The only sign of its health there is. */
export const wounds = (hp: number, mhp: number): 0 | 1 | 2 => (hp <= 0 || hp >= mhp / 2 ? 0 : hp >= mhp / 4 ? 1 : 2);
export const WOUND_WORD = ['', ' (hurt)', ' (badly hurt)'];
/** the colour a hurt foe is dimmed by: grey, so it can't be taken for a weak spot's colour */
export const WOUND_TINT = [0xffffff, 0xd2ccd2, 0xa49ea8];
export const canAct = (u: Unit) => here(u) && !u.status.sleep && !u.status.bound;
const living = (us: Unit[]) => us.filter(alive);
const reachable = (us: Unit[]) => us.filter(here);
const sideOf = (b: Battle, side: Unit['side']) => (side === 'hero' ? b.heroes : b.enemies);
const foesOf = (b: Battle, u: Unit) => (u.side === 'hero' ? b.enemies : b.heroes);
const friendsOf = (b: Battle, u: Unit) => (u.side === 'hero' ? b.heroes : b.enemies);
const hasPerk = (u: Unit, p: Perk) => !!u.perks?.includes(p);
/** A gift that works once a battle: true the first time it is asked for. */
function once(u: Unit, p: Perk) {
  if (!hasPerk(u, p) || u.spent?.includes(p)) return false;
  u.spent = [...(u.spent ?? []), p];
  return true;
}

/** Ward (status `defUp`, from Ward and every skill like it): the share of each hit it takes off, blow or spell. */
export const WARD_CUT = 0.25;
/** The same for Frost Ward (`frostUp`), which costs more. Under both, only this one counts; Ward takes over if it outlasts it. */
export const FROST_WARD_CUT = 0.4;
const wardCut = (t: Unit) => (t.status.frostUp ? FROST_WARD_CUT : t.status.defUp ? WARD_CUT : 0);

/**
 * Standing cuts to damage taken: Ward, Stillness (Frost Shard on Tobin, 20%) and what late armour takes off (`cut`). Every cut multiplies with the
 * others and with Defend, a resisted element and the Tide, so each takes its share of what is left and no pile
 * of them reaches zero.
 */
const guardMul = (t: Unit) => (1 - wardCut(t)) * (hasPerk(t, 'stillness') ? 0.8 : 1) * (1 - (t.cut ?? 0));

function eff(u: Unit, stat: 'atk' | 'def') {
  // Last Light (Dusk Shard on Kael): below half HP, ATK and DEF +30%
  const last = hasPerk(u, 'lastLight') && u.hp > 0 && u.hp < u.mhp / 2 ? 1.3 : 1;
  if (stat === 'atk') return u.atk * (u.status.atkUp ? 1.4 : 1) * last;
  return u.def * last;
}

function elementMul(t: Unit, el?: Element, a?: Unit) {
  if (!el || el === 'none') return { mul: 1, weak: false, resist: false };
  if (t.weak.includes(el)) return { mul: 1.6, weak: true, resist: false };
  // First Spark (Lyra's own gift): nothing resists her
  if (t.resist.includes(el) && !(a && hasPerk(a, 'firstSpark'))) return { mul: 0.4, weak: false, resist: true };
  return { mul: 1, weak: false, resist: false };
}

/** However quick someone is, half of the blows still land. */
export const MOST_DODGE = 0.5;

/** Physical damage (power 1 = a plain attack). */
export function physDamage(b: Battle, a: Unit, t: Unit, power: number, el?: Element) {
  const missChance = Math.min(MOST_DODGE, 0.04 + Math.max(0, (t.spd - a.spd) * 0.004));
  if (b.rand() < missChance) return { miss: true as const };
  const critChance = (a.id === 'vex' ? 0.15 : 0.06) + (hasPerk(a, 'keenEdge') ? 0.1 : 0);
  const crit = b.rand() < critChance || (hasPerk(a, 'opener') && !a.spent?.includes('opener'));
  const def = crit ? eff(t, 'def') * 0.5 : eff(t, 'def');
  let d = (eff(a, 'atk') * power - def / 3) * (0.88 + b.rand() * 0.12);
  // Shatter (Frost Shard on Vex): critical hits deal double instead of 1.6x
  if (crit) d *= hasPerk(a, 'shatter') ? 2 : 1.6;
  d *= guardMul(t) * guard(b, t, el) * edge(b, a, t, 'phys');
  const e = elementMul(t, el, a);
  d *= e.mul * tideMul(b, a, el);
  if (t.defending) d *= 0.5;
  return { miss: false as const, amount: Math.max(1, Math.round(d)), crit, weak: e.weak, resist: e.resist };
}

export function magicDamage(b: Battle, a: Unit, t: Unit, power: number, el?: Element) {
  let d = (power + a.mag * 1.1) * (0.9 + b.rand() * 0.1) - eff(t, 'def') * 0.2;
  const e = elementMul(t, el, a);
  d *= e.mul * tideMul(b, a, el);
  if (t.defending) d *= 0.7;
  d *= guardMul(t) * guard(b, t, el) * edge(b, a, t, 'magic');
  const crit = hasPerk(a, 'spellEdge') && b.rand() < SPELL_CRIT;
  if (crit) d *= 1.5;
  return { amount: Math.max(1, Math.round(d)), weak: e.weak, resist: e.resist, ...(crit ? { crit } : {}) };
}
/** How often a spell strikes home for half as much again (the Queen's Hand Glass). */
export const SPELL_CRIT = 0.15;

/** Who a skill is really cast with: a Shard Art draws on the better of its holder's arms, ATK or MAG. */
export const armFor = (u: Unit, sk: Pick<Skill, 'tide' | 'pair' | 'kind'>): Unit => (sk.tide && !sk.pair && sk.kind === 'magic' && u.side === 'hero' && u.atk > u.mag ? { ...u, mag: u.atk } : u);
/** What a skill's damage is multiplied by on this foe: the Bond behind a Dawn Art, a poisoned foe for Twin Fang. */
export const mulOn = (sk: Pick<Skill, 'mul' | 'vsPoison'>, t: Unit) => (sk.mul ?? 1) * (t.status.poison ? (sk.vsPoison ?? 1) : 1);

/** Returns the damage that got through. `blow`: false for poison and doom, which gear that softens a blow does nothing about. */
function hurt(b: Battle, t: Unit, amount: number, evs: Ev[], extra: Partial<Extract<Ev, { t: 'dmg' }>> = {}, blow = true): number {
  const through = mechSoak(b, t, amount, evs);
  if (through <= 0) {
    // a barrier took it: the number shows, the HP stays
    evs.push({ t: 'dmg', side: t.side, idx: t.idx, amount, hp: t.hp, ...extra, weak: false, resist: true });
    return 0;
  }
  amount = through;
  if (blow && t.side === 'hero' && once(t, 'braced')) amount = Math.max(1, Math.round(amount / 2));
  // the Keeper's Band: one blow a battle that would have felled its wearer leaves them standing
  const saved = t.side === 'hero' && amount >= t.hp && t.hp > 1 && once(t, 'lastStand');
  if (saved) amount = t.hp - 1;
  t.hp = Math.max(0, t.hp - amount);
  evs.push({ t: 'dmg', side: t.side, idx: t.idx, amount, hp: t.hp, ...extra });
  if (saved) evs.push({ t: 'msg', text: `${t.name} refuses to fall!` });
  if (blow && t.hp > 0 && hasPerk(t, 'absorb')) gainMp(t, ABSORB, evs);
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
      return amount;
    }
    if (t.side === 'hero' && b.guardian) {
      b.guardian = false;
      t.hp = Math.max(1, Math.round(t.mhp * 0.25));
      evs.push({ t: 'msg', text: `A guardian wind lifts ${t.name} back up!` });
      evs.push({ t: 'revive', side: t.side, idx: t.idx, hp: t.hp });
      return amount;
    }
    shiftTide(b, t.side === 'enemy' ? TIDE.enemyDown : TIDE.heroDown, evs);
    if (t.side === 'enemy') for (const h of b.heroes) if (alive(h) && hasPerk(h, 'harvest')) gainMp(h, HARVEST, evs);
    // one of a pair: it gets back up unless the other falls too
    if (t.enemy?.twin && b.enemies.some((e) => e !== t && e.enemy?.twin && alive(e))) t.downFor = t.enemy.twin.after;
    t.charging = false;
    t.stance = undefined;
  } else if (t.enemy?.phases) nextPhase(b, t, evs);
  return amount;
}

/** A boss that has fallen far enough moves on to its next phase(s). */
function nextPhase(b: Battle, t: Unit, evs: Ev[]) {
  const phases = t.enemy?.phases ?? [];
  while ((t.phase ?? 0) < phases.length && t.hp <= t.mhp * phases[t.phase ?? 0].below) {
    const p = phases[t.phase ?? 0];
    t.phase = (t.phase ?? 0) + 1;
    if (p.tint !== undefined) evs.push({ t: 'look', idx: t.idx, tint: p.tint });
    evs.push({ t: 'msg', text: p.text, long: true });
    if (p.moves) t.moves = p.moves;
    if (p.weak) t.weak = p.weak;
    if (p.resist) t.resist = p.resist;
    if (p.power) {
      t.atk = Math.round(t.atk * p.power);
      t.mag = Math.round(t.mag * p.power);
    }
    if (p.charge !== undefined) {
      t.charge = p.charge ?? undefined; // one already begun still lands
    }
    if (p.mech) t.m = mechSwap(b, t.m, p.mech, evs);
    if (p.summon !== undefined) t.summon = p.summon ?? undefined;
    if (p.stance !== undefined) {
      t.stanceDef = p.stance ?? undefined;
      t.stance = undefined;
    }
    if (p.shell !== undefined) {
      t.shellDef = p.shell ?? undefined;
      t.shell = 0;
      t.shellAt = b.round;
    }
    if (p.shift !== undefined) {
      t.shift = p.shift ?? undefined;
      t.shiftAt = undefined;
    }
    evs.push({ t: 'guard', idx: t.idx });
    if (p.push) shiftTide(b, p.push, evs);
  }
}

/**
 * One blow landing on a foe with a shell, a stance or a wind-up that can be broken. Returns the damage that
 * gets through; `after` runs once the damage has been dealt.
 */
function throughGuard(b: Battle, t: Unit, amount: number, el: Element | undefined, weak: boolean, evs: Ev[]): { amount: number; after: () => void } {
  if (t.side !== 'enemy') return { amount, after: () => {} };
  let d = amount;
  if (t.reeling) d *= 1.4;
  const shelled = (t.shell ?? 0) > 0;
  if (shelled) d *= 0.25;
  if (t.stance === 'blades') d *= 0.25;
  return {
    amount: Math.max(1, Math.round(d)),
    after: () => {
      if (!alive(t)) return;
      if (shelled && (t.shell ?? 0) > 0) {
        t.shell = Math.max(0, t.shell! - (weak ? 2 : 1));
        if (!t.shell && t.shellDef) {
          t.reeling = true;
          t.charging = false;
          t.shellAt = b.round + t.shellDef.every;
          evs.push({ t: 'msg', text: t.shellDef.broken, long: true });
        }
        evs.push({ t: 'guard', idx: t.idx });
      }
      const c = (t.winding ?? t.charge)?.cancel;
      if (t.charging && c && el === c.element) {
        t.charging = false;
        evs.push({ t: 'msg', text: c.text, long: true });
        evs.push({ t: 'guard', idx: t.idx });
      }
    },
  };
}

/** Bring in helpers, turn weak spots, grow shells and take stances: what bosses do between rounds, so it shows before the next choice. */
function bossUpkeep(b: Battle, evs: Ev[]) {
  for (const u of b.enemies) {
    if (u.downFor && !alive(u)) {
      const other = b.enemies.some((e) => e !== u && e.enemy?.twin && alive(e));
      if (!other) u.downFor = 0;
      else if (--u.downFor <= 0) {
        u.hp = Math.round(u.mhp * 0.4);
        evs.push({ t: 'msg', text: u.enemy!.twin!.text, long: true });
        evs.push({ t: 'join', idx: u.idx, hp: u.hp });
      }
      continue;
    }
    if (!alive(u)) continue;
    let changed = false;
    if (u.shellDef && !u.shell && b.round >= (u.shellAt ?? 0)) {
      u.shell = u.shellDef.hits;
      evs.push({ t: 'msg', text: u.shellDef.text, long: true });
      changed = true;
    }
    if (u.shift && (u.shiftAt === undefined || b.round % u.shift.every === 0)) {
      u.shiftAt = u.shiftAt === undefined ? 0 : (u.shiftAt + 1) % u.shift.cycle.length;
      const s = u.shift.cycle[u.shiftAt];
      u.weak = s.weak;
      u.resist = s.resist;
      evs.push({ t: 'look', idx: u.idx, tint: shiftTint(s) });
      evs.push({ t: 'msg', text: s.text, long: true });
      changed = true;
    }
    if (u.stance) {
      u.stance = undefined;
      changed = true;
    } else if (u.stanceDef && !u.charging && (b.round + 1) % u.stanceDef.every === 0) {
      const n = (u.stances = (u.stances ?? 0) + 1);
      u.stance = u.stanceDef.kind === 'both' ? (n % 2 ? 'blades' : 'mirror') : u.stanceDef.kind;
      evs.push({ t: 'msg', text: u.stanceDef[u.stance]!, long: true });
      changed = true;
    }
    if (changed) evs.push({ t: 'guard', idx: u.idx });
    if (u.summon && b.round % u.summon.every === 0) {
      const spare = b.enemies.filter((e) => e.id === u.summon!.id && !alive(e));
      if (spare.length) {
        evs.push({ t: 'msg', text: u.summon.text, long: true });
        for (const e of spare) {
          e.reserve = false;
          e.hp = e.mhp;
          e.status = {};
          evs.push({ t: 'join', idx: e.idx, hp: e.hp });
        }
      }
    }
    const f = u.enemy?.flee;
    if (f && b.round === f.after - 1) evs.push({ t: 'msg', text: f.warn, long: true });
    if (f && b.round >= f.after) {
      b.over = 'escape';
      evs.push({ t: 'escape', foe: f.text });
      return;
    }
  }
}

/** How much a heal restores: power plus MAG, more at Dawn, and with Vigil more at Dusk. */
export function healPower(b: Battle, u: Unit, power: number) {
  let m = 1;
  if (u.side === 'hero' && tidePhase(b.tide) === 'dawn') m *= 1.2;
  if (hasPerk(u, 'vigil') && tidePhase(b.tide) === 'dusk') m *= 1.5;
  if (hasPerk(u, 'courage')) m *= 1.25;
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

/** Oathkeeper (Kael's own gift): he steps in front of a single blow aimed at an ally who is badly hurt, and takes 30% less from it. */
function cover(b: Battle, u: Unit, t: Unit, evs: Ev[]): Unit {
  if (u.side !== 'enemy' || t.side !== 'hero' || t.hp >= t.mhp / 3) return t;
  const k = b.heroes.find((h) => h !== t && canAct(h) && hasPerk(h, 'oathkeeper'));
  if (!k || k.hp < k.mhp / 4) return t;
  evs.push({ t: 'msg', text: `${k.name} steps in front of ${t.name}!` });
  return k;
}
const COVER = 0.7;

/** Skills that heal the user a third of what they deal, and skills that heal the weakest ally by all of it. */
const SIPHONS = new Set(['siphon', 'nightreaver']);
const LIFETAPS = new Set(['lifetap', 'souldraw']);
/** Skills that ward (`defUp`) along with what they do. */
const ALSO_WARD = new Set(['tailwind', 'jetstream']);

/** Pick targets for a skill/item: single targets retarget if the chosen one fell. */
function resolveTargets(b: Battle, u: Unit, target: Skill['target'], chosen: number): Unit[] {
  const foes = foesOf(b, u);
  const friends = friendsOf(b, u);
  switch (target) {
    case 'enemy': {
      const t = foes[chosen];
      if (t && here(t)) return [t];
      const l = reachable(foes);
      return l.length ? [l[0]] : [];
    }
    case 'enemies':
      return reachable(foes);
    case 'ally': {
      const t = friends[chosen];
      if (t && here(t)) return [t];
      return [];
    }
    case 'allies':
      return reachable(friends);
    case 'self':
      return [u];
    case 'deadAlly': {
      const t = friends[chosen];
      return t && !alive(t) ? [t] : [];
    }
  }
}

/** The unit really in the battle (a Dawn Art strikes with a merged copy of the pair). */
const caster = (b: Battle, u: Unit) => sideOf(b, u.side)[u.idx];

/** How much harder the blow that wakes a sleeping foe lands. */
export const SLEEPER = 1.5;

/** Deal a landed blow, through whatever guard the target has up. Returns the damage really dealt, which is what drains go by. */
function strike(b: Battle, u: Unit, t: Unit, amount: number, el: Element | undefined, evs: Ev[], r: { crit?: boolean; weak: boolean; resist: boolean }): number {
  if (r.crit) once(sideOf(b, u.side)[u.idx], 'opener');
  if (t.side === 'enemy' && t.status.sleep) {
    // the blow that wakes a sleeper lands on someone with no guard up
    amount *= SLEEPER;
    t.status.sleep = 0;
    evs.push({ t: 'status', side: t.side, idx: t.idx, status: 'sleep', on: false });
  }
  const g = throughGuard(b, t, amount, el, r.weak, evs);
  const dealt = hurt(b, t, Math.max(1, Math.round(g.amount)), evs, { crit: r.crit, weak: r.weak, resist: r.resist });
  g.after();
  return dealt;
}

/** A foe in the blades stance answers a weapon blow with one of its own (once per action). */
function counter(b: Battle, u: Unit, t: Unit, evs: Ev[]) {
  if (u.side !== 'hero' || t.stance !== 'blades' || !alive(t)) return;
  const back = caster(b, u);
  if (!alive(back)) return;
  const r = physDamage(b, t, back, 1.6);
  evs.push({ t: 'msg', text: `${t.name} strikes back!` });
  if (r.miss) evs.push({ t: 'miss', side: back.side, idx: back.idx });
  else hurt(b, back, r.amount, evs, { crit: r.crit });
}

/** Dawntouched Leather: now and then its wearer answers a blow aimed at them alone. */
function retort(b: Battle, u: Unit, t: Unit, evs: Ev[]) {
  if (u.side !== 'enemy' || !hasPerk(t, 'retort') || !canAct(t) || !alive(u) || b.rand() >= 0.35) return;
  const r = physDamage(b, t, u, 0.7);
  evs.push({ t: 'msg', text: `${t.name} strikes back!` });
  if (r.miss) evs.push({ t: 'miss', side: u.side, idx: u.idx });
  else strike(b, t, u, r.amount, undefined, evs, r);
}

/** The most of its caster's HP that an ordinary foe's mirror throws back of one spell. */
export const MIRROR_MOST = 0.5;
/** What the second landing of a spell is worth (the Star Rod). */
export const AFTERGLOW = 0.2;

/** What Steal's own cut is worth beside a plain attack. */
const STEAL_CUT = 0.7;

function applySkill(b: Battle, u: Unit, sk: Skill, chosen: number, evs: Ev[]) {
  if (sk.id === 'secondchance') {
    // raise every fallen ally first, so the heal reaches them too
    for (const t of friendsOf(b, u)) if (!alive(t)) tryStatus(b, t, 'revive', 1, evs);
  }
  let targets = resolveTargets(b, u, sk.target, chosen);
  let covered = false;
  if (targets.length === 1 && sk.target === 'enemy' && (sk.kind === 'phys' || sk.kind === 'magic')) {
    const k = cover(b, u, targets[0], evs);
    covered = k !== targets[0];
    targets = [k];
  }
  evs.push({ t: 'act', side: u.side, idx: u.idx, label: sk.name, fx: sk.fx, targets: targets.map((t) => ({ side: t.side, idx: t.idx })) });
  if (!targets.length) {
    evs.push({ t: 'fail', text: 'But nothing happened.' });
    return;
  }
  let thrown = 0;
  for (const t of targets) {
    // Dawnforged Plate: what is thrown at everyone hurts its wearer less
    const mul = mulOn(sk, t) * (u.side === 'enemy' && sk.target === 'enemies' && hasPerk(t, 'bulwark') ? 0.75 : 1);
    if (sk.kind === 'phys') {
      let dealt = 0;
      for (let h = 0; h < (sk.hits ?? 1); h++) {
        if (!alive(t)) break;
        if (!alive(u)) break;
        const r = physDamage(b, u, t, sk.power, sk.element);
        if (r.miss) evs.push({ t: 'miss', side: t.side, idx: t.idx });
        else dealt = strike(b, u, t, r.amount * mul * (covered ? COVER : 1), sk.element, evs, r);
      }
      counter(b, u, t, evs);
      if (sk.target === 'enemy' && dealt) retort(b, u, t, evs);
      if (sk.status && alive(t)) tryStatus(b, t, sk.status, sk.chance ?? 1, evs);
      if (SIPHONS.has(sk.id) && alive(u) && dealt) heal(u, Math.round(dealt / 3), evs);
    } else if (sk.kind === 'magic') {
      const r = magicDamage(b, armFor(u, sk), t, sk.power, sk.element);
      if (t.stance === 'mirror') {
        // the mirror throws the spell back at whoever cast it
        evs.push({ t: 'msg', text: 'The spell is thrown back!' });
        const back = caster(b, u);
        if (!alive(back)) continue;
        // an ordinary foe's mirror never fells anyone from full health: half of it at most for one spell, however many mirrors there are
        const most = t.enemy?.boss ? Infinity : Math.floor(back.mhp * MIRROR_MOST) - thrown;
        const amount = Math.min(most, Math.max(1, Math.round(r.amount * mul * 0.7)));
        thrown += amount;
        if (amount > 0) hurt(b, back, amount, evs);
        continue;
      }
      const dealt = strike(b, u, t, r.amount * mul * (covered ? COVER : 1), sk.element, evs, r);
      // the Star Rod: every attack spell lands again, more softly
      if (u.side === 'hero' && hasPerk(u, 'afterglow') && alive(t) && dealt) strike(b, u, t, r.amount * mul * AFTERGLOW, sk.element, evs, { weak: r.weak, resist: r.resist });
      if (sk.id === 'drain' && alive(u) && dealt) heal(u, Math.round(dealt / 2), evs);
      if (LIFETAPS.has(sk.id) && dealt) {
        const weakest = reachable(friendsOf(b, u)).sort((x, y) => x.hp / x.mhp - y.hp / y.mhp)[0];
        if (weakest) heal(weakest, dealt, evs);
      }
      if (sk.status && alive(t)) tryStatus(b, t, sk.status, sk.chance ?? 1, evs);
    } else if (sk.kind === 'heal') {
      heal(t, Math.round(healPower(b, u, sk.power) * mul * mend(b, u, t)), evs);
      if (sk.status) tryStatus(b, t, sk.status, sk.chance ?? 1, evs);
      // Courage (Tobin's own gift): his heals wash away poison, sleep and doom too
      if (hasPerk(u, 'courage') && sk.status !== 'cure' && (t.status.poison || t.status.sleep || t.status.doom)) tryStatus(b, t, 'cure', 1, evs);
      if (ALSO_WARD.has(sk.id)) tryStatus(b, t, 'defUp', 1, evs);
    } else if (sk.kind === 'status' && sk.status) {
      tryStatus(b, t, sk.status, sk.chance ?? 1, evs);
      if (ALSO_WARD.has(sk.id)) tryStatus(b, t, 'defUp', 1, evs);
    } else if (sk.id === 'steal') {
      const item = t.enemy?.steal;
      // a light cut along with it, so the turn is never for nothing
      const cut = physDamage(b, u, t, STEAL_CUT);
      if (cut.miss) evs.push({ t: 'miss', side: t.side, idx: t.idx });
      else strike(b, u, t, cut.amount, undefined, evs, cut);
      counter(b, u, t, evs);
      if (!item || t.stolen) evs.push({ t: 'fail', text: 'Nothing to steal.' });
      else if (hasPerk(u, 'lightfinger') || b.rand() < 0.55) {
        t.stolen = true;
        b.stolen.push(item);
        evs.push({ t: 'msg', text: `Stole ${ITEMS[item]?.name ?? item}!` });
      } else evs.push({ t: 'fail', text: 'Couldn\'t steal anything.' });
    } else if (sk.id === 'smoke') {
      if (b.canRun) {
        b.over = 'escape';
        evs.push({ t: 'escape' });
      } else evs.push({ t: 'fail', text: 'There is no escape!' });
    }
  }
  if (sk.party) {
    // what a Dawn Art does for the whole party once its pair's Bond is strong enough
    for (const t of resolveTargets(b, u, 'allies', 0)) {
      if (sk.party.heal) heal(t, Math.round(t.mhp * sk.party.heal), evs);
      if (sk.party.status) tryStatus(b, t, sk.party.status, 1, evs);
    }
  }
}

/** What was stolen in this battle, handed over once; the scene adds it to the bag. */
export const takeStolen = (b: Battle) => b.stolen.splice(0);

/** How many rounds a boss stays poisoned; casting it again starts the count over. */
export const BOSS_POISON = 3;

/** `quiet`: a side effect (Smolder) that says nothing when it doesn't land */
function tryStatus(b: Battle, t: Unit, status: NonNullable<Skill['status']>, chance: number, evs: Ev[], quiet = false) {
  if (status === 'cure') {
    t.status.poison = false;
    t.status.poisonLeft = undefined;
    t.status.sleep = 0;
    t.status.doom = 0;
    evs.push({ t: 'status', side: t.side, idx: t.idx, status: 'cure', on: true });
    return;
  }
  if (status === 'revive') {
    t.hp = Math.max(1, Math.round(t.mhp * 0.4));
    evs.push({ t: 'revive', side: t.side, idx: t.idx, hp: t.hp });
    return;
  }
  if (status === 'atkUp' || status === 'defUp' || status === 'frostUp') {
    t.status[status] = 4;
    evs.push({ t: 'status', side: t.side, idx: t.idx, status, on: true });
    return;
  }
  // gear that keeps a status off
  if ((status === 'sleep' && hasPerk(t, 'wakeful')) || ((status === 'poison' || status === 'doom') && hasPerk(t, 'pure'))) {
    if (!quiet) evs.push({ t: 'miss', side: t.side, idx: t.idx });
    return;
  }
  if (status === 'sleep' && t.enemy?.boss) {
    // a boss doesn't sleep, but once a battle Slumber can make it falter in the middle of a wind-up
    if (t.charging && !t.lulled && b.rand() < chance) {
      t.lulled = t.drowsy = true;
      evs.push({ t: 'msg', text: `${t.name} falters, heavy-eyed.`, long: true });
      return;
    }
    evs.push({ t: 'miss', side: t.side, idx: t.idx });
    return;
  }
  if (b.rand() >= chance) {
    if (!quiet) evs.push({ t: 'miss', side: t.side, idx: t.idx });
    return;
  }
  if (status === 'doom') {
    // it doesn't stack or start over
    if (t.status.doom) return;
    t.status.doom = 3;
  }
  if (status === 'poison') {
    t.status.poison = true;
    if (t.enemy?.boss) t.status.poisonLeft = BOSS_POISON;
  }
  if (status === 'sleep') t.status.sleep = 2 + Math.floor(b.rand() * 2);
  evs.push({ t: 'status', side: t.side, idx: t.idx, status, on: true, left: status === 'doom' ? t.status.doom : undefined });
}

/** A thrown flask grows with whoever throws it, so the ones the shops sell late are worth a turn. */
export const flaskDamage = (damage: number, u: Unit) => (damage + (u.hero?.level ?? 0) ** 2 / 20) * (hasPerk(u, 'apothecary') ? 1.5 : 1);

function useItem(b: Battle, st: GameState, u: Unit, itemId: string, chosen: number, evs: Ev[]) {
  const it = ITEMS[itemId];
  if (!it || !st.inv[itemId]) {
    evs.push({ t: 'fail', text: 'Nothing left to use.' });
    return;
  }
  const fx = it.effect ?? {};
  // something that would do nothing stays in the bag
  const on = b.heroes[chosen];
  const no = fx.damage ? '' : fx.escape ? (b.canRun ? '' : 'There is no escape!') : on?.inside ? `${on.name} is out of reach!` : on && alive(on) !== !fx.revive ? 'It had no effect.' : '';
  if (no) {
    evs.push({ t: 'act', side: u.side, idx: u.idx, label: it.name, fx: 'item', targets: [] });
    evs.push({ t: 'fail', text: no });
    return;
  }
  addItem(st, itemId, -1);
  if (fx.damage) {
    const targets = living(b.enemies);
    evs.push({ t: 'act', side: u.side, idx: u.idx, label: it.name, fx: fx.element === 'fire' ? 'fire' : fx.element === 'holy' ? 'holy' : fx.element === 'ice' ? 'ice' : 'slash', targets: targets.map((t) => ({ side: t.side, idx: t.idx })) });
    for (const t of targets) {
      const e = elementMul(t, fx.element);
      strike(b, u, t, Math.round(flaskDamage(fx.damage, u) * e.mul * (0.9 + b.rand() * 0.2)), fx.element, evs, { weak: e.weak, resist: e.resist });
    }
    if (fx.element === 'fire' || fx.element === 'holy') shiftTide(b, TIDE.light, evs);
    return;
  }
  if (fx.escape) {
    evs.push({ t: 'act', side: u.side, idx: u.idx, label: it.name, fx: 'smoke', targets: [] });
    b.over = 'escape';
    evs.push({ t: 'escape' });
    return;
  }
  const t = on;
  evs.push({ t: 'act', side: u.side, idx: u.idx, label: it.name, fx: 'item', targets: t ? [{ side: t.side, idx: t.idx }] : [] });
  if (!t) return;
  if (fx.revive) {
    t.hp = Math.max(1, Math.round(t.mhp * fx.revive));
    evs.push({ t: 'revive', side: t.side, idx: t.idx, hp: t.hp });
    return;
  }
  // Folly's Stopper: whoever wears it gets half as much again out of a bottle
  const pour = hasPerk(u, 'apothecary') ? 1.5 : 1;
  if (fx.hp) heal(t, Math.round(fx.hp * pour), evs);
  if (fx.mp) {
    const before = t.mp;
    t.mp = Math.min(t.mmp, t.mp + Math.round(fx.mp * pour));
    evs.push({ t: 'mp', side: t.side, idx: t.idx, amount: t.mp - before, mp: t.mp });
  }
  if (fx.cure) tryStatus(b, t, 'cure', 1, evs);
}

/**
 * What a foe picks its next move from: its phase's moves, else those of the page it is on (`shift`), else its own.
 * A boss never picks the same move twice running, and one it hasn't used for two turns is twice as likely.
 */
function movesNow(u: Unit): [string, number][] {
  const moves = u.moves ?? u.shift?.cycle[u.shiftAt ?? 0].moves ?? u.enemy?.moves ?? [['attack', 1]];
  if (!u.enemy?.boss) return moves;
  const fresh = moves.filter(([m]) => m !== u.recent?.[0]);
  if (!fresh.length) return moves;
  return fresh.map(([m, w]) => [m, m === u.recent?.[1] ? w : w * 2]);
}

function enemyAction(b: Battle, u: Unit): Action {
  const anyHero = () => {
    const targets = reachable(b.heroes);
    return targets.length ? targets[Math.floor(b.rand() * targets.length)].idx : 0;
  };
  const forced = mechAction(u);
  if (forced) return forced;
  if (!u.charging) u.winding = undefined;
  const wound = u.charging ? (u.winding ?? u.charge) : undefined;
  if (wound) return { kind: 'skill', skill: wound.skill, target: anyHero() };
  if (u.charge) {
    if (b.round % u.charge.every === 0) return { kind: 'charge' };
  }
  const moves = movesNow(u);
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
  u.recent = [pick, ...(u.recent ?? [])].slice(0, 2);
  const target = anyHero();
  if (pick === 'attack') return { kind: 'attack', target };
  return { kind: 'skill', skill: pick, target };
}

/** Plays one round. `actions[i]` is hero i's action (ignored if they can't act). */
export function runRound(b: Battle, st: GameState, actions: (Action | undefined)[]): Ev[] {
  const evs: Ev[] = [];
  b.round++;
  b.plan = undefined;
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
  for (const u of b.enemies) {
    // a broken shell, a held stance or a jammed clock costs a foe its turn
    if (!canAct(u) || u.reeling || u.stance || mechStunned(b, u)) continue;
    turns.push({ u, a: enemyAction(b, u), init: u.spd * (0.8 + b.rand() * 0.4) });
    const echo = mechEcho(b, u);
    if (echo) turns.push({ u, a: echo, init: u.spd * 0.5 });
  }
  const reeling = b.enemies.filter((u) => u.reeling);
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
    if (u.drowsy) {
      u.drowsy = false;
      continue;
    }
    if (a.kind === 'run' || a.kind === 'assist') continue;
    if (u.reeling) {
      // its shell broke before it could move: that was the turn it lost
      if (!reeling.includes(u)) reeling.push(u);
      continue;
    }
    const from = evs.length;
    if (a.kind === 'charge') {
      if (!u.charge) continue;
      u.charging = true;
      u.winding = u.charge;
      evs.push({ t: 'act', side: u.side, idx: u.idx, label: '', fx: 'defend', targets: [] });
      evs.push({ t: 'msg', text: u.charge.text, long: true });
      continue;
    }
    if (a.kind === 'defend') {
      evs.push({ t: 'act', side: u.side, idx: u.idx, label: 'Defend', fx: 'defend', targets: [] });
      if (hasPerk(u, 'breather')) {
        if (u.hp < u.mhp) heal(u, Math.round(u.mhp * 0.08), evs);
        gainMp(u, Math.max(1, Math.round(u.mmp * 0.06)), evs);
      }
      continue;
    }
    if (a.kind === 'attack') {
      const ts = resolveTargets(b, u, 'enemy', a.target);
      if (!ts.length) continue;
      const t = cover(b, u, ts[0], evs);
      evs.push({ t: 'act', side: u.side, idx: u.idx, label: '', fx: 'attack', targets: [{ side: t.side, idx: t.idx }] });
      const r = physDamage(b, u, t, 1);
      if (r.miss) evs.push({ t: 'miss', side: t.side, idx: t.idx });
      else {
        const dealt = strike(b, u, t, t !== ts[0] ? r.amount * COVER : r.amount, undefined, evs, r);
        // Second Cut (Vex's own gift): a plain attack strikes twice, the second time for 60%
        if (hasPerk(u, 'secondCut') && alive(t)) {
          const r2 = physDamage(b, u, t, 0.6);
          if (r2.miss) evs.push({ t: 'miss', side: t.side, idx: t.idx });
          else strike(b, u, t, r2.amount, undefined, evs, r2);
        }
        counter(b, u, t, evs);
        retort(b, u, t, evs);
        if (u.umbra && alive(u) && dealt) heal(u, Math.max(1, Math.round(dealt / 4)), evs);
        if (hasPerk(u, 'smolder') && alive(t) && !t.enemy?.boss && !t.status.poison) tryStatus(b, t, 'poison', 0.3, evs, true);
      }
      const push = u.side === 'enemy' ? (u.enemy?.tide ?? TIDE.enemyAttack) : (u.attuned ? TIDE.attunedAttack : TIDE.heroAttack) * (hasPerk(u, 'dawnEdge') ? 2 : 1);
      shiftTide(b, drag(b, u, push), evs);
    } else if (a.kind === 'skill') {
      const sk = battleSkill(b, a.skill);
      if (!sk) continue;
      // a wound-up attack lands now, unless it was broken off since the round began
      if (u.side === 'enemy' && a.skill === (u.winding ?? u.charge)?.skill) {
        if (!u.charging) continue;
        u.charging = false;
        u.winding = undefined;
      }
      if (u.side === 'hero') {
        if (sk.tide && tidePhase(b.tide) !== sk.tide) {
          evs.push({ t: 'act', side: u.side, idx: u.idx, label: sk.name, fx: 'defend', targets: [] });
          evs.push({ t: 'fail', text: sk.tide === 'dawn' ? 'The Tide has turned from the Dawn.' : 'The Tide has turned from the Dusk.' });
          continue;
        }
        let cost = skillCost(b, sk, u);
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
        if (sk.id !== 'secondchance' && !resolveTargets(b, u, sk.target, a.target).length) {
          // nobody it could help is left: the turn is gone, the MP isn't
          evs.push({ t: 'act', side: u.side, idx: u.idx, label: sk.name, fx: 'defend', targets: [] });
          evs.push({ t: 'fail', text: 'But nothing happened.' });
          continue;
        }
        // the Gloam Crown: one skill in four costs nothing
        if (!sk.pair && cost && hasPerk(u, 'thrift') && b.rand() < 0.25) cost = 0;
        u.mp -= cost;
        if (u.quickcast && sk.mp > 0 && !sk.pair) u.quickcast = false;
        evs.push({ t: 'spend', side: u.side, idx: u.idx, mp: u.mp });
        if (partner) {
          b.joined = [...(b.joined ?? []), sk.id];
          partner.mp -= cost;
          evs.push({ t: 'spend', side: partner.side, idx: partner.idx, mp: partner.mp });
          // the pair strikes with the better of their two arms
          applySkill(b, { ...u, atk: Math.max(u.atk, partner.atk), mag: Math.max(u.mag, partner.mag), status: { ...u.status, atkUp: u.status.atkUp || partner.status.atkUp } }, sk, a.target, evs);
          shiftTide(b, -b.tide, evs);
          mechAfterTurn(b, u, a, evs.slice(from), evs);
          checkOver(b);
          continue;
        }
      }
      applySkill(b, u, sk, a.target, evs);
      // a Shard Art spends the Tide it needed; anything else pushes it
      if (sk.tide) shiftTide(b, -b.tide, evs);
      else shiftTide(b, drag(b, u, skillTide(u, sk) * (sk.kind === 'heal' && hasPerk(u, 'hearthlight') ? 2 : 1)), evs);
    } else if (a.kind === 'item') {
      useItem(b, st, u, a.item, a.target, evs);
    }
    mechAfterTurn(b, u, a, evs.slice(from), evs);
    checkOver(b);
  }

  // end of round: poison and countdowns
  if (!b.over) {
    for (const u of [...b.heroes, ...b.enemies]) {
      if (!alive(u)) continue;
      if (u.status.poison) {
        const d = Math.max(1, Math.round(u.mhp / (u.enemy?.boss ? 40 : 12)));
        evs.push({ t: 'msg', text: `${u.name} is hurt by poison.` });
        hurt(b, u, d, evs, {}, false);
        if (u.status.poisonLeft !== undefined && --u.status.poisonLeft <= 0) {
          u.status.poison = false;
          u.status.poisonLeft = undefined;
          evs.push({ t: 'status', side: u.side, idx: u.idx, status: 'poison', on: false });
        }
      }
      if (u.status.doom && alive(u)) {
        u.status.doom--;
        evs.push({ t: 'status', side: u.side, idx: u.idx, status: 'doom', on: false, left: u.status.doom });
        if (u.status.doom > 0) evs.push({ t: 'msg', text: `${u.name}'s doom: ${u.status.doom}.` });
        else {
          evs.push({ t: 'msg', text: `Doom takes ${u.name}.` });
          hurt(b, u, u.hp, evs, {}, false);
        }
      }
      // whoever just fell to them gets nothing back
      if (!alive(u)) continue;
      if (hasPerk(u, 'moonMind')) gainMp(u, 2, evs);
      // Wellspring (Tide Shard on Tobin): 3 MP a round; Undercurrent (Tide Shard on Kael): 5% of max HP a round
      if (hasPerk(u, 'wellspring')) gainMp(u, 3, evs);
      if (hasPerk(u, 'undercurrent') && u.hp < u.mhp) {
        const amount = Math.min(u.mhp - u.hp, Math.max(1, Math.round(u.mhp * 0.05)));
        u.hp += amount;
        evs.push({ t: 'heal', side: u.side, idx: u.idx, amount, hp: u.hp });
      }
      for (const k of ['atkUp', 'defUp', 'frostUp'] as const) {
        if (u.status[k]) {
          u.status[k]!--;
          if (!u.status[k]) evs.push({ t: 'status', side: u.side, idx: u.idx, status: k, on: false });
        }
      }
    }
    mechRoundEnd(b, evs, {
      hurt: (t, amount) => hurt(b, t, amount, evs),
      magic: (a, t, power, el) => magicDamage(b, a, t, power, el).amount,
      tide: (d) => shiftTide(b, d, evs),
    });
    for (const u of reeling) u.reeling = false;
    checkOver(b);
    if (!b.over && b.ends && b.round >= b.ends.after) {
      // a fight the story means to be lost doesn't drag on
      evs.push({ t: 'msg', text: b.ends.text, long: true });
      b.over = 'lose';
    }
    if (!b.over) bossUpkeep(b, evs);
  }
  syncHeroes(b);
  if (b.over === 'win' && b.roam !== undefined) keepTide(st, b.roam, b.tide);
  return evs;
}

/** The First Bell: while its wearer stands, what foes do pulls the Tide to the Dusk only half as far. */
const drag = (b: Battle, u: Unit, d: number) => (u.side === 'enemy' && d < 0 && b.heroes.some((h) => alive(h) && hasPerk(h, 'slowTide')) ? d / 2 : d);

/** MP a hero pays for a skill: shadow skills cost half at Dusk; Pyre Mind takes 2 off fire; Quickcast makes the first one free. */
export function skillCost(b: Battle, sk: Skill, u?: Unit) {
  if (u?.quickcast && !sk.pair) return 0;
  let mp = sk.mp;
  if (sk.element === 'dark' && tidePhase(b.tide) === 'dusk') mp = Math.ceil(mp / 2);
  if (u && sk.element === 'fire' && hasPerk(u, 'pyreMind')) mp = Math.max(0, mp - 2);
  if (u && sk.element === 'ice' && hasPerk(u, 'rimeMind')) mp = Math.max(0, mp - 2);
  if (u && sk.status === 'revive' && hasPerk(u, 'raiser')) mp = 0;
  if (u && !sk.pair && hasPerk(u, 'frugal')) mp = Math.ceil(mp * 0.75);
  return mp;
}

/** The other hero of a Dawn Art. */
export function artPartner(b: Battle, u: Unit, sk: Skill): Unit | undefined {
  if (!sk.pair) return undefined;
  const other = sk.pair[0] === u.id ? sk.pair[1] : sk.pair[0];
  return b.heroes.find((h) => h.id === other);
}

/** Is this the pair's first Art of the battle? Then the partner lends a hand and still has their own turn. */
export const artFree = (b: Battle, sk: Skill) => !!sk.pair && !b.joined?.includes(sk.id);

/** MP a hero has promised to a Dawn Art someone else has ordered this round. */
export const promised = (b: Battle, u: Unit) =>
  (b.plan ?? []).reduce((n, a, i) => {
    const sk = a?.kind === 'skill' && i !== u.idx ? battleSkill(b, a.skill) : undefined;
    return sk?.pair?.includes(u.id) ? n + skillCost(b, sk, b.heroes[i]) : n;
  }, 0);

/** Why a hero can't use this skill right now, in a few words; '' if they can. */
export function skillBlock(b: Battle, u: Unit, sk: Skill): string {
  if (sk.fieldOnly) return 'Not in a battle.';
  if (sk.tide && tidePhase(b.tide) !== sk.tide) return sk.tide === 'dawn' ? 'Only while the Tide is at Dawn.' : 'Only while the Tide is at Dusk.';
  // an Art spends the whole Tide, so a second one in the same round would come to nothing
  if (sk.tide && b.plan?.some((a, i) => i !== u.idx && a?.kind === 'skill' && battleSkill(b, a.skill)?.tide)) return 'Another Art is using the Tide this round.';
  // both pay what it costs the one who starts it, as in runRound
  const cost = skillCost(b, sk, u);
  if (sk.pair) {
    const p = artPartner(b, u, sk);
    if (!p) return 'The partner isn\'t here.';
    if (!canAct(p)) return `${p.name} can't act.`;
    if (p.mp < cost) return `${p.name} needs ${cost} MP.`;
  }
  if (u.mp < cost) return `Needs ${cost} MP.`;
  if (cost && u.mp - promised(b, u) < cost) return `Needs ${cost} MP on top of the Dawn Art.`;
  if (sk.target === 'deadAlly' && b.heroes.every(alive)) return 'Nobody has fallen.';
  if (sk.id === 'smoke' && !b.canRun) return 'There is no escape from this fight.';
  return '';
}
export const canUseSkill = (b: Battle, u: Unit, sk: Skill) => !skillBlock(b, u, sk);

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
    if (e.reserve) continue; // a helper that was never called
    const d = e.enemy!;
    xp += d.xp;
    gold += d.gold;
    if (d.drop && b.rand() < d.drop[1]) drops.push(d.drop[0]);
  }
  return { xp, gold, drops };
}

