/** Chapter 4: Hollow Mine, Greyfen, Gullsnest Cove and the gate of Duskhold (a fight meant to be lost). */
import { chapter } from './lib';
await chapter('ch4', async (t) => {
  await t('into Hollow Mine', `
    await D.begin('world', 44, 33, 'kael:20,lyra:20,tobin:20,vex:20', ['met_elder', 'beat_mossback', 'shard1', 'pass_open', 'met_odile', 'bridge_fixed', 'vex_joined', 'beat_stormwing', 'shard2', 'chapter2_done', 'tut_tide', 'tut_attune', 'ship_ready', 'cinder_met', 'met_marra', 'sluice_a', 'sluice_b', 'beat_pyreclaw', 'keeperseal', 'chapter3_done', 'tut_bounty', 'mine_key'],
      { inv: { shard1: 1, shard2: 1, minekey: 1, hitonic: 5 }, gold: 4000, ship: { x: 29, y: 26 }, hero: { kael: { attuned: { id: 'shard1', sp: 900 } }, vex: { attuned: { id: 'shard2', sp: 500 } } } });
    await D.go(44, 31)`, `D.has('mine_entered') && __hd.game().map === 'mine1'`);
  await t('campfire: a bond talk, rest', `__hd.game().party[0].hp = 1; __hd.game().party[1].hp = 0; D.want = ['&', 'Rest', 'Leave']; await D.use(5, 14)`, `D.has('tut_dawnart') && __hd.game().party.every((h) => h.hp > 20)`);
  await t('a Dawn Art takes both turns', `const st = __hd.game(); __hd.healAll(st); const p = __hd.world.battle('h3', undefined, 90); while (!__hd.battle.on || !__hd.battle.b) await D.step(1);
    const us = () => __hd.battle.b.heroes.map((u) => u.mp); await D.pick('Skill'); globalThis.m0 = us(); await D.pick('Dawnbreaker'); while (__hd.battle.on && us()[0] === m0[0]) { await D.step(1); D.poke(); await new Promise((r) => setTimeout(r, 10)); } globalThis.m1 = us(); await D.settle(); await p; await D.settle()`, `m0[0] - m1[0] === 8 && m0[1] - m1[1] === 8`);
  await t('the three levers', `await D.go(21, 2); await D.use(3, 12); if (!D.has('mine_lever_a')) throw new Error('a'); await D.use(23, 3); await D.use(22, 16)`, `D.has('mine_lever_a', 'mine_lever_b', 'mine_lever_c')`);
  await t('the Rockworm', `await D.go(6, 16)`, `D.has('beat_rockworm')`);
  await t('the Whispering Deep', `await D.go(2, 14); D.want = ['Leave']; await D.use(14, 8); await D.go(23, 19)`, `D.has('mine_whispers') && __hd.game().map === 'mine4'`);
  await t('Ser Grimmald and the Dusk Shard', `await D.go(10, 3)`, `D.has('beat_grimmald', 'dusk_found') && __hd.game().inv.shard3 === 1`);
  await t('Deep Hollow and the Gloamheart', `await D.go(22, 3); await D.go(12, 16); await D.use(9, 3)`, `D.has('beat_gloamheart') && __hd.game().inv.gloamcrown === 1`);
  await t('out by the north shaft', `await D.warp('mine4', 10, 5); await D.go(10, 0)`, `__hd.game().map === 'world'`);
  await t('Greyfen', `await D.warp('world', 57, 29); await D.go(57, 27); await D.go(17, 4); await D.use(5, 3); await D.go(5, 8)`, `D.has('met_greyfen', 'met_reeve')`);
  await t('Widow Maud and the Gull', `await D.go(21, 10); await D.use(5, 3); await D.go(4, 7); await D.use(20, 7)`, `D.has('maud_told', 'cove_quest') && __hd.game().inv.aldriclocket === 1`);
  await t('a Greyfen bounty', `D.cap = 1500; D.want = ['Bog King', 'Leave']; await D.use(15, 8); await D.warp('world', 55, 30); await D.use(55, 34); await D.warp('greyfen', 15, 7); D.want = ['Bog King', 'Leave']; await D.use(15, 8)`, `D.has('bounty_paid:bogking')`);
  await t('Teleport to Brindle from the field menu', `const c = __hd.game().party[1]; c.mp = 60; void __hd.world.openMenu(); await D.pick('Skills', 'Lyra', 'Teleport', 'Brindle'); await D.settle()`, `__hd.game().map === 'brindle' && __hd.game().party[1].mp < 60`);
});
