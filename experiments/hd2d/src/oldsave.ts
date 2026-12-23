/**
 * HD-2D used to keep saves of its own; now both looks share the game's. This finds a game played only here, so the player
 * can say which one to go on with. The old saves are only ever read, and the game's own are copied aside before a swap:
 * whatever is chosen, both stay on the device.
 */
import { CLASSES } from '../core/data/classes';
import { MAPS } from '../core/data/maps';
import { latestSave, loadGame, type GameState, type SaveInfo } from '../core/game/state';

type Slot = 'manual' | 'auto';
/** what is found here is only ever in those two */
type OldInfo = SaveInfo & { slot: Slot };
const OLD: Record<Slot, string> = { manual: 'ds-hd2d.save.v1', auto: 'ds-hd2d.autosave.v1' };
const OWN: Record<Slot, string> = { manual: 'dawnshard.save.v1', auto: 'dawnshard.autosave.v1' };
const ASIDE: Record<Slot, string> = { manual: 'dawnshard.before-hd2d.save.v1', auto: 'dawnshard.before-hd2d.autosave.v1' };
const ASKED = 'dawnshard.hd2d-asked.v1';
const SLOTS = ['manual', 'auto'] as const;

function read(slot: Slot): GameState | null {
  try {
    const st = JSON.parse(localStorage.getItem(OLD[slot]) ?? 'null') as GameState | null;
    const folk = [...(st?.party ?? []), ...(st?.away?.party ?? [])];
    if (st?.version !== 1 || !st.party?.length || !Array.isArray(st.flags) || folk.some((h) => !CLASSES[h.id])) return null;
    return MAPS[st.map] && (!st.away || MAPS[st.away.map]) ? st : null;
  } catch {
    return null;
  }
}

/** Has the old game anything the shared one lacks? A copy that was only looked at, or one left behind since, has not. */
export function apart(old: GameState, own: GameState | null): boolean {
  if (!own) return true;
  const has = new Set(own.flags);
  return old.playtime > own.playtime || old.flags.some((f) => !has.has(f));
}

/** The newest old HD-2D save, when it is a game of its own that the player hasn't decided about. */
export function oldGame(): OldInfo | null {
  try {
    if (localStorage.getItem(ASKED)) return null;
  } catch {
    return null;
  }
  const last = latestSave();
  const own = last && loadGame(last.slot);
  const found = SLOTS.flatMap((slot) => {
    const st = read(slot);
    return st && apart(st, own) ? [{ slot, map: st.map, playtime: st.playtime, level: st.party[0].level, savedAt: st.savedAt ?? 0, party: st.party.map((h) => ({ id: h.id, level: h.level })) }] : [];
  });
  return found.sort((a, b) => b.savedAt - a.savedAt)[0] ?? null;
}

const settle = () => localStorage.setItem(ASKED, '1');

/** Go on with the shared game, and don't ask again. */
export function keepOwn() {
  try {
    settle();
  } catch {
    /* storage full: it asks again next time */
  }
}

/** Go on with an old HD-2D save: the shared saves are copied aside, then it becomes the saved game. False: nothing changed. */
export function takeOld(slot: Slot): boolean {
  const st = read(slot);
  if (!st) return false;
  try {
    settle();
    for (const s of SLOTS) {
      const was = localStorage.getItem(OWN[s]);
      if (was !== null) localStorage.setItem(ASIDE[s], was);
    }
    // the last write: when any of them fails, the shared saves are still as they were
    localStorage.setItem(OWN.manual, JSON.stringify({ ...st, savedAt: Date.now() }));
  } catch {
    localStorage.removeItem(ASKED);
    return false;
  }
  // the old autosave belongs to the other game: it would be offered as the newer one
  localStorage.removeItem(OWN.auto);
  return true;
}
