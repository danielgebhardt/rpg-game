/** Small life, all of it moved by the graphics chip or by one matrix: birds, butterflies, ground mist, turning sails, bobbing boats, beams of light. */
import * as THREE from 'three';
import { Geo } from './geo';
import { U } from './patch';

export interface Flock {
  kind: 'gull' | 'crow' | 'butterfly' | 'moth' | 'parrot' | 'swallow' | 'bat' | 'fish';
  /** middle of where they keep, and how far out and high they go */
  at: [number, number, number];
  r: number;
  n: number;
  hex?: number[];
}
const KIND: Record<Flock['kind'], { hex: number[]; tip: number; body: number; size: number; speed: number; flap: number; beat: number; rise: number; wander: number }> = {
  gull: { hex: [0xffffff, 0xeef2f4], tip: 0x6a747c, body: 0xffffff, size: 0.42, speed: 0.34, flap: 5, beat: 0.5, rise: 0.7, wander: 0.35 },
  crow: { hex: [0x1c1a22, 0x26222e], tip: 0x0e0c12, body: 0x16141a, size: 0.36, speed: 0.42, flap: 8, beat: 0.7, rise: 0.5, wander: 0.5 },
  swallow: { hex: [0x2a3a5a, 0x34486a], tip: 0x18202e, body: 0xe8dcc8, size: 0.24, speed: 0.8, flap: 12, beat: 0.6, rise: 0.8, wander: 0.7 },
  parrot: { hex: [0xe04838, 0x2e9ac0, 0x48b048], tip: 0xf0c840, body: 0xe04838, size: 0.3, speed: 0.5, flap: 9, beat: 0.75, rise: 0.4, wander: 0.5 },
  bat: { hex: [0x2a2030, 0x382a3e], tip: 0x1a1420, body: 0x2a2030, size: 0.26, speed: 0.75, flap: 15, beat: 0.8, rise: 0.8, wander: 1.0 },
  butterfly: { hex: [0xf8d048, 0xf4f4ff, 0xf08848, 0x88b8f0], tip: 0xffffff, body: 0x3a2c20, size: 0.095, speed: 0.42, flap: 16, beat: 1.1, rise: 0.22, wander: 1.6 },
  moth: { hex: [0xe8dcc0, 0xc8c8e8], tip: 0xfff4d8, body: 0x6a6050, size: 0.085, speed: 0.7, flap: 20, beat: 1.1, rise: 0.25, wander: 1.4 },
  fish: { hex: [0x9ad0d8], tip: 0xffffff, body: 0x6ab0c0, size: 0.2, speed: 0.3, flap: 3, beat: 0.2, rise: 0.05, wander: 0.4 },
};
let flyMat: THREE.ShaderMaterial | null = null;
/** All the flying things of a place in one mesh. `light`: how bright the day is on them, 0..1. */
export function flocks(list: Flock[], light = 1): THREE.Mesh | null {
  const pos: number[] = [];
  const col: number[] = [];
  const at: number[] = [];
  const mv: number[] = [];
  const fl: number[] = [];
  const c = new THREE.Color();
  for (const f of list) {
    const k = KIND[f.kind];
    const hues = f.hex ?? k.hex;
    for (let i = 0; i < f.n; i++) {
      const ph = Math.random() * 6.283;
      const r = f.r * (0.35 + Math.random() * 0.75);
      const y = f.at[1] + (Math.random() - 0.5) * k.rise * 2;
      const dir = f.n > 2 && f.kind !== 'butterfly' ? 1 : Math.random() < 0.5 ? -1 : 1;
      const s = k.size * (0.8 + Math.random() * 0.4);
      const sp = (k.speed * dir * (0.8 + Math.random() * 0.4)) / Math.max(0.6, r * 0.45);
      const hue = hues[i % hues.length];
      const v = (x: number, z: number, hex: number, dim = 1) => {
        pos.push(x * s, 0, z * s);
        c.setHex(hex).multiplyScalar(light * dim);
        col.push(c.r, c.g, c.b);
        at.push(f.at[0], y, f.at[2], r);
        mv.push(ph, sp, k.wander, k.rise);
        fl.push(k.flap * (0.85 + Math.random() * 0), k.beat, f.kind === 'butterfly' || f.kind === 'moth' ? 1 : 0);
      };
      const T = (a: [number, number, number, number?], b: [number, number, number, number?], d: [number, number, number, number?]) => (v(...a), v(...b), v(...d));
      if (f.kind === 'butterfly' || f.kind === 'moth')
        for (const q of [-1, 1]) {
          T([0, 0.35, hue], [q * 1.1, 0.75, hue], [q * 0.95, -0.05, hue, 0.9]);
          T([0, 0.2, hue, 0.8], [q * 0.8, -0.05, hue, 0.8], [q * 0.55, -0.7, hue, 0.75]);
        }
      else {
        // body, tail and two wings in two parts each
        T([-0.13, 0, k.body], [0.13, 0, k.body], [0, 0.62, k.body, 0.9]);
        T([-0.13, 0, k.body], [0.13, 0, k.body, 0.8], [0, -0.6, k.body, 0.75]);
        for (const q of [-1, 1]) {
          T([q * 0.06, 0.26, hue], [q * 0.06, -0.12, hue, 0.85], [q * 0.6, 0.22, hue]);
          T([q * 0.6, 0.26, hue], [q * 0.5, -0.02, hue, 0.85], [q * 1.15, -0.08, k.tip]);
        }
      }
    }
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 4));
  g.setAttribute('aMv', new THREE.Float32BufferAttribute(mv, 4));
  g.setAttribute('aFl', new THREE.Float32BufferAttribute(fl, 3));
  flyMat ??= Object.assign(
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { uTime: U.uTime },
      vertexShader: `attribute vec3 color; attribute vec4 aAt, aMv; attribute vec3 aFl; uniform float uTime; varying vec3 vC;
        vec3 path(float t){ float a = aMv.x + t*aMv.y; float w = aMv.z;
          return vec3(cos(a) + sin(a*2.3 + aMv.x*3.0)*0.35*w, 0.0, sin(a)*0.62 + cos(a*1.7 + aMv.x)*0.28*w)*aAt.w; }
        void main(){
          vec3 p = path(uTime), q = path(uTime + 0.06);
          vec2 d = q.xz - p.xz; d = normalize(d + vec2(1e-5));
          float glide = aFl.z > 0.5 ? 1.0 : smoothstep(-0.5, 0.3, sin(uTime*0.9 + aMv.x*5.0));
          float f = sin(uTime*aFl.x + aMv.x*9.0)*aFl.y*(0.25 + 0.75*glide) + 0.18;
          vec3 o = position; float ax = abs(o.x);
          o.y = ax*f; o.x *= 1.0 - 0.35*abs(f);
          vec3 w = vec3(-d.y*o.x + d.x*o.z, o.y, d.x*o.x + d.y*o.z);
          w += aAt.xyz + p; w.y += sin(uTime*(0.7 + aFl.z*1.6) + aMv.x*7.0)*aMv.w;
          vC = color*(0.82 + 0.3*clamp(f + 0.3, 0.0, 1.0)); gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.0); }`,
      fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0); }',
    }),
    { name: 'life:fly' },
  );
  const o = new THREE.Mesh(g, flyMat);
  o.frustumCulled = false;
  return o;
}

/** Mist lying on the ground, thicker where `where` says (0..1), drifting and tearing. */
export function mist(x0: number, z0: number, x1: number, z1: number, h: (x: number, z: number) => number, hex: number, a: number, where?: (x: number, z: number) => number): THREE.Mesh {
  const pos: number[] = [];
  const d: number[] = [];
  const idx: number[] = [];
  const st = 1;
  const nx = Math.round((x1 - x0) / st);
  const nz = Math.round((z1 - z0) / st);
  let o = 0;
  for (const lift of [0.16, 0.5]) {
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const [x, z] = [x0 + i * st, z0 + j * st];
        pos.push(x, h(x, z) + lift, z);
        const edge = Math.min(1, Math.min(i, nx - i, j, nz - j) / 2);
        d.push(edge * (where ? where(x, z) : 1) * (lift > 0.3 ? 0.65 : 1));
      }
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const k = o + j * (nx + 1) + i;
        idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2);
      }
    o = pos.length / 3;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aD', new THREE.Float32BufferAttribute(d, 1));
  g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uC: { value: new THREE.Color(hex) }, uA: { value: a } },
    vertexShader: 'attribute float aD; varying float vD; varying vec3 vP; void main(){ vD = aD; vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying float vD; varying vec3 vP; uniform float uTime,uA; uniform vec3 uC;
      float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 p = floor(vP.xz*12.0)/12.0 + vP.y*3.0; float v = n(p*0.42+vec2(uTime*0.11,uTime*0.04))*0.6 + n(p*1.1-vec2(uTime*0.07,uTime*0.09))*0.4;
        float k = smoothstep(0.38,0.78,v)*vD*uA; if (k < 0.004) discard; gl_FragColor = vec4(uC, k); }`,
  });
  const o2 = new THREE.Mesh(g, m);
  o2.renderOrder = 4;
  o2.frustumCulled = false;
  return o2;
}

/** Something built once and moved as a whole: `pose` sets its matrix from the time. */
export function moving(build: (g: Geo) => void, pose: (m: THREE.Matrix4, t: number) => void): THREE.Group {
  const geo = new Geo();
  const grp = new THREE.Group();
  geo.cast = false;
  build(geo);
  geo.build(grp);
  const m = new THREE.Matrix4();
  for (const o of grp.children) {
    o.frustumCulled = false;
    o.onBeforeRender = () => {
      pose(m, U.uTime.value);
      o.matrix.copy(m);
      o.matrixWorld.copy(m);
    };
  }
  return grp;
}

/** A lighthouse's beam sweeping round. */
export function beam(x: number, y: number, z: number, len: number, hex: number, a: number): THREE.Mesh {
  const g = new THREE.BufferGeometry();
  const pos: number[] = [];
  const uv: number[] = [];
  for (const s of [-1, 1]) {
    const w = len * 0.16;
    pos.push(0, 0.05, 0, s * len, 0.3, -w, s * len, 0.3, w, 0, 0.05, 0, s * len, 0.3 + w, 0, s * len, 0.3 - w, 0);
    uv.push(0.5, 0, 0, 1, 1, 1, 0.5, 0, 0, 1, 1, 1);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uC: { value: new THREE.Color(hex) }, uA: { value: a }, uAt: { value: new THREE.Vector3(x, y, z) } },
    vertexShader: `uniform float uTime; uniform vec3 uAt; varying vec2 vUv; void main(){ vUv = uv; float w = uTime*0.55; vec3 p = position;
      p = vec3(p.x*cos(w) - p.z*sin(w), p.y, p.x*sin(w) + p.z*cos(w)) + uAt; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.0); }`,
    fragmentShader: 'varying vec2 vUv; uniform vec3 uC; uniform float uA; void main(){ float e = smoothstep(0.0,0.5,vUv.x)*smoothstep(1.0,0.5,vUv.x); gl_FragColor = vec4(uC*uA*e*pow(1.0-vUv.y,1.4), 1.0); }',
  });
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = false;
  o.renderOrder = 6;
  return o;
}
