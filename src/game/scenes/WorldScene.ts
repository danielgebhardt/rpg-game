/**
 * Exploring: towns, the overworld and dungeons. Grid movement with tap-to-walk (pathfinding),
 * a drag joystick and keys; NPCs, chests, doors, story triggers and random encounters.
 */
import Phaser from 'phaser';
import { T, TILE_COLS } from '../../art/tiles';
import { campfiresOf, talksOpen } from '../../data/bonds';
import { boardCalls, boardsOf } from '../../data/bounties';
import { ITEMS } from '../../data/items';
import { MAPS, arrivalScript, type Dir, type MapDef, type NpcDef } from '../../data/maps';
import { areaExits, areaName, cellAt, exitGroups, fillerFor, roomName, sideDoors, type AreaExit, type Cell, type ExitDir, type ExitGroup } from '../../world/legend';
import { mapBodies } from '../../world/body';
import { findWalk } from '../../world/path';
import { openFieldMenu } from '../../ui/fieldmenu';
import { storyMenu } from '../../ui/pages';
import { innFlow, shopFlow } from '../../ui/shop';
import { DEPTH_UI, UI } from '../../ui/ui';
import { Minimap, type MapMark } from '../../ui/minimap';
import { PartyHud } from '../../ui/partyhud';
import { playMusic, sfx, unlockAudio } from '../audio';
import { SCRIPTS, type Ctx } from '../scripts';
import { game, settings, remember, tick } from '../session';
import { resumable } from '../resume';
import { addItem, autosave, autosaveNews, hasFlag, isVisiting, setFlag } from '../state';
import { safeInsets } from '../platform';
import { markVisited } from '../teleport';
import { brushAside, outclassed } from '../outclass';
import { nightMusic, nightRedirect, nightTroop, nightWash, restTide } from '../night';
import { FONT } from '../../engine/textures';
import { TILESET } from './BootScene';

const STEP_MS = 165;
const DIRS: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
/** ways out and their names: over a dungeon's gloom and the night's blue wash, under the menus */
const DEPTH_MARK = DEPTH_UI - 90;
const FRAME_BASE: Record<Dir, number> = { down: 0, up: 3, right: 6, left: 6 };

interface Walker {
  spr: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  x: number;
  y: number;
  dir: Dir;
  stride: number;
  /** draw order among walkers on the same row (the leader is drawn over followers) */
  bias?: number;
}

interface NpcObj extends Walker {
  def: NpcDef;
  homeX: number;
  homeY: number;
  nextWander: number;
  moving: boolean;
  /** the tiles a map monster fills (src/world/body.ts) */
  body?: { x: number; y: number }[];
}

export interface WorldData {
  map?: string;
  x?: number;
  y?: number;
  dir?: Dir;
  intro?: boolean;
  /** a script to carry on with once the new map is up (a script's own warp ends its scene) */
  then?: string;
}

export class WorldScene extends Phaser.Scene {
  ui!: UI;
  map!: MapDef;
  private cells: Cell[][] = [];
  private objLayer!: Phaser.Tilemaps.TilemapLayer;
  private groundLayer!: Phaser.Tilemaps.TilemapLayer;
  private player!: Walker;
  private followers: Walker[] = [];
  private trail: { x: number; y: number; dir: Dir }[] = [];
  private npcs: NpcObj[] = [];
  private moving = false;
  private path: { x: number; y: number }[] = [];
  /** the tiles the walk may end on, to find another way when someone steps into it */
  private pathEnds: { x: number; y: number }[] = [];
  /** while someone strolling about stands in the only way: when the wait began and when to look for a way again */
  private wait: { since: number; next: number } | null = null;
  private pathGoal: { x: number; y: number } | null = null;
  /** at sea: the shore tile to step onto once the ship reaches it */
  private shoreGoal: { x: number; y: number } | null = null;
  private marker!: Phaser.GameObjects.Image;
  private busy = false;
  private encCounter = 20;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private joy: { active: boolean; ox: number; oy: number; dir: Dir | null; ring: Phaser.GameObjects.Image; knob: Phaser.GameObjects.Image; id: number } | null = null;
  private menuBtn!: Phaser.GameObjects.Image;
  hud!: PartyHud;
  mini!: Minimap;
  /** while above 0 the party strip is hidden (a full-screen menu or shop is open) */
  private hudOff = 0;
  /** the black curtain of `fade` */
  private curtain?: Phaser.GameObjects.Rectangle;
  private darkness?: Phaser.GameObjects.Container;
  /** Bram's ship, on the world map once he has lent it */
  private shipSpr?: Phaser.GameObjects.Image;
  private animTick = 0;
  private lastTime = 0;
  /** scripts running now: the game isn't saved in the middle of one */
  private scripts = 0;
  /** counts the maps entered, so that what is left of a script from the last one keeps its hands off this one */
  private visit = 0;
  /** the party has fallen or something broke: this scene is over, and what is left of it must not be saved */
  private over = false;
  private warned = false;

  constructor() {
    super('world');
  }

  create(data: WorldData) {
    const st = game();
    if (data.map) {
      st.map = data.map;
      st.x = data.x ?? st.x;
      st.y = data.y ?? st.y;
      st.dir = data.dir ?? st.dir;
    }
    // the scene object is reused when the world restarts (load, game over), so reset its state
    this.busy = false;
    this.scripts = 0;
    this.visit++;
    this.over = false;
    this.moving = false;
    this.path = [];
    this.pathGoal = null;
    this.shoreGoal = null;
    this.joy = null;
    this.hudOff = 0;
    this.curtain = undefined;
    this.ui = new UI(this);
    this.cameras.main.setRoundPixels(true);
    this.buildMap();
    markVisited(st, this.map);
    this.buildHud();
    this.setupInput();
    this.cameras.main.fadeIn(300, 0, 0, 0);
    this.encCounter = 14 + Math.floor(Math.random() * 16);
    this.lastTime = this.time.now;
    this.events.on('wake', this.onWake, this);
    this.scale.on('resize', this.onResize, this);
    const hidden = () => document.hidden && this.scene.isActive() && !this.scripts && !this.moving && this.keep();
    document.addEventListener('visibilitychange', hidden);
    this.events.once('shutdown', () => {
      document.removeEventListener('visibilitychange', hidden);
      this.scale.off('resize', this.onResize, this);
      this.events.off('wake', this.onWake, this);
    });
    (window as unknown as { __rpg: Record<string, unknown> }).__rpg.world = this;
    if (data.intro) void this.runScript('intro');
    else {
      // the save knows which scene comes now, so that Continue can play it if the app is closed before it is over
      if (data.then) st.then = data.then;
      if (st.then && !SCRIPTS[st.then]) st.then = undefined;
      if (!autosave(st)) this.cantSave();
      const scene = st.then ?? arrivalScript(this.map, st.flags);
      if (scene) void this.runScript(scene);
    }
  }

  /** Autosave if there is anything new. */
  private keep() {
    if (!this.over && !autosaveNews(game())) this.cantSave();
  }
  private cantSave() {
    if (this.warned || isVisiting()) return;
    this.warned = true;
    this.ui.toast('Autosave failed: this\ndevice has no room left.', 3000);
  }

  private onWake() {
    this.cameras.main.fadeIn(250, 0, 0, 0);
    playMusic(nightMusic(game(), this.map));
    this.refreshParty();
  }

  private onResize() {
    this.cameras.main.setSize(this.scale.gameSize.width, this.scale.gameSize.height);
    this.layoutCamera();
    this.layoutHud();
  }

  // ------------------------------------------------------------------ map

  private buildMap() {
    const st = game();
    this.map = MAPS[st.map];
    const flags = new Set(st.flags);
    const m = this.map;
    const H = m.rows.length;
    const W = m.rows[0].length;
    this.cells = [];
    const ground: number[][] = [];
    const objs: number[][] = [];
    for (let y = 0; y < H; y++) {
      const crow: Cell[] = [];
      const grow: number[] = [];
      const orow: number[] = [];
      for (let x = 0; x < W; x++) {
        const c = cellAt(m, x, y, flags);
        crow.push(c);
        grow.push(TILESET.index[c.base] ?? 0);
        orow.push(c.obj ? TILESET.index[c.obj] : -1);
      }
      this.cells.push(crow);
      ground.push(grow);
      objs.push(orow);
    }
    // ways out: the floor runs on through the outer wall beyond an 'X' gap, so it reads as a passage
    const areas = areaExits(m, flags);
    this.exits = [...exitGroups(m, flags), ...areas];
    // a signpost beside each way into the next area
    this.signs.clear();
    for (const a of areas)
      if (a.sign) {
        const { x, y } = a.sign;
        this.cells[y][x].obj = 'sign';
        objs[y][x] = TILESET.index.sign;
        this.signs.set(`${x},${y}`, a);
      }
    // the bounty board is drawn as a sprite of its own (buildBoards)
    for (const b of boardsOf(m)) objs[b.y][b.x] = -1;
    this.exitOpen.clear();
    for (const g of this.exits)
      for (const c of g.cells) {
        if (m.rows[c.y][c.x] !== 'X') continue;
        const [dx, dy] = DIRS[g.dir];
        for (let x = c.x + dx, y = c.y + dy; x >= 0 && y >= 0 && x < W && y < H; x += dx, y += dy) {
          ground[y][x] = TILESET.index[this.cells[c.y][c.x].base] ?? 0;
          this.exitOpen.add(`${x},${y}`);
        }
        this.exitOpen.add(`${c.x},${c.y}`);
      }
    for (const ch of m.chests) objs[ch.y][ch.x] = TILESET.index[hasFlag(st, 'chest:' + ch.id) ? 'chestOpen' : 'chest'];
    for (const o of m.objects ?? [])
      if (o.emptyIf && o.emptyTile && hasFlag(st, o.emptyIf)) {
        this.cells[o.y][o.x].obj = o.emptyTile;
        objs[o.y][o.x] = TILESET.index[o.emptyTile];
      }

    const tmG = this.make.tilemap({ data: ground, tileWidth: T, tileHeight: T });
    const tsG = tmG.addTilesetImage('tiles', 'tiles', T, T, 0, 0, 0)!;
    this.groundLayer = (tmG.createLayer(0, tsG, 0, 0) as Phaser.Tilemaps.TilemapLayer).setDepth(-10);
    const tmO = this.make.tilemap({ data: objs, tileWidth: T, tileHeight: T });
    const tsO = tmO.addTilesetImage('tiles', 'tiles', T, T, 0, 0, 0)!;
    this.objLayer = (tmO.createLayer(0, tsO, 0, 0) as Phaser.Tilemaps.TilemapLayer).setDepth(-5);
    this.buildFiller(W, H);

    this.fires = [];
    this.buildBoards();
    this.buildFires();

    // people
    this.npcs = [];
    const bodies = mapBodies(m, MAPS);
    for (const def of m.npcs) {
      const spr = this.makeWalkerSprite(def.look);
      const n: NpcObj = { spr, shadow: this.add.image(0, 0, 'shadow').setAlpha(0.3), x: def.x, y: def.y, dir: def.dir ?? 'down', stride: 0, def, homeX: def.x, homeY: def.y, nextWander: this.time.now + 1000 + Math.random() * 2000, moving: false, body: bodies.get(def.id) };
      this.placeWalker(n);
      this.npcs.push(n);
    }
    this.refreshNpcs();

    // the party
    const leader = st.party[0];
    this.player = this.newWalker(`ch_${leader.id}`, st.x, st.y, st.dir);
    this.player.bias = 0.4;
    this.syncWalker(this.player);
    this.followers = [];
    this.trail = [];
    this.shipSpr = undefined;
    if (m.kind === 'world' && st.ship) {
      this.shipSpr = this.add.image(0, 0, 'ship').setOrigin(0.5, 1);
      this.placeShip(st.ship.x, st.ship.y);
    } else st.sailing = false;
    this.refreshParty();

    this.marker = this.add.image(0, 0, 'marker').setVisible(false).setDepth(-4).setAlpha(0.8);
    this.tweens.add({ targets: this.marker, alpha: 0.3, yoyo: true, repeat: -1, duration: 400 });

    // lighting: dark dungeons get a lantern around the party, torches glow
    this.darkness?.destroy();
    this.darkness = undefined;
    if (m.dark) {
      const c = this.add.container(0, 0).setDepth(500);
      const img = this.add.image(0, 0, 'darkness').setScale(2.4);
      const R = 2.4 * 128;
      const big = 2000;
      const black = 0x000008;
      const a = 0.94;
      c.add([
        img,
        this.add.rectangle(-R - big / 2, 0, big, big * 2, black, a),
        this.add.rectangle(R + big / 2, 0, big, big * 2, black, a),
        this.add.rectangle(0, -R - big / 2, R * 2, big, black, a),
        this.add.rectangle(0, R + big / 2, R * 2, big, black, a),
      ]);
      this.darkness = c;
      this.tweens.add({ targets: img, scale: 2.5, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.inOut' });
    }
    // soft glows on light sources
    this.glows.clear();
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const o = this.cells[y][x].obj;
        if (o === 'crystal' || o === 'lamp' || o === 'torch' || o === 'candleLit' || o === 'biglampLit' || o === 'heartstone' || o === 'dreamdoor') {
          const gl = this.add
            .image(x * T + 8, y * T + 6, 'glow')
            .setBlendMode(Phaser.BlendModes.ADD)
            .setTint(o === 'crystal' ? 0x60c8ff : o === 'heartstone' ? 0xb050ff : o === 'dreamdoor' ? 0xffd0e8 : 0xffa040)
            .setAlpha(m.dark ? 0.9 : 0.5)
            .setScale(o === 'crystal' ? 1.6 : o === 'biglampLit' ? 2.4 : 1.1)
            .setDepth(501);
          this.tweens.add({ targets: gl, alpha: gl.alpha * 0.6, yoyo: true, repeat: -1, duration: 700 + Math.random() * 400 });
          this.glows.set(`${x},${y}`, gl);
        }
      }
    }
    this.buildSteam();
    this.plates = [];
    this.exitMarks = this.exits.map((g) => this.markExit(g));
    this.areaLabels = areas.map((a) => this.labelArea(a));
    for (const k of m.marks ?? []) {
      if (k.showIf && !hasFlag(st, k.showIf)) continue;
      const a: AreaExit = { dir: k.dir, cells: [{ x: k.x, y: k.y }], to: k.to };
      this.exitMarks.push(this.markExit(a));
      this.areaLabels.push(this.labelArea(a));
    }
    this.sideDoorMarks = [];
    this.markSideDoors();
    if (m.kind === 'world') this.addClouds(W, H);
    // the Long Night (chapter 5): a deep blue wash over outdoor maps
    if (nightWash(st, m)) this.add.rectangle(0, 0, 8000, 8000, 0x0a1040, 0.45).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH_UI - 100);

    this.layoutCamera();
    playMusic(this.aboard() ? 'sea' : nightMusic(st, m));
  }

  /** Bounty boards: big, lit, and with a bobbing "!" while there is a notice to take or a reward to claim. */
  private buildBoards() {
    this.boards = boardsOf(this.map).map((b) => {
      const x = b.x * T + 8;
      const y = b.y * T + 16;
      this.add.image(x, y, 'bountyBoard').setOrigin(0.5, 1).setDepth(y - 1);
      const glow = this.add.image(x, y - 12, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc060).setAlpha(0.45).setScale(1.1).setDepth(DEPTH_MARK);
      this.tweens.add({ targets: glow, alpha: 0.28, yoyo: true, repeat: -1, duration: 1000, ease: 'Sine.inOut' });
      const call = this.add.image(x, y - 25, 'boardCall').setOrigin(0.5, 1).setDepth(DEPTH_MARK + 1);
      this.tweens.add({ targets: call, y: call.y - 3, yoyo: true, repeat: -1, duration: 500, ease: 'Sine.inOut' });
      return { ...b, call };
    });
    this.refreshBoards();
  }

  /** Warm water: a soft light on it, and steam going up for ever. */
  private buildSteam() {
    for (const s of this.map.steam ?? []) {
      if (!hasFlag(game(), s.flag)) continue;
      const x = s.x * T + 8;
      const y = s.y * T + 8;
      this.add.image(x, y, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xff9a50).setAlpha(0.28).setScale(0.5).setDepth(-3);
      for (let i = 0; i < 2; i++) {
        const puff = this.add.image(x + (i ? 4 : -4), y, 'glow').setTint(0xf4f8ff).setAlpha(0).setScale(0.22).setDepth(y + 12);
        this.tweens.add({ targets: puff, y: y - 26, scale: 0.42, alpha: { from: 0.5, to: 0 }, duration: 2600, delay: ((s.x * 7 + s.y * 5 + i * 6) % 12) * 210, repeat: -1 });
      }
    }
  }

  /** Campfires get the same "!" while the party has a talk to have. */
  private buildFires() {
    this.fires = campfiresOf(this.map).map(({ x, y }) => {
      const call = this.add.image(x * T + 8, y * T - 1, 'boardCall').setOrigin(0.5, 1).setDepth(DEPTH_MARK + 1);
      this.tweens.add({ targets: call, y: call.y - 3, yoyo: true, repeat: -1, duration: 500, ease: 'Sine.inOut' });
      return { x, y, call };
    });
    this.refreshBoards();
  }

  private refreshBoards() {
    const talk = talksOpen(game()).length > 0;
    for (const f of this.fires) f.call.setVisible(talk);
    for (const b of this.boards) b.call.setVisible(boardCalls(game(), b.board));
  }

  /** Re-draw gate tiles (rubble, a bridge) whose flag may have just been set. */
  private refreshGates() {
    const flags = new Set(game().flags);
    for (const g of this.map.gates ?? []) {
      const c = cellAt(this.map, g.x, g.y, flags);
      this.cells[g.y][g.x] = c;
      this.groundLayer.putTileAt(TILESET.index[c.base] ?? 0, g.x, g.y);
      if (c.obj) this.objLayer.putTileAt(TILESET.index[c.obj], g.x, g.y);
      else this.objLayer.removeTileAt(g.x, g.y);
    }
    this.markSideDoors();
  }

  /** Scenery outside the map's edges (see fillerFor), as far as the largest view could show. */
  private buildFiller(W: number, H: number) {
    const f = fillerFor(this.map.kind, this.map.theme);
    if (!f) return;
    // big enough for either orientation, so turning the phone doesn't uncover the edge
    const pad = Math.ceil(Math.max(this.scale.gameSize.width, this.scale.gameSize.height) / T / 2) + 2;
    const px = pad;
    const py = pad;
    const ground: number[][] = [];
    const objs: number[][] = [];
    for (let y = -py; y < H + py; y++) {
      const g: number[] = [];
      const o: number[] = [];
      for (let x = -px; x < W + px; x++) {
        const inside = x >= 0 && x < W && y >= 0 && y < H;
        // a way out at the map's edge (an open edge cell) carries on into the scenery
        const ex = Math.max(0, Math.min(W - 1, x));
        const ey = Math.max(0, Math.min(H - 1, y));
        const edge = (x < 0 || x >= W) !== (y < 0 || y >= H) ? this.cells[ey][ex] : null;
        const open = edge && (!edge.solid || edge.base === 'water' || this.exitOpen.has(`${ex},${ey}`));
        g.push(inside ? -1 : (TILESET.index[open ? edge.base : f.base] ?? -1));
        o.push(inside || open || !f.obj ? -1 : TILESET.index[f.obj]);
      }
      ground.push(g);
      objs.push(o);
    }
    for (const [data, depth] of [[ground, -12], [objs, -11]] as const) {
      const tm = this.make.tilemap({ data: data as number[][], tileWidth: T, tileHeight: T });
      const ts = tm.addTilesetImage('tiles', 'tiles', T, T, 0, 0, 0)!;
      tm.createLayer(0, ts, -px * T, -py * T)!.setDepth(depth);
    }
  }

  /**
   * Make a way out easy to spot: daylight spilling in from outside (shows through a dark cave's gloom)
   * and a bobbing arrow pointing out.
   */
  private markExit(g: ExitGroup) {
    const [dx, dy] = DIRS[g.dir];
    const cx = g.cells.reduce((a, c) => a + c.x, 0) / g.cells.length;
    const cy = g.cells.reduce((a, c) => a + c.y, 0) / g.cells.length;
    const x = cx * T + 8;
    const y = cy * T + 8;
    const across = g.cells.length;
    const glow = this.add
      .image(x + dx * 8, y + dy * 8, 'glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0xffe8b0)
      .setScale(dx ? 0.7 : 0.45 + across * 0.3, dy ? 0.7 : 0.45 + across * 0.3)
      .setAlpha(this.map.dark ? 0.85 : 0.65)
      .setDepth(DEPTH_MARK);
    // and a wider, softer patch of daylight further out, like light at the end of a tunnel
    const spill = this.add
      .image(x + dx * 26, y + dy * 26, 'glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0xfff0c8)
      .setScale(dx ? 1.1 : 0.8 + across * 0.35, dy ? 1.1 : 0.8 + across * 0.35)
      .setAlpha(this.map.dark ? 0.45 : 0.3)
      .setDepth(DEPTH_MARK);
    this.tweens.add({ targets: [glow, spill], alpha: '*=0.55', yoyo: true, repeat: -1, duration: 1100, ease: 'Sine.inOut' });
    const ANGLE: Record<ExitDir, number> = { down: 0, up: 180, left: 90, right: -90 };
    const arrow = this.add
      .image(x - dx * 2, y - dy * 2 - (dy ? 0 : 1), 'exitArrow')
      .setAngle(ANGLE[g.dir])
      .setDepth(DEPTH_MARK + 1);
    this.tweens.add({ targets: arrow, x: arrow.x + dx * 3, y: arrow.y + dy * 3, yoyo: true, repeat: -1, duration: 500, ease: 'Sine.inOut' });
    return { glow, arrow, group: g };
  }

  /** Doors into side rooms on a dark floor: lamplight, an arrow and the room's name, all seen through the gloom. */
  private markSideDoors() {
    for (const d of sideDoors(this.map, new Set(game().flags))) {
      if (this.sideDoorMarks.some((m) => m.x === d.x && m.y === d.y)) continue;
      const { arrow } = this.markExit({ cells: [{ x: d.x, y: d.y }], dir: 'up' });
      const text = this.add.bitmapText(0, 0, FONT, roomName(MAPS[d.to])).setDepth(DEPTH_MARK + 3);
      const label = this.plate(text, d.x * T + 8 - (text.width + 6) / 2, d.y * T - text.height - 4);
      this.sideDoorMarks.push({ ...d, arrow, label });
    }
  }

  /** The map an area's way out leads to right now (Brindle changes during the siege). */
  private beyond(a: AreaExit) {
    return areaName(MAPS[nightRedirect(game(), a.to)]);
  }

  /** The name of the area beyond, on a small plate over its signpost (or over the way out if there is no post). */
  private labelArea(a: AreaExit) {
    const at = a.sign ?? a.cells[0];
    const text = this.add.bitmapText(0, 0, FONT, this.beyond(a)).setDepth(DEPTH_MARK + 3);
    const w = text.width + 6;
    const h = text.height + 2;
    // over the post on a road that runs sideways, otherwise on the far side of the post from the road, so the
    // name never covers the party walking out
    const upright = a.dir === 'up' || a.dir === 'down';
    const left = upright ? (at.x < a.cells[0].x ? at.x * T - w : (at.x + 1) * T) : at.x * T + 8 - w / 2;
    return this.plate(text, left, upright ? at.y * T + 2 : at.y * T - h + 1);
  }

  /** Puts a name on its small dark plate, kept inside the map. */
  private plate(text: Phaser.GameObjects.BitmapText, left: number, y: number) {
    const w = text.width + 6;
    const x = Math.round(Math.max(1, Math.min(this.map.rows[0].length * T - w - 1, left)));
    text.setPosition(x + 3, y + 1).setTint(0xfff2c8);
    const back = this.add.rectangle(x, y, w, text.height + 2, 0x2a1c10, 0.8).setOrigin(0).setDepth(DEPTH_MARK + 2);
    this.plates.push({ text, back, x });
    return text;
  }

  /** A name plate that would run under the small map in the corner stands to the left of it instead. */
  private clearPlates() {
    const { worldView: v } = this.cameras.main;
    const { box } = this.mini;
    const map = settings().minimap !== false && !this.mini.big;
    for (const { text, back, x } of this.plates) {
      const y = back.y - v.y;
      const under = map && y < box.y + box.h && y + back.height > box.y && x - v.x < box.x + box.w && x - v.x + back.width > box.x - 2;
      const at = under ? Math.round(box.x - 2 - back.width + v.x) : x;
      if (back.x === at) continue;
      back.setX(at);
      text.setX(at + 3);
    }
  }

  private addClouds(W: number, H: number) {
    for (let i = 0; i < 6; i++) {
      const c = this.add
        .image(Math.random() * W * T, Math.random() * H * T, 'glow')
        .setTint(0x000020)
        .setAlpha(0.16)
        .setScale(3 + Math.random() * 2, 1.6 + Math.random())
        .setDepth(400);
      this.tweens.add({ targets: c, x: c.x + W * T, duration: 90000 + Math.random() * 60000, repeat: -1, onRepeat: () => (c.x = -200) });
    }
  }

  private layoutCamera() {
    const cam = this.cameras.main;
    const mw = this.map.rows[0].length * T;
    const mh = this.map.rows.length * T;
    const sw = this.scale.gameSize.width;
    const sh = this.scale.gameSize.height;
    const bx = mw < sw ? -(sw - mw) / 2 : 0;
    const by = mh < sh ? -(sh - mh) / 2 : 0;
    cam.setBounds(Math.floor(bx), Math.floor(by), Math.max(mw, sw), Math.max(mh, sh));
    cam.startFollow(this.player.spr, true, 1, 1, 0, 10);
    cam.setBackgroundColor(this.map.kind === 'world' ? 0x2f5fc8 : 0x000000);
  }

  private makeWalkerSprite(look: NpcDef['look']) {
    if (typeof look === 'string' && look.startsWith('mon:')) {
      const id = look.slice(4);
      return this.add.sprite(0, 0, `mon_${id}`).setOrigin(0.5, 1);
    }
    return this.add.sprite(0, 0, `ch_${typeof look === 'string' ? look : 'man'}`, 0).setOrigin(0.5, 1);
  }

  private newWalker(tex: string, x: number, y: number, dir: Dir): Walker {
    const w: Walker = { spr: this.add.sprite(0, 0, tex, 0).setOrigin(0.5, 1), shadow: this.add.image(0, 0, 'shadow').setAlpha(0.3), x, y, dir, stride: 0 };
    this.placeWalker(w);
    return w;
  }

  private placeWalker(w: Walker) {
    w.spr.setPosition(w.x * T + 8, w.y * T + 16);
    this.syncWalker(w);
    this.setFrame(w, 0);
  }

  private syncWalker(w: Walker) {
    w.spr.setDepth(w.spr.y + (w.bias ?? 0));
    w.shadow.setPosition(w.spr.x, w.spr.y - 1).setDepth(w.spr.y - 0.5).setVisible(w.spr.visible);
  }

  private setFrame(w: Walker, phase: number) {
    if (w.spr.texture.key.startsWith('mon_')) return;
    w.spr.setFrame(FRAME_BASE[w.dir] + phase);
    w.spr.setFlipX(w.dir === 'left');
  }

  refreshParty() {
    const st = game();
    this.player.spr.setTexture(`ch_${st.party[0].id}`, FRAME_BASE[this.player.dir]);
    const want = st.party.slice(1, 4);
    while (this.followers.length > want.length) {
      const f = this.followers.pop()!;
      f.spr.destroy();
      f.shadow.destroy();
    }
    want.forEach((h, i) => {
      let f = this.followers[i];
      if (!f) {
        f = this.newWalker(`ch_${h.id}`, this.player.x, this.player.y, this.player.dir);
        f.bias = 0.3 - i * 0.1;
        this.syncWalker(f);
        this.followers.push(f);
      }
      f.spr.setTexture(`ch_${h.id}`, FRAME_BASE[f.dir]);
    });
    // followers stand in the trail, or on the leader
    this.followers.forEach((f, i) => {
      const p = this.trail[i] ?? { x: this.player.x, y: this.player.y, dir: this.player.dir };
      f.x = p.x;
      f.y = p.y;
      f.dir = p.dir;
      this.placeWalker(f);
    });
    // aboard the ship only the ship shows
    const aboard = this.aboard();
    this.player.spr.setVisible(!aboard);
    this.player.shadow.setVisible(!aboard);
    this.showFollowers();
    if (aboard) this.shipSpr?.setFlipX(this.player.dir === 'left');
  }

  /** Followers who stand on the leader's tile, or on another follower's, stay out of sight until they step off it. */
  private showFollowers() {
    const aboard = this.aboard();
    this.followers.forEach((f, i) => {
      const on = !aboard && ![this.player, ...this.followers.slice(0, i)].some((w) => w.x === f.x && w.y === f.y);
      f.spr.setVisible(on);
      f.shadow.setVisible(on);
    });
  }

  // ------------------------------------------------------------------ the ship

  /** Is the party sailing right now? */
  private aboard() {
    return this.map.kind === 'world' && !!game().sailing && !!this.shipSpr;
  }

  private isSea(x: number, y: number) {
    const c = this.cells[y]?.[x];
    return !!c && c.base === 'water' && !c.obj;
  }

  private placeShip(x: number, y: number) {
    this.shipSpr?.setPosition(x * T + 8, y * T + 15).setDepth(y * T + 15.5);
  }

  refreshNpcs() {
    const st = game();
    for (const n of this.npcs) {
      const vis = (!n.def.showIf || hasFlag(st, n.def.showIf)) && (!n.def.hideIf || !hasFlag(st, n.def.hideIf));
      n.spr.setVisible(vis);
      n.shadow.setVisible(vis);
    }
  }

  private npcAt(x: number, y: number) {
    return this.npcs.find((n) => n.spr.visible && n.x === x && n.y === y) ?? this.npcs.find((n) => this.fills(n, x, y));
  }

  /** Does a big monster's sprite cover this tile? (Not if the party already stands in it, so that it can walk out.) */
  private fills(n: NpcObj, x: number, y: number) {
    if (!n.body || !n.spr.visible || n.x !== n.def.x || n.y !== n.def.y) return false;
    const on = (px: number, py: number) => n.body!.some((c) => c.x === px && c.y === py);
    return on(x, y) && !on(this.player.x, this.player.y);
  }

  /** The door, stairs or cave mouth open on this tile, if any. */
  private warpAt(x: number, y: number) {
    return this.map.warps.find((w) => w.x === x && w.y === y && (!w.showIf || hasFlag(game(), w.showIf)));
  }

  private chestAt(x: number, y: number) {
    return this.map.chests.find((c) => c.x === x && c.y === y);
  }

  private blocked(x: number, y: number) {
    const st = game();
    if (this.aboard()) return !this.isSea(x, y) && (this.cells[y]?.[x]?.solid ?? true);
    if (this.shipSpr && st.ship && st.ship.x === x && st.ship.y === y) return false;
    const c = this.cells[y]?.[x];
    if (!c || c.solid) return true;
    if (this.chestAt(x, y)) return true;
    if (this.npcAt(x, y)) return true;
    return false;
  }

  /** Someone who strolls about stands here (walks go round them, and they can step aside). */
  private strollerAt = (x: number, y: number) => {
    if (this.aboard()) return undefined;
    const n = this.npcAt(x, y);
    return n?.def.wander ? n : undefined;
  };

  /** Walkable for pathfinding: ignores wandering NPCs (they move), avoids still ones. */
  private passable = (x: number, y: number) => {
    // at sea the ship crosses water only (tapping the shore lands on it, see tapAt)
    if (this.aboard()) return this.isSea(x, y);
    const st = game();
    if (this.shipSpr && st.ship && st.ship.x === x && st.ship.y === y) return true;
    const c = this.cells[y]?.[x];
    if (!c || c.solid) return false;
    if (this.chestAt(x, y)) return false;
    const n = this.npcAt(x, y);
    if (n && !n.def.wander) return false;
    return true;
  };

  // ------------------------------------------------------------------ HUD + input

  private buildHud() {
    this.menuBtn = this.add.image(0, 0, 'menuBtn').setScrollFactor(0).setDepth(DEPTH_UI - 1).setAlpha(0.9);
    this.hud = new PartyHud(this.ui, game);
    this.mini = new Minimap(this.ui, () => (game().seen ??= {}));
    this.mini.enter(this.map, this.cells);
    this.layoutHud();
    this.showLocation();
  }

  private layoutHud() {
    const ins = safeInsets(this);
    this.menuBtn.setPosition(this.scale.gameSize.width - 14 - ins.right, 14 + ins.top);
    this.hud.layout(4 + ins.top);
    this.mini.layout(this.scale.gameSize.width - 4 - ins.right, 32 + ins.top);
    this.syncHud();
  }

  /** Shows or hides the party strip and redraws it when HP, MP, gold or the party changed. */
  private syncHud() {
    this.hud.setShown(settings().partyBar !== false && this.hudOff === 0);
    this.hud.update();
    this.ui.topInset = this.hud.bottom;
    this.mini.setShown(settings().minimap !== false && this.hudOff === 0);
    if (this.mini.big && (this.ui.busy || this.busy)) this.mini.toggle();
  }

  /** Runs `f` with the party strip hidden (for menus that cover the top of the screen). */
  private async withoutHud<T>(f: () => Promise<T>): Promise<T> {
    this.hudOff++;
    this.syncHud();
    try {
      return await f();
    } finally {
      this.hudOff--;
      this.syncHud();
    }
  }

  private showLocation() {
    if (this.map.kind !== 'world') this.ui.toast(this.map.name);
  }

  private setupInput() {
    const kb = this.input.keyboard!;
    this.keys = kb.addKeys({ up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D' }) as Record<string, Phaser.Input.Keyboard.Key>;
    kb.on('keydown', (e: KeyboardEvent) => {
      unlockAudio();
      if (this.ui.busy || this.busy) return;
      if (e.key === 'z' || e.key === 'Z' || e.key === 'Enter' || e.key === ' ') void this.interact();
      if (e.key === 'x' || e.key === 'X' || e.key === 'Escape' || e.key === 'm' || e.key === 'M') void this.openMenu();
    });

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      unlockAudio();
      if (this.ui.busy || this.busy) return;
      this.dropJoy();
      this.joy = {
        active: false,
        ox: p.x,
        oy: p.y,
        dir: null,
        id: p.id,
        ring: this.add.image(p.x, p.y, 'joyRing').setScrollFactor(0).setDepth(DEPTH_UI - 2).setAlpha(0).setVisible(false),
        knob: this.add.image(p.x, p.y, 'joyKnob').setScrollFactor(0).setDepth(DEPTH_UI - 2).setAlpha(0).setVisible(false),
      };
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const j = this.joy;
      if (!j || !p.isDown || p.id !== j.id) return;
      const dx = p.x - j.ox;
      const dy = p.y - j.oy;
      const d = Math.hypot(dx, dy);
      if (!j.active && d > 10) {
        j.active = true;
        this.path = [];
        this.marker.setVisible(false);
        j.ring.setVisible(true).setAlpha(0.35);
        j.knob.setVisible(true).setAlpha(0.6);
      }
      if (j.active) {
        const k = Math.min(d, 20);
        j.knob.setPosition(j.ox + (dx / (d || 1)) * k, j.oy + (dy / (d || 1)) * k);
        j.dir = d < 6 ? null : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      }
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const j = this.joy;
      this.joy = null;
      if (j) {
        j.ring.destroy();
        j.knob.destroy();
      }
      if (this.ui.busy || this.busy) return;
      if (j?.active) return;
      if (Math.hypot(p.upX - p.downX, p.upY - p.downY) > 10) return;
      // menu button
      if (Phaser.Math.Distance.Between(p.x, p.y, this.menuBtn.x, this.menuBtn.y) < 16) {
        void this.openMenu();
        return;
      }
      if (this.mini.contains(p.x, p.y)) return this.mini.toggle();
      // the party strip opens the menu too, instead of walking under it
      if (this.hud.contains(p.x, p.y)) {
        void this.openMenu();
        return;
      }
      this.tapAt(p.worldX, p.worldY);
    });
  }

  private tapAt(wx: number, wy: number) {
    const tx = Math.floor(wx / T);
    let ty = Math.floor(wy / T);
    // the top of a bounty board and its "!" stand over the tile behind it
    if (!this.interactableAt(tx, ty) && this.boards.some((b) => b.x === tx && b.y === ty + 1)) ty++;
    const pl = this.player;
    if (tx === pl.x && ty === pl.y) {
      void this.interact();
      return;
    }
    const target = this.interactableAt(tx, ty);
    const dist = Math.abs(tx - pl.x) + Math.abs(ty - pl.y);
    this.shoreGoal = null;
    // at sea, tapping walkable shore sails next to it and lands
    const shore = this.aboard() && !this.isSea(tx, ty) && !this.cells[ty]?.[tx]?.solid;
    if (shore && dist === 1 && !this.moving) {
      this.tryStep(tx > pl.x ? 'right' : tx < pl.x ? 'left' : ty > pl.y ? 'down' : 'up');
      return;
    }
    if (target && dist === 1 && !this.moving) {
      this.face(pl, tx > pl.x ? 'right' : tx < pl.x ? 'left' : ty > pl.y ? 'down' : 'up');
      void this.interact();
      return;
    }
    if (target && dist === 2 && (tx === pl.x || ty === pl.y) && !this.moving && this.cells[(ty + pl.y) / 2]?.[(tx + pl.x) / 2]?.obj === 'counter') {
      this.faceToward(tx, ty);
      void this.interact();
      return;
    }
    // walk there (to a neighbouring tile if the tap was on something solid)
    let goals: { x: number; y: number }[] = [{ x: tx, y: ty }];
    const stroller = this.strollerAt(tx, ty);
    if (stroller || !this.passable(tx, ty)) {
      goals = (['up', 'down', 'left', 'right'] as Dir[])
        .map((d) => ({ x: tx + DIRS[d][0], y: ty + DIRS[d][1] }))
        .filter((g) => this.passable(g.x, g.y));
      // shopkeepers: talk across the counter from the customer's side
      const across = (['up', 'down', 'left', 'right'] as Dir[])
        .filter((d) => this.cells[ty + DIRS[d][1]]?.[tx + DIRS[d][0]]?.obj === 'counter')
        .map((d) => ({ x: tx + DIRS[d][0] * 2, y: ty + DIRS[d][1] * 2 }))
        .filter((g) => this.passable(g.x, g.y));
      if (across.length && !stroller) goals = across;
      if (this.cells[ty]?.[tx]?.obj === 'counter') goals = [];
      // a big monster can be tapped anywhere on its body: walk up to its nearest side
      const big = this.npcAt(tx, ty);
      if (big?.body) goals = big.body.flatMap((c) => Object.values(DIRS).map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy }))).filter((g) => this.passable(g.x, g.y));
    }
    // at sea, a tap further inland (such as on the lighthouse) lands on the shore beside it
    const landings = new Map<string, { x: number; y: number }>();
    if (shore && !goals.length) {
      for (const [dx, dy] of Object.values(DIRS)) {
        const land = { x: tx + dx, y: ty + dy };
        if (this.cells[land.y]?.[land.x]?.solid ?? true) continue;
        for (const [ex, ey] of Object.values(DIRS)) {
          const g = { x: land.x + ex, y: land.y + ey };
          if (!this.passable(g.x, g.y)) continue;
          goals.push(g);
          landings.set(`${g.x},${g.y}`, land);
        }
      }
    }
    const start = { x: pl.x, y: pl.y };
    const best = this.walkTo(goals);
    if (!best) {
      sfx('bump');
      return;
    }
    this.path = best;
    this.pathEnds = goals;
    this.wait = null;
    const last = best[best.length - 1] ?? start;
    // the part of a big monster beside where the walk ends, otherwise the tapped tile itself
    const touch = this.npcAt(tx, ty)?.body?.find((c) => Math.abs(c.x - last.x) + Math.abs(c.y - last.y) === 1) ?? { x: tx, y: ty };
    this.pathGoal = target ? touch : null;
    if (shore) this.shoreGoal = landings.get(`${last.x},${last.y}`) ?? { x: tx, y: ty };
    this.marker.setPosition(last.x * T + 8, last.y * T + 8).setVisible(best.length > 0);
    if (!best.length && target) {
      this.faceToward(touch.x, touch.y);
      void this.interact();
    }
  }

  private walkTo(goals: { x: number; y: number }[]) {
    const { rows, kind } = this.map;
    // doors and cave mouths on the way are walked around, unless one was tapped
    const door = (x: number, y: number) => !!this.warpAt(x, y) && !(goals.length === 1 && goals[0].x === x && goals[0].y === y);
    const at = { open: this.passable, person: (x: number, y: number) => !!this.strollerAt(x, y), door };
    return findWalk({ x: this.player.x, y: this.player.y }, goals, at, rows[0].length, rows.length, kind === 'world' ? 400 : 1500);
  }

  /** Before each step of a tapped walk: goes round anyone now in the way. False while the only way is shut. */
  private wayClear(time: number): boolean {
    if (this.path.some((p) => this.strollerAt(p.x, p.y)) && time >= (this.wait?.next ?? 0)) {
      const p = this.walkTo(this.pathEnds);
      if (this.wait) this.wait.next = time + 250;
      if (p) {
        this.path = p;
        const end = p[p.length - 1] ?? this.player;
        this.marker.setPosition(end.x * T + 8, end.y * T + 8);
      }
    }
    const next = this.path[0];
    const n = next && this.strollerAt(next.x, next.y);
    if (!n) {
      this.wait = null;
      return true;
    }
    this.setFrame(this.player, 0);
    this.wait ??= { since: time, next: time + 250 };
    if (!n.moving) this.stepAside(n);
    if (time - this.wait.since > 4000) {
      this.path = [];
      this.pathGoal = null;
      this.wait = null;
      this.marker.setVisible(false);
    }
    return false;
  }

  private interactableAt(x: number, y: number) {
    return !!(this.npcAt(x, y) || this.chestAt(x, y) || this.map.objects?.some((o) => o.x === x && o.y === y) || this.signs.has(`${x},${y}`) || this.cells[y]?.[x]?.obj === 'counter');
  }

  private faceToward(x: number, y: number) {
    const pl = this.player;
    const dx = x - pl.x;
    const dy = y - pl.y;
    this.face(pl, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
  }

  private face(w: Walker, d: Dir) {
    w.dir = d;
    this.setFrame(w, 0);
  }

  /** What the small map shows besides the ground. */
  private mapMarks(): MapMark[] {
    const st = game();
    const m = this.map;
    const out: MapMark[] = [];
    for (const w of m.warps) if (!w.showIf || hasFlag(st, w.showIf)) out.push({ x: w.x, y: w.y, kind: 'exit' });
    for (const e of this.exits) out.push({ ...e.cells[e.cells.length >> 1], kind: 'exit' });
    this.cells.forEach((row, y) => row.forEach((c, x) => c.obj === 'campfire' && out.push({ x, y, kind: 'fire' })));
    for (const { x, y } of this.boards) out.push({ x, y, kind: 'board' });
    // a town keeps its hidden chests to itself
    if (m.kind !== 'town') for (const c of m.chests) if (!hasFlag(st, 'chest:' + c.id)) out.push({ x: c.x, y: c.y, kind: 'chest' });
    for (const n of this.npcs) if (n.spr.visible) out.push({ x: n.x, y: n.y, kind: String(n.def.look).startsWith('mon:') ? 'foe' : 'person' });
    return out;
  }

  // ------------------------------------------------------------------ update loop

  update(time: number) {
    const dt = time - this.lastTime;
    this.lastTime = time;
    tick(dt);
    this.animTick += dt;
    if (this.animTick > 420) {
      this.animTick = 0;
      this.animateTiles();
    }
    if (this.darkness) this.darkness.setPosition(this.player.spr.x, this.player.spr.y - 8);
    this.wanderNpcs(time);
    this.syncHud();
    this.mini.update(this.player.x, this.player.y, this.player.dir, () => this.mapMarks(), time);
    this.clearPlates();
    if (this.busy || this.ui.busy) return void (this.wantMenu = false);
    if (this.moving) return;
    if (this.wantMenu) return void this.openMenu();

    let dir: Dir | null = null;
    const k = this.keys;
    if (k.up.isDown || k.w.isDown) dir = 'up';
    else if (k.down.isDown || k.s.isDown) dir = 'down';
    else if (k.left.isDown || k.a.isDown) dir = 'left';
    else if (k.right.isDown || k.d.isDown) dir = 'right';
    if (this.joy?.active && this.joy.dir) dir = this.joy.dir;
    if (dir) {
      this.path = [];
      this.pathGoal = null;
      this.shoreGoal = null;
      this.marker.setVisible(false);
      this.tryStep(dir);
      return;
    }
    if (this.path.length) {
      if (!this.wayClear(time)) return;
      const next = this.path.shift();
      if (!next) return void this.marker.setVisible(false);
      const pl = this.player;
      const d: Dir = next.x > pl.x ? 'right' : next.x < pl.x ? 'left' : next.y > pl.y ? 'down' : 'up';
      if (!this.tryStep(d)) {
        this.path = [];
        this.marker.setVisible(false);
      }
      if (!this.path.length) this.marker.setVisible(false);
      return;
    }
    if (this.shoreGoal) {
      const g = this.shoreGoal;
      this.shoreGoal = null;
      const pl = this.player;
      if (Math.abs(g.x - pl.x) + Math.abs(g.y - pl.y) === 1) this.tryStep(g.x > pl.x ? 'right' : g.x < pl.x ? 'left' : g.y > pl.y ? 'down' : 'up');
      return;
    }
    if (this.pathGoal) {
      const g = this.pathGoal;
      this.pathGoal = null;
      const pl = this.player;
      const dx = g.x - pl.x;
      const dy = g.y - pl.y;
      const adjacent = Math.abs(dx) + Math.abs(dy) === 1;
      const acrossCounter = (Math.abs(dx) === 2 && dy === 0) || (Math.abs(dy) === 2 && dx === 0) ? this.cells[pl.y + dy / 2]?.[pl.x + dx / 2]?.obj === 'counter' : false;
      if (adjacent || acrossCounter) {
        this.faceToward(g.x, g.y);
        void this.interact();
      }
    }
  }

  private frameAnim = 0;
  private glows = new Map<string, Phaser.GameObjects.Image>();
  private exits: ExitGroup[] = [];
  /** cells past an 'X' gap that are drawn as floor (still solid) so the way out reads as a passage */
  private exitOpen = new Set<string>();
  /** signposts at the ways into neighbouring areas, by tile, and the name plates over them */
  private signs = new Map<string, AreaExit>();
  boards: { x: number; y: number; board: string; call: Phaser.GameObjects.Image }[] = [];
  fires: { x: number; y: number; call: Phaser.GameObjects.Image }[] = [];
  areaLabels: Phaser.GameObjects.BitmapText[] = [];
  /** every name plate on the map, and where it belongs */
  private plates: { text: Phaser.GameObjects.BitmapText; back: Phaser.GameObjects.Rectangle; x: number }[] = [];
  sideDoorMarks: { x: number; y: number; to: string; arrow: Phaser.GameObjects.Image; label: Phaser.GameObjects.BitmapText }[] = [];
  exitMarks: { glow: Phaser.GameObjects.Image; arrow: Phaser.GameObjects.Image; group: ExitGroup }[] = [];
  private animateTiles() {
    this.frameAnim++;
    const tex = this.textures.get('tiles');
    const src = tex.getSourceImage() as HTMLCanvasElement;
    const ctx = src.getContext('2d');
    if (!ctx) return;
    for (const a of TILESET.animated) {
      const f = a.frames[this.frameAnim % a.frames.length];
      const x = (a.slot % TILE_COLS) * T;
      const y = Math.floor(a.slot / TILE_COLS) * T;
      ctx.putImageData(new ImageData(new Uint8ClampedArray(f.data), T, T), x, y);
    }
    // push the update to the GPU
    tex.source[0]?.update();
  }

  private wanderNpcs(time: number) {
    if (this.busy || this.ui.busy) return;
    for (const n of this.npcs) {
      if (!n.def.wander || !n.spr.visible || n.moving || time < n.nextWander) continue;
      // someone the party is walking up to waits for it
      if (this.pathGoal?.x === n.x && this.pathGoal.y === n.y) continue;
      n.nextWander = time + 1400 + Math.random() * 2600;
      const d = (['up', 'down', 'left', 'right'] as Dir[])[Math.floor(Math.random() * 4)];
      const nx = n.x + DIRS[d][0];
      const ny = n.y + DIRS[d][1];
      n.dir = d;
      this.setFrame(n, 0);
      if (Math.abs(nx - n.homeX) > 2 || Math.abs(ny - n.homeY) > 2) continue;
      if (!this.roomFor(nx, ny) || this.onPath(nx, ny)) continue;
      this.stroll(n, d);
    }
  }

  private onPath(x: number, y: number) {
    return this.path.some((p) => p.x === x && p.y === y);
  }

  /** Can someone strolling about step here? Never into a doorway, where they would shut it. */
  private roomFor(x: number, y: number) {
    return !this.blocked(x, y) && !this.warpAt(x, y) && ![this.player, ...this.followers].some((w) => w.x === x && w.y === y);
  }

  /** Out of the party's way if there is room beside it, otherwise further along it. */
  private stepAside(n: NpcObj) {
    const free = (Object.keys(DIRS) as Dir[]).filter((d) => this.roomFor(n.x + DIRS[d][0], n.y + DIRS[d][1]));
    const d = free.find((d) => !this.onPath(n.x + DIRS[d][0], n.y + DIRS[d][1])) ?? free[0];
    if (d) this.stroll(n, d);
  }

  private stroll(n: NpcObj, d: Dir) {
    const nx = n.x + DIRS[d][0];
    const ny = n.y + DIRS[d][1];
    n.dir = d;
    n.moving = true;
    n.x = nx;
    n.y = ny;
    this.setFrame(n, 1 + (n.stride++ % 2));
    this.tweens.add({
      targets: n.spr,
      x: nx * T + 8,
      y: ny * T + 16,
      duration: STEP_MS * 1.4,
      onUpdate: () => this.syncWalker(n),
      onComplete: () => {
        n.moving = false;
        this.setFrame(n, 0);
        this.syncWalker(n);
      },
    });
  }

  private tryStep(dir: Dir): boolean {
    const pl = this.player;
    pl.dir = dir;
    const nx = pl.x + DIRS[dir][0];
    const ny = pl.y + DIRS[dir][1];
    // stepping off the edge of a town leaves it
    const W = this.map.rows[0].length;
    const H = this.map.rows.length;
    if ((nx < 0 || ny < 0 || nx >= W || ny >= H) && this.map.exit) {
      void this.leave();
      return true;
    }
    if (this.blocked(nx, ny)) {
      this.setFrame(pl, 0);
      return false;
    }
    const st = game();
    if (this.aboard()) {
      if (this.isSea(nx, ny)) return this.sail(dir, nx, ny);
      // stepping onto the shore: the ship stays moored where it is, the party walks off it
      st.sailing = false;
      this.trail = [];
      for (const f of this.followers) {
        f.x = pl.x;
        f.y = pl.y;
        this.placeWalker(f);
      }
      this.refreshParty();
      sfx('door');
      playMusic(nightMusic(game(), this.map));
    }
    const boarding = !!this.shipSpr && !!st.ship && !st.sailing && st.ship.x === nx && st.ship.y === ny;
    this.moving = true;
    this.trail.unshift({ x: pl.x, y: pl.y, dir: pl.dir });
    this.trail.length = Math.min(this.trail.length, 4);
    pl.x = nx;
    pl.y = ny;
    this.animateStep(pl, () => {
      this.moving = false;
      game().x = pl.x;
      game().y = pl.y;
      game().dir = pl.dir;
      game().steps++;
      if (boarding) {
        game().sailing = true;
        this.path = [];
        this.marker.setVisible(false);
        this.refreshParty();
        sfx('confirm');
        playMusic('sea');
        return;
      }
      void this.arrived();
    });
    this.followers.forEach((f, i) => {
      const t = this.trail[i];
      if (!t) return;
      const d: Dir = t.x > f.x ? 'right' : t.x < f.x ? 'left' : t.y > f.y ? 'down' : t.y < f.y ? 'up' : f.dir;
      f.dir = d;
      f.x = t.x;
      f.y = t.y;
      this.animateStep(f);
    });
    this.showFollowers();
    return true;
  }

  /** One step at sea: the ship and the (hidden) party move together; no monsters on the water. */
  private sail(dir: Dir, nx: number, ny: number) {
    const pl = this.player;
    const st = game();
    this.moving = true;
    pl.x = nx;
    pl.y = ny;
    st.ship = { x: nx, y: ny };
    if (dir === 'left' || dir === 'right') this.shipSpr!.setFlipX(dir === 'left');
    for (const f of this.followers) {
      f.x = nx;
      f.y = ny;
    }
    this.tweens.add({ targets: this.shipSpr, x: nx * T + 8, y: ny * T + 15, duration: STEP_MS * 0.8, onUpdate: () => this.shipSpr!.setDepth(this.shipSpr!.y + 0.5) });
    this.animateStep(pl, () => {
      this.moving = false;
      st.x = nx;
      st.y = ny;
      st.dir = dir;
      for (const f of this.followers) this.placeWalker(f);
      this.refreshParty();
    });
    return true;
  }

  private animateStep(w: Walker, done?: () => void) {
    w.stride++;
    this.setFrame(w, 1 + (w.stride % 2));
    this.tweens.add({
      targets: w.spr,
      x: w.x * T + 8,
      y: w.y * T + 16,
      duration: STEP_MS,
      onUpdate: (tw) => {
        this.syncWalker(w);
        if (tw.progress > 0.5) this.setFrame(w, 0);
      },
      onComplete: () => {
        this.syncWalker(w);
        done?.();
      },
    });
  }

  private async arrived() {
    const st = game();
    const m = this.map;
    const pl = this.player;
    const ch = m.rows[pl.y][pl.x];
    // doors and stairs
    const warp = this.warpAt(pl.x, pl.y);
    if (warp) {
      this.path = [];
      this.marker.setVisible(false);
      sfx('door');
      await this.warp(warp.to, warp.tx, warp.ty, warp.dir ?? pl.dir);
      return;
    }
    if (ch === 'X' && m.exit) {
      this.path = [];
      await this.leave();
      return;
    }
    // story triggers
    const trig = m.triggers.find((t) => t.x === pl.x && t.y === pl.y && (!t.unless || !hasFlag(st, t.unless)) && (!t.if || hasFlag(st, t.if)));
    if (trig) {
      this.path = [];
      this.marker.setVisible(false);
      // Try again puts the party back on the tile it came from
      const from = this.trail[0];
      await this.runScript(trig.script, from && !st.sailing ? { at: { x: from.x, y: from.y } } : { then: trig.script });
      return;
    }
    // random encounters
    const cell = this.cells[pl.y][pl.x];
    const zone = m.zones?.find((z) => pl.x >= z.x0 && pl.x <= z.x1 && pl.y >= z.y0 && pl.y <= z.y1);
    if (zone && cell.enc > 0 && !(window as unknown as { __noEnc?: boolean }).__noEnc) {
      this.encCounter -= cell.enc;
      if (this.encCounter <= 0) {
        this.encCounter = 14 + Math.floor(Math.random() * 18);
        const troop = nightTroop(st, m, zone.troops[Math.floor(Math.random() * zone.troops.length)]);
        if (outclassed(st, troop)) {
          this.ui.toast(brushAside(st, troop), 2200);
          sfx('hit');
          return;
        }
        this.path = [];
        this.marker.setVisible(false);
        remember();
        const r = await this.battle(troop, { roam: m.id, won: () => this.keep() });
        if (r === 'lose') this.gameOver();
        else this.keep();
      }
    }
  }

  private async leave() {
    const ex = this.map.exit!;
    sfx('door');
    await this.warp(ex.to, ex.tx, ex.ty, 'down');
  }

  async warp(to: string, x: number, y: number, dir: Dir, then?: string) {
    this.busy = true;
    await this.fade(true, 220);
    const st = game();
    st.map = nightRedirect(st, to);
    restTide(st, st.map);
    st.x = x;
    st.y = y;
    st.dir = dir;
    st.then = then;
    this.busy = false;
    this.scene.restart(then ? { then } : {});
  }

  /**
   * Closes or opens a black curtain. It hangs over the map, the party strip and the menu button but under the windows
   * (a camera fade would cover those too), because scripts tell parts of the story while it is closed. A curtain that is
   * closed already stays closed.
   */
  private fade(out: boolean, ms = 300): Promise<void> {
    return new Promise((resolve) => {
      this.curtain ??= this.add.rectangle(0, 0, 8000, 8000, 0x000000).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH_UI - 0.5).setAlpha(out ? 0 : 1);
      this.tweens.add({ targets: this.curtain, alpha: out ? 1 : 0, duration: ms });
      this.time.delayedCall(ms + 10, () => resolve());
    });
  }

  // ------------------------------------------------------------------ interaction

  private async interact() {
    if (this.busy || this.ui.busy || this.moving) return;
    const pl = this.player;
    let tx = pl.x + DIRS[pl.dir][0];
    let ty = pl.y + DIRS[pl.dir][1];
    if (this.cells[ty]?.[tx]?.obj === 'counter') {
      tx += DIRS[pl.dir][0];
      ty += DIRS[pl.dir][1];
    }
    const npc = this.npcAt(tx, ty);
    if (npc) {
      const opposite: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };
      if (!npc.spr.texture.key.startsWith('mon_')) this.face(npc, opposite[pl.dir]);
      await this.runScript(npc.def.talk);
      return;
    }
    const chest = this.chestAt(tx, ty);
    if (chest) {
      const st = game();
      const key = 'chest:' + chest.id;
      if (hasFlag(st, key)) {
        await this.ui.say('It\'s empty.');
        return;
      }
      setFlag(st, key);
      this.objLayer.putTileAt(TILESET.index.chestOpen, tx, ty);
      sfx('chest');
      if (chest.gold) {
        st.gold += chest.gold;
        await this.ui.say(`Found ${chest.gold} gold!`);
      } else if (chest.item) {
        addItem(st, chest.item, chest.count ?? 1);
        await this.ui.say(`Found ${chest.count && chest.count > 1 ? chest.count + ' x ' : ''}${ITEMS[chest.item].name}!`);
      }
      this.keep();
      return;
    }
    const sign = this.signs.get(`${tx},${ty}`);
    if (sign) {
      const WAY: Record<ExitDir, string> = { up: 'north', down: 'south', left: 'west', right: 'east' };
      await this.ui.say(`The sign points ${WAY[sign.dir]}: ${this.beyond(sign)}.`);
      return;
    }
    const obj = this.map.objects?.find((o) => o.x === tx && o.y === ty);
    if (obj) {
      await this.runScript(obj.script);
      // a taken object (the shard's crystal) leaves its empty tile behind
      if (obj.emptyIf && obj.emptyTile && hasFlag(game(), obj.emptyIf) && this.cells[ty][tx].obj !== obj.emptyTile) {
        this.cells[ty][tx].obj = obj.emptyTile;
        this.objLayer.putTileAt(TILESET.index[obj.emptyTile], tx, ty);
        const gl = this.glows.get(`${tx},${ty}`);
        if (gl) {
          this.tweens.killTweensOf(gl);
          gl.destroy();
          this.glows.delete(`${tx},${ty}`);
        }
      }
      return;
    }
  }

  async runScript(id: string, again: Parameters<typeof remember>[0] = {}) {
    const f = SCRIPTS[id];
    if (!f) return;
    this.busy = true;
    const top = !this.scripts++;
    if (top) remember(again);
    const visit = this.visit;
    try {
      await f(top ? resumable(id, this.ctx(), () => this.keep()) : this.ctx());
    } catch (e) {
      if (visit === this.visit) this.trouble(e);
      else console.error(e);
    }
    if (visit !== this.visit) return;
    this.busy = false;
    this.scripts--;
    if (this.over || this.scripts) return;
    if (game().then === id) game().then = undefined;
    delete game().fought;
    this.keep();
  }

  ctx(): Ctx {
    const ui = this.ui;
    return {
      st: game(),
      say: (t, who) => ui.say(t, who || undefined),
      ask: (t, who) => ui.ask(t, who),
      choose: (rows, title, o) => storyMenu(ui, rows, title, o),
      shop: (id, who) => this.withoutHud(() => shopFlow(ui, id, who)),
      inn: (price, who) =>
        innFlow(ui, price, who, async () => {
          await this.fade(true, 500);
          sfx('inn');
          await new Promise((r) => this.time.delayedCall(1200, r));
          await this.fade(false, 500);
        }),
      battle: async (troop, o) => {
        const r = await this.battle(troop, o);
        if (r === 'lose' && !o?.loseOk) this.gameOver();
        // the script goes on: keep the party still through any pause in it (runScript lets go at the end)
        else this.busy = true;
        return r;
      },
      refresh: () => {
        this.refreshGates();
        this.refreshBoards();
        this.refreshNpcs();
        this.refreshParty();
      },
      fadeOut: (ms) => this.fade(true, ms),
      fadeIn: (ms) => this.fade(false, ms),
      wait: (ms) => new Promise((r) => this.time.delayedCall(ms, r)),
      music: (n) => playMusic(n),
      sfx: (n) => sfx(n as Parameters<typeof sfx>[0]),
      toast: (s) => ui.toast(s),
      warp: (m, x, y, d, then) => this.warp(m, x, y, d ?? 'down', then),
      face: (id, d) => {
        const w = id === 'player' ? this.player : this.npcs.find((n) => n.def.id === id);
        if (w) this.face(w, d);
      },
      walk: async (id, steps) => {
        const n = this.npcs.find((x) => x.def.id === id);
        if (!n) return;
        for (const d of steps) {
          n.dir = d;
          n.x += DIRS[d][0];
          n.y += DIRS[d][1];
          await new Promise<void>((r) => this.animateStep(n, r));
        }
        this.setFrame(n, 0);
      },
      shake: () => this.cameras.main.shake(300, 0.01),
      flash: (c = 0xffffff) => this.cameras.main.flash(400, (c >> 16) & 255, (c >> 8) & 255, c & 255),
      ending: async () => {
        await this.fade(true, 1200);
        this.scene.start('credits');
      },
    };
  }

  // ------------------------------------------------------------------ battle + menu

  battle(troop: string, o: Parameters<Ctx['battle']>[1] = {}): Promise<'win' | 'lose' | 'escape'> {
    const { music, tide, loseOk, lights, onward, noRun, roam, memory, at, ends, won } = o;
    return new Promise((resolve) => {
      this.busy = true;
      this.dropJoy();
      sfx('encounter');
      const cam = this.cameras.main;
      cam.flash(90, 255, 255, 255);
      this.time.delayedCall(140, () => cam.flash(90, 255, 255, 255));
      this.tweens.add({ targets: cam, zoom: 1.6, duration: 420, ease: 'Quad.in' });
      this.time.delayedCall(260, () => cam.fadeOut(180, 0, 0, 0));
      this.time.delayedCall(460, () => {
        cam.setZoom(1);
        this.scene.launch('battle', {
          troop,
          at,
          memory,
          bg: at ? MAPS[at].battleBg : this.map.zones?.find((z) => z.battleBg && this.player.x >= z.x0 && this.player.x <= z.x1 && this.player.y >= z.y0 && this.player.y <= z.y1)?.battleBg ?? this.map.battleBg,
          music,
          tide,
          loseOk,
          lights,
          onward,
          noRun,
          roam,
          ends,
          won,
          onError: (e: unknown) => this.trouble(e),
          onDone: (r: 'win' | 'lose' | 'escape') => {
            this.busy = false;
            if (r === 'lose' && !loseOk) {
              resolve(r);
              return;
            }
            this.scene.wake('world');
            this.refreshParty();
            resolve(r);
          },
        });
        this.scene.sleep('world');
      });
    });
  }

  /** Lets go of the joystick. A map that sleeps through a fight never hears the finger lift. */
  private dropJoy() {
    this.joy?.ring.destroy();
    this.joy?.knob.destroy();
    this.joy = null;
  }

  private gameOver() {
    this.over = true;
    this.scene.stop('world');
    this.scene.start('gameover');
  }

  /** Something broke in a scene or a battle: say so and offer the saves, rather than leave a black or frozen screen. */
  private trouble(e: unknown) {
    console.error(e);
    if (this.over) return;
    this.over = true;
    this.scene.stop('battle');
    this.scene.stop('world');
    this.scene.start('gameover', { broken: true });
  }

  /** the menu was asked for in the middle of a step: it opens when the step is done */
  private wantMenu = false;
  private async openMenu() {
    if (this.busy || this.ui.busy) return;
    this.path = [];
    this.marker.setVisible(false);
    this.wantMenu = this.moving;
    if (this.wantMenu) return;
    this.busy = true;
    let went: Awaited<ReturnType<typeof openFieldMenu>> = {};
    try {
      went = await this.withoutHud(() => openFieldMenu(this.ui, this.map.name));
    } finally {
      this.busy = false;
      this.refreshParty();
    }
    // Teleport: off to a town
    const { warp, title } = went;
    if (warp) return this.warp(warp.to, warp.x, warp.y, warp.dir);
    this.keep();
    if (title) {
      this.over = true;
      this.scene.start('title', { open: true });
    }
  }
}
