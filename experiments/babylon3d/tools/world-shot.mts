/**
 * Walks about and saves pictures. npx tsx tools/world-shot.mts <outdir> "<query>" "<steps>" [w] [h] [dpr]
 * Steps: a number = ms of game time; s:name = picture; key:z = a key; tap:x,y = tap a tile; go:x,y = tap and walk there;
 * js:<code without spaces>; say = tap through all dialogue; battle = fight on by itself until it ends
 */
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mts';
const [out, query, steps, w = '390', h = '844', dpr = '1'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const b = await launch();
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr });
p.on('response', (r: any) => r.status() === 404 && console.log('404', r.url()));
let bad = 0;
p.on('pageerror', (e: Error) => ++bad && console.log('ERROR', (e.stack ?? e.message).slice(0, 900)));
p.on('console', (m: any) => (m.type() === 'error' || m.type() === 'warning') && !/GPU stall|GL Driver|swiftshader/i.test(m.text()) && console.log(m.type(), m.text().slice(0, 500)));
await p.addInitScript('window.__name=(f)=>f');
await p.goto(`${process.env.URL ?? 'http://localhost:5199/index.html'}?manual=1&${query}`);
const pass = (ms: number) => p.evaluate(async (ms: number) => {
  const e = (window as any).__eng;
  const tick = () => new Promise<void>((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
  for (let t = 0; t < ms; t += 25) { e.advance(25); await tick(); }
}, ms);
const st = () => p.evaluate(() => { const w = (window as any).__rpg?.world; return { live: w?.live, busy: w?.busy, loading: w?.loading || !!document.querySelector('#loading:not(.gone)'), moving: w?.moving || w?.path?.length > 0 || !!w?.goal }; });
const draw = () => p.evaluate(() => { const e = (window as any).__eng; e.frame(1); e.frame(15); });
const shot = async (n: string) => { await draw(); await p.waitForTimeout(250); await p.screenshot({ path: `${out}/${n}.png` }); };
const t0 = Date.now();
const settle = async () => { for (let i = 0; i < 220 && !bad; i++) { await pass(50); const s = await st(); if (s.live && !s.loading) return true; if (i % 10 === 0) await draw(); await p.waitForTimeout(60); } console.log('never settled'); return false; };
if (query.includes('map=')) { await settle(); console.log('ready', Date.now() - t0); await draw(); await pass(700); }
else for (let i = 0; i < 600 && !(await p.$('.titlescreen')); i++) { await pass(50); await draw(); await p.waitForTimeout(50); }
for (const s of steps.split(' ').filter(Boolean)) {
  if (/^\d+$/.test(s)) await pass(+s);
  else if (s.startsWith('real:')) await p.waitForTimeout(+s.slice(5));
  else if (s.startsWith('s:')) await shot(s.slice(2));
  else if (s.startsWith('key:')) { await p.keyboard.press(s.slice(4)); await pass(60); }
  else if (s.startsWith('click:')) { await p.click(s.slice(6).replaceAll('_', ' ')); await pass(100); }
  else if (s.startsWith('w:')) await p.waitForTimeout(+s.slice(2));
  else if (s.startsWith('js:')) console.log(JSON.stringify(await p.evaluate(s.slice(3).replaceAll('~', ' '))));
  else if (s.startsWith('tap:') || s.startsWith('go:')) {
    const [x, y] = s.split(':')[1].split(',').map(Number);
    await p.evaluate(([x, y]: number[]) => (window as any).__rpg.world.tapTile(x, y), [x, y]);
    if (s.startsWith('go:')) for (let i = 0; i < 80; i++) { await pass(200); const q = await st(); if (!q.moving || q.busy) break; }
    await settle();
  } else if (s === 'say') { for (let i = 0; i < 60; i++) { await pass(150); if (!(await p.$('.say'))) { await pass(300); if (!(await p.$('.say'))) break; } await p.keyboard.press('z'); await p.waitForTimeout(20); } }
  else if (s === 'settle') await settle();
  else if (s.startsWith('fight')) {
    // plays a battle with Auto (fight:all = All out) to its end
    const inB = () => p.evaluate(() => !!(window as any).__rpg.battle);
    for (let i = 0; i < 100 && !(await inB()); i++) { await pass(100); await p.waitForTimeout(20); }
    let n = 0;
    for (; n < 700 && (await inB()); n++) {
      const el = (await p.$(s === 'fight:all' ? '[data-act=allout]' : '[data-act=auto]')) ?? (await p.$('.cmd[data-act=attack]')) ?? (await p.$('[data-act^=target]'));
      if (el) await el.click({ timeout: 800 }).catch(() => 0);
      else if (await p.$('.say')) await p.keyboard.press('z');
      await pass(600);
      await p.waitForTimeout(8);
    }
    await settle();
    console.log('fight done', n);
  }
}
console.log(JSON.stringify(await p.evaluate(() => { const g = (window as any).__rpg.game; return { map: g.map, x: g.x, y: g.y, flags: g.flags.slice(-8), draws: (window as any).__eng.scene.getActiveMeshes().length, tris: (window as any).__eng.scene.getActiveIndices() / 3, top: Object.entries((window as any).__eng.scene.getActiveMeshes().data.filter(Boolean).reduce((a: any, m: any) => { const k = m.name.split('|')[0]; a[k] = (a[k] ?? 0) + (m.getTotalIndices() / 3) * (m.thinInstanceCount || 1); return a; }, {})).sort((a: any, b: any) => b[1] - a[1]).slice(0, 8).map((e) => e.join(' ')) }; })), Date.now() - t0, 'ms');
await b.close();
