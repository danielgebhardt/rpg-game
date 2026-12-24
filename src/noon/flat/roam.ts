/**
 * Walking about in the 2D look: tap-to-walk, a drag joystick and keys, as in the first game. Foes are out in the open: they
 * wander near their place, give chase when they see you, and a touch starts the fight. The same rules as the HD-2D look's
 * roam.ts (experiments/long-noon/src); how maps are dressed is in places.ts, and story lives elsewhere.
 */
import Phaser from 'phaser';
import { T, TILE_COLS } from '../../art/tiles';
import type { Dir, MapDef } from '../../data/maps';
import { FONT, textWidth } from '../../engine/textures';
import { playMusic, sfx, unlockAudio } from '../../game/audio';
import { safeInsets } from '../../game/platform';
import { settings } from '../../game/session';
import { TILESET } from '../../game/scenes/BootScene';
import { Minimap, type MapMark } from '../../ui/minimap';
import { DEPTH_UI, UI } from '../../ui/ui';
import { areaExits, areaName, exitGroups, fillerFor, roomName, sideDoors, type Cell, type ExitDir, type ExitGroup } from '../../world/legend';
import { findPath } from '../../world/path';
import type { FoeSpot, NoonMap } from '../data/maps';
import { NOON_MAPS } from '../data/world';
import { FOES, TROOPS } from '../data/foes';
import { outclassed, pay, playScene, takeChest } from '../playing';
import { startBattle, type Battle } from '../rules/battle';
import { has, set } from '../rules/state';
import { autosaveNews } from '../save';
import { noon, remember, tick } from '../session';
import { boardCalls, boardsOf } from '../story/boards';
import { SCRIPTS } from '../story/scripts';
import { talksFor } from '../story/talks';
import type { Ctx } from '../story/ctx';
import type { Ground } from './backdrop';
import { campMenu, fieldMenu, shop } from './menus';
import { dress, FILL, LIGHTS, LIGHTS_IN, nightX, washOf } from './places';
import { rollCredits } from './credits';
import { bigThings } from './scenery';
import { Strip } from './strip';
import { foe, person, picture } from './tex';
import { FIRST, skinned } from './tiles';

const STEP = 165;
const D: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const DIRS = Object.keys(D) as Dir[];
const FRAME: Record<Dir, number> = { down: 0, up: 3, right: 6, left: 6 };
const MARK = DEPTH_UI - 90;
type P = { x: number; y: number };

interface Walker extends P { spr: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Image; dir: Dir; stride: number; bias: number; /** hangs in the air */ lofty?: boolean }
interface Person extends Walker { def: NoonMap['npcs'][number]; home: P; next: number; moving: boolean }
interface Beast extends Walker { spot: FoeSpot; next: number; moving: boolean; chasing: boolean; stunned: number; gone: boolean; alert?: Phaser.GameObjects.BitmapText }

export interface RoamData { map?: string; x?: number; y?: number; dir?: Dir; then?: string }

export class RoamScene extends Phaser.Scene {
  ui!: UI;
  map!: NoonMap;
  private cells: Cell[][] = [];
  private ground!: Phaser.Tilemaps.TilemapLayer;
  private objects!: Phaser.Tilemaps.TilemapLayer;
  private me!: Walker;
  private band: Walker[] = [];
  private trail: (P & { dir: Dir })[] = [];
  private people: Person[] = [];
  beasts: Beast[] = [];
  private path: P[] = [];
  private goal: P | null = null;
  /** where the last tap was meant to lead: a place, or somebody who may walk off meanwhile */
  private aim: (P & { who?: Person; tries: number }) | null = null;
  private moving = false;
  busy = false;
  private marker!: Phaser.GameObjects.Image;
  private menuBtn!: Phaser.GameObjects.Image;
  private strip!: Strip;
  mini!: Minimap;
  /** a "!" over each campfire and notice board, shown while something waits there */
  private calls: { mark: Phaser.GameObjects.Image; board?: string }[] = [];
  private hudOff = 0;
  private dark?: Phaser.GameObjects.Container;
  private wash!: Phaser.GameObjects.Rectangle;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private joy: { id: number; ox: number; oy: number; on: boolean; dir: Dir | null; ring: Phaser.GameObjects.Image; knob: Phaser.GameObjects.Image } | null = null;
  /** everything that is drawn from flags, and torn down when they change */
  private props: Phaser.GameObjects.GameObject[] = [];
  private builtFor = '';
  private curtain?: Phaser.GameObjects.Rectangle;
  /** counts maps entered: a script begun on another map no longer decides who may move */
  private visit = 0;
  private exits: ExitGroup[] = [];
  private signs = new Map<string, { to: string; dir: ExitDir }>();
  private tick = 0;
  private frame = 0;

  constructor() {
    super('noonroam');
  }

  create(data: RoamData) {
    const st = noon();
    if (data.map) Object.assign(st, { map: data.map, x: data.x ?? st.x, y: data.y ?? st.y, dir: data.dir ?? st.dir, then: data.then, fought: undefined });
    // Phaser reuses this object on every map change
    Object.assign(this, { busy: false, moving: false, path: [], goal: null, aim: null, joy: null, hudOff: 0, band: [], trail: [], people: [], beasts: [], dark: undefined, tick: 0, props: [], builtFor: '', curtain: undefined });
    this.visit++;
    this.ui = new UI(this);
    this.map = NOON_MAPS[st.map];
    this.cameras.main.setRoundPixels(true);
    this.build();
    this.headStart();
    this.hud();
    this.controls();
    const resize = () => {
      this.cameras.main.setSize(this.scale.gameSize.width, this.scale.gameSize.height);
      this.camera();
      this.layoutHud();
    };
    const wake = () => {
      this.dropJoy();
      this.cameras.main.fadeIn(250, 0, 0, 0);
      playMusic(this.map.music);
      this.refresh();
    };
    const hidden = () => document.hidden && this.scene.isActive() && !this.busy && !this.moving && this.keepGame();
    document.addEventListener('visibilitychange', hidden);
    this.scale.on('resize', resize);
    this.events.on('wake', wake);
    this.events.once('shutdown', () => {
      document.removeEventListener('visibilitychange', hidden);
      this.scale.off('resize', resize);
      this.events.off('wake', wake);
    });
    (window as unknown as { __rpg: Record<string, unknown> }).__rpg.world = this;
    playMusic(this.map.music);
    const first = !has(st, 'started');
    if (first) void this.fade(true, 0);
    else {
      this.cameras.main.fadeIn(300, 0, 0, 0);
      this.keepGame();
    }
    const scene = st.then ?? (first ? 'intro' : this.map.arrive?.find((a) => (!a.unless || !has(st, a.unless)) && (!a.if || has(st, a.if)))?.script);
    if (scene) void this.run(scene);
  }

  // ------------------------------------------------------------------ the map

  /** the number of a tile, in this map's own look */
  private tile(name: string) {
    return skinned(this.map.skin, name) ?? TILESET.index[name] ?? 0;
  }

  /** the map as src/world wants it: people here have looks of their own, which it never asks about */
  private get plain() {
    return this.map as unknown as MapDef;
  }

  private build() {
    const st = noon();
    const m = this.map;
    this.ground = this.objects = undefined as never;
    this.lay();
    this.people = m.npcs.map((def) => ({ ...this.walker(person(this, def.look), def.x, def.y, def.dir ?? 'down'), def, home: { x: def.x, y: def.y }, next: this.time.now + 1000 + Math.random() * 2500, moving: false }));
    this.beasts = (m.foes ?? []).map((spot) => {
      const lead = TROOPS[spot.troop][0];
      const w = this.walker(foe(this, lead), spot.x, spot.y, 'down');
      const max = spot.still ? 60 : 26;
      w.spr.setScale(Math.min(1, max / Math.max(w.spr.width, w.spr.height)));
      w.lofty = !!FOES[lead].lofty;
      if (spot.still) this.tweens.add({ targets: w.spr, scaleY: w.spr.scaleY * 1.04, yoyo: true, repeat: -1, duration: 800, ease: 'Sine.inOut' });
      return { ...w, spot, next: this.time.now + 600 + Math.random() * 1200, moving: false, chasing: false, stunned: 0, gone: false };
    });
    this.me = this.walker(person(this, st.party[0].id), st.x, st.y, st.dir);
    this.me.bias = 0.4;
    this.sync(this.me);
    this.marker = this.add.image(0, 0, 'marker').setVisible(false).setDepth(-4).setAlpha(0.8);
    if (m.dark) this.blackout();
    this.wash = this.add.rectangle(0, 0, 8000, 8000, 0, 0).setScrollFactor(0).setDepth(DEPTH_UI - 100);
    this.refresh();
    this.camera();
  }

  /** The flags that change how this map is drawn. */
  private flagKey() {
    const on = (f?: string) => (f && has(noon(), f) ? 1 : 0);
    const m = this.map;
    const big = m.id === 'darkcoast' ? ['beat_lure', 'beat_dark', 'ch8_done'] : m.id === 'avenue' ? ['ch7_done'] : [];
    const sets = [...big, 'ch10_done', 'stop4', 'hr_evening', 'hr_night', ...(m.gates ?? []).map((g) => g.flag), ...(m.levers ?? []).map((l) => l.flag), ...(m.objects ?? []).map((o) => o.emptyIf), ...m.warps.map((w) => w.showIf)];
    return sets.map(on).join('');
  }

  /** Lays the map's tiles, lights and signs the way the flags say. */
  private lay() {
    const st = noon();
    const m = this.map;
    const flags = new Set(st.flags);
    const H = m.rows.length;
    const W = m.rows[0].length;
    this.builtFor = this.flagKey();
    for (const p of this.props) {
      this.tweens.killTweensOf(p);
      p.destroy();
    }
    this.props = [];
    this.cells = dress(m, st.flags);
    this.exits = [...exitGroups(this.plain, flags)];
    this.signs.clear();
    const areas = areaExits(this.plain, flags);
    this.exits.push(...areas);
    for (const a of areas) if (a.sign) {
      this.cells[a.sign.y][a.sign.x].obj = 'sign';
      this.signs.set(`${a.sign.x},${a.sign.y}`, a);
    }
    const ground = this.cells.map((r) => r.map((c) => this.tile(c.base)));
    const objs = this.cells.map((r, y) => r.map((c, x) => (c.obj && !m.objects?.some((o) => o.x === x && o.y === y && o.emptyIf && flags.has(o.emptyIf)) ? this.tile(c.obj) : -1)));
    for (const g of this.exits) for (const c of g.cells) {
      // floor runs on through the wall past a way out
      if (m.rows[c.y][c.x] !== 'X') continue;
      const [dx, dy] = D[g.dir];
      for (let x = c.x + dx, y = c.y + dy; x >= 0 && y >= 0 && x < W && y < H; x += dx, y += dy) ground[y][x] = this.tile(this.cells[c.y][c.x].base);
    }
    for (const c of m.chests) objs[c.y][c.x] = this.tile(has(st, `chest:${c.id}`) ? 'chestOpen' : 'chest');
    this.ground = this.layer(ground, -10);
    this.objects = this.layer(objs, -5);
    this.filler(W, H);
    if (m.sea) this.hulls();
    else this.edges();
    for (const b of bigThings(m, st.flags)) {
      const s = this.keep(this.add.image(b.x * T, b.y * T, picture(this, b.key, b.draw)).setOrigin(0.5, 1).setDepth(b.y * T - 1));
      if (b.bob) this.tweens.add({ targets: s, y: s.y + 2, yoyo: true, repeat: -1, duration: 1700, ease: 'Sine.inOut' });
      if (b.glow) this.lightAt(b.x * T, b.y * T - s.height / 2, b.glow.tint, b.glow.size, b.glow.alpha);
    }
    this.lightUp();
    this.exits.forEach((g) => this.markExit(g));
    areas.forEach((a) => a.sign && this.plate(a.sign, a.cells[0], a.dir, areaName(NOON_MAPS[a.to] as unknown as MapDef)));
    for (const d of sideDoors(this.plain, flags)) {
      this.markExit({ cells: [{ x: d.x, y: d.y }], dir: 'up' } as ExitGroup);
      this.label(roomName(NOON_MAPS[d.to] as unknown as MapDef), d.x * T + 8, d.y * T - 14);
    }
    const call = (x: number, y: number, board?: string) => {
      const mark = this.keep(this.add.image(x * T + 8, y * T - 1, 'boardCall').setOrigin(0.5, 1).setDepth(MARK + 1));
      this.tweens.add({ targets: mark, y: mark.y - 3, yoyo: true, repeat: -1, duration: 500, ease: 'Sine.inOut' });
      return { mark, board };
    };
    this.calls = [...(m.objects ?? []).filter((o) => o.script === 'campfire').map((o) => call(o.x, o.y)), ...boardsOf(m).map((b) => call(b.x, b.y, b.board))];
    this.mini?.enter(this.plain, this.cells);
    const night = nightX(m, st.flags);
    if (night !== undefined) {
      // the line runs on past the map's edges, and is soft for a tile either side
      const g = this.keep(this.add.graphics().setDepth(DEPTH_UI - 101));
      for (let i = 0; i < 6; i++) g.fillStyle(0x0a0c38, 0.1).fillRect(night * T - 12 + i * 5, -2000, 8000, 6000);
    }
  }

  private keep<O extends Phaser.GameObjects.GameObject>(o: O): O {
    this.props.push(o);
    return o;
  }

  private layer(data: number[][], depth: number, x = 0, y = 0) {
    const tm = this.make.tilemap({ data, tileWidth: T, tileHeight: T });
    const l = tm.createLayer(0, [tm.addTilesetImage('tiles', 'tiles', T, T, 0, 0, 0)!, tm.addTilesetImage('noontiles', 'noontiles', T, T, 0, 0, FIRST)!], x, y) as Phaser.Tilemaps.TilemapLayer;
    return this.keep(l.setDepth(depth));
  }

  /** Under the edge of a floor that has nothing below it: its side, going down into the dark. */
  private edges() {
    const side = { cloud: 0xb8c4e4, sky: 0x9c7c50, works: 0x5a3c34, moon: 0x8c94c4 }[this.map.skin as string] ?? 0x4c4454;
    const g = this.keep(this.add.graphics().setDepth(-9));
    this.cells.forEach((r, y) => r.forEach((c, x) => {
      const up = this.cells[y - 1]?.[x];
      if (c.base !== 'gap' || !up || up.base === 'gap' || (up.solid && !up.obj)) return;
      for (const [from, h, a] of [[0, 8, 0.9], [8, 4, 0.5], [12, 3, 0.25]]) g.fillStyle(side, a).fillRect(x * T, y * T + from, T, h);
      g.fillStyle(0xffffff, 0.35).fillRect(x * T, y * T, T, 1);
    }));
  }

  /** The sides of ships, under every plank with water below it. */
  private hulls() {
    const g = this.keep(this.add.graphics().setDepth(-9));
    this.cells.forEach((r, y) => r.forEach((c, x) => {
      const under = this.cells[y + 1]?.[x];
      if (c.base === 'water' || under?.base !== 'water' || this.map.gates?.some((q) => q.x === x && q.y === y)) return;
      g.fillStyle(0x4a2c1c, 1).fillRect(x * T, (y + 1) * T, T, 9).fillStyle(0x6e4428, 1).fillRect(x * T, (y + 1) * T, T, 2).fillStyle(0x2c1a14, 1).fillRect(x * T, (y + 1) * T + 5, T, 1);
      g.fillStyle(0x9ac0f0, 0.5).fillRect(x * T + ((x * 5) % 7), (y + 1) * T + 10, 8, 1);
    }));
  }

  private filler(W: number, H: number) {
    const f = this.map.sea ? { base: 'water', obj: undefined } : ((this.map.kind !== 'interior' && FILL[this.map.skin!]) || fillerFor(this.map.kind, this.map.theme));
    if (!f) return;
    const pad = Math.ceil(Math.max(this.scale.gameSize.width, this.scale.gameSize.height) / T / 2) + 2;
    const g: number[][] = [];
    const o: number[][] = [];
    for (let y = -pad; y < H + pad; y++) {
      g.push([]);
      o.push([]);
      for (let x = -pad; x < W + pad; x++) {
        const inside = x >= 0 && y >= 0 && x < W && y < H;
        // whatever is at the edge carries on outward: sea stays sea, roads run on, woods stay woods
        const e = this.cells[Math.max(0, Math.min(H - 1, y))][Math.max(0, Math.min(W - 1, x))];
        const run = this.map.kind === 'town' && (e.base === 'water' || e.base === 'river' || e.base === 'gap' || !e.solid);
        g.at(-1)!.push(inside ? -1 : this.tile(run ? e.base : f.base));
        o.at(-1)!.push(inside || run || !f.obj ? -1 : this.tile(f.obj));
      }
    }
    this.layer(g, -12, -pad * T, -pad * T);
    this.layer(o, -11, -pad * T, -pad * T);
  }

  /** Pitch dark but for a circle round the party. */
  private blackout() {
    const R = 2.4 * 128;
    const img = this.add.image(0, 0, 'darkness').setScale(2.4);
    const box = (x: number, y: number, w: number, h: number) => this.add.rectangle(x, y, w, h, 0x000008, 0.94);
    this.dark = this.add.container(0, 0, [img, box(-R - 1000, 0, 2000, 4000), box(R + 1000, 0, 2000, 4000), box(0, -R - 1000, R * 2, 2000), box(0, R + 1000, R * 2, 2000)]).setDepth(500);
  }

  private lightAt(x: number, y: number, tint: number, size: number, alpha: number) {
    // over the wash of night, so lamps still shine through it
    const g = this.keep(this.add.image(x, y, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(tint).setAlpha(alpha).setScale(size).setDepth(DEPTH_UI - 99));
    this.tweens.add({ targets: g, alpha: alpha * 0.65, yoyo: true, repeat: -1, duration: 700 + Math.random() * 400 });
  }
  private lightUp() {
    const own = LIGHTS_IN[this.map.skin!] ?? {};
    const dim = this.map.dark || washOf(this.map, noon().flags)[1] > 0.25;
    this.cells.forEach((r, y) => r.forEach((c, x) => {
      const l = c.obj && (own[c.obj] !== undefined ? own[c.obj] : LIGHTS[c.obj]);
      if (l) this.lightAt(x * T + 8, y * T + 6, l.tint, l.size, dim || c.obj === 'biglamp' ? 0.75 : 0.4);
    }));
  }

  private markExit(g: ExitGroup) {
    const [dx, dy] = D[g.dir];
    const x = (g.cells.reduce((a, c) => a + c.x, 0) / g.cells.length) * T + 8;
    const y = (g.cells.reduce((a, c) => a + c.y, 0) / g.cells.length) * T + 8;
    const n = 0.45 + g.cells.length * 0.3;
    const glow = this.keep(this.add.image(x + dx * 8, y + dy * 8, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffe8b0).setScale(dx ? 0.7 : n, dy ? 0.7 : n).setAlpha(0.7).setDepth(MARK));
    this.tweens.add({ targets: glow, alpha: 0.35, yoyo: true, repeat: -1, duration: 1100, ease: 'Sine.inOut' });
    const arrow = this.keep(this.add.image(x - dx * 2, y - dy * 2, 'exitArrow').setAngle({ down: 0, up: 180, left: 90, right: -90 }[g.dir]).setDepth(MARK + 1));
    this.tweens.add({ targets: arrow, x: arrow.x + dx * 3, y: arrow.y + dy * 3, yoyo: true, repeat: -1, duration: 500, ease: 'Sine.inOut' });
  }

  private plate(at: P, road: P, dir: ExitDir, name: string) {
    const w = textWidth(name);
    const upright = dir === 'up' || dir === 'down';
    this.label(name, upright ? (at.x < road.x ? at.x * T - w / 2 - 3 : (at.x + 1) * T + w / 2 + 3) : at.x * T + 8, upright ? at.y * T + 2 : at.y * T - 10);
  }
  /** A name on a little board, kept inside the map. */
  private label(name: string, cx: number, y: number) {
    const t = this.keep(this.add.bitmapText(0, 0, FONT, name).setDepth(MARK + 3).setTint(0xfff2c8));
    const x = Math.round(Math.max(1, Math.min(this.map.rows[0].length * T - t.width - 7, cx - t.width / 2 - 3)));
    t.setPosition(x + 3, y + 1);
    this.keep(this.add.rectangle(x, y, t.width + 6, t.height + 2, 0x2a1c10, 0.8).setOrigin(0).setDepth(MARK + 2));
  }

  private camera() {
    const cam = this.cameras.main;
    const mw = this.map.rows[0].length * T;
    const mh = this.map.rows.length * T;
    const { width: w, height: h } = this.scale.gameSize;
    cam.setBounds(Math.floor(Math.min(0, (mw - w) / 2)), Math.floor(Math.min(0, (mh - h) / 2)), Math.max(mw, w), Math.max(mh, h));
    cam.startFollow(this.me.spr, true, 1, 1, 0, 10);
  }

  // ------------------------------------------------------------------ who is where

  private walker(key: string, x: number, y: number, dir: Dir): Walker {
    const w: Walker = { spr: this.add.sprite(0, 0, key, 0).setOrigin(0.5, 1), shadow: this.add.image(0, 0, 'shadow').setAlpha(0.3), x, y, dir, stride: 0, bias: 0 };
    this.put(w);
    return w;
  }
  private put(w: Walker) {
    w.spr.setPosition(w.x * T + 8, w.y * T + 16);
    this.stand(w, 0);
    this.sync(w);
  }
  private sync(w: Walker) {
    w.spr.setDepth(w.spr.y + w.bias);
    w.shadow.setPosition(w.spr.x, w.spr.y - 1).setDepth(w.spr.y - 0.5).setVisible(w.spr.visible);
    // things that fly keep clear of their shadow
    if (w.lofty) w.spr.setOrigin(0.5, 1 + 7 / w.spr.displayHeight);
  }
  private stand(w: Walker, phase: number) {
    if (w.spr.texture.key.startsWith('foe_')) w.spr.setFlipX(w.dir === 'left');
    else if (w.spr.texture.frameTotal > 2) w.spr.setFrame(FRAME[w.dir] + phase).setFlipX(w.dir === 'left');
  }
  private slide(w: Walker, ms: number, done?: () => void) {
    this.stand(w, 1 + (++w.stride % 2));
    this.tweens.add({
      targets: w.spr, x: w.x * T + 8, y: w.y * T + 16, duration: ms,
      onUpdate: (t) => {
        this.sync(w);
        if (t.progress > 0.5) this.stand(w, 0);
      },
      onComplete: () => {
        this.stand(w, 0);
        this.sync(w);
        done?.();
      },
    });
  }

  /** Redraws whatever flags may have changed: gates, people, foes, the party. */
  refresh() {
    const st = noon();
    if (this.builtFor !== this.flagKey()) this.lay();
    const on = (o: { showIf?: string; hideIf?: string }) => (!o.showIf || has(st, o.showIf)) && (!o.hideIf || !has(st, o.hideIf));
    const talk = talksFor(st).length > 0;
    for (const c of this.calls) c.mark.setVisible(c.board ? boardCalls(st, c.board) : talk);
    for (const n of this.people) n.shadow.setVisible(n.spr.setVisible(on(n.def)).visible);
    for (const b of this.beasts) b.shadow.setVisible(b.spr.setVisible(on(b.spot) && !b.gone).visible);
    const [tint, alpha] = washOf(this.map, st.flags);
    this.wash.setFillStyle(tint, alpha);
    this.me.spr.setTexture(person(this, st.party[0].id));
    this.stand(this.me, 0);
    const want = st.party.slice(1);
    while (this.band.length > want.length) {
      const w = this.band.pop()!;
      w.spr.destroy();
      w.shadow.destroy();
    }
    want.forEach((h, i) => {
      const at = this.trail[i] ?? { x: this.me.x, y: this.me.y, dir: this.me.dir };
      const w = (this.band[i] ??= this.walker(person(this, h.id), at.x, at.y, at.dir));
      w.spr.setTexture(person(this, h.id));
      Object.assign(w, at, { bias: 0.3 - i * 0.1 });
      this.put(w);
    });
  }

  private personAt = (x: number, y: number) => this.people.find((n) => n.spr.visible && n.x === x && n.y === y);
  private beastAt = (x: number, y: number) => this.beasts.find((b) => b.spr.visible && b.x === x && b.y === y);
  /** A still foe takes up the tiles either side of it too. */
  private stillAt = (x: number, y: number) => this.beasts.find((b) => b.spot.still && b.spr.visible && Math.abs(b.x - x) <= 1 && (b.y === y || b.y - 1 === y));
  private thingAt = (x: number, y: number) => this.map.objects?.find((o) => o.x === x && o.y === y && !(o.emptyIf && has(noon(), o.emptyIf)));
  private rideAt = (x: number, y: number) => this.map.rides?.find((r) => r.x === x && r.y === y);
  private leverAt = (x: number, y: number) => this.map.levers?.find((l) => l.x === x && l.y === y);
  private chestAt = (x: number, y: number) => this.map.chests.find((c) => c.x === x && c.y === y);
  private warpAt = (x: number, y: number) => this.map.warps.find((w) => w.x === x && w.y === y && (!w.showIf || has(noon(), w.showIf)));
  private open = (x: number, y: number) => {
    const c = this.cells[y]?.[x];
    return !!c && !c.solid && !this.chestAt(x, y) && !this.thingAt(x, y) && !this.stillAt(x, y);
  };
  private walkable = (x: number, y: number) => this.open(x, y) && !this.personAt(x, y);

  // ------------------------------------------------------------------ screen and controls

  private hud() {
    this.menuBtn = this.add.image(0, 0, 'menuBtn').setScrollFactor(0).setDepth(DEPTH_UI - 1).setAlpha(0.9);
    this.strip = new Strip(this.ui);
    this.mini = new Minimap(this.ui, () => (noon().seen ??= {}));
    this.mini.enter(this.plain, this.cells);
    this.layoutHud();
    this.ui.toast(this.map.name.split(':')[0]);
  }
  private layoutHud() {
    const ins = safeInsets(this);
    this.menuBtn.setPosition(this.scale.gameSize.width - 14 - ins.right, 14 + ins.top);
    this.strip.top = 4 + ins.top;
    this.mini.layout(this.scale.gameSize.width - 4 - ins.right, 32 + ins.top);
    this.syncHud();
  }
  private syncHud() {
    this.strip.update(noon(), settings().partyBar !== false && !this.hudOff);
    this.ui.topInset = this.strip.bottom;
    this.mini.setShown(settings().minimap !== false && !this.hudOff);
    if (this.mini.big && (this.ui.busy || this.busy)) this.mini.toggle();
  }
  private async covered<R>(f: () => Promise<R>): Promise<R> {
    this.hudOff++;
    this.syncHud();
    try {
      return await f();
    } finally {
      this.hudOff--;
      this.syncHud();
    }
  }

  /** What the corner map points out. */
  private mapMarks(): MapMark[] {
    const st = noon();
    const out: MapMark[] = this.map.warps.filter((w) => !w.showIf || has(st, w.showIf)).map((w) => ({ x: w.x, y: w.y, kind: 'exit' }));
    for (const e of this.exits) out.push({ ...e.cells[e.cells.length >> 1], kind: 'exit' });
    for (const o of this.map.objects ?? []) if (o.script === 'campfire') out.push({ x: o.x, y: o.y, kind: 'fire' });
    for (const b of boardsOf(this.map)) if (boardCalls(st, b.board)) out.push({ x: b.x, y: b.y, kind: 'board' });
    // a town keeps its hidden chests to itself
    if (this.map.kind !== 'town' || this.map.wild) for (const c of this.map.chests) if (!has(st, `chest:${c.id}`)) out.push({ x: c.x, y: c.y, kind: 'chest' });
    for (const n of this.people) if (n.spr.visible) out.push({ x: n.x, y: n.y, kind: 'person' });
    for (const b of this.beasts) if (b.spr.visible) out.push({ x: b.x, y: b.y, kind: 'foe' });
    return out;
  }

  private stop() {
    this.path = [];
    this.goal = null;
    this.aim = null;
    this.marker.setVisible(false);
  }

  /** Lets go of the joystick. A map that sleeps through a fight never hears the finger lift. */
  private dropJoy() {
    this.joy?.ring.destroy();
    this.joy?.knob.destroy();
    this.joy = null;
  }
  /** Just arrived: foes near the way in give the party a moment before they move. */
  private headStart() {
    for (const b of this.beasts) b.stunned = Math.max(b.stunned, this.time.now + 1000);
  }

  private controls() {
    const kb = this.input.keyboard!;
    this.keys = kb.addKeys({ up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D' }) as Record<string, Phaser.Input.Keyboard.Key>;
    const free = () => !this.ui.busy && !this.busy;
    kb.on('keydown', (e: KeyboardEvent) => {
      unlockAudio();
      if (!free()) return;
      if (['z', 'Z', 'Enter', ' '].includes(e.key)) void this.interact();
      if (['x', 'escape', 'm'].includes(e.key.toLowerCase())) void this.menu();
    });
    const drop = () => this.dropJoy();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      unlockAudio();
      if (!free()) return;
      drop();
      const img = (k: string) => this.add.image(p.x, p.y, k).setScrollFactor(0).setDepth(DEPTH_UI - 2).setVisible(false);
      this.joy = { id: p.id, ox: p.x, oy: p.y, on: false, dir: null, ring: img('joyRing').setAlpha(0.35), knob: img('joyKnob').setAlpha(0.6) };
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const j = this.joy;
      if (!j || !p.isDown || p.id !== j.id) return;
      const dx = p.x - j.ox;
      const dy = p.y - j.oy;
      const d = Math.hypot(dx, dy);
      if (!j.on && d > 10) {
        j.on = true;
        this.stop();
        j.ring.setVisible(true);
        j.knob.setVisible(true);
      }
      if (!j.on) return;
      const k = Math.min(d, 20) / (d || 1);
      j.knob.setPosition(j.ox + dx * k, j.oy + dy * k);
      j.dir = d < 6 ? null : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const dragged = this.joy?.on;
      const mine = !!this.joy;
      drop();
      if (!mine || dragged || !free() || Math.hypot(p.upX - p.downX, p.upY - p.downY) > 10) return;
      if (Math.hypot(p.x - this.menuBtn.x, p.y - this.menuBtn.y) < 16 || this.strip.contains(p.x, p.y)) return void this.menu();
      if (this.mini.contains(p.x, p.y)) return this.mini.toggle();
      this.tap(Math.floor(p.worldX / T), Math.floor(p.worldY / T));
    });
  }

  private usable(x: number, y: number) {
    return !!(this.personAt(x, y) || this.stillAt(x, y) || this.chestAt(x, y) || this.thingAt(x, y) || this.leverAt(x, y) || this.rideAt(x, y) || this.signs.has(`${x},${y}`));
  }

  private tap(tx: number, ty: number) {
    this.aim = null;
    if (this.plan(tx, ty)) this.aim = { x: tx, y: ty, who: this.personAt(tx, ty), tries: 0 };
  }
  /** Someone is in the way, or whoever was tapped has walked off: find another way there. */
  private again(): boolean {
    const a = this.aim;
    if (!a || a.tries++ > 12) return false;
    if (a.who) Object.assign(a, { x: a.who.x, y: a.who.y });
    return this.plan(a.x, a.y);
  }

  /** Sets off toward a tile. False when there is no way, or nothing to walk. */
  private plan(tx: number, ty: number): boolean {
    const me = this.me;
    if (tx === me.x && ty === me.y) {
      void this.interact();
      return false;
    }
    const use = this.usable(tx, ty);
    const wall = (d: Dir) => this.cells[ty + D[d][1]]?.[tx + D[d][0]]?.obj === 'counter';
    let goals: P[] = [{ x: tx, y: ty }];
    if (use || !this.walkable(tx, ty)) {
      // up to whatever was tapped; across the counter for a shopkeeper; any side of a big foe
      const still = this.stillAt(tx, ty);
      const round = still ? [-1, 0, 1].flatMap((i) => [{ x: still.x + i, y: still.y + 1 }, { x: still.x + i, y: still.y - 2 }]).concat([{ x: still.x - 2, y: still.y }, { x: still.x + 2, y: still.y }]) : DIRS.map((d) => ({ x: tx + D[d][0], y: ty + D[d][1] }));
      goals = [...round, ...DIRS.filter(wall).map((d) => ({ x: tx + D[d][0] * 2, y: ty + D[d][1] * 2 }))].filter((g) => this.walkable(g.x, g.y) || (g.x === me.x && g.y === me.y));
    }
    let best: P[] | null = null;
    const around = (x: number, y: number) => this.walkable(x, y) && ((x === tx && y === ty) || !this.warpAt(x, y));
    // people who wander can be squeezed past, but only when there is no way round them
    const past = (x: number, y: number) => this.walkable(x, y) || (!!this.personAt(x, y)?.def.wander && this.open(x, y));
    for (const ok of [around, this.walkable, past]) {
      for (const g of goals) {
        const p = findPath(me, g, ok, this.map.rows[0].length, this.map.rows.length, 6000);
        if (p && (!best || p.length < best.length)) best = p;
      }
      if (best) break;
    }
    if (!best) {
      sfx('bump');
      return false;
    }
    this.path = best;
    this.goal = use ? { x: tx, y: ty } : null;
    const end = best.at(-1) ?? me;
    this.marker.setPosition(end.x * T + 8, end.y * T + 8).setVisible(best.length > 0);
    return true;
  }

  private toward(x: number, y: number): Dir {
    const dx = x - this.me.x;
    const dy = y - this.me.y;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  }

  // ------------------------------------------------------------------ moving

  update(time: number, dt: number) {
    tick(dt);
    this.tick += dt;
    if (this.tick > 420) {
      this.tick = 0;
      this.water();
    }
    this.dark?.setPosition(this.me.spr.x, this.me.spr.y - 8);
    this.syncHud();
    this.mini.update(this.me.x, this.me.y, this.me.dir, () => this.mapMarks(), time);
    if (this.busy || this.ui.busy) return this.dropJoy();
    this.wander(time);
    this.prowl(time);
    if (this.moving || this.busy) return;
    const k = this.keys;
    let dir: Dir | null = this.joy?.on ? this.joy.dir : null;
    if (k.up.isDown || k.w.isDown) dir = 'up';
    else if (k.down.isDown || k.s.isDown) dir = 'down';
    else if (k.left.isDown || k.a.isDown) dir = 'left';
    else if (k.right.isDown || k.d.isDown) dir = 'right';
    if (dir) {
      this.stop();
      this.step(dir);
    } else if (this.path.length) {
      const who = this.aim?.who;
      if (who && (who.x !== this.aim!.x || who.y !== this.aim!.y) && !this.again()) return this.stop();
      const n = this.path[0];
      if (!n) return;
      const block = this.personAt(n.x, n.y);
      if (block?.moving) return;
      if (block && !this.again()) return this.stop();
      const next = this.path.shift();
      if (!next) return;
      const still = this.personAt(next.x, next.y);
      if (still) this.swap(still);
      if (!this.step(this.toward(next.x, next.y))) this.stop();
      if (!this.path.length) this.marker.setVisible(false);
    } else if (this.goal) {
      const who = this.aim?.who;
      if (who?.moving) return;
      if (who && (who.x !== this.aim!.x || who.y !== this.aim!.y) && this.again()) return;
      const g = this.goal;
      this.goal = null;
      this.me.dir = this.toward(g.x, g.y);
      this.stand(this.me, 0);
      void this.interact();
    }
  }

  /** Changes places with somebody who stands in the only way through. */
  private swap(n: Person) {
    n.dir = this.toward(n.x, n.y);
    n.x = this.me.x;
    n.y = this.me.y;
    n.moving = true;
    this.slide(n, STEP, () => (n.moving = false));
  }

  private step(dir: Dir): boolean {
    const me = this.me;
    me.dir = dir;
    const x = me.x + D[dir][0];
    const y = me.y + D[dir][1];
    const b = this.beastAt(x, y);
    if (b && !b.spot.still) {
      this.stand(me, 0);
      void this.meet(b, !b.chasing);
      return true;
    }
    if (!this.walkable(x, y)) {
      this.stand(me, 0);
      return false;
    }
    this.moving = true;
    this.trail.unshift({ x: me.x, y: me.y, dir });
    this.trail.length = Math.min(4, this.trail.length);
    me.x = x;
    me.y = y;
    this.slide(me, STEP, () => {
      this.moving = false;
      Object.assign(noon(), { x: me.x, y: me.y, dir: me.dir });
      void this.arrived();
    });
    this.band.forEach((w, i) => {
      const t = this.trail[i];
      if (!t) return;
      w.dir = t.x > w.x ? 'right' : t.x < w.x ? 'left' : t.y > w.y ? 'down' : t.y < w.y ? 'up' : w.dir;
      w.x = t.x;
      w.y = t.y;
      this.slide(w, STEP);
    });
    return true;
  }

  private async arrived() {
    const st = noon();
    const { x, y, dir } = this.me;
    const w = this.warpAt(x, y);
    const out = this.map.rows[y][x] === 'X' && this.map.exit;
    if (w || out) {
      this.stop();
      sfx('door');
      return w ? this.warp(w.to, w.tx, w.ty, w.dir ?? dir) : this.warp(this.map.exit!.to, this.map.exit!.tx, this.map.exit!.ty, 'down');
    }
    const t = this.map.triggers.find((q) => q.x === x && q.y === y && (!q.unless || !has(st, q.unless)) && (!q.if || has(st, q.if)));
    if (t) {
      this.stop();
      // Try again puts the party back on the tile it came from
      await this.run(t.script, this.trail[0]);
    }
  }

  private wander(time: number) {
    for (const n of this.people) {
      if (!n.def.wander || !n.spr.visible || n.moving || time < n.next) continue;
      n.next = time + 1400 + Math.random() * 2600;
      n.dir = DIRS[Math.floor(Math.random() * 4)];
      this.stand(n, 0);
      const x = n.x + D[n.dir][0];
      const y = n.y + D[n.dir][1];
      if (Math.abs(x - n.home.x) > 2 || Math.abs(y - n.home.y) > 2 || !this.walkable(x, y) || this.crowd(x, y) || this.path.some((p) => p.x === x && p.y === y)) continue;
      n.moving = true;
      n.x = x;
      n.y = y;
      this.slide(n, STEP * 1.4, () => (n.moving = false));
    }
  }
  private crowd = (x: number, y: number) => [this.me, ...this.band].some((w) => w.x === x && w.y === y);

  /** Foes: wander near home, turn and chase when they see the party, give up when it gets away. */
  private prowl(time: number) {
    if ((window as unknown as { __noEnc?: boolean }).__noEnc) return;
    for (const b of this.beasts) {
      if (b.spot.still || !b.spr.visible || b.moving || time < b.next || time < b.stunned) continue;
      const dx = this.me.x - b.x;
      const dy = this.me.y - b.y;
      const far = Math.abs(dx) + Math.abs(dy);
      const facing = D[b.dir][0] * dx + D[b.dir][1] * dy > 0;
      const weak = outclassed(b.spot.troop);
      const sees = !weak && (b.chasing ? far <= 6 : far <= 4 && (facing || far <= 1));
      if (sees && !b.chasing) this.exclaim(b);
      const was = b.chasing;
      b.chasing = sees;
      if (sees && !was) {
        // a moment to see it coming
        b.next = time + 420;
        continue;
      }
      let tries: Dir[];
      if (sees) {
        const h: Dir = dx > 0 ? 'right' : 'left';
        const v: Dir = dy > 0 ? 'down' : 'up';
        tries = Math.abs(dx) > Math.abs(dy) ? [h, ...(dy ? [v] : [])] : [v, ...(dx ? [h] : [])];
        b.next = time + 60;
      } else {
        tries = [DIRS[Math.floor(Math.random() * 4)]];
        b.next = time + 700 + Math.random() * 1500;
      }
      for (const d of tries) {
        const x = b.x + D[d][0];
        const y = b.y + D[d][1];
        b.dir = d;
        this.stand(b, 0);
        if (x === this.me.x && y === this.me.y) {
          if (this.moving) break;
          if (sees) void this.meet(b, false);
          return;
        }
        const roam = (b.spot.roam ?? 2) + (sees ? 4 : 0);
        if (Math.abs(x - b.spot.x) > roam || Math.abs(y - b.spot.y) > roam) continue;
        // never onto a door, a shadow that may vanish, or each other
        if (!this.walkable(x, y) || this.beastAt(x, y) || this.warpAt(x, y) || this.map.gates?.some((g) => g.x === x && g.y === y) || this.map.rows[y][x] === 'X') continue;
        b.moving = true;
        b.x = x;
        b.y = y;
        this.slide(b, sees ? 250 : 380, () => (b.moving = false));
        break;
      }
    }
  }

  private exclaim(b: Beast) {
    sfx('cursor');
    const t = this.add.bitmapText(b.spr.x, b.spr.y - b.spr.displayHeight - 2, FONT, '!').setOrigin(0.5, 1).setTint(0xff5040).setScale(2).setDepth(MARK);
    this.tweens.add({ targets: t, y: t.y - 6, duration: 160, yoyo: true, hold: 300, onComplete: () => t.destroy() });
  }

  /** The party and a foe touch. `edge`: it hadn't noticed. */
  private async meet(b: Beast, edge: boolean) {
    if (this.busy) return;
    this.stop();
    this.busy = true;
    try {
      if (outclassed(b.spot.troop)) {
        // far beneath the party: over before it starts, and it still pays
        b.gone = true;
        sfx('hit');
        this.tweens.add({ targets: b.spr, alpha: 0, y: b.spr.y - 14, angle: 40, duration: 300, onComplete: () => b.spr.setVisible(false) });
        b.shadow.setVisible(false);
        const r = pay(startBattle(noon(), b.spot.troop));
        this.ui.toast([`${r.xp} XP  ${r.gold} G`, ...r.lines].join('\n'));
        await this.beaten(b);
        return;
      }
      remember();
      const r = await this.fight(b.spot.troop, { edge });
      if (r === 'win') {
        b.gone = true;
        await this.beaten(b);
      } else if (r === 'escape') {
        b.stunned = this.time.now + 4000;
        b.chasing = false;
      }
    } finally {
      this.busy = false;
    }
  }

  private async beaten(b: Beast) {
    if (b.spot.flag) set(noon(), b.spot.flag);
    this.refresh();
    const then = b.spot.then;
    noon().then = then;
    this.keepGame();
    if (then) await this.play(then);
  }

  // ------------------------------------------------------------------ battles

  private battleGround(): Ground {
    const m = this.map;
    const line = nightX(m, noon().flags);
    const night = line !== undefined && this.me.x >= line;
    return { bg: night ? 'night' : (m.bg ?? (m.sea ? 'sea' : m.kind === 'cave' || m.kind === 'tower' ? m.kind : 'coast')), skin: m.skin, theme: m.theme, wash: night ? undefined : washOf(m, noon().flags) };
  }

  private fight(troop: string, o: { edge?: boolean; music?: string } = {}): Promise<'win' | 'lose' | 'escape'> {
    return new Promise((resolve) => {
      sfx('encounter');
      const cam = this.cameras.main;
      cam.flash(90, 255, 255, 255);
      this.time.delayedCall(140, () => cam.flash(90, 255, 255, 255));
      this.tweens.add({ targets: cam, zoom: 1.6, duration: 420, ease: 'Quad.in' });
      this.time.delayedCall(260, () => cam.fadeOut(180, 0, 0, 0));
      this.time.delayedCall(460, () => {
        // on a slow phone the zoom may still be running, and would carry on when the map wakes
        this.tweens.killTweensOf(cam);
        cam.setZoom(1);
        this.scene.launch('noondial', {
          state: noon(), troop, music: o.music, edge: o.edge, ground: this.battleGround(),
          pay,
          onDone: (r: 'win' | 'lose' | 'escape') => {
            if (r === 'lose') {
              this.scene.stop('noonroam');
              this.scene.start('noontitle', { lost: true });
              return;
            }
            this.scene.wake('noonroam');
            resolve(r);
          },
        });
        this.scene.sleep('noonroam');
      });
    });
  }

  // ------------------------------------------------------------------ doing things

  private async interact() {
    if (this.busy || this.ui.busy || this.moving) return;
    const st = noon();
    const [dx, dy] = D[this.me.dir];
    let x = this.me.x + dx;
    let y = this.me.y + dy;
    if (this.cells[y]?.[x]?.obj === 'counter') {
      x += dx;
      y += dy;
    }
    const n = this.personAt(x, y);
    if (n) {
      n.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[this.me.dir] as Dir;
      this.stand(n, 0);
      return this.run(n.def.talk);
    }
    const still = this.stillAt(x, y);
    if (still) return this.run(still.spot.still!);
    const chest = this.chestAt(x, y);
    if (chest) {
      const found = takeChest(chest);
      if (!found) return this.tell('It\'s empty.');
      this.objects.putTileAt(this.tile('chestOpen'), x, y);
      sfx('chest');
      this.keepGame();
      return this.tell(found);
    }
    const lever = this.leverAt(x, y);
    if (lever) {
      set(st, lever.flag, !has(st, lever.flag));
      sfx('door');
      this.cameras.main.shake(120, 0.004);
      this.refresh();
      return this.run('leverFirst');
    }
    const kite = this.rideAt(x, y);
    if (kite) return this.fly(kite);
    const sign = this.signs.get(`${x},${y}`);
    if (sign) return this.tell(`The sign points ${{ up: 'north', down: 'south', left: 'west', right: 'east' }[sign.dir]}: ${NOON_MAPS[sign.to].name}.`);
    const o = this.thingAt(x, y);
    if (o) return this.run(o.script);
  }

  /** Holds on to a kite, and is let go of wherever the wind was going. */
  private async fly(kite: NonNullable<NoonMap['rides']>[number]) {
    const to = has(noon(), kite.flag) ? kite.on : kite.off;
    if (!to) return this.tell('The string goes tight, and hums. There is nothing but sky that way.');
    this.busy = this.moving = true;
    const me = this.me;
    me.dir = this.toward(to[0], to[1]);
    this.stand(me, 0);
    sfx('run');
    [me.x, me.y] = to;
    // the others hold on behind, out of sight
    for (const w of this.band) w.shadow.setVisible(w.spr.setVisible(false).visible);
    const up = { k: 0 };
    const [x0, y0] = [me.spr.x, me.spr.y];
    await new Promise<void>((r) => this.tweens.add({
      targets: up, k: 1, duration: 900,
      onUpdate: () => {
        const x = x0 + (me.x * T + 8 - x0) * up.k;
        const y = y0 + (me.y * T + 16 - y0) * up.k;
        me.spr.setPosition(x, y - Math.sin(up.k * Math.PI) * 34).setDepth(MARK - 1);
        me.shadow.setPosition(x, y - 1).setDepth(MARK - 2);
      },
      onComplete: () => r(),
    }));
    this.put(me);
    this.trail.length = 0;
    for (const w of this.band) {
      Object.assign(w, { x: me.x, y: me.y });
      w.spr.setVisible(true);
      this.put(w);
    }
    Object.assign(noon(), { x: me.x, y: me.y, dir: me.dir });
    this.busy = this.moving = false;
    this.headStart();
    this.keepGame();
    const b = this.beastAt(me.x, me.y);
    if (b && !b.spot.still) void this.meet(b, false);
  }

  /** One line of text, holding everything else still (the key that closes it must not open it again). */
  private async tell(text: string) {
    this.busy = true;
    await this.ui.say(text);
    this.busy = false;
  }

  /** Autosave if there is anything new. Says so, once, when the device won't take it. */
  private keepGame() {
    if (autosaveNews(noon()) || this.warned) return;
    this.warned = true;
    this.ui.toast('Autosave failed: this\ndevice has no room left.', 3000);
  }
  private warned = false;

  /** `from`: where Try again puts the party, if not where it stands */
  async run(id: string, from?: P) {
    if (!SCRIPTS[id]) return;
    this.busy = true;
    const visit = this.visit;
    try {
      await this.play(id, from);
    } finally {
      if (visit === this.visit) this.busy = false;
    }
  }
  private play(id: string, from?: P) {
    const visit = this.visit;
    return playScene(id, this.ctx(), { here: () => visit === this.visit, keep: () => this.keepGame(), from });
  }

  /**
   * Closes or opens a black curtain. It hangs over the map and the party strip but under the windows, because scripts tell
   * parts of the story while it is closed. A curtain that is closed already stays closed.
   */
  private fade(out: boolean, ms = 300) {
    this.curtain ??= this.add.rectangle(0, 0, 8000, 8000, 0x000000).setScrollFactor(0).setDepth(DEPTH_UI - 0.5).setAlpha(out ? 0 : 1);
    this.tweens.killTweensOf(this.curtain);
    if (ms) this.tweens.add({ targets: this.curtain, alpha: out ? 1 : 0, duration: ms });
    else this.curtain.setAlpha(out ? 1 : 0);
    return new Promise<void>((r) => this.time.delayedCall(ms + 10, r));
  }

  async warp(map: string, x: number, y: number, dir: Dir, then?: string) {
    this.busy = true;
    await this.fade(true, 220);
    this.scene.restart({ map, x, y, dir, then } satisfies RoamData);
    // the scene is going away: whatever was running stops here
    await new Promise(() => {});
  }

  private ctx(): Ctx {
    const ui = this.ui;
    return {
      st: noon(),
      say: (t, who) => ui.say(t, who),
      ask: (t, who) => ui.ask(t, who),
      choose: (o, title) => ui.choose(o, { title }),
      shop: (id) => this.covered(() => shop(ui, id)),
      camp: (talks) => this.covered(() => campMenu(ui, talks, () => this.fade(true, 500), () => this.fade(false, 500), () => this.quit())),
      battle: (t, o) => this.fight(t, o),
      refresh: () => this.refresh(),
      warp: (m, x, y, d, then) => this.warp(m, x, y, d, then),
      fadeOut: (ms) => this.fade(true, ms),
      fadeIn: (ms) => this.fade(false, ms),
      wait: (ms) => new Promise((r) => this.time.delayedCall(ms, r)),
      music: playMusic,
      sfx: (n) => sfx(n as Parameters<typeof sfx>[0]),
      toast: (s) => ui.toast(s),
      credits: () => this.covered(() => rollCredits(this, ui)),
      shake: () => this.cameras.main.shake(300, 0.01),
      flash: (c = 0xffffff) => this.cameras.main.flash(400, (c >> 16) & 255, (c >> 8) & 255, c & 255),
    };
  }

  /** To the title from the middle of a scene, which stops there. */
  private quit(): Promise<never> {
    this.scene.start('noontitle');
    return new Promise(() => {});
  }

  private async menu() {
    if (this.busy || this.ui.busy || this.moving) return;
    this.stop();
    this.busy = true;
    try {
      const r = await this.covered(() => fieldMenu(this.ui, this.map.name));
      if (r === 'title') return void this.scene.start('noontitle');
      if (r) {
        sfx('door');
        return void (await this.warp(r.map, r.x, r.y, r.dir));
      }
    } finally {
      this.busy = false;
      this.refresh();
    }
    if (this.scene.isActive()) this.keepGame();
  }

  private water() {
    this.frame++;
    const tex = this.textures.get('tiles');
    const ctx = (tex.getSourceImage() as HTMLCanvasElement).getContext('2d');
    if (!ctx) return;
    for (const a of TILESET.animated) {
      const f = a.frames[this.frame % a.frames.length];
      ctx.putImageData(new ImageData(new Uint8ClampedArray(f.data), T, T), (a.slot % TILE_COLS) * T, Math.floor(a.slot / TILE_COLS) * T);
    }
    tex.source[0]?.update();
  }
}

