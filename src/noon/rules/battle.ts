/**
 * The Dial: battles where everyone's turns stand in one line, and the sun and the shade lie across that line.
 * Pure rules: `current` says whose turn it is, `act` plays it and returns events for a scene to show.
 *
 * Shade belongs to turns, not to people: turn 12 is shady whoever takes it. Acting there leaves you in the
 * shade until you act again (`lit`), so moving turns (Wait, pushes) is how you choose where you stand.
 */
import { CHARMS } from '../data/charms';
import { FOES, TROOPS, type Foe, type FoePhase } from '../data/foes';
import { HEROES, type Stats } from '../data/heroes';
import { ITEMS } from '../data/items';
import { SKILLS, type Element, type Skill, type StatusId } from '../data/skills';
import { duetRank, heroDuets, heroSkills, heroStats, type Hero, type NoonState } from './state';

export const SUN_POWER = 1.25;
export const SUN_HURT = 1.2;
export const SHADE_MISS = 0.2;
export const SHADE_COST = 0.5;
const WARD = 0.75;
const MIGHT = 1.3;
const GUARD = 0.5;
/** shade lies over some turns in every eight */
const PERIOD = 8;
/** where it is always night, that many of the eight are shade: the rest is lamplight */
const NIGHT = 6;
/** skills that go by where the target stands: in the sun / anywhere else */
const SEARING: Record<string, [number, number]> = { f_highnoon: [1.6, 0.45], f_focuspoint: [1.6, 0.45] };

export type Side = 'hero' | 'foe';
export interface Unit extends Omit<Stats, 'hp' | 'mp'> {
  side: Side;
  idx: number;
  id: string;
  name: string;
  hp: number;
  mhp: number;
  mp: number;
  mmp: number;
  status: Partial<Record<StatusId, number>>;
  guard: boolean;
  /** where the unit stands since its last turn; undefined before its first */
  lit?: 'sun' | 'shade';
  /** when its next turn comes */
  at: number;
  waited: boolean;
  skills: string[];
  foe?: Foe;
  moves: string[];
  lastMove?: string;
  turns: number;
  /** winding up its big move */
  charging?: boolean;
  phase: number;
  /** the charm it carries, and how strong */
  charm?: { id: string; n: number };
  /** takes blows before HP does */
  shield: number;
  skillsUsed: number;
  /** the Stopped Watch has done its work for this battle */
  spared?: boolean;
  /** the Receipt has paid for a blow already */
  paid?: boolean;
  /** nothing has landed on it since its last turn */
  rested?: boolean;
  /** the last thing a copycat copied: it does not do the same trick twice running */
  copied?: string;
  /** what kind of blow landed on it last, for the hard to please */
  tasted?: Skill['kind'];
  /** how much each hero has hurt it since its last turn, for those who keep count */
  sore?: Record<number, number>;
  /** it is on the second of two turns running */
  again?: boolean;
  /** hurt that it has put off */
  owed?: number;
  /** how often a boss has been set back since its last turn: each time it gives half as much ground */
  shoved?: number;
  /** how near a sleeper is to waking, and how many turns it is up for */
  noise?: number;
  awake?: number;
  /** how tall something has grown, 0 to 6 */
  size?: number;
}
export interface Battle {
  heroes: Unit[];
  foes: Unit[];
  /** the number of the turn being taken */
  turn: number;
  shade: { from: number; len: number };
  /** sun and shade change places every so many turns, for as long as whoever does it stands */
  flips?: number;
  /** turns whose light was changed by a skill */
  cover: Record<number, boolean>;
  /** the last skill a hero used, for whoever wants to do the same */
  last?: string;
  /** the hero who acted last */
  prev?: number;
  /** whoever took the turn before this one */
  before?: Ref;
  /** turns heroes have taken in the sun since shade last grew back, where it is scarce */
  sunny: number;
  /** turns with a lure hanging over them, and who hung it: whoever takes one is bitten */
  lures: Record<number, number>;
  /** how well each pair knows its duet (1 to 3), and how often it has been done in this battle */
  ranks: Record<string, number>;
  dueted: Record<string, number>;
  /** turns the party has taken, for whoever counts them */
  steps: number;
  /** skills that have been put away, the longest gone first */
  away: string[];
  /** the party has used a skill since something last looked */
  fresh?: boolean;
  /** dark until this turn, and light from there on */
  dawn?: number;
  /** the Life Buoy has been thrown */
  buoyed?: boolean;
  boss: boolean;
  over?: 'win' | 'lose' | 'escape';
  rand: () => number;
  inv: Record<string, number>;
}
export type Action =
  | { kind: 'attack'; target: number }
  | { kind: 'skill'; skill: string; target: number }
  | { kind: 'item'; item: string; target: number }
  | { kind: 'defend' }
  | { kind: 'wait' }
  | { kind: 'run' };

export type Ref = { side: Side; idx: number };
export type Ev =
  | ({ t: 'act'; label: string; fx: string; targets: Ref[]; /** who does it with them */ with?: Ref } & Ref)
  | ({ t: 'dmg'; amount: number; hp: number; crit?: boolean; weak?: boolean; resist?: boolean } & Ref)
  | ({ t: 'miss' } & Ref)
  | ({ t: 'heal'; amount: number; hp: number } & Ref)
  | ({ t: 'shield'; amount: number; shield: number } & Ref)
  | ({ t: 'mp'; mp: number; gain?: number } & Ref)
  | ({ t: 'ko' } & Ref)
  | ({ t: 'revive'; hp: number } & Ref)
  | ({ t: 'status'; status: StatusId | 'cure'; on: boolean } & Ref)
  | ({ t: 'push'; later: boolean } & Ref)
  | ({ t: 'light'; lit: 'sun' | 'shade' } & Ref)
  | ({ t: 'charge'; on: boolean } & Ref)
  | { t: 'dial' }
  /** how much of a moon is turned this way: 0 dark, 1 full */
  | ({ t: 'face'; share: number } & Ref)
  /** how tall something is now: 0 to 1 */
  | ({ t: 'size'; share: number } & Ref)
  /** what something has put off so far; nothing means that it has landed */
  | ({ t: 'owed'; amount: number } & Ref)
  | ({ t: 'doze'; on: boolean } & Ref)
  | { t: 'msg'; text: string }
  | { t: 'escape' };

const alive = (u: Unit) => u.hp > 0;
export const all = (b: Battle) => [...b.heroes, ...b.foes];
const live = (b: Battle) => all(b).filter(alive);
export const unit = (b: Battle, r: Ref) => (r.side === 'hero' ? b.heroes : b.foes)[r.idx];
const ref = (u: Unit): Ref => ({ side: u.side, idx: u.idx });
/** The usual wait between a unit's turns; `after` so many more turns, by when slowness may have worn off. */
const gap = (u: Unit, after = 0) => (100 / u.spd) * ((u.status.slow ?? 0) > after ? 1.4 : 1);

export function startBattle(st: NoonState, troop: string, rand: () => number = Math.random, edge = false): Battle {
  const blank = { status: {}, guard: false, waited: false, turns: 0, phase: 0, shield: 0, skillsUsed: 0 };
  const heroes = st.party.map((h: Hero, idx): Unit => {
    const s = heroStats(h);
    return { ...blank, status: {}, ...s, side: 'hero', idx, id: h.id, name: HEROES[h.id].name, hp: Math.min(h.hp, s.hp), mhp: s.hp, mp: Math.min(h.mp, s.mp), mmp: s.mp, at: 0, skills: [...heroSkills(h), ...heroDuets(st, h)], moves: [], charm: h.charm ? { id: h.charm, n: CHARMS[h.charm].power[(st.charms[h.charm] ?? 1) - 1] } : undefined };
  });
  const count: Record<string, number> = {};
  const ids = TROOPS[troop];
  const foes = ids.map((id, idx): Unit => {
    const f = FOES[id];
    const twins = ids.filter((x) => x === id).length > 1;
    count[id] = (count[id] ?? 0) + 1;
    return { ...blank, status: {}, side: 'foe', idx, id, name: twins ? `${f.name} ${'ABCD'[count[id] - 1]}` : f.name, hp: f.hp, mhp: f.hp, mp: 0, mmp: 0, atk: f.atk, mag: f.mag, def: f.def, mdef: f.mdef, spd: f.spd, at: 0, skills: [], foe: f, moves: f.moves };
  });
  const b: Battle = { heroes, foes, turn: 0, shade: { from: 2 + Math.floor(rand() * 3), len: foes.some((f) => f.foe!.lengthens) ? 2 : foes.some((f) => f.foe!.night) ? NIGHT : 3 }, cover: {}, lures: {}, away: [], steps: 0, sunny: 0, ranks: {}, dueted: {}, flips: foes.find((f) => f.foe!.flips)?.foe!.flips!.every, boss: foes.some((f) => f.foe!.boss), rand, inv: st.inv };
  for (const h of heroes) for (const id of h.skills) if (SKILLS[id].pair) b.ranks[id] = duetRank(st, ...SKILLS[id].pair!);
  // `edge`: the party came up on them unseen, and moves first
  for (const u of all(b)) u.at = gap(u) * (0.5 + rand() * 0.5) + (edge && u.side === 'foe' ? gap(u) * 0.8 : 0);
  // whoever carries the Place Card is served first
  const seat = heroes.find((h) => charm(h, 'placecard') && h.hp > 0);
  if (seat) seat.at = Math.min(...all(b).map((u) => u.at)) - 0.01;
  return b;
}

/** Puts HP, MP back into the party (the fallen get up with 1 HP unless the battle was lost). */
export function finish(b: Battle, st: NoonState) {
  st.party.forEach((h, i) => {
    h.hp = Math.max(b.over === 'lose' ? 0 : 1, b.heroes[i].hp);
    h.mp = b.heroes[i].mp;
  });
}
export const rewards = (b: Battle) => ({ gold: b.foes.reduce((n, f) => n + f.foe!.gold, 0), cp: b.foes.length * 3 + (b.boss ? 17 : 0) });
/** What a battle teaches a hero of this level: less the further a foe is beneath them, from the second level on. */
export const xpFor = (b: Battle, level: number) => Math.round(b.foes.reduce((n, f) => n + f.foe!.xp * Math.max(0.1, 1 - 0.2 * Math.max(0, level - f.foe!.level - 1)), 0));

// ------------------------------------------------------------------ the line of turns

export function shadeAt(b: Battle, turn: number): boolean {
  if (turn in b.cover) return b.cover[turn];
  if (b.dawn !== undefined) return turn < b.dawn;
  const shade = (((turn - b.shade.from) % PERIOD) + PERIOD) % PERIOD < b.shade.len;
  return b.flips && Math.floor(turn / b.flips) % 2 ? !shade : shade;
}
export const inShade = (b: Battle) => shadeAt(b, b.turn);

/** It is a night that has a morning at the end of it. */
export const night = (b: Battle) => b.dawn !== undefined && b.turn < b.dawn;

const first = (us: { u: Unit; at: number }[]) => us.reduce((a, x) => (x.at < a.at ? x : a));
export function current(b: Battle): Unit {
  return first(live(b).map((u) => ({ u, at: u.at }))).u;
}

export interface Slot { side: Side; idx: number; shade: boolean; /** something hangs over it */ lure?: boolean }

/**
 * The next `n` turns, the current one first; with `a`, as they'd be after the current hero does that.
 * The move is really played, on a copy with ordinary luck, so whatever it sets off shows too. Only misses, and foes that fall, can't be foretold.
 */
export function forecast(b: Battle, n: number, a?: Action): Slot[] {
  if (!live(b).length) return [];
  if (a && a.kind !== 'run') {
    const c = rehearsal(b);
    act(c, a);
    // waiting takes no turn
    const now: Slot[] = c.turn > b.turn ? [{ ...ref(current(b)), shade: inShade(b), ...(b.lures[b.turn] !== undefined && { lure: true }) }] : [];
    return [...now, ...forecast(c, n - now.length)];
  }
  const line = live(b).map((u) => ({ u, at: u.at }));
  const cover = { ...b, cover: { ...b.cover }, shade: { ...b.shade } };
  const taken = new Map<Unit, number>();
  const twice = new Set(line.filter((x) => x.u.again).map((x) => x.u));
  let steps = b.steps;
  /** what comes of a turn taken: the usual wait, unless this one goes again, or something else leaps in */
  const pass = (x: { u: Unit; at: number }, i: number) => {
    const t = x.at;
    const again = x.u.foe?.rouses && !twice.has(x.u) && !shadeAt(cover, b.turn + i);
    if (again) twice.add(x.u);
    else twice.delete(x.u);
    const k = (taken.get(x.u) ?? 0) + 1;
    taken.set(x.u, k);
    const asleep = (x.u.status.sleep ?? 0) >= k;
    x.at += again ? 0 : gap(x.u, k) * (asleep ? 0.8 : 1) * hop(x.u, x.u.turns + k);
    turnRound(line, x);
    if (x.u.foe?.lengthens) cover.shade = nightAfter(cover);
    if (x.u.side === 'hero' && scarce(b)) ration(cover, b.turn + i);
    if (x.u.side === 'hero') leapt(line, ++steps, t);
  };
  const out: Slot[] = [];
  for (let i = 0; i < n; i++) {
    const x = first(line);
    out.push({ ...ref(x.u), shade: shadeAt(cover, b.turn + i), ...(b.lures[b.turn + i] !== undefined && { lure: true }) });
    pass(x, i);
  }
  return out;
}

/** A copy of the battle to try a move on: nothing misses, and foes don't fall or change their ways, which the strip must not give away. */
function rehearsal(b: Battle): Battle {
  const copy = (u: Unit): Unit => ({ ...u, status: { ...u.status }, ...(u.side === 'foe' && alive(u) && { hp: 1e9, mhp: 1e9 }) });
  return { ...b, heroes: b.heroes.map(copy), foes: b.foes.map(copy), shade: { ...b.shade }, cover: { ...b.cover }, lures: { ...b.lures }, dueted: { ...b.dueted }, away: [...b.away], inv: { ...b.inv }, rand: () => 0.5 };
}

/** What a skill would be used on before anyone has been pointed at, for the strip. */
export function tryOut(b: Battle, sk: Skill): Action {
  const target = Math.max(0, sk.target === 'enemy' ? b.foes.findIndex(alive) : sk.target === 'deadAlly' ? b.heroes.findIndex((h) => !alive(h)) : sk.target === 'ally' ? b.heroes.findIndex(alive) : 0);
  return { kind: 'skill', skill: sk.id, target };
}
/** The same for an item. */
export const tryItem = (b: Battle, item: string): Action => ({ kind: 'item', item, target: Math.max(0, b.heroes.findIndex((h) => alive(h) === (ITEMS[item].target !== 'deadAlly'))) });

/** Just after whoever is next in line. */
function waitUntil(line: { u: Unit; at: number }[], me: { u: Unit; at: number }) {
  const next = line.filter((x) => x !== me).sort((a, c) => a.at - c.at);
  if (!next.length) return me.at;
  return next[1] ? next[0].at + Math.min(0.01, (next[1].at - next[0].at) / 2) : next[0].at + 0.01;
}
/** Somebody waited: a thief takes the turn they left. */
function robbed(line: { u: Unit; at: number }[]) {
  const t = line.find((x) => x.u.foe?.thieves);
  if (t) t.at = Math.min(...line.map((x) => x.at)) - 0.001;
  return t;
}
/** The Hare's Foot: every third turn of whoever carries it leads sooner to the next. */
const hop = (u: Unit, turns: number) => (turns % 3 ? 1 : 1 - charm(u, 'haresfoot'));
/** Something that counts the party's turns, and jumps in after every so many. */
function leapt(line: { u: Unit; at: number }[], steps: number, now: number) {
  const h = line.find((x) => x.u.foe?.leaps);
  if (h && steps % h.u.foe!.leaps! === 0) h.at = Math.min(now, ...line.map((x) => x.at)) - 0.001;
}
/** After its turn a `backward` foe turns the line round: whoever was next is last. It says so by where it stands, not in words. */
function turnRound(line: { u: Unit; at: number }[], me: { u: Unit; at: number }) {
  if (me.u.foe?.precedence && line.length > 1) {
    // "after you": whoever was next goes behind everybody
    const next = first(line.filter((x) => x !== me));
    next.at = Math.max(...line.map((x) => x.at)) + 0.01;
  }
  if (!me.u.foe?.backward) return;
  const rest = line.filter((x) => x !== me).sort((a, c) => a.at - c.at);
  const times = rest.map((x) => x.at).reverse();
  rest.forEach((x, i) => (x.at = times[i]));
}
/** A night that lengthens: one more turn of shade in every eight, until it is all there is, and then it begins again. */
const nightAfter = (b: Battle) => ({ from: b.shade.from, len: b.shade.len >= PERIOD ? 2 : b.shade.len + 1 });
/** Somebody here is using up the shade. */
const scarce = (b: Battle) => b.foes.some((f) => alive(f) && f.foe!.scarce);
/** What a hero's turn does to shade that is running out: one taken in it leaves less, and three in the sun bring a turn of it back. */
function ration(b: Battle, turn: number) {
  if (shadeAt(b, turn)) {
    // shade that somebody made is theirs to spend
    if (!(turn in b.cover)) b.shade.len = Math.max(0, b.shade.len - 1);
  } else if (++b.sunny >= 3) {
    b.sunny = 0;
    b.shade.len = Math.min(4, b.shade.len + 1);
  }
}
const pushed = (at: number, now: number, u: Unit, by: number) => Math.max(now + 0.001, at + gap(u) * by);
/** How far this unit's skill moves a turn (Teo moves it further). A boss gives less ground, and half as much again each time until it has had a turn. */
const pushBy = (u: Unit, t: Unit, push: number) => push * (u.id === 'teo' ? 1.5 : 1) * (t.foe?.boss && push > 0 ? 0.6 * 0.5 ** (t.shoved ?? 0) : 1);
function paintShade(b: Pick<Battle, 'turn' | 'cover'>, n: number) {
  for (let i = 1; i <= Math.abs(n); i++) b.cover[b.turn + i] = n > 0;
}
// ------------------------------------------------------------------ actions

const charm = (u: Unit, id: string) => (u.charm?.id === id ? u.charm.n : 0);
export const skillCost = (b: Battle, sk: Skill, u?: Unit) => (u && u.skillsUsed < charm(u, 'tinrooster') ? 0 : Math.ceil(sk.mp * (inShade(b) ? SHADE_COST : 1) * (u?.waited ? 1 - charm(u, 'magpiering') : 1)));
/** Whoever does a duet with this hero. */
export const partner = (b: Battle, u: Unit, sk: Skill) => (sk.pair ? b.heroes.find((h) => h !== u && sk.pair!.includes(h.id)) : undefined);
/** A pair does its duet once a battle; those who know each other well, twice. */
export const duetsLeft = (b: Battle, id: string) => (b.ranks[id] > 2 ? 2 : 1) - (b.dueted[id] ?? 0);
/** Two turns are close enough for a duet when they stand side by side (or, for old friends, with one other between). */
function together(b: Battle, u: Unit, sk: Skill) {
  const mate = partner(b, u, sk);
  if (!mate || !duetsLeft(b, sk.id) || !canAct(mate) || mate.mp < skillCost(b, sk)) return false;
  return forecast(b, b.ranks[sk.id] > 1 ? 3 : 2).slice(1).some((s) => s.side === 'hero' && s.idx === mate.idx);
}
/** The duets that could be done this very turn. */
export const duetsNow = (b: Battle, u: Unit) => u.skills.filter((id) => SKILLS[id].pair && canUse(b, u, SKILLS[id]));
export function canUse(b: Battle, u: Unit, sk: Skill) {
  if (b.away.includes(sk.id) || (sk.pair && !together(b, u, sk))) return false;
  return u.mp >= skillCost(b, sk, u) && (sk.target !== 'deadAlly' || b.heroes.some((h) => !alive(h)));
}
export const canWait = (b: Battle, u: Unit) => !u.waited && live(b).length > 1;
export const canRun = (b: Battle) => !b.boss;

function targetsOf(b: Battle, u: Unit, sk: Skill, target: number): Unit[] {
  const mine = u.side === 'hero' ? b.heroes : b.foes;
  const theirs = u.side === 'hero' ? b.foes : b.heroes;
  switch (sk.target) {
    case 'enemy': {
      const t = theirs[target];
      return t && alive(t) ? [t] : target < 0 ? [] : theirs.filter(alive).slice(0, 1);
    }
    case 'enemies': return theirs.filter(alive);
    case 'ally': return mine[target] && alive(mine[target]) ? [mine[target]] : [];
    case 'allies': return mine.filter(alive);
    case 'self': return [u];
    case 'deadAlly': return mine[target] && !alive(mine[target]) ? [mine[target]] : [];
  }
}

function affinity(t: Unit, el?: Element) {
  if (!el || !t.foe) return { mul: 1, weak: false, resist: false };
  if (t.foe.weak?.includes(el)) return { mul: 1.5, weak: true, resist: false };
  if (t.foe.resist?.includes(el)) return { mul: 0.5, weak: false, resist: true };
  return { mul: 1, weak: false, resist: false };
}

function light(u: Unit): 'sun' | 'shade' | undefined {
  return u.lit === 'sun' && u.id === 'smudge' ? undefined : u.lit;
}

/** What stands behind a skill: attack or magic, or for a duet the better of the two from both heroes. */
function might(b: Battle, u: Unit, sk: Skill) {
  const mate = partner(b, u, sk);
  if (mate) return (Math.max(u.atk, u.mag) + Math.max(mate.atk, mate.mag)) / 2;
  return sk.kind === 'phys' ? u.atk : u.mag;
}

/** One hit. Damage before the dice, so an auto-player can weigh skills with it too. */
export function expected(b: Battle, u: Unit, t: Unit, sk: Skill, shade = inShade(b)): number {
  const phys = sk.kind === 'phys';
  let d = might(b, u, sk) * sk.power * (60 / (60 + (phys ? t.def : t.mdef)));
  d *= affinity(t, sk.element).mul * (sk.hits ?? 1);
  if (!shade) d *= SUN_POWER * (sk.inSun ?? 1);
  else d *= sk.inShade ?? 1;
  if (u.status.atkUp) d *= MIGHT;
  if (u.waited && u.id === 'maris') d *= 1.25;
  if (u.rested) d *= 1 + charm(u, 'sparechair');
  if (light(t) === 'sun') d *= SUN_HURT;
  if (t.status.defUp) d *= WARD;
  if (t.guard) d *= GUARD;
  if (t.lit === 'shade') d *= Math.max(1, charm(u, 'glasseye'));
  if (t.foe?.lofty && t.lit !== 'shade') d *= t.foe.lofty;
  if (t.foe?.murky && shade) d *= t.foe.murky;
  if (t.foe?.unseen && shade) d *= t.foe.unseen;
  if (u.foe?.stretches) d *= 1 + u.foe.stretches * (u.size ?? 0);
  if (t.foe?.stretches) d *= 1 - 0.07 * (t.size ?? 0);
  if (t.foe?.fussy && t.tasted === sk.kind) d *= t.foe.fussy;
  // a moon can only be hit where it shows, and only strikes with as much
  if (t.foe?.wanes) d *= 0.3 + 1.25 * faceOf(t);
  if (u.foe?.wanes) d *= 0.65 + 0.6 * faceOf(u);
  if (!u.turns) d *= 1 + charm(u, 'placecard');
  if (b.before?.side === 'hero' && b.before.idx !== u.idx) d *= 1 + charm(u, 'kitestring');
  if (t.foe?.guarded && b.foes.some((f) => f !== t && alive(f))) d *= t.foe.guarded;
  const sear = SEARING[sk.id];
  if (sear) d *= sear[light(t) === 'sun' ? 0 : 1];
  return d;
}

/** How much of a waxing and waning foe is showing. */
export const faceOf = (u: Unit) => u.foe!.wanes![u.turns % u.foe!.wanes!.length];

export const ATTACK: Skill = { id: 'attack', name: '', mp: 0, target: 'enemy', kind: 'phys', power: 1, fx: 'attack' as Skill['fx'], desc: '' };

function hurt(b: Battle, t: Unit, amount: number, evs: Ev[], { lands, ...x }: { crit?: boolean; weak?: boolean; resist?: boolean; /** it was put off before, and can't be again */ lands?: boolean } = {}) {
  t.rested = false;
  const owed = charm(t, 'receipt');
  if (owed && !t.paid) {
    t.paid = true;
    amount = Math.round(amount * (1 - owed));
    evs.push({ t: 'msg', text: `${t.name} shows the Receipt.` });
    if (!amount) return;
  }
  if (t.shield) {
    const taken = Math.min(t.shield, amount);
    t.shield -= taken;
    evs.push({ t: 'shield', ...ref(t), amount: -taken, shield: t.shield });
    amount -= taken;
    if (!amount) return;
  }
  if (t.foe?.putsoff && !lands) {
    t.owed = (t.owed ?? 0) + amount;
    evs.push({ t: 'dmg', ...ref(t), amount, hp: t.hp, ...x }, { t: 'owed', ...ref(t), amount: t.owed });
    return;
  }
  const saved = charm(t, 'stopwatch');
  if (saved && !t.spared && amount >= t.hp) {
    t.spared = true;
    t.hp = Math.max(1, Math.round(t.mhp * saved));
    evs.push({ t: 'dmg', ...ref(t), amount, hp: t.hp, ...x }, { t: 'msg', text: `${t.name}'s watch ticks, once.` });
    return;
  }
  // nothing ends before the morning
  t.hp = Math.max(t.foe && night(b) ? Math.min(t.hp, Math.round(t.mhp * LEFT)) : 0, t.hp - amount);
  evs.push({ t: 'dmg', ...ref(t), amount, hp: t.hp, ...x });
  if (t.hp > 0) {
    if (t.status.sleep) {
      delete t.status.sleep;
      evs.push({ t: 'status', ...ref(t), status: 'sleep', on: false });
    }
    return;
  }
  if (t.status.bound) untie(b, evs);
  if (t.foe?.tidies) b.away = [];
  Object.assign(t, { status: {}, guard: false, charging: false, waited: false, lit: undefined, shield: 0 });
  evs.push({ t: 'ko', ...ref(t) });
  const buoy = t.side === 'hero' && !b.buoyed ? b.heroes.find((h) => charm(h, 'lifebuoy') && (h === t || alive(h))) : undefined;
  if (buoy) {
    b.buoyed = true;
    evs.push({ t: 'msg', text: `${buoy.name}'s Life Buoy brings ${t === buoy ? 'them' : t.name} up again.` });
    t.hp = Math.max(1, Math.round(t.mhp * charm(buoy, 'lifebuoy')));
    evs.push({ t: 'revive', ...ref(t), hp: t.hp });
    return;
  }
  if (b.foes.every((f) => !alive(f))) b.over = 'win';
  else if (b.heroes.every((h) => !alive(h))) b.over = 'lose';
  const dusk = charm(t, 'smallevening');
  if (!dusk || b.over) return;
  paintShade(b, dusk);
  evs.push({ t: 'msg', text: 'It is evening, for a moment.' }, { t: 'dial' });
  for (const h of b.heroes) if (alive(h)) heal(h, h.mhp * dusk * 0.1, evs);
}

/** What a night has left when the morning comes, at the least. */
const LEFT = 0.16;

/** The string between two heroes comes undone. */
function untie(b: Battle, evs: Ev[]) {
  for (const h of b.heroes) if (h.status.bound) {
    delete h.status.bound;
    evs.push({ t: 'status', ...ref(h), status: 'bound', on: false });
  }
}
/** A mark over whoever has hurt this foe most since its last turn. */
function blame(b: Battle, u: Unit, evs: Ev[]) {
  const worst = Object.entries(u.sore ?? {}).filter(([i]) => alive(b.heroes[+i])).sort((x, y) => y[1] - x[1])[0]?.[0];
  for (const h of b.heroes) {
    const on = worst !== undefined && h.idx === +worst;
    if (on === !!h.status.marked) continue;
    if (on) h.status.marked = LASTS;
    else delete h.status.marked;
    evs.push({ t: 'status', ...ref(h), status: 'marked', on });
  }
}

function phases(t: Unit, b: Battle, evs: Ev[]) {
  const p = t.foe?.phases?.[t.phase];
  if (!p || !alive(t) || t.hp / t.mhp > p.below) return;
  enter(t, p, b, evs);
}
function enter(t: Unit, p: FoePhase, b: Battle, evs: Ev[]) {
  t.phase++;
  if (p.rule) t.foe = { ...t.foe!, ...p.rule };
  if (p.dawnIn) {
    b.dawn = b.turn + p.dawnIn;
    b.cover = {};
  }
  t.moves = p.moves;
  if (p.power) {
    t.atk = Math.round(t.atk * p.power);
    t.mag = Math.round(t.mag * p.power);
  }
  if (p.shadeLen) b.shade.len = p.shadeLen;
  evs.push({ t: 'msg', text: p.text }, { t: 'dial' });
}

function heal(t: Unit, amount: number, evs: Ev[]) {
  const n = Math.min(t.mhp - t.hp, Math.round(amount));
  t.hp += n;
  evs.push({ t: 'heal', ...ref(t), amount: n, hp: t.hp });
  const over = Math.min(Math.round(amount) - n, Math.round(t.mhp * charm(t, 'copperbell')) - t.shield);
  if (over <= 0) return;
  t.shield += over;
  evs.push({ t: 'shield', ...ref(t), amount: over, shield: t.shield });
}
function revive(b: Battle, t: Unit, share: number, evs: Ev[]) {
  // whose turn it is has to be read first: once up, whoever fell long ago would count as the next in line
  t.at = current(b).at + gap(t) * 0.8;
  t.hp = Math.max(1, Math.round(t.mhp * share));
  evs.push({ t: 'revive', ...ref(t), hp: t.hp });
}
function cure(t: Unit, evs: Ev[]) {
  for (const k of ['poison', 'sleep', 'slow'] as const) delete t.status[k];
  evs.push({ t: 'status', ...ref(t), status: 'cure', on: true });
}
/** a status that doesn't wear off by itself */
const LASTS = 999;
function addStatus(b: Battle, t: Unit, s: StatusId, chance: number, evs: Ev[]) {
  if (!alive(t) || b.rand() >= chance) return;
  if (t.foe?.boss && s === 'sleep') return void evs.push({ t: 'miss', ...ref(t) });
  t.status[s] = s === 'sleep' ? 2 : s === 'poison' ? 4 : 3;
  evs.push({ t: 'status', ...ref(t), status: s, on: true });
}

function useSkill(b: Battle, u: Unit, sk: Skill, target: number, evs: Ev[]) {
  let ts = targetsOf(b, u, sk, target);
  if (u.foe?.unseen && sk.target !== 'self') ts = ts.filter((t) => t.side === 'foe' || t.lit !== 'shade');
  // Juno steps in front of a blow meant for someone badly hurt
  if (u.side === 'foe' && sk.target === 'enemy' && sk.kind === 'phys' && ts[0]) {
    const juno = b.heroes.find((h) => h.id === 'juno' && h !== ts[0] && alive(h) && !h.status.sleep && h.hp > h.mhp / 3);
    if (juno && ts[0].hp < ts[0].mhp / 3) {
      evs.push({ t: 'msg', text: `Juno steps in front of ${ts[0].name}.` });
      ts = [juno];
    }
  }
  const mate = partner(b, u, sk);
  evs.push({ t: 'act', ...ref(u), label: sk.name, fx: sk.fx, targets: ts.map(ref), with: mate && ref(mate) });
  const now = u.at;
  const struck = new Set<Unit>();
  for (const t of ts) {
    for (let h = 0; h < (sk.hits ?? 1) && (alive(t) || sk.target === 'deadAlly') && alive(u) && !b.over; h++) {
      let landed = true;
      if (sk.kind === 'phys' || sk.kind === 'magic') {
        if (light(t) === 'shade' && !SEARING[sk.id] && !charm(u, 'glasseye') && b.rand() < SHADE_MISS) {
          landed = false;
          evs.push({ t: 'miss', ...ref(t) });
        } else {
          const crit = sk.kind === 'phys' && b.rand() < 0.06;
          const d = (expected(b, u, t, sk) / (sk.hits ?? 1)) * (0.92 + b.rand() * 0.16) * (crit ? 1.5 : 1);
          const a = affinity(t, sk.element);
          const before = t.hp;
          hurt(b, t, Math.max(1, Math.round(d)), evs, { crit, weak: a.weak, resist: a.resist });
          phases(t, b, evs);
          struck.add(t);
          if (t.foe?.grudges && u.side === 'hero' && alive(t)) {
            t.sore = { ...t.sore, [u.idx]: (t.sore?.[u.idx] ?? 0) + before - t.hp };
            blame(b, t, evs);
          }
          const tied = u.foe && sk.target === 'enemy' && t.status.bound ? b.heroes.find((o) => o !== t && o.status.bound) : undefined;
          const string = b.foes.find((f) => alive(f) && f.foe!.ties);
          if (tied && string && !b.over) hurt(b, tied, Math.max(1, Math.round(d * string.foe!.ties!.share)), evs);
          const glare = t.foe?.glare;
          if (glare && !inShade(b) && alive(u) && before > t.hp && !b.over) {
            evs.push({ t: 'msg', text: 'The light comes back off it.' });
            hurt(b, u, Math.max(1, Math.round((before - t.hp) * glare)), evs);
          }
          if (t.foe?.startles && alive(t)) {
            t.at = pushed(t.at, now, t, -t.foe.startles);
            evs.push({ t: 'push', ...ref(t), later: false });
          }
          const back = (sk.drain ?? 0) + (inShade(b) ? charm(u, 'inkwell') : 0);
          if (back && alive(u) && before > t.hp) heal(u, (before - t.hp) * back, evs);
        }
      } else if (sk.kind === 'heal') heal(t, might(b, u, sk) * sk.power * (0.95 + b.rand() * 0.1) * (u.waited && u.id === 'maris' ? 1.25 : 1), evs);
      if (!landed) continue;
      if (sk.status === 'cure') cure(t, evs);
      else if (sk.status === 'revive') revive(b, t, sk.power, evs);
      else if (sk.status) addStatus(b, t, sk.status, sk.chance ?? 1, evs);
      if (sk.push && alive(t) && t !== u) {
        t.at = pushed(t.at, now, t, pushBy(u, t, sk.push));
        if (sk.push > 0) t.shoved = (t.shoved ?? 0) + 1;
        evs.push({ t: 'push', ...ref(t), later: sk.push > 0 });
      }
    }
  }
  if (u.side === 'hero' && struck.size && night(b) && b.dawn! > b.turn + 1) {
    b.dawn!--;
    evs.push({ t: 'dial' });
  }
  for (const t of struck) if (t.foe && alive(t)) {
    if (t.foe.dozes && !t.awake) stir(b, t, now, evs);
    if (t.foe.fussy) {
      if (t.tasted === sk.kind) evs.push({ t: 'msg', text: `${t.name} has had that already.` });
      t.tasted = sk.kind;
    }
    if (t.foe.lengthens && sk.element === 'light' && b.shade.len > 1) {
      b.shade = { ...b.shade, len: b.shade.len - 1 };
      evs.push({ t: 'msg', text: 'The night draws in a little.' }, { t: 'dial' });
    }
  }
  // the Smaller Claw answers a blow taken on guard
  if (u.side === 'foe' && sk.kind === 'phys') for (const t of ts) {
    const n = charm(t, 'pinchclaw');
    if (!n || !t.guard || !alive(t) || !alive(u) || b.over) continue;
    evs.push({ t: 'act', ...ref(t), label: '', fx: 'attack', targets: [ref(u)] });
    hurt(b, u, Math.max(1, Math.round(expected(b, t, u, ATTACK) * n)), evs);
    phases(u, b, evs);
  }
  if (sk.shade) {
    paintShade(b, sk.shade);
    evs.push({ t: 'dial' });
  }
}

/** Before everybody who hasn't had this moment yet. */
const upNext = (line: { u: Unit; at: number }[], who: Unit, now: number) => Math.max(now + 0.001, Math.min(...line.filter((x) => x.u !== who && x.at > now).map((x) => x.at)) - 0.001);
/** A blow at something asleep: a few more like that and it will be up. */
function stir(b: Battle, t: Unit, now: number, evs: Ev[]) {
  const d = t.foe!.dozes!;
  t.noise = (t.noise ?? 0) + 1;
  if (t.noise < d.at) return void (t.noise === d.at - 1 && evs.push({ t: 'msg', text: d.stirs }));
  t.awake = 2;
  t.noise = 0;
  t.at = upNext(live(b).map((x) => ({ u: x, at: x.at })), t, now);
  evs.push({ t: 'doze', ...ref(t), on: false }, { t: 'msg', text: d.wakes }, { t: 'dial' });
}

/** Does what the last hero did, as well as this one can. With nothing to copy it is a plain blow. */
function again(b: Battle, u: Unit, target: number, evs: Ev[]) {
  const sk = b.last ? SKILLS[b.last] : ATTACK;
  // a kindness goes to whoever needs it most
  const low = () => b.heroes.filter(alive).reduce((a, h) => (h.hp / h.mhp < a.hp / a.mhp ? h : a)).idx;
  const at = sk.target === 'ally' ? low() : sk.target === 'deadAlly' ? b.heroes.findIndex((h) => !alive(h)) : target;
  if (sk.target === 'deadAlly' && at < 0) return useSkill(b, u, ATTACK, target, evs);
  useSkill(b, u, sk, at, evs);
}

/** Is the unit whose turn it is able to choose? If not, `act` still has to be called to pass its turn. */
export const canAct = (u: Unit) => alive(u) && !u.status.sleep;

/** Plays the current unit's turn. Foes choose for themselves; a sleeper's action is ignored. */
export function act(b: Battle, a?: Action): Ev[] {
  const u = current(b);
  const evs: Ev[] = [];
  if (a?.kind === 'wait' && canWait(b, u)) {
    const line = live(b).map((x) => ({ u: x, at: x.at }));
    const me = line.find((x) => x.u === u)!;
    u.at = me.at = waitUntil(line, me);
    const thief = robbed(line);
    if (thief) thief.u.at = thief.at;
    u.waited = true;
    const evs: Ev[] = [{ t: 'dial' }];
    if (thief) evs.push({ t: 'msg', text: `${thief.u.name} takes the turn you left.` });
    if (charm(u, 'level')) heal(u, u.mhp * charm(u, 'level'), evs);
    return evs;
  }
  if (!canAct(u)) {
    evs.push({ t: 'msg', text: `${u.name} is asleep.` });
    return endTurn(b, u, 0.8, evs);
  }
  u.guard = false;
  let time = 1;
  const standing = b.foes.filter(alive).length;
  if (u.side === 'foe') time = foeTurn(b, u, evs);
  else {
    switch (a?.kind) {
      case 'attack':
        useSkill(b, u, ATTACK, a.target, evs);
        break;
      case 'skill': {
        const sk = SKILLS[a.skill];
        if (!canUse(b, u, sk)) break;
        u.mp -= skillCost(b, sk, u);
        u.skillsUsed++;
        evs.push({ t: 'mp', ...ref(u), mp: u.mp });
        time = sk.time ?? 1;
        if (sk.repeats) again(b, u, a.target, evs);
        else {
          const mate = partner(b, u, sk);
          if (mate) {
            mate.mp -= skillCost(b, sk);
            evs.push({ t: 'mp', ...ref(mate), mp: mate.mp });
          }
          useSkill(b, u, sk, a.target, evs);
          if (mate) {
            // that was their turn as well
            b.dueted[sk.id] = (b.dueted[sk.id] ?? 0) + 1;
            mate.at += gap(mate);
            mate.turns++;
            mate.guard = mate.waited = false;
            const lit = inShade(b) ? 'shade' : 'sun';
            if (alive(mate) && mate.lit !== lit) evs.push({ t: 'light', ...ref(mate), lit });
            if (alive(mate)) mate.lit = lit;
          } else b.last = sk.id;
        }
        break;
      }
      case 'item': {
        const it = ITEMS[a.item];
        const t = b.heroes[a.target];
        if (!(b.inv[a.item] > 0) || !t || alive(t) === (it.target === 'deadAlly')) break;
        if (--b.inv[a.item] <= 0) delete b.inv[a.item];
        evs.push({ t: 'act', ...ref(u), label: it.name, fx: 'item', targets: [ref(t)] });
        if (it.hp) heal(t, it.hp, evs);
        if (it.mp) {
          const gain = Math.min(it.mp, t.mmp - t.mp);
          t.mp += gain;
          evs.push({ t: 'mp', ...ref(t), mp: t.mp, gain });
        }
        // the Other Glove: what is handed to somebody else is half for whoever hands it
        const share = t !== u ? charm(u, 'otherglove') : 0;
        if (share && it.hp) heal(u, it.hp * share, evs);
        if (share && it.mp && u.mp < u.mmp) {
          const gain = Math.min(Math.round(it.mp * share), u.mmp - u.mp);
          u.mp += gain;
          evs.push({ t: 'mp', ...ref(u), mp: u.mp, gain });
        }
        if (it.cure) cure(t, evs);
        if (it.revive) revive(b, t, it.revive, evs);
        time = 0.8;
        break;
      }
      case 'defend':
        u.guard = true;
        evs.push({ t: 'act', ...ref(u), label: 'Defend', fx: 'defend', targets: [] });
        if (charm(u, 'parasol')) {
          paintShade(b, charm(u, 'parasol'));
          evs.push({ t: 'dial' });
        }
        time = 0.7;
        break;
      case 'run':
        if (canRun(b) && b.rand() < 0.7) {
          b.over = 'escape';
          return [{ t: 'escape' }];
        }
        evs.push({ t: 'msg', text: 'No way through!' });
        break;
    }
  }
  if (u.side === 'hero') {
    b.prev = u.idx;
    // a duet is nobody's in particular: it can't be put away, and neither can what came before it
    if (a?.kind === 'skill') b.fresh = !SKILLS[a.skill].pair;
  }
  if (b.foes.filter(alive).length < standing) time *= 1 - charm(u, 'whistle');
  return endTurn(b, u, time, evs);
}

function endTurn(b: Battle, u: Unit, time: number, evs: Ev[]): Ev[] {
  u.turns++;
  u.waited = false;
  u.shoved = 0;
  u.rested = true;
  if (alive(u)) {
    const lit = inShade(b) ? 'shade' : 'sun';
    if (lit !== u.lit) evs.push({ t: 'light', ...ref(u), lit });
    u.lit = lit;
    const lamp = lit === 'shade' && !b.over && u.hp < u.mhp ? charm(u, 'nightlight') : 0;
    if (lamp) heal(u, u.mhp * lamp, evs);
    const back = lit === 'sun' ? Math.min(charm(u, 'brasspin'), u.mmp - u.mp) : 0;
    if (back) {
      u.mp += back;
      evs.push({ t: 'mp', ...ref(u), mp: u.mp });
    }
    if (u.foe?.basks && lit === 'sun' && u.hp < u.mhp && !b.over) {
      evs.push({ t: 'msg', text: `${u.name} drinks the light.` });
      heal(u, u.mhp * u.foe.basks, evs);
    }
    if (u.status.poison && !b.over) hurt(b, u, Math.max(1, Math.round(u.mhp * (u.foe?.boss ? 0.012 : 0.06))), evs);
    if (u.foe?.putsoff && u.owed && !b.over) {
      const p = u.foe.putsoff;
      if (lit === 'shade') {
        evs.push({ t: 'msg', text: p.now });
        const sum = Math.round(u.owed);
        u.owed = 0;
        evs.push({ t: 'owed', ...ref(u), amount: 0 });
        hurt(b, u, sum, evs, { lands: true });
      } else {
        u.owed = Math.round(u.owed * (1 - p.share));
        evs.push({ t: 'msg', text: p.later }, { t: 'owed', ...ref(u), amount: u.owed });
      }
    }
    if (alive(u)) phases(u, b, evs);
    for (const k of Object.keys(u.status) as StatusId[]) {
      if (--u.status[k]! > 0) continue;
      delete u.status[k];
      evs.push({ t: 'status', ...ref(u), status: k, on: false });
    }
  }
  const again = !!u.foe?.rouses && !u.again && !inShade(b) && alive(u) && !b.over;
  if (again) evs.push({ t: 'msg', text: `The light is on ${u.name}. It goes again.` });
  u.again = again;
  const now = u.at;
  u.at += gap(u) * (again ? 0 : time * hop(u, u.turns));
  if (alive(u)) {
    const line = live(b).map((x) => ({ u: x, at: x.at }));
    turnRound(line, line.find((x) => x.u === u)!);
    for (const x of line) x.u.at = x.at;
    if (u.foe?.lengthens && !b.over) b.shade = nightAfter(b);
    if (u.foe?.wanes && !b.over) face(u, evs);
  }
  if (u.awake && alive(u) && --u.awake === 0) evs.push({ t: 'doze', ...ref(u), on: true }, { t: 'msg', text: u.foe!.dozes!.sleeps });
  if (u.side === 'hero' && !b.over) {
    // two who are tied, one straight after the other: that is how a knot comes undone
    const last = b.before?.side === 'hero' ? b.heroes[b.before.idx] : undefined;
    if (u.status.bound && last !== u && last?.status.bound) {
      untie(b, evs);
      evs.push({ t: 'msg', text: 'The knot comes undone.' });
    }
    if (scarce(b)) {
      const had = b.shade.len;
      ration(b, b.turn);
      if (had && !b.shade.len) evs.push({ t: 'msg', text: 'There is no shade left to stand in.' });
      else if (!had && b.shade.len) evs.push({ t: 'msg', text: 'A little shade comes back.' });
    }
  }
  if (u.foe?.grudges && alive(u)) {
    u.sore = {};
    blame(b, u, evs);
  }
  b.before = ref(u);
  if (u.side === 'hero') {
    b.steps++;
    const line = live(b).map((x) => ({ u: x, at: x.at }));
    leapt(line, b.steps, now);
    for (const x of line) if (x.u.at !== x.at) {
      x.u.at = x.at;
      evs.push({ t: 'msg', text: `${x.u.name} counts to ${x.u.foe!.leaps === 3 ? 'three' : 'two'}.` });
    }
  }
  const lure = b.lures[b.turn];
  if (lure !== undefined) {
    delete b.lures[b.turn];
    const angler = b.foes[lure];
    if (alive(angler) && alive(u) && u.side === 'hero' && !b.over) {
      evs.push({ t: 'msg', text: 'The little light shuts its mouth.' });
      useSkill(b, angler, SKILLS[angler.foe!.hangs!.skill], u.idx, evs);
    }
  }
  const dim = inShade(b);
  const tall = b.foes.find((f) => alive(f) && f.foe!.stretches);
  if (tall && !b.over) {
    const was = tall.size ?? 0;
    tall.size = Math.max(0, Math.min(TALL, was + (dim ? -2 : 1)));
    if (tall.size !== was) evs.push({ t: 'size', ...ref(tall), share: tall.size / TALL });
    if (tall.size === TALL && was < TALL) evs.push({ t: 'msg', text: `${tall.name} goes all the way to the edge of the world.` });
  }
  delete b.cover[b.turn];
  b.turn++;
  evs.push({ t: 'dial' });
  toll(b, evs);
  if (b.turn === b.dawn && !b.over) for (const f of b.foes) if (alive(f) && f.foe!.phases?.[f.phase]) enter(f, f.foe!.phases[f.phase], b, evs);
  const cock = b.foes.find((f) => alive(f) && f.foe!.crows);
  if (cock && dim && !inShade(b) && !b.over) {
    evs.push({ t: 'msg', text: cock.foe!.crows!.text });
    useSkill(b, cock, SKILLS[cock.foe!.crows!.skill], 0, evs);
  }
  const over = b.foes.find((f) => f.foe!.flips);
  if (over && !alive(over)) b.flips = undefined;
  else if (over && !b.over && b.turn % b.flips! === 0) evs.push({ t: 'msg', text: over.foe!.flips!.text });
  return evs;
}

/** as tall as anything gets */
export const TALL = 6;

// ------------------------------------------------------------------ foes

/** A clock that strikes: a word of warning, then light on everyone who isn't in the shade. */
function toll(b: Battle, evs: Ev[]) {
  const u = b.foes.find((f) => alive(f) && f.foe!.tolls);
  if (!u || b.over) return;
  const { every, power, warn, text, shade, skill = 'f_toll' } = u.foe!.tolls!;
  const sk = SKILLS[skill];
  const m = b.turn % every;
  if (m === every - 3) evs.push({ t: 'msg', text: warn });
  if (m) return;
  const lit = b.heroes.filter((h) => alive(h) && light(h) === (shade ? 'shade' : 'sun'));
  evs.push({ t: 'msg', text }, { t: 'act', ...ref(u), label: sk.name, fx: sk.fx, targets: lit.map(ref) });
  for (const h of lit) if (!b.over) hurt(b, h, Math.max(1, Math.round(expected(b, u, h, { ...sk, power }, true) * (0.94 + b.rand() * 0.12))), evs);
}

/** Says how much of a moon is showing, for the scene to light it by. */
function face(u: Unit, evs: Ev[]) {
  const share = faceOf(u);
  evs.push({ t: 'face', ...ref(u), share });
  if (share >= 1) evs.push({ t: 'msg', text: 'All of its face is turned this way.' });
  else if (!share) evs.push({ t: 'msg', text: 'It has turned its face right away.' });
}

function foeTurn(b: Battle, u: Unit, evs: Ev[]): number {
  const z = u.foe!.dozes;
  if (z && !u.awake) {
    // it snores, and things settle down
    u.noise = Math.max(0, (u.noise ?? 0) - 2);
    useSkill(b, u, SKILLS[z.snore], 0, evs);
    heal(u, u.mhp * 0.012, evs);
    return 1;
  }
  const n = u.foe!.tidies;
  if (n && b.fresh && b.last && !b.away.includes(b.last)) {
    b.away.push(b.last);
    evs.push({ t: 'msg', text: `${u.name} puts ${SKILLS[b.last].name} away in a drawer.` });
    if (b.away.length > n) evs.push({ t: 'msg', text: `${SKILLS[b.away.shift()!].name} falls out of another one.` });
  }
  b.fresh = false;
  if (u.foe!.ties && !b.heroes.some((h) => h.status.bound)) {
    const up = b.heroes.filter(alive);
    if (up.length > 1) {
      const a = up.splice(Math.floor(b.rand() * up.length), 1)[0];
      const c = up[Math.floor(b.rand() * up.length)];
      evs.push({ t: 'msg', text: u.foe!.ties.text });
      for (const h of [a, c]) {
        h.status.bound = LASTS;
        evs.push({ t: 'status', ...ref(h), status: 'bound', on: true });
      }
    }
  }
  const h = u.foe!.hangs;
  if (h && !Object.keys(b.lures).length) {
    b.lures[b.turn + 2 + Math.floor(b.rand() * 3)] = u.idx;
    evs.push({ t: 'msg', text: h.text }, { t: 'dial' });
  }
  if (u.foe!.lengthens && b.shade.len >= PERIOD) {
    evs.push({ t: 'msg', text: 'It is all night, now. There is nothing else.' });
    useSkill(b, u, SKILLS[u.foe!.lengthens], 0, evs);
    return 1;
  }
  const c = u.foe!.charge;
  if (c && u.charging) {
    u.charging = false;
    evs.push({ t: 'charge', ...ref(u), on: false });
    useSkill(b, u, SKILLS[c.skill], 0, evs);
    u.lastMove = c.skill;
    return 1;
  }
  if (c && u.turns % c.every === c.every - 2) {
    u.charging = true;
    evs.push({ t: 'charge', ...ref(u), on: true }, { t: 'msg', text: c.text });
    return 1;
  }
  // a boss never makes the same move twice running
  const pool = u.moves.filter((m) => !(u.foe!.boss && m === u.lastMove) && !(m === 'f_wind' && u.status.atkUp));
  const m = pool[Math.floor(b.rand() * pool.length)];
  u.lastMove = m;
  // a copycat does whatever the party did last, whenever it was the hurting kind
  const seen = u.foe!.copies && b.last && b.last !== u.copied && SKILLS[b.last].target !== 'deadAlly' && b.rand() < 0.75 ? SKILLS[b.last] : undefined;
  const sk = seen ? { ...seen, power: seen.power * u.foe!.copies!, shade: seen.shade } : m === 'attack' ? ATTACK : SKILLS[m];
  if (seen) {
    u.copied = b.last;
    evs.push({ t: 'msg', text: `${u.name} has been watching.` });
  }
  if (u.foe!.interest) {
    u.atk *= 1 + u.foe!.interest;
    if (u.turns && u.turns % 6 === 0) evs.push({ t: 'msg', text: `${u.name} adds the interest.` });
  }
  const hs = b.heroes.filter(alive);
  if (u.foe!.drowse) {
    const cosy = hs.filter((h) => h.lit === 'shade' && !h.status.sleep);
    if (cosy.length) evs.push({ t: 'msg', text: 'It is so very comfortable in the shade.' });
    for (const h of cosy) addStatus(b, h, 'sleep', 0.45, evs);
  }
  if (u.foe!.sips) {
    const wet = hs.filter((h) => h.lit === 'shade' && h.mp > 0);
    if (wet.length) evs.push({ t: 'msg', text: `${u.name} drinks from the shade.` });
    for (const h of wet) {
      h.mp = Math.max(0, h.mp - u.foe!.sips);
      evs.push({ t: 'mp', ...ref(h), mp: h.mp });
    }
    if (wet.length) heal(u, u.mhp * 0.012 * wet.length, evs);
  }
  // foes lean toward whoever stands in the sun
  if (u.foe!.moth && !hs.some((h) => h.lit === 'sun')) {
    // before anyone has acted there is no light on them either: it only circles
    evs.push({ t: 'msg', text: `${u.name} circles the lamp.` });
    return 0.7;
  }
  if (u.foe!.unseen && sk.target !== 'self' && !hs.some((h) => h.lit !== 'shade')) {
    evs.push({ t: 'msg', text: `${u.name} feels about, and there is nobody there.` });
    return 0.8;
  }
  const looker = u.foe!.grudges ? b.heroes.find((h) => alive(h) && h.status.marked)?.idx : u.foe!.vain && b.prev !== undefined && alive(b.heroes[b.prev]) ? b.prev : undefined;
  if (looker !== undefined && sk.target === 'enemy') {
    useSkill(b, u, sk, looker, evs);
    return sk.time ?? 1;
  }
  const bag = u.foe!.unseen ? hs.filter((h) => h.lit !== 'shade') : u.foe!.moth ? hs.filter((h) => h.lit === 'sun') : hs.flatMap((h) => (light(h) === 'sun' ? [h, h] : [h]));
  useSkill(b, u, sk, sk.target === 'enemy' ? bag[Math.floor(b.rand() * bag.length)].idx : u.idx, evs);
  return sk.time ?? 1;
}
