/** What a frame costs on some maps: draw calls, triangles and time (software rendering, so only for comparing). npx tsx tools/cost.ts */
import { open } from './lib';
const g = await open();
await g.page.evaluate(`__hd.stop(); window.__noEnc = true; __hd.title.close(); document.querySelectorAll('.title').forEach((e) => e.remove())`);
for (const s of process.argv.slice(2).length ? process.argv.slice(2) : ['brindle:14:11', 'cave1:18:11', 'lastlight:15:11', 'thornveil:17:9', 'world:14:16']) {
  const [map, x, y] = s.split(':');
  const r = await g.page.evaluate(`(async () => { const h = __hd; h.ui.closeAll(); const st = h.newGame(); Object.assign(st, { map: '${map}', x: ${x}, y: ${y} }); h.setGame(st); await h.world.enter({ then: '-' }); h.ui.closeAll();
    for (let i = 0; i < 6; i++) h.frame(0.016);
    const gl = h.stage.renderer.getContext(); let calls = 0, tris = 0; const t = performance.now();
    for (let i = 0; i < 8; i++) { h.frame(0.016); const q = h.stage.renderer.info.render; calls += q.calls; tris += q.triangles; }
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    return { calls: Math.round(calls / 8), tris: Math.round(tris / 8), ms: Math.round((performance.now() - t) / 8) }; })()`);
  console.log(s, JSON.stringify(r));
}
console.log('errors', g.errors);
await g.close();
