/** Shader extras shared by every lit material: drifting cloud shade, wind, and a dithered window so nothing hides the party. */
import * as THREE from 'three';

export const U = {
  uTime: { value: 0 },
  /** the leader's position (chest height) */
  uFocus: { value: new THREE.Vector3() },
  /** 0 = off */
  uFadeR: { value: 1.5 },
  uCloud: { value: 0 },
  uWind: { value: 1 },
  /** night lies east of this column (Mood.nightX); far away = nowhere */
  uNightX: { value: 1e6 },
};

/** how much of the night lies at world x: soft over about two tiles, with a wavering border */
export const NIGHT_AT = `float nightAt(vec3 w){ return smoothstep(-1.0, 1.0, w.x - uNightX + 0.35 * sin(w.z * 0.9) + 0.2 * sin(w.z * 2.3 + 1.0)); }`;
/** three's lights, noting how much came from lamps before the sun is added */
const SUN = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )';
const LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace(SUN, `vec3 lampLit = reflectedLight.directDiffuse;\n${SUN}`);
/** then: sun and sky fade past the border, and lamps stay as bright as they were */
export const NIGHTFALL = `if (uNightX < 1e5) {
          float nk = nightAt(vW);
          vec3 lampOnly = min(lampLit, reflectedLight.directDiffuse);
          reflectedLight.directDiffuse = lampOnly + (reflectedLight.directDiffuse - lampOnly) * mix(vec3(1.0), vec3(0.10, 0.16, 0.36), nk);
          reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(0.30, 0.40, 0.72), nk);
        }`;

export interface PatchOpts {
  /** 'leaf': sways in a treetop; 'tuft': bends from its root (uses the vertex colour's alpha-free `aSway`) */
  wind?: 'leaf' | 'tuft';
  /** cut away in front of the party */
  fade?: boolean;
  /** normals point up instead of out of the card, so grass is lit like the ground under it */
  upNormal?: boolean;
}

export function patch<T extends THREE.Material>(m: T, o: PatchOpts = {}): T {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform float uTime; uniform float uWind;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        ${
          o.wind
            ? `{
          #ifdef USE_INSTANCING
          vec3 wp = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
          #else
          vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
          #endif
          float gust = sin(uTime * 0.7 + wp.x * 0.25 + wp.z * 0.18) * 0.5 + 0.5;
          ${
            o.wind === 'tuft'
              ? `float k = (1.0 - uv.y) * (0.05 + 0.12 * gust) * uWind;
                 transformed.x += sin(uTime * 2.1 + wp.x * 1.7 + wp.z * 1.3) * k;`
              : `float k = (0.018 + 0.03 * gust) * smoothstep(0.4, 2.0, wp.y) * uWind;
                 transformed.x += sin(uTime * 1.7 + wp.x * 2.1 + wp.y * 1.9) * k;
                 transformed.y += sin(uTime * 2.3 + wp.z * 2.4 + wp.x) * k * 0.6;`
          }
        }`
            : ''
        }`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        {
          vec4 wq = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
          wq = instanceMatrix * wq;
          #endif
          vW = (modelMatrix * wq).xyz;
        }`,
      );
    if (o.upNormal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vW; uniform float uTime; uniform vec3 uFocus; uniform float uFadeR; uniform float uCloud; uniform float uNightX;
        ${NIGHT_AT}
        float cHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float cNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(cHash(i), cHash(i+vec2(1,0)), f.x), mix(cHash(i+vec2(0,1)), cHash(i+vec2(1,1)), f.x), f.y); }`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        ${
          o.fade
            ? `if (uFadeR > 0.0) {
          vec3 dir = normalize(uFocus - cameraPosition);
          vec3 rel = vW - cameraPosition;
          float along = dot(rel, dir);
          float ahead = length(uFocus - cameraPosition) - along;
          float off = length(rel - dir * along);
          float k = smoothstep(uFadeR, uFadeR * 0.55, off) * smoothstep(0.55, 1.1, ahead);
          float d = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
          if (k * 0.93 > d) discard;
        }`
            : ''
        }`,
      )
      .replace('#include <lights_fragment_begin>', LIGHTS)
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        #if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
        { // right beside a lamp, pale things (snow, plaster) keep their texture instead of burning out
          float hot = max(max(lampLit.r, lampLit.g), lampLit.b);
          if (hot > 0.9) reflectedLight.directDiffuse -= lampLit * (1.0 - (0.9 + (hot - 0.9) / (1.0 + (hot - 0.9) * 1.6)) / hot);
        }
        #endif
        ${NIGHTFALL}
        if (uCloud > 0.0) {
          vec2 cp = vW.xz * 0.075 + vec2(uTime * 0.035, uTime * 0.018);
          float c = cNoise(cp) * 0.65 + cNoise(cp * 2.3 + 7.0) * 0.35;
          reflectedLight.directDiffuse *= 1.0 - uCloud * smoothstep(0.48, 0.68, c);
        }`,
      );
  };
  m.customProgramCacheKey = () => JSON.stringify(o);
  return m;
}
