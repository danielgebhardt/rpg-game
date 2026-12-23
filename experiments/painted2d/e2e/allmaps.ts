/** Loads every map of the game, walks a few steps in each, and fails on any error. Needs a server (see shot.ts). */
import { chromium } from 'playwright';
import { MAPS } from '../../../src/data/maps';

const base = process.env.P2D_URL ?? 'http://localhost:5199/';
const only = process.argv.slice(2);
const ids = Object.keys(MAPS).filter((m) => !only.length || only.includes(m));
const errors: string[] = [];
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let at = '';
const LANES = 3;
await Promise.all(Array.from({ length: LANES }, async (_, lane) => {
  const page = await browser.newPage({ viewport: { width: 195, height: 422 }, deviceScaleFactor: 1 });
  page.on('console', (m) => (m.type() === 'error' || /shader|compile/i.test(m.text())) && !/404/.test(m.text()) && errors.push(`${at}: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`${at}: ${e.message}`));
  await page.goto(`${base}?step&map=brindle`);
  await page.waitForFunction(() => (window as any).__p2d?.world() && !document.getElementById('boot'));
  for (const id of ids.filter((_, i) => i % LANES === lane)) {
    at = id;
    const r = await page.evaluate(async (id) => {
      const h = (window as any).__p2d;
      (window as any).__noEnc = true;
      const spots: { x: number; y: number }[] = [];
      const M = h.maps;
      for (const m of Object.values(M) as any[]) {
        for (const w of m.warps) if (w.to === id) spots.push({ x: w.tx, y: w.ty });
        if (m.exit?.to === id) spots.push({ x: m.exit.tx, y: m.exit.ty });
      }
      const s = spots[0] ?? { x: 2, y: 2 };
      const st = h.game();
      Object.assign(st, { map: id, x: s.x, y: s.y, dir: 'up' });
      Object.getPrototypeOf(h.world()).runScript = async () => {}; // no story, just the place
      h.restart();
      await h.world().ready;
      const w = h.world();
      h.frameOnce(0.05);
      h.frameOnce(0.05);
      const T = w.terrain;
      const open = T.cells.flat().filter((c: any) => !c.solid).length;
      // walk: tap a few tiles away in each direction
      const from = { ...h.game() };
      w.busy = false;
      for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3], [1, 2]]) {
        if (h.game().map !== id) break;
        w.tapAt(w.player.x + dx, w.player.y + dy);
        if (w.path.length) {
          for (let i = 0; i < 8; i++) w.update(0.05);
          break;
        }
      }
      return { busy: h.ui.busy, wb: w.busy, open, moved: w.player.x !== from.x || w.player.y !== from.y || h.game().map !== id, items: T.items.length, lamps: T.lamps.length };
    }, id);
    if (!r.moved) console.log(id, 'did not walk', JSON.stringify(r));
  }
}));
await browser.close();
console.log(`${ids.length} maps, ${errors.length} errors`);
for (const e of [...new Set(errors)].slice(0, 20)) console.log(e.slice(0, 400));
process.exit(errors.length ? 1 : 0);
