/**
 * The party status strip while exploring, in a phone-sized Chromium: it shows each hero and the gold,
 * follows HP/MP/gold/party changes (also after a battle and after a map change), stays clear of the
 * menu button, hides behind the field menu and shops, can be turned off in Settings, pushes the
 * location toast below it, and a tap on it opens the menu. Fails on any page error.
 * Usage: npm run build && npx tsx e2e/partybar.ts [--shots]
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
const key = async (k: string, ms = 260) => {
  await page.keyboard.press(k);
  await sleep(ms);
};
/** what the strip shows right now: visible?, its texts, its box, and the menu button's left edge */
const hud = () =>
  ev(() => {
    const w = (window as any).__rpg.world;
    const h = w.hud;
    return {
      shown: h.shown as boolean,
      texts: (h.texts as any[]).map((t) => t.text as string),
      visibleTexts: (h.texts as any[]).filter((t) => t.visible).length,
      x: h.box.x as number,
      w: h.box.w as number,
      top: h.top as number,
      bottom: h.bottom as number,
      menuLeft: (w.menuBtn.x - w.menuBtn.width / 2) as number,
      topInset: w.ui.topInset as number,
    };
  });
const idle = () => ev(() => { const r = (window as any).__rpg; return r.game.scene.isActive('world') && !r.game.scene.isActive('battle') && !r.world.busy && !r.world.ui.busy; });
const settle = async (max = 120) => {
  for (let i = 0; i < max; i++) {
    if (await idle()) return true;
    await key('z', 220);
  }
  return false;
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
  await ev(() => ((window as any).__noEnc = true));

  // a new game: Kael alone, his gold, and the strip clear of the menu button
  let s = await hud();
  ok(s.shown && s.texts[0] === 'Kael' && s.texts.includes('Gold') && /^\d+ G$/.test(s.texts[s.texts.length - 1]), 'a new game shows Kael and the gold', `strip at start: ${JSON.stringify(s)}`);
  ok(s.x + s.w <= s.menuLeft - 2, 'the strip stays clear of the menu button', `strip ends at ${s.x + s.w}, button starts at ${s.menuLeft}`);
  await shot('pb-01-start');

  // the full party, hurt, with more gold: redrawn within a frame or two
  await ev(() => {
    const r = (window as any).__rpg;
    const st = r.world.ctx().st;
    st.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) st.party.push(r.newHero(id, 18));
    st.party[1].hp = Math.round(st.party[1].hp * 0.4);
    st.party[2].hp = Math.round(st.party[2].hp * 0.2);
    st.party[3].mp = 3;
    st.gold = 12480;
  });
  await sleep(150);
  s = await hud();
  ok(JSON.stringify(s.texts) === JSON.stringify(['Kael', 'Lyra', 'Tobin', 'Vex', 'Gold', '12480 G']), 'it follows party and gold changes', `texts: ${JSON.stringify(s.texts)}`);
  ok(s.x + s.w <= s.menuLeft - 2, 'four heroes and 5-digit gold still clear the menu button', `strip ends at ${s.x + s.w}, button at ${s.menuLeft}`);
  await shot('pb-02-party');

  // a map change rebuilds it, and the location toast drops below it
  await ev(() => (window as any).__rpg.world.warp('wyn', 3, 11, 'right'));
  await sleep(700);
  s = await hud();
  const toastY = await ev(() => {
    const w = (window as any).__rpg.world;
    const t = w.children.list.find((o: any) => o.type === 'BitmapText' && o.text === w.map.name);
    return t ? (t.y as number) : -1;
  });
  ok(s.shown && s.texts.length === 6, 'the strip is back after a map change', `after warp: ${JSON.stringify(s)}`);
  ok(toastY >= s.bottom, 'the location toast sits below the strip', `toast at ${toastY}, strip bottom ${s.bottom}`);
  await shot('pb-03-town-toast');
  await sleep(1600);

  // the field menu hides it, closing brings it back
  await key('x', 500);
  s = await hud();
  ok(!s.shown && s.visibleTexts === 0 && s.topInset === 0, 'the field menu hides the strip', `with menu open: ${JSON.stringify(s)}`);
  await shot('pb-04-menu');
  await key('Escape', 500);
  await settle();
  s = await hud();
  ok(s.shown && s.visibleTexts === 6, 'closing the menu brings it back', `after menu: ${JSON.stringify(s)}`);

  // a tap on the strip opens the menu (and doesn't walk the hero)
  const pos = () => ev(() => { const st = (window as any).__rpg.world.ctx().st; return `${st.x},${st.y}`; });
  const p0 = await pos();
  await tapGame(page, s.x + 20, s.top + 10);
  await sleep(500);
  const menuOpen = await ev(() => (window as any).__rpg.world.ui.busy);
  ok(menuOpen && (await pos()) === p0, 'tapping the strip opens the menu', `menu ${menuOpen}, moved ${p0} -> ${await pos()}`);
  await key('Escape', 500);
  await settle();

  // Settings: Party bar Off hides it, On brings it back
  await key('x', 500);
  // Items..Settings (Quests sits before Save) (Quick Heal sits after Items once Tobin is in the party)
  const toSettings = (await ev(() => (window as any).__rpg.world.ctx().st.party.some((h: any) => h.id === 'tobin'))) ? 8 : 7;
  for (let i = 0; i < toSettings; i++) await key('ArrowDown', 120);
  await key('z', 400);
  for (let i = 0; i < 5; i++) await key('ArrowDown', 120); // Music..Party bar
  await key('z', 300);
  const offNow = await ev(() => JSON.parse(localStorage.getItem('dawnshard.settings.v1') ?? '{}').partyBar);
  await shot('pb-05-settings');
  await key('Escape', 300);
  await key('Escape', 500);
  await settle();
  s = await hud();
  ok(offNow === false && !s.shown && s.topInset === 0, 'Settings > Party bar Off hides it', `setting ${offNow}, strip ${JSON.stringify(s)}`);
  await key('x', 500);
  for (let i = 0; i < toSettings; i++) await key('ArrowDown', 120);
  await key('z', 400);
  for (let i = 0; i < 5; i++) await key('ArrowDown', 120);
  await key('z', 300);
  await key('Escape', 300);
  await key('Escape', 500);
  await settle();
  s = await hud();
  ok(s.shown, 'and On brings it back', `strip after turning it on: ${JSON.stringify(s)}`);

  // a shop hides it while open
  await ev(() => void (window as any).__rpg.world.ctx().shop('wynItems', 'Shopkeep'));
  await sleep(600);
  s = await hud();
  ok(!s.shown, 'a shop hides the strip', `in shop: ${JSON.stringify(s)}`);
  await shot('pb-06-shop');
  for (let i = 0; i < 8 && !(await idle()); i++) await key('Escape', 300);
  await settle();
  ok((await hud()).shown, 'leaving the shop brings it back', 'strip still hidden after the shop');

  // a battle: HP lost there shows on the strip afterwards
  const before = await ev(() => (window as any).__rpg.world.hud.key as string);
  await ev(() => {
    const st = (window as any).__rpg.world.ctx().st;
    for (const h of st.party) h.hp = 999;
    void (window as any).__rpg.world.battle('f1');
  });
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 5000 });
  await sleep(1200);
  await ev(() => { (window as any).__rpg.world.ctx().st.party[0].hp -= 5; });
  for (let i = 0; i < 150; i++) {
    await key('z', 200);
    if (await ev(() => (window as any).__rpg.game.scene.isActive('world') && !(window as any).__rpg.game.scene.isActive('battle'))) break;
  }
  await settle();
  await sleep(200);
  const after = await ev(() => { const w = (window as any).__rpg.world; return { key: w.hud.key as string, hp: w.ctx().st.party[0].hp as number, shown: w.hud.shown as boolean }; });
  ok(after.shown && after.key !== before && after.key.includes(`kael:${after.hp}/`), 'after a battle the strip shows the new HP', `after battle: ${JSON.stringify(after)}`);
  await shot('pb-07-after-battle');

  // overworld and a dungeon, for the screenshots
  await ev(() => (window as any).__rpg.world.warp('world', 38, 13, 'up'));
  await sleep(1500);
  ok((await hud()).shown, 'shown on the overworld', 'hidden on the overworld');
  await shot('pb-08-overworld');
  await ev(() => (window as any).__rpg.world.warp('tower1', 10, 13, 'up'));
  await sleep(2200);
  ok((await hud()).shown, 'shown in a dungeon', 'hidden in a dungeon');
  await shot('pb-09-dungeon');

  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
} finally {
  await browser.close();
  close();
}
