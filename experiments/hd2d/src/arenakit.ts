/** Building blocks for the battle grounds: painted skies, crags, arcades, falls, mist and beams. */
import * as THREE from 'three';
import { Geo, mat, type MatOpts, type V3 } from './gfx/geo';
import { Glows, shaft, smoke } from './gfx/air';
import { clamp, fbm, hash2, vnoise } from './gfx/noise';
import { U } from './gfx/patch';
import { flame, limb, PROPS, tree, TREES, type At, type Ctx3 } from './gfx/props';
import type { Diorama } from './gfx/diorama';

/** how far the Tide has turned the light: x = Dawn, y = Dusk. The battle sets it; painted things follow. */
export const TIDE = { value: new THREE.Vector2(0, 0) };
const TIDED = `uniform vec2 uTide; vec3 tided(vec3 c){ return c*mix(vec3(1.0),vec3(1.22,1.0,0.8),uTide.x)*mix(vec3(1.0),vec3(0.52,0.4,0.82),uTide.y); }`;
const NOISE = `float h1(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
  float fb(vec2 p){ return n1(p)*0.5+n1(p*2.1+7.0)*0.28+n1(p*4.3+3.0)*0.15+n1(p*8.7)*0.07; }`;

/** kind 0 = hills, 1 = peaks, 2 = tree line, 3 = towers with lit windows, 4 = the sea */
export interface Ridge { kind: 0 | 1 | 2 | 3 | 4; y: number; amp: number; freq: number; color: number; snow?: number; seed?: number }
export interface Sky {
  top: number;
  mid: number;
  low: number;
  /** x from the middle, y, radius, halo */
  sun?: [number, number, number, number];
  sunColor?: number;
  clouds?: { cover: number; size: number; speed: number; light: number; dark: number };
  stars?: number;
  aurora?: number;
  ridges?: Ridge[];
  /** 0..2: how bright it all is */
  power?: number;
}

export class Kit {
  g = new Geo();
  glows = new Glows();
  private extra: THREE.Object3D[] = [];
  private ticks: ((t: number) => void)[] = [];
  c: Ctx3;

  constructor(private d: Diorama) {
    this.c = {
      g: this.g,
      h: (x, z) => d.height(x, z),
      emit: (e) => (d.emitters.push(e), e),
      glow: (x, y, z, s, col, a) => (this.glows.add(x, y, z, s, col, a), d.group),
      night: d.night,
      indoors: d.map.kind !== 'town',
    };
  }
  add(o: THREE.Object3D) {
    this.extra.push(o);
    return o;
  }
  every(f: (t: number) => void) {
    this.ticks.push(f);
  }
  /** hands everything over to the diorama */
  done() {
    const { d } = this;
    for (const f of this.late) f();
    this.g.build(d.group);
    const gl = this.glows.build();
    if (gl) d.group.add(gl);
    for (const o of this.extra) d.group.add(o);
    const was = d.tick.bind(d);
    const fs = this.ticks;
    if (fs.length)
      d.tick = (t) => {
        was(t);
        for (const f of fs) f(t);
      };
  }

  lamp(x: number, y: number, z: number, color: number, power: number, range: number, flicker = 0) {
    return this.c.emit({ x, y, z, color, power, range, flicker });
  }
  glow(x: number, y: number, z: number, s: number, color: number, a: number) {
    this.glows.add(x, y, z, s, color, a);
  }
  prop(name: string, x: number, z: number, seed = Math.floor(x * 13 + z * 7), tint?: number) {
    const a: At = { x, z, tx: Math.floor(x), ty: Math.floor(z), seed, map: 'arena', tint, same: () => false, open: () => true };
    PROPS[name]?.(this.c, a);
  }
  tree(kind: string, x: number, z: number, s: number, seed = Math.floor(x * 31 + z * 17), detail = 0.8) {
    tree(this.c, kind in TREES ? kind : 'tree', x, z, s, seed + 500, detail);
  }
  m(name: string, o: MatOpts = {}) {
    return mat(name, o);
  }
  box(m: THREE.Material | { side: THREE.Material; top: THREE.Material; front?: THREE.Material }, x: number, y: number, z: number, w: number, h: number, d: number, shade?: number) {
    this.g.box(m, x, y, z, w, h, d, shade === undefined ? {} : { shade });
  }
  limb(m: THREE.Material, a: V3, b: V3, r0: number, r1: number, seg = 6) {
    limb(this.g, m, a, b, r0, r1, seg);
  }
  fire(x: number, y: number, z: number, s: number, color = 0xffa040) {
    flame(this.c, x, y, z, s, color);
  }

  // ---------------------------------------------------------------- the far view

  /** The painted distance: sky, sun, clouds and up to three ridges, in pixels, with haze between them. */
  sky(s: Sky, z = -6, y0 = -1.5, h = 15, w = 60) {
    const col = (c: number, k = 1) => new THREE.Color(c).multiplyScalar(k);
    const p = s.power ?? 1;
    const r = [...(s.ridges ?? [])];
    while (r.length < 3) r.push({ kind: 0, y: -50, amp: 0, freq: 1, color: 0 });
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uTime: U.uTime, uTide: TIDE, uTop: { value: col(s.top, p) }, uMid: { value: col(s.mid, p) }, uLow: { value: col(s.low, p) },
        uSun: { value: new THREE.Vector4(...(s.sun ?? [0, -40, 0, 1])) }, uSunC: { value: col(s.sunColor ?? 0xfff0c0, p) },
        uCl: { value: new THREE.Vector3(s.clouds?.cover ?? 2, s.clouds?.size ?? 1, s.clouds?.speed ?? 0) }, uClA: { value: col(s.clouds?.light ?? 0xffffff, p) }, uClB: { value: col(s.clouds?.dark ?? 0x808080, p) },
        uStars: { value: s.stars ?? 0 }, uAur: { value: s.aurora ?? 0 },
        uR: { value: r.map((q) => new THREE.Vector4(q.kind, q.y, q.amp, q.freq)) }, uRc: { value: r.map((q) => col(q.color, p)) }, uRs: { value: r.map((q, i) => new THREE.Vector2(q.snow ?? 0, q.seed ?? i * 17.3)) },
      },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec2 vP; uniform float uTime,uStars,uAur; uniform vec3 uTop,uMid,uLow,uSunC,uCl,uClA,uClB; uniform vec4 uSun; uniform vec4 uR[3]; uniform vec3 uRc[3]; uniform vec2 uRs[3];
        ${NOISE} ${TIDED}
        float ridge(vec4 r, float seed, float x){
          float t = x*r.w + seed;
          if (r.x < 0.5) return r.y + r.z*(n1(vec2(t*0.35,seed))*0.75 + n1(vec2(t*0.9,seed+3.0))*0.25);
          if (r.x < 1.5) { float a = 1.0-abs(n1(vec2(t*0.45,seed))*2.0-1.0); float b = 1.0-abs(n1(vec2(t*1.3,seed+5.0))*2.0-1.0); return r.y + r.z*(a*a*0.75 + b*0.22 + n1(vec2(t*5.0,seed))*0.07); }
          if (r.x < 2.5) { float c = floor(t*2.2); float f = abs(fract(t*2.2)-0.5)*2.0; float hh = h1(vec2(c,seed)); return r.y + r.z*(n1(vec2(t*0.3,seed))*0.5 + 0.55*hh*(1.0-f) + 0.12*h1(vec2(floor(t*9.0),seed))); }
          if (r.x < 3.5) { float c = floor(t*0.8); float hh = h1(vec2(c,seed)); float f = fract(t*0.8); float in1 = step(0.18*hh,f)*step(f,1.0-0.2*h1(vec2(c,seed+2.0))); float cren = step(0.5,fract(t*6.4))*0.1;
            float spire = hh > 0.62 ? max(0.0,1.0-abs(f-0.5)*3.4)*0.5 : 0.0; return r.y + r.z*(0.25 + (0.2+0.6*hh*hh)*in1 + spire) + cren; }
          return r.y; }
        void main(){
          vec2 p = (floor(vP*16.0)+0.5)/16.0;
          float h = clamp(p.y/10.0, 0.0, 1.0);
          vec3 c = mix(uLow, uMid, smoothstep(0.12,0.5,h)); c = mix(c, uTop, smoothstep(0.42,1.0,h));
          float sd = length(p-uSun.xy);
          c += uSunC*exp(-sd*sd/(uSun.w*uSun.w))*0.42;
          float st = step(0.9965, h1(floor(vP*9.0))); c += vec3(0.9,0.95,1.2)*st*uStars*(0.5+0.5*sin(uTime*2.0+vP.x*9.0))*smoothstep(0.25,0.6,h);
          c = mix(c, uSunC*1.5, step(sd, uSun.z)*(0.86+0.14*step(0.45,n1(p*2.2+3.0))));
          if (uAur > 0.0) { float a = n1(vec2(p.x*0.35+uTime*0.05, 1.0))*3.0 + 4.2; float d = p.y-a; float k = exp(-d*d*(d<0.0?6.0:0.35))*(0.5+0.5*n1(vec2(p.x*3.0+uTime*0.3,2.0))); c += mix(vec3(0.05,0.75,0.42),vec3(0.3,0.2,0.8),clamp(d*0.4,0.0,1.0))*k*uAur; }
          if (uCl.x < 1.5) { vec2 q = vec2(p.x*uCl.y + uTime*uCl.z, p.y*uCl.y*2.3); float n = fb(q); float k = floor(smoothstep(uCl.x, uCl.x+0.16, n)*4.0)/4.0;
            vec2 to = normalize(uSun.xy-p+vec2(0.001)); float lit = floor(clamp((n-fb(q+to*0.18))*5.0+0.5,0.0,1.0)*4.0)/4.0; c = mix(c, mix(uClB,uClA,lit), k*0.92); }
          for (int i=0;i<3;i++){ vec4 r = uR[i]; if (r.y < -20.0) continue; float y = ridge(r, uRs[i].y, p.x); if (p.y > y) continue;
            float below = y-p.y; vec3 k = uRc[i];
            if (r.x > 3.5) { float w = n1(vec2(p.x*0.8+uTime*0.2, p.y*14.0-uTime*0.3)); k = mix(k, uLow, 0.35*step(0.55,w)); k += uSunC*0.9*step(0.62,n1(vec2(p.x*3.0,p.y*16.0+uTime*0.8)))*exp(-pow((p.x-uSun.x)*0.55,2.0)); }
            else {
              float g = n1(p*vec2(3.0,2.2)+float(i)*9.0); k *= 0.82+0.36*floor(g*4.0)/4.0;
              if (r.x > 0.5 && r.x < 1.5) { float side = ridge(r, uRs[i].y, p.x-0.22); k *= side > y ? 0.72 : 1.16; float sn = smoothstep(0.0,0.1,uRs[i].x*(0.7+0.6*g)-below); k = mix(k, vec3(0.86,0.93,1.0)*(side>y?0.55:0.95)*length(uMid)*0.9, sn*step(0.01,uRs[i].x)); }
              if (r.x > 2.5) { vec2 wq = floor(vec2(p.x*7.0,p.y*5.0)); float on = step(0.965,h1(wq+3.0))*step(0.25,below)*step(0.3,fract(p.x*7.0))*step(0.35,fract(p.y*5.0)); k = mix(k, vec3(1.1,0.55,0.2), on*0.85); }
              else k += uSunC*0.35*smoothstep(0.12,0.0,below)*exp(-pow((p.x-uSun.x)*0.25,2.0)); }
            c = mix(k, uLow, clamp(0.42 - float(i)*0.17 + (1.0-smoothstep(0.0,3.0,p.y))*0.2, 0.0, 0.8)); }
          gl_FragColor = vec4(tided(c),1.0); }`,
    });
    const g = new THREE.PlaneGeometry(w, h).translate(0, h / 2 + y0, 0);
    const o = new THREE.Mesh(g, m);
    o.position.set(10.5, 0, z);
    o.renderOrder = -1;
    return this.add(o);
  }

  /** Drifting banks of mist standing across the ground at `zs`. */
  mist(color: number, a: number, zs: number[], h = 1.8, y = 0) {
    for (const z of zs) {
      const m = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uTide: TIDE, uC: { value: new THREE.Color(color) }, uA: { value: a }, uZ: { value: z } },
        vertexShader: `varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader: `varying vec2 vUv; varying vec3 vP; uniform float uTime,uA,uZ; uniform vec3 uC; ${NOISE} ${TIDED}
          void main(){ vec2 p = floor(vP.xy*10.0)/10.0; float n = fb(vec2(p.x*0.32+uTime*0.06+uZ*3.7, p.y*0.8-uTime*0.02+uZ)); float k = smoothstep(0.32,0.72,n)*smoothstep(1.0,0.25,vUv.y)*smoothstep(0.0,0.12,vUv.y); gl_FragColor = vec4(tided(uC), k*uA); }`,
      });
      const o = new THREE.Mesh(new THREE.PlaneGeometry(34, h).translate(0, h / 2, 0), m);
      o.position.set(10.5, y, z);
      o.renderOrder = 4;
      this.add(o);
    }
  }

  /** A sheet of falling water, or lava with `hot`. */
  fall(x: number, z: number, w: number, y0: number, y1: number, hot = false, tint = 0xbfeaff) {
    const m = new THREE.ShaderMaterial({
      transparent: true, uniforms: { uTime: U.uTime, uTide: TIDE, uC: { value: new THREE.Color(tint) } },
      vertexShader: `varying vec3 vP; varying vec2 vUv; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vP; varying vec2 vUv; uniform float uTime; uniform vec3 uC; ${NOISE} ${TIDED}
        void main(){ vec2 p = floor(vP.xy*14.0)/14.0; float e = min(vUv.x,1.0-vUv.x)*2.0; float edge = step(0.16*n1(vec2(p.y*3.0+uTime*${hot ? '0.6' : '4.0'},1.0)), e);
          float n = n1(vec2(p.x*5.0, p.y*0.7+uTime*${hot ? '0.45' : '3.4'}))*0.6 + n1(vec2(p.x*11.0, p.y*1.7+uTime*${hot ? '0.7' : '5.0'}))*0.4;
          ${hot ? `vec3 c = mix(vec3(0.7,0.06,0.0),vec3(1.7,0.5,0.06),smoothstep(0.35,0.7,n)); c = mix(c,vec3(2.2,1.3,0.4),step(0.74,n)); gl_FragColor = vec4(c, edge);` : `vec3 c = uC*(0.22+0.75*floor(smoothstep(0.3,0.75,n)*4.0)/4.0); gl_FragColor = vec4(tided(c), edge*(0.45+0.45*n));`} }`,
    });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, y1 - y0).translate(0, (y1 + y0) / 2, 0), m);
    o.position.set(x, 0, z);
    o.renderOrder = 2;
    this.add(o);
    if (hot) this.lamp(x, 1.4, z + 0.7, 0xff6a20, 15, 9, 0.12), this.glow(x, 0.5, z + 0.2, 3.4, 0xff6018, 0.4), this.glow(x, (y0 + y1) / 2, z, w * 3.4, 0xff5010, 0.22);
    else this.glow(x, y0 + 0.2, z + 0.2, w * 2.2, tint, 0.16);
  }

  /** A thin waterfall down a rock face: strands of white water that spread at each ledge, and foam where it lands. */
  cascade(x: number, z: number, w: number, h: number, tint: number, seed = 0) {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uTide: TIDE, uC: { value: new THREE.Color(tint) } },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec2 vP; uniform float uTime; uniform vec3 uC; ${NOISE} ${TIDED}
        void main(){ vec2 p = floor(vP*22.0)/22.0; float s = ${seed.toFixed(1)}; float k = 1.0 - p.y/${h.toFixed(2)};
          float ledge = floor(k*3.0); float fall = fract(k*3.0);
          float half_ = ${(w / 2).toFixed(2)}*(0.34 + 0.17*ledge + 0.2*sqrt(fall)); float mid = (n1(vec2(ledge*3.7+s, s))-0.5)*0.3;
          float x = p.x - mid; float t = uTime*2.6;
          float ragged = (n1(vec2(p.y*4.0+t*1.4, s+sign(x)*3.0))-0.5)*0.16;
          float body = 1.0 - smoothstep(half_*0.55, half_, abs(x)+ragged);
          float a = n1(vec2(p.x*17.0+s, p.y*0.8+t)); float b = n1(vec2(p.x*9.0-s, p.y*1.6+t*1.5));
          float strand = smoothstep(0.42, 0.8, a*0.65+b*0.45);
          float foam = max(smoothstep(0.2,0.0,fall)*step(0.5,ledge), smoothstep(0.1,0.0,p.y/${h.toFixed(2)}))*n1(p*vec2(9.0,7.0)+vec2(0.0,t*1.2));
          float al = clamp(body*(0.16+0.8*strand)+foam*body*1.1, 0.0, 0.95); al = floor(al*6.0+0.5)/6.0;
          vec3 c = mix(uC*0.42, uC*0.5+vec3(0.5), clamp(strand*0.8+foam, 0.0, 1.0));
          gl_FragColor = vec4(tided(c), al*smoothstep(0.0,0.05,k)); }`,
    });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), m);
    o.position.set(x, 0, z);
    o.rotation.x = -0.07;
    o.renderOrder = 2;
    this.add(o);
    this.glow(x, 0.15, z + 0.3, w * 1.5, tint, 0.16);
  }

  shaft(x: number, y: number, z: number, w: number, dx: number, color: number, a: number, dz = 0.28) {
    this.add(shaft(x, y, z, w, y, dx, dz, color, a));
  }

  /** Light rippling over a wall or floor, as from water. */
  caustics(x: number, y: number, z: number, w: number, h: number, color: number, a: number, floor = false) {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uC: { value: new THREE.Color(color) }, uA: { value: a } },
      vertexShader: `varying vec2 vUv; varying vec2 vP; void main(){ vUv = uv; vP = uv*vec2(${w.toFixed(1)},${h.toFixed(1)}); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec2 vUv; varying vec2 vP; uniform float uTime,uA; uniform vec3 uC; ${NOISE}
        void main(){ vec2 p = floor(vP*12.0)/12.0; float a = n1(p*1.5+vec2(uTime*0.25,uTime*0.1)); float b = n1(p*1.7-vec2(uTime*0.2,uTime*0.17)+5.0); float k = pow(1.0-abs(a-b),9.0)*0.6;
          vec2 e = smoothstep(0.0,0.25,vUv)*smoothstep(1.0,0.75,vUv); gl_FragColor = vec4(uC*uA*k*e.x*e.y,1.0); }`,
    });
    const g = new THREE.PlaneGeometry(w, h);
    if (floor) g.rotateX(-Math.PI / 2);
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.renderOrder = 3;
    this.add(o);
  }

  // ---------------------------------------------------------------- masonry and rock

  /** One flat piece of wall with the texture laid straight across it. */
  private face(m: THREE.Material, p: V3[], n: V3, s: (p: V3) => number) {
    const b = this.g.buf(m);
    const uv = (q: V3): [number, number] => [(Math.abs(n[0]) > 0.7 ? q[2] : q[0]) / b.size[0], (Math.abs(n[1]) > 0.7 ? q[2] : -q[1]) / b.size[1]];
    this.g.tri(b, [p[0], p[3], p[2]], n, [uv(p[0]), uv(p[3]), uv(p[2])], [s(p[0]), s(p[3]), s(p[2])]);
    this.g.tri(b, [p[0], p[2], p[1]], n, [uv(p[0]), uv(p[2]), uv(p[1])], [s(p[0]), s(p[2]), s(p[1])]);
  }

  /**
   * A wall at z from x0 to x1, `top` high, with arched openings [middle, width, height, sill?]. `point` > 0 makes the arches pointed.
   * Blocks of `trim` follow each arch.
   */
  arcade(tex: string, z: number, x0: number, x1: number, top: number, holes: [number, number, number, number?][], o: { deep?: number; trim?: string; point?: number; shade?: (y: number) => number; ragged?: number; color?: number } = {}) {
    const m = mat(tex, o.color ? { color: o.color } : {});
    const deep = o.deep ?? 0.6;
    const sh = o.shade ?? ((y: number) => clamp(0.62 + y * 0.28, 0, 1) * clamp(1.25 - y * 0.085, 0.4, 1));
    const S = (p: V3) => sh(p[1]);
    const cut = (x: number): [number, number] | null => {
      for (const [cx, w, h, sill = 0] of holes) {
        const u = Math.abs(x - cx) / (w / 2);
        if (u >= 1) continue;
        const rise = (w / 2) * (1 + (o.point ?? 0));
        return [sill, h - rise + rise * (o.point ? Math.sqrt(1 - u ** 1.6) : Math.sqrt(1 - u * u))];
      }
      return null;
    };
    const xs = new Set<number>();
    for (let x = x0; x <= x1 + 0.01; x += 1) xs.add(+x.toFixed(3));
    for (const [cx, w] of holes) for (let k = 0; k <= 12; k++) xs.add(+(cx - (Math.cos((k / 12) * Math.PI) * w) / 2).toFixed(3));
    const L = [...xs].sort((a, b) => a - b);
    const ragged = (x: number) => top - (o.ragged ? hash2(Math.floor(x * 1.01), 5, 9) * o.ragged : 0);
    for (let i = 0; i + 1 < L.length; i++) {
      const [a, b] = [L[i], L[i + 1]];
      const mid = (a + b) / 2;
      const c = cut(mid);
      const t = ragged(mid);
      const q = (ya0: number, yb0: number, ya1: number, yb1: number) => this.face(m, [[a, ya1, z], [b, yb1, z], [b, yb0, z], [a, ya0, z]], [0, 0, 1], S);
      if (!c) q(0, 0, t, t);
      else {
        const ya = cut(a + 1e-4)?.[1] ?? c[1];
        const yb = cut(b - 1e-4)?.[1] ?? c[1];
        q(ya, yb, t, t);
        if (c[0] > 0) q(0, 0, c[0], c[0]), this.face(m, [[a, c[0], z - deep], [b, c[0], z - deep], [b, c[0], z], [a, c[0], z]], [0, 1, 0], () => 0.9);
        // the underside of the arch
        const nx = ya - yb;
        const l = Math.hypot(nx, b - a) || 1;
        this.face(m, [[a, ya, z], [b, yb, z], [b, yb, z - deep], [a, ya, z - deep]], [nx / l, -(b - a) / l, 0.2], () => 0.5);
      }
    }
    for (const [cx, w, h, sill = 0] of holes) {
      const rise = (w / 2) * (1 + (o.point ?? 0));
      const spring = h - rise;
      for (const s of [-1, 1]) {
        const x = cx + (s * w) / 2;
        const p: V3[] = [[x, spring, z - deep], [x, spring, z], [x, sill, z], [x, sill, z - deep]];
        this.face(m, s < 0 ? p : [p[1], p[0], p[3], p[2]], [-s, 0, 0.3], () => 0.62);
      }
      if (o.trim) {
        const tm = mat(o.trim);
        const n = Math.max(7, Math.round(w * 4));
        for (let k = 0; k <= n; k++) {
          const f = (k / n) * 2 - 1;
          const u = Math.sin(f * Math.PI * 0.5) * 0.999;
          const y = spring + rise * (o.point ? Math.sqrt(1 - Math.abs(u) ** 1.6) : Math.sqrt(1 - u * u));
          this.g.push(cx + (u * w) / 2, y, z + 0.06, 0, 1, 0, -Math.atan2(u * rise, Math.max(0.05, (y - spring) / rise) * (w / 2)));
          this.g.box(tm, 0, -0.04, 0, (w / n) * 1.62, 0.26, 0.16, { shade: k % 2 ? sh(y) * 1.05 : sh(y) * 0.92 });
          this.g.pop();
        }
        for (const s of [-1, 1]) {
          for (let y = sill; y < spring - 0.05; y += 0.42) this.g.box(tm, cx + s * (w / 2 + 0.1), y, z + 0.06, 0.24 + (Math.round(y / 0.42) % 2) * 0.1, 0.4, 0.16, { shade: sh(y) });
        }
        if (sill) this.g.box(tm, cx, sill - 0.12, z + 0.1, w + 0.5, 0.14, 0.26, { shade: sh(sill) * 1.05 });
      }
    }
  }

  column(tex: string, x: number, z: number, r: number, h: number, o: { cap?: string; flute?: boolean; broken?: boolean; shade?: number; round?: number } = {}) {
    const m = mat(tex);
    const cap = mat(o.cap ?? tex);
    const s = o.shade ?? 1;
    this.g.box(cap, x, 0, z, r * 3, r * 0.5, r * 2.8, { shade: s * 0.9 });
    this.g.lathe(cap, x, r * 0.5, z, [[r * 1.4, 0], [r * 1.42, r * 0.25], [r * 1.05, r * 0.5]], 14, { shade: s });
    this.g.lathe(m, x, r, z, [[r, 0], [r * 1.03, h * 0.3], [r * 0.88, h - r * 2.2]], 14, { uvW: Math.max(2, Math.round(r * 6.3)), shade: s, jitter: o.flute ? (a) => 1 + 0.045 * Math.cos(a * 14) : o.broken ? (a, y) => (y > h - r * 3 ? 0.8 + 0.3 * hash2(Math.round(a * 3), 1) : 1) : undefined });
    if (!o.broken) {
      this.g.lathe(cap, x, h - r * 1.25, z, [[r * 0.9, 0], [r * 1.05, r * 0.25], [r * 1.5, r * 0.85]], 14, { shade: s });
      this.g.box(cap, x, h - r * 0.45, z, r * 3.2, r * 0.6, r * 3, { shade: s });
    }
  }

  /**
   * A wall of rock from floor to well above the picture, bulging and craggy; `hole(x, y)` leaves openings.
   * `lean` pushes the top toward (+) or away from the viewer.
   */
  crag(tex: string, z: number, o: { x0?: number; x1?: number; top?: number; rough?: number; lean?: number; seed?: number; hole?: (x: number, y: number) => boolean; shade?: (x: number, y: number) => number; bow?: number; color?: number } = {}) {
    const m = mat(tex, o.color ? { color: o.color } : {});
    const b = this.g.buf(m);
    const x0 = o.x0 ?? -3;
    const x1 = o.x1 ?? 24;
    const top = o.top ?? 11.5;
    const st = 0.55;
    const R = o.rough ?? 1;
    const seed = o.seed ?? 1;
    const at = (i: number, j: number): V3 => {
      const x = x0 + i * st;
      const y = j * st;
      const a = fbm(x * 0.35 + seed * 3, y * 0.42, 2, seed) - 0.5;
      const q = vnoise(x * 1.5, y * 1.5, seed + 4) - 0.5;
      const ledge = Math.sin(y * 1.9 + a * 5) * 0.16;
      return [x + (vnoise(x * 1.3, y * 1.4, seed + 1) - 0.5) * 0.5 * R, y + (j ? (vnoise(x * 1.2, y * 1.2, seed + 2) - 0.5) * 0.45 * R : -0.1), z + (a * 2.2 + q * 0.75 + ledge) * R + (o.lean ?? 0) * (y / top) ** 2 + (o.bow ?? 0.02) * (x - 10.5) ** 2 * 0.5];
    };
    const nx = Math.round((x1 - x0) / st);
    const ny = Math.round(top / st);
    const sh = o.shade ?? ((_x: number, y: number) => clamp(0.55 + y * 0.35, 0, 1) * clamp(1.2 - y * 0.12, 0.22, 1));
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const P = [at(i, j + 1), at(i, j), at(i + 1, j), at(i + 1, j + 1)];
        if (o.hole) {
          const ij = [[i, j + 1], [i, j], [i + 1, j], [i + 1, j + 1]].map(([a, b]) => [x0 + a * st, b * st]);
          const cut = ij.map(([a, b]) => o.hole!(a, b));
          const out = cut.indexOf(false);
          if (out < 0) continue;
          // corners inside the opening are drawn back to its rim
          cut.forEach((c, q) => {
            if (!c) return;
            const to = [out, (q + 1) % 4, (q + 3) % 4].find((n) => !cut[n] && n !== q)!;
            let lo = 0;
            let hi = 1;
            for (let n = 0; n < 5; n++) {
              const t = (lo + hi) / 2;
              if (o.hole!(ij[q][0] + (ij[to][0] - ij[q][0]) * t, ij[q][1] + (ij[to][1] - ij[q][1]) * t)) lo = t;
              else hi = t;
            }
            P[q] = [0, 1, 2].map((n) => P[q][n] + (P[to][n] - P[q][n]) * hi - (n === 2 ? 0.25 : 0)) as V3;
          });
        }
        const T = (p: V3[]) => {
          const e1 = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]];
          const e2 = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
          const n: V3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
          this.g.tri(b, p, n, p.map((q) => [(q[0] + q[2] * 0.6) / b.size[0], -q[1] / b.size[1]] as [number, number]), p.map((q) => sh(q[0], q[1])));
        };
        T([P[0], P[1], P[2]]);
        T([P[0], P[2], P[3]]);
      }
  }

  /** Stone teeth: down from above (`y` = where they hang from) or up from the ground (y = 0). */
  spike(tex: string, x: number, y: number, z: number, len: number, r: number, seed = 1, shade = 0.8) {
    const m = mat(tex);
    const down = y > 0;
    const J = (a: number) => 0.85 + 0.3 * vnoise(a * 2, seed, 3);
    const prof: [number, number][] = [[r * 1.3, 0], [r * 0.85, len * 0.25], [r * 0.5, len * 0.6], [0.02, len]];
    if (!down) this.g.lathe(m, x, -0.05, z, prof, 7, { jitter: J, shade });
    else this.g.lathe(m, x, y - len, z, prof.map(([a, b]) => [a, len - b] as [number, number]).reverse(), 7, { jitter: J, shade });
  }

  /** A hanging cloth with a pointed foot and a sign on it. */
  banner(x: number, y: number, z: number, w: number, len: number, color: number, sign: number) {
    const m = mat('linen', { color, double: true });
    const n = 6;
    for (let k = 0; k < n; k++) {
      const f = (t: number) => Math.sin(t * Math.PI * 3 + x) * 0.05;
      const a = k / n;
      const b = (k + 1) / n;
      this.g.quad(m, [x - w / 2 + a * w, y, z + f(a)], [x - w / 2 + b * w, y, z + f(b)], [x - w / 2 + b * w, y - len + Math.abs(b - 0.5) * w * 0.7, z + f(b) + 0.05], [x - w / 2 + a * w, y - len + Math.abs(a - 0.5) * w * 0.7, z + f(a) + 0.05], { shade: 0.85 + 0.25 * (k % 2) });
    }
    this.box(mat('gold'), x, y - 0.02, z, w + 0.2, 0.08, 0.08);
    const s = mat('flat', { color: sign, emissive: new THREE.Color(sign).multiplyScalar(0.12).getHex() });
    this.g.push(x, y - len * 0.45, z + 0.09, 0, 1, 0, Math.PI / 4);
    this.g.box(s, 0, -w * 0.17, 0, w * 0.34, w * 0.34, 0.03);
    this.g.pop();
    this.box(s, x, y - len * 0.45 - w * 0.42, z + 0.09, w * 0.09, w * 0.84, 0.03);
  }

  chain(x: number, y0: number, y1: number, z: number, r = 0.07, color = 0x6a6a74) {
    const m = mat('metal', { color });
    for (let y = y0, k = 0; y < y1; y += r * 2.1, k++) this.g.box(m, x, y, z, k % 2 ? r * 0.6 : r * 1.7, r * 2.3, k % 2 ? r * 1.7 : r * 0.6);
  }

  /** scattered over the ground outside the fight; f(x, z, k) places one */
  strew(n: number, seed: number, area: [number, number, number, number], f: (x: number, z: number, k: number, r: number) => void) {
    for (let k = 0; k < n; k++) {
      const x = area[0] + hash2(k, seed, 1) * (area[1] - area[0]);
      const z = area[2] + hash2(k, seed, 2) * (area[3] - area[2]);
      if (x > 5.6 && x < 15.4 && z > 7.2 && z < 14.8) continue;
      f(x, z, k, hash2(k, seed, 7));
    }
  }

  // ---------------------------------------------------------------- landmarks and furnishings

  /** a length of fence; a second rail if it is whole */
  rail(x: number, z: number, whole: number) {
    const y = this.c.h(x, z);
    this.box(mat('lumber'), x, y - 0.05, z, 0.15, 0.85, 0.15);
    for (const h of whole ? [0.28, 0.58] : [0.28]) this.box(mat('lumberH'), x + 0.5, y + h, z, 1.04, 0.1, 0.07);
  }

  sails(x: number, y: number, z: number, r: number) {
    const g = new Geo();
    for (let i = 0; i < 4; i++) {
      g.push(0, 0, 0, 0, 1, 0, (i * Math.PI) / 2);
      g.box(mat('timber'), 0, 0, 0, 0.09, r, 0.07);
      g.box(mat('linen', { double: true }), 0.24, r * 0.2, 0, 0.44, r * 0.78, 0.03);
      for (let k = 0; k < 5; k++) g.box(mat('timber'), 0.24, r * (0.22 + k * 0.18), 0.03, 0.46, 0.04, 0.04);
      g.pop();
    }
    const o = new THREE.Group();
    g.build(o);
    o.position.set(x, y, z);
    o.rotation.y = 0.25;
    this.add(o);
    this.every((t) => (o.rotation.z = -t * 0.35));
  }
  private puffs: [number, number, number][] = [];
  puff(x: number, y: number, z: number) {
    if (!this.puffs.length) this.late.push(() => { const s = smoke(this.puffs); if (s) this.add(s); });
    this.puffs.push([x, y, z]);
  }
  private late: (() => void)[] = [];

  /** a mountain with a burning top, painted on a card of its own */
  volcano(x: number, h: number, z: number) {
    const m = new THREE.ShaderMaterial({
      transparent: true, uniforms: { uTime: U.uTime, uTide: TIDE },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec2 vP; uniform float uTime; ${NOISE} ${TIDED}
        void main(){ vec2 p = (floor(vP*16.0)+0.5)/16.0; float H = ${h.toFixed(1)}; float half_ = 0.55 + pow(max(0.0,1.0-p.y/H),1.5)*5.0 + (n1(vec2(p.y*2.2,p.x>0.0?1.0:4.0))-0.5)*0.35;
          float rim = H - 0.25*n1(vec2(p.x*4.0,1.0)); bool in_ = abs(p.x) < half_ && p.y < rim;
          float g = n1(p*vec2(2.0,1.4)+4.0); vec3 c = mix(vec3(0.13,0.05,0.055), vec3(0.26,0.10,0.08), step(0.0, -p.x + (g-0.5)*2.0)*0.8); c *= 0.75+0.5*floor(g*4.0)/4.0;
          c = mix(vec3(0.42,0.16,0.08), c, smoothstep(0.0,3.2,p.y));
          float a = 0.0;
          for (int i=0;i<3;i++){ float f = float(i); float w = (f-1.0)*(H-p.y)*(0.24+0.1*f) + (n1(vec2(p.y*1.3,f*7.0))-0.5)*1.5*(1.0-p.y/H)*1.6 + (f-1.0)*0.2; float d = abs(p.x-w); float on = step(d, 0.07+0.07*(H-p.y)/H)*step(H*0.12*(f+0.6), p.y); float fl = n1(vec2(p.y*2.0+uTime*0.7,f)); c = mix(c, mix(vec3(1.0,0.16,0.02),vec3(1.9,0.8,0.18),fl), on); a = max(a, exp(-d*d*9.0)*step(H*0.12*(f+0.6),p.y)); }
          c += vec3(0.8,0.16,0.02)*a*0.22;
          float al = in_ ? 1.0 : 0.0;
          if (!in_) { float d = length((p-vec2(0.0,H))*vec2(1.0,0.75)); float gl = exp(-d*d*0.55); float n = fb(vec2(p.x*0.7+uTime*0.05, (p.y-H)*0.6-uTime*0.12)); float pl = smoothstep(0.42,0.6,n)*smoothstep(0.55+(p.y-H)*0.55, 0.0, abs(p.x-(p.y-H)*0.35))*step(H-0.2,p.y);
            c = mix(vec3(1.5,0.42,0.08), vec3(0.16,0.08,0.09), clamp((p.y-H)*0.55,0.0,1.0)); al = max(pl*0.92, gl*0.5); if (pl<0.1) c = vec3(1.3,0.32,0.05); }
          if (al < 0.01) discard; gl_FragColor = vec4(tided(c), al); }`,
    });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(16, h + 6).translate(0, (h + 6) / 2, 0), m);
    o.position.set(x, -0.4, z);
    o.renderOrder = 0;
    this.add(o);
    this.glow(x, h, z + 0.2, 6, 0xff5a18, 0.35);
  }

  /** the manor on its hill, windows lit */
  manor(x: number, y: number, z: number) {
    const m = mat('flat', { color: 0x4a3048 });
    const r = mat('flat', { color: 0x342036 });
    const b = (a: number, h: number, w: number, y0 = 0) => this.box(m, x + a, y + y0, z, w, h, 0.4);
    const roof = (a: number, h: number, w: number, p: number) => this.g.lathe(r, x + a, y + h, z, [[w * 0.78, 0], [w * 0.4, p * 0.4], [0.02, p]], 4, {});
    b(0, 1.7, 4.4), b(-1.9, 2.5, 0.9), b(1.9, 2.5, 0.9), b(0.1, 2.3, 1.2), b(1.0, 3.3, 0.55);
    roof(-1.9, 2.5, 0.9, 1.3), roof(1.9, 2.5, 0.9, 1.3), roof(0.1, 2.3, 1.2, 0.9), roof(1.0, 3.3, 0.55, 1.4);
    const l = mat('flat', { color: 0x402008, emissive: 0xffa040 });
    for (const [a, h] of [[-1.9, 1.8], [-1.9, 0.9], [-1.2, 0.9], [-0.6, 0.9], [0.1, 1.7], [0.7, 0.9], [1.9, 1.8], [1.0, 2.7], [1.3, 0.9]]) this.box(l, x + a, y + h, z + 0.21, 0.14, 0.26, 0.02);
    this.glow(x, y + 1.3, z + 0.4, 4, 0xffa040, 0.14);
  }

  /** a standing glass in a gold frame: clouds of light and the hall's columns move in it */
  glass(x: number, y: number, z: number, w: number, h: number, color: number) {
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uTide: TIDE, uC: { value: new THREE.Color(color) } },
      vertexShader: `varying vec2 vUv; varying vec2 vP; void main(){ vUv = uv; vP = (modelMatrix*vec4(position,1.0)).xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec2 vUv; varying vec2 vP; uniform float uTime; uniform vec3 uC; ${NOISE} ${TIDED}
        void main(){ vec2 p = floor(vP*14.0)/14.0; float n = fb(p*vec2(0.5,0.35)+vec2(uTime*0.03,-uTime*0.02)); vec3 c = uC*(0.16+0.5*n*vUv.y+0.14*vUv.y);
          float s = fract((p.x*0.8+p.y*0.5)*0.42-uTime*0.02); c += uC*0.35*(step(0.1,s)*step(s,0.2)+step(0.26,s)*step(s,0.29))*(0.4+vUv.y*0.6);
          float col = smoothstep(0.03,0.0,abs(abs(vUv.x-0.5)-0.22))*step(vUv.y,0.72); c = mix(c, uC*0.13, col*0.7); c += uC*0.22*smoothstep(0.24,0.0,vUv.y);
          gl_FragColor = vec4(tided(c),1.0); }`,
    });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), m);
    o.position.set(x, y, z);
    this.add(o);
    const G = mat('gold');
    for (const s of [-1, 1]) this.box(G, x + (s * w) / 2, y - 0.1, z + 0.02, 0.17, h + 0.2, 0.18);
    for (const yy of [y - 0.14, y + h]) this.box(G, x, yy, z + 0.04, w + 0.34, 0.2, 0.22);
    this.g.lathe(G, x, y + h + 0.16, z + 0.04, [[w * 0.3, 0], [w * 0.16, 0.22], [0.05, 0.5], [0.09, 0.6], [0, 0.68]], 8);
  }

  portrait(x: number, y: number, z: number, w: number, h: number, seed = 1) {
    this.box(mat('gold'), x, y, z, w + 0.24, h + 0.24, 0.1);
    this.box(mat('flat', { color: 0x3a2c34 }), x, y + 0.12, z + 0.03, w, h, 0.1);
    const robe = [0x8a2c40, 0x344a86, 0x3f6a48][Math.floor(seed) % 3];
    this.g.push(x, y + 0.14, z + 0.09, 0, 1);
    this.g.lathe(mat('flat', { color: robe }), 0, 0, 0, [[w * 0.42, 0], [w * 0.36, h * 0.3], [w * 0.1, h * 0.46]], 9);
    this.g.rock(mat('flat', { color: 0xe0b898 }), 0, h * 0.58, 0.02, w * 0.14, h * 0.13, 0.07, 1, 2);
    this.g.rock(mat('flat', { color: [0x3a2418, 0xc8c0b8, 0x7a4a24][Math.floor(seed) % 3] }), 0, h * 0.68, 0, w * 0.17, h * 0.1, 0.08, 2, 2);
    this.g.pop();
  }
  candles(x: number, z: number, color: number) {
    const G = mat('gold');
    this.g.lathe(G, x, 0, z, [[0.24, 0], [0.06, 0.12], [0.04, 1.3], [0.1, 1.36], [0, 1.4]], 9);
    this.box(G, x, 1.32, z, 0.8, 0.06, 0.06);
    for (const [d, h] of [[-0.38, 0.22], [0, 0.34], [0.38, 0.22]]) this.box(mat('flat', { color: 0xf0e8d0 }), x + d, 1.36, z, 0.08, h, 0.08), this.fire(x + d, 1.4 + h, z, 0.8, color);
    this.glow(x, 1.7, z, 2.6, color, 0.3);
    this.lamp(x, 1.8, z + 0.3, color, 10, 7, 0.18);
  }
  brazier(x: number, z: number, color: number) {
    const m = mat('metal', { color: 0x5a5064 });
    this.g.lathe(m, x, 0, z, [[0.34, 0], [0.1, 0.16], [0.08, 0.7], [0.42, 1.0], [0.46, 1.16], [0.36, 1.12], [0, 1.0]], 10);
    for (const [d, s] of [[-0.16, 1.7], [0, 2.7], [0.17, 1.9]]) this.fire(x + d, 1.14, z + d * 0.3, s, color);
    this.glow(x, 1.4, z, 4.4, color, 0.42);
    this.lamp(x, 1.7, z + 0.3, color, 15, 9, 0.3);
  }
  chandelier(x: number, y: number, z: number) {
    const G = mat('gold');
    this.chain(x, y + 0.5, y + 3.2, z, 0.045, 0xc0a060);
    this.g.lathe(G, x, y, z, [[0.05, -0.2], [0.18, 0], [0.09, 0.3], [0.05, 0.6]], 9);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283;
      const [px, pz] = [x + Math.cos(a) * 1.1, z + Math.sin(a) * 0.8];
      this.limb(G, [x, y + 0.1, z], [px, y + 0.06, pz], 0.035, 0.03, 4);
      this.box(mat('flat', { color: 0xf0e8d0 }), px, y + 0.08, pz, 0.08, 0.2, 0.08);
      this.fire(px, y + 0.32, pz, 0.7, 0xffc070);
    }
    this.glow(x, y + 0.4, z, 5, 0xffb860, 0.3);
  }
  carpet(x: number, z0: number, z1: number, w: number, color: number, tex = 'linen') {
    const m = mat(tex, tex === 'linen' ? { color } : {});
    const G = mat('gold');
    const y = 0.03;
    const q = (mm: THREE.Material, a: number, b: number, yy: number) => this.g.quad(mm, [a, yy, z0], [b, yy, z0], [b, yy, z1], [a, yy, z1], { cast: false, shade: 0.8 });
    q(m, x - w / 2, x + w / 2, y);
    if (tex === 'linen') for (const s of [-1, 1]) q(G, x + s * (w / 2 - 0.2) - 0.05, x + s * (w / 2 - 0.2) + 0.05, y + 0.012);
  }
  /** a wall of fire deep in an arch */
  furnace(x: number, z: number, w: number, h: number) {
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec2 vUv; uniform float uTime; ${NOISE}
        void main(){ vec2 p = floor(vUv*vec2(${(w * 13).toFixed(0)}.0,${(h * 13).toFixed(0)}.0)); p /= vec2(13.0); float n = fb(vec2(p.x*1.3, p.y*0.8-uTime*1.5)); float v = n + (1.0-vUv.y)*0.55 - abs(vUv.x-0.5)*0.5; vec3 c = vec3(0.12,0.02,0.01); c = mix(c,vec3(0.7,0.10,0.01),step(0.5,v)); c = mix(c,vec3(1.25,0.36,0.03),step(0.66,v)); c = mix(c,vec3(1.7,0.95,0.25),step(0.84,v)); gl_FragColor = vec4(c,1.0); }`,
    });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w + 2, h).translate(0, h / 2, 0), m);
    o.position.set(x, 0, z);
    this.add(o);
    const I = mat('metal', { color: 0x4a3830 });
    for (let k = -2; k <= 2; k++) this.box(I, x + (k * w) / 5, 0, z + 0.5, 0.12, h, 0.12, 0.6);
    this.box(I, x, 1.6, z + 0.5, w + 1, 0.16, 0.16, 0.6);
  }
  gear(x: number, y: number, z: number, r: number, speed: number) {
    const g = new Geo();
    const m = mat('metal', { color: 0xa88468 });
    g.push(0, 0, 0, 0, 1, Math.PI / 2);
    g.lathe(m, 0, 0, 0, [[r * 0.62, 0], [r * 0.82, 0], [r * 0.82, 0.22], [r * 0.62, 0.22]], 20);
    g.lathe(m, 0, 0, 0, [[0, 0], [r * 0.2, 0], [r * 0.2, 0.3], [0, 0.3]], 10);
    g.pop();
    for (let i = 0; i < 12; i++) {
      g.push(0, 0, 0, 0, 1, 0, (i / 12) * 6.283);
      g.box(m, 0, r * 0.8, 0.11, r * 0.22, r * 0.22, 0.2);
      if (i % 3 === 0) g.box(m, 0, 0, 0.11, r * 0.14, r * 0.7, 0.12);
      g.pop();
    }
    const o = new THREE.Group();
    g.build(o);
    o.position.set(x, y, z);
    this.add(o);
    this.every((t) => (o.rotation.z = t * speed));
  }
  /** a round window of coloured glass */
  rose(x: number, y: number, z: number, r: number, cols: number[]) {
    const L = mat('metal', { color: 0x5a6274 });
    for (let ring = 0; ring < 3; ring++) {
      const n = ring ? ring * 8 : 1;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * 6.283;
        const a1 = ((i + 0.86) / n) * 6.283;
        const [q0, q1] = [(ring / 3) * r + (ring ? 0.05 : 0), ((ring + 1) / 3) * r];
        const c = new THREE.Color(cols[(i + ring) % cols.length]);
        const m = mat('flat', { color: c.clone().multiplyScalar(0.4).getHex(), emissive: c.multiplyScalar(0.8).getHex() });
        if (!ring) this.g.push(x, y, z, 0, 1, Math.PI / 2), this.g.lathe(m, 0, 0, 0, [[0, 0.02], [q1, 0.02]].reverse() as [number, number][], 12), this.g.pop();
        else {
          const P = (q: number, a: number): V3 => [x + Math.cos(a) * q, y + Math.sin(a) * q, z];
          this.g.quad(m, P(q1, a1), P(q1, a0), P(q0, a0), P(q0, a1), { n: [0, 0, 1], cast: false });
        }
      }
    }
    this.g.push(x, y, z - 0.05, 0, 1, Math.PI / 2);
    this.g.lathe(L, 0, 0, 0, [[r, 0], [r + 0.16, 0], [r + 0.16, 0.2], [r, 0.2]], 24);
    this.g.pop();
    this.glow(x, y, z + 0.3, r * 3.4, 0x9088ff, 0.22);
  }
  /** the black disc over the sun */
  eclipse(x: number, y: number, z: number, r: number) {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: U.uTime },
      vertexShader: `varying vec2 vP; void main(){ vP = uv*2.0-1.0; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec2 vP; uniform float uTime; ${NOISE}
        void main(){ vec2 p = (floor(vP*40.0)+0.5)/40.0; float d = length(p); float a = atan(p.y,p.x); float ray = 0.6+0.4*n1(vec2(a*3.0,uTime*0.2))+0.3*n1(vec2(a*9.0,uTime*0.3)); float R = 0.38; float k = d<R ? 0.0 : exp(-(d-R)*(9.0/ray)); vec3 c = mix(vec3(1.5,0.35,0.7),vec3(2.0,1.6,1.4),smoothstep(0.5,1.0,k))*k*(1.0-smoothstep(0.8,1.0,d)); float al = d<R ? 1.0 : 0.0; if (d<R) c = vec3(0.012,0.006,0.03); gl_FragColor = vec4(c, al); }`,
    });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(r * 5.2, r * 5.2), m);
    o.position.set(x, y, z);
    o.renderOrder = 0;
    this.add(o);
  }
}
