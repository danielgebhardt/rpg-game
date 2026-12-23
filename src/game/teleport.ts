/**
 * Teleport (Lyra's field spell): whisk the party to a town it has been to. It works only on the world map or in a
 * town (its houses and shops included), never in a dungeon, and not while sailing. Pure rules so they can be tested.
 */
import { MAPS, type Dir, type MapDef } from '../data/maps';
import { hasFlag, setFlag, type GameState } from './state';

export interface TownStop {
  /** the town map (the world map's warp into it is where the party arrives) */
  id: string;
  name: string;
  /** a story flag that proves the party has been there, for saves from before visits were recorded */
  seen?: string;
}

/** The towns Teleport can reach, in the order the story finds them. */
export const TOWNS: TownStop[] = [
  { id: 'brindle', name: 'Brindle' },
  { id: 'wyn', name: 'Port Wyn', seen: 'met_odile' },
  { id: 'cinder', name: 'Cinder Hamlet', seen: 'cinder_met' },
  { id: 'greyfen', name: 'Greyfen', seen: 'met_greyfen' },
  { id: 'lanternrest', name: 'Lanternrest', seen: 'lantern_met' },
  { id: 'cullet', name: 'Cullet', seen: 'cullet_met' },
  { id: 'lastlight', name: 'Lastlight', seen: 'ch9_start' },
];

/** Other maps that stand for a town on the list (Brindle under siege in the Long Night). */
const SAME_TOWN: Record<string, string> = { brindle_siege: 'brindle', brindle_vigil: 'brindle', brindle_dawn: 'brindle' };

const townIds = new Set(TOWNS.map((t) => t.id));

/** The town a map belongs to: the town itself, or the town a house or shop opens onto; '' if none. */
export function townOf(map: MapDef): string {
  const id = SAME_TOWN[map.id] ?? map.id;
  if (map.kind === 'town' && townIds.has(id)) return id;
  if (map.kind === 'interior' && map.exit) {
    const out = SAME_TOWN[map.exit.to] ?? map.exit.to;
    if (townIds.has(out)) return out;
  }
  return '';
}

/** Remember that the party has stood in this town (called whenever a map is entered). */
export function markVisited(st: GameState, map: MapDef) {
  const t = townOf(map);
  if (t) setFlag(st, `visited:${t}`);
}

export const visited = (st: GameState, t: TownStop) =>
  t.id === 'brindle' || hasFlag(st, `visited:${t.id}`) || (!!t.seen && hasFlag(st, t.seen));

/** Why Teleport can't be cast here, or '' if it can. */
export function teleportBlock(st: GameState, map: MapDef): string {
  // chapter 6: each pair is on its own road until both shards are found
  if (st.away) return 'Not while the party is split.';
  if (map.kind === 'world') return st.sailing ? 'Land the ship first.' : '';
  if (townOf(map)) return '';
  return 'Only on the world map and in its towns.';
}

/** The towns on offer from here: visited ones, minus the town the party is standing in. */
export function teleportTowns(st: GameState, map: MapDef): TownStop[] {
  const here = townOf(map);
  return TOWNS.filter((t) => t.id !== here && visited(st, t));
}

/** Where the party lands in a town: the spot the world map's way into it leads to. */
export function arrival(t: TownStop): { to: string; x: number; y: number; dir: Dir } {
  const w = MAPS.world.warps.find((v) => v.to === t.id);
  if (!w) throw new Error(`no world warp into ${t.id}`);
  return { to: t.id, x: w.tx, y: w.ty, dir: w.dir ?? 'up' };
}
