/** Selling a bag of old gear: a tab per kind of item, and the list stays put after a sale. `npx tsx tools/sell.ts [<dir for pictures>]` after a build. */
import { open } from './lib';
import { sideDriver } from './sidelib';

const out = process.argv[2];
const g = await open({ dpr: out ? 2 : 1 });
await g.page.evaluate(sideDriver);
const D = (s: string) => g.page.evaluate(`(async () => { ${s} })()`);
let bad = 0;
const check = (ok: boolean, what: string) => {
  console.log(ok ? 'ok' : 'FAIL', what);
  if (!ok) bad++;
};
const look = () => D(`const l = document.querySelector('.screen .list'); return { top: l.scrollTop, max: l.scrollHeight - l.clientHeight, on: document.querySelector('.tab.on').textContent, rows: [...l.querySelectorAll('.row-label')].map((e) => e.textContent) }`) as Promise<{ top: number; max: number; on: string; rows: string[] }>;
const tab = async (name: string) => {
  await D(`[...document.querySelectorAll('.tab')].find((t) => t.textContent === '${name}').click(); await D.step(3)`);
  return look();
};
await D(`await D.chapter(9, 'candlemere', 14, 11, ['mason_quest'], { gold: 100 });
  const w = ['shortsword', 'bronzesword', 'steelsword', 'runeblade', 'oakstaff', 'ashstaff', 'moonstaff', 'club', 'ironmace', 'holymace', 'knife', 'dirk', 'fang', 'mithrilsword', 'sorcstaff', 'runemace', 'nightfang', 'duskbane', 'lanternstaff', 'morningstar'];
  __hd.game().inv = Object.fromEntries([['herb', 3], ...w.map((i) => [i, 1])]);
  await D.warp('cm_smith', 2, 5); await D.until('.screen .menu-grid', 2, 3); await D.pick('Sell'); await D.step(3)`);
let v = await look();
check(v.on === 'Items' && v.rows.length === 1, 'opens on the first tab with something in it');
v = await tab('Extras');
check(v.on === 'Extras' && !v.rows.length, 'an empty tab opens and says so');
v = await tab('Weapons');
check(v.rows.length === 20, 'the weapons have a tab of their own');
await D(`document.querySelector('.screen .list').scrollTop = 150; await D.step(2)`);
const row = Math.ceil(150 / 48) + 2;
await D(`document.querySelectorAll('.screen .row')[${row}].click(); await D.step(2)`);
v = await look();
if (out) await g.shot(`${out}/hd2d-sell.png`);
for (let n = 0; n < 3; n++) {
  const next = v.rows[row + 1];
  await D(`document.querySelector('.screen .act').click(); await D.step(2); await D.pick('Sell for'); await D.step(3)`);
  const now = await look();
  check(now.rows.length === v.rows.length - 1 && now.rows[row] === next && Math.abs(now.top - v.top) < 2 && now.on === 'Weapons', `sale ${n + 1}: the list stays at ${Math.round(v.top)} of ${v.max} (now ${Math.round(now.top)}), the next one moves up`);
  v = now;
}
if (out) await g.shot(`${out}/hd2d-sold.png`);
// what nobody would wear, in one go
await D(`for (let i = 0; i < 9 && __hd.ui.busy; i++) { __hd.ui.key('cancel'); await D.step(3); await new Promise((r) => setTimeout(r, 20)); }
  __hd.game().inv = { herb: 3, shortsword: 2, knife: 1 }; __hd.game().gold = 0;
  await D.warp('cm_smith', 2, 5); await D.until('.screen .menu-grid', 2, 3); await D.pick('Sell old gear'); await D.step(3)`);
const purse = () => D('return { gold: __hd.game().gold, inv: Object.keys(__hd.game().inv).join() }') as Promise<{ gold: number; inv: string }>;
check((await purse()).gold === 0, 'old gear is shown before it is sold');
await D(`document.querySelector('.screen .act').click(); await D.step(3)`);
const p = await purse();
check(p.gold > 0 && p.inv === 'herb', `one more tap sells it all (${p.gold} G, left ${p.inv})`);
if (g.errors.length) check(false, `page errors ${g.errors.slice(0, 3)}`);
await g.close();
if (bad) process.exitCode = 1;
