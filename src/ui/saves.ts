/** The field menu's Save page: the three slots, carrying a game to another device, and the way back to the title. */
import { textWidth } from '../engine/textures';
import { sfx } from '../game/audio';
import { game } from '../game/session';
import { autosave, homeSlot, isVisiting, MANUAL_SLOTS, saveGame, slotBroken, slotName, wouldLose } from '../game/state';
import { fmtTime } from './fieldmenu';
import { bringInto, slotRow } from './saveflow';
import type { SaveRow, SaveWindows } from './savewindows';
import { sendOut } from './transfer';
import { clip, type Row, type UI } from './ui';

/** A save as a row: what it is, the place, and the level and play time on the right. */
export function saveRow({ label, sub, save }: SaveRow, w: number): Row {
  if (!save) return { label: sub ? `${label}: ${sub}` : label };
  const right = `Lv${save.level} ${fmtTime(save.time)}`;
  return { label: clip(`${label}: ${save.place}`, w - 38 - textWidth(right)), right };
}
/** The windows of the save lists (saveflow.ts), as this look draws them. */
export const saveWindows = (ui: UI, y?: number, choose: UI['choose'] = (rows, o) => ui.choose(rows, o)): SaveWindows => ({
  ask: (t) => ui.ask(t),
  say: (t) => ui.say(t),
  toast: (t) => ui.toast(t),
  pick: (rows, title, start, must) => choose(rows.map((r) => saveRow(r, ui.panelW)), { x: ui.panelX, y, w: ui.panelW, row: 20, title, start, cancel: !must }),
});

/** True: back to the title. `choose` shows the list on a page of the menu. */
export async function savesMenu(ui: UI, choose: UI['choose'] = (rows, o) => ui.choose(rows, o)): Promise<boolean> {
  const st = game();
  let start = MANUAL_SLOTS.indexOf(homeSlot(st));
  const w = ui.panelW;
  for (;;) {
    const rows = [...MANUAL_SLOTS.map((s) => saveRow(slotRow(s), w)), { label: 'Copy this game' }, { label: 'Bring in a game' }, { label: 'Title screen' }];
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
    else if (r === 4) await bringInto(saveWindows(ui, undefined, choose));
    else if (await ui.ask('Go to the title screen? The game autosaves first.')) {
      if (autosave(st) || isVisiting() || (await ui.ask('The autosave failed. Go anyway, and lose what is not saved?'))) return true;
    }
  }
}
