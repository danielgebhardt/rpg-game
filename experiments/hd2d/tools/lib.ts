/** Plays the built experiment in a phone-sized browser, with the clock stepped by hand so it runs fast without a graphics card. */
import { writeFileSync } from 'node:fs';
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
      // the credits: hurried along, then tapped away
      if (h.credits?.on) { h.credits.held = true; h.credits.update(0.05); if (document.querySelector('.credits .hint')) dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); }
      await D.yield();
    }
  },
  idle() { const h = window.__hd; return h.world.active && !h.world.busy && !h.ui.busy && !h.world.at.moving && !h.world.path.length && !h.world.goal && !h.battle.on; },
  strong: true, last: '', stuck: 0, said: [],
  poke() {
    const h = window.__hd;
    if (!h.ui.busy) return;
    if (D.cap && h.battle.on) for (const u of h.battle.b.enemies) u.hp = Math.min(u.hp, D.cap);
    if (D.strong && h.battle.on) for (const u of h.battle.b.heroes) if (u.hp > 0) u.hp = Math.max(u.hp, u.mhp);
    // an open list with a Leave row (campfire, notice board): what the test asked for with D.want, else Leave
    const rows = h.battle.on || document.querySelector('.screen') ? [] : [...document.querySelectorAll('.list')].filter((l) => !l.closest('.leaving')).flatMap((l) => [...l.querySelectorAll('.row')]);
    const label = (r) => (r.querySelector('.row-label') ?? r).textContent;
    if (rows.length && label(rows[rows.length - 1]).startsWith('Leave')) {
      const w = D.want.length ? rows.findIndex((r) => label(r).includes(D.want[0])) : rows.length - 1;
      D.menus.push(rows.map(label).join(' | '));
      if (w < 0) throw new Error('no row ' + D.want[0] + ' in ' + rows.map(label));
      D.want.shift();
      const at = rows.findIndex((r) => r.classList.contains('sel'));
      for (let i = at; i !== w; i += Math.sign(w - at)) h.ui.key(w > at ? 'down' : 'up');
      return void h.ui.key('ok');
    }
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
  /** rows to pick, in order, the next times a list with a Leave row opens; and what those lists offered */
  cap: 0, want: [], menus: [],
  has: (...f) => f.every((x) => window.__hd.game().flags.includes(x)),
  /** start on a map with a party ("kael:12,lyra:12"), flags and more state (inv, ship, gold...) */
  async begin(map, x, y, party, flags = [], more = {}) {
    const h = window.__hd;
    h.stop(); h.battle.speed = 4; window.__noEnc = true;
    if (h.title.on) h.title.close();
    h.ui.closeAll();
    document.querySelectorAll('.title').forEach((e) => e.remove());
    if (h.world.active) h.world.leaveStage();
    const st = h.newGame();
    const { hero = {}, ...rest } = more;
    st.party = party.split(',').map((p) => { const [id, l] = p.split(':'); const u = h.newHero(id, +l); if (hero[id]) { u.attuned = hero[id].attuned ?? u.attuned; Object.assign(u.equip, hero[id].equip ?? {}); } return u; });
    h.healAll(st);
    st.flags.push(...flags);
    Object.assign(st, rest, { map, x, y });
    h.setGame(st);
    void h.world.enter();
    await D.settle();
  },
  /** jump to another map, letting its arrival scene play */
  async warp(map, x, y, dir = 'up', then) {
    await window.__hd.world.warp(map, x, y, dir, then);
    await D.settle();
    return window.__hd.game().map;
  },
  /** tap rows by name, one list after another (a list that wants a second tap gets it) */
  async pick(...labels) {
    const h = window.__hd;
    const name = (r) => (r.querySelector('.row-label') ?? r).textContent;
    const rows = () => [...document.querySelectorAll('.list:not(.stale) .row')].reverse().filter((r) => !r.closest('.leaving'));
    // the row with just that name, else the last one with it in ("Sell", not "Sell old gear")
    const row = (l) => rows().find((r) => name(r) === l) ?? rows().find((r) => name(r).includes(l));
    for (const l of labels) {
      let r; const t0 = performance.now();
      while (!(r = row(l))) {
        await D.step(1);
        await new Promise((q) => setTimeout(q, 10));
        if (performance.now() - t0 > 9000) throw new Error('no row ' + l + ': ' + [...document.querySelectorAll('.row')].map((e) => e.textContent));
      }
      const list = r.closest('.list');
      r.click();
      await D.step(1);
      if (list.isConnected && !list.classList.contains('stale') && !list.closest('.leaving') && r.classList.contains('sel')) r.click();
      await D.step(1);
    }
    void h;
  },
  /** one step off or onto something (map edges) */
  async push(dir) { window.__hd.world.tryStep(dir); await D.settle(); return window.__hd.game().map; },
};
`;

export async function open(o: { w?: number; h?: number; dpr?: number } = {}) {
  const server = await preview({ build: { outDir: process.env.OUT ?? 'dist' }, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: o.w ?? 412, height: o.h ?? 915 }, deviceScaleFactor: o.dpr ?? 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.stack ?? e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(DRIVER);
  // COV=<file>: which scripts, maps and fights a run really went through
  const seen = new Set<string>();
  if (process.env.COV) {
    page.on('console', (m) => m.text().startsWith('cov ') && seen.add(m.text().slice(4)));
    await page.addInitScript(() => {
      const wait = setInterval(() => {
        const w = (window as any).__hd?.world;
        if (!w) return;
        clearInterval(wait);
        for (const [k, name] of [['runScript', 'script'], ['battle', 'troop'], ['enter', 'map']]) {
          const f = w[k].bind(w);
          w[k] = (...a: any[]) => (console.debug('cov ' + name + ' ' + (k === 'enter' ? (window as any).__hd.game().map : a[0])), f(...a));
        }
      }, 5);
    });
  }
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
      if (process.env.COV) writeFileSync(process.env.COV, [...seen].sort().join('\n'));
      await browser.close();
      await server.close();
    },
  };
}

/** A chapter check: `t(name, body, truth)` runs driver code in the page, then says whether `truth` holds. A failed step is photographed and the rest goes on. */
export async function chapter(name: string, run: (t: (name: string, body: string, truth?: string) => Promise<void>, g: Awaited<ReturnType<typeof open>>) => Promise<void>) {
  const out = process.argv[2] ?? '/tmp/s';
  const only = process.argv[3];
  const g = await open({ w: 240, h: 420 });
  const t0 = Date.now();
  let n = 0;
  let bad = 0;
  await run(async (what, body, truth = 'true') => {
    if (only && n && !what.includes(only)) return;
    const t = Date.now();
    let why = '';
    let good = false;
    try {
      good = !!(await g.page.evaluate(`(async () => { D.want = []; D.cap = 0; D.strong = true; ${body}; return ${truth}; })()`));
    } catch (e) {
      why = ` ${String(e).slice(0, 500)}`;
    }
    n++;
    if (!good) {
      bad++;
      why += ` at ${await g.page.evaluate('JSON.stringify([__hd.world.at, D.flags().slice(-8), D.menus.slice(-2), [...document.querySelectorAll("#ui .say-text, #ui .row")].map((e) => e.textContent).slice(-6)])').catch(() => '?')}`;
      await g.shot(`${out}/${name}-fail${bad}.png`).catch(() => {});
    }
    console.log(good ? 'ok:' : 'FAIL:', what, `${((Date.now() - t) / 1000).toFixed(1)}s`, why);
  }, g).catch((e) => (bad++, console.log('FAIL:', String(e).slice(0, 600))));
  if (g.errors.length) bad++;
  console.log(g.errors.length ? `FAIL: page errors: ${[...new Set(g.errors)].slice(0, 5).join('\n').slice(0, 2000)}` : 'ok: no page errors');
  console.log(`${name}: ${n} steps, ${bad} failed, ${Math.round((Date.now() - t0) / 1000)}s`);
  await g.close();
  process.exitCode = bad ? 1 : 0;
}
