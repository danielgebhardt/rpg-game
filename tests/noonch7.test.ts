/** Chapter 7 of The Long Noon: how hard its fights are at the level a player meets them, and its new rules. */
import { describe, expect, it } from 'vitest';
import { CALLINGS } from '../src/noon/data/callings';
import { SKILLS } from '../src/noon/data/skills';
import { act, current, expected, forecast, startBattle } from '../src/noon/rules/battle';
import { newGame, newHero, type Hero } from '../src/noon/rules/state';
import { many, seeded } from './noonsim';

type Gear = Record<string, Hero['gear']>;
const BEFORE: Gear = { maris: { weapon: 'silhouette', armor: 'duskmail' }, smudge: { weapon: 'umberrod', armor: 'linecoat' }, teo: { weapon: 'honeystaff', armor: 'linecoat' }, juno: { weapon: 'duskpike', armor: 'captaincoat' } };
const HOUSE: Gear = { maris: { weapon: 'saber7', armor: 'livery' }, smudge: { weapon: 'bellpull', armor: 'dinnercoat' }, teo: { weapon: 'nightlamp', armor: 'dinnercoat' }, juno: { weapon: 'carver', armor: 'aurelplate' } };
const CALL = { maris: ['lancer', 'thief'], smudge: ['mage', 'thief'], teo: ['cleric', 'bellringer'], juno: ['warrior', 'lancer'] } as const;
const party = (level: number, gear = HOUSE) => () => {
  const st = newGame();
  st.party = (['maris', 'smudge', 'teo', 'juno'] as const).map((id) => newHero(id, level, { [CALL[id][0]]: level * 20, [CALL[id][1]]: level * 10 }, gear[id]));
  st.inv = { strongtonic: 10, smelling: 2 };
  return st;
};

describe('chapter 7 is fair', () => {
  it.each([
    ...['livery3', 'hound3', 'houndlivery', 'candlelivery', 'glove3', 'glovecandle'].map((t) => [t, party(24, BEFORE)]),
    ...['bump2', 'draught3', 'bumpdraught', 'underbed2', 'underdraught'].map((t) => [t, party(26)]),
  ] as [string, ReturnType<typeof party>][])('%s', (troop, make) => {
    const r = many(make, troop, false);
    expect(r.wins).toBeGreaterThanOrEqual(56);
    expect(r.stuck).toBe(0);
    expect(r.turns).toBeLessThan(20);
    expect(r.low).toBeLessThan(0.95);
  });
  it.each([['majordomo', 25, BEFORE], ['peacock', 25, HOUSE], ['hedgelion', 26, HOUSE], ['firstnight', 27, HOUSE]] as [string, number, Gear][])('%s is won, but not strolled through', (troop, level, gear) => {
    const r = many(party(level, gear), troop, true);
    expect(r.wins).toBeGreaterThanOrEqual(50);
    expect(r.low).toBeLessThan(0.72);
    expect(r.turns).toBeLessThan(50);
  });
});

describe('new rules of chapter 7', () => {
  it('the Majordomo sends whoever was next to the back of the line, and the strip shows it beforehand', () => {
    const b = startBattle(party(25)(), 'majordomo', seeded(3));
    b.heroes.forEach((h, i) => (h.at = 1 + i * 0.1));
    b.foes[0].at = 0;
    b.foes[0].moves = ['attack'];
    const seen = forecast(b, 5).slice(1).filter((s) => s.side === 'hero').map((s) => s.idx);
    expect(seen.slice(0, 3)).toEqual([1, 2, 3]);
    act(b);
    expect(current(b)).toBe(b.heroes[1]);
  });
  it('the Peacock goes for whoever acted last', () => {
    for (let seed = 0; seed < 20; seed++) {
      const b = startBattle(party(25)(), 'peacock', seeded(seed));
      const who = seed % 4;
      b.heroes[who].at = -2;
      act(b, { kind: 'attack', target: 0 });
      b.foes[0].at = -1;
      b.foes[0].moves = ['attack'];
      act(b);
      expect(b.heroes.filter((h) => h.hp < h.mhp).map((h) => h.idx).filter((i) => i !== who)).toEqual([]);
    }
  });
  it('the Hedge Lion minds a kind of blow once, not twice running', () => {
    const b = startBattle(party(26)(), 'hedgelion', seeded(4));
    const [lion] = b.foes;
    const [hit, magic] = ['thrust', 'fire'].map((s) => () => expected(b, b.heroes[0], lion, SKILLS[s], false));
    const fresh = hit();
    b.heroes[0].at = -2;
    act(b, { kind: 'attack', target: 0 });
    expect(hit()).toBeLessThan(fresh * 0.5);
    const spell = magic();
    b.heroes[1].at = -2;
    act(b, { kind: 'skill', skill: 'fire', target: 0 });
    expect(hit()).toBeGreaterThan(fresh * 0.9);
    expect(magic()).toBeLessThan(spell * 0.5);
  });
  it('the night she remembers grows by a turn each time it acts, and light cuts it back', () => {
    const b = startBattle(party(27)(), 'firstnight', seeded(5));
    expect(b.shade.len).toBe(2);
    for (let n = 3; n <= 5; n++) {
      b.foes[0].at = -1;
      act(b);
      expect(b.shade.len).toBe(n);
    }
    b.heroes[2].at = -2;
    act(b, { kind: 'skill', skill: 'beam', target: 0 });
    expect(b.shade.len).toBe(4);
  });
  it('the Place Card goes first', () => {
    for (let seed = 0; seed < 10; seed++) {
      const make = party(25)();
      make.party[3].charm = 'placecard';
      make.charms = { ...make.charms, placecard: 1 };
      expect(current(startBattle(make, 'glove3', seeded(seed))).idx).toBe(3);
    }
  });
  it('the eleventh calling only uses skills that exist', () => {
    expect(Object.keys(CALLINGS)).toContain('steward');
    for (const { skill } of CALLINGS.steward.learns) expect(SKILLS[skill], skill).toBeTruthy();
  });
});
