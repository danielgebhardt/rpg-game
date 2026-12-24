/** Turns a map (rows of characters) into a lit 3D scene. */
import * as THREE from 'three';
import type { MapDef } from '../../core/data/maps';
import { campfiresOf } from '../../core/data/bonds';
import { boardsOf } from '../../core/data/bounties';
import { areaExits, cellAt, exitGroups, fillerFor, sideDoors, type AreaExit, type Cell, type ExitGroup } from '../../core/world/legend';
import { Geo, mat } from './geo';
import { hash2, vnoise } from './noise';
import { buildGround, buildWater, built, isWater, makeLand, PAD, PEAKS, type Land } from './ground';
import { buildWalls, findHouses, glowcap, house, WALL_STYLE } from './build';
import { bush, fallback, PROPS, tree, TREES, tuft, type At, type Ctx3 } from './props';
import { Glows, litTiles, pool, shaft, sky, smoke, weather, type Weather } from './air';
import { DAY, type Emitter, type Mood } from './stage';
import { ICONS } from './icons';
import type { Skin } from './skin';
import { lookOf, type Look } from './townlook';
import { townHouse } from './towns';
import { caveCaps, dressDungeon, roomMood } from './dungeon';
import { furnish, roomLook } from './rooms';
import './props2';
import './props3';

/** shard crystals, by the script that takes them */
const SHARD: Record<string, number> = { crystal1: 0xffa648, crystal2: 0x70f0b8 };

export const STEP: Record<string, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

const mood = (o: Partial<Mood>): Mood => ({ ...DAY, ...o });
const CAVE = mood({ sunPower: 0.95, sun: 0x90a8ff, sunFrom: [-0.3, 0.9, 0.35], sky: 0x4a6a9a, ground: 0x3a2c30, ambient: 1.55, fog: 0x0a0e18, fogNear: 6, fogFar: 26, back: 0x04050a, saturation: 1.1, shadows: 0xd8e4ff, lights: 0xfff0dc, bloom: 0.8, vignette: 0.62, cloud: 0, wind: 0.25, lantern: 19, exposure: 1.18 });
const ROOM = mood({ sunPower: 2.5, sun: 0xffe0b0, sunFrom: [-0.45, 0.8, 0.5], sky: 0xffe8cc, ground: 0x8a6a4c, ambient: 1.35, fog: 0x100a08, fogNear: 20, fogFar: 60, back: 0x070504, bloom: 0.6, vignette: 0.55, cloud: 0, wind: 0.2, shadows: 0xece4ff });
const NIGHT: Partial<Mood> = { sun: 0x7898e8, sunPower: 1.15, sunFrom: [0.5, 0.8, 0.45], sky: 0x3c5aa8, ground: 0x2a2c48, ambient: 0.75, fog: 0x182040, back: 0x101830, fogNear: 6, fogFar: 34, saturation: 1.05, shadows: 0xd0dcff, lights: 0xfff0e0, bloom: 0.85, vignette: 0.55, cloud: 0.35, lantern: 5 };

export function moodFor(map: MapDef, night: boolean): Mood {
  const t = map.theme;
  let m: Mood;
  if (map.kind === 'interior') m = t === 'manor' ? mood({ ...ROOM, sun: 0xb0b8ff, sunPower: 0.8, sky: 0xc09080, ambient: 0.6, lantern: 7 }) : ROOM;
  else if (map.kind === 'town') {
    m = mood({ sunPower: 3.3, sun: 0xffd49a, sunFrom: [-0.72, 0.62, 0.42], fog: 0xd8cca8, back: 0xb8c0a8 });
    if (t === 'snow' || t === 'ice') m = mood({ sun: 0xffe8d0, sunPower: 2.4, sky: 0xa8c8ff, ground: 0x90a0c0, fog: 0xc8d8ec, back: 0xb0c4dc, cloud: 0.4, saturation: 1.0 });
    if (t === 'ash') m = mood({ sun: 0xff9a60, sunPower: 2.3, sky: 0x8a6a78, ground: 0x5a3a34, fog: 0x6a4640, back: 0x4a3030 });
    if (t === 'moor') m = mood({ sun: 0xd8c0e8, sunPower: 1.8, sky: 0x8a88b0, ground: 0x5a5048, fog: 0x7a7490, back: 0x5a5874, cloud: 0.7 });
    if (t === 'coast') m = mood({ sun: 0xfff0d0, sky: 0x98d0ff, fog: 0xbcdce8, back: 0x90c0d8 });
    if (t === 'kiln') m = mood({ sun: 0xffb880, sunPower: 2.8, sky: 0xb088c0, fog: 0xc09890, back: 0x886878 });
    if (t === 'vale') m = mood({ sun: 0xffa860, sunPower: 2.7, sunFrom: [-0.8, 0.45, 0.4], sky: 0x8878b0, ground: 0x7a5030, fog: 0xb07858, back: 0x6a4a58 });
    if (t === 'camp' || t === 'dusk') m = mood({ ...NIGHT, sun: 0xa080e0, sky: 0x4a3a78, fog: 0x2a1c40, back: 0x181028 });
  } else if (map.kind === 'world') m = mood({ sunPower: 3.2, sunFrom: [-0.6, 0.72, 0.45], fog: 0xc0d4e0, back: 0xa0c0d8, fogNear: 12, fogFar: 50, cloud: 0.7 });
  else {
    m = map.dark ? { ...CAVE } : mood({ ...CAVE, ambient: 0.9, sunPower: 1.3, lantern: 7, vignette: 0.5, fogFar: 30 });
    if (map.kind === 'tower' || t === 'mirror') m = mood({ ...m, sun: 0xd8e4ff, sky: 0x88a0c8, ambient: 1.0, sunPower: 1.7, fog: 0x283448, back: 0x141c28 });
    if (t === 'ash') m = mood({ ...m, sun: 0xff9a60, sky: 0x7a4c50, ground: 0x5a2a18, fog: 0x1c0c0a, back: 0x0a0404 });
    if (t === 'slag' || t === 'forge') m = mood({ ...m, sun: 0xffa870, sky: 0xa06858, ground: 0x5a2010, ambient: m.ambient * 1.25, fog: 0x200c08, back: 0x0c0403 });
    if (t === 'ice') m = mood({ ...m, sun: 0xc0e0ff, sky: 0x6aa0d0, ambient: 1.0, sunPower: 1.4, fog: 0x1c3450, back: 0x0c1a2c });
    if (t === 'sunken') m = mood({ ...m, sun: 0x80f0d8, sky: 0x3a8a88, ground: 0x1a3a3a, fog: 0x0a2428, back: 0x041214 });
    if (t === 'hollow') m = mood({ ...m, sun: 0xc8a0ff, sky: 0x6a4aa0, ground: 0x3a2444, fog: 0x120820, back: 0x07030e });
    if (t === 'dream') m = mood({ ...m, sun: 0xffe0f0, sky: 0xa898e8, ground: 0x7a6090, fog: 0x4a3c80, back: 0x2c2458 });
    if (t === 'dusk' || map.kind === 'keep') m = mood({ ...m, sun: 0xb090ff, sky: 0x5a4888, fog: 0x140c24, back: 0x08050f });
  }
  // Thornveil Wood stays dark, and Blackwater Cove is a place to sneak through by night
  if ((map.id === 'thornveil' || map.id === 'isle_cove')) m = { ...m, ...NIGHT };
  else if (night && map.kind !== 'interior' && !map.dark && (map.kind === 'world' || map.kind === 'town')) m = { ...m, ...NIGHT };
  return m;
}

function airFor(map: MapDef, night: boolean): [Weather, number][] {
  const t = map.theme;
  if (t === 'snow' || (t === 'ice' && map.kind === 'town')) return [['snow', 1]];
  if (t === 'ash' || t === 'dusk' || map.kind === 'keep') return [['ash', 0.6], ['embers', 0.3]];
  if (t === 'slag' || t === 'forge' || t === 'kiln') return [['embers', 0.9]];
  if (t === 'vale') return [['leaves', 1]];
  if (t === 'dream') return [['petals', 0.8], ['motes', 1.6]];
  if (t === 'hollow') return [['spores', 0.9], ['ash', 0.25]];
  if (map.kind === 'interior') return [['motes', 0.7]];
  if (night || t === 'moor') return [['fireflies', 1]];
  if (map.kind === 'town') return [['petals', 0.7], ['motes', 0.7]];
  if (map.kind === 'world') return [['petals', 0.6]];
  if (map.kind === 'cave' && !t) return [['spores', 1]];
  return [['motes', 1]];
}

/** ground tile -> the tufts that grow on it, and how thickly */
const GROWS: Record<string, [string, number]> = {
  grass: ['tuftA', 3], grass2: ['tuftA', 6], flowers: ['tuftF', 7], forest: ['tuftA', 4], vale: ['tuftGold', 3], vale2: ['tuftGold', 5], valeflowers: ['tuftGold', 7], moor: ['tuftMoor', 3], moor2: ['tuftMoor', 5], moorwood: ['tuftMoor', 5], bog: ['tuftReed', 2],
  snow: ['tuftSnow', 0.7], snow2: ['tuftSnow', 1.6], ash: ['tuftDry', 0.6], kiln: ['tuftDry', 0.8], kiln2: ['tuftDry', 1.6], cave: ['tuftMoss', 0.55],
};

export class Diorama {
  group = new THREE.Group();
  land: Land;
  cells: Cell[][] = [];
  emitters: Emitter[] = [];
  mood: Mood;
  exits: ExitGroup[];
  areas: AreaExit[];
  signs = new Map<string, AreaExit>();
  arrows: { o: THREE.Object3D; dx: number; dz: number; x: number; z: number }[] = [];

  boards: { x: number; y: number; board: string; o: THREE.Object3D; y0: number }[] = [];

  /** campfires, each with a "!" that shows while there is a talk to have */
  fires: { x: number; y: number; o: THREE.Object3D; y0: number }[] = [];

  /** lit doors into side rooms */
  doors: { x: number; y: number }[] = [];

  map: MapDef;
  /** what this place has of its own (townlook.ts) */
  private look?: Look;

  constructor(from: MapDef, flags: Set<string>, public night: boolean, private skin: Skin = {}) {
    // a ship lies in the open, and nothing about it is a room
    const map: MapDef = (this.map = skin.sea ? { ...from, kind: 'town' } : from);
    const look = (this.look = lookOf(map.id, skin));
    // the rooms of a dungeon stand as islands over a drop
    const cut = !skin.cells && !skin.air && !map.id.startsWith('arena') && map.kind !== 'town' && map.kind !== 'world' && map.kind !== 'interior';
    const H = map.rows.length;
    const W = map.rows[0].length;
    for (let y = 0; y < H; y++) {
      const row: Cell[] = [];
      for (let x = 0; x < W; x++) row.push(skin.cells ? skin.cells(x, y) : cellAt(map, x, y, flags));
      this.cells.push(row);
    }
    // bridges over lava, not water
    const near = (x: number, y: number, base: string) => [1, 2, 3].find((d) => [[d, 0], [-d, 0], [0, d], [0, -d]].some(([dx, dy]) => this.cells[y + dy]?.[x + dx]?.base === base)) ?? 9;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (/^bridge/.test(this.cells[y][x].base) && near(x, y, 'lava') < near(x, y, 'water')) this.cells[y][x] = Object.assign({ ...this.cells[y][x] }, { fire: true });
    this.areas = skin.areas ?? areaExits(map, flags);
    this.exits = [...(skin.exits ?? exitGroups(map, flags)), ...this.areas];
    // a way down that isn't at an edge: the arrow lies before it, on the side it is walked in from
    for (const k of map.marks ?? [])
      if (!k.showIf || flags.has(k.showIf)) {
        const side = k.dir === 'left' ? 1 : k.dir === 'right' ? -1 : 0;
        this.exits.push(side ? { dir: k.dir, cells: [{ x: k.x + side, y: k.y }] } : { dir: 'up', cells: [{ x: k.x, y: k.y + 1 }] });
      }
    for (const a of this.areas)
      if (a.sign) {
        this.cells[a.sign.y][a.sign.x] = { ...this.cells[a.sign.y][a.sign.x], obj: 'sign' };
        this.signs.set(`${a.sign.x},${a.sign.y}`, a);
      }
    for (const b of boardsOf(map)) this.cells[b.y][b.x] = { ...this.cells[b.y][b.x], obj: 'bountyboard' };
    for (const o of map.objects ?? []) if (o.emptyIf && o.emptyTile && flags.has(o.emptyIf)) this.cells[o.y][o.x] = { ...this.cells[o.y][o.x], obj: o.emptyTile };
    const filler = skin.sea ? { base: 'water' } : skin.filler !== undefined ? skin.filler : fillerFor(map.kind, map.theme);
    const count = new Map<string, number>();
    for (const r of this.cells) for (const c of r) if (!c.solid && !built(c) && !isWater(c) && c.base !== 'path') count.set(c.base, (count.get(c.base) ?? 0) + 1);
    const plain = filler && map.kind === 'town' ? filler.base : ([...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'stone');
    const land = (this.land = makeLand(map, skin.sea ? this.cells.map((r) => r.map((k) => ({ ...k, base: 'water' }))) : this.cells, map.kind === 'town' ? filler : null, plain));
    const home = map.kind === 'interior' && !skin.cells && !skin.air && !skin.walls ? roomLook(map) : undefined;
    land.paint = skin.ground ?? look?.ground ?? home?.ground;
    // the Long Night is over: a place can have a morning of its own from then on
    const dawn = flags.has('long_night_over') ? look?.dawn : undefined;
    this.mood = { ...moodFor(map, night), ...(night || look?.dark ? look?.night : look?.day), ...dawn?.mood, ...(cut ? roomMood(map) : home?.mood), ...skin.mood };
    land.cut = cut || !!home;

    // floor carried on through an 'X' gap in the outer wall
    const through = new Set<string>();
    for (const g of this.exits)
      for (const c of g.cells) {
        if (map.rows[c.y][c.x] !== 'X') continue;
        const [dx, dy] = STEP[g.dir];
        for (let x = c.x, y = c.y, n = 0; n < 6; x += dx, y += dy, n++) through.add(`${x},${y}`);
      }

    const geo = new Geo();
    const glows = new Glows();
    const smokes: [number, number, number][] = [];
    const c: Ctx3 & { smoke: typeof smokes } = {
      g: geo,
      h: (x, z) => (skin.sea ? this.height(x, z) : land.height(x, z)),
      emit: (e) => (this.emitters.push(e), e),
      glow: (x, y, z, s, col, a) => (glows.add(x, y, z, s, col, a), this.group),
      night: night || !!map.dark || map.theme === 'camp' || map.theme === 'dusk' || !!look?.dark,
      indoors: map.kind !== 'town' && map.kind !== 'world',
      smoke: smokes,
    };

    const cell = (x: number, y: number) => this.cells[y]?.[x];
    // how much each tile shades the ground round it
    const occ = (x: number, y: number) => {
      const k = cell(x, y);
      if (skin.sea) return 0;
      if (!k) return map.kind === 'town' ? (hash2(x, y, 40) < 0.4 ? 0.55 : 0.2) : 0;
      if (PEAKS.has(k.base) || isWater(k)) return 0;
      if (built(k) && k.base !== 'void') return 1;
      if (k.obj && k.obj in TREES) return 0.75;
      return k.obj ? 0.5 : 0;
    };
    const ground = buildGround(land, map, occ);
    this.group.add(ground);
    if (map.kind === 'world') this.group.add(sky(this.mood.fog, night ? 0x060a1c : 0x6fa4cc, night));
    if (land.water) this.group.add(buildWater(land, map, 'water', this.mood.sky));
    if (this.cells.some((r) => r.some((k) => k.base === 'lamplit'))) this.group.add(litTiles((x, y) => this.cells[y]?.[x]?.base === 'lamplit', W, H, (x, z) => c.h(x, z)));
    if (land.lava) {
      this.group.add(buildWater(land, map, 'lava', 0));
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (this.cells[y][x].base === 'lava' && (x + y * 2) % 5 === 0) this.emitters.push({ x: x + 0.5, y: 0.6, z: y + 0.5, color: 0xff5818, power: 5, range: 6, flicker: 0.2 });
    }

    for (const s of map.steam ?? []) if (flags.has(s.flag)) smokes.push([s.x + 0.3, 0.05, s.y + 0.4], [s.x + 0.75, 0.05, s.y + 0.7]), glows.add(s.x + 0.5, 0.1, s.y + 0.5, 1.5, 0xff9a50, 0.2);

    // walls
    let walls: { height(x: number, y: number): number } | undefined;
    let faceName = '';
    for (const r of this.cells) for (const k of r) if (k.base in WALL_STYLE && !faceName && !(map.kind === 'town' && (k.base === 'houseFace' || k.base === 'canvasFace'))) faceName = k.base;
    const hasWalls = !skin.sea && this.cells.some((r) => r.some((k) => /Top$/.test(k.base) && !/^(roof|canvas)/.test(k.base))) || map.kind === 'interior';
    if (hasWalls && map.kind !== 'town' && map.kind !== 'world') {
      walls = buildWalls(c, this.cells, (x, y) => through.has(`${x},${y}`), faceName, skin.walls?.[faceName] ?? home?.walls, cut);
      if (map.kind === 'interior' && !home) this.windows(c, W);
    } else if (hasWalls && map.kind === 'town') buildWalls(c, this.cells, (x, y) => through.has(`${x},${y}`) || !this.isBrick(x, y), faceName || 'brickFace', skin.walls?.[faceName || 'brickFace']);

    if (map.kind === 'town' || map.id === 'oldbrindle') findHouses(this.cells).forEach((h, i) => (!skin.house && !skin.cells && townHouse(c, map.id, h, i, i + map.id.length)) || house(c, h, i + map.id.length, map.id === 'oldbrindle' ? { dark: h.face.every((f) => f.kind !== 'door'), wall: 'cryptFace' } : skin.house));

    if (skin.sea) this.hull(c);

    // objects
    const world = map.kind === 'world';
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const k = this.cells[y][x];
        const seed = Math.floor(hash2(x, y, 77) * 9999);
        const jx = (hash2(x, y, 1) - 0.5) * 0.3;
        const jz = (hash2(x, y, 2) - 0.5) * 0.25;
        let obj = k.obj;
        if (obj && obj in TREES) {
          const own = look?.tree?.(x, y, obj);
          if (own && (own in TREES || y < H - 2 || own === 't:stakes')) obj = own;
        }
        if (obj && obj !== 'door') {
          const a: At = { x: x + 0.5, z: y + 0.5, tx: x, ty: y, seed, map: map.id, kiln: k.base === 'kiln', tint: SHARD[map.objects?.find((q) => q.x === x && q.y === y)?.script ?? ''], same: (dx, dy) => cell(x + dx, y + dy)?.obj === k.obj, open: (dx, dy) => !cell(x + dx, y + dy)?.solid };
          if (obj in TREES) tree(c, obj, a.x + jx, a.z + jz, ((world ? 0.62 : 0.92) + hash2(x, y, 3) * 0.32) * (map.kind === 'town' && y >= H - 2 ? 0.62 : 1), seed, world ? 0.55 : 1);
          else if (look?.props?.[obj]) look.props[obj](c, a);
          else if (ICONS[obj]) ICONS[obj](c, a);
          else if (obj === 'bush' && (/^moor/.test(k.base) || map.theme === 'moor')) bush(c, a.x, a.z, 1.05, seed, 'leafMoor');
          else if (PROPS[obj]) PROPS[obj](c, a);
          else fallback(c, a, obj);
        }
        if (k.base === 'forest' || k.base === 'moorwood' || k.base === 'glasswood') {
          const kind = k.base === 'forest' ? (hash2(x, y, 9) < 0.3 ? 'pine' : 'tree') : k.base === 'moorwood' ? 'gnarl' : 'glasstree';
          for (let i = 0; i < 2; i++) tree(c, kind, x + 0.22 + i * 0.52 + jx * 0.6, y + 0.2 + ((i + x) % 2) * 0.45 + jz * 0.6, 0.44 + hash2(x, y, 20 + i) * 0.2, seed + i, 0.4);
        }
        if (k.base.startsWith('bridge') || k.base === 'dock') this.deck(c, x, y, k.base);
        this.scatter(c, x, y, k, world);
      }
    if (map.kind === 'town' && skin.filler !== null) this.surround(c, W, H, filler?.obj ?? 'tree');
    if (map.kind === 'cave' && !map.theme) this.caveLife(c, W, H);
    this.edge(c);
    this.lightDoors(c, flags);
    look?.dress?.({ c, g: geo, map, cells: this.cells, W, H, night: c.night, group: this.group, flags });

    geo.build(this.group);
    const gl = glows.build();
    if (gl) this.group.add(gl);
    const sm = smoke(smokes);
    if (sm) this.group.add(sm);
    for (const [w, n] of skin.air ?? dawn?.air ?? look?.air?.(night) ?? airFor(map, night)) this.group.add(weather(w, n));
    this.group.traverse((o) => ((o.matrixAutoUpdate = false), o.updateMatrix()));
    for (const a of this.arrows) a.o.matrixAutoUpdate = true;
    this.markExits();
    this.callBoards();
    if (cut && walls) dressDungeon(this, walls.height);
    if (home && walls) furnish(this, walls.height);
  }

  private isBrick(x: number, y: number) {
    const b = this.cells[y]?.[x]?.base;
    return !!b && b in { brickTop: 1, brickFace: 1 } ? true : !!b && /(Top|Face)$/.test(b) && !/^(roof|house|vesper|canvas)/.test(b);
  }

  private isDeck(k: Cell) {
    return !!this.skin.sea && k.base !== 'void' && !isWater(k);
  }
  /** The decks of a ship: planks over a hull that goes down into the water, with a low rail where they end. */
  private hull(c: Ctx3) {
    const { deck = 'lumberFloor', hull = 'timberH' } = this.skin.sea!;
    this.cells.forEach((r, y) =>
      r.forEach((k, x) => {
        if (!this.isDeck(k)) return;
        c.g.box({ side: mat(hull), top: mat(this.skin.ground?.[k.base] ?? deck) }, x + 0.5, -0.8, y + 0.5, 1, 0.8, 1);
        for (const [dx, dy] of Object.values(STEP)) if (this.cells[y + dy]?.[x + dx]?.base === 'water') c.g.box(mat(hull), x + 0.5 + dx * 0.47, 0, y + 0.5 + dy * 0.47, dx ? 0.08 : 1, 0.16, dy ? 0.08 : 1);
      }),
    );
  }

  height(x: number, z: number) {
    const cx = Math.floor(x);
    const cz = Math.floor(z);
    const k = this.cells[cz]?.[cx];
    if (k && this.isDeck(k)) return 0;
    if (k && (k.base === 'dock' || k.base.startsWith('bridge'))) return 0.1;
    return this.land.height(x, z);
  }

  private scatter(c: Ctx3, x: number, y: number, k: Cell, world: boolean) {
    const own = (this.skin.grows ?? this.look?.grows)?.[k.base];
    const gr = own === undefined && !this.skin.sea ? GROWS[k.base] : own;
    if (!gr || (k.solid && !k.obj)) return;
    const [tex, n] = gr;
    const lush = vnoise(x * 0.4, y * 0.4, 12) * 1.7;
    const count = Math.floor(n * lush * (world ? 0.32 : 1) + hash2(x, y, 30));
    for (let i = 0; i < count; i++) {
      const px = x + hash2(x * 9 + i, y, 31);
      const pz = y + hash2(x, y * 9 + i, 32);
      tuft(c, tex, px, pz, (world ? 0.26 : 0.34) + hash2(i, x + y, 33) * 0.2, Math.floor(hash2(i + x * 3, y, 34) * 8), 0.82 + hash2(i, y * 7 + x, 35) * 0.3);
    }
    // the field: drifts of wild flowers, low scrub and stones
    if (world && !k.obj && /^(grass2?|flowers|moor2?)$/.test(k.base)) {
      const patch = vnoise(x * 0.55 + 9, y * 0.55, 71);
      if (patch > 0.6 || k.base === 'flowers') for (let i = 0; i < 5; i++) tuft(c, k.base.startsWith('moor') ? 'tuftMoor' : 'tuftF', x + hash2(x * 5 + i, y, 72), y + hash2(x, y * 5 + i, 73), 0.32, Math.floor(hash2(i, x - y, 74) * 8));
      if (hash2(x, y, 75) < 0.09) bush(c, x + hash2(x, y, 76), y + hash2(x, y, 77) * 0.5, 0.42, x * 3 + y, /^(moor|bog)/.test(this.cells[y]?.[x]?.base ?? '') ? 'leafMoor' : undefined);
      if (hash2(x, y, 78) < 0.06) c.g.rock(mat('mountain'), x + hash2(x, y, 79), c.h(x, y), y + hash2(x, y, 80) * 0.6, 0.14, 0.11, 0.12, x * 7 + y, 1, 0.9);
    }
    if (k.base === 'grass' && !world && hash2(x, y, 36) < 0.13) tuft(c, 'tuftF', x + hash2(x, y, 37), y + hash2(x, y, 38), 0.4, Math.floor(hash2(x, y, 39) * 8));
    // reeds by the water
    if (!k.solid && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => isWater(this.cells[y + dy]?.[x + dx])) && /grass|flowers|vale|moor/.test(k.base) && !world)
      for (let i = 0; i < 2; i++) tuft(c, 'tuftReed', x + hash2(x, i, 41), y + hash2(y, i + x, 42), 0.75, i + x, 1, 6);
  }

  private deck(c: Ctx3, x: number, y: number, base: string) {
    const along = base === 'bridgeV' ? 'z' : 'x';
    const m = mat('lumber');
    const n = 5;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const lift = (hash2(x * 5 + i, y, 3) - 0.5) * 0.02;
      if (along === 'x') c.g.box(m, x + t, 0.02 + lift, y + 0.5, 1 / n - 0.02, 0.08, 1.02);
      else c.g.box(mat('lumberH'), x + 0.5, 0.02 + lift, y + t, 1.02, 0.08, 1 / n - 0.02);
    }
    const water = (dx: number, dy: number) => this.land.at(x + dx, y + dy).base === 'water';
    const post = (px: number, pz: number) => c.g.box(mat('timber'), px, -0.7, pz, 0.13, 1.25, 0.13);
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) {
      if (!water(dx, dy)) continue;
      const ex = x + 0.5 + dx * 0.46;
      const ez = y + 0.5 + dy * 0.46;
      if ((x + y) % 2 === 0) post(ex, ez);
      if (base !== 'dock') c.g.box(dy ? mat('lumberH') : mat('lumber'), ex, 0.46, ez, dy ? 1 : 0.08, 0.08, dy ? 0.08 : 1);
    }
  }

  /** Woods round a town, thinning where the road runs out. */
  private surround(c: Ctx3, W: number, H: number, kind: string) {
    const tk = kind in TREES ? kind : 'tree';
    for (let y = -PAD; y < H + PAD; y++)
      for (let x = -PAD; x < W + PAD; x++) {
        if (x >= 0 && y >= 0 && x < W && y < H) continue;
        const at = this.land.at(x, y);
        if (isWater(at) || at.base === 'path' || this.look?.clear?.(x, y)) continue;
        const cx = Math.max(0, Math.min(W - 1, x));
        const cy = Math.max(0, Math.min(H - 1, y));
        const edge = this.cells[cy][cx];
        const corner = (x < 0 || x >= W) && (y < 0 || y >= H);
        if (!corner && !edge.solid && !edge.obj) continue;
        // low growth on the near side, so it frames the view without hiding it
        const near = y >= H;
        const wild = this.look?.wild?.(x, y);
        if (wild && !(wild in TREES)) {
          if (!near && hash2(x, y, 40) < 0.4) PROPS[wild](c, { x: x + 0.5, z: y + 0.5, tx: x, ty: y, seed: x * 31 + y * 17 + 999, map: this.map.id, same: () => false, open: () => false });
        } else if (wild && hash2(x, y, 40) < (near ? 0.2 : 0.46)) tree(c, wild, x + hash2(x, y, 41), y + hash2(x, y, 42), (0.95 + hash2(x, y, 43) * 0.45) * (near ? 0.5 : 1), x * 31 + y * 17 + 999, 0.62);
        else if (hash2(x, y, 40) < (near ? 0.2 : 0.46)) tree(c, hash2(x, y, 44) < 0.25 && tk === 'tree' ? 'pine' : tk, x + hash2(x, y, 41), y + hash2(x, y, 42), (0.95 + hash2(x, y, 43) * 0.45) * (near ? 0.5 : 1), x * 31 + y * 17 + 999, 0.62);
        else if (hash2(x, y, 45) < (near ? 0.4 : 0.22) && tk === 'tree') bush(c, x + 0.5, y + 0.5, 1.2, x + y * 7);
      }
  }

  private caveLife(c: Ctx3, W: number, H: number) {
    const [often, COL] = (!this.skin.cells && caveCaps(this.map)) || [0.3, [0x40ffd0, 0x58c8ff, 0xa0ff70]];
    let lights = 0;
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const k = this.cells[y][x];
        if (k.solid || k.obj || this.map.chests.some((q) => q.x === x && q.y === y) || this.map.npcs.some((q) => q.x === x && q.y === y)) continue;
        const wallN = this.cells[y - 1][x].solid && !this.cells[y - 1][x].obj;
        const wallL = this.cells[y][x - 1].solid && !this.cells[y][x - 1].obj;
        const wallR = this.cells[y][x + 1].solid && !this.cells[y][x + 1].obj;
        const r = hash2(x, y, 50);
        if ((wallN || wallL || wallR) && r < often) {
          const px = x + (wallL ? 0.16 : wallR ? 0.84 : 0.2 + r * 2);
          const pz = y + (wallN ? 0.12 : 0.4);
          glowcap(c, px, pz, 0.7 + hash2(x, y, 51) * 0.8, COL[Math.floor(hash2(x >> 2, y >> 2, 52) * COL.length)], Math.floor(r * 999), lights++ % 2 === 0);
        }
        if (r > 0.82) c.g.rock(mat('mountain'), x + hash2(x, y, 53), c.h(x, y), y + hash2(x, y, 54), 0.12, 0.1, 0.1, x * 7 + y, 1, 0.8);
      }
  }

  /** Sun through the windows of a room. */
  private windows(c: Ctx3, W: number) {
    const lit = this.night ? 0x5070c0 : 0xffe0a0;
    for (let x = 2; x < W - 2; x += 3) {
      const k = this.cells[2]?.[x];
      if (k?.obj === 'shelf') continue;
      const z = 2.0;
      c.g.box(mat('timberH', { fade: true }), x + 0.5, 1.12, z + 0.02, 0.96, 1.0, 0.08);
      c.g.box(mat('flat', { color: 0x403020, emissive: lit, fade: true }), x + 0.5, 1.2, z + 0.04, 0.8, 0.84, 0.08);
      c.g.box(mat('timber', { fade: true }), x + 0.5, 1.2, z + 0.06, 0.06, 0.84, 0.08);
      c.g.box(mat('timberH', { fade: true }), x + 0.5, 1.6, z + 0.06, 0.8, 0.06, 0.08);
      if (!this.map.theme) this.group.add(shaft(x + 0.5, 1.95, z + 0.1, 0.85, 2.5, 0.35, 0.85, lit, this.night ? 0.1 : 0.2));
      c.glow(x + 0.5, 1.6, z + 0.3, 2.4, lit, 0.24);
    }
    this.emitters.push({ x: W / 2, y: 2.1, z: this.cells.length / 2, color: 0xffb870, power: 7, range: 9, flicker: 0.06 });
  }

  /** Daylight at the way out of a dungeon. */
  private edge(c: Ctx3) {
    for (const g of this.exits) {
      const [dx, dy] = STEP[g.dir];
      const cx = g.cells.reduce((a, k) => a + k.x, 0) / g.cells.length + 0.5;
      const cz = g.cells.reduce((a, k) => a + k.y, 0) / g.cells.length + 0.5;
      const n = g.cells.length;
      const dungeon = this.map.kind !== 'town' && this.map.kind !== 'interior';
      this.group.add(pool(cx + dx * 0.4, c.h(cx, cz), cz + dy * 0.4, dy ? n + 1.6 : 2.6, dy ? 2.6 : n + 1.6, 0xffe4a8, this.map.kind === 'cave' ? 0.3 : 0.35));
      if (dungeon) {
        if (dy <= 0) this.group.add(shaft(cx + dx * 2.4 + 0.4, 3.4, cz + dy * 2.4, n + 0.8, 3.2, -dx * 0.6 - 0.12, -dy * 0.6 || -0.2, 0xffe8b8, 0.55));
        this.emitters.push({ x: cx + dx * 0.5, y: 1.8, z: cz + dy * 0.5, color: 0xffdca0, power: 14, range: 8 });
      }
    }
  }

  /** Doors into side rooms on a dark floor stand open on a lamplit room, so they show from across the floor. */
  private lightDoors(c: Ctx3, flags: Set<string>) {
    for (const d of sideDoors(this.map, flags)) {
      const x = d.x + 0.5;
      const z = d.y + 0.5;
      const y = c.h(x, z);
      // a plain door has no shape of its own in a dungeon wall
      if (this.cells[d.y][d.x].obj === 'door') PROPS.arch(c, { x, z, tx: d.x, ty: d.y, seed: 0, map: this.map.id, same: () => false, open: () => false });
      c.g.box(mat('flat', { color: 0x6a4018, emissive: 0xffa848 }), x, y, z - 0.12, 0.76, 1.9, 0.06);
      c.glow(x, y + 1.1, z + 0.2, 2.6, 0xffb050, 0.4);
      this.group.add(pool(x, y, z + 0.9, 2.6, 3, 0xffc070, 0.45));
      this.emitters.push({ x, y: y + 1.2, z: z + 0.8, color: 0xffb860, power: 12, range: 6, flicker: 0.08 });
      this.doors.push({ x: d.x, y: d.y });
    }
  }

  private markExits() {
    const sh = new THREE.Shape();
    // an arrow with a shaft: a bare chevron, blurred, reads as a heart
    sh.moveTo(0, 0.26);
    sh.lineTo(0.24, 0);
    sh.lineTo(0.09, 0);
    sh.lineTo(0.09, -0.24);
    sh.lineTo(-0.09, -0.24);
    sh.lineTo(-0.09, 0);
    sh.lineTo(-0.24, 0);
    const g = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2);
    // (a side door's arrow lies on the floor in front of it)
    for (const e of [...this.exits, ...this.doors.map((d): ExitGroup => ({ dir: 'up', cells: [{ x: d.x, y: d.y + 1 }] }))]) {
      const [dx, dy] = STEP[e.dir];
      const x = e.cells.reduce((a, k) => a + k.x, 0) / e.cells.length + 0.5;
      const z = e.cells.reduce((a, k) => a + k.y, 0) / e.cells.length + 0.5;
      const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 1.0), transparent: true, opacity: 0.85, depthWrite: false }));
      o.rotation.y = Math.atan2(-dx, -dy);
      o.position.set(x, this.height(x, z) + 0.12, z);
      o.scale.setScalar(1.25);
      o.renderOrder = 4;
      this.group.add(o);
      this.arrows.push({ o, dx, dz: dy, x, z });
    }
  }

  /** A "!" over each bounty board and campfire; whoever owns the scene shows it while there is something for the party. */
  private callBoards() {
    for (const b of boardsOf(this.map)) this.boards.push({ ...b, ...this.call(b.x, b.y, 2.1) });
    for (const f of campfiresOf(this.map)) this.fires.push({ ...f, ...this.call(f.x, f.y, 1.35) });
  }
  /** A "!" over a tile, out of sight for now. */
  call(x: number, y: number, up: number) {
    this.callMat ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, 0.4) });
    const o = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.05, 0.36, 8), this.callMat);
    bar.position.y = 0.32;
    o.add(bar, new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), this.callMat));
    o.position.set(x + 0.5, this.height(x + 0.5, y + 0.5) + up, y + 0.5);
    o.visible = false;
    this.group.add(o);
    return { o, y0: o.position.y };
  }
  private callMat?: THREE.Material;

  tick(t: number) {
    for (const b of [...this.boards, ...this.fires]) b.o.position.y = b.y0 + Math.abs(Math.sin(t * 3)) * 0.14;
    const k = (Math.sin(t * 4) * 0.5 + 0.5) * 0.16;
    for (const a of this.arrows) a.o.position.set(a.x + a.dx * k, a.o.position.y, a.z + a.dz * k);
  }

  dispose() {
    discard(this.group);
  }
}

/** Takes something out of the scene for good, and gives back what it held on the graphics card. */
export function discard(from: THREE.Object3D) {
  from.removeFromParent();
  from.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    const mt = m.material as (THREE.MeshLambertMaterial & { name: string }) | undefined;
    // shared, cached materials are named; the rest belong to this thing alone
    if (mt && !mt.name) {
      mt.map?.dispose();
      mt.normalMap?.dispose();
      mt.dispose();
    }
  });
}
