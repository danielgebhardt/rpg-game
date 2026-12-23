/** Chapter 4, the sides: Greyfen's shops, inn and board, Ironjaw and Nightmare, every bond talk, the mine, the Deep and the cove swept. */
import { side } from './sidelib';
await side('side4', async ({ t, saveLoad }) => {
  const DONE = `['mine_key', 'mine_entered', 'mine_whispers', 'mine_lever_a', 'mine_lever_b', 'mine_lever_c', 'beat_rockworm', 'beat_grimmald', 'dusk_found', 'met_greyfen', 'met_reeve', 'tut_dawnart', 'tut_campfire']`;
  await t('Greyfen, everybody in it', `await D.chapter(4, 'greyfen', 12, 16, ${DONE}, { gold: 20000, level: 20 }); await D.sweeps('greyfen', 'greyfen_inn', 'greyfen_hall', 'greyfen_shop', 'greyfen_house')`);
  await t('both counters of the one shop, and a night at the Last Lantern', `await D.warp('greyfen_shop', 1, 5); await D.trade(1, 3, [['Hi-Tonic']]); await D.warp('greyfen_shop', 3, 5); await D.trade(3, 3, [['Mithril Sword', 'Kael'], ['Moonstone', 'Lyra']]); await D.warp('greyfen_inn', 2, 5); globalThis.cost = await D.sleep(2, 3)`,
    `cost === 40 && __hd.game().party[0].equip.weapon === 'mithrilsword' && __hd.game().party[1].equip.accessory === 'moonstone'`);
  await t('Ironjaw and Nightmare from the board', `await D.warp('greyfen', 15, 9); D.picks = ['Ironjaw', 'Yes', 'Leave']; await D.use(15, 8); D.picks = ['Nightmare', 'Yes', 'Leave']; await D.use(15, 8)`, `D.has('bounty:ironjaw', 'bounty:nightmare')`);
  await saveLoad();
  await t('Nightmare on the moor', `await D.warp('world', 57, 28); await D.use(67, 33)`, `D.has('bounty_slain:nightmare')`);
  await t('Ironjaw in the Whispering Deep', `await D.warp('mine3', 14, 9); await D.use(5, 20)`, `D.has('bounty_slain:ironjaw')`);
  await t('six talks at one fire teach six Dawn Arts, then a rest', `D.picks = ['Sun Ring', 'Warm Hands', 'Back to Back', 'Nine Hundred', 'Smoke and', 'The Shield', 'Rest', 'Leave']; for (const h of __hd.game().party) h.hp = 1; await D.use(14, 8)`,
    `D.flags().filter((f) => f.startsWith('bond:')).length === 6 && __hd.game().party.every((h) => h.hp > 50)`);
  await t('the arts stand in the skill list', `void __hd.world.openMenu(); await D.hero('Tobin', 'Skills'); await D.row('Radiance'); await D.row('Second Chance'); await D.row('Aegis'); await D.step(2); __hd.ui.key('cancel'); await D.step(2); __hd.ui.key('cancel'); await D.settle()`);
  await t('both paid at Greyfen', `await D.warp('greyfen', 15, 9); const g = __hd.game().gold; D.picks = ['Ironjaw', 'Leave']; await D.use(15, 8); D.picks = ['Nightmare', 'Leave']; await D.use(15, 8); globalThis.pay = __hd.game().gold - g`, `pay === 4000 && __hd.game().inv.ironheart === 1 && __hd.game().inv.nightcloak === 1`);
  await t('Hollow Mine and Deep Hollow, every chest', `await D.sweeps('mine1', 'mine2', 'mine3', 'mine4', 'deep1'); __hd.game().flags.push('beat_gloamheart'); await D.sweeps('deep2')`);
  await t('Gullsnest Cove, every chest', `__hd.game().flags.push('cove_quest', 'cove_entered', 'beat_merrow'); await D.sweeps('cove1', 'cove2', 'cove3')`);
});
