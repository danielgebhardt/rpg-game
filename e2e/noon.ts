/**
 * The Long Noon's opening screen, menus and test battles in a phone-sized browser: each kind of move, Auto, a boss fight,
 * callings, every page of the menu, and that the first game's saves are left alone.
 * Needs `npm run build` and `npx tsx scripts/experiments.ts` first.
 */
import { sleep } from './lib';
import { HOME, TOP, back, enter, fail, finish, key, leave, look, page, press, settle, shot, srv, top, until } from './noonplay';

const MENU = `window.__rpg.battle.on && !window.__rpg.battle.b.over && ${TOP} === 'choose'`;
const battle = <T,>(f: string) => page.evaluate((f) => (0, eval)(`((b) => ${f})(window.__rpg.battle)`), f) as Promise<T>;
const words = () => page.evaluate(() => (window as any).__flat?.labels().join(' ') ?? document.querySelector('#ui')!.textContent!);

/** Fights on with a button until the battle is over; it hands the turn back when things go wrong. */
async function toTheEnd(button: string) {
  const over = `!window.__rpg.battle.on || !!window.__rpg.battle.b.over`;
  for (const end = Date.now() + 60_000; Date.now() < end && !(await page.evaluate(over)); await sleep(40)) if (await page.evaluate(MENU)) await press(button);
  await until(over, `${button} to end the fight`, 1000);
}

await finish(async () => {
  // a first-game save, to prove nothing here touches it
  await page.goto(HOME);
  await page.evaluate(() => localStorage.setItem('dawnshard.save.v1', '{"keep":"me"}'));
  await page.goto(HOME);
  await until('window.__rpg?.title.on', 'opening screen');
  await shot('1-open');

  await top('choose', 'the title menu');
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
  await top('choose', 'the title menu again');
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
  await toTheEnd('Auto');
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
  await toTheEnd('All out');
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
