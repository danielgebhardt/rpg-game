/**
 * Tapped walks go round people who stroll about: across Brindle with someone in the way, with someone who steps in the
 * way halfway, up to a person who strolls, and past someone who shuts the only way.
 * Usage: npm run build && npx tsx e2e/walkround.ts [--shots]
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
type P = { x: number; y: number };
const top = () => page.evaluate(() => (window as any).__rpg.world?.ui?.top as string | undefined);
const key = async (k: string) => {
  await page.keyboard.press(k);
  await sleep(160);
};
const me = () => page.evaluate(() => { const p = (window as any).__rpg.world.player; return { x: p.x, y: p.y } as P; });
/** Puts the party on a tile of Brindle, everyone who strolls far off and still, and the farmer on `who`. */
const setUp = async (from: P, who: P) => {
  await page.evaluate(([f]) => { void (window as any).__rpg.world.warp('brindle', f.x, f.y, 'down'); }, [from] as const);
  await sleep(1300);
  for (let i = 0; i < 20 && (await top()); i++) await key('z');
  await page.evaluate(() => { for (const n of (window as any).__rpg.world.npcs) n.nextWander = Infinity; });
  await stand(who);
};
const stand = (at: P) =>
  page.evaluate((at) => {
    const n = (window as any).__rpg.world.npcs.find((n: any) => n.def.id === 'farmer');
    Object.assign(n, { x: at.x, y: at.y, homeX: at.x, homeY: at.y });
    n.spr.setPosition(at.x * 16 + 8, at.y * 16 + 16);
    (window as any).__rpg.world.syncWalker(n);
  }, at);
/** Taps a map tile on the screen, as a thumb does. */
const tap = async (t: P) => {
  const p = await page.evaluate((t) => { const c = (window as any).__rpg.world.cameras.main; return { x: t.x * 16 + 8 - c.worldView.x, y: t.y * 16 + 8 - c.worldView.y }; }, t);
  await tapGame(page, p.x, p.y);
};
const reaches = async (what: string, to: P, ms = 7000) => {
  const ok = await page.waitForFunction((to) => { const w = (window as any).__rpg.world; return w.player.x === to.x && w.player.y === to.y && !w.moving; }, to, { timeout: ms }).then(() => true, () => false);
  const at = await me();
  if (ok) console.log('ok:', what);
  else fail(`${what}: stopped at ${at.x},${at.y}, not ${to.x},${to.y}`);
};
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
  for (let i = 0; i < 40 && (await top()); i++) await key('z');

  await setUp({ x: 14, y: 14 }, { x: 9, y: 7 });
  // a straight stretch of open ground, with room on one side at least
  const row = await page.evaluate(() => {
    const w = (window as any).__rpg.world;
    for (let y = 5; y < 19; y++)
      for (let x = 3; x < 20; x++) if ([0, 1, 2, 3, 4, 5].every((i) => [y, y + 1].every((v) => w.passable(x + i, v) && !w.npcAt(x + i, v) && !w.warpAt(x + i, v)))) return { x, y };
    return null;
  });
  if (!row) throw new Error('no open stretch in Brindle');
  const at = (i: number) => ({ x: row.x + i, y: row.y });

  await setUp(at(0), at(3));
  await tap(at(5));
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'walkround.png') });
  await reaches('round someone standing in the way', at(5));

  await setUp(at(0), { x: row.x, y: row.y + 8 });
  await tap(at(5));
  await sleep(250);
  await stand(at(4));
  await reaches('round someone who steps in the way', at(5));

  await setUp(at(0), at(4));
  await tap(at(4));
  // may set off again at once: they must wait for the party
  await page.evaluate(() => { for (const n of (window as any).__rpg.world.npcs) if (n.def.id === 'farmer') n.nextWander = 0; });
  const talked = await page.waitForFunction(() => (window as any).__rpg.world.ui.top, null, { timeout: 5000 }).then(() => true, () => false);
  if (talked) console.log('ok: up to someone and talks');
  else fail('tapping someone who strolls about never started the talk');
  for (let i = 0; i < 20 && (await top()); i++) await key('z');

  // walls either side: they step out of the way
  await setUp(at(0), at(2));
  await page.evaluate((r) => {
    const w = (window as any).__rpg.world;
    for (let i = -1; i < 5; i++) for (const dy of [-1, 1]) w.cells[r.y + dy][r.x + i] = { ...w.cells[r.y + dy][r.x + i], solid: true };
    w.cells[r.y][r.x - 1] = { ...w.cells[r.y][r.x - 1], solid: true };
  }, row);
  await tap(at(5));
  await reaches('past someone who shuts the only way', at(5));

  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
} finally {
  await browser.close();
  close();
}
console.log(process.exitCode ? 'walkround: FAILED' : 'walkround: ok');
