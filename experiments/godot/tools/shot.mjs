// Plays the built game in a phone-sized Chromium and takes pictures.
//   node tools/shot.mjs out/ "wait 3; shot a; req debug.warp {\"map\":\"brindle\"}; wait 4; tap 200 400; shot b"
// Commands: wait s | shot name | req method json | tap x y | drag x y dx dy s | key Name | next n (taps through n lines) | go x y [s] | eval js | until js (max 60 s)
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }
const [, , out, script, ...rest] = process.argv;
const dsf = Number(rest.find((a) => a.startsWith('--dsf='))?.slice(6) ?? 1), W = Number(rest.find((a) => a.startsWith('--w='))?.slice(4) ?? 390), H = Number(rest.find((a) => a.startsWith('--h='))?.slice(4) ?? 844);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), process.env.BUILD ? path.resolve(process.env.BUILD) : '../build');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.webp': 'image/webp', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream' }); r.end(b); } }); }).listen(0);
const url = `http://localhost:${srv.address().port}/`;
fs.mkdirSync(out, { recursive: true });
const b = await pw.chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf });
let errs = 0;
page.on('console', (m) => { const t = m.text(); if (/GL Driver Message|GPU stall/.test(t)) return; if (errs++ < 60) console.log(`[${m.type()}]`, t.slice(0, 400)); });
page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 600)));
const t0 = Date.now();
await page.goto(url);
await page.waitForFunction(() => globalThis.DSBooted || document.getElementById('load') === null, null, { timeout: 120000 }).catch(() => console.log('! never got past loading'));
console.log('ready after', ((Date.now() - t0) / 1000).toFixed(1), 's');
for (const c of script.split(';').map((s) => s.trim()).filter(Boolean)) {
  const [k, ...a] = c.split(' ');
  try {
    if (k === 'wait') await page.waitForTimeout(a[0] * 1000);
    else if (k === 'shot') await page.screenshot({ path: path.join(out, a[0] + '.png'), timeout: 60000 });
    else if (k === 'req') console.log(k, a[0], (await page.evaluate(([m, j]) => DS.req(m, j), [a[0], a.slice(1).join(' ')])).slice(0, 300));
    else if (k === 'tap') { await page.mouse.move(+a[0], +a[1]); await page.mouse.down(); await page.waitForTimeout(120); await page.mouse.up(); }
    else if (k === 'drag') { await page.mouse.move(+a[0], +a[1]); await page.mouse.down(); await page.mouse.move(+a[0] + +a[2] / 2, +a[1] + +a[3] / 2); await page.mouse.move(+a[0] + +a[2], +a[1] + +a[3]); await page.waitForTimeout(a[4] * 1000); await page.mouse.up(); }
    else if (k === 'key') await page.keyboard.press(a[0], { delay: 100 });
    else if (k === 'next') for (let i = 0; i < +a[0]; i++) { await page.mouse.click(W / 2, H * 0.4, { delay: 100 }); await page.waitForTimeout(350); }
    else if (k === 'go') { // go x y [max s]: walk to a tile (through talk, choices and fights) until there, or on another map
      const st = () => page.evaluate(() => ({ s: JSON.parse(DS.req('state', '{}')), ask: globalThis.DSAsk ?? '' }));
      const from = (await st()).s, t = Date.now(); let sent = 0;
      for (;;) {
        const { s, ask } = await st();
        if (Date.now() - t > (a[2] ?? 50) * 1000) { console.log('! go timed out at', s.map, s.x, s.y, ask); break; }
        if (ask === 'say') await page.mouse.click(W / 2, H * 0.3, { delay: 60 });
        else if (ask === 'choose') { await page.mouse.click(W * 0.62, H * 0.725, { delay: 60 }); await page.waitForTimeout(400); }
        else if (!s.busy && !s.walking) {
          if (sent && (s.map !== from.map || (s.x === +a[0] && s.y === +a[1]) || sent > 3)) break;
          sent++; await page.evaluate(([x, y]) => DS.req('tap', JSON.stringify({ x, y })), [+a[0], +a[1]]);
        }
        await page.waitForTimeout(250);
      }
      const e = (await st()).s; console.log('go', a.slice(0, 2).join(','), '>', e.map, e.x, e.y, ((Date.now() - t) / 1000).toFixed(0) + 's');
    }
    else if (k === 'eval') console.log(JSON.stringify(await page.evaluate(a.join(' '))));
    else if (k === 'until') await page.waitForFunction(a.join(' '), null, { timeout: 60000 });
    else console.log('? ' + c);
  } catch (e) { console.log('!', c, String(e).split('\n')[0]); }
}
await b.close();
srv.close();
