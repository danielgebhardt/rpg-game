/** Every enemy in the game as a 3D figure: which body it wears, how big it is and what is hung on it. */
import { ENEMIES } from '@game/data/enemies';
import { LOOKS } from '@game/art/chars';
import { B, hex, scene } from './engine';
import { clone, ownMaterials, type Clone } from './models';
import { Fig, type ActDef, type ActMap } from './actorfig';
import { Kit, dark, lift, light, mix, pin } from './actorparts';
import { FOLK, HERO, RAW, hold, morvane, paintAtlas, person, sable, wear, type Person } from './actorfolk';
import { book, briar, caged, choir, clock, crab, craft, eyeball, eyes, flame, flap, golem, jar, join, jelly, kilnling, kraken, maw, moth, serpent, shard, well, wings, wisp, type Builder } from './actorcraft';
import { SIZES } from './actorsizes';
import type { Act, Actor } from './types';

type Extra = (k: Kit, on: (n: B.TransformNode, bone?: string) => void, c: Clone, tint: number) => void | Promise<void | Tick> | Tick;
type Tick = (t: number, act: Act, k: number, dt: number) => void;
const { sin, cos, PI, max } = Math;

// ------------------------------------------------------------------ models from the packs

export interface Beast {
  model: string;
  /** height in tiles, wings and all */
  tall: number;
  hover?: number;
  /** how much the things on its back add to its height */
  top?: number;
  /** colours by material name; '*' = every other one keeps its own */
  colors?: Record<string, number>;
  extra?: Extra;
  rim?: number;
  rimPower?: number;
  shine?: number;
  alpha?: number;
  acts?: ActMap;
  glow?: number;
}

const pick = (c: Clone, ...names: RegExp[]): string | undefined => {
  for (const n of names) for (const k of c.anims.keys()) if (n.test(k)) return k;
  return undefined;
};
function actsOf(c: Clone): ActMap {
  const o: ActMap = {};
  const set = (a: Act, d: Partial<ActDef>, ...n: RegExp[]) => {
    const clip = pick(c, ...n);
    if (clip) o[a] = { clip, ...d };
  };
  const quad = !!pick(c, /^Gallop$/);
  const blob = !!pick(c, /^Bite_Front$/);
  set('idle', {}, /^(Flying_)?Idle$/, /_Idle$/, /Flying$/);
  set('walk', {}, /^Walk$/, /_(Walk|Run|Jump)$/, /^Fast_Flying$/, /Flying$/);
  set('run', {}, /^(Run|Gallop|Fast_Flying)$/, /_(Run|Walk|Jump)$/, /Flying$/);
  if (blob && !o.run) o.run = { ...o.walk!, speed: 1.7 };
  set('attack', { hit: quad ? 0.42 : 0.45, speed: 1.1 }, /^(Bite_Front|Punch)$/, /^Attack$/, /_Attack$/, /^Attack_Headbutt$/, /^Headbutt$/);
  set('attack2', { hit: 0.45 }, /^(Weapon|Headbutt)$/, /^Attack_(Kick|Headbutt)$/, /^Jump$/, /_Jump$/);
  set('cast', { hit: 0.5 }, /^(Wave|Dance|Yes)$/);
  set('cheer', {}, /^(Jump|Dance|Yes)$/);
  set('hurt', { hit: 0.2, speed: 1.2 }, /^(HitReact|HitRecieve|Idle_HitReact_Left)$/);
  set('die', {}, /Death$/);
  set('talk', {}, /^(Yes|Idle_2)$/);
  if (o.cast) o.cast.ms = 1000;
  if (o.die) o.dead = { ...o.die, speed: 0.0001, from: 0.985 };
  return o;
}

const softened = new Set<string>();
/** The animal pack is made of flat facets; round them off where they meet gently. Copies share geometry, so once is enough. */
function soften(model: string, c: Clone) {
  if (softened.has(model)) return;
  softened.add(model);
  const at = new Map<string, number[]>();
  const all = c.meshes.map((m) => ({ m, p: m.getVerticesData('position')!, n: m.getVerticesData('normal')! }));
  const key = (p: B.FloatArray, i: number) => `${Math.round(p[i] * 4000)},${Math.round(p[i + 1] * 4000)},${Math.round(p[i + 2] * 4000)}`;
  for (const { p, n } of all) for (let i = 0; i < p.length; i += 3) { const k = key(p, i); let l = at.get(k); if (!l) at.set(k, (l = [])); l.push(n[i], n[i + 1], n[i + 2]); }
  for (const { m, p, n } of all) {
    const o = new Float32Array(n.length);
    for (let i = 0; i < p.length; i += 3) {
      const l = at.get(key(p, i))!;
      let x = 0, y = 0, z = 0;
      for (let j = 0; j < l.length; j += 3) if (l[j] * n[i] + l[j + 1] * n[i + 1] + l[j + 2] * n[i + 2] > 0.45) { x += l[j]; y += l[j + 1]; z += l[j + 2]; }
      const d = Math.hypot(x, y, z) || 1;
      o[i] = x / d; o[i + 1] = y / d; o[i + 2] = z / d;
    }
    m.setVerticesData('normal', o);
  }
}

export async function beast(b: Beast, tint: number): Promise<Fig> {
  const c = await clone(b.model);
  if (b.model.startsWith('an_')) soften(b.model, c);
  const own = ownMaterials(c);
  const mats = new Set(own.values());
  const box = SIZES[b.model];
  const tk = lift(tint, 58);
  const repaint: ((t: number) => void)[] = [];
  let main = false;
  for (const [name, m] of own) {
    m.twoSidedLighting = m.backFaceCulling === false;
    const was = m.diffuseColor.clone();
    const set = b.colors?.[name];
    const s = b.shine ?? 0.12;
    m.specularColor = new B.Color3(s, s, s);
    if (s > 0.3) m.specularPower = 60;
    if (b.alpha != null) { m.alpha = b.alpha; m.needDepthPrePass = true; }
    if (b.glow != null) m.emissiveColor = hex(b.glow);
    if (set != null) m.diffuseColor = hex(set);
    else if (/Eye.*White/i.test(name)) m.diffuseColor = hex(0xeceef4);
    else if (/Teeth/i.test(name)) m.diffuseColor = hex(0xf0e4c8);
    else if (/_Main$|^Main$|^Material$|^Green$|^Grey$|^DarkGreen$/.test(name) && !(b.model === 'mo_Orc_Skull' && name.startsWith('Mush'))) {
      main = true;
      repaint.push((t) => (m.diffuseColor = hex(t)));
    } else if (/_Secondary$|Main_Light|^LightGreen$|^Yellow$|^Material\.001$|^Wings$/.test(name)) {
      repaint.push((t) => { const l = hex(light(t, 0.38)); m.diffuseColor = B.Color3.Lerp(was, l, /Wings|Light/.test(name) ? 0.85 : 0.5); });
    } else if (/^Hair$|Main_Dark/.test(name)) repaint.push((t) => (m.diffuseColor = hex(dark(t, 0.45))));
  }
  void main;
  for (const f of repaint) f(tk);
  const kit = new Kit();
  let tick: Tick | undefined;
  if (b.extra) {
    const skel = new Set(c.root.getDescendants(false));
    const jobs: [B.TransformNode, string][] = [];
    const r = await b.extra(kit, (n, bone = 'Head') => void jobs.push([n, bone]), c, tk);
    if (typeof r === 'function') tick = r;
    for (const [n, bone] of jobs) pin(c, bone, n);
    join(kit, skel, c.root);
  }
  for (const m of kit.mats) mats.add(m);
  const flying = b.hover != null;
  const h = box[4] - (flying ? box[1] : 0);
  const s = b.tall / h;
  c.root.scaling.setAll(s);
  const holder = new B.TransformNode('holder', scene);
  c.root.parent = holder;
  if (flying) c.root.position.y = -box[1] * s;
  // long four-legged bodies stand with their middle on the spot
  if (b.model.startsWith('an_')) c.root.position.z = (-(box[2] + box[5]) / 2) * s;
  const w = b.model.startsWith('an_') ? Math.min(1.1, ((box[5] - box[2]) / 2) * s * 0.7) : ((box[3] - box[0]) / 2) * s * (flying ? 0.7 : 0.62);
  const f = new Fig({ clone: c, meshes: [...c.meshes, ...kit.meshes], mats, body: holder, acts: { ...actsOf(c), ...b.acts }, height: b.tall + (b.top ?? 0), radius: w, hover: b.hover, rim: b.rim ?? light(tk, 0.35), rimPower: b.rimPower, tick, paint: (t) => { const q = t == null ? tk : t; for (const r of repaint) r(q); } });
  return f;
}

/** Skeletons share the people's bones but have their own parts and paint. */
interface Bones {
  body: 'Warrior' | 'Mage' | 'Minion' | 'Rogue';
  tint: number;
  tall?: number;
  show?: RegExp;
  bone?: number;
  cloak?: number;
  eye?: number;
  extra?: Extra;
  style?: Person['style'];
}
async function bones(o: Bones): Promise<Fig> {
  const model = 'ch_Skeleton_' + o.body;
  const c = await clone(model);
  const own = ownMaterials(c);
  const mats = new Set(own.values());
  const tint = lift(o.tint);
  const repaint: (() => Promise<void>)[] = [];
  for (const m of own.values()) {
    if (m.name === 'Glow' || !m.diffuseTexture) { m.emissiveColor = hex(o.eye ?? 0x80e0ff); m.disableLighting = true; }
    else repaint.push(async () => { m.diffuseTexture = await paintAtlas(model, [[[1, 1], o.bone ?? mix(0xe8e4d0, tint, 0.35)], [[3, 0], mix(tint, 0x9098a8, 0.4)], [[2, 2], o.cloak ?? dark(tint, 0.2)], [[6, 0], dark(mix(tint, 0x6a4a30, 0.6), 0.2)]]); });
  }
  for (const r of repaint) await r();
  const drop = c.meshes.filter((m) => o.show && !o.show.test(m.name) && !/Arm|Leg|Body|Head|Eyes|Jaw|Skull/.test(m.name));
  c.meshes = c.meshes.filter((m) => !drop.includes(m));
  for (const m of drop) m.dispose(false, false);
  const kit = new Kit();
  let tick: Tick | undefined;
  if (o.extra) {
    const skel = new Set(c.root.getDescendants(false));
    const jobs: [B.TransformNode, string][] = [];
    const r = await o.extra(kit, (n, b = 'head') => void jobs.push([n, b]), c, tint);
    if (typeof r === 'function') tick = r;
    for (const [n, b] of jobs) pin(c, b, n);
    join(kit, skel, c.root);
  }
  for (const m of kit.mats) mats.add(m);
  const tall = o.tall ?? 1.2;
  c.root.scaling.setAll(tall / RAW);
  const { STYLE } = await import('./actorfolk');
  return new Fig({ clone: c, meshes: [...c.meshes, ...kit.meshes], mats, body: c.root, acts: STYLE[o.style ?? 'sword'], height: tall, radius: 0.32 * (tall / 1.15), rim: 0xb0d8ff, tick });
}

// ------------------------------------------------------------------ things to hang on beasts (raw model units, front = +z)

const g0 = () => new B.TransformNode('x', scene);

/** the height of a model's back over any point, as it stands before any clip runs */
function backOf(c: Clone): (x: number, z: number) => number {
  c.root.computeWorldMatrix(true);
  for (const n of c.root.getChildTransformNodes(false)) n.computeWorldMatrix(true);
  const pts: B.Vector3[] = [];
  for (const m of c.meshes) {
    m.skeleton?.prepare(true);
    const p = m.getPositionData(true, false);
    if (!p) continue;
    const w = m.computeWorldMatrix(true);
    for (let i = 0; i < p.length; i += 3) pts.push(B.Vector3.TransformCoordinates(new B.Vector3(p[i], p[i + 1], p[i + 2]), w));
  }
  return (x, z) => {
    let best = 0;
    // the highest point close by, a little lower the further off it is
    for (const q of pts) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < 0.09) best = max(best, q.y - d * 1.2); }
    return best;
  };
}

/** Old Mossback's garden: moss, mushrooms, ferns, stones, a sapling; `a` picks the look. */
const mossGarden = (o: { moss: number; caps: number; eye: number; kind?: 'moss' | 'reef' | 'bog' }): Extra => async (k, on, c) => {
  const g = g0();
  const moss = [k.mat(o.moss), k.mat(light(o.moss, 0.16)), k.mat(dark(o.moss, 0.25))];
  const top = backOf(c);
  for (let i = 0; i < 64; i++) {
    const a = i * 2.4;
    const r = Math.sqrt(i / 64);
    const x = sin(a) * r * 0.62;
    const z = -0.42 + cos(a) * r * 0.9;
    const w = 0.13 + (i % 4) * 0.022;
    k.ball(moss[i % 3], g, x, top(x, z) - 0.02, z, w, 0.07 + (i % 3) * 0.02, w, 8).rotation.set(z * -0.3, 0, -x * 0.9);
    // tufts
    if (i % 2) for (let j = 0; j < 3; j++) k.cone(moss[(i + j) % 3], g, x + sin(j * 2.1) * 0.06, top(x, z) + 0.03, z + cos(j * 2.1) * 0.06, 0.13, 0.05, 0, 5).rotation.set(cos(j * 2.1) * 0.4, 0, -sin(j * 2.1) * 0.4);
  }
  const cap = k.mat(o.caps, { shine: 0.3, glow: dark(o.caps, 0.75) });
  const stem = k.mat(0xf0e4cc);
  const dot = k.mat(0xfff6e4);
  const shroom = (x: number, z: number, s: number, lean: number) => {
    const m = g0();
    m.parent = g;
    m.position.set(x, top(x, z) + 0.02, z);
    m.rotation.set(-0.15, 0, lean);
    m.scaling.setAll(s);
    k.tube(stem, m, [[0, -0.1, 0], [0.02, 0.12, 0], [0, 0.26, 0]], [0.07, 0.055, 0.05], 8);
    k.lathe(cap, m, [[0.001, 0.46], [0.1, 0.44], [0.2, 0.35], [0.235, 0.25], [0.2, 0.235], [0.001, 0.26]], 16);
    for (let i = 0; i < 6; i++) k.ball(dot, m, sin(i * 1.7) * 0.13, 0.4 - (i % 2) * 0.05, cos(i * 1.7) * 0.13, 0.026, 0.014, 0.026, 6);
  };
  if (o.kind === 'reef') {
    for (let i = 0; i < 9; i++) { const x = sin(i * 2.1) * 0.45; const z = -0.3 + cos(i * 1.9) * 0.6; const c = k.mat([0xff7a6a, 0xffb050, 0xd070d0][i % 3], { glow: 0x201008 }); for (const d of [-0.5, 0, 0.5]) k.tube(c, g, [[x, top(x, z) - 0.05, z], [x + d * 0.12, top(x, z) + 0.18, z], [x + d * 0.4, top(x, z) + 0.34 + (i % 3) * 0.06, z - 0.05]], [0.05, 0.04, 0.045], 8); }
    for (let i = 0; i < 6; i++) { const x = sin(i * 2.7) * 0.5; const z = -0.5 + cos(i * 2.7) * 0.4; k.cone(k.mat(0xf0e8e0), g, x, top(x, z), z, 0.16, 0.17, 0.07, 9); }
  } else {
    shroom(-0.26, 0.14, 1.5, 0.25);
    shroom(-0.46, -0.12, 0.8, 0.5);
    shroom(0.44, -0.36, 1.25, -0.4);
    shroom(0.24, -0.7, 0.75, -0.2);
    shroom(-0.2, -0.75, 0.9, 0.2);
    shroom(0.08, 0.3, 0.6, -0.1);
    const lf = [k.mat(0x5fae3c, { two: true }), k.mat(0x86c850, { two: true })];
    // ferns: arching fronds
    for (const [x, z, n, s] of [[0.36, 0.05, 7, 1], [-0.5, -0.45, 6, 0.8], [0.05, -0.95, 7, 0.9]]) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2;
        const h = g0();
        h.parent = g;
        h.position.set(x, top(x, z), z);
        h.rotation.y = a;
        for (let j = 0; j < 6; j++) { const q = j / 5; const b = k.ball(lf[i % 2], h, 0, (0.08 + 0.36 * sin(q * 2.2)) * s, (0.06 + q * 0.42) * s, 0.075 * (1.15 - q) * s, 0.012, 0.05 * s, 6); b.rotation.x = q * 1.3 - 0.8; }
      }
    }
    if (o.kind !== 'bog') {
      await k.bit('mg_Flower_3_Single', g, -0.05, top(0, -0.1), -0.12, 0.62);
      await k.bit('mg_Flower_4_Single', g, 0.5, top(0.5, -0.15) - 0.03, -0.15, 0.5);
    }
  }
  const stone = k.mat(0x8a8f8c);
  k.rock(stone, g, 0.12, top(0.1, -0.35) + 0.02, -0.38, 0.17, 3, 0.35);
  k.rock(stone, g, -0.36, top(-0.36, -0.3) + 0.02, -0.28, 0.12, 5, 0.35);
  on(g, 'Body');
  const h = g0();
  void eyes;
  const glow = k.mat(o.eye, { flat: true });
  for (const s of [-1, 1]) k.ball(glow, h, s * 0.4, 1.26, 0.98, 0.1, 0.12, 0.1).rotation.z = s * 0.3;
  for (const s of [-1, 1]) { k.ball(moss[1], h, s * 0.34, 1.37, 0.84, 0.17, 0.07, 0.17, 9); k.ball(moss[2], h, s * 0.2, 1.36, 0.66, 0.16, 0.07, 0.16, 9); }
  on(h, 'Head');
};

const crownOn = (y: number, z: number, size: number, color = 0xf0c040, bone = 'Head'): Extra => async (k, on) => {
  const g = g0();
  await k.bit('rp_Crown', g, 0, y, z, size, color, { shine: 0.6, glow: dark(color, 0.75) });
  on(g, bone);
};
const hornsOn = (y: number, z: number, x: number, len: number, color = 0xe8dcc0): Extra => (k, on) => {
  const g = g0();
  const m = k.mat(color, { shine: 0.4 });
  for (const s of [-1, 1]) k.tube(m, g, [[s * x, y, z], [s * (x + 0.45 * len), y + 0.1 * len, z - 0.05], [s * (x + 0.62 * len), y + 0.42 * len, z + 0.12], [s * (x + 0.4 * len), y + 0.72 * len, z + 0.26]], [0.16 * len, 0.13 * len, 0.08 * len, 0.01], 9);
  on(g);
};
const flamesOn = (spots: [number, number, number, number, string?][], outer = 0xff6a18, inner = 0xffe080): Extra => (k, on) => {
  const list: Tick[] = [];
  for (const [x, y, z, h, bone] of spots) {
    const g = g0();
    list.push(flame(k, g, x, y, z, h, outer, inner));
    on(g, bone ?? 'Head');
  }
  return (t, a, q, dt) => list.forEach((f) => f(t, a, q, dt));
};
const all = (...e: Extra[]): Extra => async (k, on, c, tint) => {
  const ts: Tick[] = [];
  for (const x of e) { const r = await x(k, on, c, tint); if (typeof r === 'function') ts.push(r); }
  return (t, a, q, dt) => ts.forEach((f) => f(t, a, q, dt));
};
const wingsOn = (color: number, color2: number, size: number, y: number, z: number, bone: string, kind: 'feather' | 'glass' = 'feather', speed = 5): Extra => (k, on) => {
  const g = g0();
  const w = wings(k, g, kind, color, color2, size);
  w.forEach((h, i) => h.position.set((i ? 1 : -1) * 0.22, y, z));
  on(g, bone);
  return (t) => flap(w, t, speed, 0.4, 0.1);
};
const spikesOn = (color: number, bone: string, pts: number[][], len: number): Extra => (k, on) => {
  const g = g0();
  const m = k.mat(color, { shine: 0.4 });
  for (const [x, y, z] of pts) { const c = k.cone(m, g, x, y, z, len, len * 0.42, 0, 7); c.rotation.set(-0.5, 0, -x * 1.2); }
  on(g, bone);
};
const eyesOn = (color: number, x: number, y: number, z: number, r: number): Extra => (k, on) => {
  const g = g0();
  const m = k.mat(color, { flat: true });
  for (const s of [-1, 1]) k.ball(m, g, s * x, y, z, r, r * 0.8, r);
  on(g);
};

// ------------------------------------------------------------------ people as foes

const Look = (o: Partial<Person> & Pick<Person, 'body' | 'paint'>): Person => o as Person;
const plate = (tint: number, o: Partial<Person> = {}, trim = 0xc0a060): Person => {
  const t = lift(tint, 60);
  return Look({ body: 'Knight', show: ['1H_Sword', 'Spike_Shield', 'Helmet'], style: 'sword', shine: 3, ...o, torso: { metal: t, metal2: dark(t, 0.25), ...o.torso }, paint: { hair: 0x3a3040, skin: 0x241c2c, eyes: 0x100c14, cloth: dark(t, 0.2), cloth2: trim, trim, metal: mix(t, 0xa8adb8, 0.45), metal2: dark(t, 0.3), pants: dark(t, 0.55), leather: 0x3a3030, ...o.paint } });
};
/** an empty suit: glowing eyes behind the visor */
const hollow = (glow: number): Person['extras'] => (k, on) => {
  const g = g0();
  const m = k.mat(glow, { flat: true });
  for (const s of [-1, 1]) k.ball(m, g, s * 0.19, 1.65, 0.5, 0.075, 0.055, 0.04);
  on(g, 'head');
};
const both = (...e: (Person['extras'] | undefined)[]): Person['extras'] => async (k, on, c) => { for (const x of e) await x?.(k, on, c); };
const swords = (tint: number, o: Partial<Person> = {}, trim?: number) => plate(tint, { show: ['2H_Sword', 'Helmet'], style: 'two', ...o }, trim);

function pirate(tint: number, o: Partial<Person> = {}): Person {
  return Look({ body: 'Rogue', show: ['Knife'], style: 'sword', ...o, paint: { hair: 0x2a2028, skin: 0xe0a880, cloth: lift(tint), cloth2: 0xe8dcc8, pants: 0x3a3440, leather: 0x4a3428, metal: 0xd0b050, ...o.paint }, extras: o.extras ?? ((k, on) => wear.bandana(k, on, 0xc83a3a)) });
}
function robed(tint: number, o: Partial<Person> = {}): Person {
  const t = lift(tint);
  return Look({ body: 'Rogue_Hooded', show: ['Cape'], cape: dark(t, 0.15), hatColor: t, style: 'staff', ...o, paint: { hair: 0x201828, skin: 0x2a2434, eyes: 0x100c14, cloth: t, cloth2: light(t, 0.3), pants: dark(t, 0.4), leather: dark(t, 0.45), metal: 0xc0a860, ...o.paint } });
}
/** a small winged person */
function fairy(tint: number, tall = 0.85, extras?: Person['extras'], w2?: number): Person {
  const t = lift(tint, 90);
  return Look({ body: 'Mage', tall, hover: 0.45, style: 'staff', rim: light(t, 0.5), rimPower: 0.6,
    paint: { hair: light(t, 0.45), skin: mix(0xf6d8c8, t, 0.2), cloth: t, cloth2: light(t, 0.5), trim: light(t, 0.7), pants: dark(t, 0.25), metal: 0xf0e0a0 },
    extras: both((k, on, _c) => { const g = g0(); const w = wings(k, g, 'moth', light(t, 0.25), light(t, 0.7), 1.7); w.forEach((h) => h.position.set(0, 1.0, -0.42)); ticks.set(k, (tt) => flap(w, tt, 11, 0.5, 0.35)); on(g, 'chest'); wear.long(k, on, light(t, 0.45), 1); const a = g0(); const m = k.mat(dark(t, 0.3)); for (const s of [-1, 1]) { k.tube(m, a, [[s * 0.15, 2.1, 0.2], [s * 0.25, 2.4, 0.3], [s * 0.42, 2.5, 0.4]], [0.025, 0.02], 6); k.ball(k.mat(w2 ?? 0xffe080, { flat: true }), a, s * 0.42, 2.5, 0.4, 0.06); } on(a, 'head'); }, extras) });
}
/** a winged singer: feathered arms' worth of wings */
function harpyOf(tint: number, tall = 1.15): Person {
  const t = lift(tint, 80);
  return Look({ body: 'Mage', tall, hover: 0.35, style: 'staff', paint: { hair: dark(t, 0.35), skin: 0xe8c0a0, cloth: t, cloth2: light(t, 0.4), trim: light(t, 0.55), pants: 0xd8a040, metal: 0xf0d080 },
    extras: (k, on) => { const g = g0(); const w = wings(k, g, 'feather', t, light(t, 0.45), 1.35); w.forEach((h, i) => h.position.set(i ? 0.2 : -0.2, 1.0, -0.38)); ticks.set(k, (tt) => flap(w, tt, 6.5, 0.5, 0.2)); on(g, 'chest'); wear.long(k, on, dark(t, 0.35), 1.2); const f = g0(); const m = k.mat(light(t, 0.4)); for (let i = -2; i <= 2; i++) { const c = k.ball(m, f, i * 0.09, 2.3 - Math.abs(i) * 0.05, -0.05, 0.05, 0.22, 0.07, 8); c.rotation.z = -i * 0.3; } on(f, 'head'); } });
}
/** per-kit motions for people's extras (wings, orbits) */
const ticks = new Map<Kit, Tick>();

async function someone(p: Person, tint?: number, more?: { alpha?: number }): Promise<Fig> {
  let kit: Kit | undefined;
  const was = p.extras;
  const f = await person({ ...p, extras: async (k, on, c) => { kit = k; await was?.(k, on, c); } });
  const t = kit && ticks.get(kit);
  if (kit) ticks.delete(kit);
  const body = [...new Set(f.meshes.map((m) => m.material as B.StandardMaterial))].filter((m) => m.diffuseTexture);
  if (more?.alpha) for (const m of body) { m.alpha = more.alpha; m.needDepthPrePass = true; }
  void tint;
  f.extend(t, (c) => { for (const m of body) m.diffuseColor = c == null ? B.Color3.White() : hex(mix(0xffffff, c, 0.6)); });
  return f;
}

/** polished steel copies of the four heroes */
function silver(id: string): Person {
  const p = HERO[id]();
  const steel = (c?: number) => (c == null ? undefined : mix(mix(0x8fa6c4, 0xe4eefa, (0.3 * ((c >> 16) & 255) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255)) / 255), c, 0.14));
  const paint = Object.fromEntries(Object.entries(p.paint).map(([k, v]) => [k, steel(v)]));
  return { ...p, paint, torso: p.torso && Object.fromEntries(Object.entries(p.torso).map(([k, v]) => [k, steel(v)])), cape: steel(p.cape), hatColor: steel(p.hatColor), shine: 7, tall: 1.55, rim: 0xe0f0ff, rimPower: 0.8,
    extras: async (k, on, c) => { const before = k.mats.size; void before; await p.extras?.(k, on, c); for (const m of k.mats) { m.diffuseColor = hex(steel((Math.round(m.diffuseColor.r * 255) << 16) | (Math.round(m.diffuseColor.g * 255) << 8) | Math.round(m.diffuseColor.b * 255))!); m.specularColor = new B.Color3(0.8, 0.85, 0.9); } wear.glowEyes(k, on, 0xd8f0ff); } };
}

// ------------------------------------------------------------------ the list

type Maker = (tint: number, id: string) => Promise<Actor>;
const C = (b: Builder, tall: number, o: { hover?: number; raw?: number; rim?: number; rimPower?: number; floaty?: boolean } = {}): Maker => (tint) => craft(b, { tint: lift(tint, 55), tall, rim: light(lift(tint, 70), 0.3), rimPower: 0.24, ...o });
const M = (b: Beast | ((tint: number) => Beast)): Maker => (tint) => beast(typeof b === 'function' ? b(tint) : b, tint);
const H = (f: (tint: number) => Person, more?: { alpha?: number }): Maker => (tint) => someone(f(tint), tint, more);
const S = (f: Omit<Bones, 'tint'>): Maker => (tint) => bones({ ...f, tint });

const wolf = (tall: number, extra?: Extra, o: Partial<Beast> = {}): Maker => M({ model: 'an_Wolf', tall, extra, ...o });
const toad = (o: Partial<Beast> & { tall: number }): Maker => M({ model: 'mo_Frog', ...o });

/** by picture, for the ordinary foes */
const BY_ART: Record<string, Maker> = {
  slime: C(jelly(), 0.8, { raw: 0.85 }),
  bat: M({ model: 'mo_Goleling', tall: 0.72, hover: 0.55 }),
  hare: M({ model: 'mo_Bunny', tall: 1.1, extra: spikesOn(0x7a8a3a, 'Body', [[0, 1.75, -0.55], [0, 1.4, -0.62], [0, 1.05, -0.6], [-0.2, 1.6, -0.5], [0.2, 1.6, -0.5]], 0.36) }),
  goblin: M({ model: 'mo_Orc', tall: 1.1 }),
  mushroom: M((t) => ({ model: 'mo_Mushnub', tall: 1.0, colors: { MushroomKing_Secondary: lift(t), MushroomKing_Main: 0xf0dcc0 } })),
  crab: C(crab(), 0.85, { raw: 0.8 }),
  toad: toad({ tall: 1.1 }),
  wolf: wolf(1.05),
  pixie: H((t) => fairy(t)),
  skeleton: S({ body: 'Warrior' }),
  wisp: C(wisp(), 0.85, { hover: 0.35, floaty: true }),
  harpy: H((t) => harpyOf(t)),
  knight: H((t) => plate(t, { tall: 1.3, extras: hollow(0xffb060) })),
  golem: C(golem(), 1.7, { raw: 1.02 }),
  imp: M({ model: 'mo_Demon', tall: 1.05 }),
  wraith: M({ model: 'mo_Ghost', tall: 1.3, hover: 0.25, rimPower: 0.6 }),
  drake: M({ model: 'mo_Dragon_Evolved', tall: 1.6, hover: 0.3 }),
  spider: M((t) => ({ model: 'an_Spider', tall: 0.8, colors: { Material: lift(t), 'Material.001': 0xff5040 } })),
  worm: C(serpent({ worm: true }), 1.7, { raw: 1.05 }),
  eye: C(eyeball(), 1.1, { hover: 0.35, raw: 1.05 }),
  bandit: H((t) => pirate(t, { tall: 1.2 })),
  kilnling: C(kilnling, 1.1, { raw: 1.05 }),
  mirrorling: C(shard(), 1.05, { hover: 0.2 }),
  clockling: C(clock(), 1.05),
  livingdark: C(jelly({ topper: 'eyes' }), 1.15, { raw: 0.85 }),
};

const straw = (k: Kit, on: (n: B.TransformNode, b?: string) => void) => {
  const g = g0();
  const m = k.mat(0xe0c060);
  for (let i = 0; i < 12; i++) { const a = i * 0.52; const c = k.cone(m, g, sin(a) * 0.42, 1.12, cos(a) * 0.36, 0.24, 0.05, 0.01, 4); c.rotation.set(cos(a) * 2.3, 0, -sin(a) * 2.3); }
  on(g, 'chest');
  wear.brim(k, on, 0xb08a48, 0x6a3a28);
};
/** a kite of mirrors turning round someone */
const orbit = (k: Kit, on: (n: B.TransformNode, b?: string) => void, color: number, n: number, r: number, y: number) => {
  const g = k.move(g0());
  g.position.y = y;
  const gold = k.mat(0xd8b050, { shine: 0.7 });
  const gl = k.mat(color, { shine: 1, glow: dark(color, 0.45) });
  for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; const h = g0(); h.parent = g; h.position.set(sin(a) * r, cos(a * 2) * 0.12, cos(a) * r); h.rotation.y = a; k.ball(gold, h, 0, 0, 0, 0.17, 0.24, 0.03); k.ball(gl, h, 0, 0, 0.015, 0.13, 0.2, 0.03); }
  on(g, 'hips');
  return (t: number) => { g.rotation.y = t * 0.6; };
};
const discBehind = (k: Kit, on: (n: B.TransformNode, b?: string) => void, color: number, y: number, r: number) => {
  const g = g0();
  const m = k.mat(color, { shine: 0.7, glow: dark(color, 0.45) });
  k.ring(m, g, 0, y, -0.62, r * 2, 0.08, 40).rotation.x = PI / 2;
  k.ring(m, g, 0, y, -0.62, r * 1.5, 0.04, 40).rotation.x = PI / 2;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; const c = k.cone(m, g, sin(a) * r, y + cos(a) * r, -0.62, i % 2 ? 0.2 : 0.38, 0.13, 0, 4); c.rotation.z = -a; }
  on(g, 'chest');
};
const frameBehind = (k: Kit, on: (n: B.TransformNode, b?: string) => void, paint: number) => {
  const g = g0();
  const m = k.mat(0xd8a840, { shine: 0.7 });
  const [w, h, z] = [1.9, 2.9, -0.75];
  k.box(k.mat(paint), g, 0, 1.35, z - 0.06, w, h, 0.05);
  k.box(m, g, 0, 1.35 + h / 2, z, w + 0.24, 0.2, 0.18);
  k.box(m, g, 0, 1.35 - h / 2 + 0.15, z, w + 0.24, 0.2, 0.18);
  for (const s of [-1, 1]) { k.box(m, g, (s * w) / 2, 1.35, z, 0.2, h, 0.18); for (const y of [-1, 1]) k.ball(m, g, (s * w) / 2, 1.35 + (y * h) / 2 + (y < 0 ? 0.15 : 0), z + 0.06, 0.2, 0.2, 0.14); }
  k.ball(m, g, 0, 1.45 + h / 2, z + 0.05, 0.34, 0.2, 0.12);
  on(g, 'hips');
};

async function rider(): Promise<Actor> {
  const t = 0x2a2438;
  const horse = await beast({ model: 'an_Horse', tall: 2.3, colors: { Main: 0x2c2638, Main_Dark: 0x1e1a28, Main_Light: 0x3a3248, Hair: 0x6a30c0, Muzzle: 0x18141f, Hooves: 0x8a90a0, Eye_White: 0xc060ff, Eye_Black: 0xc060ff }, rim: 0xa070ff, rimPower: 0.5, extra: flamesOn([[0, 4.1, 2.9, 1.5], [0, 3.9, 2.2, 1.2, 'Neck3'], [0, 3.5, 1.7, 1.0, 'Neck2']], 0x7a30ff, 0xe0b0ff) }, t);
  const man = await someone(plate(0x3a3250, { tall: 1.45, show: ['Helmet', 'Cape'], cape: 0x4a1a6a, rim: 0xa070ff, extras: both(hollow(0xc060ff), (k, on, c) => { const p = g0(); const m = k.mat(0x8a3ad0); for (let i = 0; i < 5; i++) k.ball(m, p, 0, 2.55 - i * 0.03, -0.1 - i * 0.12, 0.09, 0.2, 0.14, 8); on(p, 'head'); lance(k, c); }) }));
  man.asRider(horse, 1.02, -0.12);
  return horse;
}
function lance(k: Kit, c: Clone) {
  const h = c.root.getDescendants(false, (n) => n.name === 'handslot.r')[0] as B.TransformNode | undefined;
  if (!h) return;
  const g = g0();
  g.parent = h;
  k.cone(k.mat(0x9a94b0, { shine: 0.7 }), g, 0, 0.15, 0, 2.6, 0.2, 0.01, 10);
  k.cone(k.mat(0x5a2a8a), g, 0, 0.1, 0, 0.18, 0.42, 0.2, 12);
  k.tube(k.mat(0x3a3030), g, [[0, -0.5, 0], [0, 0.15, 0]], [0.05], 8);
}

/** by name, for bosses and anything special */
const BY_ID: Record<string, Maker> = {
  // jellies
  slime: C(jelly({ topper: 'leaf' }), 0.82, { raw: 0.95 }),
  redslime: C(jelly({ topper: 'flame' }), 0.85, { raw: 0.85 }),
  magmite: C(jelly({ topper: 'flame' }), 0.8, { raw: 0.85 }),
  smolder: C(jelly({ topper: 'flame', dark: true }), 2.2, { raw: 1.0 }),
  slagslime: C(jelly({ topper: 'flame', dark: true }), 0.95, { raw: 0.85 }),
  gloommite: C(jelly({ dark: true }), 0.8, { raw: 0.85 }),
  abyssgel: C(jelly({ dark: true }), 0.95, { raw: 0.85 }),
  inkling: C(jelly({ dark: true }), 0.75, { raw: 0.85 }),
  saltslime: C(jelly({ topper: 'salt' }), 0.85, { raw: 0.85 }),
  // bats
  cavebat: M({ model: 'mo_Goleling', tall: 0.7, hover: 0.6, extra: eyesOn(0xffe060, 0.001, -9, 0, 0.01) }),
  gravewing: M({ model: 'mo_Goleling_Evolved', tall: 2.0, hover: 0.5, rim: 0xb080ff, rimPower: 0.6 }),
  scorchbat: M({ model: 'mo_Goleling', tall: 0.75, hover: 0.55, extra: flamesOn([[0, 2.75, -0.1, 0.8]]) }),
  slagbat: M({ model: 'mo_Goleling', tall: 0.75, hover: 0.55, extra: flamesOn([[0, 2.75, -0.1, 0.8]]) }),
  seabat: M({ model: 'mo_Squidle', tall: 0.85, hover: 0.5 }),
  // goblins
  hobgoblin: M({ model: 'mo_Orc', tall: 1.35, extra: hornsOn(2.6, 0, 0.45, 0.7) }),
  ghoul: M({ model: 'mo_Orc_Skull', tall: 1.15 }),
  paleghoul: M({ model: 'mo_Orc_Skull', tall: 1.2, rimPower: 0.5 }),
  chainghoul: M({ model: 'mo_Orc_Skull', tall: 1.25, extra: (k, on) => { const g = g0(); const m = k.mat(0x6a6a78, { shine: 0.6 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; const r = k.ring(m, g, sin(a) * 0.72, 1.35 + sin(a) * 0.35, cos(a) * 0.6, 0.26, 0.07, 10); r.rotation.set(i % 2 ? PI / 2 : 0, a, 0); } on(g, 'Body'); } }),
  // mushrooms
  gloomcap: M((t) => ({ model: 'mo_Mushnub_Evolved', tall: 1.3, colors: { MushroomKing_Secondary: lift(t), MushroomKing_Main: 0xc8b8d8, Spikes: 0xd0a0ff } })),
  hedgeling: M((t) => ({ model: 'mo_Cactoro', tall: 1.2, colors: { Cactoro_Main: lift(t), Cactoro_Red: 0xe85a8a, Cactoro_Secondary: 0x9a6a3a } })),
  // crabs
  saltjaw: C(crab({ boss: true, saw: true }), 2.1, { raw: 0.85 }),
  mooncrab: C(crab({ moon: true }), 0.95, { raw: 0.85 }),
  reefking: C(crab({ boss: true, crown: true }), 2.2, { raw: 0.95 }),
  // toads
  mossback: M({ model: 'an_Frog', tall: 1.3, top: 0.4, shine: 0.55, rim: 0xd8ffb0, rimPower: 0.35, colors: { Green: 0x54783a, Yellow: 0xd8d08a, Red: 0xffa020 }, extra: mossGarden({ moss: 0x3f7a22, caps: 0xe0503c, eye: 0xffc030 }), acts: { attack2: { clip: 'Frog_Jump', hit: 0.55 }, cast: { motion: 'rise', ms: 1100 }, cheer: { clip: 'Frog_Jump' }, hurt: { motion: 'recoil', ms: 420 } } }),
  tidemaw: M({ model: 'an_Frog', tall: 1.3, top: 0.4, shine: 0.8, rim: 0xa0e0ff, colors: { Yellow: 0xc8e8f0, Red: 0xffe060 }, extra: mossGarden({ moss: 0x2f7a8a, caps: 0xff8070, eye: 0xb0fff0, kind: 'reef' }), acts: { attack2: { clip: 'Frog_Jump', hit: 0.55 } } }),
  bogking: M({ model: 'an_Frog', tall: 1.35, top: 0.4, shine: 0.6, rim: 0xc0d080, colors: { Yellow: 0xa8a060, Red: 0xff6030 }, extra: all(mossGarden({ moss: 0x3c4218, caps: 0x9a5ac0, eye: 0xff7030, kind: 'bog' }), crownOn(1.42, 0.72, 0.7)), acts: { attack2: { clip: 'Frog_Jump', hit: 0.55 } } }),
  // hounds and horses
  kelpie: M((t) => ({ model: 'an_Horse', tall: 1.55, shine: 0.6, colors: { Hair: 0x2a7a6a, Main_Dark: dark(t, 0.3), Main_Light: light(t, 0.25) } })),
  nightmare: M({ model: 'an_Horse', tall: 2.4, rim: 0xc070ff, rimPower: 0.6, colors: { Hair: 0x5a20a0, Main_Dark: 0x1c1628, Hooves: 0xff7030, Eye_Black: 0xff5030, Eye_White: 0xff5030 }, extra: flamesOn([[0, 4.55, 1.9, 1.1], [0, 4.2, 1.3, 1.2, 'Neck3'], [0, 3.7, 0.9, 1.1, 'Neck2'], [0, 3.3, 0.5, 0.9, 'Neck1']], 0x8a30ff, 0xffa0ff) }),
  cinderhound: wolf(1.1, flamesOn([[0, 2.45, 1.2, 0.7, 'Neck2'], [0, 2.3, 0.6, 0.8, 'Torso2'], [0, 2.2, -0.2, 0.7, 'Back']]), { colors: { Eyes_Black: 0xffd040, Main_Light: 0x3a2a28 } }),
  duskhound: wolf(1.1, undefined, { colors: { Eyes_Black: 0xd080ff }, rim: 0xb080ff }),
  shadewolf: wolf(1.1, undefined, { colors: { Eyes_Black: 0x80c0ff }, rim: 0x8090ff, rimPower: 0.5 }),
  legionhound: wolf(1.15, spikesOn(0x9a9aa8, 'Neck1', [[0, 2.1, 1.0], [-0.3, 1.95, 1.0], [0.3, 1.95, 1.0]], 0.4), { colors: { Eyes_Black: 0xff5050 } }),
  hollowfang: wolf(2.2, spikesOn(0xf0f0ff, 'Torso2', [[0, 2.15, 0.7], [-0.25, 2.05, 0.4], [0.25, 2.05, 0.4], [0, 2.15, 0.1], [-0.2, 2.05, -0.2], [0.2, 2.05, -0.2]], 0.5), { colors: { Eyes_Black: 0x90e0ff }, rimPower: 0.6 }),
  frostjaw: wolf(2.2, async (k, on, _c, t) => { const g = g0(); const m = k.mat(0xa0e0ff, { shine: 1, glow: 0x305068 }); void t; for (let i = 0; i < 9; i++) { const c = await k.bit('rp_Crystal' + (1 + (i % 5)), g, sin(i * 2.4) * 0.26, 1.95, 0.95 - i * 0.22, 0.45 + (i % 3) * 0.2, m); c.rotation.set(-0.4, i, sin(i * 2.4) * -0.5); } on(g, 'Torso2'); }, { colors: { Eyes_Black: 0x50c0ff }, rimPower: 0.6 }),
  blackhound: wolf(1.2, undefined, { colors: { Eyes_Black: 0xffc040 }, rim: 0x9080d0 }),
  // winged folk and moths
  stormsprite: H((t) => fairy(t, 0.85, undefined, 0xffff80)),
  gravemoth: C(moth(), 1.0, { hover: 0.35, raw: 1 }),
  nightmoth: C(moth(), 1.05, { hover: 0.35, raw: 1 }),
  moonmoth: C(moth(), 1.1, { hover: 0.35, raw: 1 }),
  embermoth: C(moth(), 1.05, { hover: 0.35, raw: 1 }),
  lanternthief: C(moth({ lantern: true, boss: true }), 2.5, { hover: 0.4, raw: 1.05 }),
  hollowqueen: H((t) => fairy(t, 2.0, async (k, on) => { await wear.crown(k, on, 0xe8ecff, 0.75, 2.05); wear.shawl(k, on, 0xe0e4ff); })),
  // bones
  drowned: S({ body: 'Rogue', eye: 0x70ffc0 }),
  drownedmate: S({ body: 'Rogue', eye: 0x70ffc0, tall: 1.3 }),
  drownedscribe: S({ body: 'Mage', eye: 0x70ffc0, style: 'staff' }),
  bonemage: S({ body: 'Mage', eye: 0xd080ff, style: 'staff' }),
  barrowknight: S({ body: 'Warrior', eye: 0xffa040, tall: 1.35 }),
  shademiner: S({ body: 'Minion', eye: 0xffd060, extra: (k, on, c) => { hold.hammer(k, c); const g = g0(); k.lathe(k.mat(0xd8a030, { shine: 0.5 }), g, [[0.001, 2.32], [0.3, 2.25], [0.5, 2.0], [0.64, 1.94], [0.5, 1.9]], 18); k.ball(k.mat(0xfff0a0, { flat: true }), g, 0, 2.06, 0.52, 0.1); on(g); } }),
  oathbreaker: S({ body: 'Warrior', eye: 0xff5060, tall: 1.35 }),
  nightwatch: S({ body: 'Warrior', eye: 0xa0c0ff, tall: 1.3 }),
  // flames
  lanternwisp: C(wisp({ cage: true }), 0.95, { hover: 0.3 }),
  lampwisp: C(wisp({ cage: true }), 0.95, { hover: 0.3 }),
  stolenlamp: C(wisp({ cage: true }), 1.0, { hover: 0.35 }),
  voidwisp: C(wisp({ core: 0xff80ff }), 0.95, { hover: 0.35 }),
  inkwisp: C(wisp({ core: 0xa0a0ff }), 0.9, { hover: 0.35 }),
  // birds
  ashwing: M({ model: 'mo_Pigeon', tall: 0.95, hover: 0.5 }),
  carrioncrow: M({ model: 'mo_Pigeon', tall: 0.95, hover: 0.5, colors: { Pigeon_Secondary: 0xc8a050 } }),
  glassvulture: M({ model: 'mo_Pigeon', tall: 1.0, hover: 0.5, shine: 0.9 }),
  gallowscrow: M({ model: 'mo_Pigeon', tall: 2.0, hover: 0.45, colors: { Pigeon_Secondary: 0xc89a40 }, extra: (k, on) => { const g = g0(); const m = k.mat(0xb89a60); k.ring(m, g, 0, 1.3, 0.15, 1.0, 0.14, 24).rotation.x = 0.35; k.tube(m, g, [[0.2, 1.2, 0.6], [0.3, 0.6, 0.75], [0.15, 0.0, 0.65]], [0.07, 0.07, 0.06], 8); for (let i = 0; i < 3; i++) k.ring(m, g, 0.24, 1.0 - i * 0.12, 0.68, 0.17, 0.06, 12); on(g); } }),
  magpie: M({ model: 'mo_Pigeon', tall: 2.0, hover: 0.35, shine: 0.6, colors: { Pigeon_Secondary: 0x3a3a48, Wings: 0x9ac8ff }, extra: (k, on) => { const g = g0(); const brass = k.mat(0xd8a840, { shine: 0.8 }); k.lathe(brass, g, [[0.001, 3.6], [0.2, 3.55], [0.32, 3.3], [0.4, 2.95], [0.62, 2.75], [0.55, 2.75]], 20); k.ring(brass, g, 0, 3.68, 0, 0.2, 0.06, 14).rotation.x = PI / 2; k.ball(k.mat(0xf4f4fa), g, 0, 1.35, 0.42, 0.5, 0.42, 0.32); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.6; k.ball(k.mat([0xff6080, 0x70e0ff, 0xffd050, 0x90ff90][i % 4], { shine: 1, glow: 0x202020 }), g, sin(a) * 0.72, 1.55 - cos(a) * 0.18, cos(a) * 0.74, 0.09); } on(g); } }),
  // armour
  hollowarmor: H((t) => swords(t, { tall: 1.3, extras: hollow(0x90d0ff) })),
  warden: H((t) => plate(t, { tall: 2.2, show: ['1H_Sword', 'Round_Shield', 'Helmet', 'Cape'], cape: 0x4a3a2a, extras: hollow(0xffb040) })),
  duskguard: H((t) => plate(t, { tall: 1.35, extras: hollow(0xd080ff) }, 0xb080e0)),
  grimmald: H((t) => swords(t, { tall: 2.3, show: ['2H_Sword', 'Helmet', 'Cape'], cape: 0x5a1a4a, rim: 0xb070ff, extras: both(hollow(0xff50a0), (k, on) => wear.horns(k, on, 0x8a80a0, 1.4)) })),
  duskblade: H((t) => swords(t, { tall: 1.3, show: ['1H_Sword', '1H_Sword_Offhand', 'Helmet'], style: 'dagger', extras: hollow(0xd080ff) })),
  hoarknight: H((t) => plate(t, { tall: 1.35, extras: hollow(0x80f0ff) })),
  bellwraith: H((t) => plate(t, { tall: 1.35, extras: both(hollow(0xffe080), (k, on) => { const g = g0(); k.lathe(k.mat(0xd8a840, { shine: 0.8 }), g, [[0.001, 2.75], [0.18, 2.7], [0.32, 2.45], [0.44, 2.15], [0.72, 1.95], [0.62, 1.93]], 22); on(g, 'head'); }) })),
  silverguard: H((t) => plate(t, { tall: 1.35, shine: 7, extras: hollow(0xffffff) }, 0xe8f0ff)),
  glassknight: H((t) => plate(t, { tall: 1.35, shine: 8, extras: hollow(0xe0fff8) }, 0xe0fff8), { alpha: 0.86 }),
  forgeguard: H((t) => swords(t, { tall: 1.45, show: ['Helmet'], extras: both(hollow(0xff8030), (k, _on, c) => hold.hammer(k, c)) })),
  weepingsuit: H((t) => swords(t, { tall: 2.2, extras: both(hollow(0x4080ff), (k, on) => { const g = g0(); const m = k.mat(0x3a6ae0); for (let i = 0; i < 5; i++) k.ball(m, g, 0, 2.6 - i * 0.04, 0.05 - i * 0.14, 0.09, 0.2, 0.15, 8); const w = k.mat(0x182040, { shine: 0.9 }); for (const s of [-1, 1]) k.tube(w, g, [[s * 0.17, 1.5, 0.54], [s * 0.18, 1.3, 0.56], [s * 0.16, 1.05, 0.55]], [0.03, 0.035, 0.012], 6); on(g, 'head'); }) })),
  gaunt: H((t) => swords(t, { tall: 2.2, wide: 0.85, show: ['Helmet'], extras: both(hollow(0xc090ff), (k, _on, c) => halberd(k, c)) })),
  grim: H((t) => plate(t, { tall: 1.7, wide: 1.35, show: ['Helmet', 'Round_Shield'], style: 'mace', extras: both(hollow(0xffa040), (k, _on, c) => hold.lantern(k, c, 0xff8030, 'handslot.r')) })),
  oathglass: H((t) => swords(t, { tall: 2.3, shine: 8, show: ['2H_Sword', 'Cape'], cape: 0x8fa8d8, paint: { skin: 0xdce8f8, hair: 0xf0f4ff, eyes: 0x4a70c0 }, extras: both((k, on) => wear.beard(k, on, 0xf0f4ff, 1.1), (k, on) => { const g = g0(); const m = k.mat(0xffe090, { shine: 0.9, glow: 0x604810 }); k.ring(m, g, 0, 0.95, 0.46, 0.34, 0.05).rotation.x = PI / 2; k.ball(m, g, 0, 0.95, 0.46, 0.1, 0.1, 0.05); on(g, 'chest'); }) }, 0xffe090)),
  riderblack: rider,
  keepermorvane: H(() => ({ ...swords(0x3a2a58, { tall: 2.4, rim: 0xb060ff, rimPower: 0.6, show: ['2H_Sword', 'Cape'], cape: 0x2a1040, paint: { skin: 0xd8c8c8, hair: 0xd0d0e0, eyes: 0x8020c0, metal: 0x6a5a80 }, extras: async (k, on, c) => { wear.long(k, on, 0xd0d0e0, 1.2); wear.collar(k, on, 0x6a1a5a); await wear.crown(k, on, 0x2a2038, 0.85); const g = g0(); k.ball(k.mat(0x200818), g, 0, 0.86, 0.42, 0.24, 0.13, 0.08); k.ball(k.mat(0xc040ff, { flat: true }), g, 0, 0.85, 0.455, 0.18, 0.06, 0.05); const tt = k.mat(0xf0e8d8); for (let i = 0; i < 7; i++) { k.cone(tt, g, -0.18 + i * 0.06, 0.96, 0.49, 0.085, 0.045, 0, 5).rotation.x = PI; k.cone(tt, g, -0.18 + i * 0.06, 0.75, 0.49, 0.07, 0.04, 0, 5); } on(g, 'chest'); await hold.lantern(k, c, 0x503060); } }, 0xb080e0) })),
  // the great beast of the wind
  stormwing: M({ model: 'an_Wolf', tall: 2.3, hover: 0.25, rim: 0xb0d8ff, rimPower: 0.5, colors: { Main_Light: 0xe8eefa, Eyes_Black: 0xffe040, Nose: 0xf0b030 }, acts: { idle: { clip: 'Gallop', speed: 0.45 }, walk: { clip: 'Gallop', speed: 0.7 }, cast: { motion: 'rise', ms: 1000 } },
    extra: all(wingsOn(0x5a7ad8, 0xf0f4ff, 3.0, 2.0, 0.55, 'Torso2'), (k, on) => { const g = g0(); const beak = k.mat(0xf0b030, { shine: 0.5 }); k.tube(beak, g, [[0, 2.02, 2.1], [0, 1.98, 2.55], [0, 1.72, 2.78]], [0.22, 0.15, 0.02], 10); const f = k.mat(0xe8eefa); const b = k.mat(0x4a6ad0); for (let i = 0; i < 7; i++) { const c = k.ball(i % 2 ? f : b, g, 0, 2.62 - i * 0.06, 1.75 - i * 0.16, 0.06, 0.34, 0.13, 8); c.rotation.x = -0.7; } on(g); }) }),
  // golems
  irongolem: C(golem({ kind: 'iron' }), 1.75, { raw: 1.02 }),
  crystalgolem: C(golem({ kind: 'crystal' }), 1.75, { raw: 1.02 }),
  icegolem: C(golem({ kind: 'ice' }), 1.75, { raw: 1.02 }),
  thorngolem: C(golem({ kind: 'thorn' }), 1.75, { raw: 1.02 }),
  thornmaw: C(golem({ kind: 'thorn', maw: true, eye: 0xff4060 }), 2.6, { raw: 1.02 }),
  siegegolem: C(golem({ kind: 'iron', gate: true, eye: 0xc060ff }), 1.9, { raw: 1.02 }),
  glasssentinel: C(golem({ kind: 'glass', eye: 0xff80ff }), 2.8, { raw: 1.02 }),
  coralgolem: C(golem({ kind: 'coral', eye: 0x80fff0 }), 1.75, { raw: 1.02 }),
  gaoler: C(golem({ kind: 'iron', gate: true }), 1.85, { raw: 1.02 }),
  slaggolem: C(golem({ kind: 'slag' }), 1.8, { raw: 1.02 }),
  anvilgolem: C(golem({ kind: 'anvil', hammer: true }), 1.75, { raw: 1.05 }),
  slagfather: C(golem({ kind: 'slag', maw: true, chimney: true }), 3.0, { raw: 1.1 }),
  flint: C(golem({ kind: 'anvil', hammer: true, eye: 0x90d0ff }), 2.3, { raw: 1.05 }),
  tinder: C(caged, 2.3, { raw: 1.1 }),
  chainwarden: C(golem({ kind: 'iron', gate: true, eye: 0xff5040, maw: true }), 2.9, { raw: 1.05 }),
  // imps and stone
  gargoyle: M({ model: 'mo_Demon', tall: 1.2, colors: { Black: 0x5a5a66 } }),
  nightgargoyle: M({ model: 'mo_Demon', tall: 1.25, colors: { Black: 0x8a8ab0 } }),
  bellowsimp: M({ model: 'mo_Demon', tall: 1.05, extra: flamesOn([[0, 3.0, -0.1, 0.6]]) }),
  frostimp: M({ model: 'mo_Demon', tall: 1.05, colors: { Black: 0xe0f4ff } }),
  umbraling: M({ model: 'mo_Alien', tall: 1.2, rim: 0xc080ff, colors: { Alien_Secondary: 0xc060ff } }),
  hollowimp: M({ model: 'mo_BlueDemon', tall: 1.1 }),
  // ghosts
  glasswraith: M({ model: 'mo_Ghost', tall: 1.35, hover: 0.25, shine: 1, alpha: 0.8 }),
  moorwraith: M({ model: 'mo_Ghost_Skull', tall: 1.4, hover: 0.25 }),
  drownedkeeper: M({ model: 'mo_Ghost_Skull', tall: 2.6, hover: 0.2, rim: 0x80ffe0, rimPower: 0.7, extra: all(eyesOn(0x80ffe0, 0.25, 2.12, 0.98, 0.11), (k, on) => { const g = g0(); const m = k.mat(0x3a4a50, { shine: 0.5 }); k.cone(m, g, 0.95, 0.6, 0.9, 0.12, 0.5, 0.5, 8); k.cone(k.mat(0xb0ffe0, { flat: true }), g, 0.95, 0.72, 0.9, 0.36, 0.36, 0.36, 8); k.cone(m, g, 0.95, 1.08, 0.9, 0.24, 0.56, 0.08, 8); on(g, 'Head'); }) }),
  bellshade: M({ model: 'mo_Ghost', tall: 2.4, hover: 0.2, rimPower: 0.7, extra: (k, on) => { const g = g0(); k.lathe(k.mat(0xd8a840, { shine: 0.8 }), g, [[0.001, 4.2], [0.25, 4.1], [0.5, 3.7], [0.7, 3.2], [1.05, 2.85], [0.9, 2.85]], 24); on(g); } }),
  hoarwraith: M({ model: 'mo_Ghost_Skull', tall: 2.6, hover: 0.2, rim: 0xc0f0ff, rimPower: 0.8, extra: all(eyesOn(0x60d0ff, 0.25, 2.12, 0.98, 0.11), async (k, on) => { const g = g0(); const m = k.mat(0xb0e8ff, { shine: 1, glow: 0x305868 }); for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; const c = await k.bit('rp_Crystal' + (1 + (i % 5)), g, sin(a) * 0.55, 2.75, cos(a) * 0.2 - 0.1, 0.9 - Math.abs(i - 3) * 0.12, m); c.rotation.z = -a * 0.6; } on(g); }) }),
  wellvoice: M({ model: 'mo_Ghost', tall: 1.4, hover: 0.25, alpha: 0.85, shine: 0.8 }),
  lostface: H((t) => ({ ...FOLK.ghost(), tall: 1.25, paint: { ...FOLK.ghost().paint, cloth: t } })),
  palenurse: H((t) => robed(t, { body: 'Mage', tall: 1.25, spirit: 0.15, hover: 0.15, show: [], paint: { skin: 0xd8dce8, hair: 0x5a5a68, cloth: 0xd8d8e4, cloth2: 0xb03040, eyes: 0x401820 }, extras: (k, on) => { wear.apron(k, on, 0xf0f0f4); wear.cap(k, on, 0xf4f4f8, 0xc02840); } })),
  // dragons
  sootdrake: M({ model: 'mo_Dragon_Evolved', tall: 1.6, hover: 0.3 }),
  pyreclaw: M({ model: 'mo_Dragon_Evolved', tall: 2.7, hover: 0.25, rim: 0xff9050, rimPower: 0.6, colors: { Dragon_Secondary: 0xffa030, Dragon_Horn: 0xf0d8a0 }, extra: all(hornsOn(2.95, 0, 0.45, 0.9, 0x3a2a28), flamesOn([[0, 3.05, -0.1, 0.9], [-0.35, 2.85, -0.25, 0.6], [0.35, 2.85, -0.25, 0.6]])) }),
  wyrm: C(serpent({ wings: true, eye: 0xff60c0 }), 2.8, { raw: 1.05 }),
  glasswyrm: C(serpent({ glass: true, wings: true, eye: 0xffa030 }), 3.0, { raw: 1.05 }),
  rockworm: C(serpent({ worm: true }), 2.6, { raw: 1.05 }),
  ironjaw: C(serpent({ worm: true, iron: true, eye: 0xff5040 }), 2.7, { raw: 1.05 }),
  slagworm: C(serpent({ worm: true, lava: true }), 1.8, { raw: 1.05 }),
  // eyes
  gloamheart: C(eyeball({ boss: true, spikes: 0xfff0ff }), 2.7, { hover: 0.25, raw: 1.25 }),
  gazer: C(eyeball({ frame: true }), 1.2, { hover: 0.25, raw: 1.1 }),
  // outlaws and captains
  hexer: H((t) => robed(t, { tall: 1.2, paint: { skin: 0xe0b090 }, extras: (k, _on, c) => hold.staff(k, c, 0x4a3a30, 0xff70d0) })),
  merrow: H((t) => pirate(t, { tall: 1.9, show: ['1H_Sword', 'Cape'], body: 'Rogue', cape: 0x6a1a20, extras: (k, on, c) => { wear.tricorn(k, on, 0x2a2028, 0xf0c050); wear.beard(k, on, 0x8a3a1a, 1.3); hold.sabre(k, c); } })),
  gristle: H((t) => pirate(t, { tall: 2.0, wide: 1.2, body: 'Barbarian', extras: (k, on, c) => { wear.tricorn(k, on, 0x2a3a38, 0xc0b080); wear.beard(k, on, 0x4a6a5a, 1.7); hold.sabre(k, c); }, paint: { skin: 0x9ac0a8 } })),
  nettleguard: H((t) => pirate(t, { tall: 1.25, extras: (k, on, c) => { wear.bandana(k, on, 0x2a4a7a); hold.sabre(k, c); } })),
  gullcutthroat: H((t) => pirate(t, { tall: 1.25, show: ['Knife', 'Knife_Offhand'], style: 'dagger' })),
  cutthroat: H((t) => pirate(t, { tall: 1.2, show: ['Knife', 'Knife_Offhand'], style: 'dagger' })),
  nettle: H((t) => pirate(t, { tall: 2.0, wide: 1.25, body: 'Barbarian', show: ['Cape'], cape: dark(t, 0.2), paint: { cloth: t, cloth2: 0xf0e0b0 }, extras: (k, on, c) => { wear.tricorn(k, on, 0x2a4a28, 0xf0d060); const g = g0(); const m = k.mat(0xe0c060, { shine: 0.8 }); for (const s of [-1, 1]) k.ring(m, g, s * 0.2, 1.54, 0.52, 0.27, 0.035, 18).rotation.x = PI / 2; k.box(m, g, 0, 1.55, 0.53, 0.12, 0.03, 0.03); on(g, 'head'); hold.sabre(k, c); } })),
  shadowmage: H((t) => robed(t, { tall: 1.25, extras: (k, on) => { wear.glowEyes(k, on, 0x90e0ff); const g = g0(); k.box(k.mat(0x4a2a5a), g, 0, 0.9, 0.85, 0.5, 0.05, 0.36).rotation.x = -0.5; k.box(k.mat(0xf0e8d0, { glow: 0x504070 }), g, 0, 0.93, 0.87, 0.44, 0.05, 0.32).rotation.x = -0.5; on(g, 'chest'); } })),
  sable: H(() => ({ ...sable(0x2a2030, true, 1.9), rimPower: 0.5 })),
  morvane: H(() => morvane(0x5a2070, 2.2)),
  morvane_gate: H(() => morvane(0x5a2070, 2.2)),
  morvaneshadow: H(() => ({ ...morvane(0x3a1860, 2.8), rim: 0xb050ff, rimPower: 1.1, paint: { skin: 0x181024, cloth: 0x281844, cloth2: 0x5a2090, leather: 0x281844, pants: 0x181024, metal: 0x8a50e0, eyes: 0x100818, hair: 0x100818 }, cape: 0x1c1030 })),
  silverkael: H(() => silver('kael')),
  silverlyra: H(() => silver('lyra')),
  silvertobin: H(() => silver('tobin')),
  silvervex: H(() => silver('vex')),
  // beasts of the later chapters
  rimehorn: M({ model: 'mo_Yeti', tall: 2.8, rim: 0xd0f0ff, rimPower: 0.5, colors: { Yeti_Secondary: 0x5a90c0 }, extra: hornsOn(2.12, 0.05, 0.3, 0.95, 0x8ad0f0) }),
  murkmother: C(kraken(), 2.7, { raw: 1.05 }),
  glassstag: M({ model: 'an_Stag', tall: 1.8, shine: 1, colors: { Material: 0x7ac8b8, 'Material.001': 0x3a8a80, 'Material.003': 0xc8f4ec, 'Material.010': 0xffd0a0 }, glow: 0x0c2824 }),
  mirrorqueen: H((t) => robed(t, { body: 'Mage', tall: 2.4, shine: 5, show: ['Cape'], cape: 0xa8b8f0, rim: 0xffffff, rimPower: 0.6, paint: { skin: 0xe8f0ff, hair: 0xe8ecff, cloth: 0xb8a8e8, cloth2: 0xf0f0ff, trim: 0xffffff, eyes: 0x6040c0 }, extras: async (k, on) => { wear.long(k, on, 0xf0f0ff, 1.5); await wear.crown(k, on, 0xf0e8ff, 0.95); const o = orbit(k, on, 0xd8e8ff, 6, 1.35, 1.0); ticks.set(k, o); } })),
  fallenspark: C(shard({ star: true }), 2.5, { hover: 0.4, raw: 1.05, rim: 0xffffff }),
  palechoir: C(choir, 2.3),
  gaffersfolly: C(jar, 2.6),
  oldbellows: M({ model: 'an_Bull', tall: 2.1, colors: { Main: 0x8a4a3a, Main_Light: 0x5a3028, Muzzle: 0xc08070, Horns: 0xf0e4cc, Eye_Black: 0xffb030, Eye_White: 0xffb030 }, extra: all((k, on) => { const g = g0(); const br = k.mat(0xa04a34); const dk = k.mat(0x6a3024); k.cone(br, g, 0, 3.6, -0.3, 1.7, 1.15, 0.9, 4).rotation.y = PI / 4; for (let i = 0; i < 4; i++) k.cone(dk, g, 0, 3.75 + i * 0.4, -0.3, 0.07, 1.16 - i * 0.05, 1.16 - i * 0.05, 4).rotation.y = PI / 4; k.cone(dk, g, 0, 5.25, -0.3, 0.2, 1.1, 1.1, 4).rotation.y = PI / 4; on(g, 'Torso2'); const h = g0(); const tk = k.mat(0xf4ecd8, { shine: 0.5 }); for (const s of [-1, 1]) k.tube(tk, h, [[s * 0.35, 2.5, 4.2], [s * 0.62, 2.7, 4.6], [s * 0.6, 3.2, 4.75]], [0.14, 0.11, 0.02], 8); on(h); }, flamesOn([[0, 5.4, -0.3, 1.5, 'Torso2']])) }),
  // Vesperholt
  scarecrow: H((t) => Look({ body: 'Rogue', tall: 1.25, style: 'mace', paint: { skin: 0xc8a468, hair: 0xe0c060, cloth: lift(t), cloth2: 0xb08040, pants: 0x5a4a3a, leather: 0xb09050 }, extras: straw })),
  grooms: H((t) => Look({ body: 'Rogue', tall: 1.3, style: 'mace', paint: { skin: 0xa8b0a8, hair: 0x282428, cloth: lift(t, 50), cloth2: 0xe8e8e8, pants: 0x282830, leather: 0x201c20, eyes: 0x902020 }, extras: (k, on) => { wear.topHat(k, on, 0x2a2830, 0x7a3040); wear.glowEyes(k, on, 0xb0ff90); } })),
  dustmaid: H((t) => robed(t, { body: 'Mage', tall: 1.2, hover: 0.12, show: [], spirit: 0.12, paint: { skin: 0xc8ccdc, hair: 0x6a6a80, cloth: lift(t), cloth2: 0xe8ecf4, eyes: 0x202840 }, extras: (k, on, c) => { wear.apron(k, on, 0xf0f0f6); wear.cap(k, on, 0xf0f0f6); hold.duster(k, c); } })),
  wray: H((t) => robed(t, { body: 'Mage', tall: 2.1, hover: 0.12, show: ['Cape'], cape: 0x201a2c, rim: 0x80b0ff, rimPower: 0.6, paint: { skin: 0xb8bcd0, hair: 0x4a465a, cloth: lift(t), cloth2: 0xd8d8e8, eyes: 0x3060c0 }, extras: (k, on, c) => { wear.bun(k, on, 0x6a6680); wear.apron(k, on, 0xe0e0ec); wear.collar(k, on, 0xd8d8e8); hold.candles(k, c, 0x60a0ff); const g = g0(); const m = k.mat(0xc0a050, { shine: 0.7 }); k.ring(m, g, 0.34, 0.5, 0.42, 0.22, 0.03, 14).rotation.x = PI / 2; on(g, 'hips'); } })),
  paintedlord: H((t) => Look({ body: 'Rogue', tall: 2.0, style: 'sword', show: ['1H_Sword', 'Cape'], cape: dark(t, 0.2), paint: { skin: 0xe8c8a8, hair: 0x3a2a28, cloth: lift(t), cloth2: 0xe8c060, pants: 0xe8e0d0, leather: 0x2a2028, metal: 0xe8c060 }, extras: (k, on, c) => { frameBehind(k, on, 0x3a2c24); hold.sabre(k, c); } })),
  paintedlady: H((t) => Look({ body: 'Mage', tall: 2.0, style: 'staff', paint: { skin: 0xf0d8c8, hair: 0x7a3a28, cloth: lift(t), cloth2: 0xe8c060, trim: 0xf0e0e8, pants: 0x4a2030, metal: 0xe8c060 }, extras: (k, on, c) => { frameBehind(k, on, 0x2c2438); wear.bun(k, on, 0x8a4a30); hold.fan(k, c); const g = g0(); const m = k.mat(lift(t), { shine: 0.8 }); k.lathe(m, g, [[0.36, 0.72], [0.5, 0.5], [0.78, 0.12], [0.86, 0.02]], 22); on(g, 'hips'); } })),
  inkboundcodex: C(book, 2.4, { hover: 0.2, raw: 1 }),
  briarheart: C(briar, 2.6, { raw: 1.05 }),
  firstkeeper: S({ body: 'Mage', tall: 2.4, eye: 0xffe080, cloak: 0x5a48a0, show: /Hood|Cloak|Robe|Cape/, style: 'staff', extra: async (k, on, c) => { discBehind(k, on, 0xf0c850, 1.35, 1.05); await wear.crown(k, on, 0xf0c040, 0.9, 2.1); hold.staff(k, c, 0xd8b050, 0xffe080); hold.bell(k, c); } }),
  // Duskhold
  lampeater: C(maw, 2.7, { raw: 0.95 }),
  stoppedhour: C(clock({ tower: true }), 3.1, { raw: 1.15 }),
  answerer: C(well, 2.8, { raw: 1.05 }),
  gatebreaker: M({ model: 'an_Bull', tall: 2.3, shine: 0.4, colors: { Main: 0x7a5a48, Main_Light: 0x4a3a34, Horns: 0x9a9aa8, Muzzle: 0x6a6a78, Eye_Black: 0xff6030, Eye_White: 0xff6030 }, extra: (k, on) => { const h = g0(); const ir = k.mat(0x7a7a88, { shine: 0.7 }); const d = k.mat(0x4a4a56, { shine: 0.6 }); const c = k.cone(ir, h, 0, 2.9, 4.0, 1.5, 1.5, 0.95, 12); c.rotation.x = PI / 2; k.ring(d, h, 0, 2.9, 4.2, 1.5, 0.2, 20).rotation.x = PI / 2; k.ring(d, h, 0, 2.9, 5.2, 1.15, 0.18, 20).rotation.x = PI / 2; on(h); const g = g0(); for (let i = 0; i < 5; i++) { const p = k.rock(d, g, 0, 4.3 - i * 0.05, 1.8 - i * 0.85, 0.75, i, 0.18); p.scaling.y = 0.32; } const s = k.mat(0xff6a20, { flat: true }); for (let i = 0; i < 4; i++) k.box(s, g, 0, 4.25, 1.38 - i * 0.85, 1.0, 0.16, 0.08); on(g, 'Torso2'); } }),
  sootmother: H((t) => robed(t, { body: 'Mage', tall: 2.4, show: [], paint: { skin: 0x4a3034, hair: 0x201c24, cloth: lift(t, 48), cloth2: 0xff8030, eyes: 0xffb040 }, extras: (k, on, c) => { const g = g0(); const m = k.mat(lift(t, 50)); const m2 = k.mat(lift(dark(t, 0.2), 40)); k.lathe(m, g, [[0.3, 0.75], [0.6, 0.5], [0.9, 0.2], [1.0, 0.02]], 14); k.lathe(m2, g, [[0.3, 0.85], [0.5, 0.65], [0.7, 0.42], [0.68, 0.4]], 14); const e = k.mat(0xffb040, { flat: true }); for (let i = 0; i < 9; i++) for (const s of [-0.05, 0.05]) { const a = (i / 8 - 0.5) * 2.6; k.ball(e, g, sin(a + s) * 0.86, 0.22 + (i % 3) * 0.08, cos(a + s) * (0.86 - (i % 3) * 0.08), 0.028); } on(g, 'hips'); wear.glowEyes(k, on, 0xffa030); wear.bandana(k, on, 0x8a3a2a); hold.broom(k, c, 'handslot.r'); hold.broom(k, c, 'handslot.l'); } })),
};
function halberd(k: Kit, c: Clone) {
  const h = c.root.getDescendants(false, (n) => n.name === 'handslot.r')[0] as B.TransformNode | undefined;
  if (!h) return;
  const g = g0();
  g.parent = h;
  k.tube(k.mat(0x4a3a34), g, [[0, -0.9, 0], [0, 1.5, 0]], [0.045], 8);
  const m = k.mat(0xb8bcd0, { shine: 0.8 });
  k.cone(m, g, 0, 1.5, 0, 0.5, 0.12, 0, 6);
  k.sheet(m, g, [[0.02, 1.02], [0.36, 0.92], [0.46, 1.2], [0.36, 1.46], [0.02, 1.36]]);
  k.sheet(m, g, [[-0.02, 1.1], [-0.3, 1.2], [-0.02, 1.32]]);
}

export async function makeMonster(id: string): Promise<Actor> {
  const e = ENEMIES[id];
  const tint = e?.tint ?? 0x8a8a9a;
  const make = BY_ID[id] ?? BY_ART[e?.art ?? 'slime'] ?? BY_ART.slime;
  return make(tint, id);
}
void LOOKS;
