/** Things in the air: motes, petals, leaves, snow, embers, fireflies, chimney smoke, lamp glows and shafts of light. */
import * as THREE from 'three';
import { U } from './patch';

export type Weather = 'motes' | 'petals' | 'leaves' | 'snow' | 'embers' | 'fireflies' | 'spores' | 'ash';

const W: Record<Weather, { n: number; size: number; colors: number[]; vel: [number, number, number]; sway: number; glow: number; box: [number, number, number]; tw?: number }> = {
  motes: { n: 90, size: 0.035, colors: [0xffecc0, 0xfff8e0], vel: [0.12, 0.05, 0.04], sway: 0.4, glow: 1.4, box: [16, 5, 22], tw: 1 },
  petals: { n: 50, size: 0.065, colors: [0xf8c8d0, 0xf4e4b8, 0xffffff], vel: [0.7, -0.35, 0.25], sway: 0.6, glow: 0.8, box: [18, 7, 26] },
  leaves: { n: 90, size: 0.12, colors: [0xd88830, 0xc05a24, 0xe8b440], vel: [0.8, -0.5, 0.2], sway: 0.8, glow: 0.7, box: [18, 8, 26] },
  snow: { n: 380, size: 0.075, colors: [0xffffff, 0xe0ecff], vel: [0.5, -1.1, 0.2], sway: 0.35, glow: 0.95, box: [18, 9, 28] },
  embers: { n: 130, size: 0.06, colors: [0xff8030, 0xffc060, 0xff5020], vel: [0.25, 0.7, 0], sway: 0.4, glow: 3.4, box: [16, 6, 24], tw: 1 },
  fireflies: { n: 70, size: 0.08, colors: [0xd8ff80, 0xffe880], vel: [0.1, 0.04, 0.06], sway: 1.1, glow: 3.2, box: [18, 3, 26], tw: 3 },
  spores: { n: 130, size: 0.055, colors: [0x70ffd0, 0x90d8ff, 0xc0ffb0], vel: [0.06, 0.12, 0.02], sway: 0.6, glow: 2.4, box: [16, 4, 24], tw: 2 },
  ash: { n: 160, size: 0.07, colors: [0x8a8080, 0xb0a498, 0xff9050], vel: [0.4, -0.35, 0.1], sway: 0.5, glow: 0.9, box: [18, 8, 26] },
};

/** Specks that fill a box around the party for ever: all the motion is worked out on the graphics chip. */
export function weather(kind: Weather, amount = 1): THREE.Points {
  const d = W[kind];
  const n = Math.round(d.n * amount);
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const seed = new Float32Array(n);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) pos[i * 3 + k] = Math.random();
    c.setHex(d.colors[i % d.colors.length]);
    col.set([c.r * d.glow, c.g * d.glow, c.b * d.glow], i * 3);
    seed[i] = Math.random();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...U, uBox: { value: new THREE.Vector3(...d.box) }, uVel: { value: new THREE.Vector3(...d.vel) }, uSway: { value: d.sway }, uSize: { value: d.size }, uTw: { value: d.tw ?? 0 }, uPx: PX },
    vertexShader: `attribute vec3 color; attribute float aSeed; uniform vec3 uBox,uVel,uFocus; uniform float uTime,uSway,uSize,uTw,uPx; varying vec3 vC; varying float vA; varying float vS;
      void main(){ vec3 p = position*uBox + uVel*uTime*(0.6+aSeed*0.8);
        p.x += sin(uTime*(0.5+aSeed)+aSeed*40.0)*uSway; p.z += cos(uTime*(0.4+aSeed*0.8)+aSeed*70.0)*uSway*0.6; p.y += sin(uTime*(0.6+aSeed)+aSeed*20.0)*uSway*0.25;
        vec3 o = uFocus - uBox*vec3(0.5,0.12,0.62); p = mod(p - o, uBox) + o;
        vec3 q = (p-o)/uBox; vA = smoothstep(0.0,0.12,q.x)*smoothstep(1.0,0.88,q.x)*smoothstep(0.0,0.1,q.y)*smoothstep(1.0,0.85,q.y);
        vA *= smoothstep(9.5,5.0,abs(p.z-uFocus.z)); if (uTw>0.0) vA *= pow(0.5+0.5*sin(uTime*uTw*(0.6+aSeed)+aSeed*90.0), 1.0+uTw*0.6);
        vC = color; vS = aSeed; vec4 mv = viewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv; gl_PointSize = max(1.5, uSize*(0.7+aSeed*0.6)*uPx/-mv.z); }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ gl_FragColor = vec4(vC, vA); }`,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  p.renderOrder = 6;
  return p;
}

/** pixels per world unit at distance 1, kept up to date by the stage's owner */
export const PX = { value: 1000 };

/** Round soft lights drawn in one go. */
export class Glows {
  private p: number[] = [];
  private c: number[] = [];
  private s: number[] = [];
  add(x: number, y: number, z: number, size: number, color: number, a: number) {
    const k = new THREE.Color(color);
    this.p.push(x, y, z);
    this.c.push(k.r * a, k.g * a, k.b * a);
    this.s.push(size, Math.random());
  }
  build(): THREE.Points | null {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aS', new THREE.Float32BufferAttribute(this.s, 2));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uPx: PX },
      vertexShader: `attribute vec3 color; attribute vec2 aS; uniform float uTime,uPx; varying vec3 vC;
        void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vC = color*(0.88+0.12*sin(uTime*(3.0+aS.y*4.0)+aS.y*50.0));
          gl_PointSize = aS.x*uPx/-mv.z; mv.xyz *= (1.0 - 0.8/length(mv.xyz)); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vC; void main(){ float r = length(gl_PointCoord-0.5)*2.0; float a = max(0.0,1.0-r); gl_FragColor = vec4(vC*(a*a*0.8+pow(a,6.0)*0.6), 1.0); }`,
    });
    const o = new THREE.Points(g, m);
    o.frustumCulled = false;
    o.renderOrder = 5;
    return o;
  }
}

/** Puffs rising from chimneys. */
export function smoke(at: [number, number, number][], color = 0xd8d4d0, size = 0.75): THREE.Points | null {
  if (!at.length) return null;
  const per = 12;
  const pos: number[] = [];
  const s: number[] = [];
  for (const [x, y, z] of at) for (let i = 0; i < per; i++) (pos.push(x, y, z), s.push(i / per, Math.random()));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 2));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uPx: PX, uC: { value: new THREE.Color(color) }, uSize: { value: size } },
    vertexShader: `attribute vec2 aS; uniform float uTime,uPx,uSize; varying float vA;
      void main(){ float t = fract(aS.x + uTime*0.085); vec3 p = position; p.y += t*3.0; p.x += t*t*1.5 + sin(t*7.0+aS.y*9.0)*0.14; p.z += sin(t*5.0+aS.y*30.0)*0.1;
        vA = smoothstep(0.0,0.1,t)*pow(1.0-t,1.6)*0.22; vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv; gl_PointSize = uSize*(0.45+t*1.7)*uPx/-mv.z; }`,
    fragmentShader: `uniform vec3 uC; varying float vA; void main(){ vec2 q = (floor(gl_PointCoord*10.0)+0.5)/10.0-0.5; float r = length(q)*2.0; if (r>0.95) discard; gl_FragColor = vec4(uC*(0.85-q.y*0.35), vA*(1.0-r*0.55)); }`,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  p.renderOrder = 4;
  return p;
}

const shaftMat = new Map<string, THREE.ShaderMaterial>();
/** A slanting sheet of light from (x, y, z) down to the ground, `w` wide. */
export function shaft(x: number, y: number, z: number, w: number, len: number, dx: number, dz: number, color: number, a: number): THREE.Mesh {
  const g = new THREE.BufferGeometry();
  const x1 = x + dx * len;
  const z1 = z + dz * len;
  const sp = 1.35;
  g.setAttribute('position', new THREE.Float32BufferAttribute([x - w / 2, y, z, x + w / 2, y, z, x1 + (w * sp) / 2, 0.02, z1, x1 - (w * sp) / 2, 0.02, z1], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 3, 2, 0, 2, 1]);
  const key = `${color}:${a}`;
  let m = shaftMat.get(key);
  if (!m) {
    m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uTime: U.uTime, uC: { value: new THREE.Color(color) }, uA: { value: a } },
      vertexShader: `varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec2 vUv; varying vec3 vP; uniform vec3 uC; uniform float uA,uTime;
        void main(){ float e = smoothstep(0.0,0.28,vUv.x)*smoothstep(1.0,0.72,vUv.x); float s = 0.62+0.38*sin(vUv.x*19.0+uTime*0.25+vP.z)*sin(vUv.x*7.0-uTime*0.17);
          gl_FragColor = vec4(uC*uA*e*s*smoothstep(1.0,0.25,vUv.y)*smoothstep(0.0,0.12,vUv.y), 1.0); }`,
    });
    shaftMat.set(key, m);
  }
  const o = new THREE.Mesh(g, m);
  o.renderOrder = 5;
  return o;
}

/** A pool of light lying on the ground (ways out, tap markers). */
export function pool(x: number, y: number, z: number, w: number, d: number, color: number, a: number): THREE.Mesh {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uC: { value: new THREE.Color(color) }, uA: { value: a } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `varying vec2 vUv; uniform vec3 uC; uniform float uA,uTime; void main(){ float r = length(vUv-0.5)*2.0; float k = max(0.0,1.0-r); gl_FragColor = vec4(uC*uA*k*k*(0.85+0.15*sin(uTime*2.4)), 1.0); }`,
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m);
  o.position.set(x, y + 0.05, z);
  o.renderOrder = 3;
  return o;
}

/** Lamplight lying on whole tiles, soft at the rim: where it falls matters to play, so it follows the tiles exactly. */
export function litTiles(lit: (x: number, y: number) => boolean, W: number, H: number, h: (x: number, z: number) => number): THREE.Mesh {
  const pos: number[] = [];
  const a: number[] = [];
  const idx: number[] = [];
  const n = 4;
  const power = (x: number, z: number) => (lit(Math.floor(x - 0.01), Math.floor(z - 0.01)) && lit(Math.floor(x + 0.01), Math.floor(z - 0.01)) && lit(Math.floor(x - 0.01), Math.floor(z + 0.01)) && lit(Math.floor(x + 0.01), Math.floor(z + 0.01)) ? 1 : 0.25);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!lit(x, y)) continue;
      const o = a.length;
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
        const [px, pz] = [x + i / n, y + j / n];
        pos.push(px, h(px, pz) + 0.05, pz);
        a.push(power(px, pz));
      }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const k = o + j * (n + 1) + i;
        idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aA', new THREE.Float32BufferAttribute(a, 1));
  g.setIndex(idx);
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime },
    vertexShader: 'attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying float vA; uniform float uTime; void main(){ gl_FragColor = vec4(vec3(0.30,0.18,0.045)*vA*(0.93+0.07*sin(uTime*3.0)), 1.0); }',
  }));
  o.renderOrder = 3;
  return o;
}

/**
 * The sky past the far edge of the land: haze at the horizon, drifting clouds by day, stars and a moon by night.
 * It fills the screen behind everything, so add it once per outdoor map that can see its own horizon.
 */
export function sky(low: number, high: number, night: boolean): THREE.Mesh {
  const m = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { ...U, uLow: { value: new THREE.Color(low) }, uHigh: { value: new THREE.Color(high) }, uNight: { value: night ? 1 : 0 } },
    vertexShader: `varying vec2 vP; varying vec2 vA; uniform vec3 uFocus;
      void main(){ vP = position.xy; vec4 v = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0); vec2 e = v.xy / -v.z;
        vA = vec2(e.x + uFocus.x * 0.012, e.y); gl_Position = vec4(position.xy, 0.9999, 1.0); }`,
    fragmentShader: `varying vec2 vP; varying vec2 vA; uniform vec3 uLow, uHigh; uniform float uNight, uTime;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        float up = smoothstep(0.35, 1.0, vP.y);
        vec3 c = mix(uLow, uHigh, up);
        vec2 g = floor(vA * 240.0) / 240.0; // the same chunky pixels as everything else
        vec2 q = g * vec2(6.0, 12.0) + vec2(uTime * 0.02, 0.0);
        float f = n(q) * 0.55 + n(q * 2.3 + 4.0) * 0.3 + n(q * 6.1 + 9.0) * 0.22;
        float cl = smoothstep(0.5, 0.62, f) * 0.6 + smoothstep(0.62, 0.7, f) * 0.4;
        if (uNight > 0.5) {
          vec2 s = floor(vA * 150.0); float r = h(s + 7.0);
          float tw = 0.65 + 0.35 * sin(uTime * (0.8 + r * 60.0) + r * 400.0);
          vec2 d = fract(vA * 150.0) - 0.5;
          float star = step(0.972, r) * step(max(abs(d.x), abs(d.y)), 0.22 + 0.2 * step(0.992, r));
          c += mix(vec3(0.7, 0.85, 1.3), vec3(1.3, 1.0, 0.7), step(0.99, r)) * star * tw * (1.1 + 1.9 * step(0.992, r)) * (1.0 - cl);
          c = mix(c, uLow * 1.5 + 0.004, cl * 0.45);
        } else c = mix(c, vec3(0.95, 0.93, 0.9), cl * 0.75);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
  o.frustumCulled = false;
  o.renderOrder = -10;
  return o;
}
