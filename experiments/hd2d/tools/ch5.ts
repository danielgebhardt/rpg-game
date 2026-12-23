/** Chapter 5, first half: the Long Night falls, Brindle under siege, the shards taken, Lanternrest, Moonwell Hollow. */
import { chapter } from './lib';
await chapter('ch5', async (t) => {
  await t('the night falls on leaving the Greyfen inn', `
    await D.begin('greyfen_inn', 5, 5, 'kael:28,lyra:28,tobin:28,vex:28', ['met_elder', 'beat_mossback', 'shard1', 'pass_open', 'met_odile', 'bridge_fixed', 'vex_joined', 'beat_stormwing', 'shard2', 'chapter2_done', 'tut_tide', 'tut_attune', 'ship_ready', 'cinder_met', 'met_marra', 'sluice_a', 'sluice_b', 'beat_pyreclaw', 'keeperseal', 'chapter3_done', 'tut_bounty', 'tut_campfire', 'mine_key', 'mine_entered', 'beat_rockworm', 'beat_grimmald', 'dusk_found', 'met_greyfen', 'met_reeve', 'dusk_taken', 'chapter4_done', 'duskroad_open', 'ch4_woke'],
      { inv: { shard1: 1, shard2: 1, keeperlamp: 1, hitonic: 9 }, gold: 9000, ship: { x: 42, y: 22 }, hero: { kael: { attuned: { id: 'shard1', sp: 900 }, equip: { weapon: 'duskbane', armor: 'nightplate', accessory: 'heartstone' } }, lyra: { equip: { weapon: 'lanternstaff', armor: 'lampweave' } }, tobin: { equip: { weapon: 'morningstar', armor: 'lampweave' } }, vex: { attuned: { id: 'shard2', sp: 500 }, equip: { weapon: 'moonfang', armor: 'shadeleather' } } } });
    await D.go(5, 7)`, `D.has('ch5_start', 'long_night')`);
  await t('a random fight on the dark road opens at Dusk', `await D.warp('world', 12, 14); await D.use(12, 12); await D.settle(); __noEnc = false; __hd.world.enc = 1; const f = __hd.world.battle; let tide; __hd.world.battle = function (a, b, c, d) { tide = c; return f.call(this, a, b, c, d); };
    for (let i = 0; i < 40 && tide === undefined; i++) await D.push(i % 2 ? 'left' : 'right'); __noEnc = true; delete __hd.world.battle; globalThis.tide = tide`, `tide === -60 && D.idle()`);
  await t('Brindle is held', `await D.warp('world', 11, 18); await D.go(11, 16)`, `__hd.game().map === 'brindle_siege' && D.has('siege_seen')`);
  await t('cutting across the square', `await D.go(15, 16); await D.use(20, 5); await D.use(7, 5)`, `D.has('siege_a', 'siege_b', 'siege_c')`);
  await t('Elder Maren', `await D.go(20, 4); await D.use(4, 3); await D.use(7, 3); await D.go(5, 8)`, `D.has('night_maren') && __hd.game().map === 'brindle_siege'`);
  await t('Morvane takes the shards', `await D.go(13, 9)`, `D.has('shards_taken') && __hd.game().map === 'thornveil' && !__hd.game().inv.shard1 && !__hd.game().party[0].attuned`);
  await t('Lanternrest by the forest road', `await D.go(33, 10)`, `D.has('lantern_met') && __hd.game().map === 'lanternrest'`);
  await t('Ysolde, Maren, and a lost boy', `await D.go(15, 4); await D.use(5, 3); await D.use(9, 6); await D.go(5, 8); await D.go(21, 4); await D.use(5, 3); await D.go(4, 7); await D.use(23, 9)`, `D.has('ysolde_met', 'wick_quest', 'lighthouse_quest')`);
  await t('Lanternrest shops, inn and board', `await D.go(4, 4); await D.use(2, 3); await D.go(5, 8); await D.go(4, 13); await D.use(2, 3); await D.go(4, 7); await D.go(21, 13); await D.use(2, 3); await D.go(4, 7); D.want = ['Thornmaw', 'Leave']; await D.use(21, 8)`, `D.has('bounty:thornmaw')`);
  await t('Wick found by the wayside lamp, and Thornmaw', `await D.go(0, 9); await D.use(19, 14); D.cap = 2500; await D.use(4, 15)`, `D.has('wick_found', 'bounty_slain:thornmaw')`);
  await t('Wick is home', `await D.warp('lantern_house', 4, 6); await D.use(5, 3)`, `D.has('wick_reward')`);
  await t('Thornveil has its own place on the world map', `await D.warp('thornveil', 18, 16); await D.go(18, 18); if (__hd.game().map !== 'world') throw new Error('not out'); await D.go(15, 13); await D.warp('lanternrest', 12, 15); await D.go(12, 17); await D.push('down')`, `__hd.game().map === 'world'`);
  await t('Moonwell Hollow', `await D.warp('world', 4, 12); await D.go(3, 11); await D.go(11, 2); await D.go(9, 7); await D.use(9, 2)`, `D.has('beat_hollowqueen', 'moonwell_pearl')`);
});
