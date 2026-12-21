/**
 * Arrival scenes play the moment a map is entered, not on a tile you can walk around (Gullsnest Cove's
 * opening lines used to fire on the way out). Walk into the cove from the world map and check the scene
 * plays straight away, then walk back out and check nothing plays.
 * Usage: npm run build && npx tsx e2e/arrivals.ts [--shots]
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
const top = () => page.evaluate(() => (window as any).__rpg.world?.ui?.top as string | undefined);
const st = () => page.evaluate(() => { const s = (window as any).__rpg.world.ctx().st; return { map: s.map as string, x: s.x as number, y: s.y as number, flags: s.flags as string[] }; });
const key = async (k: string, n = 1) => {
  for (let i = 0; i < n; i++) {
    await page.keyboard.press(k);
    await sleep(160);
  }
};
/** hold an arrow key for one step */
const step = async (k: string, n = 1) => {
  for (let i = 0; i < n; i++) {
    await page.keyboard.down(k);
    await sleep(110);
    await page.keyboard.up(k);
    await sleep(350);
  }
};
const onMap = (id: string) => page.waitForFunction((id) => (window as any).__rpg.world?.ctx().st.map === id, id, { timeout: 5000 });
try {
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await page.evaluate(() => { const g = (window as any).__rpg.game; return [g.scale.gameSize.width, g.scale.gameSize.height]; });
  await tapGame(page, W / 2, H / 2);
  await sleep(500);
  await key('z');
  await sleep(700);
  await key('z');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  await page.evaluate(() => {
    const r = (window as any).__rpg;
    (window as any).__noEnc = true;
    const s = r.world.ctx().st;
    s.party = ['kael', 'tobin', 'lyra', 'vex'].map((id: string) => r.newHero(id, 20));
    s.flags.push('cove_quest');
  });
  for (let i = 0; i < 40 && (await top()); i++) await key('z');

  // stand below the cove's mouth on the world map and walk in
  await page.evaluate(() => { void (window as any).__rpg.world.warp('world', 70, 21, 'up'); });
  await onMap('world');
  await sleep(900);
  await step('ArrowUp');
  await onMap('cove1');
  await sleep(900);
  const t = await top();
  const s1 = await st();
  await shot('arrive-01-cove');
  if (!t) fail('no scene on entering Gullsnest Cove');
  else if (!s1.flags.includes('cove_entered')) fail('cove_entered not set on arrival');
  else console.log(`ok: Gullsnest Cove's opening plays on arrival (${s1.x},${s1.y})`);
  for (let i = 0; i < 20 && (await top()); i++) await key('z');

  // wander up the left side and back out (the old trigger tiles sat just inside the mouth), then come back
  await step('ArrowLeft');
  await step('ArrowUp', 2);
  await step('ArrowDown', 2);
  await step('ArrowRight');
  await step('ArrowDown');
  await sleep(300);
  if (await top()) fail('a scene played on the way out');
  await onMap('world').catch(() => {});
  const s2 = await st();
  if (s2.map !== 'world') fail(`expected to leave the cove, on ${s2.map} at ${s2.x},${s2.y}`);
  else console.log('ok: left the cove with no scene');
  await step('ArrowUp');
  await onMap('cove1');
  await sleep(900);
  if (await top()) fail('the opening played a second time');
  else console.log('ok: no repeat on coming back');
  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  await close();
}
