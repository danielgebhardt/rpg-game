/**
 * Chapter 6 scaffold in a phone-sized Chromium: the party splits at Lanternrest, a campfire switches to
 * the other pair, both bosses fall, the pairs meet again, and a look at every new map. Fails on any page error.
 * Usage: npm run build && npx tsx e2e/chapter6.ts [--shots]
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
const st = () => ev(() => { const s = (window as any).__rpg.world.ctx().st; return { flags: s.flags as string[], map: s.map as string, party: s.party.map((h: any) => h.id) as string[], away: !!s.away }; });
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
/** start a boss script, screenshot the fight, then soften the boss (the e2e party only attacks) and win */
const boss = async (script: string, name: string) => {
  await ev(() => { const r = (window as any).__rpg; r.healAll(r.world.ctx().st); });
  await page.evaluate((id) => void (window as any).__rpg.world.runScript(id), script);
  for (let i = 0; i < 60 && !(await ev(() => (window as any).__rpg.game.scene.isActive('battle'))); i++) await key('z', 300);
  await sleep(2000);
  await shot(name);
  await ev(() => { for (const e of (window as any).__rpg.battle.b.enemies) e.hp = Math.min(e.hp, 200); });
  await settle(1500);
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
  // the party at the end of chapter 5 (strong, so story fights end fast), with chapter 6 opened for the test
  await ev(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    (window as any).__noEnc = true;
    s.flags.push('met_elder', 'pass_open', 'vex_joined', 'chapter2_done', 'chapter3_done', 'dusk_taken', 'chapter4_done', 'ch5_start', 'long_night', 'shards_taken', 'beat_sable', 'ysolde_met', 'chapter5_done', 'ch6_open', 'tut_tide', 'tut_attune', 'tut_campfire');
    s.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 40));
    const gear: Record<string, [string, string]> = { kael: ['frostbrand', 'rimeplate'], lyra: ['tidestaff', 'pearlrobe'], tobin: ['glaciermace', 'snowcloak'], vex: ['coralknife', 'sharkskin'] };
    for (const h of s.party) h.equip = { weapon: gear[h.id][0], armor: gear[h.id][1], accessory: 'heartstone' };
    r.healAll(s);
  });

  await warp('lantern_hall', 5, 5, 'up');
  await run('ysolde');
  const s1 = await st();
  ok(s1.away && s1.party.join() === 'kael,tobin', 'the party split: Kael and Tobin in play', `party ${s1.party.join()} away ${s1.away}`);
  ok(s1.map === 'frostmarch', 'Kael and Tobin arrive in the Frostmarch', `on ${s1.map}`);
  await shot('c6-01-frostmarch');

  // switch at a campfire: the first choice (no talks open yet)
  await warp('frostmarch', 3, 11, 'down');
  await page.evaluate(() => void (window as any).__rpg.world.runScript('campfire'));
  await sleep(600);
  await shot('c6-02-campfire-switch');
  await key('z', 400);
  await settle();
  const s2 = await st();
  ok(s2.party.join() === 'lyra,vex' && s2.map === 'tidewell', 'the campfire switched to Lyra and Vex in Tidewell', `party ${s2.party.join()} on ${s2.map}`);
  await shot('c6-03-tidewell');

  for (const [m, x, y, name] of [
    ['saltmere', 2, 9, 'c6-04-saltmere'],
    ['archive1', 12, 11, 'c6-05-archive'],
    ['archive2', 5, 9, 'c6-06-archive-stacks'],
    ['gullwreck', 10, 9, 'c6-07-wreck'],
    ['hearthwick', 1, 9, 'c6-08-hearthwick'],
    ['rime1', 12, 11, 'c6-09-rimeglass-vault'],
    ['rime2', 5, 9, 'c6-10-hall-of-frost'],
    ['frost_chapel', 9, 9, 'c6-11-chapel'],
  ] as const) {
    await warp(m, x, y, 'up');
    await settle();
    ok((await st()).map === m, `walked into ${m}`, `not on ${m}`);
    await shot(name);
  }

  // the south boss with Lyra and Vex, then on to the north automatically
  await run('pell');
  await warp('archive3', 10, 7, 'up');
  await boss('murkmother', 'c6-12-murkmother');
  ok((await st()).flags.includes('beat_murkmother'), 'Murkmother beaten', 'Murkmother not beaten');
  await warp('archive3', 10, 3, 'up');
  await run('tideShrine', 600);
  const s3 = await st();
  ok(s3.flags.includes('tide_found') && s3.party.join() === 'kael,tobin', 'Tide Shard found; back to Kael and Tobin', `party ${s3.party.join()} flags ${s3.flags.slice(-4)}`);

  await warp('rime3', 10, 7, 'up');
  await boss('rimehorn', 'c6-13-rimehorn');
  ok((await st()).flags.includes('beat_rimehorn'), 'Rimehorn beaten', 'Rimehorn not beaten');
  await warp('rime3', 10, 3, 'up');
  await run('frostShrine', 800);
  const s4 = await st();
  ok(s4.flags.includes('chapter6_done') && !s4.away && s4.party.length === 4, 'both shards found, the party is whole, chapter 6 done', `party ${s4.party.join()} flags ${s4.flags.slice(-4)}`);
  ok(s4.map === 'lantern_hall', 'back together at Lanternrest', `on ${s4.map}`);
  await shot('c6-14-reunion');

  ok(errors.length === 0, 'no page errors', `page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
