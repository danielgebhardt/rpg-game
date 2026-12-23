import { expect, it } from 'vitest';
import { ITEMS } from '../../../src/data/items';
import { MAPS } from '../../../src/data/maps';
import { SCRIPTS } from '../../../src/game/scripts';
import { chapterScript, chapterStart, GEAR, LAST } from '../src/jump';

it('every chapter has a start that holds together', () => {
  for (let ch = 1; ch <= LAST; ch++) {
    const st = chapterStart(ch);
    const m = MAPS[st.map];
    expect(m, `chapter ${ch}`).toBeTruthy();
    expect(m.rows[st.y]?.[st.x], `chapter ${ch}`).toBeTruthy();
    const s = chapterScript(ch);
    if (s) expect(SCRIPTS[s], s).toBeTypeOf('function');
    expect(GEAR(ch).filter((g) => !ITEMS[g])).toEqual([]);
  }
});
