/** Chapter 7, the main road: the island rises, Slagdeep, the shards recast, Mount Kiln and the Dawnforge. */
import { CH7_GEAR, FLAGS7 } from './states';
import { play } from './late';
await play('ch7', async ({ D, ok, has, shot }) => {
  await D(`await D.begin({ map: 'lantern_hall', x: 5, y: 5, level: 32, flags: ${JSON.stringify(FLAGS7)}, gear: ${JSON.stringify(CH7_GEAR)},
    st: { shardSp: { shard1: 700, shard2: 520, shard3: 410 }, ship: { x: 27, y: 14 } } });
    const s = __hd.game(); s.inv.shard4 = 1; s.inv.shard5 = 1; s.party[0].attuned = { id: 'shard4', sp: 260 }; s.party[1].attuned = { id: 'shard5', sp: 260 }`);
  await D('await D.warp("world", 60, 14)');
  const sea = await D<string>('return D.tile(58, 11)');
  await D('await D.warp("lantern_hall", 5, 5); await D.use(5, 3)');
  await has('ch7_start', 'isle_shown');
  await D('await D.warp("world", 60, 14)');
  ok((await D<string>('return D.tile(58, 11)')) !== sea, `the island is there: ${sea} > ${await D('return D.tile(58, 11)')}`);
  await shot('isle');
  // the way into the village, by foot from the beach
  await D('await D.go(58, 10)');
  ok(await D('return __hd.game().map === "cullet"'), `Cullet: ${await D('return __hd.game().map')}`);
  await has('cullet_met');
  await D('await D.go(15, 4); await D.use(5, 3)');
  await has('met_ansa');
  await shot('kilncold');
  await D('await D.warp("slag1", 5, 11); await D.use(22, 8); await D.go(4, 3)');
  await D('await D.use(13, 3); await D.use(22, 3); await D.go(4, 12)');
  await has('slag_a', 'slag_b', 'slag_c');
  await shot('slag');
  await D('await D.go(10, 6)');
  await has('beat_slagfather');
  await D('await D.use(10, 2)');
  await has('flame_taken');
  await D('await D.warp("cu_forge", 5, 5); await D.use(5, 3)');
  await has('reforged');
  ok(await D('const s = __hd.game(); return ["shard1", "shard2", "shard3"].every((x) => s.inv[x] > 0)'), 'three shards back');
  await D('await D.warp("cullet", 14, 11)');
  await shot('kilnlit');
  await D('await D.warp("forge1", 12, 11)');
  await has('forge_seen');
  await D('await D.use(4, 3); await D.use(21, 3)');
  await has('bellows_open');
  await D('await D.go(13, 3); await D.go(14, 4)');
  await has('beat_twins');
  await D('await D.go(22, 3)');
  // a mirror turned the wrong way wakes something
  await D('D.picks = ["Turn it up"]; await D.use(4, 3)');
  ok(await D('return !D.has("mirror_a") && D.fought.includes("mirror_wake")'), 'the wrong way wakes a mirror');
  await D('D.picks = ["Turn it right"]; await D.use(4, 3); D.picks = ["Turn it left"]; await D.use(23, 3); D.picks = ["Turn it up"]; await D.use(12, 8)');
  await has('mirror_a', 'mirror_b', 'mirror_c', 'lens_open');
  await shot('lens');
  await D('await D.go(12, 2); await D.go(10, 6)');
  await has('beat_glasswyrm');
  await D('await D.use(10, 2)');
  await has('shards_tier2', 'chapter7_done');
  ok(await D('return __hd.game().party.every((h) => h.tier2)'), 'tier 2 for all');
  await shot('dawnforge');
});
