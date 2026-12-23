/** Scenery the title and the battles share: a sun that doesn't move, and dunes. */
import Phaser from 'phaser';
import { PixelCanvas } from '../../engine/pixel';
import { addTexture } from '../../engine/textures';

export function sun(s: Phaser.Scene, cx: number, cy: number, r: number) {
  const glow = s.add.image(cx, cy, 'glow').setTint(0xfff4c8).setScale(r / 10).setAlpha(0.7);
  const key = `noon_sun${r}`;
  if (!s.textures.exists(key)) {
    const d = new PixelCanvas(r * 2 + 1, r * 2 + 1);
    d.ellipse(r, r, r, r, 0xffd860);
    d.ellipse(r, r, r - 2, r - 2, 0xfffbe0);
    addTexture(s, key, d);
  }
  return [glow, s.add.image(cx, cy, key)] as const;
}

export function dunes(s: Phaser.Scene, y: number, h: number, W: number) {
  const g = s.add.graphics();
  for (const [c, o, f, a] of [[0xd88a4a, 0, 0.021, 9], [0xc06a3e, 14, 0.034, 7], [0x8a4038, 30, 0.027, 6]]) {
    g.fillStyle(c, 1);
    for (let x = 0; x < W; x++) {
      const t = Math.round(y + o - Math.sin(x * f + o) * a);
      g.fillRect(x, t, 1, Math.max(0, y + h - t));
    }
  }
  return g;
}

export function desertField(s: Phaser.Scene, W: number, H: number) {
  const mid = Math.floor(H * 0.45);
  const g = s.add.graphics();
  g.fillGradientStyle(0x58b0d8, 0x58b0d8, 0xffe8a8, 0xffe8a8, 1).fillRect(0, 0, W, mid);
  sun(s, Math.round(W * 0.7), Math.round(H * 0.26), 15);
  dunes(s, mid - 26, 60, W);
  const f = s.add.graphics();
  f.fillGradientStyle(0xe8b868, 0xe8b868, 0xc88a48, 0xc88a48, 1).fillRect(0, mid, W, H - mid);
  f.fillStyle(0xb87a40, 0.6);
  for (let i = 1; i < 8; i++) f.fillRect(0, Math.floor(mid + Math.pow(i / 8, 1.8) * (H - mid)), W, 1);
}

/** What stands behind a battle. */
export type Backdrop = 'desert' | 'coast' | 'cave' | 'tower' | 'sea' | 'beach' | 'night';
export function backdrop(s: Phaser.Scene, bg: Backdrop, W: number, H: number) {
  if (bg === 'desert') return desertField(s, W, H);
  const mid = Math.floor(H * 0.45);
  const g = s.add.graphics();
  const rnd = new Phaser.Math.RandomDataGenerator([bg]);
  if (bg === 'sea' || bg === 'beach') {
    // a day that won't move on: flat bright water, clouds stood in a row
    g.fillGradientStyle(0x4aa8d8, 0x4aa8d8, 0xd8f0f0, 0xd8f0f0, 1).fillRect(0, 0, W, mid - 34);
    sun(s, Math.round(W * 0.74), 78, 13);
    for (let i = 0; i < 5; i++) {
      const x = i * (W / 4) - 10;
      g.fillStyle(0xffffff, 0.75).fillEllipse(x, mid - 50, 44, 12).fillEllipse(x + 8, mid - 56, 24, 12);
    }
    g.fillGradientStyle(0x3a90b0, 0x3a90b0, 0x58b8c0, 0x58b8c0, 1).fillRect(0, mid - 34, W, 36);
    g.fillStyle(0xe8ffff, 0.6);
    for (let i = 0; i < 16; i++) g.fillRect(rnd.between(0, W), mid - 30 + rnd.between(0, 28), rnd.between(4, 14), 1);
    if (bg === 'sea') {
      // the other ships, and the deck underfoot
      for (const x of [0.08, 0.3, 0.52, 0.93]) {
        const X = Math.round(W * x);
        g.fillStyle(0x4a3430, 1).fillRect(X - 12, mid - 32, 24, 5).fillRect(X, mid - 66, 2, 34);
        g.fillStyle(0xd8ccb0, 1).fillRect(X - 9, mid - 60, 20, 18);
      }
      g.fillGradientStyle(0xb88850, 0xb88850, 0x7a5434, 0x7a5434, 1).fillRect(0, mid, W, H - mid);
      g.fillStyle(0x5a3a24, 1).fillRect(0, mid - 8, W, 3).fillRect(0, mid - 1, W, 2);
      for (let x = 6; x < W; x += 24) g.fillRect(x, mid - 8, 3, 8);
      g.lineStyle(1, 0x5a3a24, 0.6);
      for (let i = -12; i <= 12; i++) g.lineBetween(W / 2 + i * 14, mid, W / 2 + i * 46, H);
    } else {
      g.fillGradientStyle(0xf0dca0, 0xf0dca0, 0xc8a468, 0xc8a468, 1).fillRect(0, mid, W, H - mid);
      g.fillStyle(0xa88450, 0.7);
      for (let i = 0; i < 46; i++) g.fillRect(rnd.between(0, W), mid + Math.pow(rnd.frac(), 1.4) * (H - mid), rnd.between(2, 6), 1);
    }
  } else if (bg === 'coast' || bg === 'night') {
    // a morning that hasn't: stars, a grey sea, one line of light
    g.fillGradientStyle(0x101a40, 0x101a40, 0x5a5a88, 0x5a5a88, 1).fillRect(0, 0, W, mid - 34);
    for (let i = 0; i < 26; i++) s.add.image(rnd.between(0, W), rnd.between(50, mid - 60), 'px').setScale(0.5).setAlpha(rnd.realInRange(0.3, 0.9));
    g.fillStyle(bg === 'night' ? 0x7a80b0 : 0xe0a878, 1).fillRect(0, mid - 36, W, 2);
    g.fillGradientStyle(0x2a3a68, 0x2a3a68, 0x3a5a80, 0x3a5a80, 1).fillRect(0, mid - 34, W, 36);
    g.fillStyle(0x8aa0c0, 0.6);
    for (let i = 0; i < 18; i++) g.fillRect(rnd.between(0, W), mid - 30 + rnd.between(0, 28), rnd.between(4, 12), 1);
    g.fillGradientStyle(0x6a8058, 0x6a8058, 0x3c5040, 0x3c5040, 1).fillRect(0, mid, W, H - mid);
    g.fillStyle(0x2c3c34, 0.8);
    for (let i = 0; i < 40; i++) {
      const y = mid + Math.pow(rnd.frac(), 1.4) * (H - mid);
      g.fillRect(rnd.between(0, W), y, 2, 4).fillRect(rnd.between(0, W), y, 1, 3);
    }
  } else {
    const c = bg === 'cave' ? { top: 0x0a0c18, low: 0x26304a, far: 0x161c30, ground: [0x3e4a5e, 0x1e2636], glow: 0x60c8ff } : { top: 0x1a1620, low: 0x4a4048, far: 0x322a34, ground: [0x7a6a5c, 0x443a38], glow: 0xffd080 };
    g.fillGradientStyle(c.top, c.top, c.low, c.low, 1).fillRect(0, 0, W, mid);
    for (let x = -10; x < W + 20; x += rnd.between(26, 40)) {
      const w = rnd.between(10, 20);
      g.fillStyle(c.far, 1);
      if (bg === 'cave') g.fillTriangle(x, 0, x + w, 0, x + w / 2, rnd.between(70, 150)).fillTriangle(x - 4, mid, x + w + 4, mid, x + w / 2, mid - rnd.between(14, 40));
      else g.fillRect(x, 0, w, mid);
    }
    if (bg === 'tower') {
      // tall windows letting in the wrong light
      for (const x of [0.18, 0.52, 0.86]) {
        g.fillStyle(0xfff0c0, 0.9).fillRect(Math.round(W * x) - 7, 70, 14, 60);
        g.fillStyle(0x3a2c30, 1).fillRect(Math.round(W * x) - 1, 70, 2, 60).fillRect(Math.round(W * x) - 7, 98, 14, 2);
        g.fillStyle(0xffe8a0, 0.12).fillPoints([[x * W - 7, 130], [x * W + 7, 130], [x * W - 20, H], [x * W - 60, H]].map(([a, b]) => new Phaser.Math.Vector2(a, b)), true);
      }
    }
    g.fillGradientStyle(c.ground[0], c.ground[0], c.ground[1], c.ground[1], 1).fillRect(0, mid, W, H - mid);
    g.fillStyle(0x000000, 0.25);
    for (let i = 1; i < 8; i++) g.fillRect(0, Math.floor(mid + Math.pow(i / 8, 1.8) * (H - mid)), W, 1);
    for (let i = 0; i < 12; i++) {
      const d = s.add.image(rnd.between(0, W), rnd.between(80, H - 10), 'px').setTint(c.glow).setAlpha(0.7).setBlendMode(Phaser.BlendModes.ADD);
      s.tweens.add({ targets: d, y: d.y - 40, alpha: 0, duration: 3000 + rnd.between(0, 3000), repeat: -1, delay: rnd.between(0, 3000) });
    }
  }
}
