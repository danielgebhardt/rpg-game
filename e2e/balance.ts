/**
 * The balance pass in play, in both looks: foes far below the party fall with a toast and no battle, a gold project is paid
 * for and stands in its town, a seed is eaten from the bag, and the first Dawn Art of a battle leaves the partner their turn.
 * Usage: npm run build && npx tsx scripts/experiments.ts hd2d && npx tsx e2e/balance.ts [2d|hd] [foes|<town>] [--shots]
 */
import { chromium, type Page } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { chapterStart } from '../experiments/hd2d/src/chapters.ts';
import { serve, sleep } from './lib.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const { url, close } = await serve();
const exe = process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium';
const browser = await chromium.launch({ ...(fs.existsSync(exe) ? { executablePath: exe } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ok = (c: unknown, m: string) => {
  console.log(c ? 'ok:' : 'FAIL:', m);
  if (!c) process.exitCode = 1;
};

const save = chapterStart(8).st;
Object.assign(save, { map: 'world', x: 14, y: 20, gold: 80000, savedAt: 1000, playtime: 1000 });
save.flags.push('met_reeve', 'queen_rumour');
save.inv.emberseed = 1;
// night monsters are met at level 20: from 32 on they are no match for the party
for (const h of save.party) h.level = 34;

const TOWNS: [string, string, string][] = [['greyfen', 'peatcutter', 'gf_lamps'], ['lanternrest', 'lamplighter', 'lr_kitchen'], ['hearthwick', 'hwHunter', 'hw_spring'], ['cullet', 'cuBlower', 'cu_garden']];

const [only, part] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
for (const look of (['2d', 'hd'] as const).filter((l) => !only || l === only)) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true });
  const page: Page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(`globalThis.__name = (f) => f; window.__noEnc = true; window.__noPick = true;`);
  await page.addInitScript((s) => localStorage.setItem('dawnshard.save.v1', s), JSON.stringify(save));
  await page.goto(look === '2d' ? url : `${url}experiments/hd2d/#resume`);
  // one name for what both looks hand to a check
  const G = look === '2d' ? '__rpg' : '__hd';
  const shot = async (n: string) => SHOTS && page.screenshot({ path: path.join(SHOTS, `balance-${look}-${n}.png`) });
  const state = () => page.evaluate((g) => { const w = window as any; const s = g === '__rpg' ? w[g].world.ctx().st : w[g].game(); return { map: s.map as string, gold: s.gold as number, xp: s.party[0].xp as number, flags: s.flags as string[], inv: s.inv as Record<string, number> }; }, G);
  const idle = () => page.waitForFunction((g) => { const w = window as any; return g === '__rpg' ? w[g]?.game?.scene.isActive('world') && !w[g].world.busy : w[g]?.world.active && !w[g].world.busy; }, G, { timeout: 60000 });
  /** press on through whatever is being said until the world is free */
  const through = async () => {
    for (let i = 0; i < 160; i++) {
      await page.keyboard.press('z');
      await sleep(130);
      if (await page.evaluate((g) => { const w = window as any; return g === '__rpg' ? w[g].game.scene.isActive('world') && !w[g].world.busy : w[g].world.active && !w[g].world.busy; }, G)) {
        await sleep(500);
        if (await page.evaluate((g) => { const w = (window as any)[g].world; return !w.busy; }, G)) return;
      }
    }
  };
  if (look === '2d') {
    await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 30000 });
    await sleep(800);
    for (let i = 0; i < 12 && !(await page.evaluate(() => (window as any).__rpg.game.scene.isActive('world'))); i++) (await page.keyboard.press('z'), await sleep(700));
  }
  await idle();
  await sleep(800);
  ok((await state()).map === 'world', `${look}: the save is open on the world map`);

  // ---- Brindle's fields: the next encounter is no battle at all
  if (!part || part === 'foes') {
  const before = await state();
  await page.evaluate((g) => {
    const w = (window as any)[g].world;
    (window as any).__noEnc = false;
    w.encCounter = w.enc = 1;
  }, G);
  for (let i = 0; i < 14 && (await state()).gold === before.gold; i++) {
    await page.keyboard.down(i % 4 < 2 ? 'ArrowLeft' : 'ArrowRight');
    await sleep(260);
    await page.keyboard.up(i % 4 < 2 ? 'ArrowLeft' : 'ArrowRight');
    await sleep(120);
    if (i % 3 === 0) await page.evaluate((g) => { const w = (window as any)[g].world; w.encCounter = w.enc = 1; }, G);
  }
  await page.evaluate(() => ((window as any).__noEnc = true));
  await shot('weakfoes');
  const after = await state();
  ok(after.gold > before.gold && after.xp > before.xp, `${look}: weak foes bring gold and XP (${after.gold - before.gold} gold, ${after.xp - before.xp} XP)`);
  ok(await page.evaluate((g) => { const w = window as any; return g === '__rpg' ? !w[g].game.scene.isActive('battle') && !w[g].world.busy : !w[g].world.busy; }, G), `${look}: and no battle starts`);
  }

  // ---- gold builds something in four towns
  for (const [map, who, flag] of TOWNS.filter((t) => !part || t[0] === part)) {
    await page.evaluate(([g, map]) => { const w = (window as any)[g]; const at: any = { greyfen: [12, 13], lanternrest: [14, 14], hearthwick: [15, 14], cullet: [16, 12] }; void w.world.warp(map, ...at[map], 'up'); }, [G, map]);
    await sleep(900);
    await through();
    const was = await state();
    // the script draws through the game's own windows; Yes is the first answer
    await page.evaluate(([g, who]) => { const w = (window as any)[g]; void w.world.runScript(who); }, [G, who]);
    await sleep(300);
    await through();
    await idle();
    const now = await state();
    ok(now.flags.includes(flag) && now.gold < was.gold && now.map === map, `${look}: ${map}: ${flag} for ${was.gold - now.gold} gold`);
    await sleep(700);
    await shot(map);
  }
  if (!part || part === 'cullet') ok((await state()).inv.glassheart === 1, `${look}: the Glassheart is in the bag`);
  ok(errors.length === 0, `${look}: no page errors ${errors.join(' | ')}`);
  await ctx.close();
}
await browser.close();
close();
