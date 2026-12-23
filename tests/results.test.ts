import { describe, expect, it } from 'vitest';
import { winResults } from '../src/game/results';
import { gainShardSp, gainXp, heroStats, levelCap, newGame, newHero } from '../src/game/state';
import { spForXp } from '../src/data/shards';
import { xpToNext } from '../src/data/classes';

const party = (level: number) => {
  const st = newGame();
  st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, level));
  st.party[0].attuned = { id: 'shard1', sp: 0 };
  return st;
};

describe('the card after a win', () => {
  it('gives exactly what the messages used to give', () => {
    const [a, b] = [party(14), party(14)];
    const won = { xp: 900, gold: 120, drops: ['herb', 'ether', 'herb'] };
    const herbs = a.inv.herb ?? 0;
    const r = winResults(a, won);
    for (const h of b.party) gainXp(h, won.xp, levelCap(b));
    gainShardSp(b, spForXp(won.xp));
    expect(a.party).toEqual(b.party);
    expect(a.gold).toBe(b.gold + 120);
    expect(a.inv.herb).toBe(herbs + 2);
    expect(r.found).toEqual(['Herb x2', 'Ether']);
  });

  it('says who gained a level, what it brought, and Teleport\'s place in the menu', () => {
    const st = party(14);
    st.party[3].xp = 0;
    for (const h of st.party.slice(0, 3)) h.xp = xpToNext(14) - 1;
    const old = heroStats(st.party[1]);
    const r = winResults(st, { xp: 10, gold: 0, drops: [] });
    expect(r.heroes.map((h) => h.up)).toEqual([1, 1, 1, 0]);
    expect(r.heroes[1].stats).toContain(`HP +${heroStats(st.party[1]).hp - old.hp}`);
    expect(r.heroes[1].news.join()).toMatch(/Teleport, in Map & travel/);
    expect(r.heroes[3]).toMatchObject({ stats: [], news: [], from: 0 });
    expect(r.heroes[3].to).toBeCloseTo(10 / xpToNext(14));
  });

  it('shows a full bar at the highest level', () => {
    const st = party(40);
    const r = winResults(st, { xp: 999999, gold: 0, drops: [] });
    expect(r.heroes.every((h) => h.capped && h.to === 1 && h.up === 0)).toBe(true);
  });
});
