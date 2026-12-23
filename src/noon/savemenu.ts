/** The Long Noon's Save page, the list behind Continue and the screen after a defeat, for both looks: each brings its own windows. */
import { bringIn, sendOut } from '../ui/transfer';
import type { Parcel } from '../game/transfer';
import { sfx } from '../game/audio';
import { NOON_MAPS } from './data/world';
import type { NoonState } from './rules/state';
import { autosave, homeSlot, loadGame, MANUAL_SLOTS, readSave, saveGame, savesToOffer, slotBroken, slotName, wouldLose, type ManualSlot, type Saved } from './save';
import { noon, waysBack } from './session';

/** A line of a list: a save (its name, place, level and seconds played), or something to do. */
export interface SaveRow { label: string; sub?: string; save?: { place: string; level: number; time: number } }
export interface SaveWindows {
  ask: (text: string) => Promise<boolean>;
  say: (text: string) => Promise<void>;
  toast: (text: string) => void;
  /** -1: never mind, unless `must` */
  pick: (rows: SaveRow[], title: string, start: number, must?: boolean) => Promise<number>;
}
export const NOON_PARCEL: Parcel<NoonState> = { mark: 'NOON1.', file: 'long-noon-save.txt', read: readSave };

export const placeName = (map: string) => NOON_MAPS[map]?.name.split(':')[0] ?? '';
const rowOf = (s: Saved): SaveRow => ({ label: slotName(s.slot), save: { place: placeName(s.st.map), level: s.st.party[0].level, time: s.st.playtime } });
function slotRow(slot: ManualSlot): SaveRow {
  const st = loadGame(slot);
  return st ? rowOf({ slot, st }) : { label: slotName(slot), sub: slotBroken(slot) ? 'can\'t be read' : 'empty' };
}

/** True: back to the title. */
export async function savesMenu(ui: SaveWindows): Promise<boolean> {
  const st = noon();
  for (let start = MANUAL_SLOTS.indexOf(homeSlot(st)); ; ) {
    const r = await ui.pick([...MANUAL_SLOTS.map(slotRow), { label: 'Copy this game' }, { label: 'Bring in a game' }, { label: 'Title screen' }], 'Save to', start);
    if (r < 0) return false;
    start = r;
    const slot = MANUAL_SLOTS[r];
    if (slot) {
      if ((wouldLose(slot, st) || slotBroken(slot)) && !(await ui.ask(`${slotName(slot)} holds a different game, or one that is further on. Save over it?`))) continue;
      const ok = saveGame(st, slot);
      sfx(ok ? 'chest' : 'bump');
      ui.toast(ok ? `Saved in ${slotName(slot)}.` : 'Could not save!');
      if (ok) return false;
    } else if (r === 3) await sendOut(st, NOON_PARCEL);
    else if (r === 4) await bringInto(ui);
    else if (await toTitle(ui)) return true;
  }
}

/** Asks, and saves on the way out. */
export async function toTitle(ui: SaveWindows): Promise<boolean> {
  if (!(await ui.ask('Go to the title screen? The game autosaves first.'))) return false;
  return autosave(noon()) || ui.ask('The autosave failed. Go anyway, and lose what is not saved?');
}

/** Takes in a game from another device. True when it is in a slot now. */
export async function bringInto(ui: SaveWindows): Promise<boolean> {
  const st = await bringIn(NOON_PARCEL);
  if (!st) return false;
  let slot = MANUAL_SLOTS.find((s) => !loadGame(s) && !slotBroken(s));
  if (!slot) {
    const n = await ui.pick(MANUAL_SLOTS.map(slotRow), 'Replace which?', 0);
    if (n < 0 || !(await ui.ask(`Replace the game in ${slotName(MANUAL_SLOTS[n])}? It can't be brought back.`))) return false;
    slot = MANUAL_SLOTS[n];
  }
  if (!saveGame(st, slot)) {
    await ui.say('It could not be saved on this device.');
    return false;
  }
  sfx('chest');
  await ui.say(`The game is in ${slotName(slot)} now. Continue opens it.`);
  return true;
}

/** Which save to go on with: asks only when there is more than one worth offering. */
export async function pickSave(ui: SaveWindows): Promise<NoonState | null> {
  const all = savesToOffer();
  const r = all.length > 1 ? await ui.pick(all.map(rowOf), 'Continue from', 0) : 0;
  return all[r]?.st ?? null;
}

/** After a defeat. Null: to the title. */
export async function afterDefeat(ui: SaveWindows): Promise<NoonState | null> {
  const ways = waysBack();
  for (;;) {
    const w = ways[await ui.pick([...ways.map((k) => (k.save ? rowOf(k.save) : { label: 'Try again' })), { label: 'Title screen' }], 'The party has fallen', 0, true)];
    if (!w) return null;
    const st = w.load();
    if (st) return st;
    ui.toast('That can\'t be loaded.');
  }
}

/** What New Game asks when there are saves already. */
export const NEW_GAME = 'Start again from the beginning? Only the autosave will be replaced. Games in slots stay.';
