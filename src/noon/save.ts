/** The Long Noon's own save slots. Nothing here reads or writes the first game's. */
import type { NoonState } from './rules/state';

export type NoonSlot = 'manual' | 'auto';
const KEY: Record<NoonSlot, string> = { manual: 'dawnshard2.save.v1', auto: 'dawnshard2.autosave.v1' };

export function save(st: NoonState, slot: NoonSlot): boolean {
  try {
    localStorage.setItem(KEY[slot], JSON.stringify({ ...st, savedAt: Date.now() }));
    return true;
  } catch {
    return false;
  }
}
export function load(slot: NoonSlot): NoonState | null {
  try {
    const st = JSON.parse(localStorage.getItem(KEY[slot]) ?? 'null') as NoonState | null;
    return st && st.version === 1 && Array.isArray(st.party) ? st : null;
  } catch {
    return null;
  }
}
/** The newer of the two, if any. */
export function latest(): NoonState | null {
  const a = load('manual');
  const b = load('auto');
  return !a || (b && (b.savedAt ?? 0) > (a.savedAt ?? 0)) ? b : a;
}
