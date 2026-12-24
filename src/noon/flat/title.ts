/** The Long Noon's title in the 2D look. */
import Phaser from 'phaser';
import { FONT, FONT_BIG } from '../../engine/textures';
import { playMusic, unlockAudio } from '../../game/audio';
import { applySettings } from '../../game/session';
import { switchLook, LOOK_NAME } from '../../look';
import { fmtTime } from '../../ui/fieldmenu';
import { COLORS, drawWindow, UI } from '../../ui/ui';
import { HERO_IDS } from '../data/heroes';
import { newGame, type NoonState } from '../rules/state';
import { latest } from '../save';
import { afterDefeat, bringInto, mayStart, pickSave, placeName, titleNews } from '../savemenu';
import { setNoon } from '../session';
import { backdrop } from './backdrop';
import { saveWindows } from './menus';
import { common, person } from './tex';

const ROW = 22;

export class NoonTitle extends Phaser.Scene {
  private ui!: UI;
  private card: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('noontitle');
  }

  create(data: { lost?: boolean }) {
    common(this);
    applySettings();
    this.card = [];
    this.ui = new UI(this);
    this.ui.redraws = () => true;
    const { width: W, height: H } = this.scale.gameSize;
    const cx = Math.round(W / 2);
    backdrop(this, { bg: 'desert', skin: 'flats' }, W, H);
    this.add.bitmapText(cx, Math.round(H * 0.08), FONT_BIG, 'DAWNSHARD II').setOrigin(0.5, 0).setTint(0xfff8e0);
    this.add.bitmapText(cx, Math.round(H * 0.08) + 24, FONT, 'The Long Noon').setOrigin(0.5, 0).setTint(0xffe8b0);
    const mine = latest();
    const who = mine ? mine.party.map((h) => h.id) : HERO_IDS;
    who.forEach((id, i) => {
      const x = Math.round(cx + (i - (who.length - 1) / 2) * 40);
      this.add.image(x, Math.round(H * 0.5) - 1, 'shadow').setScale(2).setAlpha(0.3);
      const s = this.add.sprite(x, Math.round(H * 0.5), person(this, id), 0).setOrigin(0.5, 1).setScale(2);
      this.tweens.add({ targets: s, scaleY: 2.05, yoyo: true, repeat: -1, duration: 800 + i * 90, ease: 'Sine.inOut' });
    });
    (window as unknown as { __rpg: Record<string, unknown> }).__rpg.title = this;
    playMusic('noonTitle');
    this.cameras.main.fadeIn(250, 0, 0, 0);
    this.input.once('pointerdown', unlockAudio);
    this.input.keyboard?.once('keydown', unlockAudio);
    // turned or resized: drawn again, but not under a keyboard that only takes some height
    const shape = () => this.scale.gameSize.width !== W && this.scene.restart(data ?? {});
    this.scale.on('resize', shape);
    this.events.once('shutdown', () => this.scale.off('resize', shape));
    void this.menu(data ?? {});
  }

  private leave(f: () => void) {
    this.cameras.main.fadeOut(250, 0, 0, 0);
    this.time.delayedCall(270, f);
  }

  private async menu(data: { lost?: boolean }) {
    const { ui } = this;
    const win = saveWindows(ui, Math.round(this.scale.gameSize.height * 0.56));
    const play = (st: NoonState) => {
      setNoon(st);
      this.leave(() => this.scene.start('noonroam', {}));
    };
    if (data.lost) {
      const st = await afterDefeat(win);
      if (st) return play(st);
      // they chose the title instead: it stays that way when the screen is turned
      data.lost = false;
    }
    await titleNews(win);
    for (;;) {
      const mine = latest();
      const opts = [...(mine ? ['Continue'] : []), 'New Game', ...(mine ? [] : ['Bring in a game']), 'Look', 'Other game'];
      const y = Math.round(this.scale.gameSize.height * 0.56);
      if (mine) this.saveCard(mine, y, opts.length * ROW + 10);
      const r = opts[await ui.choose(opts.map((label) => ({ label, right: label === 'Look' ? LOOK_NAME['2d'] : undefined })), { y, w: 150, row: ROW, cancel: false })];
      this.clear();
      if (r === 'Continue') {
        const st = await pickSave(win);
        if (st) return play(st);
      } else if (r === 'Bring in a game') await bringInto(win);
      else if (r === 'Look') {
        if (await ui.ask('Switch to HD-2D? It has the same saved games. It looks richer, but uses more battery.')) return switchLook(2, 'hd2d', false);
      } else if (r === 'Other game') return this.leave(() => this.scene.start('pick'));
      else if (await mayStart(win)) return play(newGame());
    }
  }

  /** The newest save: under the menu, or beside it where the window is too low for that. */
  private saveCard(st: NoonState, menuTop: number, menuH: number) {
    const { width: W, height: H } = this.scale.gameSize;
    const under = menuTop + menuH + 6 + 34 <= H - 2;
    const w = Math.min(W - 24, under ? 196 : Math.floor(W / 2) - 75 - 12);
    const x = under ? Math.round((W - w) / 2) : Math.round(W / 2) + 75 + 6;
    const y = under ? menuTop + menuH + 6 : menuTop;
    const g = this.add.graphics();
    drawWindow(g, x, y, w, 34, 0.9);
    this.card = [g, this.ui.text(x + 9, y + 7, placeName(st.map)), this.ui.text(x + 9, y + 19, `Lv${st.party[0].level}`, COLORS.gold), this.ui.text(x + w - 9, y + 19, fmtTime(st.playtime), COLORS.dim).setOrigin(1, 0)];
  }

  private clear() {
    for (const o of this.card) o.destroy();
    this.card = [];
  }
}
