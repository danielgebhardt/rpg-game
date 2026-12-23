/**
 * Plays a battle and saves pictures. npx tsx tools/battle-shot.mts <outdir> "<query>" "<steps>" [w] [h]
 * Steps, separated by spaces: a number = let that many ms pass; s:name = picture; anything else = press the button with that data-act
 * (or a skill/item's data-id, pressed twice); auto = play on by itself to the end.
 */
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mts';
const [out, query, steps, w = '390', h = '844'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const b = await launch();
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
p.on('response', (r: any) => r.status() === 404 && console.log('404', r.url()));
p.on('pageerror', (e: Error) => console.log('ERROR', e.message.slice(0, 600)));
p.on('console', (m: { type(): string; text(): string }) => m.type() === 'error' && console.log('console', m.text().slice(0, 300)));
await p.addInitScript('window.__name=(f)=>f');
await p.goto(`http://localhost:5199/battle.html?manual=1&${query}`);
await p.waitForFunction(() => (window as any).__rpg?.battle || (window as any).__rpg?.result, null, { timeout: 60000 });
/** passes game time without drawing (much quicker on a CPU) */
const pass = (ms: number) => p.evaluate(async (ms: number) => {
  const e = (window as any).__eng;
  const tick = () => new Promise<void>((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
  for (let t = 0; t < ms; t += 25) { e.advance(25); await tick(); }
}, ms);
/** runs time until the battle asks for something */
const until = async (sel: string, max = 60000) => { for (let t = 0; t < max; t += 500) { if (await p.$(sel)) return true; await pass(500); await p.waitForTimeout(5); } return false; };
const shot = async (n: string) => { await p.evaluate(() => { const e = (window as any).__eng; e.frame(1); e.frame(15); }); await p.waitForTimeout(260); await p.screenshot({ path: `${out}/${n}.png` }); };
const t0 = Date.now();
while (!(await p.evaluate(() => !!(window as any).__rpg.battle?.rig))) { await pass(100); await p.waitForTimeout(80); }
console.log('built', Date.now() - t0);
await shot('_warm');
for (const s of steps.split(' ').filter(Boolean)) {
  if (/^\d+$/.test(s)) await pass(+s);
  else if (s.startsWith('s:')) await shot(s.slice(2));
  else if (s === 'cmd') console.log('cmd', await until('.cmd'));
  else if (s === 'say') { await until('.say'); await p.waitForTimeout(1500); await p.keyboard.press('z'); await p.waitForTimeout(200); }
  else if (s.startsWith('auto')) {
    const kind = s === 'autoall' ? 'allout' : 'auto';
    const end = Date.now() + 240000;
    let r = null;
    while (Date.now() < end && !(r = await p.evaluate(() => (window as any).__rpg.result))) {
      const el = await p.$(`[data-act=${kind}]`) ?? (await p.$('.cmd[data-act=attack]')) ?? (await p.$('[data-act^=target]'));
      if (el) await el.click();
      else if (await p.$('.say')) await p.keyboard.press('z');
      await pass(600);
      await p.waitForTimeout(8);
    }
    console.log(query, '->', r, JSON.stringify(await p.evaluate(() => (window as any).__rpg.leak)));
  } else {
    const e = (await p.$(`[data-act="${s}"]`)) ?? (await p.$(`[data-id="${s}"]`));
    if (!e) { console.log('no button', s); continue; }
    await e.click();
    const id = await p.$(`[data-id="${s}"].sel`);
    if (id) await id.click().catch(() => 0);
    await p.waitForTimeout(30);
  }
}
await b.close();
