/**
 * Chapter 7 in a phone-sized Chromium: the island appears, Ansa recasts the stolen shards, every boss is fought
 * (each has its own rules), the Dawnforge raises the shards, Kael duels alone, and a look at every new map.
 * Fails on any page error. Usage: npm run build && npx tsx e2e/chapter7.ts [--shots]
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
const st = () => ev(() => { const s = (window as any).__rpg.world.ctx().st; return { flags: s.flags as string[], map: s.map as string, party: s.party.map((h: any) => h.id) as string[], tier2: s.party.every((h: any) => h.tier2), hearts: s.party.filter((h: any) => h.heart).length }; });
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
  await ev(() => { for (const e of (window as any).__rpg.battle.b.enemies) { e.hp = 1; if (e.shell) e.shell = 1; } });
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
  // the party as chapter 6 leaves it, but strong, so the fights end fast
  await ev(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    (window as any).__noEnc = true;
    s.flags.push('met_elder', 'pass_open', 'vex_joined', 'chapter2_done', 'ship_ready', 'chapter3_done', 'dusk_taken', 'chapter4_done', 'ch5_start', 'long_night', 'shards_taken', 'stolen:shard1', 'stolen:shard2', 'stolen:shard3', 'beat_sable', 'ysolde_met', 'lantern_met', 'chapter5_done', 'ch6_start', 'chapter6_done', 'tut_tide', 'tut_attune', 'tut_campfire');
    s.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 45));
    const gear: Record<string, [string, string]> = { kael: ['cullsword', 'annealplate'], lyra: ['blowpipe', 'spunrobe'], tobin: ['kilnmace', 'spunrobe'], vex: ['glassfang', 'ashleather'] };
    for (const h of s.party) h.equip = { weapon: gear[h.id][0], armor: gear[h.id][1], accessory: 'heartstone' };
    s.shardSp = { shard1: 700, shard2: 520, shard3: 410 };
    s.inv.shard4 = 1;
    s.inv.shard5 = 1;
    s.party[0].attuned = { id: 'shard4', sp: 260 };
    s.party[1].attuned = { id: 'shard5', sp: 260 };
    r.healAll(s);
  });

  await warp('lantern_hall', 5, 5, 'up');
  await run('ysolde');
  ok((await st()).flags.includes('isle_shown'), 'Ysolde sends the party north-east', 'no island');
  // the ferry stands in for the crossing
  await warp('world', 60, 14, 'down');
  await shot('c7-01-isle');

  for (const [m, x, y, name] of [
    ['cullet', 12, 16, 'c7-02-cullet'],
    ['cu_forge', 5, 7, 'c7-03-forge-house'],
    ['slag1', 12, 12, 'c7-04-slagdeep'],
    ['slag2', 5, 5, 'c7-05-slagdeep-2'],
    ['mirror1', 12, 11, 'c7-06-mirror-caverns'],
    ['mirror2', 5, 4, 'c7-07-mirror-2'],
    ['forge1', 12, 11, 'c7-08-dawnforge'],
    ['forge2', 5, 5, 'c7-09-forge-2'],
    ['forge3', 12, 8, 'c7-10-lens-hall'],
    ['isle_crater', 9, 9, 'c7-11-crater'],
    ['isle_quiet', 9, 10, 'c7-12-quiet'],
    ['isle_cove', 12, 12, 'c7-13-cove'],
  ] as const) {
    await warp(m, x, y, 'up');
    await settle();
    ok((await st()).map === m, `walked into ${m}`, `not on ${m}`);
    await shot(name);
  }

  /** flag a boss sets, script, where it stands, screenshot */
  const beat = async (map: string, x: number, y: number, script: string, flag: string, name: string) => {
    await warp(map, x, y, 'up');
    await settle();
    await boss(script, name);
    ok((await st()).flags.includes(flag), `${script}: won`, `${script}: ${flag} not set`);
  };
  await run('ansa');
  await beat('slag3', 10, 6, 'slagfather', 'beat_slagfather', 'c7-20-slagfather');
  await run('firstHearth');
  await warp('cu_forge', 5, 5, 'up');
  await run('ansa', 600);
  const s1 = await st();
  ok(s1.flags.includes('reforged') && !s1.flags.includes('shards_tier2'), 'Ansa recast the three stolen shards', `flags ${s1.flags.slice(-5)}`);

  // the smith's talk ends in the shop: back out of it
  await run('culletSmith', 24);
  for (let i = 0; i < 6 && !(await idle()); i++) await key('x', 300);
  await run('cuBoy');
  await run('brannoc');
  await run('ravel');
  await warp('mirror_oath', 9, 6, 'up');
  await boss('oathMirror', 'c7-21-oathglass');
  const s2 = await st();
  ok(s2.flags.includes('heart_kael') && s2.party.length === 4, 'Kael won alone and the party is whole again', `party ${s2.party}`);
  await beat('isle_crater', 9, 7, 'fallenSpark', 'heart_lyra', 'c7-22-fallen-spark');
  await beat('isle_quiet', 9, 8, 'paleChoir', 'beat_palechoir', 'c7-23-pale-choir');
  await run('brannoc');
  await beat('isle_hold', 9, 7, 'nettle', 'cove_clear', 'c7-24-nettle');
  await run('ravel');
  ok((await st()).hearts === 4, 'all four heroes have their gift', `${(await st()).hearts} gifts`);
  await beat('mirror3', 10, 7, 'mirrorqueen', 'beat_mirrorqueen', 'c7-25-mirror-queen');

  await warp('forge2', 14, 4, 'right');
  await run('bellowsA');
  await run('bellowsB');
  await beat('forge2', 14, 4, 'twins', 'beat_twins', 'c7-26-twins');
  await beat('forge4', 10, 7, 'glasswyrm', 'beat_glasswyrm', 'c7-27-glasswyrm');
  await warp('forge4', 10, 4, 'up');
  await page.evaluate(() => void (window as any).__rpg.world.runScript('dawnforge'));
  await sleep(1500);
  await shot('c7-28-dawnforge-lit');
  await settle(900);
  const s3 = await st();
  ok(s3.tier2 && s3.flags.includes('chapter7_done'), 'the Dawnforge raised every shard; chapter 7 done', `flags ${s3.flags.slice(-4)}`);

  // the shard card now has a second page, and lists each hero's tier 2 skill
  const texts = () => ev(() => ((window as any).__rpg.world.children.list as any[]).filter((o) => o.type === 'BitmapText' && o.visible).map((o) => o.text as string));
  await key('m', 600);
  const x = await ev(() => (window as any).__rpg.world.ui.panelX as number);
  await tapGame(page, x + 30, 34 + 4 * 30 + 14 + 6 + 4 * 16 + 8);
  await sleep(600);
  await key('z', 500);
  if (!(await texts()).some((t) => t.endsWith('tier 2'))) {
    await key('ArrowDown');
    await key('z', 500);
  }
  await shot('c7-29-shard-tier2');
  const t = await texts();
  ok(t.some((s) => s === 'Ember Shard, tier 2') && t.some((s) => /Daybreak/.test(s)), 'the Ember card shows tier 2', t.join(' | '));

  ok(errors.length === 0, 'no page errors', `page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
