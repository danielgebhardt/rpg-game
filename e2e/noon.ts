/**
 * The Long Noon in a phone-sized browser: the opening screen, each kind of move, Auto, a whole boss fight, callings,
 * and that the first game's saves are left alone. Needs `npm run build` and `npx tsx scripts/experiments.ts` first.
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame } from './lib';

const SHOTS = path.join(import.meta.dirname, 'shots');
const shots = process.argv.includes('--shots');
fs.mkdirSync(SHOTS, { recursive: true });
const srv = await serve();
const { browser, page, errors } = await phone();
const fail = (m: string): never => {
  throw new Error(m);
};
const shot = async (n: string) => shots && (await page.screenshot({ path: path.join(SHOTS, `noon-${n}.png`) }));
const until = (f: string, what: string, timeout = 20_000) => page.waitForFunction(f, undefined, { timeout }).catch(() => fail(`timed out: ${what}`));
const key = async (...ks: string[]) => {
  for (const k of ks) {
    await page.keyboard.press(k);
    await sleep(90);
  }
};
const SCENE = (s: string) => `window.__rpg?.game?.scene?.isActive('${s}')`;
const MENU = `window.__rpg.battle?.ui?.top === 'choose' && ${SCENE('dial')}`;
const size = () => page.evaluate(() => ({ w: (window as any).__rpg.game.scale.gameSize.width, h: (window as any).__rpg.game.scale.gameSize.height }));

try {
  // a first-game save, to prove nothing here touches it
  await page.goto(srv.url);
  await until(SCENE('title'), 'first game title');
  await page.evaluate(() => localStorage.setItem('dawnshard.save.v1', '{"keep":"me"}'));
  await page.goto(`${srv.url}experiments/long-noon/`);
  await until(SCENE('title'), 'opening screen');
  await sleep(500);
  await shot('1-open');
  const { w, h } = await size();

  // the top half opens the first game
  await tapGame(page, w / 2, h * 0.4);
  await page.waitForURL(srv.url, { timeout: 10_000 });
  await until(SCENE('title'), 'first game after picking it');
  await page.goto(`${srv.url}experiments/long-noon/`);
  await until(SCENE('title'), 'opening screen again');
  await sleep(400);
  await tapGame(page, w / 2, h * 0.9);
  await sleep(400);
  await key('ArrowDown', 'Enter');
  await until(`${SCENE('trial')} && window.__rpg.trial.ui.top === 'choose'`, 'test battles');
  await sleep(400);
  await shot('2-trials');

  // callings: Maris takes up the mage's staff, and Smudge's list is unchanged
  await key('ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
  await shot('3-callings');
  await key('Enter', 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown');
  await shot('4-change');
  await key('Escape', 'ArrowDown', 'Enter');
  const before = await page.evaluate(() => (window as any).__rpg.trial.st.party[0].second);
  await key('ArrowDown', 'Enter');
  const after = await page.evaluate(() => (window as any).__rpg.trial.st.party[0].second);
  if (before === after) fail(`second calling did not change (${before})`);
  await key('Escape', 'Escape');
  await until(`window.__rpg.trial.ui.top === 'choose'`, 'menu after callings');

  // the first fight: look at a skill, wait, defend, then Auto
  await key('ArrowUp', 'ArrowUp', 'ArrowUp', 'Enter');
  await until(MENU, 'first turn');
  await sleep(300);
  await shot('5-battle');
  await key('ArrowDown', 'Enter');
  await sleep(200);
  await shot('6-skills');
  await key('Enter');
  await sleep(200);
  await shot('7-target');
  await key('Enter');
  await until(MENU, 'a turn after a skill');
  const who = await page.evaluate(() => { const b = (window as any).__rpg.battle.b; return { turn: b.turn, waited: b.heroes.filter((x: any) => x.waited).length }; });
  await key('ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
  await until(`window.__rpg.battle.b.turn > ${who.turn} || window.__rpg.battle.b.heroes.some(h => h.waited)`, 'Wait');
  await until(`${MENU}`, 'a turn after waiting');
  // Auto by touch, on its button
  const auto = await page.evaluate(() => (window as any).__rpg.battle.buttons.find((b: any) => b.id === 'auto').r);
  await tapGame(page, auto.x + auto.w / 2, auto.y + auto.h / 2);
  await until(`window.__rpg.battle.b.over`, 'Auto to finish the pack', 90_000);
  await until(`window.__rpg.battle.ui.top === 'say'`, 'victory line');
  await sleep(1200);
  await key('Enter', 'Enter');
  await until(`${SCENE('trial')} && !${SCENE('dial')} && window.__rpg.trial.ui.top === 'choose'`, 'back to the menu');

  // the boss, all out, to the end whichever way it goes
  await key('ArrowDown', 'ArrowDown', 'Enter');
  await sleep(1500);
  await key('Enter', 'Enter', 'Enter', 'Enter');
  await until(MENU, 'boss: first turn');
  await sleep(400);
  await shot('8-boss');
  const all = await page.evaluate(() => (window as any).__rpg.battle.buttons.find((b: any) => b.id === 'allout').r);
  await tapGame(page, all.x + all.w / 2, all.y + all.h / 2);
  await until(`window.__rpg.battle.shown.foe[0].charging`, 'the boss to wind up', 90_000);
  await sleep(500);
  await shot('9-windup');
  await until(`window.__rpg.battle.b.over`, 'the boss fight to end', 240_000);
  await until(`window.__rpg.battle.ui.top === 'say'`, 'last line', 30_000);

  const kept = await page.evaluate(() => localStorage.getItem('dawnshard.save.v1'));
  if (kept !== '{"keep":"me"}') fail('the first game\'s save was touched');
  if (errors.length) fail(`page errors:\n${errors.join('\n')}`);
  console.log('noon: ok');
} catch (e) {
  await page.screenshot({ path: path.join(SHOTS, 'noon-fail.png') });
  console.error(e, errors);
  process.exitCode = 1;
} finally {
  await browser.close();
  srv.close();
}
