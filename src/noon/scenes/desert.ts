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
