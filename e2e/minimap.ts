/**
 * The small map in the corner (original 2D), and what goes with it: dungeons fill in and are remembered, a tap makes it
 * big, Settings turn it off; campfires call while there is a talk to have; followers don't pile up on the leader's tile;
 * M opens the menu with Caps Lock on. Fails on any page error.
 * Usage: npm run build && npx tsx e2e/minimap.ts [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { MAPS } from '../src/data/maps.ts';
import { campfiresOf } from '../src/data/bonds.ts';
import { phone, serve, sleep, tapGame } from './lib.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const { url, close } = await serve();
const { browser, page, errors } = await phone();
const shot = async (name: string) => SHOTS && page.screenshot({ path: path.join(SHOTS, `mini-${name}.png`) });
const ok = (cond: boolean, msg: string) => {
  if (cond) return console.log('ok:', msg);
  console.error('FAIL:', msg);
  process.exitCode = 1;
};
const top = () => page.evaluate(() => (window as any).__rpg.world.ui.top as string | undefined);
const clear = async () => {
  for (let i = 0; i < 60 && ((await top()) || (await page.evaluate(() => (window as any).__rpg.world.busy))); i++) {
    await page.keyboard.press('z');
    await sleep(200);
  }
};
const warp = async (m: string, x: number, y: number, dir = 'up') => {
  await page.evaluate(([m, x, y, d]) => (window as any).__rpg.world.warp(m, x, y, d), [m, x, y, dir] as const);
  await sleep(1300);
  await clear();
};
const mini = () => page.evaluate(() => { const m = (window as any).__rpg.world.mini; return { shown: m.shown as boolean, big: m.big as boolean, ...(m.box as { x: number; y: number; w: number; h: number }) }; });
const seen = (map: string) => page.evaluate((map) => ((window as any).__rpg.world.ctx().st.seen?.[map] ?? '') as string, map);
const count = (s: string) => [...s].reduce((n, c) => n + parseInt(c, 16).toString(2).replace(/0/g, '').length, 0);
const tapMini = async () => {
  const b = await mini();
  await tapGame(page, b.x + b.w / 2, b.y + b.h / 2);
  await sleep(250);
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
  await clear();
  await page.evaluate(() => {
    const r = (window as any).__rpg;
    (window as any).__noEnc = true;
    const s = r.world.ctx().st;
    s.party = ['kael', 'lyra', 'tobin', 'vex'].map((id: string) => r.newHero(id, 30));
    s.flags.push('met_elder', 'tut_bounty', 'tut_campfire');
  });

  // a town: all there, in the corner under the menu button
  await warp('brindle', 12, 12, 'down');
  let m = await mini();
  const btn = await page.evaluate(() => (window as any).__rpg.world.menuBtn.y + 10);
  ok(m.shown && !m.big && m.x + m.w <= W && m.y >= btn, `the map sits in the corner under the menu button (${JSON.stringify(m)})`);
  await shot('town');
  await tapMini();
  m = await mini();
  ok(m.big && m.x >= 0 && m.y >= 0 && m.x + m.w <= W && m.y + m.h <= H, 'a tap makes it big, all of it on the screen');
  await shot('town-big');
  const before = await page.evaluate(() => { const p = (window as any).__rpg.world.player; return `${p.x},${p.y}`; });
  await tapMini();
  await sleep(400);
  m = await mini();
  ok(!m.big && before === (await page.evaluate(() => { const p = (window as any).__rpg.world.player; return `${p.x},${p.y}`; })), 'another tap puts it back, and nobody walks');

  // the world
  await warp('world', 13, 22, 'down');
  await shot('world');
  await tapMini();
  await shot('world-big');
  await tapMini();

  // followers wait out of sight until they step off the leader's tile
  const visible = () => page.evaluate(() => ((window as any).__rpg.world.followers as any[]).filter((f) => f.spr.visible).length);
  const cave = Object.values(MAPS).find((x) => x.kind === 'cave' && campfiresOf(x).length && x.rows.length > 14)!;
  const fire = campfiresOf(cave)[0];
  const side = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([a, b]) => ({ x: fire.x + a, y: fire.y + b })).find((p) => cave.rows[p.y]?.[p.x] === '.')!;
  await warp(cave.id, side.x, side.y);
  ok((await visible()) === 0, 'on arriving only the leader shows');
  const first = count(await seen(cave.id));
  ok(first > 10, `the ground round the party is on the map (${first} tiles)`);
  await shot('cave');
  for (let i = 0; i < 24; i++) {
    await page.evaluate((i) => (window as any).__rpg.world.tryStep(['down', 'right', 'left', 'up'][Math.floor(i / 6)]), i);
    await sleep(260);
  }
  await clear();
  ok((await visible()) > 0, 'once they walk, the followers show');
  const then = count(await seen(cave.id));
  ok(then >= first, `walking fills the map in (${first}, then ${then})`);
  await warp('brindle', 12, 12, 'down');
  await warp(cave.id, side.x, side.y);
  ok(count(await seen(cave.id)) >= then, 'it is remembered');

  // campfires: a "!" while there is a talk to have
  const calls = () => page.evaluate(() => ((window as any).__rpg.world.fires as any[]).map((f) => f.call.visible as boolean).join());
  const all = Object.values(await import('../src/data/bonds.ts').then((b) => b.TALKS));
  await page.evaluate((f) => (window as any).__rpg.world.ctx().st.flags.push(...f), all.map((t) => t.after));
  await page.evaluate(() => (window as any).__rpg.world.refreshBoards());
  ok(/^true/.test(await calls()), 'a campfire calls while a talk is waiting');
  await shot('fire');
  await page.evaluate((f) => (window as any).__rpg.world.ctx().st.flags.push(...f), all.map((t) => `bond:${t.pair.join('-')}:${t.rank}`));
  await page.evaluate(() => (window as any).__rpg.world.refreshBoards());
  ok(/^false/.test(await calls()), 'and not once every talk is done');

  // M with Caps Lock, and the map goes with the menu
  await page.keyboard.press('Shift+M');
  await sleep(500);
  ok(!!(await top()) && !(await mini()).shown, 'M opens the menu with Caps Lock on, and the map steps aside');
  await page.keyboard.press('Escape');
  await sleep(500);
  ok((await mini()).shown, 'closing the menu brings it back');
  ok(errors.length === 0, `no page errors ${errors.join(' | ')}`);
} catch (e) {
  console.error('FAIL:', e);
  process.exitCode = 1;
} finally {
  await browser.close();
  await close();
}
process.exit();
