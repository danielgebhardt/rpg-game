/** Plays The Long Noon's battles for the tests: `sharp` reads the strip and uses the shade, `plain` ignores it. */
import { SKILLS } from '../src/noon/data/skills';
import { act, canAct, canUse, canWait, current, inShade, shadeAt, startBattle, type Action, type Battle, type Unit } from '../src/noon/rules/battle';
import { allOutAct } from '../src/noon/rules/auto';
import { HEROES, HERO_IDS } from '../src/noon/data/heroes';
import { newGame, newHero, type Hero, type NoonState } from '../src/noon/rules/state';

export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function choose(b: Battle, u: Unit, sharp: boolean): Action {
  const has = (id: string) => u.skills.includes(id) && canUse(b, u, SKILLS[id]);
  const cast = (skill: string, target = 0): Action => ({ kind: 'skill', skill, target });
  const up = b.heroes.filter((h) => h.hp > 0);
  const down = b.heroes.find((h) => h.hp <= 0);
  const low = up.reduce((a, h) => (h.hp / h.mhp < a.hp / a.mhp ? h : a));
  if (down && has('raise')) return cast('raise', down.idx);
  if (down && b.inv.smelling > 0) return { kind: 'item', item: 'smelling', target: down.idx };
  if (up.filter((h) => h.hp < h.mhp * 0.6).length >= 2 && has('mendall')) return cast('mendall');
  if (low.hp < low.mhp * 0.45) {
    if (has('heal')) return cast('heal', low.idx);
    const t = ['tonic', 'strongtonic'].find((i) => b.inv[i] > 0);
    if (low.hp < low.mhp * 0.35 && t) return { kind: 'item', item: t, target: low.idx };
  }
  if (sharp) {
    const brewing = b.foes.some((f) => f.charging);
    // out of the sun before the big one lands: wait for a shady turn, open the parasol, or at least brace
    if (brewing && !inShade(b)) {
      if (shadeAt(b, b.turn + 1) && canWait(b, u)) return { kind: 'wait' };
      if (has('parasol') && !shadeAt(b, b.turn + 2)) return cast('parasol');
      if (u.lit === 'sun') return { kind: 'defend' };
    }
    // the moth goes for whoever is in the sun: step into the shade when it's one turn away
    if (b.foes.some((f) => f.foe!.moth && f.hp > 0) && !inShade(b) && shadeAt(b, b.turn + 1) && canWait(b, u)) return { kind: 'wait' };
    // a clock about to strike: be in the shade when it does
    const strike = b.foes.find((f) => f.hp > 0 && f.foe!.tolls)?.foe!.tolls!.every;
    if (strike && strike - (b.turn % strike) <= 5 && !inShade(b)) {
      if (shadeAt(b, b.turn + 1) && canWait(b, u)) return { kind: 'wait' };
      if (has('parasol') && !shadeAt(b, b.turn + 2)) return cast('parasol');
    }
    // something hangs over this turn: let somebody else have it, or brace for the bite
    if (b.lures[b.turn] !== undefined) {
      const next = b.foes.concat(b.heroes).filter((x) => x.hp > 0 && x !== u).sort((x, y) => x.at - y.at)[0];
      if (next?.side === 'foe' && canWait(b, u)) return { kind: 'wait' };
      return { kind: 'defend' };
    }
    // this one puts to sleep whoever is in the shade
    if (b.foes.some((f) => f.foe!.drowse) && inShade(b) && !shadeAt(b, b.turn + 1) && canWait(b, u)) return { kind: 'wait' };
    if (b.boss && has('ward') && !u.status.defUp) return cast('ward');
  }
  return allOutAct(b, u);
}

export function fight(st: NoonState, troop: string, seed: number, sharp: boolean) {
  const b = startBattle(st, troop, seeded(seed));
  let n = 0;
  /** the party's HP at its worst moment, and how often somebody fell: healers hide how close it was by the end */
  let low = 1;
  let falls = 0;
  const share = () => b.heroes.reduce((s, h) => s + h.hp, 0) / b.heroes.reduce((s, h) => s + h.mhp, 0);
  while (!b.over && n++ < 600) {
    const u = current(b);
    falls += act(b, u.side === 'hero' && canAct(u) ? choose(b, u, sharp) : undefined).filter((e) => e.t === 'ko' && e.side === 'hero').length;
    low = Math.min(low, share());
  }
  return { result: b.over, turns: b.turn, hp: share(), low, falls, steps: n };
}
/** Chapter 1 as a player might meet it: the party with this much behind it, gear bought on the way. */
export function ch1(level: number, who: ('maris' | 'smudge')[], cp: number, gear: Record<string, Hero['gear']>, teach?: (st: NoonState) => void): NoonState {
  const st = newGame();
  st.party = who.map((id) => {
    const d = HEROES[id];
    return newHero(id, level, { [d.main]: cp, [d.second]: Math.floor(cp / 2) }, gear[id]);
  });
  st.inv = { tonic: 5 };
  teach?.(st);
  return st;
}
export function many(make: () => NoonState, troop: string, sharp: boolean, n = 60) {
  const rs = Array.from({ length: n }, (_, i) => fight(make(), troop, i + 1, sharp));
  const won = rs.filter((r) => r.result === 'win');
  const mean = (f: (r: (typeof rs)[0]) => number) => won.reduce((s, r) => s + f(r), 0) / Math.max(1, won.length);
  return { wins: won.length, hp: mean((r) => r.hp), low: mean((r) => r.low), falls: mean((r) => r.falls), turns: mean((r) => r.turns), stuck: rs.filter((r) => !r.result).length };
}

/** A party for trying out rules: level 10, a few skills into every calling. */
export function trialState(): NoonState {
  const cp = { warrior: 400, mage: 600, cleric: 600, thief: 400, lancer: 400, bellringer: 400 };
  return { ...newGame(), party: HERO_IDS.map((id) => newHero(id, 10, { ...cp })), inv: { strongtonic: 4, coolwater: 3, bitterleaf: 3, smelling: 2 }, gold: 0 };
}
