import { launch } from './browser.mts';
import { readdirSync } from 'node:fs';
// tsx tools/sheet.mts out.png dirAbs 'a,b,c'|'re:regex' cols cell extra
const [out, dir, sel, cols = '6', cell = '170', extra = ''] = process.argv.slice(2);
let n = sel.startsWith('re:') ? readdirSync(dir).filter((f) => new RegExp(sel.slice(3)).test(f)).map((f) => f.replace(/\.glb$/, '')) : sel.split(',');
const b = await launch();
const rows = Math.ceil(n.length / +cols);
const p = await b.newPage({ viewport: { width: +cols * +cell, height: rows * +cell } });
p.on('console', (m: any) => m.type() === 'log' && /fail/.test(m.text()) && console.log(m.text()));
p.on('pageerror', (e: any) => console.log(e.message));
await p.goto(`http://localhost:5199/viewer.html?dir=/@fs${dir}&cols=${cols}&n=${n.join(',')}&${extra}`);
await p.waitForFunction(() => document.title === 'done', null, { timeout: 120000 });
await p.screenshot({ path: out });
await b.close();
