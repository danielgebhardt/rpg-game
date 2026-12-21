/**
 * Lyra's Teleport and Quick Heal's purify, on a phone-sized screen. Teleport from Brindle to Port Wyn through the
 * field menu, see it greyed out in a dungeon, then let Quick Heal cure a poisoned hero.
 * Usage: npm run build && npx tsx e2e/teleport.ts [--shots]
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
const top = () => page.evaluate(() => (window as any).__rpg.world?.ui?.top as string | undefined);
const st = () => page.evaluate(() => { const s = (window as any).__rpg.world.ctx().st; return { map: s.map as string, x: s.x as number, y: s.y as number, flags: s.flags as string[], party: (s.party as any[]).map((h) => ({ id: h.id, mp: h.mp, poison: !!h.poison })) }; });
const key = async (k: string, n = 1) => {
  for (let i = 0; i < n; i++) {
    await page.keyboard.press(k);
    await sleep(140);
  }
};
const openMenu = async () => {
  await page.keyboard.press('m');
  for (let i = 0; i < 10 && (await top()) !== 'choose'; i++) await sleep(150);
  await sleep(300);
};
const closeMenu = async () => {
  for (let i = 0; i < 8 && (await top()); i++) await key('x');
  await sleep(200);
};
/** field menu > Skills > Lyra > Teleport (rows: Items, Quick Heal, Skills; party Kael, Tobin, Lyra, Vex) */
const toTeleport = async () => {
  await openMenu();
  await key('ArrowDown', 2);
  await key('z');
  await sleep(250);
  await key('ArrowDown', 2);
  await key('z');
  await sleep(300);
  await key('ArrowDown', 7); // fire frost spark sleep blaze glacier tempest > teleport
  await sleep(250);
};
try {
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await page.evaluate(() => { const g = (window as any).__rpg.game; return [g.scale.gameSize.width, g.scale.gameSize.height]; });
  await tapGame(page, W / 2, H / 2);
  await sleep(500);
  await key('z');
  await sleep(700);
  await key('z');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  for (let i = 0; i < 10 && (await top()); i++) await key('z');
  await sleep(300);
  // a level 19 party that has been to Port Wyn and Greyfen
  await page.evaluate(() => {
    const r = (window as any).__rpg;
    (window as any).__noEnc = true;
    const s = r.world.ctx().st;
    s.party = ['kael', 'tobin', 'lyra', 'vex'].map((id: string) => r.newHero(id, 19));
    s.flags.push('met_odile', 'visited:greyfen');
    r.world.refreshParty?.();
  });
  // finish the opening talk, then step out into Brindle
  for (let i = 0; i < 40 && (await top()); i++) await key('z');
  await page.evaluate(() => { void (window as any).__rpg.world.warp('brindle', 15, 19, 'up'); });
  await page.waitForFunction(() => (window as any).__rpg.world?.ctx().st.map === 'brindle', null, { timeout: 5000 });
  await sleep(900);
  for (let i = 0; i < 20 && (await top()); i++) await key('z');
  if ((await st()).map !== 'brindle') fail(`expected to start in Brindle, in ${(await st()).map}`);

  await toTeleport();
  await shot('teleport-01-skill');
  await key('z');
  await sleep(300);
  await shot('teleport-02-towns');
  await key('z'); // Port Wyn, the first town on the list (Brindle is left out: the party is in it)
  await page.waitForFunction(() => (window as any).__rpg.world?.ctx().st.map === 'wyn', null, { timeout: 5000 }).catch(() => {});
  await sleep(700);
  const s1 = await st();
  if (s1.map !== 'wyn') fail(`Teleport did not reach Port Wyn (map ${s1.map})`);
  else console.log(`ok: Teleport took the party to Port Wyn (${s1.x},${s1.y})`);
  const lyra = s1.party.find((h) => h.id === 'lyra')!;
  await shot('teleport-03-port-wyn');
  if (!(lyra.mp < (await page.evaluate(() => (window as any).__rpg.newHero('lyra', 19).mp)))) fail('Teleport spent no MP');
  else console.log('ok: Lyra paid MP');

  // in a dungeon it is greyed out: pressing it does nothing
  await page.evaluate(() => { const w = (window as any).__rpg.world; void w.warp('cave1', 7, 21, 'up'); });
  await page.waitForFunction(() => (window as any).__rpg.world?.ctx().st.map === 'cave1', null, { timeout: 5000 });
  await sleep(900);
  await toTeleport();
  await shot('teleport-04-dungeon');
  await key('z');
  await sleep(400);
  if ((await st()).map !== 'cave1') fail('Teleport worked in a dungeon');
  else console.log('ok: no Teleport in a dungeon');
  await closeMenu();

  // Quick Heal cures poison
  await page.evaluate(() => { (window as any).__rpg.world.ctx().st.party[0].poison = true; (window as any).__rpg.world.refreshParty?.(); });
  await openMenu();
  await key('ArrowDown', 1);
  await key('z');
  await sleep(500);
  await shot('teleport-05-quickheal-purify');
  if ((await st()).party[0].poison) fail('Quick Heal left Kael poisoned');
  else console.log('ok: Quick Heal cured poison');
  await closeMenu();
  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
