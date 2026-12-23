/** Plays the built page in a phone-sized browser, with the clock stepped by hand so it runs fast without a graphics card. */
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright') as typeof import('playwright');

/* eslint-disable @typescript-eslint/no-explicit-any */
const DRIVER = `
globalThis.__name = (f) => f;
globalThis.D = {
  yield: () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); }),
  async step(n = 1) {
    const h = window.__rpg;
    for (let i = 0; i < n; i++) {
      if (h.world.active) h.world.update(0.05);
      if (h.battle.on) h.battle.update(0.05);
      if (h.title.on) h.title.update(0.05);
      await D.yield();
    }
  },
  /** everything off the screen, whatever was running left to hang */
  clear() {
    const h = window.__rpg;
    h.stop();
    h.ui.modals.length = 0;
    document.querySelectorAll('.title, .battle, .catch, .screen').forEach((e) => e.remove());
    h.ui.root.classList.remove('paged');
    h.title.close();
    if (h.battle.on) {
      const b = h.battle;
      b.on = false; b.anim.clear();
      for (const v of [...b.heroes, ...b.foes]) v.spr.dispose();
      b.fx.dispose(); b.dio.dispose(); b.heroes = []; b.foes = []; b.turn = b.hover = undefined;
    }
    if (h.world.dio) h.world.leaveStage();
    h.ui.root.querySelector('.veil').style.opacity = 0;
  },
  state(o = {}) {
    const h = window.__rpg;
    const st = h.newGame();
    st.party = (o.party ?? 'maris:14,juno:14,teo:14,smudge:14').split(',').map((p) => { const [id, l] = p.split(':'); return h.rest(h.newHero(id, +l, { warrior: 100, mage: 100, cleric: 100, thief: 100 })); });
    st.flags = ['started', 'smudge', 'ch1_done', ...(o.flags ?? [])];
    return st;
  },
  /** stand on a map with no story running */
  async begin(map, x, y, flags = []) {
    const h = window.__rpg;
    D.clear();
    window.__noEnc = true;
    const st = D.state({ flags });
    st.map = map;
    const m = h.maps[map];
    if (x === undefined) {
      const w = Object.values(h.maps).flatMap((q) => q.warps).find((q) => q.to === map);
      x = w ? w.tx : Math.floor(m.rows[0].length / 2); y = w ? w.ty : Math.floor(m.rows.length / 2);
    }
    Object.assign(st, { x, y, dir: 'down' });
    h.setNoon(st);
    const arrive = m.arrive; m.arrive = undefined;
    await h.world.enter();
    m.arrive = arrive;
    document.querySelectorAll('.place').forEach((e) => e.remove());
  },
  async fight(troop, bg, skin, flags = []) {
    const h = window.__rpg;
    D.clear();
    const st = D.state({ flags });
    void h.battle.fight({ state: st, troop, ground: { bg, skin: skin || undefined }, mood: h.world.dio ? h.world.dio.mood : h.DAY });
    for (let i = 0; i < 400 && !document.querySelector('.cmd .row'); i++) { await D.step(2); await new Promise((r) => setTimeout(r, 12)); }
    await D.step(10);
  },
};
`;

export async function open(o: { w?: number; h?: number; dpr?: number } = {}) {
  const root = resolve(import.meta.dirname, '..');
  const server = await preview({ root, build: { outDir: 'dist' }, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: o.w ?? 412, height: o.h ?? 915 }, deviceScaleFactor: o.dpr ?? 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.stack ?? e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(DRIVER);
  await page.goto(server.resolvedUrls!.local[0]);
  await page.waitForFunction(() => (window as any).__rpg);
  await page.evaluate(() => (window as any).__rpg.stop());
  return {
    page,
    errors,
    /** draw the present moment and photograph it */
    async shot(file: string) {
      await page.evaluate(async () => {
        const h = (window as any).__rpg;
        h.stage.autoQuality = false;
        h.stage.settle();
        h.frame(0.016);
        h.frame(0.016);
      });
      await page.screenshot({ path: file });
    },
    async close() {
      await browser.close();
      await server.close();
    },
  };
}
