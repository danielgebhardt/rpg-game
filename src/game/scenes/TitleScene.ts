import Phaser from 'phaser';
import { FONT, FONT_BIG, textWidth } from '../../engine/textures';
import { GAME_NAME } from '../../name';
import { COLORS, UI } from '../../ui/ui';
import { playMusic, sfx, unlockAudio } from '../audio';
import { applySettings, setGame } from '../session';
import { hasSave, latestSave, loadGame, newGame, savesToOffer, slotName, type SaveInfo, type Slot } from '../state';
import { LOOK_NAME, switchLook } from '../../look';
import { MAPS } from '../../data/maps';
import { fmtTime } from '../../ui/fieldmenu';
import { bringInto, saveRow } from '../../ui/saves';


/** title menu row height: big targets for thumbs */
const BTN_ROW = 26;

const PROLOGUE = [
  'For three hundred years the Dawnshard,',
  'a crystal of living light, kept the',
  'Long Night out of the land of Aldmere.',
  '',
  'Then, one quiet autumn night,',
  'the sky split open...',
];

export class TitleScene extends Phaser.Scene {
  /** the sparks off the shard are only decoration */
  quiet = true;
  private ui!: UI;
  /** the screen this was laid out for, whether it can be laid out again right now, and whether the menu is open */
  private drawn = { w: 0, h: 0 };
  private still = false;
  private opened = false;
  constructor() {
    super('title');
  }

  /** `open`: picked on the opening screen, so that tap counts as the one to start */
  create(data: { open?: boolean } = {}) {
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

    const tap = this.add.bitmapText(Math.round(W / 2), Math.round(H * 0.7), FONT, 'Tap to start').setOrigin(0.5, 0);
    this.tweens.add({ targets: tap, alpha: 0.2, yoyo: true, repeat: -1, duration: 700 });
    const start = () => {
      this.opened = true;
      this.still = false;
      unlockAudio();
      playMusic('title');
      tap.destroy();
      void this.menu();
    };
    this.drawn = { w: W, h: H };
    this.still = !data.open;
    const shape = () => this.still && this.reshape(this.opened);
    this.opened = !!data.open;
    this.scale.on('resize', shape);
    this.events.once('shutdown', () => this.scale.off('resize', shape));
    if (data.open) start();
    else {
      this.input.once('pointerup', start);
      this.input.keyboard?.once('keydown', start);
    }
    (window as unknown as { __rpg: Record<string, unknown> }).__rpg.title = this;
  }

  /** Another screen shape: draw it all again, back at the menu. Never while a question, a page or the opening is up (typing on a phone changes the shape too). */
  private reshape(open: boolean) {
    if (this.scale.gameSize.width === this.drawn.w && this.scale.gameSize.height === this.drawn.h) return false;
    this.still = false;
    this.scene.restart({ open });
    return true;
  }

  private async menu() {
    const W = this.scale.gameSize.width;
    const H = this.scale.gameSize.height;
    for (;;) {
      if (this.reshape(true)) return;
      const save = hasSave();
      // big buttons for thumbs; under them, a snapshot of the save Continue loads
      const bw = Math.min(W - 40, 150);
      const by = Math.min(Math.round(H * 0.6), H - (4 * BTN_ROW + 16 + 58 + 14));
      const card = this.saveCard(latestSave(), by + 4 * BTN_ROW + 10 + 6);
      this.still = true;
      const r = await this.ui.choose([{ label: 'New Game' }, { label: save ? 'Continue' : 'Bring in a game' }, { label: 'Look', right: LOOK_NAME['2d'] }, { label: 'Other game' }], { x: Math.round(W / 2 - bw / 2), y: by, w: bw, cancel: false, start: save ? 1 : 0, row: BTN_ROW });
      this.still = false;
      for (const o of card) o.destroy();
      if (r === 3) {
        this.scene.start('pick');
        return;
      }
      if (r === 0) {
        if (save && !(await this.ui.ask('Start a new game? Your saved games stay. The autosave will be replaced.'))) continue;
        setGame(newGame());
        await this.prologue();
        this.scene.start('world', { intro: true });
        return;
      }
      if (r === 2) {
        if (!(await this.ui.ask('Switch to HD-2D? It has the same saved games. It looks richer, but uses more battery.'))) continue;
        switchLook(1, 'hd2d', false);
        return;
      }
      if (r === 1) {
        if (!save) {
          await bringInto(this.ui);
          continue;
        }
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

  /** A window with the party (sprite + level), where they are and the play time. */
  private saveCard(info: SaveInfo | null, y: number): Phaser.GameObjects.GameObject[] {
    if (!info) return [];
    const W = this.scale.gameSize.width;
    const w = Math.min(W - 16, 200);
    const x = Math.round(W / 2 - w / 2);
    const h = 58;
    const objs: Phaser.GameObjects.GameObject[] = [this.ui.win(x, y, w, h)];
    const n = info.party.length;
    const step = Math.min(46, (w - 16) / Math.max(1, n));
    const x0 = Math.round(W / 2 - (step * (n - 1)) / 2);
    info.party.forEach((p, i) => {
      const px = Math.round(x0 + i * step);
      const key = `ch_${p.id}`;
      if (this.textures.exists(key)) objs.push(this.add.sprite(px, y + 30, key, 0).setOrigin(0.5, 1));
      objs.push(this.add.bitmapText(px, y + 31, FONT, `Lv${p.level}`).setOrigin(0.5, 0).setTint(COLORS.gold));
    });
    objs.push(this.add.bitmapText(x + 8, y + h - 15, FONT, MAPS[info.map]?.name ?? '').setTint(0xffffff));
    objs.push(this.add.bitmapText(x + w - 8, y + h - 15, FONT, fmtTime(info.playtime)).setOrigin(1, 0).setTint(COLORS.dim));
    // above the window
    const d = (objs[0] as unknown as Phaser.GameObjects.Components.Depth).depth;
    for (const o of objs.slice(1)) (o as unknown as Phaser.GameObjects.Components.Depth).setDepth(d + 1);
    return objs;
  }

  /** Continue: the one save there is, or a pick from all that are worth offering, the newest first. */
  private async pickSlot(): Promise<Slot | null> {
    const all = savesToOffer();
    if (all.length < 2) return all[0]?.slot ?? null;
    const w = this.ui.panelW;
    const r = await this.ui.choose(all.map((i) => saveRow(slotName(i.slot), i, w)), { x: this.ui.panelX, w, y: Math.round(this.scale.gameSize.height * 0.5), title: 'Continue from', row: 24 });
    return all[r]?.slot ?? null;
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
}
