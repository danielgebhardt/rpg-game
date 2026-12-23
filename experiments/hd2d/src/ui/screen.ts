/** Full-screen pages (field menu, shops): a heading with Back and gold, then whatever the page needs. */
import { CLASSES } from '../../core/data/classes';
import { game } from '../../core/game/session';
import { heroStats, type Hero } from '../../core/game/state';
import { ICONS } from './icons';
import { portrait } from './sprites';
import { h, leave, type Row, type UI } from './ui';

export class Screen {
  private el = h('div', 'screen');
  private inner = this.el.appendChild(h('div', 'screen-in'));
  private gold = h('span', 'gold');
  private extra = h('div');

  constructor(readonly ui: UI) {
    ui.root.append(this.el);
    ui.root.classList.add('paged');
  }

  /** Starts a new page. Back does what the cancel key does. */
  page(title: string, sub = '', extra = '') {
    this.inner.replaceChildren();
    const head = this.inner.appendChild(h('div', 'head'));
    const back = head.appendChild(h('button', 'iconbtn'));
    back.type = 'button';
    back.tabIndex = -1;
    back.innerHTML = ICONS.back;
    back.setAttribute('aria-label', 'Back');
    back.addEventListener('click', () => this.ui.key('cancel'));
    const t = head.appendChild(h('h2', '', title));
    if (sub) t.append(h('small', '', sub));
    const purse = head.appendChild(h('div', 'purse'));
    this.extra.textContent = extra;
    purse.append(this.gold, this.extra);
    this.refreshGold();
  }

  refreshGold() {
    this.gold.textContent = `${game().gold}`;
  }

  /** A window on the page. */
  box(cls = '') {
    return this.inner.appendChild(h('div', `panel ${cls}`));
  }
  /** The window at the foot of the page that describes the selected row. */
  info() {
    return this.box('info');
  }

  close() {
    this.ui.root.classList.remove('paged');
    void leave(this.el, 150);
  }
}

export function bar(value: number, max: number, cls = '') {
  const b = h('div', `bar ${cls}`);
  b.appendChild(h('u')).style.width = `${Math.max(0, Math.min(100, (100 * value) / Math.max(1, max)))}%`;
  return b;
}

export function stat(name: string, value: number, max: number, cls = '') {
  const s = h('div', `stat ${cls}`);
  const v = h('i', '', `${value}`);
  v.append(h('small', '', `/${max}`));
  s.append(h('span', '', name), v, bar(value, max, cls === 'mp' ? 'mp' : value <= max / 4 ? 'low' : ''));
  return s;
}

/** One hero: face, name, level, HP and MP, and a note in place of the level. */
export function heroCard(m: Hero, note = ''): HTMLElement {
  const cls = CLASSES[m.id];
  const s = heroStats(m);
  const c = h('div', `card${m.hp <= 0 ? ' ko' : ''}`);
  const face = c.appendChild(h('div', 'face'));
  face.append(portrait(cls.look, 56));
  const who = c.appendChild(h('div', 'who'));
  who.append(h('b', '', cls.hero), h('span', '', note || `Lv ${m.level} ${cls.className}`));
  if (m.poison) who.append(h('br'), h('span', 'psn', 'Poisoned'));
  const bars = c.appendChild(h('div', 'bars'));
  bars.append(stat('HP', m.hp, s.hp, 'hp'), stat('MP', m.mp, s.mp, 'mp'));
  return c;
}

/** A card for each hero; `why` greys one out and says why. */
export const heroRows = (why: (m: Hero) => string = () => ''): Row[] => game().party.map((m) => ({ label: CLASSES[m.id].hero, el: heroCard(m, why(m)), disabled: !!why(m) }));
