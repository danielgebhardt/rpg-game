/**
 * Chapter 5 scaffold in a phone-sized Chromium: the night falls, the world map's Brindle tile leads into
 * the siege, Sable's squads and the shard theft, then a look at every new map. Fails on any page error.
 * Usage: npm run build && npx tsx e2e/chapter5.ts [--shots]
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
const st = () => ev(() => { const s = (window as any).__rpg.world.ctx().st; return { flags: s.flags as string[], map: s.map as string, x: s.x as number, y: s.y as number, inv: s.inv as Record<string, number> }; });
const key = async (k: string, ms = 260) => {
  await page.keyboard.press(k);
  await sleep(ms);
};
const warp = async (m: string, x: number, y: number, dir = 'down') => {
  await page.evaluate(([m, x, y, d]) => void (window as any).__rpg.world.warp(m, x, y, d), [m, x, y, dir] as const);
  await sleep(1100);
};
const idle = () => ev(() => { const r = (window as any).__rpg; return r.game.scene.isActive('world') && !r.game.scene.isActive('battle') && !r.world.busy && !r.world.ui.busy && !r.world.moving && !r.world.path.length; });
/** press z through dialogue; in a battle, keep choosing the first command (Attack) on the first target */
const settle = async (max = 400) => {
  for (let i = 0; i < max; i++) {
    if (await idle()) return true;
    await key('z', 200);
  }
  return false;
};
const run = async (id: string, max = 400) => {
  await page.evaluate((id) => void (window as any).__rpg.world.runScript(id), id);
  await settle(max);
};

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
  // the party at the end of chapter 4 (strong, so story fights end fast)
  await ev(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    (window as any).__noEnc = true;
    s.flags.push('met_elder', 'beat_mossback', 'shard1', 'pass_open', 'met_odile', 'bridge_fixed', 'vex_joined', 'beat_stormwing', 'shard2', 'chapter2_done', 'chapter3_done', 'dusk_taken', 'chapter4_done', 'ch5_open', 'tut_tide', 'tut_attune');
    s.inv.shard1 = 1;
    s.inv.shard2 = 1;
    s.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 40));
    const gear: Record<string, [string, string]> = { kael: ['duskbane', 'nightplate'], lyra: ['lanternstaff', 'lampweave'], tobin: ['morningstar', 'lampweave'], vex: ['moonfang', 'shadeleather'] };
    for (const h of s.party) h.equip = { weapon: gear[h.id][0], armor: gear[h.id][1], accessory: 'heartstone' };
    r.healAll(s);
    s.party[0].attuned = { id: 'shard1', sp: 900 };
    s.party[3].attuned = { id: 'shard2', sp: 500 };
  });

  // before the night: Brindle is Brindle
  await warp('brindle', 15, 19, 'up');
  ok((await st()).map === 'brindle', 'Brindle is unchanged before chapter 5', 'redirected too early');

  await run('ch5Begin');
  ok((await st()).flags.includes('long_night'), 'the Long Night has begun', 'no long_night flag');
  await warp('world', 11, 17, 'up');
  await shot('c5-01-night-world');
  await warp('brindle', 15, 19, 'up');
  await settle();
  const s1 = await st();
  ok(s1.map === 'brindle_siege', 'the Brindle warp leads into the siege', `landed in ${s1.map}`);
  await shot('c5-02-brindle-siege');

  for (const id of ['siegeA', 'siegeB']) await run(id);
  const s2 = await st();
  ok(s2.flags.includes('siege_a') && s2.flags.includes('siege_b'), 'cut through Sable\'s squads', `flags ${s2.flags.join(',')}`);
  await warp('siege_elder', 5, 6, 'up');
  await run('nightMaren');
  await warp('brindle_siege', 20, 5, 'down');
  await run('sableStrike');
  const s3 = await st();
  ok(s3.flags.includes('shards_taken') && !s3.inv.shard1 && !s3.inv.shard2, 'Morvane took the shards', `inv ${JSON.stringify(s3.inv)}`);
  ok(s3.map === 'thornveil', 'thrown out into Thornveil Wood', `on ${s3.map}`);
  await settle();
  await shot('c5-03-thornveil');

  // the Drowned Lighthouse: step from its rock onto the lighthouse tile
  await warp('world', 44, 23, 'up');
  await settle();
  await shot('c5-14-lighthouse-rock');
  await page.evaluate(() => (window as any).__rpg.world.tapAt(44 * 16 + 8, 22 * 16 + 8));
  await page.waitForFunction(() => (window as any).__rpg.world.ctx().st.map === 'lighthouse1', null, { timeout: 15000 }).catch(() => {});
  ok((await st()).map === 'lighthouse1', 'the lighthouse rock leads inside at night', `on ${(await st()).map}`);
  await settle();
  // sail there, land, go in, come out and board again, with the ship moored on each side. The last one is an old
  // save from before the rock had sand all round: the party east of the lighthouse, the ship where sand is now
  const boat = () => ev(() => { const s = (window as any).__rpg.world.ctx().st; return { map: s.map, x: s.x, y: s.y, sailing: !!s.sailing, ship: s.ship }; });
  const tapTile = (x: number, y: number) => page.evaluate(([x, y]) => (window as any).__rpg.world.tapAt(x * 16 + 8, y * 16 + 8), [x, y]);
  const until = async (f: (b: any) => boolean) => { for (let i = 0; i < 50 && !f(await boat()); i++) await sleep(100); return f(await boat()); };
  for (const [x, y] of [[42, 22], [44, 20], [46, 22], [44, 24]]) {
    await page.evaluate(([x, y]) => { const s = (window as any).__rpg.world.ctx().st; s.ship = { x, y }; s.sailing = true; (window as any).__noEnc = true; }, [x, y]);
    await warp('world', x, y);
    await tapTile(44, 22);
    const landed = await until((b) => !b.sailing);
    await sleep(400);
    await tapTile(44, 22);
    const inside = await until((b) => b.map === 'lighthouse1');
    await sleep(900);
    await ev(() => void (window as any).__rpg.world.leave());
    const out = await until((b) => b.map === 'world');
    await sleep(900);
    if (x === 42) await shot('c5-22-lighthouse-exit');
    const s = (await boat()).ship;
    await tapTile(s.x, s.y);
    ok(landed && inside && out && (await until((b) => b.sailing)), `landed at the lighthouse and boarded again from ${x},${y}`, `ship at ${x},${y}: ${JSON.stringify([landed, inside, out, await boat()])}`);
  }
  await ev(() => { const s = (window as any).__rpg.world.ctx().st; s.ship = { x: 43, y: 22 }; s.sailing = false; });
  await warp('world', 45, 22);
  await tapTile(43, 22);
  const aboard = await until((b) => b.sailing);
  await sleep(300);
  await tapTile(40, 22);
  ok(aboard && (await until((b) => b.sailing && b.ship.x === 40)), 'an old save stuck east of the lighthouse can board and sail off', JSON.stringify(await boat()));
  await ev(() => { (window as any).__rpg.world.ctx().st.sailing = false; });

  for (const [m, x, y, name] of [
    ['lanternrest', 2, 9, 'c5-04-lanternrest'],
    ['lantern_hall', 5, 6, 'c5-05-lantern-hall'],
    ['siege1', 12, 10, 'c5-06-siegeworks-yard'],
    ['siege2', 13, 5, 'c5-07-barracks'],
    ['siege3', 5, 9, 'c5-08-foundry'],
    ['siege5', 3, 10, 'c5-09-glass-gallery'],
    ['siege4', 10, 8, 'c5-09b-sables-watch'],
    ['moon1', 11, 15, 'c5-15-moonwell-hollow'],
    ['moon2', 10, 10, 'c5-16-moonwell'],
    ['lighthouse1', 10, 8, 'c5-10-lighthouse'],
    ['lighthouse2', 10, 7, 'c5-11-lamp-room'],
  ] as const) {
    await warp(m, x, y, 'up');
    await settle();
    if ((await st()).map !== m) {
      await warp(m, x, y, 'up');
      await settle();
    }
    ok((await st()).map === m, `walked into ${m}`, `not on ${m}`);
    await shot(name);
  }

  await warp('siege4', 10, 7, 'up');
  await ev(() => { const r = (window as any).__rpg; r.healAll(r.world.ctx().st); });
  await page.evaluate(() => void (window as any).__rpg.world.runScript('sable'));
  // talk through Sable's lines until the fight starts
  for (let i = 0; i < 60 && !(await ev(() => (window as any).__rpg.game.scene.isActive('battle'))); i++) await key('z', 300);
  await sleep(2000);
  await shot('c5-13-sable');
  // the e2e party only ever picks Attack; the balance tests check the real fight, so soften her here
  await ev(() => { for (const e of (window as any).__rpg.battle.b.enemies) e.hp = Math.min(e.hp, 300); });
  await settle(1500);
  const dbg = await ev(() => { const r = (window as any).__rpg; return { scenes: r.game.scene.getScenes(true).map((x: any) => x.scene.key), hp: r.world.ctx().st.party.map((h: any) => h.hp), top: r.world.ui.top }; });
  ok((await st()).flags.includes('beat_sable'), 'Sable beaten', `Sable not beaten ${JSON.stringify(dbg)}`);
  await warp('brindle', 15, 19, 'up');
  ok((await st()).map === 'brindle', 'Brindle is free once Sable falls', 'still redirected');
  await shot('c5-12-brindle-night');

  ok(errors.length === 0, 'no page errors', `page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
