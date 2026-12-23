/** Plays a slime fight and Old Mossback to the end on Auto, then starts every troop once: npx tsx e2e/battle.ts */
import { createRequire } from 'node:module';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('..', import.meta.url).pathname;
const server = await createServer({ root, server: { port: 0, hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors: string[] = [];
let failed = false;
async function open() {
  const page = await browser.newPage({ viewport: { width: 320, height: 640 } });
  page.on('pageerror', (e: any) => errors.push(String(e.stack).slice(0, 500)));
  // art that isn't there yet is allowed: the painted stand-ins take over
  page.on('console', (m: any) => m.type() === 'error' && !/404/.test(m.text()) && errors.push(m.text().slice(0, 500)));
  await page.goto(`http://localhost:${(server.httpServer!.address() as any).port}/e2e/harness.html`);
  await page.waitForFunction('window.H', null, { timeout: 30000 });
  return page;
}
const TAP = `(() => { const c = document.querySelector('#ui > .catch'); if (c && !c.querySelector('button')) c.click(); const a = [...document.querySelectorAll('.btn')].find((b) => b.textContent === 'Auto'); if (a) a.click(); })()`;

async function toEnd(troop: string, bg: string, level: number) {
  const page = await open();
  await page.evaluate(`window.__battleSpeed = 8; H.party(${level}); H.battle('${troop}', '${bg}')`);
  const t0 = Date.now();
  // a hang is a fight where nothing changes any more; a busy machine is only slow
  let was = '';
  let since = Date.now();
  while (!(await page.evaluate('H.result'))) {
    const now = String(await page.evaluate(`(() => { const b = H.scene()?.b; return b ? [b.round, b.over, ...[...b.enemies, ...b.heroes].map((u) => u.hp), document.querySelector('.talk .txt')?.textContent].join() : ''; })()`));
    if (now !== was) [was, since] = [now, Date.now()];
    if (Date.now() - since > 45000 || Date.now() - t0 > 240000) {
      failed = true;
      console.log(`HANG ${troop}:`, await page.evaluate(`document.querySelector('#ui').innerText.slice(0, 400)`));
      await page.screenshot({ path: `${root}e2e/shots/hang-${troop}.png` });
      return page.close();
    }
    await page.evaluate(TAP);
    await page.waitForTimeout(80);
  }
  console.log(`${troop}: ${await page.evaluate('H.result')} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await page.close();
}

async function every(half: number) {
  const page = await open();
  await page.evaluate(`window.__battleSpeed = 6; H.party(40, ['kael', 'lyra', 'tobin', 'vex']).flags.push('tut_tide')`);
  const ids = ((await page.evaluate('Object.keys(H.TROOPS)')) as string[]).filter((_, i) => i % 2 === half);
  const bgs = ['field', 'forest', 'cave', 'tower', 'ash', 'keep', 'snow', 'deep', 'kiln', 'forge', 'mirror', 'vale', 'manor', 'crypt', 'dusk'];
  for (const [i, id] of ids.entries()) {
    const n = errors.length;
    await page.evaluate(`H.battle('${id}', '${bgs[i % bgs.length]}').then(() => { const f = H.frames(); return new Promise((r) => { const w = () => (H.frames() >= f + 4 ? r() : setTimeout(w, 10)); w(); setTimeout(r, 4000); }); })`);
    if (errors.length > n) console.log(`${id}: ${errors[n]}`);
  }
  console.log(`${ids.length} troops started`);
  await page.close();
}
const t = Date.now();
await Promise.all([toEnd('f1', 'field', 5), toEnd('boss_mossback', 'cave', 8)]);
await Promise.all([every(0), every(1)]);
await browser.close();
await server.close();
if (errors.length) console.log(`${errors.length} errors, first:\n${[...new Set(errors)].slice(0, 5).join('\n')}`);
console.log(failed || errors.length ? 'FAIL' : 'ok', `${((Date.now() - t) / 1000).toFixed(0)} s`);
process.exit(failed || errors.length ? 1 : 0);
