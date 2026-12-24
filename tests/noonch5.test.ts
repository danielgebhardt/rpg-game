/** Chapter 5 of The Long Noon: how hard its fights are at the level a player meets them, and its new rules. */
import { describe, expect, it } from 'vitest';
import { CALLINGS } from '../src/noon/data/callings';
import { SKILLS } from '../src/noon/data/skills';
import { act, current, expected, forecast, skillCost, startBattle } from '../src/noon/rules/battle';
import { newGame, newHero, type Hero } from '../src/noon/rules/state';
import { many, seeded } from './noonsim';

type Gear = Record<string, Hero['gear']>;
const BEFORE: Gear = { maris: { weapon: 'sunlance', armor: 'kilncoat' }, smudge: { weapon: 'lensrod', armor: 'mirrorcloak' }, teo: { weapon: 'blowpipe', armor: 'mirrorcloak' }, juno: { weapon: 'glasslance', armor: 'kilncoat' } };
const ORCHARD: Gear = { maris: { weapon: 'pruner', armor: 'waxmail' }, smudge: { weapon: 'waxwand', armor: 'petalcoat' }, teo: { weapon: 'lensrod', armor: 'petalcoat' }, juno: { weapon: 'sunlance', armor: 'barkmail' } };
const CALL = { maris: ['lancer', 'thief'], smudge: ['mage', 'thief'], teo: ['cleric', 'bellringer'], juno: ['warrior', 'lancer'] } as const;
const party = (level: number, gear = ORCHARD) => () => {
  const st = newGame();
  st.party = (['maris', 'smudge', 'teo', 'juno'] as const).map((id) => newHero(id, level, { [CALL[id][0]]: level * 20, [CALL[id][1]]: level * 10 }, gear[id]));
  st.inv = { strongtonic: 10, smelling: 2 };
  return st;
};

describe('chapter 5 is fair', () => {
  it.each([
    ...['aphid4', 'snout2', 'aphidsnout', 'looper2', 'looperpod', 'snoutpod'].map((t) => [t, party(18, BEFORE)]),
    ...['drone3', 'dronepod', 'dronesnout', 'burr3', 'burrlooper', 'podburr'].map((t) => [t, party(19)]),
  ] as [string, ReturnType<typeof party>][])('%s', (troop, make) => {
    const r = many(make, troop, false);
    expect(r.wins).toBeGreaterThanOrEqual(56);
    expect(r.stuck).toBe(0);
    expect(r.turns).toBeLessThan(18);
    expect(r.low).toBeLessThan(0.95);
  });
  it.each([['queenbee', 19, BEFORE], ['magpie', 20, ORCHARD], ['lanternfly', 20, ORCHARD], ['everbloom', 21, ORCHARD]] as [string, number, Gear][])('%s is won, but not strolled through', (troop, level, gear) => {
    const r = many(party(level, gear), troop, true);
    expect(r.wins).toBeGreaterThanOrEqual(50);
    expect(r.low).toBeLessThan(0.7);
    expect(r.turns).toBeLessThan(42);
  });
});

describe('new rules of chapter 5', () => {
  it('the Magpie takes the turn of whoever waits, and the strip says so beforehand', () => {
    const b = startBattle(party(20)(), 'magpie', seeded(1));
    for (const [i, h] of b.heroes.entries()) h.at = i;
    b.foes[0].at = 50;
    const seen = forecast(b, 4, { kind: 'wait' });
    expect(seen[0]).toMatchObject({ side: 'foe', idx: 0 });
    act(b, { kind: 'wait' });
    expect(current(b)).toBe(b.foes[0]);
    expect(forecast(b, 4)).toEqual(seen);
  });
  it('the Lantern Fly is out of reach until it stands in the shade', () => {
    const b = startBattle(party(20)(), 'lanternfly', seeded(2));
    const [fly] = b.foes;
    const hit = () => expected(b, b.heroes[0], fly, SKILLS.thrust, false);
    fly.lit = 'shade';
    const low = hit();
    fly.lit = undefined;
    expect(hit()).toBeCloseTo(low * 0.35);
    fly.lit = 'sun';
    expect(hit()).toBeLessThan(low * 0.5);
  });
  it('the Everbloom drinks the light at the end of a turn in the sun, and only there', () => {
    for (const shade of [true, false]) {
      const b = startBattle(party(20)(), 'everbloom', seeded(3));
      const [u] = b.foes;
      u.hp = 2000;
      u.at = -1;
      b.cover = { 0: shade };
      for (const h of b.heroes) h.hp = h.mhp;
      act(b);
      expect(u.hp > 2000).toBe(!shade);
    }
  });
  const wearing = (charm: string, rank: number) => {
    const st = party(20)();
    st.charms[charm] = rank;
    st.party[0].charm = charm;
    return startBattle(st, 'burr3', seeded(4));
  };
  it('A Small Evening falls when its hero does', () => {
    const b = wearing('smallevening', 1);
    const [me, ...rest] = b.heroes;
    me.hp = 1;
    b.foes[0].moves = ['attack'];
    for (const h of rest) h.hp = 50;
    b.foes[0].at = -1;
    me.lit = 'sun';
    for (let i = 0; i < 60 && me.hp > 0; i++) {
      b.foes[0].at = -1;
      for (const h of rest) h.hp = 50;
      b.cover = {};
      act(b);
    }
    expect(me.hp).toBe(0);
    expect(Object.values(b.cover).filter(Boolean).length).toBeGreaterThanOrEqual(1);
    expect(rest.some((h) => h.hp >= 50 + Math.round(h.mhp * 0.2) - 1)).toBe(true);
  });
  it('the Magpie\'s Ring makes the next skill cheaper after a Wait', () => {
    const b = wearing('magpiering', 2);
    const me = b.heroes[0];
    me.at = -1;
    b.cover = { 0: false };
    const full = skillCost(b, SKILLS.skewer, me);
    act(b, { kind: 'wait' });
    expect(skillCost(b, SKILLS.skewer, me)).toBe(Math.ceil(full * 0.5));
  });
  it('a beekeeper has six real skills', () => {
    expect(CALLINGS.beekeeper.learns.map((l) => SKILLS[l.skill]?.desc).filter(Boolean)).toHaveLength(6);
  });
});
