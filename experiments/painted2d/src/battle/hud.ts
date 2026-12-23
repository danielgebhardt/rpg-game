/** The battle's HTML: Tide bar, party cards, commands, lists, messages, status badges and the numbers that fly off. */
import './hud.css';
import type { Status, Unit } from '@game/game/battle';
import { bar, button, cancelTop, el, infoPane, list, root, BACK_SVG, type Row } from '../ui/dom';
import type { TidePhase } from '@game/game/battle';

const MOON = '<svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="12.5" fill="#160f38" stroke="#9f86f5" stroke-width="1"/><path d="M18.5 18.800A7.6 7.6 0 1 1 13.2 6.400a6.2 6.2 0 1 0 5.3 12.400z" fill="#d9ccff"/></svg>';
const SUN = '<svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="12.5" fill="#3a1f18" stroke="#f0c060" stroke-width="1"/><circle cx="14" cy="14" r="4.6" fill="#ffe28c"/><path d="M14 4v3.500M14 20.500V24M4 14h3.500M20.5 14H24M7 7l2.4 2.400M18.6 18.6 21 21M21 7l-2.4 2.400M9.4 18.6 7 21" stroke="#ffcf5c" stroke-width="1.8" stroke-linecap="round"/></svg>';

/** status badges: colour, drawing (24 x 24), larger ones are things to react to */
const ICON: Record<string, { c: string; d: string; big?: boolean; pulse?: boolean; name: string }> = {
  charge: { c: '#ff8a4a', d: 'M12 3v11M12 19.500v.5', big: true, pulse: true, name: 'Winding up' },
  shell: { c: '#9fe4ff', d: 'M12 2.5 20 7v10l-8 4.500L4 17V7zM12 2.500V12m8-5-8 5-8-5m8 5v9.5', big: true, name: 'Shell' },
  blades: { c: '#ffb0a0', d: 'M4 4l13 13M20 4 7 17M4 17l3 3M20 17l-3 3', big: true, name: 'Blades stance' },
  mirror: { c: '#c8e4ff', d: 'M12 3c5 0 7 3.5 7 8s-2.5 8-7 8-7-3.5-7-8 2-8 7-8zM9 8l4-2M9 13l6-5', big: true, name: 'Mirror stance' },
  barrier: { c: '#ffd27a', d: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7.500a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z', big: true, name: 'Barrier' },
  rewind: { c: '#b8c4ff', d: 'M5 5v5h5M5.5 10A8 8 0 1 1 4 13M12 8v4.500l3 2', big: true, name: 'Rewinding' },
  echo: { c: '#e0b0ff', d: 'M5 9v6M9 6v12M13 9v6M17 4v16M21 10v4', big: true, name: 'Echo' },
  bound: { c: '#c0c4d8', d: 'M9 8H7a4 4 0 0 0 0 8h2M15 8h2a4 4 0 0 1 0 8h-2M8.5 12h7', name: 'Chained' },
  marked: { c: '#ff8080', d: 'M12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM12 2v5M12 17v5M2 12h5M17 12h5', name: 'Marked' },
  doom: { c: '#ff9ad8', d: 'M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9', name: 'Doomed' },
  poison: { c: '#d08cff', d: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM9.5 14.500a2.5 2.5 0 0 0 2.5 2.5', name: 'Poisoned' },
  sleep: { c: '#a4b4ff', d: 'M5 6h7l-7 8h7M14 12h5l-5 6h5', name: 'Asleep' },
  atkUp: { c: '#ffc060', d: 'M12 21V5M6 11l6-7 6 7M8 17h8', name: 'Attack up' },
  frostUp: { c: '#90e0ff', d: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 8v8M8.5 10l7 4M15.5 10l-7 4', name: 'Frost Ward' },
  defUp: { c: '#a8f0b0', d: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', name: 'Warded' },
};
export const statusKeys = (st: Status): string[] => (['bound', 'marked', 'doom', 'poison', 'sleep', 'atkUp', 'frostUp', 'defUp'] as const).filter((k) => st[k] && !(k === 'defUp' && st.frostUp));

function badges(box: Element, keys: string[], st: Status) {
  box.textContent = '';
  for (const k of keys) {
    const d = ICON[k];
    if (!d) continue;
    const i = el('div', `ic${d.big ? ' big' : ''}${d.pulse ? ' pulse' : ''}`, box);
    i.style.setProperty('--c', d.c);
    i.title = d.name;
    i.innerHTML = `<svg viewBox="0 0 24 24"><path d="${d.d}"/></svg>`;
    if (k === 'doom') el('i', '', i, `${st.doom}`);
  }
}

export interface Shown {
  hp: number;
  mp: number;
  status: Status;
}

export class Hud {
  readonly box = el('div', 'bt');
  private tide: HTMLElement;
  private mark: HTMLElement;
  private phase: HTMLElement;
  private msg: HTMLElement | null = null;
  private strip: HTMLElement;
  private cmds: HTMLElement;
  private foot: HTMLElement;
  private cards: { el: HTMLButtonElement; hp: HTMLElement; hpBar: HTMLElement; mp: HTMLElement; mpBar: HTMLElement; st: HTMLElement }[] = [];
  private tags = new Map<string, { el: HTMLElement; key: string }>();
  /** a tap on a hero's card, while something is listening */
  onCard: ((i: number) => void) | null = null;

  constructor(heroes: Unit[]) {
    // under any dialogue
    root().prepend(this.box);
    this.tide = el('div', 'tide', this.box);
    this.tide.innerHTML = MOON + SUN;
    this.mark = el('div', 'mk', el('div', 'trk', this.tide));
    this.phase = el('div', 'phase', this.tide);
    this.foot = el('div', 'foot', this.box);
    this.cmds = el('div', 'cmds', this.foot);
    this.strip = el('div', 'ps', this.foot);
    this.cards = heroes.map((u, i) => {
      const c = el('button', '', this.strip);
      el('b', '', c, u.name);
      const hp = el('div', 'hp', c);
      const hpBar = bar(c, 1, 1);
      const mp = el('div', 'mp', c);
      const mpBar = bar(c, 1, 1, 'mp');
      c.onclick = () => this.onCard?.(i);
      return { el: c, hp, hpBar, mp, mpBar, st: el('div', 'st', c) };
    });
  }
  /** height of the lower part, for laying out the field */
  footHeight() {
    return this.foot.offsetHeight;
  }

  party(heroes: Unit[], shown: Shown[], active: number) {
    heroes.forEach((u, i) => {
      const s = shown[i] ?? u;
      const c = this.cards[i];
      const low = s.hp <= u.mhp / 4;
      c.el.className = `${i === active ? 'on ' : ''}${low ? 'low ' : ''}${s.hp <= 0 ? 'down' : ''}`;
      c.hp.textContent = `${s.hp}`;
      el('small', '', c.hp, `/${u.mhp}`);
      c.hpBar.style.width = `${(100 * s.hp) / u.mhp}%`;
      c.hpBar.parentElement!.classList.toggle('lowhp', low);
      c.mp.textContent = `${s.mp}/${u.mmp} MP`;
      c.mpBar.style.width = `${(100 * s.mp) / Math.max(1, u.mmp)}%`;
      const keys = s.hp > 0 ? statusKeys(s.status) : [];
      const k = keys.join() + (s.status.doom ?? '');
      if (c.st.dataset.k !== k) {
        c.st.dataset.k = k;
        badges(c.st, keys.slice(0, 4), s.status);
      }
    });
  }

  setTide(v: number, p: TidePhase, announce: boolean) {
    this.mark.style.left = `${(v + 100) / 2}%`;
    this.phase.textContent = p === 'dawn' ? 'DAWN' : p === 'dusk' ? 'DUSK' : '';
    this.phase.className = `phase ${p}`;
    if (announce) {
      void this.phase.offsetWidth;
      this.phase.classList.add('new');
    }
  }
  teachTide(on: boolean) {
    this.tide.classList.toggle('teach', on);
  }

  /** A boss's name across the picture, for as long as its entrance takes. */
  banner(name: string) {
    const b = el('div', 'bossname', this.box);
    el('b', '', b, name);
    setTimeout(() => b.remove(), 2300);
  }

  message(text: string) {
    this.msg?.remove();
    this.msg = text ? el('div', 'msg', this.box, text) : null;
  }

  pop(x: number, y: number, text: string, cls = '', sub = '') {
    const p = el('div', 'pop', this.box);
    p.style.transform = `translate(${x}px, ${y}px)`;
    const s = el('span', cls, p, text);
    if (sub) s.prepend(el('small', '', null, sub));
    setTimeout(() => p.remove(), 1000);
  }

  /** The badges over a fighter; `at` moves them with it. */
  tag(id: string, keys: string[], st: Status) {
    let t = this.tags.get(id);
    if (!keys.length) {
      t?.el.remove();
      this.tags.delete(id);
      return;
    }
    if (!t) this.tags.set(id, (t = { el: el('div', 'tag', this.box), key: '' }));
    const key = keys.join() + (st.doom ?? '');
    if (t.key === key) return;
    t.key = key;
    badges(t.el, keys, st);
  }
  tagAt(id: string, x: number, y: number) {
    const t = this.tags.get(id);
    if (t) t.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
  }

  /** What the command area shows while nobody is choosing. */
  rest(text: string, stop?: () => void) {
    this.cmds.textContent = '';
    if (stop) {
      el('div', 'foes', this.cmds, text);
      button('Stop auto', this.cmds, stop);
    } else el('div', 'foes', this.cmds, text);
  }

  /** The five commands (six with Back), and the round's shortcuts above them; -2 Auto, -3 All out, -4 Repeat. */
  command(o: { canRun: boolean; items: boolean; back: boolean; first: boolean; repeat: boolean }): Promise<number> {
    this.cmds.textContent = '';
    let done: (i: number) => void = () => {};
    const chips = el('div', 'chips', this.cmds);
    if (o.first) {
      button('Auto', chips, () => done(-2));
      button('All out', chips, () => done(-3));
      if (o.repeat) button('Repeat', chips, () => done(-4));
    }
    const rows: Row[] = [{ label: 'Attack' }, { label: 'Skill' }, { label: 'Item', disabled: !o.items }, { label: 'Defend' }, { label: 'Run', disabled: !o.canRun }, { label: 'Back', disabled: !o.back }];
    return list(rows, { parent: this.cmds, grid: true, cols: 3, expose: (d) => (done = d) }).then((r) => (r === 5 ? -1 : r));
  }

  /** A list over the lower part of the field, with help for the selected row. */
  async menu(title: string, rows: Row[], start: number, maxH: number, explain: (i: number) => [string, string?], act: string): Promise<number> {
    const box = el('div', 'menu', this.box);
    box.style.maxHeight = `${maxH}px`;
    const p = el('div', 'pn', box);
    const head = el('div', 'head', p);
    el('div', 'ttl', head, title);
    const back = el('button', 'back', head);
    back.innerHTML = BACK_SVG;
    back.onclick = () => cancelTop();
    const info = infoPane(box);
    let done: (i: number) => void = () => {};
    try {
      return await list(rows, {
        parent: p, start, tapSelects: true, expose: (d) => (done = d),
        onMove: (i) => {
          const [a, b] = explain(i);
          info.show(a, b, { label: act, off: rows[i].disabled, go: () => done(i) });
        },
      });
    } finally {
      box.remove();
    }
  }

  /** Choosing a target: the names here, or a tap in the field (through `expose`). */
  target(title: string, rows: Row[], onMove: (i: number) => void, expose: (done: (i: number) => void) => void): Promise<number> {
    this.cmds.textContent = '';
    el('div', 'hint', this.cmds, title);
    const wrap = el('div', '', this.cmds);
    wrap.style.cssText = 'max-height:150px;display:flex;flex-direction:column;min-height:0';
    let done: (i: number) => void = () => {};
    const p = list([...rows, 'Back'], { parent: wrap, grid: true, cols: rows.length > 3 ? 3 : 2, onMove: (i) => i < rows.length && onMove(i), expose: (d) => ((done = d), expose(d)) });
    void done;
    return p.then((r) => (r >= rows.length ? -1 : r));
  }

  destroy() {
    this.box.remove();
  }
}
