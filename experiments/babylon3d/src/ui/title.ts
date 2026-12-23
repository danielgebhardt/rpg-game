/** The title screen's overlay: logo, saves, new game, chapter select, settings and credits. */
import { CLASSES } from '@game/data/classes';
import { MAPS } from '@game/data/maps';
import { latestSave, saveInfo, type SaveInfo, type Slot } from '@game/game/state';
import { fmtTime, settingsPage, view } from './menu';
import { Screen } from './screen';
import { h, icon, portraitEl, ui, type Row } from './ui';

export type TitlePick = { kind: 'new' } | { kind: 'continue'; slot: Slot } | { kind: 'jump'; chapter: number };

/** How many chapters have a start of their own (jump.ts). */
const READY: number = 1;

export const CHAPTERS: [string, string][] = [
  ['The First Shard', 'Brindle and Mosslight Cave'],
  ['The Windspire', 'Port Wyn and the tower of storms'],
  ['Ash and Ember', 'Cinder Hamlet and Emberdeep'],
  ['The Duskmoor', 'The Hollow Mine and Greyfen'],
  ['The Long Night', 'Brindle besieged, Lanternrest'],
  ['Scattered', 'Frostmarch and the Sunken Archive'],
  ['The Dawnforge', 'Cullet and Mount Kiln'],
  ['Vesperholt', 'Candlemere and the clocks'],
  ['Duskhold', 'Lastlight and the black castle'],
];

const EMBLEM = `<svg class="emblem" viewBox="0 0 120 120" aria-hidden="true">
<defs><linearGradient id="em1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffdf0"/><stop offset=".45" stop-color="#ffd778"/><stop offset="1" stop-color="#e2763e"/></linearGradient>
<linearGradient id="em2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f3a654"/></linearGradient>
<radialGradient id="em3"><stop offset="0" stop-color="#ffe9ae" stop-opacity=".9"/><stop offset="1" stop-color="#ffb95a" stop-opacity="0"/></radialGradient></defs>
<circle cx="60" cy="60" r="58" fill="url(#em3)"/>
<g stroke="#ffe6ae" stroke-width="1.4" stroke-linecap="round" opacity=".85"><path d="M60 3v11M60 106v11M3 60h15M102 60h15M20 20l9 9M91 91l9 9M20 100l9-9M91 29l9-9"/></g>
<path d="M60 14L82 50 60 106 38 50z" fill="url(#em1)"/><path d="M60 14L68 50 60 106 52 50z" fill="url(#em2)" opacity=".9"/><path d="M38 50h44L60 14z" fill="#fff" opacity=".25"/>
<path d="M60 14L82 50 60 106 38 50z" fill="none" stroke="#fff6d8" stroke-width="1.6"/></svg>`;

function saveCard(i: SaveInfo): Row {
  const el = h('div.save', {},
    h('div.save-faces', {}, ...i.party.map((p) => portraitEl(CLASSES[p.id].look, CLASSES[p.id].hero))),
    h('div.save-text', {}, h('b', {}, i.slot === 'auto' ? 'Continue (autosave)' : 'Continue'), h('span', {}, `${MAPS[i.map]?.name ?? i.map}`), h('small', {}, `Lv ${i.level}, ${fmtTime(i.playtime)}`)));
  return { label: 'Continue', el, id: 'continue' };
}

export async function titleScreen(): Promise<TitlePick> {
  const el = h('div.titlescreen', {}, h('div.logo', { html: EMBLEM }, h('h1', { 'data-t': 'Dawnshard' }, 'Dawnshard'), h('p', {}, '3D experiment')), h('div.title-menu'));
  const close = ui.modal({ kind: 'title', el });
  const host = el.lastElementChild as HTMLElement;
  let start = 0;
  try {
    for (;;) {
      const latest = latestSave();
      const other = latest && saveInfo(latest.slot === 'auto' ? 'manual' : 'auto');
      const rows: [string, Row][] = [];
      if (latest) rows.push(['continue', saveCard(latest)]);
      if (other) rows.push(['other', { label: other.slot === 'auto' ? 'Autosave' : 'Manual save', right: `Lv ${other.level}, ${fmtTime(other.playtime)}`, icon: icon('book') }]);
      rows.push(['new', { label: 'New game', icon: icon('play') }], ...(READY > 1 ? [['jump', { label: 'Chapter select', icon: icon('map') }] as [string, Row]] : []), ['settings', { label: 'Settings', icon: icon('gear') }], ['credits', { label: 'Credits', icon: icon('scroll') }]);
      const r = await ui.choose(rows.map(([id, w]) => ({ ...w, id })), { host, cancel: false, start });
      start = r;
      const id = rows[r][0];
      if (id === 'continue') return { kind: 'continue', slot: latest!.slot };
      if (id === 'other') return { kind: 'continue', slot: other!.slot };
      if (id === 'new') {
        if (!latest) return { kind: 'new' };
        const ok = await ui.choose(['Start a new game', 'Back'], { title: 'Your saved game stays until the next save. Start over?', start: 1 });
        if (ok === 0) return { kind: 'new' };
      }
      if (id === 'jump') {
        const s = new Screen('menu');
        const c = await ui.choose(CHAPTERS.map(([label, sub], i) => ({ label, sub, icon: h('span.num', {}, String(i + 1)) })), { host: s.page('Chapter select') });
        s.close();
        if (c >= 0) return { kind: 'jump', chapter: c + 1 };
      }
      if (id === 'settings') await settingsPage();
      if (id === 'credits') await credits();
    }
  } finally {
    close();
  }
}

async function credits() {
  const s = new Screen('menu');
  const part = (t: string, ...lines: string[]) => h('section', {}, h('h3', {}, t), ...lines.map((l) => h('p', {}, l)));
  await view(s.page('Credits'), h('div.scroll.credits', {},
    part('Dawnshard', 'Story, rules and music from the original pixel version. This is an experiment with its look; it keeps its own saves.'),
    part('3D models', 'KayKit by Kay Lousberg (CC0)', 'Quaternius (CC0)'),
    part('3D engine', 'Babylon.js (Apache 2.0)'),
    part('Fonts', 'Cinzel by Natanael Gama (SIL Open Font License)', 'Alegreya Sans by Juan Pablo del Peral, Huerta Tipográfica (SIL Open Font License)')));
  s.close();
}
