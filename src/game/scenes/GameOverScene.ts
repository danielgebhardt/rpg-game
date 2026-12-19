import Phaser from 'phaser';
import { FONT_BIG, FONT } from '../../engine/textures';
import { UI } from '../../ui/ui';
import { playMusic } from '../audio';
import { setGame } from '../session';
import { loadGame } from '../state';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('gameover');
  }
  create() {
    const ui = new UI(this);
    const W = this.scale.gameSize.width;
    const H = this.scale.gameSize.height;
    this.cameras.main.setBackgroundColor(0x000000);
    playMusic('gameover');
    const t = this.add.bitmapText(Math.round(W / 2), Math.round(H * 0.35), FONT_BIG, 'GAME OVER').setOrigin(0.5).setTint(0xc04050).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, duration: 1500 });
    this.add.bitmapText(Math.round(W / 2), Math.round(H * 0.35) + 24, FONT, 'The light fades...').setOrigin(0.5).setTint(0x8a8aa8);
    this.time.delayedCall(1600, async () => {
      const save = loadGame();
      const r = await ui.choose([{ label: 'Load last save', disabled: !save }, { label: 'Title screen' }], { y: Math.round(H * 0.55), cancel: false, start: save ? 0 : 1 });
      if (r === 0 && save) {
        setGame(save);
        this.scene.start('world', {});
      } else this.scene.start('title', {});
    });
  }
}
