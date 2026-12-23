/** What is on screen in a battle: hero cards, the Dawn Tide, commands, target picking, messages, status chips and damage numbers. */
import './battle.css';
import { CLASSES } from '@game/data/classes';
import { tidePhase, type Battle, type Unit } from '@game/game/battle';
import { sfx } from '@game/game/audio';
import { h, ui, portraitEl, type Key } from './ui';

export type Side = Unit['side'];
export interface XY {
  x: number;
  y: number;
}
export interface Chip {
  key: string;
  count?: number;
}
export type Command = 'attack' | 'skill' | 'item' | 'defend' | 'run' | 'back' | 'auto' | 'allout' | 'repeat';

const P: Record<string, [string, string, string]> = {
  // key: [paths, colour, name]
  poison: ['<path d="M12 3c4 5.500 6 8.300 6 11.500a6 6 0 0 1-12 0C6 11.300 8 8.500 12 3z"/>', '#c88aff', 'Poisoned'],
  sleep: ['<path d="M5 6h7l-7 8h7M14 12h5l-5 6h5"/>', '#a9b8ff', 'Asleep'],
  atkUp: ['<path d="M12 20V5M6 11l6-6 6 6"/>', '#ff9d6b', 'ATK up'],
  defUp: ['<path d="M12 3l7 2.500v6c0 4.500-3 7.700-7 9.500-4-1.800-7-5-7-9.500v-6z"/>', '#ffd27a', 'Warded'],
  frostUp: ['<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9"/>', '#9fe4ff', 'Frost Ward'],
  doom: ['<path d="M5 11a7 7 0 0 1 14 0c0 3-1.500 4-2 5v3H7v-3c-.5-1-2-2-2-5z"/><path d="M9.500 11v1M14.500 11v1"/>', '#ff7d9c', 'Doomed'],
  bound: ['<rect x="3" y="9" width="9" height="6" rx="3"/><rect x="12" y="9" width="9" height="6" rx="3"/>', '#c9ccd8', 'Chained'],
  marked: ['<circle cx="12" cy="12" r="6"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>', '#ff6f6f', 'Marked'],
  charge: ['<path d="M12 4v10M12 18.500v.5"/>', '#ffdf5a', 'Winding up'],
  blades: ['<path d="M5 5l14 14M19 5L5 19M4 16l4 4M20 16l-4 4"/>', '#ff9d6b', 'Blades'],
  mirror: ['<path d="M12 3l7 9-7 9-7-9z"/><path d="M9 12l3-4"/>', '#bfe8ff', 'Mirror'],
  shell: ['<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/>', '#a8ecff', 'Shell'],
  barrier: ['<circle cx="12" cy="12" r="8.500"/><path d="M8 9a5 5 0 0 1 4-2.500"/>', '#d0a0ff', 'Barrier'],
  rewind: ['<path d="M5 12a7 7 0 1 1 2 5M5 7v5h5"/>', '#8fe0c8', 'Rewinding'],
  echo: ['<circle cx="12" cy="12" r="2.500"/><path d="M7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10"/>', '#c0b0ff', 'Echo'],
};
const chipSvg = (k: string) => `<svg viewBox="0 0 24 24" aria-label="${P[k]?.[2] ?? k}">${P[k]?.[0] ?? ''}</svg>`;
const CMD: [Command, string, string][] = [
  ['attack', 'Attack', '<path d="M20 4l-9.500 9.500M20 4h-4l-8 8 4 4 8-8zM6 12l6 6M8.500 15.500L4 20"/>'],
  ['skill', 'Skill', '<path d="M12 3l1.900 6.100L20 11l-6.100 1.900L12 19l-1.900-6.100L4 11l6.100-1.900z"/>'],
  ['item', 'Item', '<path d="M9 3h6M10 3v5l-4 7.500A3.500 3.500 0 0 0 9 21h6a3.500 3.500 0 0 0 3-5.500L14 8V3M7.500 14h9"/>'],
  ['defend', 'Defend', '<path d="M12 3l7 2.500v6c0 4.500-3 7.700-7 9.500-4-1.800-7-5-7-9.500v-6z"/>'],
  ['run', 'Run', '<path d="M4 12h13M12 6l6 6-6 6"/>'],
];
const svg = (p: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const chip = (c: Chip) => {
  const e = h('span.chip', { 'data-chip': c.key, html: chipSvg(c.key) + (c.count ? `<b>${c.count}</b>` : '') });
  e.style.color = P[c.key]?.[1] ?? '#fff';
  return e;
};

interface Card {
  el: HTMLElement;
  hp: HTMLElement;
  mp: HTMLElement;
  hpN: HTMLElement;
  mpN: HTMLElement;
  chips: HTMLElement;
}

export class BattleHud {
  el = h('div.battle');
  private cards: Card[] = [];
  private bottom = h('div.bt-bottom');
  private row = h('div.bt-cards');
  private menu = h('div.bt-menu');
  private msg = h('div.bt-msg');
  private tideEl: HTMLElement;
  private mark = h('i.gem');
  private phase = h('span.phase');
  private pops = h('div.bt-pops');
  private stop: HTMLElement;
  private tags: HTMLElement[];
  private pointer = h('div.bt-pointer');
  private closeMenu: (() => void) | null = null;
  /** the player tapped Stop auto (or anywhere) */
  onStop: () => void = () => {};

  constructor(private b: Battle) {
    this.tideEl = h('div.bt-tide', { 'aria-label': 'Dawn Tide' },
      h('span.moon', { html: svg('<path d="M19 14.500A8 8 0 0 1 9.500 5a8 8 0 1 0 9.500 9.500z"/>') }),
      h('div.track', {}, h('i.q1'), h('i.q2'), this.mark),
      h('span.sun', { html: svg('<circle cx="12" cy="12" r="4.200"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>') }),
      this.phase);
    this.stop = h('button.bt-stop.win', { 'data-act': 'stopauto', onclick: () => this.onStop() }, 'Stop auto');
    this.cards = b.heroes.map((u, i) => {
      const hp = h('i.hp');
      const mp = h('i.mp');
      const hpN = h('b');
      const mpN = h('b.m');
      const chips = h('div.chips');
      const el = h('div.bt-card', { 'data-hero': i }, portraitEl(u.id, u.name, 'tiny'),
        h('div.nm', {}, u.name), chips,
        h('div.ln', {}, h('small', {}, 'HP'), hpN, h('div.bar', {}, hp)),
        h('div.ln', {}, h('small', {}, 'MP'), mpN, h('div.bar', {}, mp)));
      this.row.append(el);
      return { el, hp, mp, hpN, mpN, chips };
    });
    void CLASSES;
    this.tags = b.enemies.map(() => h('div.bt-tag'));
    this.bottom.append(this.menu, this.row);
    this.el.append(...this.tags, this.pops, this.pointer, h('div.bt-top', {}, this.tideEl, this.msg), this.stop, this.bottom);
    document.getElementById('ui')!.prepend(this.el);
    this.showStop(false);
    this.setTide(b.tide);
  }

  destroy() {
    this.closeMenu?.();
    this.el.remove();
  }

  /** Slides the whole HUD in or out (for the opening and the victory). */
  shown(on: boolean) {
    this.el.classList.toggle('off', !on);
  }
  /** Hides cards and menu while a cut-in plays. */

  /** The free part of the screen between the top bar and the bottom panel, as fractions from the top. */
  free() {
    const H = window.innerHeight;
    const r = this.bottom.getBoundingClientRect();
    return { top: 74 / H, bottom: this.el.classList.contains('off') ? 1 : r.top / H };
  }

  hero(i: number, v: { hp: number; mhp: number; mp: number; mmp: number }) {
    const c = this.cards[i];
    c.hp.style.width = `${Math.max(0, (v.hp / v.mhp) * 100)}%`;
    c.mp.style.width = `${v.mmp ? (v.mp / v.mmp) * 100 : 0}%`;
    c.hp.classList.toggle('low', v.hp <= v.mhp * 0.3);
    c.hpN.textContent = `${v.hp}`;
    c.mpN.textContent = `${v.mp}`;
    c.el.classList.toggle('down', v.hp <= 0);
  }
  active(i: number) {
    this.cards.forEach((c, k) => c.el.classList.toggle('active', k === i));
  }
  hurt(i: number) {
    const e = this.cards[i].el;
    e.classList.remove('hurt');
    void e.offsetWidth;
    e.classList.add('hurt');
  }
  chips(side: Side, i: number, list: Chip[]) {
    (side === 'hero' ? this.cards[i].chips : this.tags[i]).replaceChildren(...list.map(chip));
  }
  /** Where a foe's status chips float (null hides them). */
  tagAt(i: number, p: XY | null) {
    const e = this.tags[i];
    e.style.display = p ? '' : 'none';
    if (p) e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;
  }

  message(text: string, kind: 'label' | 'text' = 'text') {
    if (!text) {
      this.msg.classList.remove('on');
      return;
    }
    this.msg.textContent = text;
    this.msg.className = `bt-msg on ${kind}`;
  }

  setTide(v: number) {
    const p = tidePhase(v);
    this.mark.style.left = `${50 + v / 2}%`;
    this.tideEl.dataset.phase = p;
    this.phase.textContent = p === 'dawn' ? 'Dawn' : p === 'dusk' ? 'Dusk' : '';
  }
  pulseTide() {
    this.tideEl.classList.add('pulse');
    setTimeout(() => this.tideEl.classList.remove('pulse'), 2400);
  }
  /** The light has turned: a caption across the field. */
  caption(text: string, sub: string, cls: string) {
    const e = h('div.bt-caption.' + cls, {}, h('b', {}, text), h('em', {}, sub));
    this.el.append(e);
    setTimeout(() => e.remove(), 1700);
  }

  pop(p: XY, text: string, kind: 'dmg' | 'crit' | 'weak' | 'resist' | 'heal' | 'mp' | 'miss' | 'status' | 'hurt', sub?: string) {
    const e = h('div.bt-pop.' + kind, {}, sub ? h('small', {}, sub) : null);
    if (/^\d+$/.test(text)) [...text].forEach((c, i) => { const s = h('span', {}, c); s.style.animationDelay = `${i * 35}ms`; e.append(s); });
    else e.append(h('span.w', {}, text));
    const W = window.innerWidth;
    e.style.left = `${Math.max(44, Math.min(W - 44, p.x + (Math.random() - 0.5) * 16))}px`;
    e.style.top = `${Math.max(120, p.y)}px`;
    this.pops.append(e);
    setTimeout(() => e.remove(), 1250);
  }

  showStop(on: boolean) {
    this.stop.classList.toggle('on', on);
  }

  private setMenu(el: HTMLElement | null) {
    this.menu.replaceChildren(...(el ? [el] : []));
  }

  /** The command wheel of one hero. */
  command(o: { round: boolean; repeat: boolean; back: boolean; run: boolean; item: boolean; name: string; start?: Command }): Promise<Command> {
    return new Promise((resolve) => {
      const off = (c: Command) => (c === 'run' && !o.run) || (c === 'item' && !o.item);
      let sel = Math.max(0, CMD.findIndex((c) => c[0] === (o.start ?? 'attack')));
      const btns = CMD.map(([id, label, p]) => h('button.cmd' + (off(id) ? '.off' : ''), { 'data-act': id, onclick: () => pick(id) }, h('span.ic', { html: svg(p) }), h('span', {}, label)));
      const rounds: [Command, string][] = [];
      if (o.back) rounds.push(['back', 'Back']);
      if (o.round) rounds.push(['auto', 'Auto'], ['allout', 'All out']);
      if (o.round && o.repeat) rounds.push(['repeat', 'Repeat']);
      const top = rounds.map(([id, label]) => h('button.pill', { 'data-act': id, onclick: () => pick(id) }, label));
      const el = h('div.bt-cmds', {}, h('div.pills', {}, h('span.turn', {}, o.name), ...top), h('div.cmds', {}, ...btns));
      const mark = () => btns.forEach((b, i) => b.classList.toggle('sel', i === sel));
      const pick = (id: Command) => {
        if (off(id)) return sfx('bump');
        sfx(id === 'back' ? 'cancel' : 'confirm');
        close();
        this.closeMenu = null;
        this.setMenu(null);
        resolve(id);
      };
      this.setMenu(el);
      mark();
      const close = (this.closeMenu = ui.modal({
        kind: 'battle', el,
        key: (k: Key) => {
          if (k === 'left' || k === 'right') { sel = (sel + (k === 'left' ? 4 : 1)) % 5; sfx('cursor'); mark(); }
          else if (k === 'ok') pick(CMD[sel][0]);
          else if (k === 'cancel' && o.back) pick('back');
          else if (k === 'up' && o.round) pick(o.repeat ? 'repeat' : 'auto');
        },
      }));
    });
  }

  /** Point at someone: tap the figure, its name, or use the keys. Resolves with the unit's index, or -1. */
  target(o: { side: Side; list: number[]; names: string[]; at: (i: number) => XY & { r: number }; onMove: (i: number) => void }): Promise<number> {
    return new Promise((resolve) => {
      if (!o.list.length) return resolve(-1);
      let k = 0;
      const chips = o.list.map((i, j) => h('button.pill.who', { 'data-act': `target:${i}`, onclick: (e: MouseEvent) => (e.stopPropagation(), done(i)) }, o.names[j]));
      const el = h('div.bt-cmds', {}, h('div.pills.wrap', {}, h('button.pill', { 'data-act': 'back', onclick: () => done(-1) }, 'Back'), ...chips));
      const catcher = h('div.bt-catch', { onclick: (e: MouseEvent) => tap(e.clientX, e.clientY) });
      this.el.prepend(catcher);
      this.el.classList.add('aiming');
      const cardTaps = o.side === 'hero' ? o.list.map((i) => { const f = () => done(i); this.cards[i].el.addEventListener('click', f); this.cards[i].el.classList.add('pickable'); return () => { this.cards[i].el.removeEventListener('click', f); this.cards[i].el.classList.remove('pickable'); }; }) : [];
      const show = () => {
        chips.forEach((c, j) => c.classList.toggle('sel', j === k));
        o.onMove(o.list[k]);
      };
      const follow = () => {
        if (over) return;
        const p = o.at(o.list[k]);
        this.pointer.style.transform = `translate(${p.x}px,${p.y - p.r}px)`;
        requestAnimationFrame(follow);
      };
      let over = false;
      const done = (r: number) => {
        if (over) return;
        over = true;
        sfx(r < 0 ? 'cancel' : 'confirm');
        close();
        this.closeMenu = null;
        catcher.remove();
        cardTaps.forEach((f) => f());
        this.el.classList.remove('aiming');
        this.setMenu(null);
        resolve(r);
      };
      const tap = (x: number, y: number) => {
        let best = -1;
        let bd = 1e9;
        for (const i of o.list) {
          const p = o.at(i);
          const d = Math.hypot(x - p.x, (y - p.y) * 0.8) / Math.max(46, p.r * 1.25);
          if (d < bd) { bd = d; best = i; }
        }
        if (bd < 1) done(best);
      };
      this.setMenu(el);
      const close = (this.closeMenu = ui.modal({
        kind: 'target', el,
        key: (key: Key) => {
          if (key === 'ok') return done(o.list[k]);
          if (key === 'cancel') return done(-1);
          k = (k + (key === 'up' || key === 'left' ? o.list.length - 1 : 1)) % o.list.length;
          sfx('cursor');
          show();
        },
      }));
      show();
      follow();
    });
  }
}
