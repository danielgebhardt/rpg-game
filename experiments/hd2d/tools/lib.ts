/** Plays the built experiment in a phone-sized browser, with the clock stepped by hand so it runs fast without a graphics card. */
import { createRequire } from 'node:module';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright') as typeof import('playwright');

/* eslint-disable @typescript-eslint/no-explicit-any */
const DRIVER = `
globalThis.__name = (f) => f;
globalThis.D = {
  yield: () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); }),
  async step(n = 1) {
    const h = window.__hd;
    for (let i = 0; i < n; i++) {
      if (h.world.active) h.world.update(0.05);
      if (h.battle.on) h.battle.update(0.05);
      if (h.title.on) h.title.update(0.05);
      await D.yield();
    }
  },
  idle() { const h = window.__hd; return h.world.active && !h.world.busy && !h.ui.busy && !h.world.at.moving && !h.world.path.length && !h.world.goal && !h.battle.on; },
  strong: true, last: '', stuck: 0, said: [],
  poke() {
    const h = window.__hd;
    if (!h.ui.busy) return;
    if (D.strong && h.battle.on) for (const u of h.battle.b.heroes) if (u.hp > 0) u.hp = Math.max(u.hp, u.mhp);
    h.ui.key(document.querySelector('.screen') ? 'cancel' : 'ok');
  },
  /** walk to a tile (through talk and fights), until standing there, or on another map */
  async go(x, y, o = {}) {
    const h = window.__hd; const m0 = h.world.at.map; const t0 = performance.now(); let tries = 0;
    for (;;) {
      await D.step(1);
      if (performance.now() - t0 > (o.ms ?? 25000)) throw new Error('go ' + m0 + ' ' + x + ',' + y + ' timed out at ' + JSON.stringify(h.world.at));
      if (h.ui.busy) { D.poke(); await new Promise((r) => setTimeout(r, 15)); continue; }
      if (!D.idle()) continue;
      const a = h.world.at;
      if (a.map !== m0) { await D.settle(); return a.map; }
      if (a.x === x && a.y === y) { await D.settle(); return h.world.at.map; }
      if (o.near && Math.abs(a.x - x) + Math.abs(a.y - y) <= o.near && tries) { await D.settle(); return a.map; }
      if (tries) await D.step(12);
      if (++tries > 40) throw new Error('go ' + m0 + ' ' + x + ',' + y + ' stuck at ' + JSON.stringify(a));
      h.world.tapAt(x, y);
    }
  },
  /** talk to, open or use whatever is on a tile */
  async use(x, y) {
    const h = window.__hd; const t0 = performance.now(); let used = false;
    for (;;) {
      await D.step(1);
      if (performance.now() - t0 > 30000) throw new Error('use ' + x + ',' + y + ' timed out at ' + JSON.stringify(h.world.at));
      if (h.ui.busy) { used = true; D.poke(); await new Promise((r) => setTimeout(r, 15)); continue; }
      if (!D.idle()) { if (h.world.busy) used = true; continue; }
      if (used) { await D.settle(); return h.world.at.map; }
      h.world.tapAt(x, y);
      await D.step(2);
    }
  },
  async settle(ms = 25000) {
    const h = window.__hd; const t0 = performance.now(); let calm = 0;
    while (calm < 6) {
      await D.step(1);
      if (performance.now() - t0 > ms) throw new Error('settle timed out ' + JSON.stringify(h.world.at));
      if (h.ui.busy) { calm = 0; D.poke(); await new Promise((r) => setTimeout(r, 15)); } else calm = D.idle() ? calm + 1 : 0;
    }
  },
  flags: () => window.__hd.game().flags,
};
`;

export async function open(o: { w?: number; h?: number; dpr?: number } = {}) {
  const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: o.w ?? 412, height: o.h ?? 915 }, deviceScaleFactor: o.dpr ?? 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.stack ?? e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(DRIVER);
  await page.goto(server.resolvedUrls!.local[0]);
  await page.waitForFunction(() => (window as any).__hd);
  return {
    page,
    errors,
    /** draw the present moment and photograph it */
    async shot(file: string) {
      await page.evaluate(async () => {
        const h = (window as any).__hd;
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
