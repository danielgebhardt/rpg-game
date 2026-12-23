/** Chapter 9 from the sleepless floor: the looping corridor, the Stopped Hour, the last Keeper, the choice, and what comes after. */
import { CH8_GEAR, FLAGS9 } from './states';
import { play } from './late';
await play('ch9b', async ({ D, ok, has, shot }) => {
  await D(`await D.begin({ map: 'dk4', x: 5, y: 13, level: 47, flags: ${JSON.stringify([...FLAGS9, 'ch9_start', 'gatehouse_key', 'causeway_seen', 'gatehouse_open', 'iron_a', 'iron_b', 'beat_chainwarden', 'lamp_a', 'lamp_b', 'lamp_c', 'lamp_d', 'beat_lampeater', 'silver_a', 'silver_b', 'silver_c', 'beat_silver', 'watch_seen', 'scouts_quest', 'scout_1', 'scout_2', 'scout_3'])}, gear: ${JSON.stringify(CH8_GEAR)} })`);
  await D('await D.use(13, 9); await D.use(26, 13); await D.go(23, 2)');
  await has('watch_open', 'scout_4', 'night_seen');
  // a wrong turn first, then by the rule; every oddity is looked at to see that it is really drawn
  const log = await D<string[]>(`const out = []; const w = __hd.world; const plain = JSON.stringify(w.dio.cells.map((r) => r.map((c) => [c.base, c.obj])));
    for (let i = 0; i < 40 && __hd.game().map === 'dk4n'; i++) {
      const odd = D.flags().find((f) => /^odd_/.test(f)); const same = JSON.stringify(w.dio.cells.map((r) => r.map((c) => [c.base, c.obj]))) === plain; const who = w.npcs.filter((n) => n.spr.visible).length;
      out.push((odd ?? 'none') + (odd && same && !who ? ' NOT SHOWN' : '') + (!odd && (!same || who) ? ' WRONGLY SHOWN' : ''));
      const wrong = i === 2;
      const up = !odd !== wrong;
      for (let k = 0; k < 20 && __hd.game().map === 'dk4n'; k++) { const dio = w.dio; w.tryStep(up ? 'up' : 'down'); await D.settle(); if (w.dio !== dio) break; }
    }
    return out`);
  ok(!log.some((x) => /SHOWN/.test(x)) && (await D('return __hd.game().map === "dk4b"')), `the corridor: ${log.join(', ')}`);
  await shot('hall');
  await D('await D.go(12, 6)');
  await has('beat_stoppedhour');
  await D('await D.go(12, 2); await D.go(12, 2)');
  await has('study_seen');
  await shot('throne');
  await D('window.kept = JSON.stringify(__hd.game()); D.picks = ["Take him home"]; await D.go(13, 8)');
  await has('beat_morvane', 'morvane_home', 'chapter9_done');
  ok(await D('return __hd.game().map === "lastlight" && !D.has("ch10_start")'), `after the end: ${JSON.stringify(await D('return __hd.world.at'))}, still in the world: ${await D('return __hd.world.active && !__hd.title.on && !__hd.ui.busy')}`);
  await D('await D.warp("ll_inn", 6, 6); await D.use(9, 6); await D.warp("ll_command", 5, 5); await D.use(5, 3); await D.use(2, 4); await D.warp("dk6", 13, 10); await D.use(13, 2)');
  await has('scouts_done');
  await D('__hd.setGame(JSON.parse(window.kept)); await __hd.world.enter({ then: "-" }); D.picks = ["Let him keep"]; await D.go(13, 8)');
  await has('morvane_kept', 'chapter9_done');
});
