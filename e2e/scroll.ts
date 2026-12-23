/**
 * Long lists scroll by swiping on a phone: the field Items list with a full bag, and a shop's Sell list.
 * Drags the list up with the mouse (Phaser treats it like a finger) and checks later items come into view.
 * Usage: npm run build && npx tsx e2e/scroll.ts
 */
import { phone, serve, sleep, tapGame, tapRow, toCss } from './lib.ts';

const { url, close } = await serve();
const { browser, page, errors } = await phone();
const fail = (m: string) => {
  console.error('FAIL:', m);
  process.exitCode = 1;
};
const ok = (cond: boolean, good: string, bad: string) => (cond ? console.log('ok:', good) : fail(bad));
const ev = <T>(f: () => T) => page.evaluate(f);
const key = async (k: string, ms = 260) => {
  await page.keyboard.press(k);
  await sleep(ms);
};
/** the labels of the open menu (top modal), top to bottom */
const labels = (scene: string) =>
  page.evaluate((sc) => {
    const s = (window as any).__rpg[sc];
    const objs = s.ui.objs[s.ui.objs.length - 1] as any[];
    return objs.filter((o) => o.type === 'BitmapText' && o.originX === 0 && o.text).map((o) => ({ t: o.text as string, x: o.x as number, y: o.y as number }));
  }, scene);
const drag = async (x: number, y0: number, y1: number) => {
  const a = await toCss(page, x, y0);
  const b = await toCss(page, x, y1);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) {
    await page.mouse.move(a.x, a.y + ((b.y - a.y) * i) / 8);
    await sleep(30);
  }
  await page.mouse.up();
  await sleep(300);
};

try {
  await page.addInitScript(() => { (window as any).__name = (f: unknown) => f; });
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await ev(() => { const g = (window as any).__rpg.game; return [g.scale.gameSize.width, g.scale.gameSize.height]; });
  await tapGame(page, W / 2, H / 2);
  await sleep(500);
  await key('z', 800);
  await key('z');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  for (let i = 0; i < 12; i++) await key('z', 250);
  await ev(() => {
    const s = (window as any).__rpg.world.ctx().st;
    (window as any).__noEnc = true;
    for (const id of ['herb', 'tonic', 'salve', 'ether', 'antidote', 'plume', 'elixir', 'fireflask', 'frostflask', 'smokeball', 'tunic', 'leather', 'chain', 'ring', 'charm', 'bracer', 'knife', 'dirk', 'shortsword', 'bronzesword', 'steelsword', 'runeblade', 'oakstaff', 'ashstaff', 'moonstaff', 'club', 'ironmace', 'holymace', 'fang', 'mithrilsword', 'sorcstaff', 'runemace', 'nightfang', 'duskbane', 'lanternstaff', 'morningstar', 'moonfang', 'frostbrand']) s.inv[id] = 2;
  });
  // ---- field Items list
  await key('x', 600); // field menu
  await tapRow(page, 'Items');
  await sleep(400);
  await tapRow(page, 'Gear');
  await sleep(400);
  const before = await labels('world');
  const rows = before.filter((l) => l.y > 90);
  ok(rows.length >= 4, `the Items list shows ${rows.length} rows of a full bag`, `Items list rows: ${JSON.stringify(before)}`);
  await drag(rows[0].x + 20, rows[rows.length - 1].y + 4, rows[0].y + 4);
  const after = (await labels('world')).filter((l) => l.y > 90);
  ok(after[0]?.t !== rows[0].t, `swiping up scrolls the Items list (top was ${rows[0].t}, now ${after[0]?.t})`, `Items list did not scroll: ${JSON.stringify(after.map((l) => l.t))}`);
  await drag(after[0].x + 20, after[0].y + 4, after[0].y + 4 + 200);
  const back = (await labels('world')).filter((l) => l.y > 90);
  ok(back[0]?.t === rows[0].t, 'swiping down scrolls back to the top', `top after swiping down: ${back[0]?.t}`);
  // a swipe must not pick anything
  ok((await ev(() => (window as any).__rpg.world.ui.top)) === 'choose', 'a swipe does not pick an item', 'a swipe closed or picked from the list');
  await key('x', 400);
  await key('x', 400);
  await key('x', 600);
  // ---- shop Sell list (its Items tab, with one of every item for use)
  await ev(() => { const st = (window as any).__rpg.world.ctx().st; for (const i of ['herb', 'megatonic', 'hiether', 'sunflask']) st.inv[i] = 2; });
  await ev(() => void (window as any).__rpg.world.runScript('smith'));
  for (let i = 0; i < 20 && (await ev(() => (window as any).__rpg.world.ui.top)) !== 'choose'; i++) await key('z', 300);
  await key('ArrowDown', 200);
  await key('z', 600); // Sell
  const sell = (await labels('world')).filter((l) => l.y > 52);
  await drag(sell[0].x + 20, sell[sell.length - 1].y + 4, sell[0].y + 4);
  const sell2 = (await labels('world')).filter((l) => l.y > 52);
  ok(sell2[0]?.t !== sell[0]?.t, `swiping up scrolls the Sell list (top was ${sell[0]?.t}, now ${sell2[0]?.t})`, `Sell list did not scroll: ${JSON.stringify(sell2.map((l) => l.t))}`);
  if (errors.length) fail(errors.join('; '));
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
