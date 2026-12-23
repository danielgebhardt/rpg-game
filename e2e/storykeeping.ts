/**
 * Scenes that used to be missed or left open: Sable and Morvane wait outside the Elder's house whichever way the party
 * goes, the east lane is shut before that, the way into the Rimeglass Vault opens with the Thane's word, and Brindle
 * hands back what was left in it. Usage: npm run build && npx tsx e2e/storykeeping.ts [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame } from './lib.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const { url, close } = await serve();
const { browser, page, errors } = await phone();
const shot = async (name: string) => SHOTS && page.screenshot({ path: path.join(SHOTS, `story-${name}.png`) });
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
/** hold a direction, as a player walking would */
const walk = async (k: string, ms: number) => {
  await page.keyboard.down(k);
  await sleep(ms);
  await page.keyboard.up(k);
  await sleep(200);
};
const st = () => ev(() => { const s = (window as any).__rpg.world.ctx().st; return { map: s.map as string, x: s.x as number, y: s.y as number, flags: s.flags as string[], gold: s.gold as number }; });
const idle = () => ev(() => { const r = (window as any).__rpg; return r.game.scene.isActive('world') && !r.world.busy && !r.world.ui.busy && !r.world.moving && !r.world.path.length; });
const settle = async () => {
  for (let i = 0; i < 200; i++) {
    if (await idle()) return;
    await key('z', 220);
  }
  fail('the story never let go');
};
/** stand somewhere with only these flags set */
const at = async (map: string, x: number, y: number, dir: string, flags: string[]) => {
  await page.evaluate(([map, x, y, dir, flags]) => {
    const w = (window as any).__rpg.world;
    const s = w.ctx().st;
    s.flags = ['started', 'met_elder', 'shard1', 'pass_open', 'tut_tide', 'tut_attune', 'tut_campfire', 'tut_bounty', ...(flags as string[])];
    w.warp(map, x, y, dir);
  }, [map, x, y, dir, flags] as const);
  await sleep(1300);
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
  await ev(() => void ((window as any).__noEnc = true));
  await settle();

  const night = ['long_night', 'ch5_start', 'siege_seen', 'chapter4_done'];
  await at('brindle_siege', 24, 14, 'right', night);
  await walk('ArrowRight', 700);
  const told = !(await idle());
  await shot('east-lane');
  await sleep(600);
  await settle();
  await sleep(900);
  const lane = await st();
  ok(told && lane.map === 'brindle_siege' && lane.x < 26 && !lane.flags.includes('shards_taken'), 'the east lane turns the party back before the Elder has been seen', JSON.stringify([lane.map, lane.x]));

  const door = await page.evaluate(() => 0).then(async () => (await import('../src/data/maps.ts')).MAPS.siege_elder.exit!);
  await at('siege_elder', 5, 6, 'down', [...night, 'night_maren']);
  await settle();
  for (let i = 0; i < 6 && (await st()).map === 'siege_elder'; i++) await walk('ArrowDown', 500);
  await sleep(1200);
  await shot('outside-the-door');
  await settle();
  // (it ends with the party waking up in the wood)
  await sleep(1500);
  await settle();
  const out = await st();
  ok(out.flags.includes('shards_taken'), `the theft plays at the door (${door.tx},${door.ty})`, `walked out to ${out.map} with the shards`);

  await at('lanternrest', 12, 15, 'up', [...night, 'night_maren', 'lantern_met']);
  await sleep(500);
  await shot('late-theft');
  await settle();
  ok((await st()).flags.includes('shards_taken'), 'a save that slipped past is caught up with at Lanternrest', 'still has the shards');

  await at('frostmarch', 18, 2, 'up', [...night, 'ch6_start', 'frostmarch_seen']);
  await settle();
  await walk('ArrowUp', 800);
  const sealed = !(await idle());
  await settle();
  ok(sealed && (await st()).map === 'frostmarch', 'the Vault stays shut before the Thane\'s word', 'walked in');
  await at('frostmarch', 18, 2, 'up', [...night, 'ch6_start', 'frostmarch_seen', 'met_thane']);
  await settle();
  for (let i = 0; i < 4 && (await st()).map === 'frostmarch'; i++) await walk('ArrowUp', 600);
  await sleep(1200);
  ok((await st()).map === 'rime1', 'and opens after it', `on ${(await st()).map}`);

  const gold = (await st()).gold;
  await at('brindle', 12, 12, 'down', [...night, 'shards_taken', 'beat_sable', 'chapter5_done']);
  await shot('brindle-home');
  await settle();
  const home = await st();
  ok(home.flags.includes('chest:siege_cart') && home.gold >= gold + 600, 'Brindle hands back what was left in the siege', 'nothing handed over');

  for (const [map, x, y, dir, flags, name] of [
    ['mine4', 18, 3, 'right', ['beat_grimmald', 'chapter4_done'], 'deep-stair'],
    ['causeway', 24, 22, 'left', [...night, 'causeway_seen', 'well_quest'], 'well-stair'],
    ['hollow1', 3, 14, 'up', [...night, 'ch10_start', 'hollow_seen'], 'old-brindle-stair'],
    ['thornveil', 12, 12, 'down', [...night, 'thornveil_seen'], 'thornveil-night'],
    ['elder_house', 5, 5, 'up', ['ch10_start', 'long_night_over'], 'elder-house-morning'],
    ['cu_forge', 5, 5, 'up', ['ch9_start', 'long_night'], 'ansa-away'],
  ] as const) {
    await at(map, x, y, dir, [...flags]);
    await shot(name);
    await settle();
    ok((await st()).map === map, `${name} opens`, 'did not open');
  }
} finally {
  if (errors.length) fail(`page errors:\n${errors.join('\n')}`);
  await browser.close();
  await close();
}
