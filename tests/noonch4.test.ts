/** Chapter 4 of The Long Noon: how hard its fights are at the level a player meets them, and its new rules. */
import { describe, expect, it } from 'vitest';
import { act, forecast, shadeAt, startBattle } from '../src/noon/rules/battle';
import { newGame, newHero, type Hero } from '../src/noon/rules/state';
import { many, seeded } from './noonsim';

type Gear = Record<string, Hero['gear']>;
const BEFORE: Gear = { maris: { weapon: 'longhand', armor: 'noonmail' }, smudge: { weapon: 'prismstaff', armor: 'gauzerobe' }, teo: { weapon: 'prismstaff', armor: 'gauzerobe' }, juno: { weapon: 'sunblade', armor: 'whitemail' } };
const SILL: Gear = { maris: { weapon: 'glasslance', armor: 'noonmail' }, smudge: { weapon: 'blowpipe', armor: 'mirrorcloak' }, teo: { weapon: 'prismstaff', armor: 'mirrorcloak' }, juno: { weapon: 'longhand', armor: 'kilncoat' } };
const CALL = { maris: ['lancer', 'thief'], smudge: ['mage', 'thief'], teo: ['cleric', 'bellringer'], juno: ['warrior', 'lancer'] } as const;
const party = (level: number, gear = SILL) => () => {
  const st = newGame();
  st.party = (['maris', 'smudge', 'teo', 'juno'] as const).map((id) => newHero(id, level, { [CALL[id][0]]: level * 20, [CALL[id][1]]: level * 10 }, gear[id]));
  st.inv = { strongtonic: 8, smelling: 2 };
  return st;
};

describe('chapter 4 is fair', () => {
  it.each([
    ...['salt2', 'whirl2', 'saltwhirl', 'puff3', 'saltpuff'].map((t) => [t, party(14, BEFORE)]),
    ...['saltprism', 'prism2', 'glass3', 'glassprism', 'prismpuff'].map((t) => [t, party(15)]),
  ] as [string, ReturnType<typeof party>][])('%s', (troop, make) => {
    const r = many(make, troop, false);
    expect(r.wins).toBeGreaterThanOrEqual(56);
    expect(r.stuck).toBe(0);
    expect(r.turns).toBeLessThan(18);
    expect(r.hp).toBeLessThan(0.95);
  });
  it.each([['dustdevil', 16], ['thornglass', 17], ['undertow', 16], ['burningglass', 17]] as [string, number][])('%s is won, but not strolled through', (troop, level) => {
    const r = many(party(level), troop, true);
    expect(r.wins).toBeGreaterThanOrEqual(50);
    expect(r.low).toBeLessThan(0.68);
    expect(r.turns).toBeLessThan(42);
  });
});

describe('new rules of chapter 4', () => {
  it('the Burning Glass swaps sun and shade every eighth turn, and the strip shows it', () => {
    const b = startBattle(party(16)(), 'burningglass', seeded(1));
    const plain = startBattle(party(16)(), 'dustdevil', seeded(1));
    for (let t = 0; t < 32; t++) expect(shadeAt(b, t)).toBe(shadeAt(plain, t) !== (Math.floor(t / 8) % 2 === 1));
    expect(forecast(b, 12).map((s) => s.shade)).toEqual(Array.from({ length: 12 }, (_, i) => shadeAt(b, i)));
    b.turn = 7;
    b.heroes[0].at = -1;
    expect(act(b, { kind: 'defend' }).some((e) => e.t === 'msg' && e.text.includes('turns over'))).toBe(true);
  });
  const strike = (troop: string, sun: boolean, charm?: string, rank = 1) => {
    const st = party(16)();
    if (charm) {
      st.charms[charm] = rank;
      st.party[0].charm = charm;
    }
    const b = startBattle(st, troop, seeded(4));
    b.cover = { 0: !sun };
    b.heroes[0].at = -1;
    return b;
  };
  it('Old Thornglass gives back part of a blow struck from the sun, and only from there', () => {
    for (const sun of [true, false]) {
      const b = strike('thornglass', sun);
      const hp = b.heroes[0].hp;
      act(b, { kind: 'attack', target: 0 });
      expect(b.foes[0].hp).toBeLessThan(b.foes[0].mhp);
      expect(b.heroes[0].hp < hp).toBe(sun);
    }
  });
  it('the Dust Devil comes round sooner each time it is hurt', () => {
    const b = strike('dustdevil', true);
    const at = b.foes[0].at;
    act(b, { kind: 'attack', target: 0 });
    expect(b.foes[0].at).toBeLessThan(at);
  });
  it('the Undertow comes in low: only the shade is under water', () => {
    const b = startBattle(party(16)(), 'undertow', seeded(2));
    let seen = 0;
    for (let i = 0; i < 27 && !b.over; i++) {
      for (const h of b.heroes) h.hp = h.mhp;
      const evs = act(b, { kind: 'defend' });
      const k = evs.findIndex((e) => e.t === 'act' && e.label === 'Low Water');
      expect(k >= 0).toBe(b.turn % 9 === 0);
      if (k < 0) continue;
      seen++;
      expect(evs.slice(k).flatMap((e) => (e.t === 'dmg' ? [e.idx] : [])).sort()).toEqual(b.heroes.filter((h) => h.lit === 'shade').map((h) => h.idx));
    }
    expect(seen).toBe(3);
  });
  it('the Spirit Level and the Glass Eye do what they say', () => {
    const b = strike('salt2', true, 'level', 3);
    const me = b.heroes[0];
    me.hp = 50;
    act(b, { kind: 'wait' });
    expect(me.hp).toBe(50 + Math.round(me.mhp * 0.12));
    for (let seed = 0; seed < 40; seed++) {
      const e = strike('salt2', true, 'glasseye');
      e.rand = seeded(seed);
      e.foes[0].lit = 'shade';
      expect(act(e, { kind: 'attack', target: 0 }).some((x) => x.t === 'miss')).toBe(false);
    }
  });
});
