/** Full-screen pages (field menu, shops): a heading with Back and gold, then whatever the page needs. */
import { CLASSES } from '../../core/data/classes';
import { game } from '../../core/game/session';
import { heroStats, type Hero } from '../../core/game/state';
import { sfx } from '../../core/game/audio';
import { betterSlots } from '../../core/game/menudata';
import { ICONS } from './icons';
import { portrait } from './sprites';
import { h, leave, type ChooseOpts, type Row, type UI } from './ui';

/** What a page's list ends with when the page turned to another hero: `HERO` plus their place in the party. */
export const HERO = 4000;

/** Whose pages these are: the gold and the heroes in the headings. The second game brings its own. */
export interface Company {
  gold: () => number;
  /** `dot`: something good waits on this hero's page */
  heroes: () => { name: string; look: string; dot: boolean }[];
}
const FIRST: Company = {
  gold: () => game().gold,
  heroes: () => game().party.map((m) => ({ name: CLASSES[m.id].hero, look: CLASSES[m.id].look, dot: betterSlots(game(), m).length > 0 })),
};

export class Screen {
  private el = h('div', 'screen');
  private inner = this.el.appendChild(h('div', 'screen-in'));
  private gold = h('span', 'gold');
  private extra = h('div');

  /** the close button was pressed: every list after that answers "back" at once, down to the game */
  closing = false;
  private answer?: (v: number) => void;
  private turn?: (by: 1 | -1) => void;

  constructor(readonly ui: UI, private closable = false, private company: Company = FIRST) {
    ui.root.append(this.el);
    ui.root.classList.add('paged');
    // a swipe sideways turns to the next hero, where there is one
    let from: Touch | undefined;
    this.el.addEventListener('touchstart', (e) => (from = e.touches.length === 1 ? e.touches[0] : undefined), { passive: true });
    this.el.addEventListener('touchend', (e) => {
      const to = e.changedTouches[0];
      if (!from || !to) return;
      const [dx, dy] = [to.clientX - from.clientX, to.clientY - from.clientY];
      from = undefined;
      if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) this.turn?.(dx < 0 ? 1 : -1);
    });
  }

  /** A list on this page. All of them go through here, so that the close button can end them. */
  async choose(rows: (Row | string)[], o: ChooseOpts = {}): Promise<number> {
    if (this.closing) return -1;
    const v = await this.ui.choose(rows, { ...o, hook: (f) => (this.answer = f), page: (k) => (k === 'close' ? this.shut() : this.turn?.(k === 'next' ? 1 : -1)) });
    this.answer = this.turn = undefined;
    return this.closing ? -1 : v;
  }

  /** Leaves every page for the game. */
  shut() {
    this.closing = true;
    sfx('cancel');
    this.answer?.(-1);
  }

  /** The heroes side by side; a tap (or a swipe, or Q and E) turns the page to one of them. A dot marks better gear in the bag. */
  heroes(at: number) {
    const party = this.company.heroes();
    const bar = this.inner.appendChild(h('div', 'heropick'));
    const go = (i: number) => {
      if (i === at) return;
      sfx('cursor');
      this.answer?.(HERO + i);
    };
    party.forEach((m, i) => {
      const b = bar.appendChild(h('button', i === at ? 'on' : ''));
      b.type = 'button';
      b.tabIndex = -1;
      b.appendChild(h('div', 'face')).append(portrait(m.look, 42));
      b.append(m.name);
      if (m.dot) b.append(h('i'));
      b.addEventListener('click', () => go(i));
    });
    this.turn = (by) => party.length > 1 && go((at + by + party.length) % party.length);
  }

  /** Starts a new page. Back does what the cancel key does. */
  page(title: string, sub = '', extra = '', close = this.closable) {
    this.turn = undefined;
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
    if (close) {
      const x = head.appendChild(h('button', 'iconbtn'));
      x.type = 'button';
      x.tabIndex = -1;
      x.innerHTML = ICONS.close;
      x.setAttribute('aria-label', 'Close the menu');
      x.addEventListener('click', () => this.shut());
    }
    this.refreshGold();
  }

  refreshGold() {
    this.gold.textContent = `${this.company.gold()}`;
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

/** One hero: face, name, level, HP and MP, a note in place of the level, and a tag for good news. */
export function heroCard(m: Hero, note = '', tag = ''): HTMLElement {
  const cls = CLASSES[m.id];
  const s = heroStats(m);
  const c = h('div', `card${m.hp <= 0 ? ' ko' : ''}`);
  const face = c.appendChild(h('div', 'face'));
  face.append(portrait(cls.look, 56));
  const who = c.appendChild(h('div', 'who'));
  who.append(h('b', '', cls.hero), h('span', note ? '' : 'lv', note || `Lv ${m.level} ${cls.className}`));
  if (m.poison) who.append(h('br'), h('span', 'psn', 'Poisoned'));
  if (tag) who.append(h('br'), h('span', 'chip', tag));
  const bars = c.appendChild(h('div', 'bars'));
  bars.append(stat('HP', m.hp, s.hp, 'hp'), stat('MP', m.mp, s.mp, 'mp'));
  return c;
}

/** A card for each hero; `why` greys one out and says why. */
export const heroRows = (why: (m: Hero) => string = () => '', note: (m: Hero) => string = () => ''): Row[] => game().party.map((m) => ({ label: CLASSES[m.id].hero, el: heroCard(m, why(m) || note(m)), disabled: !!why(m) }));
