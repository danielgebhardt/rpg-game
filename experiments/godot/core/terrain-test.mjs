// Builds the paper ground of every map in Node: sizes, no NaN, and every prop has a picture. Usage: node core/terrain-test.mjs [map ids]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
require('../game/core.js');
const DS = globalThis.DS, r = (m, a = {}) => JSON.parse(DS.req(m, JSON.stringify(a)));
const art = JSON.parse(fs.readFileSync(new URL('../game/art.json', import.meta.url)));
const pump = async () => { let m; for (let i = 0; i < 6; i++) { const s = DS.tick(300); for (const e of s ? JSON.parse(s) : []) { if (e.t === 'map') m = e.map; if (e.id) DS.reply(e.id, 'null'); } for (let k = 0; k < 6; k++) await null; } return m; };
const ids = process.argv.slice(2);
r('chapter', { n: 2 }); await pump();
let bad = 0, max = 0;
for (const id of ids.length ? ids : r('maps')) {
  r('chapter', { n: 2 }); await pump();
  r('debug.warp', { map: id }); const m = await pump();
  if (!m) { console.log('no map', id); bad++; continue; }
  const t = Date.now(), o = JSON.parse(DS.terrain(JSON.stringify(m))), ms = Date.now() - t;
  const pos = new Float32Array(DS.buf.pos), miss = [...new Set(o.props.filter((p) => p.id[0] !== '_' && !art['props/' + p.id]).map((p) => p.id))];
  if (pos.some((v) => !Number.isFinite(v)) || miss.length) { console.log('!', id, miss.join(' ')); bad++; }
  max = Math.max(max, o.n);
  if (ids.length) console.log(id, `${m.w}x${m.h}`, m.kind, m.theme, 'verts', o.n, 'props', o.props.length, o.water, `${ms} ms`);
}
console.log(bad ? `${bad} bad` : 'all fine', 'largest', max, 'verts');
process.exit(bad ? 1 : 0);
