/** Chapter 1 of The Long Noon: how hard its fights are at the level a player meets them, and what they pay. */
import { describe, expect, it } from 'vitest';
import { FOES, OUTCLASS, TROOPS, troopLevel } from '../src/noon/data/foes';
import { SKILLS } from '../src/noon/data/skills';
import { NOON_MAPS } from '../src/noon/data/world';
import { addItem, equip, heroStats, newGame, newHero, quickHeal, setCalling, xpNeed, type Hero, type NoonState } from '../src/noon/rules/state';
import { act, current, startBattle } from '../src/noon/rules/battle';
import { ch1, many, seeded } from './noonsim';

const START: Record<string, Hero['gear']> = { maris: { weapon: 'boathook', armor: 'oilskin' }, smudge: {} };
const SHOP: Record<string, Hero['gear']> = { maris: { weapon: 'gaff', armor: 'corkvest' }, smudge: { weapon: 'tallow', armor: 'smokedcloak' } };
const solo = (level: number, cp: number, gear = START) => () => ch1(level, ['maris'], cp, gear);
const duo = (level: number, cp: number, teach?: (st: NoonState) => void) => () => ch1(level, ['maris', 'smudge'], cp, SHOP, teach);

describe('chapter 1 is fair', () => {
  it.each([
    ['gull1', solo(1, 0)], ['gull2', solo(1, 0)], ['pinch2', solo(2, 12)], ['gullpinch', solo(2, 12)],
    ['jelly1', solo(3, 25)], ['jellypinch', solo(3, 25)], ['glim2', duo(4, 45)], ['wick2', duo(4, 45)], ['wickglim', duo(5, 70)], ['wick3', duo(5, 70)],
  ] as [string, () => NoonState][])('%s', (troop, make) => {
    const r = many(make, troop, false);
    expect(r.wins).toBeGreaterThanOrEqual(56);
    expect(r.stuck).toBe(0);
    // a small fight is over in a few turns each
    expect(r.turns).toBeLessThan(16);
  });
  it('Old Pinch is no fight to have alone, and a good one with a friend', () => {
    expect(many(solo(4, 45, SHOP), 'oldpinch', true).wins).toBeLessThan(15);
    const r = many(duo(4, 60), 'oldpinch', true);
    expect(r.wins).toBeGreaterThanOrEqual(54);
    expect(r.hp).toBeLessThan(0.75);
  });
  it('the last fight of the chapter is won, but not strolled through', () => {
    const r = many(duo(6, 80, (st) => setCalling(st.party[1], 'second', 'cleric')), 'wickmoth', true);
    expect(r.wins).toBeGreaterThanOrEqual(50);
    expect(r.hp).toBeLessThan(0.78);
    expect(r.turns).toBeLessThan(30);
  });
  it('pays enough on the way to be ready for it', () => {
    let xp = 0;
    for (const m of ['headland', 'tidestair', 'light1', 'light2']) for (const f of NOON_MAPS[m].foes!) if (!f.still) for (const id of TROOPS[f.troop]) xp += FOES[id].xp;
    let level = 1;
    while (xp >= xpNeed(level)) xp -= xpNeed(level++);
    expect(level).toBeGreaterThanOrEqual(5);
    // and never so much that the later floors fall over by themselves
    expect(level).toBeLessThan(troopLevel('wick2') + OUTCLASS);
  });
});

describe('the pack', () => {
  it('coming up on foes unseen means the party moves first', () => {
    for (let seed = 1; seed <= 20; seed++) expect(current(startBattle(solo(1, 0)(), 'gull2', seeded(seed), true)).side).toBe('hero');
  });
  it('the moth cannot find anybody who stands in the shade', () => {
    const b = startBattle(duo(6, 80)(), 'wickmoth', seeded(3));
    for (const h of b.heroes) h.lit = 'shade';
    for (const h of b.heroes) h.at = 99;
    const hp = b.heroes.map((h) => h.hp);
    act(b);
    expect(b.heroes.map((h) => h.hp)).toEqual(hp);
  });
  it('gear moves between hero and bag without healing anyone', () => {
    const st = newGame();
    const h = st.party[0];
    h.hp = 10;
    addItem(st, 'gaff');
    equip(st, h, 'weapon', 'gaff');
    expect([h.gear.weapon, st.inv.gaff, st.inv.boathook, h.hp]).toEqual(['gaff', undefined, 1, 10]);
    equip(st, h, 'weapon', '');
    expect([h.gear.weapon, st.inv.gaff]).toEqual([undefined, 1]);
    equip(st, h, 'weapon', 'keeperspole');
    expect(h.gear.weapon).toBeUndefined();
  });
  it('Quick Heal stops when all are well or the MP is gone', () => {
    const st = newGame();
    st.party.push(newHero('teo', 5));
    st.party[0].hp = 1;
    const n = quickHeal(st, (h) => Math.round(heroStats(h).mag * SKILLS.heal.power), SKILLS.heal.mp);
    expect(n).toBeGreaterThan(0);
    expect(st.party[0].hp).toBeGreaterThan(heroStats(st.party[0]).hp * 0.85);
    st.party[0].hp = 1;
    st.party[1].mp = 0;
    expect(quickHeal(st, () => 10, SKILLS.heal.mp)).toBe(0);
  });
});
