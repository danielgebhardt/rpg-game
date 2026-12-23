/**
 * The ground as one full-screen shader: painted textures blended between tiles along ragged, height-aware edges,
 * water with foam and glitter, lava, and rock that falls away into the dark. Two small textures describe a map:
 * one texel per tile (which texture, tint) and a finer mask (distance to water and walls, shade at the foot of things).
 */
import { Buffer, BufferImageSource, BufferUsage, CanvasSource, Geometry, GlProgram, Shader, TextureSource, UniformGroup } from 'pixi.js';
import { assets, type Page } from './assets';
import { LIGHT_GLSL, type PixiPainter } from './painter';

export const MASK = 8;

export interface GroundMap {
  /** grid size in tiles, padding included, and the tile at its corner */
  w: number;
  h: number;
  ox: number;
  oy: number;
  /** w*h*4: slot, tint r, g, b */
  tiles: Uint8Array;
  /** (w*MASK)*(h*MASK)*4: water distance, wall distance (128 = edge, higher = inside), shade, liquid (0 water, 128 bog, 255 lava) */
  mask: Uint8Array;
}

export interface GroundLook {
  /** how ragged edges are, in tiles */
  rough: number;
  /** what lies on top of walls, and a trim along their edge (rooms) with its width in tiles */
  wallTop: number;
  rim: number;
  trim: number;
  deep: number;
  shallow: number;
  foam: number;
  /** tint of everything on the ground, with cloud shadows 0..1 and wetness */
  clouds: number;
}

const FRAG = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vP;
out vec4 finalColor;
uniform sampler2D uTiles; uniform sampler2D uMask; uniform sampler2D uGC; uniform sampler2D uGN; uniform sampler2D uNoise;
uniform vec4 uCam;   // centre x, y (tiles), CSS px per tile across, down
uniform vec4 uGrid;  // origin x, y, w, h
uniform vec4 uAtlas; // cols, rows, tiles per cell, gutter share
uniform vec4 uLook;  // rough, trim width, time, clouds
uniform vec3 uTop; uniform vec3 uRim; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uFoam;
uniform vec2 uView;
${LIGHT_GLSL}
vec4 noise(vec2 p) { return texture(uNoise, p); }
void cell(float slot, vec3 tint, vec2 p, vec2 dx, vec2 dy, out vec3 c, out vec3 n) {
  vec2 at = vec2(mod(slot, uAtlas.x), floor(slot / uAtlas.x));
  vec2 k = (1.0 - 2.0 * uAtlas.w) / uAtlas.xy;
  vec2 uv = (at + uAtlas.w) / uAtlas.xy + fract(p / uAtlas.z) * k;
  c = textureGrad(uGC, uv, dx * k, dy * k).rgb * tint;
  n = textureGrad(uGN, uv, dx * k, dy * k).rgb;
}
vec4 tile(ivec2 i) { return texelFetch(uTiles, clamp(i, ivec2(0), ivec2(uGrid.zw) - 1), 0); }
void main() {
  vec2 p = uCam.xy + (vP - uView * 0.5) / uCam.zw;
  float t = uLook.z;
  vec4 big = noise(p * 0.031);
  vec4 mid = noise(p * 0.13 + 0.37);
  vec4 fine = noise(p * 0.61);
  vec2 warp = (mid.xy - 0.5) * 1.1 + (fine.xy - 0.5) * 0.42;
  vec2 g = p - uGrid.xy;
  vec2 dx = dFdx(p) / uAtlas.z, dy = dFdy(p) / uAtlas.z;

  // ground: up to four neighbours
  vec2 q = g - 0.5 + warp * uLook.x;
  ivec2 i = ivec2(floor(q));
  vec2 f = fract(q);
  vec4 a = tile(i), b = tile(i + ivec2(1, 0)), c = tile(i + ivec2(0, 1)), d = tile(i + ivec2(1, 1));
  vec3 col, nn;
  if (a == b && a == c && a == d) cell(floor(a.r * 255.0 + 0.5), a.gba, p, dx, dy, col, nn);
  else {
    f = smoothstep(0.12, 0.88, f);
    vec4 w = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y);
    vec3 c0, c1, c2, c3, n0, n1, n2, n3;
    cell(floor(a.r * 255.0 + 0.5), a.gba, p, dx, dy, c0, n0);
    cell(floor(b.r * 255.0 + 0.5), b.gba, p, dx, dy, c1, n1);
    cell(floor(c.r * 255.0 + 0.5), c.gba, p, dx, dy, c2, n2);
    cell(floor(d.r * 255.0 + 0.5), d.gba, p, dx, dy, c3, n3);
    vec4 h = w * 1.6 + vec4(n0.b, n1.b, n2.b, n3.b) * 0.55 * step(vec4(0.02), w);
    float m = max(max(h.x, h.y), max(h.z, h.w)) - 0.22;
    h = max(h - m, 0.0);
    h /= h.x + h.y + h.z + h.w;
    col = c0 * h.x + c1 * h.y + c2 * h.z + c3 * h.w;
    nn = n0 * h.x + n1 * h.y + n2 * h.z + n3 * h.w;
  }
  // broad drifts of warmth and shade hide the repeat
  col *= 0.86 + 0.28 * big.r;
  col = mix(col, col * vec3(1.1, 1.0, 0.82), (big.g - 0.35) * 0.7);
  vec2 n2 = (nn.rg - 0.5) * 2.0;
  vec3 n = normalize(vec3(n2, 0.75));

  vec4 mk = texture(uMask, g / uGrid.zw);
  float ragged = (mid.z - 0.5) * 0.5 + (fine.z - 0.5) * 0.2;
  col *= 1.0 - 0.62 * mk.b;
  float glow = 0.0;

  // water: distance from the shore in tiles, positive in the water
  float wd = (mk.r - 0.5) * 4.0 + ragged * 0.5 * uLook.x;
  if (wd > -0.3) {
    float wet = smoothstep(-0.3, 0.0, wd);
    col *= 1.0 - 0.42 * wet;
    if (wd > 0.0) {
      vec2 s = p * vec2(1.0, 1.0);
      vec4 r1 = noise(s * 0.11 + vec2(t * 0.012, t * 0.007));
      vec4 r2 = noise(s * 0.23 - vec2(t * 0.017, -t * 0.011));
      vec2 rn = (r1.xy + r2.zw - 1.0);
      if (mk.a > 0.75) {
        // lava: bright cracks under a drifting crust
        float cr = abs(r1.x + r2.y - 1.0) * 2.4 + fine.w * 0.3;
        float hot = smoothstep(0.75, 0.05, cr) + smoothstep(0.35, 0.0, wd) * 0.6;
        col = mix(vec3(0.13, 0.045, 0.04), vec3(1.0, 0.36, 0.06), hot);
        col = mix(col, vec3(1.0, 0.86, 0.4), smoothstep(0.75, 1.3, hot));
        n = normalize(vec3(rn * 0.5, 1.0));
        glow = 0.35 + hot * 1.1;
      } else {
        float depth = smoothstep(0.0, 1.5, wd);
        vec3 wc = mix(uShallow, uDeep, depth);
        wc *= 0.86 + 0.3 * r1.z + 0.12 * (r2.x - 0.5);
        // the bottom shows through near the shore, crossed by caustics
        float ca = pow(1.0 - abs(r1.x + r2.y - 1.0) * 2.0, 9.0);
        col = mix(col * 1.1 + ca * 0.22 * uShallow, wc, 0.35 + 0.65 * smoothstep(0.0, 0.75, wd));
        n = normalize(vec3(rn * 0.7, 1.0));
        // glints where a ripple faces the light
        vec4 sp = noise(p * 1.7 + vec2(t * 0.03, -t * 0.02));
        float gl = smoothstep(0.52, 0.72, sp.x) * 0.8 * pow(max(0.0, r1.w * r2.x * 2.1 - 0.6 + rn.y * 0.25 + (fine.w - 0.5) * 0.35), 2.0);
        glow = 0.0;
        // foam: a lip at the shore and rings washing in
        float wash = sin(wd * 9.0 - t * 1.1 + mid.x * 9.0) * 0.5 + 0.5;
        float foam = smoothstep(0.13, 0.02, wd + (fine.y - 0.5) * 0.12) * 0.75 + smoothstep(0.75, 0.1, wd) * smoothstep(0.86, 1.0, wash) * smoothstep(0.4, 0.62, fine.x) * 0.55;
        vec3 L = lightAt(n, vP);
        col = mix(col, uFoam, clamp(foam, 0.0, 0.9)) * L + gl * (uSun * 0.9 + L * 0.35);
        glow = -1.0;
      }
    }
  }

  // rock and masonry: a lit lip, then dark
  float gd = (mk.g - 0.5) * 6.0 + ragged * uLook.x * 0.9;
  if (uLook.y <= 0.0) col *= 1.0 - 0.5 * smoothstep(-0.95, 0.0, gd);
  if (gd > 0.0 && uGrid.z > 0.0) {
    if (uLook.y > 0.0) {
      float in1 = smoothstep(uLook.y, uLook.y + 0.02, gd);
      col = mix(uRim * (0.75 + 0.5 * fine.x), uTop, in1);
      n = vec3(0.0, 0.0, 1.0);
      if (in1 > 0.5) glow = -1.0;
    } else {
      vec3 rk = col * uRim * 1.7;
      // the top of the rock: broken slabs that sink into the dark away from the floor
      float slab = noise(p * 0.29 + 0.13).w * 0.6 + mid.y * 0.4;
      rk *= 0.5 + 0.75 * smoothstep(0.3, 0.7, slab);
      float fade = 0.42 * smoothstep(0.0, 0.5, gd) + 0.58 * smoothstep(0.4, 3.0, gd);
      col = mix(rk * (1.0 - 0.4 * smoothstep(0.0, 0.3, gd)), uTop, fade);
      n = normalize(vec3(n2 * 1.7 + (vec2(slab, fine.y) - 0.5) * 1.2, 0.7));
    }
  }

  if (glow >= 0.0) col *= lightAt(n, vP) + glow;
  if (uLook.w > 0.0) {
    float cl = noise(p * 0.018 + vec2(t * 0.004, t * 0.0015)).z * 0.65 + noise(p * 0.043 + vec2(t * 0.006, 0.0)).x * 0.35;
    col *= 1.0 - uLook.w * smoothstep(0.5, 0.68, cl);
  }
  finalColor = vec4(col, 1.0);
}`;
const VERT = `#version 300 es
precision highp float;
in vec2 aPos; uniform vec2 uView; out vec2 vP;
void main() { vP = (aPos * 0.5 + 0.5) * uView; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const rgb = (c: number) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];

interface GroundJson { cell: number; cols: number; units: number; page: { c: string; n: string }; slots: Record<string, number> }

let atlas: { page: Page; slots: Record<string, number>; info: [number, number, number, number] } | null = null;
let noiseTex: TextureSource | null = null;

/** ground.json, or plain painted noise until it exists */
export async function loadGround(): Promise<Record<string, number>> {
  if (atlas) return atlas.slots;
  const j = await assets.json<GroundJson>('art/ground.json');
  const page = j && (await assets.pair(j.page.c, j.page.n));
  if (j && page) {
    page.c.autoGenerateMipmaps = false;
    atlas = { page, slots: j.slots, info: [j.cols, Math.round(page.h / j.cell), j.units, 8 / j.cell] };
  } else atlas = plain();
  return atlas.slots;
}

/** smooth tiling noise in [0,1), `n` cells across */
function tileNoise(size: number, cells: number, oct: number, seed: number) {
  const out = new Float32Array(size * size);
  let amp = 1;
  let sum = 0;
  for (let o = 0; o < oct; o++) {
    const n = cells << o;
    const g = new Float32Array(n * n);
    let s = seed * 7919 + o * 104729 + 1;
    for (let i = 0; i < g.length; i++) {
      s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9;
      g[i] = ((s ^ (s >>> 13)) >>> 0) / 4294967296;
    }
    for (let y = 0; y < size; y++) {
      const v = (y / size) * n;
      const y0 = Math.floor(v);
      const fy = (v - y0) ** 2 * (3 - 2 * (v - y0));
      for (let x = 0; x < size; x++) {
        const u = (x / size) * n;
        const x0 = Math.floor(u);
        const fx = (u - x0) ** 2 * (3 - 2 * (u - x0));
        const a = g[y0 * n + x0];
        const b = g[y0 * n + ((x0 + 1) % n)];
        const c = g[((y0 + 1) % n) * n + x0];
        const d = g[((y0 + 1) % n) * n + ((x0 + 1) % n)];
        out[y * size + x] += amp * (a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy);
      }
    }
    sum += amp;
    amp *= 0.55;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}

function noiseSource() {
  if (noiseTex) return noiseTex;
  const S = 256;
  const ch = [0, 1, 2, 3].map((i) => tileNoise(S, 8, 4, i + 3));
  const d = new Uint8Array(S * S * 4);
  // stretched so the values use the whole range
  for (let i = 0; i < S * S; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = Math.max(0, Math.min(255, (ch[k][i] - 0.5) * 1.9 * 255 + 128));
  noiseTex = new BufferImageSource({ resource: d, width: S, height: S, format: 'rgba8unorm', alphaMode: 'no-premultiply-alpha', scaleMode: 'linear', addressMode: 'repeat' });
  return noiseTex;
}

function plain() {
  const names: [string, number, number][] = [
    ['grass', 0x5c8a3c, 0.3], ['grass2', 0x6c9440, 0.4], ['flowers', 0x7a9a4c, 0.5], ['path', 0xb09468, 0.25],
    ['sand', 0xd8c290, 0.15], ['wood', 0x8a6040, 0.2], ['cave', 0x7a7078, 0.4], ['stone', 0x9a98a0, 0.25],
  ];
  const C = 256;
  const cv = document.createElement('canvas');
  const nv = document.createElement('canvas');
  cv.width = nv.width = C * 4;
  cv.height = nv.height = C * 2;
  const g = cv.getContext('2d')!;
  const gn = nv.getContext('2d')!;
  const slots: Record<string, number> = {};
  names.forEach(([name, color, rough], k) => {
    slots[name] = k;
    const inner = C - 8;
    const no = tileNoise(inner, 6, 5, k + 11);
    const img = g.createImageData(C, C);
    const nim = gn.createImageData(C, C);
    const at = (x: number, y: number) => no[((y + inner) % inner) * inner + ((x + inner) % inner)];
    for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
      const u = x - 4;
      const v = y - 4;
      let l = 1 + (at(u, v) - 0.5) * rough * 2.4;
      let h = at(u, v);
      if (name === 'wood') {
        const b = ((v + inner) % inner) / (inner / 16);
        const e = b % 1;
        l *= 0.9 + 0.16 * (Math.sin(Math.floor(b) * 12.9) * 0.5 + 0.5) - (e < 0.07 ? 0.35 : 0);
        h *= e < 0.07 ? 0.2 : 1;
      }
      const i = (y * C + x) * 4;
      for (let c = 0; c < 3; c++) img.data[i + c] = ((color >> (16 - c * 8)) & 255) * l;
      img.data[i + 3] = nim.data[i + 3] = 255;
      nim.data[i] = 128 + (at(u - 1, v) - at(u + 1, v)) * 1500 * rough;
      nim.data[i + 1] = 128 - (at(u, v - 1) - at(u, v + 1)) * 1500 * rough;
      nim.data[i + 2] = h * 255;
    }
    g.putImageData(img, (k % 4) * C, Math.floor(k / 4) * C);
    gn.putImageData(nim, (k % 4) * C, Math.floor(k / 4) * C);
  });
  (window as unknown as { __missing: Set<string> }).__missing.add('ground.json');
  const page: Page = { c: new CanvasSource({ resource: cv, scaleMode: 'linear' }), n: new CanvasSource({ resource: nv, scaleMode: 'linear' }), w: cv.width, h: cv.height };
  return { page, slots, info: [4, 2, 4, 4 / C] as [number, number, number, number] };
}

export class Ground {
  private geo: Geometry;
  private u: UniformGroup;
  private shader!: Shader;
  private tex: TextureSource[] = [];
  private g!: GroundMap;

  constructor(private p: PixiPainter) {
    this.geo = new Geometry({ attributes: { aPos: { buffer: new Buffer({ data: new Float32Array([-1, -1, 3, -1, -1, 3]), usage: BufferUsage.VERTEX }), format: 'float32x2' } } });
    const v4 = () => ({ value: new Float32Array(4), type: 'vec4<f32>' as const });
    const v3 = () => ({ value: new Float32Array(3), type: 'vec3<f32>' as const });
    this.u = new UniformGroup({ uCam: v4(), uGrid: v4(), uAtlas: v4(), uLook: v4(), uTop: v3(), uRim: v3(), uDeep: v3(), uShallow: v3(), uFoam: v3() });
  }

  setMap(g: GroundMap, look: GroundLook) {
    const old = this.tex;
    const tiles = new BufferImageSource({ resource: g.tiles, width: g.w, height: g.h, format: 'rgba8unorm', alphaMode: 'no-premultiply-alpha', scaleMode: 'nearest' });
    const mask = new BufferImageSource({ resource: g.mask, width: g.w * MASK, height: g.h * MASK, format: 'rgba8unorm', alphaMode: 'no-premultiply-alpha', scaleMode: 'linear', addressMode: 'clamp-to-edge' });
    this.tex = [tiles, mask];
    this.g = g;
    const u = this.u.uniforms as Record<string, Float32Array>;
    u.uGrid.set([g.ox, g.oy, g.w, g.h]);
    u.uAtlas.set(atlas!.info);
    u.uLook.set([look.rough, look.trim, 0, look.clouds]);
    u.uTop.set(rgb(look.wallTop));
    u.uRim.set(rgb(look.rim));
    u.uDeep.set(rgb(look.deep));
    u.uShallow.set(rgb(look.shallow));
    u.uFoam.set(rgb(look.foam));
    const resources = { lights: this.p.lights, g: this.u, uTiles: tiles, uMask: mask, uGC: atlas!.page.c, uGN: atlas!.page.n!, uNoise: noiseSource() };
    if (!this.shader) this.shader = new Shader({ glProgram: GlProgram.from({ vertex: VERT, fragment: FRAG, name: 'ground' }), resources });
    else for (const [k, v] of Object.entries(resources)) this.shader.resources[k] = v;
    for (const t of old) t.destroy();
  }

  /** (cx, cy) = the tile at the middle of the screen, `unit` = CSS px per tile across */
  draw(cx: number, cy: number, unit: number) {
    if (!this.g) return;
    const u = this.u.uniforms as Record<string, Float32Array>;
    u.uCam.set([cx, cy, unit, unit * 0.75]);
    u.uLook[2] = this.p.time;
    this.u.update();
    this.p.custom(this.geo, this.shader, 3);
  }

  destroy() {
    this.shader?.destroy();
    for (const t of this.tex) t.destroy();
    this.tex = [];
  }
}
