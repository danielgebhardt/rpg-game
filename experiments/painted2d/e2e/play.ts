/** Plays the first minutes by hand: tap to walk, a door, a talk, the menu, a battle and back. Needs a server. */
import { chromium } from 'playwright';

const base = process.env.P2D_URL ?? 'http://localhost:5199/';
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors: string[] = [];
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(e.message + (e.stack?.split('\n')[1] ?? '')));
const ok = (name: string, v: unknown) => (console.log(v ? 'ok  ' : 'FAIL', name), v || errors.push(name));
const h = <T>(f: (h: any) => T) => page.evaluate(`(${f})(window.__p2d)`) as Promise<T>;
const until = (f: string, ms = 15000) => page.waitForFunction(f, null, { timeout: ms }).then(() => true, () => false);
const at = () => h((h) => ({ map: h.game().map, x: h.game().x, y: h.game().y }));

await page.goto(base);
ok('title shows', await until(`window.__p2d?.scene() && !document.getElementById('boot')`));
await page.waitForTimeout(800);
await page.screenshot({ path: 'shots/p-title.png' });

await page.goto(`${base}?map=brindle&x=15&y=11&res=0.5`);
await until(`window.__p2d?.world() && !document.getElementById('boot')`);
await page.evaluate(`window.__noEnc = true`);
await until(`window.__p2d.world().player && !window.__p2d.world().busy`);
await page.waitForTimeout(500);
const a = await at();
await page.touchscreen.tap(195, 470);
await page.waitForTimeout(2500);
const b = await at();
ok(`tap walks (${a.x},${a.y} to ${b.x},${b.y})`, a.x !== b.x || a.y !== b.y);

// joystick: drag down
await page.mouse.move(195, 600);
await page.mouse.down();
await page.mouse.move(195, 540, { steps: 4 });
await page.waitForTimeout(1500);
await page.mouse.up();
const c = await at();
ok(`drag walks (${c.x},${c.y})`, c.x !== b.x || c.y !== b.y);

// a door: stand below one of the warps and walk onto it
const door = await h((h) => {
  const m = h.maps.brindle, w = m.warps.find((w: any) => w.to === 'kael_house');
  return w && { x: w.x, y: w.y };
});
if (door) {
  await page.evaluate(`void window.__p2d.warp('brindle', ${door.x}, ${door.y + 1}, 'up')`);
  await page.waitForTimeout(1500);
  await page.evaluate(`window.__p2d.world().tapAt(${door.x}, ${door.y})`);
  ok('door leads inside', await until(`window.__p2d.game().map === 'kael_house'`, 8000));
}

// talk to someone
await page.evaluate(`void window.__p2d.warp('brindle', 1, 1, 'down')`);
await until(`window.__p2d.game().map === 'brindle'`);
await page.waitForTimeout(1200);
const talked = await page.evaluate(`(() => { const w = window.__p2d.world(); const n = w.npcs.find((n) => w.shown(n) && n.def.talk); w.runScript(n.def.talk); return n.def.talk; })()`);
await page.waitForTimeout(700);
ok(`talk opens (${talked})`, await h((h) => h.ui.busy));
await page.screenshot({ path: 'shots/p-talk.png' });
// a script may pause between lines (a rest, a fade): done when the world is free too
for (let i = 0; i < 80 && (await h((h) => h.ui.busy || (h.world() as unknown as { busy: boolean }).busy)); i++) {
  if (await h((h) => h.ui.busy)) await page.touchscreen.tap(195, 740);
  await page.waitForTimeout(250);
}

ok('talk closes', !(await h((h) => h.ui.busy)));

// a battle and back
await page.evaluate(`window.__done = null; void window.__p2d.battle('f1').then((r) => (window.__done = r))`);
ok('battle scene shows', await until(`window.__p2d.scene() !== window.__p2d.world()`, 20000));
await page.waitForTimeout(2500);
await page.screenshot({ path: 'shots/p-battle.png' });
let back = false;
for (let i = 0; i < 100 && !back; i++) {
  const auto = page.locator('button', { hasText: /^\s*auto/i });
  if (await auto.isVisible().catch(() => false)) await auto.click({ timeout: 1000 }).catch(() => {});
  else if (await h((h) => h.ui.busy)) await page.touchscreen.tap(195, 740);
  await page.waitForTimeout(400);
  back = await h((h) => h.scene() === h.world());
}
if (!back) await page.screenshot({ path: 'shots/p-stuck.png' });
ok('battle ends and returns', back);
await browser.close();
console.log(errors.length ? `${errors.length} problems\n` + [...new Set(errors)].slice(0, 12).join('\n').slice(0, 3000) : 'all fine');
process.exit(errors.length ? 1 : 0);
