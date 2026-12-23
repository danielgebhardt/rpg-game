/** What each kind of skill (the main game's `Fx`) looks like when it lands. */
import { sfx } from '@game/game/audio';
import type { Fx as Kind } from '@game/data/skills';
import { rnd, TAU, type Fx } from './fx';
import type { Timeline } from './timeline';

export const FX_COLOR: Record<string, number> = { fire: 0xff8238, ice: 0x86dcff, bolt: 0xd8c8ff, holy: 0xffe9a8, dark: 0x9448ff, heal: 0x9cf0a0, buff: 0xffc060, poison: 0xb060e8, sleep: 0x92a4ff, meteor: 0xffc070, smoke: 0xc0c0d0, steal: 0xffe080, item: 0xb8ffe0 };
export const isMagic = (fx: string) => !['attack', 'slash', 'bite', 'defend', 'steal', 'poison', 'smoke'].includes(fx);

export interface Pt {
  x: number;
  /** the middle of the body, and the feet */
  y: number;
  foot: number;
  /** half its width */
  r: number;
}
export interface FxHost {
  fx: Fx;
  tl: Timeline;
  shake(px: number, ms: number): void;
  whiten(color: number, a: number, ms: number): void;
  /** a short freeze on a heavy hit */
  hold(ms: number): void;
  pop(x: number, y: number, text: string, cls?: string): void;
}

export async function fxOn(h: FxHost, kind: Kind | 'attack' | 'item', pts: Pt[], from: 'hero' | 'enemy', src: Pt) {
  const { fx, tl } = h;
  const k = fx.k;
  const col = FX_COLOR[kind] ?? 0xffffff;
  switch (kind) {
    case 'attack':
    case 'slash': {
      const strong = kind === 'slash';
      sfx(from === 'hero' ? 'hit' : 'enemyHit');
      pts.forEach((p) => {
        const c = from === 'hero' ? 0xffe2a6 : 0xff9a8a;
        fx.slash(p.x, p.y, from === 'hero' ? 1 : -1, c, strong ? 92 : 70, -0.5);
        if (strong) fx.slash(p.x, p.y, from === 'hero' ? 1 : -1, c, 86, 0.75, 0.09);
        fx.sparks(p.x, p.y, strong ? 20 : 12, 0xffdca0, { speed: strong ? 260 : 190 });
        fx.flash(p.x, p.y, 44, c, 0.22);
      });
      h.shake(from === 'enemy' ? 7 : strong ? 6 : 3, 170);
      h.hold(strong ? 70 : 40);
      return tl.wait(150);
    }
    case 'bite':
      sfx('enemyHit');
      for (const p of pts) {
        fx.shape(0.3, (pt, u) => {
          const [x, y] = fx.cam(p.x, p.y);
          const gap = 34 * k * Math.max(0, 1 - u * 3.4);
          const a = u < 0.4 ? 1 : 1 - (u - 0.4) / 0.6;
          for (const s of [-1, 1])
            for (let i = -2; i <= 2; i++)
              pt.sprite('#streak', x + i * 11 * k, y + s * (gap + 9 * k), 1, { rot: Math.PI / 2, sx: ((34 - Math.abs(i) * 5) * k) / 116, sy: (11 * k) / 14, tint: 0xfff4e8, alpha: a, lit: 0, add: true });
        });
        fx.sparks(p.x, p.y, 12, 0xff6a6a, { speed: 160 });
        fx.light(p.x, p.y, 140, 0xff5a5a, 1.2, 0.3);
      }
      h.shake(8, 170);
      h.hold(50);
      return tl.wait(170);
    case 'fire':
      sfx('fire');
      pts.forEach((p, i) => {
        // a trail from the caster, then the pillar
        for (let j = 0; j < 7; j++) fx.put('smoke', src.x + ((p.x - src.x) * j) / 7, src.y + ((p.y - src.y) * j) / 7 - Math.sin((j / 7) * 3.1) * 40 * k, { t: -i * 0.06 - j * 0.02, size: 26, grow: -0.6, color: 0xffb050, color2: 0xff3a10, life: 0.3, a: 0.8 });
        fx.fire(p.x, p.foot - p.r * 0.5, Math.max(38, (p.r / k) * 1.1), i * 0.06 + 0.13);
        fx.ring(p.x, p.foot, 10, (p.r / k) * 1.8, 0xff7a30, 0.5, { flat: 0.35, delay: i * 0.06 + 0.13 });
      });
      h.shake(5, 320);
      return tl.wait(430);
    case 'ice':
      sfx('ice');
      pts.forEach((p, i) => {
        const n = pts.length > 2 ? 4 : 6;
        for (let j = 0; j < n; j++) fx.icicle(p.x + (j / (n - 1) - 0.5) * p.r * 1.7, p.foot - rnd(-4, 12) * k, rnd(58, 104), i * 0.05 + j * 0.045);
        fx.ring(p.x, p.foot, 8, (p.r / k) * 2, 0x9fe4ff, 0.7, { flat: 0.35, delay: 0.2 });
        fx.light(p.x, p.y, 270, 0x70ccff, 2.4, 0.8, 0.12);
        fx.sparks(p.x, p.y, 8, 0xe8fbff, { kind: 'star', speed: 60, g: 20, size: 15, life: 1 });
      });
      return tl.wait(460);
    case 'bolt':
      sfx('bolt');
      pts.forEach((p, i) => {
        fx.bolt(p.x, p.foot, col, i * 0.07);
        fx.sparks(p.x, p.foot - 8 * k, 14, 0xf0e8ff, { speed: 240, up: 60, life: 0.5 });
      });
      h.whiten(0xe8e0ff, 0.45, 160);
      h.shake(7, 220);
      return tl.wait(400);
    case 'holy':
      sfx('holy');
      pts.forEach((p, i) => {
        fx.shaft(p.x, p.foot, Math.max(80, (p.r / k) * 2.2), 0xffe9a8, 0.85, 0.9, i * 0.06);
        fx.ring(p.x, p.foot, 14, (p.r / k) * 2.1, 0xfff0c0, 0.7, { flat: 0.32, delay: 0.1 });
        for (let j = 0; j < 14; j++) fx.put(j % 3 ? 'spark' : 'star', p.x + rnd(-1, 1) * p.r, p.foot - rnd(0, 0.5) * p.r, { t: -rnd(0.1, 0.5), vy: -rnd(40, 130) * k, size: rnd(6, 16), color: 0xfff4d0, life: rnd(0.6, 1.1), vr: 1 });
        fx.light(p.x, p.y, 320, 0xffe2a0, 2.8, 0.95);
      });
      return tl.wait(540);
    case 'dark':
      sfx('dark');
      pts.forEach((p) => {
        for (let j = 0; j < 22; j++) {
          // drawn in from all round
          const a = rnd(0, TAU);
          const d = rnd(70, 130) * k;
          const life = rnd(0.35, 0.6);
          fx.put(j % 2 ? 'smoke' : 'spark', p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, { t: -rnd(0, 0.25), vx: (-Math.cos(a) * d) / life, vy: (-Math.sin(a) * d) / life, size: j % 2 ? rnd(28, 54) : 8, grow: -0.5, color: j % 2 ? 0x2a0c50 : 0xc890ff, a: 0.75, add: j % 2 === 0, life });
        }
        fx.shape(0.85, (pt, u) => {
          const [x, y] = fx.cam(p.x, p.y);
          const r = p.r * 1.25 * Math.sin(Math.min(1, u * 1.1) * Math.PI) ** 0.6;
          pt.glow(x, y, r * 1.5, 0x12041f, 0.85, { add: false });
          pt.sprite('#ring', x, y, 1, { sx: r / 100, sy: r / 100, tint: 0xa65cff, alpha: 0.9 * (1 - u), add: true, lit: 0, rot: u * 4 });
        });
        fx.ring(p.x, p.y, 10, (p.r / k) * 2.2, 0x9448ff, 0.5, { delay: 0.45 });
        fx.light(p.x, p.y, 260, 0x8a3cff, 2.4, 0.9);
      });
      h.shake(4, 420);
      return tl.wait(560);
    case 'meteor':
      sfx('bolt');
      for (let j = 0; j < 11; j++) {
        const p = pts[j % Math.max(1, pts.length)] ?? src;
        const x = p.x + rnd(-0.7, 0.7) * p.r;
        const y = p.foot - rnd(0, 0.7) * p.r;
        const d = j * 0.065;
        fx.shape(0.26, (pt, u) => {
          const e = u * u;
          const at = (v: number) => fx.cam(x + (1 - v) * 210 * k, y - (1 - v) * 420 * k);
          const [x1, y1] = at(e);
          const [x0, y0] = at(Math.max(0, e - 0.34));
          beamTo(pt, x0, y0, x1, y1, k);
        }, d);
        fx.flash(x, y, 60, 0xffb050, 0.4, 0.95, d + 0.25);
        fx.light(x, y, 240, 0xffa050, 2.2, 0.45, d + 0.25);
        for (let i = 0; i < 6; i++) fx.put('spark', x, y, { t: -d - 0.25, vx: rnd(-150, 150) * k, vy: -rnd(30, 200) * k, g: 380 * k, size: 9, color: 0xffd890, color2: 0xff5020, life: rnd(0.3, 0.7) });
      }
      h.shake(10, 900);
      return tl.wait(1000);
    case 'heal':
    case 'item':
      sfx('heal');
      for (const p of pts) {
        fx.ring(p.x, p.foot, 12, (p.r / k) * 1.7, col, 0.8, { flat: 0.32 });
        for (let j = 0; j < 18; j++) {
          const a = (j / 18) * TAU * 2;
          fx.put(j % 4 === 0 ? 'petal' : 'spark', p.x + Math.cos(a) * p.r * 0.9, p.foot + Math.sin(a) * p.r * 0.25, { t: -j * 0.022, vx: -Math.sin(a) * 34 * k, vy: -rnd(80, 130) * k, drag: 0.7, size: rnd(7, 13), color: j % 3 ? col : 0xfff6c8, life: rnd(0.7, 1.1), vr: 2 });
        }
        fx.flash(p.x, p.y, (p.r / k) * 1.8, col, 0.7, 0.5);
        fx.light(p.x, p.y, 220, col, 1.5, 0.9);
      }
      return tl.wait(460);
    case 'buff':
      sfx('buff');
      for (const p of pts) {
        for (let j = 0; j < 3; j++) fx.ring(p.x, p.foot, (p.r / k) * 1.2, (p.r / k) * 1.35, col, 0.65, { flat: 0.32, delay: j * 0.1, dy: -(p.r / k) * 2.1 });
        for (let j = 0; j < 8; j++) fx.put('streak', p.x + rnd(-0.8, 0.8) * p.r, p.foot, { t: -rnd(0, 0.25), vy: -rnd(120, 220) * k, rot: Math.PI / 2, size: rnd(20, 34), color: col, life: 0.55 });
        fx.light(p.x, p.y, 200, col, 1.5, 0.7);
      }
      return tl.wait(440);
    case 'poison':
      sfx(from === 'hero' ? 'hit' : 'dark');
      for (const p of pts) {
        for (let j = 0; j < 14; j++) fx.put(j % 2 ? 'smoke' : 'ring', p.x + rnd(-0.8, 0.8) * p.r, p.y + rnd(-0.4, 0.8) * p.r, { t: -rnd(0, 0.25), vy: -rnd(20, 70) * k, size: j % 2 ? rnd(26, 46) : rnd(6, 13), grow: 0.5, color: j % 2 ? 0x7a30b0 : 0xd8a0ff, a: j % 2 ? 0.45 : 0.9, add: j % 2 === 0, life: rnd(0.5, 0.95) });
        fx.light(p.x, p.y, 160, 0x9040d0, 1.2, 0.6);
      }
      return tl.wait(330);
    case 'sleep':
      sfx('ice');
      for (const p of pts) {
        for (let j = 0; j < 9; j++) fx.put(j % 2 ? 'smoke' : 'star', p.x + rnd(-1, 1) * p.r, p.y - p.r + rnd(-10, 10), { t: -rnd(0, 0.4), vx: Math.sin(j) * 24, vy: rnd(10, 40) * k, size: j % 2 ? 46 : 13, grow: 0.4, color: 0x8c9cff, a: j % 2 ? 0.25 : 0.9, life: 1 });
        for (let j = 0; j < 3; j++) void tl.wait(j * 130).then(() => h.pop(p.x + (j * 12 - 6) * k, p.y - p.r * 0.7, 'z', 'zz'));
        fx.light(p.x, p.y, 190, 0x7084ff, 1.1, 0.9);
      }
      return tl.wait(560);
    case 'steal':
      sfx('cursor');
      for (const p of pts)
        for (let j = 0; j < 10; j++) fx.put('star', p.x, p.y, { t: -j * 0.02, vx: (src.x - p.x) * 1.9 + rnd(-30, 30), vy: (src.y - p.y) * 1.9 - 90 * k, g: 180 * k, size: rnd(8, 14), color: 0xffe080, life: 0.55 });
      return tl.wait(360);
    case 'smoke':
      sfx('run');
      for (const p of [src, ...pts]) for (let j = 0; j < 9; j++) fx.put('smoke', p.x + rnd(-1, 1) * 30 * k, p.foot - rnd(0, 60) * k, { vx: rnd(-40, 40) * k, vy: -rnd(5, 40) * k, size: rnd(60, 110), grow: 0.7, color: 0xb8b4c8, a: 0.55, add: false, life: rnd(0.7, 1.2) });
      return tl.wait(330);
  }
}

function beamTo(p: Parameters<import('./fx').Fx['draw']>[0], x0: number, y0: number, x1: number, y1: number, k: number) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const rot = Math.atan2(y1 - y0, x1 - x0);
  for (const [w, c, a] of [[30, 0xff7a28, 0.7], [11, 0xfff2d0, 1]] as const) p.sprite('#streak', (x0 + x1) / 2, (y0 + y1) / 2, 1, { rot, sx: len / 100, sy: (w * k) / 14, tint: c, alpha: a, add: true, lit: 0 });
  p.glow(x1, y1, 26 * k, 0xffd080, 0.9);
}
