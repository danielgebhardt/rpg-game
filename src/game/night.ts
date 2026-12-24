/**
 * The Long Night (chapter 5 on): once Morvane holds every shard, night falls over the world map.
 * Pure rules so they can be tested; WorldScene asks these when it warps, rolls an encounter and
 * draws a map. Everything here is inert until the `long_night` flag is set (by the ch5Begin script).
 */
import { MAPS, type MapDef } from '../data/maps';
import { hasFlag, type GameState } from './state';

/** Random battles during the Long Night open leaning this far toward Dusk (the plan: "every battle starts at Dusk"). */
export const NIGHT_TIDE = -60;

/** Night monsters that replace the day troops of the home fields (Brindle and Port Wyn plains). */
export const NIGHT_FIELD = ['n1', 'n2', 'n4', 'n5'];
export const NIGHT_PLAINS = ['n1', 'n3', 'n5', 'n6'];

export const isNight = (st: GameState) => hasFlag(st, 'long_night') && !hasFlag(st, 'long_night_over');

/** Where a warp really goes: Brindle is held by Sable's soldiers from the start of chapter 5 until Sable falls. */
export function nightRedirect(st: GameState, to: string): string {
  if (to === 'brindle' && hasFlag(st, 'ch5_start') && !hasFlag(st, 'beat_sable')) return 'brindle_siege';
  // and once she has, Thornveil's west road comes out in the freed village, not back in the siege
  if (to === 'brindle_siege' && hasFlag(st, 'beat_sable')) return brindleNow(st);
  if (to === 'brindle' || to === 'brindle_vigil') return brindleNow(st);
  return to;
}

/** Brindle as it stands: chapter 10 gathers everyone there for the last evening, and after it comes the morning. */
export function brindleNow(st: GameState): string {
  if (hasFlag(st, 'long_night_over')) return 'brindle_dawn';
  return hasFlag(st, 'ch10_start') ? 'brindle_vigil' : 'brindle';
}

/** The troop to fight: on the world map at night the home-field troops give way to night monsters. */
export function nightTroop(st: GameState, map: MapDef, troop: string, rand: () => number = Math.random): string {
  if (!isNight(st) || map.kind !== 'world') return troop;
  const list = /^f\d+$/.test(troop) ? NIGHT_FIELD : /^w\d+$/.test(troop) ? NIGHT_PLAINS : null;
  return list ? list[Math.floor(rand() * list.length)] : troop;
}

/** The Tide a first random battle opens at (undefined = the usual even start). */
export const nightTide = (st: GameState): number | undefined => (isNight(st) ? NIGHT_TIDE : undefined);

/** However well a fight went, and with Kindle on top (`startBattle`), the next one opens a step short of the Dawn. */
export const CARRY_MOST = 40;

/** Places that share one Tide: the floors of a dungeon do, and the world map is one place. Anywhere without monsters in between ends it. */
const place = (map: string) => (MAPS[map]?.kind === 'world' ? map : map.replace(/\d.*$/, ''));

/**
 * The Tide a random battle opens at: where the last one won in this place left it, but never deeper in the Dusk than a
 * first fight here (`nightTide`).
 */
export function openingTide(st: GameState, map: string): number {
  const from = nightTide(st) ?? 0;
  return st.tide?.at === place(map) ? Math.max(from, Math.min(CARRY_MOST, st.tide.v)) : from;
}
export function keepTide(st: GameState, map: string, v: number) {
  st.tide = { at: place(map), v: Math.round(v) };
}
/** Somewhere quiet, the Tide settles. */
export function restTide(st: GameState, map: string) {
  if (!MAPS[map]?.zones?.length) delete st.tide;
}

/** The song for a map: the world map plays the night theme during the Long Night. */
export const nightMusic = (st: GameState, map: MapDef): string => (isNight(st) && map.kind === 'world' ? 'longnight' : map.music);

/** Outdoor maps get a deep blue wash at night, Thornveil Wood under its trees included (dungeons and houses have their own light). */
export const nightWash = (st: GameState, map: MapDef): boolean => isNight(st) && (map.kind === 'world' || map.kind === 'town');
