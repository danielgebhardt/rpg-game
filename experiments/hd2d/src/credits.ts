/** The end of the story: the party walks the long road toward the sunrise while the credits climb past. The words come from core/game/credits.ts. */
import * as THREE from 'three';
import { playMusic, sfx } from '../core/game/audio';
import { creditLines } from '../core/game/credits';
import type { GameState } from '../core/game/state';
import { CLASSES } from '../core/data/classes';
import { MAPS, type MapDef } from '../core/data/maps';
import { GAME_NAME } from '../core/name';
import { Anim } from './anim';
import { person, WALK } from './cast';
import { Fx } from './fx';
import { Diorama } from './gfx/diorama';
import { U } from './gfx/patch';
import { Sprite3D } from './gfx/sprite';
import { DAY, type Mood, type Stage } from './gfx/stage';
import { fmtTime } from './ui/fieldmenu';
import { h, leave, type UI } from './ui/ui';

/** how fast the roll climbs, and how much faster while a finger is down (CSS pixels a second) */
const SPEED = 33;
const FAST = 230;
const W = 100;
const FROM = 13;
const TO = 86;
const ROAD = 8.5;

/** The road: woods, farms with their lamps lit, a pond, then open country. */
function road(): string[] {
  const g = Array.from({ length: 13 }, () => Array.from({ length: W }, () => '.'));
  const r = (x: number, y: number) => {
    const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  for (let y = 0; y < 13; y++)
    for (let x = 0; x < W; x++) {
      const v = r(x, y);
      const open = x > 74 ? 0.25 : 1;
      if (y < 2) g[y][x] = v < 0.62 * open ? 'T' : v < 0.85 * open ? 'P' : '.';
      else if (y < 5) g[y][x] = v < 0.09 * open ? 'T' : v < 0.15 ? 'b' : v < 0.34 ? '*' : v < 0.6 ? ',' : '.';
      else if (y === 8) g[y][x] = '=';
      else g[y][x] = v < 0.05 && y !== 7 && y !== 9 ? 'b' : v < 0.24 ? '*' : v < 0.5 ? ',' : '.';
    }
  const put = (x: number, y: number, rows: string[]) => rows.forEach((s, j) => [...s].forEach((c, i) => c !== ' ' && (g[y + j][x + i] = c)));
  for (const x of [19, 43, 62]) put(x, 2, ['.......', '.rrrrr.', '.RRRRR.', '.hwDwh.', '.*.=.*.', '...=...']);
  for (const x of [30, 53]) put(x, 2, ['..~~~~..', '.~~~~~~.', ',~~~~~~,', '..~~~~*.']);
  for (let x = 16; x < TO; x += 9) if (g[7][x] !== '=') g[7][x] = 'l';
  for (let x = 71; x < 78; x++) g[6][x] = 'f';
  return g.map((l) => l.join(''));
}

const NIGHT: Partial<Mood> = { sun: 0x7088d8, sunPower: 1.3, sky: 0x4860b0, ground: 0x2a2840, ambient: 0.85, fog: 0x24305c, exposure: 1, bloom: 0.8, saturation: 1 };
const DAWN: Partial<Mood> = { sun: 0xffb060, sunPower: 4.2, sky: 0xb0b4f0, ground: 0x8a6a5a, ambient: 1.1, fog: 0xf0b48c, exposure: 1.05, bloom: 0.7, saturation: 1.06 };
const BASE: Mood = { ...DAY, sunFrom: [0.62, 0.4, -0.5], fogNear: 3, fogFar: 34, cloud: 0, vignette: 0.55, shadows: 0xd8d0ff, lights: 0xfff0dc };

const A = new THREE.Color();
const B = new THREE.Color();
const mixHex = (a: number, b: number, t: number) => A.setHex(a).lerp(B.setHex(b), t).getHex();
function moodAt(t: number): Mood {
  const m: Mood = { ...BASE };
  for (const k of ['sun', 'sky', 'ground', 'fog'] as const) m[k] = mixHex(NIGHT[k]!, DAWN[k]!, t);
  for (const k of ['sunPower', 'ambient', 'exposure', 'bloom', 'saturation'] as const) m[k] = NIGHT[k]! + (DAWN[k]! - NIGHT[k]!) * t;
  m.back = m.fog;
  return m;
}

/** Night above the hills turning into morning: `uT` 0..1. */
function dawnSky() {
  const m = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { ...U, uT: { value: 0 }, uX: { value: 0 }, uAsp: { value: 0.5 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = vec4(position.xy, 0.9999, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uT, uX, uAsp, uTime;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        vec2 p = floor(vec2(vP.x * uAsp, vP.y) * 190.0) / 190.0;
        float y = clamp((p.y - 0.02) / 0.98, 0.0, 1.0);
        vec3 night = mix(vec3(0.05,0.05,0.17), vec3(0.008,0.012,0.05), y);
        vec3 rose = mix(vec3(0.85,0.36,0.2), vec3(0.09,0.09,0.3), smoothstep(0.0, 0.75, y));
        vec3 day = mix(vec3(1.0,0.62,0.34), vec3(0.16,0.34,0.68), smoothstep(0.0, 0.95, y));
        vec3 c = mix(mix(night, rose, smoothstep(0.0, 0.5, uT)), day, smoothstep(0.45, 1.0, uT));
        // stars go out from the bottom up
        vec2 s = floor(p * 170.0); float r = h(s + 3.0);
        c += vec3(0.8,0.85,1.2) * step(0.991, r) * (0.7 + 0.3 * sin(uTime * 2.0 + r * 900.0)) * smoothstep(0.0, 0.5, y + 0.55 - uT * 1.7);
        // the sun behind the hills, coming up
        vec2 e = p - vec2(uAsp * 0.42, mix(-0.12, 0.2, uT)); float d = length(e);
        c += vec3(1.0,0.5,0.2) * (exp(-d * 3.2) * 0.9 + exp(-d * 9.0) * 0.6) * smoothstep(0.1, 0.8, uT);
        c = mix(c, vec3(2.0,1.5,0.85), smoothstep(0.115, 0.1, d) * smoothstep(0.2, 0.55, uT));
        // long clouds, lit from below
        vec2 q = vec2(p.x * 1.6 + uX * 0.01 + uTime * 0.006, p.y * 7.0);
        float cl = smoothstep(0.5, 0.75, n(q) * 0.65 + n(q * 2.6) * 0.35) * smoothstep(0.02, 0.25, y);
        c = mix(c, mix(vec3(0.05,0.05,0.13), vec3(1.15,0.62,0.5), smoothstep(0.1, 0.8, uT)), cl * 0.6);
        // hills, each further one paler
        for (int i = 0; i < 3; i++) {
          float k = float(i); float x = p.x * (1.5 + k * 0.5) + uX * (0.012 + k * 0.014) + k * 7.0;
          float top = 0.16 - k * 0.055 + (n(vec2(x * 1.7, k)) - 0.5) * 0.17 + (n(vec2(x * 6.0, k + 5.0)) - 0.5) * 0.03;
          vec3 far = mix(vec3(0.05,0.06,0.16) * (1.0 - k * 0.2), mix(vec3(0.62,0.42,0.44), vec3(0.2,0.3,0.26), k * 0.5), smoothstep(0.1, 1.0, uT));
          c = mix(c, far, step(p.y, top));
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
  o.frustumCulled = false;
  o.renderOrder = -10;
  return o;
}

export class CreditsView {
  on = false;
  /** 0..1 through the roll */
  progress = 0;
  over = false;
  anim = new Anim();
  private dio?: Diorama;
  private sky?: ReturnType<typeof dawnSky>;
  private folk: Sprite3D[] = [];
  private fx?: Fx;
  private box?: HTMLElement;
  private roll?: HTMLElement;
  private y = 0;
  private length = 1;
  private room = 1;
  private held = false;
  private tick = 0;
  private done?: () => void;

  constructor(private stage: Stage, private ui: UI) {}

  /** Plays the credits; resolves, with the screen dark again, once they have been tapped away. */
  play(st: GameState): Promise<void> {
    this.open(st);
    return new Promise((r) => (this.done = r));
  }

  private open(st: GameState) {
    const s = this.stage;
    const map = { id: 'credits', name: '', kind: 'town', rows: road(), music: '', npcs: [], warps: [], chests: [], triggers: [] } as unknown as MapDef;
    const d = (this.dio = new Diorama(map, new Set(), true));
    s.scene.add(d.group);
    this.sky = dawnSky();
    s.scene.add(this.sky);
    this.fx = new Fx(s, this.anim);
    for (const hero of st.party) {
      const p = new Sprite3D(person(hero.id), { blob: 0.95, self: 0.14 });
      s.scene.add(p);
      this.folk.push(p);
    }
    s.emitters = d.emitters;
    s.sharp = 5;
    s.soft = 16;
    s.skyBlur = 0;
    s.shadowSpan = 13;
    U.uFadeR.value = 0;
    this.y = this.progress = this.tick = 0;
    this.over = this.held = false;

    const heroes = Object.fromEntries(st.party.map((p) => [p.id, `${CLASSES[p.id].hero}, level ${p.level}`]));
    this.box = this.ui.root.appendChild(h('div', 'credits'));
    this.roll = this.box.appendChild(h('div', 'roll'));
    for (const l of creditLines(st, { title: GAME_NAME, time: fmtTime(st.playtime), heroes, places: Object.keys(MAPS).length })) {
      if (l.kind === 'gap') this.roll.appendChild(h('div')).style.height = `${(l.size ?? 18) * 1.9}px`;
      else this.roll.append(h(l.kind === 'title' ? 'h1' : l.kind === 'head' ? 'h2' : 'p', '', l.text.replace('Phaser, TypeScript', 'Three.js, TypeScript')));
    }
    this.box.onpointerdown = () => (this.held = true);
    this.box.onpointerup = this.box.onpointercancel = () => (this.held = false);
    addEventListener('keydown', this.key);
    addEventListener('keyup', this.key);
    this.room = this.box.clientHeight;
    this.length = this.roll.offsetHeight + this.room;
    playMusic('daybreak');
    this.on = true;
    this.pose();
    s.settle();
    void this.ui.fade(false, 1500);
  }

  private key = (e: KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'z') this.held = e.type === 'keydown';
  };

  update(dt: number) {
    this.anim.tick(dt * 1000);
    this.fx!.tick(dt * 1000);
    if (!this.over) {
      this.y += (this.held ? FAST : SPEED) * dt;
      this.progress = Math.min(1, this.y / this.length);
      if (this.progress >= 1) this.theEnd();
    }
    this.pose();
  }

  private pose() {
    const s = this.stage;
    const d = this.dio!;
    const t = this.anim.now;
    const x = FROM + (TO - FROM) * this.progress;
    // morning keeps its own time, so the sun is well up by the last lines
    const day = Math.min(1, this.progress * 1.12);
    const sky = this.sky!.material as THREE.ShaderMaterial;
    sky.uniforms.uT.value = day;
    sky.uniforms.uX.value = x;
    sky.uniforms.uAsp.value = s.cssW / s.cssH;
    if (this.tick++ % 6 === 0) s.setMood(moodAt(day));
    this.folk.forEach((p, i) => {
      const px = x + ((this.folk.length - 1) / 2 - i) * 1.05;
      const pz = ROAD + (i % 2) * 0.34;
      p.position.set(px, d.height(px, pz), pz);
      if (this.over) p.setFrame(WALK.up + (Math.floor(t / 640 + i * 0.4) % 2));
      else p.setFrame(WALK.right + 2 + (Math.floor(px * 2.6 + i * 1.3) % 4));
    });
    if (day > 0.5 && Math.random() < 0.05) this.fx!.emit(1, { x: x + 2, y: 2, z: ROAD - 1 }, 0xffe0a0, { spread: { x: 5, y: 1.6, z: 2 }, up: 0.3, v: 0.3, life: 2600, size: 0.1, shape: 1, glow: 1.8 });
    d.tick(t / 1000);
    this.roll!.style.transform = `translateY(${this.room - this.y}px)`;
    const port = s.cssW / s.cssH < 0.75;
    s.camera.fov = port ? 40 : 28;
    s.camera.updateProjectionMatrix();
    const tan = Math.tan((s.camera.fov * Math.PI) / 360);
    s.dist = (port ? 8.4 : 17) / 2 / (tan * s.camera.aspect);
    s.pitch = 0.17;
    s.yaw = 0;
    s.lift = 0;
    s.target.set(x + 0.4, port ? 4.2 : 2.4, ROAD);
    U.uFocus.value.set(x, 1, ROAD);
  }

  private theEnd() {
    this.over = true;
    this.held = false;
    sfx('holy');
    this.box!.append(h('div', 'the-end', 'The End'));
    // a moment to look at it, so the tap that sped up the roll doesn't end it
    this.anim.wait(2200).then(() => {
      const home = () => {
        removeEventListener('keydown', home);
        this.box!.onpointerup = null;
        void this.close();
      };
      this.box!.append(h('div', 'hint', 'Tap to go home'));
      this.box!.onpointerup = home;
      addEventListener('keydown', home);
    });
  }

  private async close() {
    await this.ui.fade(true, 900);
    this.on = false;
    removeEventListener('keydown', this.key);
    removeEventListener('keyup', this.key);
    void leave(this.box!, 1);
    this.fx?.dispose();
    this.dio?.dispose();
    this.sky?.removeFromParent();
    this.sky?.geometry.dispose();
    (this.sky?.material as THREE.ShaderMaterial).dispose();
    this.folk.forEach((p) => p.dispose());
    this.folk = [];
    this.anim.clear();
    this.stage.skyBlur = 1;
    this.done?.();
  }
}
