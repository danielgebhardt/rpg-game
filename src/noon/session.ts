/** The Long Noon game being played, in either look. */
import type { Dir } from '../data/maps';
import { settings } from '../game/session';
import { NOON_MAPS } from './data/world';
import { allSaves, latestOwn, loadGame, readSave, type Saved } from './save';
import { alone, type AutoKind } from './rules/auto';
import { canLeave, footing } from '../world/ground';
import { afresh, settle, strange } from './rules/puzzle';
import type { Battle } from './rules/battle';
import { newGame, type NoonState } from './rules/state';
import { SCRIPTS } from './story/scripts';

let state: NoonState = newGame();
export const noon = () => state;
/** Begins or goes on with a game. A place or a scene that no longer exists is put right here. */
export function setNoon(st: NoonState) {
  if (st.then && !Object.hasOwn(SCRIPTS, st.then)) st.then = st.fought = undefined;
  // off a map that has changed shape, or behind a puzzle that wasn't there yet: outside its door. A place that is gone: home, rather than nowhere
  const m = NOON_MAPS[st.map];
  const out = m?.exit;
  if (out && m.puzzles && (!m.rows[st.y]?.[st.x] || strange(m, st.flags) || (m.puzzles.some((p) => 'done' in p) && !canLeave(m, st.x, st.y, settle(m, st.flags))))) Object.assign(st, { map: out.to, x: out.tx, y: out.ty });
  if (!NOON_MAPS[st.map]?.rows[st.y]?.[st.x]) Object.assign(st, { map: 'pw_home', x: 7, y: 5, dir: 'down' as Dir, then: undefined, fought: undefined });
  Object.assign(st, afresh(NOON_MAPS[st.map], st));
  // the map may have been redrawn since
  Object.assign(st, footing(NOON_MAPS[st.map], st.x, st.y, st.flags));
  state = st;
  before = null;
}

/** Counts time played. A longer gap than a slow frame means that the app was in the background: that isn't play. */
export function tick(ms: number) {
  state.playtime += Math.min(250, Math.max(0, ms)) / 1000;
}

/** The game as it was before the scene or battle being played now, for Try again after a defeat. */
let before: string | null = null;
/** `at`: where the party should stand then, when it must step onto the scene's tile again. */
export function remember(at?: { x: number; y: number }) {
  before = JSON.stringify({ ...state, x: at?.x ?? state.x, y: at?.y ?? state.y });
}
export interface WayBack { save?: Saved; load: () => NoonState | null }
/** What can be done after a defeat: right before the fight, the newest save, and the newest one the player made if that is another. */
export function waysBack(): WayBack[] {
  const raw = before;
  const last = allSaves()[0];
  const own = last?.slot === 'auto' ? latestOwn() : undefined;
  return [...(raw ? [{ load: () => readSave(raw) }] : []), ...[last, own].flatMap((s) => (s ? [{ save: s, load: () => loadGame(s.slot) }] : []))];
}

/** Auto or All out as it was running when the last fight ended, for the setting that keeps it on. */
let kept: false | AutoKind = false;
export const keepAuto = (mode: false | AutoKind) => void (kept = mode);
/** What a fight starts with: nothing unless the setting is on, never against a boss, and never for one hero alone who is badly hurt. */
export const autoKept = (b: Battle) => (settings().keepAuto && !b.boss && !alone(b)?.low ? kept : false);
