import { describe, expect, it } from 'vitest';
import { rng } from '../src/engine/pixel';
import { PAIRS, TALKS, artAt, artGrowth, bondFlag, skillFor, talksOpen } from '../src/data/bonds';
import { skillFacts } from '../src/data/skillinfo';
import { SKILLS } from '../src/data/skills';
import { battleSkill, runRound, startBattle, type Action, type Ev } from '../src/game/battle';
import { SCRIPTS, type Ctx } from '../src/game/scripts';
import { newGame, newHero, type GameState } from '../src/game/state';
import { CH9_GEAR, CH9_HIGH, CH9_LOW, fight7, type Setup } from './sim7';

const IDS = ['kael', 'lyra', 'tobin', 'vex'];
const party = (rank: number) => {
  const st = newGame();
  st.party = IDS.map((id) => newHero(id, 36));
  for (const p of PAIRS) for (let r = 1; r <= rank; r++) st.flags.push(bondFlag(p.pair, r));
  return st;
};
/** One use of an Art at Dawn on a foe that stands still, with every roll the same. */
const use = (art: string, rank: number, before?: (st: GameState, b: ReturnType<typeof startBattle>) => void) => {
  const st = party(rank);
  const b = startBattle(st, 'boss_chainwarden', () => 0.5, { tide: 100 });
  Object.assign(b.enemies[0], { hp: 1e6, mhp: 1e6, spd: 1, weak: [], resist: [] });
  before?.(st, b);
  const [x, y] = SKILLS[art].pair!.map((id) => IDS.indexOf(id));
  const acts: Action[] = IDS.map(() => ({ kind: 'defend' }));
  acts[x] = { kind: 'skill', skill: art, target: 0 };
  acts[y] = { kind: 'assist', by: x };
  const evs = runRound(b, st, acts);
  const foe = evs.findIndex((e) => e.t === 'act' && e.side === 'enemy');
  return { b, evs: foe < 0 ? evs : evs.slice(0, foe) };
};
const hits = (evs: Ev[]) => evs.flatMap((e) => (e.t === 'dmg' && e.side === 'enemy' ? [e.amount] : []));
const heals = (evs: Ev[]) => evs.flatMap((e) => (e.t === 'heal' && e.side === 'hero' ? [e.amount] : []));
const sum = (ns: number[]) => ns.reduce((a, n) => a + n, 0);
const hurtAll = (_: GameState, b: ReturnType<typeof startBattle>) => b.heroes.forEach((h) => Object.assign(h, { mhp: 9999, hp: 1000 }));

describe('Dawn Arts grow with the pair\'s Bond', () => {
  it('every later talk makes its Art better, and says so on the skill and at the campfire', () => {
    for (const { pair, art } of PAIRS) {
      expect(artAt(art, 0)).toBe(SKILLS[art]);
      expect(artAt(art, 1)).toBe(SKILLS[art]);
      expect(artGrowth(art, 1)).toEqual([]);
      for (const t of TALKS.filter((t) => t.pair.join() === pair.join() && t.rank > 1)) {
        expect(artAt(art, t.rank), `${art} ${t.rank}`).not.toEqual({ ...artAt(art, t.rank - 1), bond: artAt(art, t.rank).bond });
        expect(artGrowth(art, t.rank).length, `${art} ${t.rank}`).toBeGreaterThan(0);
        expect(skillFacts(artAt(art, t.rank), pair[0])).toMatch(new RegExp(`^Bond ${t.rank}: \\d+% stronger`));
      }
    }
  });

  it('talks already had count, in the menus and in battle', () => {
    for (const rank of [1, 2, 3]) {
      const st = party(rank);
      const b = startBattle(st, 'boss_chainwarden', rng(1));
      for (const { art } of PAIRS) {
        expect(skillFor(st, art)).toEqual(artAt(art, rank));
        expect(battleSkill(b, art)).toEqual(artAt(art, rank));
      }
      expect(battleSkill(b, 'fire')).toBe(SKILLS.fire);
    }
  });

  it('the attacks really hit harder, and Crossfang gains a fifth blow', () => {
    for (const art of ['dawnbreaker', 'radiance', 'wildfire', 'crossfang']) {
      const dealt = [1, 2, 3].map((r) => sum(hits(use(art, r).evs)));
      expect(dealt[1] / dealt[0], art).toBeCloseTo(artAt(art, 2).mul!, 1);
      expect(dealt[2], art).toBeGreaterThan(dealt[1] * 1.15);
    }
    expect([2, 3].map((r) => hits(use('crossfang', r).evs).length)).toEqual([4, 5]);
  });

  it('the heals really heal more', () => {
    for (const art of ['aegis', 'secondchance']) {
      const healed = [1, 2].map((r) => sum(heals(use(art, r, hurtAll).evs)));
      expect(healed[1] / healed[0], art).toBeCloseTo(1.25, 1);
    }
  });

  it('the third talk gives each Art something of its own', () => {
    expect(use('dawnbreaker', 2).b.heroes.some((h) => h.status.atkUp)).toBe(false);
    expect(use('dawnbreaker', 3).b.heroes.every((h) => h.status.atkUp)).toBe(true);
    expect(heals(use('radiance', 2, hurtAll).evs)).toEqual([]);
    expect(heals(use('radiance', 3, hurtAll).evs)).toEqual([2500, 2500, 2500, 2500]);
    // the roll is 0.5, so only a sure poison shows up against a 0.7 chance when the roll is worse
    expect(artAt('wildfire', 2).chance).toBe(0.7);
    expect(artAt('wildfire', 3).chance).toBe(1);
    const ward = (r: number) => use('aegis', r).b.heroes.map((h) => [!!h.status.defUp, !!h.status.frostUp]);
    expect(ward(2)).toEqual(IDS.map(() => [true, false]));
    expect(ward(3)).toEqual(IDS.map(() => [false, true]));
    const ill = (r: number) => use('secondchance', r, (_, b) => b.heroes.forEach((h) => (h.status.poison = true))).b.heroes.some((h) => h.status.poison);
    expect([ill(2), ill(3)]).toEqual([true, false]);
  });

  it('the campfire tells the player what the talk did', async () => {
    const st = party(1);
    st.map = 'mine1';
    st.flags.push('tut_campfire', 'tut_dawnart', ...new Set(TALKS.map((t) => t.after)));
    const said: string[] = [];
    const c = new Proxy({ st, say: async (t: string) => void said.push(t), choose: async () => (talksOpen(st).length ? 0 : -1) } as Record<string, unknown>, { get: (o, k: string) => o[k] ?? (() => undefined) }) as unknown as Ctx;
    await SCRIPTS.campfire(c);
    for (const { art } of PAIRS) for (const line of [...artGrowth(art, 2), ...artGrowth(art, 3)]) expect(said, art).toContain(line);
  });
});

describe('bosses stay a fight against a party that uses its strongest Dawn Arts', () => {
  const LATE = { tier2: true, heart: true, shards: { kael: ['shard1', 8000], lyra: ['shard3', 8000], tobin: ['shard5', 8000], vex: ['shard2', 8000] } } satisfies Partial<Setup>;
  // boss, level, fewest rounds, gear: as in tests/chapter9.test.ts, but from an even Tide, so the Dawn comes round more often
  for (const [t, level, few, gear] of [
    ['boss_chainwarden', 38, 8, CH9_GEAR], ['boss_lampeater', 39, 8, CH9_LOW], ['boss_silver', 40, 7, CH9_LOW], ['boss_stoppedhour', 40, 11, CH9_HIGH],
    ['boss_keepermorvane', 40, 10, CH9_HIGH], ['boss_riderblack', 40, 9, CH9_HIGH], ['boss_answerer', 40, 10, CH9_HIGH],
  ] as const)
    it(t, () => {
      const r = fight7(t, 40, { ...LATE, level, gear: [...gear], tide: 0, bond: 3 });
      expect(r.rounds).toBeGreaterThanOrEqual(few);
      expect(r.hp, 'party HP left').toBeLessThan(0.86);
    });
});
