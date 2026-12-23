/** Chapter 5, second half: the Drowned Lighthouse, the Siegeworks, Sable, and Ysolde's plan. */
import { chapter } from './lib';
await chapter('ch5b', async (t) => {
  await t('sailing by night to the Drowned Lighthouse', `
    await D.begin('world', 39, 20, 'kael:28,lyra:28,tobin:28,vex:28', ['met_elder', 'beat_mossback', 'shard1', 'pass_open', 'met_odile', 'bridge_fixed', 'vex_joined', 'beat_stormwing', 'shard2', 'chapter2_done', 'tut_tide', 'tut_attune', 'ship_ready', 'cinder_met', 'met_marra', 'sluice_a', 'sluice_b', 'beat_pyreclaw', 'keeperseal', 'chapter3_done', 'tut_bounty', 'tut_campfire', 'mine_key', 'mine_entered', 'beat_rockworm', 'beat_grimmald', 'dusk_found', 'met_greyfen', 'met_reeve', 'dusk_taken', 'chapter4_done', 'duskroad_open', 'ch4_woke', 'ch5_start', 'long_night', 'siege_seen', 'siege_a', 'siege_b', 'night_maren', 'shards_taken', 'stolen:shard1', 'stolen:shard2', 'thornveil_seen', 'lantern_met', 'ysolde_met', 'lighthouse_quest'],
      { inv: { keeperlamp: 1, hitonic: 9 }, gold: 9000, ship: { x: 39, y: 22 }, hero: { kael: { equip: { weapon: 'duskbane', armor: 'nightplate', accessory: 'heartstone' } }, lyra: { equip: { weapon: 'lanternstaff', armor: 'lampweave' } }, tobin: { equip: { weapon: 'morningstar', armor: 'lampweave' } }, vex: { equip: { weapon: 'moonfang', armor: 'shadeleather' } } } });
    await D.go(39, 21); await D.go(39, 22); if (!__hd.game().sailing) throw new Error('not aboard at ' + JSON.stringify(__hd.world.at)); await D.go(44, 22)`, `__hd.game().map === 'lighthouse1' || !__hd.game().sailing`);
  await t('the lamp room', `if (__hd.game().map === 'world') await D.go(44, 22); await D.go(15, 4); await D.go(9, 6); await D.use(10, 2)`, `D.has('beat_drownedkeeper', 'lighthouse_lit')`);
  await t('back to the ship and away', `await D.go(10, 7); await D.go(10, 9); const s = __hd.game().ship; await D.go(s.x, s.y); await D.go(39, 22)`, `__hd.game().sailing && __hd.world.at.x === 39`);
  await t('Keeper Fen', `await D.warp('lanternrest', 22, 9); await D.use(23, 9)`, `D.has('lighthouse_reward')`);
  await t('the Siegeworks and its winch', `await D.warp('thornveil', 17, 3); await D.go(17, 0); await D.use(21, 9); await D.go(12, 2)`, `D.has('siegeworks_seen', 'siege_winch') && __hd.game().map === 'siege2'`);
  await t('the prisoners freed', `await D.use(7, 11)`, `D.has('freed_prisoners')`);
  await t('the Shadow Foundry', `await D.go(13, 12); await D.use(4, 3); await D.use(14, 6); await D.go(22, 3)`, `D.has('brazier_a', 'brazier_b') && __hd.game().map === 'siege5'`);
  await t('the Glass Gallery and its Sentinel', `await D.use(6, 3); await D.use(13, 3); await D.go(20, 6)`, `D.has('gallery_a', 'gallery_b', 'beat_sentinel')`);
  await t('Sable', `await D.go(21, 3); await D.go(10, 6)`, `D.has('beat_sable') && __hd.game().inv.sablecrest === 1`);
  await t('Brindle is free', `await D.warp('world', 11, 17); await D.go(11, 16)`, `__hd.game().map === 'brindle'`);
  await t('Ysolde sends the pairs north and south', `await D.warp('lantern_hall', 5, 6); await D.use(5, 3)`, `D.has('chapter5_done', 'ch6_start') && __hd.game().party.length === 2`);
});
