/**
 * The people and skeletons (ch_*.glb) all stand on the same bones and came each with their own copy of the same clips, which was most
 * of the first download. This moves the clips into one small file, public/m/rig.bin, and leaves the models with only their shapes.
 * Run after tools/assets.ts has written fresh ch_ files: npx tsx tools/rig.mts
 * rig.bin: header length (uint32), header (JSON, see src/rig.ts), then whole numbers of 16 bits: times in ms and values.
 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune } from '@gltf-transform/functions';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';

const M = new URL('../public/m/', import.meta.url).pathname;
const SRC = new URL('../src/', import.meta.url).pathname;
const code = (readdirSync(SRC, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(SRC + f, 'utf8')).join('\n');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const PATHS = ['translation', 'rotation', 'scale'];

const from = await io.read(M + 'ch_Knight.glb');
if (!from.getRoot().listAnimations().length) throw new Error('the models carry no clips any more: run tools/assets.ts ^ch_ first');
const bones: string[] = [], clips: { name: string; ch: number[][] }[] = [], data: number[] = [];
for (const a of from.getRoot().listAnimations()) {
  if (!new RegExp(`['"\`]${a.getName()}['"\`]`).test(code)) continue;
  const ch: number[][] = [];
  for (const c of a.listChannels()) {
    const s = c.getSampler()!, bone = c.getTargetNode()!.getName(), path = PATHS.indexOf(c.getTargetPath()!);
    if (!bones.includes(bone)) bones.push(bone);
    let t = [...s.getInput()!.getArray()!].map((x) => Math.round(x * 1000));
    const v = s.getOutput()!.getArray()!, n = path === 1 ? 4 : 3, scale = path === 1 ? 32767 : 4096;
    let val = [...v].map((x) => Math.round(x * scale));
    if (val.some((x) => Math.abs(x) > 32767)) throw new Error(`${a.getName()} ${bone}: too far for 16 bits`);
    if (val.every((x, i) => Math.abs(x - val[i % n]) <= 1)) (t = [t[0], t[t.length - 1]]), (val = [...val.slice(0, n), ...val.slice(0, n)]);
    ch.push([bones.indexOf(bone), path, t.length, data.length]);
    data.push(...t, ...val);
  }
  clips.push({ name: a.getName(), ch });
}
let head = JSON.stringify({ bones, clips });
while ((head.length + 4) % 4) head += ' ';
const out = Buffer.alloc(4 + head.length + data.length * 2);
out.writeUInt32LE(head.length, 0);
out.write(head, 4, 'latin1');
data.forEach((v, i) => out.writeInt16LE(v, 4 + head.length + i * 2));
writeFileSync(M + 'rig.bin', out);
console.log('rig.bin', clips.length, 'clips', (out.length / 1024) | 0, 'KB');
for (const f of readdirSync(M).filter((f) => /^ch_.*\.glb$/.test(f))) {
  const was = statSync(M + f).size, d = await io.read(M + f);
  for (const a of d.getRoot().listAnimations()) {
    for (const s of a.listSamplers()) s.dispose();
    a.dispose();
  }
  await d.transform(dedup(), prune({ keepLeaves: true, keepAttributes: false }));
  await io.write(M + f, d);
  console.log(f, (was / 1024) | 0, '->', (statSync(M + f).size / 1024) | 0, 'KB');
}
