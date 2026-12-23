/**
 * What the materials of a place add to Babylon's own: leaves that sway, a see-through opening around the party when something stands
 * between it and the camera, and rock on the steep sides of the land.
 */
import { MaterialPluginBase } from '@babylonjs/core';
import { B, scene } from '../engine';
import { clock } from '../clock';

/** The opening around the party: a point at chest height, and its radius (0 = none). */
export const hole = { x: 0, y: 0, z: 0, r: 0 };

interface Opts {
  wind?: number;
  /** may be cut away in front of the party (default true) */
  cut?: boolean;
  /** rock drawn on steep parts */
  rock?: { tex: B.BaseTexture; color: B.Color3; top: B.Color3; high: number; /** the painted ground under it gives the rock's colour */ own?: boolean };
}

class PlacePlugin extends MaterialPluginBase {
  private o: Opts;
  constructor(mat: B.Material, o: Opts) {
    // added by hand once the options are in place: Babylon asks for the shader code while adding it
    super(mat, 'Place', 200, { DSROCK: false }, false);
    this.o = o;
    this._pluginManager._addPlugin(this);
    this._enable(true);
  }
  override getClassName() {
    return 'PlacePlugin';
  }
  override isCompatible() {
    return true;
  }
  override prepareDefines(d: B.MaterialDefines) {
    (d as unknown as Record<string, boolean>).DSROCK = !!this.o.rock;
  }
  override getSamplers(s: string[]) {
    if (this.o.rock) s.push('dsRock');
  }
  override getUniforms() {
    return {
      ubo: [
        { name: 'dsHole', size: 4, type: 'vec4' },
        { name: 'dsWind', size: 4, type: 'vec4' },
        { name: 'dsRockC', size: 4, type: 'vec4' },
        { name: 'dsRockT', size: 4, type: 'vec4' },
      ],
      vertex: 'uniform vec4 dsWind;',
      fragment: 'uniform vec4 dsHole;uniform vec4 dsRockC;uniform vec4 dsRockT;',
    };
  }
  override bindForSubMesh(u: B.UniformBuffer) {
    u.updateFloat4('dsHole', hole.x, hole.y, hole.z, this.o.cut === false ? 0 : hole.r);
    u.updateFloat4('dsWind', this.o.wind ?? 0, clock.now / 1000, 0, 0);
    const r = this.o.rock;
    if (r) {
      u.updateFloat4('dsRockC', r.color.r, r.color.g, r.color.b, r.high);
      u.updateFloat4('dsRockT', r.top.r, r.top.g, r.top.b, r.own ? 0 : 1);
      u.setTexture('dsRock', r.tex);
    }
  }
  override getCustomCode(type: string): Record<string, string> | null {
    if (type === 'vertex')
      return this.o.wind
        ? {
            CUSTOM_VERTEX_UPDATE_WORLDPOS: `float dsw=dsWind.x*max(0.,worldPos.y-finalWorld[3].y);
worldPos.x+=(sin(dsWind.y*1.6+worldPos.x*.55+worldPos.z*.4)+.4*sin(dsWind.y*4.3+worldPos.z*2.+worldPos.x))*dsw;worldPos.z+=sin(dsWind.y*1.2+worldPos.x*.7)*dsw*.5;`,
          }
        : {};
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: this.o.rock ? 'uniform sampler2D dsRock;' : '',
      CUSTOM_FRAGMENT_MAIN_BEGIN: `if(dsHole.w>0.&&vPositionW.y>dsHole.y-.35){vec3 dsa=vPositionW-vEyePosition.xyz;vec3 dsb=dsHole.xyz-vEyePosition.xyz;float dsh=dot(dsa,dsb)/dot(dsb,dsb);
if(dsh<.975){float dsd=length((dsa-dsb*dsh)*vec3(1.,.8,1.));float dsn=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(smoothstep(dsHole.w*.5,dsHole.w,dsd)<dsn*.98+.01)discard;}}`,
      ...(this.o.rock
        ? {
            CUSTOM_FRAGMENT_UPDATE_DIFFUSE: `{float dsl=dot(baseColor.rgb,vec3(.33));vec3 dsnn=normalize(vNormalW);float dss=smoothstep(.86,.62,dsnn.y);vec3 dsp=vPositionW*.42;
if(dss>0.){vec3 dsc=mix(texture2D(dsRock,dsp.xy).rgb,texture2D(dsRock,dsp.zy+.37).rgb,smoothstep(.35,.65,abs(dsnn.x)/(abs(dsnn.x)+abs(dsnn.z)+.001)));
float dsg=mix(.62,1.12,smoothstep(0.,dsRockC.w,vPositionW.y));vec3 dsk=mix(baseColor.rgb*2.3,dsRockC.rgb,dsRockT.a);baseColor.rgb=mix(baseColor.rgb,dsc*dsk*dsg,dss);}
if(dsRockT.a>.5){float dsm=smoothstep(.03,.2,vPositionW.y/dsRockC.w)*(1.-dss);baseColor.rgb=mix(baseColor.rgb,texture2D(dsRock,dsp.xz).rgb*dsRockC.rgb*.62,dsm);}
float dst=smoothstep(dsRockC.w*.55,dsRockC.w*.85,vPositionW.y)*(1.-dss);if(dsRockT.a<.5)dst*=smoothstep(.12,.26,dsl);baseColor.rgb=mix(baseColor.rgb,mix(vec3(1.),texture2D(dsRock,dsp.xz).rgb,dsRockT.a)*dsRockT.rgb,dst);}`,
          }
        : {}),
    };
  }
}

const cache = new Map<string, B.StandardMaterial>();
/** A place's own version of a material (shared by everything that uses it). */
export function placeMat(m: B.StandardMaterial, o: Opts & { glow?: number } = {}): B.StandardMaterial {
  const key = `${m.uniqueId}|${o.wind ?? 0}|${o.cut ?? ''}|${o.glow ?? ''}`;
  let p = cache.get(key);
  if (!p) {
    p = m.clone(m.name + '*') as B.StandardMaterial;
    // clones of textures are copies on the card (and empty ones, if they were drawn): use the originals
    for (const t of ['diffuseTexture', 'emissiveTexture'] as const) {
      const c = p[t];
      if (c && c !== m[t]) c.dispose();
      p[t] = m[t];
    }
    if (o.glow !== undefined) p.emissiveColor = B.Color3.FromInts((o.glow >> 16) & 255, (o.glow >> 8) & 255, o.glow & 255);
    new PlacePlugin(p, o);
    cache.set(key, p);
  }
  return p;
}
/** Adds the plugin to a material made for one place only. */
export const addPlace = (m: B.StandardMaterial, o: Opts) => void new PlacePlugin(m, o);

// ------------------------------------------------------------------ water and lava

B.Effect.ShadersStore.dsliquidVertexShader = `precision highp float;attribute vec3 position;uniform mat4 world;uniform mat4 viewProjection;uniform mat4 view;varying vec3 p;varying float fz;void main(){vec4 w=world*vec4(position,1.);p=w.xyz;fz=(view*w).z;gl_Position=viewProjection*w;}`;
B.Effect.ShadersStore.dsliquidFragmentShader = `precision highp float;varying vec3 p;varying float fz;uniform float time;uniform vec4 area;uniform vec3 deep;uniform vec3 shallow;uniform vec3 foam;uniform vec3 fogc;uniform vec2 fog;uniform vec4 kind;uniform vec3 light;uniform sampler2D shore;uniform vec4 lampP;uniform vec3 lampC;
float h(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float cell(vec2 q){vec2 i=floor(q),f=fract(q);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=vec2(h(i+g),h(i+g+31.7));o=.5+.42*sin(time*.9+6.28*o);float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
void main(){vec2 q=p.xz;float s=texture2D(shore,vec2((q.x-area.x)/area.z,1.-(area.y-q.y)/area.w)).r;
vec2 w=q+vec2(n(q*1.3+time*.25),n(q*1.3-time*.2+9.))*.5;float c=cell(w*kind.y);
vec3 col;float a=1.;
if(kind.x<.5){float d=smoothstep(.02,.75,s);col=mix(shallow,deep,d);col+=light*smoothstep(.1,.0,c)*mix(.30,.10,d);
float big=n(q*.35+time*.08);col*=.88+.24*big;
float sp=smoothstep(.75,.95,n(q*4.+vec2(time*1.3,time*.6)))*smoothstep(.6,.9,n(q*1.1-time*.3));col+=light*sp*.5;
float edge=s+.05*sin(time*1.4+q.x*1.7+q.y*2.3)+.10*(n(q*3.+time*.4)-.5);float fo=smoothstep(.20,.13,edge)+smoothstep(.035,.0,abs(edge-.31))*.55;col=mix(col,foam*(light*.55+.45),clamp(fo,0.,1.)*kind.z);
float ld=length(p-lampP.xyz);col+=lampC*lampP.w*.18/(1.+ld*ld*.35)*(1.+3.*smoothstep(.12,.0,c));
}else{float m=n(q*1.1+vec2(time*.10,-time*.07))*.6+n(q*2.7-time*.13)*.4;float cr=smoothstep(.02,.30,c)*smoothstep(.30,.62,m);col=mix(vec3(1.02,.66,.2),vec3(.86,.25,.05),smoothstep(.2,.75,m));col=mix(col,vec3(.16,.05,.05),cr*.88);col+=vec3(.3,.2,.05)*smoothstep(.16,.02,s);}
float f=clamp((fz-fog.x)/(fog.y-fog.x),0.,1.);col=mix(col,fogc,f);gl_FragColor=vec4(col*col,a);}`;

export interface Liquid {
  kind: 'water' | 'lava';
  deep: number;
  shallow: number;
  foam?: number;
  foamy?: number;
}
export function liquidMat(l: Liquid, shore: B.BaseTexture, area: [number, number, number, number]) {
  const m = new B.ShaderMaterial('liquid', scene, 'dsliquid', { attributes: ['position'], uniforms: ['world', 'view', 'viewProjection', 'time', 'area', 'deep', 'shallow', 'foam', 'fogc', 'fog', 'kind', 'light', 'lampP', 'lampC'], samplers: ['shore'] });
  const c = (v: number) => B.Color3.FromInts((v >> 16) & 255, (v >> 8) & 255, v & 255);
  m.setTexture('shore', shore);
  m.setVector4('area', new B.Vector4(...area));
  m.setColor3('deep', c(l.deep));
  m.setColor3('shallow', c(l.shallow));
  m.setColor3('foam', c(l.foam ?? 0xffffff));
  m.setVector4('kind', new B.Vector4(l.kind === 'lava' ? 1 : 0, l.kind === 'lava' ? 0.8 : 1.15, l.foamy ?? 1, 0));
  m.onBindObservable.add(() => {
    const e = m.getEffect();
    e.setFloat('time', clock.now / 1000);
    e.setColor3('fogc', scene.fogColor);
    e.setFloat2('fog', scene.fogStart, scene.fogEnd);
    const s = scene.getLightByName('sun')!;
    const k = scene.getLightByName('sky') as B.HemisphericLight;
    e.setFloat3('light', Math.min(1.1, s.diffuse.r * s.intensity * 0.35 + k.diffuse.r * k.intensity * 0.3), Math.min(1.1, s.diffuse.g * s.intensity * 0.35 + k.diffuse.g * k.intensity * 0.3), Math.min(1.1, s.diffuse.b * s.intensity * 0.35 + k.diffuse.b * k.intensity * 0.3));
    const p = scene.getLightByName('lamp0') as B.PointLight;
    e.setFloat4('lampP', p.position.x, p.position.y, p.position.z, p.intensity);
    e.setColor3('lampC', p.diffuse);
  });
  m.backFaceCulling = false;
  return m;
}
