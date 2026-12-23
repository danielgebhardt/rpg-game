/** Chapter 6: the party splits, a campfire switches pairs, both vaults, both bosses, the side quests, and home again. */
import { play } from './late';
await play('ch6', async ({ D, ok, has, shot }) => {
  await D(`await D.begin({ map: 'lantern_hall', x: 5, y: 5, level: 28,
    flags: ['met_elder', 'pass_open', 'vex_joined', 'chapter2_done', 'chapter3_done', 'dusk_taken', 'chapter4_done', 'ch5_start', 'long_night', 'shards_taken', 'beat_sable', 'ysolde_met', 'lantern_met', 'chapter5_done', 'tut_tide', 'tut_attune', 'tut_campfire'],
    gear: { kael: ['frostbrand', 'rimeplate'], lyra: ['tidestaff', 'pearlrobe'], tobin: ['glaciermace', 'snowcloak'], vex: ['coralknife', 'sharkskin'] } })`);
  await D('await D.use(5, 3)');
  const pair = () => D<string>('const s = __hd.game(); return s.map + ":" + s.party.map((h) => h.id)');
  ok((await pair()) === 'frostmarch:kael,tobin', `split: ${await pair()}`);
  ok(await D('return __hd.world.followers.length === 1'), 'one follower');
  await shot('frost');
  // the campfire changes over to the others and back
  await D('D.picks = ["Switch"]; await D.use(3, 12)');
  ok((await pair()) === 'tidewell:lyra,vex', `switched: ${await pair()}`);
  await shot('tide');
  await D('D.picks = ["Switch"]; await D.use(4, 8)');
  ok((await pair()) === 'frostmarch:kael,tobin', `and back: ${await pair()}`);
  await D('D.picks = ["Switch"]; await D.use(3, 12)');
  // south
  await D('await D.go(15, 4); await D.use(5, 3)');
  await has('met_pell');
  await D('await D.warp("tw_house", 5, 5); await D.use(5, 3); await D.warp("tidewell", 25, 9, "right"); await D.go(27, 9); await D.use(16, 1)');
  await has('wreck_quest', 'saltmere_seen', 'archive_open');
  await D('await D.go(24, 17); await D.go(15, 5)');
  await has('beat_gristle');
  await D('await D.warp("tw_house", 5, 5); await D.use(5, 3); await D.warp("saltmere", 16, 3); await D.go(16, 0)');
  await has('gull_reward', 'archive_seen');
  await D('await D.use(21, 9); await D.go(12, 2)');
  await D('await D.use(4, 6); await D.use(14, 8); await D.go(22, 3)');
  await has('arch_a', 'arch_b', 'arch_c');
  await shot('archive');
  await D('await D.go(10, 6)');
  await has('beat_murkmother');
  await D('await D.use(10, 2)');
  await has('tide_found');
  ok((await pair()) === 'frostmarch:kael,tobin', `over to the others: ${await pair()}`);
  // north
  await D('await D.go(35, 10); await D.go(15, 4); await D.use(5, 3)');
  await D('await D.warp("hw_house", 5, 5); await D.use(5, 3); await D.warp("frostmarch", 4, 3); await D.go(4, 0)');
  await has('met_thane', 'chapel_quest');
  await D('await D.go(9, 5); await D.use(9, 2)');
  await has('beat_hoarwraith', 'censer_found');
  await D('await D.warp("frostmarch", 18, 3); await D.go(18, 0); await D.use(21, 9); await D.go(12, 2)');
  await D('await D.use(4, 3); await D.use(14, 6); await D.go(22, 3)');
  await has('rime_a', 'rime_b', 'rime_c');
  await shot('rime');
  await D('await D.go(10, 6)');
  await has('beat_rimehorn');
  await D('await D.use(10, 2)');
  await has('frost_found', 'reunited', 'chapter6_done');
  ok((await pair()) === 'lantern_hall:kael,lyra,tobin,vex' || (await pair()).startsWith('lantern_hall'), `home: ${await pair()}`);
  ok(await D('return __hd.game().party.length === 4 && !__hd.game().away && __hd.world.followers.length === 3'), 'all four together');
  // the ways back north and south
  await D('await D.warp("lanternrest", 12, 10); D.picks = ["Tidewell"]; await D.use(12, 8)');
  ok((await pair()).startsWith('tidewell'), `the carter: ${await pair()}`);
});
