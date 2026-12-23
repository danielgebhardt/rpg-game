/** Pictures of battles: npx tsx tools/battles.ts <out-dir> <troop:bg:seconds[:map][:tide][:effect/side/seconds][:night]@name> ... (env OUT, DPR, VW, VH, PARTY) */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright') as typeof import('playwright');

const [out, ...shots] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const server = await preview({ build: { outDir: process.env.OUT ?? 'dist' }, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: Number(process.env.VW ?? 412), height: Number(process.env.VH ?? 915) }, deviceScaleFactor: Number(process.env.DPR ?? 1) });
page.on('pageerror', (e) => console.log('ERROR', e.message));
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && !/Driver/.test(m.text()) && console.log(m.type(), m.text().slice(0, 1800)));
await page.addInitScript('globalThis.__name = (f) => f');
for (const s of shots) {
  const [spec, name] = s.split('@');
  await page.goto(server.resolvedUrls!.local[0]);
  await page.waitForFunction(() => (window as any).__hd);
  const info = await page.evaluate(
    async ([[troop, bg, secs, map, tide, fx, night], party]) => {
      const h = (window as any).__hd;
      h.stop();
      h.stage.autoQuality = false;
      document.querySelectorAll('.title').forEach((e) => e.remove());
      h.title.close();
      if (h.world.active) h.world.leaveStage();
      const st = h.newGame();
      st.party = (party as string).split(',').map((p) => h.newHero(p, 8));
      st.flags.push('tut_tide');
      if (night) st.flags.push('long_night');
      if (map) st.map = map;
      h.setGame(st);
      const go = async (n: number) => {
        for (let i = 0; i < n * 20; i++) h.battle.update(0.05), await new Promise((r) => setTimeout(r, 0));
      };
      const t0 = performance.now();
      void h.battle.fight({ troop, bg, tide: +(tide || 0) });
      const built = performance.now() - t0;
      await go(+secs);
      if (fx) {
        const [n, side, t] = fx.split('/');
        const us = h.battle.b[side === 'hero' ? 'heroes' : 'enemies'].filter((u: any) => u.hp > 0 && !u.reserve);
        void (h.battle.show ? h.battle.show(n, us.map((u: any) => ({ side: side || 'enemy', idx: u.idx })), side === 'hero' ? 'enemy' : 'hero') : 0);
        await go(+t);
      }
      h.frame(0.01);
      h.frame(0.01);
      const r = h.stage.renderer.info.render;
      return `build ${Math.round(built)} ms, ${r.calls} calls, ${r.triangles} tris`;
    },
    [spec.split(':'), process.env.PARTY ?? 'kael,lyra,tobin,vex'] as [string[], string],
  );
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${out}/${name}.png` });
  console.log(name, info);
}
await browser.close();
await server.close();
