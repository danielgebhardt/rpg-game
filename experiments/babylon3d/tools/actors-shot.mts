/** npx tsx tools/actors-shot.mts out.png 'hero:kael,mon:slime' | 're:^npc' | 'art:slime,art:bat' cols cell 'act=attack&t=0.4&yaw=150' */
import { launch } from './browser.mts';
const [out, list, cols = '6', cell = '170', extra = ''] = process.argv.slice(2);
const b = await launch();
const p = await b.newPage({ viewport: { width: +cols * +cell, height: 400 } });
p.on('pageerror', (e: any) => { console.log('page error', e.stack); process.exit(1); });
p.on('console', (m: any) => m.type() === 'error' && console.log(m.text().slice(0, 300)));
const n = list.startsWith('re:') || list.startsWith('art:') ? +(process.env.N ?? 24) : list.split(',').length;
await p.setViewportSize({ width: +cols * +cell, height: Math.ceil(n / +cols) * +cell });
await p.goto(`http://localhost:5199/actors.html?list=${encodeURIComponent(list)}&cols=${cols}&${extra}`);
await p.waitForFunction(() => document.title === 'done', null, { timeout: 55000 });
const log: string[] = await p.evaluate(() => (window as any).__out.log);
for (const l of log) console.log(l);
await p.screenshot({ path: out });
await b.close();
