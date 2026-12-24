/** The title screen's words and buttons, over a scene that someone else draws. */
import { CLASSES } from '../../core/data/classes';
import { MAPS } from '../../core/data/maps';
import { playMusic, unlockAudio } from '../../core/game/audio';
import { hasSave, latestSave, type GameState, type SaveInfo } from '../../core/game/state';
import { LOOK_NAME, switchLook } from '../../core/look';
import { bringInto, mayStart, pickSave, settleOld, titleNews } from '../../core/ui/saveflow';
import { CHAPTERS } from '../chapters';
import { fmtTime } from './fieldmenu';
import { saveWindows } from './saves';
import { figure } from './sprites';
import { h, leave, type UI } from './ui';

export type TitleChoice = { kind: 'new' } | { kind: 'load'; st: GameState } | { kind: 'chapter'; n: number };

export async function titleMenu(ui: UI, version: string): Promise<TitleChoice> {
  const t = ui.root.appendChild(h('div', 'title'));
  t.append(h('h1', 'logo', 'DAWNSHARD'), h('div', 'place-rule'), h('p', 'tagline', 'A tale of Aldmere'), h('div', 'version', version));
  try {
    // it opens from the game's own title or opening screen, so the menu is up at once; the first touch starts the music
    playMusic('title');
    const win = saveWindows(ui);
    await settleOld(win);
    await titleNews(win);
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
        if (await mayStart(win)) return { kind: 'new' };
        continue;
      }
      if (r === 2) {
        const n = await ui.choose(CHAPTERS.map((c, i) => ({ label: `${i + 1}. ${c.name}`, ...(i >= 8 ? { sub: i === 8 ? 'It tells the story: finish chapter 8 yourself first' : 'The end of the story: finish chapter 9 first' } : {}), right: c.level ? `Lv ${c.level}` : 'Lv 1' })), { title: 'Start at chapter' });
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
        await bringInto(win);
        continue;
      }
      const st = await pickSave(win);
      if (st) return { kind: 'load', st };
    }
  } finally {
    void leave(t, 400);
  }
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
