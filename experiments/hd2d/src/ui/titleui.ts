/** The title screen's words and buttons, over a scene that someone else draws. */
import { CLASSES } from '../../core/data/classes';
import { MAPS } from '../../core/data/maps';
import { playMusic, unlockAudio } from '../../core/game/audio';
import { hasSave, latestSave, savesToOffer, type SaveInfo, type Slot } from '../../core/game/state';
import { LOOK_NAME, switchLook } from '../../core/look';
import { keepOwn, oldGame, takeOld } from '../oldsave';
import { CHAPTERS } from '../chapters';
import { fmtTime } from './fieldmenu';
import { bringInto, saveRow } from './saves';
import { figure } from './sprites';
import { h, leave, type UI } from './ui';

export type TitleChoice = { kind: 'new' } | { kind: 'load'; slot: Slot } | { kind: 'chapter'; n: number };

export async function titleMenu(ui: UI, version: string): Promise<TitleChoice> {
  const t = ui.root.appendChild(h('div', 'title'));
  t.append(h('h1', 'logo', 'DAWNSHARD'), h('div', 'place-rule'), h('p', 'tagline', 'A tale of Aldmere'), h('div', 'version', version));
  try {
    // it opens from the game's own title or opening screen, so the menu is up at once; the first touch starts the music
    playMusic('title');
    await settleOld(ui);
    for (;;) {
      const save = hasSave();
      const menu = t.appendChild(h('div', 'title-menu'));
      const host = menu.appendChild(h('div', 'panel'));
      const info = latestSave();
      if (info) menu.append(saveCard(info));
      const r = await ui.choose([{ label: 'New Game' }, { label: save ? 'Continue' : 'Bring in a game' }, { label: 'Chapters' }, { label: 'Look', right: LOOK_NAME.hd2d }, { label: 'Other game' }], { host, cancel: false, start: save ? 1 : 0 });
      menu.remove();
      unlockAudio();
      if (r === 4) {
        // the opening screen is on the main page, two folders up
        await ui.fade(true, 250);
        location.assign('../../');
        return new Promise(() => {});
      }
      if (r === 0) {
        if (save && !(await ui.ask('Start a new game? Your saved games stay. The autosave will be replaced.'))) continue;
        return { kind: 'new' };
      }
      if (r === 2) {
        const n = await ui.choose(CHAPTERS.map((c, i) => ({ label: `${i + 1}. ${c.name}`, ...(i >= 8 ? { sub: i === 8 ? 'Opens on its story: finish it in the main game first' : 'The end of the story: finish chapter 9 first' } : {}), right: c.level ? `Lv ${c.level}` : 'Lv 1' })), { title: 'Start at chapter' });
        if (n < 0 || !(await ui.ask('Visit this chapter with a ready-made party? Nothing in a visit is saved, and your own game stays as it is.'))) continue;
        return { kind: 'chapter', n: n + 1 };
      }
      if (r === 3) {
        if (!(await ui.ask('Switch to the original 2D look? It has the same saved games, and uses less battery.'))) continue;
        await ui.fade(true, 250);
        switchLook(1, '2d', false);
        return new Promise(() => {});
      }
      if (!save) {
        await bringInto(ui);
        continue;
      }
      const slot = await pickSlot(ui);
      if (slot) return { kind: 'load', slot };
    }
  } finally {
    void leave(t, 400);
  }
}

/** A game played only in HD-2D, from when it kept saves of its own: which one to go on with. Both stay on the device. */
async function settleOld(ui: UI) {
  const old = oldGame();
  if (!old) return;
  const own = latestSave();
  if (own) {
    const row = (label: string, i: SaveInfo) => ({ label, sub: `${MAPS[i.map]?.name ?? ''}, Lv ${i.level}`, right: fmtTime(i.playtime) });
    await ui.say('Both looks now share one saved game. You also have an older one that was played only in HD-2D. Pick the one to go on with. The other is kept on this device as a backup.');
    const r = await ui.choose([row('Main game', own), row('HD-2D game', old), { label: 'Decide later' }], { title: 'Go on with' });
    if (r === 0) keepOwn();
    if (r !== 1) return;
  }
  if (!takeOld(old.slot)) await ui.say('That could not be saved, so nothing was changed.');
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

/** Continue: the one save there is, or a pick from all that are worth offering, the newest first. */
async function pickSlot(ui: UI): Promise<Slot | null> {
  const all = savesToOffer();
  if (all.length < 2) return all[0]?.slot ?? null;
  return all[await ui.choose(all.map(saveRow), { title: 'Continue from' })]?.slot ?? null;
}
