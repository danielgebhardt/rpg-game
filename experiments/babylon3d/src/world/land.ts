/**
 * The ground of a map: one height field with one painted picture on it. Floors lie flat at 0 so that walking stays simple; water is a
 * dip with a moving surface over it, and in caves the rock around the floor rises into walls.
 */
import type { MapDef } from '@game/data/maps';
import type { Cell } from '@game/world/legend';
import { clamp, lerp, rng } from '../clock';
import { B, hex, quality, scene } from '../engine';
import { addPlace, liquidMat, type Liquid } from './placemat';
import { paintTex, texCanvas, type Tex } from './textures';
import type { Style } from './styles';

export interface GroundKind {
  tex: Tex;
  color: number;
  /** patches of a second tone */
  color2?: number;
  /** pattern size: repeats of the 512 px picture per tile */
  scale?: number;
  /** straight edges (floors people built) */
  hard?: boolean;
  /** wanders far off its tiles, so that a block of them on the map doesn't look like one */
  loose?: boolean;
  /** later ones lie over earlier ones */
  z: number;
  /** a rim around it */
  rim?: number;
}

/** Map edges and the scenery beyond: how many tiles of land around the map. */
export interface Margin {
  l: number;
  r: number;
  t: number;
  b: number;
}

export interface Land {
  root: B.TransformNode;
  height(x: number, z: number): number;
  dispose(): void;
}

const hash = (x: number, y: number, s = 0) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 17.3) * 43758.5453;
  return v - Math.floor(v);
};
export const noise = (x: number, y: number, s = 0) => {
  const i = Math.floor(x), j = Math.floor(y);
  let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v);
};
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export interface LandIn {
  map: MapDef;
  W: number;
  H: number;
  margin: Margin;
  style: Style;
  /** what is drawn on the ground at a cell (also outside the map) */
  ground(x: number, y: number): string;
  /** 0..1: does something heavy stand here (its foot is shaded) */
  shade(x: number, y: number): number;
  liquid(x: number, y: number): boolean;
  /** rock rising around a cave's floor: its height here, 0 = floor */
  rock(x: number, y: number): number;
  /** rolling land outside the map: its height at a cell */
  hill?(x: number, y: number): number;
  /** the rock is mountains, not cave walls */
  peaks?: boolean;
  kinds: Record<string, GroundKind>;
  cells: Cell[][];
}

export function buildLand(o: LandIn, parent: B.TransformNode): Land {
  const { W, H, margin: M, style } = o;
  const root = new B.TransformNode('land', scene);
  root.parent = parent;
  const own: { dispose(): void }[] = [];
  const x0 = -M.l, y0 = -M.t;
  const w = W + M.l + M.r, h = H + M.t + M.b;

  // ---- values per cell, read smoothly between cell centres
  const grid = (f: (x: number, y: number) => number) => {
    const a = new Float32Array((w + 2) * (h + 2));
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) a[(y + 1) * (w + 2) + x + 1] = f(x + x0, y + y0);
    return a;
  };
  const read = (a: Float32Array, x: number, y: number) => {
    const u = clamp(x - x0 + 1, 0, w + 0.999), v = clamp(y - y0 + 1, 0, h + 0.999);
    const i = Math.floor(u), j = Math.floor(v), k = w + 2;
    const fu = u - i, fv = v - j;
    const at = (p: number, q: number) => a[Math.min(h + 1, q) * k + Math.min(w + 1, p)];
    return lerp(lerp(at(i, j), at(i + 1, j), fu), lerp(at(i, j + 1), at(i + 1, j + 1), fu), fv);
  };
  const rockH = grid(o.rock);
  const rockIn = grid((x, y) => (o.rock(x, y) > 0 ? 1 : 0));
  const wet = grid((x, y) => (o.liquid(x, y) ? 1 : 0));
  const hills = o.hill ? grid(o.hill) : null;
  const hasRock = rockIn.some((v) => v > 0);
  const hasWet = wet.some((v) => v > 0);
  const top = Math.max(0.01, ...rockH);
  const lava = style.liquid?.kind === 'lava';

  const height = (x: number, z: number) => {
    const y = -z;
    let v = 0;
    if (hasRock) {
      const wob = (noise(x * 1.7, y * 1.7) - 0.5) * 0.18;
      const f = read(rockIn, x, y) + wob;
      if (o.peaks) {
        // mountains: ridges and summits instead of a wall
        const ridge = 1 - Math.abs(noise(x * 0.62, y * 0.62, 13) * 2 - 1);
        const fine = 1 - Math.abs(noise(x * 1.7, y * 1.7, 14) * 2 - 1);
        if (f > 0.3) v += read(rockH, x, y) * smooth(0.3, 1.15, f) * (0.35 + ridge * 0.8 + fine * 0.35);
      } else if (f > 0.5) v += read(rockH, x, y) * smooth(0.5, 0.86, f) * (0.86 + noise(x * 1.1, y * 1.1, 3) * 0.3) + (noise(x * 2.6, y * 2.6, 5) - 0.5) * 0.22 * smooth(0.6, 1, f);
    }
    if (hasWet) v -= smooth(0.42, 0.85, read(wet, x, y) + (noise(x * 1.9, y * 1.9, 8) - 0.5) * 0.16) * 0.75;
    if (hills) v += read(hills, x, y) * (0.7 + noise(x * 0.5, y * 0.5, 11) * 0.7);
    return v;
  };

  // ---- the mesh
  const per = w * h > 3000 ? 4 : hasRock ? 5 : 4;
  const nx = w * per, ny = h * per;
  const pos = new Float32Array((nx + 1) * (ny + 1) * 3);
  const uv = new Float32Array((nx + 1) * (ny + 1) * 2);
  let idx = new Uint32Array(nx * ny * 6);
  let p = 0, q = 0, t = 0;
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      // cell (x, y) covers x-0.5 to x+0.5
      const x = x0 - 0.5 + i / per, y = y0 - 0.5 + j / per;
      pos[p++] = x;
      pos[p++] = height(x, -y);
      pos[p++] = -y;
      uv[q++] = i / nx;
      uv[q++] = 1 - j / ny;
      if (i < nx && j < ny) {
        if (style.aloft && o.ground(Math.floor(x + 0.5 + 1e-4), Math.floor(y + 0.5 + 1e-4)) === 'dark') continue;
        const a = j * (nx + 1) + i;
        idx.set([a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1], t);
        t += 6;
      }
    }
  idx = idx.subarray(0, t);
  const d = new B.VertexData();
  d.positions = pos;
  d.indices = idx;
  d.uvs = uv;
  d.normals = new Float32Array(pos.length);
  B.VertexData.ComputeNormals(pos, idx, d.normals);
  // a corner of the land that is there (places above the clouds have holes)
  const v0 = idx[0] * 3 + 1;
  if (d.normals[v0] < 0) for (let i = 0; i < d.normals.length; i++) d.normals[i] *= -1;
  else for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  // Babylon draws the side whose normals ComputeNormals gives: turn the triangles so that is the top
  const check = new Float32Array(pos.length);
  B.VertexData.ComputeNormals(pos, idx, check);
  if (check[v0] < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  const mesh = new B.Mesh('ground', scene);
  d.applyToMesh(mesh);
  mesh.parent = root;
  mesh.receiveShadows = true;
  mesh.isPickable = false;
  mesh.freezeWorldMatrix();

  const tex = paintGround(o, x0, y0, w, h);
  const mat = new B.StandardMaterial('ground', scene);
  mat.diffuseTexture = tex;
  mat.specularColor = style.shiny ? hex(style.shiny) : B.Color3.Black();
  mat.specularPower = 50;
  mat.maxSimultaneousLights = 5;
  addPlace(mat, { cut: hasRock, rock: hasRock ? { tex: paintTex(style.rockTex ?? 'rock'), color: hex(style.rock ?? 0x8a84a0), top: hex(style.rockTop ?? 0x2c2a3c), high: o.peaks ? top * 1.05 : top, own: o.peaks } : undefined });
  mesh.material = mat;
  own.push(tex, mat);

  // ---- water or lava
  if (hasWet && style.liquid) {
    const S = 6;
    const c = document.createElement('canvas');
    c.width = w * S;
    c.height = h * S;
    const g = c.getContext('2d')!;
    const im = g.createImageData(c.width, c.height);
    for (let j = 0; j < c.height; j++)
      for (let i = 0; i < c.width; i++) {
        // how far down the bed is, as the shore's distance
        const v = clamp((-height(x0 - 0.5 + (i + 0.5) / S, -(y0 - 0.5 + (j + 0.5) / S)) - 0.1) / 0.65, 0, 1) * 255;
        const k = (j * c.width + i) * 4;
        im.data[k] = im.data[k + 1] = im.data[k + 2] = v;
        im.data[k + 3] = 255;
      }
    g.putImageData(im, 0, 0);
    const shore = new B.DynamicTexture('shore', c, scene, false, B.Texture.BILINEAR_SAMPLINGMODE);
    shore.update();
    shore.wrapU = shore.wrapV = B.Texture.CLAMP_ADDRESSMODE;
    const wm = liquidMat(style.liquid as Liquid, shore, [x0 - 0.5, -(y0 - 0.5), w, h]);
    // the open sea runs on past the edge of the world
    const far = o.peaks || o.liquid(x0 + w - 1, y0) || o.liquid(x0, y0) ? 40 : 0;
    // elsewhere only as far as it goes, so that it doesn't show below high ground at the edge
    let [ax, ay, bx, by] = [w, h, 0, 0];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (o.liquid(x + x0, y + y0)) [ax, ay, bx, by] = [Math.min(ax, x - 0.7), Math.min(ay, y - 0.7), Math.max(bx, x + 1.7), Math.max(by, y + 1.7)];
    if (far) [ax, ay, bx, by] = [-far / 2, -far / 2, w + far / 2, h + far / 2];
    const plane = B.MeshBuilder.CreateGround('liquid', { width: bx - ax, height: by - ay }, scene);
    plane.position.set(x0 - 0.5 + (ax + bx) / 2, lava ? -0.12 : -0.16, -(y0 - 0.5 + (ay + by) / 2));
    plane.material = wm;
    plane.parent = root;
    plane.isPickable = false;
    own.push(shore, wm);
  }
  return {
    root,
    height,
    dispose() {
      root.dispose();
      for (const x of own) x.dispose();
    },
  };
}

/** Paints every kind of ground over the last with soft, wandering edges, then the shade at the foot of things. */
function paintGround(o: LandIn, x0: number, y0: number, w: number, h: number): B.DynamicTexture {
  const max = quality.now === 'low' ? 2048 : 3584;
  const P = Math.min(72, Math.floor(max / Math.max(w, h)));
  const cw = w * P, ch = h * P;
  const t = new B.DynamicTexture('ground', { width: cw, height: ch }, scene, true);
  const g = t.getContext() as unknown as CanvasRenderingContext2D;
  const r = rng(o.map.id);

  const fill = (c: CanvasRenderingContext2D, k: GroundKind) => {
    const src = texCanvas(k.tex);
    const pat = c.createPattern(src, 'repeat')!;
    // so many tiles per picture
    const s = (P * (k.scale ?? 3)) / src.width;
    pat.setTransform(new DOMMatrix().scale(s, s));
    c.fillStyle = pat;
    c.fillRect(0, 0, cw, ch);
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = '#' + k.color.toString(16).padStart(6, '0');
    c.fillRect(0, 0, cw, ch);
    c.globalCompositeOperation = 'source-over';
    // big soft patches, so that wide ground isn't one flat tone
    const n = Math.round((w * h) / (k.hard ? 14 : 5));
    for (let i = 0; i < n; i++) {
      const x = r() * cw, y = r() * ch, rad = P * (0.8 + r() * 2.4);
      const col = r() < 0.5 && k.color2 !== undefined ? k.color2 : r() < 0.5 ? 0xffffff : 0x000000;
      const [R, G, Bl] = [(col >> 16) & 255, (col >> 8) & 255, col & 255];
      const a = col === k.color2 ? 0.34 : k.hard ? 0.05 : 0.07;
      const q = c.createRadialGradient(x, y, 0, x, y, rad);
      q.addColorStop(0, `rgba(${R},${G},${Bl},${a})`);
      q.addColorStop(1, `rgba(${R},${G},${Bl},0)`);
      c.fillStyle = q;
      c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  };

  const used = new Map<string, number>();
  const at = new Array<string>(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = o.ground(x + x0, y + y0);
    at[y * w + x] = o.kinds[k] ? k : 'void';
    used.set(at[y * w + x], (used.get(at[y * w + x]) ?? 0) + 1);
  }
  const order = [...used.keys()].filter((k) => k !== 'void').sort((a, b) => o.kinds[a].z - o.kinds[b].z);
  g.fillStyle = '#000';
  g.fillRect(0, 0, cw, ch);
  const layer = document.createElement('canvas');
  layer.width = cw;
  layer.height = ch;
  const L = layer.getContext('2d')!;
  order.forEach((k, n) => {
    const kind = o.kinds[k];
    if (n === 0) {
      fill(g, kind);
      return;
    }
    const S = kind.hard ? 8 : 14;
    const mc = document.createElement('canvas');
    mc.width = w * S;
    mc.height = h * S;
    const mg = mc.getContext('2d')!;
    const im = mg.createImageData(mc.width, mc.height);
    // everything drawn later counts as here too, so no gap shows between two grounds
    const z = order.indexOf(k);
    const is = (x: number, y: number) => (order.indexOf(at[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)]) === z ? 1 : 0);
    for (let j = 0; j < mc.height; j++)
      for (let i = 0; i < mc.width; i++) {
        const fx = (i + 0.5) / S, fy = (j + 0.5) / S;
        let a: number;
        if (kind.hard) a = is(Math.floor(fx), Math.floor(fy));
        else {
          const bend = kind.loose ? 2.4 : 0;
          const u = fx - 0.5 + (noise(fx * 0.7, fy * 0.7, 9) - 0.5) * bend, v = fy - 0.5 + (noise(fx * 0.7, fy * 0.7, 12) - 0.5) * bend;
          const ix = Math.floor(u), iy = Math.floor(v);
          const f = lerp(lerp(is(ix, iy), is(ix + 1, iy), u - ix), lerp(is(ix, iy + 1), is(ix + 1, iy + 1), u - ix), v - iy);
          if (f <= 0) continue;
          a = smooth(0.4, 0.52, f + (noise(fx * 2.3, fy * 2.3, 2) - 0.5) * 0.34 + (noise(fx * 7, fy * 7, 4) - 0.5) * 0.16);
        }
        const q = (j * mc.width + i) * 4;
        im.data[q + 3] = a * 255;
      }
    mg.putImageData(im, 0, 0);
    // a darker rim, as if the ground lay a little lower
    if (!kind.hard && kind.z >= 4) {
      g.globalAlpha = 0.16;
      for (const [dx, dy] of [[-0.05, -0.05], [0.05, -0.05], [0, -0.08], [0, 0.04]]) g.drawImage(mc, dx * P, dy * P, cw, ch);
      g.globalAlpha = 1;
    }
    L.globalCompositeOperation = 'source-over';
    L.clearRect(0, 0, cw, ch);
    fill(L, kind);
    L.globalCompositeOperation = 'destination-in';
    L.imageSmoothingEnabled = !kind.hard;
    L.drawImage(mc, 0, 0, cw, ch);
    g.drawImage(layer, 0, 0);
    if (kind.hard && kind.rim !== undefined) {
      g.strokeStyle = '#' + kind.rim.toString(16).padStart(6, '0');
      g.lineWidth = P * 0.09;
      const edge = (a: number, b: number, c: number, d: number) => { g.beginPath(); g.moveTo(a * P, b * P); g.lineTo(c * P, d * P); g.stroke(); };
      const i = 0.1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (at[y * w + x] !== k) continue;
        if (!is(x, y - 1)) edge(x, y + i, x + 1, y + i);
        if (!is(x, y + 1)) edge(x, y + 1 - i, x + 1, y + 1 - i);
        if (!is(x - 1, y)) edge(x + i, y, x + i, y + 1);
        if (!is(x + 1, y)) edge(x + 1 - i, y, x + 1 - i, y + 1);
      }
    }
  });
  // shade at the foot of heavy things: drawn tiny and stretched, which blurs it
  const ac = document.createElement('canvas');
  const A = 3;
  ac.width = w * A;
  ac.height = h * A;
  const ag = ac.getContext('2d')!;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = o.shade(x + x0, y + y0);
    if (s <= 0) continue;
    ag.fillStyle = `rgba(10,8,24,${s})`;
    ag.fillRect(x * A - 0.4, y * A - 0.4, A + 0.8, A + 0.8);
  }
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(ac, 0, 0, cw, ch);
  t.update();
  t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE;
  t.anisotropicFilteringLevel = 8;
  return t;
}
