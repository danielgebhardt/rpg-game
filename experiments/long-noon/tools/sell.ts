/** Selling old gear: a tab per kind of item, and the list stays put after a sale. `npx tsx tools/sell.ts [<dir for pictures>]` after a build. */
import { ITEMS } from '../../../src/noon/data/items';
import { open } from './lib';

const out = process.argv[2];
const g = await open({ dpr: out ? 2 : 1 });
let bad = 0;
const check = (ok: boolean, what: string) => {
  console.log(ok ? 'ok' : 'FAIL', what);
  if (!ok) bad++;
};
const D = (s: string) => g.page.evaluate(`(async () => { const wait = async () => { await D.step(2); await new Promise((r) => setTimeout(r, 40)); }; ${s} })()`);
const look = () => D(`const l = document.querySelector('.screen .list'); return { top: l.scrollTop, on: document.querySelector('.tab.on').textContent, rows: [...l.querySelectorAll('.row-label')].map((e) => e.textContent) }`) as Promise<{ top: number; on: string; rows: string[] }>;
const bag = Object.values(ITEMS).filter((i) => i.price && i.kind !== 'key').map((i) => i.id);
await D(`await D.begin('portwyn'); const w = __rpg.world; __rpg.noon().inv = Object.fromEntries(${JSON.stringify(bag)}.map((i) => [i, 1])); void w.ctx().shop('portwyn'); await wait();
  while (!document.querySelector('.menu-grid .row')) await wait();
  document.querySelectorAll('.menu-grid .row')[1].click(); await wait(); if (!document.querySelector('.tabs')) { document.querySelectorAll('.menu-grid .row')[1].click(); await wait(); }
  [...document.querySelectorAll('.tab')].find((t) => t.textContent === 'Weapons').click(); await wait();
  document.querySelector('.screen .list').scrollTop = 260; document.querySelectorAll('.screen .row')[8].click(); await wait()`);
let v = await look();
check(v.on === 'Weapons' && v.rows.length === bag.filter((i) => ITEMS[i].kind === 'weapon').length, 'the weapons have a tab of their own');
if (out) await g.shot(`${out}/noon-sell.png`);
for (let n = 0; n < 3; n++) {
  const next = v.rows[9];
  await D(`document.querySelector('.screen .act').click(); await wait(); [...document.querySelectorAll('.row')].findLast((r) => r.textContent.startsWith('Sell for')).click(); await wait()`);
  const now = await look();
  check(now.rows.length === v.rows.length - 1 && now.rows[8] === next && Math.abs(now.top - v.top) < 2, `sale ${n + 1}: the list stays at ${Math.round(v.top)} (now ${Math.round(now.top)}), the next one moves up`);
  v = now;
}
if (g.errors.length) check(false, `page errors ${g.errors.slice(0, 3)}`);
await g.close();
if (bad) process.exitCode = 1;
