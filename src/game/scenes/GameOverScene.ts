import Phaser from 'phaser';
import { FONT_BIG, FONT, textWidth } from '../../engine/textures';
import { clip, UI } from '../../ui/ui';
import { playMusic } from '../audio';
import { MAPS } from '../../data/maps';
import { fmtTime } from '../../ui/fieldmenu';
import { setGame, waysBack } from '../session';
import { slotName } from '../state';
import { takeBack } from '../../ui/saveflow';
import { saveWindows } from '../../ui/saves';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('gameover');
  }
  /** `broken`: here because something went wrong in the game, not because the party fell */
  create(data: { broken?: boolean } = {}) {
    const ui = new UI(this);
    const W = this.scale.gameSize.width;
    const H = this.scale.gameSize.height;
    this.cameras.main.setBackgroundColor(0x000000);
    if (!data.broken) playMusic('gameover');
    const t = this.add.bitmapText(Math.round(W / 2), Math.round(H * 0.35), FONT_BIG, data.broken ? 'SORRY' : 'GAME OVER').setOrigin(0.5).setTint(0xc04050).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, duration: 1500 });
    this.add.bitmapText(Math.round(W / 2), Math.round(H * 0.35) + 24, FONT, data.broken ? 'Something went wrong here.' : 'The light fades...').setOrigin(0.5).setTint(0x8a8aa8);
    this.time.delayedCall(1600, async () => {
      const ways = waysBack();
      const w = Math.min(W - 8, 209);
      // name the place, cut where the time needs the room
      const rows = ways.map((k) => {
        if (!k.info) return { label: 'Try again' };
        const right = `Lv${k.info.level}  ${fmtTime(k.info.playtime)}`;
        return { label: clip(`${k.info.slot === 'auto' ? 'Autosave' : slotName(k.info.slot)}: ${MAPS[k.info.map].name}`, w - 38 - textWidth(right)), right };
      });
      for (;;) {
        const r = await ui.choose([...rows, { label: 'Title screen' }], { x: Math.round((W - w) / 2), y: Math.round(H * 0.5), w, row: 20, cancel: false });
        if (!ways[r]) return void this.scene.start('title', { open: true });
        const st = await takeBack(saveWindows(ui, Math.round(H * 0.5)), ways[r]);
        if (!st) continue;
        setGame(st);
        return void this.scene.start('world', {});
      }
    });
  }
}
