/** Pictures of every menu, list and box as a phone shows them (412x915): `tsx tools/sideshots.ts <outdir> [name...]`. */
import { open } from './lib';
import { sideDriver } from './sidelib';

const out = process.argv[2] ?? '/tmp/s';
const only = process.argv.slice(3);
const g = await open({ dpr: +(process.env.DPR ?? 2), w: +(process.env.W ?? 412), h: +(process.env.H ?? 915) });
await g.page.evaluate(sideDriver);
const D = (s: string) => g.page.evaluate(`(async () => { D.last = false; D.picks = []; ${s} })()`);
const BACK = `for (let i = 0; i < 12 && __hd.ui.busy; i++) { __hd.ui.key('cancel'); await D.step(3); await new Promise((r) => setTimeout(r, 20)); } await D.settle();`;
const MENU = `void __hd.world.openMenu(); await D.step(2);`;
/** name, how to get there, how to get away */
const PICTURES: [string, string, string?][] = [
  ['menu', `const p = __hd.game().party; p[1].hp = 40; p[2].hp = 0; p[3].poison = true; ${MENU}`],
  ['heal', `const p = __hd.game().party; p[2].hp = 300; p[1].hp = 40; ${MENU}`],
  ['items', `${MENU} await D.pick('Items')`],
  ['baggear', `${MENU} await D.pick('Items'); await D.tab('Gear')`],
  ['bagwho', `${MENU} await D.pick('Items'); await D.tab('Gear'); await D.pick('Vale Blade')`],
  ['bagkey', `${MENU} await D.pick('Items'); await D.tab('Key')`],
  ['itemwho', `${MENU} await D.pick('Items', 'Hi-Tonic')`],
  ['gear', `${MENU} await D.hero('Kael', 'Gear')`],
  ['slot', `${MENU} await D.hero('Kael', 'Gear'); await D.pick('Keeper Steel')`],
  ['slotacc', `${MENU} await D.hero('Vex', 'Gear'); await D.pick('Accessory')`],
  ['heroshard', `${MENU} await D.hero('Vex', 'Gear'); await D.pick('No shard')`],
  ['skills', `${MENU} await D.hero('Tobin', 'Skills')`],
  ['status', `${MENU} await D.hero('Lyra', 'Status')`],
  ['shards', `${MENU} await D.pick('Shards')`],
  ['board', `${MENU} await D.pick('Shards', 'Ember Shard')`],
  ['attune', `${MENU} await D.pick('Shards', 'Ember Shard', 'Attune')`],
  ['quests', `${MENU} await D.pick('Quests')`],
  ['settings', `${MENU} await D.pick('Settings')`],
  ['travel', `${MENU} await D.pick('Map & travel')`],
  ['help', `${MENU} await D.pick('Help')`],
  ['lessons', `${MENU} await D.pick('Help'); await D.tab('Lessons')`],
  ['saved', `${MENU} await D.pick('Save')`],
  ['shop', `await D.warp('cm_smith', 2, 5); await D.until('.screen .menu-grid', 2, 3)`],
  ['buy', `await D.warp('cm_smith', 2, 5); await D.until('.screen .menu-grid', 2, 3); await D.pick('Buy')`],
  ['buyask', `await D.warp('cm_smith', 2, 5); await D.until('.screen .menu-grid', 2, 3); await D.pick('Buy', 'Candle Charm')`],
  ['qty', `await D.warp('cm_shop', 2, 5); await D.until('.screen .menu-grid', 2, 3); await D.pick('Buy', 'Hi-Tonic')`],
  ['sell', `await D.warp('cm_shop', 2, 5); await D.until('.screen .menu-grid', 2, 3); await D.pick('Sell')`],
  ['say', `await D.warp('cm_hall', 5, 5); __hd.world.tapAt(5, 3); while (!document.querySelector('.say')) await D.step(1); __hd.ui.key('ok')`],
  ['ask', `await D.warp('cm_inn', 2, 5); await D.until('.answers', 2, 3)`],
  ['fire', `await D.warp('vesper_vale', 5, 15); await D.until('.catch .list', 5, 14)`],
  ['bounties', `await D.warp('candlemere', 20, 10); await D.until('.catch .list', 20, 8)`],
  ['coach', `await D.warp('vesper_vale', 3, 12); await D.until('.catch .list', 2, 11)`],
  ['town', `await D.warp('candlemere', 14, 11); await D.step(20)`],
  ['mapbig', `await D.warp('candlemere', 14, 11); document.querySelector('.minimap').click(); await D.step(12)`, `document.querySelector('.minimap').click()`],
  ['firecall', `await D.warp('vesper_vale', 5, 15); await D.step(20)`],
  ['won', `for (const h of __hd.game().party.slice(0, 3)) h.xp = 1e6; void __hd.world.battle('t1'); while (!__hd.battle.on || !__hd.battle.b) await D.step(2); for (const e of __hd.battle.b.enemies) { e.hp = 1; e.enemy.drop = ['hiether', 1]; } while (!document.querySelector('.results')) { __hd.ui.key('ok'); await D.step(4); } await new Promise((r) => setTimeout(r, 900))`, `await new Promise((r) => setTimeout(r, 400)); __hd.ui.key('ok'); await D.settle()`],
  ['cave', `await D.warp('mine3', 14, 9); await D.go(14, 13); await D.step(20)`],
  ['cavebig', `document.querySelector('.minimap').click(); await D.step(12)`, `document.querySelector('.minimap').click()`],
  ['world', `await D.warp('world', 13, 14); await D.step(20)`],
  ['worldbig', `document.querySelector('.minimap').click(); await D.step(12)`, `document.querySelector('.minimap').click()`],
];
await D(`await D.chapter(9, 'candlemere', 14, 11, ['mason_quest', 'cm_lamps', 'glass_quest', 'cat_quest', 'keepers_quest', 'bounty:gallowscrow', 'bounty:weepingsuit', 'bounty_slain:weepingsuit', 'grotto_quest', 'grotto_reward', 'corin_home', 'wick_quest', 'wick_found', 'visited:cullet', 'bond:kael-lyra:1', 'bond:lyra-tobin:1'], { gold: 26300 });
  Object.assign(__hd.game().inv, { mithrilsword: 1, valeblade: 1, cullsword: 1, ring: 1, heartstone: 2, emberheart: 1, fireflask: 4, minekey: 1, saintcenser: 1 }); __hd.game().party[3].attuned = undefined;`);
for (const [name, go, away] of PICTURES) {
  if (only.length && !only.includes(name)) continue;
  await D(go).catch((e) => console.log(name, String(e).slice(0, 300)));
  await g.page.waitForTimeout(260);
  await g.shot(`${out}/ui-${name}.png`);
  await D((away ? `${away}; ` : '') + BACK).catch((e) => console.log(name, 'back', String(e).slice(0, 200)));
}
if (g.errors.length) console.log('page errors', g.errors.slice(0, 5));
await g.close();
