import { describe, expect, it } from 'vitest';
import { heroStats, newGame, newHero, type GameState } from '../src/game/state';
import { quickHeal, quickHealMessage, quickHealUnlocked } from '../src/game/quickheal';

function party(level: number, ids = ['kael', 'tobin', 'lyra', 'vex']): GameState {
  const st = newGame();
  st.party = ids.map((id) => newHero(id, level));
  return st;
}
const max = (st: GameState, i: number) => heroStats(st.party[i]).hp;

describe('Quick Heal', () => {
  it('is only offered once Tobin has joined', () => {
    const st = newGame();
    expect(quickHealUnlocked(st)).toBe(false);
    st.party.push(newHero('lyra', 3));
    expect(quickHealUnlocked(st)).toBe(false);
    st.party.push(newHero('tobin', 3));
    expect(quickHealUnlocked(st)).toBe(true);
  });

  it('heals everyone to full by spending MP, never more MP than it has', () => {
    const st = party(12);
    st.party.forEach((h) => (h.hp = Math.ceil(heroStats(h).hp / 2)));
    const mpBefore = st.party.reduce((n, h) => n + h.mp, 0);
    const r = quickHeal(st);
    expect(r.full).toBe(true);
    st.party.forEach((_, i) => expect(st.party[i].hp).toBe(max(st, i)));
    const mpAfter = st.party.reduce((n, h) => n + h.mp, 0);
    expect(mpBefore - mpAfter).toBe(r.mp);
    expect(r.mp).toBeGreaterThan(0);
    st.party.forEach((h) => expect(h.mp).toBeGreaterThanOrEqual(0));
    expect(quickHealMessage(r)).toBe(`Healed ${r.hp} HP for ${r.mp} MP.`);
  });

  it('uses Mend when the whole party is hurt (cheaper than four Heals)', () => {
    const st = party(12);
    st.party.forEach((h) => (h.hp = heroStats(h).hp - 40));
    const r = quickHeal(st);
    expect(r.full).toBe(true);
    expect(r.casts.map((c) => c.skill.id)).toEqual(['mend']);
    expect(r.mp).toBe(8);
  });

  it('uses one cheap Heal for a single scratch', () => {
    const st = party(12);
    st.party[0].hp -= 10;
    const r = quickHeal(st);
    expect(r.casts.map((c) => c.skill.id)).toEqual(['heal']);
    expect(r.casts[0].targets).toEqual([st.party[0]]);
  });

  it('does nothing and spends nothing when everyone is full', () => {
    const st = party(8);
    const before = JSON.stringify(st);
    const r = quickHeal(st);
    expect(r.casts).toEqual([]);
    expect(JSON.stringify(st)).toBe(before);
    expect(quickHealMessage(r)).toBe('Everyone is at full HP.');
  });

  it('stops when the MP runs out and says so', () => {
    const st = party(5, ['kael', 'tobin']);
    st.party[0].hp = 1;
    st.party[1].mp = 3; // one Heal
    const r = quickHeal(st);
    expect(r.casts.length).toBe(1);
    expect(r.full).toBe(false);
    expect(st.party[1].mp).toBe(0);
    expect(quickHealMessage(r)).toMatch(/^Out of MP! Healed \d+ HP for 3 MP\.$/);
  });

  it('leaves fallen heroes alone and a fallen cleric cannot cast', () => {
    const st = party(12);
    st.party[0].hp = 0;
    st.party[2].hp = 5;
    const r = quickHeal(st);
    expect(st.party[0].hp).toBe(0);
    expect(st.party[2].hp).toBe(max(st, 2));
    expect(r.fallen).toBe(1);
    expect(quickHealMessage(r)).toContain('\nFallen allies need Raise.');

    const st2 = party(12);
    st2.party[1].hp = 0; // Tobin down
    st2.party[0].hp = 5;
    const r2 = quickHeal(st2);
    expect(r2.casts).toEqual([]);
    expect(st2.party[0].hp).toBe(5);
    expect(quickHealMessage(r2)).toBe('Not enough MP to heal.\nFallen allies need Raise.');
  });

  it('purifies poisoned heroes with Purify, then heals', () => {
    const st = party(12);
    st.party[0].poison = true;
    st.party[2].poison = true;
    st.party[2].hp -= 30;
    const r = quickHeal(st);
    expect(st.party.some((h) => h.poison)).toBe(false);
    expect(r.cured).toBe(2);
    expect(r.poisoned).toBe(0);
    expect(r.casts.map((c) => c.skill.id).slice(0, 2)).toEqual(['purify', 'purify']);
    expect(st.party[2].hp).toBe(max(st, 2));
    expect(quickHealMessage(r)).toBe(`Healed ${r.hp} HP and cured poison for ${r.mp} MP.`);
  });

  it('cures poison even when nobody is hurt', () => {
    const st = party(8);
    st.party[3].poison = true;
    const r = quickHeal(st);
    expect(st.party[3].poison).toBe(false);
    expect(r.mp).toBe(2);
    expect(quickHealMessage(r)).toBe('Cured poison for 2 MP.');
  });

  it('says so when there is no MP left to cure poison', () => {
    const st = party(8);
    st.party[0].poison = true;
    st.party[1].mp = 1;
    const r = quickHeal(st);
    expect(st.party[0].poison).toBe(true);
    expect(r.poisoned).toBe(1);
    expect(quickHealMessage(r)).toBe('Not enough MP to cure poison.');
  });

  it('leaves fallen heroes poisoned (they need Raise first)', () => {
    const st = party(8);
    st.party[0].hp = 0;
    st.party[0].poison = true;
    const r = quickHeal(st);
    expect(r.casts).toEqual([]);
    expect(st.party[0].poison).toBe(true);
  });
});
