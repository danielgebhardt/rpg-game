/**
 * What the game does while nobody does anything, in both looks of both games: half the pictures a second when nothing moves (titles, standing
 * still, menus), full speed while walking and right after a touch, and with music and sound off no notes worked out and no audio clock running.
 * This machine draws in software, far slower than a phone, so the pace asked for is checked, not the pictures it manages.
 * Usage: npm run build && npx tsx scripts/experiments.ts hd2d long-noon && npx tsx e2e/battery.ts [2d|2d-ii|hd|hd-ii]
 */
import { newGame as newNoon } from '../src/noon/rules/state.ts';
import { newGame, newHero } from '../src/game/state.ts';
import { phone, serve, sleep } from './lib.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
const only = process.argv[2];
const { url, close } = await serve();
const ok = (c: unknown, m: string) => {
  console.log(c ? 'ok:' : 'FAIL:', m);
  if (!c) process.exitCode = 1;
};

const one = newGame();
one.party = ['kael', 'lyra'].map((id) => newHero(id as never, 9));
// a room with nobody strolling about
Object.assign(one, { map: 'brindle_inn', x: 5, y: 5, dir: 'down', savedAt: 1000 });
one.flags.push('intro', 'met_elder');
const two = newNoon();
Object.assign(two, { map: 'portwyn', x: 22, y: 18, dir: 'left', savedAt: 1000 });
two.flags.push('started', 'ch1_done', 'ch2_start');
const SAVES = { 'dawnshard.autosave.v1': JSON.stringify(one), 'dawnshard2.autosave.v1': JSON.stringify(two) };

const HOOKS = `globalThis.__name = (f) => f; window.__noEnc = true; window.__noPick = true; window.__notes = 0;
  for (const k of ['createOscillator', 'createBufferSource']) { const make = AudioContext.prototype[k]; AudioContext.prototype[k] = function () { window.__ac = this; window.__notes++; return make.call(this); }; }
  window.__h = () => window.__hd ?? window.__rpg;
  window.__pace = () => __h().pace ?? __h().stage.pace;`;

async function check(look: string) {
  const hd = look.startsWith('hd');
  const n = look.endsWith('ii') ? 2 : 1;
  const { browser, page, errors } = await phone();
  const say = (c: unknown, m: string) => ok(c, `${look}: ${m}`);
  const wait = (f: string) => page.waitForFunction(f, undefined, { timeout: 60_000 });
  /** how much of a while is spent at the easy pace */
  const easy = async (ms = 2500) => {
    let low = 0;
    let all = 0;
    for (const end = Date.now() + ms; Date.now() < end; await sleep(50)) (all++, (low += (await page.evaluate('__pace().rate')) === 30 ? 1 : 0));
    return low / all;
  };
  const audio = () => page.evaluate('({ notes: window.__notes, state: window.__ac?.state })') as Promise<{ notes: number; state?: string }>;
  const set = (o: object) => page.evaluate(`__h().updateSettings(${JSON.stringify(o)})`);
  try {
    await page.setViewportSize({ width: 240, height: 480 });
    await page.addInitScript(HOOKS);
    await page.addInitScript((s) => { if (location.protocol !== 'about:') for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, SAVES);
    const base = hd ? `${url}experiments/${n === 2 ? 'long-noon' : 'hd2d'}/` : url;
    await page.goto(hd ? base : `${base}#title${n === 2 ? 2 : ''}`);
    await wait(hd ? '__h()?.title?.on' : `__h()?.game?.scene.isActive('${n === 2 ? 'noontitle' : 'title'}')`);
    await sleep(2500);
    const title = await easy();
    say(title > 0.8, `the title takes it easy (${Math.round(title * 100)}% of the time)`);

    await page.goto('about:blank');
    await page.goto(`${base}#resume${n === 2 ? 2 : ''}`);
    await wait(hd ? '__h()?.world?.active && !__h().world.busy' : `__h()?.game?.scene.isActive('${n === 2 ? 'noonroam' : 'world'}') && !__h().world.busy`);
    await sleep(3000);
    const still = await easy(4000);
    // people who stroll about are drawn at full speed while they walk
    say(still > (n === 2 ? 0.2 : 0.8), `standing still takes it easy (${Math.round(still * 100)}%)`);
    await page.keyboard.down('ArrowDown');
    const early = await page.evaluate('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(__pace().rate))))');
    await page.keyboard.up('ArrowDown');
    say(early === 60, 'full speed as soon as a key goes down');
    for (const k of ['ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowRight']) {
      await page.keyboard.down(k);
      const walk = await easy(500);
      await page.keyboard.up(k);
      if (walk) say(false, `slowed down while walking (${k})`);
    }
    // the last step is over, and then the menu is really up
    await wait('((w) => !(w.player?.moving ?? w.me?.moving ?? w.moving))(__h().world)');
    await sleep(500);
    await page.keyboard.press('x');
    await wait('__h().world.busy');
    await sleep(2000);
    const menu = await easy(2000);
    say(menu > 0.8, `the menu takes it easy (${Math.round(menu * 100)}%)`);

    await sleep(300);
    const a = await audio();
    await sleep(1500);
    const b = await audio();
    say(b.notes > a.notes && b.state === 'running', `music plays (${b.notes - a.notes} notes)`);
    await set({ music: false });
    await sleep(400);
    const c = await audio();
    await sleep(1500);
    const d = await audio();
    say(d.notes === c.notes && d.state === 'running', 'music off: no notes are worked out, sounds still can be');
    await set({ sound: false });
    await sleep(400);
    say((await audio()).state === 'suspended', 'both off: the audio clock stands still');
    await page.keyboard.press('ArrowDown');
    await sleep(300);
    const e = await audio();
    say(e.state === 'suspended' && e.notes === d.notes, 'a key does not wake it');
    await set({ music: true });
    await sleep(1500);
    const f = await audio();
    say(f.state === 'running' && f.notes > e.notes, 'music on again: it plays');
  } catch (e) {
    say(false, String(e));
  } finally {
    say(!errors.length, `no page errors ${errors.join(' | ')}`);
    await browser.close();
  }
}
for (const l of ['2d', '2d-ii', 'hd', 'hd-ii']) if (!only || only === l) await check(l);
close();
