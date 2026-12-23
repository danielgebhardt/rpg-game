/** The party strip across the top while exploring: each hero's name, HP and MP, and the gold. */
import type Phaser from 'phaser';
import { textWidth } from '../../engine/textures';
import { fill, hpColor, hudLayout, HUD_H } from '../../ui/hudlayout';
import { COLORS, DEPTH_UI, drawWindow, type UI } from '../../ui/ui';
import { HEROES } from '../data/heroes';
import { heroStats, type NoonState } from '../rules/state';

const D = DEPTH_UI - 5;

export class Strip {
  top = 4;
  private g: Phaser.GameObjects.Graphics;
  private texts: Phaser.GameObjects.BitmapText[] = [];
  private key = '';
  private shown = false;
  private box = { x: 0, w: 0 };

  constructor(private ui: UI) {
    this.g = ui.scene.add.graphics().setScrollFactor(0).setDepth(D);
  }
  get bottom() {
    return this.shown ? this.top + HUD_H : 0;
  }
  contains(x: number, y: number) {
    return this.shown && x >= this.box.x && x < this.box.x + this.box.w && y >= this.top && y < this.top + HUD_H;
  }

  /** Cheap enough for every frame: redraws only when something it shows changed. */
  update(st: NoonState, show: boolean) {
    const stats = st.party.map(heroStats);
    const key = `${show}|${this.ui.W}|${this.top}|${st.gold}|${st.party.map((h, i) => `${h.id}${h.hp}/${stats[i].hp}/${h.mp}/${stats[i].mp}`)}`;
    if (key === this.key) return;
    this.key = key;
    this.shown = show;
    this.g.clear();
    for (const t of this.texts) t.destroy();
    this.texts = [];
    if (!show) return;
    const { g, ui, top } = this;
    const gold = `${st.gold} G`;
    const L = hudLayout(ui.W, st.party.length, Math.max(textWidth(gold), textWidth('Gold')));
    this.box = { x: L.x, w: L.w };
    drawWindow(g, L.x, top, L.w, HUD_H, 0.85);
    st.party.forEach((h, i) => {
      const x = L.cols[i] + 2;
      // a name as wide as its column leans left, away from the next one
      const over = i ? Math.max(0, textWidth(HEROES[h.id].name) + 3 - (L.cols[1] - L.cols[0])) : 0;
      this.texts.push(ui.text(x - 1 - over, top + 5, HEROES[h.id].name, h.hp <= 0 ? COLORS.low : COLORS.name, D + 2));
      const bar = (y: number, high: number, n: number, c: number) => {
        g.fillStyle(0x080818, 1).fillRect(x - 1, y - 1, L.barW + 2, high + 2);
        g.fillStyle(0x283060, 1).fillRect(x, y, L.barW, high);
        if (n > 0) g.fillStyle(c, 1).fillRect(x, y, n, high);
      };
      bar(top + 16, 3, fill(h.hp, stats[i].hp, L.barW), hpColor(h.hp, stats[i].hp));
      bar(top + 21, 1, fill(h.mp, stats[i].mp, L.barW), COLORS.mp);
    });
    g.fillStyle(0x8a96d8, 0.6).fillRect(L.divider, top + 6, 1, HUD_H - 12);
    this.texts.push(ui.text(L.goldRight, top + 5, 'Gold', COLORS.dim, D + 2).setOrigin(1, 0), ui.text(L.goldRight, top + 15, gold, COLORS.gold, D + 2).setOrigin(1, 0));
  }
}
