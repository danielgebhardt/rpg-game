/**
 * Turns a map of the game into a 3D place: its land, walls, houses, woods and everything on its tiles. What can change while you are
 * there (chests, taken crystals, opened gates) is kept apart so that it can be rebuilt alone.
 */
import { DIRS } from './dirs';
import type { MapDef } from '@game/data/maps';
import { areaExits, cellAt, exitGroups, fillerFor, type AreaExit, type Cell, type ExitGroup } from '@game/world/legend';
import { clamp } from '../clock';
import { B, focus, scene, V } from '../engine';
import { ambient } from '../fx';
import { house, ROOFS, type HouseLook } from './house';
import { Kit } from './kit';
import { buildLand, noise, type Land, type Margin } from './land';
import { LIGHT, MERGE, OBJECTS, type Spot } from './objects';
import { KINDS, styleOf, type Style } from './styles';
import { walls } from './walls';

const ROOF = new Set(['roofTop', 'roofTopB', 'slate', 'canvasTop', 'canvasTopB']);
const FRONT = new Set(['houseFace', 'window', 'vesperFace', 'vesperWindow', 'canvasFace', 'canvasLit']);
const WINDOW = new Set(['window', 'vesperWindow', 'canvasLit']);
const ROCKY = new Set(['caveTop', 'caveFace', 'iceTop', 'iceFace', 'slagTop', 'slagFace', 'mirrorTop', 'mirrorFace']);
const LIQUID = new Set(['water', 'lava']);
const DECK = new Set(['dock', 'bridgeH', 'bridgeV']);
const GRASSY: Record<string, { tint: number[]; n: number }> = {
  grass: { tint: [0xb8e070, 0xa0d058], n: 0.9 }, grass2: { tint: [0x90c850, 0xa8d860], n: 2.6 }, flowers: { tint: [0xb8e070], n: 1.6 },
  moor: { tint: [0xc0a890, 0xb090a8], n: 1 }, moor2: { tint: [0xa88aa8, 0xb0a080], n: 2.4 }, vale: { tint: [0xe8c868, 0xd8a850], n: 1 }, vale2: { tint: [0xd89a48, 0xc8b050], n: 2.4 }, valeflowers: { tint: [0xe8c868], n: 1.4 },
};
const key = (x: number, y: number) => `${x},${y}`;

function houseLook(map: MapDef, roof: string, night: boolean): HouseLook {
  const base: HouseLook = { wall: 'plaster', wallColor: 0xfaecd0, beam: 0x7a4c2c, roof: 'shingle', roofColor: ROOFS[roof] ?? 0xd8583c, stone: 0xb8b0ac, pane: night ? 0xffd070 : 0xffe0a0 };
  switch (map.theme) {
    case 'ash': return { ...base, wallColor: 0xd8b8a0, beam: 0x5a3a30, roofColor: roof === 'roofTop' ? 0xa8503c : 0x6a6878, stone: 0x8a7874 };
    case 'moor': return { ...base, wallColor: 0xc8c0c0, beam: 0x4c3c3c, roofColor: roof === 'roofTop' ? 0x8a5a68 : 0x5a6a88, stone: 0x8a8898 };
    case 'snow': return { ...base, wall: 'wood', wallColor: 0xb88050, beam: 0x6a4028, snow: true, steep: 1.05 };
    case 'coast': return { ...base, wallColor: 0xfffaf0, beam: 0x9a7a58, roofColor: roof === 'roofTop' ? 0xe88850 : 0x3aa0b0 };
    case 'kiln': return { ...base, wall: 'brick', wallColor: 0xe0a080, beam: 0x6a3c30, roofColor: roof === 'roofTop' ? 0xc85038 : 0x4a8a98 };
    case 'vale': return { ...base, wall: 'stone', wallColor: 0xd8ccc0, beam: 0x5a4038, roof: 'slate', stone: 0xa8a0a4, steep: 1.1 };
    case 'camp': return { ...base, wall: 'cloth', beam: 0x6a5038, roofColor: roof === 'canvasTop' ? 0xb8583c : 0x4468b0 };
    default: return base;
  }
}

/** Set by the files in src/marks: extra scenery for particular maps, by map id. */
export const LANDMARKS: Record<string, (k: Kit, p: Place) => void> = {};
/** Objects that look different on one map than elsewhere, by map id and object. */
export const SPECIAL: Record<string, typeof OBJECTS> = {};
/** Where no woods grow around a town, because something stands there. */
export const CLEAR: Record<string, (x: number, y: number) => boolean> = {};

export class Place {
  readonly root: B.TransformNode;
  readonly W: number;
  readonly H: number;
  cells: Cell[][] = [];
  style: Style;
  land!: Land;
  exits: ExitGroup[] = [];
  areas: AreaExit[] = [];
  signs = new Map<string, AreaExit>();
  /** cells past an 'X' gap, open floor through the outer wall */
  open = new Set<string>();
  margin: Margin;
  private kits = new Map<string, Kit>();
  private off: (() => void)[] = [];
  private gone = false;

  constructor(readonly map: MapDef, private flags: Set<string>, readonly night: boolean) {
    this.root = new B.TransformNode('place:' + map.id, scene);
    this.H = map.rows.length;
    this.W = map.rows[0].length;
    this.style = styleOf(map, night);
    const out = map.kind === 'town' ? { l: 8, r: 8, t: 13, b: 6 } : map.kind === 'world' ? { l: 9, r: 9, t: 12, b: 7 } : { l: 5, r: 5, t: 8, b: 4 };
    this.margin = out;
    this.readCells();
  }

  /** what the landmarks looked at: when one of these changes, they are built again */
  private asked = new Set<string>();
  /** Has this happened in the story (for landmarks)? */
  has(f: string) {
    this.asked.add(f);
    return this.flags.has(f);
  }

  private readCells() {
    const { map: m, flags, W, H } = this;
    this.cells = m.rows.map((row, y) => [...row].map((_, x) => cellAt(m, x, y, flags)));
    this.areas = areaExits(m, flags);
    this.exits = [...exitGroups(m, flags), ...this.areas];
    this.signs.clear();
    for (const a of this.areas) if (a.sign) {
      this.cells[a.sign.y][a.sign.x].obj = 'sign';
      this.signs.set(key(a.sign.x, a.sign.y), a);
    }
    this.open.clear();
    for (const g of this.exits) for (const c of g.cells) {
      if (m.rows[c.y][c.x] !== 'X') continue;
      const [dx, dy] = DIRS[g.dir];
      const past = m.kind === 'interior' ? 1 : 6;
      for (let x = c.x, y = c.y; x >= -past && y >= -past && x < W + past && y < H + past; x += dx, y += dy) this.open.add(key(x, y));
    }
    // a corridor that never ends runs on into the dark at both ends
    if (m.id === 'dk4n') for (let x = 3; x < 12; x++) for (let y = 1; y < 9; y++) { this.open.add(key(x, -y)); this.open.add(key(x, H - 1 + y)); }
    for (const o of m.objects ?? []) if (o.emptyIf && o.emptyTile && flags.has(o.emptyIf)) this.cells[o.y][o.x].obj = o.emptyTile;
  }

  private near = (x: number, z: number, r = 14) => () => Math.abs(focus.x - x) < r && Math.abs(focus.z - z) < r + 4;

  async build() {
    const { map: m, W, H, style, cells } = this;
    const world = m.kind === 'world';
    const town = m.kind === 'town';
    const at = (x: number, y: number) => cells[y]?.[x];
    const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;
    const filler = fillerFor(m.kind, m.theme);
    const isHouse = (x: number, y: number) => {
      const c = at(x, y);
      return town && !!c && (ROOF.has(c.base) || FRONT.has(c.base));
    };
    // the commonest floor, painted under walls and houses
    const count = new Map<string, number>();
    for (const r of cells) for (const c of r) if (!c.solid && !DECK.has(c.base) && KINDS[c.base]) count.set(c.base, (count.get(c.base) ?? 0) + 1);
    const common = town && filler ? filler.base : ([...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'stone');
    const rocky = !town && !world && cells.some((r) => r.some((c) => ROCKY.has(c.base)));
    const isRock = (x: number, y: number) => rocky && !this.open.has(key(x, y)) && (!inside(x, y) || ROCKY.has(at(x, y)!.base) || at(x, y)!.base === 'void');
    const boxed = !town && !world && !rocky;
    const isWall = (x: number, y: number) => boxed && !this.open.has(key(x, y)) && (!inside(x, y) || (at(x, y)!.solid && !at(x, y)!.obj && !LIQUID.has(at(x, y)!.base)));
    const beyond = (x: number, y: number) => {
      const c = cells[clamp(y, 0, H - 1)][clamp(x, 0, W - 1)];
      const oneSide = (x < 0 || x >= W) !== (y < 0 || y >= H);
      // a pier ends at the edge of the map
      if (oneSide && DECK.has(c.base) && wetBy(clamp(x, 0, W - 1), clamp(y, 0, H - 1))) return 'water';
      return oneSide && (!c.solid || LIQUID.has(c.base)) ? c.base : LIQUID.has(c.base) && !oneSide ? c.base : null;
    };
    const ground = (x: number, y: number): string => {
      if (!inside(x, y)) {
        if (world) return 'water';
        if (town) return beyond(x, y) ?? common;
        if (this.open.has(key(x, y))) {
          const b = cells[clamp(y, 0, H - 1)][clamp(x, 0, W - 1)].base;
          return KINDS[b] && b !== 'void' && !ROCKY.has(b) ? b : common;
        }
        return rocky ? common : 'dark';
      }
      const c = at(x, y)!;
      if (isWall(x, y)) return 'dark';
      if (isHouse(x, y) || ROCKY.has(c.base)) return common;
      if (DECK.has(c.base) && wetBy(x, y)) return 'water';
      return KINDS[c.base] ? c.base : common;
    };
    const wetBy = (x: number, y: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const c = at(x + dx, y + dy); return c && LIQUID.has(c.base); });
    const lavaHere = cells.some((r) => r.some((c) => c.base === 'lava'));
    const waterHere = cells.some((r) => r.some((c) => c.base === 'water'));
    if (waterHere && style.liquid?.kind === 'lava' && !lavaHere) style.liquid = { kind: 'water', deep: 0x1c5cae, shallow: 0x58bcd8 };
    if (lavaHere && !waterHere) style.liquid = { kind: 'lava', deep: 0xffa060, shallow: 0xffc060 };
    if ((waterHere || world) && !style.liquid) style.liquid = { kind: 'water', deep: 0x1c5cae, shallow: 0x58bcd8 };
    const liquid = (x: number, y: number) => {
      if (!inside(x, y)) return world || (town && LIQUID.has(beyond(x, y) ?? ''));
      const b = at(x, y)!.base;
      if (world && b === 'lava') return false;
      return LIQUID.has(b) || (DECK.has(b) && wetBy(x, y));
    };
    const floor = (x: number, y: number) => !isRock(x, y) && inside(x, y);
    const high = style.rockHigh ?? 2.4;
    const PEAK = new Set(['mountain', 'moorpeak', 'ashpeak', 'glasspeak']);
    const isPeak = (x: number, y: number) => PEAK.has(at(x, y)?.base ?? '');
    const rock = (x: number, y: number) => {
      if (world) {
        if (!isPeak(x, y)) return 0;
        const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => !isPeak(x + dx, y + dy)).length;
        // lower toward the camera, where a summit would hide the road behind it
        return high * (open > 1 ? 0.6 : open ? 0.8 : 1.1) * (inside(x, y - 1) && !isPeak(x, y - 1) ? 0.6 : 1);
      }
      if (!isRock(x, y)) return 0;
      if (floor(x, y - 1)) return 0.55;
      if (floor(x, y - 2)) return 0.75;
      if ((floor(x - 1, y - 1) || floor(x + 1, y - 1)) && !floor(x, y + 1)) return 0.8;
      if (floor(x, y - 3)) return 1.3;
      return high;
    };
    const hill = (x: number, y: number) => {
      if (!town || inside(x, y) || liquid(x, y)) return 0;
      if (y >= H) return 0;
      const d = Math.max(0, -x, x - W + 1, -y);
      return Math.min(2.4, Math.max(0, d - 0.6) * 0.3) * (beyond(x, y) ? 0.35 : 1);
    };
    const shade = (x: number, y: number) => {
      if (!inside(x, y)) return town && !beyond(x, y) ? 0.3 : 0;
      if (isHouse(x, y)) return 0.62;
      if (isWall(x, y)) return 0.8;
      if (isRock(x, y)) return 0.5;
      const c = at(x, y)!;
      if (c.base === 'mountain' || c.base === 'moorpeak' || c.base === 'ashpeak' || c.base === 'glasspeak') return 0.35;
      if (!c.obj || !c.solid || LIGHT.has(c.obj) || LIQUID.has(c.base)) return 0;
      return c.obj === 'tree' || c.obj === 'pine' ? 0.34 : 0.26;
    };
    this.land = buildLand({ map: m, W, H, margin: this.margin, style, ground, shade, liquid, rock, peaks: world, hill: town ? hill : undefined, kinds: Object.fromEntries(Object.entries(KINDS).map(([n, g]) => [n, { ...g, ...(n === 'dark' && style.rockTop !== undefined ? { color: style.rockTop } : {}), ...style.kinds?.[n] }])), cells }, this.root);

    // ---- everything that never changes
    const k = new Kit('static:' + m.id, this.root);
    k.night = this.night || !!this.style.moonlit;
    // snow throws every lamp back at the eye
    if (this.map.theme === 'snow' && this.map.kind === 'town') k.dim = 0.42;
    this.kits.set('static', k);
    if (!world) k.ground = (x, z) => (inside(Math.round(x), Math.round(-z)) ? 0 : this.land.height(x, z));
    const dyn = this.dynamic();
    if (boxed && style.wall) walls(k, W, H, isWall, style.wall, k.r, (x, y) => !!at(x, y)?.obj || m.npcs.some((n) => n.x === x && n.y === y));
    if (town) this.houses(k, isHouse);
    const done = new Set<string>();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = at(x, y)!;
      const z = -y;
      if (DECK.has(c.base) && wetBy(x, y)) this.deck(k, x, y, c.base);
      if (world) this.worldCell(k, x, y, c);
      const gr = GRASSY[c.base];
      if (gr && !world && !c.solid) {
        const n = Math.floor(gr.n + k.r());
        for (let i = 0; i < n; i++) k.prop(k.pick(['mg_Grass_Common_Short', 'mg_Grass_Common_Short', 'mg_Grass_Wispy_Short']), x + k.R(-0.5, 0.5), z + k.R(-0.5, 0.5), { h: k.R(0.2, 0.42), yaw: k.r() * 6.28, tint: k.pick(gr.tint), boost: 1.7, wind: 0.14, shadow: false });
        if (c.base === 'flowers' || c.base === 'valeflowers') for (let i = 0; i < 4; i++) k.prop(k.pick(['mg_Flower_3_Single', 'mg_Flower_4_Single', 'mg_Flower_3_Group']), x + k.R(-0.42, 0.42), z + k.R(-0.42, 0.42), { h: k.R(0.42, 0.62), yaw: k.r() * 6.28, wind: 0.09, shadow: false, boost: 1.5 });
        else if (k.r() < 0.05) k.prop(k.pick(['mg_Flower_3_Single', 'mg_Flower_4_Single']), x + k.R(-0.4, 0.4), z + k.R(-0.4, 0.4), { h: 0.5, wind: 0.09, shadow: false, boost: 1.5 });
      }
      if (!c.obj || done.has(key(x, y)) || dyn.has(key(x, y)) || isHouse(x, y)) continue;
      this.put(k, x, y, c.obj, done, dyn);
    }
    if (town && filler?.obj) this.woods(k, filler.obj, beyond);
    if (rocky) this.rockDress(k, isRock, floor);
    if (lavaHere && !world) this.lavaLight(k);
    LANDMARKS[m.id]?.(k, this);
    const jobs: Promise<unknown>[] = [k.build()];
    // ---- what can change
    for (const id of dyn) jobs.push(this.buildCell(id));
    await Promise.all(jobs);
    if (this.gone) return;
    this.air(true);
  }

  private air(v: boolean) {
    for (const f of this.off) f();
    this.off = v ? this.style.air.map((a) => ambient(a.kind, { center: () => V(focus.x, 0.2, focus.z + 1.5), size: [15, 5, 16], rate: a.rate, color: a.color })) : [];
  }
  /** Lamps, fires and air off for a battle, and on again. */
  show(v: boolean) {
    this.air(v);
    for (const k of this.kits.values()) k.show(v);
  }

  /** Tiles whose thing can change while the party is here. */
  private dynamic() {
    const s = new Set<string>();
    for (const c of this.map.chests) s.add(key(c.x, c.y));
    for (const o of this.map.objects ?? []) if (o.emptyIf && o.emptyTile) s.add(key(o.x, o.y));
    for (const g of this.map.gates ?? []) s.add(key(g.x, g.y));
    return s;
  }

  private spot(x: number, y: number, w = 1, d = 1): Spot {
    const cx = x + (w - 1) / 2;
    const cz = -(y + (d - 1) / 2);
    return { x: cx, z: cz, w, d, map: this.map, style: this.style, cx: x, cy: y, at: (dx, dy) => this.cells[y + dy]?.[x + dx], near: this.near(cx, cz) };
  }

  private put(k: Kit, x: number, y: number, obj: string, done?: Set<string>, dyn?: Set<string>) {
    const f = SPECIAL[this.map.id]?.[obj] ?? OBJECTS[obj];
    if (!f) {
      console.warn('no model for', obj);
      return;
    }
    let w = 1, d = 1;
    if (done && MERGE.has(obj)) {
      const same = (a: number, b: number) => this.cells[b]?.[a]?.obj === obj && !done.has(key(a, b)) && !dyn?.has(key(a, b));
      if (obj !== 'bed') while (same(x + w, y)) w++;
      const line = (b: number) => Array.from({ length: w }, (_, i) => x + i).every((a) => same(a, b));
      if (obj !== 'shelf') while (d < (obj === 'bed' ? 2 : 9) && line(y + d)) d++;
      for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) done.add(key(x + i, y + j));
    }
    f(k, this.spot(x, y, w, d));
  }

  private async buildCell(id: string) {
    const [x, y] = id.split(',').map(Number);
    const k = new Kit(`cell:${this.map.id}:${id}`, this.root);
    k.night = this.night || !!this.style.moonlit;
    // snow throws every lamp back at the eye
    if (this.map.theme === 'snow' && this.map.kind === 'town') k.dim = 0.42;
    const old = this.kits.get(id);
    this.kits.set(id, k);
    const chest = this.map.chests.find((c) => c.x === x && c.y === y);
    if (chest) this.chest(k, x, -y, this.flags.has('chest:' + chest.id), !!chest.gold);
    else {
      const o = this.cells[y][x].obj;
      if (o) this.put(k, x, y, o);
    }
    await k.build();
    old?.dispose();
  }

  private chest(k: Kit, x: number, z: number, open: boolean, gold: boolean) {
    const wood = gold ? 0xc87838 : 0xa85c34;
    const iron = gold ? 0xffd060 : 0xb8bcc8;
    k.box('wood', x, 0, z, 0.72, 0.34, 0.5, { color: wood });
    for (const e of [-0.3, 0, 0.3]) k.box('metal', x + e, 0, z, 0.07, 0.36, 0.53, { color: iron });
    if (open) {
      k.box('plain', x, 0.345, z, 0.62, 0.01, 0.4, { color: 0x1a0e0a });
      k.box('wood', x, 0.42, z + 0.3, 0.72, 0.3, 0.14, { color: wood, tilt: 0.35 });
      for (const e of [-0.3, 0, 0.3]) k.box('metal', x + e, 0.41, z + 0.3, 0.07, 0.32, 0.17, { color: iron, tilt: 0.35 });
    } else {
      for (const [w, h] of [[0.5, 0.34], [0.42, 0.42], [0.28, 0.48]]) k.box('wood', x, 0.34, z, 0.72, h - 0.3 + 0.02, w, { color: wood });
      for (const e of [-0.3, 0, 0.3]) for (const [w, h] of [[0.53, 0.35], [0.45, 0.43], [0.3, 0.49]]) k.box('metal', x + e, 0.34, z, 0.07, h - 0.3 + 0.02, w, { color: iron });
      k.box('metal', x, 0.26, z - 0.27, 0.13, 0.16, 0.04, { color: 0xffd060 });
      k.halo(x, 0.5, z, 0xffe0a0, 1, 0.2, this.near(x, z));
    }
  }

  private houses(k: Kit, isHouse: (x: number, y: number) => boolean) {
    const seen = new Set<string>();
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      if (!isHouse(x, y) || seen.has(key(x, y))) continue;
      const roof = this.cells[y][x].base;
      let x1 = x;
      while (isHouse(x1 + 1, y) && !seen.has(key(x1 + 1, y)) && (FRONT.has(roof) || !FRONT.has(this.cells[y][x1 + 1].base))) x1++;
      let y1 = y;
      // down through the roof rows to the last row of front
      while (isHouse(x, y1 + 1) && !seen.has(key(x, y1 + 1)) && !(FRONT.has(this.cells[y1][x].base) && ROOF.has(this.cells[y1 + 1][x].base))) y1++;
      const doors: number[] = [];
      const windows: number[] = [];
      for (let j = y; j <= y1; j++) for (let i = x; i <= x1; i++) seen.add(key(i, j));
      for (let i = x; i <= x1; i++) {
        const c = this.cells[y1][i];
        if (c.obj === 'door' || c.obj === 'tentflap') doors.push(i);
        else if (WINDOW.has(c.base)) windows.push(i);
      }
      const look = houseLook(this.map, roof, this.night);
      // someone or something to read right behind the house: a flatter roof and a narrower house, so that it can be seen over the ridge
      const m = this.map;
      const back = (o: { x: number; y: number }) => o.y === y - 1 && o.x >= x && o.x <= x1;
      if ([...m.npcs, ...m.chests, ...(m.objects ?? [])].some(back)) { look.steep = Math.min(look.steep ?? 1, 0.4); look.shallow = y1 - y >= 2; }
      house(k, { x0: x, x1, y0: y, y1, doors, windows, look });
    }
  }

  private deck(k: Kit, x: number, y: number, base: string) {
    const z = -y;
    const cross = base === 'bridgeV';
    for (let i = 0; i < 4; i++) {
      const e = -0.375 + i * 0.25;
      if (cross || base === 'dock') k.box('wood', x, -0.1, z + e, 1, 0.09, 0.235, { color: k.pick([0xb88a5c, 0xa87a50, 0xc0966a]) });
      else k.box('wood', x + e, -0.1, z, 0.235, 0.09, 1, { color: k.pick([0xb88a5c, 0xa87a50, 0xc0966a]) });
    }
    const wet = (dx: number, dy: number) => LIQUID.has(this.cells[y + dy]?.[x + dx]?.base ?? '');
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!wet(dx, dy)) continue;
      k.box('wood', x + dx * 0.46, -0.16, z - dy * 0.46, dx ? 0.1 : 1, 0.16, dx ? 1 : 0.1, { color: 0x7a5434 });
      if ((x + y) % 2 === 0) k.box('wood', x + dx * 0.46, -0.9, z - dy * 0.46, 0.14, 1.25, 0.14, { color: 0x6a4628 });
    }
  }

  /** The woods around a town, thinning out with distance. */
  private woods(k: Kit, obj: string, beyond: (x: number, y: number) => string | null) {
    const { l, r, t, b } = this.margin;
    for (let y = -t; y < this.H + b; y++) for (let x = -l; x < this.W + r; x++) {
      if (x >= 0 && y >= 0 && x < this.W && y < this.H) continue;
      if (beyond(x, y) || CLEAR[this.map.id]?.(x, y)) continue;
      const d = Math.max(-x, x - this.W + 1, -y, y - this.H + 1);
      if (k.r() > (d <= 2 ? 0.8 : 0.55)) continue;
      const s = this.spot(x, y);
      s.x += k.R(-0.25, 0.25);
      s.z += k.R(-0.25, 0.25);
      OBJECTS[obj]?.(k, s);
    }
  }

  /** Lava lights what stands beside it, and spits. */
  private lavaLight(k: Kit) {
    for (let y = 1; y < this.H; y += 3) for (let x = 0; x < this.W; x += 3) {
      const l = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]].map(([a, b]) => [x + a, y + b]).find(([a, b]) => this.cells[b]?.[a]?.base === 'lava');
      if (!l) continue;
      const [lx, ly] = l;
      const near = this.near(lx, -ly, 9);
      k.lamp(lx, 0.7, -ly, 0xff6a28, 1.3, 5.5, 0.08);
      let left = k.r() * 3000;
      k.tick((dt) => {
        left -= dt;
        if (left > 0) return;
        left = 900 + Math.random() * 2600;
        if (!near()) return;
        const px = lx + Math.random() - 0.5, pz = -ly + Math.random() - 0.5;
        for (let i = 0; i < 4; i++) k.puff({ pos: [px, 0, pz], vel: [(Math.random() - 0.5) * 0.9, 1.1 + Math.random() * 1.1, (Math.random() - 0.5) * 0.9], life: 700, size: 0.13, size1: 0.03, color: 0xffa040, power: 2 });
      });
    }
  }

  /** Stones along the foot of cave walls, and glowing things in corners. */
  private rockDress(k: Kit, isRock: (x: number, y: number) => boolean, floor: (x: number, y: number) => boolean) {
    const tint = this.style.rock ?? 0x9a90b4;
    const mine = this.map.battleBg === 'mine';
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      const c = this.cells[y][x];
      if (floor(x, y) && !c.solid && !c.obj) {
        if (k.r() < 0.28) k.prop(`mg_Pebble_Round_${1 + Math.floor(k.r() * 5)}`, x + k.R(-0.45, 0.45), -y + k.R(-0.45, 0.45), { w: k.R(0.12, 0.26), yaw: k.r() * 6, tint, shadow: false });
        continue;
      }
      if (!isRock(x, y)) continue;
      const south = floor(x, y + 1);
      if (south && k.r() < 0.5) k.prop(`mg_Rock_Medium_${1 + Math.floor(k.r() * 3)}`, x + k.R(-0.3, 0.3), -y - 0.28, { w: k.R(0.55, 1), yaw: k.r() * 6, tint, y: -0.05 });
      const side = floor(x + 1, y) ? 1 : floor(x - 1, y) ? -1 : 0;
      if (side && k.r() < 0.35) k.prop(`mg_Rock_Medium_${1 + Math.floor(k.r() * 3)}`, x + side * 0.28, -y + k.R(-0.3, 0.3), { w: k.R(0.5, 0.85), yaw: k.r() * 6, tint, y: -0.05 });
      if (south && !mine && !this.map.theme) {
        const q = noise(x * 0.6, y * 0.6, 7);
        if (q > 0.62 && k.r() < 0.7) for (let i = 0; i < 3; i++) k.prop('mg_Mushroom_Common', x + k.R(-0.45, 0.45), -y - 0.56 + k.R(-0.06, 0.06), { h: k.R(0.16, 0.42), yaw: k.r() * 6, glow: 0x28a878, shadow: false });
        if (q < 0.3 && k.r() < 0.3) k.prop('mg_Fern_1', x, -y - 0.5, { h: 0.34, yaw: k.r() * 6, tint: 0x80d0b8, shadow: false, wind: 0.02 });
      }
    }
  }

  /** The world map is a model landscape: mountains, woods and villages a hero can step over. */
  private worldCell(k: Kit, x: number, y: number, c: Cell) {
    const z = -y;
    const r = k.r;
    switch (c.base) {
      case 'forest':
        for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.28 + r(); k.prop(k.pick(['hx_tree_single_A', 'hx_tree_single_B', 'hx_tree_single_B']), x + Math.sin(a) * 0.38, z + Math.cos(a) * 0.38, { h: k.R(0.6, 1), yaw: r() * 6, wind: 0.02, tint: k.pick([0xffffb0, 0xf0ffc0]), glow: 0x2a2800 }); }
        break;
      case 'moorwood':
        for (let i = 0; i < 2; i++) k.prop(k.pick(['hw_tree_dead_small', 'hw_tree_dead_medium']), x + k.R(-0.4, 0.4), z + k.R(-0.4, 0.4), { h: k.R(0.6, 0.95), yaw: r() * 6, tint: 0xb0a0b8 });
        k.prop('hx_tree_single_A', x + k.R(-0.4, 0.4), z + k.R(-0.4, 0.4), { h: k.R(0.5, 0.8), yaw: r() * 6, tint: 0x9a90a8 });
        break;
      case 'glasswood':
        for (let i = 0; i < 3; i++) { const t = k.pick([0xff9a70, 0xffc070, 0x90d8d0]); k.prop('hx_tree_single_A', x + k.R(-0.4, 0.4), z + k.R(-0.4, 0.4), { h: k.R(0.5, 0.9), yaw: r() * 6, tint: t, boost: 1.4 }); }
        break;
      case 'grass2': for (let i = 0; i < 2; i++) k.prop('mg_Grass_Common_Short', x + k.R(-0.4, 0.4), z + k.R(-0.4, 0.4), { h: k.R(0.14, 0.24), yaw: r() * 6, tint: 0xa8d860, boost: 1.4, wind: 0.12, shadow: false }); break;
      case 'flowers': for (let i = 0; i < 4; i++) k.prop(k.pick(['mg_Flower_3_Single', 'mg_Flower_4_Single']), x + k.R(-0.42, 0.42), z + k.R(-0.42, 0.42), { h: k.R(0.2, 0.3), wind: 0.1, shadow: false, boost: 1.2 }); break;
      case 'grass':
        if (r() < 0.07) k.prop('hx_tree_single_B', x + k.R(-0.4, 0.4), z + 0.42, { h: k.R(0.4, 0.7), yaw: r() * 6, wind: 0.02, tint: 0xffffb0, glow: 0x2a2800 });
        else if (r() < 0.06) k.prop(k.pick(['mg_Rock_Medium_1', 'mg_Rock_Medium_2']), x + k.R(-0.4, 0.4), z + 0.4, { w: k.R(0.25, 0.5), yaw: r() * 6 });
        break;
    }
  }

  /**
   * After the story changed something: rebuilds the tiles that look different. Returns false if the land itself changed (a bridge,
   * an island risen from the sea), when the whole place has to be built again.
   */
  async refresh(flags: Set<string>): Promise<boolean> {
    const before = this.cells;
    const was = this.flags;
    this.flags = flags;
    this.readCells();
    for (const f of this.asked) if (was.has(f) !== flags.has(f)) return false;
    const redo: string[] = [];
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      const a = before[y][x], b = this.cells[y][x];
      if (a.base !== b.base) return false;
      if (a.obj !== b.obj) {
        if (!this.kits.has(key(x, y))) return false;
        redo.push(key(x, y));
      }
    }
    for (const c of this.map.chests) if (was.has('chest:' + c.id) !== flags.has('chest:' + c.id)) redo.push(key(c.x, c.y));
    await Promise.all([...new Set(redo)].map((id) => this.buildCell(id)));
    return true;
  }

  dispose() {
    this.gone = true;
    for (const f of this.off) f();
    for (const k of this.kits.values()) k.dispose();
    this.land?.dispose();
    this.root.dispose();
  }
}
