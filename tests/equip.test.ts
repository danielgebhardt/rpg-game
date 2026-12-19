import { describe, expect, it } from 'vitest';
import { addItem, equip, gearDelta, heroStats, newGame, statsWith } from '../src/game/state';

describe('gear comparison', () => {
  it('compares against what is equipped now, without changing anything', () => {
    const st = newGame();
    const h = st.party[0];
    addItem(st, 'tunic', 1);
    addItem(st, 'leather', 1);
    equip(st, h, 'armor', 'leather');
    const before = heroStats(h);
    const withTunic = statsWith(h, 'armor', 'tunic');
    expect(withTunic.def).toBe(before.def - 3); // Tunic 3 vs Leather Vest 6
    expect(gearDelta(h, 'armor', 'tunic')).toBe(`DEF ${before.def}>${before.def - 3}`);
    expect(gearDelta(h, 'armor', 'leather')).toBe('');
    expect(h.equip.armor).toBe('leather');
    expect(heroStats(h)).toEqual(before);
  });
});
