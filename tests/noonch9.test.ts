/** Chapter 9 of The Long Noon: how hard its fights are at the level a player meets them, and its new rules. */
import { describe, expect, it } from 'vitest';
import { FOES } from '../src/noon/data/foes';
import { act, current, forecast, inShade, startBattle, type Battle } from '../src/noon/rules/battle';
import { newGame, newHero, type Hero } from '../src/noon/rules/state';
import { many, seeded } from './noonsim';

type Gear = Record<string, Hero['gear']>;
const BEFORE: Gear = { maris: { weapon: 'cutlass8', armor: 'oilskin8' }, smudge: { weapon: 'pitchpipe', armor: 'choirgown' }, teo: { weapon: 'silverlamp', armor: 'choirgown' }, juno: { weapon: 'moonsickle', armor: 'moonmail' } };
const SHOP: Gear = { maris: { weapon: 'boathook9', armor: 'patchmail' }, smudge: { weapon: 'windwand', armor: 'cloudgown' }, teo: { weapon: 'silverlamp', armor: 'cloudgown' }, juno: { weapon: 'moonsickle', armor: 'moonmail' } };
const FOUND: Gear = { ...SHOP, teo: { weapon: 'sunbeam9', armor: 'cloudgown' }, juno: { weapon: 'cockspur', armor: 'gildmail' } };
const CALL = { maris: ['lancer', 'thief'], smudge: ['mage', 'thief'], teo: ['cleric', 'bellringer'], juno: ['warrior', 'lancer'] } as const;
const party = (level: number, gear = SHOP) => () => {
  const st = newGame();
  st.party = (['maris', 'smudge', 'teo', 'juno'] as const).map((id) => newHero(id, level, { [CALL[id][0]]: level * 20, [CALL[id][1]]: level * 10 }, gear[id]));
  st.inv = { strongtonic: 10, smelling: 2 };
  return st;
};
/** Everybody else stands still for as long as it takes, so that a rule can be looked at by itself. */
const next = (b: Battle, ...order: { at: number }[]) => {
  const now = Math.min(...[...b.heroes, ...b.foes].map((u) => u.at)) - 100;
  order.forEach((u, i) => (u.at = now + i));
};

describe('chapter 9 is fair', () => {
  it.each([
    ...['gust3', 'kite3', 'sheep2', 'brolly2', 'gustkite', 'sheepgust', 'brollykite'].map((t) => [t, party(31, BEFORE)]),
    ...['court2', 'courtband', 'spot2', 'spotcourt', 'band2'].map((t) => [t, party(33)]),
  ] as [string, ReturnType<typeof party>][])('%s', (troop, make) => {
    const r = many(make, troop, false);
    expect(r.wins).toBeGreaterThanOrEqual(54);
    expect(r.stuck).toBe(0);
    expect(r.turns).toBeLessThan(26);
    expect(r.low).toBeLessThan(0.95);
  });
  it.each([['weathercock', 32, SHOP], ['bigkite', 33, SHOP], ['thunderhead', 33, SHOP], ['likeness', 34, FOUND]] as [string, number, Gear][])('%s is won, but not strolled through', (troop, level, gear) => {
    const r = many(party(level, gear), troop, true);
    expect(r.wins).toBeGreaterThanOrEqual(50);
    expect(r.low).toBeLessThan(0.72);
    expect(r.turns).toBeLessThan(66);
  });
});

describe('new rules of chapter 9', () => {
  it('the weathercock crows as the shade ends, and only then', () => {
    const b = startBattle(party(32)(), 'weathercock', seeded(1));
    b.foes[0].at = 1e6;
    let crowed = 0;
    for (let i = 0; i < 16; i++) {
      const dim = inShade(b);
      const evs = act(b, { kind: 'defend' });
      const crow = evs.some((e) => e.t === 'msg' && e.text === FOES.weathercock.crows!.text);
      expect(crow).toBe(dim && !inShade(b));
      crowed += +crow;
    }
    expect(crowed).toBe(2);
  });
  it('two who are tied share a blow, and one straight after the other undoes it', () => {
    const b = startBattle(party(33)(), 'bigkite', seeded(3));
    const kite = b.foes[0];
    kite.at = -1;
    kite.moves = ['attack'];
    kite.foe = { ...kite.foe!, moves: ['attack'] };
    act(b);
    const tied = b.heroes.filter((h) => h.status.bound);
    expect(tied).toHaveLength(2);
    const other = b.heroes.find((h) => !h.status.bound)!;
    next(b, tied[0], other, tied[1]);
    act(b, { kind: 'defend' }); act(b, { kind: 'defend' }); act(b, { kind: 'defend' });
    expect(b.heroes.filter((h) => h.status.bound)).toHaveLength(2);
    next(b, tied[0], tied[1]);
    act(b, { kind: 'defend' }); act(b, { kind: 'defend' });
    expect(b.heroes.some((h) => h.status.bound)).toBe(false);
  });
  it('the thunderhead goes for whoever has hurt it most', () => {
    const b = startBattle(party(33)(), 'thunderhead', seeded(4));
    const [maris, smudge, , juno] = b.heroes;
    const cloud = b.foes[0];
    next(b, juno, maris, cloud);
    act(b, { kind: 'attack', target: 0 });
    expect(juno.status.marked).toBeTruthy();
    act(b, { kind: 'defend' });
    cloud.moves = ['attack'];
    cloud.foe = { ...cloud.foe!, moves: ['attack'], charge: undefined };
    const hp = [maris.hp, smudge.hp];
    const was = juno.hp;
    act(b);
    expect(juno.hp).toBeLessThan(was);
    expect([maris.hp, smudge.hp]).toEqual(hp);
    expect(juno.status.marked).toBeUndefined();
  });
  it('shade runs out before the Likeness, comes back, and the strip knows', () => {
    const b = startBattle(party(34)(), 'likeness', seeded(5));
    b.foes[0].at = 1e6;
    const strip = forecast(b, 8).map((s) => s.shade);
    const seen: boolean[] = [];
    const len: number[] = [];
    for (let i = 0; i < 24; i++) {
      seen.push(inShade(b));
      act(b, { kind: 'defend' });
      len.push(b.shade.len);
    }
    expect(seen.slice(0, 8)).toEqual(strip);
    // three turns in eight anywhere else
    expect(seen.filter(Boolean).length).toBeLessThan(9);
    expect(Math.min(...len)).toBeLessThan(3);
    expect(len.some((n, i) => i && n > len[i - 1])).toBe(true);
  });
  it('the Ball of String pays for acting straight after a friend', () => {
    const st = party(33)();
    st.charms = { kitestring: 3 };
    st.party[0].charm = 'kitestring';
    const hit = (after: boolean) => {
      const b = startBattle(st, 'thunderhead', seeded(6));
      const [maris, smudge] = b.heroes;
      const cloud = b.foes[0];
      next(b, ...(after ? [smudge, maris] : [maris]));
      if (after) act(b, { kind: 'defend' });
      expect(current(b)).toBe(maris);
      b.rand = () => 0.5;
      b.cover = { [b.turn]: false };
      maris.turns = 1;
      const hp = cloud.hp;
      act(b, { kind: 'attack', target: 0 });
      return hp - cloud.hp;
    };
    expect(hit(true) / hit(false)).toBeCloseTo(1.3, 1);
  });
  it('the Other Glove keeps some of what it hands over', () => {
    const st = party(33)();
    st.charms = { otherglove: 1 };
    st.party[2].charm = 'otherglove';
    const b = startBattle(st, 'thunderhead', seeded(7));
    const teo = b.heroes[2];
    next(b, teo);
    for (const h of b.heroes) h.hp = 40;
    act(b, { kind: 'item', item: 'strongtonic', target: 0 });
    expect(b.heroes[0].hp).toBeGreaterThan(teo.hp);
    expect(teo.hp).toBeGreaterThan(40);
    expect(b.heroes[1].hp).toBe(40);
  });
});
