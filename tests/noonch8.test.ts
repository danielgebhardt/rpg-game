/** Chapter 8 of The Long Noon: how hard its fights are at the level a player meets them, and its new rules. */
import { describe, expect, it } from 'vitest';
import { CALLINGS } from '../src/noon/data/callings';
import { FOES } from '../src/noon/data/foes';
import { SKILLS } from '../src/noon/data/skills';
import { act, current, expected, faceOf, forecast, shadeAt, startBattle } from '../src/noon/rules/battle';
import { newGame, newHero, type Hero } from '../src/noon/rules/state';
import { many, seeded } from './noonsim';

type Gear = Record<string, Hero['gear']>;
const BEFORE: Gear = { maris: { weapon: 'saber7', armor: 'livery' }, smudge: { weapon: 'bellpull', armor: 'dinnercoat' }, teo: { weapon: 'nightlamp', armor: 'dinnercoat' }, juno: { weapon: 'carver', armor: 'aurelplate' } };
const COAST: Gear = { maris: { weapon: 'cutlass8', armor: 'oilskin8' }, smudge: { weapon: 'pitchpipe', armor: 'choirgown' }, teo: { weapon: 'silverlamp', armor: 'choirgown' }, juno: { weapon: 'moonsickle', armor: 'moonmail' } };
const CALL = { maris: ['lancer', 'thief'], smudge: ['mage', 'thief'], teo: ['cleric', 'bellringer'], juno: ['warrior', 'lancer'] } as const;
const party = (level: number, gear = COAST) => () => {
  const st = newGame();
  st.party = (['maris', 'smudge', 'teo', 'juno'] as const).map((id) => newHero(id, level, { [CALL[id][0]]: level * 20, [CALL[id][1]]: level * 10 }, gear[id]));
  st.inv = { strongtonic: 10, smelling: 2 };
  return st;
};

describe('chapter 8 is fair', () => {
  it.each([
    ...['jelly3', 'hands2', 'gull3', 'bellhand', 'jellybell', 'gulljelly'].map((t) => [t, party(28, BEFORE)]),
    ...['calf2', 'dust3', 'calfdust', 'crater2'].map((t) => [t, party(29)]),
  ] as [string, ReturnType<typeof party>][])('%s', (troop, make) => {
    const r = many(make, troop, false);
    expect(r.wins).toBeGreaterThanOrEqual(56);
    expect(r.stuck).toBe(0);
    expect(r.turns).toBeLessThan(24);
    expect(r.low).toBeLessThan(0.95);
  });
  it.each([['lamplure', 28, BEFORE], ['wrecklight', 29, COAST], ['moonhare', 30, COAST], ['darkmoon', 30, COAST]] as [string, number, Gear][])('%s is won, but not strolled through', (troop, level, gear) => {
    const r = many(party(level, gear), troop, true);
    expect(r.wins).toBeGreaterThanOrEqual(50);
    expect(r.low).toBeLessThan(0.72);
    expect(r.turns).toBeLessThan(62);
  });
});

describe('new rules of chapter 8', () => {
  it('where it is always night, six turns in eight are shade', () => {
    const b = startBattle(party(28)(), 'jelly3', seeded(1));
    expect(Array.from({ length: 16 }, (_, i) => shadeAt(b, 10 + i)).filter(Boolean).length).toBe(12);
  });
  it('the little light hangs over a turn, shows on the strip, and bites whoever takes it', () => {
    const b = startBattle(party(28)(), 'lamplure', seeded(2));
    b.foes[0].at = -1;
    b.foes[0].moves = ['attack'];
    act(b);
    const [turn] = Object.keys(b.lures).map(Number);
    expect(turn).toBeGreaterThan(b.turn);
    expect(forecast(b, 6).findIndex((s) => s.lure)).toBe(turn - b.turn);
    b.foes[0].at = 999;
    while (b.turn < turn) act(b, { kind: 'defend' });
    const u = current(b);
    const hp = u.hp;
    act(b, { kind: 'attack', target: 0 });
    expect(u.hp).toBeLessThan(hp);
    expect(b.lures).toEqual({});
  });
  it('the Wrecklight goes twice from a lit turn and once from a shaded one, as the strip says', () => {
    for (const lit of [true, false]) {
      const b = startBattle(party(29)(), 'wrecklight', seeded(3));
      b.foes[0].at = -1;
      b.foes[0].moves = ['attack'];
      b.cover = { 0: !lit, 1: false } as typeof b.cover;
      expect(shadeAt(b, 0)).toBe(!lit);
      expect(forecast(b, 2)[1].side).toBe(lit ? 'foe' : 'hero');
      act(b);
      expect(current(b).side).toBe(lit ? 'foe' : 'hero');
    }
  });
  it('the Hare jumps in after every third turn of the party\'s', () => {
    const b = startBattle(party(30)(), 'moonhare', seeded(4));
    b.foes[0].at = 500;
    const line = forecast(b, 4).map((s) => s.side);
    expect(line).toEqual(['hero', 'hero', 'hero', 'foe']);
    for (const side of line) {
      expect(current(b).side).toBe(side);
      act(b, side === 'hero' ? { kind: 'defend' } : undefined);
    }
  });
  it('the Dark of the Moon is hurt by how much of her shows, and that goes round', () => {
    const b = startBattle(party(30)(), 'darkmoon', seeded(5));
    const [moon] = b.foes;
    const blow = () => expected(b, b.heroes[0], moon, SKILLS.thrust, false);
    const dark = blow();
    expect(faceOf(moon)).toBe(0);
    for (let i = 0; i < 3; i++) {
      moon.at = -1;
      act(b);
    }
    expect(faceOf(moon)).toBe(1);
    expect(blow()).toBeGreaterThan(dark * 3);
  });
  it('the Life Buoy brings back the first to fall, once', () => {
    const st = party(28)();
    st.party[0].charm = 'lifebuoy';
    st.charms = { ...st.charms, lifebuoy: 1 };
    const b = startBattle(st, 'hands2', seeded(6));
    const kill = () => {
      b.heroes.forEach((h) => (h.hp = 1));
      b.foes[0].at = -1;
      b.foes[0].moves = ['attack'];
      const evs = act(b);
      return evs.some((e) => e.t === 'revive');
    };
    expect(kill()).toBe(true);
    expect(kill()).toBe(false);
  });
  it('the twelfth calling only uses skills that exist, and no boss has fewer than three moves', () => {
    for (const { skill } of CALLINGS.chorister.learns) expect(SKILLS[skill], skill).toBeTruthy();
    for (const id of ['lamplure', 'wrecklight', 'moonhare', 'darkmoon']) for (const m of [FOES[id], ...FOES[id].phases!]) {
      expect(m.moves!.length).toBeGreaterThanOrEqual(3);
      for (const s of m.moves!) expect(s === 'attack' || SKILLS[s], s).toBeTruthy();
    }
  });
});
