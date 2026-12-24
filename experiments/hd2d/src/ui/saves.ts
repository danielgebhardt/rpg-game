/** The field menu's Save page: the three slots, carrying a game to another device, and the way back to the title. */
import { sfx } from '../../core/game/audio';
import { game } from '../../core/game/session';
import { autosave, homeSlot, isVisiting, MANUAL_SLOTS, saveGame, slotBroken, slotName, wouldLose } from '../../core/game/state';
import { bringInto, slotRow } from '../../core/ui/saveflow';
import type { SaveRow, SaveWindows } from '../../core/ui/savewindows';
import { sendOut } from '../../core/ui/transfer';
import { fmtTime } from './fieldmenu';
import type { Row, UI } from './ui';

export const saveRow = ({ label, sub, save }: SaveRow): Row => (save ? { label, sub: `${save.place}, Lv ${save.level}`, right: fmtTime(save.time) } : { label, sub: sub?.replace(/^./, (c) => c.toUpperCase()) });
/** The windows of the save lists (saveflow.ts), as this look draws them. */
export const saveWindows = (ui: UI): SaveWindows => ({
  ask: (t) => ui.ask(t),
  say: (t) => ui.say(t),
  toast: (t) => ui.toast(t),
  pick: (rows, title, start, must) => ui.choose(rows.map(saveRow), { title, start, cancel: !must }),
});

/** True: back to the title. */
export async function savesMenu(ui: UI): Promise<boolean> {
  const st = game();
  let start = MANUAL_SLOTS.indexOf(homeSlot(st));
  for (;;) {
    const off = isVisiting();
    const rows: Row[] = [
      ...MANUAL_SLOTS.map((s) => ({ ...saveRow(slotRow(s)), disabled: off })),
      { label: 'Copy this game', sub: 'To another phone or computer', disabled: off },
      { label: 'Bring in a game', sub: 'From another phone or computer', disabled: off },
      { label: 'Title screen' },
    ];
    const r = await ui.choose(rows, { title: off ? 'A chapter visit is not saved' : 'Save to', start: off ? 5 : start });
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
    else if (r === 4) await bringInto(saveWindows(ui));
    else if (await ui.ask(off ? 'End this visit and go to the title screen?' : 'Go to the title screen? The game autosaves first.')) {
      if (off || autosave(st) || (await ui.ask('The autosave failed. Go anyway, and lose what is not saved?'))) return true;
    }
  }
}
