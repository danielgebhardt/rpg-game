/**
 * The Long Noon's opening screen, the menu of a new game and two battles in a phone-sized browser: each kind of move, Auto, a
 * boss fight, and that the first game's saves are left alone. The menus of a party that has been about: noonmenus.ts.
 * Needs `npm run build` and `npx tsx scripts/experiments.ts` first.
 */
import { sleep } from './lib';
import { newHero, rest } from '../src/noon/rules/state';
import { FLAT, HOME, TOP, enter, fail, finish, key, leave, look, page, press, settle, shot, top, until, words } from './noonplay';

const MENU = `window.__rpg.battle.on && !window.__rpg.battle.b.over && ${TOP} === 'choose'`;
const battle = <T,>(f: string) => page.evaluate((f) => (0, eval)(`((b) => ${f})(window.__rpg.battle)`), f) as Promise<T>;
const ALL = FLAT ? 'window.__flat.words()' : `document.querySelector('#ui').textContent`;
const cp = { warrior: 400, mage: 600, cleric: 600, thief: 400, lancer: 400, bellringer: 400 };
const PARTY = (['maris', 'smudge', 'teo', 'juno'] as const).map((id) => rest(newHero(id, 10, { ...cp })));
/** Four heroes of level 10 against a troop, losing allowed. */
const fight = (troop: string) => page.evaluate(([troop, party]) => {
  const r = (window as any).__rpg;
  Object.assign(r.noon(), { party, inv: { strongtonic: 4, coolwater: 3, bitterleaf: 3 } });
  for (const id of ['strip', 'sun', 'shade', 'wait', 'push']) if (!r.noon().flags.includes(`taught:${id}`)) r.noon().flags.push(`taught:${id}`);
  r.noonScripts.e2eFight = async (c: any) => void (await c.battle(troop, { loseOk: true }));
  void r.world.run('e2eFight');
}, [troop, PARTY] as const).then(async () => {
  for (let i = 0; i < 80 && !(await page.evaluate(MENU)); i++) {
    if ((await look()).top === 'say') await key('Enter');
    await sleep(50);
  }
});
/** Reads the card at the end, and is back on the map. */
async function closed() {
  const s = await settle();
  if (s.dial) fail('the fight never closed');
}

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
  if ((await words()).includes('Test battles')) fail('the test battles are still on the title');
  await enter('New Game');
  await settle();
  const st = await page.evaluate(() => ({ ...(window as any).__rpg.noon() }));
  if (st.party.length !== 1) fail('a new game starts with somebody else in it');
  console.log('ok: opening screen and a new game');

  // the menu of a game that has hardly begun: every entry opens and closes
  await key('x');
  await top('choose', 'the menu');
  if (/Charms|Map & travel|Heal all/.test(await words())) fail('the menu has entries for things not met yet');
  for (const p of ['Items', 'Quests', 'Save', 'Settings', 'Help']) {
    await press(p);
    await sleep(80);
    await shot(`menu-${p.toLowerCase()}`);
    await key('Escape');
    await until(`${ALL}.includes('Settings') && ${ALL}.includes('Help')`, `the menu after ${p}`);
  }
  await leave();
  if ((await look()).title) fail('left the game by backing out of the menu');
  console.log('ok: every page of the first menu');

  // a fight: a skill, Wait, then Auto
  await fight('pack');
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
  await closed();
  console.log('ok: skill, Wait, Auto');

  // a boss, all out, to the end whichever way it goes
  await fight('gnomon');
  await until(MENU, 'first turn against the boss');
  await shot('8-boss');
  // hardy enough to be there when it winds up
  await battle('b.b.heroes.forEach((h) => (h.hp = h.mhp = 2000))');
  await press('All out');
  await until(`window.__rpg.battle.shown.foe[0].charging`, 'the boss to wind up', 60_000);
  await shot('9-windup');
  await toTheEnd('All out');
  await closed();
  console.log('ok: a boss from start to finish');

  if ((await page.evaluate(() => localStorage.getItem('dawnshard.save.v1'))) !== '{"keep":"me"}') fail('the first game\'s save was touched');
});
