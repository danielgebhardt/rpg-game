/**
 * Pictures of many places from one browser: npx tsx tools/tour.mts <outdir> <chapter> "<flags,to,add>" map:x,y[:dir][:flag] ... (the flag holds at that spot only)
 * (SIZE="390 844", DPR=1). Prints errors; puts them side by side in <outdir>/sheet.png.
 */
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { launch } from './browser.mts';
const [out, ch, flags, ...spots] = process.argv.slice(2);
const [w, h] = (process.env.SIZE ?? '390 844').split(' ').map(Number);
mkdirSync(out, { recursive: true });
const b = await launch();
const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DPR ?? 1) });
p.on('pageerror', (e: Error) => console.log('ERROR', (e.stack ?? e.message).slice(0, 600)));
p.on('console', (m: any) => (m.type() === 'error' || m.type() === 'warning') && !/GPU stall|GL Driver|swiftshader|Failed to load/i.test(m.text()) && console.log(m.type(), m.text().slice(0, 300)));
await p.addInitScript('window.__name=(f)=>f');
const parse = (s: string) => { const [map, xy, dir, flag] = s.split(':'); const [x, y] = xy.split(',').map(Number); return { map, x, y, dir: dir || 'up', flag }; };
const pass = (ms: number) => p.evaluate(async (ms: number) => {
  const e = (window as any).__eng;
  const tick = () => new Promise<void>((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
  for (let t = 0; t < ms; t += 25) { e.advance(25); await tick(); }
}, ms);
const settle = async (map: string) => { for (let i = 0; i < 200; i++) { await pass(50); const s = await p.evaluate((map: string) => { const w = (window as any).__rpg?.world; return w?.live && w.map?.id === map && w.place !== (window as any).__was && !w.loading && !document.querySelector('#loading:not(.gone)'); }, map); if (s) return; if (i % 8 === 0) await p.evaluate(() => (window as any).__eng?.frame(1)); await p.waitForTimeout(40); } console.log('never settled'); };
const shots: string[] = [];
for (const [i, s] of spots.entries()) {
  const q = parse(s);
  if (!i) await p.goto(`${process.env.URL ?? 'http://localhost:5199/index.html'}?manual=1&ch=${ch}&flags=${flags}&map=${q.map}&x=${q.x}&y=${q.y}&dir=${q.dir}`);
  else await p.evaluate((q: any) => { const w = (window as any).__rpg.world; const f = (window as any).__rpg.game.flags as string[]; const o = (window as any).__spot; if (o) f.splice(f.indexOf(o), 1); (window as any).__spot = q.flag; if (q.flag) f.push(q.flag); (window as any).__was = w.place; w.busy = false; w.scriptNo++; void w.warp(q.map, q.x, q.y, q.dir); }, q);
  if (!i) await p.addStyleTag({ content: '.fade,.banner,.say,.toast{display:none!important}' });
  else await p.waitForTimeout(400);
  await settle(q.map);
  await pass(1500);
  await p.evaluate(() => { const e = (window as any).__eng; e.frame(1); e.frame(15); });
  await p.waitForTimeout(120);
  const f = `${out}/${i}-${q.map}.png`;
  await p.screenshot({ path: f });
  shots.push(f);
}
await b.close();
execFileSync('python3', ['-c', `
import sys
from PIL import Image
o,*f=sys.argv[1:]
ims=[Image.open(x).convert('RGB') for x in f]
w,h=ims[0].size; c=6 if w<h else 2; r=(len(ims)+c-1)//c
s=Image.new('RGB',(w*min(c,len(ims)),h*r))
for i,im in enumerate(ims): s.paste(im,(w*(i%c),h*(i//c)))
s.save(o)`, `${out}/sheet.png`, ...shots]);
