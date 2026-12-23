/**
 * The card after a win (original 2D): XP and gold, a bar per hero, new levels with what they brought, what was found; all
 * of it on the screen, and one tap closes it and goes back to the world.
 * Usage: npm run build && npx tsx e2e/results.ts [--shots] [--size=360x640]
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame } from './lib.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const size = process.argv.find((a) => a.startsWith('--size='))?.slice(7) ?? '412x915';
const { url, close } = await serve();
const { browser, page, errors } = await phone();
const [width, height] = size.split('x').map(Number);
await page.setViewportSize({ width, height });
const ok = (cond: boolean, msg: string) => {
  if (cond) return console.log('ok:', msg);
  console.error('FAIL:', msg);
  process.exitCode = 1;
};
const ev = <T>(f: () => T) => page.evaluate(f);
const key = async (k: string, ms = 250) => {
  await page.keyboard.press(k);
  await sleep(ms);
};
const top = () => ev(() => (window as any).__rpg.game.scene.getScene('battle').ui?.top as string | undefined);
const fighting = () => ev(() => (window as any).__rpg.game.scene.isActive('battle') as boolean);
/** a fight that every foe is about to lose, with everything they carry */
const win = async (troop: string) => {
  await page.evaluate((t) => void (window as any).__rpg.world.battle(t), troop);
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 5000 });
  for (let i = 0; i < 40 && (await top()) !== 'choose'; i++) await key('z', 150);
  await ev(() => {
    const b = (window as any).__rpg.game.scene.getScene('battle').b;
    for (const e of b.enemies) {
      e.hp = 1;
      e.enemy.drop = ['herb', 1];
    }
  });
  for (let i = 0; i < 120 && (await top()) !== 'card'; i++) await key('z', 150);
};
/** the words on the card, and whether any of them runs off the screen */
const card = () =>
  ev(() => {
    const s = (window as any).__rpg.game.scene.getScene('battle');
    const { width, height } = s.scale.gameSize;
    const own = s.ui.objs[s.ui.objs.length - 1].filter((o: any) => o.type === 'BitmapText');
    return {
      words: own.map((o: any) => o.text as string) as string[],
      off: own.filter((o: any) => { const b = o.getTextBounds().global; return b.x < 0 || b.y < 0 || b.x + b.width > width || b.y + b.height > height; }).map((o: any) => o.text as string) as string[],
    };
  });

try {
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await ev(() => { const g = (window as any).__rpg.game; return [g.scale.gameSize.width, g.scale.gameSize.height]; });
  await tapGame(page, W / 2, H / 2);
  await sleep(500);
  await key('z', 800);
  await key('z');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  for (let i = 0; i < 40 && (await ev(() => (window as any).__rpg.world.busy || (window as any).__rpg.world.ui.busy)); i++) await key('z');
  await ev(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    (window as any).__noEnc = true;
    s.flags.push('tut_tide');
    s.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 14));
    // everyone but Vex one point short of the next level
    for (const h of s.party.slice(0, 3)) h.xp = 1e6;
  });
  await win('t1');
  await sleep(900);
  let c = await card();
  ok(c.words.filter((w) => w === 'Level 15!').length === 3 && c.words.includes('Lv 14'), 'new levels stand out');
  ok(c.words.some((w) => /^HP\+\d+/.test(w)), 'with what they brought');
  ok(/Teleport/.test(c.words.join(' ')), 'Lyra\'s Teleport is told, with its place in the menu');
  ok(c.words.some((w) => w.startsWith('Found ')), 'what was found is on it');
  ok(!c.off.length, `everything is on the screen (${size}) ${c.off.join(' | ')}`);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `results-${size}.png`) });
  await tapGame(page, W / 2, H / 2);
  await sleep(900);
  ok(!(await fighting()), 'one tap goes back to the world');
  await win('t3');
  c = await card();
  ok(!c.words.some((w) => /^Level/.test(w)), 'a plain win shows no new level');
  await sleep(400);
  await key('z', 900);
  ok(!(await fighting()), 'a key closes it too');
  ok(!errors.length, `no page errors ${errors.join(' | ')}`);
} catch (e) {
  console.error('FAIL:', e);
  process.exitCode = 1;
} finally {
  await browser.close();
  await close();
}
process.exit();
