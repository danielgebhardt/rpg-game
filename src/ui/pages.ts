/**
 * The pages of the field menu in the original 2D look: a bar with the way back, the gold and a close button, the heroes
 * side by side where a page is about one of them, and the lists under it. HD-2D's `ui/screen.ts` does the same there.
 */
import Phaser from 'phaser';
import { textWidth } from '../engine/textures';
import { CLASSES } from '../data/classes';
import { sfx } from '../game/audio';
import { betterSlots } from '../game/menudata';
import { game } from '../game/session';
import { heroStats, type Hero } from '../game/state';
import type { Choice, ChoiceOpts } from '../data/notice';
import { clip, COLORS, DEPTH_UI, ROW, UI, wrap, type Row } from './ui';

export const D = DEPTH_UI + 3;
/** What a page's list resolves as when another hero was tapped: `HERO` plus their place in the party. */
export const HERO = 4000;
/** The close button, or M. */
const CLOSE = 5000;
const CARD = 30;
/** the bar over a page, with room for a second line */
const BAR = 34;

type Obj = Phaser.GameObjects.GameObject;
type ChooseOpts = NonNullable<Parameters<UI['choose']>[1]>;

export function bar(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, v: number, max: number, color: number) {
  g.fillStyle(0x080818, 1);
  g.fillRect(x, y, w, 3);
  g.fillStyle(color, 1);
  g.fillRect(x, y, Math.round((w * Math.max(0, Math.min(v, max))) / Math.max(1, max)), 3);
}

/** What the box at the foot of a page says about a row: what it is, small print, and what a second tap does. */
export type About = [text: string, facts?: string, act?: string];

/** Whose pages these are: the gold and the heroes on them. The second game brings its own. */
export interface Company<H> {
  gold: () => number;
  party: () => H[];
  /** `ail`: a word beside the name; `dot`: something good waits on this hero's page */
  about: (h: H, scene: Phaser.Scene) => { name: string; sprite: string; line: string; ail?: string; dot: boolean; hp: number; mp: number; maxHp: number; maxMp: number };
}
const FIRST: Company<Hero> = {
  gold: () => game().gold,
  party: () => game().party,
  about: (h) => ({ name: CLASSES[h.id].hero, sprite: `ch_${h.id}`, line: lineOf(h), ail: h.poison ? 'Poison' : undefined, dot: betterSlots(game(), h).length > 0, hp: h.hp, mp: h.mp, maxHp: heroStats(h).hp, maxMp: heroStats(h).mp }),
};

export class Pages<H = Hero> {
  /** the close button was pressed: every list after that answers "back" at once, down to the game */
  closing = false;
  /** where the page goes on under its bar (and the heroes) */
  y = 0;
  private objs: Obj[] = [];
  /** the hero this page is about */
  private who = -1;
  private stripY = 0;
  private stripH = 0;

  constructor(readonly ui: UI, private company = FIRST as unknown as Company<H>) {}
  private about(h: H) {
    return this.company.about(h, this.ui.scene);
  }

  /** A phone on its side, or a small window: things go side by side. */
  get short() {
    return this.ui.H < 300;
  }

  add<T extends Obj>(o: T): T {
    this.objs.push(o);
    return o;
  }
  text(x: number, y: number, s: string, color: number = COLORS.text) {
    return this.add(this.ui.text(x, y, s, color, D + 1));
  }

  clear() {
    this.objs.forEach((o) => o.destroy());
    this.objs = [];
  }

  /** Starts a new page. `who` puts the heroes under the bar, with that one picked. */
  page(title: string, o: { sub?: string; who?: number; main?: boolean } = {}) {
    const ui = this.ui;
    const [x, w] = [ui.panelX, ui.panelW];
    this.clear();
    const h = o.sub ? BAR : 22;
    this.add(ui.win(x, 4, w, h).setDepth(D));
    const mid = 4 + Math.floor((h - ROW) / 2) + 1;
    if (!o.main) this.text(x + 9, mid, '<', COLORS.dim);
    // a first page has a second line, and the gold goes there: some places have long names
    const low = o.main && !!o.sub;
    const purse = `${this.company.gold()} G`;
    this.text(x + (o.main ? 9 : 22), low ? 9 : 10, clip(title, w - (o.main ? 9 : 22) - 26 - (low ? 0 : textWidth(purse) + 6)), COLORS.name);
    if (o.sub) this.text(x + (o.main ? 9 : 22), 22, o.sub, COLORS.dim);
    this.text(x + w - 11, mid, 'x', COLORS.dim).setOrigin(1, 0);
    this.text(x + w - 26, low ? 22 : mid, purse, COLORS.gold).setOrigin(1, 0);
    this.y = 4 + h + 3;
    this.who = o.who ?? -1;
    if (this.who >= 0) this.heroes();
  }

  private heroes() {
    const ui = this.ui;
    const party = this.company.party();
    const w = ui.panelW / party.length;
    this.stripY = this.y;
    this.stripH = this.short ? 18 : 40;
    party.forEach((m, i) => {
      const x = Math.round(ui.panelX + i * w);
      const cw = Math.round(ui.panelX + (i + 1) * w) - x;
      const on = i === this.who;
      this.add(ui.win(x, this.stripY, cw, this.stripH, on ? 1 : 0.75).setDepth(D));
      const { name, sprite, dot } = this.about(m);
      if (!this.short) this.add(ui.scene.add.sprite(x + Math.floor(cw / 2), this.stripY + 25, sprite, 0).setOrigin(0.5, 1).setScrollFactor(0).setDepth(D + 1));
      this.text(x + Math.floor((cw - textWidth(name)) / 2), this.stripY + this.stripH - 14, name, on ? COLORS.gold : COLORS.dim);
      if (dot) this.add(ui.scene.add.rectangle(x + cw - 7, this.stripY + 7, 4, 4, COLORS.good).setScrollFactor(0).setDepth(D + 1));
    });
    this.y += this.stripH + 3;
  }

  /** What a tap on the bar or on a hero resolves as. */
  private outside(px: number, py: number): number | undefined {
    const ui = this.ui;
    if (py < 40 && px > ui.panelX + ui.panelW - 26 && py < this.y) return CLOSE;
    if (this.who >= 0 && py >= this.stripY && py < this.stripY + this.stripH) {
      const n = this.company.party().length;
      const i = Math.floor(((px - ui.panelX) * n) / ui.panelW);
      if (i >= 0 && i < n) return HERO + i;
    }
    return undefined;
  }
  private turn(k: 'prev' | 'next' | 'close') {
    const n = this.company.party().length;
    if (k === 'close') return CLOSE;
    return this.who >= 0 && n > 1 ? HERO + ((this.who + (k === 'next' ? 1 : -1) + n) % n) : undefined;
  }
  private end(v: number) {
    if (v !== CLOSE) return v;
    this.closing = true;
    return -1;
  }

  /** A list on this page. All of them go through here (or `tiles`), so that the close button can end them. */
  async choose(rows: (Row | string)[], o: ChooseOpts = {}): Promise<number> {
    if (this.closing) return -1;
    const outside = (x: number, y: number) => this.outside(x, y) ?? o.outside?.(x, y);
    return this.end(await this.ui.choose(rows, { x: this.ui.panelX, y: this.y, w: this.ui.panelW, row: 18, ...o, outside, page: (k) => this.turn(k) }));
  }

  async tiles(cells: Parameters<UI['tiles']>[0], o: Parameters<UI['tiles']>[1]): Promise<number> {
    if (this.closing) return -1;
    return this.end(await this.ui.tiles(cells, { ...o, outside: (x, y) => this.outside(x, y), page: (k) => this.turn(k) }));
  }

  /** A list with a box at the foot of the screen about the row the cursor is on. */
  async list(rows: Row[], about: (i: number) => About, o: ChooseOpts = {}): Promise<number> {
    if (this.closing) return -1;
    const help = helpWindow(this.ui, rows.map((_, i) => about(i)));
    const top = (o.y ?? this.y) + (o.tabs ? 20 : 0) + (o.head?.h ?? 0);
    const r = await this.choose(rows, {
      tapSelects: true,
      maxRows: Math.max(1, Math.min(rows.length, Math.floor((help.top - top - 13) / (o.row ?? 18)))),
      ...o,
      onMove: (i) => {
        if (rows.length) help.show(about(i));
        o.onMove?.(i);
      },
    });
    help.destroy();
    return r;
  }

  /** A page of lines to read. */
  read(rows: Row[], o: ChooseOpts = {}) {
    return this.choose(rows, { row: ROW, maxRows: 99, read: true, ...o });
  }

  /** The party's cards from `top` down; `line` is what stands under each name. */
  cards(top: number, line: (m: H) => [text: string, color: number], x = this.ui.panelX, w = this.ui.panelW) {
    const ui = this.ui;
    const party = this.company.party();
    this.add(ui.win(x, top, w, party.length * CARD + 10).setDepth(D));
    const g = this.add(ui.scene.add.graphics().setScrollFactor(0).setDepth(D + 1));
    const cells = party.map((m, i) => {
      const y = top + 6 + i * CARD;
      const s = this.about(m);
      const down = s.hp <= 0;
      const spr = this.add(ui.scene.add.sprite(x + 16, y + 24, s.sprite, 0).setOrigin(0.5, 1).setScrollFactor(0).setDepth(D + 1));
      if (down) spr.setTint(0x606070);
      this.text(x + 30, y, s.name, down ? COLORS.low : COLORS.name);
      if (s.ail) this.text(x + 34 + textWidth(s.name), y, s.ail, 0xd8a0ff);
      const [t, color] = line(m);
      this.text(x + 30, y + 11, t, color);
      const bw = Math.min(100, Math.floor(w * 0.42));
      const bx = x + w - 9 - bw;
      this.text(bx, y, `HP ${s.hp}/${s.maxHp}`, s.hp <= s.maxHp / 4 ? COLORS.low : COLORS.text);
      this.text(bx, y + 13, `MP ${s.mp}/${s.maxMp}`);
      bar(g, bx, y + 9, bw, s.hp, s.maxHp, COLORS.hp);
      bar(g, bx, y + 22, bw, s.mp, s.maxMp, COLORS.mp);
      return { left: x + 4, top: y - 1, width: w - 8, height: CARD - 1 };
    });
    return { cells, bottom: top + party.length * CARD + 10 };
  }

  /** Lights up one of a set of cells; give it to `tiles`. */
  light(cells: { left: number; top: number; width: number; height: number }[]) {
    const g = this.add(this.ui.scene.add.graphics().setScrollFactor(0).setDepth(D));
    // over the windows (made before it), under the words
    return (i: number) => {
      const c = cells[i];
      g.clear();
      g.fillStyle(0xffffff, 0.18);
      g.fillRect(c.left, c.top, c.width, c.height);
    };
  }

  /** Choose a hero from full party cards. `why` says why one can't be picked ('' if they can), `note` what it would do for them. */
  async pickHero(title: string, sub: string, why: (m: H) => string, note?: (m: H) => string): Promise<number> {
    if (this.closing) return -1;
    this.page(title, { sub });
    const party = this.company.party();
    const { cells } = this.cards(this.y, (m) => (why(m) ? [why(m), COLORS.off] : [note?.(m) || this.about(m).line, COLORS.dim]));
    const start = party.findIndex((m) => !why(m));
    return this.tiles(
      cells.map((c, i) => ({ ...c, disabled: !!why(party[i]) })),
      { start: Math.max(0, start), paint: this.light(cells), refuse: (i) => this.ui.toast(`${this.about(party[i]).name}: ${why(party[i])}`) },
    );
  }

  /** Says why a page has nothing to show. */
  none(text: string) {
    sfx('bump');
    this.ui.toast(text, 2200);
  }
}

export const lineOf = (m: Hero) => `Lv ${m.level} ${CLASSES[m.id].className}`;

/** A story's menu. One whose rows are read first (`info`) stands over a box about the row the cursor is on, which says what a second tap does. */
export async function storyMenu(ui: UI, rows: (string | Choice)[], title?: string, o: ChoiceOpts = {}): Promise<number> {
  const { info, action, start } = o;
  if (!info) return ui.choose(rows, { title, start });
  const about = (i: number): About => [...(info(i).concat('', '').slice(0, 2) as [string, string]), action?.(i) ? `Tap again: ${action(i).toLowerCase()}.` : ''];
  const help = helpWindow(ui, rows.map((_, i) => about(i)));
  const head = title ? ROW + 2 : 0;
  const n = Math.max(1, Math.min(rows.length, Math.floor((help.top - 8 - 14 - head) / 18)));
  const r = await ui.choose(rows, { title, start, x: ui.panelX, y: help.top - n * 18 - 14 - head, w: ui.panelW, row: 18, maxRows: n, tapSelects: true, onMove: (i) => help.show(about(i)) });
  help.destroy();
  return r;
}

/** The box at the foot of the screen, as tall as the longest text it will have to show, so it doesn't jump about. */
export function helpWindow(ui: UI, all: About[]) {
  const width = ui.panelW - 18;
  const lines = (a: About) => a.reduce((n, t) => n + (t ? wrap(t, width).length : 0), 0);
  const h = 13 + Math.max(2, ...all.map(lines)) * ROW;
  const y = ui.H - h - 4;
  const g = ui.win(ui.panelX, y, ui.panelW, h).setDepth(D);
  ui.foot = y;
  const parts = [COLORS.text, COLORS.dim, COLORS.gold].map((c) => ui.text(ui.panelX + 9, y + 7, '', c, D + 1).setLineSpacing(ROW - 11));
  return {
    top: y,
    show(a: About) {
      let ty = y + 7;
      parts.forEach((p, i) => {
        const t = a[i] ? wrap(a[i]!, width) : [];
        p.setY(ty).setText(t.join('\n'));
        ty += t.length * ROW;
      });
    },
    destroy() {
      ui.foot = 0;
      [g, ...parts].forEach((o) => o.destroy());
    },
  };
}
