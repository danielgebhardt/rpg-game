/**
 * Smoke test in a phone-sized Chromium: title -> new game -> the Elder's scene (Lyra joins) ->
 * the field menu -> a battle fought to the end with the keyboard. Fails on any page error.
 * Usage: npm run build && npx tsx e2e/play.ts [--shots]   (screenshots go to e2e/shots/)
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
try {
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await page.evaluate(() => {
    const g = (window as any).__rpg.game;
    return [g.scale.gameSize.width, g.scale.gameSize.height];
  });
  await shot('01-title');
  await tapGame(page, W / 2, H / 2);
  await sleep(500);
  await page.keyboard.press('z'); // New Game
  await sleep(800);
  await page.keyboard.press('z'); // skip the prologue
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  await sleep(1200);
  await shot('02-intro');
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('z');
    await sleep(300);
  }
  // to the Elder's house; the scene triggers on the carpet
  await page.evaluate(() => {
    (window as any).__noEnc = true;
    (window as any).__rpg.world.warp('elder_house', 5, 7, 'up');
  });
  await sleep(1000);
  await page.keyboard.down('ArrowUp');
  await sleep(250);
  await page.keyboard.up('ArrowUp');
  await sleep(800);
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('z');
    await sleep(250);
  }
  const party = await page.evaluate(() => (window as any).__rpg.world.ctx().st.party.length);
  if (party !== 2) fail(`expected Lyra to join, party size ${party}`);
  else console.log('ok: the Elder\'s scene ran and Lyra joined');
  await tapGame(page, W - 14, 14);
  await sleep(500);
  await shot('03-menu');
  await page.keyboard.press('Escape');
  await sleep(300);
  // two fights in a row, all attacks: the battle scene is reused, so the second one checks that
  // nothing from the first (status rows, views) leaks into it
  const fight = async (troop: string, n: number) => {
    await page.evaluate((t) => {
      const st = (window as any).__rpg.world.ctx().st;
      for (const h of st.party) h.hp = 999; // full health (clamped by the battle) so the fight is about the flow
      void (window as any).__rpg.world.battle(t);
    }, troop);
    await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 5000 });
    await sleep(1500);
    if (n === 1) await shot('04-battle');
    for (let i = 0; i < 150; i++) {
      await page.keyboard.press('z');
      await sleep(200);
      const back = await page.evaluate(() => (window as any).__rpg.game.scene.isActive('world') && !(window as any).__rpg.game.scene.isActive('battle'));
      if (back) break;
    }
    const won = await page.evaluate(() => (window as any).__rpg.game.scene.isActive('world') && !(window as any).__rpg.game.scene.isActive('battle'));
    if (!won) {
      await shot(`fail-battle-${n}`);
      fail(`battle ${n} (${troop}) did not end back on the map`);
    } else console.log(`ok: battle ${n} (${troop}) was fought and won`);
  };
  await fight('f1', 1);
  await fight('c3', 2);
  // the map still takes input after battles
  const pos = () => page.evaluate(() => { const st = (window as any).__rpg.world.ctx().st; return `${st.map}:${st.x},${st.y}`; });
  const before = await pos();
  for (const k of ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft']) {
    await page.keyboard.down(k);
    await sleep(400);
    await page.keyboard.up(k);
    await sleep(200);
  }
  const moved = (await pos()) !== before;
  await tapGame(page, W / 2, H / 2 - 40);
  await sleep(1200);
  if (!moved && (await pos()) === before) fail('the hero could not move after the battles');
  else console.log('ok: the map takes input after battles');
  // the Ember Shard: once taken, the crystal is gone and only its stone is left (also after reloading the map)
  await page.evaluate(() => {
    const w = (window as any).__rpg.world;
    w.ctx().st.flags.push('beat_mossback');
    w.warp('cave2', 12, 5, 'up');
  });
  await sleep(1200);
  await page.keyboard.press('z');
  await sleep(600);
  // read to the end of the scene (and no further, or the empty stone is examined)
  for (let i = 0; i < 40 && (await page.evaluate(() => (window as any).__rpg.world.busy)); i++) {
    await page.keyboard.press('z');
    await sleep(300);
  }
  await shot('05-shard-taken');
  const shardTile = () => page.evaluate(() => (window as any).__rpg.world.cells[4][12].obj);
  const t1 = await shardTile();
  await page.evaluate(() => (window as any).__rpg.world.warp('cave2', 12, 5, 'up'));
  await sleep(1200);
  const t2 = await shardTile();
  const gotShard = await page.evaluate(() => (window as any).__rpg.world.ctx().st.flags.includes('shard1'));
  if (!gotShard || t1 !== 'pedestal' || t2 !== 'pedestal') fail(`shard pickup: flag ${gotShard}, tile after ${t1}, after reload ${t2}`);
  else console.log('ok: the Ember Shard leaves an empty stone behind');
  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
} finally {
  await browser.close();
  close();
}
