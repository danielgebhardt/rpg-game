/**
 * Creatures no model pack has, built from smooth primitives and moved by hand: jellies, flames, eyes, golems, crabs, moths, serpents,
 * books, clocks and so on. Each is modelled about 1 unit tall, facing +z, then scaled to its height in tiles.
 */
import { B, hex, scene } from './engine';
import { Fig, type ActMap } from './actorfig';
import { Kit, at01, dark, light, mix, type MatOpts } from './actorparts';
import type { Act } from './types';

type Tick = (t: number, act: Act, k: number, dt: number) => void;
export interface Craft {
  tick?: Tick;
  /** what `recolor` does; gets the usual colour back when nothing is asked for */
  paint?: (tint: number) => void;
  acts?: ActMap;
  radius?: number;
}
export interface CraftOpts {
  tint: number;
  tall: number;
  hover?: number;
  rim?: number;
  rimPower?: number;
  /** height of the finished shape in its own units */
  raw?: number;
  floaty?: boolean;
}
export type Builder = (k: Kit, g: B.TransformNode, tint: number) => Craft | Promise<Craft>;

/** hinges: every node made here may be moved by a tick */
const hinges = new WeakSet<B.Node>();
const node = (parent: B.Node | null, x = 0, y = 0, z = 0) => {
  const n = new B.TransformNode('n', scene);
  hinges.add(n);
  n.parent = parent;
  n.position.set(x, y, z);
  return n;
};
const { sin, cos, PI, abs, max, min, sqrt } = Math;
const bell = (k: number) => sin(PI * k);

export async function craft(build: Builder, o: CraftOpts): Promise<Fig> {
  const k = new Kit();
  const g = new B.TransformNode('craft', scene);
  const c = await build(k, g, o.tint);
  join(k, new Set(), g);
  const s = o.tall / (o.raw ?? 1);
  g.scaling.setAll(s);
  return new Fig({
    meshes: k.meshes, mats: k.mats, body: g, acts: c.acts ?? {}, height: o.tall, radius: (c.radius ?? 0.45) * s, hover: o.hover, floaty: o.floaty,
    rim: o.rim, rimPower: o.rimPower, tick: c.tick, paint: (t) => c.paint?.(t ?? o.tint),
    // skinless meshes are freed with the root; their geometry is not shared
  });
}

/** Kit.finish, knowing which nodes are hinges */
export function join(k: Kit, skeleton: Set<B.Node>, top: B.Node) {
  for (const m of k.meshes) for (let p = m.parent; p; p = p.parent) if (hinges.has(p)) k.live.add(p);
  k.finish(skeleton, top);
}

/** Round cartoon eyes with a glint. */
export function eyes(k: Kit, g: B.Node, y: number, z: number, gap: number, r: number, o: { iris?: number; white?: number; glow?: boolean; angry?: number; lid?: number } = {}) {
  const w = k.mat(o.white ?? 0xeef0f4, o.glow ? { flat: true } : { shine: 0.5 });
  const b = k.mat(o.iris ?? 0x18141f, o.glow ? { flat: true } : { shine: 0.8 });
  const shine = k.mat(0xffffff, { flat: true });
  const lid = o.lid != null ? k.mat(o.lid) : undefined;
  const list: B.TransformNode[] = [];
  for (const s of gap === 0 ? [0] : [-1, 1]) {
    const e = node(g, s * gap, y, z);
    e.rotation.y = s * 0.25;
    k.ball(w, e, 0, 0, 0, r, r * 1.12, r * 0.7);
    k.ball(b, e, 0, 0, r * 0.38, r * 0.56, r * 0.7, r * 0.42);
    k.ball(shine, e, r * 0.2, r * 0.3, r * 0.74, r * 0.16);
    if (lid) {
      const l = k.ball(lid, e, 0, r * 0.62, r * 0.1, r * 1.15, r * 0.62, r * 0.85);
      l.rotation.z = -s * (o.angry ?? 0.35);
    }
    list.push(e);
  }
  return list;
}
const blink = (list: B.TransformNode[], t: number) => {
  const q = (t * 0.31) % 1;
  const s = q > 0.965 ? 0.12 : 1;
  for (const e of list) e.scaling.y = s;
};

/** A tube that can be bent every frame. */
export class Rope {
  mesh: B.Mesh;
  pts: B.Vector3[];
  private rad: (i: number) => number;
  constructor(private k: Kit, mat: B.Material, parent: B.Node | null, public n: number, r: number[], private sides = 10, bumps = 0) {
    this.pts = Array.from({ length: n }, (_, i) => new B.Vector3(0, i * 0.01, i * 0.001));
    this.rad = (i) => at01(r, i / (n - 1)) * (bumps && i % 2 ? 1 + bumps : 1);
    this.mesh = B.MeshBuilder.CreateTube('rope', { path: this.pts, radiusFunction: this.rad, tessellation: this.sides, cap: B.Mesh.CAP_ALL, updatable: true }, scene);
    this.mesh.alwaysSelectAsActiveMesh = true;
    this.k.move(this.k.own(this.mesh, mat, parent));
  }
  set(f: (u: number) => [number, number, number]) {
    this.pts.forEach((p, i) => p.set(...f(i / (this.n - 1))));
    B.MeshBuilder.CreateTube('rope', { path: this.pts, radiusFunction: this.rad, instance: this.mesh });
  }
}
/** Turns `n` to look along the rope at point i. */
function along(n: B.TransformNode, r: Rope, i: number, roll = 0) {
  const a = r.pts[max(0, i - 1)];
  const b = r.pts[min(r.n - 1, i + 1)];
  n.position.copyFrom(r.pts[i]);
  const d = b.subtract(a);
  n.rotation.set(-Math.atan2(d.y, sqrt(d.x * d.x + d.z * d.z)), Math.atan2(d.x, d.z), roll);
}

// ------------------------------------------------------------------ small creatures

/** A jelly with a core, bubbles and a face. */
export const jelly = (o: { topper?: 'leaf' | 'flame' | 'crown' | 'salt' | 'none' | 'eyes'; dark?: boolean } = {}): Builder => async (k, g, tint) => {
  const b = node(g);
  const skin = k.mat(tint, { alpha: 0.8, shine: 0.9, glow: dark(tint, 0.72) });
  skin.specularPower = 90;
  skin.needDepthPrePass = true;
  const under = k.mat(dark(tint, 0.4), { alpha: 0.85, shine: 0.4 });
  const core = k.mat(light(tint, 0.35), { glow: dark(tint, 0.35) });
  k.ball(core, b, 0, 0.34, -0.08, 0.24, 0.2, 0.22);
  for (let i = 0; i < 6; i++) k.ball(core, b, sin(i * 2.4) * 0.3, 0.18 + (i % 3) * 0.17, cos(i * 2.4) * 0.2 - 0.05, 0.035 + (i % 2) * 0.02, undefined, undefined, 8);
  const body = k.lathe(skin, b, [[0.001, 0.8], [0.13, 0.78], [0.3, 0.69], [0.43, 0.5], [0.52, 0.27], [0.56, 0.1], [0.5, 0.01], [0.001, 0]], 28);
  body.scaling.z = 0.92;
  k.ball(under, b, 0, 0.04, 0, 0.52, 0.05, 0.48);
  const gl = k.mat(0xffffff, { flat: true, alpha: 0.75 });
  const h1 = k.ball(gl, b, -0.2, 0.62, 0.27, 0.075, 0.04, 0.03);
  h1.rotation.set(-0.5, -0.5, 0.5);
  k.ball(gl, b, -0.31, 0.5, 0.31, 0.025);
  const e = o.topper === 'eyes'
    ? [[0, 0.5, 0.36, 0.1], [-0.2, 0.36, 0.42, 0.07], [0.2, 0.38, 0.41, 0.08], [-0.11, 0.22, 0.5, 0.05], [0.13, 0.2, 0.5, 0.055], [0.3, 0.24, 0.4, 0.04], [-0.3, 0.22, 0.41, 0.045]].flatMap(([x, y, z, r]) => { const n = node(b, x, 0, 0); return eyes(k, n, y, z, 0, r, { glow: true, white: 0xe0c0ff, iris: 0x401060 }); })
    : eyes(k, b, 0.38, 0.45, 0.17, 0.095, o.dark ? { glow: true, white: 0xfff0c0, iris: 0x601030, lid: dark(tint, 0.25), angry: 0.45 } : {});
  if (o.topper !== 'eyes') {
    const mouth = k.mat(dark(tint, 0.75));
    k.tube(mouth, b, [[-0.09, 0.235, 0.515], [0, 0.2, 0.535], [0.09, 0.235, 0.515]], [0.008, 0.02, 0.008], 6);
  }
  const top = node(b, 0, 0.78, 0);
  if (o.topper === 'leaf') {
    const lf = k.mat(0x6fc04a, { glow: 0x102808 });
    k.tube(lf, top, [[0, -0.03, 0], [0.01, 0.08, 0], [0.03, 0.14, 0]], [0.018, 0.014]);
    for (const s of [-1, 1]) {
      const l = k.ball(lf, top, s * 0.11, 0.17, 0, 0.12, 0.02, 0.06, 10);
      l.rotation.z = s * 0.45;
    }
  }
  if (o.topper === 'salt') for (let i = 0; i < 6; i++) { const c = k.cone(k.mat(0xeaf6ff, { shine: 0.7 }), b, sin(i * 1.3) * 0.26, 0.6 - (i % 3) * 0.06, cos(i * 1.3) * 0.2 - 0.12, 0.2, 0.1, 0, 5); c.rotation.set(cos(i * 1.3) * 0.6, 0, -sin(i * 1.3) * 0.8); }
  let fl: Tick | undefined;
  if (o.topper === 'flame') fl = flame(k, top, 0, -0.05, 0, 0.34, 0xff8a20, 0xffe080);
  if (o.topper === 'crown') await k.bit('rp_Crown', top, 0, -0.06, 0, 0.4, 0xf0c040, { shine: 0.5 });
  return {
    radius: 0.55,
    paint: (c) => { skin.diffuseColor = hex(c); core.diffuseColor = hex(light(c, 0.35)); under.diffuseColor = hex(dark(c, 0.4)); },
    tick(t, act, q, dt) {
      const walk = act === 'walk' || act === 'run';
      const s = act === 'attack' || act === 'attack2' ? (q < 0.3 ? -0.22 * (q / 0.3) : 0.25 * bell((q - 0.3) / 0.7)) : act === 'hurt' ? -0.25 * bell(q) : walk ? 0.13 * sin(t * 9) : 0.045 * sin(t * 2.6);
      b.scaling.set(1 - s * 0.55, 1 + s, 1 - s * 0.55);
      if (walk) b.position.y = max(0, sin(t * 9)) * 0.12;
      else b.position.y *= 0.8;
      if (act === 'die' || act === 'dead') { const f = act === 'dead' ? 1 : q; b.scaling.set(1 + f * 0.5, max(0.12, 1 - f), 1 + f * 0.5); }
      top.rotation.z = sin(t * 2.6) * 0.08;
      blink(e, t);
      fl?.(t, act, q, dt);
    },
    acts: { die: { ms: 700 }, attack: { motion: 'lunge', ms: 560, hit: 0.45 }, hurt: { motion: 'recoil', ms: 380 } },
  };
};

/** Nested flickering flames; returns its tick. */
export function flame(k: Kit, parent: B.Node, x: number, y: number, z: number, h: number, outer: number, inner: number, layers = 3): Tick {
  const g = node(parent, x, y, z);
  const parts: B.Mesh[] = [];
  for (let i = 0; i < layers; i++) {
    const q = i / max(1, layers - 1);
    const m = k.mat(mix(outer, inner, q), { flat: true, alpha: i === layers - 1 ? 0.95 : 0.42 });
    const s = 1 - q * 0.52;
    const f = k.lathe(m, g, [[0.001, 1], [0.05, 0.86], [0.16, 0.6], [0.27, 0.34], [0.28, 0.17], [0.18, 0.04], [0.001, 0]].map(([a, b]) => [a * h * s, b * h * (0.45 + s * 0.55)]), 14);
    f.position.y = q * 0.04 * h;
    f.alphaIndex = i;
    parts.push(k.move(f));
  }
  return (t) => parts.forEach((p, i) => {
    p.scaling.set(1 + sin(t * 11 + i * 2) * 0.08, 1 + sin(t * 8.3 + i * 1.7) * 0.13, 1 + cos(t * 9.7 + i) * 0.08);
    p.rotation.set(sin(t * 5 + i) * 0.1, t * (1 + i), cos(t * 6.1 + i * 2) * 0.1);
  });
}

export const wisp = (o: { cage?: boolean; face?: boolean; core?: number; ice?: boolean } = {}): Builder => (k, g, tint) => {
  const b = node(g, 0, 0.5, 0);
  const fl = flame(k, b, 0, -0.34, 0, 0.95, tint, o.core ?? light(tint, 0.75), 4);
  const face = node(b, 0, -0.08, 0.2);
  const d = k.mat(0x181020, { flat: true });
  const es = [-1, 1].map((s) => { const e = k.ball(d, face, s * 0.085, 0, 0, 0.035, 0.07, 0.02); e.rotation.z = s * 0.2; return k.move(e); });
  k.ball(d, face, 0, -0.09, 0.0, 0.03, 0.022, 0.02);
  const sparks = Array.from({ length: 5 }, (_, i) => k.move(k.ball(k.mat(light(tint, 0.5), { flat: true }), b, 0, 0, 0, 0.022 + (i % 2) * 0.012, undefined, undefined, 6)));
  if (o.cage) {
    const m = k.mat(0x4a4048, { shine: 0.5 });
    const c = node(b, 0, -0.03, 0);
    k.cone(m, c, 0, 0.42, 0, 0.2, 0.62, 0.12, 6);
    k.ring(m, c, 0, 0.7, 0, 0.16, 0.03);
    k.cone(m, c, 0, -0.48, 0, 0.08, 0.5, 0.6, 6);
    for (let i = 0; i < 6; i++) k.tube(m, c, [[sin(i * PI / 3) * 0.27, -0.42, cos(i * PI / 3) * 0.27], [sin(i * PI / 3) * 0.29, 0.43, cos(i * PI / 3) * 0.29]], [0.018], 6);
  }
  return {
    radius: 0.35,
    tick(t, act, q, dt) {
      fl(t, act, q, dt);
      sparks.forEach((s, i) => { const a = t * (0.9 + i * 0.13) + i * 1.26; s.position.set(cos(a) * 0.42, sin(t * 1.7 + i * 2) * 0.3, sin(a) * 0.42); });
      const cast = act === 'cast' || act === 'castLong' || act === 'attack' ? bell(q) : 0;
      b.scaling.setAll(1 + cast * 0.3);
      es.forEach((e) => (e.scaling.y = (t * 0.27) % 1 > 0.96 ? 0.01 : 0.07));
    },
  };
};

export const eyeball = (o: { boss?: boolean; frame?: boolean; spikes?: number } = {}): Builder => (k, g, tint) => {
  const b = node(g, 0, 0.6, 0);
  const ball = node(b);
  k.ball(k.mat(0xf0e8ec, { shine: 0.8 }), ball, 0, 0, 0, 0.36, 0.36, 0.36, 24);
  const vein = k.mat(0xd87080);
  for (let i = 0; i < 9; i++) { const a = i * 0.7; k.tube(vein, ball, [0.55, 0.8, 1.15].map((r, j) => [sin(a + j * 0.09) * sin(r) * 0.362, cos(a + j * 0.09) * sin(r) * 0.362, cos(r) * 0.362]), [0.004, 0.009], 5); }
  const iris = k.mat(tint, { shine: 0.9, glow: dark(tint, 0.35) });
  k.ball(iris, ball, 0, 0, 0.15, 0.245, 0.245, 0.235, 20);
  k.ball(k.mat(light(tint, 0.5), { glow: dark(tint, 0.2) }), ball, 0, 0, 0.19, 0.17, 0.17, 0.205, 16);
  k.ball(k.mat(0x0c0812, { shine: 0.9 }), ball, 0, 0, 0.23, 0.065, 0.13, 0.175, 16);
  k.ball(k.mat(0xffffff, { flat: true }), ball, 0.08, 0.1, 0.375, 0.03);
  const skin = k.mat(mix(tint, 0x302038, 0.35), { shine: 0.25 });
  const lids = [1, -1].map((s) => {
    const p = node(b);
    const l = k.own(B.MeshBuilder.CreateSphere('lid', { diameter: 0.8, segments: 16, slice: 0.5, sideOrientation: B.Mesh.DOUBLESIDE }, scene), skin, p);
    if (s < 0) l.rotation.z = PI;
    return p;
  });
  const back = k.ball(skin, b, 0, 0, -0.08, 0.385, 0.385, 0.35, 18);
  back.scaling.z = 0.34;
  const ropes = Array.from({ length: o.boss ? 9 : 6 }, (_, i) => new Rope(k, skin, b, 9, [0.055, 0.04, 0.012], 7));
  const horn = k.mat(o.spikes ?? light(tint, 0.6), { shine: 0.4 });
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.4; const c = k.cone(horn, b, sin(a) * 0.36, cos(a) * 0.36, -0.1, 0.16, 0.08); c.rotation.set(-0.35, 0, -a); }
  let stalks: B.TransformNode[] = [];
  if (o.boss) stalks = [-1, 1, -0.5, 0.5].map((s, i) => { const n = node(b, s * 0.36, 0.24, -0.05); n.rotation.z = -s * 0.9; k.tube(skin, n, [[0, 0, 0], [0.03, 0.18, 0], [0, 0.34, 0.05]], [0.045, 0.03]); const e = node(n, 0, 0.38, 0.05); k.ball(k.mat(0xfff4f0, { shine: 0.7 }), e, 0, 0, 0, 0.075); k.ball(k.mat([0xff5060, 0x50c0ff, 0xffd050, 0x80f080][i], { flat: true }), e, 0, 0, 0.045, 0.045); return n; });
  if (o.frame) {
    const m = k.mat(0xd0a040, { shine: 0.6 });
    for (const [x, y, w, h] of [[0, 0.5, 1.05, 0.1], [0, -0.5, 1.05, 0.1], [0.5, 0, 0.1, 1.05], [-0.5, 0, 0.1, 1.05]]) k.box(m, b, x, y, -0.02, w, h, 0.12);
    for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.ball(m, b, x * 0.5, y * 0.5, 0, 0.09);
    k.box(k.mat(0x2a2030), b, 0, 0, -0.12, 0.95, 0.95, 0.04);
  }
  return {
    radius: 0.42,
    paint: (c) => { iris.diffuseColor = hex(c); skin.diffuseColor = hex(mix(c, 0x302038, 0.35)); },
    tick(t, act, q) {
      const sh = act === 'hurt' ? bell(q) : act === 'defend' ? 0.75 : act === 'die' ? q : act === 'dead' || act === 'sleep' ? 1 : (t * 0.23) % 1 > 0.96 ? 1 : 0;
      const wide = act === 'cast' || act === 'castLong' || act === 'attack' ? bell(q) * 0.35 : 0;
      const open = 0.95 + sin(t * 1.3) * 0.05 + wide;
      const a = open * (1 - sh);
      lids[0].rotation.x = -a;
      lids[1].rotation.x = a;
      ball.rotation.set(sin(t * 0.7) * 0.18, sin(t * 0.53) * 0.22 * (1 - bell(q)), 0);
      ropes.forEach((r, i) => { const an = (i / ropes.length) * PI * 2; const L = o.boss ? 0.62 : 0.46; r.set((u) => [cos(an) * (0.2 + u * 0.13) + sin(t * 2.4 + i + u * 3) * 0.07 * u, -0.26 - u * L, sin(an) * (0.2 + u * 0.1) - 0.05 + cos(t * 2 + i * 2 + u * 3) * 0.07 * u]); });
      stalks.forEach((s, i) => { s.rotation.x = sin(t * 1.7 + i) * 0.2; });
    },
  };
};

// ------------------------------------------------------------------ golems

export interface GolemOpts {
  kind?: 'rock' | 'iron' | 'crystal' | 'thorn' | 'ice' | 'coral' | 'slag' | 'anvil' | 'glass';
  eye?: number;
  hammer?: boolean;
  chimney?: boolean;
  maw?: boolean;
  gate?: boolean;
}
export const golem = (o: GolemOpts = {}): Builder => async (k, g, tint) => {
  const kind = o.kind ?? 'rock';
  const glassy = kind === 'crystal' || kind === 'ice' || kind === 'glass';
  const metal = kind === 'iron' || kind === 'anvil';
  const mo: MatOpts = glassy ? { shine: 0.7, alpha: 0.92, glow: dark(tint, 0.85) } : { shine: metal ? 0.55 : 0.08 };
  const skin = kind === 'slag' ? mix(dark(tint, 0.62), 0x3a3034, 0.4) : tint;
  const m = k.mat(skin, mo);
  const m2 = k.mat(kind === 'slag' ? dark(skin, 0.3) : metal ? dark(tint, 0.35) : light(tint, 0.18), mo);
  const eye = o.eye ?? (kind === 'slag' ? 0xffd060 : glassy ? 0xffffff : 0xffb040);
  const glow = k.mat(eye, { flat: true });
  const seam = k.mat(kind === 'slag' ? 0xff6a18 : eye, { flat: true });
  const chunk = (p: B.Node, x: number, y: number, z: number, r: number, seed: number, mat = m) => (metal ? k.ball(mat, p, x, y, z, r, r, r, 14) : k.rock(mat, p, x, y, z, r, seed, glassy ? 0.32 : 0.24));
  const body = node(g, 0, 0.5, 0);
  chunk(body, 0, 0.12, 0, 0.27, 1).scaling.set(0.33, 0.27, 0.25);
  chunk(body, 0, -0.1, 0, 0.19, 2, m2).scaling.set(0.22, 0.16, 0.18);
  const head = node(body, 0, 0.36, 0.1);
  chunk(head, 0, 0.03, 0, 0.13, 5).scaling.set(0.14, 0.12, 0.13);
  for (const s of [-1, 1]) k.ball(glow, head, s * 0.055, 0.04, 0.125, 0.024, 0.018, 0.02);
  chunk(head, 0, 0.09, 0.07, 0.1, 9, m2).scaling.set(0.13, 0.035, 0.08);
  const arms = [-1, 1].map((s) => {
    const a = node(body, s * 0.34, 0.24, 0);
    chunk(a, 0, 0, 0, 0.125, 3 + s, m2);
    chunk(a, s * 0.05, -0.18, 0.02, 0.085, 4 + s);
    const f = node(a, s * 0.06, -0.36, 0.06);
    chunk(f, 0, 0, 0, 0.14, 6 + s, m).scaling.set(0.13, 0.15, 0.14);
    if (o.hammer && s > 0) {
      k.tube(k.mat(0x6a4a34), f, [[0, -0.1, 0], [0, 0.1, 0.28], [0, 0.2, 0.44]], [0.025], 8);
      const h = k.box(k.mat(0x9aa0b0, { shine: 0.7 }), f, 0, 0.22, 0.5, 0.3, 0.16, 0.16);
      h.rotation.x = 0.35;
    }
    return a;
  });
  const legs = [-1, 1].map((s) => {
    const l = node(g, s * 0.15, 0.34, 0);
    chunk(l, 0, -0.08, 0, 0.1, 11 + s, m2);
    chunk(l, 0, -0.25, 0.03, 0.12, 13 + s).scaling.set(0.115, 0.09, 0.14);
    return l;
  });
  if (o.maw) {
    const mw = k.mat(0x1a0c08);
    k.ball(mw, body, 0, 0.04, 0.2, 0.17, 0.1, 0.07);
    k.ball(seam, body, 0, 0.0, 0.215, 0.13, 0.05, 0.06);
    for (let i = 0; i < 6; i++) { const c = k.cone(m2, body, -0.13 + i * 0.052, 0.11 - abs(i - 2.5) * 0.012, 0.255, 0.07, 0.04, 0, 6); c.rotation.x = PI; }
  } else {
    k.ball(seam, body, 0, 0.14, 0.235, 0.045, 0.045, 0.03);
    k.ring(m2, body, 0, 0.14, 0.24, 0.13, 0.03).rotation.x = PI / 2;
  }
  if (kind === 'slag') { for (const p of [body, ...arms, ...legs]) { const r = p === body ? 1 : 0.4; for (let i = 0; i < (p === body ? 11 : 4); i++) { const a = i * 1.7 + 0.3; const y = p === body ? 0.32 - i * 0.045 : 0.05 - i * 0.09; k.tube(seam, p, [[sin(a) * 0.36 * r, y, cos(a) * 0.29 * r], [sin(a + 0.25) * 0.365 * r, y - 0.05, cos(a + 0.25) * 0.3 * r], [sin(a + 0.35) * 0.36 * r, y - 0.13, cos(a + 0.35) * 0.29 * r]], [0.006, 0.02, 0.005], 6); } } }
  const fl: Tick[] = [];
  if (o.chimney) for (const [x, h] of [[-0.12, 0.3], [0.12, 0.22]]) { k.cone(m2, body, x, 0.28, -0.16, h, 0.15, 0.11, 9).rotation.x = -0.2; fl.push(flame(k, body, x, 0.26 + h, -0.22, 0.24, 0xff6a18, 0xffe080)); }
  if (glassy) for (let i = 0; i < 9; i++) { const c = await k.bit('rp_Crystal' + (1 + (i % 5)), i % 3 === 0 ? arms[i % 2] : body, i % 3 === 0 ? 0 : -0.24 + ((i * 0.37) % 0.5), i % 3 === 0 ? 0.06 : 0.22, -0.12 - (i % 2) * 0.05, 0.16 + (i % 4) * 0.045, m); c.rotation.set(-0.5, i, (((i * 0.37) % 0.5) - 0.25) * -2); }
  if (kind === 'thorn') {
    const v = k.mat(0x3a5a28); const lf = k.mat(0x6a9a3a); const rose = k.mat(0xc83050);
    for (let i = 0; i < 5; i++) k.tube(v, body, Array.from({ length: 7 }, (_, j) => { const a = i * 1.26 + j * 0.8; return [sin(a) * 0.34, 0.36 - j * 0.09, cos(a) * 0.27]; }), [0.02, 0.026, 0.014], 7);
    for (let i = 0; i < 16; i++) { const a = i * 2.4; const c = k.cone(i % 4 ? lf : v, body, sin(a) * 0.32, 0.33 - (i % 7) * 0.07, cos(a) * 0.26, 0.12, 0.05, 0, 5); c.rotation.set(cos(a) * 1.3, 0, -sin(a) * 1.3); }
    for (let i = 0; i < 4; i++) k.rock(rose, body, sin(i * 1.7) * 0.28, 0.32 - i * 0.05, cos(i * 1.7) * 0.2 + 0.04, 0.05, i, 0.5);
  }
  if (kind === 'coral') { const c2 = k.mat(light(tint, 0.35)); for (let i = 0; i < 9; i++) { const a = i * 2.4; const x = sin(a) * 0.24; const z = cos(a) * 0.14 - 0.08; for (const d of [-0.35, 0.05, 0.4]) k.tube(i % 2 ? m2 : c2, body, [[x, 0.25, z], [x + d * 0.1, 0.38, z], [x + d * 0.35, 0.5 + (i % 3) * 0.03, z]], [0.028, 0.022, 0.028], 7); } }
  if (metal) { const rv = k.mat(light(tint, 0.35), { shine: 0.7 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; k.ball(rv, body, sin(a) * 0.325, 0.1, cos(a) * 0.245, 0.022, undefined, undefined, 6); } k.ring(m2, body, 0, 0.1, 0, 0.6, 0.05).scaling.z = 0.76; }
  if (kind === 'anvil') { const a = k.mat(0x8a90a0, { shine: 0.7 }); k.box(a, head, 0, 0.17, 0, 0.42, 0.09, 0.17); k.cone(a, head, 0.21, 0.17, 0, 0.16, 0.12, 0.01, 10).rotation.z = -PI / 2; }
  if (o.gate) { const im = k.mat(0x2e2e38, { shine: 0.5 }); for (let i = 0; i < 5; i++) k.tube(im, body, [[-0.32 + i * 0.16, -0.3, -0.3], [-0.32 + i * 0.16, 0.62, -0.3]], [0.022], 7); for (const y of [-0.15, 0.2, 0.5]) k.box(im, body, 0, y, -0.3, 0.8, 0.05, 0.05); }
  if (kind === 'rock') { const moss = k.mat(0x6a8a3a); for (let i = 0; i < 4; i++) k.ball(moss, body, -0.18 + i * 0.12, 0.35 + (i % 2) * 0.02, -0.04, 0.09, 0.035, 0.09, 8); }
  return {
    radius: 0.48,
    paint: (c) => { const b = kind === 'slag' ? mix(dark(c, 0.62), 0x3a3034, 0.4) : c; m.diffuseColor = hex(b); m2.diffuseColor = hex(kind === 'slag' ? dark(b, 0.3) : metal ? dark(c, 0.35) : light(c, 0.18)); },
    acts: { attack: { ms: 900, hit: 0.5 }, attack2: { ms: 1000, hit: 0.55 }, cast: { ms: 1000, hit: 0.5 }, die: { ms: 1000 }, hurt: { motion: 'recoil', ms: 380 }, cheer: { motion: 'cheer', ms: 900 } },
    tick(t, act, q, dt) {
      const w = act === 'walk' ? 1 : act === 'run' ? 1.5 : 0;
      const st = sin(t * 6) * 0.45 * w;
      let l = st + sin(t * 1.5) * 0.04;
      let r = -st - sin(t * 1.5) * 0.04;
      let lean = sin(t * 1.5) * 0.015;
      let y = 0.5 + sin(t * 1.5) * 0.008 + abs(sin(t * 6)) * 0.03 * w;
      let fx = 0;
      if (act === 'attack') { const up = q < 0.42 ? q / 0.42 : max(0, 1 - (q - 0.42) / 0.12); const sl = q > 0.42 ? max(0, 1 - abs(q - 0.6) / 0.35) : 0; r = -2.6 * up - 0.9 * sl; lean = -0.12 * up + 0.35 * sl; fx = 0.25 * sl; }
      if (act === 'attack2') { const up = q < 0.46 ? q / 0.46 : max(0, 1 - (q - 0.46) / 0.1); const sl = q > 0.46 ? max(0, 1 - abs(q - 0.62) / 0.35) : 0; l = r = -2.9 * up - 0.7 * sl; lean = -0.2 * up + 0.45 * sl; fx = 0.15 * sl; }
      if (act === 'cast' || act === 'castLong' || act === 'cheer') { l = r = -2.4 * bell(q); lean = -0.12 * bell(q); }
      if (act === 'defend') { l = r = -1.3; lean = 0.1; }
      const f = act === 'dead' ? 1 : act === 'die' ? q * q : 0;
      y -= f * 0.36;
      arms[0].rotation.set(l, 0, -0.08 - f * 0.9);
      arms[1].rotation.set(r, 0, 0.08 + f * 0.9);
      legs[0].rotation.x = -st - f * 1.2;
      legs[1].rotation.x = st - f * 1.2;
      body.rotation.x = lean + f * 0.5;
      body.position.set(0, y, fx);
      head.rotation.set(f * 0.5, sin(t * 0.8) * 0.12, 0);
      seam.alpha = 0.75 + 0.25 * sin(t * 3);
      fl.forEach((a) => a(t, act, q, dt));
    },
  };
};

// ------------------------------------------------------------------ crabs

export const crab = (o: { boss?: boolean; crown?: boolean; moon?: boolean; saw?: boolean } = {}): Builder => async (k, g, tint) => {
  const m = k.mat(tint, { shine: 0.45 });
  const pale = k.mat(light(tint, 0.45), { shine: 0.3 });
  const dk = k.mat(dark(tint, 0.35), { shine: 0.3 });
  const b = node(g, 0, 0.4, 0);
  k.ball(m, b, 0, 0.02, 0, 0.46, 0.27, 0.36, 18);
  k.ball(pale, b, 0, -0.07, 0.03, 0.42, 0.17, 0.34, 16);
  for (let i = 0; i < 9; i++) { const a = i * 2.4; const r = 0.1 + i * 0.03; k.ball(dk, b, sin(a) * r, 0.27 - r * r * 1.7, cos(a) * r * 0.75, 0.05, 0.03, 0.05, 8); }
  if (o.moon) k.ball(k.mat(0xf4f0ff, { flat: true, glow: 0xc8d0ff }), b, 0, 0.27, -0.03, 0.14, 0.09, 0.12);
  if (o.boss) for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.6; const c = k.cone(pale, b, sin(a) * 0.38, 0.1 + cos(a) * 0.09, -0.18, 0.2, 0.09, 0, 7); c.rotation.set(-0.7, 0, -a); }
  const legs: B.TransformNode[] = [];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const l = node(b, s * 0.36, -0.06, -0.18 + i * 0.13);
    l.rotation.y = s * (0.35 - i * 0.3);
    k.tube(dk, l, [[0, 0, 0], [s * 0.17, 0.1, 0], [s * 0.3, -0.06, 0], [s * 0.36, -0.33, 0]], [0.045, 0.04, 0.03, 0.008], 8);
    legs.push(l);
  }
  const claws = [-1, 1].map((s) => {
    const a = node(b, s * 0.34, 0.0, 0.2);
    k.tube(m, a, [[0, 0, 0], [s * 0.16, 0.05, 0.12], [s * 0.12, 0.12, 0.3]], [0.06, 0.05, 0.06], 9);
    const h = node(a, s * 0.1, 0.16, 0.36);
    const big = s > 0 ? 1.2 : 0.95;
    h.scaling.setAll(big);
    k.ball(m, h, 0, 0.02, 0, 0.14, 0.12, 0.17, 14);
    const lower = k.tube(pale, h, [[0, -0.04, 0.1], [0, -0.07, 0.24], [0, 0, 0.38]], [0.075, 0.055, 0.008], 9);
    void lower;
    const up = node(h, 0, 0.06, 0.08);
    k.tube(m, up, [[0, 0, 0], [0, 0.09, 0.14], [0, 0.0, 0.32]], [0.075, 0.06, 0.008], 9);
    if (o.saw) for (let i = 0; i < 4; i++) k.cone(pale, up, 0, 0.09 + (i % 2) * 0.01, 0.04 + i * 0.06, 0.07, 0.05, 0, 5);
    return { a, up };
  });
  const st = node(b, 0, 0.18, 0.28);
  for (const s of [-1, 1]) k.tube(m, st, [[s * 0.1, 0, 0], [s * 0.12, 0.12, 0.03]], [0.025], 7);
  const e = eyes(k, st, 0.17, 0.04, 0.12, 0.075, { lid: tint, angry: 0.4 });
  k.tube(k.mat(dark(tint, 0.7)), b, [[-0.1, -0.02, 0.36], [0, -0.05, 0.375], [0.1, -0.02, 0.36]], [0.01, 0.022, 0.01], 6);
  if (o.crown) await k.bit('rp_Crown', b, 0, 0.24, 0.02, 0.32, 0xf0c040, { shine: 0.7 });
  return {
    radius: 0.55,
    paint: (c) => { m.diffuseColor = hex(c); pale.diffuseColor = hex(light(c, 0.45)); dk.diffuseColor = hex(dark(c, 0.35)); },
    acts: { attack: { ms: 700, hit: 0.5 }, attack2: { ms: 800, hit: 0.5, motion: 'hop' } },
    tick(t, act, q) {
      const w = act === 'walk' || act === 'run' ? 1 : 0.06;
      legs.forEach((l, i) => { l.rotation.z = sin(t * (w === 1 ? 13 : 2) + i * 2.1) * 0.3 * (w === 1 ? 1 : 0.12); });
      const up = act === 'attack' ? (q < 0.45 ? q / 0.45 : max(0, 1 - (q - 0.45) / 0.12)) : 0;
      const out = act === 'attack' && q > 0.4 ? max(0, 1 - abs(q - 0.58) / 0.3) : 0;
      claws.forEach(({ a, up: u }, i) => {
        const s = i ? 1 : -1;
        a.rotation.set(-0.15 - sin(t * 1.9 + i) * 0.08 - up * 0.9 - (act === 'cast' || act === 'castLong' || act === 'cheer' ? bell(q) * 1.1 : 0), act === 'defend' ? -s * 0.9 : -s * (0.12 + out * 0.4), 0);
        a.position.z = 0.2 + out * 0.2;
        u.rotation.x = -0.25 - max(0, sin(t * 2.3 + i * 2)) * 0.25 - up * 0.5 + out * 0.3;
      });
      b.position.set(0, 0.4 + sin(t * 2) * 0.012 - (act === 'dead' ? 0.12 : act === 'die' ? q * 0.12 : 0), out * 0.18);
      blink(e, t);
    },
  };
};

// ------------------------------------------------------------------ winged things

const WING = [[0, 0.02], [0.18, 0.2], [0.42, 0.4], [0.62, 0.42], [0.66, 0.26], [0.5, 0.06], [0.28, -0.06]];
const HIND = [[0, 0], [0.26, -0.03], [0.44, -0.14], [0.46, -0.32], [0.32, -0.42], [0.14, -0.28]];
const FEATHER = [[0, 0.06], [0.25, 0.26], [0.55, 0.36], [0.92, 0.32], [1.02, 0.14], [0.86, 0.1], [0.84, -0.04], [0.66, -0.02], [0.62, -0.16], [0.44, -0.1], [0.38, -0.22], [0.2, -0.12], [0.02, -0.12]];
/** a pair of flapping wings to hang on anything; returns the two hinges */
export function wings(k: Kit, parent: B.Node, kind: 'moth' | 'feather' | 'glass', color: number, color2: number, size = 1) {
  const m = k.mat(color, kind === 'glass' ? { alpha: 0.65, shine: 0.9, glow: dark(color, 0.6), two: true } : { two: true, glow: dark(color, 0.8) });
  const m2 = k.mat(color2, { two: true, glow: dark(color2, 0.75) });
  return [-1, 1].map((s) => {
    const h = node(parent);
    const flip = (o: number[][]) => o.map(([x, y]) => [x * s * size, y * size, 0]);
    if (kind === 'feather' || kind === 'glass') {
      k.sheet(m, h, flip(FEATHER));
      k.sheet(m2, h, flip(FEATHER.map(([x, y]) => [x * 0.68, y * 0.62 + 0.03]))).position.z = 0.015;
      k.sheet(m2, h, flip(FEATHER.map(([x, y]) => [x * 0.68, y * 0.62 + 0.03]))).position.z = -0.015;
      k.tube(m2, h, flip([[0, 0.06], [0.25, 0.26], [0.55, 0.36], [0.92, 0.32]]), [0.035 * size, 0.025 * size, 0.01 * size], 7);
    } else {
      for (const [o, z] of [[WING, 0.01], [HIND, -0.01]] as const) {
        k.sheet(m, h, flip(o as number[][])).position.z = z;
        for (const q of [0.012, -0.012]) k.sheet(m2, h, flip((o as number[][]).map(([x, y]) => [x * 0.55 + 0.2, y * 0.5 + (o === WING ? 0.13 : -0.12)]))).position.z = z + q;
      }
    }
    return h;
  });
}
export const flap = (w: B.TransformNode[], t: number, speed: number, amp: number, rest = 0.25) => w.forEach((h, i) => (h.rotation.y = (i ? -1 : 1) * (rest + sin(t * speed) * amp)));

export const moth = (o: { lantern?: boolean; boss?: boolean } = {}): Builder => (k, g, tint) => {
  const b = node(g, 0, 0.5, 0);
  const fur = k.mat(light(tint, 0.4));
  const m = k.mat(tint);
  k.ball(fur, b, 0, 0.08, 0.04, 0.15, 0.15, 0.14);
  for (let i = 0; i < 10; i++) { const a = i * 0.63; k.ball(fur, b, sin(a) * 0.12, 0.08 + cos(a) * 0.1, 0.08, 0.055, undefined, undefined, 7); }
  for (let i = 0; i < 5; i++) k.ball(i % 2 ? fur : m, b, 0, -0.06 - i * 0.075, -0.02 - i * 0.02, 0.12 - i * 0.016, 0.06, 0.12 - i * 0.016, 10);
  const h = node(b, 0, 0.25, 0.08);
  k.ball(m, h, 0, 0, 0, 0.12, 0.11, 0.11);
  const e = eyes(k, h, 0.01, 0.07, 0.07, 0.058, { white: 0xffe9a0, glow: true, iris: 0x402050 });
  for (const s of [-1, 1]) {
    k.tube(fur, h, [[s * 0.04, 0.08, 0.02], [s * 0.1, 0.24, 0.06], [s * 0.24, 0.32, 0.1]], [0.012, 0.01], 6);
    for (let i = 0; i < 5; i++) for (const q of [-1, 1]) { const c = k.cone(fur, h, s * (0.07 + i * 0.035), 0.16 + i * 0.034, 0.05 + i * 0.01, 0.07, 0.018, 0, 4); c.rotation.z = q * 1.1 - s * 0.7; }
  }
  const w = wings(k, b, 'moth', light(tint, 0.12), light(tint, 0.6), 1.05);
  w.forEach((x) => x.position.set(0, 0.08, -0.06));
  const legs: B.TransformNode[] = [];
  let fl: Tick | undefined;
  if (o.lantern) {
    const iron = k.mat(0x4a3a30, { shine: 0.5 });
    for (const s of [-1, 1]) {
      const l = node(b, s * 0.2, -0.32, 0.1);
      k.tube(iron, l, [[0, 0.3, -0.05], [0, 0.06, 0]], [0.008], 5);
      k.cone(iron, l, 0, 0, 0, 0.07, 0.16, 0.04, 6);
      k.own(B.MeshBuilder.CreateCylinder('g', { height: 0.14, diameter: 0.13, tessellation: 6 }, scene), k.mat(0xffc858, { flat: true }), l).position.y = -0.07;
      k.cone(iron, l, 0, -0.18, 0, 0.04, 0.15, 0.15, 6);
      legs.push(l);
    }
  }
  return {
    radius: 0.55,
    paint: (c) => { m.diffuseColor = hex(c); },
    tick(t, act, q, dt) {
      flap(w, t, act === 'attack' || act === 'cast' ? 22 : 9, 0.55, 0.3);
      b.rotation.x = 0.12 + sin(t * 2) * 0.05;
      legs.forEach((l, i) => (l.rotation.z = sin(t * 2.2 + i) * 0.2));
      blink(e, t);
      fl?.(t, act, q, dt);
    },
  };
};

// ------------------------------------------------------------------ serpents, worms and tentacles

export const serpent = (o: { glass?: boolean; wings?: boolean; worm?: boolean; iron?: boolean; lava?: boolean; eye?: number } = {}): Builder => (k, g, tint) => {
  const mo: MatOpts = o.glass ? { alpha: 0.85, shine: 0.8, glow: dark(tint, 0.82) } : { shine: o.iron ? 0.6 : 0.35 };
  const m = k.mat(tint, mo);
  if (o.glass) m.needDepthPrePass = true;
  const belly = k.mat(light(tint, 0.4), mo);
  const dk = k.mat(dark(tint, 0.45), { shine: 0.4 });
  const N = 34;
  const r = o.worm ? [0.17, 0.18, 0.175, 0.17, 0.16, 0.15] : [0.01, 0.06, 0.1, 0.12, 0.12, 0.105, 0.085, 0.07];
  const rope = new Rope(k, m, g, N, r, 16, o.worm ? 0.12 : 0);
  const spikes: { n: B.TransformNode; i: number }[] = [];
  for (let i = o.worm ? 8 : 3; i < N - 2; i += o.worm ? 5 : 2) {
    const n = node(g);
    const rr = at01(r, i / (N - 1));
    if (!o.worm) { const c = k.cone(o.glass ? belly : dk, n, 0, rr * 0.8, 0, rr * 1.3, rr * 0.8, 0, 6); c.scaling.x = 0.45; c.rotation.x = -0.35; const b = k.ball(belly, n, 0, -rr * 0.35, 0, rr * 0.8, rr * 0.75, 0.05, 8); void b; }
    else for (let j = 0; j < 5; j++) { const a = j * 1.257; const c = k.cone(dk, n, sin(a) * rr, cos(a) * rr, 0, 0.09, 0.07, 0, 6); c.rotation.z = -a; }
    spikes.push({ n, i });
  }
  const head = node(g);
  let jaw = node(head);
  const inner = k.mat(o.lava || o.worm ? 0xc83828 : 0x8a2848);
  const teeth = k.mat(0xf4ecd8, { shine: 0.5 });
  const petals: B.TransformNode[] = [];
  let e: B.TransformNode[] = [];
  if (o.worm) {
    k.ball(inner, head, 0, 0, 0.02, 0.15, 0.15, 0.06);
    k.ball(k.mat(0x180808), head, 0, 0, 0.06, 0.09, 0.09, 0.04);
    for (let i = 0; i < 5; i++) {
      const p = node(head);
      p.rotation.z = i * 1.257;
      const q = node(p, 0, 0.13, 0.0);
      const b = k.ball(m, q, 0, 0.0, 0.11, 0.1, 0.045, 0.16);
      void b;
      k.ball(inner, q, 0, -0.025, 0.11, 0.075, 0.03, 0.13);
      for (let j = 0; j < 3; j++) { const c = k.cone(teeth, q, (j - 1) * 0.05, -0.03, 0.19 - abs(j - 1) * 0.04, 0.09, 0.035, 0, 6); c.rotation.x = PI * 0.85; }
      petals.push(q);
    }
    for (let i = 0; i < 6; i++) k.ball(k.mat(o.eye ?? 0xffc040, { flat: true }), head, sin(i * 1.05) * 0.175, cos(i * 1.05) * 0.175, -0.09, 0.022);
  } else {
    k.ball(m, head, 0, 0.02, 0.06, 0.12, 0.09, 0.15, 14);
    k.ball(m, head, 0, 0.01, 0.2, 0.075, 0.055, 0.12, 12);
    k.ball(inner, head, 0, -0.02, 0.17, 0.065, 0.02, 0.12);
    jaw = node(head, 0, -0.03, 0.02);
    k.ball(belly, jaw, 0, -0.02, 0.13, 0.07, 0.03, 0.15, 12);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) { k.cone(teeth, head, s * (0.055 - j * 0.008), -0.02, 0.2 + j * 0.035, 0.05, 0.02, 0, 5).rotation.x = PI; k.cone(teeth, jaw, s * (0.055 - j * 0.008), 0.0, 0.15 + j * 0.035, 0.035, 0.018, 0, 5); }
      k.tube(o.glass ? belly : teeth, head, [[s * 0.07, 0.08, 0], [s * 0.13, 0.15, -0.1], [s * 0.12, 0.25, -0.2]], [0.03, 0.022, 0.004], 8);
      k.tube(dk, head, [[s * 0.1, 0.0, 0], [s * 0.18, 0.02, -0.08], [s * 0.2, 0.0, -0.17]], [0.022, 0.014, 0.003], 7);
      const ey = k.ball(k.mat(o.eye ?? 0xffd040, { flat: true }), head, s * 0.085, 0.06, 0.13, 0.024, 0.02, 0.03);
      ey.rotation.z = s * -0.4;
    }
  }
  void e;
  let w: B.TransformNode[] = [];
  if (o.wings) { w = wings(k, g, o.glass ? 'glass' : 'feather', o.glass ? light(tint, 0.2) : dark(tint, 0.15), o.glass ? light(tint, 0.5) : mix(tint, 0xa04080, 0.4), 0.75); }
  const dirt: B.Mesh[] = [];
  if (o.worm) { const d = k.mat(o.lava ? 0x4a2a20 : mix(tint, 0x6a5038, 0.5)); for (let i = 0; i < 11; i++) dirt.push(k.rock(d, g, sin(i * 0.571) * (0.27 + (i % 3) * 0.05), 0.03, cos(i * 0.571) * (0.27 + (i % 2) * 0.06), 0.07 + (i % 3) * 0.025, i)); }
  const fire = o.lava ? flame(k, head, 0, 0.12, -0.02, 0.2, 0xff6a18, 0xffe080) : undefined;
  return {
    radius: 0.5,
    paint: (c) => { m.diffuseColor = hex(c); belly.diffuseColor = hex(light(c, 0.4)); },
    acts: { attack: { ms: 760, hit: 0.5 }, attack2: { ms: 900, hit: 0.5 }, cast: { ms: 1000, hit: 0.5 }, die: { ms: 1100 }, hurt: { ms: 420 } },
    tick(t, act, q, dt) {
      const s = act === 'attack' || act === 'attack2' ? (q < 0.35 ? -0.35 * (q / 0.35) : max(0, 1 - abs(q - 0.5) / 0.28)) : 0;
      const up = act === 'cast' || act === 'castLong' || act === 'cheer' ? bell(q) : 0;
      const hurt = act === 'hurt' ? bell(q) : 0;
      const f = act === 'dead' ? 1 : act === 'die' ? q * q : 0;
      if (o.worm) rope.set((u) => {
        const bend = u * u;
        return [sin(t * 1.4 + u * 2.4) * 0.09 * u, (-0.15 + u * 1.02 * (1 - bend * 0.16) + up * 0.1 * u) * (1 - f * u * 0.75), (bend * 0.34 + s * bend * 0.42 - hurt * bend * 0.25) + f * bend * 0.5];
      });
      else rope.set((u) => {
        // coils on the ground, then a neck rearing up in an S
        const c = min(1, u / 0.62);
        const a = -c * PI * 2.6 + 0.6;
        const rad = 0.42 - c * 0.2;
        const n = max(0, (u - 0.62) / 0.38);
        const nn = n * n * (3 - 2 * n);
        const gy = 0.09 + c * 0.17 + sin(t * 1.3 + u * 7) * 0.006;
        const cx = sin(a) * rad * (1 - nn);
        const cz = cos(a) * rad * (1 - nn);
        return [cx + sin(t * 1.5 + n * 3) * 0.05 * n, (gy + n * 0.62 + up * 0.12 * n - max(0, s) * 0.22 * n * n) * (1 - f * 0.7 * n), cz - sin(n * PI) * 0.2 + n * n * 0.16 + s * n * n * 0.4 - hurt * n * 0.15];
      });
      for (const { n, i } of spikes) along(n, rope, i);
      along(head, rope, N - 1);
      if (!o.worm) { head.rotation.x = 0.12 + sin(t * 1.5) * 0.06 - up * 0.5 + f * 0.6; head.rotation.y = sin(t * 0.7) * 0.15; }
      const open = 0.16 + sin(t * 1.7) * 0.05 + max(0, s) * 0.5 + up * 0.5;
      jaw.rotation.x = open;
      petals.forEach((p) => (p.rotation.x = -open * 1.6 - 0.1));
      if (w.length) { const i = 25; w.forEach((h) => h.position.copyFrom(rope.pts[i])); flap(w, t, 3.4, 0.35, 0.35); }
      fire?.(t, act, q, dt);
    },
  };
};

export const kraken = (o: { pale?: number } = {}): Builder => (k, g, tint) => {
  const m = k.mat(tint, { shine: 0.6 });
  const pale = k.mat(o.pale ?? light(tint, 0.5), { shine: 0.4 });
  const b = node(g, 0, 0.42, 0);
  const mantle = k.lathe(m, b, [[0.001, 0.62], [0.1, 0.58], [0.21, 0.44], [0.27, 0.24], [0.27, 0.06], [0.2, -0.1], [0.12, -0.2], [0.001, -0.22]], 24);
  mantle.rotation.x = -0.22;
  for (let i = 0; i < 12; i++) k.ball(pale, b, sin(i * 2.4) * (0.1 + i * 0.012), 0.5 - i * 0.035, cos(i * 2.4) * 0.14 - 0.06 - (0.5 - i * 0.035) * 0.18, 0.024 + (i % 3) * 0.008, undefined, undefined, 7);
  const e = eyes(k, b, 0.07, 0.2, 0.14, 0.085, { white: 0xf0ffe0, iris: 0x103038, glow: true, lid: dark(tint, 0.25), angry: 0.5 });
  k.ball(k.mat(0x2a1420), b, 0, -0.09, 0.23, 0.07, 0.05, 0.05);
  for (let i = 0; i < 6; i++) { const a = i * 1.047; const c = k.cone(k.mat(0xf0e8d0), b, sin(a) * 0.055, -0.09 + cos(a) * 0.04, 0.26, 0.04, 0.02, 0, 5); c.rotation.set(PI / 2, 0, 0); }
  const arms = Array.from({ length: 8 }, () => new Rope(k, m, g, 14, [0.075, 0.06, 0.04, 0.012], 9));
  const cups: { n: B.Mesh; a: number; i: number }[] = [];
  arms.forEach((_, a) => { for (let i = 4; i < 13; i += 3) cups.push({ n: k.move(k.ball(pale, g, 0, 0, 0, 0.026, undefined, undefined, 6)), a, i }); });
  return {
    radius: 0.62,
    paint: (c) => { m.diffuseColor = hex(c); },
    acts: { attack: { ms: 820, hit: 0.5 }, cast: { ms: 1000 }, die: { ms: 1100 } },
    tick(t, act, q) {
      const s = act === 'attack' || act === 'attack2' ? (q < 0.4 ? -(q / 0.4) * 0.5 : max(0, 1 - abs(q - 0.55) / 0.3)) : 0;
      const up = act === 'cast' || act === 'castLong' || act === 'cheer' ? bell(q) : 0;
      const f = act === 'dead' ? 1 : act === 'die' ? q * q : 0;
      b.position.y = (0.42 + sin(t * 1.6) * 0.02) * (1 - f * 0.55);
      b.scaling.set(1 + sin(t * 1.6) * 0.02, 1 - sin(t * 1.6) * 0.03, 1);
      b.rotation.x = s * 0.25 - up * 0.15;
      arms.forEach((r, i) => {
        const a = (i + 0.5) * (PI / 4);
        const front = cos(a) > 0.3;
        r.set((u) => {
          const reach = 0.14 + u * 0.52;
          const lift = (i % 2 ? 0.5 : 0.24) * (1 - f);
          const curl = sin(t * 1.5 + i * 1.3 - u * 3.5) * 0.1 * u;
          const sx = sin(a + curl);
          const cz = cos(a + curl);
          return [sx * reach, max(0.03, 0.26 * (1 - u) * (1 - f * 0.6) + lift * u * u * u * (1.1 + sin(t * 1.2 + i) * 0.4) + up * u * 0.5 + (front ? max(0, -s) * u * 0.7 : 0)), cz * reach + (front ? max(0, s) * u * 0.4 : 0)];
        });
      });
      for (const c of cups) { c.n.position.copyFrom(arms[c.a].pts[c.i]); c.n.position.y -= 0.02; c.n.position.z += 0.025; }
      blink(e, t);
    },
  };
};

// ------------------------------------------------------------------ made things that woke up

export const book: Builder = (k, g, tint) => {
  const b = node(g, 0, 0.55, 0);
  b.rotation.x = -0.15;
  const cover = k.mat(tint, { shine: 0.35 });
  const gold = k.mat(0xd8a840, { shine: 0.7 });
  const page = k.mat(0xf0e4c4);
  const ink = k.mat(0x1a1428, { shine: 0.9 });
  const halves = [-1, 1].map((s) => {
    const h = node(b);
    k.box(cover, h, s * 0.27, 0, -0.06, 0.52, 0.74, 0.05);
    for (const y of [-0.33, 0.33]) k.box(gold, h, s * 0.48, y, -0.055, 0.12, 0.1, 0.075);
    for (let i = 0; i < 4; i++) { const p = k.box(page, h, s * (0.245 - i * 0.006), 0, -0.02 + i * 0.024, 0.46, 0.66 - i * 0.008, 0.02); p.rotation.y = -s * i * 0.03; }
    for (let i = 0; i < 7; i++) if (abs(i - 3.6) > 1.4) k.box(ink, h, s * 0.27, 0.26 - i * 0.085, 0.072, 0.28, 0.012, 0.004);
    for (let i = 0; i < 6; i++) { const c = k.cone(page, h, s * 0.05, 0.25 - i * 0.1, 0.06, 0.13, 0.08, 0, 4); c.rotation.set(PI / 2, 0, -s * 0.35); }
    return h;
  });
  k.tube(cover, b, [[0, -0.37, -0.08], [0, 0.37, -0.08]], [0.06], 10);
  const e = [-1, 1].flatMap((s) => { const n = node(halves[s < 0 ? 0 : 1], s * 0.27, 0, 0); return eyes(k, n, 0.06, 0.09, 0, 0.09, { white: 0xffe060, iris: 0x400818, glow: true }); });
  const iron = k.mat(0x5a5660, { shine: 0.6 });
  for (let i = 0; i < 9; i++) { const c = k.ring(iron, b, -0.46 + i * 0.115, -0.4 - sin((i / 8) * PI) * 0.1, 0.02, 0.1, 0.026, 12); c.rotation.set(i % 2 ? PI / 2 : 0.3, 0, 0.3); }
  const arms = [-1, 1].map(() => new Rope(k, ink, g, 12, [0.05, 0.035, 0.03, 0.06], 8));
  const fingers = arms.map(() => { const n = node(g); for (let i = -1; i <= 1; i++) k.cone(ink, n, i * 0.05, 0, 0.02, 0.15, 0.04).rotation.set(PI / 2, i * 0.3, 0); return n; });
  const drops = Array.from({ length: 6 }, () => k.move(k.ball(ink, g, 0, 0, 0, 0.025)));
  return {
    radius: 0.55,
    paint: (c) => { cover.diffuseColor = hex(c); page.diffuseColor = hex(mix(0xf0e4c4, c, 0.3)); },
    tick(t, act, q) {
      const s = act === 'attack' || act === 'attack2' ? bell(q) : 0;
      const o = 0.42 + sin(t * 1.6) * 0.07 + (act === 'hurt' ? bell(q) * 0.5 : 0) - (act === 'cast' || act === 'castLong' ? bell(q) * 0.3 : 0) + s * 0.5 + (act === 'dead' ? 0.95 : act === 'die' ? q * 0.95 : 0);
      halves[0].rotation.y = o;
      halves[1].rotation.y = -o;
      arms.forEach((r, i) => { const d = i ? 1 : -1; r.set((u) => [d * (0.3 + sin(u * PI * 0.8) * 0.32 - u * 0.04), 0.35 + sin(u * 2.6 + t * 1.6 + i) * 0.12 + u * 0.1 + s * u * 0.2, 0.02 + u * 0.34 + s * u * 0.45]); along(fingers[i], r, 11); });
      drops.forEach((x, i) => { const v = (t * 0.5 + i / 6) % 1; x.position.set(sin(i * 2.4) * 0.35, 0.3 * (1 - v * v), cos(i * 3) * 0.1); x.scaling.setAll(0.025 * (1 - v * 0.5)); });
      blink(e, t);
    },
  };
};

export const clock = (o: { tower?: boolean } = {}): Builder => (k, g, tint) => {
  const wood = k.mat(o.tower ? 0x4a3024 : 0x6a4430, { shine: 0.25 });
  const brass = k.mat(tint, { shine: 0.8 });
  const face = k.mat(0xf4ecd4, { glow: 0x2a2618 });
  const ink = k.mat(0x201820, { shine: 0.5 });
  const y = o.tower ? 0.72 : 0.56;
  const b = node(g);
  const R = o.tower ? 0.2 : 0.27;
  if (o.tower) {
    k.lathe(wood, b, [[0.2, 0.62], [0.2, 0.5], [0.24, 0.3], [0.33, 0.1], [0.42, 0]], 10);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + 0.31; k.tube(brass, b, [[sin(a) * 0.2, 0.5, cos(a) * 0.2], [sin(a) * 0.25, 0.3, cos(a) * 0.25], [sin(a) * 0.42, 0.01, cos(a) * 0.42]], [0.01], 5); }
    k.box(wood, b, 0, 0.74, -0.04, 0.5, 0.46, 0.2);
    k.cone(wood, b, 0, 0.96, -0.04, 0.16, 0.6, 0.05, 4).rotation.y = PI / 4;
  } else {
    const c = k.lathe(wood, b, [[0.001, 0.95], [0.2, 0.9], [0.32, 0.72], [0.35, 0.5], [0.35, 0.24], [0.001, 0.22]], 20);
    c.scaling.z = 0.55;
    k.cone(brass, b, 0, 0.93, 0, 0.1, 0.06, 0.03, 10);
  }
  const f = node(b, 0, y, o.tower ? 0.075 : 0.19);
  const d = k.own(B.MeshBuilder.CreateCylinder('face', { height: 0.04, diameter: R * 2, tessellation: 32 }, scene), face, f);
  d.rotation.x = PI / 2;
  k.ring(brass, f, 0, 0, 0.015, R * 2, 0.045).rotation.x = PI / 2;
  for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; if (o.tower && (i === 6 || i === 5 || i === 7)) continue; const n = k.box(ink, f, sin(a) * R * 0.8, cos(a) * R * 0.8, 0.022, 0.012, i % 3 ? 0.03 : 0.05, 0.006); n.rotation.z = -a; }
  const e = eyes(k, f, R * 0.22, 0.02, R * 0.4, R * 0.2, o.tower ? { glow: true, white: 0xffd860, iris: 0x301008 } : {});
  if (o.tower) { k.ball(k.mat(0x1c0c10), f, 0, -R * 0.55, 0.015, R * 0.42, R * 0.24, 0.015); for (let i = 0; i < 7; i++) k.cone(k.mat(0xf4ecd8), f, (i - 3) * R * 0.11, -R * 0.36, 0.03, 0.04, 0.022, 0, 4).rotation.x = PI; }
  const hands = [0.8, 0.55].map((l, i) => { const h = node(f, 0, 0, 0.03 + i * 0.006); const m = k.sheet(ink, h, [[-0.012, 0], [-0.02, R * l * 0.7], [0, R * l], [0.02, R * l * 0.7], [0.012, 0]]); void m; return h; });
  const arms = [-1, 1].map((s) => { const a = node(b, s * (o.tower ? 0.27 : 0.33), o.tower ? 0.66 : 0.5, 0.03); const L = o.tower ? 0.46 : 0.34; k.sheet(k.mat(o.tower ? 0xd8b050 : 0xc8ccd8, { shine: 0.8 }), a, [[-0.015, 0], [-0.04, -L * 0.62], [-0.06, -L * 0.66], [0, -L], [0.06, -L * 0.66], [0.04, -L * 0.62], [0.015, 0]]); k.ball(brass, a, 0, 0, 0, 0.035); return a; });
  const pend: B.TransformNode[] = [];
  const legs: B.TransformNode[] = [];
  if (o.tower) {
    for (const x of [-0.09, 0, 0.09]) { const p = node(b, x, 0.5, 0.25); k.tube(brass, p, [[0, 0, 0], [0, -0.22 - abs(x), 0]], [0.007], 5); k.ball(brass, p, 0, -0.25 - abs(x), 0, 0.04, 0.045, 0.02); pend.push(p); }
    for (let i = 0; i < 4; i++) { const p = node(b, -0.21 + i * 0.14, 1.06 + (i === 1 || i === 2 ? 0.05 : 0), 0.02); k.lathe(brass, p, [[0.001, 0.1], [0.03, 0.095], [0.04, 0.05], [0.065, 0]], 12); k.ball(ink, p, 0, 0, 0, 0.018); pend.push(p); }
  } else for (const s of [-1, 1]) { const l = node(b, s * 0.15, 0.24, 0); k.tube(brass, l, [[0, 0, 0], [s * 0.05, -0.1, 0.03], [s * 0.03, -0.21, 0]], [0.022], 7); k.ball(brass, l, s * 0.03, -0.21, 0.03, 0.055, 0.03, 0.08); legs.push(l); }
  return {
    radius: 0.42,
    paint: (c) => { brass.diffuseColor = hex(c); },
    acts: { attack: { ms: 700, hit: 0.5 } },
    tick(t, act, q) {
      const tick = Math.floor(t * 2) / 2 + min(1, (t * 2) % 1 * 6) / 2;
      const stop = o.tower && act === 'idle';
      hands[0].rotation.z = stop ? -4.2 + sin(t * 9) * 0.03 : -tick * 1.6;
      hands[1].rotation.z = stop ? -5.1 : -tick * 0.3;
      const s = act === 'attack' || act === 'attack2' ? (q < 0.45 ? q / 0.45 : max(0, 1 - (q - 0.45) / 0.15)) : 0;
      const sl = act === 'attack' && q > 0.45 ? max(0, 1 - abs(q - 0.6) / 0.3) : 0;
      const up = act === 'cast' || act === 'castLong' ? bell(q) : 0;
      arms.forEach((a, i) => a.rotation.set(-s * 2.4 - sl * 1.2, 0, (i ? 1 : -1) * (0.45 + sin(t * 1.5) * 0.08 + up * 1.8)));
      pend.forEach((p, i) => (p.rotation.z = sin(t * 2.2 + i * 0.6) * 0.28));
      const w = act === 'walk' || act === 'run' ? 1 : 0;
      legs.forEach((l, i) => (l.rotation.x = sin(t * 11 + i * PI) * 0.6 * w));
      b.rotation.z = sin(t * (w ? 11 : 1.4)) * (w ? 0.08 : 0.02);
      b.rotation.x = sl * 0.3;
      blink(e, t);
    },
  };
};

/** A walking kiln with a fire for a mouth. */
export const kilnling: Builder = (k, g, tint) => {
  const b = node(g, 0, 0.2, 0);
  const clay = k.mat(tint);
  const brick = k.mat(dark(tint, 0.3));
  k.lathe(clay, b, [[0.13, 0.72], [0.15, 0.62], [0.3, 0.48], [0.38, 0.26], [0.34, 0.04], [0.001, 0]], 20);
  k.ring(brick, b, 0, 0.7, 0, 0.28, 0.07);
  k.ring(brick, b, 0, 0.12, 0, 0.72, 0.06);
  for (let i = 0; i < 10; i++) { const a = i * 0.63 + 0.9; if (cos(a) > 0.6) continue; const q = k.box(brick, b, sin(a) * 0.35, 0.3 + (i % 3) * 0.05, cos(a) * 0.35, 0.14, 0.06, 0.05); q.rotation.y = a; }
  k.ball(k.mat(0x2a1008), b, 0, 0.2, 0.3, 0.17, 0.12, 0.08);
  k.ball(k.mat(0xff7a20, { flat: true }), b, 0, 0.16, 0.33, 0.13, 0.07, 0.06);
  k.ball(k.mat(0xffe080, { flat: true }), b, 0, 0.14, 0.36, 0.08, 0.04, 0.04);
  const e = eyes(k, b, 0.42, 0.29, 0.12, 0.062, { lid: dark(tint, 0.3), angry: 0.45 });
  const f = flame(k, b, 0, 0.68, 0, 0.3, 0xff6a18, 0xffe080);
  const legs = [-1, 1].map((s) => { const l = node(g, s * 0.16, 0.22, 0); k.tube(brick, l, [[0, 0.03, 0], [0, -0.14, 0.01]], [0.07, 0.06], 8); k.ball(brick, l, 0, -0.17, 0.04, 0.09, 0.05, 0.12); return l; });
  const arms = [-1, 1].map((s) => { const a = node(b, s * 0.35, 0.3, 0.05); k.tube(brick, a, [[0, 0, 0], [s * 0.13, -0.06, 0.05], [s * 0.14, -0.14, 0.14]], [0.045, 0.04, 0.05], 8); k.ball(clay, a, s * 0.14, -0.15, 0.17, 0.07); return a; });
  return {
    radius: 0.42,
    paint: (c) => { clay.diffuseColor = hex(c); },
    tick(t, act, q, dt) {
      const w = act === 'walk' || act === 'run' ? 1 : 0;
      legs.forEach((l, i) => (l.rotation.x = sin(t * 10 + i * PI) * 0.6 * w));
      b.rotation.z = sin(t * 10) * 0.07 * w;
      const s = act === 'attack' || act === 'cast' || act === 'castLong' ? bell(q) : 0;
      b.scaling.set(1 + s * 0.1, 1 + sin(t * 2.5) * 0.02 - s * 0.08, 1 + s * 0.1);
      arms.forEach((a, i) => (a.rotation.x = sin(t * 2 + i) * 0.15 - s * 1.5));
      f(t, act, q, dt);
      blink(e, t);
    },
  };
};

/** Cut-glass splinters round one bright eye. */
export const shard = (o: { star?: boolean } = {}): Builder => async (k, g, tint) => {
  const b = node(g, 0, 0.5, 0);
  const m = k.mat(tint, { shine: 0.7, alpha: 0.88, glow: dark(tint, o.star ? 0.3 : 0.8) });
  const m2 = k.mat(light(tint, o.star ? 0.5 : 0.25), { shine: 0.7, glow: dark(tint, o.star ? 0.4 : 0.8) });
  const dia = (p: B.Node, mat: B.StandardMaterial, x: number, y: number, z: number, w: number, h: number) => {
    const c = k.own(B.MeshBuilder.CreatePolyhedron('d', { type: 1, size: 1 }, scene), mat, p);
    c.position.set(x, y, z);
    c.scaling.set(w, h, w * 0.7);
    return c;
  };
  const core = node(b);
  dia(core, m, 0, 0, 0, 0.17, 0.32);
  const orbit = node(b);
  const n = o.star ? 14 : 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2;
    if (o.star) { const c = dia(orbit, i % 2 ? m : m2, sin(a) * 0.3, cos(a) * 0.3, 0, 0.05, 0.2 + (i % 3) * 0.07); c.rotation.z = -a; }
    else { const c = dia(orbit, i % 2 ? m : m2, sin(a) * 0.27, cos(a * 2) * 0.12, cos(a) * 0.27, 0.05, 0.13); c.rotation.set(0.3 * cos(a), a, 0.3); }
  }
  let e: B.TransformNode[];
  if (o.star) {
    const skin = k.mat(0xfff8e0, { flat: true });
    k.ball(skin, core, 0, 0, 0.07, 0.2, 0.19, 0.13, 18);
    const d = k.mat(0xc08a40, { flat: true });
    for (const s of [-1, 1]) k.tube(d, core, [[s * 0.11, 0.0, 0.18], [s * 0.075, -0.018, 0.195], [s * 0.04, 0.0, 0.198]], [0.007], 5);
    k.tube(d, core, [[-0.025, -0.085, 0.185], [0, -0.095, 0.188], [0.025, -0.085, 0.185]], [0.006], 5);
    e = [];
  } else e = eyes(k, core, 0.03, 0.085, 0, 0.075, { iris: 0x2040a0 });
  return {
    radius: 0.4,
    paint: (c) => { m.diffuseColor = hex(c); },
    tick(t, act, q) {
      if (o.star) orbit.rotation.z = t * 0.25;
      else orbit.rotation.y = t * (1 + (act === 'attack' || act === 'cast' ? bell(q) * 3 : 0));
      orbit.scaling.setAll(1 + (act === 'cast' || act === 'castLong' ? bell(q) * 0.4 : 0) + sin(t * 2) * 0.03 + (act === 'die' ? q * 1.5 : act === 'dead' ? 1.5 : 0));
      core.rotation.z = sin(t * 1.2) * 0.08;
      blink(e, t);
    },
  };
};

/** A cork-stoppered jar as big as a cottage, with a painted grin and something dark knocking about inside. */
export const jar: Builder = (k, g, tint) => {
  const b = node(g);
  const inside = node(b, 0, 0.4, 0);
  const d = k.mat(0x201430, { shine: 0.5 });
  k.ball(d, inside, 0, 0, 0, 0.2, 0.22, 0.18);
  for (const s of [-1, 1]) k.ball(k.mat(0xff5060, { flat: true }), inside, s * 0.07, 0.05, 0.16, 0.03, 0.045, 0.02);
  const r = Array.from({ length: 5 }, () => new Rope(k, d, inside, 8, [0.05, 0.02], 6));
  const gl = k.mat(tint, { alpha: 0.42, shine: 1, glow: dark(tint, 0.7) });
  k.lathe(gl, b, [[0.2, 0.86], [0.17, 0.8], [0.19, 0.74], [0.38, 0.62], [0.44, 0.36], [0.4, 0.1], [0.3, 0.05], [0.001, 0.05]], 28);
  k.cone(k.mat(0xb08a5a), b, 0, 0.8, 0, 0.17, 0.33, 0.39, 14);
  const ink = k.mat(0xc83a3a);
  for (const s of [-1, 1]) { k.tube(ink, b, [[s * 0.24, 0.56, 0.35], [s * 0.15, 0.6, 0.39], [s * 0.07, 0.54, 0.43]], [0.012, 0.022, 0.012], 6); k.ball(k.mat(0xf8f4e8), b, s * 0.15, 0.48, 0.41, 0.055, 0.065, 0.015); k.ball(k.mat(0x181420), b, s * 0.14, 0.47, 0.425, 0.025, 0.035, 0.012); }
  k.tube(ink, b, [[-0.21, 0.32, 0.385], [-0.1, 0.24, 0.425], [0.1, 0.24, 0.425], [0.21, 0.32, 0.385]], [0.012, 0.03, 0.03, 0.012], 7);
  const foot = k.mat(light(tint, 0.3), { shine: 1 });
  const feet = [-1, 1].map((s) => k.move(k.ball(foot, b, s * 0.2, 0.05, 0.08, 0.12, 0.06, 0.16)));
  return {
    radius: 0.46,
    paint: (c) => { gl.diffuseColor = hex(c); },
    tick(t, act, q) {
      inside.position.set(sin(t * 1.9) * 0.1, 0.38 + sin(t * 2.7) * 0.06, cos(t * 1.3) * 0.06);
      r.forEach((x, i) => x.set((u) => [sin(i * 1.26 + sin(t * 2 + i) * 0.4) * (0.12 + u * 0.16), -0.05 + cos(i * 1.26) * u * 0.2, cos(i * 1.26) * (0.1 + u * 0.1)]));
      const w = act === 'walk' || act === 'run' ? 1 : 0;
      const s = act === 'attack' ? bell(q) : 0;
      b.rotation.set(s * 0.3, 0, sin(t * (w ? 8 : 1.7)) * (w ? 0.12 : 0.03));
      feet.forEach((f, i) => (f.position.y = 0.05 + max(0, sin(t * 8 + i * PI)) * 0.08 * w));
    },
  };
};

/** Something all mouth, its belly hung with the lamps it has swallowed. */
export const maw: Builder = (k, g, tint) => {
  const m = k.mat(tint, { shine: 0.5 });
  const b = node(g, 0, 0.42, 0);
  k.ball(m, b, 0, 0, 0, 0.42, 0.38, 0.34, 20);
  const top = node(b, 0, 0.12, -0.12);
  k.ball(m, top, 0, 0.14, 0.12, 0.4, 0.24, 0.32, 20);
  const glow = k.mat(0xffb040, { flat: true });
  const throat = k.mat(0x5a1420, { glow: 0x5a1c08 });
  k.ball(throat, b, 0, 0.09, 0.14, 0.35, 0.13, 0.22);
  k.ball(glow, b, 0, 0.07, 0.27, 0.16, 0.06, 0.1);
  const tooth = k.mat(0xf0e8d0, { shine: 0.5 });
  for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 2.7; k.cone(tooth, top, sin(a) * 0.36, 0.05, cos(a) * 0.28 + 0.13, 0.13 - abs(i - 5) * 0.008, 0.055, 0, 6).rotation.x = PI; k.cone(tooth, b, sin(a + 0.12) * 0.36, 0.0, cos(a + 0.12) * 0.3 + 0.02, 0.11, 0.05, 0, 6); }
  for (const [x, y] of [[-0.12, 0.33], [0.12, 0.33], [-0.2, 0.27], [0.2, 0.27]]) k.ball(k.mat(0xfff0a0, { flat: true }), top, x, y, 0.3 - abs(x) * 0.4, 0.028, 0.034, 0.02);
  const lamps = Array.from({ length: 5 }, (_, i) => { const a = (i / 4 - 0.5) * 2; const n = node(b, sin(a) * 0.36, -0.12, cos(a) * 0.32); k.tube(k.mat(0x3a3030), n, [[0, 0.02, 0], [0, -0.07, 0]], [0.008], 5); k.ball(glow, n, 0, -0.12, 0, 0.05, 0.06, 0.05); k.ring(k.mat(0x4a4040, { shine: 0.6 }), n, 0, -0.12, 0, 0.1, 0.014, 12); return n; });
  const arms = [-1, 1].map(() => new Rope(k, m, g, 10, [0.07, 0.045, 0.05], 8));
  const claws = arms.map(() => { const n = node(g); for (let i = -1; i <= 1; i++) k.cone(m, n, i * 0.05, 0, 0, 0.17, 0.05).rotation.set(PI / 2 + 0.3, i * 0.4, 0); return n; });
  for (const s of [-1, 1]) k.ball(m, g, s * 0.2, 0.08, 0.05, 0.13, 0.09, 0.17);
  return {
    radius: 0.55,
    paint: (c) => { m.diffuseColor = hex(c); },
    acts: { attack: { ms: 800, hit: 0.55 }, die: { ms: 1000 } },
    tick(t, act, q) {
      const s = act === 'attack' || act === 'attack2' ? (q < 0.5 ? q * 2 : max(0, 1 - (q - 0.5) / 0.1)) : act === 'cast' || act === 'castLong' ? bell(q) : 0;
      top.rotation.x = -0.12 - sin(t * 1.4) * 0.05 - s * 0.6;
      b.position.set(0, 0.42 + sin(t * 1.4) * 0.012, act === 'attack' && q > 0.45 ? max(0, 1 - abs(q - 0.6) / 0.3) * 0.3 : 0);
      lamps.forEach((l, i) => (l.rotation.z = sin(t * 2 + i) * 0.25));
      arms.forEach((r, i) => { const d = i ? 1 : -1; r.set((u) => [d * (0.36 + sin(u * PI) * 0.18), 0.5 - u * 0.42 + s * u * 0.5, u * 0.28 + sin(t * 1.3 + i) * 0.03]); along(claws[i], r, 9); });
    },
  };
};

/** A rosebush that swallowed a stove. */
export const briar: Builder = async (k, g, tint) => {
  const b = node(g, 0, 0.5, 0);
  const leaf = k.mat(tint);
  const leaf2 = k.mat(light(tint, 0.2));
  const thorn = k.mat(0x5a4030);
  const heart = k.mat(0xff3048, { flat: true });
  for (let i = 0; i < 9; i++) { const a = i * 2.4; const r = i < 1 ? 0 : 0.24; const y = 0.18 - (i % 3) * 0.15; if (cos(a) * r > 0.12 && y < 0.1) continue; k.rock(i % 2 ? leaf : leaf2, b, sin(a) * r, y, cos(a) * r - 0.08, 0.21, i, 0.4); }
  const h = node(b, 0, 0.0, 0.2);
  for (const s of [-1, 1]) k.ball(heart, h, s * 0.045, 0.04, 0, 0.075, 0.075, 0.06);
  k.cone(heart, h, 0, 0.02, 0, 0.14, 0.17, 0, 12).rotation.x = PI;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.tube(thorn, b, [[s * 0.28, 0.16 - i * 0.09, 0.06], [s * 0.2, 0.17 - i * 0.09, 0.26], [s * 0.03, 0.12 - i * 0.075, 0.33]], [0.026, 0.02, 0.006], 7);
  const rose = k.mat(0xb01838);
  for (let i = 0; i < 8; i++) { const a = i * 2.4 + 0.5; const n = node(b, sin(a) * 0.33, 0.27 - (i % 4) * 0.12, cos(a) * 0.24 - 0.02); for (let j = 0; j < 5; j++) { const p = k.ball(rose, n, sin(j * 1.26) * 0.03, 0, cos(j * 1.26) * 0.03, 0.04, 0.03, 0.04, 7); p.rotation.y = j; } k.ball(k.mat(0xe85070), n, 0, 0.02, 0, 0.025); }
  for (const s of [-1, 1]) k.ball(k.mat(0xffd060, { flat: true }), b, s * 0.1, 0.24, 0.17, 0.035, 0.022, 0.02).rotation.z = s * 0.4;
  const whips = Array.from({ length: 4 }, () => new Rope(k, thorn, g, 14, [0.045, 0.035, 0.022, 0.006], 7, 0.25));
  const roots = Array.from({ length: 6 }, (_, i) => { const a = i * 1.047; return k.tube(thorn, g, [[sin(a) * 0.12, 0.34, cos(a) * 0.12], [sin(a) * 0.28, 0.16, cos(a) * 0.28], [sin(a) * 0.42, 0.01, cos(a) * 0.42]], [0.07, 0.05, 0.015], 8); });
  void roots;
  return {
    radius: 0.52,
    paint: (c) => { leaf.diffuseColor = hex(c); leaf2.diffuseColor = hex(light(c, 0.2)); },
    acts: { attack: { ms: 820, hit: 0.5 } },
    tick(t, act, q) {
      const beat = max(0, sin(t * 4.2)) ** 6;
      h.scaling.setAll(1 + beat * 0.18);
      const s = act === 'attack' || act === 'attack2' ? (q < 0.4 ? -q : max(0, 1 - abs(q - 0.52) / 0.3)) : 0;
      const up = act === 'cast' || act === 'castLong' ? bell(q) : 0;
      whips.forEach((r, i) => { const d = i % 2 ? 1 : -1; const hi = i < 2; r.set((u) => [d * (0.25 + u * 0.4 - u * u * 0.18 + sin(t * 1.6 + i + u * 4) * 0.05 * u - max(0, s) * u * 0.2), (hi ? 0.6 : 0.42) + (hi ? 0.45 : 0.12) * sin(u * 2) - (hi ? 0 : u * 0.2) + up * u * 0.4 - s * u * 0.3, u * 0.12 + s * u * 0.75]); });
      b.scaling.setAll(1 + sin(t * 1.5) * 0.015);
      b.rotation.x = s * 0.15;
    },
  };
};

/** A wellhead that opened its eyes; faces in the water. */
export const well: Builder = async (k, g, tint) => {
  const stone = k.mat(0x7a7c88);
  const stone2 = k.mat(0x5a5c6a);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 12; i++) { const a = ((i + j * 0.5) / 12) * PI * 2; const q = k.box((i + j) % 3 ? stone : stone2, g, sin(a) * 0.4, 0.07 + j * 0.13, cos(a) * 0.4, 0.2, 0.125, 0.13); q.rotation.y = a; }
  const e = [-0.75, 0, 0.75].flatMap((a, i) => { const n = node(g, sin(a) * 0.44, 0.13, cos(a) * 0.44); n.rotation.y = a; return eyes(k, n, 0, 0.02, 0, i === 1 ? 0.085 : 0.06, { white: 0xc0fff0, iris: 0x103040, glow: true, lid: 0x5a5c6a, angry: 0 }); });
  const water = k.mat(tint, { alpha: 0.72, shine: 1, glow: dark(tint, 0.45) });
  water.needDepthPrePass = true;
  const w = node(g, 0, 0.2, 0);
  k.lathe(water, w, [[0.34, 0.0], [0.24, 0.06], [0.17, 0.25], [0.16, 0.45], [0.2, 0.62], [0.14, 0.72], [0.001, 0.74]], 22);
  const pale = k.mat(light(tint, 0.65), { glow: dark(tint, 0.2) });
  const hole = k.mat(0x081c24, { flat: true });
  const faces = [[0, 0.56, 0.17, 0.12], [-0.13, 0.34, 0.12, 0.085], [0.12, 0.24, 0.14, 0.08]].map(([x, y, z, r], i) => {
    const f = node(w, x, y, z);
    f.rotation.y = x * 3;
    k.ball(pale, f, 0, 0, 0, r, r * 1.2, r * 0.6);
    for (const s of [-1, 1]) k.ball(hole, f, s * r * 0.4, r * 0.25, r * 0.5, r * 0.2, r * 0.26, r * 0.16);
    const m = k.move(k.ball(hole, f, 0, -r * 0.5, r * 0.5, r * 0.22, r * 0.34, r * 0.16));
    return { f, m, r, i };
  });
  const hands = Array.from({ length: 6 }, () => new Rope(k, water, w, 9, [0.05, 0.03, 0.035], 7));
  const drops = Array.from({ length: 8 }, () => k.move(k.ball(water, g, 0, 0, 0, 0.03, undefined, undefined, 7)));
  return {
    radius: 0.52,
    paint: (c) => { water.diffuseColor = hex(c); pale.diffuseColor = hex(light(c, 0.65)); },
    acts: { attack: { ms: 800, hit: 0.5 } },
    tick(t, act, q) {
      const s = act === 'attack' || act === 'attack2' ? bell(q) : 0;
      const up = act === 'cast' || act === 'castLong' ? bell(q) : 0;
      const f = act === 'dead' ? 1 : act === 'die' ? q : 0;
      w.scaling.set(1 + sin(t * 2) * 0.03, (1 + sin(t * 1.5) * 0.04 + up * 0.2) * (1 - f * 0.9), 1);
      w.rotation.x = s * 0.35;
      faces.forEach((x) => { x.m.scaling.y = x.r * (0.2 + abs(sin(t * 3 + x.i * 2)) * 0.25); x.f.position.x += (sin(t * 0.8 + x.i * 2) * 0.03 + [0, -0.13, 0.12][x.i] - x.f.position.x) * 0.1; });
      hands.forEach((r, i) => { const a = i * 1.047 + t * 0.2; r.set((u) => [sin(a) * (0.12 + u * 0.24), 0.66 + sin(u * 2.4) * 0.22 + sin(t * 2 + i) * 0.03 * u, cos(a) * (0.12 + u * 0.24) + s * u * 0.4]); });
      drops.forEach((d, i) => { const v = (t * 0.6 + i / 8) % 1; const a = i * 2.4; d.position.set(sin(a) * (0.1 + v * 0.3), 0.9 + v * 0.5 - v * v * 1.2, cos(a) * (0.1 + v * 0.3)); });
      blink(e, t);
    },
  };
};

/** A fire in an iron cage, with a laughing face and tongs. */
export const caged: Builder = (k, g, tint) => {
  const b = node(g, 0, 0.5, 0);
  const iron = k.mat(0x4a444c, { shine: 0.6 });
  const f = flame(k, b, 0, -0.26, 0, 0.92, tint, 0xffe890, 4);
  const d = k.mat(0x401008, { flat: true });
  for (const s of [-1, 1]) k.tube(d, b, [[s * 0.13, 0.04, 0.24], [s * 0.09, 0.09, 0.255], [s * 0.04, 0.05, 0.265]], [0.013], 6);
  k.ball(d, b, 0, -0.06, 0.255, 0.075, 0.05, 0.02);
  for (let i = 0; i < 4; i++) k.ring(iron, b, 0, -0.22 + i * 0.145, 0, [0.4, 0.56, 0.58, 0.42][i], 0.028);
  for (let i = 0; i < 7; i++) { const a = 0.45 + i * 0.9; k.tube(iron, b, [[sin(a) * 0.12, -0.28, cos(a) * 0.12], [sin(a) * 0.29, -0.06, cos(a) * 0.29], [sin(a) * 0.29, 0.08, cos(a) * 0.29], [sin(a) * 0.16, 0.28, cos(a) * 0.16]], [0.016], 6); }
  const legs = [-1, 1].map((s) => { const l = node(g, s * 0.1, 0.26, 0); k.tube(iron, l, [[0, 0, 0], [s * 0.05, -0.12, 0.05], [s * 0.04, -0.24, 0]], [0.026], 7); k.ball(iron, l, s * 0.04, -0.24, 0.04, 0.05, 0.03, 0.09); return l; });
  const arms = [-1, 1].map((s) => { const a = node(b, s * 0.29, 0.1, 0); k.tube(iron, a, [[0, 0, 0], [s * 0.13, -0.08, 0.04], [s * 0.12, -0.12, 0.2]], [0.026], 7); if (s > 0) { k.tube(iron, a, [[0.12, -0.12, 0.2], [0.12, 0.05, 0.36], [0.12, 0.2, 0.46]], [0.018], 6); k.ball(k.mat(0xffd070, { flat: true }), a, 0.12, 0.22, 0.48, 0.05, 0.07, 0.05); } else for (const q of [-1, 1]) k.tube(iron, a, [[-0.12, -0.12, 0.2], [-0.12 + q * 0.06, -0.04, 0.33], [-0.12 + q * 0.01, 0.0, 0.46]], [0.014], 6); return a; });
  return {
    radius: 0.42,
    acts: { attack: { ms: 640, hit: 0.5 } },
    tick(t, act, q, dt) {
      f(t, act, q, dt);
      const w = act === 'walk' || act === 'run' ? 1 : 0;
      legs.forEach((l, i) => (l.rotation.x = sin(t * 11 + i * PI) * 0.6 * w));
      const s = act === 'attack' || act === 'attack2' ? (q < 0.4 ? -q * 2.4 : max(0, 1 - abs(q - 0.55) / 0.3)) : 0;
      const up = act === 'cast' || act === 'castLong' || act === 'cheer' ? bell(q) : 0;
      arms.forEach((a, i) => (a.rotation.x = sin(t * 2.6 + i) * 0.12 + s * 0.9 - up * 1.6));
      b.rotation.set(s * 0.2, s * 0.4, sin(t * 2.6) * 0.03);
      b.position.y = 0.5 + abs(sin(t * 2.6)) * 0.02;
    },
  };
};

/** Shrouded singers in a row, mouths open. */
export const choir: Builder = (k, g, tint) => {
  const cloth = k.mat(dark(tint, 0.35));
  const cloth2 = k.mat(dark(tint, 0.48));
  const face = k.mat(light(tint, 0.4), { glow: 0x181820 });
  const hole = k.mat(0x100c18, { flat: true });
  const list = [[0, 0, 0.16, 1], [-0.27, -0.06, 0.02, 0.88], [0.27, -0.06, 0.02, 0.9], [-0.16, 0, -0.16, 1.02], [0.17, 0, -0.16, 1.06]].map(([x, , z, s], i) => {
    const n = node(g, x, 0, z);
    n.scaling.setAll(s);
    k.lathe(i % 2 ? cloth2 : cloth, n, [[0.001, 0.92], [0.08, 0.89], [0.125, 0.78], [0.1, 0.65], [0.17, 0.5], [0.2, 0.2], [0.25, 0]], 14);
    const h = node(n, 0, 0.77, 0.06);
    k.ball(face, h, 0, 0, 0, 0.09, 0.105, 0.075);
    for (const q of [-1, 1]) { k.ball(hole, h, q * 0.036, 0.022, 0.062, 0.018, 0.026, 0.014); k.tube(hole, h, [[q * 0.038, 0, 0.074], [q * 0.042, -0.05, 0.066]], [0.005, 0.002], 4); }
    const m = k.move(k.ball(hole, h, 0, -0.045, 0.062, 0.02, 0.03, 0.015));
    return { n, m, i };
  });
  k.cone(k.mat(0xf4ecd8), g, 0, 0.34, 0.36, 0.14, 0.05, 0.045, 10);
  const c = flame(k, g, 0, 0.48, 0.36, 0.1, 0x6070a0, 0xb0c0e0);
  return {
    radius: 0.55,
    paint: (q) => { cloth.diffuseColor = hex(q); cloth2.diffuseColor = hex(dark(q, 0.15)); },
    tick(t, act, q, dt) {
      const loud = act === 'cast' || act === 'castLong' || act === 'attack' ? bell(q) : 0;
      list.forEach(({ n, m, i }) => { n.rotation.z = sin(t * 1.3 + i) * 0.05; n.position.y = sin(t * 1.3 + i * 1.4) * 0.015; m.scaling.y = 0.018 + abs(sin(t * 2.2 + i * 0.9)) * 0.018 + loud * 0.03; });
      c(t, act, q, dt);
    },
  };
};
