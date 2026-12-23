/** Chapter 8, the side roads: the village rebuilt, the glasshouse, Keepers' Rest, the cat, the board, and the coach. */
import { CH8_GEAR, FLAGS8 } from './states';
import { play } from './late';
await play('ch8b', async ({ D, ok, has, shot }) => {
  await D(`await D.begin({ map: 'candlemere', x: 17, y: 8, level: 40, flags: ${JSON.stringify([...FLAGS8, 'ch8_start', 'vale_seen', 'candle_met', 'met_ansel', 'manor_open', 'grounds_seen', 'read_journal', 'lyra_truth', 'upper_seen'])}, gear: ${JSON.stringify(CH8_GEAR)}, st: { gold: 120000 } })`);
  const t = () => D<string>('return [D.tile(10, 8), D.tile(22, 13), D.tile(19, 6)].join(" ")');
  const before = await t();
  await shot('before');
  await D('await D.use(17, 6)');
  await has('mason_quest', 'cm_lamps');
  await D('await D.use(17, 6); await D.use(17, 6)');
  await has('cm_forge', 'cm_bell');
  const after = await t();
  ok(after !== before && (await D('return __hd.game().gold')) === 20000, `the village: ${before} > ${after}, ${await D('return __hd.game().gold')} gold left`);
  await shot('after');
  // Hesper's glasshouse key, Briarheart, the white rose
  await D('await D.warp("cm_house", 5, 5); await D.use(5, 3); await D.warp("cm_smith", 2, 5); await D.use(2, 3); await D.warp("candlemere", 21, 8); await D.use(21, 6); await D.use(18, 14); await D.use(2, 8)');
  console.log(await D('return D.flags().filter((f) => /quest|open/.test(f)).join(" ") + " " + Object.keys(__hd.game().inv)'));
  await D('await D.warp("manor_grounds", 7, 7); await D.use(6, 7); await D.go(5, 7)');
  await has('glass_open', 'glass_seen');
  await D('await D.go(13, 6); await D.use(13, 2)');
  await has('beat_briarheart', 'rose_found');
  await shot('glass');
  await D('await D.warp("cm_house", 5, 5); await D.use(5, 3)');
  await has('glass_reward');
  await D('await D.warp("cm_inn", 7, 6); await D.use(8, 6); await D.warp("manor_upper", 21, 9); await D.use(21, 11)');
  await has('cat_found');
  await D('await D.warp("cm_inn", 7, 6); await D.use(8, 6)');
  await has('cat_reward');
  // the Keepers' tombs
  await D('await D.warp("cm_hall", 5, 5); await D.use(5, 3); await D.use(5, 3); await D.warp("vesper_vale", 28, 18); await D.use(28, 19)');
  console.log(await D('return D.flags().filter((f) => /keepers/.test(f)).join(" ")'));
  await D('await D.warp("keepers1", 12, 12); await D.use(20, 3); await D.go(12, 2); await D.go(26, 3); await D.go(11, 6); await D.use(11, 2); await D.warp("cm_hall", 5, 5); await D.use(5, 3)');
  await has('keepers_a', 'beat_firstkeeper', 'keepers_done');
  await D('__hd.game().flags.push("bounty:gallowscrow", "bounty:weepingsuit", "bounty:lanternthief"); await D.warp("vesper_vale", 30, 16); await D.use(31, 15); await D.go(8, 8); await D.use(7, 6); await D.warp("manor_grounds", 30, 24); await D.use(31, 24)');
  await has('bounty_slain:gallowscrow', 'bounty_slain:lanternthief', 'bounty_slain:weepingsuit');
  await D('await D.warp("vesper_vale", 3, 12); D.picks = ["Greyfen"]; await D.use(2, 11)');
  ok(await D('return __hd.game().map === "greyfen"'), 'the coach to Greyfen');
});
