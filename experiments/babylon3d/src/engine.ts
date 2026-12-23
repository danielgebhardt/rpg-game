/**
 * The Babylon engine and the one scene everything lives in: camera, sun, shadows, fog, sky and post-processing.
 * The world map and the battlefield are different sets of meshes under different roots in this scene (`stage`), each with a `Mood`
 * (light, fog, sky, colour), so models and materials are shared between them.
 *
 * Units: one map tile is 1. x runs right (east), z runs up the screen (north, so map row y is at z = -y), y is height.
 */
import * as B from '@babylonjs/core';
import { advance, clamp, clock, lerp } from './clock';

export { B };

const canvas = document.getElementById('view') as HTMLCanvasElement;
export const engine = new B.Engine(canvas, false, { preserveDrawingBuffer: new URLSearchParams(location.search).has('manual'), stencil: false, powerPreference: 'high-performance', antialias: false }, false);
engine.enableOfflineSupport = false;
export const scene = new B.Scene(engine);
scene.skipPointerMovePicking = true;
scene.autoClear = true;
scene.ambientColor = new B.Color3(1, 1, 1);
scene.fogMode = B.Scene.FOGMODE_LINEAR;

export const camera = new B.FreeCamera('cam', new B.Vector3(0, 10, -10), scene);
camera.minZ = 0.3;
camera.maxZ = 220;
camera.fov = 0.6;
camera.inputs.clear();

export const hex = (c: number) => new B.Color3(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);
export const V = (x = 0, y = 0, z = 0) => new B.Vector3(x, y, z);

// ------------------------------------------------------------------ quality

export type Quality = 'high' | 'medium' | 'low';
const QKEY = 'dawnshard-babylon3d.quality';
/** 'auto' starts high and steps down if the phone can't keep up. */
export const quality: { mode: Quality | 'auto'; now: Quality } = { mode: 'auto', now: 'high' };
try {
  const q = localStorage.getItem(QKEY) as Quality | null;
  if (q) quality.mode = q;
} catch {
  /* blocked storage: keep auto */
}
if (quality.mode !== 'auto') quality.now = quality.mode;
else
  try {
    // what auto settled on last time, so that a slower phone doesn't stutter at every start
    const q = localStorage.getItem(QKEY + '.auto') as Quality | null;
    if (q === 'medium' || q === 'low') quality.now = q;
  } catch {
    /* start high */
  }

// ------------------------------------------------------------------ light

export const sky = new B.HemisphericLight('sky', V(0, 1, 0), scene);
export const sun = new B.DirectionalLight('sun', V(-0.5, -1, 0.4), scene);
sun.autoUpdateExtends = false;
sun.autoCalcShadowZBounds = false;
export const shadows = new B.ShadowGenerator(2048, sun);
shadows.usePercentageCloserFiltering = true;
shadows.filteringQuality = B.ShadowGenerator.QUALITY_MEDIUM;
shadows.bias = 0.004;
shadows.normalBias = 0.02;
shadows.transparencyShadow = true;
shadows.enableSoftTransparentShadow = false;

// Only what can throw a shadow into view is drawn into the shadow map: Babylon itself would draw every caster of the whole map.
const cast: B.AbstractMesh[] = [];
shadows.getShadowMap()!.getCustomRenderList = (_, list) => {
  cast.length = 0;
  const wide = isTall() ? 8.5 * (shadowSpan / baseSpan) : shadowSpan;
  const d = sun.direction;
  for (const m of list ?? []) {
    if (!m.isEnabled()) continue;
    const s = m.getBoundingInfo().boundingSphere;
    const c = s.centerWorld;
    // where its middle falls on the ground, along the light
    const k = c.y / Math.max(0.2, -d.y);
    const r = s.radiusWorld;
    if (Math.abs(c.x + d.x * k - focus.x) < wide + r && Math.abs(c.z + d.z * k - focus.z) < shadowSpan + 1 + r) cast.push(m);
  }
  return cast;
};

/** A few coloured lamps (torches, spells) that move to wherever they matter most; see `lamps`. */
const POINTS = 3;
const points = Array.from({ length: POINTS }, (_, i) => {
  const l = new B.PointLight('lamp' + i, V(0, -50, 0), scene);
  l.intensity = 0;
  l.range = 7;
  return l;
});
export interface Lamp {
  pos: B.Vector3;
  color: B.Color3;
  power: number;
  range: number;
  flicker?: number;
}
export const lamps = new Set<Lamp>();

/** Where the action is: shadows and lamps are worked out around this point. */
export const focus = V();
let shadowSpan = 13;
let baseSpan = 13;
let baseFog: [number, number] = [30, 90];
/** The view pulled back (or closer): shadows reach further with it, and the fog starts as much later as the camera stands back. */
export function pullBack(zoom: number, extra: number) {
  shadowSpan = baseSpan * Math.max(1, zoom);
  scene.fogStart = baseFog[0] + extra;
  scene.fogEnd = baseFog[1] + extra;
}

function placeLight() {
  sun.position.copyFrom(focus).subtractInPlace(sun.direction.normalizeToNew().scale(40));
  sun.orthoLeft = -shadowSpan;
  sun.orthoRight = shadowSpan;
  sun.orthoTop = shadowSpan;
  sun.orthoBottom = -shadowSpan;
  sun.shadowMinZ = 5;
  sun.shadowMaxZ = 75;
  const near = [...lamps].sort((a, b) => B.Vector3.DistanceSquared(a.pos, focus) - a.power - (B.Vector3.DistanceSquared(b.pos, focus) - b.power));
  points.forEach((l, i) => {
    const s = near[i];
    if (!s) {
      l.intensity = 0;
      return;
    }
    l.position.copyFrom(s.pos);
    l.diffuse = s.color;
    l.specular = s.color.scale(0.3);
    l.range = s.range;
    const f = s.flicker ?? 0;
    const t = clock.now / 1000 + s.pos.x * 3;
    l.intensity = s.power * (1 + f * (Math.sin(t * 9) * 0.5 + Math.sin(t * 23.7) * 0.5));
  });
}

// ------------------------------------------------------------------ sky dome

B.Effect.ShadersStore.skyVertexShader = `precision highp float;attribute vec3 position;uniform mat4 worldViewProjection;varying vec3 d;void main(){d=position;gl_Position=worldViewProjection*vec4(position,1.);}`;
B.Effect.ShadersStore.skyFragmentShader = `precision highp float;varying vec3 d;uniform vec3 top;uniform vec3 mid;uniform vec3 low;uniform vec3 sunc;uniform vec3 sund;uniform float stars;uniform float clouds;uniform float time;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.1+7.;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(mid,top,smoothstep(0.,.55,y));c=mix(low,c,smoothstep(-.12,.12,y));
float s=max(dot(v,-sund),0.);c+=sunc*(pow(s,900.)*3.+pow(s,24.)*.28+pow(s,4.)*.08);
if(clouds>0.&&y>.0){vec2 p=v.xz/(y+.18)*1.3+time*.006;float f=smoothstep(.5,.85,fbm(p));vec3 cc=mix(mix(mid,vec3(1.),.75),mix(low,vec3(1.),.35),smoothstep(.55,.9,fbm(p+.13)));c=mix(c,cc,f*clouds*smoothstep(.02,.25,y));}
if(stars>0.){vec2 g=v.xz/(abs(y)+.35)*60.;vec2 i=floor(g);float r=h(i);vec2 o=fract(g)-.5;float tw=.6+.4*sin(time*2.+r*60.);c+=stars*step(.965,r)*smoothstep(.32,.0,length(o))*tw*smoothstep(-.05,.2,y);}
gl_FragColor=vec4(c*c,1.);}`;
const skyMat = new B.ShaderMaterial('sky', scene, 'sky', { attributes: ['position'], uniforms: ['worldViewProjection', 'top', 'mid', 'low', 'sunc', 'sund', 'stars', 'clouds', 'time'] });
skyMat.backFaceCulling = false;
skyMat.disableDepthWrite = true;
export const dome = B.MeshBuilder.CreateSphere('dome', { diameter: 380, segments: 24 }, scene);
dome.material = skyMat;
dome.infiniteDistance = true;
dome.applyFog = false;
dome.isPickable = false;
dome.renderingGroupId = 0;
dome.alphaIndex = -1000;

// ------------------------------------------------------------------ moods

/** The light, air and colour of a place. Colours are 0xrrggbb. */
export interface Mood {
  sun: number;
  sunPower: number;
  /** direction the light travels */
  sunDir?: [number, number, number];
  sky: number;
  ground: number;
  ambient: number;
  fog: number;
  fogNear: number;
  fogFar: number;
  /** sky dome: zenith, horizon, below; omit for a plain dark void of the fog colour */
  dome?: [number, number, number];
  stars?: number;
  clouds?: number;
  exposure?: number;
  contrast?: number;
  bloom?: number;
  vignette?: number;
  saturation?: number;
  /** half the width of the area with shadows */
  shadowSpan?: number;
  shadowDark?: number;
}

export const pipeline = new B.DefaultRenderingPipeline('post', true, scene, [camera]);
pipeline.samples = 1;
pipeline.fxaaEnabled = true;
pipeline.bloomEnabled = true;
pipeline.bloomKernel = 56;
pipeline.bloomScale = 0.4;
pipeline.imageProcessingEnabled = true;
const ip = pipeline.imageProcessing;
ip.toneMappingEnabled = true;
ip.toneMappingType = B.ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL;
ip.vignetteEnabled = true;
ip.vignetteBlendMode = B.ImageProcessingConfiguration.VIGNETTEMODE_MULTIPLY;
ip.vignetteStretch = 0.4;
const curves = new B.ColorCurves();
ip.colorCurves = curves;
ip.colorCurvesEnabled = true;

export let mood: Mood;
export function setMood(m: Mood) {
  mood = m;
  sun.diffuse = hex(m.sun);
  sun.specular = hex(m.sun).scale(0.4);
  sun.intensity = m.sunPower;
  sun.direction = B.Vector3.FromArray(m.sunDir ?? [-0.55, -1, 0.45]).normalize();
  sky.diffuse = hex(m.sky);
  sky.groundColor = hex(m.ground);
  sky.specular = B.Color3.Black();
  sky.intensity = m.ambient;
  shadows.setDarkness(m.shadowDark ?? 0.25);
  shadowSpan = baseSpan = m.shadowSpan ?? 13;
  // fog is mixed in before the picture is graded, in linear light
  scene.fogColor = hex(m.fog);
  baseFog = [m.fogNear, m.fogFar];
  scene.fogStart = m.fogNear;
  scene.fogEnd = m.fogFar;
  scene.clearColor = hex(m.fog).toLinearSpace().toColor4(1);
  dome.setEnabled(!!m.dome);
  if (m.dome) {
    skyMat.setColor3('top', hex(m.dome[0]));
    skyMat.setColor3('mid', hex(m.dome[1]));
    skyMat.setColor3('low', hex(m.dome[2]));
    skyMat.setColor3('sunc', hex(m.sun));
    skyMat.setVector3('sund', sun.direction);
    skyMat.setFloat('stars', m.stars ?? 0);
    skyMat.setFloat('clouds', m.clouds ?? 0);
  }
  ip.exposure = m.exposure ?? 1.1;
  ip.contrast = m.contrast ?? 1.15;
  ip.vignetteWeight = m.vignette ?? 2.2;
  curves.globalSaturation = (m.saturation ?? 0) as number;
  pipeline.bloomWeight = m.bloom ?? 0.3;
  pipeline.bloomThreshold = 0.7;
}

// ------------------------------------------------------------------ camera shake and size

let shakeT = 0;
let shakeMs = 1;
let shakePower = 0;
export function shake(power = 0.12, ms = 300) {
  shakeT = shakeMs = ms;
  shakePower = power;
}

export const isTall = () => canvas.clientHeight > canvas.clientWidth;

function pixelRatio() {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  return Math.min(dpr, { high: 2, medium: 1.4, low: 1 }[quality.now]);
}
export function applyQuality(q: Quality) {
  quality.now = q;
  engine.setHardwareScalingLevel(1 / pixelRatio());
  pipeline.bloomEnabled = q !== 'low';
  // the shadow map is half the work of a frame: every other frame is enough once the phone struggles
  shadows.getShadowMap()!.refreshRate = q === 'high' ? 1 : 2;
  shadows.filteringQuality = q === 'high' ? B.ShadowGenerator.QUALITY_MEDIUM : B.ShadowGenerator.QUALITY_LOW;
  engine.resize();
}
export function setQuality(m: Quality | 'auto') {
  quality.mode = m;
  try {
    if (m === 'auto') {
      localStorage.removeItem(QKEY);
      localStorage.removeItem(QKEY + '.auto');
    }
    else localStorage.setItem(QKEY, m);
  } catch {
    /* storage blocked */
  }
  applyQuality(m === 'auto' ? 'high' : m);
  slow = 0;
}
window.addEventListener('resize', () => applyQuality(quality.now));

// ------------------------------------------------------------------ the loop

let slow = 0;
let settle = 0;
/** Call when a place has just been built: the first frames compile shaders, so they say nothing about speed. */
export const warmUp = () => (settle = clock.now + 4000);
function watchSpeed(dt: number) {
  if (quality.mode !== 'auto' || quality.now === 'low' || clock.now < settle || document.hidden) return;
  slow = clamp(slow + (dt > 36 ? 1 : -0.5), 0, 200);
  if (slow > 90) {
    slow = 0;
    settle = clock.now + 3000;
    applyQuality(quality.now === 'high' ? 'medium' : 'low');
    try {
      localStorage.setItem(QKEY + '.auto', quality.now);
    } catch {
      /* storage blocked */
    }
  }
}

/** Set by the test hook to draw only when asked. */
export const loop = { manual: false };

const base = V();
export function frame(dt: number) {
  advance(dt * clock.speed);
  skyMat.setFloat('time', clock.now / 1000);
  placeLight();
  base.copyFrom(camera.position);
  if (shakeT > 0) {
    shakeT -= dt;
    const p = shakePower * Math.max(0, shakeT / shakeMs);
    camera.position.addInPlaceFromFloats(lerp(-p, p, Math.random()), lerp(-p, p, Math.random()), 0);
  }
  scene.render();
  camera.position.copyFrom(base);
}

export function startLoop() {
  applyQuality(quality.now);
  let last = performance.now();
  engine.runRenderLoop(() => {
    const now = performance.now();
    const dt = Math.min(100, now - last);
    last = now;
    if (loop.manual) return;
    watchSpeed(dt);
    frame(dt);
  });
}

/** World point to CSS pixels on the page (and whether it is in front of the camera). */
export function toScreen(p: B.Vector3) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const q = B.Vector3.Project(p, B.Matrix.Identity(), scene.getTransformMatrix(), new B.Viewport(0, 0, w, h));
  return { x: q.x, y: q.y, ok: q.z > 0 && q.z < 1 };
}
/** The point where a tap at CSS pixels (x, y) meets the ground plane at height `y0`. */
export function toGround(x: number, y: number, y0 = 0): B.Vector3 | null {
  const r = scene.createPickingRay((x / canvas.clientWidth) * engine.getRenderWidth() * engine.getHardwareScalingLevel(), (y / canvas.clientHeight) * engine.getRenderHeight() * engine.getHardwareScalingLevel(), B.Matrix.Identity(), camera);
  if (Math.abs(r.direction.y) < 1e-4) return null;
  const t = (y0 - r.origin.y) / r.direction.y;
  return t > 0 ? r.origin.add(r.direction.scale(t)) : null;
}
