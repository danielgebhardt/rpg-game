/**
 * Chapter 2 in a phone-sized Chromium, with the party set up at the start of the chapter:
 * Port Wyn, Tobin joins at the chapel, Bram rebuilds the bridge, Vex's fight in the tower,
 * Stormwing, the Gale Shard, and Odile's ending. Fails on any page error.
 * Usage: npm run build && npx tsx e2e/chapter2.ts [--shots]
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
const ev = <T>(f: () => T) => page.evaluate(f);
const flags = () => ev(() => (window as any).__rpg.world.ctx().st.flags as string[]);
const party = () => ev(() => ((window as any).__rpg.world.ctx().st.party as { id: string }[]).map((h) => h.id).join(','));
const mash = async (n: number, ms = 220) => {
  for (let i = 0; i < n; i++) {
    await page.keyboard.press('z');
    await sleep(ms);
  }
};
const warp = async (m: string, x: number, y: number, dir = 'down') => {
  await page.evaluate(([m, x, y, d]) => (window as any).__rpg.world.warp(m, x, y, d), [m, x, y, dir] as const);
  await sleep(1100);
};
const step = async (key: string) => {
  await page.keyboard.down(key);
  await sleep(200);
  await page.keyboard.up(key);
  await sleep(700);
};
/** press z until we're back on the map with nothing open */
const settle = async (max = 200) => {
  for (let i = 0; i < max; i++) {
    const idle = await ev(() => {
      const r = (window as any).__rpg;
      return r.game.scene.isActive('world') && !r.game.scene.isActive('battle') && !r.world.busy && !r.world.ui.busy;
    });
    if (idle) return true;
    await page.keyboard.press('z');
    await sleep(220);
  }
  return false;
};

try {
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await ev(() => {
    const g = (window as any).__rpg.game;
    return [g.scale.gameSize.width, g.scale.gameSize.height];
  });
  await tapGame(page, W / 2, H / 2);
  await sleep(500);
  await page.keyboard.press('z'); // New Game
  await sleep(800);
  await page.keyboard.press('z'); // skip the prologue
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  await settle();
  // the party as it stands after chapter 1 (much stronger: this checks the story flow, not the balance, which tests/chapter2.test.ts covers)
  await page.evaluate(() => {
    const w = (window as any).__rpg.world;
    const st = w.ctx().st;
    (window as any).__noEnc = true;
    st.flags.push('met_elder', 'beat_mossback', 'shard1', 'pass_open');
    st.inv.shard1 = 1;
    st.inv.tonic = 5;
    st.party.length = 0;
  });
  await page.evaluate(() => {
    const st = (window as any).__rpg.world.ctx().st;
    const mk = (window as any).__rpg.newHero;
    st.party.push(mk('kael', 30), mk('lyra', 30));
  });
  await warp('wyn', 3, 11, 'right');
  await shot('c2-01-port-wyn');

  // the chapel: Tobin joins
  await warp('wyn_chapel', 5, 7, 'up');
  await step('ArrowUp');
  await sleep(600);
  await mash(3);
  await shot('c2-02-chapel');
  await settle();
  if (!(await party()).includes('tobin')) fail(`Tobin did not join (party ${await party()})`);
  else console.log('ok: Tobin joined at the chapel');

  // Bram rebuilds the bridge
  await page.evaluate(() => void (window as any).__rpg.world.runScript('bram'));
  await settle();
  if (!(await flags()).includes('bridge_fixed')) fail('the bridge was not rebuilt');
  else console.log('ok: Bram rebuilt the north bridge');
  await warp('world', 38, 13, 'up');
  await shot('c2-03-bridge');

  // the tower, and Vex's fight
  await warp('tower1', 10, 13, 'up');
  await shot('c2-04-tower');
  await warp('tower2', 11, 6, 'down');
  await step('ArrowDown');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 20000 }).catch(() => {});
  await sleep(1500);
  await shot('c2-05-rust-knight');
  await settle(300);
  if (!(await party()).includes('vex') || !(await flags()).includes('vex_joined')) fail(`Vex did not join (party ${await party()})`);
  else console.log('ok: Vex joined after the Rust Knight');

  // Stormwing and the Gale Shard
  await warp('tower3', 9, 7, 'up');
  await shot('c2-06-summit');
  await step('ArrowUp');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 20000 }).catch(() => {});
  await sleep(1500);
  await shot('c2-07-stormwing');
  const done = await settle(1500);
  if (!(await flags()).includes('beat_stormwing')) {
    await shot('fail-stormwing');
    fail(`Stormwing was not beaten (settled ${done}, scenes ${await ev(() => (window as any).__rpg.game.scene.getScenes(true).map((s: any) => s.sys.settings.key).join(','))})`);
  }
  else console.log('ok: Stormwing was beaten');
  await warp('tower3', 9, 3, 'up');
  await page.keyboard.press('z');
  await sleep(500);
  await settle();
  const t = await ev(() => (window as any).__rpg.world.cells[2][9].obj);
  if (!(await flags()).includes('shard2') || t !== 'pedestal') fail(`Gale Shard: flags ${await flags()}, tile ${t}`);
  else console.log('ok: the Gale Shard was taken');

  // the end of the chapter
  await warp('wyn_chapel', 5, 4, 'up');
  await page.evaluate(() => void (window as any).__rpg.world.runScript('odile'));
  await settle();
  if (!(await flags()).includes('chapter2_done')) fail('Odile did not close the chapter');
  else console.log('ok: chapter 2 ends with Odile');
  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
} finally {
  await browser.close();
  close();
}
