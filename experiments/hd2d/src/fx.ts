/** Battle magic: sparks, slashes, beams and shards, with real light thrown on the scene. */
import * as THREE from 'three';
import type { Anim } from './anim';
import { outQuad, inQuad, inOut } from './anim';
import type { Emitter, Stage } from './gfx/stage';
import { PX } from './gfx/air';
import { U } from './gfx/patch';

const N = 900;
export type Shape = 0 | 1 | 2 | 3; // square, star, soft puff, bubble
interface P {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  g: number; life: number; max: number; size: number; r: number; gg: number; b: number; shape: Shape; drag: number; wait: number;
}
export interface V {
  x: number;
  y: number;
  z: number;
}

const QUADS: Record<string, string> = {
  glow: `float r = length(p); float a = max(0.0,1.0-r); c = uC*(a*a*0.7+pow(a,7.0)*1.5)*(1.0-uK);`,
  slash: `vec2 q = floor(p*28.0)/28.0; vec2 o = q - vec2(-0.42,0.0); float r = length(o); float an = atan(o.y,o.x); float head = mix(1.5,-1.5,min(1.0,uK*1.7));
    float tail = smoothstep(head+2.0, head, an)*step(head, an); float th = 0.30*(1.0-abs(an)/1.6); float d = abs(r-1.02)/max(0.02,th); float m = step(d,1.0)*tail*step(abs(an),1.5);
    c = mix(uC*1.6, vec3(3.2), step(d,0.45))*m*smoothstep(1.0,0.55,uK);`,
  beam: `float x = abs(p.x); float a = smoothstep(1.0,0.0,x); float s = 0.7+0.3*sin(p.y*30.0-uTime*30.0+x*9.0); c = uC*(a*a*0.45+step(x,0.22)*0.45)*s*sin(uK*3.14159)*smoothstep(-1.0,-0.85,p.y+0.0)*(1.0-smoothstep(0.2,1.0,p.y));`,
  bolt: `float y = floor(p.y*24.0); float j = 0.0; float amp = 0.34; for(int i=0;i<3;i++){ float f = pow(2.0,float(i)); float s = p.y*3.0*f+uSeed*7.0; float a0 = fract(sin(floor(s)*127.1+uSeed*31.0)*43758.5)*2.0-1.0; float a1 = fract(sin((floor(s)+1.0)*127.1+uSeed*31.0)*43758.5)*2.0-1.0; j += mix(a0,a1,fract(s))*amp; amp *= 0.5; }
    j *= smoothstep(-1.0,-0.6,p.y); float d = abs(p.x-j); c = (vec3(1.5)*step(d,0.034)+uC*pow(smoothstep(0.3,0.0,d),2.0)*0.28)*(1.0-uK)*(0.6+0.4*step(0.3,fract(uK*5.0)));`,
  ring: `float r = length(p); float w = 0.12*(1.0-uK)+0.02; float d = abs(r-(0.2+0.75*uK)); c = uC*(smoothstep(w,0.0,d)*2.2+0.4*smoothstep(1.0,0.0,r)*step(r,1.0))*(1.0-uK);`,
  mark: `float r = length(p); float a = atan(p.y,p.x)+uTime*0.9; float d = abs(r-0.82); c = uC*(step(d,0.06)*step(0.25,fract(a*1.2732))+0.35*smoothstep(0.9,0.2,r)*step(r,0.82))*(0.75+0.25*sin(uTime*6.0));`,
  sun: `float r = length(p); float a = atan(p.y,p.x); float n = sin(a*9.0+uTime*3.0)*sin(a*5.0-uTime*2.0); float disc = step(r,0.42); float ray = smoothstep(0.62+0.3*n,0.4,r)*step(0.42,r); float e = sin(p.x*14.0+uTime*5.0)*sin(p.y*13.0-uTime*4.0);
    c = disc*mix(uC*1.05,vec3(1.5,1.15,0.62),step(r,0.3))*(0.92+0.08*e)+uC*ray*0.7+uC*pow(max(0.0,1.0-r),2.0)*0.4; c *= smoothstep(0.0,0.12,uK);`,
  eclipse: `float r = length(p); float a = atan(p.y,p.x); float n = 0.5+0.5*sin(a*7.0+uTime*1.7)*sin(a*3.0-uTime*2.3); float ring = smoothstep(0.05,0.0,abs(r-0.44)); float cor = smoothstep(0.55+0.45*n,0.44,r)*step(0.44,r);
    c = (vec3(1.0)*ring*1.8+uC*cor*1.3)*step(0.43,r)+uC*smoothstep(0.36,0.43,r)*step(r,0.43)*1.4; float s = pow(max(0.0,1.0-length(p-vec2(0.31,0.31))*5.0),2.0); c += vec3(3.0)*s; c *= smoothstep(0.0,0.2,uK)*smoothstep(1.0,0.85,uK);`,
  wind: `vec2 q = floor(p*vec2(40.0,28.0))/vec2(40.0,28.0); float s = 0.0; for(int i=0;i<4;i++){ float f = float(i); float y = q.y-(-0.6+f*0.4)-0.12*sin(q.x*3.0+f*2.0+uK*5.0); float h = fract(q.x*0.5+uK*1.6+f*0.27); s += step(abs(y),0.035*h)*h; } c = uC*s*1.5*smoothstep(1.0,0.75,abs(p.x))*sin(uK*3.14159);`,
  wave: `vec2 q = floor(p*vec2(34.0,20.0))/vec2(34.0,20.0); float top = 0.35-0.45*q.x*q.x+0.08*sin(q.x*9.0+uTime*8.0)+0.05*sin(q.x*23.0-uTime*11.0); float d = top-q.y; float b = step(0.0,d); float foam = step(d,0.16)*b; float n = 0.5+0.5*sin(q.x*16.0+q.y*9.0+uTime*7.0);
    c = (uC*b*(0.35+0.3*n)*smoothstep(-1.0,0.2,q.y)+vec3(0.9)*foam)*smoothstep(1.0,0.7,abs(p.x))*sin(uK*3.14159);`,
  dome: `float r = length(p); float hx = abs(sin(p.x*13.0))*abs(sin(p.y*11.0+p.x*6.0)); float e = smoothstep(0.75,0.97,r)*step(r,0.98); float sweep = smoothstep(0.16,0.0,abs(p.y+1.1-uK*2.6)); c = uC*(e*1.7+step(r,0.97)*(0.1+0.22*step(0.8,hx)+sweep*0.7))*sin(uK*3.14159);`,
  blade: `vec2 q = floor(p*vec2(16.0,44.0))/vec2(16.0,44.0); float y = q.y; float w = 0.3*smoothstep(-1.0,-0.55,y); float bl = step(abs(q.x),w)*step(y,0.45); float core = step(abs(q.x),w*0.4)*step(y,0.45); float gd = step(abs(y-0.5),0.05)*step(abs(q.x),0.85); float gr = step(abs(q.x),0.12)*step(0.5,y)*step(y,0.9);
    c = uC*(bl*1.3+gd*1.8+gr*1.2)+vec3(2.6)*core+uC*0.6*pow(max(0.0,1.0-abs(p.x)),3.0)*smoothstep(1.0,0.4,abs(p.y)); c *= smoothstep(0.0,0.18,uK);`,
  bite: `vec2 q = floor(p*26.0)/26.0; float open = mix(0.75,0.02,min(1.0,uK*2.2)); float t = abs(fract(q.x*2.5)-0.5)*2.0; float arch = 0.2*q.x*q.x; float e = abs(q.y)-open-arch; float m = step(0.0,e-t*0.34+0.0)*step(e,0.42)*step(abs(q.x),0.8); c = mix(uC,vec3(2.6),0.7)*m*smoothstep(1.0,0.6,uK);`,
};

export class Fx {
  private ps: P[] = [];
  private pts: THREE.Points;
  private pos = new Float32Array(N * 3);
  private col = new Float32Array(N * 4);
  private siz = new Float32Array(N * 2);
  group = new THREE.Group();

  constructor(private stage: Stage, private anim: Anim) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aC', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aS', new THREE.BufferAttribute(this.siz, 2).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uPx: PX },
      vertexShader: `attribute vec4 aC; attribute vec2 aS; uniform float uPx; varying vec4 vC; varying float vS;
        void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vC = aC; vS = aS.y; gl_PointSize = aS.x*uPx/-mv.z; mv.xyz *= 1.0 - 0.6/length(mv.xyz); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `varying vec4 vC; varying float vS; void main(){ vec2 p = gl_PointCoord*2.0-1.0; float a = 1.0; float add = 0.0;
        if (vS < 0.5) { a = 1.0; } else if (vS < 1.5) { p = floor(p*4.5+0.5)/4.5; float d = min(abs(p.x)*4.0+abs(p.y), abs(p.y)*4.0+abs(p.x)); a = step(d,1.0); }
        else if (vS < 2.5) { p = (floor(p*7.0)+0.5)/7.0; a = max(0.0,1.0-length(p)); add = 1.0; } else { p = (floor(p*6.0)+0.5)/6.0; float r = length(p); a = step(r,0.95)*(0.25+step(0.68,r)*0.75); }
        if (a <= 0.01) discard; float k = vC.a*a; gl_FragColor = vec4(vC.rgb*k, add > 0.5 ? k*0.6 : 0.0); }`,
    });
    this.pts = new THREE.Points(g, m);
    this.pts.frustumCulled = false;
    this.pts.renderOrder = 8;
    this.group.add(this.pts);
    stage.scene.add(this.group);
    g.setDrawRange(0, 0);
  }

  emit(n: number, at: V, color: number, o: { v?: number; up?: number; spread?: V; g?: number; life?: number; size?: number; shape?: Shape; glow?: number; drag?: number; wait?: number; vel?: V; inward?: number }) {
    const c = new THREE.Color(color);
    const sp = o.spread ?? { x: 0.3, y: 0.3, z: 0.1 };
    for (let i = 0; i < n && this.ps.length < N; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (o.v ?? 1) * (0.3 + Math.random() * 0.9);
      const t = Math.random() * 2 - 1;
      const x = (Math.random() * 2 - 1) * sp.x;
      const y = (Math.random() * 2 - 1) * sp.y;
      const life = (o.life ?? 600) * (0.6 + Math.random() * 0.7);
      const k = (o.glow ?? 1.8) * (0.7 + Math.random() * 0.6);
      const q = o.inward ? -o.inward : 0;
      this.ps.push({
        x: at.x + x, y: at.y + y, z: at.z + t * sp.z,
        vx: Math.cos(a) * v + x * q + (o.vel?.x ?? 0), vy: Math.sin(a) * v + (o.up ?? 0) + y * q + (o.vel?.y ?? 0), vz: t * v * 0.4 + (o.vel?.z ?? 0),
        g: o.g ?? 0, life, max: life, size: (o.size ?? 0.09) * (0.6 + Math.random() * 0.8), r: c.r * k, gg: c.g * k, b: c.b * k, shape: o.shape ?? 0, drag: o.drag ?? 1.5, wait: Math.random() * (o.wait ?? 60),
      });
    }
  }

  tick(ms: number) {
    const dt = ms / 1000;
    let n = 0;
    const keep: P[] = [];
    for (const p of this.ps) {
      if (p.wait > 0) {
        p.wait -= ms;
        keep.push(p);
        continue;
      }
      p.life -= ms;
      if (p.life <= 0) continue;
      const d = Math.exp(-p.drag * dt);
      p.vx *= d;
      p.vy = p.vy * d - p.g * dt;
      p.vz *= d;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.03 && p.g > 0) {
        p.y = 0.03;
        p.vy *= -0.35;
      }
      keep.push(p);
      const a = Math.min(1, (p.life / p.max) * 2.2);
      this.pos.set([p.x, p.y, p.z], n * 3);
      this.col.set([p.r, p.gg, p.b, a], n * 4);
      this.siz.set([p.size * (p.shape === 2 ? 1.6 - a * 0.6 : 0.5 + a * 0.5), p.shape], n * 2);
      n++;
    }
    this.ps = keep;
    const g = this.pts.geometry;
    g.setDrawRange(0, n);
    for (const k of ['position', 'aC', 'aS']) g.getAttribute(k).needsUpdate = true;
  }

  /** A glowing card that lives for `ms`. */
  quad(kind: keyof typeof QUADS & string, at: V, w: number, h: number, color: number, ms: number, o: { flat?: boolean; rot?: number; flip?: boolean; each?: (m: THREE.Mesh, k: number) => void } = {}): Promise<void> {
    const m = this.card(kind, w, h, color, o.flat);
    m.position.set(at.x, at.y, at.z);
    if (!o.flat) m.rotation.set(-this.stage.pitch, 0, o.rot ?? 0, 'XYZ');
    if (o.flip) m.scale.x *= -1;
    return this.anim.run(ms, (k) => {
      (m.material as THREE.ShaderMaterial).uniforms.uK.value = k;
      o.each?.(m, k);
    }).then(() => this.drop(m));
  }

  card(kind: string, w: number, h: number, color: number, flat = false) {
    const mt = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: flat, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color(color) }, uTime: U.uTime, uSeed: { value: Math.random() * 9 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec2 vUv; uniform float uK,uTime,uSeed; uniform vec3 uC; void main(){ vec2 p = vUv*2.0-1.0; vec3 c = vec3(0.0); ${QUADS[kind]} gl_FragColor = vec4(c,1.0); }`,
    });
    const g = new THREE.PlaneGeometry(1, 1);
    if (flat) g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, mt);
    if (flat) m.scale.set(w, 1, h);
    else m.scale.set(w, h, 1);
    m.renderOrder = flat ? 3 : 9;
    this.group.add(m);
    return m;
  }
  drop(m: THREE.Mesh) {
    m.geometry.dispose();
    (m.material as THREE.Material).dispose();
    m.removeFromParent();
  }

  private veil?: THREE.Mesh;
  /** Darkens the scene behind the magic (not the magic itself): 0 clears it. */
  dim(color: number, a: number) {
    if (!this.veil) {
      const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uC: { value: new THREE.Color() }, uA: { value: 0 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy,0.0,1.0); }', fragmentShader: 'uniform vec3 uC; uniform float uA; void main(){ gl_FragColor = vec4(uC,uA); }' });
      this.veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
      this.veil.frustumCulled = false;
      this.veil.renderOrder = 7;
      this.group.add(this.veil);
    }
    const u = (this.veil.material as THREE.ShaderMaterial).uniforms;
    u.uC.value.set(color);
    u.uA.value = a;
    this.veil.visible = a > 0.004;
  }

  /** A flare of real light. */
  light(at: V, color: number, power: number, ms: number) {
    const e: Emitter = { x: at.x, y: at.y + 0.6, z: at.z + 0.9, color, power, range: 9, w: 1 };
    this.stage.emitters.push(e);
    void this.anim.run(ms, (k) => (e.power = power * (1 - k) * (k < 0.1 ? k * 10 : 1))).then(() => {
      const i = this.stage.emitters.indexOf(e);
      if (i >= 0) this.stage.emitters.splice(i, 1);
    });
  }

  glow(at: V, color: number, size = 3.4, ms = 420) {
    void this.quad('glow', { ...at, z: at.z + 0.3 }, size, size, color, ms, { each: (m, k) => m.scale.setScalar(size * (0.6 + k * 0.7)) });
    this.light(at, color, 20, ms + 100);
  }

  shard(at: V, size: number, color: number, ms: number, from: V, spin = 0, ease = inQuad): Promise<void> {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.9, transparent: true, opacity: 0.92, flatShading: true }));
    m.scale.set(size * 0.3, size, size * 0.3);
    m.castShadow = true;
    this.group.add(m);
    return this.anim
      .run(ms, (k) => {
        m.position.set(from.x + (at.x - from.x) * k, from.y + (at.y - from.y) * k, from.z + (at.z - from.z) * k);
        m.rotation.z = Math.atan2(from.x - at.x, from.y - at.y) * -1;
        m.rotation.y = spin * k;
      }, ease)
      .then(() => {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
        m.removeFromParent();
      });
  }

  dispose() {
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      (m.material as THREE.Material | undefined)?.dispose();
    });
    this.group.removeFromParent();
  }
}
export { outQuad, inOut };
