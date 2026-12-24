/**
 * HD-2D gives back what it drew with: a tour of four maps, round and round, may not leave more shapes or pictures behind on the
 * graphics card each time. Both games. Usage: npm run build && npx tsx scripts/experiments.ts && npx tsx e2e/memory.ts
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import { chapterStart } from '../experiments/hd2d/src/chapters.ts';
import { NOON_MAPS } from '../src/noon/data/world.ts';
import { newGame, newHero } from '../src/noon/rules/state.ts';
import { MAPS } from '../src/data/maps.ts';
import { serve } from './lib.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
const { url, close } = await serve();
const exe = process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium';
const browser = await chromium.launch({ ...(fs.existsSync(exe) ? { executablePath: exe } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

/** the spot a way into the map leads to */
const spot = (maps: Record<string, { warps: { to: string; tx: number; ty: number }[] }>, id: string) => {
  const w = Object.values(maps).flatMap((m) => m.warps).find((w) => w.to === id)!;
  return { map: id, x: w.tx, y: w.ty };
};
const noon = Object.assign(newGame(), { party: [newHero('maris', 20)] });
noon.flags.push('started', 'ch1_done');
// maps with chests, a boat, bridges of shadow, a town and a dungeon
const TOURS = [
  { page: 'hd2d', hook: '__hd', set: 'setGame', st: Object.assign(chapterStart(4).st, { ship: { x: 37, y: 22 } }), maps: ['world', 'wyn', 'tower1', 'mine1'].map((m) => spot(MAPS as never, m)) },
  { page: 'long-noon', hook: '__rpg', set: 'setNoon', st: noon, maps: ['portwyn', 'headland', 'sill', 'cistern1'].map((m) => spot(NOON_MAPS as never, m)) },
];
await Promise.all(TOURS.map(async (t) => {
  const page = await (await browser.newContext({ viewport: { width: 240, height: 320 } })).newPage();
  await page.addInitScript(`globalThis.__name = (f) => f; window.__noEnc = true;`);
  await page.goto(`${url}experiments/${t.page}/`);
  await page.waitForFunction((h) => (window as any)[h], t.hook);
  const rounds = await page.evaluate(async ([hook, set, st, maps]) => {
    const h = (window as any)[hook];
    h.stop();
    h.title.close?.();
    const out: { geometries: number; textures: number }[] = [];
    for (let n = 0; n < 4; n++) {
      for (const at of maps) {
        if (h.world.dio) h.world.leaveStage();
        h[set](Object.assign(structuredClone(st), at));
        if (h.maps) h.maps[at.map].arrive = undefined;
        await h.world.enter({ then: '-' });
        for (let i = 0; i < 2; i++) h.world.update(0.05);
        h.stage.render(0.05);
      }
      const { geometries, textures } = h.stage.renderer.info.memory;
      out.push({ geometries, textures });
    }
    return out;
  }, [t.hook, t.set, t.st, t.maps] as const);
  const said = rounds.map((r) => `${r.geometries} shapes, ${r.textures} pictures`).join(' > ');
  // the first round fills what is kept on purpose
  const same = rounds.slice(2).every((r) => r.geometries === rounds[1].geometries && r.textures === rounds[1].textures);
  console.log(same ? 'ok:' : 'FAIL:', `${t.page}, ${t.maps.map((m) => m.map).join(', ')}: ${said}`);
  if (!same) process.exitCode = 1;
}));
await browser.close();
close();
