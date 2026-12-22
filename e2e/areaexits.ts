/**
 * Ways from a village into the next area are marked: Lanternrest's west road shows the arrow and a signpost
 * naming Thornveil Wood, the wood is on the world map once visited, and both lead where they say.
 * Usage: npm run build && npx tsx e2e/areaexits.ts [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame } from './lib.ts';
import { MAPS } from '../src/data/maps.ts';
import { areaExits, areaName } from '../src/world/legend.ts';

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
const st = () => page.evaluate(() => { const s = (window as any).__rpg.world.ctx().st; return { map: s.map as string, x: s.x as number, y: s.y as number }; });
const warp = async (m: string, x: number, y: number, dir: string) => {
  await page.evaluate(([m, x, y, d]) => (window as any).__rpg.world.warp(m, x, y, d), [m, x, y, dir] as const);
  await sleep(1200);
};
const labels = () => page.evaluate(() => (window as any).__rpg.world.areaLabels.map((t: any) => t.text) as string[]);
/** hold a key until the map changes */
const walk = async (k: string) => {
  const from = (await st()).map;
  await page.keyboard.down(k);
  for (let i = 0; i < 40 && (await st()).map === from; i++) await sleep(100);
  await page.keyboard.up(k);
  await sleep(1100);
  return (await st()).map;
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
  await page.evaluate(() => {
    const r = (window as any).__rpg;
    (window as any).__noEnc = true;
    const s = r.world.ctx().st;
    s.party = ['kael', 'lyra', 'tobin', 'vex'].map((id: string) => r.newHero(id, 27));
    s.flags.push('met_elder', 'pass_open', 'ch5_start', 'long_night', 'siege_seen', 'shards_taken', 'thornveil_seen', 'lantern_met', 'beat_sable', 'chapter5_done', 'frostmarch_seen', 'hearth_met', 'tidewell_met', 'saltmere_seen', 'archive_open');
  });
  for (let i = 0; i < 60; i++) {
    if (!(await page.evaluate(() => { const w = (window as any).__rpg.world; return w.busy || w.ui.busy; }))) break;
    await page.keyboard.press('z');
    await sleep(200);
  }

  // every map: the marks and name plates are all there
  for (const m of Object.values(MAPS)) {
    const want = areaExits(m, new Set(['thornveil_seen', 'archive_open']));
    // (Brindle's siege map can't be entered any more once Sable has fallen)
    if (!want.length || m.id === 'brindle_siege') continue;
    for (const [i, a] of want.entries()) {
      const c = a.cells[0];
      const [dx, dy] = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[a.dir];
      await warp(m.id, c.x + dx, c.y + dy, a.dir);
      await shot(`area-${m.id}-${a.to}`);
      if (i) continue;
      const got = await labels();
      const marks = await page.evaluate(() => (window as any).__rpg.world.exitMarks.length as number);
      ok(marks === want.length && got.length === want.length, `${m.id} marks ${marks} way(s) out: ${got.join(', ')}`);
      ok(want.every((a, i) => got[i] === (a.to === 'brindle_siege' ? 'Brindle' : areaName(MAPS[a.to]))), `${m.id}'s signs name the right places`);
    }
  }

  // read Lanternrest's sign by tapping it, then follow it
  await warp('lanternrest', 3, 9, 'left');
  await shot('area-lanternrest');
  const at = await page.evaluate(() => { const c = (window as any).__rpg.world.cameras.main; return [8 - c.worldView.x, 8 * 16 + 8 - c.worldView.y]; });
  await tapGame(page, at[0], at[1]);
  await sleep(1500);
  await shot('area-sign-read');
  ok(await page.evaluate(() => (window as any).__rpg.world.ui.busy as boolean), 'tapping the signpost reads it');
  for (let i = 0; i < 6 && (await page.evaluate(() => (window as any).__rpg.world.ui.busy as boolean)); i++) {
    await page.keyboard.press('z');
    await sleep(250);
  }
  await warp('lanternrest', 2, 9, 'left');
  ok((await walk('ArrowLeft')) === 'thornveil', 'the marked road leads into Thornveil Wood');

  // the wood's own ways out: south to the world map, back in by its icon, west to the freed Brindle
  await warp('thornveil', 18, 16, 'down');
  ok((await walk('ArrowDown')) === 'world', 'the south path comes out on the world map');
  await shot('area-world-thornveil');
  await warp('world', 13, 15, 'up');
  await shot('area-world-icon');
  await warp('world', 15, 14, 'up');
  ok((await walk('ArrowUp')) === 'thornveil', 'the wood on the world map leads back in');
  await warp('thornveil', 2, 10, 'left');
  ok((await walk('ArrowLeft')) === 'brindle', 'the west road comes out in Brindle once Sable has fallen');
  ok(errors.length === 0, `no page errors ${errors.join(' | ')}`);
} finally {
  await browser.close();
  close();
}
