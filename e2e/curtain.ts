/**
 * Story told while the screen is black (the ride home that starts chapter 10, the supper there, the coach ride of
 * chapter 8), in a phone-sized Chromium: the map goes dark, but the words can be read.
 * Usage: npm run build && npx tsx e2e/curtain.ts [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame } from './lib.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const { url, close } = await serve();
const { browser, page, errors } = await phone();
const ok = (cond: boolean, what: string) => {
  console[cond ? 'log' : 'error'](cond ? 'ok:' : 'FAIL:', what);
  if (!cond) process.exitCode = 1;
};
const top = () => page.evaluate(() => (window as any).__rpg.world.ui.top as string | undefined);
/** the share of bright pixels in the upper half of the screen (the map) and in the lower third (the words) */
const light = async (png: Buffer) =>
  page.evaluate(async (src) => {
    const img = await createImageBitmap(await (await fetch(src)).blob());
    const c = new OffscreenCanvas(img.width, img.height).getContext('2d')!;
    c.drawImage(img, 0, 0);
    const share = (y0: number, y1: number) => {
      const d = c.getImageData(0, Math.floor(img.height * y0), img.width, Math.floor(img.height * (y1 - y0))).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 90) n++;
      return n / (d.length / 4);
    };
    return { map: share(0, 0.5), words: share(0.66, 1) };
  }, `data:image/png;base64,${png.toString('base64')}`);

try {
  await page.addInitScript(() => { (window as any).__name = (f: unknown) => f; });
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await page.evaluate(() => { const g = (window as any).__rpg.game; return [g.scale.gameSize.width, g.scale.gameSize.height]; });
  await tapGame(page, W / 2, H / 2);
  await sleep(500);
  await page.keyboard.press('z');
  await sleep(800);
  await page.keyboard.press('z');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  await sleep(1500);
  for (let i = 0; i < 40 && (await top()); i++) { await page.keyboard.press('z'); await sleep(250); }
  const scenes: [string, string, string[], string][] = [
    ['ch8Begin', 'brindle', ['met_elder', 'chapter7_done'], 'vesper_vale'],
    ['ch10Begin', 'elder_house', ['met_elder', 'chapter8_done', 'chapter9_done'], 'brindle_vigil'],
    ['vgSupper', 'vg_inn', ['met_elder', 'chapter9_done', 'ch10_start', 'vigil_seen'], 'vg_inn'],
  ];
  for (const [script, map, flags, end] of scenes) {
    await page.evaluate(([m, f]) => {
      const r = (window as any).__rpg;
      (window as any).__noEnc = true;
      const s = r.world.ctx().st;
      s.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => r.newHero(id, 40));
      s.gold = 200000;
      s.flags = [...(f as string[])];
      void r.world.warp(m, 5, 6, 'up');
    }, [map, flags] as const);
    await sleep(1500);
    for (let i = 0; i < 40 && (await top()); i++) { await page.keyboard.press('z'); await sleep(200); }
    await page.evaluate((id) => void (window as any).__rpg.world.runScript(id), script);
    let seen = 0;
    for (let i = 0; i < 150; i++) {
      await sleep(120);
      const shut = await page.evaluate(() => (window as any).__rpg.world.curtain?.alpha === 1);
      if (shut && (await top())) {
        await sleep(500);
        const png = await page.screenshot();
        const l = await light(png);
        if (!seen++) {
          if (SHOTS) fs.writeFileSync(path.join(SHOTS, `curtain-${script}.png`), png);
          ok(l.map < 0.005, `${script}: the map is dark (${(l.map * 100).toFixed(1)}% lit)`);
          ok(l.words > 0.02, `${script}: the words show (${(l.words * 100).toFixed(1)}% lit)`);
        } else if (l.words <= 0.02) ok(false, `${script}: line ${seen} is hidden`);
      }
      await page.keyboard.press('z');
      if (seen && !shut && !(await top())) break;
    }
    ok(seen > 0, `${script}: ${seen} looks at lines on a dark screen`);
    await sleep(800);
    for (let i = 0; i < 60 && (await top()); i++) { await page.keyboard.press('z'); await sleep(200); }
    ok((await page.evaluate(() => (window as any).__rpg.world.ctx().st.map)) === end, `${script}: ends on ${end}`);
    ok((await light(await page.screenshot())).map > 0.2, `${script}: and the light comes back`);
  }
  ok(!errors.length, `no page errors ${errors.join(' | ')}`);
} finally {
  await browser.close();
  close();
}
