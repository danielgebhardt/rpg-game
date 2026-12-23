/**
 * One game in both looks: from the 2D title to HD-2D and back, and in the middle of a game through Settings, with the party,
 * bag, flags and spot unchanged on the other side. Also an old HD-2D save, a chapter visit (saves nothing), a full
 * storage (nothing switches) and the battery saver. Usage: npm run build && npx tsx scripts/experiments.ts hd2d && npx tsx e2e/looks.ts [part] [--shots]
 */
import { chromium, type Page } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { chapterStart } from '../experiments/hd2d/src/chapters.ts';
import type { GameState } from '../src/game/state.ts';
import { serve, sleep } from './lib.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
const only = process.argv.slice(2).find((a) => !a.startsWith('--'));
const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const { url, close } = await serve();
const exe = process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium';
const browser = await chromium.launch({ ...(fs.existsSync(exe) ? { executablePath: exe } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ok = (c: unknown, m: string) => {
  console.log(c ? 'ok:' : 'FAIL:', m);
  if (!c) process.exitCode = 1;
};
const HD = url + 'experiments/hd2d/';
const MAN = 'dawnshard.save.v1';
const AUTO = 'dawnshard.autosave.v1';

const at = (n: number, map: string, x: number, y: number, more: Partial<GameState> = {}) => Object.assign(chapterStart(n).st, { map, x, y, savedAt: 1000, playtime: 1000 * n }, more);
const hurt = at(9, 'lastlight', 14, 18);
Object.assign(hurt.party[1], { hp: 7, mp: 3, poison: true });
const split = at(7, 'hearthwick', 9, 9);
split.flags = split.flags.filter((f) => !['reunited', 'chapter6_done', 'tide_found'].includes(f));
split.away = { party: split.party.filter((h) => h.id === 'lyra' || h.id === 'vex'), map: 'tidewell', x: 9, y: 9, dir: 'down' };
split.party = split.party.filter((h) => h.id === 'kael' || h.id === 'tobin');
const over = at(10, 'brindle_dawn', 14, 12);
over.flags.push('ch10_start', 'vigil_seen', 'all_awake', 'long_night_over', 'chapter10_done', 'game_clear');
over.party.forEach((h) => (h.level = 46));
const GAMES: Record<string, GameState> = {
  town: at(2, 'brindle', 14, 12),
  sea: at(4, 'world', 37, 22, { sailing: true, dir: 'right' }),
  hurt,
  split,
  over,
};

async function open(saves: Record<string, unknown>, to = url) {
  const ctx = await browser.newContext({ viewport: { width: 300, height: 620 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(`globalThis.__name = (f) => f; window.__noEnc = true; window.__noPick = true;`);
  await page.addInitScript((s) => {
    if (localStorage.getItem('e2e')) return;
    localStorage.setItem('e2e', '1');
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, saves);
  await page.goto(to);
  return { page, errors, done: () => ctx.close() };
}
const store = (p: Page, k: string) => p.evaluate((k) => localStorage.getItem(k), k);
/** what must be the same on both sides */
const gist = (s: any) => JSON.stringify([s.map, s.x, s.y, s.dir, s.party, s.away, s.inv, s.gold, [...s.flags].filter((f: string) => !f.startsWith('visited:')).sort(), s.shardSp, s.ship, !!s.sailing]);
const in2d = (p: Page) => p.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('world') && !(window as any).__rpg.world.busy, null, { timeout: 40000 });
const inHd = (p: Page) => p.waitForFunction(() => (window as any).__hd?.world.active && !(window as any).__hd.world.busy, null, { timeout: 60000 });
/** tap an arrival scene away */
async function calm2d(p: Page) {
  await p.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('world'), null, { timeout: 40000 });
  await sleep(600);
  for (let i = 0; i < 100 && (await p.evaluate(() => (window as any).__rpg.world.busy)); i++) (await p.keyboard.press('z'), await sleep(150));
  await in2d(p);
}
const st2d = (p: Page) => p.evaluate(() => JSON.parse(JSON.stringify((window as any).__rpg.world.ctx().st)));
const stHd = (p: Page) => p.evaluate(() => JSON.parse(JSON.stringify((window as any).__hd.game())));
/** tap a row of HD-2D's lists by its name */
async function row(p: Page, name: string) {
  const r = p.locator('.list:not(.stale) .row', { hasText: name }).last();
  await r.waitFor({ timeout: 30000 });
  await r.evaluate((e) => (e as HTMLElement).click());
  await sleep(150);
}
/** say yes (or no) to a question, after its text */
async function answer(p: Page, yes = 'Yes') {
  const r = p.locator('.list:not(.stale) .row', { hasText: new RegExp(`^${yes}$`) }).last();
  for (let i = 0; i < 60 && !(await r.count()); i++) {
    await p.keyboard.press('z');
    await sleep(250);
  }
  await r.evaluate((e) => (e as HTMLElement).click());
}
const labels = (p: Page) => p.evaluate(() => { const g = (window as any).__rpg.game; const out: string[] = []; for (const s of g.scene.getScenes(true)) for (const o of s.children.list) if (o.type === 'BitmapText' && o.visible) out.push(o.text); return out; });
/** put the cursor of a 2D list on its nth row and press it */
async function nth(p: Page, n: number) {
  for (let i = 0; i < n; i++) (await p.keyboard.press('ArrowDown'), await sleep(90));
  await p.keyboard.press('z');
  await sleep(350);
}
async function yes2d(p: Page) {
  for (let i = 0; i < 30 && !(await labels(p)).includes('Yes'); i++) (await p.keyboard.press('z'), await sleep(200));
  await p.keyboard.press('z');
}
async function switch2d(p: Page, quickHeal: boolean) {
  await p.evaluate(() => void (window as any).__rpg.world.openMenu());
  await sleep(500);
  await nth(p, quickHeal ? 8 : 7);
  await nth(p, 6); // under Music, Sound, Text speed, Battle speed, Screen shake, Party bar
}
async function switchHd(p: Page) {
  await p.evaluate(() => void (window as any).__hd.world.openMenu());
  await row(p, 'Settings');
  await row(p, 'Look');
}

const parts: Record<string, () => Promise<void>> = {};
for (const [name, st] of Object.entries(GAMES))
  parts[name] = async () => {
    const { page: p, errors, done } = await open({ [MAN]: { ...st, gold: 1, savedAt: 1 }, [AUTO]: st }, url + '#resume');
    const manual = await store(p, MAN);
    await calm2d(p);
    ok(!(await p.evaluate(() => location.hash)), `${name}: a reload would open the title, not resume again`);
    const a = await st2d(p);
    ok(a.map === st.map && a.x === st.x && a.y === st.y, `${name}: 2D opens at ${a.map} ${a.x},${a.y}`);
    await switch2d(p, a.party.some((h: any) => h.id === 'tobin'));
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `looks-${name}-ask.png`) });
    await yes2d(p);
    await p.waitForURL(/experiments\/hd2d/, { timeout: 20000 });
    await inHd(p);
    const b = await stHd(p);
    ok(gist(a) === gist(b), `${name}: HD-2D carries on with the same game`);
    if (gist(a) !== gist(b)) console.log(gist(a), '\n', gist(b));
    // a step, so that coming back shows HD-2D's own progress
    await p.evaluate(async () => { const w = (window as any).__hd.world; for (const d of ['left', 'right', 'up', 'down']) if (w.tryStep(d)) break; });
    await p.waitForFunction(() => !(window as any).__hd.world.at.moving, null, { timeout: 30000 });
    const c = await stHd(p);
    await switchHd(p);
    await answer(p);
    await p.waitForURL((u) => !u.pathname.includes('experiments'), { timeout: 30000 });
    await in2d(p);
    const d = await st2d(p);
    ok(gist(c) === gist(d) && (c.x !== b.x || c.y !== b.y), `${name}: back in 2D at the new spot, ${d.map} ${d.x},${d.y}`);
    ok((await store(p, MAN)) === manual, `${name}: the manual save was not touched`);
    ok((await p.evaluate(() => (window as any).navigation.currentEntry.index)) === 0, `${name}: nothing for Back to return to`);
    ok(!errors.length, `${name}: no page errors ${errors.slice(0, 3)}`);
    await done();
  };

parts.titles = async () => {
  const { page: p, errors, done } = await open({ [MAN]: GAMES.over });
  const [m0, a0] = [await store(p, MAN), await store(p, AUTO)];
  await p.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 20000 });
  await p.keyboard.press('z');
  await sleep(600);
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'looks-title-2d.png') });
  const list = await labels(p);
  ok(list.includes('Look') && list.includes('2D'), `the 2D title has the switch: ${list.join(' | ')}`);
  await nth(p, 1); // from Continue to Look
  await yes2d(p);
  await p.waitForURL(/experiments\/hd2d\/$/, { timeout: 20000 });
  await p.waitForFunction(() => (window as any).__hd);
  await p.locator('.title-menu .row').first().waitFor({ timeout: 30000 });
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'looks-title-hd.png') });
  ok((await p.locator('.savecard').textContent())?.includes('Lv 46'), "HD-2D's title shows the same save");
  await row(p, 'Look');
  await answer(p);
  await p.waitForURL((u) => !u.pathname.includes('experiments'), { timeout: 30000 });
  await p.waitForFunction(() => (window as any).__rpg?.title?.ui.top === 'choose', null, { timeout: 30000 });
  ok(true, 'back at the 2D title, menu open');
  ok((await store(p, MAN)) === m0 && (await store(p, AUTO)) === a0, 'switching at the title writes no save');
  ok(!errors.length, `titles: no page errors ${errors}`);
  await done();
};

parts.old = async () => {
  // a game played only in HD-2D, ahead of the shared one in one flag
  const old = { ...GAMES.town, gold: 4321, playtime: 5000, flags: [...GAMES.town.flags, 'met_odile'] };
  for (const pick of ['Main game', 'HD-2D game']) {
    const saves = { [MAN]: JSON.stringify(GAMES.sea), [AUTO]: JSON.stringify(GAMES.hurt), 'ds-hd2d.save.v1': JSON.stringify({ ...old, playtime: 99999 }) };
    const { page: p, errors, done } = await open(saves, HD);
    await p.waitForFunction(() => (window as any).__hd);
    const r = p.locator('.list:not(.stale) .row', { hasText: pick });
    for (let i = 0; i < 40 && !(await r.count()); i++) (await sleep(300), (await r.count()) || (await p.keyboard.press('z')));
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'looks-old.png') });
    await r.evaluate((e) => (e as HTMLElement).click());
    await p.locator('.title-menu .row').first().waitFor({ timeout: 30000 });
    const now = JSON.parse((await store(p, MAN))!);
    if (pick === 'Main game') ok(JSON.stringify(now) === saves[MAN] && (await store(p, AUTO)) === saves[AUTO], 'keeping the main game changes neither save');
    else {
      ok(now.gold === 4321, 'the HD-2D game became the saved game');
      ok((await store(p, 'dawnshard.before-hd2d.save.v1')) === saves[MAN] && (await store(p, 'dawnshard.before-hd2d.autosave.v1')) === saves[AUTO], 'the main game was copied aside, byte for byte');
    }
    ok((await store(p, 'ds-hd2d.save.v1')) === saves['ds-hd2d.save.v1'], 'the old HD-2D save is still there');
    await p.reload();
    await p.waitForFunction(() => (window as any).__hd);
    await p.locator('.title-menu .row').first().waitFor({ timeout: 30000 });
    ok(true, 'and it does not ask again');
    ok(!errors.length, `old: no page errors ${errors}`);
    await done();
  }
};

parts.visit = async () => {
  const { page: p, errors, done } = await open({ [MAN]: GAMES.over, [AUTO]: GAMES.over }, HD);
  const was = [await store(p, MAN), await store(p, AUTO)];
  await p.waitForFunction(() => (window as any).__hd);
  await row(p, 'Chapters');
  await row(p, 'Port Wyn');
  await answer(p);
  await p.waitForFunction(() => (window as any).__hd.world.active, null, { timeout: 60000 });
  for (let i = 0; i < 80 && (await p.evaluate(() => (window as any).__hd.world.busy || (window as any).__hd.ui.busy)); i++) (await p.keyboard.press('z'), await sleep(200));
  await p.evaluate(() => void (window as any).__hd.world.openMenu());
  await row(p, 'Save');
  await p.keyboard.press('Escape'); // its slots are greyed out
  await sleep(400);
  await row(p, 'Settings');
  ok(!(await p.locator('.list:not(.stale) .row', { hasText: 'Look' }).count()), 'a chapter visit has no switch');
  ok((await store(p, MAN)) === was[0] && (await store(p, AUTO)) === was[1], 'a chapter visit leaves both saves alone, even after Save');
  ok(!errors.length, `visit: no page errors ${errors}`);
  await done();
};

parts.full = async () => {
  const { page: p, errors, done } = await open({ [AUTO]: GAMES.town }, url + '#resume');
  await in2d(p);
  const was = await store(p, AUTO);
  await p.evaluate(() => (Storage.prototype.setItem = () => { throw new Error('full'); }));
  await switch2d(p, false);
  await yes2d(p);
  await sleep(1200);
  ok(!p.url().includes('experiments') && (await store(p, AUTO)) === was, 'no room to save: it stays where it is');
  ok(!errors.length, `full: no page errors ${errors}`);
  await done();
};

parts.saver = async () => {
  const { page: p, errors, done } = await open({ [AUTO]: GAMES.town, 'ds-hd2d.settings.v1': { view: 1.25, minimap: false, music: false } }, HD + '#resume');
  await inHd(p);
  const cfg = () => p.evaluate(() => (window as any).__hd.settings());
  const c0 = await cfg();
  ok(c0.view === 1.25 && c0.minimap === false && c0.music === true, "HD-2D's view and minimap choices came along");
  const size = () => p.evaluate(() => (window as any).__hd.stage.renderer.domElement.width);
  await p.evaluate(() => void (window as any).__hd.world.openMenu());
  await row(p, 'Settings');
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'looks-settings-hd.png') });
  await row(p, 'Battery saver');
  await p.waitForFunction(() => (window as any).__hd.stage.saver, null, { timeout: 15000 });
  const due = () => p.evaluate(() => { const s = (window as any).__hd.stage; let n = 0; for (let t = 1e9; t < 1e9 + 1000; t += 1000 / 120) n += s.due(t) ? 1 : 0; s.lastDraw = 0; return n; });
  const n = await due();
  ok(n >= 28 && n <= 31, `${n} frames in a second on a 120 Hz screen`);
  await p.reload();
  await p.waitForFunction(() => (window as any).__hd?.stage.saver, null, { timeout: 30000 });
  ok((await size()) > 0, 'and it stays on after a reload');
  await p.evaluate(() => (window as any).__hd.updateSettings({ saver: false }));
  await p.waitForFunction(() => !(window as any).__hd.stage.saver, null, { timeout: 15000 });
  ok((await due()) === 120, 'off again: every frame');
  ok(!errors.length, `saver: no page errors ${errors}`);
  await done();
};

try {
  // a few pages at once: each draws without a graphics card
  const todo = Object.entries(parts).filter(([n]) => !only || only.split(',').includes(n));
  const worker = async () => {
    for (let t; (t = todo.shift()); ) await t[1]().catch((e) => ok(false, `${t![0]}: ${String(e).slice(0, 500)}`));
  };
  await Promise.all([worker(), worker(), worker()]);
} finally {
  await browser.close();
  close();
}
