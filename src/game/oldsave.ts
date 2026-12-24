/**
 * Games of the first story that lie on this device beside its saves. HD-2D used to keep saves of its own; now both looks share
 * the game's. And going on with one of those once took the place of the shared saves, which were copied aside. None of these
 * is ever changed or deleted: they are only copied into a slot when the player wants one.
 */
import { MAPS } from '../data/maps';
import { allSaves, loadGame, readSave, saveGame, type GameState, type ManualSlot, type SaveInfo } from './state';

export type From = 'hd2d' | 'replaced';
const KEYS: [from: From, key: string][] = [
  ['hd2d', 'ds-hd2d.save.v1'],
  ['hd2d', 'ds-hd2d.autosave.v1'],
  ['replaced', 'dawnshard.before-hd2d.save.v1'],
  ['replaced', 'dawnshard.before-hd2d.autosave.v1'],
];
/** the player has said which game to go on with */
const ASKED = 'dawnshard.hd2d-asked.v1';
/** the games that were replaced have been offered back */
const OFFERED = 'dawnshard.replaced-offered.v1';

export interface Shelved { from: From; key: string; st: GameState; info: Omit<SaveInfo, 'slot'> }

const get = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const mark = (key: string) => {
  try {
    localStorage.setItem(key, '1');
  } catch {
    // storage full: it asks again next time
  }
};

/** Has this game anything the other lacks? A copy that was only looked at, or one left behind since, has not. */
export function apart(old: GameState, own: GameState | null): boolean {
  if (!own) return true;
  const has = new Set(own.flags);
  return old.playtime > own.playtime || old.flags.some((f) => !has.has(f));
}

/** Every game here that no save holds, the newest first. */
export function shelf(): Shelved[] {
  const known = allSaves().map((i) => loadGame(i.slot));
  const all = KEYS.flatMap(([from, key]): Shelved[] => {
    const raw = get(key);
    const st = readSave(raw);
    if (!st || !MAPS[(JSON.parse(raw!) as GameState).map]) return [];
    return [{ from, key, st, info: { map: st.map, playtime: st.playtime, level: st.party[0].level, savedAt: st.savedAt ?? 0, party: st.party.map((h) => ({ id: h.id, level: h.level })) } }];
  }).sort((a, b) => b.info.savedAt - a.info.savedAt);
  return all.filter(({ st }) => {
    const news = known.every((k) => apart(st, k));
    if (news) known.push(st);
    return news;
  });
}

/** The newest old HD-2D game, when the player hasn't decided about it. */
export const oldGame = (): Shelved | null => (get(ASKED) ? null : (shelf().find((s) => s.from === 'hd2d') ?? null));
/** Don't ask about it again; it stays in the list of games to bring in. */
export const settleOld = () => mark(ASKED);

/** Games that going on with an old HD-2D save took the place of, until they have been offered back once. */
export const replaced = (): Shelved[] => (get(OFFERED) ? [] : shelf().filter((s) => s.from === 'replaced'));
export const settleReplaced = () => mark(OFFERED);

/** Copies one into a slot, where it is the newest save. False: nothing changed. */
export const takeDown = (s: Shelved, slot: ManualSlot): boolean => saveGame({ ...s.st }, slot);
