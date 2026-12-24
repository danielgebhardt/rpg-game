/** The windows that everything about saves needs, whichever game and look draws them, and the question before an autosave is lost. */

/** A line of a list: a save (its name, place, level and seconds played), or something to do. */
export interface SaveRow { label: string; sub?: string; save?: { place: string; level: number; time: number } }
export interface SaveWindows {
  ask: (text: string) => Promise<boolean>;
  say: (text: string) => Promise<void>;
  toast: (text: string) => void;
  /** -1: never mind, unless `must` */
  pick: (rows: SaveRow[], title: string, start: number, must?: boolean) => Promise<number>;
}

/** The slots of a game, as far as finding room in them goes. */
export interface Room {
  rows: () => SaveRow[];
  /** the first slot with nothing in it, or -1 */
  free: () => number;
  name: (n: number) => string;
}
/** A slot to put a game in: an empty one, or the player's pick when there is none. -1: never mind. */
export async function findRoom(ui: SaveWindows, room: Room): Promise<number> {
  const free = room.free();
  if (free >= 0) return free;
  const n = await ui.pick(room.rows(), 'Replace which?', 0);
  return n >= 0 && (await ui.ask(`Replace the game in ${room.name(n)}? It can't be brought back.`)) ? n : -1;
}

export interface Autosave extends Room {
  /** is it the only copy of what it holds? */
  alone: () => boolean;
  row: () => SaveRow;
  keep: (n: number) => boolean;
}
/** Going on with another game replaces the autosave: if that is the only copy, it can have a slot first. False: never mind. */
export async function guardAutosave(ui: SaveWindows, a: Autosave): Promise<boolean> {
  if (!a.alone()) return true;
  const { place, level } = a.row().save!;
  await ui.say(`The autosave (${place}, Lv ${level}) is in no slot. If you go on, it will be replaced.`);
  for (;;) {
    const free = a.free();
    const r = await ui.pick([{ label: free >= 0 ? `Keep it in ${a.name(free)}` : 'Keep it in a slot' }, { label: 'Let it go' }], 'The autosave', 0);
    if (r !== 0) return r === 1;
    const n = await findRoom(ui, a);
    if (n < 0) continue;
    if (a.keep(n)) {
      ui.toast(`It is in ${a.name(n)} now.`);
      return true;
    }
    await ui.say('It could not be saved on this device.');
  }
}
