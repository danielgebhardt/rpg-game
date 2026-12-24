/** How each map of The Long Noon is laid out in tiles for the 2D look, and what colour the day is on it. SPOILERS in the flags. */
import type { MapDef } from '../../data/maps';
import { cellAt, type Cell } from '../../world/legend';
import type { NoonMap } from '../data/maps';
import { pieces } from '../rules/puzzle';

/** Gaps in a floor: open dark, unlike the solid nothing behind a wall. Whatever empty tiles join up with a place to stand. */
function gapsOf(cells: Cell[][]) {
  const gap = new Set<string>();
  const todo: [number, number][] = [];
  const near = (x: number, y: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b] as [number, number]);
  const add = (x: number, y: number) => {
    if (cells[y]?.[x]?.base !== 'void' || gap.has(`${x},${y}`)) return;
    gap.add(`${x},${y}`);
    todo.push([x, y]);
  };
  cells.forEach((r, y) => r.forEach((c, x) => !c.solid && near(x, y).forEach((p) => add(...p))));
  while (todo.length) near(...todo.pop()!).forEach((p) => add(...p));
  return gap;
}

/** What grows out of the ground, and so brings its own. */
const GROWS = new Set(['tree', 'pine', 'bush', 'flower', 'flowers', 'rock', 'stump', 'reeds']);

/** The map's cells as they are drawn: the legend's, with gaps, bridges, kites and vanes put in. Walking goes by the same cells. */
export function dress(m: NoonMap, flags: string[]): Cell[][] {
  const on = new Set(flags);
  const cells = m.rows.map((r, y) => [...r].map((_, x) => cellAt(m as unknown as MapDef, x, y, on)));
  const spans = new Set((m.shadows ?? []).map((s) => `${s.x},${s.y}`));
  const gaps = m.kind === 'cave' || m.kind === 'tower' ? gapsOf(cells) : new Set<string>();
  const aloft = m.skin === 'cloud' || m.skin === 'sky';
  // the lamplighter goes round at dusk, once there is one
  const lamps = m.skin === 'dusk' && on.has('ch10_done') && (on.has('hr_evening') || on.has('hr_night'));
  // everything that the wind has hold of points the way that it is blowing
  const blows = (flag: string, axis: 'x' | 'y') => (axis === 'x' ? 'WE' : 'NS')[on.has(flag) ? 1 : 0];
  const axes = Object.fromEntries((m.rides ?? []).map((r) => [r.flag, r.axis]));
  const parts = pieces(m, flags);
  const at = (l: { x: number; y: number }[] | undefined, x: number, y: number) => l?.findIndex((q) => q.x === x && q.y === y) ?? -1;
  return cells.map((r, y) => r.map((c, x) => {
    const part = parts.get(`${x},${y}`);
    if (part && !gaps.has(`${x},${y}`)) return { ...c, ...part };
    if (gaps.has(`${x},${y}`)) return { ...c, base: 'gap', solid: true };
    if (spans.has(`${x},${y}`) && !c.solid) return { ...c, base: m.span ?? 'shade' };
    if (aloft && c.base === 'water') return { ...c, base: 'gap', solid: true };
    const kite = m.rides?.[at(m.rides, x, y)];
    if (kite) return { ...c, obj: `kite${blows(kite.flag, kite.axis)}` };
    const lever = m.levers?.[at(m.levers, x, y)];
    if (lever) return { ...c, obj: m.skin === 'sky' ? `vane${blows(lever.flag, axes[lever.flag])}` : on.has(lever.flag) ? 'leverDown' : 'lever' };
    // things standing on sand stand in sand, and a ship that floats has the sea under her
    if (m.skin === 'shore' && c.base === 'grass' && c.obj && (c.obj === 'cart' || cells[y][x - 1]?.base === 'sand' || cells[y][x + 1]?.base === 'sand')) {
      return { ...c, base: c.obj === 'cart' && y > 30 && on.has('beat_lure') ? 'water' : 'sand' };
    }
    // the river of the Flats is a sheet of glass, and its bridges are salt
    if (m.skin === 'flats' && c.base === 'water') return { ...c, base: 'river' };
    // and things put down in the middle of a square stand on its paving
    if (m.kind === 'town' && c.base === 'grass' && c.obj && !GROWS.has(c.obj)) {
      const round = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => cells[y + b]?.[x + a]).filter((q) => q && !q.solid).map((q) => q!.base);
      const base = round.find((b) => b !== 'grass');
      if (base && round.filter((b) => b === base).length > 1 && !round.includes('grass')) c = { ...c, base };
    }
    if (c.obj === 'lamp' && lamps) return { ...c, obj: 'lampLit' };
    if (m.sea && c.obj === 'pillar') return { ...c, obj: 'mast' };
    return c;
  }));
}

/** What a small map is surrounded by, where its skin has something of its own to say about it. */
export const FILL: Partial<Record<NonNullable<NoonMap['skin']>, { base: string; obj?: string }>> = {
  gold: { base: 'grass', obj: 'tree' }, garden: { base: 'grass', obj: 'pine' }, maze: { base: 'grass', obj: 'pine' }, cloud: { base: 'gap' }, sky: { base: 'gap' }, moon: { base: 'gap' }, works: { base: 'gap' },
  edge: { base: 'water' },
};

/** Things that give light, and its colour. */
export const LIGHTS: Record<string, { tint: number; size: number }> = {
  crystal: { tint: 0x60c8ff, size: 1.6 }, lamp: { tint: 0xffa040, size: 1.1 }, torch: { tint: 0xffa040, size: 1.1 }, campfire: { tint: 0xffa040, size: 1.3 }, biglamp: { tint: 0xfff0c0, size: 3 }, slit: { tint: 0xffe080, size: 1.6 }, chimeOn: { tint: 0x80f0e0, size: 1.5 }, combOn: { tint: 0xffb838, size: 1.5 }, lampLit: { tint: 0xffb050, size: 1.4 },
};
/** The same, where a skin's own version gives another light, or none. */
export const LIGHTS_IN: Partial<Record<NonNullable<NoonMap['skin']>, Record<string, { tint: number; size: number } | null>>> = {
  orchard: { crystal: { tint: 0xffa838, size: 1.5 } }, dusk: { lamp: null }, shore: { lamp: { tint: 0xffb050, size: 1.6 } }, edge: { lamp: { tint: 0xffb050, size: 1.6 } }, home: { crystal: null, leverDown: { tint: 0xffc070, size: 2 }, lever: { tint: 0xffc070, size: 0.7 } },
  tide: { lever: { tint: 0x60e8d0, size: 1 }, leverDown: { tint: 0x60e8d0, size: 1.4 } }, moon: { lever: { tint: 0xc0d0ff, size: 1 }, leverDown: { tint: 0xc0d0ff, size: 1.4 } }, works: { crystal: null, lever: { tint: 0xffb060, size: 0.9 }, leverDown: { tint: 0xffb060, size: 1.3 } },
  under: { bush: { tint: 0x40c8c0, size: 0.6 } },
};

/** A wash of colour over the whole map: colour, strength, and whether the lamps stand out through it. */
export type Wash = [color: number, alpha: number];
const NIGHT = 0x0a1040;
const OFF: Wash = [NIGHT, 0];
const THREE: Wash = [0xf0a040, 0.1];
const GOLDEN: Wash = [0xf07830, 0.17];
const SUNSET: Wash = [0xe04828, 0.23];
const RIM: Wash = [0x6a2c68, 0.36];
const MOONLIT: Wash = [0x1c2c78, 0.3];

/** What colour the day is, by how far the story has got. */
export function washOf(m: NoonMap, flags: string[]): Wash {
  const has = (f: string) => flags.includes(f);
  const out = m.kind === 'town' && !m.sea;
  // the days go round again, and anybody may wait for the one that they like
  if (has('ch10_done') && m.kind === 'town') return !out || has('hr_noon') ? OFF : has('hr_evening') ? SUNSET : has('hr_night') ? [NIGHT, 0.42] : [0xffc070, 0.08];
  if (m.id === 'darkcoast' && has('first_morning')) return [0xff9868, 0.18];
  // the walk down: lower at every stop
  if (out && has('stop1') && !m.night && ['west', 'dusk', 'sill', 'eventide', 'solenne', 'flats', 'orchard'].some((s) => s === m.skin || s === m.id)) return m.id === 'sill' || m.id === 'flats' ? GOLDEN : SUNSET;
  if (m.id === 'halfway' && has('stop4')) return [0xd83828, 0.28];
  if (m.skin === 'west' || m.skin === 'dusk') return has('colors_on') ? GOLDEN : THREE;
  if (m.skin === 'edge') return [0xc04850, 0.26];
  if (m.skin === 'works') return [0x8a3850, 0.14];
  if (m.skin === 'home') return [0x1c1440, 0.3];
  if (m.sea) return has('storm') && !has('landed') ? [NIGHT, 0.5] : m.id.startsWith('becalm') && !has('beat_doldrum') ? [0xa89868, 0.24] : OFF;
  if (m.id === 'hall7') return has('dinner_done') ? [0x202060, 0.3] : [0xf07038, 0.14];
  if (m.kind === 'interior') return m.skin === 'under' ? [0x2c2468, 0.22] : OFF;
  if (m.skin === 'shore') return has('ch8_done') ? MOONLIT : [NIGHT, 0.42];
  if (m.skin === 'tide') return [0x08303c, 0.2];
  if (m.skin === 'dream') return [0x14184c, 0.24];
  if (m.skin === 'moon') return OFF;
  if (m.kind === 'cave') return OFF;
  if (m.skin === 'under') return [0x241c5c, 0.12];
  if (m.skin === 'court') return [0xffe8a0, 0.08];
  if (m.skin === 'cloud' || m.skin === 'sky') return has('ch9_done') ? [0xf09070, 0.14] : OFF;
  if (m.kind === 'tower') return OFF;
  // the only shade in the city of noon, under its sea wall
  if (m.id === 'oldharbour') return [0x182c70, 0.3];
  // the afternoon goes on everywhere at once, not only along the road
  if (has('ch10_start')) return has('stop1') ? GOLDEN : THREE;
  if (has('ch7_done')) return [0xfffbe8, 0.2];
  if (m.id === 'avenue' && has('beat_firstnight')) return RIM;
  if (has('thread_3')) return SUNSET;
  if (has('thread_2')) return GOLDEN;
  if (has('thread_1')) return THREE;
  if (m.id === 'solenne') return [0xffe090, 0.1];
  if (has('ch1_done')) return OFF;
  // before the sun is put right, morning only gets as far as a red line
  return has('smudge') ? [0x6a3040, 0.22] : [NIGHT, 0.42];
}
