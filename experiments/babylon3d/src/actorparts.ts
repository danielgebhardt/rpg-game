/** Small modelling tools for actors: smooth primitives, bits from the prop packs, colours, and hanging things on bones. */
import { B, hex, scene, shadows } from './engine';
import { prop, type Clone } from './models';

export const mix = (a: number, b: number, k: number) => {
  const c = (s: number) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return (c(16) << 16) | (c(8) << 8) | c(0);
};
export const light = (c: number, k: number) => mix(c, 0xffffff, k);
export const dark = (c: number, k: number) => mix(c, 0x000000, k);
/** Pixel-art tints can be nearly black; a lit 3D figure needs a little more to read. */
export const lift = (c: number, min = 62) => {
  const l = 0.3 * ((c >> 16) & 255) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255);
  return l >= min ? c : mix(c, 0x9a90b8, (min - l) / (150 - l));
};
export const luma = (c: number) => 0.3 * ((c >> 16) & 255) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255);

export interface MatOpts {
  glow?: number;
  /** unlit, for flames and eyes */
  flat?: boolean;
  shine?: number;
  alpha?: number;
  two?: boolean;
}
/** The materials and meshes of one hand-built or decorated actor. */
export class Kit {
  mats = new Set<B.StandardMaterial>();
  meshes: B.Mesh[] = [];

  private made = new Map<string, B.StandardMaterial>();
  mat(color: number, o: MatOpts = {}): B.StandardMaterial {
    const key = color + JSON.stringify(o);
    const had = this.made.get(key);
    if (had) return had;
    const m = new B.StandardMaterial('part', scene);
    m.diffuseColor = hex(o.flat ? color : dark(color, Math.max(0, 1 - 214 / Math.max(1, luma(color)))));
    const s = o.shine ?? 0.08;
    m.specularColor = new B.Color3(s, s, s);
    m.specularPower = s > 0.3 ? 70 : 24;
    m.maxSimultaneousLights = 5;
    if (o.glow != null) m.emissiveColor = hex(o.glow);
    if (o.flat) {
      m.disableLighting = true;
      m.emissiveColor = hex(o.glow ?? color);
    }
    if (o.alpha != null) m.alpha = o.alpha;
    if (o.two) {
      m.backFaceCulling = false;
      m.twoSidedLighting = true;
    }
    this.mats.add(m);
    this.made.set(key, m);
    return m;
  }

  /** nodes and meshes that move by themselves */
  live = new Set<B.Node>();
  move<T extends B.Node>(n: T): T {
    this.live.add(n);
    return n;
  }
  /**
   * Joins everything that moves together and shares a material into one mesh, so a figure made of hundreds of bits costs a handful of
   * draws. Bits are joined under the nearest moving node above them: a `live` one or one of the model's own (`skeleton`).
   */
  finish(skeleton: Set<B.Node>, top: B.Node) {
    const groups = new Map<string, { root: B.Node; list: B.Mesh[] }>();
    const nodes = new Set<B.Node>();
    for (const m of this.meshes) {
      if (this.live.has(m)) continue;
      let r = m.parent;
      while (r && r !== top && !this.live.has(r) && !skeleton.has(r)) {
        nodes.add(r);
        r = r.parent;
      }
      if (!r) continue;
      const k = r.uniqueId + ':' + m.material!.uniqueId;
      const g = groups.get(k);
      if (g) g.list.push(m);
      else groups.set(k, { root: r, list: [m] });
    }
    const world = (n: B.Node): B.Matrix => {
      const l = (n as B.TransformNode).computeWorldMatrix ? (n as B.TransformNode).computeWorldMatrix(true) : n.getWorldMatrix();
      return l;
    };
    const fresh = (n: B.Node): B.Matrix => {
      if (n.parent) fresh(n.parent);
      return world(n);
    };
    for (const { root, list } of groups.values()) {
      const inv = fresh(root).clone().invert();
      const tex = !!(list[0].material as B.StandardMaterial).diffuseTexture;
      const parts = list.map((m) => {
        const v = B.VertexData.ExtractFromMesh(m, true, true);
        const o = new B.VertexData();
        o.positions = v.positions;
        o.normals = v.normals;
        o.indices = v.indices;
        if (tex) o.uvs = v.uvs;
        // sheets and lathes carry their own winding: keep each side as it was drawn
        o.transform(fresh(m).multiply(inv));
        return o;
      });
      const v = parts[0];
      if (parts.length > 1) v.merge(parts.slice(1), true);
      const j = new B.Mesh('joined', scene);
      v.applyToMesh(j);
      const mat = list[0].material!;
      j.alphaIndex = list[0].alphaIndex;
      for (const m of list) {
        shadows.removeShadowCaster(m, false);
        m.dispose(false, false);
      }
      const gone = new Set(list);
      this.meshes = this.meshes.filter((m) => !gone.has(m));
      this.own(j, mat, root);
    }
    for (const n of nodes) if (!n.getChildren().length) n.dispose();
    for (const n of nodes) if (!n.isDisposed() && !n.getDescendants(false).length) n.dispose();
  }

  own(m: B.Mesh, mat: B.Material, parent?: B.Node | null) {
    m.material = mat;
    m.isPickable = false;
    m.receiveShadows = true;
    if (parent) m.parent = parent;
    if (!(mat as B.StandardMaterial).disableLighting && (mat as B.StandardMaterial).alpha > 0.9) shadows.addShadowCaster(m, false);
    this.meshes.push(m);
    return m;
  }

  ball(mat: B.Material, parent: B.Node | null, x: number, y: number, z: number, rx: number, ry = rx, rz = rx, seg = 12) {
    const m = this.own(B.MeshBuilder.CreateSphere('ball', { diameter: 2, segments: seg }, scene), mat, parent);
    m.position.set(x, y, z);
    m.scaling.set(rx, ry, rz);
    return m;
  }
  /** a tapering tube through points, radius per point */
  tube(mat: B.Material, parent: B.Node | null, pts: number[][], r: number[], sides = 10) {
    const m = B.MeshBuilder.CreateTube('tube', { path: smooth(pts), radiusFunction: (i) => at01(r, i / (SM * (pts.length - 1))), tessellation: sides, cap: B.Mesh.CAP_ALL }, scene);
    return this.own(m, mat, parent);
  }
  cone(mat: B.Material, parent: B.Node | null, x: number, y: number, z: number, h: number, d0: number, d1 = 0, sides = 10) {
    const m = this.own(B.MeshBuilder.CreateCylinder('cone', { height: h, diameterBottom: d0, diameterTop: d1, tessellation: sides }, scene), mat, parent);
    m.bakeTransformIntoVertices(B.Matrix.Translation(0, h / 2, 0));
    m.position.set(x, y, z);
    return m;
  }
  ring(mat: B.Material, parent: B.Node | null, x: number, y: number, z: number, d: number, th: number, seg = 28) {
    const m = this.own(B.MeshBuilder.CreateTorus('ring', { diameter: d, thickness: th, tessellation: seg }, scene), mat, parent);
    m.position.set(x, y, z);
    return m;
  }
  /** a rounded lump, pushed about by noise: boulders, mud, moss */
  rock(mat: B.Material, parent: B.Node | null, x: number, y: number, z: number, r: number, seed = 1, rough = 0.25, flat = true) {
    const m = B.MeshBuilder.CreateIcoSphere('rock', { radius: 1, subdivisions: 2, flat: false, updatable: true }, scene);
    const p = m.getVerticesData('position')!;
    for (let i = 0; i < p.length; i += 3) {
      const k = 1 + rough * (Math.sin(p[i] * 3.1 + seed * 7) * Math.cos(p[i + 1] * 2.7 + seed * 3) + 0.5 * Math.sin(p[i + 2] * 5.3 + seed));
      p[i] *= k;
      p[i + 1] *= k;
      p[i + 2] *= k;
    }
    m.updateVerticesData('position', p);
    if (flat) m.convertToFlatShadedMesh();
    else m.createNormals(true);
    this.own(m, mat, parent);
    m.position.set(x, y, z);
    m.scaling.setAll(r);
    return m;
  }
  lathe(mat: B.Material, parent: B.Node | null, shape: number[][], seg = 24) {
    const m = B.MeshBuilder.CreateLathe('lathe', { shape: smooth(shape), tessellation: seg, sideOrientation: B.Mesh.DOUBLESIDE }, scene);
    return this.own(m, mat, parent);
  }
  box(mat: B.Material, parent: B.Node | null, x: number, y: number, z: number, w: number, h: number, d: number) {
    const m = this.own(B.MeshBuilder.CreateBox('box', { width: w, height: h, depth: d }, scene), mat, parent);
    m.position.set(x, y, z);
    return m;
  }
  /** a flat shape in the xy plane, both sides drawn */
  sheet(mat: B.StandardMaterial, parent: B.Node | null, outline: number[][]) {
    mat.backFaceCulling = false;
    mat.twoSidedLighting = true;
    const pos = outline.flatMap(([x, y, z = 0]) => [x, y, z]);
    // cut ears until nothing is left; outlines are small
    const idx: number[] = [];
    const area = (p: number[], q: number[], r: number[]) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    let sum = 0;
    outline.forEach((p, i) => { const q = outline[(i + 1) % outline.length]; sum += p[0] * q[1] - q[0] * p[1]; });
    const left = outline.map((_, i) => i);
    if (sum < 0) left.reverse();
    for (let guard = 0; left.length > 2 && guard < 500; guard++) {
      const i = guard % left.length;
      const [p, q, r] = [left[(i + left.length - 1) % left.length], left[i], left[(i + 1) % left.length]];
      const [P, Q, R] = [outline[p], outline[q], outline[r]];
      if (area(P, Q, R) <= 1e-9 && left.length > 3) continue;
      if (left.some((k) => k !== p && k !== q && k !== r && area(P, Q, outline[k]) > 0 && area(Q, R, outline[k]) > 0 && area(R, P, outline[k]) > 0)) continue;
      idx.push(p, q, r);
      left.splice(i, 1);
    }
    const v = new B.VertexData();
    v.positions = pos;
    v.indices = idx;
    v.normals = [];
    B.VertexData.ComputeNormals(pos, idx, v.normals);
    const m = new B.Mesh('sheet', scene);
    v.applyToMesh(m);
    return this.own(m, mat, parent);
  }
  /** a model from the prop packs, resized so it is `size` tall (or wide), standing on its point */
  async bit(name: string, parent: B.Node | null, x: number, y: number, z: number, size: number, color?: number | B.StandardMaterial, o: MatOpts = {}) {
    const p = await prop(name);
    const g = new B.TransformNode(name, scene);
    g.parent = parent;
    const s = size / Math.max(p.max.y - p.min.y, p.max.x - p.min.x, p.max.z - p.min.z);
    const c = p.min.add(p.max).scale(0.5);
    let own: B.StandardMaterial | undefined;
    if (color instanceof B.StandardMaterial) own = color;
    else if (color != null) own = this.mat(color, o);
    for (const q of p.parts) {
      const m = new B.Mesh(name, scene);
      q.geo.applyToMesh(m);
      let mat = own;
      if (!mat) {
        mat = q.mat.clone(q.mat.name) as B.StandardMaterial;
        this.mats.add(mat);
      }
      this.own(m, mat, g);
      m.position.set(-c.x, -p.min.y, -c.z);
    }
    g.position.set(x, y, z);
    g.scaling.setAll(s);
    return g;
  }
}

const SM = 6;
function smooth(p: number[][]) {
  if (p.length < 3) {
    const o: B.Vector3[] = [];
    for (let i = 0; i <= SM; i++) o.push(new B.Vector3(...([0, 1, 2].map((a) => (p[0][a] ?? 0) + ((p[1][a] ?? 0) - (p[0][a] ?? 0)) * (i / SM)) as [number, number, number])));
    return o;
  }
  return B.Curve3.CreateCatmullRomSpline(p.map((q) => new B.Vector3(q[0], q[1], q[2] ?? 0)), SM).getPoints();
}
export const at01 = (r: number[], k: number) => {
  const f = Math.min(0.9999, Math.max(0, k)) * (r.length - 1);
  const i = Math.floor(f);
  return r.length === 1 ? r[0] : r[i] + (r[i + 1] - r[i]) * (f - i);
};

/** The bone's node in a cloned model. */
export const bone = (c: Clone, name: string): B.TransformNode | undefined => c.root.getDescendants(false, (n) => n.name === name)[0] as B.TransformNode | undefined;

/** Hangs `node`, placed in the model's own upright space (feet at 0, facing +z, unscaled), on a bone so it moves with it. */
export function pin(c: Clone, boneName: string, node: B.TransformNode) {
  const b = bone(c, boneName);
  if (!b) {
    node.parent = c.root;
    return;
  }
  node.parent = c.root;
  c.root.computeWorldMatrix(true);
  let p: B.Node | null = b;
  const chain: B.TransformNode[] = [];
  while (p) {
    chain.unshift(p as B.TransformNode);
    p = p.parent;
  }
  for (const n of chain) n.computeWorldMatrix(true);
  node.computeWorldMatrix(true);
  node.setParent(b);
}
