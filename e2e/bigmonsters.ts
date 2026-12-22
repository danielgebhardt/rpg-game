/**
 * Big monsters on the maps are as solid as they look: walk into Old Bellows from each side, then tap the top of it
 * and check the party walks up and the hunt starts (it used to be solid only at its feet).
 * Usage: npm run build && npx tsx e2e/bigmonsters.ts [--shots]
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
    s.flags.push('cove_quest', 'isle_shown', 'cullet_met', 'long_night', 'bounty:oldbellows');
  });
  for (let i = 0; i < 40 && (await top()); i++) await key('z');

  await page.evaluate(() => { void (window as any).__rpg.world.warp('world', 60, 14, 'up'); });
  await sleep(1300);
  const boss = await page.evaluate(() => {
    const n = (window as any).__rpg.world.npcs.find((n: any) => n.def.id === 'oldbellows');
    return { x: n.x as number, y: n.y as number, body: n.body as { x: number; y: number }[] };
  });
  const isBody = (x: number, y: number) => boss.body.some((c) => c.x === x && c.y === y);
  const put = async (x: number, y: number) => {
    await page.evaluate(([x, y]) => { void (window as any).__rpg.world.warp('world', x, y, 'down'); }, [x, y] as const);
    await sleep(1100);
  };
  const free = (x: number, y: number) => page.evaluate(([x, y]) => (window as any).__rpg.world.passable(x, y) as boolean, [x, y] as const);

  // walk into it from every side it can be reached from: nobody gets inside
  const KEYS = [['ArrowRight', 1, 0], ['ArrowLeft', -1, 0], ['ArrowDown', 0, 1], ['ArrowUp', 0, -1]] as const;
  let sides = 0;
  for (const [k, dx, dy] of KEYS) {
    let from: { x: number; y: number } | undefined;
    for (const c of boss.body) if (!from && !isBody(c.x - dx, c.y - dy) && (await free(c.x - dx, c.y - dy))) from = { x: c.x - dx, y: c.y - dy };
    if (!from) continue;
    await put(from.x, from.y);
    await step(k, 2);
    const s = await st();
    if (s.x === from.x && s.y === from.y) sides++;
    else fail(`${k} walked from ${from.x},${from.y} into Old Bellows (now ${s.x},${s.y})`);
  }
  if (sides >= 3) console.log(`ok: Old Bellows blocks the way from ${sides} sides`);
  else fail(`only ${sides} sides tried`);

  // a tap on its top corner, not its feet, walks up and starts the hunt
  await put(boss.x, boss.y + 4);
  await shot('body-01-oldbellows');
  const high = boss.body.reduce((a, b) => (b.y < a.y || (b.y === a.y && b.x > a.x) ? b : a));
  const at = await page.evaluate(([x, y]) => { const c = (window as any).__rpg.world.cameras.main; return { x: x * 16 + 8 - c.worldView.x, y: y * 16 + 8 - c.worldView.y }; }, [high.x, high.y] as const);
  await tapGame(page, at.x, at.y);
  for (let i = 0; i < 40 && !(await top()); i++) await sleep(200);
  const s = await st();
  await shot('body-02-talk');
  if (await top()) console.log(`ok: tapping its top at ${high.x},${high.y} starts the hunt from ${s.x},${s.y}`);
  else fail(`tapping Old Bellows' top did nothing (party at ${s.x},${s.y})`);
  if (isBody(s.x, s.y)) fail('the party ended up inside it');
  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
