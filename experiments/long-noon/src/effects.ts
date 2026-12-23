/** What a blow, a spell or a cure looks like in battle. The first game's HD-2D effects, for this game's units. */
import { sfx } from '../../hd2d/core/game/audio';
import type { Anim } from '../../hd2d/src/anim';
import type { Fx, V } from '../../hd2d/src/fx';
import { clamp, lerp } from '../../hd2d/src/gfx/noise';
import type { Stage } from '../../hd2d/src/gfx/stage';
import type { UI } from '../../hd2d/src/ui/ui';
import type { Ref, Side } from '../../../src/noon/rules/battle';
import { CX, CZ } from './places';

export const FXC: Record<string, number> = { fire: 0xff7030, ice: 0x80e0ff, bolt: 0xffee60, holy: 0xfff0b0, dark: 0xa040ff, heal: 0x70ff9a, buff: 0xffc060, poison: 0xa050e0, sleep: 0x90a0ff, meteor: 0xffb050, smoke: 0xb0b0b8, steal: 0xffe080 };

/** A unit as it is drawn: enough to aim at. */
export interface Figure { x: number; z: number; dx: number; tall: number; wide: number }
/** The battle that is showing the effect. */
export interface Field {
  anim: Anim;
  fx: Fx;
  stage: Stage;
  ui: UI;
  heroes: Figure[];
  at(r: Ref): Figure;
  mid(v: Figure, k?: number): V;
  wait(ms: number): Promise<void>;
  pop(r: Ref, text: string, color: number, sub?: string): void;
}

export async function playEffect(o: Field, fx: string, targets: Ref[], from: Side) {
  const vs = targets.map((t) => o.at(t));
  const pts = vs.map((v) => o.mid(v));
  const col = FXC[fx] ?? 0xffffff;
  const F = o.fx;
  const foot = (v: Figure) => ({ x: v.x + v.dx, y: 0.07, z: v.z });
  const size = (v: Figure) => clamp(v.wide * 0.8, 2, 4.4);
  switch (fx) {
    case 'attack':
    case 'slash':
      vs.forEach((v, i) => {
        const s = size(v) * 1.15;
        void F.quad('slash', { ...pts[i], z: pts[i].z + 0.4 }, s, s, fx === 'slash' ? 0xff9050 : 0x90c8ff, 260, { rot: 0.5, flip: from === 'foe' });
        F.emit(16, pts[i], 0xffd890, { v: 3.4, g: 7, life: 420, size: 0.07, glow: 3 });
        F.light(pts[i], 0xffe0b0, 14, 200);
      });
      sfx(from === 'hero' ? 'hit' : 'enemyHit');
      if (from === 'foe') o.stage.shake(0.07, 160);
      await o.wait(170);
      break;
    case 'bite':
      vs.forEach((_, i) => {
        void F.quad('bite', { ...pts[i], z: pts[i].z + 0.4 }, 2, 2, 0xffc0b0, 300);
        F.emit(10, pts[i], 0xff8070, { v: 2.6, g: 7, life: 400, size: 0.07, wait: 140 });
      });
      await o.wait(130);
      sfx('enemyHit');
      o.stage.shake(0.09, 180);
      await o.wait(120);
      break;
    case 'fire':
      sfx('fire');
      vs.forEach((v, i) => {
        const f = foot(v);
        for (let k = 0; k < 4; k++) F.emit(26, { ...f, y: 0.2 }, [0xffd060, 0xff8a30, 0xff5a20, 0xe03818][k], { spread: { x: size(v) * 0.32, y: 0.15, z: 0.3 }, up: 3.4 - k * 0.4, v: 0.7, life: 620, size: 0.2, shape: 0, glow: 1.5, wait: 240, drag: 0.8 });
        F.emit(10, { ...f, y: 1.2 }, 0x40302c, { spread: { x: 0.6, y: 0.4, z: 0.2 }, up: 1.4, life: 900, size: 0.6, shape: 2, glow: 0.5, wait: 320 });
        F.glow({ ...pts[i], y: pts[i].y * 0.7 }, col, size(v) * 1.2, 560);
        void F.quad('ring', f, size(v) * 1.6, size(v) * 1.1, col, 420, { flat: true });
      });
      o.stage.shake(0.05, 240);
      await o.wait(430);
      break;
    case 'ice': {
      sfx('ice');
      vs.forEach((v, i) => {
        const f = foot(v);
        for (let k = 0; k < 6; k++) {
          const x = f.x + (k - 2.5) * size(v) * 0.17;
          const z = f.z + ((k * 7) % 3) * 0.25 - 0.1;
          void F.shard({ x, y: 0.5, z }, 0.62 + (k % 3) * 0.14, 0xa0e8ff, 230 + k * 45, { x: x + 0.7, y: 5 + (k % 2), z }).then(() => {
            F.emit(9, { x, y: 0.4, z }, 0xc8f4ff, { v: 2.4, up: 1.4, g: 7, life: 520, size: 0.1, glow: 2.2 });
          });
        }
        F.glow(pts[i], col, size(v) * 1.5, 640);
        F.emit(16, { ...f, y: 0.2 }, 0xd8f4ff, { spread: { x: size(v) * 0.4, y: 0.1, z: 0.4 }, up: 0.4, life: 900, size: 0.5, shape: 2, glow: 0.7, wait: 400 });
      });
      await o.wait(520);
      break;
    }
    case 'bolt':
      sfx('bolt');
      o.ui.flash(0xfffce0, 110);
      vs.forEach((v, i) => {
        for (let k = 0; k < 3; k++) void F.quad('bolt', { x: pts[i].x + (k - 1) * 0.3, y: 3.6, z: pts[i].z + 0.3 }, 2.6, 7.4, k ? 0xffd040 : 0xa0d0ff, 300 + k * 60);
        F.glow({ ...pts[i], y: 0.6 }, 0xc0a050, size(v) * 1.5, 420);
        F.emit(30, { ...foot(v), y: 0.2 }, 0xfff080, { v: 4, up: 1.6, g: 8, life: 480, size: 0.07, glow: 4 });
      });
      o.stage.shake(0.12, 260);
      await o.wait(400);
      break;
    case 'holy':
      sfx('holy');
      vs.forEach((v, i) => {
        void F.quad('beam', { x: pts[i].x, y: 3.4, z: pts[i].z + 0.3 }, size(v) * 0.95, 7.6, 0xffe49a, 620);
        void F.quad('ring', foot(v), size(v) * 1.8, size(v) * 1.2, 0xffe8b0, 560, { flat: true });
        F.emit(34, { ...foot(v), y: 0.5 }, 0xfff0c0, { spread: { x: size(v) * 0.35, y: 0.5, z: 0.3 }, up: 2.4, v: 0.4, life: 900, size: 0.24, shape: 1, glow: 2.6, wait: 260 });
        F.light(pts[i], 0xfff0c0, 50, 640);
      });
      await o.wait(560);
      break;
    case 'dark':
      sfx('dark');
      vs.forEach((v, i) => {
        const s = size(v);
        F.emit(60, pts[i], 0x9a48ff, { spread: { x: s * 0.8, y: s * 0.6, z: 0.3 }, inward: 2.6, v: 0.2, life: 520, size: 0.13, glow: 2.4, wait: 200, drag: 0.2 });
        F.emit(12, pts[i], 0x100418, { spread: { x: s * 0.3, y: s * 0.3, z: 0.2 }, v: 0.4, life: 640, size: 0.9, shape: 2, glow: 0.4, wait: 200 });
        for (let k = 0; k < 3; k++) void o.wait(k * 110).then(() => F.quad('ring', { ...pts[i], z: pts[i].z + 0.3 }, s, s, 0x8a30ff, 360, { each: (m, q) => m.scale.setScalar(s * (1.5 - q * 1.2)) }));
        F.light(pts[i], 0x9040ff, 34, 640);
      });
      await o.wait(520);
      vs.forEach((_, i) => F.emit(26, pts[i], 0xc080ff, { v: 4, life: 380, size: 0.1, glow: 3 }));
      break;
    case 'meteor':
      sfx('bolt');
      for (let k = 0; k < 11; k++) {
        const p = pts[k % Math.max(1, pts.length)] ?? { x: CX - 1.7, y: 1, z: CZ };
        const to = { x: p.x + (Math.random() - 0.5) * 2, y: 0.4, z: p.z + (Math.random() - 0.3) * 1.2 };
        void o.wait(k * 60).then(async () => {
          const from3 = { x: to.x + 3.4, y: 7.5, z: to.z - 0.6 };
          void o.anim.run(260, (q) => F.emit(2, { x: lerp(from3.x, to.x, q * q), y: lerp(from3.y, to.y, q * q), z: to.z }, 0xff9040, { v: 0.5, life: 340, size: 0.2, glow: 3.4 }));
          await F.shard(to, 0.5, 0xffc070, 260, from3, 5);
          F.emit(16, to, 0xffb050, { v: 3.6, up: 1.6, g: 8, life: 460, size: 0.12, glow: 3.4 });
          F.glow(to, 0xffa040, 2.6, 300);
        });
      }
      o.stage.shake(0.16, 900);
      await o.wait(960);
      break;
    case 'heal':
    case 'item':
      sfx('heal');
      vs.forEach((v, i) => {
        const c = fx === 'item' ? 0xb0ffe0 : col;
        void F.quad('ring', foot(v), 2.4, 1.7, c, 520, { flat: true });
        F.emit(26, { ...foot(v), y: 0.3 }, c, { spread: { x: 0.55, y: 0.25, z: 0.3 }, up: 1.9, v: 0.25, life: 800, size: 0.2, shape: 1, glow: 2.2, wait: 220 });
        F.light(pts[i], c, 16, 560);
      });
      await o.wait(420);
      break;
    case 'buff':
      sfx('buff');
      vs.forEach((v, i) => {
        for (let k = 0; k < 3; k++) void o.wait(k * 90).then(() => F.quad('ring', foot(v), 1.9, 1.35, col, 460, { flat: true, each: (m, q) => (m.position.y = 0.1 + q * v.tall) }));
        F.light(pts[i], col, 14, 500);
        F.emit(14, { ...foot(v), y: 0.3 }, col, { spread: { x: 0.5, y: 0.2, z: 0.3 }, up: 2.2, life: 600, size: 0.09 });
      });
      await o.wait(440);
      break;
    case 'poison':
      sfx(from === 'hero' ? 'hit' : 'dark');
      vs.forEach((v, i) => {
        F.emit(22, pts[i], 0xb060f0, { spread: { x: size(v) * 0.3, y: 0.5, z: 0.2 }, up: 1.1, v: 0.5, life: 800, size: 0.2, shape: 3, glow: 1.6 });
        F.emit(8, pts[i], 0x60a040, { spread: { x: size(v) * 0.3, y: 0.4, z: 0.2 }, up: 0.6, life: 700, size: 0.7, shape: 2, glow: 0.5 });
      });
      await o.wait(330);
      break;
    case 'sleep':
      sfx('ice');
      targets.forEach((t, i) => {
        for (let k = 0; k < 3; k++) void o.wait(k * 150).then(() => o.pop(t, 'z', 0xb0c0ff));
        F.emit(14, pts[i], 0x90a8ff, { spread: { x: 0.6, y: 0.5, z: 0.2 }, up: 0.6, v: 0.3, life: 900, size: 0.18, shape: 3 });
      });
      await o.wait(500);
      break;
    case 'steal':
      sfx('cursor');
      pts.forEach((p) => F.emit(16, p, 0xffd860, { v: 2, up: 2.4, g: 9, life: 640, size: 0.14, shape: 1, glow: 2.4 }));
      await o.wait(320);
      break;
    case 'smoke':
      sfx('run');
      for (const v of o.heroes) F.emit(12, o.mid(v, 0.3), 0xa8a8b0, { spread: { x: 0.6, y: 0.3, z: 0.4 }, up: 0.8, v: 0.8, life: 900, size: 0.9, shape: 2, glow: 0.7 });
      await o.wait(320);
      break;
  }
}
