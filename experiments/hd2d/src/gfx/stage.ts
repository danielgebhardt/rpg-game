/**
 * The camera, lights and lens. The scene is drawn in high dynamic range, then gets depth of field (a tilt-shift
 * look: sharp round the party, soft in front and behind), bloom, colour grading and a vignette.
 */
import * as THREE from 'three';
import { EASY, Pace } from '../../core/pace';
import { clamp, lerp } from './noise';
import { U } from './patch';

export interface Mood {
  /** direction the sun shines from */
  sunFrom: [number, number, number];
  sun: number;
  sunPower: number;
  sky: number;
  ground: number;
  ambient: number;
  fog: number;
  /** distance past the party where the haze starts and where it is thickest */
  fogNear: number;
  fogFar: number;
  back: number;
  exposure: number;
  saturation: number;
  /** multiplies shadows and highlights */
  shadows: number;
  lights: number;
  bloom: number;
  vignette: number;
  cloud: number;
  wind: number;
  /** a lamp the party carries */
  lantern: number;
  /** night lies east of this column, softly over about two tiles */
  nightX?: number;
}

export const DAY: Mood = {
  sunFrom: [-0.62, 0.78, 0.5], sun: 0xffe2b0, sunPower: 3.1, sky: 0x9ec4ff, ground: 0x8a7a58, ambient: 1.05,
  fog: 0xc4d2c8, fogNear: 9, fogFar: 46, back: 0x9fb8c0, exposure: 1, saturation: 0.98, shadows: 0xe6ecff, lights: 0xfff6e4,
  bloom: 0.5, vignette: 0.42, cloud: 0.55, wind: 1, lantern: 0,
};

export interface Emitter {
  x: number;
  y: number;
  z: number;
  color: number;
  power: number;
  range: number;
  flicker?: number;
  w?: number;
  off?: boolean;
}

const POOL = 6;
const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export class Stage {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, 1, 1, 140);
  sun = new THREE.DirectionalLight(0xffffff, 1);
  hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
  lamp = new THREE.PointLight(0xffb870, 0, 9, 1.6);
  mood: Mood = DAY;
  /** what the camera looks at */
  target = new THREE.Vector3();
  /** camera placing: how far, how steep (radians), and turned by */
  dist = 21;
  pitch = 0.72;
  yaw = 0;
  /** aims the lens this many units above (screen) the target */
  lift = 0;
  /** depth of field: units around the focus that stay sharp, then units to full blur */
  sharp = 3.2;
  soft = 11;
  blur = 1;
  /** how much of the blur reaches the bare sky (0 keeps stars as points) */
  skyBlur = 1;
  shakeT = 0;
  shakeAmp = 0;
  emitters: Emitter[] = [];
  private pool: { l: THREE.PointLight; e: Emitter | null }[] = [];
  private rt!: THREE.WebGLRenderTarget;
  private half!: THREE.WebGLRenderTarget;
  private dof!: THREE.WebGLRenderTarget;
  private mips: THREE.WebGLRenderTarget[] = [];
  private ups: THREE.WebGLRenderTarget[] = [];
  private quad: THREE.Mesh;
  private qScene = new THREE.Scene();
  private qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mPre: THREE.ShaderMaterial;
  private mDof: THREE.ShaderMaterial;
  private mDown: THREE.ShaderMaterial;
  private mUp: THREE.ShaderMaterial;
  private mOut: THREE.ShaderMaterial;
  cssW = 1;
  cssH = 1;
  /** render scale, lowered by itself on a slow phone */
  scale = 1;
  shadowSpan = 13;
  private slow = 0;
  /** the last frame was one of those drawn at half speed */
  private easy = false;
  private frames = 0;
  private drawn = 0;
  /** frames left to draw with every shadow, after a change of scene */
  private fresh = 3;
  private lastT = 0;
  autoQuality = true;
  private thrifty = false;
  readonly pace = new Pace().listen();

  constructor(parent: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
    // asking for errors makes the page wait for every shader; only the checks on this machine need to know
    this.renderer.debug.checkShaderErrors = /^(localhost|127\.)/.test(location.hostname);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.info.autoReset = false;
    parent.appendChild(this.renderer.domElement);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.035;
    this.sun.shadow.radius = 2.2;
    this.sun.shadow.autoUpdate = false;
    this.lamp.shadow.autoUpdate = false;
    this.lamp.castShadow = true;
    this.lamp.shadow.mapSize.set(512, 512);
    this.lamp.shadow.bias = -0.004;
    this.lamp.shadow.normalBias = 0.05;
    this.lamp.shadow.radius = 3;
    this.scene.add(this.sun, this.sun.target, this.hemi, this.lamp);
    for (let i = 0; i < POOL; i++) {
      const l = new THREE.PointLight(0xffffff, 0, 8, 1.7);
      this.pool.push({ l, e: null });
      this.scene.add(l);
    }
    const mk = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
      new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    const cam = { uNear: { value: 1 }, uFar: { value: 140 }, uFocusD: { value: 20 }, uSharp: { value: 3 }, uSoft: { value: 10 }, uBlur: { value: 1 }, uSkyBlur: { value: 1 } };
    const coc = `uniform sampler2D tDepth; uniform float uNear,uFar,uFocusD,uSharp,uSoft,uBlur,uSkyBlur;
      float viewZ(vec2 uv){ float d = texture2D(tDepth, uv).x; return (uNear*uFar)/(uFar - d*(uFar-uNear)); }
      float coc(vec2 uv){ float z = viewZ(uv) - uFocusD; float a = max(0.0, abs(z) - uSharp*(z<0.0?0.8:1.0)); return clamp(a/(uSoft*(z<0.0?0.62:1.0)),0.0,1.0)*uBlur*(texture2D(tDepth, uv).x >= 1.0 ? uSkyBlur : 1.0); }`;
    this.mPre = mk(`varying vec2 vUv; uniform sampler2D tMap; ${coc}
      void main(){ vec3 c = min(texture2D(tMap, vUv).rgb, vec3(12.0)); gl_FragColor = vec4(c, coc(vUv)); }`, { tMap: { value: null }, tDepth: { value: null }, ...cam });
    this.mDof = mk(`varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx;
      void main(){ vec4 c0 = texture2D(tMap, vUv); vec3 sum = c0.rgb; float w = 1.0; float cc = c0.a;
        for (int i=1;i<26;i++){ float f = float(i); float r = sqrt(f/25.0); float a = f*2.39996;
          vec4 s = texture2D(tMap, vUv + vec2(cos(a),sin(a))*r*7.0*uPx*max(cc, 0.35));
          float k = smoothstep(r*0.55-0.12, r*0.55+0.12, max(s.a, cc*0.6)) ; float b = 1.0 + dot(s.rgb, vec3(0.25));
          sum += s.rgb*k*b; w += k*b; cc = max(cc, s.a*0.9*step(r, s.a+0.15)); }
        gl_FragColor = vec4(sum/w, cc); }`, { tMap: { value: null }, uPx: { value: new THREE.Vector2() } });
    this.mDown = mk(`varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx; uniform float uCut;
      void main(){ vec3 c = vec3(0.0);
        c += min(texture2D(tMap, vUv+uPx*vec2(-1,-1)).rgb, 8.0); c += min(texture2D(tMap, vUv+uPx*vec2(1,-1)).rgb, 8.0);
        c += min(texture2D(tMap, vUv+uPx*vec2(-1,1)).rgb, 8.0); c += min(texture2D(tMap, vUv+uPx*vec2(1,1)).rgb, 8.0); c *= 0.25;
        if (uCut > 0.0){ float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uCut, uCut*2.2, l); }
        gl_FragColor = vec4(c, 1.0); }`, { tMap: { value: null }, uPx: { value: new THREE.Vector2() }, uCut: { value: 0 } });
    this.mUp = mk(`varying vec2 vUv; uniform sampler2D tMap; uniform sampler2D tAdd; uniform vec2 uPx;
      void main(){ vec3 c = texture2D(tMap, vUv).rgb*4.0;
        c += (texture2D(tMap, vUv+uPx*vec2(-1,0)).rgb + texture2D(tMap, vUv+uPx*vec2(1,0)).rgb + texture2D(tMap, vUv+uPx*vec2(0,1)).rgb + texture2D(tMap, vUv+uPx*vec2(0,-1)).rgb)*2.0;
        c += texture2D(tMap, vUv+uPx*vec2(-1,-1)).rgb + texture2D(tMap, vUv+uPx*vec2(1,-1)).rgb + texture2D(tMap, vUv+uPx*vec2(-1,1)).rgb + texture2D(tMap, vUv+uPx*vec2(1,1)).rgb;
        gl_FragColor = vec4(c/16.0 + texture2D(tAdd, vUv).rgb, 1.0); }`, { tMap: { value: null }, tAdd: { value: null }, uPx: { value: new THREE.Vector2() } });
    this.mOut = mk(`varying vec2 vUv; uniform sampler2D tMap, tDof, tBloom; uniform float uExposure,uSat,uBloom,uVig,uTime,uAspect; uniform vec3 uShadows,uLights,uFlash; uniform float uFlashA; ${coc}
      vec3 tone(vec3 x){ x *= 0.92; return clamp((x*(2.35*x+0.10))/(x*(2.25*x+0.62)+0.12), 0.0, 1.0); }
      void main(){
        vec3 c = texture2D(tMap, vUv).rgb;
        #ifndef LITE
        vec4 d = texture2D(tDof, vUv);
        float k = smoothstep(0.03, 0.30, max(coc(vUv), d.a*0.85));
        c = mix(c, d.rgb, k);
        #endif
        c += texture2D(tBloom, vUv).rgb * uBloom;
        vec2 q = (vUv - vec2(0.5, 0.47)); q.x *= mix(1.0, uAspect, 0.35);
        float v = 1.0 - uVig * smoothstep(0.22, 0.78, length(q));
        c *= uExposure * v;
        c = tone(c);
        float l = dot(c, vec3(0.299,0.587,0.114));
        c = mix(vec3(l), c, uSat);
        c *= mix(uShadows, uLights, smoothstep(0.0, 0.75, l));
        c = mix(c, uFlash, uFlashA);
        c = mix(c*12.92, 1.055*pow(max(c, 0.0), vec3(1.0/2.4)) - 0.055, step(0.0031308, c));
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233)))*43758.5453) - 0.5)/255.0;
        gl_FragColor = vec4(c, 1.0); }`, {
      tMap: { value: null }, tDof: { value: null }, tBloom: { value: null }, tDepth: { value: null }, ...cam, uExposure: { value: 1 }, uSat: { value: 1 }, uBloom: { value: 1 }, uVig: { value: 0.4 }, uTime: U.uTime, uAspect: { value: 1 },
      uShadows: { value: new THREE.Color() }, uLights: { value: new THREE.Color() }, uFlash: { value: new THREE.Color() }, uFlashA: { value: 0 },
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mOut);
    this.quad.frustumCulled = false;
    this.qScene.add(this.quad);
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  /**
   * Battery saver: about 30 frames a second, fewer pixels, no depth of field and no cast shadows (figures keep the soft
   * one under their feet). Glow, light and colour stay.
   */
  get saver() {
    return this.thrifty;
  }
  set saver(on: boolean) {
    if (on === this.thrifty) return;
    this.thrifty = on;
    this.scale = 1;
    if (on) this.mOut.defines = { LITE: '' };
    else this.mOut.defines = {};
    this.mOut.needsUpdate = true;
    this.shadows();
    this.resize();
    this.settle();
  }
  private shadows() {
    this.sun.castShadow = !this.thrifty && this.mood.sunPower > 0.3;
    this.lamp.castShadow = !this.thrifty;
  }
  /** Is it time for another frame? Fewer when nothing moves, and always fewer with the battery saver on. */
  due(t: number, moving: boolean) {
    return this.pace.due(t, moving || this.shakeT > 0, this.thrifty ? EASY : undefined);
  }

  resize() {
    this.cssW = window.innerWidth || 1;
    this.cssH = window.innerHeight || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, this.thrifty ? 1.5 : 2.2);
    let w = this.cssW * dpr * this.scale;
    let h = this.cssH * dpr * this.scale;
    const cap = Math.sqrt((this.thrifty ? 1_100_000 : 2_300_000) / (w * h));
    if (cap < 1) {
      w *= cap;
      h *= cap;
    }
    w = Math.max(2, Math.round(w));
    h = Math.max(2, Math.round(h));
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    Object.assign(this.renderer.domElement.style, { width: '100%', height: '100%', display: 'block' });
    for (const t of [this.rt, this.half, this.dof, ...this.mips, ...this.ups]) t?.dispose();
    const type = THREE.HalfFloatType;
    this.rt = new THREE.WebGLRenderTarget(w, h, { type, samples: this.thrifty ? 2 : 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    const hw = Math.ceil(w / 2);
    const hh = Math.ceil(h / 2);
    this.half = new THREE.WebGLRenderTarget(hw, hh, { type, depthBuffer: false });
    this.dof = new THREE.WebGLRenderTarget(hw, hh, { type, depthBuffer: false });
    this.mips = [];
    this.ups = [];
    let mw = hw;
    let mh = hh;
    for (let i = 0; i < 5; i++) {
      mw = Math.max(2, Math.ceil(mw / 2));
      mh = Math.max(2, Math.ceil(mh / 2));
      this.mips.push(new THREE.WebGLRenderTarget(mw, mh, { type, depthBuffer: false }));
      this.ups.push(new THREE.WebGLRenderTarget(mw, mh, { type, depthBuffer: false }));
    }
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  setMood(m: Mood) {
    this.mood = m;
    this.sun.color.setHex(m.sun);
    this.sun.intensity = m.sunPower;
    this.shadows();
    this.hemi.color.setHex(m.sky);
    this.hemi.groundColor.setHex(m.ground);
    this.hemi.intensity = m.ambient;
    this.scene.background = new THREE.Color(m.back);
    this.scene.fog = new THREE.Fog(m.fog, 10, 60);
    U.uCloud.value = m.cloud;
    U.uWind.value = m.wind;
    U.uNightX.value = m.nightX ?? 1e6;
    this.lamp.intensity = m.lantern;
    this.lamp.visible = m.lantern > 0;
    const u = this.mOut.uniforms;
    u.uExposure.value = m.exposure;
    u.uSat.value = m.saturation;
    u.uBloom.value = m.bloom;
    u.uVig.value = m.vignette;
    u.uShadows.value.setHex(m.shadows, THREE.LinearSRGBColorSpace);
    u.uLights.value.setHex(m.lights, THREE.LinearSRGBColorSpace);
  }

  /** A wash of colour over the whole picture, 0..1. */
  setWash(color: number, a: number) {
    this.mOut.uniforms.uFlash.value.setHex(color, THREE.LinearSRGBColorSpace);
    this.mOut.uniforms.uFlashA.value = a;
  }

  /** Settings > Screen shake Off */
  calm = false;
  shake(amp = 0.12, ms = 300) {
    if (this.calm) return;
    this.shakeAmp = amp;
    this.shakeT = ms;
  }

  /** CSS pixel position of a point in the scene. */
  project(x: number, y: number, z: number) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: (v.x * 0.5 + 0.5) * this.cssW, y: (0.5 - v.y * 0.5) * this.cssH };
  }

  /** Where a tap meets the plane at height y. */
  pick(cx: number, cy: number, y = 0) {
    const v = new THREE.Vector3((cx / this.cssW) * 2 - 1, 1 - (cy / this.cssH) * 2, 0.5).unproject(this.camera);
    const d = v.sub(this.camera.position);
    const t = (y - this.camera.position.y) / d.y;
    return { x: this.camera.position.x + d.x * t, z: this.camera.position.z + d.z * t };
  }

  private place(dt: number) {
    const c = this.camera;
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);
    // portrait phones are narrow: keep about the same width of the world in view
    const t = this.target;
    const up = this.lift;
    c.position.set(t.x + Math.sin(this.yaw) * cp * this.dist, t.y + sp * this.dist + up * cp, t.z + Math.cos(this.yaw) * cp * this.dist - up * sp * Math.cos(this.yaw));
    c.lookAt(t.x, t.y + up * cp, t.z - up * sp);
    if (this.shakeT > 0) {
      this.shakeT -= dt * 1000;
      const a = this.shakeAmp * clamp(this.shakeT / 200);
      c.position.x += (Math.random() - 0.5) * a * 2;
      c.position.y += (Math.random() - 0.5) * a * 2;
    }
    c.updateMatrixWorld();
  }

  private lights(dt: number) {
    const t = this.target;
    const near = this.emitters
      .filter((e) => !e.off)
      .map((e) => ({ e, d: Math.hypot(e.x - t.x, (e.z - t.z) * 0.8) - e.range * 0.3 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, POOL)
      .map((o) => o.e);
    for (const p of this.pool) {
      if (p.e && !near.includes(p.e)) {
        p.e.w = Math.max(0, (p.e.w ?? 0) - dt * 3);
        if (p.e.w <= 0) p.e = null;
      }
    }
    for (const e of near) {
      let p = this.pool.find((s) => s.e === e);
      if (!p) {
        p = this.pool.find((s) => !s.e);
        if (!p) continue;
        p.e = e;
        e.w = 0;
      }
      e.w = Math.min(1, (e.w ?? 0) + dt * 3);
    }
    const time = U.uTime.value;
    for (const { l, e } of this.pool) {
      if (!e) {
        l.intensity = 0;
        continue;
      }
      const f = e.flicker ?? 0;
      const k = 1 - f * 0.5 + f * (0.3 * Math.sin(time * 9 + e.x * 7) + 0.2 * Math.sin(time * 23 + e.z * 5)) * 0.8;
      l.position.set(e.x, e.y, e.z);
      l.color.setHex(e.color);
      l.intensity = e.power * k * (e.w ?? 1);
      l.distance = e.range;
    }
  }

  render(dt: number) {
    U.uTime.value += dt;
    this.place(dt);
    const m = this.mood;
    const t = this.target;
    // the sun's shadow box follows the party in whole texels, so shadow edges don't crawl
    const s = this.shadowSpan;
    const sc = this.sun.shadow.camera;
    if (sc.right !== s) {
      Object.assign(sc, { left: -s, right: s, top: s * 1.35, bottom: -s * 0.95, near: 1, far: 70 });
      sc.updateProjectionMatrix();
    }
    const step = (s * 2) / 256;
    const cx = Math.round(t.x / step) * step;
    const cz = Math.round((t.z - 1) / step) * step;
    const [sx, sy, sz] = m.sunFrom;
    this.sun.target.position.set(cx, 0, cz);
    this.sun.position.set(cx + sx * 32, sy * 32, cz + sz * 32);
    this.sun.target.updateMatrixWorld();
    this.lights(dt);
    const fog = this.scene.fog as THREE.Fog;
    const focus = this.dist;
    if (fog) fog.near = focus + m.fogNear;
    if (fog) fog.far = focus + m.fogFar;
    // shadows are the dearest part: the sun's and the lamp's are redrawn on alternate frames, the lamp's only where it is lit
    const all = !this.autoQuality;
    const n = this.drawn++;
    const every = this.scale < 0.8 ? 4 : 2;
    this.sun.shadow.needsUpdate = all || n % every === 0 || this.fresh > 0;
    this.lamp.shadow.needsUpdate = m.lantern > 0 && (all || n % every === 1 || this.fresh > 0);
    this.fresh = Math.max(0, this.fresh - 1);
    const r = this.renderer;
    r.info.reset();
    r.setRenderTarget(this.rt);
    r.render(this.scene, this.camera);
    for (const mm of [this.mPre, this.mOut]) {
      const u = mm.uniforms;
      u.tMap.value = this.rt.texture;
      u.tDepth.value = this.rt.depthTexture;
      u.uNear.value = this.camera.near;
      u.uFar.value = this.camera.far;
      u.uFocusD.value = focus;
      u.uSharp.value = this.sharp;
      u.uSoft.value = this.soft;
      u.uBlur.value = this.blur;
      u.uSkyBlur.value = this.skyBlur;
    }
    let src: THREE.WebGLRenderTarget = this.rt;
    if (!this.thrifty) {
      this.pass(this.mPre, this.half);
      this.mDof.uniforms.tMap.value = this.half.texture;
      this.mDof.uniforms.uPx.value.set(1 / this.half.width, 1 / this.half.height).multiplyScalar(this.half.height / 700);
      this.pass(this.mDof, this.dof);
      src = this.dof;
    }
    this.mips.forEach((mip, i) => {
      const u = this.mDown.uniforms;
      u.tMap.value = src.texture;
      u.uPx.value.set(1 / src.width, 1 / src.height);
      u.uCut.value = i === 0 ? 0.95 : 0;
      this.pass(this.mDown, mip);
      src = mip;
    });
    for (let i = this.mips.length - 2; i >= 0; i--) {
      const u = this.mUp.uniforms;
      u.tMap.value = src.texture;
      u.tAdd.value = this.mips[i].texture;
      u.uPx.value.set(1 / src.width, 1 / src.height);
      this.pass(this.mUp, this.ups[i]);
      src = this.ups[i];
    }
    const o = this.mOut.uniforms;
    o.tDof.value = this.dof.texture;
    o.tBloom.value = src.texture;
    o.uAspect.value = this.cssW / this.cssH;
    this.pass(this.mOut, null);
    this.quality(dt);
  }

  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.quad.material = m;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.qScene, this.qCam);
  }

  /** Slow phone: draw fewer pixels rather than fewer frames. */
  private quality(dt: number) {
    // frames that are meant to be far apart don't tell a slow phone
    const was = this.easy;
    this.easy = !this.thrifty && this.pace.rate === EASY;
    if (!this.autoQuality || this.easy || was) return;
    this.frames++;
    if (this.frames < 90) return;
    this.slow = lerp(this.slow, dt * 1000, 0.04);
    if (this.slow > (this.thrifty ? 44 : 24) && this.scale > 0.55 && U.uTime.value - this.lastT > 3) {
      this.scale = Math.max(0.55, this.scale * 0.85);
      this.lastT = U.uTime.value;
      this.slow = this.thrifty ? 33 : 16;
      this.resize();
    }
  }
  /** skip timing after a pause or a load */
  settle() {
    this.frames = 0;
    this.slow = this.thrifty ? 33 : 16;
    this.fresh = 3;
  }
}
