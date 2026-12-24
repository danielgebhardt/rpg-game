/**
 * Chapter 3 in a phone-sized Chromium: Bram lends the ship, sail it to the Ashlands and land,
 * Cinder Hamlet and Marra, a bounty taken, fought and paid, the caldera's sluice wheels,
 * Pyreclaw, the Keeper's Seal and Marra's ending. Fails on any page error.
 * Usage: npm run build && npx tsx e2e/chapter3.ts [--shots]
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
  // the party at the end of chapter 2 (strong: this checks the story flow; tests/chapter3.test.ts checks balance)
  await ev(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    (window as any).__noEnc = true;
    s.flags.push('met_elder', 'beat_mossback', 'shard1', 'pass_open', 'met_odile', 'bridge_fixed', 'vex_joined', 'beat_stormwing', 'shard2', 'chapter2_done', 'tut_tide', 'tut_attune');
    s.inv.shard1 = 1;
    s.inv.shard2 = 1;
    s.inv.tonic = 5;
    s.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 30));
    // what Cinder Hamlet sells: without any gear Pyreclaw now and then won
    for (const [i, gear] of [['runeblade', 'plate', 'amulet'], ['moonstaff', 'sagerobe', 'charm'], ['holymace', 'sagerobe', 'heartstone'], ['fang', 'shadowgarb', 'bracer']].entries())
      s.party[i].equip = { weapon: gear[0], armor: gear[1], accessory: gear[2] };
    r.healAll(s);
    s.party[0].attuned = { id: 'shard1', sp: 600 };
    s.party[3].attuned = { id: 'shard2', sp: 200 };
  });

  // Bram lends the ship
  await warp('harbour_house', 4, 4, 'up');
  await ev(() => void (window as any).__rpg.world.runScript('bram'));
  await settle();
  const s1 = await st();
  ok(s1.flags.includes('ship_ready') && s1.ship?.x === 37 && s1.ship?.y === 22, 'Bram lent the ship', `ship not lent: ${JSON.stringify(s1.ship)}`);

  // board it from the beach, sail south, land on the Ashlands
  await warp('world', 36, 22, 'right');
  await shot('c3-01-moored');
  await tap(37, 22);
  await waitIdle();
  ok((await st()).sailing, 'boarded the ship', 'did not board');
  await tap(29, 26);
  await sleep(600);
  await shot('c3-02-sailing');
  await waitIdle(15000);
  ok(await at(29, 26), 'sailed to the Ashlands', `ship at ${JSON.stringify(await st())}`);
  await tap(29, 27);
  await waitIdle();
  const s2 = await st();
  ok(!s2.sailing && s2.x === 29 && s2.y === 27 && s2.ship.x === 29 && s2.ship.y === 26, 'landed; the ship waits offshore', `landing: ${JSON.stringify(s2)}`);
  await shot('c3-03-landed');

  // Cinder Hamlet
  await tap(28, 30);
  await page.waitForFunction(() => (window as any).__rpg.world.ctx().st.map === 'cinder', null, { timeout: 15000 });
  await sleep(1200);
  await tap(14, 16);
  await sleep(800);
  await shot('c3-04-hamlet');
  await settle();
  ok(await has('cinder_met'), 'the watchman met us at the hamlet', 'no arrival scene');
  await warp('cinder_hall', 5, 7, 'up');
  await tap(5, 3);
  await sleep(1500);
  await shot('c3-05-marra');
  await settle();
  ok(await has('met_marra'), 'Marra told us about Pyreclaw', 'Marra scene did not run');

  // the bounty board: take Old Smolder (third notice)
  await warp('cinder', 17, 8, 'left');
  await tap(16, 8);
  await sleep(700);
  await toMenu(); // past the tutorial
  await shot('c3-06-bounty-board');
  await key('ArrowDown', 150);
  await key('ArrowDown', 150);
  await key('z', 500); // Old Smolder
  await toMenu(); // blurb, where and reward, up to "Take this bounty?"
  await key('z', 500); // Yes
  await toMenu(); // back to the list
  await key('x', 500); // leave the board
  await settle();
  ok(await has('bounty:smolder'), 'took the bounty on Old Smolder', 'bounty not taken');

  // into Emberdeep
  await warp('world', 34, 35, 'down');
  await tap(34, 37);
  await page.waitForFunction(() => (window as any).__rpg.world.ctx().st.map === 'caldera1', null, { timeout: 15000 });
  await sleep(1200);
  await shot('c3-07-caldera');
  await warp('caldera1', 5, 4, 'left');
  await tap(4, 4);
  for (let i = 0; i < 60 && !(await ev(() => (window as any).__rpg.game.scene.isActive('battle') && !!(window as any).__rpg.battle?.b)); i++) await key('z', 250); // its opening line
  await sleep(1500);
  await shot('c3-08-smolder');
  // this party only attacks, which Smolder's healing outlasts: tests/chapter3.test.ts plays the fight in full
  await ev(() => (window as any).__rpg.battle.b.enemies.forEach((e: any) => (e.hp = Math.min(e.hp, 700))));
  await settle(800);
  ok(await has('bounty_slain:smolder'), 'Old Smolder was hunted down', 'Smolder not beaten');

  // the sluice wheels
  await warp('caldera2', 7, 6, 'up');
  await shot('c3-09-vents');
  await tap(7, 5);
  await toMenu();
  await key('z', 600); // turn it? yes
  await settle();
  await warp('caldera2', 14, 12, 'down');
  await tap(14, 13);
  await toMenu();
  await key('z', 600);
  await settle();
  ok((await has('sluice_a')) && (await has('sluice_b')), 'both sluice wheels turned', 'sluices not turned');
  await tap(23, 13);
  await page.waitForFunction(() => (window as any).__rpg.world.ctx().st.map === 'caldera3', null, { timeout: 15000 }).catch(() => {});
  ok((await st()).map === 'caldera3', 'walked over the drained channel and down to the nest', `still in ${(await st()).map}`);
  await sleep(1200);

  // Pyreclaw (rested first: Old Smolder may have left the party battered)
  await ev(() => { const r = (window as any).__rpg; r.healAll(r.world.ctx().st); });
  await tap(11, 8);
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 20000 }).catch(() => {});
  await sleep(2000);
  await shot('c3-10-pyreclaw');
  await settle(1500);
  ok(await has('beat_pyreclaw'), 'Pyreclaw was beaten', 'Pyreclaw not beaten');
  await warp('caldera3', 11, 3, 'up');
  await tap(11, 2);
  await sleep(500);
  await settle();
  ok(await has('keeperseal'), 'found the Keeper\'s Seal in the nest', 'no seal');

  // claim the bounty, then Marra closes the chapter
  await warp('cinder', 17, 8, 'left');
  await tap(16, 8);
  await toMenu();
  await key('ArrowDown', 150);
  await key('ArrowDown', 150);
  await key('z', 500); // claim
  await toMenu();
  await key('x', 500);
  await settle();
  const s3 = await st();
  ok(s3.flags.includes('bounty_paid:smolder') && s3.inv.emberheart === 1, 'the bounty paid out', `bounty: ${s3.flags.filter((f) => f.includes('bounty'))} ${JSON.stringify(s3.inv)}`);
  await warp('cinder_hall', 5, 4, 'up');
  await ev(() => void (window as any).__rpg.world.runScript('marra'));
  await settle();
  ok(await has('chapter3_done'), 'chapter 3 ends with Marra', 'chapter not closed');
  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
