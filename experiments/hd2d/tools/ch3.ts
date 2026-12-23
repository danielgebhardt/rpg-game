/** Chapter 3: Bram's ship, Cinder Hamlet, Emberdeep, a bounty and the Glass Barrow. */
import { chapter } from './lib';
await chapter('ch3', async (t) => {
  await t('Bram lends the ship', `
    await D.begin('harbour_house', 4, 6, 'kael:14,lyra:14,tobin:14,vex:14', ['met_elder', 'beat_mossback', 'shard1', 'pass_open', 'met_odile', 'bridge_fixed', 'vex_joined', 'beat_stormwing', 'shard2', 'chapter2_done', 'tut_tide', 'tut_attune'],
      { inv: { shard1: 1, shard2: 1, hitonic: 5 }, gold: 2000, hero: { kael: { attuned: { id: 'shard1', sp: 600 } }, vex: { attuned: { id: 'shard2', sp: 200 } } } });
    await D.use(4, 3)`, `D.has('ship_ready') && __hd.game().ship.x === 37`);
  await t('aboard and south across the sea', `await D.warp('world', 36, 21); await D.go(36, 22); await D.go(37, 22); if (!__hd.game().sailing) throw new Error('not aboard'); await D.go(29, 26); await D.go(29, 27)`, `!__hd.game().sailing && __hd.world.at.y === 27 && __hd.game().ship.y === 26`);
  await t('the crater is too hot yet', `await D.warp('world', 34, 34); await D.go(34, 35); await D.push('down')`, `__hd.world.at.y === 35 && !D.has('met_marra')`);
  await t('Cinder Hamlet', `await D.warp('world', 28, 28); await D.go(28, 30)`, `D.has('cinder_met')`);
  await t('Marra', `await D.go(19, 4); await D.use(5, 3); await D.go(5, 8)`, `D.has('met_marra') && __hd.game().map === 'cinder'`);
  await t('its shops, inn and people', `await D.go(5, 4); await D.use(2, 3); await D.use(8, 6); await D.go(5, 8); await D.go(18, 11); await D.use(2, 3); await D.go(4, 7); await D.use(4, 15); await D.use(15, 16)`, `D.has('gull_met', 'hal_told')`);
  await t('a bounty taken, the pilgrim, a campfire save', `D.want = ['Old Smolder', 'Leave']; await D.use(16, 8); await D.use(18, 8); D.want = ['Save', 'Leave']; await D.use(21, 15)`, `D.has('bounty:smolder', 'barrow_quest')`);
  await t('Old Smolder', `await D.warp('world', 34, 35); await D.go(34, 37); await D.use(4, 4)`, `D.has('bounty_slain:smolder')`);
  await t('the first sluice', `await D.go(21, 3); await D.use(7, 5); await D.go(12, 8)`, `D.has('sluice_a') && __hd.world.at.x === 12`);
  await t('the second sluice', `await D.use(14, 13); await D.go(20, 4)`, `D.has('sluice_b') && __hd.world.at.x === 20`);
  await t('Pyreclaw', `await D.go(23, 13); await D.go(11, 9)`, `D.has('beat_pyreclaw')`);
  await t('the empty cradle', `await D.use(11, 2)`, `D.has('keeperseal')`);
  await t('the bounty paid', `await D.warp('cinder', 16, 7); D.want = ['Old Smolder', 'Leave']; await D.use(16, 8)`, `D.has('bounty_paid:smolder') && __hd.game().inv.emberheart === 1`);
  await t('Marra gives the mine key', `await D.go(19, 4); await D.use(5, 3)`, `D.has('chapter3_done', 'mine_key') && __hd.game().inv.minekey === 1`);
  await t('the Glass Barrow', `await D.warp('world', 19, 35); await D.go(19, 33); await D.go(12, 2); await D.go(11, 4); await D.go(9, 5)`, `D.has('beat_warden')`);
  await t('the lamp, and the pilgrim again', `await D.use(9, 3); await D.warp('cinder', 17, 7); await D.use(18, 8)`, `D.has('barrow_reward')`);
});
