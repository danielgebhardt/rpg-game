/** The battle Back button: from a target, a skill list, and a hero's commands back to the previous hero. */
import { phone, serve, sleep, tapGame } from './lib.ts';
const { url, close } = await serve();
const { browser, page, errors } = await phone();
await page.goto(url);
await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
const [W, H] = await page.evaluate(() => { const g = (window as any).__rpg.game; return [g.scale.gameSize.width, g.scale.gameSize.height]; });
await tapGame(page, W / 2, H / 2); await sleep(500);
await page.keyboard.press('z'); await sleep(800); await page.keyboard.press('z');
await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
await sleep(1000);
for (let i = 0; i < 8; i++) { await page.keyboard.press('z'); await sleep(300); }
await page.evaluate(() => { (window as any).__noEnc = true; (window as any).__rpg.world.warp('elder_house', 5, 7, 'up'); });
await sleep(1000); await page.keyboard.down('ArrowUp'); await sleep(250); await page.keyboard.up('ArrowUp'); await sleep(800);
for (let i = 0; i < 30; i++) { await page.keyboard.press('z'); await sleep(250); }
await page.evaluate(() => { void (window as any).__rpg.world.battle('c6'); });
await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 5000 });
await sleep(1800);
await page.keyboard.press('z'); await sleep(400); // attack -> target
const r = await page.evaluate(() => (window as any).__rpg.game.scene.getScene('battle').backRect);
await tapGame(page, r.x + r.w / 2, r.y + r.h / 2); await sleep(400); // back to commands
await page.keyboard.press('z'); await sleep(300); await page.keyboard.press('z'); await sleep(400); // kael attacks
await page.keyboard.press('ArrowDown'); await page.keyboard.press('z'); await sleep(400); // lyra skill list
await tapGame(page, r.x + r.w / 2, r.y + r.h / 2); await sleep(400); // back from skills
await tapGame(page, r.x + r.w / 2, r.y + r.h / 2); await sleep(400); // back to kael
const active = await page.evaluate(() => (window as any).__rpg.game.scene.getScene('battle').activeHero);
if (active !== 0 || errors.length) {
  console.error('FAIL: back button', { active, errors });
  process.exitCode = 1;
} else console.log('ok: the battle Back button steps back through menus and heroes');
await browser.close(); close();
