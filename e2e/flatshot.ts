/**
 * Pictures of The Long Noon in 2D, from the source (no build): `npx tsx e2e/flatshot.ts <out dir> <what>...`. A what is
 * [`wide`] `map:<id>[:x,y][:flag+flag]`, `fight:<troop>[:bg[:skin[:keys]]]`, `title`, or
 * `keys:[map]:[x,y]:<keys>` (d, u, l, r for arrows; x opens the menu). SPOILERS.
 */
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { phone, sleep } from './lib';

const [out, ...what] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const vite = await createServer({ server: { port: 0 }, logLevel: 'error' });
await vite.listen();
const { browser, page, errors } = await phone();
// `wide` first: the whole of a map at once, one pixel to a pixel
const wide = what[0] === 'wide' && !!what.shift();
if (wide) await page.setViewportSize({ width: 330, height: 243 });
// tsx names inner functions through a helper the page lacks
await page.addInitScript('window.__name = (f) => f');
await page.goto(vite.resolvedUrls!.local[0]);
await page.waitForFunction(() => (window as any).__rpg?.game?.scene?.isActive('title') || (window as any).__rpg?.game?.scene?.isActive('pick'), undefined, { timeout: 60_000 });
await page.evaluate(`(async () => {
  const g = __rpg.game;
  window.__noEnc = true;
  const m = await import('/src/noon/flat/index.ts');
  m.openNoon(g.scene.getScenes(true)[0]);
  window.S = await import('/src/noon/rules/state.ts');
  window.M = (await import('/src/noon/data/world.ts')).NOON_MAPS;
  await new Promise((r) => setTimeout(r, 600));
})()`);
const begin = (o: { map?: string; x?: number; y?: number; flags?: string[] }) => page.evaluate((o) => {
  const w = window as any;
  const st = w.S.newGame();
  st.party = [['maris', 'lancer'], ['smudge', 'mage'], ['juno', 'warrior'], ['teo', 'thief']].map(([id, c]) => w.S.newHero(id, 30, { [c]: 900 }));
  st.flags.push('started', 'smudge', 'ch1_done', ...(o.flags ?? []));
  Object.assign(st, { gold: 5000, inv: { tonic: 9, seaglass: 4 }, charms: { tinrooster: 1, whistle: 1 } });
  const m = w.M[o.map ?? 'oldharbour'];
  // somewhere to stand: the middle of the floor nearest the middle of the map
  let best = [o.x, o.y];
  if (o.x === undefined) {
    let d = 1e9;
    m.rows.forEach((r: string, y: number) => [...r].forEach((c, x) => { const q = Math.hypot(x - r.length / 2, y - m.rows.length / 2); if ('.=:'.includes(c) && q < d) [d, best] = [q, [x, y]]; }));
  }
  Object.assign(st, { map: m.id, x: best[0], y: best[1], dir: 'down' });
  for (const a of m.arrive ?? []) if (a.unless) st.flags.push(a.unless);
  w.__rpg.setNoon(st);
  const g = w.__rpg.game.scene;
  for (const s of g.getScenes(true)) g.stop(s.scene.key);
  g.start('noonroam', {});
}, o);
const type = async (keys: string) => {
  for (const k of keys.split(',')) {
    await page.keyboard.press({ d: 'ArrowDown', u: 'ArrowUp', l: 'ArrowLeft', r: 'ArrowRight' }[k] ?? k);
    await sleep(260);
  }
};
for (const w of what) {
  const [kind, id, a, b, then] = w.split(':');
  try {
    if (kind === 'map') {
      const [x, y] = (a || '').split(',').filter(Boolean).map(Number);
      await begin({ map: id, x, y, flags: (b ?? '').split('+').filter(Boolean) });
      await sleep(900);
      if (wide) await sleep(600);
    } else if (kind === 'fight') {
      await begin({});
      await sleep(500);
      await page.evaluate(([t, bg, skin]) => {
        const r = (window as any).__rpg;
        const g = r.game.scene;
        g.stop('noonroam');
        g.start('noondial', { state: r.noon(), troop: t, ground: { bg: bg || 'coast', skin: skin || undefined }, onDone: () => {} });
      }, [id, a, b]);
      await sleep(3600);
      if (then) await type(then);
    } else if (kind === 'keys') {
      const [x, y] = (a || '').split(',').filter(Boolean).map(Number);
      await begin({ map: id || undefined, x, y });
      await sleep(900);
      await type(b);
    }
    const file = `${out}/${w.replace(/[^a-z0-9_]+/gi, '-')}.png`;
    await page.screenshot({ path: file });
    console.log(file);
  } catch (e) {
    console.log(`FAILED ${w}: ${String(e).slice(0, 250)}`);
  }
}
for (const e of new Set(errors)) console.log('PAGE ERROR', e.slice(0, 600));
await browser.close();
await vite.close();
