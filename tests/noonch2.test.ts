/** Chapter 2 of The Long Noon: how hard its fights are at the level a player meets them, and what it pays. */
import { describe, expect, it } from 'vitest';
import { FOES, TROOPS } from '../src/noon/data/foes';
import { SKILLS } from '../src/noon/data/skills';
import { NOON_MAPS } from '../src/noon/data/world';
import { act, startBattle } from '../src/noon/rules/battle';
import { heroStats, setCalling, xpNeed, type Hero } from '../src/noon/rules/state';
import { ch1, many, seeded } from './noonsim';

type Gear = Record<string, Hero['gear']>;
const OLD: Gear = { maris: { weapon: 'gaff', armor: 'corkvest' }, smudge: { weapon: 'tallow', armor: 'smokedcloak' } };
const TOWN: Gear = { maris: { weapon: 'marlinspike', armor: 'sailcoat' }, smudge: { weapon: 'nightcandle', armor: 'quiltcoat' } };
const pair = (level: number, gear = TOWN) => () => ch1(level, ['maris', 'smudge'], level * 20, gear, (st) => {
  setCalling(st.party[1], 'second', 'cleric');
  st.inv = { tonic: 6, strongtonic: 3 };
});

describe('chapter 2 is fair', () => {
  it.each([
    ['imp2', pair(6, OLD)], ['impray', pair(6, OLD)], ['ray2', pair(7)], ['imp3', pair(7)], ['cannon1', pair(7)], ['owl2', pair(7)], ['snail2', pair(7)], ['owlsnail', pair(7)],
    ['idler2', pair(8)], ['idlerimp', pair(8)], ['idlercannon', pair(8)], ['cannon2', pair(8)], ['idler3', pair(9)], ['lure1', pair(8)], ['lure2', pair(9)], ['snail3', pair(9)],
  ] as [string, ReturnType<typeof pair>][])('%s', (troop, make) => {
    const r = many(make, troop, false);
    expect(r.wins).toBeGreaterThanOrEqual(56);
    expect(r.stuck).toBe(0);
    expect(r.turns).toBeLessThan(16);
  });
  it.each([['bosun', 8], ['mooneel', 10], ['longsleep', 10], ['doldrum', 9]] as [string, number][])('%s at level %i is won, but not strolled through', (troop, level) => {
    const r = many(pair(level), troop, true);
    expect(r.wins).toBeGreaterThanOrEqual(50);
    expect(r.hp).toBeLessThan(0.78);
    // no long samey slog
    expect(r.turns).toBeLessThan(32);
  });
  it('pays enough on the way for its last boss', () => {
    let level = 6;
    let xp = 0;
    for (const m of ['helping', 'strand', 'becalm1', 'becalm2']) for (const f of NOON_MAPS[m].foes!) if (!f.still) for (const id of TROOPS[f.troop]) xp += FOES[id].xp;
    while (xp >= xpNeed(level)) xp -= xpNeed(level++);
    expect(level).toBeGreaterThanOrEqual(8);
    expect(level).toBeLessThanOrEqual(10);
  });
});

describe('new rules of chapter 2', () => {
  it('the Stopped Watch saves its wearer once a battle, and only once', () => {
    const st = pair(8)();
    st.charms.stopwatch = 2;
    st.party[0].charm = 'stopwatch';
    const b = startBattle(st, 'bosun', seeded(4));
    const h = b.heroes[0];
    b.heroes[1].hp = 0;
    let spared = 0;
    for (let i = 0; i < 40 && h.hp > 0; i++) {
      const before = !!h.spared;
      h.at = 999;
      act(b);
      if (!before && h.spared) {
        spared++;
        expect(h.hp).toBe(Math.round(h.mhp * 0.25));
      }
    }
    expect(spared).toBe(1);
    expect(h.hp).toBe(0);
  });
  it('the Gull Whistle brings the next turn sooner after felling a foe', () => {
    const next = (rank: number) => {
      const st = pair(8)();
      if (rank) {
        st.charms.whistle = rank;
        st.party[0].charm = 'whistle';
      }
      const b = startBattle(st, 'imp2', seeded(2), true);
      const h = b.heroes[0];
      b.heroes[1].at = 999;
      h.at = 0;
      for (const f of b.foes) f.hp = 1;
      while (b.foes.filter((f) => f.hp > 0).length === 2) act(b, { kind: 'attack', target: 0 });
      return h.at;
    };
    expect(next(3)).toBeLessThan(next(1));
    expect(next(1)).toBeLessThan(next(0));
  });
  it('the Long Sleep only puts to sleep heroes standing in the shade', () => {
    const slept = (lit: 'sun' | 'shade') => {
      let n = 0;
      for (let seed = 1; seed <= 30; seed++) {
        const b = startBattle(pair(10)(), 'longsleep', seeded(seed));
        for (const h of b.heroes) Object.assign(h, { lit, at: 999 });
        act(b);
        n += b.heroes.filter((h) => h.status.sleep).length;
      }
      return n;
    };
    expect(slept('sun')).toBe(0);
    expect(slept('shade')).toBeGreaterThan(10);
  });
  it('every new skill a shadewright learns exists, and the calling keeps a hero alive', () => {
    const st = pair(9)();
    st.party[1].cp.shadewright = 999;
    const hp = heroStats(st.party[1]).hp;
    setCalling(st.party[1], 'main', 'shadewright');
    expect(heroStats(st.party[1]).hp).toBeGreaterThan(hp * 0.8);
    for (const id of ['awning', 'shadestep', 'brightside', 'longshadow', 'cooldark', 'eclipse']) expect(SKILLS[id], id).toBeDefined();
  });
});
