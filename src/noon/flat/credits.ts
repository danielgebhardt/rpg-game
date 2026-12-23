/** The last page, climbing past over the evening it ended on. */
import type Phaser from 'phaser';
import { FONT, FONT_BIG } from '../../engine/textures';
import { playMusic } from '../../game/audio';
import { COLORS, DEPTH_UI, wrap, type UI } from '../../ui/ui';
import { LINES } from '../story/credits';

/** logical pixels a second, and while a finger is down */
const SPEED = 15;
const FAST = 110;

export function rollCredits(s: Phaser.Scene, ui: UI): Promise<void> {
  playMusic('noonOwlight');
  const sky = s.add.graphics().setScrollFactor(0).setDepth(DEPTH_UI - 0.4);
  sky.fillGradientStyle(0x141a44, 0x141a44, 0x6a4068, 0x6a4068, 1).fillRect(0, 0, ui.W, ui.H);
  const roll = s.add.container(Math.round(ui.W / 2), 0).setDepth(DEPTH_UI + 1);
  let h = 0;
  const line = (text: string, color: number, font: string, gap: number) => {
    // the camera may be anywhere over the map: every part stays put on the screen
    roll.add(s.add.bitmapText(0, h, font, text).setOrigin(0.5, 0).setTint(color).setScrollFactor(0));
    h += gap;
  };
  LINES.forEach(([head, lines], i) => {
    if (head) for (const l of wrap(head, ui.panelW - 16)) line(l, 0xffd860, i ? FONT : FONT_BIG, i ? 15 : 26);
    for (const l of lines) for (const w of wrap(l, ui.panelW - 16)) line(w, COLORS.text, FONT, 14);
    h += 30;
  });
  roll.setScrollFactor(0);
  return new Promise((resolve) => {
    let y = ui.H;
    const pop = ui.modal({ key: (k) => (k === 'ok' || k === 'cancel') && (y -= 44), tap: () => {} }, [sky, roll]);
    const step = (_: number, dt: number) => {
      y -= ((s.input.activePointer.isDown ? FAST : SPEED) * Math.min(400, dt)) / 1000;
      roll.setY(Math.round(y));
      if (y > -h) return;
      s.events.off('update', step);
      pop();
      resolve();
    };
    s.events.on('update', step);
  });
}
