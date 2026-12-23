/**
 * Doors into side rooms on dark floors stand out: the Lamp Store's is lit, marked and named, a tap on it leads in, and
 * the nursery's gets its mark the moment its bars open.
 * Usage: npm run build && npx tsx e2e/sidedoors.ts [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame } from './lib.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const { url, close } = await serve();
const { browser, page, errors } = await phone();
const shot = async (name: string) => SHOTS && page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
const ok = (cond: boolean, msg: string) => {
  if (cond) return console.log('ok:', msg);
  console.error('FAIL:', msg);
  process.exitCode = 1;
};
const map = () => page.evaluate(() => (window as any).__rpg.world.ctx().st.map as string);
const names = () => page.evaluate(() => (window as any).__rpg.world.sideDoorMarks.filter((m: any) => m.arrow.visible && m.label.visible).map((m: any) => m.label.text).join());
const warp = async (m: string, x: number, y: number) => {
  await page.evaluate(([m, x, y]) => (window as any).__rpg.world.warp(m, x, y, 'up'), [m, x, y] as const);
  for (let i = 0; i < 40 && (await map()) !== m; i++) await sleep(100);
  await sleep(1300);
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
  await sleep(1500);
  for (let i = 0; i < 40 && (await page.evaluate(() => (window as any).__rpg.world.ui.busy as boolean)); i++) { await page.keyboard.press('z'); await sleep(250); }
  await page.evaluate(() => {
    const r = (window as any).__rpg;
    (window as any).__noEnc = true;
    const s = r.world.ctx().st;
    s.party = ['kael', 'lyra', 'tobin', 'vex'].map((id: string) => r.newHero(id, 37));
    s.flags.push('met_elder', 'lamps_seen', 'lamp_a', 'lamp_b', 'lamp_c', 'upper_seen');
  });
  await warp('dk2', 25, 17);
  await shot('sidedoor-lampstore');
  ok((await names()) === 'Lamp Store', 'the Lamp Store door is marked and named from across the room');
  await warp('dk2', 27, 14);
  const at = await page.evaluate(() => { const c = (window as any).__rpg.world.cameras.main; return [28 * 16 + 8 - c.worldView.x, 10 * 16 + 8 - c.worldView.y]; });
  await tapGame(page, at[0], at[1]);
  for (let i = 0; i < 50 && (await map()) !== 'dk2s'; i++) await sleep(100);
  ok((await map()) === 'dk2s', 'a tap on the lit door leads into the store');
  await sleep(1300);
  await warp('manor_upper', 14, 6);
  ok((await names()) === '', 'a barred door has no mark');
  await page.evaluate(() => { const c = (window as any).__rpg.world.ctx(); c.st.flags.push('nursery_open'); c.refresh(); c.refresh(); });
  ok((await names()) === 'Nursery', 'the mark appears, once, as the bars open');
  await shot('sidedoor-nursery');
  ok(!errors.length, `no page errors ${errors.join(' | ')}`);
} finally {
  await browser.close();
  close();
}
