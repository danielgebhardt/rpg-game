/**
 * Battles of The Long Noon. The strip along the top is the Dial: the turns to come, foes' and heroes' together,
 * sunny or shady. Rules live in ../rules/battle.ts; this scene asks for each hero's move and shows the events.
 */
import Phaser from 'phaser';
import { FONT, textWidth } from '../../engine/textures';
import { currentMusic, playMusic, sfx } from '../../game/audio';
import { readMs } from '../../game/readtime';
import { COLORS, DEPTH_UI, UI, drawWindow, wrap } from '../../ui/ui';
import { ITEMS } from '../data/items';
import { SKILLS, skillFacts, type Skill, type StatusId } from '../data/skills';
import { act, canAct, canRun, canUse, canWait, current, finish, forecast, inShade, planFor, pushBy, skillCost, startBattle, type Action, type Battle, type Ev, type Plan, type Ref, type Side, type Unit } from '../rules/battle';
import { allOutAct, autoAct, repeatAct } from '../rules/auto';
import type { NoonState } from '../rules/state';
import { backdrop, type Backdrop } from './desert';
import { burst, fxColor, playFx, wait } from './fx';

const CMD_ROW = 19;
const LIST_ROW = 18;
const SLOT_W = 25;
const SLOT_H = 30;
const STRIP_H = 47;
const MARK = 0x101020;

export interface DialData {
  state: NoonState;
  troop: string;
  music?: string;
  /** the party came up on them unseen */
  edge?: boolean;
  bg?: Backdrop;
  /** hands out what winning pays, and says so in lines (test battles pay nothing) */
  pay?: (b: Battle) => { xp: number; gold: number; lines: string[] };
  onDone: (r: 'win' | 'lose' | 'escape', b: Battle) => void;
}
interface View { spr: Phaser.GameObjects.Image; foot: Phaser.GameObjects.Image; x: number; y: number; scale: number; icons: Phaser.GameObjects.Image[] }
interface Shown { hp: number; mp: number; shield: number; status: Partial<Record<StatusId, unknown>>; charging: boolean; guard: boolean }
type Mode = null | { kind: 'auto' | 'allout' } | { kind: 'repeat'; done: number[] };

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
  private box = { x: 0, y: 0, w: 0, h: 0, step: 24 };
  private panelY = 0;
  private foeList!: Phaser.GameObjects.BitmapText;
  private msg!: { g: Phaser.GameObjects.Graphics; t: Phaser.GameObjects.BitmapText };
  private help!: { g: Phaser.GameObjects.Graphics; t: Phaser.GameObjects.BitmapText; f: Phaser.GameObjects.BitmapText };
  private buttons: { id: string; c: Phaser.GameObjects.Container; r: { x: number; y: number; w: number; h: number } }[] = [];
  private arrow!: Phaser.GameObjects.Image;
  private mode: Mode = null;
  private last: Record<number, Action> = {};
  private lastSkill: Record<number, string> = {};

  constructor() {
    super('dial');
  }

  create(d: DialData) {
    // Phaser reuses this object for every battle: start every field afresh
    this.d = d;
    this.mode = null;
    this.last = {};
    this.lastSkill = {};
    this.rows = [];
    this.buttons = [];
    this.ui = new UI(this);
    this.b = startBattle(d.state, d.troop, Math.random, d.edge);
    const before = currentMusic();
    this.events.once('shutdown', () => playMusic(before));
    playMusic(d.music ?? (this.b.boss ? 'noonBoss' : 'noonBattle'));
    const W = this.scale.gameSize.width;
    const H = this.scale.gameSize.height;
    const panelH = 6 * CMD_ROW + 10;
    this.panelY = H - panelH - 4;
    backdrop(this, d.bg ?? 'desert', W, this.panelY);
    this.place(W);
    this.buildPanel(panelH);
    this.buildStrip(W);
    this.sync();
    this.arrow = this.add.image(0, 0, 'cursorDown').setDepth(DEPTH_UI - 5).setVisible(false);
    (window as unknown as { __rpg: Record<string, unknown> }).__rpg.battle = this;
    this.cameras.main.fadeIn(250, 0, 0, 0);
    void this.run();
  }

  // ------------------------------------------------------------------ the field

  private place(W: number) {
    const top = STRIP_H + 40;
    const field = this.panelY - top;
    const scale = this.panelY > 300 ? 2.5 : 2;
    const step = Math.min(56, (field - 40) / 4);
    const add = (key: string, x: number, y: number, sc: number, frame?: number): View => {
      const foot = this.add.image(Math.round(x), Math.round(y) - 1, 'glow').setDepth(y - 1).setAlpha(0).setScale(0.9, 0.22);
      this.add.image(Math.round(x), Math.round(y) - 1, 'shadow').setScale(sc).setAlpha(0.3).setDepth(y - 1);
      const spr = this.add.sprite(Math.round(x), Math.round(y), key, frame).setOrigin(0.5, 1).setScale(sc).setDepth(y);
      return { spr, foot, x: spr.x, y: spr.y, scale: sc, icons: [] };
    };
    const heroes = this.b.heroes.map((h, i) => add(`bt_${h.id}`, W * 0.8 + (i % 2) * 14 - 7, top + 48 + step * (i + 0.55), scale, h.hp > 0 ? 0 : 4));
    const n = this.b.foes.length;
    const foes = this.b.foes.map((f, i) => {
      const w = this.textures.get(`foe_${f.id}`).getSourceImage().width;
      const sc = f.foe!.boss ? Math.max(1, Math.floor(((W * 0.62) / w) * 2) / 2) : Math.min(1.5, (W * 0.36) / w);
      const x = n === 1 ? W * 0.33 : W * (i % 2 ? 0.42 : 0.22);
      const y = n === 1 ? top + field * 0.78 : top + field * (0.45 + (0.48 * i) / Math.max(1, n - 1));
      const v = add(`foe_${f.id}`, x, y, sc);
      this.tweens.add({ targets: v.spr, scaleY: sc * 1.03, yoyo: true, repeat: -1, duration: 700 + i * 90, ease: 'Sine.inOut' });
      return v;
    });
    this.views = { hero: heroes, foe: foes };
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
      const y = this.box.y + i * step + 4;
      return { name: text(sx + 8, y, u.name), hp: text(sx + sw - 30, y, '').setOrigin(1, 0), mp: text(sx + sw - 8, y, '').setOrigin(1, 0).setTint(COLORS.mp), y };
    });
    this.foeList = text(x + 7, this.panelY + 7, '').setMaxWidth(70);
    const hidden = <T extends Phaser.GameObjects.Graphics | Phaser.GameObjects.BitmapText>(o: T, depth = DEPTH_UI - 7) => o.setDepth(depth).setVisible(false) as T;
    this.msg = { g: hidden(this.add.graphics(), DEPTH_UI - 8), t: hidden(this.add.bitmapText(0, 0, FONT, '')) };
    this.help = { g: hidden(this.add.graphics(), DEPTH_UI - 8), t: hidden(this.add.bitmapText(0, 0, FONT, '')), f: hidden(this.add.bitmapText(0, 0, FONT, '')) };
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
    button('auto', 'Auto');
    button('allout', 'All out');
    button('repeat', 'Repeat');
    button('stop', 'Tap to stop', x);
    button('back', '< Back', x + w - textWidth('< Back') - 14);
    const stop = () => {
      if (!this.mode) return;
      this.mode = null;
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
    const of = (u: Unit): Shown => ({ hp: u.hp, mp: u.mp, shield: u.shield, status: { ...u.status }, charging: !!u.charging, guard: u.guard });
    this.shown = { hero: this.b.heroes.map(of), foe: this.b.foes.map(of) };
    for (const u of [...this.b.heroes, ...this.b.foes]) {
      this.foot(u, u.hp > 0 ? u.lit : undefined);
      this.icons(u);
    }
    this.panel();
  }

  private panel(hi = -1) {
    this.b.heroes.forEach((u, i) => {
      const s = this.shown.hero[i];
      const r = this.rows[i];
      const low = s.hp > 0 && s.hp <= u.mhp / 4;
      r.name.setTint(s.hp <= 0 ? COLORS.low : i === hi ? COLORS.gold : COLORS.text);
      r.hp.setText(`${s.hp + s.shield}/${u.mhp}`).setTint(s.hp <= 0 ? COLORS.low : s.shield ? 0x90e0ff : low ? 0xffd060 : COLORS.text);
      r.mp.setText(`${s.mp}`);
    });
    this.foeList.setText(this.b.foes.filter((_, i) => this.shown.foe[i].hp > 0).map((f) => f.name).join('\n'));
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
    if (s.hp <= 0) return;
    const keys = [...(s.charging ? ['charge'] : []), ...(s.guard ? ['shell'] : []), ...(['poison', 'sleep', 'slow', 'atkUp', 'defUp'] as const).filter((k) => s.status[k])];
    const foe = r.side === 'foe';
    keys.forEach((k, j) => {
      const x = foe ? v.x + (j - (keys.length - 1) / 2) * 16 : v.x - 28;
      const y = foe ? Math.max(STRIP_H + 14, v.y - v.spr.height * v.scale - 10) : v.y - 34 + j * 14;
      const ic = this.add.image(Math.round(x), Math.round(y), `st_${k}`).setScale(foe ? 2 : 1.5).setDepth(960);
      if (k === 'charge') this.tweens.add({ targets: ic, scale: 2.7, yoyo: true, repeat: -1, duration: 260 });
      v.icons.push(ic);
      if (!foe) v.icons.push(this.add.image(this.box.x + 8 + j * 10, this.rows[r.idx].y + 9, `st_${k}`).setOrigin(0, 0).setDepth(DEPTH_UI - 9));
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

  /** The turns to come. `plan` shows them as they'd be after a move being considered; `mark` points out someone's. */
  private drawStrip(plan: Plan = {}, mark: Ref[] = []) {
    this.strip.removeAll(true);
    const line = forecast(this.b, this.slots, plan);
    const g = this.add.graphics();
    this.strip.add(g);
    line.forEach((s, i) => {
      const x = i * SLOT_W;
      g.fillStyle(s.shade ? 0x3a2870 : 0xf0c860, 1).fillRect(x + 1, 0, SLOT_W - 2, SLOT_H);
      g.fillStyle(s.shade ? 0x5a48a0 : 0xffe8a8, 1).fillRect(x + 2, 1, SLOT_W - 4, SLOT_H - 2);
      // foes stand on red, so the two sides read at a glance
      g.fillStyle(s.side === 'foe' ? 0xc83c3c : 0x3c6cd0, 1).fillRect(x + 2, SLOT_H - 3, SLOT_W - 4, 2);
      const mid = Math.round(x + SLOT_W / 2);
      if (s.side === 'hero') this.strip.add(this.add.sprite(mid, SLOT_H - 4, `ch_${this.b.heroes[s.idx].id}`, 0).setOrigin(0.5, 1));
      else {
        const f = this.b.foes[s.idx];
        const im = this.add.image(mid, SLOT_H / 2 - 1, `foe_${f.id}`);
        im.setScale(Math.min(21 / im.width, 23 / im.height));
        this.strip.add(im);
        if (/ [A-D]$/.test(f.name)) this.strip.add(this.add.bitmapText(x + 16, 2, FONT, f.name.slice(-1)));
      }
      if (i === 0 || mark.some((m) => m.side === s.side && m.idx === s.idx)) {
        g.lineStyle(1, i === 0 ? 0xffffff : 0xff5050, 1).strokeRect(x + 0.5, -0.5, SLOT_W - 1, SLOT_H + 1);
      }
    });
    const label = (x: number, s: string, c: number) => this.strip.add(this.add.bitmapText(Math.round(x), SLOT_H + 4, FONT, s).setOrigin(0.5, 0).setTint(c));
    label(SLOT_W / 2, 'Now', 0xffffff);
    // name each stretch of shade once
    for (let i = 1; i < line.length; i++) {
      if (!line[i].shade || (i > 1 && line[i - 1].shade)) continue;
      let j = i;
      while (line[j + 1]?.shade) j++;
      if (j > i || i > 1) label(((i + j + 1) * SLOT_W) / 2, 'Shade', 0xb8a8ff);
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

  private info(text: string, facts = '') {
    for (const o of [this.help.g, this.help.t, this.help.f]) o.setVisible(!!text);
    if (!text) return;
    const { panelX: x, panelW: w } = this.ui;
    const y = STRIP_H + 6;
    const a = wrap(text, w - 18);
    const f = facts ? wrap(facts, w - 18) : [];
    drawWindow(this.help.g.clear(), x, y, w, 13 + (a.length + f.length) * 11);
    this.help.t.setPosition(x + 9, y + 7).setText(a.join('\n'));
    this.help.f.setPosition(x + 9, y + 8 + a.length * 11).setText(f.join('\n')).setTint(COLORS.dim);
  }

  // ------------------------------------------------------------------ the fight

  private async run() {
    await wait(this, 300);
    this.message(this.b.boss ? `${this.b.foes[0].name} stands in the way.` : this.d.edge ? 'You catch them unawares!' : `${this.b.foes[0].name.replace(/ [A-D]$/, '')}${this.b.foes.length > 1 ? ' and company' : ''}!`);
    await wait(this, 900);
    this.message('');
    while (!this.b.over) {
      const u = current(this.b);
      const mine = u.side === 'hero' && canAct(u);
      const a = mine ? await this.choose(u) : undefined;
      if (mine && a!.kind !== 'wait') this.last[u.idx] = a!;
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

  private async choose(u: Unit): Promise<Action> {
    this.point(u);
    this.drawStrip();
    const a = await this.pick(u);
    this.show(this.mode ? ['stop'] : []);
    this.info('');
    this.point(null);
    return a;
  }

  private async pick(u: Unit): Promise<Action> {
    const m = this.mode;
    if (m) {
      await wait(this, 120);
      // a tap during that moment turned it off
      if (this.mode === m) {
        if (m.kind === 'auto') return autoAct(this.b);
        if (m.kind === 'allout') return allOutAct(this.b, u);
        if (m.kind === 'repeat' && !m.done.includes(u.idx)) {
          m.done.push(u.idx);
          return repeatAct(this.b, u, this.last[u.idx]);
        }
        // everyone has had their go again
        this.mode = null;
      }
    }
    const items = Object.keys(this.b.inv).filter((id) => this.b.inv[id] > 0);
    const can = [true, u.skills.length > 0, items.length > 0, true, canWait(this.b, u), canRun(this.b)];
    let at = 0;
    for (;;) {
      this.show(['auto', 'allout', ...(this.last[u.idx] ? ['repeat'] : [])]);
      const preview = (i: number) => this.drawStrip(i === 3 ? { time: 0.7 } : i === 4 && can[4] ? { wait: true } : {});
      const r = await this.ui.choose(['Attack', 'Skill', 'Item', 'Defend', 'Wait', 'Run'].map((label, i) => ({ label, disabled: !can[i] })), {
        x: this.ui.panelX, y: this.panelY, w: 82, maxRows: 6, row: CMD_ROW, start: at, onMove: preview,
        outside: (x, y) => ({ auto: -2, allout: -3, repeat: -4 } as Record<string, number>)[this.hit(x, y) ?? ''],
      });
      if (r <= -2) {
        this.mode = r === -4 ? { kind: 'repeat', done: [u.idx] } : { kind: r === -2 ? 'auto' : 'allout' };
        return r === -2 ? autoAct(this.b) : r === -3 ? allOutAct(this.b, u) : repeatAct(this.b, u, this.last[u.idx]);
      }
      this.show(['back']);
      if (r < 0) continue;
      at = r;
      if (r === 0) {
        const t = await this.target('foe', false);
        if (t !== null) return { kind: 'attack', target: t };
      } else if (r === 1) {
        const a = await this.pickSkill(u);
        if (a) return a;
      } else if (r === 2) {
        const i = await this.ui.choose(items.map((id) => ({ label: ITEMS[id].name, right: `x${this.b.inv[id]}` })), { ...this.listBox(items.length), tapSelects: true, onMove: (k) => this.info(ITEMS[items[k]].desc) });
        this.info('');
        if (i >= 0) {
          const t = await this.target('hero', ITEMS[items[i]].target === 'deadAlly', { time: 0.8 });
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

  private async pickSkill(u: Unit): Promise<Action | null> {
    const sk = u.skills.map((id) => SKILLS[id]);
    const r = await this.ui.choose(
      sk.map((s) => ({ label: s.name, right: `${skillCost(this.b, s, u)}`, disabled: !canUse(this.b, u, s) })),
      {
        ...this.listBox(sk.length, 14), title: `MP ${u.mp}/${u.mmp}${inShade(this.b) ? '  half cost' : ''}`, tapSelects: true, start: Math.max(0, u.skills.indexOf(this.lastSkill[u.idx])),
        onMove: (k) => {
          this.info(sk[k].desc, skillFacts(sk[k]));
          // the strip shows what the skill would do to it
          this.drawStrip(planFor(this.b, u, sk[k]));
        },
      },
    );
    this.info('');
    if (r < 0) return null;
    const s = sk[r];
    this.lastSkill[u.idx] = s.id;
    const go = (target: number): Action => ({ kind: 'skill', skill: s.id, target });
    if (s.target === 'enemy') {
      const t = await this.target('foe', false, { time: s.time, shade: s.shade }, s);
      return t === null ? null : go(t);
    }
    if (s.target === 'ally' || s.target === 'deadAlly') {
      const t = await this.target('hero', s.target === 'deadAlly', { time: s.time, shade: s.shade }, s);
      return t === null ? null : go(t);
    }
    return go(u.idx);
  }

  /** Point at someone: a tap on them (or a hero's row), or arrows and confirm. The strip marks their turns. */
  private target(side: Side, down: boolean, plan: Plan = {}, sk?: Skill): Promise<number | null> {
    const units = side === 'foe' ? this.b.foes : this.b.heroes;
    const me = current(this.b);
    const list = units.filter((x) => x.hp > 0 !== down).map((x) => x.idx);
    if (!list.length) return Promise.resolve(null);
    return new Promise((resolve) => {
      let k = 0;
      const cur = this.add.image(0, 0, 'cursor').setDepth(DEPTH_UI).setFlipX(side === 'foe');
      const aim = () => {
        const t = units[list[k]];
        const v = this.views[side][t.idx];
        cur.setPosition(side === 'foe' ? v.x + v.spr.displayWidth / 2 + 5 : v.x - 26, v.y - v.spr.displayHeight / 2);
        this.message(t.name);
        const push = sk?.push && t !== me ? { who: [{ side, idx: t.idx }], by: pushBy(me, t, sk.push) } : undefined;
        this.drawStrip({ ...plan, push }, [{ side, idx: t.idx }]);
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
    return { x: v.x, y: v.y - (v.spr.height * v.scale) / 2 };
  }

  private pop(r: Ref, text: string, color: number, sub = '') {
    const c = this.centre(r);
    const t = this.add.bitmapText(c.x, c.y - 4, FONT, text).setOrigin(0.5, 1).setTint(color).setDepth(950).setScale(/^\d/.test(text) ? 2 : 1);
    this.tweens.add({ targets: t, y: c.y - 18, duration: 160, ease: 'Quad.out', yoyo: true, onComplete: () => this.tweens.add({ targets: t, alpha: 0, delay: 380, duration: 200, onComplete: () => t.destroy() }) });
    if (!sub) return;
    const s = this.add.bitmapText(c.x, c.y - 26, FONT, sub).setOrigin(0.5, 1).setTint(sub === 'Resist' ? 0xa0a8c0 : 0xffd040).setDepth(950);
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
          if (hero) {
            v!.spr.setFrame(3);
            this.tweens.add({ targets: v!.spr, x: v!.x + 6, yoyo: true, duration: 60, repeat: 1, onComplete: () => s!.hp > 0 && v!.spr.setFrame(0) });
          } else {
            v!.spr.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(70, () => v!.spr.clearTint());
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
          this.pop(e, { poison: 'Poisoned', sleep: 'Asleep', slow: 'Slowed', atkUp: 'ATK up', defUp: 'Warded', cure: 'Cured' }[e.status], e.status === 'cure' ? 0x80ff9a : 0xd0a0ff);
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
        case 'msg':
          await this.read(e.text);
          break;
        case 'escape':
          sfx('run');
          for (const h of this.views.hero) this.tweens.add({ targets: h.spr, x: h.x + 140, duration: 500 });
          await wait(this, 500);
          break;
      }
    }
    this.message('');
  }

  private async playAct(e: Extract<Ev, { t: 'act' }>) {
    const v = this.views[e.side][e.idx];
    if (e.label) this.message(e.label);
    const from = this.time.now;
    const blow = ['attack', 'slash', 'bite', 'poison'].includes(e.fx);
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
        v.spr.clearTint();
        await wait(this, 60);
      }
      if (blow) this.tweens.add({ targets: v.spr, x: v.x + 18, yoyo: true, duration: 110 });
    }
    await playFx(this, e.fx, e.targets.map((t) => this.centre(t)), e.side === 'hero');
    if (e.side === 'hero') {
      this.tweens.add({ targets: v.spr, x: v.x, duration: 130 });
      v.spr.setFrame(0);
    } else if (e.label) await wait(this, Math.max(0, 800 - (this.time.now - from)));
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
      await this.ui.say(r ? `Victory! ${r.xp} XP and ${r.gold} gold.` : `Victory, in ${this.b.turn} turns!`);
      for (const l of r?.lines ?? []) {
        sfx('levelup');
        await this.ui.say(l);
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
