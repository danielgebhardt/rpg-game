/** All out (battle button): the hardest-hitting legal round, whatever the MP. */
import { describe, expect, it } from 'vitest';
import { rng } from '../src/engine/pixel';
import { SKILLS } from '../src/data/skills';
import { TROOPS } from '../src/data/enemies';
import { allOutActs } from '../src/game/allout';
import { canAct, runRound, startBattle, type Action, type Battle, type Ev } from '../src/game/battle';
import { newGame, newHero, type GameState } from '../src/game/state';
import { kit } from './sim';
import { CH8_GEAR, FOUR, party7 } from './sim7';

const late = (over: Partial<Parameters<typeof party7>[0]> = {}) => party7({ level: 30, gear: CH8_GEAR, shards: FOUR, tier2: true, heart: true, ...over });
const early = (): GameState => {
  const st = newGame();
  st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, 12));
  kit(st, []);
  return st;
};
const plain = (b: Battle): (Action | undefined)[] => {
  const t = b.enemies.findIndex((e) => e.hp > 0);
  return b.heroes.map((u) => (canAct(u) ? { kind: 'attack', target: t } : undefined));
};
function fight(st: GameState, troop: string, seed: number, how: (b: Battle, st: GameState) => (Action | undefined)[]) {
  const b = startBattle(st, troop, rng(seed));
  const evs: Ev[] = [];
  while (!b.over && b.round < 60) evs.push(...runRound(b, st, how(b, st)));
  return { b, evs };
}
const skillsOf = (acts: (Action | undefined)[]) => acts.flatMap((a) => (a?.kind === 'skill' ? [SKILLS[a.skill]] : []));

describe('All out', () => {
  it('wins ordinary fights in clearly fewer rounds than plain Auto, late and early in the game', () => {
    for (const [make, troops] of [
      [early, ['t1', 't2', 't3', 'f1']],
      [late, ['dka1', 'dka2', 'dkb1', 'dkb4', 'dkc1', 'dkc4', 'dkd1', 'dkd4', 'cw5']],
    ] as const) {
      let out = 0;
      let auto = 0;
      for (const t of troops) {
        expect(TROOPS[t], t).toBeTruthy();
        for (let s = 1; s <= 15; s++) {
          const a = fight(make(), t, s, allOutActs);
          expect(a.b.over, `${t} seed ${s}`).toBe('win');
          out += a.b.round;
          auto += fight(make(), t, s, plain).b.round;
        }
      }
      expect(out).toBeLessThan(auto * 0.75);
    }
  });

  it('never picks a move that fizzles for want of MP or a partner', () => {
    let turned = 0;
    let acts = 0;
    for (const t of ['dka1', 'dkb4', 'dkc4', 'dkd4']) {
      for (let s = 1; s <= 25; s++) {
        const st = late();
        st.flags.push('bond:kael-lyra:1', 'bond:tobin-vex:1', 'bond:kael-vex:1', 'bond:lyra-tobin:1');
        const { evs } = fight(st, t, s, allOutActs);
        for (const e of evs) {
          if (e.t === 'act' && e.side === 'hero') acts++;
          if (e.t !== 'fail') continue;
          expect(e.text).toMatch(/The Tide has turned/);
          turned++;
        }
      }
    }
    expect(acts).toBeGreaterThan(100);
    expect(turned / acts).toBeLessThan(0.02);
  });

  it('falls back to plain attacks once the MP is gone', () => {
    const st = late({ shards: undefined });
    for (const h of st.party) h.mp = 0;
    const b = startBattle(st, 'dka1', rng(1));
    expect(allOutActs(b, st).every((a) => a?.kind === 'attack')).toBe(true);
  });

  it('does not burn MP on foes a plain attack would finish', () => {
    const st = late();
    const b = startBattle(st, 'dka1', rng(1));
    for (const e of b.enemies) e.hp = 1;
    const acts = allOutActs(b, st);
    expect(skillsOf(acts)).toEqual([]);
    expect(new Set(acts.map((a) => a?.kind === 'attack' && a.target)).size).toBe(2);
  });

  it('spends the MP on a foe that can take it, and goes for its weak spot', () => {
    const st = late();
    const b = startBattle(st, 'dka1', rng(1));
    for (const e of b.enemies) {
      e.hp = e.mhp = 1e6;
      e.weak = ['ice'];
      e.resist = [];
    }
    const acts = allOutActs(b, st);
    expect(skillsOf(acts).length).toBe(4);
    const lyra = acts[1];
    expect(lyra?.kind === 'skill' && SKILLS[lyra.skill].element).toBe('ice');
  });

  it('only attacks: no heals, guards or items, and nobody who is asleep or down is given a turn', () => {
    const st = late();
    st.party[0].hp = 1;
    const b = startBattle(st, 'dka1', rng(1));
    b.heroes[1].status.sleep = 2;
    b.heroes[3].hp = 0;
    const acts = allOutActs(b, st);
    expect(acts[1]).toBeUndefined();
    expect(acts[3]).toBeUndefined();
    for (const s of skillsOf(acts)) expect(['phys', 'magic']).toContain(s.kind);
    expect([acts[0], acts[2]].every((a) => a?.kind === 'attack' || a?.kind === 'skill')).toBe(true);
  });

  it('uses a Tide-spending art when it is the biggest hit: a Shard Art at Dusk, a Dawn Art with its partner at Dawn', () => {
    const st = late();
    st.flags.push('bond:kael-lyra:1');
    const at = (tide: number, mp?: number, spd = 1, joined?: string[]) => {
      const b = startBattle(st, 'dka1', rng(1), { tide });
      b.tide = tide;
      b.joined = joined;
      for (const e of b.enemies) {
        e.hp = e.mhp = 1e6;
        e.spd = spd;
        e.weak = [];
        e.resist = [];
      }
      if (mp !== undefined) for (const h of b.heroes) h.mp = mp;
      return allOutActs(b, st);
    };
    const dusk = skillsOf(at(-100)).filter((s) => s.tide);
    expect(dusk.map((s) => s.id)).toEqual(['eclipse']);
    // Kael's Sunburst, on ATK or MAG, whichever is higher, sweeps a crowd harder than the pair's blow at one foe
    expect(skillsOf(at(100, 8)).filter((s) => s.tide).map((s) => s.id)).toEqual(['sunburst']);
    st.party[0].attuned = undefined;
    const dawn = at(100, 8);
    expect(skillsOf(dawn).filter((s) => s.tide).map((s) => s.id)).toEqual(['dawnbreaker']);
    // the pair's first of the battle leaves the partner's own turn alone; after that it takes both
    expect(dawn.filter((a) => a?.kind === 'assist').length).toBe(0);
    expect(at(100, 8, 1, ['dawnbreaker']).filter((a) => a?.kind === 'assist').length).toBe(1);
    // fast foes would drag the Tide out of the Dawn first and the art would fizzle, so it is left alone
    expect(skillsOf(at(50, 8, 70)).filter((s) => s.tide)).toEqual([]);
  });

  it('sweeps a crowd with skills that hit every foe, and turns single-target skills on a lone one', () => {
    const st = early();
    for (const h of st.party) h.level = 14;
    kit(st, []);
    const targets = (standing: number) => {
      const b = startBattle(st, 'dkb4', rng(1));
      b.enemies.forEach((e, i) => {
        e.hp = i < standing ? 1e6 : 0;
        e.mhp = 1e6;
        e.def = 10;
        e.weak = [];
        e.resist = [];
      });
      return skillsOf(allOutActs(b, st)).map((x) => x.target);
    };
    const crowd = targets(3);
    const lone = targets(1);
    // Kael and Lyra know sweeping attacks; Tobin and Vex have none without a shard
    expect(crowd).toEqual(['enemies', 'enemies', 'enemy', 'enemy']);
    expect(lone[0]).toBe('enemy');
    expect(lone.slice(2)).toEqual(['enemy', 'enemy']);
  });

  it('answers at once, even with a full party and a crowd', () => {
    const st = late();
    const b = startBattle(st, 'dkc4', rng(1), { tide: 100 });
    const t0 = performance.now();
    for (let i = 0; i < 20; i++) allOutActs(b, st);
    expect((performance.now() - t0) / 20).toBeLessThan(30);
  });
});
