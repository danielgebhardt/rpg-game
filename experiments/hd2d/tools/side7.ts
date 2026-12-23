/** Chapter 7, the sides: sailing to the Kiln Isle, Cullet's shops, inn and board, all three bounties paid, tier 2 boards, every chest of the island. */
import { side } from './sidelib';
await side('side7', async ({ t, saveLoad }) => {
  const HALF = `['ch7_start', 'isle_shown']`;
  await t('from Port Wyn by ship to the island in the mist', `await D.chapter(7, 'world', 37, 21, ${HALF}, { gold: 60000, level: 32 }); await D.go(37, 22); if (!__hd.game().sailing) throw new Error('not aboard'); await D.go(58, 15); await D.go(58, 14); await D.go(58, 10)`, `__hd.game().map === 'cullet' && D.has('cullet_met')`);
  await t('Cullet, everybody in it, the kiln cold', `await D.sweeps('cullet', 'cu_inn', 'cu_forge', 'cu_infirmary', 'cu_shop', 'cu_smith')`);
  await t('Ingrith and Oda trade, a night at the Warm Pane', `await D.warp('cu_smith', 2, 5); await D.trade(2, 3, [['Clearglass Sword', 'Kael'], ['Lens Ring', 'Lyra']]); await D.warp('cu_shop', 2, 5); await D.trade(2, 3, [['Elixir'], ['Rime Flask']]); await D.warp('cu_inn', 2, 5); globalThis.cost = await D.sleep(2, 3)`, `cost === 60 && __hd.game().party[0].equip.weapon === 'cullsword'`);
  await t('three bounties from the board', `await D.warp('cullet', 21, 10); for (const b of ['Magpie', 'Folly', 'Bellows']) { D.picks = [b, 'Yes', 'Leave']; await D.use(21, 8); }`, `D.has('bounty:magpie', 'bounty:gaffersfolly', 'bounty:oldbellows')`);
  await saveLoad();
  await t('Old Bellows in the glass wood', `await D.warp('world', 60, 9); await D.use(63, 8)`, `D.has('bounty_slain:oldbellows')`);
  await t('the Magpie and the Folly', `await D.warp('isle_crater', 12, 10); await D.use(19, 4); await D.warp('mirror1', 20, 11); await D.use(20, 9)`, `D.has('bounty_slain:magpie', 'bounty_slain:gaffersfolly')`);
  await t('all three paid', `await D.warp('cullet', 21, 10); const g = __hd.game().gold; for (const b of ['Magpie', 'Folly', 'Bellows']) { D.picks = [b, 'Leave']; await D.use(21, 8); } globalThis.pay = __hd.game().gold - g`, `pay === 9400 && ['magpiefeather', 'follystopper', 'bellowstusk'].every((i) => __hd.game().inv[i] === 1)`);
  await t('the ferrywoman brings the ship round', `__hd.game().ship = { x: 37, y: 22 }; D.picks = ['Yes']; await D.use(24, 15); const s = __hd.game().ship; await D.warp('world', 58, 12); await D.go(s.x, s.y)`, `__hd.game().sailing && __hd.world.at.x > 45`);
  await t('Slagdeep and the Dawnforge, every chest', `await D.chapter(8, 'cullet', 14, 14, ['oath_quest', 'heart_kael', 'beat_fallenspark', 'heart_lyra', 'beat_palechoir', 'heart_tobin', 'cove_clear', 'beat_nettle', 'heart_vex', 'beat_mirrorqueen']); await D.sweeps('slag1', 'slag2', 'slag3', 'forge1', 'forge2', 'forge3', 'forge4')`);
  await t('the four hero roads, every chest', `await D.sweeps('mirror1', 'mirror2', 'mirror3', 'mirror_oath', 'isle_crater', 'isle_quiet', 'isle_cove', 'isle_hold')`);
  await t('a tier 2 board, read and handed over', `await D.warp('cullet', 14, 14); void __hd.world.openMenu(); await D.pick('Shards', 'Ember Shard', 'See tier 1'); await D.row('See tier 2'); await D.pick('See tier 2'); await D.row('See tier 1'); globalThis.nodes = document.querySelectorAll('.node').length; await D.pick('Attune to', 'Vex'); await D.step(3); for (let i = 0; i < 5 && __hd.ui.busy; i++) { __hd.ui.key('cancel'); await D.step(2); } await D.settle()`, `nodes === 6 && __hd.game().party[3].attuned.id === 'shard1'`);
});
