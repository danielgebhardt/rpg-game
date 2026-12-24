/** The Long Noon's party and save. Pure: no drawing, no storage. */
import type { Dir } from '../../data/maps';
import { CALLINGS, type CallingId } from '../data/callings';
import { RANK_COST } from '../data/charms';
import { HEROES, HERO_IDS, type HeroId, type Stats } from '../data/heroes';
import { ITEMS, SLOTS, type Slot } from '../data/items';

export interface Hero {
  id: HeroId;
  level: number;
  xp: number;
  main: CallingId;
  second: CallingId;
  /** calling points earned in each calling; skills learned stay learned */
  cp: Partial<Record<CallingId, number>>;
  gear: Partial<Record<Slot, string>>;
  /** one charm each, if any */
  charm?: string;
  hp: number;
  mp: number;
}
export interface NoonState {
  version: 1;
  party: Hero[];
  inv: Record<string, number>;
  gold: number;
  flags: string[];
  /** charms owned, and their ranks (1 to 3) */
  charms: Record<string, number>;
  /** callings the party may take up at a campfire */
  callings: CallingId[];
  map: string;
  x: number;
  y: number;
  dir: Dir;
  /** a scene that has begun, or is about to, and isn't over: a save made meanwhile plays it when it is continued */
  then?: string;
  /** battles already won in the scene `then`: when it is played again it goes on after them */
  fought?: string[];
  playtime: number;
  savedAt?: number;
  /** the player's slot that this game belongs to, and when it was first saved (which tells two games apart) */
  slot?: 'manual' | 'manual2' | 'manual3';
  born?: number;
  /** what the corner map has seen of each dungeon floor */
  seen?: Record<string, string>;
}

export const MAX_LEVEL = 60;
/** XP from this level to the next. */
export const xpNeed = (level: number) => Math.round(20 * Math.pow(level, 1.55));

export function heroStats(h: Pick<Hero, 'id' | 'level' | 'main' | 'gear'>): Stats {
  const d = HEROES[h.id];
  const m = CALLINGS[h.main].mul;
  const at = (k: keyof Stats) => Math.round((d.base[k] + d.grow[k] * (h.level - 1)) * m[k]) + SLOTS.reduce((n, s) => n + (ITEMS[h.gear[s] ?? '']?.stats?.[k] ?? 0), 0);
  return { hp: at('hp'), mp: at('mp'), atk: at('atk'), mag: at('mag'), def: at('def'), mdef: at('mdef'), spd: at('spd') };
}

export function newHero(id: HeroId, level = 1, cp: Hero['cp'] = {}, gear: Hero['gear'] = {}): Hero {
  const d = HEROES[id];
  return rest({ id, level, xp: 0, main: d.main, second: d.second, cp, gear, hp: 1, mp: 0 });
}
export function rest(h: Hero): Hero {
  const s = heroStats(h);
  h.hp = s.hp;
  h.mp = s.mp;
  return h;
}

/** The skills of one calling a hero has learned, in order. */
export const learned = (h: Hero, c: CallingId) => CALLINGS[c].learns.filter((l) => (h.cp[c] ?? 0) >= l.cp).map((l) => l.skill);
/** What the hero can do now: the main calling's skills, then the second one's. */
/** A pair of heroes, always written the same way round: the id of their duet. */
export const duetId = (a: string, b: string) => (DUETS.includes(`${b}-${a}`) ? `${b}-${a}` : `${a}-${b}`);
export const DUETS = ['maris-smudge', 'maris-teo', 'maris-juno', 'juno-teo', 'juno-smudge', 'teo-smudge'];
/** How many talks these two have had by the fire. */
export const duetRank = (st: Pick<NoonState, 'flags'>, a: string, b: string) => [1, 2, 3].filter((n) => st.flags.includes(`talk:${duetId(a, b)}:${n}`)).length;
export const DUET_RULES: Record<number, string> = { 1: 'once in each battle, when their turns are side by side.', 2: 'it can now be done with one other turn between theirs.', 3: 'it can now be done twice in a battle.' };
/** The duets a hero has with others in the party. */
export const heroDuets = (st: NoonState, h: Hero) => DUETS.filter((d) => d.split('-').includes(h.id) && d.split('-').every((id) => st.party.some((p) => p.id === id)) && st.flags.includes(`talk:${d}:1`));
export const heroSkills = (h: Hero) => [...new Set([...learned(h, h.main), ...learned(h, h.second)])];
/** The next skill of a calling and how many points it still needs. */
export function nextSkill(h: Hero, c: CallingId) {
  const n = CALLINGS[c].learns.find((l) => (h.cp[c] ?? 0) < l.cp);
  return n && { skill: n.skill, left: n.cp - (h.cp[c] ?? 0) };
}

/** Runs a change that may move a hero's top HP and MP, keeping the share they had. */
function keepShare(h: Hero, f: () => void) {
  const was = heroStats(h);
  f();
  const s = heroStats(h);
  h.hp = h.hp <= 0 ? 0 : Math.max(1, Math.round((h.hp / was.hp) * s.hp));
  h.mp = Math.round((h.mp / Math.max(1, was.mp)) * s.mp);
}

/** Changes a hero's callings. The two swap places if the new one is already the other. */
export function setCalling(h: Hero, slot: 'main' | 'second', c: CallingId) {
  keepShare(h, () => {
    const other = slot === 'main' ? 'second' : 'main';
    if (h[other] === c) h[other] = h[slot];
    h[slot] = c;
  });
}

/** Puts an item on (or takes it off with ''), moving the old one back to the bag. */
export function equip(st: NoonState, h: Hero, slot: Slot, id: string) {
  const old = h.gear[slot];
  if (id && !(st.inv[id] > 0)) return;
  if (id) addItem(st, id, -1);
  if (old) addItem(st, old);
  // unlike a calling, gear never heals or hurts: HP is only cut down to the new top
  h.gear = { ...h.gear, [slot]: id || undefined };
  const s = heroStats(h);
  h.hp = Math.min(h.hp, s.hp);
  h.mp = Math.min(h.mp, s.mp);
}

/** Hands a charm to a hero, or takes theirs away with ''. There is one of each, so it leaves whoever had it. */
export function carry(st: NoonState, h: Hero, id: string) {
  if (id && !st.charms[id]) return;
  for (const p of st.party) if (p.charm === id) p.charm = undefined;
  h.charm = id || undefined;
}
/** What the next rank costs in sea glass; undefined at the top. */
export const rankCost = (st: NoonState, id: string): number | undefined => RANK_COST[st.charms[id] - 1];
export function strengthen(st: NoonState, id: string): boolean {
  const cost = rankCost(st, id);
  if (!cost || (st.inv.seaglass ?? 0) < cost) return false;
  addItem(st, 'seaglass', -cost);
  st.charms[id]++;
  return true;
}

/** Calling points after a fight: all of them to the main calling, half to the second. Returns the skills just learned. */
export function gainCp(h: Hero, cp: number): string[] {
  const had = new Set(heroSkills(h));
  h.cp[h.main] = (h.cp[h.main] ?? 0) + cp;
  h.cp[h.second] = (h.cp[h.second] ?? 0) + Math.floor(cp / 2);
  return heroSkills(h).filter((s) => !had.has(s));
}
/** Returns how many levels were gained. A level fills up the HP and MP it adds. */
export function gainXp(h: Hero, xp: number): number {
  let up = 0;
  h.xp += xp;
  while (h.level < MAX_LEVEL && h.xp >= xpNeed(h.level)) {
    const was = heroStats(h);
    h.xp -= xpNeed(h.level);
    h.level++;
    up++;
    const s = heroStats(h);
    if (h.hp > 0) h.hp += s.hp - was.hp;
    h.mp += s.mp - was.mp;
  }
  return up;
}

export function addItem(st: NoonState, id: string, n = 1) {
  st.inv[id] = (st.inv[id] ?? 0) + n;
  if (st.inv[id] <= 0) delete st.inv[id];
}
/** Is this flag set? Also reads `a+b` (both), `!a` (not) and `a+b|c` (either side), for who stands where on a map. */
export const has = (st: NoonState, flag: string) => holds(flag, (f) => st.flags.includes(f));
export const holds = (flag: string, on: (f: string) => boolean): boolean => /[+|!]/.test(flag)
  ? flag.split('|').some((either) => either.split('+').every((f) => (f[0] === '!' ? !on(f.slice(1)) : on(f)))) : on(flag);
export function set(st: NoonState, flag: string, on = true) {
  if (on && !has(st, flag)) st.flags.push(flag);
  if (!on) st.flags = st.flags.filter((f) => f !== flag);
}

export function newGame(): NoonState {
  return {
    version: 1,
    party: [newHero('maris', 1, {}, { weapon: 'boathook', armor: 'oilskin' })],
    inv: { tonic: 3 },
    gold: 40,
    flags: [],
    charms: {},
    callings: ['lancer', 'thief', 'warrior'],
    map: 'pw_home', x: 7, y: 5, dir: 'down', playtime: 0,
  };
}

/** Quick Heal: the cheapest heals first, from whoever has the MP, until nobody is below 90%. */
export function quickHeal(st: NoonState, amount: (caster: Hero) => number, cost: number) {
  let casts = 0;
  for (let i = 0; i < 40; i++) {
    const hurt = st.party.filter((h) => h.hp > 0 && h.hp < heroStats(h).hp * 0.9).sort((a, b) => a.hp / heroStats(a).hp - b.hp / heroStats(b).hp)[0];
    const healer = st.party.filter((h) => h.hp > 0 && h.mp >= cost && heroSkills(h).includes('heal')).sort((a, b) => amount(b) - amount(a))[0];
    if (!hurt || !healer) break;
    healer.mp -= cost;
    hurt.hp = Math.min(heroStats(hurt).hp, hurt.hp + amount(healer));
    casts++;
  }
  return casts;
}

/** The party for the test battles: level 10, a few skills into every calling. */
export function trialState(): NoonState {
  const cp = { warrior: 400, mage: 600, cleric: 600, thief: 400, lancer: 400, bellringer: 400 };
  return { ...newGame(), party: HERO_IDS.map((id) => newHero(id, 10, { ...cp })), inv: { strongtonic: 4, coolwater: 3, bitterleaf: 3, smelling: 2 }, gold: 0 };
}
