/**
 * Bond talks that strengthen a Dawn Art, in a phone-sized Chromium: the campfire says what the talk did, and the
 * skill lists (field menu and battle) show the Art's Bond without running out of their windows.
 * Usage: npm run build && npx tsx e2e/bonds.ts [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame } from './lib.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const { url, close } = await serve();
const { browser, page, errors } = await phone();
const ok = (cond: boolean, good: string, bad: string) => {
  if (cond) return console.log('ok:', good);
  console.error('FAIL:', bad);
  process.exitCode = 1;
};
const ev = <T>(f: () => T) => page.evaluate(f);
const key = async (k: string, ms = 260) => {
  await page.keyboard.press(k);
  await sleep(ms);
};
const shot = async (name: string) => SHOTS && page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
/** every line of text on screen in a scene */
const texts = (scene: string) =>
  page.evaluate((s) => (window as any).__rpg.game.scene.getScene(s).children.list.filter((o: any) => o.type === 'BitmapText' && o.visible && o.text).map((o: any) => o.text.replace(/\n/g, ' ')) as string[], scene);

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
  // a save from before the change: two talks had with everyone, Kael and Lyra's third one open
  await ev(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    (window as any).__noEnc = true;
    s.flags.push('tut_tide', 'tut_campfire', 'tut_dawnart', 'lyra_truth');
    for (const p of ['kael-lyra', 'lyra-tobin', 'kael-vex', 'tobin-vex', 'lyra-vex', 'kael-tobin']) s.flags.push(`bond:${p}:1`, `bond:${p}:2`);
    s.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 36));
    void r.world.runScript('campfire');
  });
  await sleep(600);
  await key('z', 400);
  const said = new Set<string>();
  for (let i = 0; i < 90; i++) {
    const now = await texts('world');
    for (const t of now) said.add(t);
    if (now.some((t) => /also raises/.test(t)) && !said.has('shot')) {
      await sleep(900);
      await shot('bond-01-campfire');
      said.add('shot');
    }
    if (said.has('shot') && now.includes('Leave')) break;
    await key('z', 220);
  }
  const all = [...said].join(' | ');
  ok(/Dawnbreaker is now 70% stronger/.test(all) && /also raises the whole party's ATK/.test(all), 'the campfire says how Dawnbreaker grew', `it said: ${all}`);
  await key('x', 600);

  // both skill lists, every Dawn Art of every hero
  await ev(() => {
    const s = (window as any).__rpg.world.ctx().st;
    for (const p of ['lyra-tobin', 'kael-vex', 'tobin-vex', 'lyra-vex', 'kael-tobin']) s.flags.push(`bond:${p}:3`);
    void (window as any).__rpg.world.battle('t1', undefined, 100);
  });
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 5000 });
  await sleep(1800);
  await key('ArrowDown', 150);
  await key('z', 400); // Kael: Skill
  await key('ArrowUp', 250); // round to the last Art
  for (let i = 0; i < 3; i++) {
    const i0 = await ev(() => {
      const sc = (window as any).__rpg.game.scene.getScene('battle');
      const t = sc.children.list.filter((o: any) => o.type === 'BitmapText' && o.visible && /^MP \d+\/\d+$/.test(o.text)).pop();
      return { facts: sc.infoF.text.replace(/\n/g, ' ') as string, bottom: sc.infoF.y + sc.infoF.height, list: t ? t.y : 1e9 };
    });
    ok(/^Bond 3: \d+% stronger, /.test(i0.facts), `battle: ${i0.facts}`, `battle details were "${i0.facts}"`);
    ok(i0.bottom <= i0.list, 'and it ends above the list', `the details end at ${i0.bottom}, the list starts at ${i0.list}`);
    await shot(`bond-02-battle-${i}`);
    await key('ArrowUp', 250);
  }
  ok(!errors.length, 'no page errors', errors.join('\n'));
} finally {
  await browser.close();
  close();
}
