/**
 * Checks the built web app as GitHub Pages serves it (under /rpg-game/): Chrome reports no
 * installability errors, the service worker takes control, and both games boot offline.
 * Usage: npm run build && npx tsx scripts/experiments.ts && npx tsx e2e/webapp.ts
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { serve, sleep } from './lib.ts';

const probe = path.join('dist', 'experiments', 'e2e-probe');
fs.mkdirSync(probe, { recursive: true });
fs.writeFileSync(path.join(probe, 'index.html'), '<!doctype html><title>probe</title>');
fs.writeFileSync(path.join(probe, 'asset.txt'), 'probe');
const { url, close } = await serve();
const exe = process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium';
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'webapp-'));
const ctx = await chromium.launchPersistentContext(profile, {
  ...(fs.existsSync(exe) ? { executablePath: exe } : {}),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  viewport: { width: 412, height: 915 },
});
await ctx.addInitScript('window.__noPick = true');
const page = ctx.pages()[0] ?? (await ctx.newPage());
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(e.message));
const fail = (m: string) => {
  console.error('FAIL:', m);
  process.exitCode = 1;
};
const booted = () => page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
try {
  await page.goto(url);
  await booted();
  await page.evaluate(() => navigator.serviceWorker.ready);
  const cdp = await ctx.newCDPSession(page);
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  if (installabilityErrors.length) fail(`installability: ${JSON.stringify(installabilityErrors)}`);
  else console.log('ok: installable');
  await page.reload();
  await booted();
  const controlled = await page.evaluate(() => !!navigator.serviceWorker.controller);
  if (!controlled) fail('service worker is not controlling the page');
  else console.log('ok: service worker in control');
  // a look experiment (scripts/experiments.ts) goes straight to the network and stays out of the game's cache
  const cached = () => page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).map((r) => r.url)))).flat());
  const before = await cached();
  if (before.some((u) => u.includes('/experiments/') && !/\/(long-noon|hd2d)\//.test(u))) fail('experiments are precached');
  await page.goto(new URL('experiments/e2e-probe/', url).href);
  if ((await page.title()) !== 'probe') fail('the service worker answered for an experiment');
  await page.evaluate(() => fetch('asset.txt').then((r) => r.text()));
  if ((await cached()).length !== before.length) fail('an experiment got into the cache');
  else console.log('ok: experiments are left alone');
  // something else opened under the game's address must not become the page that starts offline
  await page.goto(new URL('manifest.webmanifest', url).href).catch(() => {});
  await ctx.setOffline(true);
  await page.goto(url);
  await booted();
  await page.reload();
  await booted();
  await sleep(500);
  console.log('ok: boots offline');
  // the second game was never opened on this phone, and still works without a connection
  await page.goto(new URL('experiments/long-noon/', url).href);
  await page.waitForFunction(() => (window as any).__rpg?.title?.on && document.querySelector('#ui .title-menu .row'), null, { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  console.log('ok: the second game boots offline too');
  await page.goto(new URL('experiments/hd2d/', url).href);
  await page.waitForFunction(() => (window as any).__hd?.title.on && document.querySelector('#ui .title-menu .row'), null, { timeout: 20000 });
  console.log('ok: and the first game in HD-2D');
  await page.goto(url);
  await booted();
  console.log('ok: and the first game after it');
  // somebody who comes in by the second game's own address, and never saw the main page
  const own = await chromium.launch({ ...(fs.existsSync(exe) ? { executablePath: exe } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const other = await own.newContext({ viewport: { width: 412, height: 915 } });
  const late = await other.newPage();
  await late.goto(new URL('experiments/long-noon/', url).href);
  await late.evaluate(() => navigator.serviceWorker.ready);
  await other.setOffline(true);
  await late.reload();
  await late.waitForFunction(() => (window as any).__rpg?.title?.on, null, { timeout: 20000 });
  await own.close();
  console.log('ok: opened first by its own address, it works offline as well');
  if (errors.length) fail(errors.join(' | '));
} finally {
  await ctx.close();
  close();
  fs.rmSync(probe, { recursive: true, force: true });
}
