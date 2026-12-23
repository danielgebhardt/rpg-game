/**
 * Carries a game over from the main Dawnshard, which lives on the same site. It only ever reads that game's
 * saves: nothing in this file may write to or remove a `dawnshard.` key.
 */
import { CLASSES } from '../core/data/classes';
import { MAPS } from '../core/data/maps';
import { loadGame, saveGame, type GameState, type SaveInfo, type Slot } from '../core/game/state';

const MAIN: Record<Slot, string> = { manual: 'dawnshard.save.v1', auto: 'dawnshard.autosave.v1' };

function read(slot: Slot): GameState | null {
  try {
    const st = JSON.parse(localStorage.getItem(MAIN[slot]) ?? 'null') as GameState | null;
    const folk = [...(st?.party ?? []), ...(st?.away?.party ?? [])];
    if (st?.version !== 1 || !st.party?.length || !Array.isArray(st.flags) || folk.some((h) => !CLASSES[h.id])) return null;
    // a place this version doesn't have yet
    return MAPS[st.map] && (!st.away || MAPS[st.away.map]) ? st : null;
  } catch {
    return null;
  }
}

/** The main game's saves that can be opened here, newest first. */
export function mainSaves(): SaveInfo[] {
  return (['manual', 'auto'] as const)
    .flatMap((slot) => {
      const st = read(slot);
      return st ? [{ slot, map: st.map, playtime: st.playtime, level: st.party[0].level, savedAt: st.savedAt ?? 0, party: st.party.map((h) => ({ id: h.id, level: h.level })) }] : [];
    })
    .sort((a, b) => b.savedAt - a.savedAt);
}

/** Writes a copy of a main game save into this version's own saved game. */
export function carryOver(slot: Slot): boolean {
  const st = read(slot);
  return !!st && saveGame(st) && !!loadGame('manual');
}
