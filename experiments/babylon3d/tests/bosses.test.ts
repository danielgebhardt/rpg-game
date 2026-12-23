/** The parties chapter select hands out, against each chapter's bosses: a little stronger than at the start, as they'd be by then. */
import { expect, it } from 'vitest';
import '@game/game/scripts';
import { NIGHT_TIDE } from '@game/game/night';
import { startBattle } from '@game/game/battle';
import { gainXp, healAll, newHero } from '@game/game/state';
import { rng } from '@game/engine/pixel';
import { kit } from '../../../tests/sim';
import { round7 } from '../../../tests/sim7';
import { chapterStart } from '../src/jump';

// chapter, boss, levels gained on the way, who fights, gear bought or found by then
const FIGHTS: [number, string, number, string[]?, string[]?][] = [
  [2, 'boss_stormwing', 5, , ['steelsword', 'moonstaff', 'chain', 'scale']],
  [3, 'boss_pyreclaw', 3, , ['runeblade', 'plate', 'sagerobe']],
  [4, 'boss_rockworm', 2], [4, 'boss_grimmald', 3],
  [5, 'boss_sentinel', 1], [5, 'boss_sable', 2],
  [6, 'boss_rimehorn', 1, ['kael', 'tobin']], [6, 'boss_murkmother', 1, ['lyra', 'vex']],
  [7, 'boss_slagfather', 0], [7, 'boss_twins', 2], [7, 'boss_glasswyrm', 3],
  [8, 'boss_wray', 1], [8, 'boss_duet', 1], [8, 'boss_codex', 2], [8, 'boss_shadow', 4, , ['wardenplate', 'duskweave', 'valeblade', 'tallowstaff', 'bellmace']],
  [9, 'boss_chainwarden', 1], [9, 'boss_lampeater', 1], [9, 'boss_silver', 1], [9, 'boss_stoppedhour', 2], [9, 'boss_keepermorvane', 2],
];
it.each(FIGHTS)('chapter %i: %s', (ch, troop, up, ids, gear) => {
  let wins = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const st = chapterStart(ch);
    if (ch === 2) st.party.push(newHero('tobin', st.party[0].level), newHero('vex', st.party[0].level));
    if (ids) st.party = st.party.filter((h) => ids.includes(h.id));
    for (const h of st.party) for (const to = h.level + up; h.level < to; ) gainXp(h, 50);
    if (gear) kit(st, gear);
    healAll(st);
    const b = startBattle(st, troop, rng(seed), { tide: ch > 4 ? NIGHT_TIDE : ch === 3 ? -30 : 0 });
    for (let n = 0; !b.over && n < 60; n++) round7(b, st, { level: 0 });
    if (b.over === 'win') wins++;
  }
  expect(wins).toBeGreaterThanOrEqual(18);
});
