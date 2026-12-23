/**
 * The ground: painted textures blended between tiles along ragged, height-aware edges,
 * water with foam and glitter, lava, and rock that falls away into the dark. Two small textures describe a map:
 * one texel per tile (which texture, tint) and a finer mask (distance to water and walls, shade at the foot of things).
 */
import { Buffer, BufferImageSource, BufferUsage, CanvasSource, Geometry, GlProgram, RenderTarget, Shader, State, TextureSource, UniformGroup } from 'pixi.js';
import { assets } from './assets';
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
  /** (w*MASK)*(h*MASK)*4: water distance, wall distance (128 = edge, higher = inside), shade, 0 water .. 255 lava (rooms with an outdoors: distance into it, 128 = the wall's outer edge) */
  mask: Uint8Array;
}

export interface GroundLook {
  /** how ragged edges are, in tiles, and the shore's own (pools are never square) */
  rough: number;
  shore: number;
  /** walls: 0 = broken rock, else built, with a lit lip along the edge this wide (tiles) */
  trim: number;
  /** the texture on top of walls (a slot of ground.json), its colour, and how dark it gets far from the floor */
  topSlot: number;
  rim: number;
  far: number;
  /** cutaway rooms: what lies outdoors is seen dimly in this colour (0 = there is nothing but wall) */
  outdoors: number;
  deep: number;
  shallow: number;
  foam: number;
  /** cloud shadows 0..1 */
  clouds: number;
}

/**
 * Drawn in two steps. BAKE paints all that stands still (textures blended along ragged edges, walls, shade) into a
 * cache of square patches as they come into view; LIVE runs over the whole screen every frame and only adds light,
 * clouds and moving water: 3 texture reads a pixel on land, 8 on water.
 */
const NOISE = `
uniform sampler2D uNoise;
vec4 noise(vec2 p) { return texture(uNoise, p); }`;

const BAKE = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vT;
layout(location = 0) out vec4 oC; // colour, how much of it takes light
layout(location = 1) out vec4 oN; // normal x y, distance into the water, lava
uniform sampler2D uTiles; uniform sampler2D uMask; uniform sampler2D uGC; uniform sampler2D uGN;
uniform vec4 uGrid;  // origin x, y, w, h
uniform vec4 uAtlas; // cols, rows, tiles per cell, gutter share
uniform vec4 uLook;  // rough, trim width, shore, top slot
uniform vec4 uOut;   // the outdoors round a room, 1 = there is one
uniform vec4 uRim;   // colour of wall tops, brightness far from the floor
${NOISE}
void cell(float slot, vec3 tint, vec2 p, vec2 dx, vec2 dy, out vec3 c, out vec3 n) {
  vec2 at = vec2(mod(slot, uAtlas.x), floor(slot / uAtlas.x));
  vec2 k = (1.0 - 2.0 * uAtlas.w) / uAtlas.xy;
  vec2 uv = (at + uAtlas.w) / uAtlas.xy + fract(p / uAtlas.z) * k;
  c = textureGrad(uGC, uv, dx * k, dy * k).rgb * tint;
  n = textureGrad(uGN, uv, dx * k, dy * k).rgb;
}
vec4 tile(ivec2 i) { return texelFetch(uTiles, clamp(i, ivec2(0), ivec2(uGrid.zw) - 1), 0); }
void main() {
  vec2 p = vT;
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
  float lit = 1.0;

  // water: distance from the shore in tiles, positive in the water; the wet sand beside it is darker
  float wd = (mk.r - 0.5) * 4.0 + (ragged * 0.5 + (big.b + mid.w - 1.0) * 0.22) * uLook.z;
  col *= 1.0 - 0.42 * smoothstep(-0.3, 0.0, wd);

  // rock and masonry
  float gd = (mk.g - 0.5) * 6.0 + ragged * uLook.x * 0.9;
  col *= 1.0 - 0.62 * mk.b * (1.0 - smoothstep(0.0, 0.1, gd));
  if (uLook.y <= 0.0) col *= 1.0 - 0.5 * smoothstep(-0.95, 0.0, gd);
  if (gd > 0.0) {
    wd = -1.0;
    vec3 tc, tn;
    cell(uLook.w, vec3(1.0), p * 1.15 + 0.7, dx * 1.15, dy * 1.15, tc, tn);
    vec2 t2 = (tn.rg - 0.5) * 2.0;
    if (uLook.y > 0.0) {
      // built walls: stone or timber tops, a worn bright lip, sinking into the dark away from the floor
      float edge = 1.0 - smoothstep(uLook.y * 0.5, uLook.y, gd + (fine.x - 0.5) * 0.05);
      float seam = smoothstep(uLook.y * 0.86, uLook.y, gd) * (1.0 - smoothstep(uLook.y, uLook.y + 0.07, gd));
      vec3 top = tc * uRim.rgb * 1.75;
      col = top * mix(mix(0.66, uRim.a * 0.55, smoothstep(0.2, 2.1, gd + (fine.y - 0.5) * 0.5)), 1.1, edge) * (1.0 - 0.5 * seam);
      col = mix(col, vec3(dot(col, vec3(0.3, 0.59, 0.11))) * vec3(0.92, 0.96, 1.06), 0.6 * (1.0 - edge));
      n = normalize(vec3(t2 * (1.0 - edge) * 0.8, 0.8));
      if (uOut.a > 0.0) {
        // cut open like a doll's house: the wall's thickness, then the outdoors in the dusk
        float e = mk.a * 2.0 - 1.0;
        float od = sign(e) * e * e * 8.0;
        if (od > -0.02) {
          float k = smoothstep(-0.02, 0.03, od);
          vec3 oc; vec3 on;
          vec4 o = tile(ivec2(floor(g + warp * 0.6)));
          cell(floor(o.r * 255.0 + 0.5), o.gba, p, dx * 3.0, dy * 3.0, oc, on);
          oc *= 0.8 + 0.4 * big.r;
          oc *= uOut.rgb * (0.4 + 0.6 * smoothstep(0.0, 0.9, od)) * (1.0 - 0.62 * smoothstep(1.0, 7.0, od));
          col = mix(col * 0.8, oc, k);
          lit = 1.0 - 0.6 * k;
        }
      }
    } else {
      // natural rock: broken slabs
      vec3 rk = tc * uRim.rgb * 1.7;
      float slab = noise(p * 0.29 + 0.13).w * 0.6 + mid.y * 0.4;
      rk *= 0.5 + 0.75 * smoothstep(0.3, 0.7, slab);
      col = rk * (1.0 - 0.4 * smoothstep(0.0, 0.3, gd)) * mix(0.62, uRim.a, 0.4 * smoothstep(0.0, 0.5, gd) + 0.6 * smoothstep(0.4, 2.6, gd));
      n = normalize(vec3(t2 * 1.5 + (vec2(slab, fine.y) - 0.5) * 1.2, 0.7));
    }
  }
  oC = vec4(col, lit);
  oN = vec4(n.xy * 0.5 + 0.5, clamp((wd + 0.5) / 2.5, 0.0, 1.0), uOut.a > 0.0 ? 0.0 : mk.a);
}`;
const BAKE_VERT = `#version 300 es
precision highp float;
in vec2 aPos; in vec2 aTile; out vec2 vT;
void main() { vT = aTile; gl_Position = vec4(aPos * 2.0 - 1.0, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vP;
out vec4 finalColor;
uniform sampler2D uBC; uniform sampler2D uBN;
uniform vec4 uCam;   // centre x, y (tiles), CSS px per tile across, down
uniform vec4 uSpan;  // tiles the cache holds across and down, time, clouds
uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uFoam;
uniform vec2 uView;
${NOISE}
${LIGHT_GLSL}
void main() {
  vec2 p = uCam.xy + (vP - uView * 0.5) / uCam.zw;
  float t = uSpan.z;
  vec4 bc = texture(uBC, p / uSpan.xy);
  vec4 bn = texture(uBN, p / uSpan.xy);
  vec3 col = bc.rgb;
  vec2 n2 = bn.rg * 2.0 - 1.0;
  vec3 n = vec3(n2, sqrt(max(0.05, 1.0 - dot(n2, n2))));
  float wd = bn.b * 2.5 - 0.5;
  float glow = 0.0;
  if (wd > 0.0) {
    vec4 mid = noise(p * 0.13 + 0.37);
    vec4 fine = noise(p * 0.61);
    vec4 r1 = noise(p * 0.11 + vec2(t * 0.012, t * 0.007));
    vec4 r2 = noise(p * 0.23 - vec2(t * 0.017, -t * 0.011));
    vec2 rn = (r1.xy + r2.zw - 1.0);
    if (bn.a > 0.6) {
      // lava: bright cracks under a drifting crust
      float cr = abs(r1.x + r2.y - 1.0) * 2.4 + fine.w * 0.3;
      float hot = smoothstep(0.75, 0.05, cr) + smoothstep(0.35, 0.0, wd) * 0.6;
      col = mix(vec3(0.13, 0.045, 0.04), vec3(1.0, 0.36, 0.06), hot);
      col = mix(col, vec3(1.0, 0.86, 0.4), smoothstep(0.75, 1.3, hot));
      n = normalize(vec3(rn * 0.5, 1.0));
      glow = 0.35 + hot * 1.1;
      col = tone(col * (lightAt(n, vP) + glow), 1.0);
    } else {
      float depth = smoothstep(0.0, 1.5, wd);
      vec3 wc = mix(uShallow, uDeep, depth);
      wc *= 0.86 + 0.3 * r1.z + 0.12 * (r2.x - 0.5);
      // the bottom shows through near the shore, crossed by caustics
      float ca = pow(max(0.0, 1.0 - abs(r1.x + r2.y - 1.0) * 2.0), 9.0);
      col = mix(col * 1.1 + ca * 0.22 * uShallow, wc, 0.35 + 0.65 * smoothstep(0.0, 0.75, wd));
      n = normalize(vec3(rn * 0.7, 1.0));
      // glints where a ripple faces the light
      vec4 sp = noise(p * 1.7 + vec2(t * 0.03, -t * 0.02));
      float gl = smoothstep(0.52, 0.76, sp.x) * 0.6 * pow(max(0.0, r1.w * r2.x * 2.1 - 0.6 + rn.y * 0.25 + (fine.w - 0.5) * 0.35), 2.0);
      // foam: a lip at the shore and rings washing in
      float wash = sin(wd * 9.0 - t * 1.1 + mid.x * 9.0) * 0.5 + 0.5;
      float foam = smoothstep(0.13, 0.02, wd + (fine.y - 0.5) * 0.12) * 0.75 + smoothstep(0.75, 0.1, wd) * smoothstep(0.86, 1.0, wash) * smoothstep(0.4, 0.62, fine.x) * 0.55;
      vec3 L = lightAt(n, vP);
      col = tone(mix(col, uFoam, clamp(foam, 0.0, 0.9)) * L + gl * (uSun * 0.9 + L * 0.35), 1.0);
    }
  } else col = tone(col * mix(vec3(1.0), lightAt(n, vP), bc.a), 1.0);
  if (uSpan.w > 0.0) {
    vec4 cl = noise(p * 0.021 + vec2(t * 0.0045, t * 0.0015));
    col *= 1.0 - uSpan.w * smoothstep(0.48, 0.74, cl.z * 0.7 + cl.x * 0.3);
  }
  finalColor = vec4(col, 1.0);
}`;
const VERT = `#version 300 es
precision highp float;
in vec2 aPos; uniform vec2 uView; out vec2 vP;
void main() { vP = (aPos * 0.5 + 0.5) * uView; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const rgb = (c: number) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];

interface GroundJson { cell: number; cols: number; units: number; page: { c: string; n: string }; slots: Record<string, number> }

/** what ground.json holds; its pictures stay packed in memory and only the cells a map uses are sent to the graphics chip */
let atlas: { slots: Record<string, number>; cell: number; cols: number; units: number; gutter: number; c: Blob | HTMLCanvasElement; n: Blob | HTMLCanvasElement } | null = null;
let noiseTex: TextureSource | null = null;

/** ground.json, or plain painted noise until it exists */
export async function loadGround(): Promise<Record<string, number>> {
  if (atlas) return atlas.slots;
  const j = await assets.json<GroundJson>('art/ground.json');
  const [c, n] = j ? await Promise.all([assets.blob(j.page.c), assets.blob(j.page.n)]) : [null, null];
  atlas = j && c && n ? { slots: j.slots, cell: j.cell, cols: j.cols, units: j.units, gutter: 8 / j.cell, c, n } : plain();
  return atlas.slots;
}

/** the cells some maps need, side by side in one small texture */
/** how bright the lightest grounds may be on average (0..1): whatever the painting, light on them must have room to show */
const LEVEL: Record<string, number> = {
  grass: 0.42, grass2: 0.37, flowers: 0.45, path: 0.48, sand: 0.7, sand2: 0.64, snow: 0.7, snow2: 0.66, ice: 0.56, kiln: 0.46, kiln2: 0.41, stone: 0.46, glassFloor: 0.56,
  vale: 0.47, vale2: 0.42, valeflowers: 0.49, wood: 0.42, lamplit: 0.6, dock: 0.44, moor: 0.36, moor2: 0.34, cave: 0.34,
};
interface Cells { gain: number[]; list: number[]; at: Map<number, number>; cols: number; rows: number; c: TextureSource; n: TextureSource }
async function pickCells(list: number[]): Promise<Cells> {
  const A = atlas!;
  const cols = Math.min(4, list.length);
  const rows = Math.ceil(list.length / cols);
  const draw = async (from: Blob | HTMLCanvasElement) => {
    const img = from instanceof Blob ? await createImageBitmap(from, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) : from;
    const cv = document.createElement('canvas');
    cv.width = cols * A.cell;
    cv.height = rows * A.cell;
    const g = cv.getContext('2d', { alpha: false })!;
    list.forEach((s, i) => g.drawImage(img, (s % A.cols) * A.cell, Math.floor(s / A.cols) * A.cell, A.cell, A.cell, (i % cols) * A.cell, Math.floor(i / cols) * A.cell, A.cell, A.cell));
    if (img instanceof ImageBitmap) img.close();
    return new CanvasSource({ resource: cv, scaleMode: 'linear', alphaMode: 'no-premultiply-alpha' });
  };
  const c = await draw(A.c);
  const n = await draw(A.n);
  const tiny = document.createElement('canvas');
  tiny.width = cols * 8;
  tiny.height = rows * 8;
  const tg = tiny.getContext('2d', { willReadFrequently: true })!;
  tg.imageSmoothingQuality = 'high';
  tg.drawImage(c.resource as HTMLCanvasElement, 0, 0, tiny.width, tiny.height);
  const gain = list.map((s, i) => {
    const name = Object.keys(A.slots).find((k) => A.slots[k] === s) ?? '';
    const d = tg.getImageData((i % cols) * 8, Math.floor(i / cols) * 8, 8, 8).data;
    let l = 0;
    for (let q = 0; q < d.length; q += 4) l += (d[q] * 0.3 + d[q + 1] * 0.59 + d[q + 2] * 0.11) / 255 / 64;
    return Math.min(1, (LEVEL[name] ?? 1) / Math.max(0.05, l));
  });
  return { gain, list, at: new Map(list.map((s, i) => [s, i])), cols, rows, c, n };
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
  return { slots, cell: C, cols: 4, units: 4, gutter: 4 / C, c: cv, n: nv };
}

/** tiles along the side of a patch of the cache */
const PATCH = 3;

export class Ground {
  private live: UniformGroup;
  private still: UniformGroup;
  private geo: Geometry;
  private bakeGeo: Geometry;
  private bakeBuf: Buffer;
  private shader: Shader | null = null;
  private bake: Shader | null = null;
  private tex: TextureSource[] = [];
  private cells: Cells | null = null;
  private g: GroundMap | null = null;
  private state = new State();
  /** the cache wraps round: patch (x, y) always lives at (x mod nx, y mod ny) */
  private cache: { rt: RenderTarget; c: TextureSource; n: TextureSource; nx: number; ny: number; d: number; has: Int32Array } | null = null;
  private turn = 0;
  /** settles when the map last given to `setMap` can be drawn */
  ready: Promise<void> = Promise.resolve();

  constructor(private p: PixiPainter) {
    this.state.blend = false;
    this.state.culling = false;
    this.geo = new Geometry({ attributes: { aPos: { buffer: new Buffer({ data: new Float32Array([-1, -1, 3, -1, -1, 3]), usage: BufferUsage.VERTEX }), format: 'float32x2' } } });
    this.bakeBuf = new Buffer({ data: new Float32Array(24 * 256), usage: BufferUsage.VERTEX | BufferUsage.COPY_DST });
    this.bakeGeo = new Geometry({ attributes: { aPos: { buffer: this.bakeBuf, format: 'float32x2', stride: 16, offset: 0 }, aTile: { buffer: this.bakeBuf, format: 'float32x2', stride: 16, offset: 8 } } });
    const v4 = () => ({ value: new Float32Array(4), type: 'vec4<f32>' as const });
    const v3 = () => ({ value: new Float32Array(3), type: 'vec3<f32>' as const });
    this.live = new UniformGroup({ uCam: v4(), uSpan: v4(), uDeep: v3(), uShallow: v3(), uFoam: v3() });
    this.still = new UniformGroup({ uGrid: v4(), uAtlas: v4(), uLook: v4(), uOut: v4(), uRim: v4() });
  }

  setMap(g: GroundMap, look: GroundLook) {
    const turn = ++this.turn;
    const need = new Set([look.topSlot]);
    for (let i = 0; i < g.tiles.length; i += 4) need.add(g.tiles[i]);
    if (this.cells && [...need].every((s) => this.cells!.at.has(s))) return this.apply(g, look);
    this.ready = pickCells([...need].sort((a, b) => a - b)).then((c) => {
      if (turn !== this.turn) return void (c.c.destroy(), c.n.destroy());
      const old = this.cells;
      this.cells = c;
      this.apply(g, look);
      old?.c.destroy();
      old?.n.destroy();
    });
  }

  private apply(g: GroundMap, look: GroundLook) {
    const at = this.cells!.at;
    const t = g.tiles.slice();
    for (let i = 0; i < t.length; i += 4) {
      const k = (t[i] = at.get(t[i]) ?? 0);
      for (let q = 1; q < 4; q++) t[i + q] = Math.round(t[i + q] * this.cells!.gain[k]);
    }
    const old = this.tex;
    const tiles = new BufferImageSource({ resource: t, width: g.w, height: g.h, format: 'rgba8unorm', alphaMode: 'no-premultiply-alpha', scaleMode: 'nearest' });
    const mask = new BufferImageSource({ resource: g.mask, width: g.w * MASK, height: g.h * MASK, format: 'rgba8unorm', alphaMode: 'no-premultiply-alpha', scaleMode: 'linear', addressMode: 'clamp-to-edge' });
    this.tex = [tiles, mask];
    this.g = g;
    const s = this.still.uniforms as Record<string, Float32Array>;
    s.uGrid.set([g.ox, g.oy, g.w, g.h]);
    s.uAtlas.set([this.cells!.cols, this.cells!.rows, atlas!.units, atlas!.gutter]);
    s.uLook.set([look.rough, look.trim, look.shore, at.get(look.topSlot) ?? 0]);
    s.uOut.set([...rgb(look.outdoors), look.outdoors ? 1 : 0]);
    s.uRim.set([...rgb(look.rim), look.far]);
    this.still.update();
    const u = this.live.uniforms as Record<string, Float32Array>;
    u.uSpan[3] = look.clouds;
    u.uDeep.set(rgb(look.deep));
    u.uShallow.set(rgb(look.shallow));
    u.uFoam.set(rgb(look.foam));
    const resources = { g: this.still, uTiles: tiles, uMask: mask, uGC: this.cells!.c, uGN: this.cells!.n, uNoise: noiseSource() };
    if (!this.bake) this.bake = new Shader({ glProgram: GlProgram.from({ vertex: BAKE_VERT, fragment: BAKE, name: 'ground-bake' }), resources });
    else for (const [k, v] of Object.entries(resources)) this.bake.resources[k] = v;
    for (const q of old) q.destroy();
    this.cache?.has.fill(NONE);
  }

  /** paints the patches that have come into view; call it before the painter's `begin` */
  prepare(cx: number, cy: number, unit: number) {
    if (!this.g || !this.bake) return;
    const { W, H, res } = this.p;
    // as sharp as the screen, never sharper than the paintings
    const d = Math.max(32, Math.min(128, Math.ceil((unit * res) / 4) * 4));
    const tw = W / unit;
    const th = H / unit / 0.75;
    const nx = Math.ceil(tw / PATCH) + 1;
    const ny = Math.ceil(th / PATCH) + 1;
    let c = this.cache;
    if (!c || c.d !== d || c.nx < nx || c.ny < ny) {
      this.dropCache();
      const mk = () => new TextureSource({ width: nx * PATCH * d, height: ny * PATCH * d * 0.75, format: 'rgba8unorm', alphaMode: 'no-premultiply-alpha', scaleMode: 'linear', addressMode: 'repeat', autoGenerateMipmaps: false });
      const [a, b] = [mk(), mk()];
      c = this.cache = { rt: new RenderTarget({ colorTextures: [a, b] }), c: a, n: b, nx, ny, d, has: new Int32Array(nx * ny).fill(NONE) };
      const r = { lights: this.p.lights, g: this.live, uBC: a, uBN: b, uNoise: noiseSource() };
      if (!this.shader) this.shader = new Shader({ glProgram: GlProgram.from({ vertex: VERT, fragment: FRAG, name: 'ground' }), resources: r });
      else for (const [k, v] of Object.entries(r)) this.shader.resources[k] = v;
    }
    const f = this.bakeBuf.data as Float32Array;
    let n = 0;
    for (let y = Math.floor((cy - th / 2) / PATCH); y <= Math.floor((cy + th / 2) / PATCH); y++)
      for (let x = Math.floor((cx - tw / 2) / PATCH); x <= Math.floor((cx + tw / 2) / PATCH); x++) {
        const i = ((x % c.nx) + c.nx) % c.nx;
        const j = ((y % c.ny) + c.ny) % c.ny;
        const id = (y + 500) * 1000 + x + 500;
        if (c.has[j * c.nx + i] === id || n >= 256) continue;
        c.has[j * c.nx + i] = id;
        for (let k = 0; k < 6; k++) {
          const a = CORNER[k * 2];
          const b = CORNER[k * 2 + 1];
          const o = n * 24 + k * 4;
          f[o] = (i + a) / c.nx;
          f[o + 1] = (j + b) / c.ny;
          f[o + 2] = (x + a) * PATCH;
          f[o + 3] = (y + b) * PATCH;
        }
        n++;
      }
    if (!n) return;
    this.bakeBuf.update(n * 96);
    const r = this.p.renderer;
    r.renderTarget.bind({ target: c.rt, clear: false });
    r.encoder.draw({ geometry: this.bakeGeo, shader: this.bake, state: this.state, topology: 'triangle-list', size: n * 6 });
  }

  /** (cx, cy) = the tile at the middle of the screen, `unit` = CSS px per tile across */
  draw(cx: number, cy: number, unit: number) {
    const c = this.cache;
    if (!this.g || !c || !this.shader) return;
    const u = this.live.uniforms as Record<string, Float32Array>;
    u.uCam[0] = cx;
    u.uCam[1] = cy;
    u.uCam[2] = unit;
    u.uCam[3] = unit * 0.75;
    u.uSpan[0] = c.nx * PATCH;
    u.uSpan[1] = c.ny * PATCH;
    u.uSpan[2] = this.p.time;
    this.live.update();
    this.p.custom(this.geo, this.shader, 3);
  }

  /** bytes of texture held */
  get memory() {
    const px = (t?: TextureSource | null) => (t ? t.pixelWidth * t.pixelHeight * 4 : 0);
    return px(this.cache?.c) * 2 + px(this.cells?.c) * 2 + this.tex.reduce((a, t) => a + px(t), 0);
  }

  private dropCache() {
    this.cache?.rt.destroy();
    this.cache?.c.destroy();
    this.cache?.n.destroy();
    this.cache = null;
  }

  destroy() {
    this.turn++;
    this.g = null;
    this.shader?.destroy();
    this.bake?.destroy();
    this.shader = this.bake = null;
    this.dropCache();
    for (const t of this.tex) t.destroy();
    this.cells?.c.destroy();
    this.cells?.n.destroy();
    this.cells = null;
    this.tex = [];
  }
}
const NONE = -1;
const CORNER = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];
