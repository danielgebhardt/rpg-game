import { describe, expect, it } from 'vitest';
import { fill, HP_HALF, HP_LOW, HP_OK, hpColor, HUD_X, hudKey, hudLayout, MENU_CLEAR } from '../src/ui/hudlayout';
import { textWidth } from '../src/engine/textures';
import { heroStats, newGame, newHero } from '../src/game/state';

/** names are drawn at column x + 1 and must end before the next column starts */
const NAMES = ['Kael', 'Lyra', 'Tobin', 'Vex'];

describe('party strip layout', () => {
  for (const W of [216, 234, 260, 320, 400]) {
    for (const n of [1, 2, 3, 4]) {
      for (const gold of [0, 480, 12480, 9999999]) {
        it(`fits ${n} heroes and ${gold} G on a ${W} px screen`, () => {
          const gw = Math.max(textWidth(`${gold} G`), textWidth('Gold'));
          const L = hudLayout(W, n, gw);
          // the window stays clear of the menu button
          expect(L.x).toBe(HUD_X);
          expect(L.x + L.w).toBeLessThanOrEqual(W - MENU_CLEAR);
          // columns are in order, inside the window, and before the gold divider
          expect(L.cols).toHaveLength(n);
          L.cols.forEach((x, i) => {
            expect(x).toBeGreaterThanOrEqual(L.x + 4);
            if (i) expect(x - L.cols[i - 1]).toBe(L.colW);
          });
          const lastEnd = L.cols[n - 1] + 2 + L.barW;
          expect(lastEnd).toBeLessThan(L.divider);
          // every name fits in its column, and the gold fits between the divider and the right edge
          for (const name of NAMES.slice(0, n)) expect(textWidth(name) + 1).toBeLessThanOrEqual(L.colW);
          expect(L.goldRight - gw).toBeGreaterThan(L.divider);
          expect(L.goldRight).toBeLessThan(L.x + L.w - 3);
        });
      }
    }
  }

  it('does not stretch a small party across the screen', () => {
    const one = hudLayout(400, 1, 30);
    expect(one.colW).toBe(52);
    expect(one.w).toBeLessThan(120);
  });
});

describe('party strip bars', () => {
  it('colours HP green, then gold at half, red at a quarter', () => {
    expect(hpColor(100, 100)).toBe(HP_OK);
    expect(hpColor(51, 100)).toBe(HP_OK);
    expect(hpColor(50, 100)).toBe(HP_HALF);
    expect(hpColor(26, 100)).toBe(HP_HALF);
    expect(hpColor(25, 100)).toBe(HP_LOW);
    expect(hpColor(0, 100)).toBe(HP_LOW);
  });

  it('never looks empty while some is left, or full when it is not', () => {
    expect(fill(0, 100, 30)).toBe(0);
    expect(fill(1, 500, 30)).toBe(1);
    expect(fill(499, 500, 30)).toBe(29);
    expect(fill(500, 500, 30)).toBe(30);
    expect(fill(50, 100, 30)).toBe(15);
    expect(fill(5, 0, 30)).toBe(0);
  });
});

describe('party strip redraw key', () => {
  it('changes when HP, MP, max HP, poison, gold or the party change, and only then', () => {
    const st = newGame();
    const k0 = hudKey(st);
    expect(hudKey(st)).toBe(k0);
    const h = st.party[0];
    h.hp -= 3;
    const k1 = hudKey(st);
    expect(k1).not.toBe(k0);
    h.mp = Math.max(0, h.mp - 1);
    h.poison = true;
    const k2 = hudKey(st);
    expect(k2).not.toBe(k1);
    st.gold += 10;
    const k3 = hudKey(st);
    expect(k3).not.toBe(k2);
    h.level += 1; // max HP grows
    expect(heroStats(h).hp).toBeGreaterThan(0);
    const k4 = hudKey(st);
    expect(k4).not.toBe(k3);
    st.party.push(newHero('lyra', 3));
    expect(hudKey(st)).not.toBe(k4);
  });
});
