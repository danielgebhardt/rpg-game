/** Chapter 10 of The Long Noon: how hard its fights are at the level a player meets them, and its new rules. */
import { describe, expect, it } from 'vitest';
import { FOES } from '../src/noon/data/foes';
import { SKILLS } from '../src/noon/data/skills';
import { act, ATTACK, canUse, current, forecast, inShade, night, planFor, startBattle, type Battle } from '../src/noon/rules/battle';
import { newGame, newHero, type Hero } from '../src/noon/rules/state';
import { many, seeded } from './noonsim';

type Gear = Record<string, Hero['gear']>;
const BEFORE: Gear = { maris: { weapon: 'boathook9', armor: 'patchmail' }, smudge: { weapon: 'windwand', armor: 'cloudgown' }, teo: { weapon: 'sunbeam9', armor: 'cloudgown' }, juno: { weapon: 'cockspur', armor: 'gildmail' } };
const SHOP: Gear = { maris: { weapon: 'lampiron', armor: 'eveningwear' }, smudge: { weapon: 'batonten', armor: 'duskgown' }, teo: { weapon: 'sunbeam9', armor: 'duskgown' }, juno: { weapon: 'cockspur', armor: 'gildmail' } };
const FOUND: Gear = { ...SHOP, teo: { weapon: 'bedsidelamp', armor: 'firststar' }, juno: { weapon: 'dyefork', armor: 'dressinggown' } };
const CALL = { maris: ['lancer', 'thief'], smudge: ['mage', 'thief'], teo: ['cleric', 'bellringer'], juno: ['warrior', 'lancer'] } as const;
const party = (level: number, gear = SHOP) => () => {
  const st = newGame();
  st.party = (['maris', 'smudge', 'teo', 'juno'] as const).map((id) => newHero(id, level, { [CALL[id][0]]: level * 20, [CALL[id][1]]: level * 10 }, gear[id]));
  st.inv = { strongtonic: 10, smelling: 2 };
  return st;
};
/** These act next, in this order, however things stood. */
const next = (b: Battle, ...order: { at: number }[]) => {
  const now = Math.min(...[...b.heroes, ...b.foes].map((u) => u.at)) - 100;
  order.forEach((u, i) => (u.at = now + i));
};

describe('chapter 10 is fair', () => {
  it.each([
    ...['cricket3', 'midge3', 'cricketmidge'].map((t) => [t, party(36, BEFORE)]),
    ...['pot3', 'brush3', 'potbrush', 'cricketbrush'].map((t) => [t, party(36)]),
    ...['coat3', 'creak3', 'bunny3', 'coatcreak', 'bunnycoat'].map((t) => [t, party(37)]),
  ] as [string, ReturnType<typeof party>][])('%s', (troop, make) => {
    const r = many(make, troop, false);
    expect(r.wins).toBeGreaterThanOrEqual(50);
    expect(r.stuck).toBe(0);
    expect(r.turns).toBeLessThan(28);
    expect(r.low).toBeLessThan(0.95);
  });
  it.each([['fiveminutes', 36, SHOP], ['fiveminutes', 39, SHOP], ['nightowl', 37, SHOP], ['longdog', 37, SHOP], ['tidying', 38, FOUND], ['longnight', 38, FOUND], ['tidying', 40, FOUND], ['longnight', 41, FOUND]] as [string, number, Gear][])('%s is won, but not strolled through', (troop, level, gear) => {
    const r = many(party(level, gear), troop, true);
    expect(r.wins).toBeGreaterThanOrEqual(50);
    expect(r.low).toBeLessThan(0.72);
    expect(r.turns).toBeLessThan(80);
  });
});

describe('new rules of chapter 10', () => {
  it('Five More Minutes feels nothing until a turn of its own in the shade', () => {
    for (const dim of [false, true]) {
      const b = startBattle(party(36)(), 'fiveminutes', seeded(1));
      const [maris] = b.heroes;
      const it5 = b.foes[0];
      next(b, maris, it5);
      act(b, { kind: 'attack', target: 0 });
      const owed = it5.owed!;
      expect(owed).toBeGreaterThan(0);
      expect(it5.hp).toBe(it5.mhp);
      b.cover = { [b.turn]: dim };
      expect(current(b)).toBe(it5);
      act(b);
      if (dim) expect([it5.mhp - it5.hp, it5.owed]).toEqual([owed, 0]);
      else {
        expect(it5.hp).toBe(it5.mhp);
        expect(it5.owed).toBe(Math.round(owed * (1 - FOES.fiveminutes.putsoff!.share)));
      }
    }
  });
  it('the owl sleeps through a few blows, wakes at one too many, and drops off again', () => {
    const b = startBattle(party(37)(), 'nightowl', seeded(2));
    const owl = b.foes[0];
    owl.at = 1e6;
    for (let i = 1; i <= FOES.nightowl.dozes!.at; i++) {
      expect(owl.awake ?? 0).toBe(0);
      act(b, { kind: 'attack', target: 0 });
    }
    expect(owl.awake).toBe(2);
    expect(current(b)).toBe(owl);
    act(b);
    next(b, owl);
    const evs = act(b);
    expect(evs.some((e) => e.t === 'doze' && e.on)).toBe(true);
    expect(owl.awake).toBe(0);
  });
  it('the strip shows the owl waking before the blow that does it', () => {
    const b = startBattle(party(37)(), 'nightowl', seeded(2));
    const owl = b.foes[0];
    owl.at = 1e6;
    for (let i = 1; i < FOES.nightowl.dozes!.at; i++) act(b, { kind: 'attack', target: 0 });
    const plain = forecast(b, 3);
    const plan = forecast(b, 3, planFor(b, current(b), ATTACK, 0));
    expect(plain[1].side).toBe('hero');
    expect(plan[1].side).toBe('foe');
  });
  it('the Long Dog grows in the sun and shrinks in the shade', () => {
    const b = startBattle(party(37)(), 'longdog', seeded(3));
    const dog = b.foes[0];
    dog.at = 1e6;
    for (let i = 0; i < 20; i++) {
      const dim = inShade(b);
      const was = dog.size ?? 0;
      act(b, { kind: 'defend' });
      expect(dog.size).toBe(Math.max(0, Math.min(6, was + (dim ? -2 : 1))));
    }
  });
  it('the Tidying puts the last skill away, and lets the oldest one go when it is full', () => {
    const b = startBattle(party(38, FOUND)(), 'tidying', seeded(4));
    const [maris] = b.heroes;
    const it4 = b.foes[0];
    const own = maris.skills.filter((s) => SKILLS[s].target === 'enemy' && SKILLS[s].mp > 0).slice(0, 4);
    expect(own).toHaveLength(4);
    for (const s of own) {
      for (const h of b.heroes) Object.assign(h, { hp: h.mhp, mp: h.mmp, status: {} });
      next(b, maris, it4);
      expect(canUse(b, maris, SKILLS[s])).toBe(true);
      act(b, { kind: 'skill', skill: s, target: 0 });
      it4.hp = it4.mhp;
      act(b);
      expect(b.away.at(-1)).toBe(s);
      expect(canUse(b, maris, SKILLS[s])).toBe(false);
    }
    expect(b.away).toEqual(own.slice(1));
  });
  it('the last one only goes for people it can see, and its night ends when the strip says so', () => {
    const b = startBattle(party(38, FOUND)(), 'longnight', seeded(5));
    const it5 = b.foes[0];
    b.heroes.forEach((h, i) => (h.lit = i === 2 ? 'sun' : 'shade'));
    it5.moves = ['attack'];
    it5.foe = { ...it5.foe!, moves: ['attack'], charge: undefined };
    next(b, it5);
    const hp = b.heroes.map((h) => h.hp);
    act(b);
    expect(b.heroes.map((h, i) => h.hp < hp[i])).toEqual([false, false, true, false]);
    // half way through, the lights go out
    it5.hp = Math.round(it5.mhp * 0.56);
    b.heroes.forEach((h) => (h.hp = h.mhp));
    for (let i = 0; i < 6 && !night(b); i++) {
      next(b, b.heroes[0]);
      act(b, { kind: 'attack', target: 0 });
    }
    expect(night(b)).toBe(true);
    expect(forecast(b, 8).every((s) => s.shade)).toBe(true);
    const left = b.dawn! - b.turn;
    next(b, b.heroes[1], b.heroes[0]);
    act(b, { kind: 'defend' });
    expect(b.dawn! - b.turn).toBe(left - 1);
    // staying busy makes it go by faster
    act(b, { kind: 'attack', target: 0 });
    expect(b.dawn! - b.turn).toBe(left - 3);
    it5.at = 1e6;
    for (let i = 0; i < 30 && night(b); i++) act(b, { kind: 'defend' });
    expect(night(b)).toBe(false);
    expect(inShade(b)).toBe(false);
  });
});
