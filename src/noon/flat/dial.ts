/**
 * Battles of The Long Noon in the 2D look. The strip along the top is the Dial: the turns to come, foes' and heroes' together,
 * sunny or shady. Rules live in ../rules/battle.ts; this scene asks for each hero's move and shows the events, as
 * the HD-2D look's dial.ts (experiments/long-noon/src) does.
 */
import Phaser from 'phaser';
import { FONT, textWidth } from '../../engine/textures';
import { currentMusic, playMusic, sfx } from '../../game/audio';
import { LABEL_MS, readMs } from '../../game/readtime';
import { COLORS, DEPTH_UI, UI, drawWindow, wrap } from '../../ui/ui';
import { ITEMS } from '../data/items';
import type { HeroId } from '../data/heroes';
import { SKILLS, skillFacts, type Skill } from '../data/skills';
import { WOUND_TINT, WOUND_WORD } from '../../game/battle';
import { showKeys } from '../../game/keys';
import { settings } from '../../game/session';
import { outlined } from '../../ui/outlined';
import { bar } from '../../ui/pages';
import { showResults } from '../../ui/results';
import { aimedSkill, aims, bagNow, battleBlock, commandBlock, COMMANDS, foeOf, hurtLook, iconsOf, shownOf, TURN_KEYS, turnKey, type Shown, type TurnKey } from '../orders';
import { goodNews, type Pay } from '../playing';
import { act, canAct, current, duetsLeft, duetsNow, faceOf, finish, forecast, inShade, skillCost, startBattle, TALL, tryItem, tryOut, type Action, type Battle, type Ev, type Ref, type Side, type Unit } from '../rules/battle';
import { allOutAct, autoAct, autoShouldStop, repeatAct, standing, type AutoKind, type Standing } from '../rules/auto';
import type { NoonState } from '../rules/state';
import { lesson } from '../lessons';
import { noonBattleSong } from '../songs';
import { autoKept, keepAuto, tick } from '../session';
import { mix } from '../../engine/pixel';
import { backdrop, type Ground } from './backdrop';
import { burst, fxColor, playFx, wait } from './fx';
import { common, fighter, foe, person } from './tex';

const CMD_ROW = 18;
const LIST_ROW = 18;
const SLOT_W = 25;
const SLOT_H = 30;
const STRIP_H = 47;
const MARK = 0x101020;
/** a hero's bars: how wide, and how far MP stands under HP */
const BAR_W = 66;
const LINE = 13;

export interface DialData {
  state: NoonState;
  troop: string;
  music?: string;
  /** the party came up on them unseen */
  edge?: boolean;
  ground?: Ground;
  /** hands out what winning pays, and says what changed */
  pay?: (b: Battle) => Pay;
  onDone: (r: 'win' | 'lose' | 'escape', b: Battle) => void;
  /** a battle that is being drawn again, because the screen has changed shape */
  carry?: Carry;
}
/** What a battle drawn again can't read from the battle itself. */
interface Carry { b: Battle; mode: Mode; last: Record<number, Action>; lastSkill: Record<number, string>; lastFoe: number; taught: number; before: string | null }
interface View { spr: Phaser.GameObjects.Image; foot: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Image; x: number; y: number; scale: number; icons: Phaser.GameObjects.Image[]; /** how tall it has got to be */ size: number; /** how much of a moon is showing */ face?: number; /** how hurt it looks, and its breathing */ hurt?: 0 | 1 | 2; bob?: Phaser.Tweens.Tween }
type Mode = null | { kind: AutoKind; /** how the party stood when it was switched on */ from: Standing } | { kind: 'repeat'; done: number[] };

/** How big something that stretches is drawn. */
const grown = (share: number) => 0.5 + share * 0.62;

export class DialScene extends Phaser.Scene {
  private ui!: UI;
  private d!: DialData;
  private b!: Battle;
  private views!: Record<Side, View[]>;
  private shown!: Record<Side, Shown[]>;
  private strip!: Phaser.GameObjects.Container;
  private stripX = 0;
  private slots = 8;
  private rows: { name: Phaser.GameObjects.BitmapText; hp: Phaser.GameObjects.BitmapText; mp: Phaser.GameObjects.BitmapText; y: number }[] = [];
  private bars!: Phaser.GameObjects.Graphics;
  private barX = 0;
  private box = { x: 0, y: 0, w: 0, h: 0, step: 24 };
  private panelY = 0;
  private foeList!: Phaser.GameObjects.BitmapText;
  private msg!: { g: Phaser.GameObjects.Graphics; t: Phaser.GameObjects.BitmapText };
  private help!: { g: Phaser.GameObjects.Graphics; t: Phaser.GameObjects.BitmapText; f: Phaser.GameObjects.BitmapText; w: Phaser.GameObjects.BitmapText };
  private buttons: { id: string; c: Phaser.GameObjects.Container; r: { x: number; y: number; w: number; h: number } }[] = [];
  private arrow!: Phaser.GameObjects.Image;
  private mode: Mode = null;
  private last: Record<number, Action> = {};
  private lastSkill: Record<number, string> = {};
  /** the last foe aimed at, to start there again */
  private lastFoe = -1;
  /** the name of a boss's move stays up until then */
  private labelUntil = 0;
  /** a night with an end to it has come to it */
  private morning = false;
  private skyline!: Phaser.GameObjects.Image;
  /** lines said about how turns work, in this battle */
  private taught = 0;
  /** the music from before the battle */
  private before: string | null = null;
  /** the screen this was drawn for */
  private drawn = { w: 0, h: 0 };
  /** a move is being asked for, so nothing is lost by drawing it all again */
  private choosing = false;
  private redrawing = false;
  /** just drawn again */
  private again = false;

  constructor() {
    super('noondial');
  }

  create(d: DialData) {
    // Phaser reuses this object for every battle: start every field afresh
    this.d = d;
    const c = d.carry;
    this.mode = c?.mode ?? null;
    this.last = c?.last ?? {};
    this.lastSkill = c?.lastSkill ?? {};
    this.lastFoe = c?.lastFoe ?? -1;
    this.tweens.timeScale = this.time.timeScale = settings().battleSpeed ?? 1;
    this.taught = c?.taught ?? 0;
    this.choosing = this.redrawing = false;
    this.again = !!c;
    this.labelUntil = 0;
    this.morning = false;
    common(this);
    this.rows = [];
    this.buttons = [];
    this.ui = new UI(this);
    this.ui.redraws = () => this.choosing;
    this.b = c?.b ?? startBattle(d.state, d.troop, Math.random, d.edge);
    this.before = c ? c.before : currentMusic();
    if (!c) playMusic(noonBattleSong(d.troop, this.b.boss, d.music));
    const W = this.scale.gameSize.width;
    const H = this.scale.gameSize.height;
    this.drawn = { w: W, h: H };
    const shape = () => this.choosing && this.redraw();
    this.scale.on('resize', shape);
    this.events.once('shutdown', () => {
      this.scale.off('resize', shape);
      if (!this.redrawing) playMusic(this.before);
    });
    const panelH = 6 * CMD_ROW + 10;
    this.panelY = H - panelH - 8;
    this.skyline = backdrop(this, d.ground ?? { bg: 'desert', skin: 'flats' }, W, this.panelY);
    this.place(W);
    this.buildPanel(panelH);
    this.buildStrip(W);
    this.sync();
    this.arrow = this.add.image(0, 0, 'cursorDown').setDepth(DEPTH_UI - 5).setVisible(false);
    (window as unknown as { __rpg: Record<string, unknown> }).__rpg.battle = this;
    if (!c) this.cameras.main.fadeIn(250, 0, 0, 0);
    void (c ? this.fightOn() : this.run());
  }

  /** Draws the battle anew if the screen has changed shape since. The fight itself goes on where it was. */
  private redraw() {
    const { width: w, height: h } = this.scale.gameSize;
    if (w === this.drawn.w && h === this.drawn.h) return false;
    this.choosing = false;
    this.redrawing = true;
    const { b, mode, last, lastSkill, lastFoe, taught, before } = this;
    const carry: Carry = { b, mode, last, lastSkill, lastFoe, taught, before };
    this.scene.restart({ ...this.d, carry });
    return true;
  }

  // ------------------------------------------------------------------ the field

  private place(W: number) {
    const top = STRIP_H + 40;
    const field = this.panelY - top;
    const scale = this.panelY > 300 ? 2.5 : 2;
    const step = Math.min(56, (field - 40) / 4);
    const add = (key: string, x: number, y: number, sc: number, frame?: number): View => {
      const foot = this.add.image(Math.round(x), Math.round(y) - 1, 'glow').setDepth(y - 1).setAlpha(0).setScale(0.9, 0.22);
      const shadow = this.add.image(Math.round(x), Math.round(y) - 1, 'shadow').setScale(sc).setAlpha(0.3).setDepth(y - 1);
      const spr = this.add.sprite(Math.round(x), Math.round(y), key, frame).setOrigin(0.5, 1).setScale(sc).setDepth(y);
      return { spr, foot, shadow, x: spr.x, y: spr.y, scale: sc, icons: [], size: 1 };
    };
    const heroes = this.b.heroes.map((h, i) => add(fighter(this, h.id as HeroId, this.d.state.party[i].main), W * 0.8 + (i % 2) * 14 - 7, top + 48 + step * (i + 0.55), scale, h.hp > 0 ? 0 : 4));
    const n = this.b.foes.length;
    const foes = this.b.foes.map((f, i) => {
      const key = foe(this, f.id);
      const { width: w, height: tall } = this.textures.get(key).getSourceImage();
      const sc = f.foe!.boss ? Math.max(1, Math.floor(Math.min((W * 0.62) / w, (field * 0.78 + 30) / tall) * 2) / 2) : Math.min(1.5, (W * 0.36) / w);
      const x = n === 1 ? W * 0.33 : W * (i % 2 ? 0.42 : 0.22);
      const y = n === 1 ? top + field * 0.78 : top + field * (0.45 + (0.48 * i) / Math.max(1, n - 1));
      const v = add(key, x, y, sc);
      v.spr.setVisible(f.hp > 0);
      v.shadow.setVisible(f.hp > 0);
      if (f.foe!.stretches) this.stretch(v, (f.size ?? 0) / TALL);
      else this.breathe(v, 700 + i * 90);
      if (f.foe!.lofty) v.spr.setOrigin(0.5, 1 + 8 / v.spr.height);
      if (f.foe!.wanes) v.face = faceOf(f);
      return v;
    });
    this.views = { hero: heroes, foe: foes };
    this.b.foes.forEach((f, i) => {
      foes[i].hurt = hurtLook(shownOf(f), f);
      this.tint(foes[i]);
      if (foes[i].hurt && f.hp > 0) this.breathe(foes[i]);
    });
  }

  /** A foe that is badly hurt droops, and breathes faster. */
  private breathe(v: View, ms = 760) {
    const w = v.hurt ?? 0;
    const y = v.scale * v.size * (1 - w * 0.045);
    v.bob?.remove();
    v.spr.scaleY = y;
    v.bob = this.tweens.add({ targets: v.spr, scaleY: y * 1.03, yoyo: true, repeat: -1, duration: ms / (1 + w * 0.6), ease: 'Sine.inOut' });
  }
  /** Shows how hurt a foe is, by its look alone. */
  private wound(r: Ref) {
    if (r.side === 'hero') return;
    const v = this.views.foe[r.idx];
    const w = hurtLook(this.shown.foe[r.idx], this.b.foes[r.idx]);
    if (w === (v.hurt ?? 0)) return;
    v.hurt = w;
    this.tint(v);
    this.breathe(v);
  }
  /** Something that gets longer as the day goes on. */
  private stretch(v: View, share: number, ms = 0) {
    this.tweens.killTweensOf(v.spr);
    v.size = grown(share);
    if (ms) this.tweens.add({ targets: v.spr, scaleY: v.scale * v.size, duration: ms, ease: 'Quad.out', onComplete: () => this.breathe(v) });
    else this.breathe(v);
  }
  /** The colour a figure has when nothing is happening to it: paler when hurt, and for a moon, how much of it is turned this way. */
  private tint(v: View) {
    const pale = (c: number) => mix(0, c, WOUND_TINT[v.hurt ?? 0] / 0xffffff);
    v.spr.setTintMode(Phaser.TintModes.MULTIPLY).setTint(v.face === undefined ? WOUND_TINT[v.hurt ?? 0] : pale(mix(0x3a3c78, 0xffffff, v.face)));
  }

  private buildPanel(h: number) {
    const x = this.ui.panelX;
    const w = this.ui.panelW;
    const W = this.scale.gameSize.width;
    const g = this.add.graphics().setDepth(DEPTH_UI - 12);
    g.fillStyle(0x000000, 1).fillRect(0, this.panelY - 1, W, h + 10);
    drawWindow(g, x, this.panelY, 82, h);
    const sx = x + 84;
    const sw = w - 84;
    drawWindow(g, sx, this.panelY, sw, h);
    const step = Math.floor((h - 10) / 4);
    this.box = { x: sx, y: this.panelY + 5, w: sw, h: step * this.b.heroes.length, step };
    const text = (tx: number, ty: number, s: string) => this.add.bitmapText(tx, ty, FONT, s).setDepth(DEPTH_UI - 9);
    this.rows = this.b.heroes.map((u, i) => {
      const y = this.box.y + i * step + 1;
      // two short lines beside the name, each over its bar
      const left = this.barX = sx + sw - 8 - BAR_W;
      text(left, y, 'HP').setTint(COLORS.dim);
      text(left, y + LINE, 'MP').setTint(COLORS.dim);
      return { name: text(sx + 8, y, u.name), hp: text(sx + sw - 8, y, '').setOrigin(1, 0), mp: text(sx + sw - 8, y + LINE, '').setOrigin(1, 0), y };
    });
    this.bars = this.add.graphics().setDepth(DEPTH_UI - 10);
    this.foeList = text(x + 7, this.panelY + 7, '').setMaxWidth(70);
    const hidden = <T extends Phaser.GameObjects.Graphics | Phaser.GameObjects.BitmapText>(o: T, depth = DEPTH_UI - 7) => o.setDepth(depth).setVisible(false) as T;
    this.msg = { g: hidden(this.add.graphics(), DEPTH_UI - 8), t: hidden(this.add.bitmapText(0, 0, FONT, '')) };
    this.help = { g: hidden(this.add.graphics(), DEPTH_UI - 8), t: hidden(this.add.bitmapText(0, 0, FONT, '')), f: hidden(this.add.bitmapText(0, 0, FONT, '')).setTint(COLORS.dim), w: hidden(this.add.bitmapText(0, 0, FONT, '')).setTint(COLORS.low) };
    let bx = x;
    const button = (id: string, label: string, at?: number) => {
      const bw = textWidth(label) + 14;
      const r = { x: at ?? bx, y: this.panelY - 21, w: bw, h: 18 };
      const bg = this.add.graphics();
      drawWindow(bg, 0, 0, bw, r.h);
      const c = this.add.container(r.x, r.y, [bg, this.add.bitmapText(7, 5, FONT, label)]).setDepth(DEPTH_UI + 5).setVisible(false);
      this.buttons.push({ id, c, r });
      if (at === undefined) bx += bw + 4;
    };
    const named = (label: string, k: TurnKey) => (showKeys() ? `${label} (${TURN_KEYS[k].toUpperCase()})` : label);
    button('auto', named('Auto', 'auto'));
    button('allout', named('All out', 'allout'));
    button('repeat', named('Repeat', 'repeat'));
    button('duet', named('Duet', 'duet'));
    button('stop', 'Tap to stop', x);
    button('back', '< Back', x + w - textWidth('< Back') - 14);
    const stop = () => {
      if (!this.mode) return;
      this.mode = null;
      keepAuto(false);
      this.show([]);
    };
    this.input.on('pointerdown', stop);
    this.input.keyboard?.on('keydown', stop);
  }

  private show(ids: string[]) {
    for (const b of this.buttons) b.c.setVisible(ids.includes(b.id));
  }
  private hit(x: number, y: number) {
    return this.buttons.find((b) => b.c.visible && x >= b.r.x - 2 && x <= b.r.x + b.r.w + 2 && y >= b.r.y - 4 && y <= b.r.y + b.r.h + 3)?.id;
  }

  /** Catch what the player sees up with the battle. */
  private sync() {
    this.shown = { hero: this.b.heroes.map(shownOf), foe: this.b.foes.map(shownOf) };
    for (const u of [...this.b.heroes, ...this.b.foes]) {
      this.foot(u, u.hp > 0 ? u.lit : undefined);
      this.icons(u);
      this.wound(u);
    }
    this.panel();
    if (this.b.dawn !== undefined && this.b.turn >= this.b.dawn && !this.morning) {
      this.morning = true;
      if (!this.d.carry) this.cameras.main.flash(900, 255, 224, 176);
      this.skyline.setTint(0xffe8d0);
      this.add.rectangle(0, 0, this.scale.gameSize.width, this.panelY, 0xffa060, 0.24).setOrigin(0).setDepth(-9).setBlendMode(Phaser.BlendModes.ADD);
    }
  }

  private panel(hi = -1) {
    this.bars.clear();
    this.b.heroes.forEach((u, i) => {
      const s = this.shown.hero[i];
      const r = this.rows[i];
      const low = s.hp > 0 && s.hp <= u.mhp / 4;
      r.name.setTint(s.hp <= 0 ? COLORS.low : i === hi ? COLORS.gold : COLORS.text);
      r.hp.setText(`${s.hp + s.shield}/${u.mhp}`).setTint(s.hp <= 0 ? COLORS.low : s.shield ? 0x90e0ff : low ? 0xffd060 : COLORS.text);
      r.mp.setText(`${s.mp}/${u.mmp}`);
      bar(this.bars, this.barX, r.y + 9, BAR_W, s.hp, u.mhp, low ? COLORS.low : COLORS.good);
      bar(this.bars, this.barX, r.y + LINE + 9, BAR_W, s.mp, u.mmp, COLORS.mp);
    });
    this.foeList.setText(this.b.foes.map((f, i) => ({ f, s: this.shown.foe[i] })).filter(({ s }) => s.hp > 0).map(({ f, s }) => f.name + (s.owed ? `: ${s.owed} for later` : s.asleep ? ' (asleep)' : '')).join('\n'));
  }

  /** The light under someone's feet shows where their last turn left them. */
  private foot(r: Ref, lit?: 'sun' | 'shade') {
    const f = this.views[r.side][r.idx].foot;
    this.tweens.killTweensOf(f);
    if (lit) f.setTint(lit === 'sun' ? 0xfff080 : 0x2a1060).setBlendMode(lit === 'sun' ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
    this.tweens.add({ targets: f, alpha: lit ? 1 : 0, duration: 160 });
  }

  private icons(r: Ref) {
    const v = this.views[r.side][r.idx];
    const s = this.shown[r.side][r.idx];
    for (const i of v.icons) i.destroy();
    v.icons = [];
    const keys = iconsOf(s);
    const foe = r.side === 'foe';
    keys.forEach((k, j) => {
      const x = foe ? v.x + (j - (keys.length - 1) / 2) * 16 : v.x - 28;
      const y = foe ? Math.max(STRIP_H + 14, v.y - v.spr.height * v.scale * v.size - 10) : v.y - 34 + j * 14;
      const ic = this.add.image(Math.round(x), Math.round(y), `st_${k}`).setScale(foe ? 2 : 1.5).setDepth(960);
      if (k === 'charge') this.tweens.add({ targets: ic, scale: 2.7, yoyo: true, repeat: -1, duration: 260 });
      v.icons.push(ic);
      if (!foe) v.icons.push(this.add.image(this.box.x + 8 + j * 10, this.rows[r.idx].y + 12, `st_${k}`).setOrigin(0, 0).setDepth(DEPTH_UI - 9));
    });
  }

  // ------------------------------------------------------------------ the Dial

  private buildStrip(W: number) {
    this.slots = Math.min(12, Math.floor((W - 12) / SLOT_W));
    const w = this.slots * SLOT_W;
    this.stripX = Math.round((W - w) / 2);
    const g = this.add.graphics().setDepth(DEPTH_UI - 14);
    g.fillStyle(MARK, 1).fillRect(this.stripX - 4, 3, w + 8, STRIP_H);
    this.strip = this.add.container(this.stripX, 6).setDepth(DEPTH_UI - 13);
    this.drawStrip();
  }

  /** The turns to come. `move` shows them as they'd be after it; `mark` points out someone's. */
  private drawStrip(move?: Action, mark: Ref[] = []) {
    this.strip.removeAll(true);
    const line = forecast(this.b, this.slots, move);
    const g = this.add.graphics();
    this.strip.add(g);
    line.forEach((s, i) => {
      const x = i * SLOT_W;
      g.fillStyle(s.shade ? 0x3a2870 : 0xf0c860, 1).fillRect(x + 1, 0, SLOT_W - 2, SLOT_H);
      g.fillStyle(s.shade ? 0x5a48a0 : 0xffe8a8, 1).fillRect(x + 2, 1, SLOT_W - 4, SLOT_H - 2);
      // foes stand on red, so the two sides read at a glance
      g.fillStyle(s.side === 'foe' ? 0xc83c3c : 0x3c6cd0, 1).fillRect(x + 2, SLOT_H - 3, SLOT_W - 4, 2);
      const mid = Math.round(x + SLOT_W / 2);
      if (s.side === 'hero') this.strip.add(this.add.sprite(mid, SLOT_H - 4, person(this, this.b.heroes[s.idx].id), 0).setOrigin(0.5, 1));
      else {
        const f = this.b.foes[s.idx];
        const im = this.add.image(mid, SLOT_H / 2 - 1, foe(this, f.id));
        im.setScale(Math.min(21 / im.width, 23 / im.height));
        this.strip.add(im);
        if (/ [A-D]$/.test(f.name)) this.strip.add(this.add.bitmapText(x + 16, 2, FONT, f.name.slice(-1)));
      }
      // something hangs over this turn, waiting for whoever has it
      if (s.lure) {
        g.fillStyle(0xfff0a0, 1).fillRect(mid - 2, -3, 5, 5).fillStyle(0xffffff, 1).fillRect(mid - 1, -2, 3, 3);
        g.lineStyle(1, 0xffe070, 1).strokeRect(x + 1.5, 0.5, SLOT_W - 3, SLOT_H - 1);
      }
      if (i === 0 || mark.some((m) => m.side === s.side && m.idx === s.idx)) {
        g.lineStyle(1, i === 0 ? 0xffffff : 0xff5050, 1).strokeRect(x + 0.5, -0.5, SLOT_W - 1, SLOT_H + 1);
      }
    });
    const label = (x: number, s: string, c: number) => this.strip.add(this.add.bitmapText(Math.round(x), SLOT_H + 4, FONT, s).setOrigin(0.5, 0).setTint(c));
    if (line[0].shade) label(SLOT_W / 2 + 10, 'Now, shade', 0xb8a8ff);
    else label(SLOT_W / 2, 'Now', 0xffffff);
    // name each stretch of shade once
    for (let i = 1; i < line.length; i++) {
      if (!line[i].shade || line[i - 1].shade) continue;
      let j = i;
      while (line[j + 1]?.shade) j++;
      label(((i + j + 1) * SLOT_W) / 2, 'Shade', 0xb8a8ff);
      i = j;
    }
  }

  private async slideStrip() {
    this.drawStrip();
    this.strip.x = this.stripX + 10;
    this.tweens.add({ targets: this.strip, x: this.stripX, duration: 160, ease: 'Quad.out' });
    await wait(this, 90);
  }

  // ------------------------------------------------------------------ words

  private message(s: string) {
    this.msg.g.clear().setVisible(!!s);
    this.msg.t.setVisible(!!s);
    if (!s) return;
    const W = this.scale.gameSize.width;
    const lines = wrap(s, this.ui.panelW - 18);
    const w = Math.max(...lines.map((l) => textWidth(l))) + 20;
    const x = Math.floor((W - w) / 2);
    drawWindow(this.msg.g, x, STRIP_H + 6, w, 9 + lines.length * 11);
    this.msg.t.setPosition(x + 10, STRIP_H + 12).setText(lines.join('\n'));
  }

  private read(text: string) {
    this.message(text);
    return new Promise<void>((resolve) => {
      const from = this.time.now;
      const kb = this.input.keyboard;
      const done = () => {
        timer.remove();
        this.input.off('pointerdown', skip);
        kb?.off('keydown', skip);
        this.message('');
        resolve();
      };
      const skip = () => this.time.now - from > 250 && done();
      const timer = this.time.delayedCall(readMs(text, true), done);
      this.input.on('pointerdown', skip);
      kb?.on('keydown', skip);
    });
  }

  /** What something does, small print, and in red why it can't be done now. */
  private info(text: string, facts = '', why = '') {
    const { help } = this;
    const w = this.ui.panelW;
    const parts = ([[help.t, text], [help.f, facts], [help.w, why]] as const).map(([t, s]) => ({ t: t.setVisible(!!s), lines: s ? wrap(s, w - 18) : [] })).filter((p) => p.lines.length);
    help.g.clear().setVisible(parts.length > 0);
    if (!parts.length) return;
    const x = this.ui.panelX;
    const top = STRIP_H + 6;
    drawWindow(help.g, x, top, w, 13 + parts.reduce((n, p) => n + p.lines.length, 0) * 11);
    let y = top + 7;
    for (const p of parts) {
      p.t.setPosition(x + 9, y).setText(p.lines.join('\n'));
      y += p.lines.length * 11;
    }
  }

  // ------------------------------------------------------------------ the fight

  private async run() {
    await wait(this, 300);
    this.message(this.b.boss ? `${this.b.foes[0].name} stands in the way.` : this.d.edge ? 'You catch them unawares!' : `${this.b.foes[0].name.replace(/ [A-D]$/, '')}${this.b.foes.length > 1 ? ' and company' : ''}!`);
    await wait(this, 900);
    this.message('');
    const kept = autoKept(this.b);
    if (kept) this.setAuto(kept);
    await this.fightOn();
  }

  private async fightOn() {
    while (!this.b.over) {
      if (this.redraw()) return;
      const u = current(this.b);
      const mine = u.side === 'hero' && canAct(u);
      const a = mine ? await this.choose(u) : undefined;
      if (mine && a!.kind !== 'wait') this.last[u.idx] = a!;
      if (mine) this.lastFoe = foeOf(a!) ?? this.lastFoe;
      const evs = act(this.b, a);
      await this.play(evs);
      this.sync();
    }
    await this.end();
  }

  private point(u: Unit | null) {
    this.tweens.killTweensOf(this.arrow);
    this.arrow.setVisible(!!u);
    for (const v of this.views.hero) v.spr.x = v.x;
    this.panel(u?.idx);
    if (!u) return;
    const v = this.views.hero[u.idx];
    v.spr.x = v.x - 10;
    this.arrow.setPosition(v.x - 10, v.y - v.spr.height * v.scale + 2);
    this.tweens.add({ targets: this.arrow, y: '-=3', yoyo: true, repeat: -1, duration: 260 });
  }

  update(_: number, dt: number) {
    if (this.d.pay) tick(dt);
  }

  private async choose(u: Unit): Promise<Action> {
    this.point(u);
    this.drawStrip();
    this.choosing = true;
    // drawn again in the middle of a turn: this one has had its line
    const tip = this.d.pay && !this.mode && !this.again ? lesson(this.d.state, this.b, u, this.taught) : undefined;
    this.again = false;
    if (tip) {
      this.taught++;
      await this.ui.say(tip);
    }
    const a = await this.pick(u);
    this.choosing = false;
    this.show(this.mode ? ['stop'] : []);
    this.info('');
    this.point(null);
    return a;
  }

  private setAuto(kind: AutoKind) {
    this.mode = { kind, from: standing(this.b) };
    keepAuto(kind);
  }

  private async pick(u: Unit): Promise<Action> {
    const m = this.mode;
    if (m && m.kind !== 'repeat' && autoShouldStop(this.b, m.from)) {
      this.mode = null;
      keepAuto(false);
      this.show([]);
      sfx('bump');
      this.message('Auto stopped: danger!');
      await wait(this, 900);
      this.message('');
    } else if (m) {
      await wait(this, 120);
      // a tap during that moment turned it off
      if (this.mode === m) {
        if (m.kind === 'auto') return autoAct(this.b, u);
        if (m.kind === 'allout') return allOutAct(this.b, u);
        if (m.kind === 'repeat' && !m.done.includes(u.idx)) {
          m.done.push(u.idx);
          return repeatAct(this.b, u, this.last[u.idx]);
        }
        // everyone has had their go again
        this.mode = null;
      }
    }
    const items = bagNow(this.b);
    const why = COMMANDS.map((c) => commandBlock(this.b, u, c));
    const key = (e: KeyboardEvent) => {
      const b = this.buttons.find((x) => x.id === turnKey(e.key) && x.c.visible);
      if (b && !e.repeat) this.ui.tapAt(b.r.x + 2, b.r.y + 2);
    };
    let at = 0;
    for (;;) {
      this.show(['auto', 'allout', ...(this.last[u.idx] ? ['repeat'] : []), ...(duetsNow(this.b, u).length ? ['duet'] : [])]);
      const preview = (i: number) => {
        this.info('', '', why[i]);
        this.drawStrip(i === 3 ? { kind: 'defend' } : i === 4 && !why[4] ? { kind: 'wait' } : undefined);
      };
      this.input.keyboard?.on('keydown', key);
      const r = await this.ui.choose(COMMANDS.map((c, i) => ({ label: c[0].toUpperCase() + c.slice(1), disabled: !!why[i] })), {
        x: this.ui.panelX, y: this.panelY, w: 82, maxRows: 6, row: CMD_ROW, start: at, onMove: preview,
        outside: (x, y) => ({ auto: -2, allout: -3, repeat: -4, duet: -5 } as Record<string, number>)[this.hit(x, y) ?? ''],
      });
      this.input.keyboard?.off('keydown', key);
      this.info('');
      if (r === -5) {
        this.show(['back']);
        const a = await this.pickSkill(u, duetsNow(this.b, u));
        if (a) return a;
        continue;
      }
      if (r <= -2) {
        if (r === -4) this.mode = { kind: 'repeat', done: [u.idx] };
        else this.setAuto(r === -2 ? 'auto' : 'allout');
        return r === -2 ? autoAct(this.b, u) : r === -3 ? allOutAct(this.b, u) : repeatAct(this.b, u, this.last[u.idx]);
      }
      this.show(['back']);
      if (r < 0) continue;
      at = r;
      if (r === 0) {
        const t = await this.target('foe', false, (target) => ({ kind: 'attack', target }));
        if (t !== null) return { kind: 'attack', target: t };
      } else if (r === 1) {
        const a = await this.pickSkill(u);
        if (a) return a;
      } else if (r === 2) {
        const i = await this.ui.choose(items.map((id) => ({ label: ITEMS[id].name, right: `x${this.b.inv[id]}` })), { ...this.listBox(items.length), tapSelects: true, onMove: (k) => (this.info(ITEMS[items[k]].desc), this.drawStrip(tryItem(this.b, items[k]))) });
        this.info('');
        if (i >= 0) {
          const t = await this.target('hero', ITEMS[items[i]].target === 'deadAlly', (target) => ({ kind: 'item', item: items[i], target }));
          if (t !== null) return { kind: 'item', item: items[i], target: t };
        }
      } else if (r === 3) return { kind: 'defend' };
      else if (r === 4) return { kind: 'wait' };
      else return { kind: 'run' };
    }
  }

  private listBox(n: number, title = 0) {
    const room = Math.floor((this.panelY - STRIP_H - 90) / LIST_ROW);
    const rows = Math.max(3, Math.min(9, n, room));
    return { x: this.ui.panelX, y: this.panelY - rows * LIST_ROW - 10 - title, w: Math.min(this.ui.panelW, 170), maxRows: rows, row: LIST_ROW };
  }

  private async pickSkill(u: Unit, ids = u.skills): Promise<Action | null> {
    const { b } = this;
    const sk = ids.map((id) => SKILLS[id]);
    const mate = (s: Skill) => (s.pair ? b.heroes.find((x) => x !== u && s.pair!.includes(x.id)) : undefined);
    const duet = (s: Skill) => {
      const m = mate(s);
      return m ? `\n${b.ranks[s.id] > 1 ? `When ${m.name}'s turn is one of the next two` : `When ${m.name}'s turn is next`}. It uses both turns. ${['Done already in this battle', 'Once more in this battle', 'Twice in this battle'][duetsLeft(b, s.id)]}.` : '';
    };
    const why = sk.map((s) => battleBlock(b, u, s));
    const r = await this.ui.choose(
      sk.map((s, i) => ({ label: s.name, right: b.away.includes(s.id) ? 'In a drawer' : `${mate(s) ? `${mate(s)!.name}  ` : ''}${skillCost(b, s, u)}`, disabled: !!why[i] })),
      {
        ...this.listBox(sk.length, 14), title: `MP ${u.mp}/${u.mmp}${inShade(b) ? '  half cost' : ''}`, tapSelects: true, start: Math.max(0, ids.indexOf(this.lastSkill[u.idx])),
        onMove: (k) => {
          this.info(sk[k].desc, skillFacts(sk[k]) + duet(sk[k]), why[k]);
          // the strip shows what the skill would do to it
          this.drawStrip(tryOut(b, sk[k]));
        },
      },
    );
    this.info('');
    if (r < 0) return null;
    const s = sk[r];
    this.lastSkill[u.idx] = s.id;
    const one = aimedSkill(s.id);
    const target = one ? await this.target(one.side, one.down, (t) => ({ kind: 'skill', skill: s.id, target: t })) : u.idx;
    return target === null ? null : { kind: 'skill', skill: s.id, target };
  }

  /** Point at someone: a tap on them (or a hero's row), or arrows and confirm. The strip marks their turns. */
  private target(side: Side, down: boolean, move: (target: number) => Action): Promise<number | null> {
    const units = side === 'foe' ? this.b.foes : this.b.heroes;
    const { list, start } = aims(this.b, side, down, this.lastFoe);
    // nobody to choose between
    if (list.length < 2) return Promise.resolve(list[0] ?? null);
    return new Promise((resolve) => {
      let k = start;
      const cur = this.add.image(0, 0, 'cursor').setDepth(DEPTH_UI).setFlipX(side === 'foe');
      const aim = () => {
        const t = units[list[k]];
        const v = this.views[side][t.idx];
        cur.setPosition(side === 'foe' ? v.x + v.spr.displayWidth / 2 + 5 : v.x - 26, v.y - v.spr.displayHeight / 2);
        this.message(t.name + (side === 'foe' ? WOUND_WORD[hurtLook(this.shown.foe[t.idx], t)] : ''));
        this.drawStrip(move(t.idx), [{ side, idx: t.idx }]);
      };
      aim();
      const done = (r: number | null) => {
        sfx(r === null ? 'cancel' : 'confirm');
        close();
        this.message('');
        this.drawStrip();
        resolve(r);
      };
      const close = this.ui.modal(
        {
          key: (key) => {
            if (key === 'ok') return done(list[k]);
            if (key === 'cancel') return done(null);
            k = (k + (key === 'up' || key === 'left' ? list.length - 1 : 1)) % list.length;
            sfx('cursor');
            aim();
          },
          tap: (x, y) => {
            if (this.hit(x, y) === 'back') return done(null);
            const { box } = this;
            if (y >= this.panelY) {
              const row = Math.floor((y - box.y) / box.step);
              if (side === 'hero' && x >= box.x && list.includes(row)) return done(row);
              return done(null);
            }
            let best: number | null = null;
            let bd = 1e9;
            for (const idx of list) {
              const v = this.views[side][idx];
              const dx = Math.max(0, Math.abs(x - v.x) - v.spr.displayWidth / 2);
              const dy = Math.max(0, v.y - v.spr.displayHeight - y, y - v.y);
              const d = Math.hypot(dx, dy) + Math.hypot(x - v.x, y - v.y + v.spr.displayHeight / 2) / 1000;
              if (d < bd) [bd, best] = [d, idx];
            }
            done(bd < 40 ? best : null);
          },
        },
        [cur],
      );
    });
  }

  // ------------------------------------------------------------------ showing what happened

  private centre(r: Ref) {
    const v = this.views[r.side][r.idx];
    return { x: v.x, y: v.y - (v.spr.height * v.scale * v.size) / 2 };
  }

  private pop(r: Ref, text: string, color: number, sub = '') {
    const c = this.centre(r);
    const t = outlined(this, c.x, c.y - 4, text, color, /^\d/.test(text) ? 2 : 1);
    this.tweens.add({ targets: t, y: c.y - 18, duration: 160, ease: 'Quad.out', yoyo: true, onComplete: () => this.tweens.add({ targets: t, alpha: 0, delay: 380, duration: 200, onComplete: () => t.destroy() }) });
    if (!sub) return;
    const s = outlined(this, c.x, c.y - 26, sub, sub === 'Resist' ? 0xa0a8c0 : 0xffd040, 1);
    this.tweens.add({ targets: s, y: c.y - 36, alpha: 0, delay: 350, duration: 500, onComplete: () => s.destroy() });
  }

  private async play(evs: Ev[]) {
    for (const e of evs) {
      const s = 'side' in e ? this.shown[e.side][e.idx] : null;
      const v = 'side' in e ? this.views[e.side][e.idx] : null;
      const hero = 'side' in e && e.side === 'hero';
      switch (e.t) {
        case 'act':
          await this.playAct(e);
          break;
        case 'dmg': {
          s!.hp = e.hp;
          this.pop(e, `${e.amount}`, e.crit ? 0xfff060 : 0xffffff, e.crit ? 'Critical!' : e.weak ? 'Weak!' : e.resist ? 'Resist' : '');
          this.panel();
          this.wound(e);
          if (hero) {
            v!.spr.setFrame(3);
            this.tweens.add({ targets: v!.spr, x: v!.x + 6, yoyo: true, duration: 60, repeat: 1, onComplete: () => s!.hp > 0 && v!.spr.setFrame(0) });
          } else {
            v!.spr.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(70, () => this.tint(v!));
            this.tweens.add({ targets: v!.spr, x: v!.x - 4, yoyo: true, duration: 50, repeat: 2 });
          }
          if (e.crit) this.cameras.main.shake(180, 0.012);
          await wait(this, e.crit ? 400 : 280);
          break;
        }
        case 'miss':
          this.pop(e, 'Miss', 0xb0b8d0);
          sfx('miss');
          await wait(this, 280);
          break;
        case 'heal':
          s!.hp = e.hp;
          this.pop(e, `${e.amount}`, 0x80ff9a);
          this.panel();
          this.wound(e);
          await wait(this, 260);
          break;
        case 'shield':
          s!.shield = e.shield;
          this.pop(e, e.amount > 0 ? `+${e.amount} shield` : 'Shielded', 0x90e0ff);
          this.panel();
          await wait(this, 260);
          break;
        case 'mp':
          s!.mp = e.mp;
          this.panel();
          if (e.gain) {
            this.pop(e, `${e.gain}`, 0x80c8ff);
            await wait(this, 260);
          }
          break;
        case 'ko':
          Object.assign(s!, { hp: 0, shield: 0, status: {}, charging: false, guard: false });
          sfx('ko');
          this.icons(e);
          this.foot(e);
          this.panel();
          if (hero) {
            v!.spr.setFrame(4);
            await wait(this, 300);
          } else {
            this.tweens.killTweensOf(v!.spr);
            v!.spr.setTint(0xff8040).setTintMode(Phaser.TintModes.FILL);
            burst(this, this.centre(e), 0xffd890, 16, { vy: -30, spread: v!.spr.displayWidth / 2, life: 500, tex: 'px', scale: 2 });
            await new Promise<void>((r) => this.tweens.add({ targets: v!.spr, alpha: 0, scaleY: v!.scale * 0.2, duration: 380, onComplete: () => r() }));
          }
          break;
        case 'revive':
          s!.hp = e.hp;
          v!.spr.setFrame(0);
          this.pop(e, 'Revived', 0x80ff9a);
          this.panel();
          await wait(this, 400);
          break;
        case 'status': {
          if (e.status === 'cure') for (const k of ['poison', 'sleep', 'slow'] as const) delete s!.status[k];
          else if (e.on) s!.status[e.status] = 1;
          else delete s!.status[e.status];
          this.icons(e);
          if (!e.on) break;
          this.pop(e, { bound: 'Tied', marked: 'Marked', poison: 'Poisoned', sleep: 'Asleep', slow: 'Slowed', atkUp: 'ATK up', defUp: 'Warded', cure: 'Cured' }[e.status], e.status === 'cure' ? 0x80ff9a : 0xd0a0ff);
          await wait(this, 220);
          break;
        }
        case 'push':
          this.pop(e, e.later ? 'Later' : 'Sooner', e.later ? 0xffb070 : 0x90e0ff);
          await wait(this, 160);
          break;
        case 'light':
          this.foot(e, e.lit);
          break;
        case 'charge':
          s!.charging = e.on;
          this.icons(e);
          if (e.on) sfx('buff');
          break;
        case 'dial':
          await this.slideStrip();
          break;
        case 'face':
          v!.face = e.share;
          this.tint(v!);
          await wait(this, 240);
          break;
        case 'size':
          this.stretch(v!, e.share, 260);
          await wait(this, 180);
          break;
        case 'owed':
          s!.owed = e.amount;
          this.panel();
          if (e.amount) this.pop(e, 'Later!', 0x90b8ff);
          await wait(this, 200);
          break;
        case 'doze':
          s!.asleep = e.on;
          this.icons(e);
          this.panel();
          if (!e.on) this.cameras.main.shake(260, 0.01);
          await wait(this, 240);
          break;
        case 'msg':
          await this.labelRead();
          await this.read(e.text);
          break;
        case 'escape':
          sfx('run');
          for (const h of this.views.hero) this.tweens.add({ targets: h.spr, x: h.x + 140, duration: 500 });
          await wait(this, 500);
          break;
      }
    }
    await this.labelRead();
    this.message('');
  }

  /** Keeps the name of a boss's move up for as long as it takes to read. */
  private async labelRead() {
    const left = this.labelUntil - this.time.now;
    this.labelUntil = 0;
    if (left > 0) await wait(this, left);
  }

  /** The other half of a duet: steps in a beat behind. */
  private async join(v: View, blow: boolean) {
    const g = this.add.image(v.x, v.y - 2, 'glow').setTint(0xffe090).setBlendMode(Phaser.BlendModes.ADD).setScale(1.2, 0.4).setDepth(v.y - 1);
    this.tweens.add({ targets: g, alpha: 0, duration: 420, onComplete: () => g.destroy() });
    await wait(this, 90);
    v.spr.setFrame(blow ? 1 : 2);
    this.tweens.add({ targets: v.spr, x: v.x - (blow ? 34 : 14), duration: 160 });
    await wait(this, 640);
    this.tweens.add({ targets: v.spr, x: v.x, duration: 160 });
    v.spr.setFrame(0);
  }

  private async playAct(e: Extract<Ev, { t: 'act' }>) {
    const v = this.views[e.side][e.idx];
    await this.labelRead();
    this.message(e.label);
    const from = this.time.now;
    const boss = !!e.label && e.side === 'foe' && this.b.boss;
    if (boss) this.labelUntil = from + LABEL_MS;
    const blow = ['attack', 'slash', 'bite', 'steal', 'poison'].includes(e.fx);
    if (e.with) void this.join(this.views[e.with.side][e.with.idx], blow);
    if (e.fx === 'defend') {
      this.shown[e.side][e.idx].guard = true;
      this.icons(e);
      sfx('buff');
      await wait(this, 300);
      return this.message('');
    }
    if (e.side === 'hero') {
      v.spr.setFrame(blow ? 1 : 2);
      await new Promise<void>((r) => this.tweens.add({ targets: v.spr, x: v.x - (blow ? 26 : 14), duration: 130, onComplete: () => r() }));
      if (!blow) {
        const g = this.add.image(v.spr.x, v.y - 24, 'glow').setTint(fxColor(e.fx)).setBlendMode(Phaser.BlendModes.ADD).setScale(0.2).setDepth(900);
        await new Promise<void>((r) => this.tweens.add({ targets: g, scale: 1.3, alpha: 0, duration: 280, onComplete: () => (g.destroy(), r()) }));
      }
    } else {
      for (let k = 0; k < 2; k++) {
        v.spr.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        await wait(this, 60);
        this.tint(v);
        await wait(this, 60);
      }
      if (blow) this.tweens.add({ targets: v.spr, x: v.x + 18, yoyo: true, duration: 110 });
    }
    await playFx(this, e.fx, e.targets.map((t) => this.centre(t)), e.side === 'hero');
    if (e.side === 'hero') {
      this.tweens.add({ targets: v.spr, x: v.x, duration: 130 });
      v.spr.setFrame(0);
    } else if (e.label && !boss) await wait(this, Math.max(0, 800 - (this.time.now - from)));
  }

  private async end() {
    this.show([]);
    this.point(null);
    const r = this.b.over!;
    finish(this.b, this.d.state);
    if (r === 'win') {
      playMusic('victory');
      this.views.hero.forEach((v, i) => {
        if (this.b.heroes[i].hp <= 0) return;
        v.spr.setFrame(2);
        this.tweens.add({ targets: v.spr, y: v.y - 6, yoyo: true, repeat: 3, duration: 180 });
      });
      const r = this.d.pay?.(this.b);
      if (!r) await this.ui.say('Victory!');
      else {
        if (goodNews(r)) sfx('levelup');
        await showResults(this.ui, r, (id) => person(this, id));
      }
    } else if (r === 'lose') {
      playMusic('gameover');
      await wait(this, 500);
      await this.ui.say('The party has fallen...');
    }
    this.cameras.main.fadeOut(250, 0, 0, 0);
    await wait(this, 270);
    this.scene.stop();
    this.d.onDone(r, this.b);
  }
}
