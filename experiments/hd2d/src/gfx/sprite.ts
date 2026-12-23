/** Pixel-art figures standing up in the 3D scene: upright cards that take light and cast real shadows. */
import * as THREE from 'three';
import type { PixelCanvas } from '../../core/engine/pixel';
import { dataTex, normals } from './tex';
import { patch, U } from './patch';

/** cards are drawn a little taller than life, to make up for looking down on them */
export const STRETCH = 1.2;

export interface Sheet {
  map: THREE.Texture;
  normal: THREE.Texture;
  glow?: THREE.Texture;
  fw: number;
  fh: number;
  n: number;
  /** px from the bottom of a cell to the feet */
  foot: number;
  /** px per world unit */
  ppu: number;
}

/** A sheet before it becomes textures: plain bytes, so it can be made anywhere. */
export interface RawSheet {
  data: Uint8Array<ArrayBuffer>;
  nor: Uint8Array<ArrayBuffer>;
  gl: Uint8Array<ArrayBuffer> | null;
  fw: number;
  fh: number;
  n: number;
  foot: number;
  ppu: number;
}
export function sheetOf(r: RawSheet): Sheet {
  const W = r.fw * r.n;
  const { fw, fh, n, foot, ppu } = r;
  return { map: dataTex(r.data, W, fh, true, false), normal: dataTex(r.nor, W, fh, false, false), glow: r.gl ? dataTex(r.gl, W, fh, true, false) : undefined, fw, fh, n, foot, ppu };
}
export const makeSheet = (frames: PixelCanvas[], ppu: number, foot = 0, glow?: PixelCanvas[]): Sheet => sheetOf(bakeSheet(frames, ppu, foot, glow));

/** Lays frames side by side and works out soft, rounded normals from each figure's outline. */
export function bakeSheet(frames: PixelCanvas[], ppu: number, foot = 0, glow?: PixelCanvas[]): RawSheet {
  const fw = frames[0].w;
  const fh = frames[0].h;
  // a clear pixel round each frame stops neighbours bleeding in
  const W = fw * frames.length;
  const data = new Uint8Array(W * fh * 4);
  const gl = glow ? new Uint8Array(W * fh * 4) : null;
  const nor = new Uint8Array(W * fh * 4);
  frames.forEach((f, k) => {
    const h = new Float32Array(fw * fh);
    for (let y = 0; y < fh; y++)
      for (let x = 0; x < fw; x++) {
        const i = (y * fw + x) * 4;
        const o = (y * W + k * fw + x) * 4;
        for (let c = 0; c < 4; c++) data[o + c] = f.data[i + c];
        if (gl && glow![k]) for (let c = 0; c < 4; c++) gl[o + c] = glow![k].data[i + c];
        if (f.data[i + 3] > 100) h[y * fw + x] = 1;
      }
    // distance to the outline, capped: a puffed-up height field
    const cap = Math.max(4, Math.min(14, fw / 9));
    const d = new Float32Array(fw * fh);
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) d[y * fw + x] = h[y * fw + x] ? Math.min(cap, (x ? d[y * fw + x - 1] : 0) + 1, (y ? d[(y - 1) * fw + x] : 0) + 1) : 0;
    for (let y = fh - 1; y >= 0; y--) for (let x = fw - 1; x >= 0; x--) if (h[y * fw + x]) d[y * fw + x] = Math.min(d[y * fw + x], (x < fw - 1 ? d[y * fw + x + 1] : 0) + 1, (y < fh - 1 ? d[(y + 1) * fw + x] : 0) + 1);
    for (let i = 0; i < fw * fh; i++) d[i] = Math.sqrt(d[i] / cap) * cap * 0.33;
    const nn = normals(d, fw, fh, 1, false);
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw * 4; x++) nor[(y * W + k * fw) * 4 + x] = nn[y * fw * 4 + x];
  });
  // colour under transparent pixels: spread the edge colour so smaller mips don't go dark
  for (let i = 0; i < W * fh; i++) if (!data[i * 4 + 3]) for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < W * fh && data[j * 4 + 3]) { data[i * 4] = data[j * 4]; data[i * 4 + 1] = data[j * 4 + 1]; data[i * 4 + 2] = data[j * 4 + 2]; break; }
  return { data, nor, gl, fw, fh, n: frames.length, foot, ppu };
}

let blob: THREE.Mesh | null = null;
function contact() {
  if (!blob) {
    const s = 32;
    const d = new Uint8Array(s * s * 4);
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        const r = Math.hypot((x - 15.5) / 15, (y - 15.5) / 15);
        d[(y * s + x) * 4 + 3] = Math.max(0, 1 - r) ** 1.3 * 200;
      }
    const t = dataTex(d, s, s, false, false);
    t.magFilter = THREE.LinearFilter;
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    blob = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, color: 0, transparent: true, depthWrite: false, opacity: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    blob.renderOrder = 1;
  }
  return blob.clone();
}

export class Sprite3D extends THREE.Group {
  mesh: THREE.Mesh;
  blob: THREE.Mesh;
  mat: THREE.MeshLambertMaterial;
  sheet: Sheet;
  frame = -1;
  flip = false;
  private uv: THREE.BufferAttribute;
  private fx = { uFlash: { value: new THREE.Color(1, 1, 1) }, uFlashA: { value: 0 }, uAlpha: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) } };

  constructor(sheet: Sheet, o: { self?: number; blob?: number } = {}) {
    super();
    this.sheet = sheet;
    const g = new THREE.PlaneGeometry(1, 1);
    g.translate(0, 0.5, 0);
    this.uv = g.getAttribute('uv') as THREE.BufferAttribute;
    const m = new THREE.MeshLambertMaterial({ alphaTest: 0.06, side: THREE.DoubleSide, transparent: true, emissive: 0xffffff, emissiveIntensity: o.self ?? 0.16 });
    patch(m);
    const lit = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      lit.call(m, s, r);
      Object.assign(s.uniforms, this.fx);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uFlash; uniform float uFlashA; uniform float uAlpha; uniform vec3 uTint;')
        .replace('#include <opaque_fragment>', `// a lamp held close to a big creature must not wash it out
vec3 own = outgoingLight - totalEmissiveRadiance; float top = max(own.r, max(own.g, own.b)); own *= top > 0.7 ? (0.7 + (top - 0.7) * 0.18) / top : 1.0; outgoingLight = own + totalEmissiveRadiance;
outgoingLight = mix(outgoingLight * uTint, uFlash, uFlashA);\n#include <opaque_fragment>\ngl_FragColor.a *= uAlpha;`);
    };
    m.customProgramCacheKey = () => 'sprite';
    this.mat = m;
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5, side: THREE.DoubleSide });
    this.blob = contact();
    this.blob.position.y = 0.02;
    this.add(this.mesh, this.blob);
    this.setSheet(sheet, o.blob);
    void U;
  }

  setSheet(s: Sheet, blobW?: number) {
    this.sheet = s;
    this.mat.map = s.map;
    this.mat.normalMap = s.normal;
    this.mat.normalScale.set(0.75, 0.75);
    this.mat.emissiveMap = s.glow ?? s.map;
    if (s.glow) this.mat.emissiveIntensity = 1.05;
    this.mat.needsUpdate = true;
    const d = this.mesh.customDepthMaterial as THREE.MeshDepthMaterial;
    d.map = s.map;
    d.needsUpdate = true;
    const w = s.fw / s.ppu;
    const h = (s.fh / s.ppu) * STRETCH;
    this.mesh.scale.set(w, h, 1);
    this.mesh.position.y = (-s.foot / s.ppu) * STRETCH;
    const b = blobW ?? w * 0.8;
    this.blob.scale.set(b, 1, b * 0.55);
    this.frame = -1;
    this.setFrame(0);
  }

  setFrame(i: number, flip = this.flip) {
    if (i === this.frame && flip === this.flip) return;
    this.frame = i;
    this.flip = flip;
    const n = this.sheet.n;
    // a hair inside the cell, so the next frame never shows
    const e = 0.02 / this.sheet.fw / n;
    let u0 = i / n + e;
    let u1 = (i + 1) / n - e;
    if (flip) [u0, u1] = [u1, u0];
    // data rows run downwards: v = 0 is the top
    this.uv.setXY(0, u0, 0).setXY(1, u1, 0).setXY(2, u0, 1).setXY(3, u1, 1);
    this.uv.needsUpdate = true;
  }

  /** raises the figure (in world units) and leaves its shadow on the ground */
  lift(y: number) {
    this.mesh.position.y = (-this.sheet.foot / this.sheet.ppu) * STRETCH + y / (this.scale.y || 1);
  }
  flash(color: number, a: number) {
    this.fx.uFlash.value.setHex(color);
    this.fx.uFlashA.value = a;
  }
  tint(color: number) {
    this.fx.uTint.value.setHex(color);
  }
  alpha(a: number) {
    this.fx.uAlpha.value = a;
    this.mesh.castShadow = a > 0.5;
    (this.blob.material as THREE.Material).opacity = 0.75;
    this.blob.visible = a > 0.4;
  }
  /** height on screen in world units */
  get tall() {
    return this.mesh.scale.y;
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mat.dispose();
    this.removeFromParent();
  }
}
