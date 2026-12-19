/**
 * The party status strip at the top of the screen while exploring: each hero's name, HP and MP,
 * and the gold. It redraws itself only when something it shows changes (see hudKey).
 */
import Phaser from 'phaser';
import { CLASSES } from '../data/classes';
import { textWidth } from '../engine/textures';
import type { GameState } from '../game/state';
import { heroStats } from '../game/state';
import { fill, HUD_H, hudKey, hudLayout, hpColor } from './hudlayout';
import { COLORS, DEPTH_UI, drawWindow, type UI } from './ui';

const D = DEPTH_UI - 5;
const POISON = 0xc890ff;

export class PartyHud {
  private g: Phaser.GameObjects.Graphics;
  private texts: Phaser.GameObjects.BitmapText[] = [];
  private key = '';
  private top = 4;
  private shown = true;
  private box = { x: 0, w: 0 };

  constructor(
    private ui: UI,
    private state: () => GameState,
  ) {
    this.g = ui.scene.add.graphics().setScrollFactor(0).setDepth(D);
  }

  /** Bottom edge in logical pixels, for things that should sit below the strip (0 when hidden). */
  get bottom() {
    return this.shown ? this.top + HUD_H : 0;
  }

  /** Moves the strip below the safe-area top inset; redraws. */
  layout(top: number) {
    this.top = top;
    this.key = '';
    this.update();
  }

  /** Whether a screen point (logical pixels) is on the visible strip. */
  contains(x: number, y: number) {
    return this.shown && x >= this.box.x && x < this.box.x + this.box.w && y >= this.top && y < this.top + HUD_H;
  }

  setShown(on: boolean) {
    if (on === this.shown) return;
    this.shown = on;
    this.g.setVisible(on);
    for (const t of this.texts) t.setVisible(on);
  }

  /** Redraws if anything shown changed. Cheap enough to call every frame. */
  update() {
    const st = this.state();
    const k = `${hudKey(st)}|${this.ui.W}|${this.top}`;
    if (k === this.key) return;
    this.key = k;
    this.draw(st);
  }

  private draw(st: GameState) {
    const { g, ui } = this;
    g.clear();
    for (const t of this.texts) t.destroy();
    this.texts = [];
    const gold = `${st.gold} G`;
    const L = hudLayout(ui.W, st.party.length, Math.max(textWidth(gold), textWidth('Gold')));
    const top = this.top;
    this.box = { x: L.x, w: L.w };
    drawWindow(g, L.x, top, L.w, HUD_H, 0.85);
    st.party.forEach((h, i) => {
      const s = heroStats(h);
      const x = L.cols[i];
      const nameColor = h.hp <= 0 ? COLORS.low : h.poison ? POISON : COLORS.name;
      this.texts.push(ui.text(x + 1, top + 5, CLASSES[h.id].hero, nameColor, D + 2));
      bar(g, x + 2, top + 16, L.barW, 3, fill(h.hp, s.hp, L.barW), hpColor(h.hp, s.hp));
      bar(g, x + 2, top + 21, L.barW, 1, fill(h.mp, s.mp, L.barW), COLORS.mp);
    });
    g.fillStyle(0x8a96d8, 0.6);
    g.fillRect(L.divider, top + 6, 1, HUD_H - 12);
    this.texts.push(ui.text(L.goldRight, top + 5, 'Gold', COLORS.dim, D + 2).setOrigin(1, 0));
    this.texts.push(ui.text(L.goldRight, top + 15, gold, COLORS.gold, D + 2).setOrigin(1, 0));
    for (const t of this.texts) t.setVisible(this.shown);
  }

  destroy() {
    this.g.destroy();
    for (const t of this.texts) t.destroy();
    this.texts = [];
  }
}

function bar(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, filled: number, color: number) {
  g.fillStyle(0x080818, 1);
  g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle(0x283060, 1);
  g.fillRect(x, y, w, h);
  if (filled <= 0) return;
  g.fillStyle(color, 1);
  g.fillRect(x, y, filled, h);
  if (h >= 3) {
    g.fillStyle(0xffffff, 0.35);
    g.fillRect(x, y, filled, 1);
  }
}
