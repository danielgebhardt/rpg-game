/** Chapter 3 of The Long Noon: how hard its fights are at the level a player meets them, and its new rules. */
import { describe, expect, it } from 'vitest';
import type { HeroId } from '../src/noon/data/heroes';
import { act, expected, startBattle } from '../src/noon/rules/battle';
import { SKILLS } from '../src/noon/data/skills';
import { newGame, newHero, type Hero } from '../src/noon/rules/state';
import { many, seeded } from './noonsim';

type Gear = Record<string, Hero['gear']>;
const BEFORE: Gear = { maris: { weapon: 'harpoon', armor: 'sailcoat' }, smudge: { weapon: 'dreamstaff', armor: 'starcoat' }, teo: { weapon: 'tuningrod', armor: 'sailcoat' }, juno: { weapon: 'guardsword', armor: 'guardplate' } };
const CITY: Gear = { maris: { weapon: 'sunblade', armor: 'whitemail' }, smudge: { weapon: 'prismstaff', armor: 'gauzerobe' }, teo: { weapon: 'prismstaff', armor: 'gauzerobe' }, juno: { weapon: 'sunblade', armor: 'whitemail' } };
const CALL = { maris: ['lancer', 'thief'], smudge: ['mage', 'thief'], teo: ['cleric', 'bellringer'], juno: ['warrior', 'lancer'] } as const;
const THREE: HeroId[] = ['maris', 'smudge', 'teo'];
const FOUR: HeroId[] = [...THREE, 'juno'];
const party = (level: number, who = FOUR, gear = CITY) => () => {
  const st = newGame();
  st.party = who.map((id) => newHero(id, level, { [CALL[id][0]]: level * 20, [CALL[id][1]]: level * 10 }, gear[id]));
  st.inv = { tonic: 4, strongtonic: 6, smelling: 2 };
  return st;
};

describe('chapter 3 is fair', () => {
  it.each([
    ...['eft2', 'ooze2', 'eftooze', 'wasp2', 'wasp3'].map((t) => [t, party(10, THREE, BEFORE)]),
    ...['helm2', 'helm3', 'cog3', 'helmlens', 'lens2', 'jar3', 'helmjar', 'coglens'].map((t) => [t, party(12)]),
  ] as [string, ReturnType<typeof party>][])('%s', (troop, make) => {
    const r = many(make, troop, false);
    expect(r.wins).toBeGreaterThanOrEqual(56);
    expect(r.stuck).toBe(0);
    expect(r.turns).toBeLessThan(18);
  });
  it.each([['aurel', party(11, FOUR, BEFORE)], ['drain', party(12)], ['taxman', party(13)], ['engine', party(12)]] as [string, ReturnType<typeof party>][])('%s is won, but not strolled through', (troop, make) => {
    const r = many(make, troop, true);
    expect(r.wins).toBeGreaterThanOrEqual(50);
    expect(r.low).toBeLessThan(0.68);
    expect(r.turns).toBeLessThan(40);
  });
});

describe('new rules of chapter 3', () => {
  it('Captain Aurel hides behind his men, and only while they stand', () => {
    const b = startBattle(party(12)(), 'aurel', seeded(1));
    const [left, him, right] = b.foes;
    const hidden = expected(b, b.heroes[0], him, SKILLS.thrust, false);
    left.hp = 0;
    expect(expected(b, b.heroes[0], him, SKILLS.thrust, false)).toBe(hidden);
    right.hp = 0;
    expect(expected(b, b.heroes[0], him, SKILLS.thrust, false)).toBeCloseTo(hidden * 4);
  });
  it('the One Clock strikes every twelfth turn, and only those in the sun', () => {
    const b = startBattle(party(13)(), 'engine', seeded(2));
    let warned = 0;
    for (let i = 0; i < 24 && !b.over; i++) {
      const before = b.turn;
      for (const h of b.heroes) h.hp = h.mhp;
      const evs = act(b, { kind: 'defend' });
      if (evs.some((e) => e.t === 'msg' && e.text.startsWith('The great hand'))) warned = b.turn;
      const at = evs.findIndex((e) => e.t === 'act' && e.label === 'Noon');
      expect(at >= 0, `turn ${before}`).toBe(b.turn % 12 === 0);
      if (at < 0) continue;
      expect(warned).toBe(b.turn - 3);
      const hit = evs.slice(at).flatMap((e) => (e.t === 'dmg' ? [e.idx] : []));
      expect(hit.sort()).toEqual(b.heroes.filter((h) => h.lit === 'sun' && h.id !== 'smudge').map((h) => h.idx));
    }
  });
  it('the Collector hits harder the longer it is left', () => {
    const b = startBattle(party(13)(), 'taxman', seeded(3));
    const u = b.foes[0];
    const atk = u.atk;
    for (let i = 0; i < 4; i++) {
      u.at = -1;
      for (const h of b.heroes) h.hp = h.mhp;
      act(b);
    }
    expect(u.atk).toBeCloseTo(atk * 1.05 ** 4);
  });
  it('the Drain keeps what it takes', () => {
    const b = startBattle(party(13)(), 'drain', seeded(5));
    const u = b.foes[0];
    u.hp = 900;
    u.moves = ['f_draingulp', 'f_suck'];
    u.at = -1;
    act(b);
    expect(u.hp).toBeGreaterThan(900);
  });
  const wearing = (charm: string, rank: number) => {
    const st = party(13)();
    st.charms[charm] = rank;
    st.party[0].charm = charm;
    st.party[0].mp = 5;
    const b = startBattle(st, 'helm2', seeded(6));
    b.heroes[0].at = -1;
    b.shade.from = 3;
    return b;
  };
  it('the Parasol, the Pin and the Receipt do what they say', () => {
    const p = wearing('parasol', 2);
    act(p, { kind: 'defend' });
    expect([p.cover[1], p.cover[2], p.cover[3]]).toEqual([true, true, undefined]);
    const pin = wearing('brasspin', 3);
    act(pin, { kind: 'defend' });
    expect(pin.heroes[0].mp).toBe(8);
    const r = wearing('receipt', 3);
    const me = r.heroes[0];
    for (const h of r.heroes.slice(1)) h.hp = 0;
    const hp = me.hp;
    me.at = 999;
    for (let i = 0; i < 30 && !me.paid; i++) act(r);
    expect([me.paid, me.hp]).toEqual([true, hp]);
  });
});
