/** Takes the ship out: boards beside the shore, sails a few tiles, lands again. */
import { chromium } from 'playwright';

const base = process.env.P2D_URL ?? 'http://localhost:5199/';
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
const ok = (name: string, v: unknown) => (console.log(v ? 'ok  ' : 'FAIL', name), v || errors.push(name));
const until = (f: string, ms = 12000) => page.waitForFunction(f, null, { timeout: ms }).then(() => true, () => false);
await page.goto(`${base}?map=world&x=39&y=17&flags=ship_ready&res=0.6`);
await until(`window.__p2d?.world()?.player && !document.getElementById('boot')`);
// where land meets sea near Port Wyn
const spot = (await page.evaluate(`(() => {
  window.__noEnc = true;
  const rows = window.__p2d.maps.world.rows, sea = (x, y) => rows[y]?.[x] === '~';
  for (let r = 0; r < 14; r++) for (let y = 16 - r; y <= 16 + r; y++) for (let x = 38 - r; x <= 38 + r; x++)
    if (rows[y]?.[x] === '.' && sea(x + 1, y) && sea(x + 2, y) && sea(x + 3, y)) return { x, y };
})()`)) as { x: number; y: number };
ok(`a shore (${JSON.stringify(spot)})`, spot);
await page.evaluate(`(() => { const g = window.__p2d.game(); g.ship = { x: ${spot.x + 1}, y: ${spot.y} }; void window.__p2d.warp('world', ${spot.x}, ${spot.y}, 'right'); })()`);
await page.waitForTimeout(1500);
await page.evaluate(`window.__p2d.world().tapAt(${spot.x + 1}, ${spot.y})`);
ok('aboard', await until(`window.__p2d.game().sailing`));
await page.evaluate(`window.__p2d.world().tapAt(${spot.x + 3}, ${spot.y})`);
ok('sails', await until(`window.__p2d.game().x === ${spot.x + 3}`));
await page.waitForTimeout(500);
await page.screenshot({ path: 'e2e/shots/sail.png' });
await page.evaluate(`window.__p2d.world().tapAt(${spot.x}, ${spot.y})`);
ok('lands', await until(`!window.__p2d.game().sailing && window.__p2d.game().x === ${spot.x}`));
await browser.close();
console.log(errors.length ? errors.join('\n') : 'all fine');
process.exit(errors.length ? 1 : 0);
