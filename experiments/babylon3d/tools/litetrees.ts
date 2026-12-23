/**
 * Lighter copies of the leafy trees, for woods seen from above: of every tree's leaf cards some are kept and grown to fill the gaps,
 * and the wood is simplified. npx tsx tools/litetrees.ts  (reads and writes public/m: mg_X.glb -> lt_X.glb)
 */
import { NodeIO, type Primitive } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, quantize, simplifyPrimitive, weldPrimitive } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';

const DIR = new URL('../public/m/', import.meta.url).pathname;
const LIST: [string, number, number][] = [
  ['mg_CommonTree_3', 0.34, 0.25], ['mg_CommonTree_4', 0.32, 0.25], ['mg_CommonTree_5', 0.36, 0.25], ['mg_CommonTree_1', 0.26, 0.2],
  ['mg_Pine_2', 0.4, 0.25], ['mg_Pine_4', 0.42, 0.25], ['mg_Pine_5', 0.6, 0.3], ['mg_DeadTree_1', 1, 0.2], ['mg_DeadTree_2', 1, 0.2], ['mg_DeadTree_3', 1, 0.2], ['mg_DeadTree_4', 1, 0.2], ['mg_DeadTree_5', 1, 0.2],
];
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

/** Keeps a share of the separate cards and scales each about its middle. */
function thin(p: Primitive, keep: number) {
  const pos = p.getAttribute('POSITION')!;
  const idx = [...p.getIndices()!.getArray()!];
  const n = pos.getCount();
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < idx.length; i += 3) { parent[find(idx[i])] = find(idx[i + 1]); parent[find(idx[i + 1])] = find(idx[i + 2]); }
  const groups = new Map<number, number[]>();
  for (let i = 0; i < idx.length; i += 3) { const g = find(idx[i]); if (!groups.has(g)) groups.set(g, []); groups.get(g)!.push(idx[i], idx[i + 1], idx[i + 2]); }
  const out: number[] = [];
  const el = [0, 0, 0];
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos.getElement(i, el); arr.set(el, i * 3); }
  let c = 0;
  const grow = Math.min(1.75, 1 / Math.sqrt(keep));
  for (const g of groups.values()) {
    c += keep;
    if (c < 1) continue;
    c -= 1;
    out.push(...g);
    const vs = [...new Set(g)];
    const m = [0, 0, 0];
    for (const v of vs) for (let k = 0; k < 3; k++) m[k] += arr[v * 3 + k] / vs.length;
    for (const v of vs) for (let k = 0; k < 3; k++) arr[v * 3 + k] = m[k] + (arr[v * 3 + k] - m[k]) * grow;
  }
  p.setAttribute('POSITION', pos.clone().setNormalized(false).setArray(arr));
  p.setIndices(p.getIndices()!.clone().setArray(new Uint32Array(out)));
  return groups.size;
}

for (const [name, keep, wood] of LIST) {
  const doc = await io.read(`${DIR}${name}.glb`);
  const before = { t: 0 };
  let after = 0;
  let cards = 0;
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    before.t += p.getIndices()!.getCount() / 3;
    if (/lea|pine/i.test(p.getMaterial()?.getName() ?? '') && keep < 1) cards += thin(p, keep);
    else { weldPrimitive(p); simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: wood, error: 0.02 }); }
    after += p.getIndices()!.getCount() / 3;
  }
  await doc.transform(prune(), dedup(), quantize());
  await io.write(`${DIR}${name.replace('mg_', 'lt_')}.glb`, doc);
  console.log(name, before.t, '->', after, 'cards', cards, doc.getRoot().listMaterials().map((m) => m.getName()).join());
}
