/**
 * The chapter 3 side quest in a phone-sized Chromium: the pilgrim in Cinder Hamlet, the Glass Barrow
 * from the world map, down to the Keeper's Rest, the Barrow Warden, the lamp, the pilgrim's reward.
 * Usage: npm run build && npx tsx e2e/barrow.ts [--shots]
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
const ok = (cond: boolean, good: string, bad: string) => (cond ? console.log('ok:', good) : fail(bad));
const ev = <T>(f: () => T) => page.evaluate(f);
const st = () => ev(() => { const s = (window as any).__rpg.world.ctx().st; return { flags: s.flags as string[], map: s.map as string, x: s.x as number, y: s.y as number, sailing: !!s.sailing, ship: s.ship, inv: s.inv as Record<string, number>, gold: s.gold as number }; });
const key = async (k: string, ms = 260) => {
  await page.keyboard.press(k);
  await sleep(ms);
};
const warp = async (m: string, x: number, y: number, dir = 'down') => {
  await page.evaluate(([m, x, y, d]) => (window as any).__rpg.world.warp(m, x, y, d), [m, x, y, dir] as const);
  await sleep(1100);
};
/** tap a map tile through the scene's own tap handler (walk there, or talk if it's next to us) */
const tap = async (x: number, y: number) => {
  await page.evaluate(([x, y]) => (window as any).__rpg.world.tapAt(x * 16 + 8, y * 16 + 8), [x, y]);
};
const idle = () => ev(() => { const r = (window as any).__rpg; return r.game.scene.isActive('world') && !r.game.scene.isActive('battle') && !r.world.busy && !r.world.ui.busy && !r.world.moving && !r.world.path.length; });
const waitIdle = async (ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await idle()) return true; await sleep(150); } return false; };
const settle = async (max = 200) => {
  for (let i = 0; i < max; i++) {
    if (await idle()) return true;
    await key('z', 220);
  }
  return false;
};
/** press z through dialogue until a menu is open */
const toMenu = async (max = 30) => {
  for (let i = 0; i < max; i++) {
    if ((await ev(() => (window as any).__rpg.world.ui.top)) === 'choose') return true;
    await key('z', 300);
  }
  return false;
};
const at = async (x: number, y: number) => { const s = await st(); return s.x === x && s.y === y; };
const has = async (f: string) => (await st()).flags.includes(f);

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
  // the party early in chapter 3, strong enough that this checks the flow (tests/chapter3.test.ts checks balance)
  await ev(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    (window as any).__noEnc = true;
    s.flags.push('met_elder', 'beat_mossback', 'shard1', 'pass_open', 'met_odile', 'bridge_fixed', 'vex_joined', 'beat_stormwing', 'shard2', 'chapter2_done', 'ship_ready', 'cinder_met', 'tut_tide', 'tut_attune');
    s.inv.shard1 = 1;
    s.inv.shard2 = 1;
    s.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 30));
    s.party[0].attuned = { id: 'shard1', sp: 600 };
    s.party[3].attuned = { id: 'shard2', sp: 200 };
  });
  // the pilgrim in Cinder Hamlet asks for the Keepers' lamp
  await warp('cinder', 17, 8, 'right');
  await ev(() => void (window as any).__rpg.world.runScript('pilgrim'));
  await settle();
  ok(await has('barrow_quest'), 'the pilgrim asks the party to fetch the Keeper\'s Lamp', 'no barrow_quest flag after talking to the pilgrim');
  // the barrow entrance on the world map, west across the ash
  await warp('world', 18, 33, 'right');
  await tap(19, 33);
  await sleep(1500);
  await waitIdle();
  ok((await st()).map === 'barrow1', 'walked into the Glass Barrow from the world map', `entrance led to ${(await st()).map}`);
  await shot('barrow-1');
  await warp('barrow1', 12, 3, 'up');
  await tap(12, 2);
  await sleep(1500);
  await waitIdle();
  ok((await st()).map === 'barrow2', 'took the stairs down to the Hall of Names', `stairs led to ${(await st()).map}`);
  await warp('barrow2', 11, 5, 'up');
  await tap(11, 4);
  await sleep(1500);
  await waitIdle();
  ok((await st()).map === 'barrow3', 'and down again to the Keeper\'s Rest', `stairs led to ${(await st()).map}`);
  // the Warden blocks the way to the tomb
  await tap(9, 5);
  for (let i = 0; i < 40 && !(await ev(() => (window as any).__rpg.game.scene.isActive('battle'))); i++) await sleep(200);
  await sleep(1500);
  await shot('barrow-warden');
  await settle(400);
  ok(await has('beat_warden'), 'the Barrow Warden was beaten', 'Warden not beaten');
  // the lamp chest beside the tomb
  await tap(8, 2);
  await waitIdle();
  await tap(9, 2);
  await settle();
  ok(((await st()).inv.keeperlamp ?? 0) === 1, 'took the Keeper\'s Lamp from the tomb', `no lamp (at ${JSON.stringify(await st())})`);
  // the pilgrim's reward
  await warp('cinder', 17, 8, 'right');
  await ev(() => void (window as any).__rpg.world.runScript('pilgrim'));
  await settle();
  const s1 = await st();
  ok(s1.flags.includes('barrow_reward') && s1.inv.keeperband === 1 && s1.inv.keeperlamp === 1, 'the pilgrim relit the lamp, gave it back and gave the Keeper\'s Band', `reward missing (${JSON.stringify(s1.inv)})`);
  if (errors.length) fail(errors.join('; '));
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
