/** Plays chapter 1 from New Game to the Elder's thanks: story, chest, shop, inn, menu, a random battle met by walking, Mossback, the shard. */
import { chromium } from 'playwright';

const base = process.env.P2D_URL ?? 'http://localhost:5199/';
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors: string[] = [];
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(e.message + (e.stack?.split('\n')[1] ?? '')));
const ok = (name: string, v: unknown) => (console.log(v ? 'ok  ' : 'FAIL', name), v || errors.push(name));
const ev = <T>(s: string) => page.evaluate(s) as Promise<T>;
const until = (f: string, ms = 20000) => page.waitForFunction(f, null, { timeout: ms }).then(() => true, () => false);
const G = 'window.__p2d.game()';
const shots = process.argv.includes('--shots');
const shot = async (n: string) => shots && void (await page.screenshot({ path: `e2e/shots/c1-${n}.png` }));
let battles = 0;

/** deals with whatever is on screen (talk, choices, a battle) until the party can walk; true = something was handled */
async function settle(max = 200) {
  let was = false;
  let fought = false;
  for (let i = 0; i < max; i++) {
    const s = await ev<{ busy: boolean; battle: boolean; ui: boolean }>(`(() => { const h = window.__p2d, w = h.world(); return { battle: !!w && h.scene() !== w, ui: h.ui.busy, busy: !w || w.busy }; })()`);
    if (!s.battle && !s.ui && !s.busy) return was;
    if (s.battle && !fought) battles++;
    fought = s.battle;
    was = true;
    const auto = page.locator('button', { hasText: /^\s*auto/i }).first();
    if (s.battle && (await auto.isVisible().catch(() => false))) await auto.click({ timeout: 800 }).catch(() => {});
    else if (s.ui) await page.keyboard.press('Enter');
    await page.waitForTimeout(s.battle ? 250 : 90);
  }
  ok('nothing hangs', false);
  await page.screenshot({ path: 'e2e/shots/c1-stuck.png' });
  return was;
}
/** walks to a tile (or up to something and uses it) by tapping, like a player */
async function go(x: number, y: number, map?: string) {
  const from = await ev<string>(`${G}.map`);
  for (let i = 0; i < 60; i++) {
    await settle();
    const s = await ev<{ map: string; x: number; y: number }>(`(() => { const g = ${G}; return { map: g.map, x: g.x, y: g.y }; })()`);
    if (map ? s.map === map : s.map !== from || (s.x === x && s.y === y)) return true;
    await ev(`(() => { const w = window.__p2d.world(); if (!w.path.length && w.player.t >= 1) w.tapAt(${x}, ${y}); })()`);
    await page.waitForTimeout(350);
  }
  const s = await ev<string>(`JSON.stringify([${G}.map, ${G}.x, ${G}.y])`);
  ok(`walk to ${x},${y}${map ? ' > ' + map : ''} (stuck at ${s})`, false);
  return false;
}
const has = (f: string) => ev<boolean>(`${G}.flags.includes('${f}')`);

await page.goto(`${base}?res=0.5`);
ok('title shows', await until(`window.__p2d?.scene() && !document.getElementById('boot')`));
await ev(`window.__battleSpeed = 6; window.__noEnc = true; localStorage.setItem('dawnshard-painted2d.settings.v1', JSON.stringify({ music: false, sound: false, textSpeed: 3, partyBar: true }))`);
await page.waitForSelector('.tap', { timeout: 15000 }).catch(() => {});
await page.touchscreen.tap(195, 420);
await page.waitForTimeout(500);
await page.getByText('New Game').first().click({ timeout: 8000 });
for (let i = 0; i < 80 && !(await ev<boolean>(`!!window.__p2d.world()?.player`)); i++) {
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
}
await page.waitForTimeout(700);
await shot('intro');
await settle();
ok('wakes at home', (await ev(`${G}.map`)) === 'kael_house');
await ev(`window.__p2d.world().tapAt(7, 5)`);
await until(`${G}.flags.includes('chest:kael_chest')`, 8000);
await settle();
ok('chest opened', (await ev<number>(`${G}.inv.herb`)) === 5);
await go(4, 7, 'brindle');
await go(20, 4, 'elder_house');
await page.waitForTimeout(600);
await settle();
ok('met the Elder, Lyra joins', (await has('met_elder')) && (await ev(`${G}.party.length`)) === 2);
await go(5, 8, 'brindle');

// the smith: across the counter, buy the first thing
await ev(`${G}.gold = 900`);
await go(13, 14);
await ev(`window.__p2d.world().tapAt(13, 12)`);
await until(`window.__p2d.ui.busy`, 6000);
const items0 = await ev<string>(`JSON.stringify([${G}.inv, ${G}.party.map((h) => h.equip)])`);
for (let i = 0; i < 9; i++) {
  await page.keyboard.press('Enter');
  await page.waitForTimeout(160);
  if (i === 4) await shot('shop');
}
for (let i = 0; i < 12 && (await ev<boolean>(`window.__p2d.ui.busy`)); i++) {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(140);
}
ok('bought from the smith', (await ev<number>(`${G}.gold`)) < 900 && items0 !== (await ev<string>(`JSON.stringify([${G}.inv, ${G}.party.map((h) => h.equip)])`)));
await settle();

// the inn
await ev(`${G}.party[0].hp = 1`);
await go(6, 12, 'inn');
await go(2, 5);
await ev(`window.__p2d.world().tapAt(2, 3)`);
await until(`window.__p2d.ui.busy`, 6000);
await settle();
ok('rested at the inn', (await ev<number>(`${G}.party[0].hp`)) > 5);
await go(5, 8, 'brindle');

// the menu opens and closes
await page.keyboard.press('Escape');
ok('field menu opens', await until(`window.__p2d.ui.busy`, 4000));
await page.waitForTimeout(400);
await shot('menu');
for (let i = 0; i < 6 && (await ev<boolean>(`window.__p2d.ui.busy`)); i++) {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
}
await settle();

// out to the field, and walk until something jumps out
await go(15, 21);
await ev(`(() => { const w = window.__p2d.world(); if (${G}.map === 'brindle') w.tryStep('down'); })()`);
await until(`${G}.map === 'world'`);
await settle();
await shot('field');
await ev(`window.__noEnc = false; window.__p2d.world().enc = 3; for (const h of ${G}.party) Object.assign(h, window.__p2d.newHero(h.id, 6))`);
const b0 = battles;
for (let i = 0; i < 6 && battles === b0; i++) {
  await go(11 + (i % 2 ? 2 : -2), 12);
  await go(11, 13);
}
ok('a random battle, met by walking', battles > b0);
await ev(`window.__noEnc = true`);
await go(11, 2, 'cave1');
await page.waitForTimeout(500);
await shot('cave1');
await ev(`window.__p2d.world().tapAt(5, 11)`);
await until(`${G}.flags.includes('chest:cave1_c')`, 15000);
await settle();
ok('cave chest', await has('chest:cave1_c'));
await go(24, 18, 'cave2');
await shot('cave2');
// Mossback at the level the main game expects
await ev(`for (const h of ${G}.party) Object.assign(h, window.__p2d.newHero(h.id, 8))`);
await go(12, 8);
await settle(700);
ok('Mossback beaten', await has('beat_mossback'));
await ev(`window.__p2d.world().tapAt(12, 4)`);
await until(`${G}.flags.includes('shard1')`, 15000);
await page.waitForTimeout(300);
await shot('shard');
await settle();
ok('Ember Shard found and attuned', (await has('shard1')) && (await ev<boolean>(`${G}.party.some((h) => h.attuned?.id === 'shard1')`)));
await go(12, 13, 'cave1');
await go(7, 22, 'world');
await go(11, 16, 'brindle');
await go(20, 4, 'elder_house');
await go(5, 4);
await ev(`window.__p2d.world().tapAt(5, 3)`);
await until(`${G}.flags.includes('pass_open')`, 8000);
await settle();
ok('the Elder opens the pass', await has('pass_open'));
ok('the main game\'s saves are untouched', await ev<boolean>(`!Object.keys(localStorage).some((k) => k.startsWith('dawnshard.'))`));
await browser.close();
console.log(battles, 'battles;', errors.length ? `${errors.length} problems\n` + [...new Set(errors)].slice(0, 12).join('\n').slice(0, 3000) : 'all fine');
process.exit(errors.length ? 1 : 0);
