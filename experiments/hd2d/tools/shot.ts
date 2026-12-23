/** Pictures of any map, for looking at: npx tsx tools/shot.ts <out-dir> <map:x:y[:flag,flag][@name]> ... */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright') as typeof import('playwright');

const [out, ...shots] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const server = await preview({ build: { outDir: process.env.OUT ?? 'dist' }, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const url = server.resolvedUrls!.local[0];
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const dpr = Number(process.env.DPR ?? 1.5);
const page = await browser.newPage({ viewport: { width: Number(process.env.VW ?? 412), height: Number(process.env.VH ?? 915) }, deviceScaleFactor: dpr });
page.on('pageerror', (e) => console.log('ERROR', e.message));
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && console.log(m.type(), m.text().slice(0, 1500)));
await page.addInitScript('globalThis.__name = (f) => f');
await page.goto(url);
await page.waitForFunction(() => (window as any).__hd);
for (const s of shots) {
  const [spec, name] = s.split('@');
  const [map, x, y, flags = '', party = 'kael'] = spec.split(':');
  const t0 = Date.now();
  if (map === 'title' || map === 'battle') {
    // battle:<troop>:<bg>:<party>:<seconds in>[:tide][:effect]
    await page.evaluate(
      async ([map, troop, bg, party, secs, tide, fx]) => {
        const h = (window as any).__hd;
        h.stop();
        h.stage.autoQuality = false;
        document.querySelectorAll('.title').forEach((e) => map === 'battle' && e.remove());
        const go = async (s: number) => {
          for (let i = 0; i < s * 20; i++) {
            (map === 'title' ? h.title : h.battle).update(0.05);
            await new Promise((r) => setTimeout(r, 0));
          }
        };
        if (map === 'battle') {
          h.title.close();
          if (h.world.active) h.world.leaveStage();
          const st = h.newGame();
          st.party = party.split(',').map((p: string) => h.newHero(p, 8));
          st.flags.push('tut_tide');
          h.setGame(st);
          void h.battle.fight({ troop, bg, tide: +(tide || 0) });
          await go(+secs);
          if (fx) {
            const [name, side, t] = fx.split('/');
            void h.battle.effect(name, h.battle.b[side === 'hero' ? 'heroes' : 'enemies'].filter((u: any) => u.hp > 0).map((u: any) => ({ side: side || 'enemy', idx: u.idx })), side === 'hero' ? 'enemy' : 'hero');
            await go(+t);
          }
        } else await go(2);
        h.frame(0.01);
      },
      spec.split(':'),
    );
    await page.waitForTimeout(700);
    await page.evaluate(() => (window as any).__hd.frame(0.01));
    await page.screenshot({ path: `${out}/${name ?? map}.png` });
    console.log(name ?? map, `${Date.now() - t0} ms`);
    if (map === 'battle') {
      await page.reload();
      await page.waitForFunction(() => (window as any).__hd);
    }
    continue;
  }
  const info = await page.evaluate(
    async ([map, x, y, flags, party, z, b]) => {
      const zoom = +z;
      const big = b === '1';
      const h = (window as any).__hd;
      h.stop();
      h.stage.autoQuality = false;
      const st = h.newGame();
      st.party = party.split(',').map((p: string) => h.newHero(p, 5));
      Object.assign(st, { map, x: +x, y: +y, flags: ['met_elder', ...flags.split(',').filter(Boolean)] });
      h.setGame(st);
      const t = performance.now();
      if (h.title.on) h.title.close(), document.querySelectorAll('.title').forEach((e) => e.remove());
      await h.world.enter({ then: '-' });
      const built = performance.now() - t;
      h.world.cam.zoom = zoom;
      // a couple of steps, so the others stand behind the leader
      (window as any).__noEnc = true;
      if (st.party.length > 1) for (const d of ['down', 'left', 'left', 'up', 'right', 'down', 'right'].slice(0, st.party.length * 2 - 1)) if (h.world.tryStep(d)) for (let i = 0; i < 5; i++) h.world.update(0.05), await new Promise((r) => setTimeout(r, 0));
      if (big) h.world.mini.big = true, document.querySelector('.minimap')!.classList.add('big'), h.world.update(0.05), h.world.anim.tick(500);
      h.ui.closeAll();
      // no name plate, and no fade still running
      h.ui.title?.remove();
      h.ui.veil.style.transition = 'none';
      h.ui.veil.style.opacity = '0';
      for (let i = 0; i < 12; i++) h.world.update(0.05);
      h.world.dio.tick(1);
      h.frame(0.05);
      const r = h.stage.renderer.info.render;
      return { built: Math.round(built), calls: r.calls, tris: r.triangles };
    },
    [map, x, y, flags, party, process.env.ZOOM ?? '1', process.env.BIG ?? ''],
  );
  await page.waitForTimeout(500);
  await page.evaluate(() => (window as any).__hd.frame(0.016));
  await page.screenshot({ path: `${out}/${name ?? map}.png` });
  console.log(name ?? map, JSON.stringify(info), `${Date.now() - t0} ms`);
}
await browser.close();
await server.close();
