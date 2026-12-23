/**
 * Windows, dialogue and lists, as HTML over the 3D view. Works with touch, mouse and keys (arrows, Z/Enter/Space, X/Esc).
 * One modal is active at a time (the newest); `busy` is true while any is open.
 */
import '@fontsource/cinzel/500.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/alegreya-sans/400.css';
import '@fontsource/alegreya-sans/500.css';
import '@fontsource/alegreya-sans/700.css';
import './ui.css';
import { LOOKS, type Look } from '@game/art/chars';
import { sfx } from '@game/game/audio';
import { settings } from '@game/game/session';

export type Key = 'up' | 'down' | 'left' | 'right' | 'ok' | 'cancel';

export interface Row {
  label: string;
  /** small second line */
  sub?: string;
  /** right-aligned text; `rightTone` colours it */
  right?: string;
  rightTone?: 'up' | 'down' | 'gold' | 'dim' | 'mp';
  disabled?: boolean;
  /** 0xrrggbb text colour */
  color?: number;
  /** inline SVG (see icon()) or any element shown on the left */
  icon?: string | HTMLElement;
  /** draws the whole row instead of label/sub/right */
  el?: HTMLElement;
  /** data-id, for tests and styling */
  id?: string;
}

export interface ChooseOpts {
  title?: string;
  start?: number;
  /** a tap only selects a row; a second tap (or the action button) picks it */
  tapSelects?: boolean;
  onMove?: (i: number) => void;
  /** false = no way to back out */
  cancel?: boolean;
  /** text under the list for the selected row: main line and dimmer facts */
  help?: (i: number) => string | [string, string] | Node;
  /** left/right keys, instead of jumping five rows (tabs) */
  side?: (d: -1 | 1) => void;
  /** big button under the list that picks the selected row, e.g. 'Buy' */
  action?: string | ((i: number) => string);
  /** draw inside this element instead of in a window of its own (no backdrop, no tap-outside) */
  host?: HTMLElement;
  /** 'center' (default), 'bottom' or 'right' (over the dialogue box) */
  place?: 'center' | 'bottom' | 'right';
  /** grid columns (arrow keys follow) */
  cols?: number;
  /** extra class on the list */
  cls?: string;
}

interface Modal {
  kind: string;
  el: HTMLElement;
  key(k: Key): void;
  close(): void;
}

const KEYS: Record<string, Key> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', z: 'ok', Z: 'ok', Enter: 'ok', ' ': 'ok',
  x: 'cancel', X: 'cancel', Escape: 'cancel', Backspace: 'cancel',
};

/** Small DOM builder: h('div.a.b', {attrs}, children) */
export function h(spec: string, attrs: Record<string, string | number | boolean | undefined | ((e: never) => void)> = {}, ...kids: (Node | string | null | undefined | false)[]): HTMLElement {
  const [tag, ...cls] = spec.split('.');
  const e = document.createElement(tag || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (typeof v === 'function') e.addEventListener(k.replace(/^on/, ''), v as EventListener);
    else if (k === 'html') e.innerHTML = String(v);
    else e.setAttribute(k, String(v));
  }
  if (tag === 'button') {
    (e as HTMLButtonElement).type = 'button';
    e.tabIndex = -1;
  }
  for (const c of kids) if (c || c === '') e.append(c);
  return e;
}
export const css = (c: number) => '#' + c.toString(16).padStart(6, '0');

// ------------------------------------------------------------------ icons

const ICONS: Record<string, string> = {
  bag: '<path d="M7 9V7a5 5 0 0 1 10 0v2"/><path d="M5 9h14l1.2 9.2A2.5 2.5 0 0 1 17.7 21H6.3a2.5 2.5 0 0 1-2.5-2.8z"/><path d="M9 13h6"/>',
  heal: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.500 15.400 12 20 12 20z"/><path d="M12 10v5M9.500 12.500h5"/>',
  spark: '<path d="M12 3l1.900 6.100L20 11l-6.100 1.900L12 19l-1.900-6.100L4 11l6.100-1.900z"/><path d="M19 16v4M17 18h4"/>',
  sword: '<path d="M20 4l-9.500 9.500M20 4h-4l-8 8 4 4 8-8z"/><path d="M6 12l6 6M8.500 15.500L4 20"/>',
  shard: '<path d="M12 2l5 7-5 13-5-13z"/><path d="M7 9h10M12 2v20"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4.500 21c.6-4.300 3.600-6.500 7.500-6.500s6.900 2.200 7.500 6.500"/>',
  scroll: '<path d="M7 4h11v13a3 3 0 0 1-3 3H6"/><path d="M7 4a2 2 0 0 0-2 2v2h3M6 20a2 2 0 0 0 2-2V6"/><path d="M11 9h4M11 13h4"/>',
  book: '<path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2z"/><path d="M12 6v14"/>',
  gear: '<circle cx="12" cy="12" r="3.200"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>',
  armor: '<path d="M12 3l7 2.500v6c0 4.500-3 7.700-7 9.500-4-1.800-7-5-7-9.500v-6z"/>',
  ring: '<circle cx="12" cy="15" r="6"/><path d="M9 5h6l-1.500 4h-3z"/>',
  key: '<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M17 17l2-2"/>',
  door: '<path d="M6 21V4h12v17M4 21h16"/><circle cx="14.500" cy="12.500" r=".8"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  coin: '<ellipse cx="12" cy="12" rx="8" ry="8"/><path d="M12 8l2.500 4-2.500 4-2.500-4z"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  map: '<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2z"/><path d="M9 4v14M15 6v14"/>',
  home: '<path d="M4 11l8-7 8 7M6 10v10h12V10"/>',
};
export const icon = (n: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] ?? ICONS.spark}</svg>`;

// ------------------------------------------------------------------ portraits

type PortraitFn = (look: string | Look, size?: number) => Promise<string>;
const portraitModule = Object.values(import.meta.glob('../portraits.ts'))[0] as undefined | (() => Promise<{ portrait: PortraitFn }>);
const faces = new Map<string, Promise<string | null>>();
/** Off in pages without the 3D engine. */
export const portraits = { on: true };

function face(look: string): Promise<string | null> {
  if (!portraits.on || !portraitModule) return Promise.resolve(null);
  let p = faces.get(look);
  if (!p) {
    p = portraitModule().then((m) => m.portrait(look, 192)).catch((e) => (console.error('portrait', look, e), null));
    faces.set(look, p);
  }
  return p;
}

/** A framed face. Shows a monogram at once and the drawn face when it is ready. */
export function portraitEl(look: string, name: string, cls = ''): HTMLElement {
  const l = LOOKS[look];
  const e = h('div.portrait' + (cls ? '.' + cls : ''), { 'data-look': look }, h('span', {}, name.replace(/^(Old|Lady|Lord|Ser|The|Sister|Elder|Captain|Warden) /, '')[0] ?? '?'));
  if (l) e.style.setProperty('--tone', css(l.hatColor ?? l.clothes));
  void face(look).then((src) => {
    if (!src) return;
    const img = new Image();
    img.alt = '';
    img.draggable = false;
    img.onload = () => e.replaceChildren(img);
    img.src = src;
  });
  return e;
}

/** Who is who: a speaker's name to a key of LOOKS (or a monster). */
const SPEAKERS: Record<string, string> = {
  Kael: 'kael', Lyra: 'lyra', Tobin: 'tobin', Vex: 'vex', Mother: 'woman', 'Elder Maren': 'elder', Sable: 'sable9', 'Headwoman Marra': 'marra9',
  'Lord Morvane': 'morvane', Morvane: 'morvane9', 'Warden Ysolde': 'priest', 'Steward Ansel': 'ansel', Ansa: 'ansa', 'Reeve Alder': 'elder',
  'Sister Odile': 'priest', 'Harbourmaster Bram': 'sailor', Pilgrim: 'priest', 'Healer Brannoc': 'brannoc', Ravel: 'ravel', Marrow: 'sailor',
  'Lady Elianne': 'elianne', 'Nurse Hesper': 'hesper', 'Fisher Nell': 'woman', 'Black Gull Runner': 'sailor', 'Widow Maud': 'oldwoman',
  'Keeper Fen': 'sailor', Cook: 'woman', 'Watchman Corran': 'guard', 'Thane Brynja': 'king', 'Smith Ingrith': 'woman', 'Fenwatch Tam': 'guard',
  Corin: 'boy', 'Archivist Pell': 'priest', 'Old Sigrun': 'oldwoman', 'Granny Wren': 'oldwoman', Pip: 'girl', Gatekeeper: 'guard', Wick: 'boy',
  Watchman: 'marine', Villager: 'man', 'Old Salt': 'sailor', 'Old Hal': 'oldman', 'Gate Warden': 'guard', Farmer: 'man', Weaver: 'woman', Tam: 'boy',
  Storekeeper: 'merchant', Robin: 'boy', 'Peat-cutter Wil': 'man', Patient: 'oldman', 'Old Miner Bek': 'man', 'Miller Dun': 'man', Lamplighter: 'man',
  Innkeeper: 'innkeep', Glassblower: 'man', Ferrywoman: 'sailor', Drover: 'man', Boy: 'boy', 'Ashwife Dena': 'woman', Trapper: 'oldman',
  'Tidewell Kid': 'boy', Tess: 'girl', Rowan: 'boy', Quartermaster: 'guard', Pedlar: 'merchant', 'Mason Orla': 'orla', Coachman: 'coachman', Sailor: 'sailor',
};
export function lookOf(speaker: string): string | null {
  if (SPEAKERS[speaker]) return SPEAKERS[speaker];
  if (/^smith/i.test(speaker)) return 'merchant';
  if (/^scout/i.test(speaker)) return 'scout';
  if (/guard/i.test(speaker)) return 'guard';
  if (/keeper|grocer|merchant/i.test(speaker)) return 'merchant';
  return null;
}

// ------------------------------------------------------------------ the UI

const root = () => document.getElementById('ui')!;

export class UI {
  private modals: Modal[] = [];
  private fadeEl: HTMLElement | null = null;
  private toasts: HTMLElement | null = null;

  constructor() {
    window.addEventListener('keydown', (e) => {
      const m = this.modals[this.modals.length - 1];
      const k = KEYS[e.key];
      if (!m || !k) return;
      e.preventDefault();
      m.key(k);
    });
  }

  get busy() {
    return this.modals.length > 0;
  }
  /** The kind of the window on top: 'say', 'choose', or what `modal` was given. */
  get top() {
    return this.modals[this.modals.length - 1]?.kind;
  }

  /** A modal of your own. `el` is added to the page (unless it already is somewhere) and removed on close. Returns close. */
  modal(o: { kind: string; el: HTMLElement; key?: (k: Key) => void }): () => void {
    const own = !o.el.isConnected;
    let open = true;
    const m: Modal = {
      kind: o.kind,
      el: o.el,
      key: o.key ?? (() => {}),
      close: () => {
        if (!open) return;
        open = false;
        this.modals = this.modals.filter((x) => x !== m);
        if (!own) return;
        o.el.classList.add('leaving');
        o.el.removeAttribute('data-kind');
        setTimeout(() => o.el.remove(), 140);
      },
    };
    o.el.dataset.kind = o.kind;
    this.modals.push(m);
    if (own) root().append(o.el);
    return m.close;
  }

  closeAll() {
    for (const m of [...this.modals].reverse()) m.close();
  }
  /** Backs out of the window on top, as Esc would. */
  back() {
    this.modals[this.modals.length - 1]?.key('cancel');
  }

  // ---------------------------------------------------------------- dialogue

  /** Shows a line of dialogue; resolves when the player taps through it. */
  async say(text: string, speaker?: string, o: { portrait?: string } = {}): Promise<void> {
    (await this.line(text, speaker, o.portrait))();
  }

  /** The line stays up until the returned function is called. */
  private line(text: string, speaker?: string, look?: string): Promise<() => void> {
    return new Promise((resolve) => {
      const who = look ?? (speaker ? lookOf(speaker) : null);
      const body = h('div.say-text');
      const more = h('div.say-more');
      const box = h('div.win.say' + (speaker ? '.named' : ''), {}, who && portraitEl(who, speaker ?? '', 'big'), speaker && h('div.say-name', {}, speaker), body, more);
      const wrap = h('div.catch.talk', { onclick: () => next() }, box);
      const close = this.modal({ kind: 'say', el: wrap, key: (k) => (k === 'ok' || k === 'cancel') && next() });

      const pages = this.paginate(body, text);
      const speed = [40, 22, 10, 0][settings().textSpeed] ?? 22;
      let page = 0;
      let shown = 0;
      let timer = 0;
      let ended = false;
      const draw = () => {
        const full = pages[page];
        body.replaceChildren(full.slice(0, shown), h('span.ghost', {}, full.slice(shown)));
        more.classList.toggle('on', shown >= full.length);
      };
      const start = () => {
        clearInterval(timer);
        shown = speed ? 0 : pages[page].length;
        draw();
        if (!speed) return;
        let from = performance.now();
        let heard = 0;
        timer = window.setInterval(() => {
          const n = Math.floor((performance.now() - from) / speed);
          if (n <= shown) return;
          shown = Math.min(n, pages[page].length);
          if (shown - heard >= 3) {
            heard = shown;
            sfx('cursor');
          }
          draw();
          if (shown >= pages[page].length) clearInterval(timer);
        }, 16);
        void (from += 60);
      };
      const next = () => {
        if (ended) return;
        if (shown < pages[page].length) {
          clearInterval(timer);
          shown = pages[page].length;
          draw();
          return;
        }
        if (++page < pages.length) return start();
        ended = true;
        more.classList.remove('on');
        resolve(close);
      };
      start();
    });
  }

  /** Splits text into pages that fit the box, at word ends. */
  private paginate(body: HTMLElement, text: string): string[] {
    const pages: string[] = [];
    let rest = text;
    const fits = (t: string) => {
      body.textContent = t;
      return body.scrollHeight <= body.clientHeight + 2 || body.clientHeight === 0;
    };
    while (rest && !fits(rest)) {
      const words = rest.split(/(?<=\s)/);
      let lo = 1;
      let hi = words.length;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (fits(words.slice(0, mid).join('').trimEnd())) lo = mid;
        else hi = mid - 1;
      }
      pages.push(words.slice(0, lo).join('').trimEnd());
      rest = words.slice(lo).join('');
    }
    if (rest || !pages.length) pages.push(rest);
    return pages;
  }

  /** Yes/no question; the line stays readable while choosing. */
  async ask(text: string, who?: string, yes = 'Yes', no = 'No'): Promise<boolean> {
    const close = await this.line(text, who);
    const r = await this.choose([yes, no], { place: 'right' });
    close();
    return r === 0;
  }

  // ---------------------------------------------------------------- lists

  /** A list to pick from. Resolves with the index, or -1 if the player backed out. */
  choose(rows: (Row | string)[], o: ChooseOpts = {}): Promise<number> {
    return new Promise((resolve) => {
      const items: Row[] = rows.map((r) => (typeof r === 'string' ? { label: r } : r));
      const cols = o.cols ?? 1;
      let sel = Math.max(0, Math.min(items.length - 1, o.start ?? 0));
      const els = items.map((r, i) => {
        const b = h('button.row' + (r.disabled ? '.off' : ''), { 'data-i': i, 'data-id': r.id, onclick: () => tap(i) });
        if (r.el) {
          b.classList.add('custom');
          b.append(r.el);
          return b;
        }
        if (r.icon) b.append(typeof r.icon === 'string' ? h('span.ico', { html: r.icon }) : r.icon);
        const l = h('span.lab', {}, r.label, r.sub ? h('small', {}, r.sub) : null);
        if (r.color !== undefined) l.style.color = css(r.color);
        b.append(l);
        if (r.right) b.append(h('span.right' + (r.rightTone ? '.' + r.rightTone : ''), {}, r.right));
        return b;
      });
      const list = h('div.list' + (o.cls ? '.' + o.cls : ''), {}, ...els);
      if (cols > 1) list.style.setProperty('--cols', String(cols));
      if (cols > 1) list.classList.add('grid');
      const helpEl = o.help ? h('div.help') : null;
      const act = o.action ? (h('button.act', { onclick: () => pick() }) as HTMLButtonElement) : null;
      const foot = helpEl || act ? h('div.foot', {}, helpEl, act) : null;
      const title = o.title ? h('div.title', {}, o.title) : null;
      const canBack = o.cancel !== false;

      let el: HTMLElement;
      const inner = h('div.pane', {}, title, list, foot);
      if (o.host) {
        el = inner;
        el.classList.add('inline');
        o.host.append(el);
      } else {
        inner.classList.add('win');
        el = h('div.catch.' + (o.place ?? 'center'), { onclick: (e: MouseEvent) => e.target === el && canBack && done(-1, 'cancel') }, inner);
      }
      const close = this.modal({ kind: 'choose', el, key });

      let over = false;
      const done = (v: number, s: 'confirm' | 'cancel') => {
        if (over) return;
        over = true;
        sfx(s);
        close();
        if (o.host) el.remove();
        resolve(v);
      };
      const mark = (scroll = true) => {
        els.forEach((e, i) => e.classList.toggle('sel', i === sel));
        if (scroll) els[sel]?.scrollIntoView({ block: 'nearest' });
        if (helpEl && items.length) {
          const t = o.help!(sel);
          const [a, b] = typeof t === 'string' ? [t, ''] : t instanceof Node ? ['', ''] : t;
          if (t instanceof Node) helpEl.replaceChildren(t);
          else helpEl.replaceChildren(h('p', {}, a), b ? h('p.facts', {}, b) : '');
          helpEl.scrollTop = 0;
        }
        if (act) {
          act.textContent = typeof o.action === 'function' ? o.action(sel) : o.action!;
          act.classList.toggle('off', !!items[sel]?.disabled);
        }
        if (items.length) o.onMove?.(sel);
      };
      const pick = () => {
        if (!items.length) return;
        if (items[sel].disabled) return sfx('bump');
        done(sel, 'confirm');
      };
      const tap = (i: number) => {
        if (o.tapSelects && i !== sel) {
          sel = i;
          sfx('cursor');
          mark(false);
          return;
        }
        sel = i;
        mark(false);
        pick();
      };
      const move = (d: number) => {
        if (!items.length) return;
        sel = (sel + d + items.length) % items.length;
        sfx('cursor');
        mark();
      };
      function key(k: Key) {
        if (k === 'up') move(-cols);
        else if (k === 'down') move(cols);
        else if (o.side && (k === 'left' || k === 'right')) o.side(k === 'left' ? -1 : 1);
        else if (k === 'left') move(cols > 1 ? -1 : -5);
        else if (k === 'right') move(cols > 1 ? 1 : 5);
        else if (k === 'ok') pick();
        else if (canBack) done(-1, 'cancel');
      }
      mark();
    });
  }

  /** Blocks input until tapped. */
  waitTap(): Promise<void> {
    return new Promise((resolve) => {
      const end = () => {
        close();
        resolve();
      };
      const close = this.modal({ kind: 'wait', el: h('div.catch', { onclick: end }), key: (k) => (k === 'ok' || k === 'cancel') && end() });
    });
  }

  // ---------------------------------------------------------------- notices

  /** A brief note near the top. */
  toast(s: string, ms = 1600) {
    if (!this.toasts?.isConnected) root().append((this.toasts = h('div.toasts')));
    const t = h('div.win.toast', {}, s);
    this.toasts.replaceChildren(t);
    setTimeout(() => t.classList.add('leaving'), ms);
    setTimeout(() => t.remove(), ms + 400);
  }

  /** The name of a place, on arriving. */
  banner(name: string) {
    root().querySelectorAll('.banner').forEach((e) => e.remove());
    const [a, b] = name.split(/:\s*/, 2);
    const e = h('div.banner', {}, h('i'), h('b', {}, a), b ? h('em', {}, b) : null, h('i'));
    root().append(e);
    setTimeout(() => e.remove(), 3300);
  }

  /** Black over the 3D view (under the windows). Resolves when done. */
  fade(out: boolean, ms = 300): Promise<void> {
    if (!this.fadeEl?.isConnected) root().append((this.fadeEl = h('div.fade')));
    const f = this.fadeEl;
    void f.offsetWidth;
    f.style.transitionDuration = ms + 'ms';
    f.classList.toggle('on', out);
    return new Promise((r) => setTimeout(r, ms + 20));
  }
}

export const ui = new UI();
