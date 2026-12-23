/**
 * Bounty boards stand out: every board has its sprite, the "!" shows while there is a notice to take or a reward to
 * claim, and a tap on the board's top walks up and opens it.
 * Usage: npm run build && npx tsx e2e/boards.ts [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame } from './lib.ts';
import { MAPS } from '../src/data/maps.ts';
import { BOUNTIES, boardsOf } from '../src/data/bounties.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const { url, close } = await serve();
const { browser, page, errors } = await phone();
const ok = (cond: boolean, msg: string) => {
  if (cond) return console.log('ok:', msg);
  console.error('FAIL:', msg);
  process.exitCode = 1;
};
const warp = async (m: string, x: number, y: number) => {
  await page.evaluate(([m, x, y]) => (window as any).__rpg.world.warp(m, x, y, 'up'), [m, x, y] as const);
  await sleep(1300);
};
const calls = () => page.evaluate(() => ((window as any).__rpg.world.boards as any[]).map((b) => b.call.visible as boolean));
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
  await sleep(1500);
  for (let i = 0; i < 40 && (await top()); i++) { await page.keyboard.press('z'); await sleep(250); }
  await page.evaluate(() => {
    const r = (window as any).__rpg;
    (window as any).__noEnc = true;
    const s = r.world.ctx().st;
    s.party = ['kael', 'lyra', 'tobin', 'vex'].map((id: string) => r.newHero(id, 37));
    s.flags.push('met_elder', 'tut_bounty', 'cinder_met', 'met_greyfen', 'long_night', 'siege_seen', 'lantern_met', 'hearth_met', 'tidewell_met', 'cullet_met', 'candle_met', 'chapter8_done', 'ch9_start', 'ch10_start', 'vigil_seen');
  });
  for (const m of Object.values(MAPS))
    for (const b of boardsOf(m)) {
      await warp(m.id, b.x, b.y + 1);
      for (let i = 0; i < 40 && (await top()); i++) { await page.keyboard.press('z'); await sleep(200); }
      ok((await calls()).join() === 'true', `${m.id}'s board stands there and calls`);
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `board-${m.id}.png`) });
    }
  // Lastlight: every notice taken, so nothing to call for
  const ids = BOUNTIES.filter((b) => b.board === 'lastlight').map((b) => b.id);
  const b = boardsOf(MAPS.lastlight)[0];
  await page.evaluate((ids) => (window as any).__rpg.world.ctx().st.flags.push(...ids.map((i) => `bounty:${i}`)), ids);
  await warp('lastlight', b.x - 2, b.y + 3);
  ok((await calls()).join() === 'false', 'no "!" while every beast is still being hunted');
  await page.evaluate((id) => (window as any).__rpg.world.ctx().st.flags.push(`bounty_slain:${id}`), ids[0]);
  await warp('lastlight', b.x - 2, b.y + 3);
  ok((await calls()).join() === 'true', 'the "!" is back for a reward');
  // tap the roof, which stands over the tile behind the board
  const at = await page.evaluate(([x, y]) => { const c = (window as any).__rpg.world.cameras.main; return { x: x * 16 + 8 - c.worldView.x, y: y * 16 - 5 - c.worldView.y }; }, [b.x, b.y] as const);
  await tapGame(page, at.x, at.y);
  for (let i = 0; i < 30 && (await top()) !== 'choose'; i++) await sleep(150);
  ok((await top()) === 'choose', 'a tap on the board\'s roof walks up and opens it');
  const tint = (word: string) => page.evaluate((w) => (window as any).__rpg.world.children.list.find((o: any) => o.type === 'BitmapText' && o.text === w)?.tintTopLeft as number | undefined, word);
  const [hunting, claim] = [await tint('Hunting'), await tint('Claim!')];
  ok(!!hunting && !!claim && hunting !== claim && hunting !== 0xffffff, 'each status has a colour of its own');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'board-list.png') });
  await page.keyboard.press('z');
  await sleep(600);
  ok((await calls()).join() === 'false', 'the "!" goes as soon as the reward is claimed');
  ok(!errors.length, `no page errors ${errors.join(' | ')}`);
} finally {
  await browser.close();
  close();
}
