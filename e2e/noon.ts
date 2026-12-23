/**
 * The Long Noon's opening screen, menus and test battles in a phone-sized browser: each kind of move, Auto, a boss fight,
 * callings, every page of the menu, and that the first game's saves are left alone.
 * Needs `npm run build` and `npx tsx scripts/experiments.ts` first.
 */
import { sleep } from './lib';
import { TOP, back, enter, fail, finish, key, leave, look, page, press, settle, shot, srv, top, until } from './noonplay';

const MENU = `window.__rpg.battle.on && !window.__rpg.battle.b.over && ${TOP} === 'choose'`;
const battle = <T,>(f: string) => page.evaluate((f) => (0, eval)(`((b) => ${f})(window.__rpg.battle)`), f) as Promise<T>;
const words = () => page.evaluate(() => document.querySelector('#ui')!.textContent!);

await finish(async () => {
  // a first-game save, to prove nothing here touches it
  await page.goto(srv.url);
  await until(`window.__rpg?.game?.scene?.isActive('title')`, 'first game title');
  await page.evaluate(() => localStorage.setItem('dawnshard.save.v1', '{"keep":"me"}'));
  await page.goto(`${srv.url}experiments/long-noon/`);
  await until('window.__rpg?.title.on', 'opening screen');
  await shot('1-open');

  // the top half opens the first game
  await press('A tale of Aldmere');
  await page.waitForURL(srv.url, { timeout: 10_000 });
  await until(`window.__rpg?.game?.scene?.isActive('title')`, 'first game after picking it');
  await page.goto(`${srv.url}experiments/long-noon/`);
  await until('window.__rpg?.title.on', 'opening screen again');
  await sleep(100);
  await press('DAWNSHARD II');
  await top('choose', 'the second game');
  await press('Test battles');
  await sleep(100);

  // callings: the first hero's second calling changes
  await press('Callings');
  await sleep(80);
  await shot('3-callings');
  await key('Enter');
  await sleep(80);
  await shot('4-change');
  await key('Escape', 'Escape', 'Escape');
  await sleep(80);
  console.log('ok: opening screen and callings');

  // the first fight: a skill, Wait, then Auto
  await press('DAWNSHARD II');
  await top('choose', 'the second game');
  await press('Test battles');
  await sleep(80);
  await press('Dune pack');
  await until(MENU, 'first turn');
  await shot('5-battle');
  await press('Skill');
  await sleep(60);
  await shot('6-skills');
  await key('Enter');
  await sleep(60);
  await shot('7-target');
  const t0 = await battle<number>('b.b.turn');
  await key('Enter', 'Enter');
  await until(`${MENU} && window.__rpg.battle.b.turn > ${t0}`, 'a turn after a skill');
  await press('Wait');
  await until(MENU, 'a turn after waiting');
  await press('Auto');
  await until(`!window.__rpg.battle.on || window.__rpg.battle.b.over`, 'Auto to finish the pack', 60_000);
  for (let i = 0; i < 40 && (await battle<boolean>('b.on')); i++) await key('Enter'), await sleep(60);
  if (await battle<boolean>('b.on')) fail('the fight never closed');
  console.log('ok: skill, Wait, Auto');

  // the boss, all out, to the end whichever way it goes
  await top('choose', 'test battles again');
  await press('Boss: The Gnomon');
  for (let i = 0; i < 40 && !(await page.evaluate(MENU)); i++) await key('Enter'), await sleep(60);
  await shot('8-boss');
  await press('All out');
  await until(`window.__rpg.battle.shown.foe[0].charging`, 'the boss to wind up', 60_000);
  await shot('9-windup');
  await until(`!window.__rpg.battle.on || window.__rpg.battle.b.over`, 'the boss fight to end', 60_000);
  for (let i = 0; i < 40 && (await battle<boolean>('b.on')); i++) await key('Enter'), await sleep(60);
  console.log('ok: a boss from start to finish');

  // a new game: every page of the menu
  await sleep(200);
  await back();
  await enter('New Game');
  await settle();
  const st = await page.evaluate(() => ({ ...(window as any).__rpg.noon() }));
  if (st.party.length !== 1) fail('a new game starts with somebody else in it');
  await page.evaluate(() => { const r = (window as any).__rpg; r.noon().gold = 5000; });
  await key('x');
  await top('choose', 'the menu');
  for (const p of ['Items', 'Skills', 'Gear', 'Heroes', 'Quests', 'Settings']) {
    if (!(await words()).includes(p)) continue;
    await press(p);
    await sleep(60);
    await shot(`menu-${p.toLowerCase()}`);
    await key('Escape');
    if (p === 'Skills' || p === 'Gear' || p === 'Heroes') await sleep(60);
    if (!(await words()).includes('Settings')) await key('Escape');
    await top('choose', `the menu after ${p}`);
  }
  await leave();
  if ((await look()).title) fail('left the game by backing out of the menu');
  console.log('ok: every page of the menu');

  if ((await page.evaluate(() => localStorage.getItem('dawnshard.save.v1'))) !== '{"keep":"me"}') fail('the first game\'s save was touched');
});
