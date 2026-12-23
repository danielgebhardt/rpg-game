/**
 * The great moves: Dawn Arts and Shard Arts, each with a picture of its own on top of the plain effect of its element,
 * and the blow a boss has wound up for. `greatOf` says whether a move is one of them.
 */
import { SKILLS, type Skill } from '../core/data/skills';
import { sfx } from '../core/game/audio';
import { CX, CZ } from './arena';
import type { Anim } from './anim';
import { inOut, inQuad, outQuad } from './anim';
import type { Fx, V } from './fx';
import { lerp } from './gfx/noise';
import type { Stage } from './gfx/stage';

const GREAT: Record<string, Skill> = {};
for (const s of Object.values(SKILLS)) if (s.tide) GREAT[s.name] = s;
export const greatOf = (label: string): Skill | undefined => GREAT[label];

export interface Scene {
  stage: Stage;
  fx: Fx;
  anim: Anim;
  /** middles of whoever it lands on */
  pts: V[];
  /** where the party stands */
  heroes: V[];
}
/** the middle of the foes' side, and of the party's */
const FOE: V = { x: CX - 1.75, y: 1.6, z: CZ - 0.2 };

type Art = (s: Scene) => Promise<void>;

/** Dims the picture to a colour and back. */
const dim = (s: Scene, color: number, a: number, ms: number) => s.anim.run(ms, (k) => s.fx.dim(color, k < 1 ? a * Math.min(1, k * 5, (1 - k) * 4) : 0));
const burst = (s: Scene, at: V, color: number, size: number) => {
  void s.fx.quad('ring', { ...at, y: 0.1 }, size, size * 0.72, color, 620, { flat: true });
  s.fx.glow(at, color, size * 0.8, 520);
};

const sun = (big: boolean): Art => async (s) => {
  const r = big ? 4.6 : 3.4;
  void dim(s, 0x180602, 0.72, big ? 1500 : 1200);
  const top = { x: FOE.x + 0.4, y: 6.2, z: FOE.z - 1 };
  sfx('fire');
  s.fx.light({ ...FOE, y: 4 }, 0xffb050, 70, 1500);
  await s.fx.quad('sun', top, r * 2, r * 2, 0xff9a30, big ? 1150 : 880, {
    each: (m, k) => {
      const f = Math.max(0, (k - 0.62) / 0.38);
      m.position.set(top.x, lerp(top.y, 0.8, f * f), lerp(top.z, FOE.z + 0.4, f));
      m.scale.setScalar(r * 2 * Math.min(1, k * 3) * (1 + f * 0.5));
    },
  });
  s.stage.shake(big ? 0.3 : 0.2, 700);
  burst(s, FOE, 0xffb040, big ? 11 : 8);
  for (let i = 0; i < (big ? 9 : 6); i++) s.fx.emit(26, { x: FOE.x + (i / (big ? 8 : 5) - 0.5) * 5, y: 0.3, z: FOE.z + 0.4 }, [0xffe080, 0xff9a30, 0xff5a20][i % 3], { spread: { x: 0.5, y: 0.2, z: 0.8 }, up: 6, v: 0.8, life: 800, size: 0.22, glow: 2, drag: 1 });
};
const eclipse = (big: boolean): Art => async (s) => {
  sfx('dark');
  void dim(s, 0x05010c, big ? 0.93 : 0.85, big ? 1700 : 1400);
  const top = { x: FOE.x + 0.4, y: 4.9, z: FOE.z - 1 };
  const r = big ? 7 : 5.4;
  s.fx.light({ ...FOE, y: 3 }, 0x9040ff, 60, 1500);
  s.fx.emit(120, { ...FOE, y: 1.4 }, 0xa060ff, { spread: { x: 4, y: 2.6, z: 1 }, inward: 1.5, up: 1.8, v: 0.2, life: 1000, size: 0.13, glow: 2.6, wait: 500, drag: 0.1 });
  await s.fx.quad('eclipse', top, r, r, 0xa050ff, big ? 1350 : 1050, { each: (m, k) => m.scale.setScalar(r * Math.min(1, k * 2.6)) });
  s.stage.shake(big ? 0.28 : 0.18, 600);
  burst(s, FOE, 0x9040ff, big ? 11 : 8);
};
const blizzard = (big: boolean): Art => async (s) => {
  sfx('ice');
  void dim(s, 0x10304c, big ? 0.72 : 0.6, big ? 1500 : 1200);
  for (let i = 0; i < 5; i++) s.fx.emit(big ? 60 : 44, { x: CX + 5, y: 3, z: CZ - 1.5 + i * 0.9 }, 0xe8f8ff, { spread: { x: 1.6, y: 3.2, z: 0.4 }, vel: { x: -11, y: -1.8, z: 0 }, v: 0.8, life: 950, size: 0.16, glow: 1.5, wait: 700, drag: 0.05 });
  void s.fx.quad('wind', { x: CX, y: 2.2, z: CZ + 1 }, 13, 7, 0xa8dcff, big ? 1200 : 900, { flip: true });
  await s.anim.wait(big ? 520 : 380);
  const n = big ? 9 : 6;
  for (let i = 0; i < n; i++) {
    const at = { x: FOE.x - 2.3 + (i * 4.6) / (n - 1), y: 0.75, z: FOE.z + 0.9 - (i % 3) * 0.7 };
    void s.anim.wait(i * 40).then(() => {
      s.fx.emit(12, { ...at, y: 0.2 }, 0xd8f4ff, { v: 2.2, up: 2.4, g: 6, life: 520, size: 0.12, glow: 2.2 });
      return s.fx.shard(at, 1.1 + (i % 3) * 0.35, 0x90dcff, 460, { ...at, y: -1.6 }, 0.4, outQuad);
    });
  }
  await s.anim.wait(420);
  s.stage.shake(0.16, 400);
  burst(s, FOE, 0xb0e8ff, 9);
};
const wave = (big: boolean): Art => async (s) => {
  sfx('heal');
  const to = s.heroes[0]?.x ?? CX + 2.8;
  s.fx.light({ x: to, y: 1.4, z: CZ }, 0x60f0e0, 40, 1100);
  void dim(s, 0x04182c, 0.62, 1300);
  if (big) void s.fx.quad('eclipse', { x: to - 0.6, y: 5.3, z: CZ - 2 }, 3.4, 3.4, 0xd0f0ff, 1300, { each: (m, k) => m.scale.setScalar(3.4 * Math.min(1, k * 4)) });
  for (let i = 0; i < 3; i++)
    void s.fx.quad('wave', { x: CX + 6, y: 1.3, z: CZ - 1.8 + i * 1.7 }, 6.5, 3.6, i % 2 ? 0x48c8e8 : 0x60f0d8, 1000 + i * 90, { each: (m, k) => ((m.position.x = lerp(CX + 7, CX + 0.6, inOut(k))), (m.position.y = 1.2 + Math.sin(k * 3.1) * 0.5)) });
  for (const h of s.heroes) s.fx.emit(26, { ...h, y: 0.4 }, 0xa0fff0, { spread: { x: 0.8, y: 0.4, z: 0.4 }, up: 3.2, g: 2, v: 0.5, life: 1000, size: 0.17, shape: 3, glow: 1.8, wait: 600 });
  await s.anim.wait(big ? 900 : 700);
};
const gale = (big: boolean): Art => async (s) => {
  sfx('run');
  for (let i = 0; i < (big ? 4 : 3); i++) void s.anim.wait(i * 130).then(() => s.fx.quad('wind', { x: CX + 1.4, y: 1 + i * 0.75, z: CZ + 1.4 - i * 0.8 }, 11, 3.2, i % 2 ? 0xa0ffc8 : 0xe0ffe0, 760));
  for (const h of s.heroes) s.fx.emit(20, { ...h, y: 0.3 }, 0xc0ffd0, { spread: { x: 0.8, y: 0.3, z: 0.4 }, vel: { x: -2.4, y: 2.6, z: 0 }, v: 0.4, life: 800, size: 0.11, glow: 2.2, wait: 400 });
  await s.anim.wait(big ? 760 : 620);
};
const sword: Art = async (s) => {
  void dim(s, 0x140804, 0.75, 1300);
  sfx('holy');
  s.fx.light({ ...FOE, y: 4 }, 0xffc060, 60, 1300);
  s.fx.emit(70, { ...FOE, y: 4.6 }, 0xffd070, { spread: { x: 2.4, y: 2, z: 0.6 }, inward: 1.8, v: 0.2, life: 700, size: 0.12, glow: 3, wait: 300, drag: 0.1 });
  await s.fx.quad('blade', { x: FOE.x, y: 5, z: FOE.z + 0.6 }, 2.8, 7.4, 0xffb040, 900, { each: (m, k) => (m.position.y = k < 0.7 ? 5.4 + k * 0.6 : lerp(5.8, 2.7, inQuad((k - 0.7) / 0.3))) });
  s.stage.shake(0.26, 600);
  sfx('fire');
  burst(s, FOE, 0xffc050, 10);
  s.fx.emit(70, { ...FOE, y: 0.3 }, 0xffb040, { spread: { x: 2.4, y: 0.2, z: 0.8 }, up: 6, v: 1.6, g: 4, life: 900, size: 0.16, glow: 3 });
};
const cross: Art = async (s) => {
  void dim(s, 0x04060e, 0.78, 900);
  const at = s.pts[0] ?? FOE;
  for (let i = 0; i < 5; i++) {
    sfx('hit');
    void s.fx.quad('slash', { ...at, z: at.z + 0.5 }, 5, 5, i % 2 ? 0xffc070 : 0x80c0ff, 280, { rot: [0.5, -0.4, 1.2, -1.1, 0][i], flip: i % 2 === 1 });
    s.fx.emit(18, at, 0xfff0d0, { v: 5, g: 6, life: 380, size: 0.08, glow: 3.4 });
    s.stage.shake(0.1, 120);
    await s.anim.wait(i === 3 ? 190 : 95);
  }
  burst(s, at, 0xffe0a0, 6);
};
const radiance: Art = async (s) => {
  sfx('holy');
  void dim(s, 0x100c08, 0.7, 1300);
  for (let i = 0; i < 7; i++) {
    const x = FOE.x - 2.6 + ((i * 3) % 7) * 0.86;
    void s.anim.wait(i * 90).then(() => {
      void s.fx.quad('beam', { x, y: 3.6, z: FOE.z + 0.8 - (i % 3) * 0.7 }, 1.5, 8, i % 2 ? 0xffe49a : 0xfff8e0, 560);
      void s.fx.quad('ring', { x, y: 0.1, z: FOE.z + 0.8 - (i % 3) * 0.7 }, 2.6, 1.9, 0xffe8b0, 480, { flat: true });
      s.fx.emit(14, { x, y: 0.5, z: FOE.z + 0.4 }, 0xfff0c0, { spread: { x: 0.4, y: 0.5, z: 0.3 }, up: 3, life: 900, size: 0.22, shape: 1, glow: 2.6 });
    });
  }
  s.fx.light({ ...FOE, y: 2 }, 0xfff0c0, 80, 1200);
  await s.anim.wait(860);
  burst(s, FOE, 0xfff0c0, 9);
};
const twister: Art = async (s) => {
  sfx('fire');
  void dim(s, 0x0c0408, 0.72, 1300);
  s.fx.light({ ...FOE, y: 2 }, 0xff7030, 50, 1300);
  await s.anim.run(1000, (k) => {
    for (let i = 0; i < 9; i++) {
      const h = Math.random();
      const a = k * 26 + h * 5 + (i % 3) * 2.1;
      const r = 0.5 + h * 1.9;
      s.fx.emit(1, { x: FOE.x + Math.cos(a) * r, y: h * 4.6, z: FOE.z + 0.3 + Math.sin(a) * r * 0.5 }, [0xffd060, 0xff7a28, 0xc050f0][i % 3], { spread: { x: 0.08, y: 0.08, z: 0.05 }, vel: { x: -Math.sin(a) * 3, y: 1.4, z: Math.cos(a) * 1.4 }, v: 0.2, life: 420, size: 0.24, glow: 1.5, wait: 1 });
    }
  });
  s.stage.shake(0.18, 400);
};
const dome: Art = async (s) => {
  sfx('buff');
  const c = { x: s.heroes[0]?.x ?? CX + 2.8, y: 1.9, z: CZ + 0.3 };
  s.fx.light(c, 0xffe090, 36, 1100);
  void s.fx.quad('ring', { ...c, y: 0.1 }, 7, 6.6, 0xffe8a0, 800, { flat: true });
  s.fx.emit(40, { ...c, y: 0.4 }, 0xffe8a0, { spread: { x: 1.8, y: 0.3, z: 2.6 }, up: 2.4, life: 1000, size: 0.2, shape: 1, glow: 2.2, wait: 400 });
  await s.fx.quad('dome', { ...c, z: c.z + 2.4 }, 6, 7.4, 0xffd880, 1100);
};
const dawn: Art = async (s) => {
  sfx('holy');
  for (const h of s.heroes) {
    void s.fx.quad('beam', { x: h.x, y: 3.4, z: h.z + 0.3 }, 1.7, 7.6, 0xffe0a0, 900);
    s.fx.emit(20, { ...h, y: 3.4 }, 0xfff4d8, { spread: { x: 0.9, y: 0.8, z: 0.4 }, vel: { x: 0, y: -1.2, z: 0 }, v: 0.5, life: 1300, size: 0.2, shape: 1, glow: 2, wait: 400 });
    s.fx.light(h, 0xffe0a0, 26, 1000);
    await s.anim.wait(110);
  }
  await s.anim.wait(480);
};

const ARTS: Record<string, Art> = {
  sunburst: sun(false), daybreak: sun(true), eclipse: eclipse(false), totality: eclipse(true), whiteout: blizzard(false), whitesilence: blizzard(true),
  springtide: wave(false), moontide: wave(true), tailwind: gale(false), jetstream: gale(true),
  dawnbreaker: sword, crossfang: cross, radiance, wildfire: twister, aegis: dome, secondchance: dawn,
};
/** The picture of a great move, played before what it does. */
export async function playArt(id: string, s: Scene) {
  await ARTS[id]?.(s);
}

/** What a boss wound up for: everything dims round it and the ground answers. */
export async function heavy(s: Scene, color: number) {
  void dim(s, 0x080208, 0.6, 900);
  const at = s.pts.length ? { x: s.pts.reduce((a, p) => a + p.x, 0) / s.pts.length, y: 0.1, z: s.pts.reduce((a, p) => a + p.z, 0) / s.pts.length } : { ...FOE, y: 0.1 };
  void s.fx.quad('ring', at, 9, 7, color, 640, { flat: true });
  s.fx.emit(50, { ...at, y: 0.2 }, 0x8a7868, { spread: { x: 2.2, y: 0.1, z: 2.2 }, up: 3.4, v: 1.4, g: 9, life: 700, size: 0.13, glow: 1 });
  s.stage.shake(0.26, 460);
}
