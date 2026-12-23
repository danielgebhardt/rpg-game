/** Battle effects: what a blow or a spell looks like. */
import Phaser from 'phaser';
import { FONT } from '../../engine/textures';
import { sfx } from '../../game/audio';

type Pt = { x: number; y: number };
const ADD = Phaser.BlendModes.ADD;
const COLOR: Record<string, number> = { fire: 0xff7030, ice: 0x80e0ff, bolt: 0xfff060, holy: 0xfff0a0, dark: 0xa040ff, heal: 0x80ff9a, item: 0xc0ffe0, buff: 0xffc060, poison: 0xa050e0, sleep: 0x90a0ff, meteor: 0xffd080, steal: 0xffe080 };
export const fxColor = (fx: string) => COLOR[fx] ?? 0xffffff;
export const wait = (s: Phaser.Scene, ms: number) => new Promise<void>((r) => s.time.delayedCall(ms, r));

export function flash(s: Phaser.Scene, p: Pt, col: number) {
  const g = s.add.image(p.x, p.y, 'glow').setTint(col).setBlendMode(ADD).setScale(0.6).setDepth(899);
  s.tweens.add({ targets: g, scale: 1.6, alpha: 0, duration: 350, onComplete: () => g.destroy() });
}

export function burst(s: Phaser.Scene, p: Pt, col: number, n: number, o: { vy: number; spread: number; life: number; tex: string; scale: number }) {
  for (let i = 0; i < n; i++) {
    const q = s.add.image(p.x + Phaser.Math.Between(-o.spread, o.spread), p.y + Phaser.Math.Between(-6, 6), o.tex).setTint(col).setScale(o.scale).setDepth(900).setBlendMode(ADD);
    s.tweens.add({ targets: q, y: q.y + o.vy * (0.6 + Math.random() * 0.8), x: q.x + Phaser.Math.Between(-8, 8), alpha: 0, duration: o.life * (0.6 + Math.random() * 0.6), delay: Math.random() * 120, onComplete: () => q.destroy() });
  }
}

/** Shows `fx` landing on each point and resolves when the damage numbers may pop. */
export async function playFx(s: Phaser.Scene, fx: string, pts: Pt[], fromHero: boolean) {
  const col = fxColor(fx);
  const cam = s.cameras.main;
  switch (fx) {
    case 'attack':
    case 'slash':
      for (const p of pts) {
        const a = s.add.image(p.x, p.y, 'slash').setDepth(900).setScale(fromHero ? 1.4 : 1.1).setFlipX(!fromHero);
        s.tweens.add({ targets: a, alpha: 0, angle: fromHero ? 30 : -30, duration: 220, onComplete: () => a.destroy() });
      }
      sfx(fromHero ? 'hit' : 'enemyHit');
      if (!fromHero) cam.shake(120, 0.006);
      return wait(s, 160);
    case 'bite':
      for (const p of pts)
        for (const dy of [-6, 6]) {
          const a = s.add.rectangle(p.x, p.y + dy * 2, 22, 3, 0xffffff).setDepth(900);
          s.tweens.add({ targets: a, y: p.y + dy * 0.3, alpha: 0, duration: 200, onComplete: () => a.destroy() });
        }
      sfx('enemyHit');
      cam.shake(140, 0.008);
      return wait(s, 180);
    case 'fire':
      sfx('fire');
      for (const p of pts) {
        burst(s, { x: p.x, y: p.y + 10 }, col, 18, { vy: -60, spread: 14, life: 500, tex: 'px', scale: 2 });
        flash(s, p, col);
      }
      return wait(s, 380);
    case 'ice':
      sfx('ice');
      for (const p of pts) {
        for (let k = 0; k < 4; k++) {
          const a = s.add.image(p.x - 14 + k * 9, p.y - 50, 'iceShard').setDepth(900);
          s.tweens.add({ targets: a, y: p.y - 4 + (k % 2) * 6, duration: 200 + k * 50, onComplete: () => s.tweens.add({ targets: a, alpha: 0, duration: 200, onComplete: () => a.destroy() }) });
        }
        flash(s, p, col);
      }
      return wait(s, 420);
    case 'bolt':
      sfx('bolt');
      for (const p of pts) {
        const a = s.add.image(p.x, p.y, 'bolt').setOrigin(0.5, 1).setScale(1, 2.5).setTint(0xfff8a0).setDepth(900).setBlendMode(ADD);
        s.tweens.add({ targets: a, alpha: 0, duration: 260, delay: 60, onComplete: () => a.destroy() });
        flash(s, p, col);
      }
      cam.flash(80, 255, 255, 200);
      return wait(s, 360);
    case 'holy':
      sfx('holy');
      for (const p of pts) {
        const a = s.add.rectangle(p.x, 0, 26, p.y + 20, 0xfff8d0, 0).setOrigin(0.5, 0).setDepth(900).setBlendMode(ADD);
        s.tweens.add({ targets: a, fillAlpha: 0.7, yoyo: true, duration: 220, onComplete: () => a.destroy() });
        burst(s, p, col, 12, { vy: -40, spread: 20, life: 600, tex: 'star', scale: 1 });
      }
      return wait(s, 460);
    case 'dark':
      sfx('dark');
      for (const p of pts)
        for (let k = 0; k < 3; k++) {
          const a = s.add.image(p.x, p.y, 'glow').setTint(0x8030d0).setScale(1.6).setAlpha(0).setDepth(900);
          s.tweens.add({ targets: a, scale: 0.1, alpha: 0.9, duration: 300, delay: k * 90, onComplete: () => a.destroy() });
        }
      return wait(s, 480);
    case 'meteor':
      sfx('bolt');
      cam.flash(400, 255, 240, 180);
      for (let k = 0; k < 12; k++) {
        const p = pts[k % Math.max(1, pts.length)] ?? { x: 80, y: 100 };
        const a = s.add.image(p.x + 60, p.y - 120, 'star').setTint(col).setScale(1.5).setDepth(900).setBlendMode(ADD);
        s.tweens.add({ targets: a, x: p.x + Phaser.Math.Between(-12, 12), y: p.y + Phaser.Math.Between(-8, 8), duration: 240, delay: k * 45, onComplete: () => (flash(s, a, 0xffc060), a.destroy()) });
      }
      cam.shake(500, 0.01);
      return wait(s, 800);
    case 'heal':
    case 'item':
      sfx('heal');
      for (const p of pts) burst(s, { x: p.x, y: p.y + 14 }, col, 14, { vy: -50, spread: 12, life: 600, tex: 'spark', scale: 1 });
      return wait(s, 400);
    case 'buff':
      sfx('buff');
      for (const p of pts) {
        const a = s.add.image(p.x, p.y + 16, 'glow').setTint(col).setScale(1.2, 0.4).setDepth(900).setBlendMode(ADD);
        s.tweens.add({ targets: a, y: p.y - 18, alpha: 0, duration: 500, onComplete: () => a.destroy() });
      }
      return wait(s, 420);
    case 'poison':
      sfx(fromHero ? 'hit' : 'dark');
      for (const p of pts) burst(s, p, col, 10, { vy: -30, spread: 12, life: 500, tex: 'px', scale: 2 });
      return wait(s, 300);
    case 'sleep':
      sfx('ice');
      for (const p of pts)
        for (let k = 0; k < 3; k++) {
          const z = s.add.bitmapText(p.x + k * 5, p.y, FONT, 'z').setTint(0xa0b0ff).setDepth(900);
          s.tweens.add({ targets: z, y: p.y - 24, x: z.x + 8, alpha: 0, duration: 700, delay: k * 120, onComplete: () => z.destroy() });
        }
      return wait(s, 500);
    case 'steal':
      sfx('buy');
      for (const p of pts) burst(s, p, col, 9, { vy: -26, spread: 14, life: 450, tex: 'spark', scale: 1 });
      return wait(s, 240);
    case 'smoke':
      sfx('run');
      for (const p of pts) burst(s, p, 0xc0c0c8, 8, { vy: -20, spread: 18, life: 600, tex: 'glow', scale: 0.4 });
      return wait(s, 300);
    default:
      sfx('buff');
      return wait(s, 200);
  }
}
