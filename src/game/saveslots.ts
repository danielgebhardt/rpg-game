/** What the saves of both games have in common: telling games apart, and when the autosave is the only copy of one. Pure. */
export interface Kept {
  born?: number;
  slot?: string;
  savedAt?: number;
  playtime: number;
}

/** Does the slot hold the game `st`, at any point of it? Every game carries when it was first saved; one from before that goes by its slot. */
export const sameSave = (slot: string, held: Kept, st: Kept) => (held.born ? held.born === st.born : st.slot === slot);

/** What has been achieved, apart from where the party stands and the clocks. */
const deeds = (st: Kept) => JSON.stringify({ ...st, map: 0, x: 0, y: 0, dir: 0, steps: 0, playtime: 0, savedAt: 0, slot: 0, born: 0, seen: 0, tide: 0, ship: 0, sailing: 0, then: 0, fought: 0 });

/** Would something be gone with this autosave? Not if a slot has the same game, saved since or with nothing less in it. */
export const autoAlone = (auto: Kept, slots: { slot: string; st: Kept | null }[]) =>
  !slots.some(({ slot, st }) => {
    if (!st || !(sameSave(slot, st, auto) || (!auto.born && auto.slot === slot))) return false;
    return ((st.savedAt ?? 0) >= (auto.savedAt ?? 0) && st.playtime >= auto.playtime) || deeds(st) === deeds(auto);
  });
