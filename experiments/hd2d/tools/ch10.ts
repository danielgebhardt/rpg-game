/** Chapter 10, played through, side roads included; and first that saves already past chapter 9 can get in. npx tsx tools/ch10.ts <out-dir> [saves|hollow|dreams|end] */
import { FLAGS9 } from './states';
import { play } from './late';

const GEAR = { kael: ['vigilblade', 'vigilplate', 'brindlecharm'], lyra: ['lampstaff', 'vigilrobe', 'brindlecharm'], tobin: ['watchmace', 'vigilrobe', 'brindlecharm'], vex: ['thresholdknife', 'vigilcoat', 'brindlecharm'] };
const DONE = [...FLAGS9, 'beat_mossback', 'shard1', 'ch9_start', 'beat_morvane', 'morvane_home', 'chapter9_done', 'corin_home', 'grotto_reward', 'heart_vex', 'glass_reward', 'cm_lamps', 'cm_bell', 'wick_reward', 'freed_prisoners'];
const DOWN = [...DONE, 'ch10_open', 'ch10_start', 'vigil_seen', 'oldwell_open', 'vg_oil', 'hollow_seen', 'ribs_seen', 'ribs_a', 'ribs_b', 'beat_thousandeyed', 'bounty:unlitrider'];
const part = process.argv[3];
const only = (p: string) => !part || part === p;

await play('ch10', async ({ g, D, ok, has, shot }) => {
  const begin = (map: string, x: number, y: number, flags: string[]) => D(`await D.begin({ map: '${map}', x: ${x}, y: ${y}, level: 45, wear: 0.03, flags: ${JSON.stringify(flags)}, gear: ${JSON.stringify(GEAR)}, st: { gold: 150000 } })`);
  if (only('saves')) {
    await begin('ll_command', 5, 6, DONE);
    ok(await D('return !D.has("ch10_start")'), 'nothing starts by itself');
    await D('await D.use(5, 3)');
    ok(await D('return D.has("ch10_start") && __hd.game().map === "brindle_vigil"'), 'Sable, at Lastlight, takes a party past chapter 9 home');
    await begin('elder_house', 5, 6, DONE);
    // the ride home is told on a black screen: the words have to stand in front of the curtain
    ok(await D(`void __hd.world.runScript('ch10Begin'); for (let i = 0; i < 400; i++) {
      const t = document.querySelector('.say-layer:not(.leaving):not(.ghost) .say-text'); const v = document.querySelector('.veil');
      if (t && v.style.opacity === '1') { await new Promise((r) => setTimeout(r, 900)); const b = t.getBoundingClientRect(); return !!document.elementFromPoint(b.x + 30, b.y + 12).closest('.say-layer') && getComputedStyle(v).opacity === '1' && +getComputedStyle(t.closest('.say-layer')).zIndex > +getComputedStyle(v).zIndex; }
      await D.step(1); await new Promise((r) => setTimeout(r, 15)); } return false;`), 'the words show on the black screen');
    await shot('dark');
    await D('await D.settle()');
    await begin('elder_house', 5, 6, DONE);
    await D('await D.use(5, 3)');
    ok(await D('return D.has("ch10_start") && __hd.game().map === "brindle_vigil"'), 'so does the Elder in Brindle');
  }
  if (only('hollow')) {
    await begin('lastlight', 14, 14, [...DONE, 'ch10_open']);
    await D('await D.run("ch10Begin")');
    await has('ch10_start', 'vigil_seen');
    await shot('vigil');
    for (const [x, y] of [[18, 15], [9, 13], [10, 9], [15, 9], [11, 8], [24, 13], [8, 16], [21, 15], [11, 13], [5, 7], [17, 8], [4, 19], [25, 7], [19, 18], [13, 17], [8, 9], [14, 11], [20, 16]]) await D(`await D.use(${x}, ${y})`);
    await has('oldwell_open', 'pim_quest');
    await D('await D.run("vgSupper"); await D.run("vgOil")');
    await has('vg_supper', 'vg_oil');
    for (const [m, x, y] of [['vg_home', 4, 5], ['vg_elder', 5, 6], ['vg_inn', 5, 6], ['vg_shop', 4, 5]]) await D(`await D.warp('${m}', ${x}, ${y})`), await shot(m as string);
    await D('await D.warp("brindle_vigil", 15, 17); await D.use(16, 14)');
    ok(await D('return __hd.game().map === "hollow1"'), 'down the well');
    await D('const f = __hd.game().flags; f.push("bounty:gulpjaw", "bounty:tallyman"); await D.warp("hollow1", 21, 14); await D.use(24, 5)');
    await has('bounty_slain:gulpjaw');
    await D('await D.go(3, 12)');
    await shot('oldbrindle');
    await D('await D.use(14, 8); await D.use(9, 9); await D.go(7, 4); await D.go(8, 10)');
    await has('oldbrindle_seen', 'beat_neighbour');
    await D('await D.use(14, 3)');
    await has('pim_found');
    await D('await D.warp("hollow1", 21, 14); await D.go(25, 15)');
    await shot('ribs');
    await D('await D.use(28, 19); await D.go(15, 12); await D.use(3, 12); await D.go(15, 8)');
    await has('ribs_a', 'ribs_b', 'beat_thousandeyed');
    await D('await D.use(4, 6); await D.go(15, 2)');
    await has('bounty_slain:tallyman', 'dreaming_seen');
  }
  if (only('dreams')) {
    await begin('hollow2', 15, 4, DOWN);
    await D('await D.go(15, 2)');
    await shot('dreaming');
    for (const [h, x, y] of [['kael', 7, 12], ['lyra', 22, 12], ['tobin', 7, 17], ['vex', 22, 17]]) {
      await D(`await D.go(${x}, ${y})`);
      await shot(`dream-${h}`);
      await D(`if (!D.has('woke_${h}')) await D.run('dream:${h}')`);
      await has(`woke_${h}`);
      await D('if (__hd.game().map !== "hollow3") await D.warp("hollow3", 14, 15)');
    }
    await D('await D.go(14, 7)');
    await has('all_awake', 'beat_kinddream');
    await D('await D.go(14, 2); await D.go(16, 13); await D.use(19, 12)');
    await has('breath_in');
    await D('await D.go(24, 14); await D.use(24, 12); await D.go(25, 6); await D.use(24, 7); await D.go(16, 6); await D.use(18, 3)');
    await shot('lungs');
    await D('await D.go(4, 5); await D.go(4, 3)');
    await has('heart_seen');
    await D('await D.go(4, 11); await D.go(11, 9)');
    await has('beat_firstfour');
    await D('await D.warp("hollow4", 28, 16); await D.use(29, 14)');
    await has('bounty_slain:unlitrider');
    await D('await D.go(28, 4)');
    await has('cradle_seen');
  }
  if (only('end')) {
    await begin('hollow5', 10, 14, [...DOWN, 'all_awake', 'beat_kinddream', 'heart_seen', 'cradle_seen', 'vg_supper', 'pim_reward']);
    // slowly, so that the towns get their turn
    await D(`D.wear = 0.005; D.lamps = 0; D.in = 0; const b = __hd.battle; const f = D.step; D.step = async (n) => { await f(n); if (b.on && b.b) { D.lamps = Math.max(D.lamps, 8 - (b.b.lights?.length ?? 8)); if (b.b.heroes.some((h) => h.inside)) D.in++; } };
      const w = __hd.world; w.tapAt(10, 10); const t0 = performance.now(); while (!(D.lamps >= 4) && performance.now() - t0 < 90000 && !D.has('beat_wyrm')) { await D.step(1); if (__hd.ui.busy) { D.poke(); await new Promise((r) => setTimeout(r, 15)); } }`);
    ok(await D('return D.lamps >= 4'), `towns lit: ${await D('return D.lamps')}`);
    await shot('lamps');
    await D('D.wear = 0.03; const t0 = performance.now(); while (!__hd.credits.on && performance.now() - t0 < 100000) { await D.step(1); if (__hd.ui.busy) { D.poke(); await new Promise((r) => setTimeout(r, 15)); } else if (__hd.game().map === "brindle_dawn" && D.idle()) break; }');
    ok(await D('return D.in > 0'), 'a hero was swallowed');
    await has('beat_wyrm');
    await shot('dawn');
    if (!(await D('return D.has("game_clear")'))) {
      await D('await D.use(18, 15)');
    } else await D('await D.settle(60000)');
    await has('chapter10_done', 'game_clear');
    ok(await D('return __hd.world.active && !__hd.credits.on'), `the game goes on, in ${await D('return __hd.game().map')}`);
    await D('await D.go(15, 17)');
    await shot('after');
  }
  void g;
});
