/** The title: the party at the water's edge as the sun comes up, the Dawnshard hanging over the lake. */
import * as THREE from 'three';
import type { MapDef } from '../core/data/maps';
import { Anim } from './anim';
import { person, WALK } from './cast';
import { Fx } from './fx';
import { Diorama, discard } from './gfx/diorama';
import { Sprite3D } from './gfx/sprite';
import { U } from './gfx/patch';
import type { Stage } from './gfx/stage';
import { DAY } from './gfx/stage';

const ROWS = [
  'TTTPTT~~~~~~~~~TTTPTT',
  'TTPT~~~~~~~~~~~~~TTTT',
  'TTT~~~~~~~~~~~~~~~TPT',
  'TP~~~~~~~~~~~~~~~~~TT',
  'TT~~~~~~~~~~~~~~~~~TT',
  'TTT~~~~~~~~~~~~~~~,TT',
  'TPT,~~~~~~~~~~~~~,.PT',
  'TTT,,.~~~~~~~~~..,.TT',
  'TT,*,,...~~~~..,,*,,T',
  'TT,,*..,..,...*,,,..T',
  'T.b,...,......,.,*b.T',
  'TT.,,.*...=...,..,.TT',
  'TTb,.,....=..,*,.,TTT',
  'TT.,,.....=.....,.bTT',
];

export class TitleView {
  on = false;
  anim = new Anim();
  private dio?: Diorama;
  private folk: Sprite3D[] = [];
  private fx?: Fx;
  private gem?: THREE.Mesh;
  private halo?: THREE.Mesh;

  constructor(private stage: Stage) {}

  open() {
    const s = this.stage;
    const map = { id: 'title', name: '', kind: 'town', rows: ROWS, music: '', npcs: [], warps: [], chests: [], triggers: [] } as unknown as MapDef;
    const d = (this.dio = new Diorama(map, new Set(), false));
    d.mood = { ...DAY, sun: 0xffa860, sunPower: 3.6, sunFrom: [0.35, 0.42, -0.62], sky: 0x8a90d8, ground: 0x7a5a48, ambient: 0.95, fog: 0xf0b088, back: 0xf2b48c, fogNear: 2, fogFar: 26, bloom: 0.85, vignette: 0.6, cloud: 0.3, exposure: 1.0, saturation: 1.05, shadows: 0xd8d0ff, lights: 0xfff0dc };
    s.scene.add(d.group);
    s.setMood(d.mood);
    this.fx = new Fx(s, this.anim);
    const put = (look: string, x: number, z: number) => {
      const p = new Sprite3D(person(look), { blob: 0.95, self: 0.14 });
      p.position.set(x, d.height(x, z), z);
      p.setFrame(WALK.up);
      s.scene.add(p);
      this.folk.push(p);
    };
    put('kael', 10.1, 9.4);
    put('lyra', 11.1, 9.7);
    put('tobin', 8.9, 9.9);
    put('vex', 12.3, 10.1);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffd890, emissive: 0xffb860, emissiveIntensity: 1.5, flatShading: true }));
    gem.scale.set(0.42, 0.95, 0.42);
    s.scene.add(gem);
    this.gem = gem;
    this.halo = this.fx.card('glow', 5, 5, 0xffb860);
    s.emitters = [...d.emitters, { x: 10.5, y: 2.6, z: 5.4, color: 0xffc070, power: 34, range: 13, flicker: 0.05 }];
    s.sharp = 4.5;
    s.soft = 12;
    s.shadowSpan = 12;
    U.uFadeR.value = 0;
    this.on = true;
    this.frame();
    s.settle();
  }

  update(dt: number) {
    this.anim.tick(dt * 1000);
    this.fx!.tick(dt * 1000);
    if (Math.random() < dt * 14) this.fx!.emit(1, { x: 10.5, y: 2.4, z: 5.4 }, 0xffd890, { spread: { x: 0.7, y: 0.9, z: 0.4 }, up: 0.5, v: 0.25, life: 1500, size: 0.14, shape: 1, glow: 2.4 });
    this.frame();
  }

  private frame() {
    const t = this.anim.now;
    const s = this.stage;
    this.folk.forEach((p, i) => p.setFrame(WALK.up + (Math.floor(t / 640 + i * 0.4) % 2)));
    const y = 2.7 + Math.sin(t / 1100) * 0.16;
    this.gem!.position.set(10.5, y, 5.4);
    this.gem!.rotation.y = t / 1500;
    this.halo!.position.set(10.5, y, 5.5);
    this.halo!.rotation.x = -s.pitch;
    this.dio!.tick(t / 1000);
    const port = s.cssW / s.cssH < 0.75;
    s.camera.fov = port ? 44 : 30;
    s.camera.updateProjectionMatrix();
    const tan = Math.tan((s.camera.fov * Math.PI) / 360);
    s.dist = (port ? 8.2 : 17) / 2 / (tan * s.camera.aspect);
    s.pitch = 0.3;
    s.yaw = Math.sin(t / 6000) * 0.05;
    s.lift = port ? 0.4 : 0;
    s.target.set(10.5, 1.4, 8.4);
    U.uFocus.value.set(10.5, 1, 9.5);
  }

  close() {
    if (!this.on) return;
    this.on = false;
    this.fx?.dispose();
    this.dio?.dispose();
    this.folk.forEach((p) => p.dispose());
    this.folk = [];
    if (this.gem) discard(this.gem);
    this.anim.clear();
  }
}
