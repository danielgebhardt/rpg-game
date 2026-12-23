/**
 * Shard Resonance: each hero draws out their own skill and capstone from a shard. Checks the data, the new
 * capstones in battle, and that swapping shards around is a sidegrade (boss fights stay about as hard).
 */
import { describe, expect, it } from 'vitest';
import { rng } from '../src/engine/pixel';
import { SHARDS, nodesFor } from '../src/data/shards';
import { SKILLS } from '../src/data/skills';
import { ENEMIES, TROOPS } from '../src/data/enemies';
import { CLASSES, skillsAt } from '../src/data/classes';
import { canUseSkill, healPower, runRound, skillCost, startBattle, TIDE, type Action, type Battle } from '../src/game/battle';
import { attune, gainShardSp, heroPerks, heroSkills, newGame, newHero, type GameState } from '../src/game/state';
import { party } from './chapter4.test';
import { play } from './sim';

const HEROES = ['kael', 'lyra', 'tobin', 'vex'];

/** A level 20 party with no shards, every node of a shard open when one is attuned. */
function four(L = 20): GameState {
  const st = newGame();
  st.party = HEROES.map((id) => newHero(id, L));
  return st;
}
const hold = (st: GameState, hero: number, shard: string) => {
  st.party[hero].attuned = { id: shard, sp: 600 };
};

describe('resonance data', () => {
  it('every shard has a version for every hero, with a real skill and a capstone perk', () => {
    for (const def of Object.values(SHARDS)) {
      if (!def.resonance) continue;
      for (const h of HEROES) {
        const r = def.resonance[h];
        expect(r, `${def.id} ${h}`).toBeTruthy();
        expect(SKILLS[r.skill.skill!], `${def.id} ${h} skill`).toBeTruthy();
        expect(r.cap.perk ?? r.cap.stats, `${def.id} ${h} capstone`).toBeTruthy();
      }
    }
  });
  it('the hero the story hands a shard to keeps its original nodes, so unswapped games play as before', () => {
    for (const def of Object.values(SHARDS)) {
      if (!def.resonance) continue;
      const mine = nodesFor(def.id, def.defaultHero);
      expect(mine.map((n) => [n.name, n.skill, n.perk])).toEqual(def.nodes.map((n) => [n.name, n.skill, n.perk]));
    }
  });
  it('only the skill and capstone change; stats, affinity and the Shard Art are shared, at the same SP', () => {
    for (const def of Object.values(SHARDS)) {
      for (const h of HEROES) {
        const n = nodesFor(def.id, h);
        expect(n.map((x) => x.sp)).toEqual(def.nodes.map((x) => x.sp));
        for (const i of [0, 1, 3, 4]) expect(n[i]).toEqual(def.nodes[i]);
      }
    }
  });
  it('the four skills of one shard are all different, and no resonance skill belongs to a class list', () => {
    for (const def of Object.values(SHARDS)) {
      if (!def.resonance) continue;
      const ids = HEROES.map((h) => def.resonance![h].skill.skill);
      expect(new Set(ids).size).toBe(4);
      for (const id of ids) for (const c of Object.values(CLASSES)) expect(skillsAt(c, 99)).not.toContain(id);
    }
  });
});

describe('resonance on heroes', () => {
  it('Lyra with the Dusk Shard gets Night Bolt and Moon Mind, not Soul Siphon and Umbra', () => {
    const st = four();
    hold(st, 1, 'shard3');
    expect(heroSkills(st.party[1])).toContain('nightbolt');
    expect(heroSkills(st.party[1])).not.toContain('siphon');
    expect(heroSkills(st.party[1])).toContain('eclipse');
    expect(heroPerks(st.party[1])).toEqual(['moonMind']);
  });
  it('moving a shard keeps its points and gives the new holder their own version at once', () => {
    const st = four();
    hold(st, 0, 'shard1');
    attune(st, 'shard1', 'tobin');
    expect(st.party[2].attuned).toEqual({ id: 'shard1', sp: 600 });
    expect(heroSkills(st.party[2])).toContain('cauterize');
    expect(heroSkills(st.party[2])).not.toContain('emberstrike');
    expect(heroPerks(st.party[2])).toEqual(['hearthlight']);
    expect(heroSkills(st.party[0])).not.toContain('emberstrike');
  });
  it('the node-gained message names the holder\'s own version', () => {
    const st = four();
    st.party[3].attuned = { id: 'shard1', sp: 120 };
    expect(gainShardSp(st, 20).join(' ')).toContain('Cinder Fang');
  });
});

/** One round where hero `i` acts and everyone else defends. */
const solo = (b: Battle, st: GameState, i: number, a: Action) => runRound(b, st, b.heroes.map((_, j) => (j === i ? a : { kind: 'defend' as const })));

describe('resonance capstones in battle', () => {
  it('Pyre Mind takes 2 MP off fire skills', () => {
    const st = four();
    hold(st, 1, 'shard1');
    const b = startBattle(st, 'slime', rng(1));
    expect(skillCost(b, SKILLS.blaze, b.heroes[1])).toBe(SKILLS.blaze.mp - 2);
    expect(skillCost(b, SKILLS.glacier, b.heroes[1])).toBe(SKILLS.glacier.mp);
  });
  it('Quickcast makes the first skill of a battle free, then costs go back to normal', () => {
    const st = four();
    hold(st, 1, 'shard2');
    const b = startBattle(st, 'boss_grimmald', rng(2));
    const u = b.heroes[1];
    expect(skillCost(b, SKILLS.blaze, u)).toBe(0);
    const mp = u.mp;
    solo(b, st, 1, { kind: 'skill', skill: 'blaze', target: 0 });
    expect(u.mp).toBe(mp);
    expect(skillCost(b, SKILLS.blaze, u)).toBe(SKILLS.blaze.mp);
  });
  it('Vanguard acts before everyone in the first round', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const st = four();
      hold(st, 0, 'shard2');
      const b = startBattle(st, 'boss_grimmald', rng(seed));
      const evs = runRound(b, st, [{ kind: 'attack', target: 0 }, undefined, undefined, undefined]);
      const first = evs.find((e) => e.t === 'act');
      expect(first && first.t === 'act' && first.side === 'hero' && first.idx === 0).toBe(true);
    }
  });
  it('Guardian Wind lifts the first hero to fall back up, once', () => {
    const st = four();
    hold(st, 2, 'shard2');
    const b = startBattle(st, 'boss_grimmald', rng(3));
    expect(b.guardian).toBe(true);
    b.heroes[1].hp = 1;
    b.heroes[0].hp = 1;
    let rounds = 0;
    while (b.heroes[1].hp > 0 && b.heroes[0].hp > 0 && rounds++ < 30) runRound(b, st, b.heroes.map(() => ({ kind: 'defend' as const })));
    expect(b.guardian).toBe(false);
  });
  it('Moon Mind gives back 2 MP a round', () => {
    const st = four();
    hold(st, 1, 'shard3');
    const b = startBattle(st, 'boss_grimmald', rng(4));
    const u = b.heroes[1];
    u.mp = 10;
    solo(b, st, 1, { kind: 'defend' });
    expect(u.mp).toBe(12);
    const cost = skillCost(b, SKILLS.nightbolt, u);
    solo(b, st, 1, { kind: 'skill', skill: 'nightbolt', target: 0 });
    expect(u.mp).toBe(12 - cost + 2);
  });
  it('Last Light raises ATK by 30% below half HP', () => {
    const st = four();
    hold(st, 0, 'shard3');
    const b = startBattle(st, 'boss_grimmald', rng(5));
    const hit = (hp: number) => {
      const bb = startBattle(st, 'boss_grimmald', rng(9));
      bb.heroes[0].hp = hp;
      const evs = solo(bb, st, 0, { kind: 'attack', target: 0 });
      const d = evs.find((e) => e.t === 'dmg' && e.side === 'enemy');
      return d && d.t === 'dmg' ? d.amount : 0;
    };
    const full = hit(b.heroes[0].mhp);
    const low = hit(Math.floor(b.heroes[0].mhp / 3));
    expect(full).toBeGreaterThan(0);
    expect(low).toBeGreaterThan(full * 1.15);
  });
  it('Vigil makes heals half again as strong at Dusk; Hearthlight doubles a heal\'s pull on the Tide', () => {
    const st = four();
    hold(st, 2, 'shard3');
    const b = startBattle(st, 'boss_grimmald', rng(6), { tide: -80 });
    const plain = startBattle(four(), 'boss_grimmald', rng(6), { tide: -80 });
    expect(healPower(b, b.heroes[2], 35)).toBe(Math.round(healPower(plain, plain.heroes[2], 35) * 1.5));
    const st2 = four();
    hold(st2, 2, 'shard1');
    const b2 = startBattle(st2, 'boss_grimmald', rng(7));
    b2.heroes[0].hp = 10;
    const from = b2.tide;
    const evs = runRound(b2, st2, [undefined, undefined, { kind: 'skill', skill: 'heal', target: 0 }, undefined]);
    const mine = evs.filter((e) => e.t === 'tide').map((e) => (e.t === 'tide' ? e.tide - e.from : 0));
    expect(mine).toContain(TIDE.light * 2);
    void from;
  });
  it('Smolder sometimes poisons with plain attacks (not bosses); Lifetap heals the ally lowest on HP', () => {
    const st = four();
    hold(st, 3, 'shard1');
    let poisoned = false;
    const bs = startBattle(st, 'boss_grimmald', rng(11));
    for (const u of bs.heroes) u.hp = u.mhp = 9999;
    for (let r = 0; r < 15 && !poisoned; r++) {
      solo(bs, st, 3, { kind: 'attack', target: 0 });
      poisoned = !!bs.enemies[0].status.poison;
    }
    expect(poisoned).toBe(true);
    for (let r = 0; r < 10; r++) solo(bs, st, 3, { kind: 'attack', target: 1 });
    expect(bs.enemies[1].status.poison).toBeFalsy();
    const st2 = four();
    hold(st2, 2, 'shard3');
    const b = startBattle(st2, 'boss_grimmald', rng(8));
    b.heroes[0].hp = 20;
    const evs = solo(b, st2, 2, { kind: 'skill', skill: 'lifetap', target: 0 });
    expect(evs.some((e) => e.t === 'heal' && e.side === 'hero' && e.idx === 0 && e.amount > 0)).toBe(true);
  });
});

// ------------------------------------------------------------------ balance: swapped lineups

/** A sensible player for any lineup: Shard Arts when the Tide allows, heal when someone is low, otherwise the
 *  move that should deal the most damage (so no lineup is held back by a fixed skill order). */
const tg = (b: Battle) => b.enemies.findIndex((e) => e.hp > 0);
function move(b: Battle, st: GameState, i: number): Action {
  const u = b.heroes[i];
  const known = heroSkills(st.party[i]);
  const can = (s: string) => known.includes(s) && canUseSkill(b, u, SKILLS[s]);
  for (const art of ['sunburst', 'tailwind', 'eclipse']) if (can(art)) return { kind: 'skill', skill: art, target: tg(b) };
  const low = b.heroes.findIndex((x) => x.hp > 0 && x.hp < x.mhp * 0.5);
  if (low >= 0 && can('cauterize')) return { kind: 'skill', skill: 'cauterize', target: low };
  if (low >= 0 && can('zephyr')) return { kind: 'skill', skill: 'zephyr', target: 0 };
  const foes = b.enemies.filter((e) => e.hp > 0);
  const t = foes.reduce((a, e) => (e.hp < a.hp ? e : a), foes[0]);
  const el = (e: (typeof foes)[number], x?: string) => (!x || x === 'none' ? 1 : e.weak.includes(x as never) ? 1.6 : e.resist.includes(x as never) ? 0.4 : 1);
  const hit = (e: (typeof foes)[number], s?: (typeof SKILLS)[string]) => {
    if (!s) return Math.max(1, u.atk - e.def / 3);
    const one = s.kind === 'phys' ? Math.max(1, u.atk * s.power - e.def / 3) * (s.hits ?? 1) : Math.max(1, s.power + u.mag * 1.1 - e.def * 0.2);
    return Math.min(e.hp, one * el(e, s.element));
  };
  let best: Action = { kind: 'attack', target: t.idx };
  let bestD = hit(t);
  for (const id of known) {
    const s = SKILLS[id];
    if (!s || (s.kind !== 'phys' && s.kind !== 'magic') || s.tide || s.pair || !can(id)) continue;
    // keep a little MP in hand for the next turns
    if (u.mp - s.mp < u.mmp * 0.15 && s.mp > 0) continue;
    const targets = s.target === 'enemies' ? foes : [t];
    const d = targets.reduce((n, e) => n + hit(e, s), 0);
    if (d > bestD) {
      bestD = d;
      best = { kind: 'skill', skill: id, target: t.idx };
    }
  }
  return best;
}

/** Wins out of n against a troop, with the chapter 4 party but the shards on the heroes named. */
export function lineupWins(troop: string, L: number, stage: 'mine' | 'moor', holders: Record<string, string>, n = 20, tide = 0) {
  let wins = 0;
  const boss = TROOPS[troop].some((id) => ENEMIES[id].boss);
  for (let seed = 1; seed <= n; seed++) {
    const st = party(L, stage);
    const sp: Record<string, number> = {};
    for (const h of st.party) if (h.attuned) sp[h.attuned.id] = h.attuned.sp;
    for (const h of st.party) delete h.attuned;
    for (const [shard, hero] of Object.entries(holders)) st.party.find((h) => h.id === hero)!.attuned = { id: shard, sp: sp[shard] ?? 600 };
    const b = startBattle(st, troop, rng(seed), { tide });
    let r = 0;
    const moves = Object.fromEntries(st.party.map((h, i) => [h.id, (bb: Battle) => move(bb, st, i)]));
    while (!b.over && r++ < 80) play(b, st, moves, boss ? { flask: 'sunflask' } : {});
    if (b.over === 'win') wins++;
  }
  return wins;
}

/** Enough fights that luck moves a win rate by a few points only (with 40 it moved it by as many as the test allows). */
const FIGHTS = 200;
const CLOSE = FIGHTS / 4;

/** Wins with resonance, and with every shard giving everyone its original nodes (the game before resonance). */
function versus(troop: string, L: number, stage: 'mine' | 'moor', holders: Record<string, string>, tide = 0) {
  const saved = Object.fromEntries(Object.values(SHARDS).map((d) => [d.id, d.resonance]));
  const now = lineupWins(troop, L, stage, holders, FIGHTS, tide);
  try {
    for (const d of Object.values(SHARDS)) d.resonance = undefined;
    return { now, before: lineupWins(troop, L, stage, holders, FIGHTS, tide) };
  } finally {
    for (const d of Object.values(SHARDS)) d.resonance = saved[d.id];
  }
}

describe('resonance balance: a hero\'s own version is a sidegrade', () => {
  // Shard Arts are magic, so a mage already got more from them before resonance; what resonance changes is the
  // skill and the capstone, so each hero's version is checked against the shard as it was on that hero.
  const bosses: [string, number, 'mine' | 'moor', number][] = [
    ['boss_grimmald', 16, 'mine', -20],
    ['boss_merrow', 16, 'moor', 0],
    ['boss_gloamheart', 22, 'moor', -30],
  ];
  for (const shard of ['shard1', 'shard2', 'shard3'])
    it(`${SHARDS[shard].name} on each hero wins about as often as before (within 25 points)`, () => {
      for (const h of HEROES)
        for (const [troop, L, stage, tide] of bosses) {
          const r = versus(troop, L, stage, { [shard]: h }, tide);
          expect(Math.abs(r.now - r.before), `${shard} on ${h} vs ${troop} L${L}: ${r.now} now, ${r.before} before`).toBeLessThanOrEqual(CLOSE);
        }
    }, 30000);
  it('whole swapped lineups stay close to the same lineup before resonance', () => {
    const lineups = [
      { shard1: 'lyra', shard2: 'vex', shard3: 'kael' },
      { shard1: 'tobin', shard2: 'lyra', shard3: 'kael' },
      { shard1: 'vex', shard2: 'tobin', shard3: 'lyra' },
    ];
    for (const l of lineups)
      for (const [troop, L, stage, tide] of bosses.slice(1)) {
        const r = versus(troop, L, stage, l, tide);
        expect(Math.abs(r.now - r.before), `${JSON.stringify(l)} vs ${troop}: ${r.now} now, ${r.before} before`).toBeLessThanOrEqual(CLOSE);
      }
  }, 30000);
});
