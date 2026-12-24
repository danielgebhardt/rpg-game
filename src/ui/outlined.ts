/** Words and numbers over a battle. */
import Phaser from 'phaser';
import { FONT, textWidth } from '../engine/textures';

/** A word or number with a dark edge, readable over anything; `y` is its bottom. */
export function outlined(scene: Phaser.Scene, x: number, y: number, text: string, color: number, scale: number) {
  const at = (dx: number, dy: number, tint: number) => scene.add.bitmapText(dx * scale, dy * scale, FONT, text).setOrigin(0.5, 1).setScale(scale).setTint(tint);
  const edge = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]].map(([dx, dy]) => at(dx, dy, 0x100818));
  const half = (textWidth(text) * scale) / 2 + 3;
  return scene.add.container(Math.round(Phaser.Math.Clamp(x, half, scene.scale.gameSize.width - half)), y, [...edge, at(0, 0, color)]).setDepth(950);
}
