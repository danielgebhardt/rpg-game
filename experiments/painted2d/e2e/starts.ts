/** The title's Chapters list: every ready-made start opens, plays its first scene and lets the party walk. Needs a server. */
import { mkdirSync } from 'node:fs';
import { phone, serve, sleep } from './storylib.ts';

mkdirSync('shots', { recursive: true });
const { url } = await serve();
const { browser, page, errors } = await phone();
const ok = (name: string, v: unknown) => (console.log(v ? 'ok  ' : 'FAIL', name), v || errors.push(name));
const ev = <T>(s: string) => page.evaluate(s) as Promise<T>;
const idle = `(() => { const w = window.__p2d.world(); return !!w?.player && !w.busy && !window.__p2d.ui.busy && window.__p2d.scene() === w; })()`;

await page.goto(url);
await page.waitForFunction(`window.__p2d?.title && !document.getElementById('boot')`);
await page.waitForSelector('.tap');
await sleep(600);
await page.touchscreen.tap(195, 420);
await page.getByText('Chapters').first().click();
await page.waitForSelector('.pick .row');
await sleep(300);
await page.screenshot({ path: 'shots/chapters.png' });
await page.getByText('2. Port Wyn').click();
await page.getByText('Yes', { exact: true }).click();
await page.waitForFunction(`window.__p2d.world()?.player`, null, { timeout: 15000 });
ok('the list starts chapter 2', (await ev(`window.__p2d.game().map`)) === 'wyn');
await ev(`window.__noEnc = true`);
for (let n = 1; n <= 9; n++) {
  await ev(`window.__p2d.chapter(${n})`);
  await sleep(500);
  for (let i = 0, calm = 0; i < 400 && calm < 3; i++) {
    calm = (await ev<boolean>(idle)) ? calm + 1 : 0;
    if (!calm) await page.keyboard.press('Enter');
    await sleep(100);
  }
  const r = await ev<{ map: string; walks: boolean; party: string }>(`(() => { const w = window.__p2d.world(), g = window.__p2d.game(); return { map: g.map, walks: ['up', 'down', 'left', 'right'].some((d) => w.tryStep(d)), party: g.party.map((h) => h.id + h.level).join(' ') }; })()`);
  ok(`chapter ${n}: ${r.map}, ${r.party}`, r.walks);
  await sleep(300);
}
await browser.close();
console.log(errors.length ? errors.join('\n') : 'all fine');
process.exit(errors.length ? 1 : 0);
