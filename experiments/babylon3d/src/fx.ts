/**
 * Particles and spell effects, for battles and for the world. One small sprite batcher draws everything (soft glows, sparks, smoke,
 * shock rings, lightning, ground marks) from a drawn atlas, and runs on game time (clock.ts) so tests can step it.
 */
import { B, camera, engine, hex, lamps, scene, shake, V, type Lamp } from './engine';
import { clamp, ease, lerp, onTick, tween, wait } from './clock';

// ------------------------------------------------------------------ the atlas

const CELL = 128;
const TEX = ['glow', 'star', 'smoke', 'ring', 'slash', 'beam', 'shard', 'leaf', 'flame', 'rune', 'snow', 'bubble', 'zed', 'disc', 'crack', 'claw'] as const;
export type Tex = (typeof TEX)[number];

/** Draws the atlas: white shapes, only their alpha is used. */
function drawAtlas(): B.RawTexture {
  const c = document.createElement('canvas');
  c.width = c.height = CELL * 4;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  const soft = (r: number, stops: [number, number][], x = 0, y = 0) => {
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    for (const [t, a] of stops) q.addColorStop(t, `rgba(255,255,255,${a})`);
    g.fillStyle = q;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const paint: Record<Tex, () => void> = {
    glow: () => soft(62, [[0, 1], [0.12, 0.75], [0.4, 0.25], [1, 0]]),
    star: () => {
      for (const [w, h] of [[60, 5], [5, 60]] as const) {
        g.save();
        g.scale(w / 62, h / 62);
        soft(62, [[0, 1], [0.3, 0.7], [1, 0]]);
        g.restore();
      }
      soft(22, [[0, 1], [1, 0]]);
    },
    smoke: () => {
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4;
        const r = 5 + (i % 7) * 4.6;
        soft(20 + (i % 5) * 3, [[0, 0.24], [0.6, 0.12], [1, 0]], Math.cos(a) * r, Math.sin(a) * r);
      }
    },
    ring: () => {
      const q = g.createRadialGradient(0, 0, 30, 0, 0, 62);
      q.addColorStop(0, 'rgba(255,255,255,0)');
      q.addColorStop(0.72, 'rgba(255,255,255,.35)');
      q.addColorStop(0.86, 'rgba(255,255,255,1)');
      q.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = q;
      g.fillRect(-62, -62, 124, 124);
    },
    slash: () => {
      // a crescent: brightest along its outer edge, tapering to nothing at the ends
      g.lineWidth = 2.6;
      for (let i = 0; i <= 14; i++) {
        const k = i / 14;
        for (let j = 0; j < 40; j++) {
          const u = j / 39;
          const w = Math.sin(Math.PI * u);
          if (1 - k > w) continue;
          g.strokeStyle = `rgba(255,255,255,${(0.02 + 0.5 * k ** 4) * w ** 0.7})`;
          g.beginPath();
          const a0 = Math.PI * (1.08 + 0.84 * u);
          g.arc(0, 28 + (1 - k) * 5, 60 - (1 - k) * 21, a0 - 0.045, a0 + 0.045);
          g.stroke();
        }
      }
    },
    beam: () => {
      const q = g.createLinearGradient(-60, 0, 60, 0);
      for (const [t, a] of [[0, 0], [0.3, 0.12], [0.44, 0.55], [0.5, 1], [0.56, 0.55], [0.7, 0.12], [1, 0]]) q.addColorStop(t, `rgba(255,255,255,${a})`);
      g.fillStyle = q;
      g.fillRect(-60, -64, 120, 128);
    },
    shard: () => {
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.beginPath();
      g.moveTo(0, -60); g.lineTo(17, -8); g.lineTo(0, 60); g.lineTo(-17, -8);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,1)';
      g.beginPath();
      g.moveTo(0, -60); g.lineTo(5, -8); g.lineTo(0, 60); g.lineTo(-17, -8);
      g.fill();
    },
    leaf: () => {
      g.fillStyle = '#fff';
      g.beginPath();
      g.moveTo(0, -46); g.quadraticCurveTo(34, -4, 0, 46); g.quadraticCurveTo(-34, -4, 0, -46);
      g.fill();
    },
    flame: () => {
      // a licking tongue: soft blobs, wide at the foot, wandering to a tip
      for (let i = 0; i < 15; i++) {
        const k = i / 14;
        soft(lerp(30, 6, k), [[0, 0.42], [0.5, 0.2], [1, 0]], Math.sin(k * 5.2) * 9 * k, 26 - k * 78);
      }
      soft(20, [[0, 0.7], [1, 0]], 0, 24);
    },
    rune: () => {
      g.strokeStyle = '#fff';
      g.lineWidth = 2.4;
      for (const r of [58, 50, 24]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
      for (let k = 0; k < 2; k++) {
        g.beginPath();
        for (let i = 0; i < 4; i++) { const a = (i * Math.PI * 2) / 3 + k * Math.PI - Math.PI / 2; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 50, Math.sin(a) * 50); }
        g.stroke();
      }
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 52, Math.sin(a) * 52); g.lineTo(Math.cos(a + (i % 3) * 0.05) * 57, Math.sin(a + (i % 3) * 0.05) * 57); g.stroke(); }
    },
    snow: () => {
      g.strokeStyle = '#fff';
      g.lineWidth = 6;
      g.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        g.save(); g.rotate((i * Math.PI) / 3);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -50); g.moveTo(-13, -42); g.lineTo(0, -28); g.lineTo(13, -42); g.stroke();
        g.restore();
      }
    },
    bubble: () => {
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.16)'; g.fill();
      soft(16, [[0, 1], [1, 0]], -18, -20);
    },
    zed: () => { g.fillStyle = '#fff'; g.font = '900 104px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Z', 0, 6); },
    disc: () => soft(60, [[0, 1], [0.7, 0.92], [1, 0]]),
    crack: () => {
      soft(60, [[0, 0.75], [0.4, 0.4], [1, 0]]);
      g.strokeStyle = '#fff';
      for (let i = 0; i < 11; i++) {
        let a = i * 0.571 + (i % 3) * 0.1; let x = 0; let y = 0;
        g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0);
        for (let k = 0; k < 4; k++) { a += ((i * 7 + k * 5) % 9) * 0.1 - 0.4; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); }
        g.stroke();
      }
    },
    claw: () => {
      for (const x of [-30, 0, 30]) {
        g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x + 12, -56); g.quadraticCurveTo(x + 14, 0, x - 12, 56); g.quadraticCurveTo(x - 4, 0, x + 12, -56); g.fill();
      }
    },
  };
  TEX.forEach((t, i) => {
    g.save();
    g.beginPath();
    g.rect((i % 4) * CELL + 1, Math.floor(i / 4) * CELL + 1, CELL - 2, CELL - 2);
    g.clip();
    g.translate(((i % 4) + 0.5) * CELL, (Math.floor(i / 4) + 0.5) * CELL);
    paint[t]();
    g.restore();
  });
  const d = g.getImageData(0, 0, c.width, c.height).data;
  const a = new Uint8Array(c.width * c.height * 4);
  for (let i = 0; i < a.length; i += 4) a[i] = a[i + 1] = a[i + 2] = a[i + 3] = d[i + 3];
  return B.RawTexture.CreateRGBATexture(a, c.width, c.height, scene, true, false, B.Texture.TRILINEAR_SAMPLINGMODE);
}

B.Effect.ShadersStore.puffVertexShader = `precision highp float;attribute vec3 position;attribute vec2 uv;attribute vec4 color;uniform mat4 viewProjection;varying vec2 u;varying vec4 c;void main(){u=uv;c=color;gl_Position=viewProjection*vec4(position,1.);}`;
B.Effect.ShadersStore.puffFragmentShader = `precision highp float;varying vec2 u;varying vec4 c;uniform sampler2D tex;void main(){float a=texture2D(tex,u).a*c.a;if(a<.004)discard;gl_FragColor=vec4(c.rgb*c.rgb,a);}`;

// ------------------------------------------------------------------ the batcher

/** One particle. Sizes are in tiles; colours 0xrrggbb; `power` over 1 makes it bloom. */
export interface Puff {
  pos: B.Vector3;
  vel?: B.Vector3;
  gravity?: number;
  drag?: number;
  life: number;
  delay?: number;
  size: number;
  /** size at the end (default the same) */
  size1?: number;
  color: number;
  color1?: number;
  alpha?: number;
  power?: number;
  tex?: Tex;
  /** adds light (default) or covers what is behind it (smoke, leaves) */
  add?: boolean;
  spin?: number;
  rot?: number;
  /** face: toward the camera; flat: lying on the ground; stretch: along its motion; beam: from pos to `to`; up: an upright pillar */
  mode?: 'face' | 'flat' | 'stretch' | 'beam' | 'up';
  to?: B.Vector3;
  /** height over width (pillars, streaks) */
  tall?: number;
  /** share of its life spent fading in */
  fadeIn?: number;
  /** pulled toward this point */
  pull?: { to: B.Vector3; force: number };
  /** moves with this node */
  follow?: B.TransformNode;
  floor?: number;
}
interface Live extends Puff {
  t: number;
  p: B.Vector3;
  v: B.Vector3;
  r: number;
  c0: B.Color3;
  c1: B.Color3;
}

const MAX = 1400;
class Batch {
  live: Live[] = [];
  mesh = new B.Mesh('fx', scene);
  private pos = new Float32Array(MAX * 12);
  private uv = new Float32Array(MAX * 8);
  private col = new Float32Array(MAX * 16);
  private shown = 0;

  constructor(tex: B.BaseTexture, add: boolean) {
    const idx = new Uint32Array(MAX * 6);
    for (let i = 0; i < MAX; i++) idx.set([0, 1, 2, 0, 2, 3].map((k) => k + i * 4), i * 6);
    const vd = new B.VertexData();
    vd.positions = this.pos;
    vd.indices = idx;
    vd.uvs = this.uv;
    vd.colors = this.col;
    vd.applyToMesh(this.mesh, true);
    const m = new B.ShaderMaterial('fx', scene, 'puff', { attributes: ['position', 'uv', 'color'], uniforms: ['viewProjection'], samplers: ['tex'], needAlphaBlending: true });
    m.setTexture('tex', tex);
    m.backFaceCulling = false;
    m.disableDepthWrite = true;
    m.alphaMode = add ? B.Engine.ALPHA_ADD : B.Engine.ALPHA_COMBINE;
    this.mesh.material = m;
    this.mesh.alwaysSelectAsActiveMesh = true;
    this.mesh.isPickable = false;
    this.mesh.alphaIndex = add ? 9001 : 9000;
    this.mesh.setEnabled(false);
  }

  step(dt: number) {
    const s = dt / 1000;
    let k = 0;
    for (const q of this.live) {
      if ((q.delay ?? 0) > 0) {
        q.delay! -= dt;
        this.live[k++] = q;
        continue;
      }
      q.t += dt;
      if (q.t >= q.life) continue;
      if (q.pull) {
        const d = q.pull.to.subtract(q.p);
        q.v.addInPlace(d.scaleInPlace(q.pull.force * s));
      }
      q.v.y -= (q.gravity ?? 0) * s;
      if (q.drag) q.v.scaleInPlace(Math.exp(-q.drag * s));
      q.p.x += q.v.x * s;
      q.p.y += q.v.y * s;
      q.p.z += q.v.z * s;
      if (q.floor !== undefined && q.p.y < q.floor) {
        q.p.y = q.floor;
        q.v.y *= -0.35;
        q.v.x *= 0.6;
        q.v.z *= 0.6;
      }
      q.r += (q.spin ?? 0) * s;
      this.live[k++] = q;
    }
    this.live.length = k;
  }

  draw(right: B.Vector3, up: B.Vector3, fwd: B.Vector3) {
    const n = Math.min(MAX, this.live.length);
    this.mesh.setEnabled(n > 0);
    if (!n) return;
    const { pos, uv, col } = this;
    let w = 0;
    const ax = V();
    const ay = V();
    const at = V();
    for (let i = 0; i < this.live.length && w < MAX; i++) {
      const q = this.live[i];
      if ((q.delay ?? 0) > 0) continue;
      const t = q.t / q.life;
      const size = lerp(q.size, q.size1 ?? q.size, ease.out(t)) * 0.5;
      const fi = q.fadeIn ?? 0.08;
      const a = (q.alpha ?? 1) * (t < fi ? t / fi : 1 - (t - fi) / (1 - fi)) ** 1;
      at.copyFrom(q.p);
      if (q.follow) at.addInPlace(q.follow.getAbsolutePosition());
      const tall = q.tall ?? 1;
      // big soft sprites come a little nearer the eye (and shrink to match), so the ground doesn't cut them in half
      let near = 1;
      if ((!q.mode || q.mode === 'face') && size > 0.25) {
        const eye = camera.position;
        const dist = B.Vector3.Distance(eye, at);
        near = 1 - Math.min(size * 1.1, dist * 0.6) / Math.max(0.01, dist);
        B.Vector3.LerpToRef(eye, at, near, at);
      }
      const cr = Math.cos(q.r);
      const sr = Math.sin(q.r);
      if (q.mode === 'flat') {
        ax.set(cr * size, 0, sr * size);
        ay.set(-sr * size, 0, cr * size);
      } else if (q.mode === 'beam') {
        const d = q.to!.subtract(q.p);
        at.addInPlace(d.scale(0.5));
        ay.copyFrom(d).scaleInPlace(0.52);
        B.Vector3.CrossToRef(d, fwd, ax);
        ax.normalize().scaleInPlace(size);
      } else if (q.mode === 'up') {
        ay.set(0, size * tall, 0);
        at.y += size * tall;
        ax.set(fwd.z, 0, -fwd.x).normalize().scaleInPlace(size);
      } else if (q.mode === 'stretch' && q.v.lengthSquared() > 0.01) {
        ay.copyFrom(q.v).normalize();
        B.Vector3.CrossToRef(ay, fwd, ax);
        ax.normalize().scaleInPlace(size);
        ay.scaleInPlace(size * (q.tall ?? 1 + q.v.length() * 0.35));
      } else {
        const z = size * near;
        ax.set((right.x * cr + up.x * sr) * z, (right.y * cr + up.y * sr) * z, (right.z * cr + up.z * sr) * z);
        ay.set((up.x * cr - right.x * sr) * z * tall, (up.y * cr - right.y * sr) * z * tall, (up.z * cr - right.z * sr) * z * tall);
      }
      const o = w * 12;
      const S = [-1, -1, 1, -1, 1, 1, -1, 1];
      const ti = TEX.indexOf(q.tex ?? 'glow');
      const u0 = (ti % 4) / 4;
      const v0 = Math.floor(ti / 4) / 4;
      const p = q.power ?? 1;
      const r = lerp(q.c0.r, q.c1.r, t) * p;
      const g = lerp(q.c0.g, q.c1.g, t) * p;
      const b = lerp(q.c0.b, q.c1.b, t) * p;
      for (let c = 0; c < 4; c++) {
        const sx = S[c * 2];
        const sy = S[c * 2 + 1];
        pos[o + c * 3] = at.x + ax.x * sx + ay.x * sy;
        pos[o + c * 3 + 1] = at.y + ax.y * sx + ay.y * sy;
        pos[o + c * 3 + 2] = at.z + ax.z * sx + ay.z * sy;
        uv[w * 8 + c * 2] = u0 + (sx > 0 ? 0.249 : 0.001);
        uv[w * 8 + c * 2 + 1] = v0 + (sy > 0 ? 0.001 : 0.249);
        col.set([r, g, b, clamp(a, 0, 1)], w * 16 + c * 4);
      }
      w++;
    }
    // blank the quads left from the last frame
    if (w < this.shown) pos.fill(0, w * 12, this.shown * 12);
    this.shown = w;
    this.mesh.updateVerticesData('position', pos, false, false);
    this.mesh.updateVerticesData('uv', uv);
    this.mesh.updateVerticesData('color', col);
    this.mesh.subMeshes[0].indexCount = Math.max(1, w) * 6;
  }
}

let adds: Batch | null = null;
let covers: Batch | null = null;
function ready() {
  if (adds && covers) return;
  const tex = drawAtlas();
  adds = new Batch(tex, true);
  covers = new Batch(tex, false);
  onTick((dt) => {
    adds!.step(dt);
    covers!.step(dt);
  });
  scene.onBeforeActiveMeshesEvaluationObservable.add(() => {
    const m = camera.computeWorldMatrix();
    const r = B.Vector3.TransformNormal(B.Axis.X, m);
    const u = B.Vector3.TransformNormal(B.Axis.Y, m);
    const f = B.Vector3.TransformNormal(B.Axis.Z, m);
    adds!.draw(r, u, f);
    covers!.draw(r, u, f);
  });
}

export function puff(o: Puff) {
  ready();
  const c0 = hex(o.color);
  (o.add === false ? covers! : adds!).live.push({ ...o, t: 0, p: o.pos.clone(), v: o.vel?.clone() ?? V(), r: o.rot ?? 0, c0, c1: o.color1 === undefined ? c0 : hex(o.color1) });
}

/** Removes every particle (when a place is torn down). */
export function clearFx() {
  if (adds) adds.live.length = 0;
  if (covers) covers.live.length = 0;
}
export const liveFx = () => (adds?.live.length ?? 0) + (covers?.live.length ?? 0);

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const around = (r: number) => {
  const a = Math.random() * Math.PI * 2;
  const d = Math.sqrt(Math.random()) * r;
  return V(Math.cos(a) * d, 0, Math.sin(a) * d);
};

// ------------------------------------------------------------------ building blocks

/** A spray of particles from a point. */
export function burst(at: B.Vector3, color: number, o: { n?: number; speed?: number; up?: number; spread?: number; life?: number; size?: number; size1?: number; gravity?: number; tex?: Tex; add?: boolean; power?: number; drag?: number; mode?: Puff['mode']; color1?: number; spin?: number; delay?: number; floor?: number } = {}) {
  for (let i = 0; i < (o.n ?? 16); i++) {
    const a = Math.random() * Math.PI * 2;
    const s = (o.speed ?? 2) * rnd(0.4, 1);
    puff({
      pos: at.add(around(o.spread ?? 0.1)).add(V(0, rnd(-0.5, 0.5) * (o.spread ?? 0.1), 0)),
      vel: V(Math.cos(a) * s, (o.up ?? 1.5) * rnd(0.4, 1.2), Math.sin(a) * s),
      gravity: o.gravity ?? 4, drag: o.drag, life: (o.life ?? 600) * rnd(0.6, 1.2), size: (o.size ?? 0.16) * rnd(0.6, 1.3), size1: o.size1 ?? 0.02, color, color1: o.color1,
      tex: o.tex ?? 'glow', add: o.add, power: o.power ?? 1.6, mode: o.mode, spin: o.spin ? rnd(-o.spin, o.spin) : 0, rot: rnd(0, 6), delay: rnd(0, o.delay ?? 0), floor: o.floor,
    });
  }
}

/** A flash of light at a point (sprite only; see `lightUp` for a real light). */
export const glowAt = (at: B.Vector3, color: number, size = 2, ms = 350, power = 1.5) => puff({ pos: at, life: ms, size: size * 0.5, size1: size * 1.3, color, power });

/** A shock ring, flat on the ground or facing the camera. */
export const ring = (at: B.Vector3, color: number, size = 3, ms = 450, o: { flat?: boolean; from?: number; power?: number; delay?: number } = {}) =>
  puff({ pos: at, life: ms, delay: o.delay, size: o.from ?? 0.2, size1: size, color, tex: 'ring', mode: o.flat === false ? 'face' : 'flat', power: o.power ?? 1.6 });

/** A shaft of light rising from the ground. */
export function pillar(at: B.Vector3, color: number, width = 1.2, height = 6, ms = 700, power = 1.4) {
  puff({ pos: at, life: ms, size: width * 0.5, size1: width * 1.2, color, tex: 'beam', mode: 'up', tall: height / width, power, fadeIn: 0.25 });
  puff({ pos: at, life: ms, size: width * 0.2, size1: width * 0.4, color: 0xffffff, tex: 'beam', mode: 'up', tall: (height / width) * 2.6, power, fadeIn: 0.25 });
}

/** A mark on the ground that fades (scorch, frost, rune). */
export const decal = (at: B.Vector3, color: number, size = 1.6, ms = 1800, tex: Tex = 'crack', add = false, spin = 0) =>
  puff({ pos: V(at.x, at.y + 0.03, at.z), life: ms, size, size1: size * 1.05, color, tex, mode: 'flat', add, alpha: 0.8, spin, fadeIn: 0.05, power: 1, rot: rnd(0, 6) });

/** A real light that swells and dies. */
export function lightUp(at: B.Vector3, color: number, power = 2, ms = 500, range = 8): Lamp {
  const l: Lamp = { pos: at.clone(), color: hex(color), power: 0, range };
  lamps.add(l);
  void tween(ms, (k) => (l.power = power * (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8)), ease.linear).then(() => lamps.delete(l));
  return l;
}

/** A forked bolt of lightning between two points. */
export function lightning(from: B.Vector3, to: B.Vector3, color = 0xd8e8ff, width = 0.34, ms = 240, depth = 2, delay = 0) {
  const n = Math.max(3, Math.round(B.Vector3.Distance(from, to) * 1.8));
  let a = from.clone();
  for (let i = 1; i <= n; i++) {
    const b = B.Vector3.Lerp(from, to, i / n);
    if (i < n) b.addInPlaceFromFloats(rnd(-0.38, 0.38), rnd(-0.15, 0.15), rnd(-0.38, 0.38));
    puff({ pos: a, to: b, life: ms * rnd(0.8, 1.2), delay, size: width, size1: width * 0.3, color, tex: 'beam', mode: 'beam', power: 2.4, fadeIn: 0.01 });
    if (depth > 0 && Math.random() < 0.35) lightning(a, a.add(V(rnd(-1.2, 1.2), rnd(-1.6, -0.3), rnd(-1.2, 1.2))), color, width * 0.55, ms, depth - 1, delay);
    a = b;
  }
}

/** Particles that hang in the air of a place. Returns a function that stops them. */
export type Air = 'fireflies' | 'dust' | 'embers' | 'snow' | 'spores' | 'leaves' | 'ash' | 'bubbles' | 'sparkle' | 'petals' | 'mist' | 'motes';
export function ambient(kind: Air, area: { center: B.Vector3 | (() => B.Vector3); size: [number, number, number]; rate?: number; color?: number }): () => void {
  const def: Record<Air, () => Omit<Puff, 'pos'> & { every: number; low?: number }> = {
    fireflies: () => ({ every: 260, vel: V(rnd(-0.25, 0.25), rnd(-0.05, 0.25), rnd(-0.25, 0.25)), life: rnd(2500, 4500), size: 0.12, size1: 0.1, color: 0xe8ff90, power: 1.8, fadeIn: 0.4 }),
    motes: () => ({ every: 260, vel: V(rnd(-0.1, 0.1), rnd(0.08, 0.3), rnd(-0.1, 0.1)), life: rnd(3000, 5000), size: 0.09, size1: 0.07, color: 0x80ffd0, power: 1.6, fadeIn: 0.4 }),
    dust: () => ({ every: 240, vel: V(rnd(-0.15, 0.15), rnd(-0.08, 0.1), rnd(-0.15, 0.15)), life: rnd(3000, 6000), size: 0.05, color: 0xfff0d0, alpha: 0.5, fadeIn: 0.4 }),
    embers: () => ({ every: 110, vel: V(rnd(-0.4, 0.4), rnd(0.5, 1.4), rnd(-0.4, 0.4)), life: rnd(1800, 3200), size: 0.09, size1: 0.02, color: 0xffb050, color1: 0xff3010, power: 2, low: 0 }),
    snow: () => ({ every: 45, vel: V(rnd(-0.5, 0.1), -rnd(0.6, 1.1), rnd(-0.3, 0.1)), life: rnd(4000, 6000), size: rnd(0.05, 0.11), color: 0xffffff, tex: 'disc', add: false, alpha: 0.9, low: 1 }),
    spores: () => ({ every: 200, vel: V(rnd(-0.15, 0.15), rnd(0.05, 0.3), rnd(-0.15, 0.15)), life: rnd(3000, 5000), size: 0.1, size1: 0.14, color: 0x90ffb0, power: 1.3, fadeIn: 0.4 }),
    leaves: () => ({ every: 420, vel: V(rnd(0.3, 0.9), -rnd(0.3, 0.6), rnd(-0.3, 0.3)), life: rnd(4000, 6000), size: 0.13, color: 0xe0a030, tex: 'leaf', add: false, spin: rnd(-3, 3), low: 1 }),
    petals: () => ({ every: 380, vel: V(rnd(0.3, 0.8), -rnd(0.15, 0.4), rnd(-0.3, 0.3)), life: rnd(4000, 6000), size: 0.09, color: 0xffe8f0, tex: 'leaf', add: false, spin: rnd(-3, 3), low: 1 }),
    ash: () => ({ every: 90, vel: V(rnd(-0.5, 0.2), -rnd(0.2, 0.5), rnd(-0.2, 0.2)), life: rnd(4000, 6000), size: 0.06, color: 0xb0a8a4, tex: 'disc', add: false, alpha: 0.7, low: 1 }),
    bubbles: () => ({ every: 260, vel: V(rnd(-0.1, 0.1), rnd(0.4, 0.9), rnd(-0.1, 0.1)), life: rnd(3000, 5000), size: rnd(0.08, 0.2), color: 0xa0fff0, tex: 'bubble', power: 1.1, low: 0 }),
    sparkle: () => ({ every: 160, vel: V(0, rnd(-0.05, 0.1), 0), life: rnd(700, 1400), size: 0.05, size1: 0.26, color: 0xd8f4ff, tex: 'star', power: 1.8, fadeIn: 0.4 }),
    mist: () => ({ every: 700, vel: V(rnd(0.1, 0.35), 0, 0), life: rnd(6000, 9000), size: 2.6, size1: 4, color: 0x9098b8, tex: 'smoke', add: false, alpha: 0.2, fadeIn: 0.4, spin: 0.05, low: 0 }),
  };
  const place = (first: boolean) => {
    const { every: _e, low, ...p } = def[kind]();
    const c = typeof area.center === 'function' ? area.center() : area.center;
    const [w, h, d] = area.size;
    const y = low === undefined || first ? rnd(0, h) : low === 1 ? h * rnd(0.6, 1) : rnd(0, 0.3);
    puff({ ...p, color: area.color ?? p.color, pos: V(c.x + rnd(-w / 2, w / 2), c.y + y, c.z + rnd(-d / 2, d / 2)) });
  };
  let left = 0;
  const every = def[kind]().every / (area.rate ?? 1);
  for (let i = 0; i < Math.min(60, 3500 / every); i++) place(true);
  return onTick((dt) => {
    left -= dt;
    while (left <= 0) {
      place(false);
      left += every;
    }
  });
}

/** Keeps particles streaming into a point (a foe gathering power). Returns a function that stops them. */
export function gather(at: () => B.Vector3, color: number, radius = 2, rate = 1): () => void {
  let left = 0;
  return onTick((dt) => {
    left -= dt * rate;
    while (left <= 0) {
      left += 34;
      const c = at();
      const a = Math.random() * Math.PI * 2;
      const e = rnd(-0.6, 1.2);
      const p = c.add(V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).scale(radius));
      p.y = Math.max(0.05, p.y);
      puff({ pos: p, vel: c.subtract(p).scale(1.5), life: 620, size: 0.07, size1: 0.16, color, power: 2, mode: 'stretch', tall: 3, tex: 'glow', fadeIn: 0.3 });
      if (Math.random() < 0.08) puff({ pos: V(c.x, 0.04, c.z), life: 700, size: radius * 2, size1: 0.2, color, tex: 'ring', mode: 'flat', power: 1.2, fadeIn: 0.4 });
    }
  });
}

// ------------------------------------------------------------------ ice crystals (real meshes)

let iceMat: B.StandardMaterial | null = null;
function crystal(at: B.Vector3, h: number, tilt: B.Vector3, delay: number, ms: number) {
  if (!iceMat) {
    iceMat = new B.StandardMaterial('ice', scene);
    iceMat.diffuseColor = hex(0x9fdcff);
    iceMat.emissiveColor = hex(0x2a6a9a);
    iceMat.specularColor = hex(0xffffff);
    iceMat.specularPower = 60;
    iceMat.alpha = 0.85;
  }
  const m = B.MeshBuilder.CreateCylinder('ice', { height: 1, diameterTop: 0, diameterBottom: 0.36, tessellation: 5 }, scene);
  m.convertToFlatShadedMesh();
  m.bakeTransformIntoVertices(B.Matrix.Translation(0, 0.5, 0));
  m.material = iceMat;
  m.isPickable = false;
  m.position.copyFrom(at);
  m.rotation.copyFrom(tilt);
  m.scaling.setAll(0.001);
  void (async () => {
    await wait(delay + 1);
    await tween(130, (k) => m.scaling.set(h * 0.7 * k, h * k, h * 0.7 * k), ease.back);
    await wait(ms);
    burst(at.add(V(0, h * 0.4, 0)), 0xbfeaff, { n: 5, speed: 1.8, up: 1.6, life: 500, size: 0.16, tex: 'shard', spin: 8 });
    m.dispose();
  })();
}

// ------------------------------------------------------------------ spells

export const FX_COLOR: Record<string, number> = { fire: 0xff7a30, ice: 0x90dcff, bolt: 0xfff080, holy: 0xfff0b0, dark: 0xa050ff, heal: 0x80ffa0, buff: 0xffc860, poison: 0xb060e8, sleep: 0x90a8ff, meteor: 0xffc070, smoke: 0xc8c8d0, steal: 0xffe080, item: 0xb0ffd8, attack: 0xfff4e0, slash: 0xfff4e0, bite: 0xffffff };

export interface SpellTarget {
  /** the middle of the body */
  mid: B.Vector3;
  /** the ground under it */
  foot: B.Vector3;
  height: number;
  radius: number;
}

/** The blow of a weapon on a target: a crescent, a flash and sparks. */
export function strike(t: SpellTarget, kind: 'slash' | 'bite', color = 0xfff0d0, big = false) {
  const s = Math.max(1.5, t.radius * 2.2) * (big ? 1.5 : 1);
  // in front of the target as the camera sees it, or the attacker's back would hide it
  t = { ...t, mid: t.mid.add(camera.position.subtract(t.mid).normalize().scale(t.radius + 0.7)) };
  if (kind === 'bite') puff({ pos: t.mid, life: 260, size: s, size1: s * 1.1, color: 0xffffff, tex: 'claw', power: 1.8, rot: rnd(-0.3, 0.3), fadeIn: 0.02 });
  else {
    const r = rnd(-0.9, 0.9);
    puff({ pos: t.mid, life: 240, size: s * 1.1, size1: s * 1.6, color, tex: 'slash', power: 2.4, rot: r, fadeIn: 0.02 });
    if (big) puff({ pos: t.mid, life: 280, delay: 70, size: s * 1.1, size1: s * 1.8, color, tex: 'slash', power: 2.4, rot: r + 1.7, fadeIn: 0.02 });
  }
  glowAt(t.mid, color, big ? 2.4 : 1.3, 180, big ? 1.4 : 1.1);
  burst(t.mid, color, { n: big ? 26 : 12, speed: big ? 6 : 4, up: 2.5, life: 380, size: 0.08, mode: 'stretch', gravity: 9, power: 2.4 });
  puff({ pos: t.mid, life: 160, size: big ? 2 : 1.2, size1: 0.3, color: 0xffffff, tex: 'star', power: 2, rot: rnd(0, 1) });
  lightUp(t.mid, color, big ? 2 : 1, 220, 6);
}

/** Plays a spell on its targets; resolves when the blow has landed (particles may linger). `grand`: a Dawn Art, Shard Art or boss move. */
export async function spell(fx: string, targets: SpellTarget[], o: { grand?: boolean; quick?: boolean; color?: number } = {}): Promise<void> {
  const col = o.color ?? FX_COLOR[fx] ?? 0xffffff;
  const G = o.grand ? 1.7 : 1;
  const q = o.quick ? 0.6 : 1;
  const center = targets.length ? targets.reduce((a, t) => a.add(t.foot), V()).scale(1 / targets.length) : V();
  const mid = center.add(V(0, 1, 0));
  if (o.grand) {
    decal(center, col, 6.5, 1500, 'rune', true, 0.9);
    ring(center.add(V(0, 0.05, 0)), col, 9, 800, { power: 2 });
    lightUp(mid.add(V(0, 1.5, 0)), col, 3, 1100, 14);
    shake(0.12, 500);
  }
  switch (fx) {
    case 'fire': {
      for (const t of targets) {
        const w = Math.max(0.5, t.radius);
        lightUp(t.mid.add(V(0, 0.4, -0.6)), 0xff7020, 2.4 * G, 900, 8);
        decal(t.foot, 0x1a0c06, w * 3.2, 2600);
        for (let i = 0; i < 44 * G; i++) {
          const o1 = around(w * 1.1);
          puff({ pos: t.foot.add(o1).add(V(0, 0.4, 0)), vel: V(-o1.x * 0.8, rnd(1.2, 3.2) * G * Math.max(1, t.height * 0.7), -o1.z * 0.8), life: rnd(380, 760), delay: rnd(0, 420 * q), size: rnd(0.9, 1.6) * G, size1: 0.25, color: 0xffb040, color1: 0xf02804, tex: 'flame', alpha: o.grand ? 0.5 : 0.8, power: 1.15, rot: rnd(-0.35, 0.35), fadeIn: 0.15 });
        }
        burst(t.mid, 0xffb040, { n: 18, speed: 2.4, up: 4, life: 900, size: 0.09, gravity: 1, power: 2.4, delay: 300 * q });
        for (let i = 0; i < 5; i++) puff({ pos: t.mid.add(around(w)), vel: V(0, rnd(0.8, 1.6), 0), life: 1300, delay: 300 + i * 60, size: 0.6, size1: 1.6, color: 0x2a2018, tex: 'smoke', add: false, alpha: 0.4 });
      }
      await wait(200 * q);
      for (const t of targets) glowAt(t.mid, 0xff8030, 2.6 * G, 400, o.grand ? 0.8 : 1.3);
      shake(0.06 * G, 260);
      await wait(200 * q);
      return;
    }
    case 'ice': {
      for (const t of targets) {
        const w = Math.max(0.5, t.radius);
        lightUp(t.mid.add(V(0, 0.6, -0.6)), 0x60c0ff, 2 * G, 1000, 8);
        decal(t.foot, 0xb0e8ff, w * 3.4, 1800, 'crack', true);
        const n = Math.round(7 * G);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const p = t.foot.add(V(Math.cos(a) * w * 0.95, -0.05, Math.sin(a) * w * 0.95));
          crystal(p, rnd(0.9, 1.5) * Math.max(0.8, t.height * 0.6) * (G > 1 ? 1.25 : 1), V(Math.sin(a) * 0.35, a, -Math.cos(a) * 0.35), i * 22 * q, 380 * q);
        }
        for (let i = 0; i < 16; i++) puff({ pos: t.mid.add(around(w * 1.4)), vel: V(0, -rnd(0.2, 0.8), 0), life: 900, delay: rnd(0, 300), size: 0.18, color: 0xe0f6ff, tex: 'snow', power: 1.3, spin: 2 });
        puff({ pos: t.foot.add(V(0, 0.4, 0)), life: 1100, size: 1.2, size1: 3, color: 0x90b8d8, tex: 'smoke', alpha: 0.35, add: false });
      }
      await wait(330 * q);
      for (const t of targets) glowAt(t.mid, 0xb0e8ff, 2.6 * G, 300, 1.5);
      await wait(150 * q);
      return;
    }
    case 'bolt': {
      for (let k = 0; k < (o.grand ? 4 : 2); k++) {
        for (const t of targets) {
          const d = k * 90 * q;
          lightning(t.foot.add(V(rnd(-0.8, 0.8), 8, rnd(-0.5, 1))), t.foot, 0xe8f0ff, 0.42 * G, 200, 2, d);
          puff({ pos: t.foot.add(V(0, 0.3, 0)), life: 200, delay: d, size: 3 * G, size1: 1, color: 0xfff8c0, power: 2 });
        }
        lightUp((targets[k % targets.length]?.mid ?? mid).add(V(0, 1, 0)), 0xd8e0ff, 4 * G, 200, 14);
      }
      for (const t of targets) {
        decal(t.foot, 0x100c14, t.radius * 2.6, 1800);
        burst(t.foot.add(V(0, 0.2, 0)), 0xfff490, { n: 20, speed: 4, up: 4, life: 500, size: 0.08, mode: 'stretch', gravity: 9, power: 2.6 });
      }
      shake(0.09 * G, 260);
      await wait(320 * q);
      return;
    }
    case 'holy': {
      for (const t of targets) {
        const w = Math.max(1, t.radius * 1.8) * G;
        decal(t.foot, 0xffe890, w * 1.8, 1000, 'rune', true, 1.5);
        pillar(t.foot, 0xffe9a0, w, 8, 800 * q, 1.5);
        lightUp(t.mid.add(V(0, 0.8, -0.8)), 0xfff0b0, 2.6 * G, 900, 9);
        for (let i = 0; i < 18 * G; i++) puff({ pos: t.foot.add(around(w * 0.6)), vel: V(0, rnd(1.5, 4), 0), life: rnd(500, 900), delay: rnd(0, 350), size: 0.26, size1: 0.05, color: 0xfff4c0, tex: 'star', power: 2 });
      }
      await wait(330 * q);
      for (const t of targets) {
        ring(t.foot.add(V(0, 0.05, 0)), 0xfff0b0, 4 * G, 420);
        glowAt(t.mid, 0xfff4c8, 3 * G, 320, 1.8);
      }
      await wait(130 * q);
      return;
    }
    case 'dark': {
      for (const t of targets) {
        const w = Math.max(0.9, t.radius * 1.6) * G;
        puff({ pos: t.mid, life: 760 * q, size: w * 0.6, size1: w * 2.6, color: 0x08020e, tex: 'disc', add: false, alpha: 0.85, fadeIn: 0.5 });
        for (let i = 0; i < 26 * G; i++) {
          const a = Math.random() * 6.3;
          const p = t.mid.add(V(Math.cos(a) * w * 1.7, rnd(-0.6, 0.9), Math.sin(a) * w * 1.7));
          puff({ pos: p, vel: V(-Math.sin(a) * 3, 0, Math.cos(a) * 3), pull: { to: t.mid.clone(), force: 16 }, life: rnd(400, 650) * q, delay: rnd(0, 260 * q), size: 0.28, size1: 0.06, color: 0xb060ff, color1: 0x5010c0, power: 1.8, mode: 'stretch' });
        }
        lightUp(t.mid.add(V(0, 0.4, -0.8)), 0x8030ff, 2.2 * G, 900, 8);
        ring(t.foot.add(V(0, 0.05, 0)), 0x8040e0, 0.3, 500 * q, { from: w * 4 });
      }
      await wait(480 * q);
      for (const t of targets) {
        ring(t.mid, 0xb070ff, 3.4 * G, 360, { flat: false });
        burst(t.mid, 0x9050ff, { n: 14, speed: 4, up: 2, size: 0.24, life: 500, gravity: 0, drag: 2 });
      }
      shake(0.08 * G, 260);
      return;
    }
    case 'meteor': {
      const n = Math.round((o.grand ? 13 : 9) * (o.quick ? 0.7 : 1));
      for (let i = 0; i < n; i++) {
        const t = targets[i % Math.max(1, targets.length)];
        const p = (t?.foot ?? center).add(around(0.9));
        const from = p.add(V(3.5, 8, 2.5));
        const ms = 330;
        const d = i * 62 * q;
        const v = p.subtract(from).scale(1000 / ms);
        for (let k = 0; k < 4; k++) puff({ pos: from.subtract(v.scale(k * 0.018)), vel: v, life: ms, delay: d, size: 0.8 - k * 0.16, size1: 0.8 - k * 0.16, color: k ? 0xff8030 : 0xfff0c0, power: 1.9, fadeIn: 0.01, mode: 'stretch', tall: 2 + k });
        void wait(d + ms - 20).then(() => {
          glowAt(p.add(V(0, 0.3, 0)), 0xff9040, 1.9, 260, 1.1);
          ring(p.add(V(0, 0.05, 0)), 0xffa050, 2.8, 380);
          decal(p, 0x180c08, 1.5, 1500);
          burst(p, 0xffa040, { n: 9, speed: 3.5, up: 4, life: 600, size: 0.11, gravity: 9, power: 2.2 });
          lightUp(p.add(V(0, 0.8, 0)), 0xff9040, 2.6, 260, 9);
          shake(0.13, 180);
        });
      }
      await wait(n * 62 * q + 330);
      return;
    }
    case 'heal':
    case 'item': {
      for (const t of targets) {
        decal(t.foot, col, 1.7 * G, 1000, 'rune', true, 1.8);
        pillar(t.foot, col, 0.9 * G, 3.4, 850 * q, 0.8);
        lightUp(t.mid.add(V(0, 0.6, -0.5)), col, 1.4 * G, 900, 6);
        for (let i = 0; i < 18 * G; i++) {
          const a = (i / 9) * Math.PI;
          puff({ pos: t.foot.add(V(Math.cos(a) * 0.5, 0.1, Math.sin(a) * 0.5)), vel: V(-Math.sin(a) * 0.9, rnd(1.1, 2.1), Math.cos(a) * 0.9), life: rnd(600, 1000), delay: i * 18 * q, size: 0.2, size1: 0.04, color: i % 3 ? col : 0xffffff, tex: i % 3 ? 'glow' : 'star', power: 1.8 });
        }
      }
      await wait(420 * q);
      return;
    }
    case 'buff': {
      for (const t of targets) {
        for (let k = 0; k < 3; k++) puff({ pos: t.foot.add(V(0, 0.05, 0)), vel: V(0, 1.9, 0), life: 640, delay: k * 120 * q, size: 1.5 * G, size1: 1.1 * G, color: col, tex: 'ring', mode: 'flat', power: 1.7 });
        lightUp(t.mid.add(V(0, 0.6, -0.5)), col, 1.2 * G, 700, 6);
        burst(t.foot.add(V(0, 0.2, 0)), col, { n: 12, speed: 0.6, up: 3, gravity: 0, life: 700, size: 0.12, power: 2, delay: 200 });
      }
      await wait(420 * q);
      return;
    }
    case 'poison': {
      for (const t of targets) {
        for (let i = 0; i < 12; i++) puff({ pos: t.mid.add(around(t.radius)), vel: V(rnd(-0.4, 0.4), rnd(0.3, 1.2), 0), life: 850, delay: rnd(0, 200), size: rnd(0.12, 0.3), color: 0xc070ff, tex: 'bubble', power: 1.5 });
        for (let i = 0; i < 5; i++) puff({ pos: t.mid.add(around(t.radius)), life: 900, size: 0.6, size1: 1.5, color: 0x6a2a90, tex: 'smoke', add: false, alpha: 0.5 });
      }
      await wait(300 * q);
      return;
    }
    case 'sleep': {
      for (const t of targets) {
        for (let i = 0; i < 4; i++) puff({ pos: t.mid.add(V(0.2 + i * 0.12, t.height * 0.4, 0)), vel: V(0.35, 0.9, 0), life: 1100, delay: i * 150 * q, size: 0.25, size1: 0.6, color: 0xc0ccff, tex: 'zed', power: 1.4, rot: rnd(-0.3, 0.3) });
        puff({ pos: t.mid, life: 900, size: 1, size1: 2.4, color: 0x7080e0, tex: 'smoke', power: 1, alpha: 0.5 });
        burst(t.mid, 0xa8b8ff, { n: 8, speed: 0.8, up: 0.8, gravity: 0, life: 900, size: 0.16, tex: 'star' });
      }
      await wait(500 * q);
      return;
    }
    case 'steal': {
      for (const t of targets) {
        burst(t.mid, 0xffe080, { n: 10, speed: 2, up: 3, life: 600, size: 0.2, tex: 'star', power: 2 });
        puff({ pos: t.mid, life: 260, size: 1, size1: 1.4, color: 0xfff0b0, tex: 'slash', power: 1.8, rot: 0.6 });
      }
      await wait(300 * q);
      return;
    }
    case 'smoke': {
      for (const t of targets) for (let i = 0; i < 12; i++) puff({ pos: t.foot.add(around(0.6)).add(V(0, 0.2, 0)), vel: V(rnd(-0.9, 0.9), rnd(0.3, 1.2), rnd(-0.6, 0.6)), drag: 1.5, life: rnd(900, 1500), delay: rnd(0, 150), size: 0.6, size1: 2, color: 0xd0d0d8, tex: 'smoke', add: false, alpha: 0.8, spin: rnd(-0.6, 0.6) });
      await wait(420 * q);
      return;
    }
    case 'bite':
      for (const t of targets) strike(t, 'bite', 0xffffff, o.grand);
      shake(0.09 * G, 200);
      await wait(130 * q);
      return;
    default:
      for (const t of targets) strike(t, 'slash', col, o.grand);
      shake((o.grand ? 0.12 : 0.05) * G, 180);
      await wait(120 * q);
  }
}

/** A foe breaking up into light as it falls. */
export function dissolve(t: SpellTarget, color = 0xc090ff) {
  for (let i = 0; i < 40; i++) {
    const h = rnd(0, t.height);
    puff({ pos: t.foot.add(around(t.radius)).add(V(0, h, 0)), vel: V(rnd(-0.6, 0.6), rnd(0.8, 2.4), rnd(-0.6, 0.6)), life: rnd(600, 1300), delay: h * 90 + rnd(0, 250), size: rnd(0.1, 0.26), size1: 0.02, color, color1: 0xffffff, power: 1.9 });
  }
  ring(t.foot.add(V(0, 0.05, 0)), color, 3, 600);
  for (let i = 0; i < 4; i++) puff({ pos: t.foot.add(around(t.radius * 0.6)).add(V(0, 0.3, 0)), life: 1100, size: 0.9, size1: 2.2, color: 0x30203a, tex: 'smoke', add: false, alpha: 0.45 });
}

void engine;
