/**
 * The Long Noon in both looks: from one title to the other, and in the middle of a game through Settings, with the party, bag,
 * flags and spot the same on the other side, and a full storage, where nothing may switch.
 * Usage: npm run build && npx tsx scripts/experiments.ts && npx tsx e2e/noonlook.ts [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Page } from 'playwright';
import { newGame, newHero, type NoonState } from '../src/noon/rules/state';
import { phone, serve, sleep } from './lib';

/* eslint-disable @typescript-eslint/no-explicit-any */
const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const { url, close } = await serve();
const { browser, page, errors } = await phone();
const HD = `${url}experiments/long-noon/`;
const AUTO = 'dawnshard2.autosave.v1';
const ok = (c: unknown, m: string) => {
  console[c ? 'log' : 'error'](c ? 'ok:' : 'FAIL:', m);
  if (!c) process.exitCode = 1;
};
const shot = async (n: string) => {
  await sleep(300);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `noonlook-${n}.png`) });
};
const st: NoonState = newGame();
st.party = [newHero('maris', 14, { lancer: 220, thief: 110 }), newHero('smudge', 14, { mage: 220 })];
Object.assign(st.party[1], { hp: 9, mp: 4 });
Object.assign(st, { map: 'portwyn', x: 22, y: 18, dir: 'left', gold: 321, inv: { tonic: 3, seaglass: 2 }, charms: { tinrooster: 1 }, savedAt: 1000, playtime: 5000 });
st.flags.push('started', 'ch1_done', 'ch2_start');
/** what must be the same on both sides */
const gist = (s: any) => JSON.stringify([s.map, s.x, s.y, s.dir, s.party, s.inv, s.charms, s.gold, s.flags, s.then]);
const now = (p: Page) => p.evaluate(() => JSON.parse(JSON.stringify((window as any).__rpg.noon())));
const wait = (f: string, what: string) => page.waitForFunction(f, undefined, { timeout: 40_000 }).catch(() => { throw new Error(`timed out: ${what}`); });
const in2d = () => wait(`window.__rpg?.game?.scene?.isActive('noonroam') && !window.__rpg.world.busy`, 'walking about in 2D');
const inHd = () => wait(`window.__rpg?.world?.active && window.__rpg.stage && !window.__rpg.world.busy`, 'walking about in HD-2D');
const key = async (...ks: string[]) => { for (const k of ks) (await page.keyboard.press(k), await sleep(120)); };
/** a row of HD-2D's lists */
const row = async (name: string) => {
  const r = page.locator('#ui .list:not(.stale) .row', { hasText: name }).last();
  await r.waitFor({ timeout: 20_000 });
  await r.evaluate((e) => (e as HTMLElement).click());
  await sleep(400);
};
/** HD-2D asks after its text has been read */
const yesHd = async () => {
  const r = page.locator('#ui .list:not(.stale) .row', { hasText: /^Yes$/ }).last();
  for (let i = 0; i < 60 && !(await r.count()); i++) (await key('Enter'), await sleep(150));
  await r.evaluate((e) => (e as HTMLElement).click());
};
const top2d = (k: string) => wait(`(window.__rpg.game.scene.isActive('noontitle') ? window.__rpg.title : window.__rpg.world).ui.top === '${k}'`, `a 2D ${k}`);
const yes2d = async () => {
  await top2d('say');
  await key('Enter');
  for (let i = 0; i < 30 && !(await page.evaluate(() => { const r = (window as any).__rpg; return (r.game.scene.isActive('noontitle') ? r.title : r.world).ui.objs.flat().some((o: any) => o.text === 'Yes'); })); i++) await key('Enter');
  await key('Enter');
};
/** the field menu's Settings, and the last row there */
const switch2d = async () => {
  await key('x');
  await top2d('choose');
  // Close is above the top row, then Title, Help and Settings
  await key('ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'Enter');
  await sleep(200);
  await key('ArrowUp');
  await shot('settings-2d');
  await key('Enter');
};

try {
  await page.addInitScript(([k, s]) => location.protocol === 'about:' || localStorage.getItem('e2e') || (localStorage.setItem('e2e', '1'), localStorage.setItem(k, s)), [AUTO, JSON.stringify(st)] as const);
  // in the middle of a game: 2D to HD-2D and back
  await page.goto(`${url}#resume2`);
  await in2d();
  const a = await now(page);
  ok(a.map === st.map && a.x === st.x && a.y === st.y && a.gold === 321, `2D opens at the save: ${a.map} ${a.x},${a.y}`);
  ok(!(await page.evaluate(() => location.hash)), 'a reload would not carry on by itself again');
  await switch2d();
  await yes2d();
  await page.waitForURL(HD);
  await inHd();
  const b = await now(page);
  ok(gist(a) === gist(b), 'HD-2D carries on with the same game');
  await shot('hd');
  await key('x');
  await row('Settings');
  await shot('settings-hd');
  await row('Look');
  await yesHd();
  await page.waitForURL(url);
  await in2d();
  const c = await now(page);
  ok(gist(a) === gist(c), 'and so does 2D after it');
  await shot('2d');

  // nothing can be stored: it stays where it is
  await page.evaluate(() => { const s = Storage.prototype as any; s.keep = s.setItem; s.setItem = () => { throw new Error('full'); }; });
  await switch2d();
  await yes2d();
  await sleep(800);
  ok(page.url() === url && (await page.evaluate(() => (window as any).__rpg.game.scene.isActive('noonroam'))), 'a full storage switches nothing');
  await page.evaluate(() => { const s = Storage.prototype as any; s.setItem = s.keep; });

  // from title to title
  await page.goto('about:blank');
  await page.goto(`${url}#title2`);
  await wait(`window.__rpg?.game?.scene?.isActive('noontitle')`, 'the 2D title');
  await top2d('choose');
  await shot('title-2d');
  await key('ArrowUp', 'ArrowUp', 'Enter');
  await yes2d();
  await page.waitForURL(HD);
  await wait(`window.__rpg?.title?.on`, 'the HD-2D title');
  await row('Look');
  await yesHd();
  await page.waitForURL(url);
  await wait(`window.__rpg?.game?.scene?.isActive('noontitle')`, 'the 2D title again');
  ok(true, 'from one title to the other and back');
  ok(!errors.length, `no page errors ${errors.join(' ')}`);
} catch (e) {
  console.error(e, errors);
  process.exitCode = 1;
  await page.screenshot({ path: '/tmp/noonlook-fail.png' }).catch(() => {});
} finally {
  await browser.close();
  close();
}
