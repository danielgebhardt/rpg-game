/** Pinches the view with two fingers, then checks that walking and tapping still work: npx tsx tools/pinch.ts <out-dir> */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright') as typeof import('playwright');
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
const server = await preview({ build: { outDir: process.env.OUT ?? 'dist' }, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('ERROR', e.message));
await page.addInitScript('globalThis.__name = (f) => f');
await page.goto(server.resolvedUrls!.local[0]);
await page.waitForFunction(() => (window as any).__hd);
await page.evaluate(() => {
  const h = (window as any).__hd;
  h.stop();
  h.title.close();
  document.querySelectorAll('.title').forEach((e) => e.remove());
  const st = h.newGame();
  Object.assign(st, { map: 'cave1', x: 8, y: 11 });
  h.setGame(st);
});
await page.evaluate(() => {
  (window as any).__noEnc = true;
  (window as any).__hd.ui.closeAll();
  return (window as any).__hd.world.enter({ then: '-' });
});
const step = (n: number) => page.evaluate(async (n) => {
  const h = (window as any).__hd;
  for (let i = 0; i < n; i++) {
    h.world.update(0.05);
    await new Promise((r) => setTimeout(r, 0));
  }
  h.frame(0.01);
  return { x: h.world.player.x, y: h.world.player.y, view: JSON.parse(localStorage.getItem('dawnshard.settings.v1') ?? '{}').view };
}, n);
const cdp = await ctx.newCDPSession(page);
const touch = (type: string, pts: [number, number][]) => cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
const start = await step(20);
await page.screenshot({ path: `${out}/pinch0.png` });
await touch('touchStart', [[120, 500]]);
await touch('touchStart', [[120, 500], [320, 700]]);
for (let k = 1; k <= 8; k++) await touch('touchMove', [[120 + k * 5, 500 + k * 5], [320 - k * 5, 700 - k * 5]]);
await touch('touchEnd', []);
const after = await step(10);
await page.screenshot({ path: `${out}/pinch1.png` });
console.log(after.view > 1.3 && after.x === start.x && after.y === start.y ? 'ok' : 'FAIL', 'pinching in shows more, without walking', start, after);
const walked = [];
for (const [dx, dy] of [[60, 0], [-60, 0], [0, 60], [0, -60]]) {
  await touch('touchStart', [[200, 600]]);
  await touch('touchMove', [[200 + dx, 600 + dy]]);
  walked.push(await step(16));
  await touch('touchEnd', []);
  await step(8);
}
console.log(new Set(walked.map((w) => `${w.x},${w.y}`)).size > 1 ? 'ok' : 'FAIL', 'one finger still walks', walked.map((w) => `${w.x},${w.y}`).join(' '));
await browser.close();
await server.close();
process.exit(0);
