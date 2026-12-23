import { describe, expect, it } from 'vitest';
import { MAPS } from '../src/data/maps';
import { TROOPS, ENEMIES } from '../src/data/enemies';
import { SCRIPTS } from '../src/game/scripts';
import { ITEMS, SHOPS } from '../src/data/items';
import { cellAt } from '../src/world/legend';
import { findPath } from '../src/world/path';
import { buildTileset } from '../src/art/tiles';
import { LOOKS } from '../src/art/chars';

const tiles = buildTileset();
const walk = (id: string, flags: string[] = []) => {
  const m = MAPS[id];
  const f = new Set(flags);
  return (x: number, y: number) => {
    const c = cellAt(m, x, y, f);
    return !c.solid && !m.chests.some((ch) => ch.x === x && ch.y === y);
  };
};

describe('maps', () => {
  for (const m of Object.values(MAPS)) {
    describe(m.id, () => {
      it('is rectangular and every tile is known', () => {
        const w = m.rows[0].length;
        for (const r of m.rows) expect(r.length).toBe(w);
        for (let y = 0; y < m.rows.length; y++)
          for (let x = 0; x < w; x++) {
            const c = cellAt(m, x, y, new Set());
            expect(c.base, `${m.id} ${x},${y} '${m.rows[y][x]}'`).not.toBe('void');
            expect(tiles.index[c.base], c.base).toBeDefined();
            if (c.obj) expect(tiles.index[c.obj], c.obj).toBeDefined();
          }
      });
      it('people, warps and triggers stand on walkable ground', () => {
        const ok = walk(m.id, ['met_elder', 'pass_open', 'isle_shown']);
        for (const n of m.npcs) if (!n.look.toString().startsWith('mon:')) expect(ok(n.x, n.y), `npc ${n.id}`).toBe(true);
        for (const w of m.warps) {
          expect(ok(w.x, w.y), `warp at ${w.x},${w.y}`).toBe(true);
          expect(MAPS[w.to], w.to).toBeDefined();
          expect(walk(w.to)(w.tx, w.ty), `warp target ${w.to} ${w.tx},${w.ty}`).toBe(true);
        }
        for (const t of m.triggers) {
          expect(ok(t.x, t.y)).toBe(true);
          expect(SCRIPTS[t.script], t.script).toBeDefined();
        }
        if (m.exit) expect(walk(m.exit.to, ['isle_shown'])(m.exit.tx, m.exit.ty), `exit of ${m.id}`).toBe(true);
      });
      it('every person and monster on the map has a sprite', () => {
        for (const n of m.npcs) {
          const look = String(n.look);
          if (look.startsWith('mon:')) expect(ENEMIES[look.slice(4)], `${n.id} ${look}`).toBeDefined();
          else expect(LOOKS[look], `${n.id} ${look}`).toBeDefined();
        }
      });
      it('chests hold real items and scripts exist', () => {
        for (const c of m.chests) {
          if (c.item) expect(ITEMS[c.item], c.item).toBeDefined();
          expect(cellAt(m, c.x, c.y, new Set()).solid).toBe(false);
        }
        for (const n of m.npcs) expect(SCRIPTS[n.talk], n.talk).toBeDefined();
        for (const z of m.zones ?? []) for (const t of z.troops) expect(TROOPS[t], t).toBeDefined();
      });
    });
  }

  it('every chest can be reached from where the party arrives', () => {
    const flags = ['ribs_a', 'ribs_b', 'all_awake', 'isle_shown', 'oath_quest', 'slag_a', 'slag_b', 'slag_c', 'bellows_open', 'beat_twins', 'lens_open', 'met_elder', 'beat_mossback', 'shard1', 'pass_open', 'met_odile', 'bridge_fixed', 'vex_joined', 'beat_stormwing', 'shard2', 'chapter2_done', 'ship_ready', 'cinder_met', 'met_marra', 'sluice_a', 'sluice_b', 'beat_pyreclaw', 'keeperseal', 'chapter3_done', 'duskroad_open', 'mine_key', 'mine_lever_a', 'mine_lever_b', 'mine_lever_c', 'beat_rockworm', 'beat_grimmald', 'dusk_found', 'met_greyfen', 'beat_merrow', 'dusk_taken', 'chapter4_done', 'rime_a', 'rime_b', 'rime_c', 'archive_open', 'arch_a', 'arch_b', 'arch_c', 'manor_open', 'keepers_open', 'garden_a', 'garden_b', 'glass_open', 'plot_open', 'read_journal', 'nursery_open', 'lyra_truth', 'cat_found', 'aldric_grave', 'sanct_a', 'sanct_b', 'sanct_c', 'keepers_a', 'gatehouse_open', 'rider_quest', 'well_quest', 'iron_a', 'iron_b', 'lamp_a', 'lamp_b', 'lamp_c', 'lamp_d', 'silver_a', 'silver_b', 'silver_c', 'watch_open', 'stables_open', 'well_open', 'breath_out', 'breath_in'];
    // arrival points per map: warp targets and exits from every other map
    const starts: Record<string, [number, number][]> = {};
    const add = (id: string, x: number, y: number) => (starts[id] ??= []).push([x, y]);
    for (const m of Object.values(MAPS)) {
      for (const w of m.warps) add(w.to, w.tx, w.ty);
      if (m.exit) add(m.exit.to, m.exit.tx, m.exit.ty);
    }
    const bad: string[] = [];
    for (const m of Object.values(MAPS)) {
      if (!m.chests.length || !starts[m.id]) continue;
      const ok = walk(m.id, flags);
      const W = m.rows[0].length;
      const H = m.rows.length;
      const seen = new Set<number>();
      const q = starts[m.id].filter(([x, y]) => ok(x, y));
      for (const [x, y] of q) seen.add(y * W + x);
      while (q.length) {
        const [x, y] = q.pop()!;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(ny * W + nx) || !ok(nx, ny)) continue;
          seen.add(ny * W + nx);
          q.push([nx, ny]);
        }
      }
      for (const c of m.chests) {
        const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has((c.y + dy) * W + c.x + dx));
        if (!near) bad.push(`${m.id} ${c.id} at ${c.x},${c.y}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('lever and switch puzzles can be solved in order from the entrance', () => {
    // a gate opens when its flag is set; objects with a matching emptyIf (levers, wheels) set it.
    // Starting with none of those flags, pull every switch the party can reach until nothing changes:
    // by then every chest and warp in the map must be reachable.
    const base = ['met_elder', 'pass_open', 'bridge_fixed', 'vex_joined', 'duskroad_open', 'beat_grimmald', 'mine_key', 'glass_open', 'plot_open', 'gatehouse_open', 'rider_quest', 'well_quest'];
    const arrivals: Record<string, [number, number][]> = {};
    for (const m of Object.values(MAPS)) for (const w of m.warps) (arrivals[w.to] ??= []).push([w.tx, w.ty]);
    for (const m of Object.values(MAPS)) {
      const switches = (m.objects ?? []).filter((o) => o.emptyIf && m.gates?.some((g) => g.flag === o.emptyIf));
      if (!switches.length) continue;
      const W = m.rows[0].length;
      const H = m.rows.length;
      const flags = new Set(base.filter((f) => !switches.some((o) => o.emptyIf === f)));
      let seen = new Set<number>();
      for (let round = 0; round <= switches.length; round++) {
        const ok = walk(m.id, [...flags]);
        seen = new Set<number>();
        const q = (arrivals[m.id] ?? []).filter(([x, y]) => ok(x, y));
        for (const [x, y] of q) seen.add(y * W + x);
        while (q.length) {
          const [x, y] = q.pop()!;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(ny * W + nx) || !ok(nx, ny)) continue;
            seen.add(ny * W + nx);
            q.push([nx, ny]);
          }
        }
        for (const o of switches) {
          const near = seen.has(o.y * W + o.x) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has((o.y + dy) * W + o.x + dx));
          if (near) flags.add(o.emptyIf!);
        }
      }
      for (const o of switches) expect(flags.has(o.emptyIf!), `${m.id}: switch ${o.script} never reachable`).toBe(true);
      const near = (x: number, y: number) => seen.has(y * W + x) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has((y + dy) * W + x + dx));
      for (const c of m.chests) expect(near(c.x, c.y), `${m.id}: chest ${c.id}`).toBe(true);
      for (const w of m.warps) expect(seen.has(w.y * W + w.x), `${m.id}: warp to ${w.to}`).toBe(true);
    }
  });

  it('the first chapter can be walked: Brindle to the cave and down to the shard', () => {
    const W = MAPS.world;
    const path = findPath({ x: 11, y: 16 }, { x: 11, y: 2 }, walk('world'), W.rows[0].length, W.rows.length, 5000);
    expect(path).not.toBeNull();
    const c1 = MAPS.cave1;
    expect(findPath({ x: 7, y: 21 }, { x: 24, y: 17 }, walk('cave1'), c1.rows[0].length, c1.rows.length, 5000)).not.toBeNull();
    const c2 = MAPS.cave2;
    expect(findPath({ x: 12, y: 13 }, { x: 12, y: 8 }, walk('cave2'), c2.rows[0].length, c2.rows.length, 5000)).not.toBeNull();
  });

  it('the eastern pass opens only after the rockslide flag', () => {
    const W = MAPS.world;
    const before = findPath({ x: 11, y: 16 }, { x: 39, y: 16 }, walk('world'), W.rows[0].length, W.rows.length, 20000);
    const after = findPath({ x: 11, y: 16 }, { x: 39, y: 16 }, walk('world', ['pass_open']), W.rows[0].length, W.rows.length, 20000);
    expect(before).toBeNull();
    expect(after).not.toBeNull();
  });

  it('the second chapter can be walked: Port Wyn, the north bridge, and up the tower', () => {
    const W = MAPS.world;
    const ww = W.rows[0].length;
    const wh = W.rows.length;
    // the tower is cut off until Bram rebuilds the bridge
    expect(findPath({ x: 39, y: 16 }, { x: 38, y: 2 }, walk('world', ['pass_open']), ww, wh, 20000)).toBeNull();
    expect(findPath({ x: 39, y: 16 }, { x: 38, y: 2 }, walk('world', ['pass_open', 'bridge_fixed']), ww, wh, 20000)).not.toBeNull();
    const route = (id: string, a: [number, number], b: [number, number], flags: string[] = []) => {
      const m = MAPS[id];
      return findPath({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }, walk(id, flags), m.rows[0].length, m.rows.length, 20000);
    };
    // Port Wyn: from the west road to every door
    for (const w of MAPS.wyn.warps) expect(route('wyn', [0, 11], [w.x, w.y]), `wyn door ${w.to}`).not.toBeNull();
    expect(route('wyn_chapel', [5, 7], [5, 6])).not.toBeNull();
    expect(route('tower1', [10, 14], [10, 3])).not.toBeNull();
    // the upper hall: Vex's scene is reachable, the stairs up only open once she has joined
    expect(route('tower2', [10, 12], [11, 7])).not.toBeNull();
    expect(route('tower2', [10, 12], [9, 2])).toBeNull();
    expect(route('tower2', [10, 12], [9, 2], ['vex_joined'])).not.toBeNull();
    expect(route('tower3', [9, 8], [9, 3])).not.toBeNull();
  });

  it('leaving a dungeon does not put its entrance in the way of walking on', () => {
    // Moonwell Hollow stands against the mountains, with open ground on one side only
    const oneWay = ['moon1'];
    for (const w of MAPS.world.warps) {
      const e = MAPS[w.to].exit;
      if (!e || e.to !== 'world' || oneWay.includes(w.to)) continue;
      expect(e.tx, `${w.to} lets the party out beside its entrance, so walking past goes back in`).toBe(w.x);
    }
    // out of the grotto and the barrow the way is clear to both sides
    const ok = walk('world');
    for (const id of ['grotto1', 'barrow1']) {
      const e = MAPS[id].exit!;
      for (let dx = -1; dx <= 4; dx++) {
        expect(ok(e.tx + dx, e.ty), `${id} exit ${dx}`).toBe(true);
        expect(MAPS.world.warps.some((w) => w.x === e.tx + dx && w.y === e.ty), `${id} exit ${dx}`).toBe(false);
      }
    }
  });

  it('the ship can be reached again from wherever a place on the shore lets the party out', () => {
    // sail up to any tile beside an entrance (or beside its landing ring), go in, come out: the way back
    // to the ship must not lead through the entrance
    const m = MAPS.world;
    const W = m.rows[0].length;
    const H = m.rows.length;
    const flags = [...new Set([...m.gates!.map((g) => g.flag), 'long_night'])];
    const ok = walk('world', flags);
    const f = new Set(flags);
    const sea = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && cellAt(m, x, y, f).base === 'water' && !cellAt(m, x, y, f).obj;
    const D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const bad: string[] = [];
    for (const w of m.warps) {
      const e = MAPS[w.to].exit;
      if (!e || e.to !== 'world') continue;
      const shores = [[w.x, w.y], ...D.map(([dx, dy]) => [w.x + dx, w.y + dy])].filter(([x, y]) => ok(x, y) && !sea(x, y));
      for (const [sx, sy] of shores)
        for (const [dx, dy] of D) {
          const ship = { x: sx + dx, y: sy + dy };
          if (!sea(ship.x, ship.y)) continue;
          const pass = (x: number, y: number) => (x === ship.x && y === ship.y) || (ok(x, y) && !sea(x, y) && !m.warps.some((v) => v.x === x && v.y === y));
          if (!findPath({ x: e.tx, y: e.ty }, ship, pass, W, H, 5000)) bad.push(`${w.to}: ship at ${ship.x},${ship.y}`);
        }
    }
    expect(bad).toEqual([]);
  });

  it('every shop sells real items and every troop has real monsters', () => {
    for (const list of Object.values(SHOPS)) for (const i of list) expect(ITEMS[i], i).toBeDefined();
    for (const t of Object.values(TROOPS)) for (const e of t) expect(ENEMIES[e], e).toBeDefined();
  });
});
