/**
 * Checks the built web app as GitHub Pages serves it (under /rpg-game/): Chrome reports no
 * installability errors, the service worker takes control, and the game boots offline.
 * Usage: npm run build && npx tsx e2e/webapp.ts
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { serve, sleep } from './lib.ts';

const { url, close } = await serve();
const exe = process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium';
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'webapp-'));
const ctx = await chromium.launchPersistentContext(profile, {
  ...(fs.existsSync(exe) ? { executablePath: exe } : {}),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  viewport: { width: 412, height: 915 },
});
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
  await ctx.setOffline(true);
  await page.reload();
  await booted();
  await sleep(500);
  console.log('ok: boots offline');
  if (errors.length) fail(errors.join(' | '));
} finally {
  await ctx.close();
  close();
}
