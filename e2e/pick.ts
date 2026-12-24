/**
 * The opening screen that picks a game, in a phone-sized Chromium: with no saves, with a save in each game, both ways in
 * and both ways back, Continue in each, the keyboard, and small, wide and tall screens. Neither game may touch the other's saves.
 * Usage: npm run build && npx tsx scripts/experiments.ts && npx tsx e2e/pick.ts [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { newGame as firstGame } from '../src/game/state.ts';
import { newGame as secondGame } from '../src/noon/rules/state.ts';
import { phone, serve, sleep, tapGame } from './lib.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const { url, close } = await serve();
const { browser, page, errors } = await phone(true);
const NOON = `${url}experiments/long-noon/`;
const ok = (cond: boolean, what: string) => {
  console[cond ? 'log' : 'error'](cond ? 'ok:' : 'FAIL:', what);
  if (!cond) process.exitCode = 1;
};
const until = (f: string) => page.waitForFunction(f, null, { timeout: 20_000 });
const scene = (id: string) => until(`window.__rpg?.game?.scene?.isActive('${id}')`);
const shot = async (n: string) => {
  await sleep(500);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `pick-${n}.png`) });
};
/** every word on the opening screen, and whether all of them are inside it */
const words = () =>
  page.evaluate(() => {
    const s = (window as any).__rpg.pick;
    const { width, height } = s.scale.gameSize;
    const all = s.children.list.filter((o: any) => o.type === 'BitmapText' && o.visible);
    return {
      text: all.map((o: any) => o.text).join(' | ') as string,
      inside: all.every((o: any) => { const b = o.getBounds(); return b.x >= 0 && b.y >= 0 && b.right <= width && b.bottom <= height; }),
      clear: all.every((a: any, i: number) => all.slice(i + 1).every((b: any) => { const p = a.getBounds(); const q = b.getBounds(); return p.right <= q.x || q.right <= p.x || p.bottom <= q.y || q.bottom <= p.y; })),
    };
  });
const size = () => page.evaluate(() => { const s = (window as any).__rpg.game.scale.gameSize; return { w: s.width as number, h: s.height as number }; });
const half = async (n: 0 | 1) => { const { w, h } = await size(); await tapGame(page, w / 2, h * (n ? 0.75 : 0.25)); };
const row = (label: string) => page.evaluate((label) => {
  const b = [...document.querySelectorAll<HTMLElement>('#ui .title-menu .row')].find((r) => r.textContent!.includes(label));
  if (!b) throw new Error(`no row ${label}`);
  b.click();
}, label);

try {
  // nobody has played yet
  await page.goto(url);
  await scene('pick');
  let w = await words();
  ok((w.text.match(/New Game/g) ?? []).length === 2 && w.inside && w.clear, `no saves: ${w.text}`);
  await shot('1-new');
  await half(0);
  await scene('title');
  await until(`window.__rpg.title.ui.top === 'choose'`);
  ok(true, 'the top half opens the first game\'s menu at once');
  await shot('2-first');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await sleep(100);

  // a save in each game; the second's as its test page wrote it
  const one = { ...firstGame(), savedAt: 1000 };
  one.party[0].level = 46;
  one.map = 'brindle_dawn';
  const two = { ...secondGame(), savedAt: 2000 };
  two.party[0].level = 12;
  const S1 = JSON.stringify(one);
  const S2 = JSON.stringify(two);
  await page.evaluate(([a, b]) => { localStorage.setItem('dawnshard.save.v1', a); localStorage.setItem('dawnshard2.save.v1', b); }, [S1, S2]);
  await page.reload();
  await scene('pick');
  await sleep(600);
  w = await words();
  ok(/Continue.*Continue/.test(w.text) && w.text.includes('Lv46') && w.text.includes('Lv12') && w.inside && w.clear, `two saves: ${w.text}`);
  await shot('3-saves');

  // the second game, there and back
  await half(1);
  await page.waitForURL(NOON);
  await until('window.__rpg?.title.on');
  await until(`document.querySelectorAll('#ui .title-menu .row').length === 4`);
  ok(await page.evaluate(() => /Lv 12/.test(document.querySelector('#ui .savecard')!.textContent!)), 'the bottom half opens the second game, which finds its save');
  await shot('4-second');
  await row('Other game');
  await page.waitForURL(url);
  await scene('pick');
  ok(true, 'and its menu leads back');
  await half(1);
  await page.waitForURL(NOON);
  await until('window.__rpg?.title.on');
  await page.goBack();
  await scene('pick');
  await sleep(300);
  await half(1);
  await page.waitForURL(NOON);
  ok(true, 'the back button leads back too, and the screen still works');
  await until(`document.querySelectorAll('#ui .title-menu .row').length === 4`);
  await row('Continue');
  await until('window.__rpg.world.active');
  ok((await page.evaluate(() => (window as any).__rpg.noon().party[0].level)) === 12, 'the second game goes on from its save');
  ok((await page.evaluate(() => localStorage.getItem('dawnshard.save.v1'))) === S1, 'the first game\'s save is untouched');

  // the first game, by keyboard: into its menu, back to the choice, and on from the save
  await page.goto(url);
  await scene('pick');
  await sleep(300);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await scene('title');
  await until(`window.__rpg.title.ui.top === 'choose'`);
  await shot('5-first-save');
  await sleep(200);
  await page.keyboard.press('ArrowDown');
  await sleep(100);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await scene('pick');
  ok(true, 'the first game\'s menu leads back to the choice');
  await sleep(300);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await scene('title');
  await until(`window.__rpg.title.ui.top === 'choose'`);
  await sleep(200);
  await page.keyboard.press('Enter');
  await scene('world');
  ok((await page.evaluate(() => localStorage.getItem('dawnshard.save.v1'))) === S1, 'the first game goes on from its save');
  ok((await page.evaluate(() => localStorage.getItem('dawnshard2.save.v1'))) === S2, 'the second game\'s save is untouched');

  // the look: a tap on its button changes it and stays here; the first game then opens in HD-2D, and leads back
  await page.goto(url);
  await scene('pick');
  await sleep(300);
  const flip = async () => { const b = await page.evaluate(() => { const r = (window as any).__rpg.pick.looks[0].hit; return { x: r.centerX, y: r.centerY }; }); await tapGame(page, b.x, b.y); await sleep(200); };
  await flip();
  ok((await words()).text.includes('HD-2D') && page.url() === url && (await page.evaluate(() => (window as any).__rpg.game.scene.isActive('pick'))), 'the look button changes the look and nothing else');
  await shot('8-look');
  await half(0);
  await page.waitForURL(`${url}experiments/hd2d/`);
  await until(`document.querySelectorAll('#ui .title-menu .row').length === 5`);
  ok(await page.evaluate(() => /Lv 46/.test(document.querySelector('#ui .savecard')!.textContent!)), 'the first game opens in HD-2D with the same save');
  await row('Other game');
  await page.waitForURL(url);
  await scene('pick');
  await sleep(300);
  await flip();
  await half(0);
  await scene('title');
  ok(true, 'and back to 2D');

  // one choice for both games: the second opens in 2D as well now, on this very page, and leads back
  await page.goto(url);
  await scene('pick');
  await sleep(300);
  ok(((await words()).text.match(/(?<!-)\b2D\b/g) ?? []).length === 2, `both halves say 2D: ${(await words()).text}`);
  await shot('9-looks');
  await half(1);
  await scene('noontitle');
  await until(`window.__rpg.title.ui.top === 'choose'`);
  await shot('10-second-2d');
  ok(page.url() === url, 'the second game opens in 2D');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await scene('pick');
  ok(true, 'and its menu leads back');

  // other screens, also when the shape changes while it is up
  await page.goto(url);
  await scene('pick');
  for (const [width, height] of [[360, 560], [320, 480], [412, 1100], [915, 412], [1280, 720]]) {
    await page.setViewportSize({ width, height });
    await sleep(700);
    w = await words();
    ok(w.inside && w.clear, `fits ${width}x${height}`);
    await shot(`6-${width}x${height}`);
  }
  await page.setViewportSize({ width: 320, height: 480 });
  await sleep(500);
  await half(0);
  await scene('title');
  await shot('7-first-small');
  ok(!errors.length, `no page errors ${errors.join(' | ')}`);
} finally {
  await browser.close();
  close();
}
