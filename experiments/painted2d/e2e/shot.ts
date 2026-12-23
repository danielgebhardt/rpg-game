/**
 * Takes a picture of the experiment on a phone-sized screen.
 *   npx tsx e2e/shot.ts <out.png> "<query>" [seconds=1.5] [scale=2]     e.g. shots/brindle.png "map=brindle"
 * Needs a server (npm run dev or preview); URL in P2D_URL, default http://localhost:5199/.
 * The clock is stepped by hand (?step), so slow software rendering doesn't matter. Several shots: repeat "out query" pairs with --.
 */
import { chromium } from 'playwright';

const base = process.env.P2D_URL ?? 'http://localhost:5199/';
const jobs = process.argv.slice(2).join('\u0000').split('\u0000--\u0000').map((j) => j.split('\u0000'));
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [out, query, secs = '1.5', scale = '2'] of jobs) {
  const t0 = Date.now();
  const page = await browser.newPage({ viewport: /(^|&)wide/.test(query) ? { width: 844, height: 390 } : { width: 390, height: 844 }, deviceScaleFactor: Number(scale) });
  page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && !/404|ReadPixels/.test(m.text()) && console.log(`[${m.type()}]`, m.text().slice(0, 1500)));
  page.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack?.split('\n')[1]));
  await page.goto(`${base}?step&${query}`);
  await page.waitForFunction(() => (window as any).__p2d && !document.getElementById('boot'), null, { timeout: 60000 });
  await page.waitForFunction((b) => { const h = (window as any).__p2d; return h.scene() && (!b || h.scene() !== h.world()); }, /battle=/.test(query), { timeout: 60000 });
  await page.evaluate(async (s) => {
    const h = (window as any).__p2d;
    (window as any).__noEnc = true;
    await h.scene()?.ready;
    // a few long steps are enough: every step draws, and drawing is what is slow here
    const n = /battle=/.test(location.search) ? Math.ceil(s * 3) : 6;
    for (let i = 0; i < n; i++) {
      h.frameOnce(s / n);
      await new Promise((r) => setTimeout(r, 0));
    }
  }, Number(secs));
  const talk = /talk=(\w+)/.exec(query)?.[1]; // a script to run, e.g. talk=elder
  if (talk) {
    await page.evaluate((id) => void (window as any).__p2d.world().runScript(id), talk);
    await page.waitForTimeout(1500);
    await page.evaluate(() => (window as any).__p2d.frameOnce(0.1));
  }
  await page.waitForTimeout(60);
  await page.screenshot({ path: out });
  const info = await page.evaluate(() => ({ missing: [...(window as any).__missing], stats: (window as any).__p2d.painter.stats }));
  console.log(out, `${Date.now() - t0}ms`, JSON.stringify(info).slice(0, 900));
  await page.close();
}
await browser.close();
