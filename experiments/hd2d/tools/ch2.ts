/** Chapter 2: Port Wyn, Gullcliff Grotto and Windspire Tower, walked by taps from the pass to Sister Odile's thanks. */
import { chapter } from './lib';
await chapter('ch2', async (t) => {
  await t('Port Wyn, and its people', `
    await D.begin('world', 36, 16, 'kael:9,lyra:9', ['met_elder', 'beat_mossback', 'shard1', 'pass_open', 'tut_tide'], { inv: { shard1: 1, tonic: 5 }, gold: 900 });
    await D.go(39, 16); await D.go(6, 4); await D.use(2, 3); await D.use(8, 6); await D.go(5, 8);
    await D.go(16, 4); await D.use(2, 3); await D.go(4, 7); await D.use(17, 9); await D.use(27, 11); await D.use(9, 17); await D.use(1, 10)`, `__hd.game().map === 'wyn'`);
  await t('Tobin joins in the chapel', `await D.go(5, 16)`, `D.has('met_odile') && __hd.game().party.length === 3`);
  await t('Bram mends the bridge', `await D.go(5, 8); await D.go(15, 16); await D.use(4, 3); await D.go(4, 7)`, `D.has('bridge_fixed') && __hd.game().map === 'wyn'`);
  await t('Fisher Nell asks for help', `await D.use(26, 8)`, `D.has('grotto_quest')`);
  await t('Gullcliff Grotto', `await D.go(0, 11); if (__hd.game().map === 'wyn') await D.push('left'); await D.warp('world', 25, 19); await D.go(25, 17); await D.go(22, 4)`, `__hd.game().map === 'grotto2'`);
  await t('Tidemaw, and Corin found', `await D.go(11, 10); await D.use(8, 2)`, `D.has('beat_tidemaw', 'corin_home')`);
  await t('Nell pays', `await D.warp('wyn', 20, 11); await D.use(26, 8); await D.use(24, 9)`, `D.has('grotto_reward')`);
  await t('over the bridge to Windspire', `await D.warp('world', 38, 13); await D.go(38, 9); await D.go(38, 2)`, `__hd.game().map === 'tower1'`);
  await t('up the tower to Vex', `await D.go(10, 3); await D.go(10, 8)`, `D.has('vex_joined') && __hd.game().party.length === 4`);
  await t('the rubble is cleared', `await D.go(9, 2)`, `__hd.game().map === 'tower3'`);
  await t('Stormwing', `await D.go(9, 6)`, `D.has('beat_stormwing')`);
  await t('the Tide Shard', `await D.use(9, 2)`, `D.has('shard2') && __hd.world.dio.cells[2][9].obj === 'pedestal'`);
  await t('back down and out', `await D.go(9, 9); await D.go(10, 13); await D.go(10, 15)`, `__hd.game().map === 'world'`);
  await t('Odile ends the chapter', `await D.warp('wyn_chapel', 5, 7); await D.use(5, 3)`, `D.has('chapter2_done')`);
});
