/**
 * Dungeon exits are easy to spot: each dungeon's way out shows the exit marker, and walking through it
 * still leads back to the world map. Usage: npm run build && npx tsx e2e/exits.ts [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame } from './lib.ts';
import { MAPS } from '../src/data/maps.ts';
import { cellAt, exitGroups } from '../src/world/legend.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const { url, close } = await serve();
const { browser, page, errors } = await phone();
const shot = async (name: string) => SHOTS && page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
const fail = (m: string) => {
  console.error('FAIL:', m);
  process.exitCode = 1;
};
const ok = (cond: boolean, good: string, bad: string) => (cond ? console.log('ok:', good) : fail(bad));
const ev = <T>(f: () => T) => page.evaluate(f);
const key = async (k: string, ms = 260) => {
  await page.keyboard.press(k);
  await sleep(ms);
};
const warp = async (m: string, x: number, y: number, dir = 'down') => {
  await page.evaluate(([m, x, y, d]) => (window as any).__rpg.world.warp(m, x, y, d), [m, x, y, dir] as const);
  await sleep(1100);
};
const st = () => ev(() => { const s = (window as any).__rpg.world.ctx().st; return { map: s.map as string, x: s.x as number, y: s.y as number }; });
const idle = () => ev(() => { const r = (window as any).__rpg; return r.game.scene.isActive('world') && !r.game.scene.isActive('battle') && !r.world.busy && !r.world.ui.busy && !r.world.moving && !r.world.path.length; });
const settle = async (max = 200) => {
  for (let i = 0; i < max; i++) {
    if (await idle()) return true;
    await key('z', 220);
  }
  return false;
};

const KEY = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' } as const;
const STEP = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
// every dungeon and room with a way out: start a few steps inside its first exit and walk out
const CASES = Object.values(MAPS).flatMap((m) => {
  const g = exitGroups(m, new Set())[0];
  if (!g) return [];
  const [dx, dy] = STEP[g.dir];
  const c = g.cells[0];
  // one step inside (further in, story triggers such as the chapel's can stop the walk)
  if (cellAt(m, c.x - dx, c.y - dy, new Set()).solid) return [];
  return [{ map: m.id, x: c.x - dx, y: c.y - dy, dir: g.dir, groups: exitGroups(m, new Set()).length, to: m.exit!.to }];
});

try {
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await ev(() => { const g = (window as any).__rpg.game; return [g.scale.gameSize.width, g.scale.gameSize.height]; });
  await tapGame(page, W / 2, H / 2);
  await sleep(500);
  await key('z', 800);
  await key('z');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  await settle();
  await ev(() => {
    (window as any).__noEnc = true;
    (window as any).__rpg.world.ctx().st.flags.push('met_elder', 'pass_open', 'tut_tide', 'tut_attune');
  });
  ok(CASES.length >= 10, `${CASES.length} dungeons and rooms have a marked way out`, `only ${CASES.length} maps have a marked way out`);
  for (const { map, x, y, dir, groups, to } of CASES) {
    // the houses of chapter 10's Brindle only open onto it while that chapter runs
    await page.evaluate((on) => {
      const s = (window as any).__rpg.world.ctx().st;
      s.flags = s.flags.filter((f: string) => f !== 'ch10_start' && f !== 'vigil_seen');
      if (on) s.flags.push('ch10_start', 'vigil_seen');
    }, map.startsWith('vg_'));
    await warp(map, x, y, dir);
    await settle();
    await shot(`exit-${map}`);
    const marks = await ev(() => (window as any).__rpg.world.exitMarks.filter((m: any) => m.arrow.visible && m.glow.visible).length as number);
    ok(marks === groups, `${map} shows ${marks} exit marker(s)`, `${map} shows ${marks} exit markers, expected ${groups}`);
    // hold the key until the map changes
    await page.keyboard.down(KEY[dir]);
    for (let i = 0; i < 30 && (await st()).map === map; i++) await sleep(100);
    await page.keyboard.up(KEY[dir]);
    await sleep(900);
    ok((await st()).map === to, `walking out of ${map} reaches ${to}`, `in ${(await st()).map} after walking out of ${map}, expected ${to}`);
  }
  ok(errors.length === 0, 'no page errors', `page errors: ${errors.join(' | ')}`);
} finally {
  await browser.close();
  close();
}
