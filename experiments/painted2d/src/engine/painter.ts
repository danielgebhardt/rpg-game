/**
 * The Painter: every sprite of a frame goes into one interleaved vertex buffer and is drawn with one shader that
 * mixes up to 7 atlas pages, lights normal maps and handles additive, tinted, flashed and fogged quads alike.
 * The picture is made off screen, then post.ts adds bloom, grading, vignette and grain.
 */
import { Buffer, BufferUsage, Geometry, GlProgram, RenderTexture, Shader, State, TextureSource, UniformGroup, WebGLRenderer } from 'pixi.js';
import type { DrawOpts, Env, Light, Mat, Painter, Sprite } from './api';
import { assets, type Frame, type Page } from './assets';
import { Post } from './post';

const SLOTS = 7;
export const MAX_LIGHTS = 14;
const QUADS = 6000;
const FLOATS = 12;

/** GLSL shared by the sprite batch and the ground: the light of a place on a surface normal */
export const LIGHT_GLSL = `
uniform vec4 uLightA[${MAX_LIGHTS}]; // x, y, z, radius (CSS px)
uniform vec4 uLightB[${MAX_LIGHTS}]; // colour * strength
uniform float uLightN;
uniform vec3 uAmb;
uniform vec3 uSun;
uniform vec3 uSunDir;
vec3 lightAt(vec3 n, vec2 p) {
  float s = max(0.0, (dot(n, uSunDir) + 0.3) / 1.3);
  vec3 l = uAmb * (0.86 + 0.14 * n.y) + uSun * s;
  int count = int(uLightN);
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    if (i >= count) break;
    vec4 a = uLightA[i];
    vec2 d = vec2(a.x - p.x, p.y - a.y);
    float r2 = dot(d, d) / (a.w * a.w);
    if (r2 >= 1.0) continue;
    float fall = (1.0 - r2) * (1.0 - r2);
    float w = max(0.0, (dot(n, normalize(vec3(d, a.z))) + 0.25) / 1.25);
    // light grazing the edges of a form gives it a bright rim
    float rim = (1.0 - n.z) * (1.0 - n.z) * w;
    l += uLightB[i].rgb * fall * (w + rim * 0.9);
  }
  return l;
}
// a soft shoulder: bright light on pale ground keeps its hue and detail instead of clipping (a = alpha, c premultiplied)
vec3 tone(vec3 c, float a) {
  float m = max(c.r, max(c.g, c.b)) / max(a, 0.004);
  if (m <= 0.72) return c;
  float t = 0.72 + 0.27 * (1.0 - exp((0.72 - m) / 0.34));
  return mix(c * (t / m), vec3(t * a), 0.35 * smoothstep(1.0, 3.2, m));
}`;

const VERT = `#version 300 es
precision highp float;
in vec2 aPos; in vec2 aUV; in vec4 aTint; in vec4 aMix; in vec4 aPar; in vec2 aAxis;
uniform vec2 uView;
out vec2 vUV; out vec2 vP;
// the same all over a quad
flat out vec4 vTint; flat out vec4 vMix; flat out vec4 vPar; flat out vec2 vAxis;
void main() {
  gl_Position = vec4(aPos.x / uView.x * 2.0 - 1.0, aPos.y / uView.y * 2.0 - 1.0, 0.0, 1.0);
  vUV = aUV; vP = aPos; vTint = aTint; vMix = aMix; vPar = aPar; vAxis = aAxis;
}`;

const pick = (t: string) =>
  Array.from({ length: SLOTS }, (_, i) => `${i ? 'else ' : ''}${i < SLOTS - 1 ? `if (s < ${i}.5) ` : ''}return textureGrad(${t}${i}, uv, dx, dy);`).join('\n  ');

const FRAG = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUV; in vec2 vP;
flat in vec4 vTint; flat in vec4 vMix; flat in vec4 vPar; flat in vec2 vAxis;
${Array.from({ length: SLOTS }, (_, i) => `uniform sampler2D uC${i}; uniform sampler2D uN${i};`).join('\n')}
${LIGHT_GLSL}
out vec4 finalColor;
vec4 col(float s, vec2 uv, vec2 dx, vec2 dy) {
  ${pick('uC')}
}
vec4 nrm(float s, vec2 uv, vec2 dx, vec2 dy) {
  ${pick('uN')}
}
void main() {
  // vPar.w: its sign tells mirrored sprites, its size how far out of focus they are
  float soft = 0.8 * abs(vPar.w);
  vec2 dx = dFdx(vUV) * soft, dy = dFdy(vUV) * soft;
  float s = floor(vPar.x + 0.5);
  vec4 c = col(s, vUV, dx, dy);
  if (c.a < 0.004) discard;
  vec3 rgb = c.rgb * vTint.rgb;
  if (vPar.y > 0.0) {
    vec3 t = nrm(s, vUV, dx, dy).rgb;
    vec2 n2 = (t.rg - 0.5) * 2.0;
    // turn the normal with the sprite (vAxis = its x axis on screen, y down; vPar.w < 0 when mirrored)
    vec2 up = vec2(vAxis.y, vAxis.x);
    vec2 n = vec2(vAxis.x, -vAxis.y) * n2.x * sign(vPar.w) + up * n2.y;
    vec3 nn = normalize(vec3(n, sqrt(max(0.05, 1.0 - dot(n2, n2)))));
    vec3 lit = lightAt(nn, vP) * (1.0 - 0.8 * t.b) + t.b * 1.12;
    rgb = tone(rgb * mix(vec3(1.0), lit, vPar.y), c.a);
  }
  rgb = mix(rgb, vMix.rgb * c.a, vMix.a);
  float a = vTint.a;
  finalColor = vec4(rgb * a, c.a * a * (1.0 - vPar.z));
}`;

const put = (to: Float32Array, i: number, c: number, k: number) => {
  to[i] = (((c >> 16) & 255) / 255) * k;
  to[i + 1] = (((c >> 8) & 255) / 255) * k;
  to[i + 2] = ((c & 255) / 255) * k;
};
const rgb = (c: number): [number, number, number] => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];

export class PixiPainter implements Painter {
  W = 390;
  H = 844;
  time = 0;
  readonly canvas: HTMLCanvasElement;
  renderer!: WebGLRenderer;
  env!: Env;
  scene!: RenderTexture;
  /** device px per CSS px of the picture */
  res = 1;
  readonly lights = new UniformGroup({
    uView: { value: new Float32Array(2), type: 'vec2<f32>' },
    uLightA: { value: new Float32Array(MAX_LIGHTS * 4), type: 'vec4<f32>', size: MAX_LIGHTS },
    uLightB: { value: new Float32Array(MAX_LIGHTS * 4), type: 'vec4<f32>', size: MAX_LIGHTS },
    uLightN: { value: 0, type: 'f32' },
    uAmb: { value: new Float32Array(3), type: 'vec3<f32>' },
    uSun: { value: new Float32Array(3), type: 'vec3<f32>' },
    uSunDir: { value: new Float32Array(3), type: 'vec3<f32>' },
  });
  /** draw calls and quads of the last frame */
  stats = { draws: 0, quads: 0 };
  private data = new ArrayBuffer(QUADS * 4 * FLOATS * 4);
  private f = new Float32Array(this.data);
  private u = new Uint32Array(this.data);
  private n = 0;
  private near: Light[] = [];
  private slots: Page[] = [];
  private slotOf = new Map<Page, number>();
  private pool: { geo: Geometry; buf: Buffer }[] = [];
  private used = 0;
  private index!: Buffer;
  private shader!: Shader;
  private state = State.for2d();
  private flat!: TextureSource;
  private post!: Post;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }

  async init(W: number, H: number, res: number) {
    this.W = W;
    this.H = H;
    this.res = res;
    this.renderer = new WebGLRenderer();
    await this.renderer.init({ canvas: this.canvas, width: W, height: H, resolution: res, autoDensity: false, antialias: false, backgroundAlpha: 1, background: 0, powerPreference: 'high-performance' });
    const idx = new Uint32Array(QUADS * 6);
    for (let q = 0; q < QUADS; q++) idx.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6);
    this.index = new Buffer({ data: idx, usage: BufferUsage.INDEX | BufferUsage.COPY_DST, label: 'quads' });
    const cv = document.createElement('canvas');
    cv.width = cv.height = 4;
    const g = cv.getContext('2d')!;
    g.fillStyle = 'rgb(128,128,0)';
    g.fillRect(0, 0, 4, 4);
    this.flat = TextureSource.from(cv);
    const w = assets.fallback.page.c;
    const resources: Record<string, unknown> = { lights: this.lights };
    for (let i = 0; i < SLOTS; i++) {
      resources[`uC${i}`] = w;
      resources[`uN${i}`] = this.flat;
    }
    this.shader = new Shader({ glProgram: GlProgram.from({ vertex: VERT, fragment: FRAG, name: 'quads' }), resources });
    // let go of pictures before they are freed
    assets.release = () => {
      for (let i = 0; i < SLOTS; i++) {
        this.shader.resources[`uC${i}`] = w;
        this.shader.resources[`uN${i}`] = this.flat;
      }
    };
    this.state.blendMode = 'normal';
    this.state.culling = false;
    this.post = new Post(this);
    this.makeTargets();
  }

  private makeTargets() {
    this.scene?.destroy(true);
    this.scene = RenderTexture.create({ width: Math.round(this.W * this.res), height: Math.round(this.H * this.res), resolution: 1, antialias: false, scaleMode: 'linear' });
    this.post.resize(this.scene.width, this.scene.height);
  }

  resize(W: number, H: number, res: number) {
    if (W === this.W && H === this.H && res === this.res) return;
    this.W = W;
    this.H = H;
    this.res = res;
    this.renderer.resize(W, H, res);
    this.makeTargets();
  }

  begin(env: Env) {
    this.env = env;
    this.used = 0;
    this.n = 0;
    this.stats = { draws: 0, quads: 0 };
    const u = this.lights.uniforms;
    u.uView[0] = this.W;
    u.uView[1] = this.H;
    put(u.uAmb, 0, env.ambient, env.ambientK);
    put(u.uSun, 0, env.sun, env.sunK);
    const [x, y, z] = env.sunDir;
    const l = Math.hypot(x, y, z) || 1;
    u.uSunDir[0] = x / l;
    u.uSunDir[1] = y / l;
    u.uSunDir[2] = z / l;
    // only lights that reach the screen; when there are too many, the ones that show most
    const ls = this.near;
    ls.length = 0;
    for (const q of env.lights) if (q.k > 0.02 && q.r > 1 && q.x + q.r > 0 && q.y + q.r > 0 && q.x - q.r < this.W && q.y - q.r < this.H) ls.push(q);
    if (ls.length > MAX_LIGHTS) {
      const far = (q: Light) => Math.hypot(Math.max(0, -q.x, q.x - this.W), Math.max(0, -q.y, q.y - this.H));
      ls.sort((a, b) => b.k * (b.r - far(b)) - a.k * (a.r - far(a)));
      ls.length = MAX_LIGHTS;
    }
    for (let i = 0; i < ls.length; i++) {
      const q = ls[i];
      u.uLightA[i * 4] = q.x;
      u.uLightA[i * 4 + 1] = q.y;
      u.uLightA[i * 4 + 2] = q.z ?? q.r * 0.35;
      u.uLightA[i * 4 + 3] = q.r;
      put(u.uLightB, i * 4, q.color, q.k);
    }
    u.uLightN = ls.length;
    this.lights.update();
    const c = rgb(env.clear);
    this.renderer.renderTarget.bind({ target: this.scene, clear: true, clearColor: [c[0], c[1], c[2], 1] });
  }

  private slot(page: Page) {
    let s = this.slotOf.get(page);
    if (s === undefined) {
      if (this.slots.length === SLOTS) this.flush();
      s = this.slots.length;
      this.slots.push(page);
      this.slotOf.set(page, s);
    }
    return s;
  }

  /** where the next quad goes; flushes when the buffer is full */
  private room(page: Page) {
    if (this.n >= QUADS) this.flush();
    return this.slot(page);
  }

  private vert(i: number, x: number, y: number, u: number, v: number, tint: number, mix: number, slot: number, lit: number, add: number, det: number, ax: number, ay: number) {
    const f = this.f;
    f[i] = x;
    f[i + 1] = y;
    f[i + 2] = u;
    f[i + 3] = v;
    this.u[i + 4] = tint;
    this.u[i + 5] = mix;
    f[i + 6] = slot;
    f[i + 7] = lit;
    f[i + 8] = add;
    f[i + 9] = det;
    f[i + 10] = ax;
    f[i + 11] = ay;
  }

  private tint = 0;
  private mix = 0;
  /** sets `tint` and `mix`, the packed colours of a quad */
  private pack(o: DrawOpts | undefined) {
    const a = Math.round(Math.max(0, Math.min(1, o?.alpha ?? 1)) * 255);
    const t = o?.tint ?? 0xffffff;
    this.tint = ((a << 24) | ((t & 255) << 16) | (t & 0xff00) | ((t >> 16) & 255)) >>> 0;
    const fl = o?.flash ?? 0;
    const fg = o?.fog ?? 0;
    this.mix = 0;
    if (!fl && !fg) return;
    const k = 1 - (1 - fg) * (1 - fl);
    const fc = o?.fogColor ?? 0x8090a0;
    const hc = o?.flashColor ?? 0xffffff;
    let m = Math.round(Math.min(1, k) * 255) << 24;
    for (let s = 0; s < 24; s += 8) m |= Math.round((((fc >> (16 - s)) & 255) * fg * (1 - fl) + ((hc >> (16 - s)) & 255) * fl) / k) << s;
    this.mix = m >>> 0;
  }

  private px = new Float64Array(4);
  private py = new Float64Array(4);
  /** a frame under a matrix that takes sprite px (from its anchor) to the screen */
  private quad(fr: Frame, a: number, b: number, c: number, d: number, tx: number, ty: number, o?: DrawOpts, lit = o?.lit ?? 1) {
    const x0 = -fr.ax;
    const x1 = x0 + fr.w;
    const y1 = fr.h - fr.ay;
    const cut = o?.cut ?? 1;
    const y0 = y1 - fr.h * cut;
    const v0 = fr.v1 - (fr.v1 - fr.v0) * cut;
    const { px, py } = this;
    const flip = o?.flipX ? -1 : 1; // mirrored about the anchor
    let l = 1e9;
    let r = -1e9;
    let u = 1e9;
    let w = -1e9;
    for (let i = 0; i < 4; i++) {
      const lx = flip * (i === 0 || i === 3 ? x0 : x1);
      const ly = i < 2 ? y0 : y1;
      const X = (px[i] = a * lx + c * ly + tx);
      const Y = (py[i] = b * lx + d * ly + ty);
      if (X < l) l = X;
      if (X > r) r = X;
      if (Y < u) u = Y;
      if (Y > w) w = Y;
    }
    // off screen?
    if (r < -20 || l > this.W + 20 || w < -20 || u > this.H + 20) return;
    const slot = this.room(fr.page);
    this.pack(o);
    const la = Math.hypot(a, b) || 1;
    const det = a * d - b * c < 0 ? -1 : 1;
    // the normal's axis: the direction of the sprite's own up, so mirrored sprites keep up as up
    const ld = Math.hypot(c, d) || 1;
    const ax = det < 0 ? d / ld : a / la;
    const ay = det < 0 ? -c / ld : b / la;
    const sw = o?.sway ? o.sway * (Math.sin(this.time * 1.3 + (o.phase ?? 0)) * 0.7 + Math.sin(this.time * 2.9 + (o.phase ?? 0) * 2.3) * 0.3) : 0;
    const add = o?.add ? 1 : 0;
    const mir = det * flip * (1 + (o?.blur ?? 0));
    let k = this.n * 4 * FLOATS;
    for (let i = 0; i < 4; i++) {
      this.vert(k, px[i] + (i < 2 ? sw : 0), py[i], i === 0 || i === 3 ? fr.u0 : fr.u1, i < 2 ? v0 : fr.v1, this.tint, this.mix, slot, lit, add, mir, ax, ay);
      k += FLOATS;
    }
    this.n++;
  }

  sprite(name: string, x: number, y: number, unit: number, o?: DrawOpts & { rot?: number; sx?: number; sy?: number }) {
    const f = assets.frame(name);
    const k = unit / f.s;
    const sx = k * (o?.sx ?? 1);
    const sy = k * (o?.sy ?? 1);
    if (o?.rot) {
      const c = Math.cos(o.rot);
      const s = Math.sin(o.rot);
      this.quad(f, c * sx, s * sx, -s * sy, c * sy, x, y, o);
    } else this.quad(f, sx, 0, 0, sy, x, y, o);
  }

  spriteM(name: string, m: Mat, o?: DrawOpts) {
    const f = assets.frame(name);
    const k = 1 / f.s;
    this.quad(f, m[0] * k, m[1] * k, m[2] * k, m[3] * k, m[4], m[5], o);
  }

  spriteBent(name: string, m: Mat, pivot: [number, number], bend: number, o?: DrawOpts) {
    const f = assets.frame(name);
    // which way the part runs from its pivot
    const x0 = -f.ax / f.s;
    const y0 = -f.ay / f.s;
    const w = f.w / f.s;
    const h = f.h / f.s;
    const cx = x0 + w / 2 - pivot[0];
    const cy = y0 + h / 2 - pivot[1];
    const vertical = Math.abs(cy) * w >= Math.abs(cx) * h * 0.8 || h > w * 1.3;
    const SEG = 6;
    if (Math.abs(bend) < 0.004) return this.spriteM(name, m, o);
    const dir = (vertical ? cy : cx) >= 0 ? 1 : -1;
    const start = vertical ? pivot[1] : pivot[0];
    const end = vertical ? (dir > 0 ? y0 + h : y0) : dir > 0 ? x0 + w : x0;
    const from = vertical ? (dir > 0 ? y0 : y0 + h) : dir > 0 ? x0 : x0 + w;
    const len = Math.abs(end - from) || 1;
    const slot = this.room(f.page);
    if (this.n + SEG > QUADS) this.flush();
    this.pack(o);
    const { tint, mix } = this;
    const lit = o?.lit ?? 1;
    const add = o?.add ? 1 : 0;
    const det = m[0] * m[3] - m[1] * m[2] < 0 ? -1 : 1;
    // walk down the spine, turning a little more at each step
    let sx = vertical ? pivot[0] : from;
    let sy = vertical ? from : pivot[1];
    let ang = 0;
    const edge = (t: number, a: number, px: number, py: number) => {
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const at = from + (end - from) * t;
      return vertical
        ? [
            [px + (x0 - pivot[0]) * ca, py + (x0 - pivot[0]) * sa, 0, (at - y0) / h],
            [px + (x0 + w - pivot[0]) * ca, py + (x0 + w - pivot[0]) * sa, 1, (at - y0) / h],
          ]
        : [
            [px - (y0 - pivot[1]) * sa, py + (y0 - pivot[1]) * ca, (at - x0) / w, 0],
            [px - (y0 + h - pivot[1]) * sa, py + (y0 + h - pivot[1]) * ca, (at - x0) / w, 1],
          ];
    };
    let prev = edge(0, 0, sx, sy);
    for (let i = 1; i <= SEG; i++) {
      const t = i / SEG;
      const past = Math.max(0, (Math.abs(from + (end - from) * t - from) - Math.max(0, (start - from) * dir)) / len);
      ang = bend * past * past * 0.6 + bend * past * 0.4;
      const step = ((end - from) / SEG) || 0;
      if (vertical) {
        sx += -Math.sin(ang) * step;
        sy += Math.cos(ang) * step;
      } else {
        sx += Math.cos(ang) * step;
        sy += Math.sin(ang) * step;
      }
      const cur = edge(t, ang, sx, sy);
      const la = Math.hypot(m[0], m[1]) || 1;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const ax = (m[0] * ca * det + m[2] * sa) / la;
      const ay = (m[1] * ca * det + m[3] * sa) / la;
      const vs = [prev[0], prev[1], cur[1], cur[0]];
      let k = this.n * 4 * FLOATS;
      for (const [vx, vy, u, v] of vs) {
        this.vert(k, m[0] * vx + m[2] * vy + m[4], m[1] * vx + m[3] * vy + m[5], f.u0 + (f.u1 - f.u0) * u, f.v0 + (f.v1 - f.v0) * v, tint, mix, slot, lit, add, det, ax, ay);
        k += FLOATS;
      }
      this.n++;
      prev = cur;
    }
  }

  private shape(name: string, x: number, y: number, w: number, h: number, color: number, alpha: number, add: boolean, rot = 0) {
    if (alpha <= 0.002) return;
    const f = assets.fallback.frame(name);
    const sx = w / f.w;
    const sy = h / f.h;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    this.quad(f, c * sx, s * sx, -s * sy, c * sy, x, y, { tint: color, alpha, add, lit: 0 });
  }

  glow(x: number, y: number, r: number, color: number, alpha: number, o?: { add?: boolean; sx?: number; sy?: number; rot?: number }) {
    // alpha above 1 = drawn more than once
    for (let a = alpha; a > 0; a -= 1) this.shape('#glow', x, y, r * 2 * (o?.sx ?? 1), r * 2 * (o?.sy ?? 1), color, Math.min(1, a), o?.add ?? true, o?.rot);
  }

  shadow(x: number, y: number, rx: number, ry: number, alpha: number) {
    this.shape('#shadow', x, y, rx * 2, ry * 2, 0x0a0c1c, alpha, false);
  }

  dot(kind: 'spark' | 'smoke' | 'leaf' | 'star' | 'streak' | 'ring' | 'petal' | 'snow', x: number, y: number, size: number, color: number, alpha: number, o?: { rot?: number; add?: boolean; sx?: number }) {
    const f = assets.fallback.frame('#' + kind);
    const add = o?.add ?? (kind === 'spark' || kind === 'star' || kind === 'streak' || kind === 'ring');
    this.shape('#' + kind, x, y, size * (o?.sx ?? 1), (size * f.h) / f.w, color, alpha, add, o?.rot);
  }

  /** one of the built-in shapes stretched to w x h around (x,y), not in the shared interface */
  stamp(name: '#shaft' | '#streak' | '#fgleaf' | '#fgrock' | '#body' | '#ball' | '#plank' | '#plankV', x: number, y: number, w: number, h: number, o: DrawOpts & { rot?: number }) {
    const f = assets.fallback.frame(name);
    const c = Math.cos(o.rot ?? 0);
    const s = Math.sin(o.rot ?? 0);
    const sx = w / f.w;
    const sy = h / f.h;
    this.quad(f, c * sx, s * sx, -s * sy, c * sy, x, y, o, o.lit ?? 0);
  }

  rect(x: number, y: number, w: number, h: number, color: number, alpha: number) {
    this.shape('#white', x + w / 2, y + h / 2, w, h, color, alpha, false);
  }

  image(key: string, x: number, y: number, w: number, h: number, o?: DrawOpts) {
    const f = assets.frame(key);
    this.quad({ ...f, ax: 0, ay: 0 }, w / f.w, 0, 0, h / f.h, x, y, o, o?.lit ?? 0);
  }

  /** draws any shader over the picture so far (the ground); it can use `lights` and the light GLSL */
  custom(geometry: Geometry, shader: Shader, size?: number) {
    this.flush();
    this.renderer.encoder.draw({ geometry, shader, state: this.state, topology: 'triangle-list', size });
    this.stats.draws++;
  }

  flush() {
    if (!this.n) return;
    let g = this.pool[this.used];
    const bytes = this.n * 4 * FLOATS * 4;
    if (!g) {
      const buf = new Buffer({ data: new Float32Array(QUADS * 4 * FLOATS), usage: BufferUsage.VERTEX | BufferUsage.COPY_DST, label: 'batch' });
      const stride = FLOATS * 4;
      const geo = new Geometry({
        attributes: {
          aPos: { buffer: buf, format: 'float32x2', stride, offset: 0 },
          aUV: { buffer: buf, format: 'float32x2', stride, offset: 8 },
          aTint: { buffer: buf, format: 'unorm8x4', stride, offset: 16 },
          aMix: { buffer: buf, format: 'unorm8x4', stride, offset: 20 },
          aPar: { buffer: buf, format: 'float32x4', stride, offset: 24 },
          aAxis: { buffer: buf, format: 'float32x2', stride, offset: 40 },
        },
        indexBuffer: this.index,
      });
      g = this.pool[this.used] = { geo, buf };
    }
    (g.buf.data as Float32Array).set(this.f.subarray(0, bytes / 4));
    g.buf.update(bytes);
    this.used++;
    for (let i = 0; i < SLOTS; i++) {
      const p = this.slots[i] ?? this.slots[0];
      this.shader.resources[`uC${i}`] = p.c;
      this.shader.resources[`uN${i}`] = p.n ?? this.flat;
    }
    this.renderer.encoder.draw({ geometry: g.geo, shader: this.shader, state: this.state, topology: 'triangle-list', size: this.n * 6, start: 0 });
    this.stats.draws++;
    this.stats.quads += this.n;
    this.n = 0;
    this.slots = [];
    this.slotOf.clear();
  }

  end() {
    this.flush();
    this.post.run(this.env);
  }

  has(name: string) {
    return assets.has(name);
  }

  info(name: string): Sprite | null {
    return assets.has(name) ? assets.frame(name) : null;
  }
}
