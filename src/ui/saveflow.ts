/** What the first game asks about its saves on the title screen, after a defeat and when a game is brought in: one file for both looks. */
import { MAPS } from '../data/maps';
import { sfx } from '../game/audio';
import { oldGame, replaced, settleOld as settle, settleReplaced, shelf, takeDown, type Shelved } from '../game/oldsave';
import type { WayBack } from '../game/session';
import { autoAlone, hasSave, keepAutosave, latestSave, loadGame, MANUAL_SLOTS, saveGame, saveInfo, savesToOffer, slotBroken, slotName, type GameState, type ManualSlot, type SaveInfo, type Slot } from '../game/state';
import { findRoom, guardAutosave, type Autosave, type SaveRow, type SaveWindows } from './savewindows';
import { bringIn } from './transfer';

const held = (i: Omit<SaveInfo, 'slot'>) => ({ place: MAPS[i.map]?.name ?? '', level: i.level, time: i.playtime });
export const rowOf = (i: SaveInfo): SaveRow => ({ label: slotName(i.slot), save: held(i) });
export function slotRow(slot: ManualSlot): SaveRow {
  const i = saveInfo(slot);
  return i ? rowOf(i) : { label: slotName(slot), sub: slotBroken(slot) ? 'can\'t be read' : 'empty' };
}
const autosave: Autosave = {
  rows: () => MANUAL_SLOTS.map(slotRow),
  free: () => MANUAL_SLOTS.findIndex((s) => !saveInfo(s) && !slotBroken(s)),
  name: (n) => slotName(MANUAL_SLOTS[n]),
  alone: autoAlone,
  row: () => rowOf(saveInfo('auto')!),
  keep: (n) => keepAutosave(MANUAL_SLOTS[n]),
};
const place = (s: Shelved) => `${MAPS[s.info.map]?.name ?? ''}, Lv ${s.info.level}`;

/** Loads a save to go on with. Null: it can't be read, or the player thought better of it. */
export async function openSave(ui: SaveWindows, slot: Slot): Promise<GameState | null> {
  // read before the autosave is moved: that may be into this very slot
  const st = loadGame(slot);
  if (!st) ui.toast('That can\'t be loaded.');
  return st && (slot === 'auto' || (await guardAutosave(ui, autosave))) ? st : null;
}
/** Continue: the one save there is, or a pick from all that are worth offering, the newest first. */
export async function pickSave(ui: SaveWindows): Promise<GameState | null> {
  const all = savesToOffer();
  const r = all.length > 1 ? await ui.pick(all.map(rowOf), 'Continue from', 0) : 0;
  return all[r] ? openSave(ui, all[r].slot) : null;
}
/** A pick from the ways back after a defeat. */
export const takeBack = async (ui: SaveWindows, w: WayBack): Promise<GameState | null> => (w.info ? openSave(ui, w.info.slot) : w.load());

/** May a new game begin? */
export async function mayStart(ui: SaveWindows): Promise<boolean> {
  const lost = slotBroken('auto') ? ' The autosave can\'t be read, but a copy of it is kept.' : '';
  if (!hasSave() && !broken().length) return true;
  return (await ui.ask(`Start a new game? Your saved games stay. The autosave will be replaced.${lost}`)) && guardAutosave(ui, autosave);
}

const broken = () => [...MANUAL_SLOTS, 'auto' as const].filter(slotBroken);
let told = false;
/** What the title has to say before its menu: a save that can't be read (once), and games that were replaced by an old one. */
export async function titleNews(ui: SaveWindows) {
  const bad = broken();
  if (bad.length && !told) {
    told = true;
    await ui.say(`${bad.map((s) => (s === 'auto' && bad.length < 2 ? 'The autosave' : slotName(s))).join(' and ')} can't be read: the saved game is damaged.${hasSave() ? '' : ' If you copied it to another device, bring it in from there.'}`);
  }
  for (const s of replaced()) {
    const n = autosave.free();
    // no room to offer: they stay in the list under Bring in a game
    if (n < 0) return;
    if (await ui.ask(`The HD-2D game you went on with took the place of another one: ${place(s)}. Put that back, in ${autosave.name(n)}?`)) await put(ui, s, n);
  }
  settleReplaced();
}

async function put(ui: SaveWindows, s: Shelved, n: number) {
  const ok = takeDown(s, MANUAL_SLOTS[n]);
  if (ok) sfx('chest');
  await ui.say(ok ? `It is in ${autosave.name(n)} now. Your other saves are as they were.` : 'That could not be saved, so nothing was changed.');
  return ok;
}

/** HD-2D: a game played only here, from when it kept saves of its own. Which one to go on with? Both stay on the device. */
export async function settleOld(ui: SaveWindows) {
  const old = oldGame();
  if (!old) return;
  const own = latestSave();
  if (own) {
    await ui.say('Both looks now share the same saves. You also have an older game that was played only in HD-2D. It can have a slot of its own, and your other saves stay.');
    const r = await ui.pick([{ label: 'Main game', save: held(own) }, { label: 'HD-2D game', save: held(old.info) }, { label: 'Decide later' }], 'Go on with', 0);
    if (r === 0) settle();
    if (r !== 1) return;
  }
  const n = await findRoom(ui, autosave);
  if (n < 0) return;
  if (await put(ui, old, n)) settle();
}

/** Takes in a game: one that lies on this device, or from another. True when it is in a slot now. */
export async function bringInto(ui: SaveWindows): Promise<boolean> {
  const here = shelf();
  if (here.length) {
    const r = await ui.pick([{ label: 'From another device' }, ...here.map((s) => ({ label: s.from === 'hd2d' ? 'HD-2D game' : 'Replaced', save: held(s.info) }))], 'Bring in', 0);
    if (r < 0) return false;
    if (r > 0) {
      const n = await findRoom(ui, autosave);
      return n >= 0 && put(ui, here[r - 1], n);
    }
  }
  const st = await bringIn();
  if (!st) return false;
  const n = await findRoom(ui, autosave);
  if (n < 0) return false;
  if (!saveGame(st, MANUAL_SLOTS[n])) {
    await ui.say('It could not be saved on this device.');
    return false;
  }
  sfx('chest');
  await ui.say(`The game is in ${autosave.name(n)} now. Continue on the title screen opens it.`);
  return true;
}
