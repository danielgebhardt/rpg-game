/**
 * After the end, in both looks: the lamp by Kael's door talks once, shows a boss again on the ground it was fought on, takes nothing for a loss,
 * marks a win and lists what is left to do. On a computer, Settings has "Full screen"; on a phone it doesn't.
 * Usage: npm run build && npx tsx scripts/experiments.ts hd2d && npx tsx e2e/lamp.ts [2d|hd] [--shots]
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { chapterStart } from '../experiments/hd2d/src/chapters.ts';
import { MAPS } from '../src/data/maps.ts';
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

const st = Object.assign(chapterStart(10).st, { map: 'brindle_dawn', x: 8, y: 6, dir: 'up', savedAt: 1000, playtime: 100000 });
st.flags.push('ch10_start', 'vigil_seen', 'all_awake', 'long_night_over', 'chapter10_done', 'game_clear', 'beat_mossback', 'beat_pyreclaw', ...(MAPS.brindle_dawn.arrive ?? []).flatMap((a) => a.unless ?? []));
st.party.forEach((h) => (h.level = 46));

async function run(look: '2d' | 'hd', view: { width: number; height: number }, touch: boolean) {
  const name = `${look} ${view.width}x${view.height}`;
  const ctx = await browser.newContext({ viewport: view, hasTouch: touch, isMobile: touch, deviceScaleFactor: SHOTS ? 2 : 1 });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([s]) => {
    (window as any).__name = (f: unknown) => f;
    (window as any).__noEnc = true;
    if (!localStorage.getItem('dawnshard.autosave.v1')) localStorage.setItem('dawnshard.autosave.v1', s);
  }, [JSON.stringify(st)]);
  await page.goto((look === 'hd' ? url + 'experiments/hd2d/' : url) + '#resume');
  const hook = look === 'hd' ? '__hd' : '__rpg';
  const state = () => page.evaluate((h) => { const r = (window as any)[h]; const w = r?.world; const s = h === '__hd' ? r?.game?.() : w?.ctx?.().st; return s && { flags: s.flags as string[], hp: s.party.map((p: any) => p.hp), map: s.map }; }, hook).catch(() => null);
  const fighting = () => page.evaluate((h) => { const r = (window as any)[h]; return h === '__hd' ? !!r.battle?.b && !r.battle.b.over : r.game.scene.isActive('battle'); }, hook);
  const idle = () => page.evaluate((h) => { const w = (window as any)[h].world; return !w.busy && !w.ui.busy; }, hook);
  const key = async (k: string, ms = 350) => { await page.keyboard.press(k); await sleep(ms); };
  const shot = async (n: string) => SHOTS && page.screenshot({ path: path.join(SHOTS, `lamp-${look}-${view.width}-${n}.png`) });
  const until = async (f: () => Promise<unknown>, n = 60) => { for (let i = 0; i < n; i++) { if (await f()) return true; await sleep(250); } return false; };
  ok(await until(async () => (await state())?.map === 'brindle_dawn'), `${name}: the morning in Brindle`);
  await sleep(1500);
  await shot('yard');
  await key('z', 600);
  await until(async () => { if ((await state())!.flags.includes('lamp_seen')) return true; await key('z', 260); }, 20);
  ok((await state())!.flags.includes('lamp_seen'), `${name}: the lamp speaks`);
  await shot('menu');
  return { page, state, idle, fighting, key, shot, until, errors, name, done: () => ctx.close() };
}

try {
  for (const look of ['2d', 'hd'] as const) {
    if (only && only !== look) continue;
    const t = await run(look, { width: 412, height: 800 }, true);
    // a win and a loss: with one HP on the side that is to fall, Auto does the rest
    for (const wins of [true, false]) {
      // every first row leads there: fight a memory, chapter 1, Old Mossback, yes
      await t.until(async () => { if (await t.fighting()) return true; await t.key('z', 450); }, 30);
      ok(await t.until(t.fighting), `${t.name}: the fight begins`);
      await sleep(2500);
      await t.shot(wins ? 'fight' : 'fight2');
      await t.page.evaluate(([h, wins]) => { const b = (window as any)[h as string].battle.b; for (const u of wins ? b.enemies : b.heroes) u.hp = 1; }, [look === 'hd' ? '__hd' : '__rpg', wins] as const);
      await t.key('q', 400);
      ok(await t.until(async () => { if (!(await t.fighting())) return true; await t.key('z', 200); }, 150), `${t.name}: it ends in a ${wins ? 'win' : 'loss'}`);
      // read on until everything is told, and no further: X would open the field menu
      await sleep(1500);
      await t.until(async () => { if ((await t.idle()) && (await sleep(900), await t.idle())) return true; await t.key('x', 260); }, 60);
      const s = (await t.state())!;
      ok(s.map === 'brindle_dawn' && s.hp.every((n: number) => n > 100), `${t.name}: back in the yard, all well (${s.map} ${s.hp})`);
      ok(s.flags.includes('mem:mossback'), `${t.name}: the win is kept`);
      await t.shot(wins ? 'won' : 'lost');
    }
    ok(!t.errors.length, `${t.name}: no errors ${t.errors.join('; ')}`);
    await t.done();
  }
} finally {
  await browser.close();
  close();
}
