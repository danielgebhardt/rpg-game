/** The field menu's Save page: the three slots, carrying a game to another device, and the way back to the title. */
import { MAPS } from '../data/maps';
import { textWidth } from '../engine/textures';
import { sfx } from '../game/audio';
import { game } from '../game/session';
import { autosave, homeSlot, isVisiting, MANUAL_SLOTS, saveGame, saveInfo, slotBroken, slotName, wouldLose, type ManualSlot, type SaveInfo } from '../game/state';
import { fmtTime } from './fieldmenu';
import { bringIn, sendOut } from './transfer';
import { clip, type Row, type UI } from './ui';

/** A slot as a row: what it is, the place, and the level and play time on the right. */
export function saveRow(name: string, info: SaveInfo | null, w: number, empty = 'empty'): Row {
  if (!info) return { label: `${name}: ${empty}` };
  const right = `Lv${info.level} ${fmtTime(info.playtime)}`;
  return { label: clip(`${name}: ${MAPS[info.map]?.name ?? ''}`, w - 38 - textWidth(right)), right };
}
const manualRow = (s: ManualSlot, w: number) => saveRow(slotName(s), saveInfo(s), w, slotBroken(s) ? 'can\'t be read' : 'empty');

/** True: back to the title. `choose` shows the list on a page of the menu. */
export async function savesMenu(ui: UI, choose: UI['choose'] = (rows, o) => ui.choose(rows, o)): Promise<boolean> {
  const st = game();
  let start = MANUAL_SLOTS.indexOf(homeSlot(st));
  const w = ui.panelW;
  for (;;) {
    const rows = [...MANUAL_SLOTS.map((s) => manualRow(s, w)), { label: 'Copy this game' }, { label: 'Bring in a game' }, { label: 'Title screen' }];
    const r = await choose(rows, { x: ui.panelX, w, row: 20, title: 'Save to', start });
    if (r < 0) return false;
    start = r;
    const slot = MANUAL_SLOTS[r];
    if (slot) {
      if ((wouldLose(slot, st) || slotBroken(slot)) && !(await ui.ask(`${slotName(slot)} holds a different game, or one that is further on. Save over it?`))) continue;
      if (saveGame(st, slot)) {
        sfx('chest');
        ui.toast(`Saved in ${slotName(slot)}.`);
        return false;
      }
      ui.toast('Could not save!');
    } else if (r === 3) await sendOut(st);
    else if (r === 4) await bringInto(ui);
    else if (await ui.ask('Go to the title screen? The game autosaves first.')) {
      if (autosave(st) || isVisiting() || (await ui.ask('The autosave failed. Go anyway, and lose what is not saved?'))) return true;
    }
  }
}

/** Takes in a game from another device. True when it is in a slot now. */
export async function bringInto(ui: UI): Promise<boolean> {
  const st = await bringIn();
  if (!st) return false;
  let slot = MANUAL_SLOTS.find((s) => !saveInfo(s) && !slotBroken(s));
  if (!slot) {
    const n = await ui.choose(MANUAL_SLOTS.map((s) => manualRow(s, ui.panelW)), { x: ui.panelX, w: ui.panelW, row: 20, title: 'Replace which?' });
    if (n < 0 || !(await ui.ask(`Replace the game in ${slotName(MANUAL_SLOTS[n])}? It can't be brought back.`))) return false;
    slot = MANUAL_SLOTS[n];
  }
  if (!saveGame(st, slot)) {
    await ui.say('It could not be saved on this device.');
    return false;
  }
  sfx('chest');
  await ui.say(`The game is in ${slotName(slot)} now. Continue on the title screen opens it.`);
  return true;
}
