/**
 * Windows, dialogue and menus in the classic blue-window style. Works with touch (tap a row
 * to pick it, tap outside to go back) and keys (arrows, Z/Enter/Space, X/Esc).
 * Everything here is in logical pixels with scrollFactor 0, on top of the scene.
 */
import Phaser from 'phaser';
import { sfx } from '../game/audio';
import { FONT, textWidth } from '../engine/textures';
import type { Paced } from '../engine/framepace';
import { LINE_HEIGHT } from '../engine/fontdata';
import { beside, menuKey, pageKey, type Box, type MenuKey, type PageKey } from '../game/keys';
import { settings } from '../game/session';

export const DEPTH_UI = 1000;
/** a line of text in a window */
export const ROW = 12;
/** a row to tap, unless a list asks for another height: about 30 pixels on a phone */
export const TAP_ROW = 16;
/** height of the tabs over a list */
const TAB_H = 20;

export const COLORS = {
  text: 0xffffff,
  /** small print: light enough to read on the window's blue */
  dim: 0xc4cce8,
  /** a row that can't be used now */
  off: 0x9aa2c2,
  good: 0x8cf09a,
  bad: 0xff9a86,
  gold: 0xffd860,
  hp: 0x7cf08a,
  low: 0xff6a5a,
  mp: 0x7ac8ff,
  name: 0xffe8a0,
};

/** Good news green, bad news red (`tone` in gear.ts). */
export const toneColor = (t: number) => (t > 0 ? COLORS.good : t < 0 ? COLORS.bad : COLORS.dim);

/** Draws the window frame and gradient into a Graphics object. */
export function drawWindow(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, alpha = 1) {
  g.fillStyle(0x080818, alpha);
  g.fillRect(x + 1, y, w - 2, h);
  g.fillRect(x, y + 1, w, h - 2);
  g.fillGradientStyle(0x3448b8, 0x3448b8, 0x10185a, 0x10185a, alpha);
  g.fillRect(x + 3, y + 3, w - 6, h - 6);
  g.lineStyle(1, 0xe8ecff, alpha);
  g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  g.lineStyle(1, 0x8a96d8, alpha);
  g.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
  // round off the corners
  g.fillStyle(0x080818, alpha);
  for (const [cx, cy] of [
    [x + 1, y + 1],
    [x + w - 2, y + 1],
    [x + 1, y + h - 2],
    [x + w - 2, y + h - 2],
  ])
    g.fillRect(cx, cy, 1, 1);
}

/** Splits text into lines that fit in `width` pixels. Honours \n. */
export function wrap(text: string, width: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const test = line ? line + ' ' + word : word;
      if (textWidth(test) > width && line) {
        out.push(line);
        line = word;
      } else line = test;
    }
    out.push(line);
  }
  return out;
}

/** The start of a text that fits in `width` pixels, with dots where it was cut. */
export function clip(text: string, width: number): string {
  if (textWidth(text) <= width) return text;
  let n = text.length;
  while (n > 0 && textWidth(text.slice(0, n).trimEnd() + '..') > width) n--;
  return text.slice(0, n).trimEnd() + '..';
}

export interface Row {
  label: string;
  right?: string;
  rightColor?: number;
  disabled?: boolean;
  /** with `disabled`: looks like any other row, there is only nothing to pick */
  plain?: boolean;
  /** in a list whose rows are read first: one tap picks this one */
  once?: boolean;
  color?: number;
  /** a small picture (a texture) in place of the cursor, in a list that is only read */
  icon?: string;
  /** set in from the left, in a list that is only read */
  indent?: number;
}

/** Something drawn over the rows of a list, inside its window. */
export interface Head {
  h: number;
  draw: (x: number, y: number, w: number) => Phaser.GameObjects.GameObject[];
}

/** What `choose` returns for a tab: `TAB` plus its place in the row. */
export const TAB = 1000;

/** Tabs over a list. A dim one has nothing in it, but can still be looked at. */
export interface Tabs {
  names: string[];
  at: number;
  dim?: boolean[];
}

const tabsH = (t?: Tabs) => (t ? TAB_H : 0);

interface Modal {
  /** what kind of window this is (tests wait for a menu before pressing keys) */
  kind?: 'say' | 'choose' | 'hero' | 'card';
  key: (k: MenuKey) => void;
  tap: (x: number, y: number) => void;
  /** a finger dragged dy logical pixels since it went down (lists scroll with it); end on release */
  drag?: (dy: number, end: boolean) => void;
  /** the mouse is over a spot (never a finger): lists put the cursor there */
  hover?: (x: number, y: number) => void;
  /** the wheel turned by this many rows */
  wheel?: (rows: number) => void;
  /** Q, E and M, and a swipe sideways */
  page?: (k: PageKey) => void;
}

export class UI {
  scene: Phaser.Scene;
  private modals: Modal[] = [];
  /** the words of the question being answered */
  private question: Phaser.GameObjects.GameObject[] = [];
  /** letters are appearing in a dialogue window */
  typing = false;
  private objs: Phaser.GameObjects.GameObject[][] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    (scene as Paced).stirring = () => this.typing;
    const kb = scene.input.keyboard;
    kb?.on('keydown', (e: KeyboardEvent) => {
      const m = this.modals[this.modals.length - 1];
      if (!m) return;
      const k = menuKey(e);
      if (k) return m.key(k);
      const p = m.page && pageKey(e);
      if (p) m.page!(p);
    });
    let dragging = false;
    scene.input.on('pointerdown', () => (dragging = false));
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const m = this.modals[this.modals.length - 1];
      if (!p.isDown) {
        if (!p.wasTouch) m?.hover?.(p.x, p.y);
        return;
      }
      if (!m?.drag) return;
      if (!dragging && Math.abs(p.y - p.downY) <= 8) return;
      dragging = true;
      m.drag(p.y - p.downY, false);
    });
    scene.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const m = this.modals[this.modals.length - 1];
      if (!m) return;
      // the right button goes back
      if (!p.wasTouch && p.button === 2) return m.key('cancel');
      if (dragging) {
        dragging = false;
        m.drag?.(p.upY - p.downY, true);
        return;
      }
      const [dx, dy] = [p.upX - p.downX, p.upY - p.downY];
      if (m.page && Math.abs(dx) > 32 && Math.abs(dx) > 2 * Math.abs(dy)) return m.page(dx < 0 ? 'next' : 'prev');
      // ignore other drags
      if (Math.hypot(p.upX - p.downX, p.upY - p.downY) > 10) return;
      m.tap(p.x, p.y);
    });
    // a mouse wheel scrolls lists too; a trackpad sends many small turns, which add up to rows
    let turned = 0;
    scene.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      const m = this.modals[this.modals.length - 1];
      if (!m?.wheel) return;
      turned = Math.sign(dy) === Math.sign(turned) ? turned + dy : dy;
      const rows = Math.trunc(turned / 40);
      if (!rows) return;
      turned -= rows * 40;
      m.wheel(Math.max(-3, Math.min(3, rows)));
    });
    scene.input.mouse?.disableContextMenu();
  }

  /** Toasts sit below this many logical pixels from the top (the world's party strip sets it). */
  topInset = 0;
  /** toasts go to the foot of the screen (the field menu, whose top shows the party) */
  toastLow = false;
  private footY = 0;
  /** Where the box at the foot of the screen starts (0: there is none): low toasts stand over it, also those already up. */
  set foot(y: number) {
    const by = (y || this.H) - (this.footY || this.H);
    this.footY = y;
    if (this.toastLow) for (const o of this.toasts.flatMap((t) => t.objs)) o.y += by;
  }
  private toasts: { objs: (Phaser.GameObjects.Graphics | Phaser.GameObjects.BitmapText)[] }[] = [];

  get W() {
    return this.scene.scale.gameSize.width;
  }
  get H() {
    return this.scene.scale.gameSize.height;
  }
  get busy() {
    return this.modals.length > 0;
  }
  /** Would the scene draw itself again now if the screen changed shape, windows and all? */
  redraws = () => false;
  /** An open window that a new screen shape would leave outside the picture (main.ts waits for it to close). */
  get holdsShape() {
    return this.busy && !this.redraws();
  }
  /** The kind of the window on top, if any. */
  get top() {
    return this.modals[this.modals.length - 1]?.kind;
  }

  /** As if this spot were tapped: keys that stand for a button. */
  tapAt(x: number, y: number) {
    this.modals[this.modals.length - 1]?.tap(x, y);
  }

  /** how wide a window may be; a battle on a big screen allows more */
  maxPanel = 320;
  /** The width that windows use: the screen, capped for wide screens. */
  get panelW() {
    return Math.min(this.W - 8, this.maxPanel);
  }
  get panelX() {
    return Math.floor((this.W - this.panelW) / 2);
  }

  win(x: number, y: number, w: number, h: number, alpha = 1) {
    const g = this.scene.add.graphics().setScrollFactor(0).setDepth(DEPTH_UI);
    drawWindow(g, x, y, w, h, alpha);
    return g;
  }

  text(x: number, y: number, s: string, color = COLORS.text, depth = DEPTH_UI + 1) {
    return this.scene.add.bitmapText(x, y, FONT, s).setScrollFactor(0).setDepth(depth).setTint(color);
  }

  private push(m: Modal, objs: Phaser.GameObjects.GameObject[]) {
    this.modals.push(m);
    this.objs.push(objs);
  }

  private pop() {
    this.modals.pop();
    this.pointer(false);
    const objs = this.objs.pop() ?? [];
    for (const o of objs) o.destroy();
  }

  /** Keeps a finished window up until a tap or a key. A tap meant for what was there before it doesn't close it. */
  card(objs: Phaser.GameObjects.GameObject[], closed = () => {}): Promise<void> {
    return new Promise((resolve) => {
      const since = performance.now();
      const done = () => {
        if (performance.now() - since < 350) return;
        closed();
        this.pop();
        sfx('confirm');
        resolve();
      };
      this.push({ kind: 'card', key: (k) => (k === 'ok' || k === 'cancel') && done(), tap: done }, objs);
    });
  }

  /** Shows a line of dialogue; resolves when the player taps through it. */
  say(text: string, speaker?: string): Promise<void> {
    return this.talk(text, speaker).then((objs) => objs.forEach((o) => o.destroy()));
  }

  /** `say`, but the last page stays on the screen: resolves with what is left of it, for the caller to take down. */
  private talk(text: string, speaker?: string): Promise<Phaser.GameObjects.GameObject[]> {
    return new Promise((resolve) => {
      const w = this.panelW;
      const x = this.panelX;
      const lines = wrap(text, w - 18);
      const pages: string[][] = [];
      for (let i = 0; i < lines.length; i += 3) pages.push(lines.slice(i, i + 3));
      const h = 3 * LINE_HEIGHT + 14;
      const y = this.H - h - 6;
      const g = this.win(x, y, w, h);
      const objs: Phaser.GameObjects.GameObject[] = [g];
      let nameTag: Phaser.GameObjects.BitmapText | undefined;
      if (speaker) {
        const nw = textWidth(speaker) + 14;
        const ng = this.win(x + 4, y - 14, nw, 16);
        nameTag = this.text(x + 11, y - 10, speaker, COLORS.name);
        objs.push(ng, nameTag);
      }
      const body = this.text(x + 9, y + 7, '');
      body.setLineSpacing(LINE_HEIGHT - 11);
      const arrow = this.scene.add.image(x + w - 10, y + h - 7, 'cursorDown').setScrollFactor(0).setDepth(DEPTH_UI + 2).setVisible(false);
      this.scene.tweens.add({ targets: arrow, y: arrow.y + 2, yoyo: true, repeat: -1, duration: 300 });
      objs.push(body, arrow);

      let page = 0;
      let shown = 0;
      let full = '';
      let timer: Phaser.Time.TimerEvent | undefined;
      const speed = [40, 22, 10, 0][settings().textSpeed] ?? 22;
      const startPage = () => {
        full = pages[page].join('\n');
        shown = 0;
        arrow.setVisible(false);
        timer?.remove();
        this.typing = speed > 0;
        if (speed === 0) {
          shown = full.length;
          body.setText(full);
          arrow.setVisible(true);
          return;
        }
        let last = performance.now();
        let blip = 0;
        timer = this.scene.time.addEvent({
          delay: speed,
          loop: true,
          callback: () => {
            // by the clock: more than one letter when they come faster than the pictures do
            const n = Math.max(1, Math.floor((performance.now() - last) / speed));
            last += n * speed;
            shown = Math.min(full.length, shown + n);
            body.setText(full.slice(0, shown));
            if (++blip % 3 === 0 && full[shown - 1] !== ' ') sfx('cursor');
            if (shown >= full.length) {
              timer?.remove();
              this.typing = false;
              arrow.setVisible(true);
            }
          },
        });
      };
      const advance = () => {
        if (shown < full.length) {
          shown = full.length;
          timer?.remove();
          this.typing = false;
          body.setText(full);
          arrow.setVisible(true);
          return;
        }
        page++;
        if (page >= pages.length) {
          timer?.remove();
          this.objs[this.objs.length - 1] = [];
          this.pop();
          arrow.destroy();
          resolve(objs.filter((o) => o !== arrow));
          return;
        }
        startPage();
      };
      this.push({ kind: 'say', key: (k) => (k === 'ok' || k === 'cancel') && advance(), tap: () => advance() }, objs);
      startPage();
    });
  }

  /**
   * A list to pick from. Resolves with the chosen index, or -1 if cancelled.
   * `onMove` fires as the cursor moves (for help text).
   */
  choose(
    rows: (Row | string)[],
    o: { x?: number; y?: number; w?: number; maxRows?: number; cancel?: boolean; title?: string; start?: number; onMove?: (i: number) => void; anchor?: 'bottom'; /** row height */ row?: number; /** a tap on a row only selects it; tapping the selected row picks it (shops: look before you buy) */ tapSelects?: boolean; /** with tapSelects: even the row the cursor starts on takes a tap to read before one to pick */ preview?: boolean; /** a tap outside the menu: return a result to pick it instead of going back (battle Auto/Repeat buttons) */ outside?: (x: number, y: number) => number | undefined; /** where the list is scrolled to: read when it opens and kept up to date, so a list shown again stays put */ view?: { top: number }; /** a row of tabs on top (left and right move along it): one that is picked resolves as TAB + its number */ tabs?: Tabs; /** drawn over the rows */ head?: Head; /** a page to read: no cursor, the arrows scroll it */ read?: boolean; /** a row that can't be picked was: say why */ refuse?: (i: number) => void; /** what Q, E, M and a sideways swipe resolve as */ page?: (k: PageKey) => number | undefined } = {},
  ): Promise<number> {
    const R = o.row ?? TAP_ROW;
    // text and cursor sit in the middle of a taller row
    const pad = Math.floor((R - ROW) / 2);
    return new Promise((resolve) => {
      const items: Row[] = rows.map((r) => (typeof r === 'string' ? { label: r } : r));
      const title = o.title ? o.title.split('\n') : [];
      const titleH = (title.length ? title.length * ROW + 2 : 0) + (o.head?.h ?? 0);
      // the list's own frame, and some air around one that is put in the middle
      const frame = titleH + (o.y === undefined ? 18 : 10);
      const room = tabsH(o.tabs) + frame + (o.y ?? 0);
      // never taller than the screen
      const maxRows = Math.max(1, Math.min(o.maxRows ?? 10, items.length || 1, Math.floor((this.H - (o.anchor === 'bottom' ? titleH + 18 : room)) / R)));
      const contentW = Math.max(...items.map((r) => textWidth(r.label) + (r.right ? textWidth(r.right) + 12 : 0)), ...title.map((t) => textWidth(t) - 10), 40);
      const w = o.w ?? Math.min(this.panelW, contentW + 28);
      const h = maxRows * R + 10 + titleH;
      const x = o.x ?? Math.floor((this.W - w) / 2);
      let y = o.y ?? Math.floor((this.H - h) / 2);
      if (o.anchor === 'bottom') y -= h;
      const objs: Phaser.GameObjects.GameObject[] = [];
      const tabs = o.tabs;
      const tabY = y;
      const tabW = tabs ? w / tabs.names.length : 0;
      if (tabs) {
        y += TAB_H;
        tabs.names.forEach((name, i) => {
          const tx = Math.round(x + i * tabW);
          const tw = Math.round(x + (i + 1) * tabW) - tx;
          const on = i === tabs.at;
          objs.push(this.win(tx, tabY, tw, TAB_H, on ? 1 : 0.7));
          objs.push(this.text(tx + Math.floor((tw - textWidth(name)) / 2), tabY + Math.floor((TAB_H - ROW) / 2) + 1, name, on ? COLORS.gold : tabs.dim?.[i] ? COLORS.off : COLORS.text));
        });
      }
      const g = this.win(x, y, w, h);
      objs.push(g);
      if (o.head) objs.push(...o.head.draw(x, y + 6 + (title.length ? title.length * ROW + 2 : 0), w));
      title.forEach((t, i) => objs.push(this.text(x + 8, y + 6 + i * ROW, t, i ? COLORS.text : COLORS.name)));
      const top = y + 6 + titleH;
      const labels: Phaser.GameObjects.BitmapText[] = [];
      const rights: Phaser.GameObjects.BitmapText[] = [];
      for (let i = 0; i < maxRows; i++) {
        labels.push(this.text(x + 18, top + i * R + pad, ''));
        rights.push(this.text(x + w - 8, top + i * R + pad, '').setOrigin(1, 0));
      }
      objs.push(...labels, ...rights);
      const icons = o.read ? labels.map((_, i) => this.scene.add.image(x + 14, top + i * R + pad + 5, '__DEFAULT').setScrollFactor(0).setDepth(DEPTH_UI + 2).setVisible(false)) : [];
      objs.push(...icons);
      const cursor = this.scene.add.image(x + 9, 0, 'cursor').setScrollFactor(0).setDepth(DEPTH_UI + 2);
      this.scene.tweens.add({ targets: cursor, x: cursor.x - 2, yoyo: true, repeat: -1, duration: 260 });
      const upArrow = this.scene.add.image(x + w / 2, y + 2, 'cursorUp').setScrollFactor(0).setDepth(DEPTH_UI + 2);
      const downArrow = this.scene.add.image(x + w / 2, y + h - 2, 'cursorDown').setScrollFactor(0).setDepth(DEPTH_UI + 2);
      objs.push(cursor, upArrow, downArrow);

      let sel = Math.max(0, Math.min(items.length - 1, o.start ?? 0));
      let scroll = Math.max(0, Math.min(items.length - maxRows, o.view?.top ?? 0));
      let dragFrom = -1;
      let read = !o.preview;
      const render = () => {
        if (sel < scroll) scroll = sel;
        if (sel >= scroll + maxRows) scroll = sel - maxRows + 1;
        if (o.view) o.view.top = scroll;
        for (let i = 0; i < maxRows; i++) {
          const it = items[scroll + i];
          const off = it?.disabled && !it.plain;
          labels[i].setText(it ? it.label : '').setTint(off ? COLORS.off : (it?.color ?? COLORS.text));
          if (o.read) {
            labels[i].setX(x + 9 + (it?.indent ?? 0));
            icons[i].setVisible(!!it?.icon);
            if (it?.icon) icons[i].setTexture(it.icon);
          }
          rights[i].setText(it?.right ?? '').setTint(off ? COLORS.off : (it?.rightColor ?? COLORS.text));
        }
        cursor.setY(top + (sel - scroll) * R + pad + 4);
        cursor.setVisible(items.length > 0 && !o.read);
        upArrow.setVisible(scroll > 0);
        downArrow.setVisible(scroll + maxRows < items.length);
        o.onMove?.(sel);
      };
      const done = (v: number) => {
        this.pop();
        resolve(v);
      };
      const pick = () => {
        if (!items.length || o.read) return;
        if (items[sel].disabled) {
          sfx('bump');
          o.refuse?.(sel);
          return;
        }
        sfx('confirm');
        done(sel);
      };
      const pickTab = (i: number) => {
        sfx('cursor');
        done(TAB + i);
      };
      const move = (d: number) => {
        if (!items.length) return;
        sel = (sel + d + items.length) % items.length;
        sfx('cursor');
        render();
      };
      const scrollTo = (to: number) => {
        const next = Math.max(0, Math.min(items.length - maxRows, to));
        if (next === scroll) return;
        scroll = next;
        sel = Math.max(scroll, Math.min(scroll + maxRows - 1, sel));
        sfx('cursor');
        render();
      };
      this.push(
        {
          kind: 'choose',
          key: (k) => {
            if (o.read && (k === 'up' || k === 'down')) scrollTo(scroll + (k === 'up' ? -1 : 1));
            else if (k === 'up') move(-1);
            else if (k === 'down') move(1);
            else if (tabs && (k === 'left' || k === 'right')) pickTab((tabs.at + (k === 'left' ? -1 : 1) + tabs.names.length) % tabs.names.length);
            else if (k === 'left' && maxRows < items.length) move(-maxRows);
            else if (k === 'right' && maxRows < items.length) move(maxRows);
            else if (k === 'ok') pick();
            else if (k === 'cancel' && o.cancel !== false) {
              sfx('cancel');
              done(-1);
            }
          },
          hover: (px, py) => {
            this.pointer(false);
            if (tabs && px >= x && px < x + w && py >= tabY && py < y) return this.pointer(true);
            const i = Math.floor((py - top + 1) / R);
            if (px < x || px > x + w || i < 0 || i >= maxRows || scroll + i >= items.length) return;
            this.pointer(true);
            read = true; // a mouse reads by pointing
            if (scroll + i === sel) return;
            sel = scroll + i;
            render();
          },
          page: o.page && ((k) => {
            const v = o.page!(k);
            if (v === undefined) return;
            sfx(k === 'close' ? 'cancel' : 'cursor');
            done(v);
          }),
          // the view moves and stops at the ends; the cursor stays in it
          wheel: (n) => scrollTo(scroll + n),
          // swipe to scroll: the list follows the finger a row at a time
          drag: (dy, end) => {
            if (items.length <= maxRows) return;
            if (dragFrom < 0) dragFrom = scroll;
            scrollTo(dragFrom - Math.round(dy / R));
            if (end) dragFrom = -1;
          },
          tap: (px, py) => {
            if (tabs && px >= x && px < x + w && py >= tabY && py < y) {
              const t = Math.min(tabs.names.length - 1, Math.floor((px - x) / tabW));
              if (t !== tabs.at) pickTab(t);
              return;
            }
            if (px < x || px > x + w || py < y || py > y + h) {
              const r = o.outside?.(px, py);
              if (r !== undefined) {
                sfx('confirm');
                done(r);
                return;
              }
              if (o.cancel !== false) {
                sfx('cancel');
                done(-1);
              }
              return;
            }
            if (py < top - 2 && scroll > 0) {
              sel = Math.max(0, scroll - maxRows);
              scroll = sel;
              sfx('cursor');
              render();
              return;
            }
            if (py > top + maxRows * R && scroll + maxRows < items.length) {
              scroll = Math.min(items.length - maxRows, scroll + maxRows);
              sel = scroll;
              sfx('cursor');
              render();
              return;
            }
            const i = Math.floor((py - top + 1) / R);
            if (i < 0 || i >= maxRows || o.read) return;
            const idx = scroll + i;
            if (idx >= items.length) return;
            if (o.tapSelects && !items[idx].once && (idx !== sel || !read)) {
              read = true;
              sel = idx;
              sfx('cursor');
              render();
              return;
            }
            sel = idx;
            render();
            pick();
          },
        },
        objs,
      );
      render();
    });
  }

  /**
   * Cells to pick from, anywhere on the screen (a menu in two columns, cards over it): the caller draws them, `paint` puts
   * the cursor on one. Arrows go to the nearest cell that way. Resolves like `choose`.
   */
  tiles(cells: (Box & { disabled?: boolean })[], o: { start?: number; paint: (sel: number) => void; objs?: Phaser.GameObjects.GameObject[]; refuse?: (i: number) => void; outside?: (x: number, y: number) => number | undefined; page?: (k: PageKey) => number | undefined }): Promise<number> {
    return new Promise((resolve) => {
      let sel = o.start ?? 0;
      const at = (x: number, y: number) => cells.findIndex((c) => x >= c.left && x < c.left + c.width && y >= c.top && y < c.top + c.height);
      const done = (v: number) => {
        this.pop();
        resolve(v);
      };
      const go = (i: number) => {
        if (i === sel) return;
        sel = i;
        o.paint(sel);
      };
      const pick = () => {
        if (cells[sel].disabled) {
          sfx('bump');
          return o.refuse?.(sel);
        }
        sfx('confirm');
        done(sel);
      };
      const back = () => {
        sfx('cancel');
        done(-1);
      };
      this.push(
        {
          kind: 'choose',
          key: (k) => {
            if (k === 'ok') pick();
            else if (k === 'cancel') back();
            else {
              sfx('cursor');
              go(beside(cells, sel, k));
            }
          },
          hover: (x, y) => {
            const i = at(x, y);
            this.pointer(i >= 0);
            if (i >= 0) go(i);
          },
          page: o.page && ((k) => {
            const v = o.page!(k);
            if (v === undefined) return;
            sfx(k === 'close' ? 'cancel' : 'cursor');
            done(v);
          }),
          tap: (x, y) => {
            const i = at(x, y);
            if (i >= 0) {
              go(i);
              return pick();
            }
            const v = o.outside?.(x, y);
            if (v === undefined) return back();
            sfx('confirm');
            done(v);
          },
        },
        o.objs ?? [],
      );
      o.paint(sel);
    });
  }

  /** Yes/no question after a line of dialogue, which stays up while it is answered. */
  async ask(text: string, speaker?: string, yes = 'Yes', no = 'No'): Promise<boolean> {
    this.question = await this.talk(text, speaker);
    const r = await this.choose([yes, no], { x: this.panelX + this.panelW - 60, y: this.H - 60, w: 54, anchor: 'bottom' });
    this.question.forEach((o) => o.destroy());
    this.question = [];
    return r === 0;
  }

  /** A brief banner (location names, "Saved"). */
  toast(s: string, ms = 1400) {
    const lines = s.split('\n').flatMap((l) => wrap(l, this.panelW - 20));
    const w = Math.max(...lines.map((l) => textWidth(l))) + 20;
    const h = 18 + (lines.length - 1) * ROW;
    const x = Math.floor((this.W - w) / 2);
    // one at a time: the last one makes room
    this.clearToasts();
    const y = this.toastLow ? (this.footY || this.H) - h - 4 : this.topInset ? this.topInset + 4 : 8;
    const g = this.win(x, y, w, h, 0.92);
    const t = this.text(x + 10, y + 4, lines.join('\n'));
    g.setDepth(DEPTH_UI + 8);
    t.setDepth(DEPTH_UI + 9);
    const me = { objs: [g, t] };
    this.toasts.push(me);
    this.scene.tweens.add({ targets: me.objs, alpha: 0, delay: ms, duration: 400, onComplete: () => this.dropToast(me) });
  }

  private dropToast(t: UI['toasts'][number]) {
    const i = this.toasts.indexOf(t);
    if (i < 0) return;
    this.toasts.splice(i, 1);
    this.scene.tweens.killTweensOf(t.objs);
    for (const o of t.objs) o.destroy();
  }

  /** Takes banners down at once (a menu opens over the name of the place). */
  clearToasts() {
    while (this.toasts.length) this.dropToast(this.toasts[0]);
  }

  private pointer(on: boolean) {
    this.scene.game.canvas.style.cursor = on ? 'pointer' : '';
  }

  /** Blocks input until tapped; used for "hold" moments. */
  waitTap(): Promise<void> {
    return new Promise((resolve) => {
      this.push(
        {
          key: (k) => {
            if (k === 'ok' || k === 'cancel') {
              this.pop();
              resolve();
            }
          },
          tap: () => {
            this.pop();
            resolve();
          },
        },
        [],
      );
    });
  }

  /** A custom modal: caller supplies handlers and the objects to destroy on close. */
  modal(m: Modal, objs: Phaser.GameObjects.GameObject[]) {
    this.push(m, objs);
    return () => this.pop();
  }

  closeAll() {
    while (this.modals.length) this.pop();
    this.question.forEach((o) => o.destroy());
    this.question = [];
  }
}
