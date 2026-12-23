/** Chapters 1 and 2, the sides: everybody and everything in Brindle and Port Wyn, both shops, the inns, every chest of the dungeons, a lost fight, saving. */
import { side } from './sidelib';
await side('side1', async ({ t, saveLoad }) => {
  await t('Brindle, everybody in it', `await D.chapter(2, 'brindle', 15, 19); await D.sweeps('brindle', 'kael_house', 'elder_house', 'inn', 'shop')`);
  await t('Garrick sells a blade, puts it in hand, and buys the old one', `await D.warp('brindle', 13, 14); __hd.game().inv.leather = 1; delete __hd.game().party[0].equip.weapon; globalThis.r = await D.trade(13, 12, [['Bronze Sword', 'Kael']], 'Leather')`, `r.spent > 0 && r.got > 0 && __hd.game().party[0].equip.weapon === 'bronzesword'`);
  await t('the grocer sells three at once', `await D.warp('shop', 2, 5); globalThis.had = __hd.game().inv.tonic ?? 0; globalThis.r = await D.trade(2, 3, [['Ether']], 'Ether')`, `r.spent > r.got`);
  await t('a night at the Brindle inn', `await D.warp('inn', 2, 5); globalThis.cost = await D.sleep(2, 3)`, `cost === 10`);
  await t('and one refused', `const g = __hd.game().gold; D.last = true; await D.use(2, 3); globalThis.same = g === __hd.game().gold; __hd.game().gold = 3; D.picks = ['Yes']; await D.use(2, 3)`, `same && __hd.game().gold === 3`);
  await saveLoad();
  await t('Mosslight Cave, every chest', `await D.sweeps('cave1', 'cave2')`);
  await t('Port Wyn, everybody in it', `await D.chapter(3, 'wyn', 1, 11); await D.sweeps('wyn', 'wyn_inn', 'wyn_shop', 'wyn_chapel', 'harbour_house')`);
  await t('Ilse and Marta trade', `await D.warp('wyn', 17, 11); __hd.game().gold = 5000; const a = await D.trade(17, 9, [['Steel Sword', '']]); await D.warp('wyn_shop', 2, 5); const b = await D.trade(2, 3, [['Tonic'], ['Ether']]); globalThis.r = [a, b]`, `r[0].spent > 0 && r[1].spent > 0`);
  await t('a night at the Salted Gull', `await D.warp('wyn_inn', 2, 5); globalThis.cost = await D.sleep(2, 3)`, `cost === 20`);
  await t('Gullcliff and Windspire, every chest', `await D.sweeps('grotto1', 'grotto2', 'tower1', 'tower2', 'tower3')`);
  await t('swapping a shard: Tobin takes the Ember Shard from Kael', `await D.warp('world', 12, 14); void __hd.world.openMenu(); await D.pick('Shards', 'Ember Shard', 'Attune to', 'Tobin'); await D.step(4); for (let i = 0; i < 4; i++) { __hd.ui.key('cancel'); await D.step(2); } await D.settle();`,
    `__hd.game().party.find((h) => h.id === 'tobin').attuned?.id === 'shard1' && __hd.game().party[0].attuned?.id !== 'shard1' && D.idle()`);
  await t('a lost fight ends at the title, and Continue goes on', `await D.warp('world', 12, 14); await D.push('left'); await D.push('right'); D.strong = false; D.wear = 0;
    for (const h of __hd.game().party) h.hp = 1; window.__noEnc = false; __hd.world.enc = 1; const f = __hd.world.battle; __hd.world.battle = function (troop, ...r) { return f.call(this, 'boss_warden', ...r); }; // too strong for them
    const t0 = performance.now(); let i = 0;
    while (!__hd.title.on) { await D.step(1); if (performance.now() - t0 > 40000) throw new Error('no title'); if (__hd.battle.on && __hd.battle.b) { for (const u of __hd.battle.b.heroes) u.hp = Math.min(u.hp, 1); }
      const out = D.rows().find((r) => r.textContent.includes('Title screen')); if (out) { out.click(); await D.step(2); continue; }
      if (__hd.ui.busy) { __hd.ui.key('ok'); await new Promise((r) => setTimeout(r, 15)); } else if (D.idle()) __hd.world.tryStep(i++ % 2 ? 'left' : 'right'); }
    window.__noEnc = true; delete __hd.world.battle;
    while (!__hd.world.active) { if (performance.now() - t0 > 70000) throw new Error('not back'); await D.step(2); await new Promise((r) => setTimeout(r, 30)); const c = D.rows().find((r) => r.textContent.startsWith('Continue') && !r.closest('.panel.win')); if (c) c.click(); else if (__hd.ui.busy) __hd.ui.key('ok'); }
    await D.settle()`, `__hd.game().map === 'world' && __hd.game().party.length === 4`);
});
