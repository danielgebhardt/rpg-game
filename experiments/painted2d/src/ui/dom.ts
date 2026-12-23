/** Small DOM toolkit: elements, the stack of open windows (keys and Back go to the top one), and pickable lists. */
import { sfx } from '@game/game/audio';

export type Key = 'up' | 'down' | 'left' | 'right' | 'ok' | 'cancel';
export interface Modal {
  key?(k: Key): void;
  cancel?(): void;
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', parent?: Element | null, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  parent?.append(e);
  return e;
}

let rootEl: HTMLElement | null = null;
export function root(): HTMLElement {
  if (!rootEl) {
    rootEl = document.getElementById('ui') ?? el('div', '', document.body);
    rootEl.id = 'ui';
  }
  return rootEl;
}

const stack: Modal[] = [];
export const modalOpen = () => stack.length > 0;

/** Puts a window on top; the returned function takes it off again. */
export function push(m: Modal): () => void {
  stack.push(m);
  return () => {
    const i = stack.indexOf(m);
    if (i >= 0) stack.splice(i, 1);
  };
}
export const cancelTop = () => stack[stack.length - 1]?.cancel?.();

const KEYS: Record<string, Key> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right',
  Enter: 'ok', ' ': 'ok', z: 'ok', Escape: 'cancel', x: 'cancel', Backspace: 'cancel',
};
window.addEventListener(
  'keydown',
  (e) => {
    const top = stack[stack.length - 1];
    const k = KEYS[e.key];
    if (!top || !k) return;
    // nothing behind an open window hears the key, even if this press closes the window
    e.preventDefault();
    e.stopImmediatePropagation();
    if (k === 'cancel' && !top.key) top.cancel?.();
    else top.key?.(k);
  },
  { capture: true },
);

export interface Row {
  label: string;
  right?: string;
  disabled?: boolean;
  color?: string;
}
export interface ListOpts {
  start?: number;
  /** false: there is no way out but choosing */
  cancel?: boolean;
  /** the first tap only selects (and tells `onMove`), a second tap or the action button chooses */
  tapSelects?: boolean;
  onMove?(i: number): void;
  grid?: boolean;
  /** columns of a grid (2) */
  cols?: number;
  /** where rows go (the caller owns it) */
  parent: Element;
  /** an outside button may answer for the list */
  expose?(done: (i: number) => void): void;
}

/** Rows to pick from. Resolves with the index, or -1 for Back. */
export function list(rows: (Row | string)[], o: ListOpts): Promise<number> {
  return new Promise((resolve) => {
    const rs = rows.map((r) => (typeof r === 'string' ? { label: r } : r)) as Row[];
    const box = el('div', `list${o.grid ? ' grid' : ''}`, o.parent);
    const cols = o.cols ?? 2;
    if (o.grid && cols !== 2) box.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    let sel = Math.min(Math.max(0, o.start ?? 0), rs.length - 1);
    const btns = rs.map((r, i) => {
      const b = el('button', `row${r.disabled ? ' off' : ''}`, box);
      const l = el('b', '', b, r.label);
      if (r.color) l.style.color = r.color;
      if (r.right) el('span', '', b, r.right);
      b.onclick = () => {
        if (o.tapSelects && i !== sel) {
          sfx('cursor');
          mark(i);
        } else {
          mark(i);
          choose(i);
        }
      };
      return b;
    });
    const mark = (i: number) => {
      btns[sel]?.classList.remove('sel');
      sel = i;
      btns[sel]?.classList.add('sel');
      btns[sel]?.scrollIntoView({ block: 'nearest' });
      o.onMove?.(sel);
    };
    const done = (i: number) => {
      close();
      box.remove();
      resolve(i);
    };
    const choose = (i: number) => {
      if (!rs[i] || rs[i].disabled) return sfx('bump');
      sfx('confirm');
      done(i);
    };
    const cancel = () => {
      if (o.cancel === false) return;
      sfx('cancel');
      done(-1);
    };
    const close = push({
      cancel,
      key(k) {
        if (k === 'cancel') return cancel();
        if (k === 'ok') return choose(sel);
        const step = o.grid ? { up: -cols, down: cols, left: -1, right: 1 }[k] : { up: -1, down: 1, left: -5, right: 5 }[k];
        sfx('cursor');
        const n = rs.length;
        mark(o.grid || Math.abs(step) === 1 ? (sel + step + n * 2) % n : Math.min(n - 1, Math.max(0, sel + step)));
      },
    });
    o.expose?.(done);
    mark(sel);
  });
}

export const button = (label: string, parent: Element, fn: () => void, cls = '') => {
  const b = el('button', `btn ${cls}`, parent, label);
  b.onclick = fn;
  return b;
};

export const bar = (parent: Element, v: number, max: number, cls = '') => {
  const b = el('div', `bar ${cls}`, parent);
  const i = el('i', '', b);
  i.style.width = `${Math.round((100 * Math.max(0, v)) / Math.max(1, max))}%`;
  return i;
};

export const BACK_SVG = '<svg viewBox="0 0 24 24"><path d="M14.5 5 7.5 12l7 7"/></svg>';
export const MENU_SVG = '<svg viewBox="0 0 24 24"><path d="M12 2.5 19 11l-7 10.500L5 11zM5 11h14M12 2.500 9.500 11 12 21.500 14.500 11z" stroke-width="1.400"/></svg>';

/** A full-screen menu with a title and a Back button. */
export function sheet(title: string) {
  const veil = el('div', 'catch veil', root());
  const s = el('div', 'sheet', veil);
  const head = el('header', '', s);
  const back = el('button', 'back', head);
  back.innerHTML = BACK_SVG;
  back.setAttribute('aria-label', 'Back');
  back.onclick = () => cancelTop();
  const h = el('h2', '', head, title);
  const right = el('div', 'r', head);
  const top = el('div', '', s);
  top.style.flex = 'none';
  const stage = el('div', 'stage', s);
  return {
    top,
    stage,
    title: (t: string) => (h.textContent = t),
    right(a: string, b = '') {
      right.textContent = a;
      if (b) el('small', '', right, b);
    },
    close: () => veil.remove(),
  };
}
export type Sheet = ReturnType<typeof sheet>;

/** A panel that explains the selected row. */
export function infoPane(parent: Element) {
  const p = el('div', 'pn info', parent);
  return {
    el: p,
    show(text: string, sub = '', action?: { label: string; off?: boolean; go(): void }) {
      p.textContent = '';
      el('div', '', p, text);
      if (sub) {
        const s = el('small', '', p);
        // "ATK 40 → 52": the new number shows whether it is better
        for (const t of sub.split(/(\d+ \u2192 \d+)/)) {
          const m = /^(\d+) \u2192 (\d+)$/.exec(t);
          if (!m) s.append(t);
          else {
            s.append(`${m[1]} \u2192 `);
            el('b', +m[2] > +m[1] ? 'up' : +m[2] < +m[1] ? 'dn' : '', s, m[2]);
          }
        }
      }
      if (action) {
        const b = button(action.label, p, action.go, 'act main');
        b.disabled = !!action.off;
      }
    },
  };
}
