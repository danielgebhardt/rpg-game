import Phaser from 'phaser';
import { characterFrames } from '../../art/chars';
import { MAPS } from '../../data/maps';
import { PixelCanvas } from '../../engine/pixel';
import { addSheet, addTexture, FONT, FONT_BIG } from '../../engine/textures';
import { getLook, LOOK_NAME, lookUrl, otherLook, setLook } from '../../look';
import { GAME_NAME } from '../../name';
import { HERO_IDS, HEROES } from '../../noon/data/heroes';
import { latest } from '../../noon/save';
import { COLORS, drawWindow } from '../../ui/ui';
import { sfx, unlockAudio } from '../audio';
import { applySettings } from '../session';
import { latestSave } from '../state';

const CARD = 72;

/**
 * The opening screen: the first game above, The Long Noon below, each with its newest save. The first game goes on in
 * this page, or in HD-2D on its own (experiments/hd2d/) by the switch in its half; the second is a page of its own (experiments/long-noon/), which reads the same browser storage.
 */
export class PickScene extends Phaser.Scene {
  private sel = 0;
  private gone = false;
  private labels: Phaser.GameObjects.BitmapText[] = [];
  private cursors: Phaser.GameObjects.Image[] = [];
  /** the switch between 2D and HD-2D: where a tap changes it */
  private look?: { hit: Phaser.Geom.Rectangle; flip: () => void };

  constructor() {
    super('pick');
  }

  create() {
    applySettings();
    this.gone = false;
    this.labels = [];
    this.cursors = [];
    for (const id of HERO_IDS) if (!this.textures.exists(`ch_n_${id}`)) addSheet(this, `ch_n_${id}`, characterFrames(HEROES[id].look));
    const W = this.scale.gameSize.width;
    const H = this.scale.gameSize.height;
    const mid = Math.round(H / 2);
    const one = latestSave();
    const two = latest();
    this.sel = two && (!one || (two.savedAt ?? 0) > one.savedAt) ? 1 : 0;

    this.night(W, mid);
    this.words(0, W, mid, GAME_NAME.toUpperCase(), 'A tale of Aldmere', COLORS.gold, 0xc8b8e8);
    this.card(0, W, mid, one ? one.party.map((p) => p.id) : ['kael', 'lyra', 'tobin', 'vex'], one ? 'Continue' : 'New Game', one ? (MAPS[one.map]?.name ?? '') : '', one?.party[0]?.level);

    this.lookSwitch(W, mid);

    this.day(W, mid, H - mid);
    this.words(mid, W, H - mid, `${GAME_NAME.toUpperCase()} II`, 'The Long Noon', 0xfff8e0, 0xffffff);
    const where = this.card(mid, W, H - mid, two ? two.party.map((u) => `n_${u.id}`) : HERO_IDS.map((id) => `n_${id}`), two ? 'Continue' : 'New Game', '', two?.party[0]?.level);
    // the second game's maps are only needed for this one name, so they load after the screen is up
    if (two) void import('../../noon/data/world').then((m) => where.active && where.setText(m.NOON_MAPS[two.map]?.name.split(':')[0] ?? ''), () => {});

    const line = this.add.graphics();
    line.fillStyle(0xffffff, 1).fillRect(0, mid - 1, W, 1);
    line.fillStyle(0x080818, 1).fillRect(0, mid, W, 1);
    this.add.bitmapText(4, 4, FONT, `v${__APP_VERSION__}`).setTint(0x5a5a7a);

    this.mark();
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => (this.look?.hit.contains(p.x, p.y) ? this.look.flip() : this.go(p.y < mid ? 0 : 1)));
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        this.sel = e.key === 'ArrowUp' ? 0 : 1;
        sfx('cursor');
        this.mark();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') this.look?.flip();
      else if (['Enter', ' ', 'z', 'Z'].includes(e.key)) this.go(this.sel);
    });

    // another screen shape: draw it again. Coming back from the second game's page can bring this one back as it was left.
    const again = () => !this.gone && this.scene.restart();
    const back = (e: PageTransitionEvent) => e.persisted && this.scene.restart();
    this.scale.on('resize', again);
    window.addEventListener('pageshow', back);
    this.events.once('shutdown', () => {
      this.scale.off('resize', again);
      window.removeEventListener('pageshow', back);
    });
    (window as unknown as { __rpg: Record<string, unknown> }).__rpg.pick = this;
  }

  private mark() {
    this.cursors.forEach((c, i) => c.setVisible(i === this.sel));
  }

  private go(game: number) {
    if (this.gone) return;
    this.gone = true;
    this.sel = game;
    this.mark();
    unlockAudio();
    sfx('confirm');
    if (game === 0 && getLook(1) === '2d') return void this.scene.start('title', { open: true });
    this.labels[game].setText('Loading...');
    this.cursors[game].setVisible(false);
    // a moment for the word to be drawn and the sound to be heard
    this.time.delayedCall(150, () => window.location.assign(lookUrl(game === 0 ? 1 : 2, 'hd2d')));
  }

  /** Which look the first game opens in: a small button in its half's right-hand corner, by the crystal. Left out where there's no room. */
  private lookSwitch(W: number, h: number) {
    this.look = undefined;
    const at = this.gap(0, h);
    const [w, tall] = [50, 32];
    if (at.size < tall + 4) return;
    const x = W - w - 8;
    const y = Math.round(at.y - tall / 2);
    drawWindow(this.add.graphics(), x, y, w, tall);
    this.add.bitmapText(Math.round(x + w / 2), y + 4, FONT, 'Look').setOrigin(0.5, 0).setTint(COLORS.dim);
    const now = this.add.bitmapText(Math.round(x + w / 2), y + 17, FONT, LOOK_NAME[getLook(1)]).setOrigin(0.5, 0).setTint(COLORS.gold);
    this.look = {
      // a little past its frame, for thumbs
      hit: new Phaser.Geom.Rectangle(x - 6, y - 6, w + 14, tall + 12),
      flip: () => {
        if (this.gone) return;
        unlockAudio();
        setLook(otherLook(getLook(1)));
        now.setText(LOOK_NAME[getLook(1)]);
        sfx('cursor');
      },
    };
  }

  private words(y: number, W: number, h: number, name: string, line: string, c1: number, c2: number) {
    const top = y + Math.round(h * 0.1);
    this.add.bitmapText(Math.round(W / 2), top, FONT_BIG, name).setOrigin(0.5, 0).setTint(c1);
    this.add.bitmapText(Math.round(W / 2), top + 24, FONT, line).setOrigin(0.5, 0).setTint(c2);
  }

  /** The middle of the space between a half's words and its card, and how big it is. */
  private gap(y: number, h: number): { y: number; size: number } {
    const from = y + Math.round(h * 0.1) + 36;
    const to = this.cardTop(y, h);
    return { y: Math.round((from + to) / 2), size: to - from };
  }
  private cardTop(y: number, h: number) {
    return y + h - CARD - Math.max(5, Math.round(h * 0.08));
  }

  private card(y0: number, W: number, h: number, who: string[], label: string, place: string, level?: number): Phaser.GameObjects.BitmapText {
    const y = this.cardTop(y0, h);
    const w = Math.min(W - 16, 200);
    const x = Math.round((W - w) / 2);
    drawWindow(this.add.graphics(), x, y, w, CARD);
    who.forEach((k, i) => this.textures.exists(`ch_${k}`) && this.add.sprite(Math.round(W / 2 + (i - (who.length - 1) / 2) * 34), y + 28, `ch_${k}`, 0).setOrigin(0.5, 1));
    const where = this.add.bitmapText(x + 9, y + 33, FONT, place).setTint(COLORS.dim);
    if (level) this.add.bitmapText(x + w - 9, y + 33, FONT, `Lv${level}`).setOrigin(1, 0).setTint(COLORS.gold);
    this.labels.push(this.add.bitmapText(Math.round(W / 2), y + 52, FONT, label).setOrigin(0.5, 0));
    this.cursors.push(this.add.image(Math.round(W / 2) - 38, y + 57, 'cursor'));
    return where;
  }

  private night(W: number, h: number) {
    const g = this.add.graphics();
    g.fillGradientStyle(0x060818, 0x060818, 0x2a1a4a, 0x2a1a4a, 1);
    g.fillRect(0, 0, W, h);
    for (let i = 0; i < 60; i++) {
      const s = this.add.image(Math.random() * W, Math.random() * h * 0.8, 'px').setScale(0.5).setAlpha(0.3 + Math.random() * 0.7);
      if (i % 3 === 0) this.tweens.add({ targets: s, alpha: 0.1, yoyo: true, repeat: -1, duration: 800 + Math.random() * 2000 });
    }
    const hills = this.add.graphics();
    hills.fillStyle(0x0c0a1a, 1);
    for (let x = 0; x < W; x++) {
      const t = Math.round(h - 26 - Math.sin(x * 0.03) * 9 - Math.sin(x * 0.011) * 12);
      hills.fillRect(x, t, 1, h - t);
    }
    const at = this.gap(0, h);
    if (at.size < 52) return;
    const glow = this.add.image(W / 2, at.y, 'glow').setTint(0xffd080).setBlendMode(Phaser.BlendModes.ADD).setScale(2).setAlpha(0.55);
    this.tweens.add({ targets: glow, scale: 2.3, alpha: 0.35, yoyo: true, repeat: -1, duration: 1600, ease: 'Sine.inOut' });
    const P = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
    const shard = this.add.graphics({ x: W / 2, y: at.y });
    shard.fillStyle(0xfff4c0, 1).fillPoints([P(0, -24), P(10, -4), P(0, 21), P(-10, -4)], true);
    shard.fillStyle(0xffc860, 1).fillPoints([P(0, -24), P(10, -4), P(0, 21)], true);
    this.tweens.add({ targets: shard, y: at.y - 4, yoyo: true, repeat: -1, duration: 1800, ease: 'Sine.inOut' });
  }

  private day(W: number, y: number, h: number) {
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x3f9ccc, 0x3f9ccc, 0xffe8a8, 0xffe8a8, 1);
    sky.fillRect(0, y, W, h);
    const at = this.gap(y, h);
    const r = 17;
    if (at.size >= 52) {
      const glow = this.add.image(W / 2, at.y - 4, 'glow').setTint(0xfff0a0).setBlendMode(Phaser.BlendModes.ADD).setScale(1.5).setAlpha(0.45);
      this.tweens.add({ targets: glow, scale: 1.8, yoyo: true, repeat: -1, duration: 2400, ease: 'Sine.inOut' });
      if (!this.textures.exists('noonsun')) {
        const d = new PixelCanvas(r * 2 + 1, r * 2 + 1);
        d.ellipse(r, r, r, r, 0xffd860);
        d.ellipse(r, r, r - 2, r - 2, 0xfffbe0);
        addTexture(this, 'noonsun', d);
      }
      this.add.image(Math.round(W / 2), at.y - 4, 'noonsun');
    }
    const dunes = this.add.graphics();
    const top = at.size >= 52 ? at.y + 24 : this.cardTop(y, h) - 4;
    for (const [c, o, f, a] of [[0xd88a4a, 0, 0.021, 9], [0xc06a3e, 14, 0.034, 7], [0x8a4038, 30, 0.027, 6]]) {
      dunes.fillStyle(c, 1);
      for (let x = 0; x < W; x++) {
        const t = Math.round(top + o - Math.sin(x * f + o) * a);
        dunes.fillRect(x, t, 1, y + h - t);
      }
    }
  }
}
