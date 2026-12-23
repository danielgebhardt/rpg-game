/** Chapter 9, the side roads: the Rider, the Answering Well, the three bounties, Ansa's last shop. */
import { CH8_GEAR, FLAGS9 } from './states';
import { play } from './late';
await play('ch9c', async ({ D, ok, has }) => {
  await D(`await D.begin({ map: 'lastlight', x: 14, y: 14, level: 48, flags: ${JSON.stringify([...FLAGS9, 'ch9_start', 'gatehouse_key', 'causeway_seen', 'gatehouse_open', 'lamp_a', 'lamp_b', 'lamp_c', 'lamp_d', 'iron_a', 'iron_b', 'lamps_seen', 'watch_seen', 'bounty:gatebreaker', 'bounty:sootmother', 'bounty:nightshift'])}, gear: ${JSON.stringify(CH8_GEAR)}, st: { gold: 90000 } })`);
  await D('await D.use(11, 11); await D.use(19, 10)');
  await has('rider_quest', 'well_quest');
  await D('await D.go(14, 0); await D.use(7, 15)');
  await has('bounty_slain:gatebreaker');
  await D('await D.go(26, 9); await D.use(15, 2); await D.go(24, 2); await D.go(12, 6)');
  await has('stables_open', 'beat_rider');
  await D('await D.warp("causeway", 20, 22); await D.go(21, 22); await D.use(21, 12); await D.go(13, 12); await D.go(12, 6)');
  await has('well_open', 'beat_answerer');
  await D('await D.warp("dk2", 26, 11); await D.go(28, 10); await D.use(10, 6)');
  await has('bounty_slain:sootmother');
  await D('await D.warp("dk4", 6, 8); await D.use(5, 5)');
  await has('bounty_slain:nightshift');
  await D('await D.warp("lastlight", 14, 14); await D.use(11, 11); await D.use(19, 10); await D.warp("ll_forge", 2, 5); await D.use(2, 3)');
  await has('rider_done', 'well_done', 'll_dawn');
  ok(await D('return !!__hd.world.active'), 'on the map');
});
