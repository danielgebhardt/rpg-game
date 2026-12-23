/**
 * Pictures of the first game in 2D, from the source (no build): `npx tsx e2e/shot2d.ts <out dir> [--size=1440x900] <what>...`.
 * A what is `title`, `pick`, `map:<id>[:x,y][:flag+flag][:keys]` or `fight:<troop>[:bg[:keys]]`; keys are d, u, l, r for arrows,
 * else a key's name, with commas between. A size makes it a computer's window; without one it is a phone.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { phone, sleep } from './lib';

const args = process.argv.slice(2);
const size = args.find((a) => a.startsWith('--size='))?.slice(7).split('x').map(Number);
const [out, ...what] = args.filter((a) => !a.startsWith('--'));
mkdirSync(out, { recursive: true });
const vite = await createServer({ server: { port: 0 }, logLevel: 'error' });
await vite.listen();
const { browser, page: first, errors } = await phone();
const page = size ? await (await browser.newContext({ viewport: { width: size[0], height: size[1] } })).newPage() : first;
if (size) page.on('pageerror', (e) => errors.push(e.message));
await page.addInitScript('window.__name = (f) => f; window.__noEnc = true');
const boot = async (pick = false) => {
  await page.goto(vite.resolvedUrls!.local[0]);
  if (!pick) await page.evaluate('window.__noPick = true');
  await page.waitForFunction(() => ['title', 'pick'].some((k) => (window as any).__rpg?.game?.scene?.isActive(k)), undefined, { timeout: 60_000 });
};
const type = async (keys = '') => {
  for (const k of keys.split(',').filter(Boolean)) {
    await page.keyboard.press({ d: 'ArrowDown', u: 'ArrowUp', l: 'ArrowLeft', r: 'ArrowRight' }[k] ?? k);
    await sleep(260);
  }
};
const begin = async (map: string, at: string, flags: string) => {
  await page.evaluate(async ([map, at, flags]) => {
    const w = window as any;
    const at0 = (p: string) => import(/* @vite-ignore */ p);
    const S = await at0('/src/game/state.ts');
    const M = (await at0('/src/data/maps.ts')).MAPS;
    const { setGame } = await at0('/src/game/session.ts');
    const st = S.newGame();
    st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => S.newHero(id, 45));
    st.gold = 50000;
    st.flags.push('intro_done', 'met_elder', ...flags.split('+').filter(Boolean));
    const m = M[map];
    for (const a of m.arrive ?? []) if (a.unless) st.flags.push(a.unless);
    let best = at ? at.split(',').map(Number) : [1, 1];
    if (!at) {
      let d = 1e9;
      m.rows.forEach((r: string, y: number) => [...r].forEach((c, x) => { const q = Math.hypot(x - r.length / 2, y - m.rows.length / 2); if ('.=:C'.includes(c) && q < d) [d, best] = [q, [x, y]]; }));
    }
    Object.assign(st, { map, x: best[0], y: best[1], dir: 'down' });
    setGame(st);
    const g = w.__rpg.game.scene;
    for (const s of g.getScenes(true)) g.stop(s.scene.key);
    g.start('world', {});
  }, [map, at, flags]);
  await sleep(900);
};
await boot();
for (const w of what) {
  const [kind, id, a = '', b = '', then] = w.split(':');
  try {
    if (kind === 'pick') await boot(true), await sleep(800);
    else if (kind === 'title') await boot(), await page.evaluate(() => { const g = (window as any).__rpg.game.scene; for (const s of g.getScenes(true)) g.stop(s.scene.key); g.start('title', { open: true }); }), await sleep(900);
    else if (kind === 'map') await begin(id, a, b), await type(then);
    else if (kind === 'fight') {
      await begin('brindle', '', '');
      await page.evaluate(([t, bg]) => {
        const g = (window as any).__rpg.game.scene;
        g.stop('world');
        g.start('battle', { troop: t, bg: bg || 'field', onDone: () => {} });
      }, [id, a]);
      await sleep(2600);
      await type(b);
    }
  } catch (e) {
    console.error(w, String(e));
  }
  await page.screenshot({ path: `${out}/${w.replace(/[^a-z0-9]+/gi, '-').slice(0, 60)}.png` });
}
if (errors.length) console.error([...new Set(errors)].join('\n'));
await browser.close();
await vite.close();
