/** How heavy each place is to draw, as draw calls and triangles per frame: `npx tsx tools/cost.ts [map ids]` after a build. */
import { open } from './lib';

const g = await open({});
const ids = process.argv.slice(2);
const all = (await g.page.evaluate('Object.keys(__rpg.maps)')) as string[];
const rows: [string, number, number][] = [];
for (const id of ids.length ? ids : all) {
  await g.page.evaluate(`D.begin('${id}', undefined, undefined, ['ch1_done','smudge'])`);
  const [calls, tris] = (await g.page.evaluate(`(() => { const i = __rpg.stage.renderer.info; i.autoReset = false; i.reset(); __rpg.frame(0.016); i.autoReset = true; return [i.render.calls, i.render.triangles]; })()`)) as [number, number];
  rows.push([id, calls, tris]);
}
rows.sort((a, b) => b[2] - a[2]);
for (const [id, calls, tris] of rows.slice(0, 16)) console.log(id.padEnd(16), String(calls).padStart(5), 'calls', String(Math.round(tris / 1000)).padStart(6), 'k triangles');
await g.close();
