/** A full-screen page (menu, shops, title pages): header with a back button, and a body to put lists in. */
import { CLASSES } from '@game/data/classes';
import { heroStats, statsWith, type Hero } from '@game/game/state';
import { h, icon, portraitEl, ui } from './ui';

export class Screen {
  body = h('div.screen-body');
  private name = h('b');
  private info = h('span.screen-info');
  private el: HTMLElement;
  private closer: () => void;
  constructor(kind: string, cls = '') {
    this.el = h('div.screen' + (cls ? '.' + cls : ''), {}, h('div.screen-in', {}, h('div.screen-head', {}, h('button.round', { 'data-back': '1', 'aria-label': 'Back', html: icon('back'), onclick: () => ui.back() }), this.name, this.info), this.body));
    this.closer = ui.modal({ kind, el: this.el });
  }
  /** Empties the page and names it; returns the body. */
  page(title: string, info = '') {
    this.name.textContent = title;
    this.setInfo(info);
    this.body.replaceChildren();
    return this.body;
  }
  setInfo(s: string) {
    this.info.textContent = s;
  }
  close() {
    this.closer();
  }
}

export const bar = (kind: 'hp' | 'mp', v: number, max: number) => {
  const i = h('i.' + kind + (kind === 'hp' && v <= max / 4 ? '.low' : ''));
  i.style.width = `${Math.max(0, Math.min(100, (100 * v) / Math.max(1, max)))}%`;
  return h('div.bar' + (kind === 'mp' ? '.thin' : ''), {}, i);
};

/** Portrait, name, level, HP and MP. */
export function heroCard(p: Hero): HTMLElement {
  const c = CLASSES[p.id];
  const s = heroStats(p);
  return h('div.hero-card' + (p.hp <= 0 ? '.down' : ''), { 'data-hero': p.id },
    portraitEl(c.look, c.hero, 'mid'),
    h('div.hc-main', {},
      h('div.hc-top', {}, h('b', {}, c.hero), h('span', {}, `Lv ${p.level}`), p.poison ? h('em', {}, 'Poisoned') : p.hp <= 0 ? h('em', {}, 'Down') : h('small', {}, c.className)),
      h('div.hc-bars', {},
        h('div', {}, h('p', {}, h('label', {}, 'HP'), `${p.hp}/${s.hp}`), bar('hp', p.hp, s.hp)),
        h('div', {}, h('p', {}, h('label', {}, 'MP'), `${p.mp}/${s.mp}`), bar('mp', p.mp, s.mp)))));
}

/** Tabs of hero faces. */
export function heroTabs(party: Hero[], cur: number, pick: (i: number) => void): HTMLElement {
  return h('div.tabs', {}, ...party.map((p, i) => h('button.tab' + (i === cur ? '.on' : ''), { 'data-tab': i, onclick: () => i !== cur && pick(i) }, portraitEl(CLASSES[p.id].look, CLASSES[p.id].hero, 'tabface'), h('span', {}, CLASSES[p.id].hero))));
}

/** What wearing an item (or nothing) in a slot changes: 'ATK 52 → 57', and whether it is mostly better or worse. */
export function gearChange(p: Hero, slot: 'weapon' | 'armor' | 'accessory', id: string | undefined): { text: string; tone: 'up' | 'down' | 'dim' } {
  const a = heroStats(p);
  const b = statsWith(p, slot, id);
  const keys = (['atk', 'def', 'mag', 'spd', 'hp', 'mp'] as const).filter((k) => a[k] !== b[k]);
  // HP and MP come in bigger numbers than the rest
  const sum = keys.reduce((n, k) => n + (b[k] - a[k]) / (k === 'hp' || k === 'mp' ? 5 : 1), 0);
  return { text: keys.map((k) => `${k.toUpperCase()} ${a[k]} → ${b[k]}`).join(', ') || 'No change', tone: !keys.length ? 'dim' : sum >= 0 ? 'up' : 'down' };
}
