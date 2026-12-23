/** Chapter 3, the sides: Cinder Hamlet and its caves swept, both far bounties, the ship to and fro, Teleport, the quest log. */
import { side } from './sidelib';
await side('side3', async ({ t, saveLoad, shot }) => {
  await t('Cinder Hamlet, everybody in it', `await D.chapter(4, 'cinder', 14, 16, [], { gold: 9000, level: 16 }); await D.sweeps('cinder', 'cinder_inn', 'cinder_hall', 'cinder_shop', 'cinder_smith')`);
  await t('Oren and the stores trade, a night at the Banked Fire', `await D.warp('cinder_smith', 2, 5); await D.trade(2, 3, [['Rune Blade', '']]); await D.warp('cinder_shop', 2, 5); await D.trade(2, 3, [['Frost']]); await D.warp('cinder_inn', 2, 5); globalThis.cost = await D.sleep(2, 3)`, `cost === 30`);
  await t('two bounties taken at the board', `await D.warp('cinder', 16, 9); D.picks = ['Saltjaw', 'Yes', 'Leave']; await D.use(16, 8); D.picks = ['Gravewing', 'Yes', 'Leave']; await D.use(16, 8)`, `D.has('bounty:saltjaw', 'bounty:gravewing')`);
  await saveLoad();
  await t('both stand in the quest log', `void __hd.world.openMenu(); await D.pick('Quests'); await D.row('Saltjaw'); await D.row('Gravewing'); globalThis.info = document.querySelector('.info').textContent; __hd.ui.key('cancel'); await D.step(2); __hd.ui.key('cancel'); await D.settle()`, `/beach south of Port Wyn|depths of Mosslight/.test(info)`);
  await t('by ship from Cinder to Port Wyn', `const s = __hd.game().ship; await D.warp('world', 28, 31); await D.go(s.x, s.y); if (!__hd.game().sailing) throw new Error('not aboard'); void __hd.world.openMenu(); await D.pick('Skills', 'Lyra'); await D.step(3); for (let i = 0; i < 4 && __hd.ui.busy; i++) { __hd.ui.key('cancel'); await D.step(2); } await D.settle(); await D.go(38, 22); await D.go(38, 21)`, `!__hd.game().sailing && __hd.world.at.y === 21`);
  await shot('landed');
  await t('Saltjaw on the beach', `await D.use(41, 19)`, `D.has('bounty_slain:saltjaw') && D.fought.join() === 'bounty_saltjaw'`);
  await t('Gravewing in the depths', `await D.warp('cave2', 12, 12); await D.use(19, 10)`, `D.has('bounty_slain:gravewing')`);
  await t('Teleport back to Cinder for the pay', `await D.warp('world', 11, 4); for (const h of __hd.game().party) h.mp = 60; void __hd.world.openMenu(); await D.pick('Skills', 'Lyra', 'Teleport'); await D.row('Cinder'); globalThis.towns = D.rows().map((r) => r.textContent).join(); await D.pick('Cinder'); await D.settle(); const g = __hd.game().gold; D.picks = ['Saltjaw', 'Leave']; await D.use(16, 8); D.picks = ['Gravewing', 'Leave']; await D.use(16, 8); globalThis.pay = __hd.game().gold - g`,
    `pay === 1800 && __hd.game().inv.tidering === 1 && __hd.game().inv.featherboots === 1 && towns.includes('Port Wyn') && !towns.includes('Greyfen')`);
  await t('no Teleport out of a cave', `await D.warp('caldera1', 11, 14); void __hd.world.openMenu(); await D.pick('Skills', 'Lyra'); (await D.row('Teleport')).click(); await D.step(2); globalThis.why = document.querySelector('.info').textContent; __hd.ui.key('cancel'); await D.step(2); __hd.ui.key('cancel'); await D.settle()`, `why.includes('Only in towns')`);
  await t('Emberdeep, every chest', `await D.sweeps('caldera1', 'caldera2', 'caldera3')`);
  await t('the Glass Barrow, every chest', `__hd.game().flags.push('barrow_quest', 'beat_warden'); await D.sweeps('barrow1', 'barrow2', 'barrow3')`);
});
