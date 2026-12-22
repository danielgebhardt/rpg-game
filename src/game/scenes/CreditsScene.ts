import Phaser from 'phaser';
import { CLASSES } from '../../data/classes';
import { MAPS } from '../../data/maps';
import { FONT, FONT_BIG } from '../../engine/textures';
import { GAME_NAME } from '../../name';
import { fmtTime } from '../../ui/fieldmenu';
import { wrap } from '../../ui/ui';
import { playMusic, sfx } from '../audio';
import { creditLines } from '../credits';
import { game } from '../session';

/** How fast the roll climbs, and how much faster while a finger is held down (logical pixels a second). */
const SPEED = 17;
const FAST = 110;
const GAP = 13;
const T = 16;

/**
 * The end: the sun comes up over Aldmere while the party walks home along the road and the credits climb past
 * (../credits.ts writes them from the save). When the roll is over a tap goes back to the game, which carries on.
 */
export class CreditsScene extends Phaser.Scene {
  private roll!: Phaser.GameObjects.Container;
  private length = 0;
  private over = false;
  private walkers: Phaser.GameObjects.Sprite[] = [];
  private road: Phaser.GameObjects.Image[] = [];

  constructor() {
    super('credits');
  }

  create() {
    const st = game();
    const W = this.scale.gameSize.width;
    const H = this.scale.gameSize.height;
    this.over = false;
    this.walkers = [];
    this.road = [];
    playMusic('daybreak');
    (window as unknown as { __rpg: Record<string, unknown> }).__rpg.credits = this;

    // the sky: night first, then the morning fades up over it, and the sun behind the hills
    const ground = Math.round(H * 0.8);
    this.add.graphics().fillGradientStyle(0x0a1030, 0x0a1030, 0x3a2a58, 0x3a2a58, 1).fillRect(0, 0, W, ground);
    const day = this.add.graphics().fillGradientStyle(0x3a70b8, 0x3a70b8, 0xffc088, 0xffc088, 1).fillRect(0, 0, W, ground).setAlpha(0);
    this.tweens.add({ targets: day, alpha: 1, duration: 26000, ease: 'Sine.inOut' });
    // a soft shade over the sky (but not the sun), so white text stays readable on it
    this.add.graphics().fillStyle(0x101830, 0.34).fillRect(0, 0, W, ground);
    const halo = this.add.image(W * 0.5, ground + 20, 'glow').setTint(0xffa850).setBlendMode(Phaser.BlendModes.ADD).setScale(3.5).setAlpha(0.4);
    const sun = this.add.circle(W * 0.5, ground + 20, 17, 0xffb860);
    this.tweens.add({ targets: [sun, halo], y: Math.round(H * 0.6), duration: 34000, ease: 'Sine.out' });
    this.tweens.add({ targets: halo, scale: 5, alpha: 0.6, duration: 34000 });
    const hills = this.add.graphics();
    for (const [col, base, amp, k] of [[0x4a5a78, 0.77, 15, 0.021], [0x35604a, 0.8, 9, 0.034]] as const) {
      const pts = [new Phaser.Math.Vector2(0, H)];
      for (let x = 0; x <= W + 8; x += 8) pts.push(new Phaser.Math.Vector2(x, H * base - Math.sin(x * k + 1) * amp));
      pts.push(new Phaser.Math.Vector2(W, H));
      hills.fillStyle(col, 1).fillPoints(pts, true);
    }

    // the road home, and four people on it
    this.add.rectangle(0, ground, W, H - ground, 0x58a23c).setOrigin(0);
    const roadY = Math.round(ground + (H - ground) * 0.4);
    this.add.rectangle(0, roadY - 5, W, 17, 0xc8a468).setOrigin(0);
    for (let i = 0; i < Math.ceil(W / 18) + 1; i++) this.road.push(this.add.image(i * 18, roadY + ((i * 7) % 11), 'px').setTint(i % 2 ? 0xa8844c : 0xe0c088).setScale(1.5, 1));
    st.party.forEach((h, i) => {
      const x = Math.round(W / 2 + ((st.party.length - 1) / 2 - i) * 24);
      this.walkers.push(this.add.sprite(x, roadY + 8, `ch_${h.id}`, 0).setOrigin(0.5, 1));
    });

    // the text climbs behind the hills' edge: everything below the sky is drawn over it
    this.roll = this.add.container(0, Math.round(ground * 0.95));
    let y = 0;
    const text = (s: string, font: string, tint: number) => {
      for (const l of font === FONT ? wrap(s, W - 36) : [s]) {
        this.roll.add(this.add.bitmapText(Math.round(W / 2), y, font, l).setOrigin(0.5, 0).setTint(tint));
        y += font === FONT ? GAP : 24;
      }
    };
    const heroes = Object.fromEntries(st.party.map((h) => [h.id, `${CLASSES[h.id].hero}, level ${h.level}`]));
    for (const l of creditLines(st, { title: GAME_NAME, time: fmtTime(st.playtime), heroes, places: Object.keys(MAPS).length })) {
      if (l.kind === 'gap') y += l.size ?? 18;
      else if (l.kind === 'title') text(l.text, FONT_BIG, 0xffe080);
      else text(l.text, FONT, l.kind === 'head' ? 0xffd860 : 0xffffff);
    }
    this.length = y;
    this.children.moveBelow(this.roll as Phaser.GameObjects.GameObject, hills as Phaser.GameObjects.GameObject);
    this.cameras.main.fadeIn(1500, 0, 0, 0);
  }

  override update(time: number, dt: number) {
    const step = Math.floor(time / 170) % 4;
    // sideways walk: stand, left foot, stand, right foot
    this.walkers.forEach((w, i) => w.setFrame(FRAME_RIGHT + [0, 1, 0, 2][(step + i) % 4]));
    const W = this.scale.gameSize.width;
    for (const r of this.road) {
      r.x -= dt * 0.028;
      if (r.x < -4) r.x += this.road.length * 18;
    }
    if (this.over) return;
    const held = this.input.activePointer.isDown || !!this.input.keyboard?.checkDown(this.input.keyboard.addKey('SPACE'));
    this.roll.y -= ((held ? FAST : SPEED) * dt) / 1000;
    if (this.roll.y + this.length < -T) this.theEnd(W);
  }

  private theEnd(W: number) {
    this.over = true;
    const H = this.scale.gameSize.height;
    sfx('holy');
    const end = this.add.bitmapText(Math.round(W / 2), Math.round(H * 0.26), FONT_BIG, 'THE END').setOrigin(0.5, 0).setTint(0xffe080).setAlpha(0);
    const tap = this.add.bitmapText(Math.round(W / 2), Math.round(H * 0.26) + 36, FONT, 'Tap to go home').setOrigin(0.5, 0).setAlpha(0);
    this.tweens.add({ targets: end, alpha: 1, duration: 1800 });
    this.tweens.add({ targets: tap, alpha: 1, delay: 2200, duration: 600, onComplete: () => this.tweens.add({ targets: tap, alpha: 0.3, yoyo: true, repeat: -1, duration: 800 }) });
    // a moment to look at it, so the tap that sped up the roll doesn't end it
    this.time.delayedCall(2200, () => {
      const home = () => {
        this.input.off('pointerup', home);
        this.input.keyboard?.off('keydown', home);
        this.cameras.main.fadeOut(900, 0, 0, 0);
        this.time.delayedCall(950, () => this.scene.start('world', {}));
      };
      this.input.on('pointerup', home);
      this.input.keyboard?.on('keydown', home);
    });
  }
}

/** first of the three frames of a walk to the right (stand, left foot, right foot) */
const FRAME_RIGHT = 6;
