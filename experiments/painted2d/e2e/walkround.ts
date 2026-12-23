/** Tapped walks go round people who stroll about, wait for the one tapped, and get past someone who shuts the only way. Needs a server. */
import { chromium } from 'playwright';

const base = process.env.P2D_URL ?? 'http://localhost:5199/';
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
let bad = 0;
const ok = (name: string, v: unknown) => (console.log(v ? 'ok  ' : 'FAIL', name), v || bad++);
page.on('pageerror', (e) => ok(`page error: ${e.message}`, false));
const until = (f: string, ms: number) => page.waitForFunction(f, null, { timeout: ms }).then(() => true, () => false);
type P = { x: number; y: number };

await page.goto(`${base}?map=brindle&x=15&y=11&res=0.4`);
await until(`window.__p2d?.world()?.player && !window.__p2d.world().busy && !document.getElementById('boot')`, 30000);
const row = (await page.evaluate(`(() => {
  window.__noEnc = true;
  const w = window.__p2d.world();
  for (const n of w.npcs) n.next = Infinity;
  for (let y = 5; y < 19; y++) for (let x = 3; x < 20; x++)
    if ([0,1,2,3,4,5].every((i) => [y, y + 1].every((v) => w.passable(x + i, v) && !w.npcAt(x + i, v) && !w.warpAt(x + i, v)))) return { x, y };
})()`)) as P;
const at = (i: number) => ({ x: row.x + i, y: row.y });
const stand = (p: P) => page.evaluate(`(() => { const n = window.__p2d.world().npcs.find((n) => n.def.id === 'farmer'); Object.assign(n, { x: ${p.x}, y: ${p.y}, fx: ${p.x}, fy: ${p.y}, homeX: ${p.x}, homeY: ${p.y}, t: 1 }); })()`);
const setUp = async (who: P) => {
  await page.evaluate(`(() => { const w = window.__p2d.world(); w.stopWalk(); for (const f of [w.player, ...w.followers]) Object.assign(f, { x: ${row.x}, y: ${row.y}, fx: ${row.x}, fy: ${row.y}, t: 1 }); w.trail = []; })()`);
  await stand(who);
  await page.waitForTimeout(700);
};
/** A tap on that tile, wherever the camera has it. */
const tap = (p: P) => page.evaluate(`window.__p2d.world().tapAt(${p.x}, ${p.y})`);
const reaches = async (what: string, p: P) => ok(what, await until(`(() => { const p = window.__p2d.world().player; return p.x === ${p.x} && p.y === ${p.y} && p.t >= 1; })()`, 15000));

await setUp(at(3));
await tap(at(5));
await reaches('round someone standing in the way', at(5));
await setUp({ x: row.x, y: row.y + 8 });
await tap(at(5));
await page.waitForTimeout(150);
await stand(at(4));
await reaches('round someone who steps in the way', at(5));
await setUp(at(4));
await tap(at(4));
await page.evaluate(`window.__p2d.world().npcs.find((n) => n.def.id === 'farmer').next = 0`);
ok('up to someone who strolls, and talks', await until(`window.__p2d.world().busy`, 15000));
for (let i = 0; i < 30 && (await page.evaluate(`window.__p2d.world().busy`)); i++) {
  await page.touchscreen.tap(195, 700);
  await page.waitForTimeout(250);
}
await setUp(at(2));
await page.evaluate(`(() => { const c = window.__p2d.world().terrain.cells; const shut = (x, y) => (c[y][x] = { ...c[y][x], solid: true });
  for (let i = -1; i < 5; i++) for (const d of [-1, 1]) shut(${row.x} + i, ${row.y} + d); shut(${row.x - 1}, ${row.y}); })()`);
await tap(at(5));
await reaches('past someone who shuts the only way', at(5));
await browser.close();
process.exit(bad ? 1 : 0);
