/** The field menu's Save page: the three slots, carrying a game to another device, and the way back to the title. */
import { MAPS } from '../../core/data/maps';
import { sfx } from '../../core/game/audio';
import { game } from '../../core/game/session';
import { autosave, homeSlot, isVisiting, MANUAL_SLOTS, saveGame, saveInfo, slotBroken, slotName, wouldLose, type ManualSlot, type SaveInfo } from '../../core/game/state';
import { bringIn, sendOut } from '../../core/ui/transfer';
import { fmtTime } from './fieldmenu';
import type { Row, UI } from './ui';

export const saveRow = (i: SaveInfo): Row => ({ label: slotName(i.slot), sub: `${MAPS[i.map]?.name ?? ''}, Lv ${i.level}`, right: fmtTime(i.playtime) });
function slotRow(s: ManualSlot): Row {
  const i = saveInfo(s);
  return i ? saveRow(i) : { label: slotName(s), sub: slotBroken(s) ? 'This save can\'t be read' : 'Empty' };
}

/** True: back to the title. */
export async function savesMenu(ui: UI): Promise<boolean> {
  const st = game();
  let start = MANUAL_SLOTS.indexOf(homeSlot(st));
  for (;;) {
    const off = isVisiting();
    const rows: Row[] = [
      ...MANUAL_SLOTS.map((s) => ({ ...slotRow(s), disabled: off })),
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
    else if (r === 4) await bringInto(ui);
    else if (await ui.ask(off ? 'End this visit and go to the title screen?' : 'Go to the title screen? The game autosaves first.')) {
      if (off || autosave(st) || (await ui.ask('The autosave failed. Go anyway, and lose what is not saved?'))) return true;
    }
  }
}

/** Takes in a game from another device. True when it is in a slot now. */
export async function bringInto(ui: UI): Promise<boolean> {
  const st = await bringIn();
  if (!st) return false;
  let slot = MANUAL_SLOTS.find((s) => !saveInfo(s) && !slotBroken(s));
  if (!slot) {
    const n = await ui.choose(MANUAL_SLOTS.map(slotRow), { title: 'Replace which?' });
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
