/** The opening screen: the first game above, The Long Noon below. */
import Phaser from 'phaser';
import { MAPS } from '../../data/maps';
import { battleFrames, characterFrames } from '../../art/chars';
import { PixelCanvas } from '../../engine/pixel';
import { addSheet, addTexture, FONT, FONT_BIG } from '../../engine/textures';
import { playMusic, sfx, unlockAudio } from '../../game/audio';
import { applySettings } from '../../game/session';
import { latestSave } from '../../game/state';
import { COLORS, drawWindow, UI } from '../../ui/ui';
import { FOE_ART } from '../art/foes';
import { CALLINGS } from '../data/callings';
import { HEROES, HERO_IDS } from '../data/heroes';
import { newGame } from '../rules/state';
import { latest } from '../save';
import { setNoon } from '../session';
import { peopleSheets } from '../art/people';
import { noonTiles } from '../art/tiles';
import { NOON_MAPS } from '../data/world';
import { dunes, sun } from './desert';

const FIRST = ['kael', 'lyra', 'tobin', 'vex'];

/** Called 'title' because the shared BootScene opens a scene of that name when its textures are ready. */
export class PickScene extends Phaser.Scene {
  constructor() {
    super('title');
  }

  create(data: { lost?: boolean }) {
    this.art();
    applySettings();
    const ui = new UI(this);
    const W = this.scale.gameSize.width;
    const H = this.scale.gameSize.height;
    const mid = Math.round(H / 2);
    const cx = Math.round(W / 2);
    const at = (half: number, share: number) => Math.round(half * mid + share * mid);

    const g = this.add.graphics();
    g.fillGradientStyle(0x060818, 0x060818, 0x2a1a4a, 0x2a1a4a, 1).fillRect(0, 0, W, mid);
    g.fillGradientStyle(0x58b0d8, 0x58b0d8, 0xffe8a8, 0xffe8a8, 1).fillRect(0, mid, W, H - mid);

    // the first game: night, and the shard
    for (let i = 0; i < 50; i++) {
      const s = this.add.image(Math.random() * W, Math.random() * mid * 0.8, 'px').setScale(0.5).setAlpha(0.3 + Math.random() * 0.7);
      this.tweens.add({ targets: s, alpha: 0.1, yoyo: true, repeat: -1, duration: 800 + Math.random() * 2000 });
    }
    g.fillStyle(0x0c0a1a, 1);
    for (let x = 0; x < W; x++) {
      const t = Math.round(mid - 26 - Math.sin(x * 0.03) * 9 - Math.sin(x * 0.011) * 12);
      g.fillRect(x, t, 1, mid - t);
    }
    const cy = at(0, 0.41);
    const glow = this.add.image(cx, cy, 'glow').setTint(0xffd080).setBlendMode(Phaser.BlendModes.ADD).setScale(2).setAlpha(0.55);
    this.tweens.add({ targets: glow, scale: 2.4, alpha: 0.35, yoyo: true, repeat: -1, duration: 1600, ease: 'Sine.inOut' });
    const P = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
    const shard = this.add.graphics({ x: cx, y: cy });
    shard.fillStyle(0xfff4c0, 1).fillPoints([P(0, -24), P(10, -4), P(0, 21), P(-10, -4)], true);
    shard.fillStyle(0xffc860, 1).fillPoints([P(0, -24), P(10, -4), P(0, 21)], true);
    this.tweens.add({ targets: shard, y: cy - 4, yoyo: true, repeat: -1, duration: 1800, ease: 'Sine.inOut' });
    this.word(cx, at(0, 0.09), 'DAWNSHARD', 0xffd860, FONT_BIG);
    this.word(cx, at(0, 0.09) + 24, 'A tale of Aldmere', 0xc8b8e8);

    // the second: noon
    const sy = at(1, 0.42);
    const [halo] = sun(this, cx, sy, 17);
    this.tweens.add({ targets: halo, scale: halo.scale * 1.15, yoyo: true, repeat: -1, duration: 2200, ease: 'Sine.inOut' });
    dunes(this, at(1, 0.54), H - at(1, 0.54), W);
    this.word(cx, at(1, 0.09), 'DAWNSHARD II', 0xfff8e0, FONT_BIG);
    this.word(cx, at(1, 0.09) + 24, 'The Long Noon', 0x7a3020);
    g.fillStyle(0xffffff, 1).fillRect(0, mid - 1, W, 1);

    const save = latestSave();
    const mine = latest();
    const cards = [
      this.card(cx, at(0, 0.62), W, save ? save.party.map((p) => p.id) : FIRST, save ? 'Continue' : 'New Game', save ? (MAPS[save.map]?.name ?? '').split(/[:,]/)[0] : 'The first game', save ? `Lv${save.level}` : ''),
      this.card(cx, at(1, 0.62), W, mine ? mine.party.map((h) => h.id) : HERO_IDS, mine ? 'Continue' : 'New Game', mine ? NOON_MAPS[mine.map].name.split(':')[0] : 'Chapter 1', mine ? `Lv${mine.party[0].level}` : ''),
    ];
    let sel = 1;
    const cur = this.add.image(0, 0, 'cursor');
    this.tweens.add({ targets: cur, x: '-=2', yoyo: true, repeat: -1, duration: 260 });
    const aim = (i: number) => {
      sel = i;
      cur.setY(cards[i].y).setX(cards[i].x);
    };
    aim(1);
    const leave = (f: () => void) => {
      sfx('confirm');
      this.cameras.main.fadeOut(250, 0, 0, 0);
      this.time.delayedCall(270, f);
    };
    const go = async (i: number) => {
      unlockAudio();
      // the first game is its own page, two folders up; its saves are its own business
      if (i === 0) return leave(() => window.location.assign('../../'));
      sfx('confirm');
      for (;;) {
        const opts = [...(mine ? ['Continue'] : []), 'New Game', 'Test battles', 'Back'];
        const r = opts[await ui.choose(opts, { row: 24, w: 130, y: mid + 20 })] ?? 'Back';
        if (r === 'Back') return listen();
        if (r === 'Test battles') return leave(() => this.scene.start('trial'));
        if (r === 'Continue') {
          setNoon(latest()!);
          return leave(() => this.scene.start('roam', {}));
        }
        if (mine && !(await ui.ask('Start again from the beginning? Your autosave will be replaced. A game you saved yourself stays until you save over it.'))) continue;
        setNoon(newGame());
        return leave(() => this.scene.start('roam', {}));
      }
    };
    const listen = () => {
      // on the next frame, so the tap that closed a menu doesn't open another
      this.time.delayedCall(60, () => {
        this.input.once('pointerup', tap);
        this.input.keyboard?.on('keydown', key);
      });
    };
    const hush = () => {
      this.input.off('pointerup', tap);
      this.input.keyboard?.off('keydown', key);
    };
    const tap = (p: Phaser.Input.Pointer) => {
      hush();
      aim(p.y < mid ? 0 : 1);
      void go(sel);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        aim(1 - sel);
        sfx('cursor');
      } else if (['Enter', ' ', 'z', 'Z'].includes(e.key)) {
        hush();
        void go(sel);
      }
    };
    if (data.lost) void ui.say('You wake up a little earlier than you meant to. Everything since your last save has yet to happen.').then(listen);
    else listen();
    playMusic('noonTitle');
    this.cameras.main.fadeIn(250, 0, 0, 0);
    (window as unknown as { __rpg: Record<string, unknown> }).__rpg.title = this;
  }

  /** The second game's own sprites, drawn once. */
  private art() {
    if (this.textures.exists('ch_maris')) return;
    for (const h of Object.values(HEROES)) {
      addSheet(this, `ch_${h.id}`, characterFrames(h.look));
      addSheet(this, `bt_${h.id}`, battleFrames(h.look, CALLINGS[h.main].weapon));
    }
    addTexture(this, 'noontiles', noonTiles());
    for (const [id, draw] of Object.entries(FOE_ART)) addTexture(this, `foe_${id}`, draw());
    for (const [k, f] of Object.entries(peopleSheets())) addSheet(this, `ch_${k}`, f);
    addTexture(this, 'st_slow', slowIcon());
  }

  private word(x: number, y: number, s: string, c: number, font = FONT) {
    return this.add.bitmapText(x, y, font, s).setOrigin(0.5, 0).setTint(c);
  }

  private card(cx: number, y: number, W: number, who: string[], label: string, place: string, lv: string) {
    const w = Math.min(W - 24, 196);
    const x = Math.round(cx - w / 2);
    drawWindow(this.add.graphics(), x, y, w, 70);
    who.forEach((k, i) => this.add.sprite(Math.round(cx + (i - (who.length - 1) / 2) * 34), y + 28, `ch_${k}`, 0).setOrigin(0.5, 1));
    this.add.bitmapText(x + 9, y + 32, FONT, place).setTint(COLORS.dim);
    if (lv) this.add.bitmapText(x + w - 9, y + 32, FONT, lv).setOrigin(1, 0).setTint(COLORS.gold);
    const t = this.word(cx, y + 51, label, COLORS.text);
    return { x: Math.round(cx - t.width / 2 - 10), y: y + 55 };
  }
}

/** A little hourglass, for a foe or hero that has been slowed. */
function slowIcon() {
  const p = new PixelCanvas(9, 9);
  p.pattern(1, 1, ['xxxxxxx', '.xwwwx.', '..xwx..', '...x...', '..x.x..', '.x.w.x.', 'xxxxxxx'], { x: 0xd8b070, w: 0xfff0c0 });
  p.outline(0x101018, true);
  return p;
}
