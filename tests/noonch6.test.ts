/** Chapter 6 of The Long Noon: how hard its fights are at the level a player meets them, and its new rules. */
import { describe, expect, it } from 'vitest';
import { CALLINGS } from '../src/noon/data/callings';
import { SKILLS } from '../src/noon/data/skills';
import { act, current, expected, forecast, startBattle } from '../src/noon/rules/battle';
import { newGame, newHero, type Hero } from '../src/noon/rules/state';
import { many, seeded } from './noonsim';

type Gear = Record<string, Hero['gear']>;
const BEFORE: Gear = { maris: { weapon: 'grafting', armor: 'waxmail' }, smudge: { weapon: 'honeystaff', armor: 'petalcoat' }, teo: { weapon: 'waxwand', armor: 'petalcoat' }, juno: { weapon: 'pruner', armor: 'barkmail' } };
const UNDER: Gear = { maris: { weapon: 'silhouette', armor: 'duskmail' }, smudge: { weapon: 'umberrod', armor: 'linecoat' }, teo: { weapon: 'honeystaff', armor: 'linecoat' }, juno: { weapon: 'duskpike', armor: 'captaincoat' } };
const CALL = { maris: ['lancer', 'thief'], smudge: ['mage', 'thief'], teo: ['cleric', 'bellringer'], juno: ['warrior', 'lancer'] } as const;
const party = (level: number, gear = UNDER) => () => {
  const st = newGame();
  st.party = (['maris', 'smudge', 'teo', 'juno'] as const).map((id) => newHero(id, level, { [CALL[id][0]]: level * 20, [CALL[id][1]]: level * 10 }, gear[id]));
  st.inv = { strongtonic: 10, smelling: 2 };
  return st;
};

describe('chapter 6 is fair', () => {
  it.each([
    ...['blot3', 'boot3', 'stilt2', 'newt3', 'bootblot', 'stiltnewt'].map((t) => [t, party(22, BEFORE)]),
    ...['coat2', 'candle3', 'coatcandle', 'candleblot'].map((t) => [t, party(23)]),
  ] as [string, ReturnType<typeof party>][])('%s', (troop, make) => {
    const r = many(make, troop, false);
    expect(r.wins).toBeGreaterThanOrEqual(56);
    expect(r.stuck).toBe(0);
    expect(r.turns).toBeLessThan(18);
    expect(r.low).toBeLessThan(0.95);
  });
  it.each([['snuffer', 22, BEFORE], ['inkwell', 23, UNDER], ['understudy', 23, UNDER], ['sunshade', 24, UNDER]] as [string, number, Gear][])('%s is won, but not strolled through', (troop, level, gear) => {
    const r = many(party(level, gear), troop, true);
    expect(r.wins).toBeGreaterThanOrEqual(50);
    expect(r.low).toBeLessThan(0.7);
    expect(r.turns).toBeLessThan(45);
  });
});

describe('new rules of chapter 6', () => {
  it('the Snuffer barely feels a blow struck from the shade', () => {
    const b = startBattle(party(23)(), 'snuffer', seeded(1));
    const hit = (shade: boolean) => expected(b, b.heroes[0], b.foes[0], { ...SKILLS.thrust, inSun: 1 }, shade);
    expect(hit(true)).toBeLessThan(hit(false) * 0.4);
  });
  it('the Inkwell drinks the MP of whoever stands in the shade, and only theirs', () => {
    const b = startBattle(party(23)(), 'inkwell', seeded(2));
    const [a, c] = b.heroes;
    a.lit = 'shade';
    c.lit = 'sun';
    b.foes[0].at = -1;
    const [ma, mc] = [a.mp, c.mp];
    act(b);
    expect(a.mp).toBe(ma - 6);
    expect(c.mp).toBe(mc);
  });
  it('the Understudy does what the party just did, but not the same trick twice running', () => {
    let copied = 0;
    for (let seed = 0; seed < 30; seed++) {
      const b = startBattle(party(23)(), 'understudy', seeded(seed));
      b.heroes[1].at = -2;
      act(b, { kind: 'skill', skill: 'fire', target: 0 });
      for (let i = 0; i < 2; i++) {
        b.foes[0].at = -1;
        const evs = act(b);
        const same = evs.some((e) => e.t === 'act' && e.side === 'foe' && e.label === 'Fire');
        if (i) expect(same && b.foes[0].turns === 2 && copied === -1).toBe(false);
        else if (same) copied++;
        if (same) break;
      }
    }
    expect(copied).toBeGreaterThan(12);
  });
  it('the Sun\'s Shadow turns the line of turns round, and the strip shows it beforehand', () => {
    const b = startBattle(party(23)(), 'sunshade', seeded(3));
    b.heroes.forEach((h, i) => (h.at = 1 + i));
    b.foes[0].at = 0;
    b.foes[0].moves = ['attack'];
    const seen = forecast(b, 5).slice(1).filter((s) => s.side === 'hero').map((s) => s.idx);
    expect(seen).toEqual([3, 2, 1, 0]);
    act(b);
    expect(b.heroes.map((h) => h.at)).toEqual([4, 3, 2, 1]);
    expect(current(b)).toBe(b.heroes[3]);
  });
  it('Say It Again repeats the last skill, and sends healing where it is needed', () => {
    const b = startBattle(party(23)(), 'snuffer', seeded(4));
    const [maris, smudge, teo, juno] = b.heroes;
    smudge.skills.push('sayagain');
    juno.hp = 20;
    maris.hp = maris.mhp - 5;
    teo.at = -3;
    act(b, { kind: 'skill', skill: 'heal', target: 0 });
    smudge.at = -2;
    act(b, { kind: 'skill', skill: 'sayagain', target: 0 });
    expect(juno.hp).toBeGreaterThan(20);
    expect(b.last).toBe('heal');
  });
  const wearing = (id: string, rank: number) => {
    const st = party(23)();
    st.charms[id] = rank;
    st.party[0].charm = id;
    return startBattle(st, 'snuffer', seeded(5));
  };
  it('the Inkwell charm heals from blows struck in the shade only', () => {
    for (const shade of [true, false]) {
      const b = wearing('inkwell', 3);
      const me = b.heroes[0];
      me.hp = 50;
      me.at = -1;
      b.cover = { 0: shade };
      act(b, { kind: 'attack', target: 0 });
      expect(me.hp > 50).toBe(shade);
    }
  });
  it('the Spare Chair makes whoever was left alone hit harder', () => {
    const b = wearing('sparechair', 1);
    const me = b.heroes[0];
    const hit = () => expected(b, me, b.foes[0], SKILLS.thrust, false);
    const plain = hit();
    me.at = -1;
    act(b, { kind: 'defend' });
    expect(hit()).toBeCloseTo(plain * 1.2);
  });
  it('an understudy has six real skills', () => {
    expect(CALLINGS.understudy.learns.map((l) => SKILLS[l.skill]?.desc).filter(Boolean)).toHaveLength(6);
  });
});
