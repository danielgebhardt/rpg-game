/** Chapter 4, second half: Gullsnest Cove, and Morvane at the gate. */
import { chapter } from './lib';
await chapter('ch4b', async (t) => {
  await t('Gullsnest Cove', `
    await D.begin('world', 70, 22, 'kael:24,lyra:24,tobin:24,vex:24', ['met_elder', 'beat_mossback', 'shard1', 'pass_open', 'met_odile', 'bridge_fixed', 'vex_joined', 'beat_stormwing', 'shard2', 'chapter2_done', 'tut_tide', 'tut_attune', 'ship_ready', 'cinder_met', 'met_marra', 'sluice_a', 'sluice_b', 'beat_pyreclaw', 'keeperseal', 'chapter3_done', 'tut_bounty', 'tut_campfire', 'mine_key', 'mine_entered', 'beat_rockworm', 'beat_grimmald', 'dusk_found', 'met_greyfen', 'met_reeve', 'cove_quest'],
      { inv: { shard1: 1, shard2: 1, shard3: 1, hitonic: 5 }, gold: 6000, ship: { x: 29, y: 26 }, hero: { kael: { attuned: { id: 'shard1', sp: 900 } }, vex: { attuned: { id: 'shard3', sp: 100 } } } });
    await D.go(70, 20); await D.go(23, 2); await D.go(3, 16)`, `D.has('cove_entered') && __hd.game().map === 'cove3'`);
  await t('Captain Merrow', `await D.go(10, 8)`, `D.has('beat_merrow', 'vex_debt_paid') && __hd.game().inv.gullkiss === 1`);
  await t('Morvane takes the shard', `await D.warp('world', 40, 29); D.strong = false; for (const h of __hd.game().party) h.hp = 1; await D.go(40, 28)`, `D.has('dusk_taken', 'chapter4_done', 'duskroad_open') && !(__hd.game().inv.shard3 > 0)`);
  await t('waking in Greyfen as the night falls', ``, `__hd.game().map === 'greyfen_inn' && D.has('ch4_woke', 'long_night') && __hd.game().party.every((h) => h.hp > 1)`);
  await t('the road south stands open at night', `await D.go(5, 8); await D.warp('world', 40, 29); await D.go(40, 32)`, `__hd.world.at.y === 32`);
});
