/**
 * Side-view turn-based battles: monsters on the left, the party on the right, commands at the
 * bottom. Rules live in ../battle.ts; this scene picks actions and animates the events.
 */
import Phaser from 'phaser';
import { ITEMS } from '../../data/items';
import { ELEMENT_TINT, shiftTint, SKILLS, type Element, type Fx } from '../../data/skills';
import { MAPS, type MapDef } from '../../data/maps';
import { skillFacts } from '../../data/skillinfo';
import { sawIcons } from '../../data/help';
import { addTexture, textWidth, FONT } from '../../engine/textures';
import { foeArt } from '../../art/monsters';
import { COLORS, DEPTH_UI, UI, drawWindow, wrap } from '../../ui/ui';
import { currentMusic, playMusic, sfx } from '../audio';
import { rewards, skillBlock, wounds, WOUND_TINT, WOUND_WORD, runRound, skillCost, startBattle, syncHeroes, takeStolen, tidePhase, type Action, type Battle, type Ev, type Memory, type Status, type TidePhase, type Unit } from '../battle';
import { autoOrders, autoShouldStop, battleBag, commandWhy, foesUp, friendsFor, repeatOrders, Round, standing, type AutoMode, type Orders, type Standing } from '../orders';
import { backdropFor, type Backdrop } from '../battleground';
import { battleSong } from '../battlesong';
import { mechBrace } from '../bossmech';
import { LABEL_MS, readMs } from '../readtime';
import { ROUND_KEYS, roundKey, showKeys } from '../keys';
import { heroArts, skillFor } from '../../data/bonds';
import { autoKept, game, keepAuto, tick } from '../session';
import { addItem, hasFlag, heroSkills, setFlag } from '../state';
import { anyLevel, winResults } from '../results';
import { fill as barFill, hpColor } from '../../ui/hudlayout';
import { outlined } from '../../ui/outlined';
import { showResults } from '../../ui/results';

/** Row heights of the battle menus, taller than elsewhere so a thumb on a phone hits the right one. */
const CMD_ROW = 20;
const LIST_ROW = 18;

type Bg = MapDef['battleBg'];

interface BattleData {
  troop: string;
  bg: Bg;
  music?: string;
  /** where the Dawn Tide starts (story battles can open leaning one way) */
  tide?: number;
  onDone: (r: 'win' | 'lose' | 'escape') => void;
  onError?: (e: unknown) => void;
  /** the win has been paid out, and can be saved: the card comes after */
  won?: () => void;
  /** a story fight meant to be lost: no game-over music, everyone gets back up */
  loseOk?: boolean;
  /** a story fight with no way out */
  noRun?: boolean;
  ends?: Battle['ends'];
  /** a random fight on this map: it opens on the Tide the last one here ended on */
  roam?: string;
  /** a boss met again after the end, this much stronger, and the map it was fought on */
  memory?: Memory;
  at?: string;
  /** the last battle: towns that light their lamps for the party */
  lights?: string[];
  /** the story goes straight on after a win: no fanfare, no XP or gold */
  onward?: boolean;
  /** the fight so far, when the screen changed shape and all of it is drawn again */
  carry?: Carry;
}

/** What a redrawn battle can't read from the battle itself. */
interface Carry {
  b: Battle;
  /** the orders given so far, if they were being given */
  round?: Round;
  auto: false | AutoMode;
  autoFrom: Standing;
  lastFoe: number;
  lastActs: Orders | null;
  lastSkill: Record<string, string>;
  prevMusic: string | null;
  townLights: number;
  looks: { tint?: number; learned?: Element }[];
}

interface View {
  spr: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;
  homeX: number;
  homeY: number;
  scale: number;
  icons: Phaser.GameObjects.Image[];
  /** rounds left, beside a doom icon */
  counts: Phaser.GameObjects.BitmapText[];
  /** the colour a foe has changed to */
  look?: number;
  /** the element a foe has learned to resist, and the light round it that shows which */
  learned?: Element;
  aura?: Phaser.GameObjects.Image;
  /** how hurt it looks (`wounds`), and its breathing */
  wounds?: 0 | 1 | 2;
  bob?: Phaser.Tweens.Tween;
}

/** room each status icon takes on the field (9 px, drawn twice the size, outlines overlapping) */
const ICON_STEP = 16;


export class BattleScene extends Phaser.Scene {
  private ui!: UI;
  private b!: Battle;
  /** HP, MP and statuses as the player has seen them so far: a round is resolved up front, then played back event by event */
  private shown: Record<Unit['side'], { hp: number; mp: number; status: Status }[]> = { hero: [], enemy: [] };
  private data0!: BattleData;
  private heroViews: View[] = [];
  private enemyViews: View[] = [];
  /** the party window, and the height of one hero's row in it (tap a row to target that hero) */
  private statusBox = { x: 0, y: 0, w: 0, h: 0, step: 13 };
  private statusRows: { name: Phaser.GameObjects.BitmapText; hp: Phaser.GameObjects.BitmapText; mp: Phaser.GameObjects.BitmapText }[] = [];
  private statusG!: Phaser.GameObjects.Graphics;
  private msgG!: Phaser.GameObjects.Graphics;
  private msgT!: Phaser.GameObjects.BitmapText;
  /** the help window above the field while a skill or item list is open */
  private infoG!: Phaser.GameObjects.Graphics;
  private infoT!: Phaser.GameObjects.BitmapText;
  private infoF!: Phaser.GameObjects.BitmapText;
  /** the skill each hero last picked, so the list opens on it */
  private lastSkill: Record<string, string> = {};
  /** heroes a boss has swallowed, as the player has seen it so far */
  private gone: boolean[] = [];
  /** the screen this was laid out for */
  private drawn = { w: 0, h: 0 };
  private fieldH = 300;
  private panelY = 0;
  private prevMusic: string | null = null;
  private activeHero = -1;
  /** towns whose lamps burn along the horizon so far (the last battle) */
  private townLights = 0;
  /** Auto battle until a tap stops it: 'attack' = plain attacks, 'allout' = the most damage, whatever the MP */
  private auto: false | AutoMode = false;
  /** how the party stood when Auto began: it stops by itself when things go wrong */
  private autoFrom: Standing = { fallen: 0, low: 0 };
  /** the foe last aimed at: the next aim starts there */
  private lastFoe = -1;
  /** a boss's move name stays up until this time */
  private labelUntil = 0;
  /** last round's actions, for Repeat */
  private lastActs: Orders | null = null;
  private round!: Round;
  /** the player is giving orders: nothing on the field is moving */
  private choosing = false;
  private autoBtn!: Phaser.GameObjects.Container;
  private autoLabel!: Phaser.GameObjects.BitmapText;
  private autoName = 'Auto';
  private autoRect = { x: 0, y: 0, w: 0, h: 0 };
  private allOutBtn!: Phaser.GameObjects.Container;
  private allOutRect = { x: 0, y: 0, w: 0, h: 0 };
  private repeatBtn!: Phaser.GameObjects.Container;
  private repeatRect = { x: 0, y: 0, w: 0, h: 0 };
  private heroCursor!: Phaser.GameObjects.Image;
  private backBtn!: Phaser.GameObjects.Container;
  private backRect = { x: 0, y: 0, w: 0, h: 0 };
  private tideMarker!: Phaser.GameObjects.Image;
  private tideBar = { x: 0, w: 0 };
  private tideLabel!: Phaser.GameObjects.BitmapText;
  private tideTint!: Phaser.GameObjects.Rectangle;
  private tidePhaseNow: TidePhase = 'twilight';

  constructor() {
    super('battle');
  }

  private wait(ms: number) {
    return new Promise<void>((r) => this.time.delayedCall(ms, r));
  }

  /** Leaves a message up long enough to read. A tap or key moves on, once it has been up for a moment. */
  private waitRead(text: string, long = false) {
    return new Promise<void>((resolve) => {
      const kb = this.input.keyboard;
      const from = this.time.now;
      const done = () => {
        timer.remove();
        this.input.off('pointerdown', skip);
        kb?.off('keydown', skip);
        resolve();
      };
      const skip = () => {
        if (this.time.now - from > 250) done();
      };
      const timer = this.time.delayedCall(readMs(text, long), done);
      this.input.on('pointerdown', skip);
      kb?.on('keydown', skip);
    });
  }

  /** Keeps the name of a boss's move up for a moment, however quick the move was. */
  private async labelRead() {
    const left = this.labelUntil - this.time.now;
    this.labelUntil = 0;
    if (left > 0) await this.wait(left);
  }

  create(data: BattleData) {
    const carry = data.carry;
    this.auto = false;
    this.choosing = false;
    this.lastFoe = carry?.lastFoe ?? -1;
    this.lastActs = carry?.lastActs ?? null;
    this.lastSkill = carry?.lastSkill ?? {};
    this.labelUntil = 0;
    // the HP/MP shown during playback belong to one battle; empty means "show the battle's own values"
    this.shown = { hero: [], enemy: [] };
    // Phaser reuses this scene object for every battle, so per-battle fields start fresh here
    // (a leftover status row from the last battle points at a destroyed text and breaks the turn).
    this.heroViews = [];
    this.enemyViews = [];
    this.statusRows = [];
    this.gone = [];
    this.activeHero = -1;
    this.data0 = data;
    this.ui = new UI(this);
    this.ui.redraws = () => this.choosing;
    // on a computer's screen there is room for a wider row of windows
    this.ui.maxPanel = this.scale.gameSize.width >= 480 ? 460 : 320;
    this.cameras.main.setRoundPixels(true);
    this.b = carry?.b ?? startBattle(game(), data.troop, Math.random, { tide: data.tide, lights: data.lights, noRun: data.noRun, roam: data.roam, memory: data.memory, ends: data.ends });
    this.townLights = 0;
    this.prevMusic = carry ? carry.prevMusic : currentMusic();
    if (!carry) playMusic(battleSong(data.troop, this.b.boss, data.music));
    const W = this.scale.gameSize.width;
    const H = this.scale.gameSize.height;
    this.drawn = { w: W, h: H };
    const panelH = Math.max(5 * CMD_ROW + 10, this.b.heroes.length * 20 + 14);
    this.panelY = H - panelH - 4;
    this.fieldH = this.panelY - 4;
    this.drawBackdrop(backdropFor(data.bg, MAPS[data.at ?? game().map]), W, this.fieldH, H);
    this.placeEnemies(W);
    this.placeHeroes(W);
    this.buildPanel(W, panelH);
    this.buildTide(W);
    this.heroCursor = this.add.image(0, 0, 'cursorDown').setDepth(DEPTH_UI - 5).setVisible(false);
    (window as unknown as { __rpg: Record<string, unknown> }).__rpg.battle = this;
    const shape = () => this.choosing && this.redraw();
    this.scale.on('resize', shape);
    this.events.once('shutdown', () => this.scale.off('resize', shape));
    if (carry) this.pickUp(carry);
    else this.cameras.main.fadeIn(250, 0, 0, 0);
    (carry ? this.fightOn(carry.round) : this.run()).catch((e) => (data.onError ? data.onError(e) : console.error(e)));
  }

  /** Another screen shape: the whole scene is laid out again, with the fight as it stands. Only while orders are given; a change during a round waits for its end. */
  private redraw() {
    const W = this.scale.gameSize.width;
    const H = this.scale.gameSize.height;
    if (W === this.drawn.w && H === this.drawn.h) return false;
    // orders go along only while they are being given: those of a round already played are done with
    const round = this.choosing ? this.round : undefined;
    this.choosing = false;
    const carry: Carry = {
      b: this.b,
      round,
      auto: this.auto,
      autoFrom: this.autoFrom,
      lastFoe: this.lastFoe,
      lastActs: this.lastActs,
      lastSkill: this.lastSkill,
      prevMusic: this.prevMusic,
      townLights: this.townLights,
      looks: this.enemyViews.map((v) => ({ tint: v.look, learned: v.learned })),
    };
    this.scene.restart({ ...this.data0, carry });
    return true;
  }

  /** Puts back what the fight has done to the field so far. */
  private pickUp(c: Carry) {
    this.b.enemies.forEach((e, i) => {
      const v = this.enemyViews[i];
      const { tint, learned } = c.looks[i];
      v.look = tint;
      if (tint !== undefined) v.spr.setTexture(this.lookKey(e, tint));
      v.spr.setVisible(e.hp > 0);
      if (e.hp <= 0) return;
      this.woundLook(i);
      if (learned) this.learn(i, learned, true);
    });
    this.b.heroes.forEach((u, i) => {
      this.gone[i] = !!u.inside;
      if (u.inside) this.heroViews[i].spr.setAlpha(0);
    });
    for (let i = 0; i < c.townLights; i++) this.lightTown(true);
    this.allStatusIcons();
    this.refreshPanel();
    if (c.auto) {
      this.startAuto(c.auto);
      this.autoFrom = c.autoFrom;
    }
  }

  update(_time: number, dt: number) {
    tick(dt);
  }

  // ------------------------------------------------------------------ scenery

  /** `H` = the height of the field above the panel, `full` = the whole screen's: the ground goes on behind the windows. */
  private drawBackdrop(bg: Backdrop, W: number, H: number, full: number) {
    const g = this.add.graphics().setDepth(-100);
    const pal: Record<Backdrop, { sky: [number, number]; far: number; ground: [number, number]; mid: number }> = {
      field: { sky: [0x4a8ae8, 0xb8dcff], far: 0x5a8ab8, ground: [0x5aa83c, 0x3a7a2a], mid: 0x2f6a2a },
      forest: { sky: [0x2a5a4a, 0x7aaa8a], far: 0x1e4a32, ground: [0x3a7a32, 0x24501e], mid: 0x163a18 },
      cave: { sky: [0x0a0810, 0x2a2026], far: 0x1a1418, ground: [0x4a3e36, 0x2a221c], mid: 0x1a1410 },
      tower: { sky: [0x3a4a6a, 0x8a9ab8], far: 0x5a6078, ground: [0x8a8a7a, 0x5a5a50], mid: 0x4a4a44 },
      ash: { sky: [0x3a1010, 0xc8502a], far: 0x4a2020, ground: [0x5c4c4c, 0x2e2424], mid: 0x201818 },
      keep: { sky: [0x100818, 0x3a2050], far: 0x22142e, ground: [0x3a3048, 0x1a1424], mid: 0x120c18 },
      moor: { sky: [0x1a1a2e, 0x6a5a7a], far: 0x2a2a3a, ground: [0x5a5a48, 0x34342a], mid: 0x22221a },
      mine: { sky: [0x0a0a10, 0x26222a], far: 0x16141a, ground: [0x4a4440, 0x26221e], mid: 0x161210 },
      snow: { sky: [0x1a2440, 0x6a7ea8], far: 0x8a9ab8, ground: [0xd8e2ee, 0x9aaac0], mid: 0x6a7a90 },
      kiln: { sky: [0x2a1c3a, 0xc07a5a], far: 0x6a4a5a, ground: [0xb8a48c, 0x7a6656], mid: 0x4a3a3a },
      forge: { sky: [0x140a0a, 0x5a2414], far: 0x3a1c14, ground: [0x6a4a3a, 0x2e1c18], mid: 0x1c100e },
      mirror: { sky: [0x101828, 0x4a6a8a], far: 0x8ab0c8, ground: [0x7a90a8, 0x3a4a60], mid: 0x2a3a50 },
      deep: { sky: [0x061418, 0x1a4a4a], far: 0x0e2a2c, ground: [0x3a6a62, 0x1a3a36], mid: 0x0e2422 },
      vale: { sky: [0x141a34, 0x7a5a6a], far: 0x3a2c3c, ground: [0x8a7a3a, 0x4a3c20], mid: 0x3a2a18 },
      manor: { sky: [0x140a14, 0x4a2430], far: 0x2c141e, ground: [0x6a4430, 0x34201a], mid: 0x1e100e },
      crypt: { sky: [0x080a12, 0x2a3040], far: 0x161a24, ground: [0x4a5060, 0x242832], mid: 0x12141c },
      dusk: { sky: [0x06040c, 0x402048], far: 0x1c1028, ground: [0x3c3450, 0x161020], mid: 0x0a0610 },
      hollow: { sky: [0x05030c, 0x2c1240], far: 0x1a0c28, ground: [0x4a3a58, 0x1c1228], mid: 0x120a1c },
      dream: { sky: [0x2a2858, 0xe0a8b8], far: 0x8a78b0, ground: [0xb8a8d0, 0x6a5a90], mid: 0x5a4a80 },
      coast: { sky: [0x3a6a8a, 0xb8d0d0], far: 0x2f7088, ground: [0xd8c898, 0xa08c60], mid: 0x8a7a54 },
      grotto: { sky: [0x06121c, 0x1a3a48], far: 0x0e2430, ground: [0x4a6068, 0x243238], mid: 0x101c22 },
      drowned: { sky: [0x0a121e, 0x2c4456], far: 0x223444, ground: [0x4a7078, 0x1e3a44], mid: 0x142830 },
      icecave: { sky: [0x0c1a34, 0x5a86b0], far: 0x7aa8cc, ground: [0xb8d8ec, 0x6a90b0], mid: 0x4a7090 },
    };
    const p = pal[bg];
    const horizon = Math.floor(H * 0.5);
    g.fillGradientStyle(p.sky[0], p.sky[0], p.sky[1], p.sky[1], 1);
    g.fillRect(0, 0, W, horizon);
    // far silhouettes
    g.fillStyle(p.far, 1);
    const rnd = new Phaser.Math.RandomDataGenerator([bg]);
    if (bg === 'cave' || bg === 'keep' || bg === 'tower' || bg === 'mine' || bg === 'deep' || bg === 'forge' || bg === 'mirror' || bg === 'manor' || bg === 'crypt' || bg === 'dusk' || bg === 'hollow' || bg === 'grotto' || bg === 'drowned' || bg === 'icecave') {
      // pillars / stalactites
      for (let x = -10; x < W + 20; x += 28 + rnd.between(0, 12)) {
        const w = 10 + rnd.between(0, 8);
        if (bg === 'hollow') {
          // the Wyrm's ribs, curving up out of sight
          for (let y = 0; y < horizon; y += 2) g.fillRect(x + Math.round(Math.sin((y / horizon) * Math.PI) * 12), y, Math.max(3, w - Math.round((y / horizon) * 6)), 2);
        } else if (bg === 'cave' || bg === 'grotto' || bg === 'icecave') {
          g.fillTriangle(x, 0, x + w, 0, x + w / 2, 30 + rnd.between(0, 40));
        } else if (bg === 'mine') {
          // timber props holding up the roof
          g.fillStyle(0x4a3424, 1);
          g.fillRect(x, 10, 5, horizon - 10);
          g.fillRect(x - 6, 10, 17, 4);
          g.fillStyle(p.far, 1);
        } else {
          g.fillRect(x, 0, w, horizon);
          g.fillStyle(0x000000, 0.2);
          g.fillRect(x + w - 3, 0, 3, horizon);
          g.fillStyle(p.far, 1);
        }
      }
    } else if (bg === 'coast') {
      // the open sea, a headland far off, and surf where the sand begins
      g.fillStyle(0x5a7a80, 1);
      g.fillEllipse(W * 0.86, horizon - 24, W * 0.5, 26);
      g.fillStyle(p.far, 1).fillRect(0, horizon - 24, W, 24);
      for (let i = 0; i < W / 9; i++) g.fillStyle(0x9ad0d8, 0.5).fillRect(rnd.between(0, W), rnd.between(horizon - 22, horizon - 6), rnd.between(4, 14), 1);
      g.fillStyle(0xeef8f8, 0.9);
      for (let x = 0; x < W; x += 2) g.fillRect(x, horizon - 2 + Math.round(Math.sin(x / 11) * 1.4), 2, 2);
    } else {
      let y = horizon - 20;
      const pts: Phaser.Math.Vector2[] = [new Phaser.Math.Vector2(0, horizon)];
      for (let x = 0; x <= W; x += 12) {
        y = Phaser.Math.Clamp(y + rnd.between(-8, 8), horizon - 46, horizon - 8);
        pts.push(new Phaser.Math.Vector2(x, y));
      }
      pts.push(new Phaser.Math.Vector2(W, horizon));
      g.fillPoints(pts, true);
      if (bg === 'field') {
        // a few clouds
        g.fillStyle(0xffffff, 0.8);
        for (let i = 0; i < 4; i++) {
          const cx = rnd.between(0, W);
          const cy = rnd.between(10, horizon - 50);
          g.fillEllipse(cx, cy, 40, 10);
          g.fillEllipse(cx + 12, cy - 4, 24, 10);
        }
      }
    }
    // ground with perspective bands
    g.fillGradientStyle(p.ground[1], p.ground[1], p.ground[0], p.ground[0], 1);
    g.fillRect(0, horizon, W, full - horizon);
    if (bg === 'drowned' || bg === 'grotto') {
      // standing water that catches the light
      for (let i = 0; i < W / 7; i++) g.fillStyle(0x9ae8e8, 0.22).fillRect(rnd.between(0, W), rnd.between(horizon + 4, full - 4), rnd.between(6, 22), 1);
    }
    g.fillStyle(p.mid, 0.35);
    for (let i = 1; i < 12; i++) {
      const y = horizon + Math.pow(i / 8, 1.8) * (H - horizon);
      if (y < full) g.fillRect(0, Math.floor(y), W, 1);
    }
    // ambient particles
    const tint = bg === 'grotto' || bg === 'drowned' ? 0x90f0f0 : bg === 'icecave' ? 0xd0f0ff : bg === 'forge' || bg === 'kiln' ? 0xffb060 : bg === 'mirror' ? 0xd8f4ff : bg === 'vale' ? 0xffb860 : bg === 'manor' ? 0xffd890 : bg === 'crypt' ? 0x90c0ff : bg === 'hollow' ? 0xa060ff : bg === 'dream' ? 0xffe8f8 : bg === 'snow' ? 0xd0e8ff : bg === 'deep' ? 0x80ffe0 : bg === 'ash' ? 0xff8040 : bg === 'mine' ? 0x8ad8f0 : bg === 'moor' ? 0xc8a0e8 : bg === 'cave' ? 0x90ffb0 : bg === 'keep' || bg === 'dusk' ? 0xc080ff : bg === 'forest' ? 0xe8ff90 : 0xffffff;
    if (bg !== 'field' && bg !== 'tower' && bg !== 'coast') {
      for (let i = 0; i < 14; i++) {
        const d = this.add.image(rnd.between(0, W), rnd.between(10, H - 10), 'px').setTint(tint).setAlpha(0.7).setDepth(-50).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: d, y: d.y - 30 - rnd.between(0, 30), x: d.x + rnd.between(-20, 20), alpha: 0, duration: 3000 + rnd.between(0, 3000), repeat: -1, delay: rnd.between(0, 3000) });
      }
    }
    this.add.image(W / 2, full / 2, 'vignette').setDisplaySize(W * 1.3, full * 1.3).setDepth(-40);
  }

  /** The texture of a foe in another colour (drawn the first time it is needed), or its usual one. */
  private lookKey(u: Unit, tint?: number) {
    const base = `mon_${u.id}`;
    if (tint === undefined) return base;
    const key = `${base}_${tint.toString(16)}`;
    if (!this.textures.exists(key)) addTexture(this, key, foeArt(u.enemy!, tint));
    return key;
  }

  /** A foe changes colour, in a burst of the new one. */
  private recolour(idx: number, tint: number) {
    const spr = this.enemyViews[idx].spr;
    this.enemyViews[idx].look = tint;
    const key = this.lookKey(this.b.enemies[idx], tint);
    if (spr.texture.key === key) return;
    spr.setTexture(key);
    const c = this.center('enemy', idx);
    sfx('buff');
    this.flashAt(c.x, c.y, tint);
    this.burst(c.x, c.y, tint, 16, { vy: -30, spread: 22, life: 600, tex: 'star', scale: 1 });
  }

  /** Wrap a foe in the light of the element it has just learned to resist (a second lesson replaces the first). */
  private learn(idx: number, element: Element, quiet = false) {
    const v = this.enemyViews[idx];
    const tint = ELEMENT_TINT[element];
    const c = this.center('enemy', idx);
    v.learned = element;
    if (!v.aura) {
      const size = Math.max(v.spr.width, v.spr.height) * v.scale * 1.5;
      v.aura = this.add.image(c.x, c.y, 'glow').setDepth(v.spr.depth - 1).setBlendMode(Phaser.BlendModes.ADD);
      v.aura.setDisplaySize(size, size);
      this.tweens.add({ targets: v.aura, alpha: 0.65, yoyo: true, repeat: -1, duration: 900 });
    }
    v.aura.setTint(tint);
    if (quiet) return;
    sfx('buff');
    this.flashAt(c.x, c.y, tint);
  }

  private placeEnemies(W: number) {
    const es = this.b.enemies;
    // helpers a boss may call later stand hidden to either side of it
    const n = es.filter((e) => !e.reserve).length;
    const areaX = W * 0.34;
    const midY = this.fieldH * 0.7;
    this.enemyViews = es.map((e, i) => {
      const key = this.lookKey(e, e.shift && shiftTint(e.shift.cycle[0]));
      const tex = this.textures.get(key).getSourceImage() as HTMLCanvasElement;
      const scale = e.enemy?.giant ? 2 : Math.max(1, Math.min(2, Math.floor((Math.min(150, W * 0.5) / tex.width) * 2) / 2));
      let x = areaX;
      let y = midY;
      if (n === 2) {
        x = areaX + (i === 0 ? -W * 0.1 : W * 0.1);
        y = midY + (i === 0 ? -24 : 24);
      } else if (n === 4) {
        // two ranks of two
        x = areaX + (i % 2 ? W * 0.13 : -W * 0.13) + (i > 1 ? 6 : -6);
        y = midY + (i > 1 ? 46 : -26) + (i % 2) * 12;
      } else if (n >= 3) {
        const col = i % 2;
        x = areaX + (col === 0 ? -W * 0.14 : W * 0.08) + (i === 2 ? W * 0.12 : 0);
        y = midY + (i - 1) * 38;
        if (i === 2) x = areaX - W * 0.14 + W * 0.02;
      }
      const spr = this.add.image(Math.round(x), Math.round(y), key).setOrigin(0.5, 1).setScale(scale).setDepth(y);
      if (e.enemy?.boss && !e.enemy.twin && n < 4) spr.setPosition(Math.round(areaX), Math.round(midY + 30));
      // a giant reaches as far as the party, and may go off the edge of the screen behind it
      if (e.enemy?.giant) spr.setPosition(Math.round(Math.min(areaX, W * 0.72 - tex.width)), Math.round(midY + 56));
      if (e.reserve) {
        const k = es.filter((o, j) => j < i && o.reserve).length;
        const ry = Math.round(midY + 62 - (k >> 1) * 96);
        spr.setPosition(Math.round(areaX + (k % 2 ? W * 0.17 : -W * 0.17)), ry).setDepth(ry).setVisible(false);
      }
      if (!e.reserve && !e.enemy?.boss && n === 3 && es.some((o) => o.enemy?.mech?.ward)) {
        // two that ward a boss flank it from the start
        spr.setPosition(Math.round(areaX + (i === 1 ? -W * 0.2 : W * 0.2)), Math.round(midY + 52)).setDepth(midY + 52);
      }
      // idle bob
      spr.setInteractive({ useHandCursor: false });
      const v: View = { spr, homeX: spr.x, homeY: spr.y, scale, icons: [], counts: [] };
      this.breathe(v, i, 0);
      return v;
    });
  }

  private placeHeroes(W: number) {
    const hs = this.b.heroes;
    const hs3 = this.fieldH > 300 ? 3 : 2;
    const step = Math.min(hs3 === 3 ? 60 : 40, (this.fieldH * 0.55) / Math.max(1, hs.length));
    const mid = this.fieldH * 0.7;
    this.heroViews = hs.map((h, i) => {
      const x = Math.round(W * 0.8 + (i % 2) * 10 - 5);
      const y = Math.round(mid - ((hs.length - 1) / 2) * step + i * step + 16);
      const spr = this.add.sprite(x, y, `bt_${h.id}`, h.hp > 0 ? 0 : 4).setOrigin(0.5, 1).setScale(hs3).setDepth(y);
      return { spr, homeX: x, homeY: y, scale: hs3, icons: [], counts: [] };
    });
  }

  private buildPanel(W: number, panelH: number) {
    const x = this.ui.panelX;
    const w = this.ui.panelW;
    const sx = x + 84;
    const sw = w - 84;
    this.statusG = this.add.graphics().setDepth(DEPTH_UI - 10);
    drawWindow(this.statusG, sx, this.panelY, sw, panelH);
    const step = Math.min(24, Math.floor((panelH - 10) / Math.max(1, this.b.heroes.length)));
    this.statusBox = { x: sx, y: this.panelY + 5, w: sw, h: panelH - 10, step };
    this.statusBars = this.add.graphics().setDepth(DEPTH_UI - 9);
    this.b.heroes.forEach((u, i) => {
      const y = this.panelY + 5 + i * step + Math.floor((step - 7) / 2);
      this.statusRows.push({
        name: this.add.bitmapText(sx + 8, y, FONT, u.name).setDepth(DEPTH_UI - 9),
        hp: this.add.bitmapText(sx + sw - 30, y, FONT, '').setOrigin(1, 0).setDepth(DEPTH_UI - 9),
        mp: this.add.bitmapText(sx + sw - 8, y, FONT, '').setOrigin(1, 0).setDepth(DEPTH_UI - 9),
      });
    });
    // the command area shows the enemy list while nothing is being chosen
    const eg = this.add.graphics().setDepth(DEPTH_UI - 10);
    drawWindow(eg, x, this.panelY, 82, panelH);
    this.enemyList = this.add.bitmapText(x + 7, this.panelY + 7, FONT, '').setDepth(DEPTH_UI - 9).setMaxWidth(72);
    this.msgG = this.add.graphics().setDepth(DEPTH_UI - 8).setVisible(false);
    this.msgT = this.add.bitmapText(W / 2, 31, FONT, '').setOrigin(0.5, 0).setDepth(DEPTH_UI - 7).setVisible(false);
    this.infoG = this.add.graphics().setDepth(DEPTH_UI - 8).setVisible(false);
    this.infoT = this.add.bitmapText(0, 0, FONT, '').setDepth(DEPTH_UI - 7).setVisible(false);
    this.infoF = this.add.bitmapText(0, 0, FONT, '').setDepth(DEPTH_UI - 7).setTint(COLORS.dim).setVisible(false);
    // a visible Back button above the status window (tapping anywhere outside a menu also goes back)
    const bw = textWidth('< Back') + 16;
    const bh = 18;
    this.backRect = { x: x + w - bw, y: this.panelY - bh - 3, w: bw, h: bh };
    const bg = this.add.graphics();
    drawWindow(bg, 0, 0, bw, bh);
    this.backBtn = this.add
      .container(this.backRect.x, this.backRect.y, [bg, this.add.bitmapText(8, 5, FONT, '< Back')])
      .setDepth(DEPTH_UI + 5)
      .setVisible(false);
    // Auto (everyone attacks, round after round), All out (the same with their strongest skills) and Repeat (last round's actions), above the command window
    const button = (label: string, bx: number, bwid: number) => {
      const g = this.add.graphics();
      drawWindow(g, 0, 0, bwid, bh);
      const t = this.add.bitmapText(8, 5, FONT, label);
      return { c: this.add.container(bx, this.panelY - bh - 3, [g, t]).setDepth(DEPTH_UI + 5).setVisible(false), t };
    };
    const keys = showKeys();
    const named = (label: string, k: keyof typeof ROUND_KEYS) => (keys ? `${label} (${ROUND_KEYS[k].toUpperCase()})` : label);
    this.autoName = named('Auto', 'auto');
    const aw = Math.max(textWidth('Stop auto'), textWidth(this.autoName)) + 16;
    const a = button(this.autoName, x, aw);
    this.autoBtn = a.c;
    this.autoLabel = a.t;
    this.autoRect = { x, y: this.panelY - bh - 3, w: aw, h: bh };
    const rw = textWidth(named('Repeat', 'repeat')) + 16;
    const ow = textWidth(named('All out', 'allout')) + 16;
    this.allOutBtn = button(named('All out', 'allout'), x + aw + 4, ow).c;
    this.allOutRect = { x: x + aw + 4, y: this.panelY - bh - 3, w: ow, h: bh };
    const rx = x + aw + 4 + ow + 4;
    this.repeatBtn = button(named('Repeat', 'repeat'), rx, rw).c;
    this.repeatRect = { x: rx, y: this.panelY - bh - 3, w: rw, h: bh };
    // any tap or key while Auto or All out runs stops it after the round
    const stopAuto = (e?: { repeat?: boolean }) => {
      // a tap once the last blow is decided only moves on
      if (!this.auto || e?.repeat || this.b.over) return;
      this.stopAuto('Auto off');
      keepAuto(false);
    };
    this.input.on('pointerdown', stopAuto);
    this.input.keyboard?.on('keydown', stopAuto);
    this.events.once('shutdown', () => {
      this.input.off('pointerdown', stopAuto);
      this.input.keyboard?.off('keydown', stopAuto);
    });
    this.refreshPanel();
  }
  private enemyList!: Phaser.GameObjects.BitmapText;

  /** Catch the shown HP, MP and statuses up with the battle (between rounds, when nothing is being played back). */
  private syncShown() {
    this.shown = {
      hero: this.b.heroes.map((u) => ({ hp: u.hp, mp: u.mp, status: { ...u.status } })),
      enemy: this.b.enemies.map((u) => ({ hp: u.hp, mp: u.mp, status: { ...u.status } })),
    };
  }

  private shownHp(side: Unit['side'], idx: number) {
    return this.shown[side][idx]?.hp ?? (side === 'hero' ? this.b.heroes : this.b.enemies)[idx].hp;
  }

  private statusBars!: Phaser.GameObjects.Graphics;
  private refreshPanel(hiHero = -1) {
    this.b.heroes.forEach((unit, i) => {
      const u = { ...unit, ...this.shown.hero[i] };
      const r = this.statusRows[i];
      const low = u.hp > 0 && u.hp <= u.mhp / 4;
      r.name.setTint(u.hp <= 0 ? COLORS.low : i === hiHero ? COLORS.gold : COLORS.text);
      r.hp.setText(`${u.hp}/${u.mhp}`).setTint(u.hp <= 0 ? COLORS.low : low ? 0xffd060 : COLORS.text);
      r.mp.setText(`${u.mp}`).setTint(COLORS.mp);
    });
    this.statusBars.clear();
    // with room to spare, the heroes' HP and MP also show as bars
    const box = this.statusBox;
    if (box.w > 300)
      this.b.heroes.forEach((unit, i) => {
        const u = { ...unit, ...this.shown.hero[i] };
        const [x, w, y] = [box.x + 62, box.w - 62 - 100, box.y + i * box.step + Math.floor(box.step / 2) - 3];
        this.statusBars.fillStyle(0x080818, 0.9).fillRect(x, y, w, 4).fillRect(x, y + 5, w, 2);
        this.statusBars.fillStyle(hpColor(u.hp, u.mhp), 1).fillRect(x, y, barFill(u.hp, u.mhp, w), 4);
        this.statusBars.fillStyle(COLORS.mp, 1).fillRect(x, y + 5, barFill(u.mp, u.mmp, w), 2);
      });
    const names: Record<string, number> = {};
    for (const [i, e] of this.b.enemies.entries()) if ((this.shown.enemy[i]?.hp ?? e.hp) > 0) names[e.enemy!.name] = (names[e.enemy!.name] ?? 0) + 1;
    this.enemyList.setText(
      Object.entries(names)
        .map(([n, c]) => `${n}${c > 1 ? ' x' + c : ''}`)
        .join('\n'),
    );
  }

  // ------------------------------------------------------------------ the Dawn Tide

  /** The Tide bar across the top: a moon at the Dusk end, a sun at the Dawn end, a marker between. */
  private buildTide(W: number) {
    const w = Math.min(150, W - 56);
    const x = Math.floor((W - w) / 2);
    const y = 6;
    this.tideBar = { x, w };
    const g = this.add.graphics().setDepth(DEPTH_UI - 12);
    g.fillStyle(0x080818, 0.85).fillRect(x - 13, y - 5, w + 26, 11);
    // the bar: violet at Dusk, warm gold at Dawn, the middle third dim
    const seg = 24;
    for (let i = 0; i < seg; i++) {
      const t = i / (seg - 1);
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.ValueToColor(0x6a4ad0),
        Phaser.Display.Color.ValueToColor(0xffc040),
        100,
        Math.round(t * 100),
      );
      const mid = Math.abs(t - 0.5) < 0.25;
      g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), mid ? 0.45 : 1);
      g.fillRect(x + Math.floor((i * w) / seg), y - 1, Math.ceil(w / seg), 3);
    }
    // phase ticks
    g.fillStyle(0xffffff, 0.7);
    g.fillRect(x + Math.round(w * 0.25), y - 2, 1, 5);
    g.fillRect(x + Math.round(w * 0.75), y - 2, 1, 5);
    // moon (left) and sun (right)
    g.fillStyle(0xd8d0ff, 1).fillCircle(x - 7, y, 3.5);
    g.fillStyle(0x080818, 1).fillCircle(x - 5.5, y - 1, 3);
    g.fillStyle(0xffd040, 1).fillCircle(x + w + 7, y, 3);
    g.fillStyle(0xfff0a0, 1).fillCircle(x + w + 7, y, 1.5);
    this.tideMarker = this.add.image(this.tideX(this.b.tide), y, 'cursorDown').setDepth(DEPTH_UI - 11).setOrigin(0.5, 1);
    this.tideLabel = this.add.bitmapText(W / 2, y + 6, FONT, '').setOrigin(0.5, 0).setDepth(DEPTH_UI - 11).setVisible(false);
    this.tideTint = this.add.rectangle(0, 0, W, this.fieldH, 0xffc040, 0).setOrigin(0, 0).setDepth(-50);
    this.setTidePhase(tidePhase(this.b.tide), false);
  }

  private tideX(v: number) {
    return Math.round(this.tideBar.x + ((v + 100) / 200) * this.tideBar.w);
  }

  private setTidePhase(p: TidePhase, announce: boolean) {
    const was = this.tidePhaseNow;
    this.tidePhaseNow = p;
    const col = p === 'dawn' ? 0xffc040 : 0x6a3ad0;
    this.tweens.killTweensOf(this.tideTint);
    this.tweens.add({ targets: this.tideTint, fillAlpha: p === 'twilight' ? 0 : 0.14, duration: 400 });
    if (p !== 'twilight') this.tideTint.setFillStyle(col, this.tideTint.fillAlpha);
    this.tideLabel
      .setText(p === 'dawn' ? 'DAWN' : p === 'dusk' ? 'DUSK' : '')
      .setTint(p === 'dawn' ? 0xffe080 : 0xc8b0ff)
      .setVisible(p !== 'twilight');
    if (announce && p !== was && p !== 'twilight') {
      sfx(p === 'dawn' ? 'holy' : 'dark');
      this.tideLabel.setScale(2);
      this.tweens.add({ targets: this.tideLabel, scale: 1, duration: 300, ease: 'Back.out' });
    }
  }

  private async animTide(e: Extract<Ev, { t: 'tide' }>) {
    this.tweens.add({ targets: this.tideMarker, x: this.tideX(e.tide), duration: 220, ease: 'Quad.out' });
    const p = tidePhase(e.tide);
    if (p !== this.tidePhaseNow) {
      this.setTidePhase(p, true);
      await this.wait(260);
    }
  }

  /** A wrapped help window at the top: a description, and a dimmer line of details under it. Empty hides it. */
  private info(text: string, facts = '', bad = false) {
    const show = !!text;
    for (const o of [this.infoG, this.infoT, this.infoF]) o.setVisible(show);
    if (!show) return;
    const w = this.ui.panelW;
    const x = this.ui.panelX;
    const y = 24;
    const lh = 11;
    const main = wrap(text, w - 18);
    const sub = facts ? wrap(facts, w - 18) : [];
    this.infoT.setPosition(x + 9, y + 7).setText(main.join('\n'));
    this.infoF.setPosition(x + 9, y + 7 + main.length * lh + 2).setText(sub.join('\n'));
    this.infoF.setTint(bad ? COLORS.low : COLORS.dim);
    this.infoG.clear();
    drawWindow(this.infoG, x, y, w, 12 + main.length * lh + (sub.length ? sub.length * lh + 2 : 0));
  }

  private message(text: string) {
    const W = this.scale.gameSize.width;
    if (!text) {
      this.msgG.setVisible(false);
      this.msgT.setVisible(false);
      return;
    }
    const w = Math.min(this.ui.panelW, textWidth(text) + 24);
    this.msgG.clear();
    drawWindow(this.msgG, Math.floor((W - w) / 2), 24, w, 20);
    this.msgG.setVisible(true);
    this.msgT.setText(text).setVisible(true);
  }

  // ------------------------------------------------------------------ main loop

  private async run() {
    await this.wait(350);
    const names = this.b.enemies.filter((e) => !e.reserve).map((e) => e.enemy!.name);
    const first = names[0];
    this.message(this.b.boss ? `${first} attacks!` : names.length > 1 ? 'Monsters appeared!' : `A ${first} appeared!`);
    await this.wait(900);
    this.allStatusIcons();
    for (const line of this.b.opening ?? []) {
      this.message(line);
      await this.waitRead(line, true);
    }
    this.message('');
    await this.tideTutorial();
    const kept = autoKept(this.b);
    if (kept) this.startAuto(kept);
    await this.fightOn();
  }

  /** Round after round to the end; `round`: orders already given when the screen was drawn again. */
  private async fightOn(round?: Round) {
    while (!this.b.over) {
      if (this.redraw()) return;
      const actions = await this.chooseActions(round);
      round = undefined;
      this.syncShown();
      const evs = runRound(this.b, game(), actions);
      await this.play(evs);
      this.syncShown();
      this.refreshPanel();
      this.allStatusIcons();
    }
    await this.finish();
  }

  /** The first battle explains the Tide bar, once per save. */
  private async tideTutorial() {
    const st = game();
    if (hasFlag(st, 'tut_tide')) return;
    setFlag(st, 'tut_tide');
    this.tweens.add({ targets: this.tideMarker, scale: 1.6, yoyo: true, repeat: 3, duration: 200 });
    await this.ui.say('The bar at the top is the Dawn Tide. Attacks, fire and healing push it toward the sun; monsters drag it toward the moon.');
    await this.ui.say('At DAWN your party hits and heals harder. At DUSK the monsters do. Keep the light on your side!');
  }

  private async chooseActions(from?: Round): Promise<Orders> {
    if (this.auto && autoShouldStop(this.b, this.autoFrom)) {
      this.stopAuto('Auto stopped: danger!');
      keepAuto(false);
      sfx('bump');
      await this.wait(900);
      this.message('');
    }
    if (this.auto) return autoOrders(this.b, game(), this.auto);
    this.choosing = true;
    const acts = await this.chooseEach(from);
    this.choosing = false;
    this.lastActs = acts;
    return acts;
  }

  private startAuto(mode: AutoMode) {
    this.auto = mode;
    this.autoFrom = standing(this.b);
    keepAuto(mode);
    this.showRoundButtons(false);
    this.autoLabel.setText('Stop auto');
    this.autoBtn.setVisible(true);
  }
  private stopAuto(say: string) {
    this.auto = false;
    this.autoLabel.setText(this.autoName);
    this.autoBtn.setVisible(false);
    this.message(say);
  }

  private showRoundButtons(on: boolean) {
    this.autoLabel.setText(this.autoName);
    this.autoBtn.setVisible(on);
    this.allOutBtn.setVisible(on);
    this.repeatBtn.setVisible(on && !!this.lastActs);
  }

  private inRect(r: { x: number; y: number; w: number; h: number }, x: number, y: number) {
    return x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.y - 4 && y <= r.y + r.h + 4;
  }

  /** Everyone's orders, in turn (orders.ts says whose turn it is). */
  private async chooseEach(from?: Round): Promise<Orders> {
    const round = (this.round = from ?? new Round(this.b));
    const done = (acts: Orders) => {
      this.setActive(-1);
      this.showBack(false);
      return acts;
    };
    while (round.who >= 0) {
      const a = await this.chooseFor(round.who, round.fresh);
      if (a === 'auto' || a === 'allout') {
        this.startAuto(a === 'auto' ? 'attack' : 'allout');
        return done(autoOrders(this.b, game(), this.auto || 'attack'));
      }
      if (a === 'repeat') return done(repeatOrders(this.b, game(), this.lastActs ?? []));
      if (a === 'back') round.back();
      else round.give(a);
    }
    return done(round.orders);
  }

  private showBack(on: boolean) {
    this.backBtn.setVisible(on);
  }

  private inBack(x: number, y: number) {
    const r = this.backRect;
    return this.backBtn.visible && x >= r.x - 4 && x <= r.x + r.w + 4 && y >= r.y - 4 && y <= r.y + r.h + 4;
  }

  private setActive(i: number) {
    if (this.activeHero >= 0) {
      const v = this.heroViews[this.activeHero];
      this.tweens.add({ targets: v.spr, x: v.homeX, duration: 120 });
    }
    this.activeHero = i;
    this.refreshPanel(i);
    if (i < 0) {
      this.heroCursor.setVisible(false);
      return;
    }
    const v = this.heroViews[i];
    this.tweens.add({ targets: v.spr, x: v.homeX - 12, duration: 120 });
    // (re)start the bob from the new spot: a tween made once would keep pulling it back to where it began
    this.tweens.killTweensOf(this.heroCursor);
    this.heroCursor.setPosition(v.homeX - 12, v.homeY - v.spr.displayHeight - 4).setVisible(true);
    this.tweens.add({ targets: this.heroCursor, y: '+=2', yoyo: true, repeat: -1, duration: 260 });
  }

  private async chooseFor(i: number, first = false): Promise<Action | 'back' | 'auto' | 'allout' | 'repeat'> {
    const u = this.b.heroes[i];
    this.setActive(i);
    const st = game();
    for (;;) {
      const cmds = ['Attack', 'Skill', 'Item', 'Defend', 'Run'];
      const bag = battleBag(this.b, st, this.round.orders, i);
      const why = cmds.map((c) => commandWhy(this.b, c.toLowerCase(), bag));
      const rows = cmds.map((label, k) => ({ label, disabled: !!why[k] }));
      this.showBack(this.round.canBack);
      // Auto, All out and Repeat are offered at the start of a round, before anyone has chosen
      this.showRoundButtons(first);
      const key = (e: KeyboardEvent) => {
        const k = roundKey(e.key);
        const r = k === 'auto' ? this.autoRect : k === 'allout' ? this.allOutRect : this.repeatRect;
        if (k && !e.repeat && (k !== 'repeat' || this.repeatBtn.visible)) this.ui.tapAt(r.x + 2, r.y + 2);
      };
      if (first) this.input.keyboard?.on('keydown', key);
      const pick = await this.ui.choose(rows, {
        x: this.ui.panelX,
        y: this.panelY,
        w: 82,
        maxRows: 5,
        row: CMD_ROW,
        refuse: (k) => this.message(why[k]),
        outside: (x, y) => {
          if (!first) return undefined;
          if (this.autoBtn.visible && this.inRect(this.autoRect, x, y)) return -2;
          if (this.repeatBtn.visible && this.inRect(this.repeatRect, x, y)) return -3;
          if (this.allOutBtn.visible && this.inRect(this.allOutRect, x, y)) return -4;
          return undefined;
        },
      });
      this.input.keyboard?.off('keydown', key);
      this.showRoundButtons(false);
      this.message('');
      if (pick === -2) return 'auto';
      if (pick === -3) return 'repeat';
      if (pick === -4) return 'allout';
      this.showBack(true); // every submenu (target, skill, item) can go back
      if (pick < 0) {
        if (this.round.canBack) return 'back';
        continue;
      }
      if (pick === 0) {
        const t = await this.pickEnemy();
        if (t < 0) continue;
        return { kind: 'attack', target: t };
      }
      if (pick === 1) {
        const ids = [...heroSkills(u.hero!), ...heroArts(st, u.id)].filter((id) => !SKILLS[id].fieldOnly);
        if (!ids.length) {
          sfx('bump');
          this.message(`${u.name} has no skills yet.`);
          continue;
        }
        const sk = ids.map((id) => skillFor(st, id));
        const why = sk.map((s) => skillBlock(this.b, u, s));
        // tap a skill once to read what it does, tap it again to use it
        const r = await this.ui.choose(
          sk.map((s, k) => ({ label: s.name, right: s.tide ? (s.tide === 'dawn' ? 'Dawn' : 'Dusk') : `${skillCost(this.b, s, u)}`, disabled: !!why[k], color: s.tide ? 0xffe080 : undefined })),
          { x: this.ui.panelX, y: this.panelY - this.listRows(sk.length) * LIST_ROW - 10 - 14, w: Math.min(this.ui.panelW, 160), maxRows: this.listRows(sk.length), row: LIST_ROW, title: `MP ${u.mp}/${u.mmp}`, tapSelects: true, preview: true, start: Math.max(0, ids.indexOf(this.lastSkill[u.id] ?? '')), onMove: (k) => this.info(sk[k].desc, why[k] || skillFacts(sk[k], u.id), !!why[k]) },
        );
        this.info('');
        if (r < 0) continue;
        const s = sk[r];
        this.lastSkill[u.id] = s.id;
        const t = await this.pickTarget(s.target);
        if (t === null) continue;
        return { kind: 'skill', skill: s.id, target: t };
      }
      if (pick === 2) {
        const ids = bag.map((x) => x.id);
        const r = await this.ui.choose(
          bag.map((x) => ({ label: ITEMS[x.id].name, right: `x${x.left}`, disabled: !!x.why })),
          { x: this.ui.panelX, y: this.panelY - this.listRows(ids.length) * LIST_ROW - 10, w: Math.min(this.ui.panelW, 160), maxRows: this.listRows(ids.length), row: LIST_ROW, tapSelects: true, preview: true, onMove: (k) => this.info(ITEMS[ids[k]].desc, bag[k].why, !!bag[k].why) },
        );
        this.info('');
        if (r < 0) continue;
        const it = ITEMS[ids[r]];
        if (it.effect?.damage || it.effect?.escape) return { kind: 'item', item: it.id, target: 0 };
        const t = await this.pickTarget(it.effect?.revive ? 'deadAlly' : 'ally');
        if (t === null) continue;
        return { kind: 'item', item: it.id, target: t };
      }
      if (pick === 3) return { kind: 'defend' };
      return { kind: 'run' };
    }
  }

  /** How many rows a skill or item list shows: up to 8, fewer if the field above the panel is short. */
  private listRows(n: number) {
    const room = Math.floor((this.panelY - 10 - 14 - 46) / LIST_ROW);
    return Math.max(1, Math.min(8, n, room));
  }

  private async pickTarget(t: string): Promise<number | null> {
    if (t === 'enemy') {
      const r = await this.pickEnemy();
      return r < 0 ? null : r;
    }
    if (t === 'ally' || t === 'deadAlly') {
      const r = await this.pickHero(t === 'deadAlly');
      return r < 0 ? null : r;
    }
    return 0;
  }

  /** Point at a monster: tap it, or arrows + confirm. */
  private async pickEnemy(): Promise<number> {
    const live = foesUp(this.b);
    // nothing to choose between
    const t = live.length === 1 ? live[0] : await this.pickFrom(live, this.enemyViews, 'right', this.lastFoe);
    if (t >= 0) this.lastFoe = t;
    return t;
  }

  private pickHero(dead: boolean): Promise<number> {
    return this.pickFrom(friendsFor(this.b, dead), this.heroViews, 'left');
  }

  private pickFrom(list: number[], views: View[], side: 'left' | 'right', from = -1): Promise<number> {
    return new Promise((resolve) => {
      if (!list.length) {
        resolve(-1);
        return;
      }
      let k = Math.max(0, list.indexOf(from));
      const cur = this.add.image(0, 0, 'cursor').setDepth(DEPTH_UI).setFlipX(side === 'left');
      // a light over the one aimed at that swells and fades: the arrow alone can sit on the next foe
      const lit = this.add.image(0, 0, 'cursor').setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      this.tweens.add({ targets: lit, alpha: 0.65, yoyo: true, repeat: -1, duration: 260 });
      const follow = () => {
        const s = views[list[k]].spr;
        lit.setTexture(s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setPosition(s.x, s.y).setScale(s.scaleX, s.scaleY).setDepth(s.depth + 0.5);
      };
      this.events.on('postupdate', follow);
      const place = () => {
        follow();
        const v = views[list[k]];
        const h = v.spr.displayHeight;
        cur.setPosition(side === 'right' ? v.spr.x + v.spr.displayWidth / 2 + 4 : v.spr.x - 20, v.spr.y - h / 2);
        const u = side === 'right' ? this.b.enemies[list[k]] : this.b.heroes[list[k]];
        this.message(u.name + (side === 'right' ? WOUND_WORD[wounds(u.hp, u.mhp)] : ''));
      };
      place();
      const done = (r: number) => {
        this.events.off('postupdate', follow);
        close();
        this.message('');
        resolve(r);
      };
      const close = this.ui.modal(
        {
          key: (key) => {
            if (key === 'up' || key === 'left') k = (k - 1 + list.length) % list.length;
            else if (key === 'down' || key === 'right') k = (k + 1) % list.length;
            else if (key === 'ok') {
              sfx('confirm');
              return done(list[k]);
            } else if (key === 'cancel') {
              sfx('cancel');
              return done(-1);
            }
            sfx('cursor');
            place();
          },
          tap: (x, y) => {
            if (this.inBack(x, y)) {
              sfx('cancel');
              return done(-1);
            }
            // a hero's row in the party window picks that hero
            const sb = this.statusBox;
            if (side === 'left' && x >= sb.x && x <= sb.x + sb.w && y >= sb.y && y < sb.y + sb.h) {
              const idx = Math.floor((y - sb.y) / sb.step);
              if (list.includes(idx)) {
                sfx('confirm');
                return done(idx);
              }
              return;
            }
            // nearest view to the tap
            let best = -1;
            let bd = 1e9;
            list.forEach((idx, j) => {
              const v = views[idx];
              const d = Phaser.Math.Distance.Between(x, y, v.spr.x, v.spr.y - v.spr.displayHeight / 2);
              if (d < bd) {
                bd = d;
                best = j;
              }
            });
            if (best < 0 || bd > 60) {
              if (y < this.panelY) return;
              sfx('cancel');
              return done(-1);
            }
            sfx('confirm');
            done(list[best]);
          },
        },
        [cur, lit],
      );
    });
  }

  // ------------------------------------------------------------------ animation

  private setShown(side: Unit['side'], idx: number, v: { hp?: number; mp?: number; status?: Status }) {
    const cur = this.shown[side][idx];
    if (cur) Object.assign(cur, v);
  }

  private view(side: Unit['side'], idx: number) {
    return side === 'hero' ? this.heroViews[idx] : this.enemyViews[idx];
  }

  private center(side: Unit['side'], idx: number) {
    const v = this.view(side, idx);
    return { x: v.spr.x, y: v.spr.y - v.spr.displayHeight / 2 };
  }

  private async play(evs: Ev[]) {
    for (const e of evs) {
      switch (e.t) {
        case 'act':
          await this.animAct(e);
          break;
        case 'dmg':
          this.popNumber(e.side, e.idx, `${e.amount}`, e.crit ? 0xfff060 : 0xffffff, e.weak ? 'Weak!' : e.resist ? 'Resist' : e.crit ? 'Critical!' : undefined);
          this.setShown(e.side, e.idx, { hp: e.hp });
          this.hurtAnim(e.side, e.idx, !!e.crit);
          this.refreshPanel();
          await this.wait(e.crit ? 420 : 300);
          break;
        case 'miss':
          this.popNumber(e.side, e.idx, 'Miss', 0xb0b8d0);
          sfx('miss');
          await this.wait(300);
          break;
        case 'heal':
          this.popNumber(e.side, e.idx, `${e.amount}`, 0x80ff9a);
          this.setShown(e.side, e.idx, { hp: e.hp });
          if (e.side === 'enemy') this.woundLook(e.idx);
          this.refreshPanel();
          await this.wait(300);
          break;
        case 'mp':
          this.popNumber(e.side, e.idx, `${e.amount}`, 0x80c8ff);
          this.setShown(e.side, e.idx, { mp: e.mp });
          this.refreshPanel();
          await this.wait(300);
          break;
        case 'spend':
          this.setShown(e.side, e.idx, { mp: e.mp });
          this.refreshPanel();
          break;
        case 'ko':
          this.setShown(e.side, e.idx, { hp: 0 });
          await this.koAnim(e.side, e.idx);
          break;
        case 'revive': {
          const v = this.heroViews[e.idx];
          (v.spr as Phaser.GameObjects.Sprite).setFrame(0).clearTint();
          this.setShown('hero', e.idx, { hp: e.hp });
          this.popNumber('hero', e.idx, 'Revived', 0x80ff9a);
          this.statusIcons('hero', e.idx);
          sfx('holy');
          this.refreshPanel();
          await this.wait(450);
          break;
        }
        case 'status': {
          const cur = this.shown[e.side][e.idx].status;
          if (e.status === 'cure') Object.assign(cur, { poison: false, sleep: 0, doom: 0 });
          else Object.assign(cur, { [e.status]: e.status === 'poison' || e.status === 'marked' ? e.on : (e.left ?? (e.on ? 1 : 0)) });
          this.statusIcons(e.side, e.idx);
          if (e.on && e.status !== 'cure') {
            const label: Record<string, string> = { poison: 'Poisoned', sleep: 'Asleep', atkUp: 'ATK up', defUp: 'Warded', frostUp: 'Frost Ward', doom: 'Doomed', bound: 'Chained', marked: 'Marked' };
            this.popNumber(e.side, e.idx, label[e.status] ?? '', 0xd0a0ff);
          } else if (e.status === 'cure') this.popNumber(e.side, e.idx, 'Cured', 0x80ff9a);
          await this.wait(320);
          break;
        }
        case 'msg':
        case 'fail': {
          await this.labelRead();
          this.message(e.text);
          await this.waitRead(e.text, e.t === 'msg' && e.long);
          this.message('');
          break;
        }
        case 'tide':
          await this.animTide(e);
          break;
        case 'join':
          await this.joinAnim(e.idx, e.hp);
          break;
        case 'guard':
          this.statusIcons('enemy', e.idx);
          await this.wait(120);
          break;
        case 'look':
          this.recolour(e.idx, e.tint);
          break;
        case 'learn':
          this.learn(e.idx, e.element);
          break;
        case 'swallow':
          await this.swallowAnim(e);
          break;
        case 'light':
          this.lightTown();
          break;
        case 'escape':
          if (e.foe) {
            sfx('run');
            this.message(e.foe);
            for (const v of this.enemyViews) this.tweens.add({ targets: v.spr, x: v.spr.x - 180, alpha: 0, duration: 600 });
            await this.wait(1200);
            break;
          }
          sfx('run');
          this.message('Escaped!');
          for (const v of this.heroViews) this.tweens.add({ targets: v.spr, x: v.spr.x + 140, duration: 500 });
          await this.wait(600);
          break;
      }
    }
    await this.labelRead();
    this.message('');
  }

  private async animAct(e: Extract<Ev, { t: 'act' }>) {
    const actor = this.view(e.side, e.idx);
    await this.labelRead();
    this.message(e.label);
    // a boss's move name stays up while the blows land, and long enough to read
    const bossMove = !!e.label && e.side === 'enemy' && this.b.boss;
    if (bossMove) this.labelUntil = this.time.now + LABEL_MS;
    if (e.side === 'hero') {
      const spr = actor.spr as Phaser.GameObjects.Sprite;
      const magic = e.fx !== 'attack' && e.fx !== 'slash' && e.fx !== 'bite' && e.fx !== 'defend' && e.fx !== 'steal' && e.fx !== 'poison';
      spr.setFrame(magic || e.fx === 'item' ? 2 : 1);
      await new Promise<void>((r) => this.tweens.add({ targets: spr, x: actor.homeX - 24, duration: 140, onComplete: () => r() }));
      if (magic) await this.castGlow(spr.x, spr.y - 20, e.fx);
    } else {
      // monsters flash before acting
      const spr = actor.spr;
      for (let k = 0; k < 2; k++) {
        spr.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        await this.wait(60);
        this.woundLook(e.idx);
        await this.wait(60);
      }
      if (e.fx === 'attack' || e.fx === 'bite' || e.fx === 'slash') this.tweens.add({ targets: spr, x: actor.homeX + 16, yoyo: true, duration: 110 });
    }
    if (e.fx !== 'defend') await this.fxOn(e.fx, e.targets, e.side);
    else sfx('buff');
    if (e.side === 'hero') {
      const spr = actor.spr as Phaser.GameObjects.Sprite;
      this.tweens.add({ targets: spr, x: actor.homeX, duration: 140 });
      if (this.shownHp('hero', e.idx) > 0) spr.setFrame(0);
    }
    if (e.label && !bossMove) {
      await this.wait(120);
      this.message('');
    }
  }

  private castGlow(x: number, y: number, fx: Fx | string) {
    const col = this.fxColor(fx);
    const g = this.add.image(x, y, 'glow').setTint(col).setBlendMode(Phaser.BlendModes.ADD).setScale(0.2).setDepth(900);
    return new Promise<void>((r) =>
      this.tweens.add({
        targets: g,
        scale: 1.3,
        alpha: 0,
        duration: 320,
        onComplete: () => {
          g.destroy();
          r();
        },
      }),
    );
  }

  private fxColor(fx: string) {
    return ({ fire: 0xff7030, ice: 0x80e0ff, bolt: 0xfff060, holy: 0xfff8c0, dark: 0xa040ff, heal: 0x80ff9a, buff: 0xffc060, poison: 0xa050e0, sleep: 0x90a0ff, meteor: 0xffd080, smoke: 0xc0c0c0, steal: 0xffe080 } as Record<string, number>)[fx] ?? 0xffffff;
  }

  private async fxOn(fx: Fx | 'attack' | 'item', targets: { side: Unit['side']; idx: number }[], from: Unit['side']) {
    const pts = targets.map((t) => this.center(t.side, t.idx));
    const col = this.fxColor(fx);
    switch (fx) {
      case 'attack':
      case 'slash':
        for (const p of pts) {
          const s = this.add.image(p.x, p.y, 'slash').setDepth(900).setScale(from === 'hero' ? 1.4 : 1.1).setFlipX(from === 'enemy');
          this.tweens.add({ targets: s, alpha: 0, angle: from === 'hero' ? 30 : -30, duration: 220, onComplete: () => s.destroy() });
        }
        sfx(from === 'hero' ? 'hit' : 'enemyHit');
        if (from === 'enemy') this.cameras.main.shake(120, 0.006);
        await this.wait(160);
        break;
      case 'bite':
        for (const p of pts) {
          for (const dy of [-6, 6]) {
            const s = this.add.rectangle(p.x, p.y + dy * 2, 22, 3, 0xffffff).setDepth(900);
            this.tweens.add({ targets: s, y: p.y + dy * 0.3, alpha: 0, duration: 200, onComplete: () => s.destroy() });
          }
        }
        sfx('enemyHit');
        this.cameras.main.shake(140, 0.008);
        await this.wait(180);
        break;
      case 'fire':
        sfx('fire');
        for (const p of pts) this.burst(p.x, p.y + 10, col, 18, { vy: -60, spread: 14, life: 500, tex: 'px', scale: 2 });
        for (const p of pts) this.flashAt(p.x, p.y, col);
        await this.wait(380);
        break;
      case 'ice':
        sfx('ice');
        for (const p of pts) {
          for (let k = 0; k < 4; k++) {
            const s = this.add.image(p.x - 14 + k * 9, p.y - 50, 'iceShard').setDepth(900);
            this.tweens.add({ targets: s, y: p.y - 4 + (k % 2) * 6, duration: 200 + k * 50, onComplete: () => this.tweens.add({ targets: s, alpha: 0, duration: 200, onComplete: () => s.destroy() }) });
          }
          this.flashAt(p.x, p.y, col);
        }
        await this.wait(420);
        break;
      case 'bolt':
        sfx('bolt');
        for (const p of pts) {
          const s = this.add.image(p.x, p.y, 'bolt').setOrigin(0.5, 1).setScale(1, 2.5).setTint(0xfff8a0).setDepth(900).setBlendMode(Phaser.BlendModes.ADD);
          this.tweens.add({ targets: s, alpha: 0, duration: 260, delay: 60, onComplete: () => s.destroy() });
          this.flashAt(p.x, p.y, col);
        }
        this.cameras.main.flash(80, 255, 255, 200);
        await this.wait(360);
        break;
      case 'holy':
        sfx('holy');
        for (const p of pts) {
          const pillar = this.add.rectangle(p.x, 0, 26, this.fieldH * 2, 0xfff8d0, 0.0).setOrigin(0.5, 0).setDepth(900).setBlendMode(Phaser.BlendModes.ADD);
          this.tweens.add({ targets: pillar, fillAlpha: 0.7, yoyo: true, duration: 220, onComplete: () => pillar.destroy() });
          this.burst(p.x, p.y, 0xfff8c0, 12, { vy: -40, spread: 20, life: 600, tex: 'star', scale: 1 });
        }
        await this.wait(460);
        break;
      case 'dark':
        sfx('dark');
        for (const p of pts) {
          for (let k = 0; k < 3; k++) {
            const ring = this.add.image(p.x, p.y, 'glow').setTint(0x8030d0).setScale(1.6).setAlpha(0).setDepth(900);
            this.tweens.add({ targets: ring, scale: 0.1, alpha: 0.9, duration: 300, delay: k * 90, onComplete: () => ring.destroy() });
          }
        }
        await this.wait(480);
        break;
      case 'meteor':
        sfx('bolt');
        for (let k = 0; k < 10; k++) {
          const p = pts[k % Math.max(1, pts.length)] ?? { x: 80, y: 100 };
          const s = this.add.image(p.x + 60, p.y - 120, 'star').setTint(0xffd080).setScale(1.5).setDepth(900).setBlendMode(Phaser.BlendModes.ADD);
          this.tweens.add({ targets: s, x: p.x + Phaser.Math.Between(-12, 12), y: p.y + Phaser.Math.Between(-8, 8), duration: 240, delay: k * 50, onComplete: () => (this.flashAt(s.x, s.y, 0xffc060), s.destroy()) });
        }
        this.cameras.main.shake(500, 0.01);
        await this.wait(800);
        break;
      case 'heal':
      case 'item':
        sfx('heal');
        for (const p of pts) this.burst(p.x, p.y + 14, fx === 'item' ? 0xc0ffe0 : col, 14, { vy: -50, spread: 12, life: 600, tex: 'spark', scale: 1 });
        await this.wait(400);
        break;
      case 'buff':
        sfx('buff');
        for (const p of pts) {
          const ring = this.add.image(p.x, p.y + 16, 'glow').setTint(col).setScale(1.2, 0.4).setDepth(900).setBlendMode(Phaser.BlendModes.ADD);
          this.tweens.add({ targets: ring, y: p.y - 18, alpha: 0, duration: 500, onComplete: () => ring.destroy() });
        }
        await this.wait(420);
        break;
      case 'poison':
        sfx(from === 'hero' ? 'hit' : 'dark');
        for (const p of pts) this.burst(p.x, p.y, col, 10, { vy: -30, spread: 12, life: 500, tex: 'px', scale: 2 });
        await this.wait(300);
        break;
      case 'sleep':
        sfx('ice');
        for (const p of pts) {
          for (let k = 0; k < 3; k++) {
            const z = this.add.bitmapText(p.x + k * 5, p.y, FONT, 'z').setTint(0xa0b0ff).setDepth(900);
            this.tweens.add({ targets: z, y: p.y - 24, x: z.x + 8, alpha: 0, duration: 700, delay: k * 120, onComplete: () => z.destroy() });
          }
        }
        await this.wait(500);
        break;
      case 'steal':
        sfx('cursor');
        for (const p of pts) this.burst(p.x, p.y, 0xffe080, 6, { vy: -20, spread: 8, life: 300, tex: 'spark', scale: 1 });
        await this.wait(300);
        break;
      case 'smoke':
        sfx('run');
        for (const v of this.heroViews) this.burst(v.spr.x, v.spr.y - 10, 0xc0c0c8, 8, { vy: -20, spread: 18, life: 600, tex: 'glow', scale: 0.4 });
        await this.wait(300);
        break;
    }
  }

  private flashAt(x: number, y: number, col: number) {
    const g = this.add.image(x, y, 'glow').setTint(col).setBlendMode(Phaser.BlendModes.ADD).setScale(0.6).setDepth(899);
    this.tweens.add({ targets: g, scale: 1.6, alpha: 0, duration: 350, onComplete: () => g.destroy() });
  }

  private burst(x: number, y: number, col: number, n: number, o: { vy: number; spread: number; life: number; tex: string; scale: number }) {
    for (let i = 0; i < n; i++) {
      const p = this.add
        .image(x + Phaser.Math.Between(-o.spread, o.spread), y + Phaser.Math.Between(-6, 6), o.tex)
        .setTint(col)
        .setScale(o.scale)
        .setDepth(900)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: p,
        y: p.y + o.vy * (0.6 + Math.random() * 0.8),
        x: p.x + Phaser.Math.Between(-8, 8),
        alpha: 0,
        duration: o.life * (0.6 + Math.random() * 0.6),
        delay: Math.random() * 120,
        onComplete: () => p.destroy(),
      });
    }
  }

  private popNumber(side: Unit['side'], idx: number, text: string, color: number, sub?: string) {
    const c = this.center(side, idx);
    const v = this.view(side, idx);
    // numbers are twice as big as words, over the top of whoever it is
    const big = /^\d+$/.test(text);
    const top = Math.max(big ? 52 : 44, Math.round(v.spr.y - v.spr.displayHeight + 4));
    const t = outlined(this, c.x, top, text, color, big ? 2 : 1);
    this.tweens.add({ targets: t, y: top - 12, duration: 160, ease: 'Quad.out', yoyo: true, onComplete: () => this.tweens.add({ targets: t, alpha: 0, delay: 380, duration: 200, onComplete: () => t.destroy() }) });
    if (sub) {
      const s = outlined(this, c.x, top - 18, sub, sub === 'Weak!' || sub === 'Critical!' ? 0xffd040 : 0xa0a8c0, 1);
      this.tweens.add({ targets: s, y: top - 28, alpha: 0, delay: 300, duration: 500, onComplete: () => s.destroy() });
    }
  }

  /** A foe that has lost half or three quarters of its HP droops, breathes faster and loses its colour. */
  private woundLook(idx: number) {
    const v = this.enemyViews[idx];
    const w = wounds(this.shownHp('enemy', idx), this.b.enemies[idx].mhp);
    v.spr.setTint(WOUND_TINT[w]).setTintMode(Phaser.TintModes.MULTIPLY);
    if (w === (v.wounds ?? 0)) return;
    v.wounds = w;
    this.breathe(v, idx, w);
  }
  private breathe(v: View, idx: number, w: 0 | 1 | 2) {
    v.bob?.remove();
    const low = v.scale * (1 - w * 0.045);
    v.spr.setScale(v.scale, low);
    v.bob = this.tweens.add({ targets: v.spr, scaleY: low + v.scale * 0.04, yoyo: true, repeat: -1, duration: (700 + idx * 90) / (1 + w * 0.6), ease: 'Sine.inOut' });
  }

  private hurtAnim(side: Unit['side'], idx: number, crit: boolean) {
    const v = this.view(side, idx);
    if (side === 'hero') {
      const spr = v.spr as Phaser.GameObjects.Sprite;
      spr.setFrame(3);
      this.tweens.add({ targets: spr, x: v.homeX + 6, yoyo: true, duration: 60, repeat: 1, onComplete: () => this.shownHp('hero', idx) > 0 && spr.setFrame(0) });
    } else {
      v.spr.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      this.time.delayedCall(70, () => this.woundLook(idx));
      this.tweens.add({ targets: v.spr, x: v.homeX - 4, yoyo: true, duration: 50, repeat: 2 });
    }
    if (crit) this.cameras.main.shake(180, 0.012);
  }

  private async koAnim(side: Unit['side'], idx: number) {
    const v = this.view(side, idx);
    this.setShown(side, idx, { status: {} });
    if (side === 'hero') {
      sfx('ko');
      (v.spr as Phaser.GameObjects.Sprite).setFrame(4);
      this.statusIcons(side, idx);
      this.refreshPanel();
      await this.wait(300);
      return;
    }
    sfx('ko');
    const spr = v.spr;
    this.tweens.killTweensOf(spr);
    spr.setTint(0xff4060).setTintMode(Phaser.TintModes.FILL);
    this.burst(spr.x, spr.y - spr.displayHeight / 2, 0xffa0c0, 16, { vy: -30, spread: spr.displayWidth / 2, life: 500, tex: 'px', scale: 2 });
    await new Promise<void>((r) => this.tweens.add({ targets: spr, alpha: 0, scaleY: v.scale * 0.2, duration: 380, onComplete: () => r() }));
    spr.setVisible(false);
    this.clearIcons(v);
    this.refreshPanel();
  }

  /** A hero is drawn into a boss's jaws, or thrown clear of them. */
  private async swallowAnim(e: Extract<Ev, { t: 'swallow' }>) {
    const v = this.heroViews[e.idx];
    const at = this.center('enemy', e.by);
    this.tweens.killTweensOf(v.spr);
    sfx(e.on ? 'dark' : 'holy');
    this.cameras.main.shake(220, 0.01);
    if (e.on) await new Promise<void>((r) => this.tweens.add({ targets: v.spr, x: at.x, y: at.y + 10, scale: 0.4, alpha: 0, duration: 420, ease: 'Quad.in', onComplete: () => r() }));
    else {
      const down = this.shownHp('hero', e.idx) <= 0;
      (v.spr as Phaser.GameObjects.Sprite).setFrame(down ? 4 : 0);
      await new Promise<void>((r) => this.tweens.add({ targets: v.spr, x: v.homeX, y: v.homeY, scale: v.scale, alpha: 1, duration: 360, ease: 'Quad.out', onComplete: () => r() }));
    }
    this.gone[e.idx] = e.on;
    this.statusIcons('hero', e.idx);
    this.statusIcons('enemy', e.by);
    this.refreshPanel();
  }

  /** Another town's lamps come on along the horizon. */
  private lightTown(quiet = false) {
    const W = this.scale.gameSize.width;
    const n = this.townLights++;
    // outward from the middle, so the row stays even however many there are
    const x = Math.round(W / 2 + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * (W / 12));
    // in an arc over the foe, like lamps on a hill seen from the bottom of the well
    const y = Math.round(this.fieldH * 0.27 + Math.ceil(n / 2) ** 2 * 1.2);
    if (!quiet) sfx('holy');
    const halo = this.add.image(x, y, 'glow').setTint(0xffc860).setBlendMode(Phaser.BlendModes.ADD).setDepth(-60).setScale(0.1).setAlpha(0.9);
    this.tweens.add({ targets: halo, scale: 0.8, duration: 600, ease: 'Quad.out', onComplete: () => this.tweens.add({ targets: halo, alpha: 0.55, yoyo: true, repeat: -1, duration: 1100 }) });
    for (const dx of [-5, -1, 3]) this.add.rectangle(x + dx, y - (dx === -1 ? 3 : 1), 2, 2, 0xfff0b0).setDepth(-59);
  }

  /** A helper steps in, or a fallen twin gets back up. */
  private async joinAnim(idx: number, hp: number) {
    const v = this.enemyViews[idx];
    this.tweens.killTweensOf(v.spr);
    v.spr.setPosition(v.homeX - 60, v.homeY).setScale(v.scale).setAlpha(0).clearTint().setVisible(true);
    this.setShown('enemy', idx, { hp });
    sfx('encounter');
    await new Promise<void>((r) => this.tweens.add({ targets: v.spr, x: v.homeX, alpha: 1, duration: 320, ease: 'Quad.out', onComplete: () => r() }));
    v.wounds = undefined;
    this.breathe(v, idx, 0);
    this.woundLook(idx);
    this.statusIcons('enemy', idx);
    this.refreshPanel();
  }

  private clearIcons(v: View) {
    for (const o of [...v.icons, ...v.counts]) o.destroy();
    v.icons = [];
    v.counts = [];
  }

  private allStatusIcons() {
    this.b.heroes.forEach((_, i) => this.statusIcons('hero', i));
    this.b.enemies.forEach((u, i) => u.hp > 0 && this.statusIcons('enemy', i));
  }

  private statusIcons(side: Unit['side'], idx: number) {
    const v = this.view(side, idx);
    const u = side === 'hero' ? this.b.heroes[idx] : this.b.enemies[idx];
    this.clearIcons(v);
    if (this.shownHp(side, idx) <= 0) {
      v.aura?.destroy();
      v.aura = undefined;
      return;
    }
    const st = this.shown[side][idx]?.status ?? u.status;
    const keys: string[] = (['bound', 'marked', 'doom', 'poison', 'sleep', 'atkUp', 'frostUp', 'defUp'] as const).filter((k) => st[k] && !(k === 'defUp' && st.frostUp));
    // a boss winding up a big attack: time to Defend
    if (u.charging || mechBrace(u)) keys.unshift('charge');
    // chapter 7 guards: a glass shell, or a stance that throws blows or spells back
    if (u.stance) keys.unshift(u.stance === 'blades' ? 'blades' : 'mirror');
    if (u.shell) keys.unshift('shell');
    // chapter 8: a barrier to break before it bursts (bossmech.ts)
    if (u.m?.barrier) keys.unshift('barrier');
    // chapter 9: a clock running backward, an echo about to answer
    if (u.m?.rewind) keys.unshift('rewind');
    if (u.m?.echo) keys.unshift('echo');
    // chapter 10: how many eyes are open, and someone in its jaws
    if (u.m?.eyes) keys.unshift('eyes');
    if (u.m?.gulp) keys.unshift('swallow');
    sawIcons(game(), this.gone[idx] && side === 'hero' ? ['inside'] : keys);
    const big = (k: string) => k === 'charge' || k === 'shell' || k === 'barrier' || k === 'blades' || k === 'mirror' || k === 'rewind' || k === 'echo' || k === 'swallow';
    const count = (x: number, y: number, scale: number, depth: number, n = st.doom) =>
      v.counts.push(this.add.bitmapText(x, y, FONT, `${n}`).setOrigin(1, 0.5).setScale(scale).setTint(COLORS.gold).setDepth(depth));
    const top = v.homeY - v.spr.height * v.scale;
    if (side === 'enemy') {
      // a centred row over the monster's head
      const y = Math.max(34, Math.round(top - 12));
      const x0 = Math.round(v.homeX - ((keys.length - 1) * ICON_STEP) / 2);
      keys.forEach((k, j) => {
        const ic = this.add.image(x0 + j * ICON_STEP, y, `st_${k}`).setScale(2).setDepth(960);
        // the wind-up warning pulses, so it's hard to miss
        if (k === 'charge') this.tweens.add({ targets: ic, scale: 2.6, yoyo: true, repeat: -1, duration: 260 });
        else if (big(k)) this.tweens.add({ targets: ic, alpha: 0.6, yoyo: true, repeat: -1, duration: 420 });
        v.icons.push(ic);
        if (k === 'doom') count(ic.x - 10, y, 2, 961);
        if (k === 'eyes') count(ic.x - 10, y, 2, 961, u.m!.eyes);
      });
      return;
    }
    // heroes stand one above the other, so theirs go down the side facing the foe (over the head they'd sit on
    // the next hero's feet), and again under the name in the party window
    if (this.gone[idx]) keys.splice(0, keys.length, 'inside');
    const perCol = v.scale >= 3 ? 3 : 2;
    const row = this.statusRows[idx];
    let px = row.name.x;
    const under = this.statusBox.step >= 18;
    if (!under) px += row.name.width + 3;
    keys.forEach((k, j) => {
      // one column is all that fits before the foe; the window lists the rest
      if (j < perCol && k !== 'inside') {
        const x = v.homeX - 30;
        const y = v.homeY - (perCol - j - 0.5) * ICON_STEP;
        v.icons.push(this.add.image(x, y, `st_${k}`).setScale(2).setDepth(960));
        if (k === 'doom') count(x - 10, y, 2, 961);
      }
      // a short window has room beside the name for the first one only
      if (!under && j > 0) return;
      const py = row.name.y + (under ? 9 : -1);
      v.icons.push(this.add.image(px, py, `st_${k}`).setOrigin(0, 0).setDepth(DEPTH_UI - 9));
      px += 10;
      if (k === 'doom') {
        count(px + 6, py + 5, 1, DEPTH_UI - 9);
        px += 8;
      }
    });
  }

  // ------------------------------------------------------------------ the end

  private async finish() {
    this.autoBtn.setVisible(false);
    const st = game();
    syncHeroes(this.b);
    const r = this.b.over!;
    // fainted heroes get back up with 1 HP after a won or fled battle
    const up = () => st.party.forEach((h) => (h.hp = Math.max(1, h.hp)));
    if (r === 'win' && this.data0.onward) {
      takeStolen(this.b).forEach((d) => addItem(st, d, 1));
      up();
      this.data0.won?.();
      await this.wait(900);
    } else if (r === 'win') {
      playMusic('victory');
      this.heroViews.forEach((v, i) => {
        if (this.b.heroes[i].hp <= 0) return;
        const spr = v.spr as Phaser.GameObjects.Sprite;
        spr.setFrame(2);
        this.tweens.add({ targets: spr, y: v.homeY - 6, yoyo: true, repeat: 3, duration: 180 });
      });
      const rw = rewards(this.b);
      const won = winResults(st, { ...rw, drops: [...rw.drops, ...takeStolen(this.b)] });
      up();
      this.data0.won?.();
      await this.wait(450);
      if (anyLevel(won)) sfx('levelup');
      await showResults(this.ui, won);
    } else if (r === 'lose' && this.data0.loseOk) {
      await this.wait(600);
    } else if (r === 'lose') {
      playMusic('gameover');
      await this.wait(600);
      await this.ui.say('The party has fallen...');
    } else {
      takeStolen(this.b).forEach((d) => addItem(st, d, 1));
    }
    if (r !== 'lose' || this.data0.loseOk) up();
    this.cameras.main.fadeOut(300, 0, 0, 0);
    await this.wait(320);
    if (r !== 'lose' && this.prevMusic) playMusic(this.prevMusic);
    const done = this.data0.onDone;
    this.scene.stop();
    done(r);
  }
}
