/** Plays The Long Noon's battles for the tests: `sharp` reads the strip and uses the shade, `plain` ignores it. */
import { SKILLS } from '../src/noon/data/skills';
import { act, canAct, canUse, canWait, current, expected, inShade, shadeAt, startBattle, type Action, type Battle, type Unit } from '../src/noon/rules/battle';
import { allOutAct } from '../src/noon/rules/auto';
import type { NoonState } from '../src/noon/rules/state';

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
    if (low.hp < low.mhp * 0.3 && b.inv.tonic > 0) return { kind: 'item', item: 'tonic', target: low.idx };
  }
  if (sharp) {
    const brewing = b.foes.some((f) => f.charging);
    // out of the sun before the big one lands: wait for a shady turn, open the parasol, or at least brace
    if (brewing && !inShade(b)) {
      if (shadeAt(b, b.turn + 1) && canWait(b, u)) return { kind: 'wait' };
      if (has('parasol') && !shadeAt(b, b.turn + 2)) return cast('parasol');
      if (u.lit === 'sun') return { kind: 'defend' };
    }
    if (b.boss && has('ward') && !u.status.defUp) return cast('ward');
  }
  return allOutAct(b, u);
}

export function fight(st: NoonState, troop: string, seed: number, sharp: boolean) {
  const b = startBattle(st, troop, seeded(seed));
  let n = 0;
  while (!b.over && n++ < 600) {
    const u = current(b);
    act(b, u.side === 'hero' && canAct(u) ? choose(b, u, sharp) : undefined);
  }
  const hp = b.heroes.reduce((s, h) => s + h.hp, 0) / b.heroes.reduce((s, h) => s + h.mhp, 0);
  return { result: b.over, turns: b.turn, hp, steps: n };
}
export function many(make: () => NoonState, troop: string, sharp: boolean, n = 60) {
  const rs = Array.from({ length: n }, (_, i) => fight(make(), troop, i + 1, sharp));
  const won = rs.filter((r) => r.result === 'win');
  const mean = (f: (r: (typeof rs)[0]) => number) => won.reduce((s, r) => s + f(r), 0) / Math.max(1, won.length);
  return { wins: won.length, hp: mean((r) => r.hp), turns: mean((r) => r.turns), stuck: rs.filter((r) => !r.result).length };
}
void expected;
