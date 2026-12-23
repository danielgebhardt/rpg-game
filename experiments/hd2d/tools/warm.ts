/** Areas drawn ahead of time by the worker: do they arrive, how much time they save, and is the picture the same?
 *  npx tsx tools/warm.ts */
import { open } from './lib';
const TRIPS: [string, number, number, string, string][] = [['brindle', 15, 18, 'world', 'field'], ['world', 11, 3, 'cave1', 'field'], ['world', 40, 17, 'wyn', 'field'], ['mine1', 10, 14, 'mine2', 'mine']];
const run = async (warm: boolean) => {
  const g = await open();
  await g.page.evaluate(`__hd.stop(); window.__noEnc = true; __hd.title.close(); document.querySelectorAll('.title').forEach((e) => e.remove())`);
  const out: { ms: number; sum: number }[] = [];
  for (const [from, x, y, to] of TRIPS) {
    await g.page.evaluate(`(async () => { const h = __hd; h.ui.closeAll(); const st = h.newGame(); st.map = '${from}'; st.x = ${x}; st.y = ${y}; h.setGame(st); await h.world.enter({ then: '-' }); h.ui.closeAll(); })()`);
    if (warm) {
      let was = -1;
      for (let i = 0; i < 60; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        const n = (await g.page.evaluate(`Object.values(__hd.warmed).reduce((a, b) => a + b, 0)`)) as number;
        if (n === was) break;
        was = n;
      }
    }
    out.push(
      (await g.page.evaluate(`(async () => { const h = __hd; const st = h.newGame(); st.map = '${to}'; st.x = 6; st.y = 6; h.setGame(st); const t = performance.now(); await h.world.enter({ then: '-' }); const ms = Math.round(performance.now() - t); h.ui.closeAll();
        let sum = 0; h.world.dio.group.traverse((o) => { for (const k of ['map', 'normalMap']) { const d = o.material?.[k]?.image?.data; if (d) for (let i = 0; i < d.length; i += 7) sum = (sum * 31 + d[i]) >>> 0; } });
        return { ms, sum }; })()`)) as { ms: number; sum: number },
    );
  }
  const got = await g.page.evaluate(`__hd.warmed`);
  await g.close();
  return { out, got };
};
const cold = process.env.COLD ? await run(false) : null;
const a = await run(true);
console.log('arrived', JSON.stringify(a.got));
a.out.forEach((r, i) => console.log(TRIPS[i][3], r.ms, 'ms', cold ? `(cold ${cold.out[i].ms} ms, ${cold.out[i].sum === r.sum ? 'same picture' : 'PICTURE DIFFERS'})` : ''));
