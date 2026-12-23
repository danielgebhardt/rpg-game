/**
 * Quick Heal in the field menu: not there before Tobin joins; once he has, one tap on it heals the party with
 * his spells. Taps real rows on a phone-sized screen. Usage: npm run build && npx tsx e2e/quickheal.ts [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame, tapRow } from './lib.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const { url, close } = await serve();
const { browser, page, errors } = await phone();
const shot = async (name: string) => SHOTS && page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
const fail = (m: string) => {
  console.error('FAIL:', m);
  process.exitCode = 1;
};
const top = () => page.evaluate(() => (window as any).__rpg.world.ui.top as string | undefined);
/** each hero's hp, mp and max hp */
const party = () =>
  page.evaluate(() => {
    const st = (window as any).__rpg.world.ctx().st;
    return (st.party as any[]).map((h) => ({ id: h.id as string, hp: h.hp as number, mp: h.mp as number }));
  });
/** hurt every hero, then open the field menu */
const hurtAndOpen = async () => {
  await page.evaluate(() => {
    for (const h of (window as any).__rpg.world.ctx().st.party) h.hp = Math.max(1, Math.floor(h.hp / 3));
  });
  await page.keyboard.press('m');
  for (let i = 0; i < 10 && (await top()) !== 'choose'; i++) await sleep(150);
  await sleep(300);
};
const closeMenu = async () => {
  for (let i = 0; i < 6 && (await top()); i++) {
    await page.keyboard.press('x');
    await sleep(250);
  }
};
try {
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await page.evaluate(() => { const g = (window as any).__rpg.game; return [g.scale.gameSize.width, g.scale.gameSize.height]; });
  await tapGame(page, W / 2, H / 2);
  await sleep(500);
  await page.keyboard.press('z');
  await sleep(800);
  await page.keyboard.press('z');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  // the opening talk can start a moment after the map: wait for it and click through
  await sleep(1500);
  for (let i = 0; i < 30 && (await top()); i++) { await page.keyboard.press('z'); await sleep(250); }
  await page.evaluate(() => { (window as any).__noEnc = true; });

  // before Tobin there is no Heal all
  await hurtAndOpen();
  const before = await party();
  const listed = await page.evaluate(() => ((window as any).__rpg.world.children.list as any[]).some((o) => o.type === 'BitmapText' && o.visible && o.text === 'Heal all'));
  if (listed) fail('Heal all is in the menu before Tobin joined');
  await shot('quickheal-01-before-tobin');
  if ((await party())[0].hp !== before[0].hp) fail('something healed before Tobin joined');
  else console.log('ok: no Heal all before Tobin joins');
  await closeMenu();

  // Tobin joins (as in Port Wyn)
  await page.evaluate(() => {
    const r = (window as any).__rpg;
    const st = r.world.ctx().st;
    st.party.forEach((h: any) => { h.level = 10; });
    st.party.push(r.newHero('tobin', 10), r.newHero('lyra', 10));
    r.healAll(st);
    r.world.refreshParty?.();
  });
  await hurtAndOpen();
  await shot('quickheal-02-menu');
  const hurt = await party();
  await tapRow(page, 'Heal all');
  await sleep(600);
  await shot('quickheal-03-healed');
  const after = await party();
  const maxes = await page.evaluate(() => {
    const r = (window as any).__rpg;
    // newHero at the same level and default gear has the same max HP
    return (r.world.ctx().st.party as any[]).map((h) => r.newHero(h.id, h.level).hp as number);
  });
  if (!after.every((h, i) => h.hp === maxes[i])) fail(`not everyone was healed: ${JSON.stringify(after)} max ${JSON.stringify(maxes)}`);
  else console.log('ok: one tap on Heal all heals the whole party');
  const tobin = (s: typeof after) => s.find((h) => h.id === 'tobin')!.mp;
  if (!(tobin(after) < tobin(hurt))) fail('Heal all spent no MP');
  else console.log(`ok: it spent Tobin's MP (${tobin(hurt)} -> ${tobin(after)})`);
  if ((await top()) !== 'choose') fail('the menu closed after Heal all');
  await closeMenu();
  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
