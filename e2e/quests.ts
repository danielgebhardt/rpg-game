/**
 * Quests in the field menu: says there are none on a new game; with a side quest and bounties taken, lists them
 * (open first) and shows where to go for the one the cursor is on. Taps real rows on a phone-sized screen.
 * Usage: npm run build && npx tsx e2e/quests.ts [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame } from './lib.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const { url, close } = await serve();
const { browser, page, errors } = await phone();
const shot = async (name: string) => SHOTS && page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
const fail = (m: string) => {
  console.error('FAIL:', m);
  process.exitCode = 1;
};
const top = () => page.evaluate(() => (window as any).__rpg.world.ui.top as string | undefined);
const openMenu = async () => {
  await page.keyboard.press('m');
  for (let i = 0; i < 10 && (await top()) !== 'choose'; i++) await sleep(150);
  await sleep(300);
};
/** centre of main-menu row i (menu sits under the party cards: 30 px a card, rows 16 px tall) */
const rowAt = async (i: number) => {
  const { x, n } = await page.evaluate(() => ({ x: (window as any).__rpg.world.ui.panelX as number, n: (window as any).__rpg.world.ctx().st.party.length as number }));
  const menuY = 34 + n * 30 + 10 + 4;
  return { x: x + 30, y: menuY + 6 + i * 16 + 8 };
};
/** every bitmap text on screen that is visible */
const texts = () =>
  page.evaluate(() => {
    const w = (window as any).__rpg.world;
    return (w.children.list as any[]).filter((o) => o.type === 'BitmapText' && o.visible && o.text).map((o) => o.text as string);
  });
const closeMenu = async () => {
  for (let i = 0; i < 6 && (await top()); i++) {
    await page.keyboard.press('x');
    await sleep(250);
  }
};
try {
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await page.evaluate(() => { const g = (window as any).__rpg.game; return [g.scale.gameSize.width, g.scale.gameSize.height]; });
  await tapGame(page, W / 2, H / 2);
  await sleep(500);
  await page.keyboard.press('z');
  await sleep(800);
  await page.keyboard.press('z');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  // the opening talk can start a moment after the map: wait for it and click through
  await sleep(1500);
  for (let i = 0; i < 30 && (await top()); i++) { await page.keyboard.press('z'); await sleep(250); }
  await page.evaluate(() => { (window as any).__noEnc = true; });

  // a new game: Items, Skills, Equip, Shards, Status, Quests; nothing taken on yet
  await openMenu();
  const q = await rowAt(5);
  await tapGame(page, q.x, q.y);
  await sleep(500);
  const t0 = await texts();
  if (!t0.some((t) => /No quests yet/.test(t))) fail(`no "No quests yet" toast on a new game: ${JSON.stringify(t0)}`);
  else console.log('ok: a new game has no quests');
  await closeMenu();
  await sleep(2800); // let the toast fade

  // take on the grotto quest and three bounties (one hunting, one beaten, one paid)
  await page.evaluate(() => {
    const st = (window as any).__rpg.world.ctx().st;
    st.flags.push('grotto_quest', 'bounty:saltjaw', 'bounty:gravewing', 'bounty_slain:gravewing', 'bounty:smolder', 'bounty_slain:smolder', 'bounty_paid:smolder', 'barrow_quest');
  });
  await openMenu();
  await tapGame(page, q.x, q.y);
  await sleep(500);
  await shot('quests-01-log');
  let t = await texts();
  const want = ['Corin in the Grotto', "The Keeper's Lamp", 'Saltjaw', 'Gravewing', 'Old Smolder', 'Quests  4 open'];
  const missing = want.filter((w) => !t.includes(w));
  if (missing.length) fail(`log is missing ${missing.join(', ')}: ${JSON.stringify(t)}`);
  else console.log('ok: the log lists the quest and the taken bounties');
  if (!t.some((s) => /Gullcliff Grotto/.test(s))) fail('the first entry\'s step is not shown');
  else console.log('ok: the box below says where to go');
  // the party cards are hidden behind the log
  if (t.some((s) => s === 'Kael')) fail('party cards still showing under the log');

  // tap the Gravewing row (4th): its step says where to claim
  const lx = await page.evaluate(() => (window as any).__rpg.world.ui.panelX as number);
  await tapGame(page, lx + 40, 34 + 6 + 14 + 3 * 16 + 8);
  await sleep(400);
  await shot('quests-02-claim');
  t = await texts();
  if (!t.some((s) => /Claim the 800 G/.test(s))) fail(`tapping Gravewing did not show its claim step: ${JSON.stringify(t)}`);
  else console.log('ok: tapping a bounty shows where to claim it');

  await page.keyboard.press('x');
  await sleep(300);
  t = await texts();
  if (!t.includes('Kael') || (await top()) !== 'choose') fail('Back from Quests did not return to the menu with the party cards');
  else console.log('ok: Back returns to the menu');
  await closeMenu();
  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
