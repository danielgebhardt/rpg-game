import Phaser from 'phaser';
import { FONT, FONT_BIG, textWidth } from '../../engine/textures';
import { GAME_NAME } from '../../name';
import { COLORS, UI } from '../../ui/ui';
import { playMusic, sfx, unlockAudio } from '../audio';
import { applySettings, game, setGame } from '../session';
import { hasSave, loadGame, newGame, saveInfo, type Slot } from '../state';
import { MAPS } from '../../data/maps';
import { fmtTime } from '../../ui/fieldmenu';


const PROLOGUE = [
  'For three hundred years the Dawnshard,',
  'a crystal of living light, kept the',
  'Long Night out of the land of Aldmere.',
  '',
  'Then, one quiet autumn night,',
  'the sky split open...',
];

export class TitleScene extends Phaser.Scene {
  private ui!: UI;
  constructor() {
    super('title');
  }

  create(data: { ending?: boolean }) {
    this.ui = new UI(this);
    applySettings();
    const W = this.scale.gameSize.width;
    const H = this.scale.gameSize.height;
    const g = this.add.graphics();
    g.fillGradientStyle(0x060818, 0x060818, 0x2a1a4a, 0x2a1a4a, 1);
    g.fillRect(0, 0, W, H);
    // stars
    for (let i = 0; i < 90; i++) {
      const s = this.add.image(Math.random() * W, Math.random() * H * 0.8, 'px').setScale(Math.random() < 0.15 ? 1 : 0.5).setAlpha(0.3 + Math.random() * 0.7);
      this.tweens.add({ targets: s, alpha: 0.1, yoyo: true, repeat: -1, duration: 800 + Math.random() * 2000, delay: Math.random() * 2000 });
    }
    // distant hills
    g.fillStyle(0x0c0a1a, 1);
    const pts: Phaser.Math.Vector2[] = [new Phaser.Math.Vector2(0, H)];
    for (let x = 0; x <= W; x += 10) pts.push(new Phaser.Math.Vector2(x, H * 0.82 - Math.sin(x * 0.03) * 14 - Math.sin(x * 0.011) * 22));
    pts.push(new Phaser.Math.Vector2(W, H));
    g.fillPoints(pts, true);

    // the shard: a big glowing crystal
    const cx = W / 2;
    const cy = H * 0.42;
    const glow = this.add.image(cx, cy, 'glow').setTint(0xffd080).setBlendMode(Phaser.BlendModes.ADD).setScale(3.2).setAlpha(0.55);
    this.tweens.add({ targets: glow, scale: 3.6, alpha: 0.35, yoyo: true, repeat: -1, duration: 1600, ease: 'Sine.inOut' });
    const shard = this.add.graphics({ x: cx, y: cy });
    shard.fillStyle(0xfff4c0, 1);
    shard.fillPoints([new Phaser.Math.Vector2(0, -34), new Phaser.Math.Vector2(14, -6), new Phaser.Math.Vector2(0, 30), new Phaser.Math.Vector2(-14, -6)], true);
    shard.fillStyle(0xffc860, 1);
    shard.fillPoints([new Phaser.Math.Vector2(0, -34), new Phaser.Math.Vector2(14, -6), new Phaser.Math.Vector2(0, 30)], true);
    shard.fillStyle(0xffffff, 1);
    shard.fillPoints([new Phaser.Math.Vector2(-3, -24), new Phaser.Math.Vector2(-8, -6), new Phaser.Math.Vector2(-2, -6)], true);
    this.tweens.add({ targets: shard, y: cy - 6, yoyo: true, repeat: -1, duration: 1800, ease: 'Sine.inOut' });
    this.time.addEvent({
      delay: 160,
      loop: true,
      callback: () => {
        const p = this.add.image(cx + Phaser.Math.Between(-16, 16), cy + Phaser.Math.Between(-20, 20), 'spark').setTint(0xffe8a0).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: p, y: p.y - 30, alpha: 0, duration: 1200, onComplete: () => p.destroy() });
      },
    });

    const title = GAME_NAME.toUpperCase();
    this.add.bitmapText(Math.round(W / 2), Math.round(H * 0.16), FONT_BIG, title).setOrigin(0.5, 0).setTint(0xffd860);
    this.add.bitmapText(Math.round(W / 2), Math.round(H * 0.16) + 26, FONT, 'A tale of Aldmere').setOrigin(0.5, 0).setTint(0xc8b8e8);
    this.add.bitmapText(4, H - 12, FONT, `v${__APP_VERSION__}`).setTint(0x5a5a7a);

    if (data.ending) {
      void this.ending();
      return;
    }
    const tap = this.add.bitmapText(Math.round(W / 2), Math.round(H * 0.7), FONT, 'Tap to start').setOrigin(0.5, 0);
    this.tweens.add({ targets: tap, alpha: 0.2, yoyo: true, repeat: -1, duration: 700 });
    const start = () => {
      unlockAudio();
      playMusic('title');
      tap.destroy();
      void this.menu();
    };
    this.input.once('pointerup', start);
    this.input.keyboard?.once('keydown', start);
    (window as unknown as { __rpg: Record<string, unknown> }).__rpg.title = this;
  }

  private async menu() {
    const W = this.scale.gameSize.width;
    const H = this.scale.gameSize.height;
    for (;;) {
      const save = hasSave();
      const r = await this.ui.choose([{ label: 'New Game' }, { label: 'Continue', disabled: !save }], { x: Math.round(W / 2 - 45), y: Math.round(H * 0.66), w: 90, cancel: false, start: save ? 1 : 0 });
      if (r === 0) {
        if (save && !(await this.ui.ask('Start a new game? Your saved game stays until you save over it. The autosave will be replaced.'))) continue;
        setGame(newGame());
        await this.prologue();
        this.scene.start('world', { intro: true });
        return;
      }
      if (r === 1) {
        const slot = await this.pickSlot();
        if (!slot) continue;
        const st = loadGame(slot);
        if (!st) continue;
        setGame(st);
        sfx('confirm');
        this.cameras.main.fadeOut(400, 0, 0, 0);
        await new Promise((res) => this.time.delayedCall(420, res));
        this.scene.start('world', {});
        return;
      }
    }
  }

  /** Continue from the manual save, or offer the autosave when it is newer (or the only one). */
  private async pickSlot(): Promise<Slot | null> {
    const man = saveInfo('manual');
    const auto = saveInfo('auto');
    if (!auto || (man && man.savedAt >= auto.savedAt)) return man ? 'manual' : null;
    if (!man) return 'auto';
    const W = this.scale.gameSize.width;
    const H = this.scale.gameSize.height;
    const row = (label: string, i: NonNullable<typeof man>) => ({ label, right: `${MAPS[i.map]?.name ?? ''} ${fmtTime(i.playtime)}` });
    const w = Math.min(W - 8, 200);
    const r = await this.ui.choose([row('Saved game', man), row('Autosave', auto)], { x: Math.round(W / 2 - w / 2), y: Math.round(H * 0.66) - 40, w, title: 'Continue from', start: 1, row: 16 });
    return r === 0 ? 'manual' : r === 1 ? 'auto' : null;
  }

  private async prologue() {
    const W = this.scale.gameSize.width;
    const H = this.scale.gameSize.height;
    this.cameras.main.fadeOut(600, 0, 0, 0);
    await new Promise((res) => this.time.delayedCall(620, res));
    this.children.removeAll(true);
    this.cameras.main.resetFX();
    this.cameras.main.setBackgroundColor(0x000000);
    const lines = PROLOGUE.map((l, i) => this.add.bitmapText(Math.round(W / 2), Math.round(H * 0.32 + i * 14), FONT, l).setOrigin(0.5, 0).setAlpha(0));
    for (const [i, l] of lines.entries()) this.tweens.add({ targets: l, alpha: 1, delay: i * 500, duration: 600 });
    const skip = this.add.bitmapText(W - 6, H - 14, FONT, 'Tap').setOrigin(1, 0).setTint(COLORS.dim);
    await Promise.race([new Promise((res) => this.time.delayedCall(lines.length * 500 + 2600, res)), this.ui.waitTap()]);
    this.ui.closeAll();
    skip.destroy();
    this.cameras.main.flash(500, 255, 240, 200);
    sfx('bolt');
    await new Promise((res) => this.time.delayedCall(700, res));
    void textWidth;
  }

  private async ending() {
    playMusic('title');
    await new Promise((res) => this.time.delayedCall(800, res));
    await this.ui.say('The Dawnshard shines again over Aldmere. Thank you for playing!');
    this.scene.restart({});
    void game;
  }
}
