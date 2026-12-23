/** Chapter 7, the side roads: Kael's duel alone, the Fallen Spark, the Quiet House, Blackwater Cove both ways, the Mirror Queen. */
import { CH7_GEAR, FLAGS7 } from './states';
import { play } from './late';
await play('ch7b', async ({ D, ok, has, shot }) => {
  await D(`await D.begin({ map: 'cu_smith', x: 2, y: 5, level: 33, flags: ${JSON.stringify([...FLAGS7, 'ch7_start', 'isle_shown', 'cullet_met', 'met_ansa', 'flame_taken', 'reforged'])}, gear: ${JSON.stringify(CH7_GEAR)} })`);
  await D('await D.use(2, 3)');
  await has('oath_quest');
  await D('await D.warp("cullet", 8, 11); await D.use(8, 9); await D.warp("cu_infirmary", 5, 5); await D.use(3, 3); await D.warp("cu_inn", 5, 6); await D.use(9, 5)');
  await has('spark_quest', 'quiet_quest', 'cove7_quest');
  // Kael alone before the glass
  await D('await D.warp("mirror1", 6, 5); await D.go(5, 3)');
  ok(await D('return __hd.game().map === "mirror_oath"'), 'through the oath gate');
  await D(`const w = __hd.battle; const f = w.fight; w.fight = (r) => { window.alone = __hd.game().party.map((h) => h.id).join(); return f(r); }; await D.use(9, 2)`);
  await has('heart_kael');
  ok(await D('return window.alone === "kael" && __hd.game().party.length === 4 && __hd.world.followers.length === 3'), 'a duel alone, then four again');
  await D('await D.warp("isle_crater", 12, 9); await D.use(12, 7)');
  await has('heart_lyra');
  await shot('crater');
  await D('await D.warp("isle_quiet", 10, 8); await D.go(10, 5); await D.warp("cu_infirmary", 5, 5); await D.use(3, 3)');
  await has('beat_palechoir', 'heart_tobin');
  // the cove: caught once, on the state put aside, then quietly
  await D('window.kept = JSON.stringify(__hd.game()); await D.warp("isle_cove", 12, 12)');
  await shot('cove');
  await D('await D.go(12, 10)');
  await has('cove7_caught', 'cove_clear');
  ok(await D('return !__hd.world.npcs.some((n) => n.spr.visible) && !D.tile(12, 8).includes("lit")'), `lights out: ${await D('return D.tile(12, 8)')}`);
  await D('__hd.setGame(JSON.parse(window.kept)); await __hd.world.enter({ then: "-" }); await D.warp("isle_cove", 12, 12)');
  const n = await D<number>('return D.sneak(12, 2)');
  ok(await D('return __hd.game().map === "isle_hold" && !D.has("cove7_caught")'), `sneaked aboard in ${n} steps`);
  await D('await D.go(9, 5); await D.warp("cu_inn", 5, 6); await D.use(9, 5)');
  await has('beat_nettle', 'heart_vex');
  await D('await D.warp("mirror3", 10, 8); await D.go(10, 6)');
  await has('beat_mirrorqueen');
  // the bounties
  await D('__hd.game().flags.push("bounty:gaffersfolly", "bounty:magpie"); await D.warp("mirror1", 20, 11); await D.use(20, 9); await D.warp("isle_crater", 19, 6); await D.use(19, 4)');
  await has('bounty_slain:gaffersfolly', 'bounty_slain:magpie');
});
