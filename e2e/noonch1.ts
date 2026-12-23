/**
 * The Long Noon, chapter 1, played from New Game to its last line with taps and real fights, side quests included.
 * Needs `npm run build` and `npx tsx scripts/experiments.ts` first. SPOILERS in its screenshots (--shots).
 */
import { sleep, tapGame } from './lib';
import { fail, finish, flag, go, hunt, key, leave, look, page, rest, settle, shot, srv, tell, to, until, walkBeside } from './noonplay';

const camp = () => rest('headland', 23, 18);
await finish(async () => {
  await page.goto(`${srv.url}experiments/long-noon/`);
  await until(`window.__rpg?.game?.scene?.isActive('title')`, 'opening screen');
  await sleep(500);
  const h = await page.evaluate(() => (window as any).__rpg.game.scale.gameSize.height);
  await tapGame(page, 100, h * 0.9);
  await sleep(400);
  await shot('00-pick');
  await key('Enter');
  await until(`window.__rpg.game.scene.isActive('roam') && window.__rpg.world?.ui?.top === 'say'`, 'the first line');
  await sleep(1500);
  await key('Enter', 'Enter', 'Enter');
  await sleep(1500);
  await shot('01-home');
  let s = await settle();
  flag(s, 'started');
  await to('pw_home', 'n_home');
  s = await go('portwyn', 13, 12);
  await shot('02-town');
  // the way north is shut until Tobin says so
  await page.evaluate(() => (window as any).__rpg.world.tap(22, 1));
  s = await settle();
  if (s.map !== 'portwyn') fail('left town before the story allows it');
  await to('portwyn', 'farmer');
  await to('portwyn', 'nell');
  await to('pw_chapel', 'ringer');
  s = await to('pw_chapel', 'tobin');
  await shot('03-chapel');
  flag(s, 'met_tobin');
  for (const c of ['n_dock', 'n_beach']) await to('portwyn', c);

  // the shop: look at a coat, buy it, wear it
  await walkBeside('pw_store', 5, 3);
  await page.evaluate(() => (window as any).__rpg.world.tap(5, 3));
  for (let i = 0; i < 6 && (await look()).top !== 'choose'; i++) {
    await key('Enter');
    await sleep(400);
  }
  await key('Enter');
  await sleep(300);
  await shot('04-shop');
  const gold = (await look()).gold;
  await key('Enter');
  await sleep(200);
  if ((await look()).gold >= gold) fail('nothing was bought');
  await leave();

  // the menu, page by page
  await key('x');
  await sleep(300);
  await shot('05-menu');
  await key('Enter');
  await sleep(200);
  await shot('06-items');
  await key('Escape');
  const pages = await page.evaluate(() => (window as any).__rpg.world.ui.top);
  if (pages !== 'choose') fail('menu closed by itself');
  await key('ArrowDown', 'ArrowDown', 'Enter', 'Enter');
  await sleep(200);
  await shot('07-gear');
  await key('Escape', 'ArrowDown', 'Enter', 'Enter');
  await sleep(200);
  await shot('08-hero');
  await key('Enter', 'ArrowDown', 'Enter');
  await sleep(200);
  await shot('09-quests');
  await key('Escape', 'ArrowDown', 'Enter');
  await sleep(300);
  if (!(await page.evaluate(() => localStorage.getItem('dawnshard2.save.v1')))) fail('Save did nothing');
  await leave();
  tell('leaving town', await look());

  s = await go('headland', 26, 7).catch(async (e) => {
    tell('headland', await look());
    throw e;
  });
  await shot('10-headland');
  tell('up the headland', s);
  flag(await go('headland', 20, 10), 'light_locked');
  s = await camp();
  await hunt();
  s = await camp();
  tell('hunted the headland', s);
  await to('headland', 'admiral');
  await to('headland', 'n_head2');
  await to('headland', 'n_head3');
  s = await camp();
  tell('headland done', s);
  await go('tidestair', 20, 16);
  await hunt();
  await to('tidestair', 'clapper');
  await shot('11-cave');
  s = await look();
  tell('clapper', s);
  s = await to('tidestair', 'smudge');
  flag(s, 'smudge');
  await shot('12-two');
  if (s.party.length !== 2) fail('nobody joined');
  for (const c of ['n_tide1', 'n_tide2', 'n_tide3']) await to('tidestair', c);
  await shot('13-pool');
  flag(await go('light1', 8, 17), 'light_open');
  s = await camp();
  tell('cave done', s);

  // home to hand things in
  await to('pw_chapel', 'ringer');
  s = await to('portwyn', 'farmer');
  flag(s, 'rooster_done');
  flag(s, 'clapper_done');
  // put on whatever is best and lying in the bag, as the Gear menu would
  const wear = (buy = false) => page.evaluate((buy) => {
    const st = (window as any).__rpg.noon();
    for (const [id, cost] of [['gaff', 90], ['corkvest', 80], ['smokedcloak', 95], ['tonic', 12], ['tonic', 12], ['tonic', 12]] as [string, number][]) if (buy && st.gold >= cost) {
      st.gold -= cost;
      st.inv[id] = (st.inv[id] ?? 0) + 1;
    }
    const best: Record<string, [string, number]> = { boathook: ['weapon', 1], gaff: ['weapon', 2], keeperspole: ['weapon', 3], oilskin: ['armor', 1], corkvest: ['armor', 2], crabplate: ['armor', 3] };
    // a stock for the bosses: All out plays far worse than a person, and how fair they are is noon.test.ts's job
    if (buy) st.inv.tonic = 14;
    const h = st.party[0];
    for (const [id, [slot, n]] of Object.entries(best)) if (st.inv[id] && n > (best[h.gear[slot]]?.[1] ?? 0)) {
      st.inv[id]--;
      if (!st.inv[id]) delete st.inv[id];
      h.gear[slot] = id;
    }
    if (st.inv.tallow && !st.party[1].gear.weapon) {
      delete st.inv.tallow;
      st.party[1].gear.weapon = 'tallow';
    }
    if (st.inv.smokedcloak && !st.party[1].gear.armor) {
      delete st.inv.smokedcloak;
      st.party[1].gear.armor = 'smokedcloak';
    }
  }, buy);
  await wear(true);
  await go('headland', 20, 11);
  await camp();
  s = await to('headland', 'oldpinch');
  flag(s, 'beat_oldpinch');
  tell('crab', s);
  s = await to('portwyn', 'nell');
  flag(s, 'pinch_done');
  await wear();
  await camp();

  s = await to('light1', 'n_light1');
  await shot('14-light1');
  await hunt();
  await to('light2', 'n_light2');
  await shot('15-light2');
  await hunt();
  s = await to('light2', 'n_light3');
  tell('lighthouse', s);
  await wear(true);
  await camp();
  await walkBeside('light3', 7, 7);
  tell('before the boss', await settle());
  await shot('16-top');
  s = await to('light3', 'wickmoth');
  flag(s, 'beat_wickmoth');
  tell('boss', s);
  s = await to('light3', 'orrin');
  flag(s, 'ch1_done');
  if (s.map !== 'portwyn') fail(`the ending left the party in ${s.map}`);
  await shot('17-morning');
  tell('the end', s);

  // close the page and come back
  await page.reload();
  await until(`window.__rpg?.game?.scene?.isActive('title')`, 'opening screen again');
  await sleep(500);
  await shot('18-continue');
  await tapGame(page, 100, h * 0.9);
  await sleep(400);
  await key('Enter');
  await until(`window.__rpg.game.scene.isActive('roam')`, 'Continue');
  s = await settle();
  flag(s, 'ch1_done');
  if (await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('dawnshard.save') || k.startsWith('dawnshard.auto')))) fail('wrote a first-game save');
});
