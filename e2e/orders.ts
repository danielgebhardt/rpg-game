/**
 * Battles in both looks: Back never loses a turn, the last of an item goes to one hero, greyed rows say why, the keys Q, E and R,
 * Auto that stays on, a hurt foe's look, and (2D) a fight and the title drawn again for another screen shape.
 * Usage: npm run build && npx tsx scripts/experiments.ts hd2d && npx tsx e2e/orders.ts [--shots]
 */
import { chromium, type Page } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { serve, sleep } from './lib.ts';
import { chapterStart } from '../experiments/hd2d/src/chapters.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const exe = process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium';
const { url, close } = await serve();
const ok = (c: unknown, m: string) => {
  console.log(c ? 'ok:' : 'FAIL:', m);
  if (!c) process.exitCode = 1;
};

async function look(hd: boolean) {
  const say = (c: unknown, m: string) => ok(c, `${hd ? 'HD-2D' : '2D'}: ${m}`);
  const browser = await chromium.launch({ ...(fs.existsSync(exe) ? { executablePath: exe } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 400, height: 800 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const p: Page = await ctx.newPage();
  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const st = Object.assign(chapterStart(4).st, { map: 'brindle', x: 14, y: 12, savedAt: 1000, inv: { herb: 1, smokeball: 1 } });
  st.flags = [...st.flags, 'tut_tide'];
  await p.addInitScript(`globalThis.__name = (f) => f; window.__noEnc = true; window.__noPick = true;`);
  await p.addInitScript((s) => localStorage.setItem('dawnshard.autosave.v1', s), JSON.stringify(st));
  await p.goto(url + (hd ? 'experiments/hd2d/' : '') + '#resume');
  const js = (f: string) => `(() => { const hd = window.__hd, r = window.__rpg; const bs = hd ? hd.battle : r?.game?.scene.getScene('battle'); return ${f}; })()`;
  const on = (f: string) => p.evaluate(js(f)) as Promise<any>;
  const until = (f: string, ms = 90000) => p.waitForFunction(js(f), null, { timeout: ms });
  const key = async (k: string) => (await p.keyboard.press(k), await sleep(450));
  const text = () => on(hd ? 'document.body.innerText' : `r.game.scene.getScenes(true).flatMap((s) => s.children.list).filter((o) => o.type === 'BitmapText' && o.visible).map((o) => o.text).join(' | ')`) as Promise<string>;
  const shot = async (n: string) => SHOTS && void (await p.screenshot({ path: path.join(SHOTS, `orders-${n}-${hd ? 'hd' : '2d'}.png`) }));
  const fighting = hd ? 'hd.battle.on' : `r.game.scene.isActive('battle')`;
  const asking = `${fighting} && ${hd ? 'bs.active >= 0 && hd.ui.busy' : "bs.ui.top === 'choose' && bs.activeHero >= 0"}`;
  const active = () => on(hd ? 'bs.active' : 'bs.activeHero');
  const start = async (troop: string, o = '{}') => {
    await on(`void (window.__r = (hd ? hd.world : r.world).battle('${troop}', ${o}))`);
    await until(asking);
    await sleep(900);
  };
  await until(hd ? 'hd?.world.active && !hd.world.busy' : `r?.game?.scene.isActive('world') && !r.world.busy`);
  await sleep(800);

  // steering by finger into a battle: afterwards nobody walks on without one
  if (!hd) {
    const at = () => on('[r.world.player.x, r.world.player.y].join()');
    await p.mouse.move(200, 400);
    await p.mouse.down();
    await p.mouse.move(200, 480, { steps: 6 });
    await sleep(500);
    await on(`void r.world.battle('t1')`);
    await until(asking);
    await p.mouse.up();
    const rows = await on(`bs.children.list.filter((o) => o.type === 'BitmapText' && o.visible).map((o) => o.text)`);
    say(['Attack', 'Skill', 'Item', 'Defend', 'Run'].every((c) => rows.includes(c)), 'all five commands are on the screen');
    await on('(bs.b.over = "escape", bs.b.enemies.forEach((e) => { e.hp = 1; }), 1)');
    await key('q');
    for (let i = 0; i < 100 && (await on(fighting)); i++) (await sleep(200), await p.keyboard.press('z'));
    await sleep(700);
    const a = await at();
    await sleep(1200);
    say((await at()) === a, 'the party stands still after a battle met while steering');
  }

  // three foes: Kael attacks, Lyra attacks, Back twice, then everyone defends
  await start('t2', '{ noRun: true }');
  await on('(bs.b.enemies.forEach((e) => { e.hp = e.mhp = 4000; e.atk = 1; e.mag = 1; }), 1)');
  const n = await on('bs.b.enemies.length');
  const attack = async () => (await key('z'), n > 1 && (await key('z')));
  await attack();
  say((await active()) === 1, 'the second hero is asked after the first');
  await attack();
  await key('x');
  await key('x');
  say((await active()) === 0, 'Back twice returns to the first hero');
  const defend = async () => { for (let i = 0; i < 3; i++) await key('ArrowDown'); await key('z'); };
  await defend();
  say((await active()) === 1, 'the hero passed on the way back is asked again');
  // the bag: Herb for Lyra, then nothing left for Tobin; no way out
  const bag = async () => (await key('ArrowDown'), await key('ArrowDown'), await key('z'));
  await bag();
  await key('ArrowDown');
  say(/no escape/i.test(await text()), 'a Smoke Ball says there is no escape');
  await shot('bag');
  await key('ArrowUp');
  await key('z');
  await key('z');
  say((await active()) === 2, 'the herb is given');
  await bag();
  say(/last one/.test(await text()), 'the last herb is spoken for');
  await key('x');
  await defend();
  await defend();
  await until(asking);
  await sleep(600);
  const t0 = await on('bs.b.round');
  say(t0 === 1, 'the round was played');

  // hurt foes, and aiming
  await on(`(bs.b.enemies.forEach((e, i) => { e.hp = i === 0 ? 1500 : 600; }), bs.syncShown(), ${hd ? '1' : 'bs.enemyViews.forEach((_, i) => bs.woundLook(i))'}, 1)`);
  await sleep(1500);
  await key('z');
  say(/\((badly )?hurt\)/.test(await text()), 'a hurt foe is named so when aimed at');
  await shot('aim');
  await key('x');
  if (!hd) {
    await key('z');
    await key('z'); // the first hero's order is given
    await p.setViewportSize({ width: 800, height: 600 });
    await sleep(1500);
    await until(asking);
    const s = await on('({ w: bs.drawn.w, g: bs.scale.gameSize.width, who: bs.activeHero, round: bs.b.round, hp: bs.b.enemies[1].hp })');
    say(s.w === s.g && s.who === 1 && s.round === 1 && s.hp === 600, 'another screen shape draws the fight again as it stood');
    await shot('wide');
    await p.setViewportSize({ width: 400, height: 800 });
    await sleep(1500);
    await until(asking);
    await key('x');
    // turned while a round is played: the next one is asked for, not played again with the same orders
    const before = await on('bs.b.round');
    await key('r');
    await sleep(200);
    await p.setViewportSize({ width: 800, height: 600 });
    await until(`${asking} && bs.b.round > ${before} && bs.drawn.w === bs.scale.gameSize.width`);
    await sleep(1500);
    say((await on('bs.b.round')) === before + 1 && (await active()) === 0, 'a turn in the middle of a round plays it once');
    await p.setViewportSize({ width: 400, height: 800 });
    await sleep(1500);
    await until(asking);
  }
  const r0 = await on('bs.b.round');
  // R repeats, Q starts Auto, which stays on for the next random fight
  await key('r');
  await until(`${asking} && bs.b.round === ${r0} + 1`);
  await sleep(600);
  say(true, 'R repeats the round');
  await shot('round');
  await on('((hd ?? r).updateSettings({ keepAuto: true }), 1)');
  await on('(bs.b.enemies.forEach((e) => { e.hp = 1; }), bs.syncShown(), 1)');
  await key('q');
  say(await on('!!bs.auto'), 'Q starts Auto');
  const over = async () => { for (let i = 0; i < 200 && (await on(fighting)); i++) (await sleep(300), (await on('!!bs.b.over')) && (await p.keyboard.press('z'))); };
  await over();
  say(!(await on(fighting)), 'Auto wins the fight');
  {
    await sleep(1200);
    await on(`void (hd ?? r).world.battle('t1')`);
    await until(fighting);
    await until('!!bs.auto', 40000);
    say(true, 'Auto stays on in the next random fight');
    await over();
    await sleep(1200);
    await on(`void (hd ?? r).world.battle('t1', { noRun: true })`);
    await until(asking);
    say(!(await on('bs.auto')), 'but not where there is no way out');
  }
  say(!errors.length, `no page errors ${errors.slice(0, 3)}`);

  if (!hd) {
    await p.evaluate(() => (location.hash = ''));
    await p.goto(url);
    await p.reload();
    await until(`r?.game?.scene.isActive('title')`);
    await sleep(700);
    await key('z');
    await p.setViewportSize({ width: 800, height: 600 });
    await sleep(1200);
    say((await on(`r.title.drawn.w === r.game.scale.gameSize.width`)) && /New Game/.test(await text()), 'the title is drawn again, back at its menu');
    await shot('title-wide');
    say(!errors.length, `no page errors ${errors.slice(0, 3)}`);
  }
  await browser.close();
}
try {
  for (const hd of [false, true]) await look(hd);
} catch (e) {
  console.error('FAIL:', e);
  process.exitCode = 1;
}
close();
process.exit();
