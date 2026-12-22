/**
 * Lyra's star, the Fallen Spark, in a phone-sized Chromium: its weak spot moves every other round, and the only sign
 * of it is the star itself, which turns red, blue and violet. Usage: npm run build && npx tsx e2e/starcolour.ts [--shots]
 */
import { mkdirSync } from 'node:fs';
import { WEAK_TINT } from '../src/data/skills.ts';
import { phone, serve, sleep, tapGame } from './lib.ts';

const shots = process.argv.includes('--shots');
if (shots) mkdirSync('e2e/shots', { recursive: true });
const { url, close } = await serve();
const { browser, page, errors } = await phone();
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
const waitCommand = async () => {
  for (let i = 0; i < 150; i++) {
    const r = await ev(() => {
      const sc = (window as any).__rpg.game.scene.getScene('battle');
      return sc?.ui?.top === 'choose' && sc.activeHero >= 0;
    });
    if (r) return true;
    await sleep(150);
  }
  return false;
};
const everyoneDefends = async () => {
  for (let h = 0; h < 4; h++) {
    await waitCommand();
    for (let k = 0; k < 3; k++) await key('ArrowDown', 120);
    await key('z', 350);
  }
};

try {
  await page.addInitScript(() => { (window as any).__name = (f: unknown) => f; });
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await ev(() => { const g = (window as any).__rpg.game; return [g.scale.gameSize.width, g.scale.gameSize.height]; });
  await tapGame(page, W / 2, H / 2);
  await sleep(500);
  await key('z', 800);
  await key('z');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  for (let i = 0; i < 12; i++) await key('z', 250);
  await ev(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    (window as any).__noEnc = true;
    s.flags.push('tut_tide');
    s.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 22));
  });
  await ev(() => void (window as any).__rpg.world.battle('boss_fallenspark'));
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 5000 });
  const seen: string[] = [];
  for (let r = 0; r < 6; r++) {
    ok(await waitCommand(), `round ${r + 1}`, `no command in round ${r + 1}`);
    const s = await ev(() => {
      const sc = (window as any).__rpg.game.scene.getScene('battle');
      const u = sc.b.enemies[0];
      for (const h of sc.b.heroes) h.hp = h.mhp;
      return { look: sc.enemyViews[0].spr.texture.key as string, weak: u.shift.cycle[u.shiftAt ?? 0].weak[0] as string, tips: sc.infoT.visible || sc.msgT.visible };
    });
    ok(s.look === `mon_fallenspark_${WEAK_TINT[s.weak as 'ice'].toString(16)}`, `the star is drawn in the colour of its mood (${s.look.slice(16)}, weak to ${s.weak})`, JSON.stringify(s));
    ok(!s.tips, 'and nothing on screen explains it', 'a message hangs over the fight');
    if (!seen.includes(s.look)) {
      seen.push(s.look);
      if (shots) await page.screenshot({ path: `e2e/shots/star-${seen.length}.png` });
    }
    if (seen.length === 3) break;
    await everyoneDefends();
  }
  ok(seen.length === 3, 'all three colours were seen', seen.join());
  ok(errors.length === 0, 'no page errors', errors.join('\n'));
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
