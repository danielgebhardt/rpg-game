/**
 * Turns the CC0 source packs (see CREDITS.md for where they come from) into the small .glb files in public/m.
 * Usage: SRC=/path/to/cloned/packs npx tsx tools/assets.ts [name filter]
 */
import { NodeIO, type Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, simplify, weld, textureCompress, resample, quantize, flatten, join } from '@gltf-transform/functions';
import draco from 'draco3dgltf';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { mkdirSync, existsSync, statSync } from 'node:fs';
import { LIST } from './assetlist.ts';

const SRC = process.env.SRC ?? '/home/user/a';
const OUT = new URL('../public/m/', import.meta.url).pathname;
const only = process.argv[2];
mkdirSync(OUT, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco.createDecoderModule() });
await MeshoptSimplifier.ready;

/** The animal rigs have loose foot bones beside the body bone; Babylon wants one root joint, so hang them all under a new one. */
function oneRoot(doc: Document) {
  for (const skin of doc.getRoot().listSkins()) {
    const joints = skin.listJoints();
    const set = new Set(joints);
    const roots = joints.filter((j) => !set.has(j.getParentNode()!));
    if (roots.length < 2) continue;
    const parent = roots[0].getParentNode()!;
    const top = doc.createNode('RootBone');
    parent.addChild(top);
    for (const r of roots) top.addChild(r);
    const ibm = skin.getInverseBindMatrices()!;
    const old = ibm.getArray()!;
    const next = new Float32Array(old.length + 16);
    next.set(old);
    next.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], old.length);
    ibm.setArray(next);
    skin.addJoint(top);
    skin.setSkeleton(top);
  }
}
let total = 0;
for (const a of LIST) {
  if (only && !new RegExp(only).test(a.name)) continue;
  const src = `${SRC}/${a.src}`;
  if (!existsSync(src)) {
    console.log('missing', src);
    continue;
  }
  const doc: Document = await io.read(src);
  for (const e of doc.getRoot().listExtensionsUsed()) if (e.extensionName === 'KHR_draco_mesh_compression') e.dispose();
  if (a.anims) for (const an of doc.getRoot().listAnimations()) if (!a.anims.includes(an.getName().split('|').pop()!)) an.dispose();
  // control bones of the animator's rig move nothing that is drawn
  const isAnimal = a.name.startsWith('an_');
  if (!isAnimal) for (const an of doc.getRoot().listAnimations()) for (const c of an.listChannels()) if (/IK|control-/.test(c.getTargetNode()?.getName() ?? '')) c.dispose();
  if (a.drop) for (const n of doc.getRoot().listNodes()) if (a.drop.test(n.getName())) n.dispose();
  if (a.noNormalMap) for (const m of doc.getRoot().listMaterials()) m.setNormalTexture(null);
  await doc.transform(dedup(), ...(a.anims ? [resample()] : [flatten(), join({ keepNamed: false })]), prune({ keepAttributes: false }));
  if (isAnimal) oneRoot(doc);
  if (a.simplify) await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: a.simplify, error: a.error ?? 0.01 }));
  await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [a.tex ?? 512, a.tex ?? 512], quality: 88 }), quantize({ quantizePosition: 14 }), prune());
  await io.write(OUT + a.name + '.glb', doc);
  const sz = statSync(OUT + a.name + '.glb').size;
  total += sz;
  let tris = 0;
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) tris += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION')!.getCount()) / 3;
  console.log(a.name.padEnd(28), `${(sz / 1024).toFixed(0)} KB`.padStart(9), `${Math.round(tris)} tris`);
}
console.log('total', (total / 1048576).toFixed(1), 'MB');
