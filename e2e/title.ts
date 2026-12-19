/**
 * Title screen: big New Game / Continue buttons, and under them a card with the party, place and play time of
 * the save Continue loads. Tapping Continue loads that save. Usage: npm run build && npx tsx e2e/title.ts [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame } from './lib.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const { url, close } = await serve();
const { browser, page, errors } = await phone();
const fail = (m: string) => {
  console.error('FAIL:', m);
  process.exitCode = 1;
};
const titleUp = () => page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
try {
  await page.goto(url);
  await titleUp();
  const [W, H] = await page.evaluate(() => { const g = (window as any).__rpg.game; return [g.scale.gameSize.width, g.scale.gameSize.height]; });
  // start a game just to get a real state, then store it as a manual save in Cinder Hamlet with four heroes
  await tapGame(page, W / 2, H / 2);
  await sleep(500);
  await page.keyboard.press('z');
  await sleep(800);
  await page.keyboard.press('z');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  await sleep(1500);
  await page.evaluate(() => {
    const r = (window as any).__rpg;
    const st = r.world.ctx().st;
    st.party.forEach((h: any) => { h.level = 12; });
    st.party.push(r.newHero('lyra', 12), r.newHero('tobin', 11), r.newHero('vex', 12));
    st.playtime = 4 * 3600 + 17 * 60;
    st.map = 'cinder';
    localStorage.removeItem('dawnshard.autosave.v1');
    localStorage.setItem('dawnshard.save.v1', JSON.stringify({ ...st, savedAt: Date.now() }));
  });
  await page.reload();
  await titleUp();
  await tapGame(page, W / 2, H / 2);
  await sleep(1200);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'title-01-continue-card.png') });
  const texts = await page.evaluate(() => ((window as any).__rpg.title.children.list as any[]).filter((o) => o.type === 'BitmapText').map((o) => o.text as string));
  if (!texts.includes('Cinder Hamlet') || !texts.includes('4:17') || texts.filter((t) => t.startsWith('Lv')).length !== 4) fail(`the card is missing details: ${texts.join(' | ')}`);
  else console.log('ok: the card under Continue shows 4 heroes with levels, Cinder Hamlet and 4:17');
  // Continue is the second 26 px row of the menu at 60% height (window padding 6)
  const by = Math.round(H * 0.6);
  await tapGame(page, W / 2, by + 6 + 26 + 13);
  await sleep(300);
  await tapGame(page, W / 2, by + 6 + 26 + 13); // a second tap if the first only moved the cursor
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 }).catch(() => {});
  const map = await page.evaluate(() => (window as any).__rpg.game.scene.isActive('world') && (window as any).__rpg.world.ctx().st.map);
  if (map !== 'cinder') fail(`tapping Continue did not load the save (map ${map})`);
  else console.log('ok: tapping the Continue button loads that save');
  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
