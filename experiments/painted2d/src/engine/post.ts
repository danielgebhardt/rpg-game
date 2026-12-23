/** After the picture is drawn: bloom (two sizes), colour grading, vignette, grain, fades. */
import { Buffer, BufferUsage, Geometry, GlProgram, RenderTexture, Shader, State, UniformGroup, type TextureSource } from 'pixi.js';
import type { Env } from './api';
import type { PixiPainter } from './painter';

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUV;
uniform float uFlip;
void main() { vUV = aPos * 0.5 + 0.5; gl_Position = vec4(aPos.x, aPos.y * uFlip, 0.0, 1.0); }`;

const DOWN = `#version 300 es
precision mediump float;
in vec2 vUV; out vec4 finalColor;
uniform sampler2D uTex; uniform vec2 uStep; uniform float uCut;
void main() {
  vec3 c = texture(uTex, vUV + uStep * vec2(-1.0, -1.0)).rgb + texture(uTex, vUV + uStep * vec2(1.0, -1.0)).rgb
         + texture(uTex, vUV + uStep * vec2(-1.0, 1.0)).rgb + texture(uTex, vUV + uStep * vec2(1.0, 1.0)).rgb;
  c *= 0.25;
  float l = max(c.r, max(c.g, c.b));
  finalColor = vec4(c * smoothstep(uCut, uCut + 0.45, l + step(uCut, 0.0)), 1.0);
}`;

const BLUR = `#version 300 es
precision mediump float;
in vec2 vUV; out vec4 finalColor;
uniform sampler2D uTex; uniform vec2 uStep; uniform float uCut;
void main() {
  vec3 c = texture(uTex, vUV).rgb * 0.227 + uCut * 0.0;
  c += (texture(uTex, vUV + uStep * 1.385).rgb + texture(uTex, vUV - uStep * 1.385).rgb) * 0.316;
  c += (texture(uTex, vUV + uStep * 3.231).rgb + texture(uTex, vUV - uStep * 3.231).rgb) * 0.0705;
  finalColor = vec4(c, 1.0);
}`;

const FINAL = `#version 300 es
precision highp float;
in vec2 vUV; out vec4 finalColor;
uniform sampler2D uTex; uniform sampler2D uB1; uniform sampler2D uB2;
uniform vec3 uShadow; uniform vec3 uHigh; uniform vec3 uFadeC;
uniform vec4 uK; // bloom, vignette, grade, saturation
uniform vec4 uT; // time, fade, aspect
float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p + 19.19); return fract(p.x * p.y); }
void main() {
  vec3 c = texture(uTex, vUV).rgb;
  vec3 b = texture(uB1, vUV).rgb * 0.5 + texture(uB2, vUV).rgb * 0.75;
  b *= uK.x;
  c = c + b * (1.0 - clamp(c, 0.0, 1.0) * 0.8);
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, uK.w);
  vec3 g = mix(uShadow, uHigh, smoothstep(0.0, 0.85, l));
  // tint like a glaze: soft light toward the grade colours
  c = mix(c, (1.0 - 2.0 * g) * c * c + 2.0 * g * c, uK.z);
  vec2 q = (vUV - 0.5) * vec2(1.0, uT.z > 1.0 ? 1.0 : 1.0);
  float v = smoothstep(0.28, 0.95, length(q * vec2(1.05, 1.0)) * 1.28);
  c *= 1.0 - v * uK.y;
  // gentle shoulder so light never clips hard
  c = c / (1.0 + max(vec3(0.0), c - 0.8) * 0.6);
  c += (hash(gl_FragCoord.xy * 0.013 + fract(uT.x) * 7.0) - 0.5) * 0.022;
  finalColor = vec4(mix(c, uFadeC, uT.y), 1.0);
}`;

const col = (c: number) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];

interface Pass { shader: Shader; u: UniformGroup }

export class Post {
  private geo: Geometry;
  private state = new State();
  private a1!: RenderTexture;
  private b1!: RenderTexture;
  private a2!: RenderTexture;
  private b2!: RenderTexture;
  private down: Pass;
  private blur: Pass;
  private last: Pass;

  constructor(private p: PixiPainter) {
    this.geo = new Geometry({
      attributes: { aPos: { buffer: new Buffer({ data: new Float32Array([-1, -1, 3, -1, -1, 3]), usage: BufferUsage.VERTEX }), format: 'float32x2' } },
    });
    this.state.blend = false;
    this.state.culling = false;
    const simple = (frag: string, name: string): Pass => {
      const u = new UniformGroup({ uStep: { value: new Float32Array(2), type: 'vec2<f32>' }, uCut: { value: 0, type: 'f32' }, uFlip: { value: 1, type: 'f32' } });
      return { u, shader: new Shader({ glProgram: GlProgram.from({ vertex: VERT, fragment: frag, name }), resources: { u, uTex: p.renderer ? EMPTY(p) : null } }) };
    };
    this.down = simple(DOWN, 'down');
    this.blur = simple(BLUR, 'blur');
    const u = new UniformGroup({
      uShadow: { value: new Float32Array(3), type: 'vec3<f32>' },
      uHigh: { value: new Float32Array(3), type: 'vec3<f32>' },
      uFadeC: { value: new Float32Array(3), type: 'vec3<f32>' },
      uK: { value: new Float32Array(4), type: 'vec4<f32>' },
      uT: { value: new Float32Array(4), type: 'vec4<f32>' },
      uFlip: { value: -1, type: 'f32' },
    });
    const e = EMPTY(p);
    this.last = { u, shader: new Shader({ glProgram: GlProgram.from({ vertex: VERT, fragment: FINAL, name: 'final' }), resources: { u, uTex: e, uB1: e, uB2: e } }) };
  }

  resize(w: number, h: number) {
    for (const t of [this.a1, this.b1, this.a2, this.b2]) t?.destroy(true);
    const mk = (k: number) => RenderTexture.create({ width: Math.max(4, Math.round(w / k)), height: Math.max(4, Math.round(h / k)), resolution: 1, scaleMode: 'linear' });
    this.a1 = mk(4);
    this.b1 = mk(4);
    this.a2 = mk(16);
    this.b2 = mk(16);
  }

  private pass(ps: Pass, from: TextureSource, to: RenderTexture, sx: number, sy: number, cut: number) {
    (ps.u.uniforms.uStep as Float32Array).set([sx, sy]);
    ps.u.uniforms.uCut = cut;
    ps.u.update();
    ps.shader.resources.uTex = from;
    const r = this.p.renderer;
    r.renderTarget.bind({ target: to, clear: false });
    r.encoder.draw({ geometry: this.geo, shader: ps.shader, state: this.state, topology: 'triangle-list', size: 3 });
  }

  run(env: Env) {
    const { a1, b1, a2, b2 } = this;
    const src = this.p.scene;
    if (env.bloom > 0.01) {
      this.pass(this.down, src.source, a1, 1 / src.width, 1 / src.height, env.bloomAt ?? 0.5);
      this.pass(this.blur, a1.source, b1, 1.2 / a1.width, 0, 0);
      this.pass(this.blur, b1.source, a1, 0, 1.2 / a1.height, 0);
      this.pass(this.down, a1.source, b2, 1 / a1.width, 1 / a1.height, 0);
      this.pass(this.blur, b2.source, a2, 1.3 / a2.width, 0, 0);
      this.pass(this.blur, a2.source, b2, 0, 1.3 / a2.height, 0);
    }
    const u = this.last.u.uniforms as Record<string, Float32Array>;
    u.uShadow.set(col(env.shadowTint));
    u.uHigh.set(col(env.lightTint));
    u.uFadeC.set(col(env.fadeColor));
    u.uK.set([env.bloom > 0.01 ? env.bloom : 0, env.vignette, env.gradeK, env.saturation]);
    u.uT.set([this.p.time, env.fade, this.p.W / this.p.H, 0]);
    this.last.u.update();
    const s = this.last.shader;
    s.resources.uTex = src.source;
    s.resources.uB1 = a1.source;
    s.resources.uB2 = b2.source;
    const r = this.p.renderer;
    r.renderTarget.bind({ target: r.view.renderTarget, clear: false });
    r.encoder.draw({ geometry: this.geo, shader: s, state: this.state, topology: 'triangle-list', size: 3 });
  }
}

let empty: TextureSource | null = null;
function EMPTY(p: PixiPainter): TextureSource {
  return (empty ??= RenderTexture.create({ width: 4, height: 4 }).source) ?? p.scene.source;
}
