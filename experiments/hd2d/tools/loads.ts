/** How long maps and battles take to build, in ms (processor time only): npx tsx tools/loads.ts [map ...] */
import { open } from './lib';
const g = await open();
await g.page.evaluate(`__hd.stop(); window.__noEnc = true; __hd.title.close(); document.querySelectorAll('.title').forEach((e) => e.remove())`);
for (const map of process.argv.slice(2).length ? process.argv.slice(2) : ['brindle', 'cave1', 'world', 'thornveil', 'lastlight', 'candlemere', 'cullet', 'siege1', 'dk1', 'inn']) {
  const r = await g.page.evaluate(`(async () => { const h = __hd; h.ui.closeAll(); const st = h.newGame(); st.map = '${map}'; st.x = 6; st.y = 6; h.setGame(st); const out = [];
    for (let i = 0; i < 2; i++) { const t = performance.now(); await h.world.enter({ then: '-' }); out.push(Math.round(performance.now() - t)); h.ui.closeAll(); } return out; })()`);
  console.log(map, 'first', (r as number[])[0], 'again', (r as number[])[1]);
}
await g.close();
