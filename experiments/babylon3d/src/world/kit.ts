/**
 * Puts a place together: models from the packs placed many times over (thin instances, in chunks so that what is off screen isn't drawn)
 * and simple shapes of our own (walls, houses, furniture) merged by material. Collect with prop()/box()/..., then build().
 */
import { onTick, rng } from '../clock';
import { B, camera, hex, lamps, scene, shadows, sun, V, type Lamp } from '../engine';
import { puff, type Puff } from '../fx';
import { prop, type Prop } from '../models';
import { placeMat } from './placemat';
import { paintTex, type Tex } from './textures';

export interface PropOpts {
  /** height in tiles; or w: width; or s: plain scale */
  h?: number;
  w?: number;
  s?: number;
  /** stretch: [x, y, z] on top of the size */
  stretch?: [number, number, number];
  yaw?: number;
  tilt?: number;
  roll?: number;
  y?: number;
  tint?: number;
  boost?: number;
  /** keeps its colour by moonlight */
  warm?: boolean;
  glow?: number;
  /** how much it sways */
  wind?: number;
  shadow?: boolean;
  /** middle the model over the spot by its box (models with an odd origin) */
  centre?: boolean;
}
interface BoxOpts {
  color?: number;
  top?: number;
  yaw?: number;
  tilt?: number;
  roll?: number;
  /** texture repeats per tile */
  uv?: number;
  shadow?: boolean;
}

/** The materials of our own shapes. All take vertex colours; textures are drawn (textures.ts). */
export type MatName = 'plain' | 'plaster' | 'wood' | 'stone' | 'brick' | 'shingle' | 'slate' | 'cloth' | 'metal' | 'glow' | 'glass' | 'smooth' | 'books';
const TEX: Partial<Record<MatName, Tex>> = { plaster: 'plaster', wood: 'planks', stone: 'slabs', brick: 'brick', shingle: 'shingle', slate: 'slate', cloth: 'cloth', books: 'books' };
const mats = new Map<string, B.StandardMaterial>();
export function own(name: MatName): B.StandardMaterial {
  let m = mats.get(name);
  if (m) return m;
  const s = new B.StandardMaterial('own:' + name, scene);
  const t = TEX[name];
  if (t) s.diffuseTexture = paintTex(t);
  s.specularColor = name === 'metal' ? hex(0x909090) : name === 'glass' ? hex(0xb0b0b0) : name === 'smooth' ? hex(0x303030) : B.Color3.Black();
  s.specularPower = name === 'glass' ? 90 : 30;
  s.maxSimultaneousLights = 5;
  if (name === 'glow') {
    s.disableLighting = true;
    s.emissiveColor = B.Color3.White();
  }
  if (name === 'glass') s.alpha = 0.45;
  m = placeMat(s);
  mats.set(name, m);
  return m;
}

interface Geo {
  pos: number[];
  nor: number[];
  uv: number[];
  col: number[];
  idx: number[];
}
interface Slot {
  name: string;
  o: { glow?: number; wind?: number };
  shadow: boolean;
  m: number[];
  c: number[];
}
const CHUNK = 10;

/** One model placed many times: only the copies in view (or throwing a shadow into it) are handed to the graphics chip. */
class Placed {
  private all: Float32Array;
  private tints: Float32Array;
  private now: Float32Array;
  private hue: Float32Array;
  /** per copy: middle and reach */
  private ball: Float32Array;
  private shown = -1;
  constructor(private mesh: B.Mesh, m: number[], c: number[], pos: ArrayLike<number>) {
    this.all = new Float32Array(m);
    this.tints = new Float32Array(c);
    this.now = new Float32Array(m);
    this.hue = new Float32Array(c);
    const n = m.length / 16;
    this.ball = new Float32Array(n * 4);
    const lo = V(1e9, 1e9, 1e9), hi = V(-1e9, -1e9, -1e9);
    for (let i = 0; i < pos.length; i += 3) lo.minimizeInPlaceFromFloats(pos[i], pos[i + 1], pos[i + 2]), hi.maximizeInPlaceFromFloats(pos[i], pos[i + 1], pos[i + 2]);
    const mid = lo.add(hi).scale(0.5), r = hi.subtract(lo).length() / 2, at = V(0, 0, 0);
    for (let i = 0; i < n; i++) {
      const M = B.Matrix.FromArray(m, i * 16), k = M.m;
      B.Vector3.TransformCoordinatesToRef(mid, M, at);
      this.ball.set([at.x, at.y, at.z, r * Math.max(Math.hypot(k[0], k[1], k[2]), Math.hypot(k[4], k[5], k[6]), Math.hypot(k[8], k[9], k[10]))], i * 4);
    }
    mesh.thinInstanceSetBuffer('matrix', this.now, 16, false);
    mesh.thinInstanceSetBuffer('color', this.hue, 4, false);
    mesh.thinInstanceRefreshBoundingInfo(false);
    mesh.alwaysSelectAsActiveMesh = true;
  }
  sift(planes: B.Plane[], sun: B.Vector3) {
    const b = this.ball, n = b.length / 4, down = Math.max(0.25, -sun.y);
    let k = 0;
    for (let i = 0; i < n; i++) {
      const x = b[i * 4], y = b[i * 4 + 1], z = b[i * 4 + 2], r = b[i * 4 + 3] + 0.6;
      // its shadow reaches from here to there
      const s = Math.min(8, (y + r) / down), sx = x + sun.x * s, sy = y + sun.y * s, sz = z + sun.z * s;
      let ok = true;
      for (const p of planes) {
        const a = p.normal.x * x + p.normal.y * y + p.normal.z * z + p.d;
        const e = p.normal.x * sx + p.normal.y * sy + p.normal.z * sz + p.d;
        if (a < -r && e < -r) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      this.now.set(this.all.subarray(i * 16, i * 16 + 16), k * 16);
      this.hue.set(this.tints.subarray(i * 4, i * 4 + 4), k * 4);
      k++;
    }
    if (!k && !this.shown) return;
    this.shown = k;
    this.mesh.setEnabled(k > 0);
    if (!k) return;
    this.mesh.thinInstanceCount = k;
    this.mesh.thinInstanceBufferUpdated('matrix');
    this.mesh.thinInstanceBufferUpdated('color');
  }
}
/** Off while a battle is on screen: fires and smoke of the place hold still. */
export const stage = { on: true };

export const LEAVES = /^(?!.*(Snow|Palm|_snow)).*(Tree_|Pine_|Bush|Grass|Fern|Clover|Plant_|hx_tree|hx_.*_trees|hx_hills|hx_mountain)/;
export const MOONLEAF = new B.Color3(0.55, 0.76, 1.12);

export class Kit {
  readonly root: B.TransformNode;
  r: () => number;
  /** the ground's height at a point, for things that stand on it */
  ground: (x: number, z: number) => number = () => 0;
  private slots = new Map<string, Slot>();
  private geos = new Map<string, Geo>();
  private waits: Promise<unknown>[] = [];
  private off: (() => void)[] = [];
  private myLamps: Lamp[] = [];
  private props = new Map<string, Prop>();
  private jobs: (() => void)[] = [];
  private casters: B.Mesh[] = [];
  private placed: Placed[] = [];
  dead = false;
  /** by moonlight leaves and grass lose their sunny yellow */
  night = false;
  /** how strong lamps are here */
  dim = 1;

  constructor(name: string, parent: B.TransformNode | null) {
    this.root = new B.TransformNode(name, scene);
    this.root.parent = parent;
    this.r = rng(name);
  }

  R(a: number, b: number) {
    return a + this.r() * (b - a);
  }
  pick<T>(l: T[]): T {
    return l[Math.floor(this.r() * l.length)];
  }

  // ---------------------------------------------------------------- models

  prop(name: string, x: number, z: number, o: PropOpts = {}) {
    if (!this.props.has(name)) this.waits.push(prop(name).then((p) => void this.props.set(name, p)).catch(() => undefined));
    const yaw = o.yaw ?? 0;
    const y = (o.y ?? 0) + this.ground(x, z);
    this.jobs.push(() => {
      const p = this.props.get(name);
      if (!p) return;
      const s = o.s ?? (o.w ? o.w / Math.max(p.max.x - p.min.x, p.max.z - p.min.z) : (o.h ?? 1) / Math.max(0.01, p.max.y - Math.max(p.min.y, p.max.y < 0.3 || o.centre ? p.min.y : 0)));
      const [a, b, c] = o.stretch ?? [1, 1, 1];
      const M = B.Matrix.Translation(o.centre ? -(p.min.x + p.max.x) / 2 : 0, p.min.y < -0.3 || o.centre ? -p.min.y : 0, o.centre ? -(p.min.z + p.max.z) / 2 : 0)
        .multiply(B.Matrix.Compose(V(s * a, s * b, s * c), B.Quaternion.RotationYawPitchRoll(yaw, o.tilt ?? 0, o.roll ?? 0), V(x, y, z)));
      const shadow = o.shadow !== false;
      const key = `${name}|${o.glow ?? ''}|${o.wind ?? 0}|${shadow}`;
      let q = this.slots.get(key);
      if (!q) this.slots.set(key, (q = { name, o: { glow: o.glow, wind: o.wind }, shadow, m: [], c: [] }));
      q.m.push(...M.asArray());
      const t = hex(o.tint ?? 0xffffff).scale(o.boost ?? 1);
      if (this.night && !o.warm && LEAVES.test(name)) t.multiplyInPlace(MOONLEAF);
      q.c.push(t.r, t.g, t.b, 1);
    });
  }

  // ---------------------------------------------------------------- our own shapes

  private geo(mat: MatName, x: number, z: number, shadow: boolean): Geo {
    const key = `${mat}|${shadow}|${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`;
    let g = this.geos.get(key);
    if (!g) this.geos.set(key, (g = { pos: [], nor: [], uv: [], col: [], idx: [] }));
    return g;
  }
  private quad(g: Geo, p: B.Vector3[], n: B.Vector3, uv: number[][], c: B.Color3) {
    const i = g.pos.length / 3;
    p.forEach((v, k) => {
      g.pos.push(v.x, v.y, v.z);
      g.nor.push(n.x, n.y, n.z);
      g.uv.push(uv[k][0], uv[k][1]);
      g.col.push(c.r, c.g, c.b, 1);
    });
    if (p.length === 4) g.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    else g.idx.push(i, i + 1, i + 2);
  }

  /** A box standing at height y, middled on (x, z). */
  box(mat: MatName, x: number, y: number, z: number, w: number, h: number, d: number, o: BoxOpts = {}) {
    const g = this.geo(mat, x, z, o.shadow !== false);
    const M = B.Matrix.Compose(V(1, 1, 1), B.Quaternion.RotationYawPitchRoll(o.yaw ?? 0, o.tilt ?? 0, o.roll ?? 0), V(x, y + h / 2, z));
    const c = hex(o.color ?? 0xffffff);
    const top = o.top === undefined ? c : hex(o.top);
    const k = o.uv ?? 0.5;
    const X = w / 2, Y = h / 2, Z = d / 2;
    const P = (a: number, b: number, e: number) => B.Vector3.TransformCoordinates(V(a, b, e), M);
    const N = (a: number, b: number, e: number) => B.Vector3.TransformNormal(V(a, b, e), M);
    const u0 = (x + z) * k;
    const v0 = y * k;
    // planks run along the longer side
    const uv = (a: number, b: number) => (a >= b ? [[u0, v0], [u0 + a * k, v0], [u0 + a * k, v0 + b * k], [u0, v0 + b * k]] : mat === 'wood' ? [[v0, u0], [v0, u0 + a * k], [v0 + b * k, u0 + a * k], [v0 + b * k, u0]] : [[u0, v0], [u0 + a * k, v0], [u0 + a * k, v0 + b * k], [u0, v0 + b * k]]);
    this.quad(g, [P(-X, -Y, -Z), P(X, -Y, -Z), P(X, Y, -Z), P(-X, Y, -Z)], N(0, 0, -1), uv(w, h), c);
    this.quad(g, [P(X, -Y, Z), P(-X, -Y, Z), P(-X, Y, Z), P(X, Y, Z)], N(0, 0, 1), uv(w, h), c);
    this.quad(g, [P(-X, -Y, Z), P(-X, -Y, -Z), P(-X, Y, -Z), P(-X, Y, Z)], N(-1, 0, 0), uv(d, h), c);
    this.quad(g, [P(X, -Y, -Z), P(X, -Y, Z), P(X, Y, Z), P(X, Y, -Z)], N(1, 0, 0), uv(d, h), c);
    this.quad(g, [P(-X, Y, -Z), P(X, Y, -Z), P(X, Y, Z), P(-X, Y, Z)], N(0, 1, 0), uv(w, d), top);
    this.quad(g, [P(-X, -Y, Z), P(X, -Y, Z), P(X, -Y, -Z), P(-X, -Y, -Z)], N(0, -1, 0), uv(w, d), c);
  }

  /** A flat shape from corners given anticlockwise as seen from the front; uv are repeats. */
  face(mat: MatName, p: [number, number, number][], uv: number[][], color = 0xffffff, both = false) {
    const v = p.map((q) => V(...q));
    const g = this.geo(mat, v[0].x, v[0].z, true);
    const n = B.Vector3.Cross(v[2].subtract(v[0]), v[1].subtract(v[0])).normalize();
    this.quad(g, v, n, uv, hex(color));
    if (both) this.quad(g, [...v].reverse(), n.negate(), [...uv].reverse(), hex(color));
  }

  /** A turned shape: profile of [radius, height] from bottom to top. */
  lathe(mat: MatName, x: number, y: number, z: number, profile: [number, number][], o: { color?: number; sides?: number; smooth?: boolean; shadow?: boolean; yaw?: number; stretch?: [number, number] } = {}) {
    const g = this.geo(mat, x, z, o.shadow !== false);
    const n = o.sides ?? 10;
    const c = hex(o.color ?? 0xffffff);
    const [sx, sz] = o.stretch ?? [1, 1];
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 + (o.yaw ?? 0);
      const a1 = ((i + 1) / n) * Math.PI * 2 + (o.yaw ?? 0);
      for (let k = 0; k + 1 < profile.length; k++) {
        const [r0, h0] = profile[k];
        const [r1, h1] = profile[k + 1];
        if (r0 < 1e-4 && r1 < 1e-4) continue;
        const q = (r: number, h: number, a: number) => V(x + Math.sin(a) * r * sx, y + h, z + Math.cos(a) * r * sz);
        const nv = (a: number) => V(Math.sin(a) * (h1 - h0), r0 - r1, Math.cos(a) * (h1 - h0)).normalize();
        const j = g.pos.length / 3;
        const am = (a0 + a1) / 2;
        for (const [r, h, a] of [[r0, h0, a0], [r0, h0, a1], [r1, h1, a1], [r1, h1, a0]]) {
          const v = q(r, h, a);
          const m = nv(o.smooth === false ? am : a);
          g.pos.push(v.x, v.y, v.z);
          g.nor.push(m.x, m.y, m.z);
          g.uv.push((a / 6.28) * 3, h);
          g.col.push(c.r, c.g, c.b, 1);
        }
        g.idx.push(j, j + 2, j + 1, j, j + 3, j + 2);
      }
    }
  }
  ball(mat: MatName, x: number, y: number, z: number, r: number, o: { color?: number; sides?: number; tall?: number } = {}) {
    const n = 6;
    const t = o.tall ?? 1;
    this.lathe(mat, x, y, z, Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [Math.sin(a) * r + 1e-5, (1 - Math.cos(a)) * r * t] as [number, number]; }), o);
  }

  // ---------------------------------------------------------------- light and life

  lamp(x: number, y: number, z: number, color: number, power: number, range = 6, flicker = 0) {
    const l: Lamp = { pos: V(x, y, z), color: hex(color), power: power * this.dim, range, flicker };
    this.myLamps.push(l);
    return l;
  }
  tick(f: (dt: number, now: number) => void) {
    this.jobs.push(() => this.off.push(onTick((dt, now) => stage.on && f(dt, now))));
  }
  onDispose(f: () => void) {
    this.off.push(f);
  }
  /** Something built with Babylon itself. */
  mesh(m: B.AbstractMesh, shadow = true) {
    m.parent = this.root;
    m.isPickable = false;
    m.receiveShadows = true;
    if (shadow && m instanceof B.Mesh) this.casters.push(m);
  }
  wait(p: Promise<unknown>) {
    this.waits.push(p);
  }

  puff(o: Omit<Puff, 'pos' | 'vel'> & { pos: [number, number, number]; vel?: [number, number, number] }) {
    puff({ ...o, pos: V(...o.pos), vel: o.vel && V(...o.vel) });
  }
  /** A flame of licking sprites. */
  fire(x: number, y: number, z: number, size = 0.4, color = 0xff9040, near: () => boolean = () => true) {
    let left = this.r() * 100;
    this.tick((dt) => {
      left -= dt;
      if (left > 0) return;
      left = 60;
      if (!near()) return;
      const a = Math.random() * 6.3;
      puff({ pos: V(x + Math.cos(a) * size * 0.25, y, z + Math.sin(a) * size * 0.25), vel: V(0, (0.9 + Math.random() * 0.9) * size * 2, 0), life: 280 + Math.random() * 260, size, size1: size * 0.15, color, tex: 'flame', power: 1.5 });
    });
  }
  /** A soft light in the air that breathes. */
  halo(x: number, y: number, z: number, color: number, size = 1.2, power = 0.5, near: () => boolean = () => true) {
    let left = this.r() * 200;
    this.tick((dt) => {
      left -= dt;
      if (left > 0) return;
      left = 420;
      if (near()) puff({ pos: V(x, y, z), life: 1100, size, size1: size * 1.06, color, power, fadeIn: 0.4 });
    });
  }

  // ---------------------------------------------------------------- done

  async build(): Promise<this> {
    await Promise.all(this.waits);
    if (this.dead) return this;
    for (const j of this.jobs) j();
    this.jobs = [];
    for (const [key, s] of this.slots) {
      const p = this.props.get(s.name)!;
      p.parts.forEach((part, i) => {
        const m = new B.Mesh(key + i, scene);
        part.geo.applyToMesh(m);
        m.material = placeMat(part.mat, s.o);
        m.parent = this.root;
        m.isPickable = false;
        m.receiveShadows = true;
        m.freezeWorldMatrix();
        this.placed.push(new Placed(m, s.m, s.c, part.geo.positions!));
        if (s.shadow) this.casters.push(m);
      });
    }
    for (const [key, g] of this.geos) {
      const [mat, sh] = key.split('|');
      const m = new B.Mesh(key, scene);
      const d = new B.VertexData();
      d.positions = g.pos;
      d.normals = g.nor;
      d.uvs = g.uv;
      d.colors = g.col;
      // built anticlockwise; Babylon's left-handed front faces run the other way
      for (let i = 0; i < g.idx.length; i += 3) {
        const [a, b, c] = [g.idx[i], g.idx[i + 1], g.idx[i + 2]];
        const at = (k: number) => V(g.pos[k * 3], g.pos[k * 3 + 1], g.pos[k * 3 + 2]);
        const n = B.Vector3.Cross(at(b).subtract(at(a)), at(c).subtract(at(a)));
        if (n.x * g.nor[a * 3] + n.y * g.nor[a * 3 + 1] + n.z * g.nor[a * 3 + 2] > 0) {
          g.idx[i + 1] = c;
          g.idx[i + 2] = b;
        }
      }
      d.indices = g.idx;
      d.applyToMesh(m);
      m.material = own(mat as MatName);
      m.parent = this.root;
      m.isPickable = false;
      m.receiveShadows = true;
      m.freezeWorldMatrix();
      if (sh === 'true' && mat !== 'glow' && mat !== 'glass') this.casters.push(m);
    }
    for (const m of this.casters) shadows.addShadowCaster(m, false);
    for (const l of this.myLamps) lamps.add(l);
    this.sift(true);
    const look = scene.onBeforeRenderObservable.add(() => this.sift());
    this.off.push(() => scene.onBeforeRenderObservable.remove(look));
    return this;
  }

  private seen = { p: new B.Vector3(1e9, 0, 0), f: V(0, 0, 0), fov: 0, sun: V(0, 0, 0) };
  /** Leaves out what the camera can't see, whenever it has moved a little. */
  private sift(now = false) {
    if (!this.placed.length || (!now && !this.root.isEnabled())) return;
    const c = camera.globalPosition, f = camera.getForwardRay(1).direction, o = this.seen;
    if (!now && B.Vector3.DistanceSquared(c, o.p) < 0.16 && B.Vector3.DistanceSquared(f, o.f) < 0.0004 && Math.abs(camera.fov - o.fov) < 0.01 && B.Vector3.DistanceSquared(sun.direction, o.sun) < 0.001) return;
    o.p.copyFrom(c);
    o.f.copyFrom(f);
    o.sun.copyFrom(sun.direction);
    o.fov = camera.fov;
    const planes = B.Frustum.GetPlanes(camera.getViewMatrix(true).multiply(camera.getProjectionMatrix(true)));
    for (const q of this.placed) q.sift(planes, sun.direction);
  }

  /** Lamps and shadows off while a battle is on screen, and back again. */
  show(v: boolean) {
    for (const l of this.myLamps) if (v) lamps.add(l); else lamps.delete(l);
  }

  dispose() {
    this.dead = true;
    for (const f of this.off) f();
    for (const m of this.casters) shadows.removeShadowCaster(m, false);
    for (const l of this.myLamps) lamps.delete(l);
    this.root.dispose(false, false);
  }
}
