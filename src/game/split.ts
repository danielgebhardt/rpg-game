/**
 * Chapter 6, Scattered: the party splits into two pairs that are played in turn. The pair being played
 * is `st.party`; the other pair waits in `st.away` with the spot where they stopped. Gold and the bag are
 * shared (the lamplighters run messages and parcels between the two). Pure rules, so they can be tested.
 */
import { CLASSES, xpToNext } from '../data/classes';
import type { Dir } from '../data/maps';
import { gainXp, type GameState } from './state';

/** The order heroes stand in when the party is whole again. */
const ORDER = ['kael', 'lyra', 'tobin', 'vex'];

export interface Spot {
  map: string;
  x: number;
  y: number;
  dir: Dir;
}

export const isSplit = (st: GameState) => !!st.away;

/** "Lyra & Vex": the pair waiting elsewhere (or '' when the party is together). */
export const awayNames = (st: GameState) => (st.away?.party ?? []).map((h) => CLASSES[h.id].hero).join(' & ');

/**
 * Split the party: heroes in `keep` stay in play, the rest wait at `there` until the player switches to
 * them. Heroes not yet in the party are simply not in either pair. Does nothing if already split.
 */
export function splitParty(st: GameState, keep: string[], there: Spot) {
  if (st.away) return;
  const stay = st.party.filter((h) => keep.includes(h.id));
  const go = st.party.filter((h) => !keep.includes(h.id));
  if (!stay.length || !go.length) return;
  st.party = stay;
  st.away = { party: go, ...there };
}

/**
 * Switch to the other pair: they come into play, and the pair being played waits where it stands.
 * Returns where play continues (the caller warps there), or null when the party is together.
 */
export function switchPairs(st: GameState): Spot | null {
  const a = st.away;
  if (!a) return null;
  const here: Spot = { map: st.map, x: st.x, y: st.y, dir: st.dir };
  st.away = { party: st.party, ...here };
  st.party = a.party;
  st.sailing = false;
  const { map, x, y, dir } = a;
  st.map = map;
  st.x = x;
  st.y = y;
  st.dir = dir;
  return { map, x, y, dir };
}

/**
 * When the pairs meet again, anyone more than a level behind the strongest catches up to one level below
 * (the pair that waited was training too). Returns the level-up messages.
 */
export function catchUp(st: GameState): string[] {
  const top = Math.max(...st.party.map((h) => h.level));
  const msgs: string[] = [];
  for (const h of st.party) {
    if (h.hp <= 0 || h.level >= top - 1) continue;
    while (h.level < top - 1) gainXp(h, xpToNext(h.level) - h.xp);
    msgs.push(`${CLASSES[h.id].hero} caught up to level ${h.level}!`);
  }
  return msgs;
}

/** Bring both pairs back together, in the usual marching order. */
export function reunite(st: GameState) {
  if (!st.away) return;
  const all = [...st.party, ...st.away.party];
  all.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  st.party = all;
  delete st.away;
}
