/** People: the KayKit adventurers, repainted. Their texture is an 8 x 8 grid of colour ramps, so painting a cell repaints a garment. */
import { LOOKS, type Look } from '@game/art/chars';
import { B, hex, scene } from './engine';
import { clone, load, ownMaterials, type Clone } from './models';
import { Fig, type ActMap } from './actorfig';
import { join } from './actorcraft';
import { Kit, bone, dark, lift, light, luma, mix, pin } from './actorparts';

export type Body = 'Knight' | 'Mage' | 'Rogue' | 'Rogue_Hooded' | 'Barbarian';
type Slot = 'hair' | 'skin' | 'eyes' | 'cloth' | 'cloth2' | 'trim' | 'leather' | 'pants' | 'metal' | 'metal2' | 'cape' | 'hat';
/** cells [column, row pair] each slot covers */
const CELLS: Record<Body, Partial<Record<Slot, number[][]>>> = {
  Knight: { hair: [[1, 0]], skin: [[0, 0]], eyes: [[2, 0]], cloth: [[0, 1]], cape: [[0, 1]], cloth2: [[1, 1]], trim: [[2, 1]], leather: [[6, 0]], pants: [[4, 0], [7, 1]], metal: [[3, 0]], metal2: [[7, 0]] },
  Mage: { hair: [[1, 0]], skin: [[0, 0], [7, 2]], eyes: [[2, 0]], cloth: [[0, 1]], cloth2: [[5, 0]], trim: [[1, 1]], hat: [[1, 1]], cape: [[2, 1]], pants: [[3, 2], [7, 1]], metal: [[3, 0], [4, 0]] },
  Rogue: { hair: [[1, 0]], skin: [[0, 0]], eyes: [[2, 0]], cloth: [[0, 1]], cape: [[1, 1]], cloth2: [[1, 1]], leather: [[5, 0], [5, 2], [6, 0]], pants: [[3, 2], [7, 1]], metal: [[3, 0], [4, 0]] },
  Rogue_Hooded: { hair: [[1, 0]], skin: [[0, 0]], eyes: [[2, 0]], cloth: [[0, 1]], cape: [[1, 1]], hat: [[1, 1]], cloth2: [[1, 1]], leather: [[5, 0], [5, 2], [6, 0]], pants: [[3, 2], [7, 1]], metal: [[3, 0], [4, 0]] },
  Barbarian: { hair: [[1, 0]], skin: [[0, 0]], eyes: [[2, 0]], cloth: [[1, 1], [0, 1]], leather: [[6, 0]], cloth2: [[7, 2]], trim: [[2, 1]], cape: [[7, 0]], hat: [[7, 0]], pants: [[3, 2], [7, 1]], metal: [[3, 0], [4, 0]] },
};

export type Paint = Partial<Record<Slot, number>>;
interface Atlas {
  w: number;
  h: number;
  px: Uint8Array;
}
const atlases = new Map<string, Promise<Atlas>>();
const painted = new Map<string, B.RawTexture>();

export function atlasOf(model: string): Promise<Atlas> {
  let a = atlases.get(model);
  if (!a) {
    a = load(model).then(async (k) => {
      const m = k.meshes.find((q) => (q.material as B.StandardMaterial | null)?.diffuseTexture)!.material as B.StandardMaterial;
      const t = m.diffuseTexture as B.Texture;
      await new Promise<void>((r) => (t.isReady() ? r() : t.onLoadObservable.addOnce(() => r())));
      const s = t.getSize();
      const d = (await t.readPixels())!;
      return { w: s.width, h: s.height, px: new Uint8Array(d.buffer, d.byteOffset, d.byteLength).slice() };
    });
    atlases.set(model, a);
  }
  return a;
}

/** A copy of the model's atlas with some cells ([col, row pair]) turned into ramps of another colour. */
export async function paintAtlas(model: string, cells: [number[], number][]): Promise<B.Texture> {
  const key = model + JSON.stringify(cells);
  const hit = painted.get(key);
  if (hit) return hit;
  const a = await atlasOf(model);
  const px = a.px.slice();
  const cw = a.w / 8;
  const chh = a.h / 8;
  for (const [[cx, cy], color] of cells) {
    const x0 = cx * cw;
    const y0 = cy * 2 * chh;
    const l = (i: number) => 0.3 * a.px[i] + 0.59 * a.px[i + 1] + 0.11 * a.px[i + 2];
    let sum = 0;
    let n = 0;
    for (let y = 0; y < chh * 2; y += 3) for (let x = 2; x < cw - 2; x += 7) { sum += l(((y0 + y) * a.w + x0 + x) * 4); n++; }
    const mean = Math.max(12, sum / n);
    // pure white blooms: hold it back a little
    const cap = Math.min(1, 214 / Math.max(1, luma(color)));
    const c = [(color >> 16) & 255, (color >> 8) & 255, color & 255].map((v) => v * cap);
    for (let y = y0; y < y0 + chh * 2; y++)
      for (let x = x0; x < x0 + cw; x++) {
        const i = (y * a.w + x) * 4;
        // keep the ramp, but softly: dark cells vary wildly for their size
        const k = 1 + (Math.min(1.7, l(i) / mean) - 1) * 0.8;
        for (let q = 0; q < 3; q++) px[i + q] = Math.min(255, c[q] * k);
      }
  }
  const t = new B.RawTexture(px, a.w, a.h, B.Constants.TEXTUREFORMAT_RGBA, scene, true, false, B.Texture.TRILINEAR_SAMPLINGMODE);
  t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE;
  t.anisotropicFilteringLevel = 4;
  painted.set(key, t);
  return t;
}

const swing: ActMap = {
  idle: { clip: 'Idle' },
  walk: { clip: 'Walking_A', speed: 1.15 },
  run: { clip: 'Running_A' },
  attack: { clip: '1H_Melee_Attack_Slice_Diagonal', speed: 1.25, hit: 0.45 },
  attack2: { clip: '1H_Melee_Attack_Chop', speed: 1.15, hit: 0.48 },
  cast: { clip: 'Spellcast_Shoot', speed: 1.1, hit: 0.5 },
  castLong: { clip: 'Spellcast_Long', speed: 1.15, hit: 0.6 },
  item: { clip: 'Use_Item', speed: 1.2, hit: 0.5 },
  defend: { clip: 'Blocking' },
  hurt: { clip: 'Hit_A', hit: 0.2 },
  die: { clip: 'Death_A' },
  dead: { clip: 'Death_A_Pose' },
  cheer: { clip: 'Cheer', speed: 1.1 },
  talk: { clip: 'Interact', speed: 0.8 },
  interact: { clip: 'PickUp' },
  sleep: { clip: 'Lie_Idle' },
  ready: { clip: 'Unarmed_Idle' },
  dodge: { clip: 'Dodge_Backward', speed: 1.1 },
};
export const STYLE: Record<string, ActMap> = {
  sword: swing,
  mace: { ...swing, attack: { clip: '1H_Melee_Attack_Chop', speed: 1.15, hit: 0.48 }, attack2: { clip: '1H_Melee_Attack_Slice_Horizontal', speed: 1.2, hit: 0.45 }, cast: { clip: 'Spellcast_Raise', speed: 1.3, hit: 0.5 } },
  staff: { ...swing, attack: { clip: '1H_Melee_Attack_Slice_Horizontal', speed: 1.2, hit: 0.45 }, attack2: { clip: '1H_Melee_Attack_Stab', speed: 1.1, hit: 0.5 } },
  dagger: { ...swing, attack: { clip: 'Dualwield_Melee_Attack_Slice', speed: 1.35, hit: 0.45 }, attack2: { clip: '1H_Melee_Attack_Stab', speed: 1.25, hit: 0.45 }, cast: { clip: 'Throw', speed: 1.2, hit: 0.5 } },
  two: { ...swing, attack: { clip: '2H_Melee_Attack_Chop', speed: 1.15, hit: 0.5 }, attack2: { clip: '2H_Melee_Attack_Spin', speed: 1.1, hit: 0.5 }, ready: { clip: '2H_Melee_Idle' } },
};

export interface Person {
  body: Body;
  /** parts beyond the body and head to show, e.g. '1H_Sword' */
  show?: string[];
  paint: Paint;
  /** the cape's own colours, when it shares a cell with the clothes */
  cape?: number;
  hatColor?: number;
  /** other colours for the torso only */
  torso?: Paint;
  /** height in tiles to the top of the head */
  tall?: number;
  wide?: number;
  headBig?: number;
  style?: keyof typeof STYLE;
  extras?: (k: Kit, on: (node: B.TransformNode, bone?: string) => void, c: Clone) => void | Promise<void>;
  /** see-through and pale */
  spirit?: number;
  rim?: number;
  rimPower?: number;
  shine?: number;
  hover?: number;
}

/** raw height of a KayKit head's top */
export const RAW = 2.2;

export async function person(p: Person): Promise<Fig> {
  const c = await clone('ch_' + p.body);
  const own = ownMaterials(c);
  const mat = [...own.values()].find((m) => m.diffuseTexture)!;
  const show = new Set(p.show ?? []);
  const cellsOf = (paint: Paint) => {
    const o: [number[], number][] = [];
    for (const [slot, color] of Object.entries(paint)) for (const cell of CELLS[p.body][slot as Slot] ?? []) o.push([cell, color as number]);
    return o;
  };
  const model = 'ch_' + p.body;
  mat.diffuseTexture = await paintAtlas(model, cellsOf(p.paint));
  mat.specularColor = new B.Color3(0.1, 0.1, 0.1).scale(p.shine ?? 1);
  if (p.shine && p.shine > 2) mat.specularPower = 60;
  const mats = new Set(own.values());
  const kit = new Kit();
  const alt = async (paint: Paint) => {
    const m = mat.clone(mat.name) as B.StandardMaterial;
    m.diffuseTexture = await paintAtlas(model, cellsOf(paint));
    kit.mats.add(m);
    return m;
  };
  const capeMat = p.cape != null ? await alt({ ...p.paint, cape: p.cape }) : undefined;
  const hatMat = p.hatColor != null ? await alt({ ...p.paint, hat: p.hatColor }) : undefined;
  const torsoMat = p.torso ? await alt({ ...p.paint, ...p.torso }) : undefined;
  const drop: B.Mesh[] = [];
  for (const m of c.meshes) {
    const name = m.name.replace(/_primitive\d+$/, '');
    const bodyPart = /_(ArmLeft|ArmRight|LegLeft|LegRight|Body|Head|Head_Hooded)$/.test(name);
    if (!bodyPart && !show.has(name.replace(/^(Knight|Mage|Rogue|Barbarian)_/, '')) && !show.has(name)) {
      drop.push(m);
      continue;
    }
    if (capeMat && /Cape/.test(name)) m.material = capeMat;
    if (torsoMat && /_Body$/.test(name)) m.material = torsoMat;
    if (hatMat && /Hat|Head_Hooded/.test(name)) m.material = hatMat;
  }
  c.meshes = c.meshes.filter((m) => !drop.includes(m));
  for (const m of drop) m.dispose(false, false);
  if (p.extras) {
    const skel = c.root.getDescendants(false);
    const jobs: { node: B.TransformNode; bone: string }[] = [];
    await p.extras(kit, (node, b = 'head') => void jobs.push({ node, bone: b }), c);
    for (const j of jobs) pin(c, j.bone, j.node);
    join(kit, new Set(skel), c.root);
  }
  for (const m of kit.mats) mats.add(m);
  const tall = p.tall ?? 1.15;
  const s = tall / RAW;
  c.root.scaling.set(s * (p.wide ?? 1), s, s * (p.wide ?? 1));
  if (p.spirit) for (const m of mats) { m.alpha = 1 - p.spirit; m.needDepthPrePass = true; m.emissiveColor = m.emissiveColor.add(hex(0x406890).scale(0.6)); }
  return new Fig({ clone: c, meshes: [...c.meshes, ...kit.meshes], mats, body: c.root, acts: STYLE[p.style ?? 'sword'], height: tall, radius: 0.32 * (tall / 1.15) * (p.wide ?? 1), rim: p.rim, rimPower: p.rimPower, hover: p.hover });
}

// ------------------------------------------------------------------ things people wear, in the model's raw units (head: y 1.1 to 2.2)

type On = (node: B.TransformNode, bone?: string) => void;
/** the head is a round box about 1 wide; these fit it (checked by eye in actors.html) */
export const wear = {
  bandana(k: Kit, on: On, color: number) {
    const g = new B.TransformNode('bandana', scene);
    const m = k.mat(color);
    const r = k.ring(m, g, 0, 1.72, 0, 1.02, 0.12);
    r.scaling.set(1.0, 1.35, 0.98);
    r.rotation.x = -0.1;
    k.ball(m, g, 0.1, 1.68, -0.54, 0.1);
    for (const [x, y, z, rz] of [[0.16, 1.62, -0.6, 0.5], [0.02, 1.6, -0.6, -0.25]]) {
      const t = k.sheet(m, g, [[-0.06, 0], [0.06, 0], [0.12, -0.42], [0, -0.34], [-0.1, -0.44]]);
      t.position.set(x, y, z);
      t.rotation.set(0.35, 0, rz);
    }
    on(g);
  },
  beard(k: Kit, on: On, color: number, long = 1) {
    const g = new B.TransformNode('beard', scene);
    const m = k.mat(color);
    k.ball(m, g, 0, 1.24, 0.42, 0.3, 0.2 * long, 0.13);
    k.ball(m, g, 0, 1.24 - 0.16 * long, 0.42, 0.17, 0.2 * long, 0.1);
    for (const s of [-1, 1]) {
      const t = k.ball(m, g, s * 0.11, 1.37, 0.49, 0.13, 0.05, 0.05);
      t.rotation.z = s * -0.35;
    }
    on(g);
  },
  bun(k: Kit, on: On, color: number) {
    const g = new B.TransformNode('bun', scene);
    const m = k.mat(color);
    k.ball(m, g, 0, 2.02, -0.42, 0.24, 0.22, 0.22);
    on(g);
  },
  /** hair falling to the shoulders behind */
  long(k: Kit, on: On, color: number, len = 1) {
    const g = new B.TransformNode('long', scene);
    const m = k.mat(color);
    k.ball(m, g, 0, 1.55, -0.26, 0.5, 0.52, 0.34);
    k.ball(m, g, 0, 1.28 - 0.12 * len, -0.38, 0.4, 0.42 * len, 0.18);
    for (const s of [-1, 1]) k.ball(m, g, s * 0.43, 1.42, 0.08, 0.12, 0.4 * Math.min(1.15, len), 0.2);
    on(g);
  },
  tails(k: Kit, on: On, color: number, ribbon: number) {
    const g = new B.TransformNode('tails', scene);
    const m = k.mat(color);
    const r = k.mat(ribbon);
    for (const s of [-1, 1]) {
      k.ball(r, g, s * 0.52, 1.72, -0.12, 0.1);
      const t = k.ball(m, g, s * 0.66, 1.5, -0.14, 0.15, 0.28, 0.15);
      t.rotation.z = s * 0.35;
    }
    on(g);
  },
  apron(k: Kit, on: On, color: number) {
    const g = new B.TransformNode('apron', scene);
    const m = k.mat(color);
    const a = k.sheet(m, g, [[-0.2, 0.42], [0.2, 0.42], [0.26, 0.1], [0.3, -0.34], [0, -0.38], [-0.3, -0.34], [-0.26, 0.1]]);
    a.position.set(0, 0.72, 0.4);
    on(g, 'chest');
  },
  async crown(k: Kit, on: On, color = 0xf0c040, size = 0.72, y = 2.0, gem?: number) {
    const g = new B.TransformNode('crown', scene);
    await k.bit('rp_Crown', g, 0, y, 0, size, gem == null ? color : undefined, { shine: 0.5, glow: dark(color, 0.7) });
    on(g);
  },
  halo(k: Kit, on: On, color: number, y = 2.45, d = 0.8) {
    const g = new B.TransformNode('halo', scene);
    k.ring(k.mat(color, { flat: true }), g, 0, y, -0.05, d, 0.05).rotation.x = -0.15;
    on(g);
  },
  glowEyes(k: Kit, on: On, color: number) {
    const g = new B.TransformNode('eyes', scene);
    const m = k.mat(color, { flat: true });
    for (const s of [-1, 1]) k.ball(m, g, s * 0.2, 1.65, 0.49, 0.055, 0.08, 0.035).rotation.z = s * 0.3;
    on(g);
  },
  horns(k: Kit, on: On, color: number, len = 1) {
    const g = new B.TransformNode('horns', scene);
    const m = k.mat(color, { shine: 0.3 });
    for (const s of [-1, 1]) k.tube(m, g, [[s * 0.35, 1.95, 0], [s * 0.62, 2.1, 0.02], [s * 0.72, 2.1 + 0.35 * len, 0.08]], [0.13, 0.1, 0.02]);
    on(g);
  },
  tricorn(k: Kit, on: On, color: number, trim: number) {
    const g = new B.TransformNode('hat', scene);
    const m = k.mat(color, { two: true });
    k.ball(m, g, 0, 1.98, 0, 0.47, 0.32, 0.45, 14);
    // a brim turned up on three sides
    const pos: number[] = [];
    const idx: number[] = [];
    const N = 36;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const p = 0.5 + 0.5 * Math.cos(a * 3);
      const r = 0.6 + 0.32 * p;
      const y = 2.22 - 0.24 * p;
      pos.push(Math.sin(a) * 0.45, 1.88, Math.cos(a) * 0.43, Math.sin(a) * r, y, Math.cos(a) * r);
      if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const v = new B.VertexData();
    v.positions = pos;
    v.indices = idx;
    v.normals = [];
    B.VertexData.ComputeNormals(pos, idx, v.normals);
    const b = new B.Mesh('brim', scene);
    v.applyToMesh(b);
    k.own(b, m, g);
    const path = Array.from({ length: N + 1 }, (_, i) => new B.Vector3(pos[i * 6 + 3], pos[i * 6 + 4], pos[i * 6 + 5]));
    k.own(B.MeshBuilder.CreateTube('trim', { path, radius: 0.028, tessellation: 6 }, scene), k.mat(trim, { shine: 0.5 }), g);
    on(g);
  },
  cap(k: Kit, on: On, color: number, cross?: number) {
    const g = new B.TransformNode('cap', scene);
    const m = k.mat(color);
    k.ball(m, g, 0, 2.06, -0.1, 0.42, 0.17, 0.4, 14);
    for (let i = 0; i < 14; i++) { const a = (i / 13 - 0.5) * 3.6; k.ball(m, g, Math.sin(a) * 0.47, 2.0, Math.cos(a) * 0.44 - 0.04, 0.09, 0.08, 0.07, 7); }
    if (cross != null) { const r = k.mat(cross); k.box(r, g, 0, 2.08, 0.44, 0.14, 0.045, 0.05); k.box(r, g, 0, 2.08, 0.44, 0.045, 0.14, 0.05); }
    on(g);
  },
  shawl(k: Kit, on: On, color: number) {
    const g = new B.TransformNode('shawl', scene);
    k.lathe(k.mat(color), g, [[0.3, 1.14], [0.42, 1.08], [0.56, 0.86], [0.62, 0.72], [0.56, 0.72]]).scaling.z = 0.8;
    on(g, 'chest');
  },
  /** a tall, sharp collar standing behind the head */
  collar(k: Kit, on: On, color: number) {
    const g = new B.TransformNode('collar', scene);
    const m = k.mat(color);
    m.backFaceCulling = false;
    m.twoSidedLighting = true;
    const arc = (r: number, y: (q: number) => number) => Array.from({ length: 17 }, (_, i) => { const q = i / 8 - 1; const t = Math.PI + q * 1.75; return new B.Vector3(Math.sin(t) * r, y(Math.abs(q)), Math.cos(t) * r * 0.9); });
    k.own(B.MeshBuilder.CreateRibbon('collar', { pathArray: [arc(0.42, () => 1.0), arc(0.6, (q) => 1.25 + q * 0.12), arc(0.74, (q) => 1.5 + (q > 0.45 && q < 0.9 ? 0.32 : 0.06) - (q > 0.95 ? 0.25 : 0))] }, scene), m, g);
    on(g, 'chest');
  },
  topHat(k: Kit, on: On, color: number, band: number) {
    const g = new B.TransformNode('hat', scene);
    const m = k.mat(color);
    k.lathe(m, g, [[0, 2.62], [0.4, 2.62], [0.42, 2.58], [0.4, 2.02], [0.72, 1.96], [0.72, 1.92], [0.46, 1.9]]);
    k.ring(k.mat(band), g, 0, 2.1, 0, 0.8, 0.07);
    on(g);
  },
  /** the shell of a wide hat (Lyra's witch hat is the pack's own) */
  brim(k: Kit, on: On, color: number, band: number) {
    const g = new B.TransformNode('hat', scene);
    const m = k.mat(color);
    k.lathe(m, g, [[0, 2.5], [0.36, 2.48], [0.43, 2.0], [0.5, 1.93], [0.82, 1.9], [0.84, 1.86], [0.46, 1.86]]);
    k.ring(k.mat(band), g, 0, 2.02, 0, 0.88, 0.07);
    on(g);
  },
};

/** Clothes colours from a pixel-art look. */
function dress(l: Look): Paint {
  const cloth = lift(l.clothes, 50);
  const accent = l.accent ?? light(cloth, 0.35);
  return { hair: lift(l.hair, 40), skin: l.skin ?? 0xf3c99c, cloth, cloth2: accent, trim: accent, pants: lift(l.pants, 40), leather: l.boots ?? mix(l.pants, 0x6a4a30, 0.6), cape: dark(cloth, 0.2), hat: l.hatColor ?? cloth, metal: 0xb8bcc8, metal2: 0x9aa0b0 };
}

const P = (l: Look, body: Body, o: Partial<Person> = {}, paint: Paint = {}): Person => ({ body, ...o, paint: { ...dress(l), ...paint } });

/** things held, on the hand bones; the hand slot's own axes: y along the grip */
const hold = {
  /** a gilded mace */
  mace(k: Kit, c: Clone, wood = 0x6a4a30, gold = 0xf0c850) {
    const h = bone(c, 'handslot.r');
    if (!h) return;
    const g = new B.TransformNode('mace', scene);
    g.parent = h;
    const w = k.mat(wood);
    const m = k.mat(gold, { shine: 0.6 });
    k.tube(w, g, [[0, -0.25, 0], [0, 0.9, 0]], [0.045, 0.05]);
    k.ball(m, g, 0, 1.0, 0, 0.17);
    for (let i = 0; i < 6; i++) {
      const f = k.ball(m, g, Math.sin((i * Math.PI) / 3) * 0.15, 1.0, Math.cos((i * Math.PI) / 3) * 0.15, 0.05, 0.19, 0.12, 8);
      f.rotation.y = (i * Math.PI) / 3;
    }
    k.ring(m, g, 0, 0.74, 0, 0.13, 0.05, 14);
    k.ball(m, g, 0, -0.27, 0, 0.07);
    k.ball(k.mat(0xfff0b0, { flat: true, glow: 0xffe890 }), g, 0, 1.22, 0, 0.07);
  },
  async lantern(k: Kit, c: Clone, glow = 0xffc060, hand = 'handslot.l') {
    const h = bone(c, hand);
    if (!h) return;
    const g = new B.TransformNode('lantern', scene);
    g.parent = h;
    const m = k.mat(0x4a4038, { shine: 0.4 });
    k.ring(m, g, 0, -0.05, 0, 0.18, 0.03, 14).rotation.x = Math.PI / 2;
    k.cone(m, g, 0, -0.32, 0, 0.16, 0.36, 0.08, 8);
    k.own(B.MeshBuilder.CreateCylinder('glass', { height: 0.28, diameter: 0.28, tessellation: 8 }, scene), k.mat(glow, { flat: true }), g).position.y = -0.46;
    k.cone(m, g, 0, -0.68, 0, 0.08, 0.36, 0.34, 8);
  },
  staff(k: Kit, c: Clone, wood: number, orb: number) {
    const h = bone(c, 'handslot.r');
    if (!h) return;
    const g = new B.TransformNode('staff', scene);
    g.parent = h;
    k.tube(k.mat(wood), g, [[0, -0.9, 0], [0.02, 0.3, 0], [0, 1.25, 0]], [0.04, 0.05, 0.045]);
    k.tube(k.mat(wood), g, [[0, 1.2, 0], [0.18, 1.36, 0], [0.14, 1.62, 0], [-0.06, 1.68, 0]], [0.045, 0.04, 0.035, 0.015]);
    k.ball(k.mat(orb, { flat: true }), g, 0.02, 1.46, 0, 0.1);
  },
  sabre(k: Kit, c: Clone) {
    const h = bone(c, 'handslot.r');
    if (!h) return;
    const g = new B.TransformNode('sabre', scene);
    g.parent = h;
    const gold = k.mat(0xe8c050, { shine: 0.7 });
    const o: number[][] = [];
    for (let i = 0; i <= 6; i++) o.push([-0.05 + 0.2 * (i / 6) ** 2, 0.16 + i * 0.17]);
    for (let i = 5; i >= 0; i--) o.push([0.06 + 0.17 * (i / 6) ** 2, 0.16 + i * 0.165]);
    k.sheet(k.mat(0xdfe6f2, { shine: 1 }), g, o).rotation.y = Math.PI / 2;
    k.tube(k.mat(0x4a3028), g, [[0, -0.14, 0], [0, 0.14, 0]], [0.04], 8);
    k.ball(gold, g, 0, 0.15, 0, 0.09, 0.03, 0.15);
    k.ball(gold, g, 0, -0.16, 0, 0.055);
  },
  broom(k: Kit, c: Clone, hand: string) {
    const h = bone(c, hand);
    if (!h) return;
    const g = new B.TransformNode('broom', scene);
    g.parent = h;
    k.tube(k.mat(0x7a5a3a), g, [[0, -0.5, 0], [0, 0.9, 0]], [0.035], 7);
    k.lathe(k.mat(0xb8904a), g, [[0.04, 0.85], [0.12, 1.0], [0.22, 1.4], [0.001, 1.42]], 9);
  },
  duster(k: Kit, c: Clone) {
    const h = bone(c, 'handslot.r');
    if (!h) return;
    const g = new B.TransformNode('duster', scene);
    g.parent = h;
    k.tube(k.mat(0x7a5a3a), g, [[0, -0.15, 0], [0, 0.4, 0]], [0.03], 7);
    const m = k.mat(0xc8b8e0);
    for (let i = 0; i < 9; i++) k.ball(m, g, Math.sin(i * 2.4) * 0.09, 0.5 + (i % 3) * 0.13, Math.cos(i * 2.4) * 0.09, 0.12, 0.13, 0.12, 8);
  },
  candles(k: Kit, c: Clone, glow: number) {
    const h = bone(c, 'handslot.r');
    if (!h) return;
    const g = new B.TransformNode('candles', scene);
    g.parent = h;
    const m = k.mat(0xb8a060, { shine: 0.8 });
    k.tube(m, g, [[0, -0.2, 0], [0, 0.55, 0]], [0.035], 8);
    k.tube(m, g, [[-0.32, 0.6, 0], [-0.2, 0.42, 0], [0, 0.4, 0], [0.2, 0.42, 0], [0.32, 0.6, 0]], [0.025], 7);
    for (const [x, y] of [[-0.32, 0.6], [0, 0.55], [0.32, 0.6]]) {
      k.cone(k.mat(0xf0ecdc), g, x, y, 0, 0.2, 0.09, 0.08, 8);
      k.ball(k.mat(glow, { flat: true }), g, x, y + 0.28, 0, 0.05, 0.1, 0.05);
    }
  },
  fan(k: Kit, c: Clone) {
    const h = bone(c, 'handslot.r');
    if (!h) return;
    const g = new B.TransformNode('fan', scene);
    g.parent = h;
    for (let i = -3; i <= 3; i++) {
      const b = k.sheet(k.mat([0xd05060, 0xe0a040, 0x50a0d0, 0xe8e8f0][Math.abs(i)], { shine: 0.8 }), g, [[-0.02, 0.05], [-0.06, 0.5], [0, 0.72], [0.06, 0.5], [0.02, 0.05]]);
      b.rotation.z = i * 0.24;
    }
  },
  bell(k: Kit, c: Clone) {
    const h = bone(c, 'handslot.l');
    if (!h) return;
    const g = new B.TransformNode('bell', scene);
    g.parent = h;
    k.tube(k.mat(0x6a4a30), g, [[0, -0.1, 0], [0, 0.2, 0]], [0.04], 8);
    k.lathe(k.mat(0xe0b040, { shine: 0.9 }), g, [[0.001, 0.22], [0.1, 0.24], [0.16, 0.4], [0.2, 0.55], [0.3, 0.66], [0.26, 0.66]], 18);
  },
  hammer(k: Kit, c: Clone) {
    const h = bone(c, 'handslot.r');
    if (!h) return;
    const g = new B.TransformNode('hammer', scene);
    g.parent = h;
    k.tube(k.mat(0x7a5a3a), g, [[0, -0.2, 0], [0, 0.6, 0]], [0.045, 0.045]);
    k.box(k.mat(0x8a8e9a, { shine: 0.4 }), g, 0, 0.66, 0, 0.42, 0.22, 0.22);
  },
};
export { hold };

export const HERO: Record<string, () => Person> = {
  kael: () => P(LOOKS.kael, 'Knight', { show: ['1H_Sword', 'Badge_Shield', 'Cape'], cape: 0xc83c34, style: 'sword', torso: { metal: 0x3a6fd8, metal2: 0x2c58b8, pants: 0x24407c } }, { cloth: 0x3a6fd8, cloth2: 0xf0c850, trim: 0xe8e0c8, metal: 0xc6ccd8, metal2: 0x8f9bb4, pants: 0x3c4660, leather: 0x6a4a30 }),
  lyra: () => P(LOOKS.lyra, 'Mage', { show: ['2H_Staff', 'Hat', 'Cape'], cape: 0x5a2fa8, hatColor: 0x5a2fa8, style: 'staff', extras: (k, on) => wear.long(k, on, 0xf0c850, 1.1) }, { cloth: 0x8c4fd6, cloth2: 0xf0d8a0, trim: 0xf4ecff, pants: 0x3a2a5a, metal: 0xf0c850 }),
  tobin: () => P(LOOKS.tobin, 'Rogue_Hooded', { show: ['Cape'], cape: 0x3f9a5a, hatColor: 0x3f9a5a, style: 'mace', extras: (k, _on, c) => hold.mace(k, c) }, { cloth: 0xe6e2d4, cloth2: 0x3f9a5a, pants: 0x4a7a4a, leather: 0xb08a40, metal: 0xf0d050 }),
  vex: () => P(LOOKS.vex, 'Rogue', { show: ['Knife', 'Knife_Offhand', 'Cape'], cape: 0x24505a, style: 'dagger', extras: (k, on) => wear.bandana(k, on, 0xc83a3a) }, { cloth: 0x2f7c7c, cloth2: 0xc83a3a, pants: 0x2a3038, leather: 0x4a3a34 }),
};

const L = LOOKS;
/** A woman's or robed body: the mage without her hat. */
const robe = (key: string, o: Partial<Person> = {}, paint: Paint = {}) => P(L[key], 'Mage', o, paint);
export const FOLK: Record<string, () => Person> = {
  elder: () => robe('elder', { show: ['Cape'], cape: 0x5a4632, extras: (k, on, c) => { wear.beard(k, on, 0xe8e8f0, 1.5); hold.staff(k, c, 0x6a4a2a, 0x9fe0ff); } }),
  man: () => P(L.man, 'Rogue'),
  woman: () => robe('woman', { extras: (k, on) => { wear.long(k, on, L.woman.hair, 0.9); wear.apron(k, on, 0xf4f0e8); } }),
  girl: () => robe('girl', { tall: 0.84, extras: (k, on) => wear.tails(k, on, L.girl.hair, 0xe85a7a) }),
  boy: () => P(L.boy, 'Rogue', { tall: 0.84 }),
  oldman: () => P(L.oldman, 'Barbarian', { tall: 1.05, extras: (k, on) => wear.beard(k, on, 0xd8d8e0, 1) }),
  oldwoman: () => robe('oldwoman', { tall: 1.0, show: ['Cape'], cape: 0x8a7aa8, extras: (k, on) => wear.bun(k, on, 0xc0c0cc) }),
  merchant: () => P(L.merchant, 'Barbarian', { wide: 1.12, extras: (k, on) => { wear.bandana(k, on, 0x2a6a4a); wear.apron(k, on, 0xf0e0b0); } }),
  guard: () => P(L.guard, 'Knight', { show: ['1H_Sword', 'Rectangle_Shield', 'Helmet'], torso: { metal: 0xb83a3a, metal2: 0x8a2a30 } }, { cloth: 0xb83a3a, cloth2: 0xe0c060, trim: 0xe0c060, metal: 0xa8adb8 }),
  sailor: () => P(L.sailor, 'Rogue', { extras: (k, on) => wear.bandana(k, on, 0x2a3a9a) }),
  priest: () => P(L.priest, 'Rogue_Hooded', { show: ['Cape'], cape: 0xe0e0ea, hatColor: 0xe8e8f0 }, { cloth2: 0xd0a030, leather: 0xc8a050 }),
  innkeep: () => P(L.innkeep, 'Barbarian', { show: ['Mug'], wide: 1.12, extras: (k, on) => { wear.beard(k, on, L.innkeep.hair, 0.7); wear.apron(k, on, 0xffffff); } }),
  morvane: () => morvane(0x4a1a5a),
  king: () => P(L.king, 'Knight', { show: ['Cape'], cape: 0xa02a3a, torso: { metal: 0xa02a3a, metal2: 0x7a2030 }, extras: async (k, on) => { wear.beard(k, on, L.king.hair, 0.8); await wear.crown(k, on); } }, { cloth2: 0xf0c040, trim: 0xf0f0f0 }),
  ansa: () => P(L.ansa, 'Mage', { extras: (k, on, c) => { wear.bun(k, on, L.ansa.hair); wear.apron(k, on, 0x7a5236); hold.hammer(k, c); } }),
  brannoc: () => P(L.brannoc, 'Barbarian', { show: ['Cape'], cape: 0x4a8a84, extras: (k, on) => wear.beard(k, on, L.brannoc.hair, 1.1) }),
  ravel: () => P(L.ravel, 'Rogue_Hooded', { show: ['Cape'], cape: 0x6a4050, hatColor: 0x8a5a6a }),
  marine: () => P(L.marine, 'Rogue', { show: ['Knife'], style: 'dagger', extras: (k, on) => wear.bandana(k, on, 0x3a5a7a) }),
  ansel: () => robe('ansel', { show: ['Cape'], cape: 0x2e1a26, extras: (k, on) => wear.beard(k, on, L.ansel.hair, 0.6) }),
  hesper: () => robe('hesper', { show: ['Cape'], cape: 0x8a9ab8, extras: (k, on) => { wear.long(k, on, L.hesper.hair, 1); wear.shawl(k, on, 0x8a9ab8); } }),
  orla: () => P(L.orla, 'Mage', { extras: (k, on, c) => { wear.bandana(k, on, 0xc8b48a); wear.apron(k, on, 0x8a5a38); hold.hammer(k, c); } }),
  coachman: () => P(L.coachman, 'Rogue', { show: ['Cape'], cape: 0x3a2a18, extras: (k, on) => { wear.topHat(k, on, 0x2a2430, 0xc83a2a); wear.beard(k, on, L.coachman.hair, 0.6); } }),
  elianne: () => robe('elianne', { spirit: 0.35, extras: (k, on) => { wear.long(k, on, L.elianne.hair, 1.5); wear.halo(k, on, 0xfff4e0); } }),
  sable9: () => sable(L.sable9.clothes, false),
  marra9: () => robe('marra9', { extras: (k, on) => { wear.bun(k, on, L.marra9.hair); wear.apron(k, on, 0xe0b070); } }),
  scout: () => P(L.scout, 'Rogue_Hooded', { show: ['Cape', '1H_Crossbow'], cape: 0x4a5a3a, hatColor: 0x5a6a48 }),
  morvane9: () => P(L.morvane9, 'Mage', { show: ['Cape'], cape: 0x6a5a48, extras: (k, on) => { wear.long(k, on, L.morvane9.hair, 1.1); wear.beard(k, on, L.morvane9.hair, 0.5); } }),
  ghost: () => robe('ghost', { spirit: 0.45, hover: 0.08, extras: (k, on) => wear.long(k, on, L.ghost.hair, 1.3) }),
};
export function morvane(hat: number, tall = 1.3): Person {
  return P(L.morvane, 'Rogue_Hooded', { tall, show: ['Cape'], cape: 0x2a1438, hatColor: hat, style: 'staff', rim: 0xb060ff, rimPower: 0.5, extras: (k, on, c) => { wear.glowEyes(k, on, 0xff5070); wear.collar(k, on, 0xa02040); hold.staff(k, c, 0x2a2030, 0xc040ff); } }, { cloth: 0x3a2450, cloth2: 0xa02040, leather: 0x6a4a80, pants: 0x241832, metal: 0xd0a040 });
}
export function sable(cloth: number, fight = true, tall = 1.18): Person {
  return P({ ...L.sable9, clothes: cloth }, 'Rogue', { tall, show: ['Cape', ...(fight ? ['Knife', 'Knife_Offhand'] : ['Knife'])], cape: 0x3a1e50, style: 'dagger', rim: 0xa060e0, extras: (k, on) => { wear.long(k, on, 0xd8d8e8, 1.25); } }, { cloth: 0x382a44, cloth2: 0x9a4ac8, leather: 0x241c2c, pants: 0x201a2a });
}

/** Someone described only by colours: the hat says what they do. */
export function folk(l: Look, key = ''): Person {
  const n = [...(key || `${l.hair}${l.clothes}${l.pants}`)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const hc = l.hatColor ?? 0x6a5a8a;
  switch (l.hat) {
    case 'wizard': return P(l, 'Mage', { show: ['Hat', 'Cape'], cape: dark(hc, 0.1), hatColor: lift(hc, 40) });
    case 'helm': return P(l, 'Knight', { show: ['Helmet', '1H_Sword'], torso: { metal: lift(l.clothes), metal2: dark(lift(l.clothes), 0.25) } }, { metal: lift(hc) });
    case 'crown': return P(l, 'Knight', { show: ['Cape'], cape: l.clothes, torso: { metal: l.clothes, metal2: dark(l.clothes, 0.25) }, extras: (k, on) => wear.crown(k, on, hc) });
    case 'hood': return P(l, 'Rogue_Hooded', { show: ['Cape'], cape: lift(dark(hc, 0.1), 40), hatColor: lift(hc, 40) });
    case 'bandana': return P(l, n % 2 ? 'Rogue' : 'Barbarian', { extras: (k, on) => wear.bandana(k, on, hc) });
    default:
  }
  const grey = (luma(l.hair) > 170 && Math.abs((l.hair >> 16) - (l.hair & 255)) < 40);
  if (n % 5 < 2) return P(l, 'Mage', { extras: (k, on) => (grey ? wear.bun : wear.long)(k, on, l.hair, 0.9) });
  return P(l, n % 5 === 2 ? 'Barbarian' : 'Rogue', { extras: (k, on) => { if (grey || n % 7 === 0) wear.beard(k, on, l.hair, 0.8); } });
}
