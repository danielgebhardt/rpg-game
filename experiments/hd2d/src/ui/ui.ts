/**
 * Windows, dialogue and menus as DOM over the 3D canvas. Touch first (tap a row to pick it, tap outside to
 * go back) with keyboard support (arrows, Z/Enter/Space, X/Esc). Modals stack: the top one gets keys and taps.
 */
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/alegreya-sans/latin-900-italic.css';
import './style.css';
import { sfx, unlockAudio } from '../../core/game/audio';
import { beside, menuKey, pageKey, type MenuKey, type PageKey } from '../../core/game/keys';
import { settings } from '../../core/game/session';
import type { Choice, ChoiceOpts } from '../../core/data/notice';

export type Key = MenuKey;

export interface Row {
  label: string;
  right?: string;
  rightColor?: number;
  disabled?: boolean;
  /** with `disabled`: looks like any other row, there is only nothing to pick */
  plain?: boolean;
  /** in a list whose rows are read first: one tap picks this one */
  once?: boolean;
  /** in place of `right`: words that each have a colour of their own */
  parts?: [text: string, color?: number][];
  color?: number;
  /** an inline SVG (see icons.ts) */
  icon?: string;
  /** a smaller line under the label */
  sub?: string;
  /** shows this instead of the label (party cards) */
  el?: HTMLElement;
  /** a small tag at the end of the row */
  tag?: string;
  /** extra class names */
  cls?: string;
  /** puts the row in here instead of in the list (the hero cards over the main menu) */
  host?: HTMLElement;
}

export interface Info {
  text: string;
  facts?: string;
  /** a heading over the text */
  head?: string;
}

/** What `choose` returns for a tab: `TAB` plus its place in the row. */
export const TAB = 1000;
/** ... and for the buttons beside the description, when there are two: the main one, and the other (`more`). */
export const ACT = 2000;
export const MORE = 3000;

/** Tabs over a list. A dim one has nothing in it, but can still be looked at. */
export interface Tabs {
  names: string[];
  at: number;
  dim?: boolean[];
  /** what an empty list says */
  none?: string;
}

export interface ChooseOpts {
  title?: string;
  start?: number;
  cancel?: boolean;
  /** the first tap on a row only selects it; a second tap (or the action button) picks it */
  tapSelects?: boolean;
  /** with tapSelects: even the row the cursor starts on takes a tap to read before one to pick */
  preview?: boolean;
  /** with tapSelects: the word on the button beside the description */
  action?: string | ((i: number) => string);
  onMove?: (i: number) => void;
  /** a row that can't be picked was: say why */
  refuse?: (i: number) => void;
  place?: 'center' | 'bottom' | 'right' | 'left';
  maxHeight?: number;
  info?: (i: number) => Info;
  /** put the list inside this element of an open screen instead of in a window of its own */
  host?: HTMLElement;
  /** and the description in this one */
  infoHost?: HTMLElement;
  /** leave the list showing (but dead) once a row is picked, until its page changes */
  keep?: boolean;
  /** columns (keyboard left and right move across them) */
  cols?: number;
  /** where the list is scrolled to: read when it opens and set when a row is picked, so a list shown again stays put */
  view?: { top: number };
  /** a row of tabs over the list (left and right move along it): one that is picked resolves as TAB + its number */
  tabs?: Tabs;
  /** extra class names for the list */
  cls?: string;
  /** goes between the tabs and the list; up and down scroll it when there are no rows */
  head?: HTMLElement;
  /** a second button beside the description. With it, a button resolves as ACT or MORE + the row, a second tap on the row as the row. */
  more?: (i: number) => string | undefined;
  /** gives the page a way to end the list with an answer of its own */
  hook?: (answer: (v: number) => void) => void;
  /** gives the page a way to put the cursor on a row, as a first tap does */
  select?: (move: (i: number) => void) => void;
  /** Q, E and M */
  page?: (k: PageKey) => void;
}

interface Modal {
  key: (k: Key) => void;
  page?: (k: PageKey) => void;
  close: () => void;
}

export const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
export const css = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
export const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export class UI {
  readonly root: HTMLElement;
  /** css px at the top taken by the party strip; toasts and the area title sit below it */
  topInset = 0;
  private modals: Modal[] = [];
  private veil: HTMLElement;
  private toasts: HTMLElement;
  private title?: HTMLElement;

  constructor(root?: HTMLElement) {
    this.root = root ?? document.getElementById('ui') ?? document.body.appendChild(h('div'));
    this.root.id = 'ui';
    this.veil = this.root.appendChild(h('div', 'veil'));
    this.toasts = this.root.appendChild(h('div', 'toasts'));
    // taps on windows are not taps on the world behind them
    for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'click', 'wheel'] as const) this.root.addEventListener(ev, (e) => e.stopPropagation());
    this.root.addEventListener('pointerdown', () => unlockAudio());
    window.addEventListener('keydown', (e) => {
      if (!this.busy) return;
      const k = menuKey(e);
      if (!k) {
        const p = pageKey(e);
        const top = this.modals[this.modals.length - 1];
        if (!p || !top.page || e.repeat) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        return top.page(p);
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat && k !== 'up' && k !== 'down') return;
      unlockAudio();
      this.key(k);
    });
    // the right button goes back, instead of opening the browser's own menu
    window.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (this.busy && !matchMedia('(pointer: coarse)').matches) this.key('cancel');
    });
  }

  get busy() {
    return this.modals.length > 0;
  }

  key(k: Key): boolean {
    const m = this.modals[this.modals.length - 1];
    if (!m) return false;
    m.key(k);
    return true;
  }

  /** Adds an input layer; the caller removes it with the returned function. */
  modal(key: (k: Key) => void, onClose: () => void = () => {}, page?: (k: PageKey) => void) {
    const m: Modal = { key, close: onClose, page };
    this.modals.push(m);
    return () => {
      const i = this.modals.indexOf(m);
      if (i < 0) return;
      this.modals.splice(i, 1);
      onClose();
    };
  }

  closeAll() {
    while (this.modals.length) this.modals.pop()!.close();
  }

  // ------------------------------------------------------------------ dialogue

  say(text: string, speaker?: string): Promise<void> {
    return new Promise((resolve) => {
      const layer = h('div', 'catch say-layer');
      const box = layer.appendChild(h('div', 'panel say'));
      if (speaker) box.appendChild(h('div', 'nameplate', speaker));
      const body = box.appendChild(h('div', 'say-text'));
      const more = box.appendChild(h('div', 'more'));
      this.root.append(layer);

      const pages = this.paginate(text, body);
      const speed = [40, 22, 10, 0][settings().textSpeed] ?? 22;
      let page = 0;
      let shown = 0;
      let timer = 0;
      // the whole page is laid out at once and revealed, so words never jump to the next line while typing
      const on = h('span');
      const off = h('span', 'unshown');
      body.append(on, off);
      const paint = () => {
        on.textContent = pages[page].slice(0, shown);
        off.textContent = pages[page].slice(shown);
        more.classList.toggle('on', shown >= pages[page].length);
      };
      const start = () => {
        clearInterval(timer);
        shown = speed ? 0 : pages[page].length;
        paint();
        if (!speed) return;
        let last = performance.now();
        let blip = 0;
        timer = window.setInterval(() => {
          const now = performance.now();
          const n = Math.floor((now - last) / speed);
          if (!n) return;
          last += n * speed;
          shown = Math.min(pages[page].length, shown + n);
          paint();
          if (++blip % 3 === 0 && pages[page][shown - 1] !== ' ') sfx('cursor');
          if (shown >= pages[page].length) clearInterval(timer);
        }, Math.max(10, speed));
      };
      const pop = this.modal((k) => (k === 'ok' || k === 'cancel') && advance(), () => {
        clearInterval(timer);
        leave(layer);
      });
      const advance = () => {
        if (shown < pages[page].length) {
          clearInterval(timer);
          shown = pages[page].length;
          paint();
          return;
        }
        if (++page < pages.length) return start();
        pop();
        resolve();
      };
      layer.addEventListener('click', advance);
      start();
    });
  }

  /** Splits text into pages of at most four lines, at a sentence end where it can. */
  private paginate(text: string, body: HTMLElement): string[] {
    const fits = (t: string) => {
      body.textContent = t;
      return body.scrollHeight <= body.clientHeight + 2;
    };
    const out: string[] = [];
    let words = text.split(/(?<=\s)/);
    while (words.length) {
      let n = words.length;
      if (!fits(words.join(''))) {
        let lo = 1;
        let hi = words.length;
        while (lo < hi) {
          const mid = (lo + hi + 1) >> 1;
          if (fits(words.slice(0, mid).join(''))) lo = mid;
          else hi = mid - 1;
        }
        n = lo;
        for (let k = lo; k > lo * 0.5; k--)
          if (/[.!?]['"]?\s*$/.test(words[k - 1])) {
            n = k;
            break;
          }
      }
      out.push(words.slice(0, n).join('').trimEnd());
      words = words.slice(n);
    }
    body.textContent = '';
    return out.length ? out : [''];
  }

  async ask(text: string, speaker?: string, yes = 'Yes', no = 'No'): Promise<boolean> {
    // the question stays up behind the answer
    const ghost = h('div', 'catch say-layer ghost');
    const box = ghost.appendChild(h('div', 'panel say'));
    if (speaker) box.appendChild(h('div', 'nameplate', speaker));
    await this.say(text, speaker);
    const body = box.appendChild(h('div', 'say-text'));
    this.root.append(ghost);
    const pages = this.paginate(text, body);
    body.textContent = pages[pages.length - 1];
    const r = await this.choose([yes, no], { place: 'right', cls: 'answers' });
    leave(ghost);
    return r === 0;
  }

  // ------------------------------------------------------------------ lists

  choose(rows: (Row | string)[], o: ChooseOpts = {}): Promise<number> {
    return new Promise((resolve) => {
      const items: Row[] = rows.map((r) => (typeof r === 'string' ? { label: r } : r));
      const list = h('div', `list ${o.cls ?? ''}`);
      list.setAttribute('role', 'listbox');
      if (o.cols && o.cols > 1) list.style.gridTemplateColumns = `repeat(${o.cols}, 1fr)`;
      let outer: HTMLElement = list;
      let infoBox = o.infoHost;
      if (!o.host) {
        const layer = h('div', `catch place-${o.place ?? 'center'}`);
        const win = layer.appendChild(h('div', 'panel win'));
        if (o.maxHeight) win.style.maxHeight = `${o.maxHeight}px`;
        if (o.title) win.appendChild(h('div', 'win-title', o.title));
        win.append(list);
        if (o.info && !infoBox) infoBox = win.appendChild(h('div', 'win-info'));
        layer.addEventListener('click', (e) => e.target === layer && cancel());
        this.root.append(layer);
        outer = layer;
      } else {
        o.host.append(list);
      }
      const tabs = o.tabs;
      if (tabs) {
        const bar = h('div', 'tabs');
        bar.setAttribute('role', 'tablist');
        tabs.names.forEach((name, i) => {
          const b = bar.appendChild(h('button', `tab${i === tabs.at ? ' on' : ''}${tabs.dim?.[i] ? ' off' : ''}`, name));
          b.type = 'button';
          b.tabIndex = -1;
          b.setAttribute('role', 'tab');
          b.setAttribute('aria-selected', `${i === tabs.at}`);
          b.addEventListener('click', () => i !== tabs.at && pickTab(i));
        });
        list.before(bar);
        if (o.head) list.before(o.head);
        if (!items.length && tabs.none) list.append(h('p', 'none', tabs.none));
      }
      let sel = Math.max(0, Math.min(items.length - 1, o.start ?? 0));
      let over = false;
      let read = !o.preview;
      let picked = false;
      const els = items.map((it, i) => {
        const b = h('button', `row ${it.cls ?? ''}`.trim());
        b.type = 'button';
        b.tabIndex = -1;
        if (it.disabled && !it.plain) b.classList.add('off');
        if (it.el) b.append(it.el);
        else {
          if (it.icon) {
            const ic = b.appendChild(h('span', 'row-icon'));
            ic.innerHTML = it.icon;
          }
          const lab = b.appendChild(h('span', 'row-label', it.label));
          if (it.color !== undefined && !it.disabled) lab.style.color = css(it.color);
          if (it.sub) lab.appendChild(h('small', '', it.sub));
          if (it.right) {
            const r = b.appendChild(h('span', 'row-right', it.right));
            if (it.rightColor !== undefined && !it.disabled) r.style.color = css(it.rightColor);
          }
          if (it.parts) {
            const r = b.appendChild(h('span', 'row-right'));
            it.parts.forEach(([t, c], n) => {
              if (n) r.append(', ');
              const e = r.appendChild(h('span', '', t));
              if (c !== undefined) e.style.color = css(c);
            });
          }
          if (it.tag) b.append(h('span', 'chip gilt', it.tag));
        }
        b.addEventListener('click', () => {
          if (over) return;
          if (o.tapSelects && !it.once && (i !== sel || !read)) {
            read = true;
            sfx('cursor');
            move(i);
            return;
          }
          move(i, false);
          pick();
        });
        (it.host ?? list).append(b);
        return b;
      });
      goesOn(list);
      if (o.head?.classList.contains('sheet')) goesOn(o.head);
      const showInfo = () => {
        if (!infoBox || !o.info || !items.length) return;
        const v = o.info(sel);
        infoBox.replaceChildren();
        if (v.head) infoBox.appendChild(h('div', 'info-head', v.head));
        infoBox.appendChild(h('div', 'info-text', v.text));
        if (v.facts) infoBox.appendChild(h('div', 'info-facts', v.facts));
        const act = typeof o.action === 'function' ? o.action(sel) : o.action;
        const more = o.more?.(sel);
        if (o.tapSelects && act && !items[sel].disabled) {
          const button = (cls: string, text: string, go: () => void) => {
            const b = infoBox.appendChild(h('button', cls, text));
            b.type = 'button';
            b.addEventListener('click', () => !over && go());
          };
          button('act', act, () => (o.more ? (sfx('confirm'), done(ACT + sel)) : pick()));
          if (more) button('act plain', more, () => (sfx('confirm'), done(MORE + sel)));
        }
      };
      const move = (i: number, notify = true) => {
        els[sel]?.classList.remove('sel');
        sel = i;
        els[sel]?.classList.add('sel');
        if (notify) {
          // first, as a longer description leaves the list less room
          showInfo();
          // not scrollIntoView, which can scroll the whole page behind the list too
          const e = els[sel];
          if (e && !items[sel].host) {
            const top = e.offsetTop - list.offsetTop;
            if (top < list.scrollTop) list.scrollTop = top;
            else if (top + e.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top + e.offsetHeight - list.clientHeight;
          }
          o.onMove?.(sel);
        }
      };
      const done = (v: number) => {
        if (over) return;
        over = true;
        picked = v >= 0;
        if (o.view) o.view.top = list.scrollTop;
        pop();
        resolve(v);
      };
      const pick = () => {
        if (!items.length) return;
        if (items[sel].disabled) return sfx('bump'), o.refuse?.(sel);
        sfx('confirm');
        done(sel);
      };
      const pickTab = (i: number) => {
        if (over) return;
        sfx('cursor');
        done(TAB + i);
      };
      const cancel = () => {
        if (o.cancel === false || over) return;
        sfx('cancel');
        done(-1);
      };
      const cols = o.cols ?? 1;
      const pop = this.modal(
        (k) => {
          if (k === 'ok') return pick();
          if (k === 'cancel') return cancel();
          if (tabs && (k === 'left' || k === 'right')) return pickTab((tabs.at + (k === 'left' ? -1 : 1) + tabs.names.length) % tabs.names.length);
          if (!items.length) {
            if (k === 'up' || k === 'down') o.head?.scrollBy({ top: k === 'up' ? -90 : 90 });
            return;
          }
          if (cols > 1) {
            const n = beside(els.map((e) => e.getBoundingClientRect()), sel, k);
            if (n === sel) return;
            sfx('cursor');
            return move(n);
          }
          const d = { up: -1, down: 1, left: -5, right: 5 }[k];
          let n = sel + d;
          if (Math.abs(d) === 5) n = Math.max(0, Math.min(items.length - 1, n));
          sfx('cursor');
          move((n + items.length * 2) % items.length);
        },
        () => {
          if (o.host && o.keep && picked) list.classList.add('stale');
          else if (o.host) {
            outer.remove();
            infoBox?.replaceChildren();
          } else leave(outer);
        },
        o.page && ((k) => !over && o.page!(k)),
      );
      o.hook?.((v) => done(v));
      o.select?.((i) => !over && (sfx('cursor'), move(i)));
      if (items.length && o.view) {
        showInfo();
        list.scrollTop = o.view.top;
      }
      if (items.length) move(sel);
    });
  }

  waitTap(): Promise<void> {
    return new Promise((resolve) => {
      const layer = this.root.appendChild(h('div', 'catch'));
      const done = () => {
        pop();
        resolve();
      };
      const pop = this.modal((k) => (k === 'ok' || k === 'cancel') && done(), () => layer.remove());
      layer.addEventListener('click', done);
    });
  }

  // ------------------------------------------------------------------ banners and curtains

  toast(s: string, ms = 1600) {
    this.toasts.style.top = `calc(${this.topInset ? `${this.topInset}px` : 'env(safe-area-inset-top, 0px)'} + 12px)`;
    const t = h('div', 'panel toast', s);
    while (this.toasts.childElementCount > 2) this.toasts.firstChild!.remove();
    this.toasts.append(t);
    setTimeout(() => leave(t, 320), ms);
  }

  /** The name of the area just entered. */
  place(name: string) {
    this.title?.remove();
    const t = h('div', 'place');
    t.style.top = `calc(${this.topInset ? `${this.topInset}px` : 'env(safe-area-inset-top, 0px)'} + 14px)`;
    t.append(h('div', 'place-rule'), h('div', 'place-name', name), h('div', 'place-rule flip'));
    this.title = t;
    this.root.append(t);
    setTimeout(() => t.remove(), 3400);
  }

  /** Closes or opens the curtain. While it is closed, dialogue shows on top of it (`#ui.dark`): scripts tell parts of the story there. */
  async fade(out: boolean, ms = 300, color = '#000') {
    const v = this.veil;
    // closed already (a script's own fade, then a map change): stay closed rather than show the scene again
    if (out && this.root.classList.contains('dark')) {
      v.style.background = color;
      return;
    }
    if (!out) this.root.classList.remove('dark');
    v.style.transition = 'none';
    if (out) v.style.background = color;
    v.style.opacity = out ? '0' : '1';
    void v.offsetWidth;
    v.style.transition = `opacity ${ms}ms ease-in-out`;
    v.style.opacity = out ? '1' : '0';
    if (out) this.root.classList.add('dark');
    await delay(ms + 10);
  }

  flash(color = 0xffffff, ms = 400) {
    const f = this.root.appendChild(h('div', 'flash'));
    f.style.background = css(color);
    f.style.animationDuration = `${ms}ms`;
    if (settings().calm) f.classList.add('calm');
    setTimeout(() => f.remove(), ms);
  }

  /** The story's opening lines, one after another on black; ends by itself or at a tap. */
  async prologue(lines: string[]) {
    const p = this.root.appendChild(h('div', 'prologue'));
    lines.forEach((l, i) => {
      const e = p.appendChild(h('p', '', l || '\u00a0'));
      e.style.animationDelay = `${300 + i * 650}ms`;
    });
    p.appendChild(h('div', 'hint', 'Tap to continue'));
    let timer = 0;
    await Promise.race([this.waitTap(), new Promise<void>((r) => (timer = window.setTimeout(r, 300 + lines.length * 650 + 3000)))]);
    clearTimeout(timer);
    // the timer won: take the tap layer down
    this.closeAll();
    await leave(p, 600);
  }

  /** `broken`: something went wrong in the game, the party didn't fall. Resolves with the row picked. */
  async gameOver(rows: Row[], broken = false): Promise<number> {
    const p = this.root.appendChild(h('div', 'gameover'));
    p.append(h('div', 'place-rule'), h('h1', '', broken ? 'Something went wrong' : 'The light fades'), h('div', 'place-rule flip'), h('p', '', broken ? 'The game stumbled here. Your saves are safe.' : 'The Long Night closes in. But a story can be told again.'));
    p.style.animation = 'none';
    // the battle closed the curtain: open it on this screen, and close it again for what comes next
    await this.fade(false, 900);
    const host = p.appendChild(h('div', 'panel'));
    const r = await this.choose(rows, { host, cancel: false });
    await this.fade(true, 400);
    p.remove();
    return r;
  }
}

/** Puts a small arrow at the foot of a list or page for as long as there is more of it below. */
function goesOn(el: HTMLElement) {
  const mark = el.appendChild(h('i', 'goes-on'));
  const look = () => mark.classList.toggle('on', el.scrollHeight - el.clientHeight - el.scrollTop > 6);
  el.addEventListener('scroll', look, { passive: true });
  // looks once it is laid out, and again when a longer description leaves it less room
  new ResizeObserver(look).observe(el);
}

/** A story's menu. One whose rows are read first (`info`) has a box under the list about the row the cursor is on, with a button. */
export function storyMenu(ui: UI, rows: (string | Choice)[], title?: string, o: ChoiceOpts = {}): Promise<number> {
  const { info, action, start } = o;
  if (!info) return ui.choose(rows, { title, start });
  return ui.choose(rows, { title, start, cls: 'reading', tapSelects: true, action, info: (i) => ({ text: info(i)[0], facts: info(i)[1] }) });
}

/** Fades an element away, then removes it. */
export function leave(e: HTMLElement, ms = 130): Promise<void> {
  e.classList.add('leaving');
  e.style.transitionDuration = `${ms}ms`;
  return delay(ms).then(() => e.remove());
}
