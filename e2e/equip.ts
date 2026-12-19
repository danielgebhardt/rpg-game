/**
 * Equip menu on a phone: one tap on an accessory only shows how it compares (nothing is equipped);
 * tapping the same row again equips it. Usage: npm run build && npx tsx e2e/equip.ts [--shots]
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
const acc = () => page.evaluate(() => (window as any).__rpg.world.ctx().st.party[0].equip.accessory as string | undefined);
const press = async (k: string, n = 1) => { for (let i = 0; i < n; i++) { await page.keyboard.press(k); await sleep(250); } };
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
  // through the opening dialogue (it starts a moment after the map appears)
  await sleep(1000);
  for (let i = 0; i < 30 && (await top()); i++) { await page.keyboard.press('z'); await sleep(250); }
  await sleep(500);
  for (let i = 0; i < 30 && (await top()); i++) { await page.keyboard.press('z'); await sleep(250); }
  await page.evaluate(() => {
    (window as any).__noEnc = true;
    const st = (window as any).__rpg.world.ctx().st;
    st.inv.charm = 1;
    st.inv.bracer = 1;
    st.party[0].equip.accessory = undefined;
  });
  // field menu > Equip (row 2) > first hero > Accessory (row 2)
  await page.keyboard.press('m');
  for (let i = 0; i < 10 && (await top()) !== 'choose'; i++) await sleep(150);
  await sleep(300);
  await press('ArrowDown', 2);
  await press('z');
  await sleep(300);
  await press('z'); // first hero
  await sleep(300);
  await press('ArrowDown', 2);
  await press('z');
  await sleep(500);
  // the item list sits under the slot menu: menu y + 10, a title row, padding 6, rows 16 tall
  const { x, n } = await page.evaluate(() => ({ x: (window as any).__rpg.world.ui.panelX as number, n: (window as any).__rpg.world.ctx().st.party.length as number }));
  const menuY = 34 + n * 30 + 10 + 4;
  const listTop = menuY + 10 + 6 + 12 + 2;
  const rowY = (i: number) => listTop + i * 16 + 8;
  // rows: (Remove), then the accessories in inventory order; find the Swift Charm row
  const order = await page.evaluate(() => Object.keys((window as any).__rpg.world.ctx().st.inv).filter((i) => i === 'charm' || i === 'bracer'));
  const ci = 1 + order.indexOf('charm');
  await tapGame(page, x + 40, rowY(ci));
  await sleep(400);
  await shot('equip-01-one-tap');
  if ((await acc()) !== undefined) fail(`one tap equipped ${await acc()}`);
  else console.log('ok: one tap only shows the comparison');
  if ((await top()) !== 'choose') fail('the list closed after one tap');
  await tapGame(page, x + 40, rowY(ci));
  await sleep(400);
  if ((await acc()) !== 'charm') fail(`the second tap did not equip the charm (got ${await acc()})`);
  else console.log('ok: tapping the same row again equips it');
  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
