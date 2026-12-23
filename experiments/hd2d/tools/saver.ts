/** The battery saver beside the full picture: the work in a frame, and a photo of each. Software rendering, so times only compare.
 *  npx tsx tools/saver.ts [out-dir] [map:x:y ...] */
import { mkdirSync } from 'node:fs';
import { open } from './lib';
const [out = '/tmp/s', ...spots] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const g = await open({ dpr: 2.625 });
await g.page.evaluate(`__hd.stop(); window.__noEnc = true; __hd.title.close(); document.querySelectorAll('.title').forEach((e) => e.remove())`);
for (const s of spots.length ? spots : ['brindle:14:11', 'cave1:18:11', 'lastlight:15:11']) {
  const [map, x, y] = s.split(':');
  await g.page.evaluate(`(async () => { const h = __hd; h.ui.closeAll(); const st = h.newGame(); Object.assign(st, { map: '${map}', x: ${x}, y: ${y} }); h.setGame(st); await h.world.enter({ then: '-' }); h.ui.closeAll(); })()`);
  for (const saver of [false, true]) {
    const r = await g.page.evaluate(`(async () => { const h = __hd; h.updateSettings({ saver: ${saver} });
      const r = h.stage.renderer, gl = r.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      h.stage.autoQuality = true; for (let i = 0; i < 6; i++) h.frame(0.016); sync();
      let calls = 0, tris = 0; const t = performance.now();
      for (let i = 0; i < 4; i++) { h.frame(0.016); calls += r.info.render.calls; tris += r.info.render.triangles; } sync();
      return { size: r.domElement.width + 'x' + r.domElement.height, calls: calls / 4, tris: tris / 4, ms: Math.round((performance.now() - t) / 4) }; })()`);
    console.log(map, saver ? 'saver' : 'full ', JSON.stringify(r));
    await g.shot(`${out}/${map}-${saver ? 'saver' : 'full'}.png`);
  }
}
console.log(g.errors.length ? `FAIL: ${g.errors}` : 'ok: no page errors');
await g.close();
