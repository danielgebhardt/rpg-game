/** Collects boxes, planes and lathes by material and turns each into one mesh, so a whole town is a few dozen draw calls. */
import * as THREE from 'three';
import { dataTex, normals, pix, rgba, TPU, type Pix } from './tex';
import { patch, type PatchOpts } from './patch';

export interface MatOpts extends PatchOpts {
  color?: number;
  emissive?: number;
  /** glow only where the texture is bright */
  glowMap?: boolean;
  cut?: boolean;
  double?: boolean;
  gloss?: boolean;
  opacity?: number;
}

/** the bytes of a texture and its normals, worked out ahead of time by warm.ts */
export interface TexBytes {
  map: Uint8Array<ArrayBuffer>;
  normal: Uint8Array<ArrayBuffer>;
}
const ready = new Map<string, TexBytes>();
export const giveTexture = (name: string, b: TexBytes) => void (texCache.has(name) || ready.set(name, b));
export const madeTextures = () => texCache.entries();
const texCache = new Map<string, { map: THREE.Texture; normal: THREE.Texture; p: Pix }>();
export function texture(name: string) {
  let t = texCache.get(name);
  if (!t) {
    const p = pix(name);
    const b = ready.get(name);
    ready.delete(name);
    t = { p, map: dataTex(b?.map ?? rgba(p), p.w, p.h, true), normal: dataTex(b?.normal ?? normals(p.height, p.w, p.h, p.bump * 1.6), p.w, p.h, false) };
    texCache.set(name, t);
  }
  return t;
}

const matCache = new Map<string, THREE.Material>();
/** A lit material for a named pixel texture. */
export function mat(name: string, o: MatOpts = {}): THREE.Material {
  const key = name + JSON.stringify(o);
  let m = matCache.get(key);
  if (!m) {
    const t = name === 'flat' ? null : texture(name);
    const base = {
      map: t?.map ?? null,
      normalMap: o.cut ? null : (t?.normal ?? null),
      vertexColors: true,
      color: o.color ?? 0xffffff,
      emissive: o.emissive ?? 0,
      emissiveMap: o.emissive && o.glowMap ? t?.map : null,
      alphaTest: o.cut ? 0.5 : 0,
      side: o.double || o.cut ? THREE.DoubleSide : THREE.FrontSide,
      transparent: o.opacity !== undefined,
      opacity: o.opacity ?? 1,
    };
    m = o.gloss ? new THREE.MeshStandardMaterial({ ...base, roughness: 0.3, metalness: 0.1 }) : new THREE.MeshLambertMaterial(base);
    patch(m, { wind: o.wind, fade: o.fade, upNormal: o.upNormal });
    m.name = key;
    matCache.set(key, m);
  }
  return m;
}

interface Buf {
  m: THREE.Material;
  pos: number[];
  nor: number[];
  uv: number[];
  col: number[];
  cast: boolean;
  size: [number, number];
}

export type V3 = [number, number, number];
export type Shade = number | ((x: number, y: number, z: number) => number);

export class Geo {
  private bufs = new Map<string, Buf>();
  private m = new THREE.Matrix4();
  private stack: THREE.Matrix4[] = [];
  private v = new THREE.Vector3();
  private nm = new THREE.Matrix3();
  /** colour multiplier applied to everything added */
  tint: [number, number, number] = [1, 1, 1];
  /** whether what is added next throws a shadow; small things on walls needn't, and shadows are drawn many times over at night */
  cast = true;

  push(x: number, y: number, z: number, ry = 0, s = 1, rx = 0, rz = 0) {
    this.stack.push(this.m.clone());
    this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s)));
    this.nm.getNormalMatrix(this.m);
    return this;
  }
  pop() {
    this.m = this.stack.pop() ?? new THREE.Matrix4();
    this.nm.getNormalMatrix(this.m);
    return this;
  }

  buf(m: THREE.Material, cast = this.cast): Buf {
    const key = m.uuid + cast;
    let b = this.bufs.get(key);
    if (!b) {
      const map = (m as THREE.MeshLambertMaterial).map;
      const img = map?.image as { width: number; height: number } | undefined;
      b = { m, pos: [], nor: [], uv: [], col: [], cast, size: [(img?.width ?? TPU) / TPU, (img?.height ?? TPU) / TPU] };
      this.bufs.set(key, b);
    }
    return b;
  }

  tri(b: Buf, p: V3[], n: V3, uv: [number, number][], c: number[]) {
    for (let i = 0; i < 3; i++) {
      this.v.set(...p[i]).applyMatrix4(this.m);
      b.pos.push(this.v.x, this.v.y, this.v.z);
      this.v.set(...n).applyMatrix3(this.nm).normalize();
      b.nor.push(this.v.x, this.v.y, this.v.z);
      b.uv.push(uv[i][0], uv[i][1]);
      b.col.push(c[i] * this.tint[0], c[i] * this.tint[1], c[i] * this.tint[2]);
    }
  }

  /** Four corners: top-left, top-right, bottom-right, bottom-left as seen from the front. uv in tiles (w x h from [u0,v0]). */
  quad(m: THREE.Material, a: V3, b: V3, c: V3, d: V3, o: { uv?: [number, number, number, number]; full?: boolean; shade?: Shade; cast?: boolean; n?: V3 } = {}) {
    const bf = this.buf(m, o.cast ?? this.cast);
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n: V3 = o.n ?? [e2[1] * e1[2] - e2[2] * e1[1], e2[2] * e1[0] - e2[0] * e1[2], e2[0] * e1[1] - e2[1] * e1[0]];
    const l = Math.hypot(...n) || 1;
    n = [n[0] / l, n[1] / l, n[2] / l];
    const w = Math.hypot(...(e1 as V3));
    const h = Math.hypot(...(e2 as V3));
    const [u0, v0, uw, vh] = o.full ? [0, 0, bf.size[0], bf.size[1]] : (o.uv ?? [0, 0, w, h]);
    const U = (x: number) => x / bf.size[0];
    const V = (y: number) => y / bf.size[1];
    const s = (p: V3) => (typeof o.shade === 'function' ? o.shade(...p) : (o.shade ?? 1));
    const uvs: [number, number][] = [[U(u0), V(v0)], [U(u0 + uw), V(v0)], [U(u0 + uw), V(v0 + vh)], [U(u0), V(v0 + vh)]];
    this.tri(bf, [a, d, c], n, [uvs[0], uvs[3], uvs[2]], [s(a), s(d), s(c)]);
    this.tri(bf, [a, c, b], n, [uvs[0], uvs[2], uvs[1]], [s(a), s(c), s(b)]);
  }

  /** A box standing on y (x, z are its centre). `m` for all sides, or per side. */
  box(m: THREE.Material | { side: THREE.Material; top: THREE.Material; front?: THREE.Material }, x: number, y: number, z: number, w: number, h: number, d: number, o: { shade?: Shade; bottom?: boolean; uvJ?: number; full?: boolean } = {}) {
    const side = m instanceof THREE.Material ? m : m.side;
    const top = m instanceof THREE.Material ? m : m.top;
    const front = m instanceof THREE.Material ? m : (m.front ?? m.side);
    const x0 = x - w / 2;
    const x1 = x + w / 2;
    const z0 = z - d / 2;
    const z1 = z + d / 2;
    const y1 = y + h;
    const sh = o.shade ?? ((_x: number, yy: number) => (yy <= y + 0.001 && y < 0.2 ? 0.62 : 1));
    const j = o.uvJ ?? ((x * 7.3 + z * 3.1) % 5);
    const q = { shade: sh, full: o.full };
    this.quad(front, [x0, y1, z1], [x1, y1, z1], [x1, y, z1], [x0, y, z1], { ...q, uv: [j, 0, w, h] });
    this.quad(side, [x1, y1, z0], [x0, y1, z0], [x0, y, z0], [x1, y, z0], { ...q, uv: [j, 0, w, h] });
    this.quad(side, [x0, y1, z0], [x0, y1, z1], [x0, y, z1], [x0, y, z0], { ...q, uv: [j, 0, d, h] });
    this.quad(side, [x1, y1, z1], [x1, y1, z0], [x1, y, z0], [x1, y, z1], { ...q, uv: [j, 0, d, h] });
    this.quad(top, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], { ...q, shade: typeof sh === 'number' ? sh : 1, uv: [j, j, w, d] });
    if (o.bottom) this.quad(side, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { ...q });
  }

  /** A turned shape: profile of [radius, y] from bottom to top. */
  lathe(m: THREE.Material, x: number, y: number, z: number, prof: [number, number][], seg = 10, o: { shade?: number; uvW?: number; jitter?: (a: number, y: number) => number } = {}) {
    const b = this.buf(m);
    const uw = o.uvW ?? 1.5;
    const sh = o.shade ?? 1;
    const R = (r: number, a: number, yy: number) => r * (o.jitter ? o.jitter(a, yy) : 1);
    let len = 0;
    for (let i = 0; i + 1 < prof.length; i++) {
      const [r0, y0] = prof[i];
      const [r1, y1] = prof[i + 1];
      const l = Math.hypot(r1 - r0, y1 - y0);
      const ny = (r0 - r1) / (l || 1);
      const nr = (y1 - y0) / (l || 1);
      for (let k = 0; k < seg; k++) {
        const a0 = (k / seg) * Math.PI * 2;
        const a1 = ((k + 1) / seg) * Math.PI * 2;
        const P = (r: number, a: number, yy: number): V3 => [x + Math.cos(a) * R(r, a, yy), y + yy, z + Math.sin(a) * R(r, a, yy)];
        const am = (a0 + a1) / 2;
        const n: V3 = [Math.cos(am) * nr, ny, Math.sin(am) * nr];
        const u0 = ((k / seg) * uw) / b.size[0];
        const u1 = (((k + 1) / seg) * uw) / b.size[0];
        const v0 = -len / b.size[1];
        const v1 = -(len + l) / b.size[1];
        const s0 = sh * (y + y0 < 0.05 ? 0.6 : 1);
        this.tri(b, [P(r0, a0, y0), P(r1, a0, y1), P(r1, a1, y1)], n, [[u0, v0], [u0, v1], [u1, v1]], [s0, sh, sh]);
        this.tri(b, [P(r0, a0, y0), P(r1, a1, y1), P(r0, a1, y0)], n, [[u0, v0], [u1, v1], [u1, v0]], [s0, sh, s0]);
      }
      len += l;
    }
  }

  /** A lumpy boulder. */
  rock(m: THREE.Material, x: number, y: number, z: number, rx: number, ry: number, rz: number, seed: number, detail = 1, shade = 1) {
    const g = new THREE.IcosahedronGeometry(1, detail);
    const p = g.getAttribute('position');
    const b = this.buf(m);
    const pts: V3[] = [];
    for (let i = 0; i < p.count; i++) {
      const [px, py, pz] = [p.getX(i), p.getY(i), p.getZ(i)];
      const k = 0.82 + 0.36 * frac(Math.sin((Math.round(px * 50) * 12.9 + Math.round(py * 50) * 78.2 + Math.round(pz * 50) * 37.7 + seed * 11.3)) * 4375.5);
      pts.push([x + px * k * rx, y + Math.max(-0.1, py * k * ry), z + pz * k * rz]);
    }
    for (let i = 0; i < pts.length; i += 3) {
      const [a, c, d] = [pts[i], pts[i + 1], pts[i + 2]];
      const e1 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const n: V3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      if (!Math.hypot(...n)) continue;
      const uv = (q: V3): [number, number] => (Math.abs(n[1]) > Math.hypot(n[0], n[2]) ? [(q[0] + seed) / b.size[0], q[2] / b.size[1]] : [(q[0] + q[2] + seed) / b.size[0], -q[1] / b.size[1]]);
      const s = (q: V3) => shade * (0.55 + 0.45 * Math.min(1, Math.max(0, (q[1] - y) / (ry * 0.6))));
      this.tri(b, [a, c, d], n, [uv(a), uv(c), uv(d)], [s(a), s(c), s(d)]);
    }
  }

  build(parent: THREE.Object3D) {
    for (const b of this.bufs.values())
      for (const q of pieces(b)) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(q.pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(q.nor, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(q.uv, 2));
        g.setAttribute('color', new THREE.Float32BufferAttribute(q.col, 3));
        g.computeBoundingSphere();
        // leaves and grass sway
        g.boundingSphere!.radius += 0.6;
        const mesh = new THREE.Mesh(g, b.m);
        mesh.castShadow = b.cast;
        mesh.receiveShadow = true;
        parent.add(mesh);
      }
    this.bufs.clear();
  }
}
/** Large ones are cut into squares of the map, so only what is near the picture is drawn. */
const TILE = 14;
const MANY = 3000;
function pieces(b: Buf): Pick<Buf, 'pos' | 'nor' | 'uv' | 'col'>[] {
  const n = b.pos.length / 9;
  if (!n) return [];
  if (n < MANY) return [b];
  const at = new Map<number, Pick<Buf, 'pos' | 'nor' | 'uv' | 'col'>>();
  const put = (to: number[], from: number[], i: number, k: number) => {
    for (let j = i * k; j < (i + 1) * k; j++) to.push(from[j]);
  };
  for (let i = 0; i < n; i++) {
    const key = Math.floor(b.pos[i * 9] / TILE) * 1000 + Math.floor(b.pos[i * 9 + 2] / TILE);
    let q = at.get(key);
    if (!q) at.set(key, (q = { pos: [], nor: [], uv: [], col: [] }));
    put(q.pos, b.pos, i, 9);
    put(q.nor, b.nor, i, 9);
    put(q.uv, b.uv, i, 6);
    put(q.col, b.col, i, 9);
  }
  return [...at.values()];
}
const frac = (v: number) => v - Math.floor(v);
