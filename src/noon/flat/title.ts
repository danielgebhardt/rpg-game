/** The Long Noon's title in the 2D look, and its test battles. */
import Phaser from 'phaser';
import { FONT, FONT_BIG } from '../../engine/textures';
import { playMusic, unlockAudio } from '../../game/audio';
import { applySettings } from '../../game/session';
import { switchLook, LOOK_NAME } from '../../look';
import { fmtTime } from '../../ui/fieldmenu';
import { COLORS, drawWindow, UI, wrap } from '../../ui/ui';
import { CALLING_IDS } from '../data/callings';
import { HERO_IDS } from '../data/heroes';
import { newGame, rest, trialState, type NoonState } from '../rules/state';
import { latest } from '../save';
import { afterDefeat, bringInto, NEW_GAME, pickSave, placeName } from '../savemenu';
import { setNoon } from '../session';
import { backdrop } from './backdrop';
import { callingsMenu, saveWindows } from './menus';
import { common, person } from './tex';

const FIGHTS = [
  { troop: 'pack', label: 'Dune pack', note: 'Three quick beasts.' },
  { troop: 'haze', label: 'Heat haze', note: 'Foes that use magic.' },
  { troop: 'gnomon', label: 'Boss: The Gnomon', note: 'It reads the sun, and it reads where you stand.' },
];
const HOW = [
  'The strip at the top shows who acts next, heroes and foes together. Blue is yours, red is theirs.',
  'Some turns are in the sun: you hit a quarter harder there, but you are easier to hurt until you act again.',
  'Turns in the shade cost half the MP, and one blow in five misses you until you act again.',
  'Wait lets the next one in line go first, so you can step into the shade, or out of it.',
  'Some skills move turns. Pick one and the strip shows what it would change before you agree to it.',
];
const ROW = 22;

export class NoonTitle extends Phaser.Scene {
  private ui!: UI;
  /** the test battles' party, kept between fights so callings stay as they were set */
  private st: NoonState = trialState();
  private card: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('noontitle');
  }

  create(data: { lost?: boolean; trial?: number }) {
    common(this);
    applySettings();
    this.card = [];
    this.ui = new UI(this);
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
    void this.menu(data ?? {});
  }

  private leave(f: () => void) {
    this.cameras.main.fadeOut(250, 0, 0, 0);
    this.time.delayedCall(270, f);
  }

  private async menu(data: { lost?: boolean; trial?: number }) {
    const { ui } = this;
    const win = saveWindows(ui, Math.round(this.scale.gameSize.height * 0.56));
    const play = (st: NoonState) => {
      setNoon(st);
      this.leave(() => this.scene.start('noonroam', {}));
    };
    if (data.lost) {
      const st = await afterDefeat(win);
      if (st) return play(st);
    }
    if (data.trial !== undefined && (await this.trials(data.trial))) return;
    for (;;) {
      const mine = latest();
      const opts = [...(mine ? ['Continue'] : []), 'New Game', ...(mine ? [] : ['Bring in a game']), 'Test battles', 'Look', 'Other game'];
      const y = Math.round(this.scale.gameSize.height * 0.56);
      if (mine) this.saveCard(mine, y + opts.length * ROW + 16);
      const r = opts[await ui.choose(opts.map((label) => ({ label, right: label === 'Look' ? LOOK_NAME['2d'] : undefined })), { y, w: 150, row: ROW, cancel: false })];
      this.clear();
      if (r === 'Continue') {
        const st = await pickSave(win);
        if (st) return play(st);
      } else if (r === 'Bring in a game') await bringInto(win);
      else if (r === 'Test battles') {
        if (await this.trials(0)) return;
      } else if (r === 'Look') {
        if (await ui.ask('Switch to HD-2D? It has the same saved games. It looks richer, but uses more battery.')) return switchLook(2, 'hd2d', false);
      } else if (r === 'Other game') return this.leave(() => this.scene.start('pick'));
      else if (!mine || (await ui.ask(NEW_GAME))) return play(newGame());
    }
  }

  private saveCard(st: NoonState, y: number) {
    const W = this.scale.gameSize.width;
    const w = Math.min(W - 24, 196);
    const x = Math.round((W - w) / 2);
    const g = this.add.graphics();
    drawWindow(g, x, y, w, 34, 0.9);
    this.card = [g, this.ui.text(x + 9, y + 7, placeName(st.map)), this.ui.text(x + 9, y + 19, `Lv${st.party[0].level}`, COLORS.gold), this.ui.text(x + w - 9, y + 19, fmtTime(st.playtime), COLORS.dim).setOrigin(1, 0)];
  }

  private clear() {
    for (const o of this.card) o.destroy();
    this.card = [];
  }

  /** Fights to try things out in: nothing in them touches a save. True when one has begun. */
  private async trials(at: number): Promise<boolean> {
    const { ui } = this;
    for (;;) {
      const rows = [...FIGHTS.map((f) => f.label), 'Callings', 'How turns work', 'Back'];
      const y = Math.round(this.scale.gameSize.height * 0.52);
      const note = (i: number) => {
        this.clear();
        const lines = wrap(FIGHTS[i]?.note ?? ['Change what each hero can do.', 'The strip at the top of a battle.', 'To the title.'][i - FIGHTS.length], ui.panelW - 18);
        const top = y + 6 * ROW + 14;
        this.card = [ui.win(ui.panelX, top, ui.panelW, 14 + lines.length * 11), ui.text(ui.panelX + 9, top + 7, lines.join('\n'))];
      };
      const r = await ui.choose(rows, { y, w: 180, row: ROW, maxRows: 6, start: at, onMove: note });
      this.clear();
      if (r < 0 || r === 5) return false;
      at = r;
      if (r === 3) await callingsMenu(ui, this.st, CALLING_IDS);
      else if (r === 4) for (const s of HOW) await ui.say(s);
      else {
        for (const h of this.st.party) rest(h);
        this.st.inv = trialState().inv;
        if (FIGHTS[r].troop === 'gnomon') await ui.say('A stone figure as tall as a house. Its shadow is the only one for miles, and the sand it has not touched is burned to glass.');
        this.leave(() => this.scene.start('noondial', { state: this.st, troop: FIGHTS[r].troop, ground: { bg: 'desert', skin: 'flats' }, onDone: () => this.scene.start('noontitle', { trial: r }) }));
        return true;
      }
    }
  }
}
