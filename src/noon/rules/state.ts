/** The Long Noon's party and save. Pure: no drawing, no storage keys shared with the first game. */
import { CALLINGS, type CallingId } from '../data/callings';
import { HEROES, HERO_IDS, type HeroId, type Stats } from '../data/heroes';

export interface Hero {
  id: HeroId;
  level: number;
  xp: number;
  main: CallingId;
  second: CallingId;
  /** calling points earned in each calling; skills learned stay learned */
  cp: Partial<Record<CallingId, number>>;
  hp: number;
  mp: number;
}
export interface NoonState {
  version: 1;
  party: Hero[];
  inv: Record<string, number>;
  gold: number;
  flags: string[];
}

export function heroStats(h: Pick<Hero, 'id' | 'level' | 'main'>): Stats {
  const d = HEROES[h.id];
  const m = CALLINGS[h.main].mul;
  const at = (k: keyof Stats) => Math.round((d.base[k] + d.grow[k] * (h.level - 1)) * m[k]);
  return { hp: at('hp'), mp: at('mp'), atk: at('atk'), mag: at('mag'), def: at('def'), mdef: at('mdef'), spd: at('spd') };
}

export function newHero(id: HeroId, level = 1, cp: Hero['cp'] = {}): Hero {
  const d = HEROES[id];
  const h: Hero = { id, level, xp: 0, main: d.main, second: d.second, cp, hp: 1, mp: 0 };
  return rest(h);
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
export const heroSkills = (h: Hero) => [...new Set([...learned(h, h.main), ...learned(h, h.second)])];

/** Changes a hero's callings. The two swap places if the new one is already the other. HP and MP keep their share. */
export function setCalling(h: Hero, slot: 'main' | 'second', c: CallingId) {
  const before = heroStats(h);
  const other = slot === 'main' ? 'second' : 'main';
  if (h[other] === c) h[other] = h[slot];
  h[slot] = c;
  const s = heroStats(h);
  h.hp = h.hp <= 0 ? 0 : Math.max(1, Math.round((h.hp / before.hp) * s.hp));
  h.mp = Math.round((h.mp / Math.max(1, before.mp)) * s.mp);
}

/** Calling points after a fight: all of them to the main calling, half to the second. Returns the skills just learned. */
export function gainCp(h: Hero, cp: number): string[] {
  const had = new Set(heroSkills(h));
  h.cp[h.main] = (h.cp[h.main] ?? 0) + cp;
  h.cp[h.second] = (h.cp[h.second] ?? 0) + Math.floor(cp / 2);
  return heroSkills(h).filter((s) => !had.has(s));
}

/** The party for the test battles: level 10, a few skills into every calling. */
export function trialState(): NoonState {
  const cp = { warrior: 200, mage: 320, cleric: 320, thief: 200, lancer: 200, bellringer: 200 };
  return { version: 1, party: HERO_IDS.map((id) => newHero(id, 10, { ...cp })), inv: { tonic: 4, coolwater: 3, bitterleaf: 3, smelling: 2 }, gold: 0, flags: [] };
}
