/**
 * Saves and lost progress, in both looks: a scene that was cut off plays again on Continue, a save stuck behind one is freed,
 * the game autosaves after a scene and when the app is hidden, a defeat offers Try again and the saves, a fault in a scene ends on
 * that screen too, the phone's Back closes a menu, and a game can be copied out and brought in.
 * Usage: npm run build && npx tsx scripts/experiments.ts hd2d && npx tsx e2e/saves.ts [part,part] [--shots]
 */
import { chromium, type Browser } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { chapterStart } from '../experiments/hd2d/src/chapters.ts';
import type { GameState } from '../src/game/state.ts';
import { serve, sleep, tapRow } from './lib.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
const only = process.argv.slice(2).find((a) => !a.startsWith('--'));
const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const { url, close } = await serve();
const exe = process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium';
// a browser for each part: on a small machine, one that is still drawing HD-2D and storing files for closed pages starves the next
const launch = () => chromium.launch({ ...(fs.existsSync(exe) ? { executablePath: exe } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ok = (c: unknown, m: string) => {
  console.log(c ? 'ok:' : 'FAIL:', m);
  if (!c) process.exitCode = 1;
};
const MAN = 'dawnshard.save.v1';
const AUTO = 'dawnshard.autosave.v1';
const at = (n: number, more: Partial<GameState>) => Object.assign(chapterStart(n).st, { savedAt: 1000, playtime: 1000 * n }, more);
const town = (more: Partial<GameState> = {}) => at(2, { map: 'brindle', x: 14, y: 12, ...more });

/** One look's page, with the same handles for both. */
async function open(browser: Browser, hd: boolean, saves: Record<string, unknown>, resume = true) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); // offline play has its own check
  const p = await ctx.newPage();
  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(`globalThis.__name = (f) => f; window.__noEnc = true; window.__noPick = true;`);
  await p.addInitScript((s) => {
    if (localStorage.getItem('e2e')) return;
    localStorage.setItem('e2e', '1');
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v));
  }, saves);
  const waiting = new Set<string>();
  p.on('request', (r) => waiting.add(r.url()));
  p.on('requestfinished', (r) => waiting.delete(r.url()));
  p.on('requestfailed', (r) => waiting.delete(r.url()));
  await p.goto(url + (hd ? 'experiments/hd2d/' : '') + (resume ? '#resume' : '')).catch((e) => {
    throw new Error(`${e.message} still loading: ${[...waiting].join(', ') || 'nothing'}`);
  });
  const on = (f: string) => p.evaluate(`(() => { const hd = window.__hd, r = window.__rpg; return ${f}; })()`) as Promise<any>;
  const until = (f: string, ms = 60000) => p.waitForFunction(`(() => { const hd = window.__hd, r = window.__rpg; return ${f}; })()`, null, { timeout: ms });
  const up = hd ? 'hd?.world.active' : `r?.game?.scene.isActive('world')`;
  const t = {
    p, errors, on, until,
    /** in the world with nothing going on, tapping any text away */
    calm: async () => {
      await until(up);
      await sleep(700);
      for (let i = 0; i < 200 && (await on(hd ? 'hd.world.busy || hd.ui.busy' : 'r.world.busy')); i++) (await p.keyboard.press('z'), await sleep(120));
      await until(hd ? 'hd.world.active && !hd.world.busy' : `${up} && !r.world.busy`);
    },
    up: () => until(up),
    st: () => on(hd ? 'JSON.parse(JSON.stringify(hd.game()))' : 'JSON.parse(JSON.stringify(r.world.ctx().st))') as Promise<GameState>,
    /** what is on the screen, as one text */
    text: () => on(hd ? 'document.body.innerText' : `r.game.scene.getScenes(true).flatMap((s) => s.children.list).filter((o) => o.type === 'BitmapText' && o.visible).map((o) => o.text).join(' | ')`) as Promise<string>,
    see: async (re: RegExp, tries = 80) => {
      for (let i = 0; i < tries; i++) {
        if (re.test(await t.text())) return true;
        await sleep(200);
      }
      console.log('   on screen:', (await t.text()).slice(0, 300));
      return false;
    },
    /** press on through what is said until this shows */
    past: async (re: RegExp) => {
      for (let i = 0; i < 60 && !re.test(await t.text()); i++) (await p.keyboard.press('z'), await sleep(300));
      if (!re.test(await t.text())) throw new Error(`never saw ${re}: ${(await t.text()).slice(0, 300)}`);
      await sleep(400);
    },
    /** put the cursor `n` rows down and press */
    nth: async (n: number) => {
      for (let i = 0; i < n; i++) (await p.keyboard.press('ArrowDown'), await sleep(90));
      await p.keyboard.press('z');
      await sleep(450);
    },
    key: async (k: string) => (await p.keyboard.press(k), await sleep(450)),
    menu: async () => (await on(hd ? 'void hd.world.openMenu()' : 'void r.world.openMenu()'), await sleep(700)),
    shot: async (name: string) => SHOTS && void (await p.screenshot({ path: path.join(SHOTS, `saves-${name}-${hd ? 'hd' : '2d'}.png`) })),
    store: async (k: string) => JSON.parse((await p.evaluate((k) => localStorage.getItem(k), k)) ?? 'null') as GameState | null,
    done: () => ctx.close(),
  };
  return t;
}

const parts: Record<string, (b: Browser, hd: boolean, say: (c: unknown, m: string) => void) => Promise<void>> = {
  /** the reunion's scene, cut off at its first line and played on Continue; and a save stuck behind it */
  async scene(b, hd, say) {
    const flags = chapterStart(7).st.flags.filter((f) => !['chapter6_done', 'reunited'].includes(f));
    const stuck = at(7, { map: 'lantern_hall', x: 5, y: 6, flags: [...flags, 'reunited'] });
    const t = await open(b, hd, { [AUTO]: stuck });
    await t.up();
    await sleep(1200);
    say((await t.store(AUTO))!.then === 'ch6Reunion' && (await t.on(hd ? 'hd.world.busy' : 'r.world.busy')), 'a stuck save plays the scene it missed');
    await t.p.evaluate(() => (location.hash = 'resume'));
    await t.p.reload();
    await t.up();
    for (let i = 0; i < 300 && !(await t.st()).flags.includes('chapter6_done'); i++) (await t.p.keyboard.press('z'), await sleep(120));
    say((await t.st()).flags.includes('chapter6_done'), 'closed in the middle, it plays again to its end');
    say(!t.errors.length, `no page errors ${t.errors.slice(0, 2)}`);
    await t.done();
  },
  /** a scene without a map change, a hidden app, and Back */
  async auto(b, hd, say) {
    const t = await open(b, hd, { [AUTO]: town() });
    await t.calm();
    await t.on(hd ? '(hd.game().gold = 4242, 1)' : '(r.world.ctx().st.gold = 4242, 1)');
    await t.p.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
      Object.defineProperty(document, 'hidden', { value: false, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    say((await t.store(AUTO))!.gold === 4242, 'hiding the app saves');
    await t.p.touchscreen.tap(5, 735); // Back is only told to a page that was touched
    await t.calm();
    await t.menu();
    say(await t.see(/Settings/), 'the menu is open');
    await t.p.goBack({ waitUntil: 'commit' }).catch(() => {});
    await sleep(700);
    say(!/Settings/.test(await t.text()) && (await t.on(hd ? 'hd.world.active' : `r.game.scene.isActive('world')`)), 'Back closes the menu and stays in the game');
    say(!t.errors.length, `no page errors ${t.errors.slice(0, 2)}`);
    await t.done();
  },
  /** a lost battle: try again, then the saves */
  async defeat(b, hd, say) {
    const t = await open(b, hd, { [MAN]: town({ gold: 11, savedAt: 1 }), [AUTO]: town({ gold: 22 }) });
    await t.calm();
    const lose = async () => {
      await t.on(hd ? '(hd.game().party.forEach((h) => (h.hp = 1)), 1)' : '(r.world.ctx().st.party.forEach((h) => (h.hp = 1)), 1)');
      // a fight far too hard, out of a scene, as the bosses are
      await t.on(hd ? `void (hd.scripts.e2eLose = async (c) => { await c.battle('vv5'); })` : `void (r.scripts.e2eLose = async (c) => { await c.battle('vv5'); })`);
      await t.on(hd ? `void hd.world.runScript('e2eLose')` : `void r.world.runScript('e2eLose')`);
      // hands off as soon as the screen is up, or the presses would pick Try again
      const over = hd ? `!!document.querySelector('.gameover')` : `r.game.scene.isActive('gameover')`;
      for (let i = 0; i < 600 && !(await t.on(over)); i++) (await t.p.keyboard.press('z'), await sleep(150));
      await t.see(/Title screen/);
    };
    await lose();
    await sleep(700);
    say(/Try again[\s\S]*Autosave[\s\S]*Slot 1[\s\S]*Title screen/.test(await t.text()), 'a defeat offers Try again, the autosave, the slot and the title');
    await t.shot('defeat');
    const auto = await t.store(AUTO);
    say(auto!.party[0].hp > 1, 'the defeat itself saved nothing');
    await t.nth(0);
    await t.calm();
    say((await t.st()).party.every((h) => h.hp === 1) && (await t.st()).gold === 22, 'Try again: right before the fight, as the party was then');
    await lose();
    await sleep(700);
    await t.nth(2);
    await t.past(/Keep it in Slot 2/);
    say(true, 'the slot would replace the autosave, which is in no slot: it asks');
    await t.nth(1);
    await t.calm();
    say((await t.st()).gold === 11 && !(await t.store('dawnshard.save2.v1')), 'or on from the slot');
    say(!t.errors.length, `no page errors ${t.errors.slice(0, 2)}`);
    await t.done();
  },
  /** a battle won in a scene is saved while its results are up, and isn't fought again after the app was closed there; and the menu button in the middle of a walk */
  async win(b, hd, say) {
    const t = await open(b, hd, { [AUTO]: town({ gold: 22 }) });
    // before the game starts, so that the scene is there on Continue too
    const add = () => t.on(hd ? `void (hd.scripts.e2eWin = async (c) => { await c.say('Before.'); if ((await c.battle('f1')) !== 'win') return; await c.say('After.'); })` : `void (r.scripts.e2eWin = async (c) => { await c.say('Before.'); if ((await c.battle('f1')) !== 'win') return; await c.say('After.'); })`);
    await t.calm();
    await add();
    await t.on(hd ? `void hd.world.runScript('e2eWin')` : `void r.world.runScript('e2eWin')`);
    // press on until the last foe has fallen, then hands off, or the press would close the results before they are seen
    const foes = hd ? 'hd.battle?.b?.enemies' : `(r.game.scene.isActive('battle') ? r.battle?.b?.enemies : null)`;
    for (let i = 0; i < 600; i++) {
      const left = (await t.on(`(${foes} ?? [{ hp: 1 }]).map((e) => (e.hp > 1 && (e.hp = 1), e.hp))`)) as number[];
      if (left.every((h) => h <= 0)) break;
      await t.p.keyboard.press('z');
      await sleep(120);
    }
    const card: GameState | null = (await t.see(/Victory/, 400)) ? await t.store(AUTO) : null;
    say(card?.then === 'e2eWin' && card.fought?.length === 1 && card.gold > 22, 'a win is saved while its results are up');
    for (let i = 0; i < 100 && !/After\./.test(await t.text()); i++) (await t.p.keyboard.press('z'), await sleep(150));
    await t.calm();
    say(!(await t.st()).then && !(await t.st()).fought, 'and nothing of it is left once the scene is over');
    // a long walk, and the menu in the middle of a step
    const at0 = await t.st();
    await t.on(hd ? `void hd.world.tapAt(${at0.x}, ${at0.y + 6})` : `void r.world.tapAt(${(at0.x + 0.5) * 16}, ${(at0.y + 6.5) * 16})`);
    await t.until(hd ? 'hd.world.player.moving' : 'r.world.moving', 5000);
    await t.menu();
    say(await t.see(/Settings/), 'the menu button works in the middle of a step');
    say(!t.errors.length, `no page errors ${t.errors.slice(0, 2)}`);
    await t.done();
  },
  /** the title: an autosave that is the only copy of a game is not lost to Continue or to a new game */
  async alone(b, hd, say) {
    const mine = { [MAN]: town({ gold: 11, savedAt: 1, born: 1 }), [AUTO]: town({ gold: 22, born: 2, savedAt: 9 }) };
    const t = await open(b, hd, mine, false);
    await t.past(/New Game/);
    await t.nth(0); // Continue
    await t.see(/Continue from/);
    await t.nth(1);
    await t.past(/Keep it in Slot 2/);
    await t.shot('alone');
    await t.nth(0);
    await t.calm();
    const two = await t.store('dawnshard.save2.v1');
    say((await t.st()).gold === 11 && two?.gold === 22 && two.slot === 'manual2', 'Continue from a slot keeps the autosave in the next one');
    say(!t.errors.length, `no page errors ${t.errors.slice(0, 2)}`);
    await t.done();
    const n = await open(b, hd, mine, false);
    await n.past(/New Game/);
    await n.key('ArrowUp');
    await n.key('z');
    await n.past(/Yes/);
    await n.nth(0);
    await n.past(/Keep it in Slot 2/);
    await n.nth(0);
    await sleep(1500);
    say((await n.store('dawnshard.save2.v1'))?.gold === 22, 'and so does a new game');
    await n.done();
  },
  /** the title: a save that can't be read, and games an old HD-2D save took the place of */
  async found(b, hd, say) {
    const t = await open(b, hd, { [AUTO]: 'half a save' }, false);
    if (!hd) await t.see(/Tap to start/), await t.key('z');
    say(await t.see(/can't be read/), 'a damaged save is spoken of');
    await t.shot('damaged');
    await t.past(/New Game/);
    say(/Bring in a game/.test(await t.text()), 'and the menu comes after it');
    await t.done();
    const r = await open(b, hd, { [MAN]: town({ gold: 11, savedAt: 5 }), 'dawnshard.before-hd2d.save.v1': at(9, { gold: 77, savedAt: 2 }) }, false);
    await r.past(/Yes/);
    await r.shot('replaced');
    await r.nth(0);
    await r.past(/New Game/);
    say((await r.store('dawnshard.save2.v1'))?.gold === 77 && (await r.store(MAN))?.gold === 11, 'a game that was replaced goes back into an empty slot');
    say(!r.errors.length, `no page errors ${r.errors.slice(0, 2)}`);
    await r.done();
  },
  /** a scene with a fault in it */
  async fault(b, hd, say) {
    const t = await open(b, hd, { [AUTO]: town({ gold: 22 }) });
    await t.calm();
    await t.on(hd ? `void (hd.scripts.e2eBad = async () => { throw new Error('e2e'); }, hd.world.runScript('e2eBad'))` : `void (r.scripts.e2eBad = async () => { throw new Error('e2e'); }, r.world.runScript('e2eBad'))`);
    say(await t.see(/Something went wrong/), 'a fault in a scene says so');
    say(await t.see(/Title screen/), 'and offers the saves');
    await t.shot('fault');
    await t.nth(1); // the autosave, under Try again
    await t.calm();
    say((await t.st()).gold === 22, 'and the autosave opens from there');
    say(!t.errors.length, `no page errors ${t.errors.slice(0, 2)}`);
    await t.done();
  },
  /** the Save page: another slot, copy out, bring in, back to the title */
  async slots(b, hd, say) {
    const t = await open(b, hd, { [MAN]: town({ gold: 5, flags: ['other_game'], playtime: 99999, savedAt: 1 }), [AUTO]: town({ gold: 22 }) });
    await t.calm();
    await t.menu();
    if (hd) await t.p.locator('.list .row', { hasText: 'Save' }).first().evaluate((e) => (e as HTMLElement).click());
    else await tapRow(t.p, 'Save'), await sleep(450);
    say(await t.see(/Slot 1[\s\S]*Slot 2[\s\S]*Slot 3[\s\S]*Copy this game/), 'three slots and the way to copy');
    await t.shot('slots');
    await t.nth(1);
    const two = await t.store('dawnshard.save2.v1');
    say(two?.gold === 22 && (await t.store(MAN))!.gold === 5, 'saved to slot 2, slot 1 untouched');
    if (hd) await t.p.locator('.list .row', { hasText: 'Save' }).first().evaluate((e) => (e as HTMLElement).click());
    else await t.nth(0);
    await sleep(500);
    await t.nth(2); // from slot 2 to Copy this game
    const box = t.p.locator('[data-transfer]');
    await box.waitFor({ timeout: 8000 });
    const code = await box.locator('textarea').inputValue();
    await t.shot('copy');
    await box.getByText('Close', { exact: true }).tap();
    await sleep(400);
    await t.nth(1);
    await box.locator('textarea').fill('nonsense');
    await box.getByText('Use this text').tap();
    await sleep(300);
    say(/isn't a complete/.test((await box.textContent())!), 'a wrong text is refused');
    await box.locator('textarea').fill(code);
    await box.getByText('Use this text').tap();
    await sleep(900);
    say((await t.store('dawnshard.save3.v1'))?.gold === 22, 'the copied game lands in the empty slot');
    say(!t.errors.length, `no page errors ${t.errors.slice(0, 2)}`);
    await t.done();
  },
};

try {
  const todo = Object.entries(parts).filter(([n]) => !only || only.split(',').includes(n)).flatMap(([n, f]) => [false, true].map((hd) => ({ n: `${n} ${hd ? 'HD-2D' : '2D'}`, f, hd })));
  const worker = async () => {
    for (let j; (j = todo.shift()); ) {
      const { n, f, hd } = j;
      const b = await launch();
      await f(b, hd, (c, m) => ok(c, `${n}: ${m}`)).catch((e) => ok(false, `${n}: ${String(e).slice(0, 500)}`));
      await b.close();
    }
  };
  await Promise.all([worker(), worker()]);
} finally {
  close();
}
