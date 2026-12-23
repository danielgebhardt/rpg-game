/** The test battles: pick a fight, change callings between them. Stands in until the story opens. */
import Phaser from 'phaser';
import { FONT, FONT_BIG } from '../../engine/textures';
import { COLORS, DEPTH_UI, UI, drawWindow, wrap } from '../../ui/ui';
import { CALLINGS, CALLING_IDS } from '../data/callings';
import { HEROES } from '../data/heroes';
import { SKILLS } from '../data/skills';
import { heroSkills, heroStats, learned, rest, setCalling, trialState, type Hero, type NoonState } from '../rules/state';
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
      if (r === FIGHTS.length) await this.callings();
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

  private async callings() {
    let who = 0;
    for (;;) {
      const p = this.st.party;
      who = await this.ui.choose(p.map((h) => ({ label: HEROES[h.id].name, right: `${CALLINGS[h.main].name} / ${CALLINGS[h.second].name}` })), { x: this.ui.panelX, y: 42, w: this.ui.panelW, row: ROW, start: who, onMove: (i) => this.sheet(p[i], 42 + 4 * ROW + 14), tapSelects: true });
      this.clear();
      if (who < 0) return;
      await this.change(p[who]);
    }
  }

  private async change(h: Hero) {
    for (;;) {
      const slot = await this.ui.choose([{ label: 'Main calling', right: CALLINGS[h.main].name }, { label: 'Second calling', right: CALLINGS[h.second].name }], { x: this.ui.panelX, y: 42, w: this.ui.panelW, row: ROW, title: HEROES[h.id].name, onMove: () => this.sheet(h, 42 + 2 * ROW + 28) });
      this.clear();
      if (slot < 0) return;
      const key = slot === 0 ? 'main' : 'second';
      const c = await this.ui.choose(CALLING_IDS.map((id) => ({ label: CALLINGS[id].name, right: h.main === id ? 'main' : h.second === id ? 'second' : '' })), {
        x: this.ui.panelX, y: 42, w: this.ui.panelW, row: ROW, maxRows: 6, start: CALLING_IDS.indexOf(h[key]), tapSelects: true, title: slot === 0 ? 'Main: stats and skills' : 'Second: its skills only',
        onMove: (i) => {
          const id = CALLING_IDS[i];
          const then = { ...h };
          setCalling(then, key, id);
          this.sheet(then, 42 + 6 * ROW + 28, CALLINGS[id].desc, h, learned(h, id));
        },
      });
      this.clear();
      if (c >= 0) setCalling(h, key, CALLING_IDS[c]);
    }
  }

  /** A hero's stats (green or red against `was`), talent and skills. */
  private sheet(h: Hero, y: number, top?: string, was?: Hero, skills = heroSkills(h)) {
    this.clear();
    const x = this.ui.panelX;
    const w = this.ui.panelW;
    const s = heroStats(h);
    const o = was && heroStats(was);
    const d = HEROES[h.id];
    const g = this.add.graphics().setDepth(DEPTH_UI);
    this.card.push(g);
    let ty = y + 7;
    const line = (t: string, c: number = COLORS.text) => {
      for (const l of wrap(t, w - 18)) {
        this.card.push(this.add.bitmapText(x + 9, ty, FONT, l).setTint(c).setDepth(DEPTH_UI + 1));
        ty += 11;
      }
    };
    line(top ?? d.about, COLORS.dim);
    ty += 3;
    const stats = [['HP', 'hp'], ['MP', 'mp'], ['Speed', 'spd'], ['Attack', 'atk'], ['Magic', 'mag'], ['Defense', 'def'], ['Magic def', 'mdef']] as const;
    stats.forEach(([label, k], i) => {
      const cx = x + 9 + (i % 2) * Math.floor(w / 2);
      const cy = ty + (i >> 1) * 11;
      const c = !o || o[k] === s[k] ? COLORS.text : s[k] > o[k] ? COLORS.hp : COLORS.low;
      this.card.push(this.add.bitmapText(cx, cy, FONT, label).setTint(COLORS.dim).setDepth(DEPTH_UI + 1), this.add.bitmapText(cx + Math.floor(w / 2) - 22, cy, FONT, `${s[k]}`).setOrigin(1, 0).setTint(c).setDepth(DEPTH_UI + 1));
    });
    ty += 47;
    if (!top) line(`${d.talent.name}: ${d.talent.desc}`, COLORS.name);
    if (!top) ty += 3;
    line(skills.map((id) => SKILLS[id].name).join(', '));
    drawWindow(g, x, y, w, ty - y + 5);
  }
}
