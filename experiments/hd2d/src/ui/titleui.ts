/** The title screen's words and buttons, over a scene that someone else draws. */
import { CLASSES } from '../../core/data/classes';
import { MAPS } from '../../core/data/maps';
import { playMusic, unlockAudio } from '../../core/game/audio';
import { hasSave, latestSave, saveInfo, type SaveInfo, type Slot } from '../../core/game/state';
import { carryOver, mainSaves } from '../carry';
import { CHAPTERS } from '../chapters';
import { fmtTime } from './fieldmenu';
import { figure } from './sprites';
import { h, leave, type UI } from './ui';

export type TitleChoice = { kind: 'new' } | { kind: 'load'; slot: Slot } | { kind: 'chapter'; n: number };

export async function titleMenu(ui: UI, version: string): Promise<TitleChoice> {
  const t = ui.root.appendChild(h('div', 'title'));
  t.append(h('h1', 'logo', 'DAWNSHARD'), h('div', 'place-rule'), h('p', 'tagline', 'A tale of Aldmere'), h('div', 'version', version));
  const tap = t.appendChild(h('div', 'tapstart', 'Tap to start'));
  try {
    await ui.waitTap();
    unlockAudio();
    playMusic('title');
    tap.remove();
    for (;;) {
      const save = hasSave();
      const menu = t.appendChild(h('div', 'title-menu'));
      const host = menu.appendChild(h('div', 'panel'));
      const info = latestSave();
      if (info) menu.append(saveCard(info));
      const r = await ui.choose([{ label: 'New Game' }, { label: 'Continue', disabled: !save }, { label: 'Chapters' }, ...(mainSaves().length ? [{ label: 'Copy my main game' }] : [])], { host, cancel: false, start: save ? 1 : 0 });
      menu.remove();
      if (r === 0) {
        if (save && !(await ui.ask('Start a new game? Your saved game stays until you save over it. The autosave will be replaced.'))) continue;
        return { kind: 'new' };
      }
      if (r === 2) {
        const n = await ui.choose(CHAPTERS.map((c, i) => ({ label: `${i + 1}. ${c.name}`, ...(i >= 8 ? { sub: i === 8 ? 'Opens on its story: finish it in the main game first' : 'The end of the story: finish chapter 9 first' } : {}), right: c.level ? `Lv ${c.level}` : 'Lv 1' })), { title: 'Start at chapter' });
        if (n < 0 || (save && !(await ui.ask('Start here with a ready-made party? Your saved game stays until you save over it. The autosave will be replaced.')))) continue;
        return { kind: 'chapter', n: n + 1 };
      }
      if (r === 3) {
        if (await copyMain(ui, save)) return { kind: 'load', slot: 'manual' };
        continue;
      }
      const slot = await pickSlot(ui);
      if (slot) return { kind: 'load', slot };
    }
  } finally {
    void leave(t, 400);
  }
}

/** Bring a save over from the main game: which one, a yes if there is something here to lose, then the copy. */
async function copyMain(ui: UI, save: boolean): Promise<boolean> {
  const all = mainSaves();
  const rows = all.map((i) => ({ label: i.slot === 'auto' ? 'Autosave' : 'Saved game', sub: `${MAPS[i.map].name}, Lv ${i.level}`, right: fmtTime(i.playtime) }));
  const n = await ui.choose(rows, { title: 'Copy from the main game' });
  if (n < 0) return false;
  if (save && !(await ui.ask('This replaces the saved game and autosave you have here. Your main game keeps its own save. Go ahead?'))) return false;
  if (carryOver(all[n].slot)) return true;
  await ui.say('The copy could not be saved: this phone has no room left for it.');
  return false;
}

/** The party, where they are and the play time. */
function saveCard(info: SaveInfo) {
  const c = h('div', 'panel savecard');
  const folk = c.appendChild(h('div', 'folk'));
  for (const p of info.party) {
    const e = folk.appendChild(h('div'));
    e.append(figure(CLASSES[p.id].look, 64), `Lv ${p.level}`);
  }
  const w = c.appendChild(h('div', 'where'));
  w.append(h('span', '', MAPS[info.map]?.name ?? ''), h('span', '', fmtTime(info.playtime)));
  return c;
}

/** Continue from the manual save, or offer the autosave when it is newer (or the only one). */
async function pickSlot(ui: UI): Promise<Slot | null> {
  const man = saveInfo('manual');
  const auto = saveInfo('auto');
  if (!auto || (man && man.savedAt >= auto.savedAt)) return man ? 'manual' : null;
  if (!man) return 'auto';
  const row = (label: string, i: SaveInfo) => ({ label, sub: MAPS[i.map]?.name ?? '', right: fmtTime(i.playtime) });
  const r = await ui.choose([row('Saved game', man), row('Autosave', auto)], { title: 'Continue from', start: 1 });
  return r === 0 ? 'manual' : r === 1 ? 'auto' : null;
}
