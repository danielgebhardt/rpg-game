/**
 * Shops on a phone: one tap on an item only shows it (who it suits, and whether you can afford it);
 * tapping it again asks before buying gear. The Sell list has a tab per kind of item and stays where it was after a sale. Usage: npm run build && npx tsx e2e/shop.ts [--shots]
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
const gold = () => page.evaluate(() => (window as any).__rpg.world.ctx().st.gold as number);
const vests = () => page.evaluate(() => ((window as any).__rpg.world.ctx().st.inv.leather ?? 0) + ((window as any).__rpg.world.ctx().st.party as any[]).filter((h) => h.equip.armor === 'leather').length);
const top = () => page.evaluate(() => (window as any).__rpg.world.ui.top as string | undefined);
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
  for (let i = 0; i < 10; i++) { await page.keyboard.press('z'); await sleep(250); }
  await page.evaluate(() => { const s = (window as any).__rpg.world.ctx().st; s.gold = 150; (window as any).__noEnc = true; });
  await page.evaluate(() => void (window as any).__rpg.world.runScript('smith'));
  // past the greeting to Buy / Sell / Leave, then Buy
  for (let i = 0; i < 10 && (await top()) !== 'choose'; i++) { await page.keyboard.press('z'); await sleep(300); }
  await page.keyboard.press('z');
  await sleep(500);
  // the Leather Vest row: list starts at y=36, rows of 16, window padding 6; it's the 5th item
  const ui = await page.evaluate(() => { const u = (window as any).__rpg.world.ui; return { x: u.panelX }; });
  const rowY = 36 + 6 + 4 * 16 + 8;
  const g0 = await gold();
  await tapGame(page, ui.x + 40, rowY);
  await sleep(500);
  await shot('shop-01-one-tap');
  if ((await gold()) !== g0 || (await vests()) !== 0) fail('one tap bought the vest');
  else console.log('ok: one tap only shows the item');
  await tapGame(page, ui.x + 40, rowY);
  await sleep(500);
  await shot('shop-02-confirm');
  if ((await gold()) !== g0) fail('the second tap bought without asking');
  else console.log('ok: tapping again asks before buying gear');
  await page.keyboard.press('z'); // Buy for 120 G
  await sleep(500);
  if ((await gold()) !== g0 - 120) fail(`confirming did not buy (gold ${await gold()})`);
  else console.log('ok: confirming buys it, then offers to equip');
  // selling: a bag full of old gear, in tabs, and the list stays put after each sale
  for (let i = 0; i < 10 && (await page.evaluate(() => (window as any).__rpg.world.ui.busy)); i++) { await page.keyboard.press('x'); await sleep(300); }
  // 22 weapons and one kind of herb
  const weapons = ['shortsword', 'bronzesword', 'steelsword', 'runeblade', 'oakstaff', 'ashstaff', 'moonstaff', 'club', 'ironmace', 'holymace', 'knife', 'dirk', 'fang', 'mithrilsword', 'sorcstaff', 'runemace', 'nightfang', 'duskbane', 'lanternstaff', 'morningstar', 'moonfang', 'frostbrand'];
  await page.evaluate((ids) => { (window as any).__rpg.world.ctx().st.inv = Object.fromEntries([['herb', 3], ...ids.map((i) => [i, 1])]); }, weapons);
  const inv = () => page.evaluate(() => Object.keys((window as any).__rpg.world.ctx().st.inv));
  await page.evaluate(() => void (window as any).__rpg.world.runScript('smith'));
  for (let i = 0; i < 10 && (await top()) !== 'choose'; i++) { await page.keyboard.press('z'); await sleep(300); }
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('z');
  await sleep(400);
  await shot('shop-03-sell-items');
  const panelW = await page.evaluate(() => (window as any).__rpg.world.ui.panelW as number);
  await tapGame(page, ui.x + panelW * 0.375, 42); // the Weapons tab
  await sleep(400);
  // a page down (rows 10 to 18 of the list show), then the same spot on the screen is sold three times
  const listY = 32 + 20 + 6;
  await tapGame(page, ui.x + 60, listY + 9 * 16 + 2);
  await sleep(300);
  const spot = () => tapGame(page, ui.x + 40, listY + 3 * 16 + 8);
  await spot();
  await sleep(300);
  await shot('shop-04-sell-weapons');
  const sold: string[] = [];
  for (let n = 0; n < 3; n++) {
    const before = await inv();
    await spot();
    await sleep(400);
    await page.keyboard.press('z'); // Sell for ... G
    await sleep(400);
    const after = await inv();
    sold.push(...before.filter((i) => !after.includes(i)));
  }
  await shot('shop-05-sold-three');
  // neighbours, if the list stayed where it was
  if (sold.join() !== weapons.slice(12, 15).join()) fail(`the list moved between sales: sold ${sold}, wanted ${weapons.slice(12, 15)}`);
  else console.log('ok: the sell list has tabs and stays put after a sale');
  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
