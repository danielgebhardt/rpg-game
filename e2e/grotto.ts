/**
 * The chapter 2 side quest in a phone-sized Chromium: Fisher Nell asks after her son, Gullcliff Grotto
 * from the world map, down to the tide pool, Tidemaw, Corin goes home, Nell's reward.
 * Usage: npm run build && npx tsx e2e/grotto.ts [--shots]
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
  // three heroes in chapter 2, strong enough that this checks the flow (tests/chapter2.test.ts checks balance)
  await ev(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    (window as any).__noEnc = true;
    s.flags.push('met_elder', 'beat_mossback', 'shard1', 'pass_open', 'met_odile', 'tut_tide', 'tut_attune');
    s.inv.shard1 = 1;
    s.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin']) s.party.push(r.newHero(id, 20));
    s.party[0].attuned = { id: 'shard1', sp: 300 };
  });
  // Nell asks about her son
  await warp('wyn', 25, 8, 'right');
  await ev(() => void (window as any).__rpg.world.runScript('fisher'));
  await settle();
  ok(await has('grotto_quest'), 'Fisher Nell asks the party to find Corin', 'no grotto_quest flag after talking to Nell');
  // the grotto entrance on the world map, in the hills south of the road
  await warp('world', 24, 17, 'right');
  await tap(25, 17);
  await sleep(1500);
  await waitIdle();
  ok((await st()).map === 'grotto1', 'walked into Gullcliff Grotto from the world map', `entrance led to ${(await st()).map}`);
  await shot('grotto-1');
  // out again and on to the right (towards Port Wyn): the party must not walk back into the cave
  await warp('grotto1', 11, 20, 'down');
  await page.keyboard.down('ArrowDown');
  for (let i = 0; i < 40 && (await st()).map !== 'world'; i++) await sleep(50);
  await page.keyboard.up('ArrowDown');
  await sleep(1200);
  await waitIdle();
  const out = await st();
  await shot('grotto-exit');
  await page.keyboard.down('ArrowRight');
  await sleep(1300);
  await page.keyboard.up('ArrowRight');
  await waitIdle();
  const on = await st();
  ok(out.map === 'world' && on.map === 'world' && on.x >= out.x + 3, 'left the grotto and walked on to the right', `leaving the grotto went ${JSON.stringify([out.map, out.x, out.y, on.map, on.x, on.y])}`);
  // down the stairs
  await warp('grotto1', 22, 5, 'up');
  await tap(22, 4);
  await sleep(1500);
  await waitIdle();
  ok((await st()).map === 'grotto2', 'took the stairs down to the tide pool', `stairs led to ${(await st()).map}`);
  // step towards the pool: Tidemaw blocks the way
  await tap(11, 10);
  for (let i = 0; i < 40 && !(await ev(() => (window as any).__rpg.game.scene.isActive('battle'))); i++) await sleep(200);
  await sleep(1500);
  await shot('grotto-tidemaw');
  await settle(400);
  ok(await has('beat_tidemaw'), 'Tidemaw was beaten', 'Tidemaw not beaten');
  // talk to Corin, who heads home
  await tap(8, 3);
  await waitIdle();
  await tap(8, 2);
  await settle();
  ok(await has('corin_home'), 'Corin was found and went home', `corin_home missing (at ${JSON.stringify(await st())})`);
  // Nell's reward
  const gold0 = (await st()).gold;
  await warp('wyn', 25, 8, 'right');
  await ev(() => void (window as any).__rpg.world.runScript('fisher'));
  await settle();
  const s1 = await st();
  ok(s1.flags.includes('grotto_reward') && s1.inv.pearlcharm === 1 && s1.gold === gold0 + 300, 'Nell gave the Pearl Charm and 300 G', `reward missing (${JSON.stringify({ gold0, gold: s1.gold, charm: s1.inv.pearlcharm })})`);
  if (errors.length) fail(errors.join('; '));
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
