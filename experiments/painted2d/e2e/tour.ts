/**
 * A contact sheet of places: every map (or those matching a pattern), a few spots each, as small pictures.
 *   npx tsx e2e/tour.ts <out dir> [regex] [spots=1]     needs a server on P2D_URL (default http://localhost:5199/)
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { MAPS } from '../../../src/data/maps';

const [out = 'shots/tour', re = '.', spots = '1'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const ids = Object.keys(MAPS).filter((id) => new RegExp(re).test(id));
const base = process.env.P2D_URL ?? 'http://localhost:5199/';
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
/** walkable-looking spots spread over the map: near its people, chests and doors */
function places(id: string, n: number) {
  const m = MAPS[id];
  const near = [...m.npcs, ...m.chests, ...(m.objects ?? []), ...m.warps].map((o) => ({ x: o.x, y: o.y + 1 }));
  const ok = near.filter((p) => ".,*=:_CxY5;".includes(m.rows[p.y]?.[p.x] ?? '#'));
  const mid = { x: m.rows[0].length >> 1, y: m.rows.length >> 1 };
  const list = ok.length ? ok : [mid];
  return Array.from({ length: Math.min(n, list.length) }, (_, i) => list[Math.floor((i * list.length) / Math.min(n, list.length))]);
}
const jobs = ids.flatMap((id) => places(id, Number(spots)).map((p, i) => ({ id, i, ...p })));
const missing: Record<string, string[]> = {};
await Promise.all([0, 1].map(async (w) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 0.6 });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log('[error]', m.text().slice(0, 300)));
  await page.goto(`${base}?step&map=brindle&party=kael,lyra,tobin,vex&res=1`);
  await page.waitForFunction(() => (window as any).__p2d?.world() && !document.getElementById('boot'), null, { timeout: 60000 });
  for (const j of jobs.filter((_, k) => k % 2 === w)) {
    const miss = await page.evaluate(async (j) => {
      const h = (window as any).__p2d;
      (window as any).__noEnc = true;
      (window as any).__missing.clear();
      Object.assign(h.game(), { map: j.id, x: j.x, y: j.y, dir: 'down' });
      Object.getPrototypeOf(h.world()).runScript = async () => {}; // no story, just the place
      h.restart();
      await h.world().ready;
      for (let i = 0; i < 4; i++) { h.frameOnce(0.8); await new Promise((r) => setTimeout(r, 0)); }
      return [...(window as any).__missing] as string[];
    }, j);
    if (miss.length) missing[j.id] = [...new Set([...(missing[j.id] ?? []), ...miss])];
    writeFileSync(`${out}/${j.id}-${j.i}.jpg`, await page.screenshot({ type: 'jpeg', quality: 80 }));
  }
}));
console.log(jobs.length, 'pictures; missing art:', JSON.stringify(missing));
await browser.close();
