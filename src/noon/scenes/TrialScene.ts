/** The test battles: pick a fight, change callings between them. Stands in until the story opens. */
import Phaser from 'phaser';
import { FONT_BIG } from '../../engine/textures';
import { UI, wrap } from '../../ui/ui';
import { CALLING_IDS } from '../data/callings';
import { rest, trialState, type NoonState } from '../rules/state';
import { callingsMenu } from '../ui/menus';
import { desertField } from './desert';

const ROW = 20;
const FIGHTS = [
  { troop: 'pack', label: 'Dune pack', note: 'Three quick beasts.' },
  { troop: 'haze', label: 'Heat haze', note: 'Foes that use magic.' },
  { troop: 'gnomon', label: 'Boss: The Gnomon', note: 'It reads the sun, and it reads where you stand.' },
];

export class TrialScene extends Phaser.Scene {
  private ui!: UI;
  /** kept between fights, so callings stay as you set them */
  private st: NoonState = trialState();
  private at = 0;
  private card: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('trial');
  }

  create() {
    this.card = [];
    this.ui = new UI(this);
    const W = this.scale.gameSize.width;
    const H = this.scale.gameSize.height;
    desertField(this, W, H);
    this.add.bitmapText(Math.round(W / 2), 16, FONT_BIG, 'TEST BATTLES').setOrigin(0.5, 0).setTint(0xfff8e0);
    this.st.party.forEach((h, i) => this.add.sprite(Math.round(W / 2 + (i - 1.5) * 40), H - 50, `ch_${h.id}`, 0).setOrigin(0.5, 1).setScale(2));
    (window as unknown as { __rpg: Record<string, unknown> }).__rpg.trial = this;
    this.cameras.main.fadeIn(250, 0, 0, 0);
    void this.menu();
  }

  private async menu() {
    for (;;) {
      const rows = [...FIGHTS.map((f) => f.label), 'Callings', 'How turns work', 'Back'];
      const w = Math.min(this.ui.panelW, 180);
      const x = Math.round((this.ui.W - w) / 2);
      const r = await this.ui.choose(rows, { x, y: 92, w, row: ROW, maxRows: 6, start: this.at, cancel: false, onMove: (i) => this.note(FIGHTS[i]?.note ?? ['Change what each hero can do.', 'The strip at the top of a battle.', 'To the opening screen.'][i - FIGHTS.length]) });
      this.at = r;
      this.clear();
      if (r < FIGHTS.length) {
        for (const h of this.st.party) rest(h);
        this.st.inv = trialState().inv;
        if (FIGHTS[r].troop === 'gnomon') await this.ui.say('A stone figure as tall as a house. Its shadow is the only one for miles, and the sand it has not touched is burned to glass.');
        this.scene.launch('dial', { state: this.st, troop: FIGHTS[r].troop, onDone: () => this.scene.restart() });
        this.scene.pause();
        this.scene.setVisible(false);
        return;
      }
      if (r === FIGHTS.length) await callingsMenu(this.ui, this.st, CALLING_IDS);
      else if (r === FIGHTS.length + 1) await this.howTo();
      else return void this.scene.start('title');
    }
  }

  private clear() {
    for (const o of this.card) o.destroy();
    this.card = [];
  }
  private note(s: string) {
    this.clear();
    const lines = wrap(s, this.ui.panelW - 18);
    const y = 92 + 6 * ROW + 14;
    const g = this.ui.win(this.ui.panelX, y, this.ui.panelW, 14 + lines.length * 11);
    this.card = [g, this.ui.text(this.ui.panelX + 9, y + 7, lines.join('\n'))];
  }

  private async howTo() {
    await this.ui.say('The strip at the top shows who acts next, heroes and foes together. Blue is yours, red is theirs.');
    await this.ui.say('Some turns are in the sun: you hit a quarter harder there, but you are easier to hurt until you act again.');
    await this.ui.say('Turns in the shade cost half the MP, and one blow in five misses you until you act again.');
    await this.ui.say('Wait lets the next one in line go first, so you can step into the shade, or out of it.');
    await this.ui.say('Some skills move turns. Pick one and the strip shows what it would change before you agree to it.');
  }
}
