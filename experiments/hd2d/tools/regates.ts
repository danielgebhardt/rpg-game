/** Opening a gate repaints only part of the ground. This checks the result is the same picture as painting all of it, and how long both take.
 *  npx tsx tools/regates.ts */
import { open } from './lib';
import { MAPS } from '../core/data/maps';
const list = Object.values(MAPS)
  .map((m) => ({ id: m.id, flags: [...new Set([...(m.gates ?? []).map((q) => q.flag), ...(m.objects ?? []).map((o) => o.emptyIf)].filter(Boolean))] }))
  .filter((m) => m.flags.length);
const g = await open();
await g.page.evaluate(`__hd.stop(); window.__noEnc = true; __hd.title.close(); document.querySelectorAll('.title').forEach((e) => e.remove())`);
const out = (await g.page.evaluate(`(async () => {
  const h = __hd; const rows = [];
  const go = async (map, flags) => { h.ui.closeAll(); const st = h.newGame(); st.map = map; st.x = 6; st.y = 6; st.flags = [...flags]; h.setGame(st); const t = performance.now(); await h.world.enter({ then: '-' }); h.ui.closeAll(); return performance.now() - t; };
  const ground = () => { let best = null; h.world.dio.group.traverse((o) => { const i = o.material?.map?.image; if (i?.data && !o.material.name && (!best || i.data.length > best[0].length)) best = [i.data, o.material.normalMap.image.data]; }); return best.map((d) => d.slice()); };
  for (const m of ${JSON.stringify(list)}) {
    const flags = m.flags;
    await go(m.id, []);
    const part = await go(m.id, flags); const a = ground();
    await go(m.id === 'inn' ? 'brindle' : 'inn', []);
    const full = await go(m.id, flags); const b = ground();
    let bad = 0; for (const k of [0, 1]) for (let i = 0; i < a[k].length; i++) if (a[k][i] !== b[k][i]) bad++;
    rows.push([m.id, bad, Math.round(part), Math.round(full)]);
  }
  return rows; })()`)) as [string, number, number, number][];
for (const [id, bad, part, full] of out) console.log(bad ? 'FAIL' : 'ok', id, bad ? bad + ' bytes differ' : '', `${part} ms, all of it ${full} ms`);
await g.close();
if (!out.length || out.some((r) => r[1])) process.exitCode = 1;
