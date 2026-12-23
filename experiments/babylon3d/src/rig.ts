/**
 * The clips every person and skeleton shares, from one small file (written by tools/rig.mts), and put on a model's bones only
 * when it first plays one: a villager who only ever stands and walks never gets the other twenty-five.
 */
import { B, scene } from './engine';

interface Head { bones: string[]; /** per channel: bone, path (0 move, 1 turn, 2 size), number of keys, where its numbers start */ clips: { name: string; ch: [number, number, number, number][] }[] }
interface Clip { name: string; tracks: { bone: string; anim: B.Animation }[] }
export interface Rig { names: string[]; clip(name: string): Clip | undefined }

const PATHS = ['position', 'rotationQuaternion', 'scaling'];
const FPS = 60;
let rig: Promise<Rig> | undefined;

export function loadRig(base: string): Promise<Rig> {
  rig ??= fetch(`${base}rig.bin`).then(async (r) => {
    if (!r.ok) throw new Error(`rig.bin ${r.status}`);
    const buf = await r.arrayBuffer();
    const n = new DataView(buf).getUint32(0, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Head;
    const d = new Int16Array(buf, 4 + n);
    const made = new Map<string, Clip>();
    return {
      names: head.clips.map((c) => c.name),
      clip(name) {
        const have = made.get(name);
        if (have) return have;
        const c = head.clips.find((x) => x.name === name);
        if (!c) return undefined;
        const tracks = c.ch.map(([bone, path, keys, at]) => {
          const turn = path === 1, w = turn ? 4 : 3, k = turn ? 1 / 32767 : 1 / 4096;
          const anim = new B.Animation(`${name}:${head.bones[bone]}`, PATHS[path], FPS, turn ? B.Animation.ANIMATIONTYPE_QUATERNION : B.Animation.ANIMATIONTYPE_VECTOR3, B.Animation.ANIMATIONLOOPMODE_CYCLE);
          anim.setKeys(Array.from({ length: keys }, (_, i) => {
            const o = at + keys + i * w;
            const value = turn ? new B.Quaternion(d[o] * k, d[o + 1] * k, d[o + 2] * k, d[o + 3] * k).normalize() : new B.Vector3(d[o] * k, d[o + 1] * k, d[o + 2] * k);
            return { frame: (d[at + i] / 1000) * FPS, value };
          }));
          return { bone: head.bones[bone], anim };
        });
        const clip = { name, tracks };
        made.set(name, clip);
        return clip;
      },
    } satisfies Rig;
  });
  rig.catch(() => (rig = undefined));
  return rig;
}

/** A model's clips by name, each bound to its bones the first time it is asked for. */
export class RigClips extends Map<string, B.AnimationGroup> {
  constructor(private rig: Rig, private bones: Map<string, B.TransformNode>, private skip?: RegExp) {
    super();
  }
  override get(name: string) {
    const have = super.get(name);
    if (have) return have;
    const c = this.rig.clip(name);
    if (!c) return undefined;
    const g = new B.AnimationGroup(name, scene);
    for (const t of c.tracks) {
      const node = this.bones.get(t.bone);
      if (node && !this.skip?.test(t.bone)) g.addTargetedAnimation(t.anim, node);
    }
    this.set(name, g);
    return g;
  }
  override keys() {
    return this.rig.names[Symbol.iterator]() as MapIterator<string>;
  }
}
