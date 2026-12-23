/** Chapter 5, the sides: Lanternrest's shops and board, Hollowfang and Bellshade, the night pedlar, besieged Brindle, and every chest from Thornveil to the Moonwell. */
import { side } from './sidelib';
await side('side5', async ({ t, saveLoad }) => {
  await t('Brindle under siege, everybody still in it', `await D.chapter(5, 'brindle_siege', 15, 19, ['ch4_woke', 'ch5_start', 'long_night', 'siege_seen']); await D.sweeps('brindle_siege', 'siege_elder')`);
  await t('Lanternrest, everybody in it', `await D.chapter(6, 'lanternrest', 12, 15, ['wick_quest', 'wick_found', 'chapter5_seen'], { gold: 30000 }); await D.sweeps('lanternrest', 'lantern_inn', 'lantern_hall', 'lantern_house', 'lantern_shop', 'lantern_smith')`);
  await t('Hilde and Betony trade, a night at the Wick and Willow', `await D.warp('lantern_smith', 2, 5); await D.trade(2, 3, [['Duskbane', ''], ['Lantern Charm', 'Tobin']], 'Duskbane'); await D.warp('lantern_shop', 2, 5); await D.trade(2, 3, [['Phoenix Plume']]); await D.warp('lantern_inn', 2, 5); globalThis.cost = await D.sleep(2, 3)`, `cost === 40 && __hd.game().party[2].equip.accessory === 'lampcharm' || __hd.game().party[2].equip.accessory`);
  await t('Hollowfang and Bellshade from the board', `await D.warp('lanternrest', 21, 10); D.picks = ['Hollowfang', 'Yes', 'Leave']; await D.use(21, 8); D.picks = ['Bellshade', 'Yes', 'Leave']; await D.use(21, 8)`, `D.has('bounty:hollowfang', 'bounty:bellshade')`);
  await saveLoad();
  await t('Old Hollowfang', `await D.warp('thornveil', 32, 10); await D.use(29, 3)`, `D.has('bounty_slain:hollowfang')`);
  await t('Bellshade, and a rest at the barracks fire', `await D.warp('siege2', 13, 4); await D.use(20, 9); for (const h of __hd.game().party) h.hp = 2; D.picks = ['Rest', 'Leave']; await D.use(17, 10)`, `D.has('bounty_slain:bellshade') && __hd.game().party.every((h) => h.hp > 50)`);
  await t('both paid', `await D.warp('lanternrest', 21, 10); const g = __hd.game().gold; D.picks = ['Hollowfang', 'Leave']; await D.use(21, 8); D.picks = ['Bellshade', 'Leave']; await D.use(21, 8); globalThis.pay = __hd.game().gold - g`, `pay === 3600 && __hd.game().inv.fangtooth === 1 && __hd.game().inv.bellcharm === 1`);
  await t('the pedlar on the dark road', `await D.warp('world', 11, 14); globalThis.r = await D.trade(12, 12, [['Sun Flask']])`, `r.spent > 0`);
  await t('the wood and the Siegeworks, every chest', `await D.sweeps('thornveil', 'siege1', 'siege2', 'siege3', 'siege4', 'siege5')`);
  await t('the Moonwell and the lighthouse, every chest', `__hd.game().flags.push('beat_hollowqueen', 'moonwell_seen', 'beat_drownedkeeper'); __hd.game().inv.keeperlamp = 1; await D.sweeps('moon1', 'moon2', 'lighthouse1', 'lighthouse2')`);
});
