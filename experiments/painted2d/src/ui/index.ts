/** The HTML overlay: dialogue, choices, menus, shops and the exploring HUD. */
import '@fontsource/cinzel/600.css';
import '@fontsource/alegreya/500.css';
import '@fontsource/alegreya/500-italic.css';
import '@fontsource/alegreya-sans/500.css';
import '@fontsource/alegreya-sans/700.css';
import './style.css';
import { CLASSES } from '@game/data/classes';
import { sfx } from '@game/game/audio';
import { game, settings } from '@game/game/session';
import { heroStats } from '@game/game/state';
import { bar, button, el, list, MENU_SVG, modalOpen, push, root, type Row } from './dom';
import { bust, faceKey, facesReady, hasBust } from './faces';
import { fieldMenu, type FieldMenuResult } from './menus';
import { innFlow, shopFlow } from './shop';

export type { FieldMenuResult };

const CHAR_MS = [46, 27, 13, 0];

/** Waits for a tap anywhere or a key; `accept` can refuse one (it returns false to stay open). */
function tapped(accept: () => boolean): Promise<void> {
  return new Promise((resolve) => {
    const c = el('div', 'catch', root());
    const go = () => {
      if (!accept()) return;
      close();
      c.remove();
      resolve();
    };
    c.onclick = go;
    const close = push({ key: (k) => (k === 'ok' || k === 'cancel') && go() });
  });
}

function talkBox(text: string, who: string | undefined, hint: string | null) {
  const box = el('div', `talk${who ? '' : ' narr'}`, root());
  const key = who ? faceKey(who, hint) : null;
  if (key && hasBust(key)) bust(el('div', 'bust', box), key);
  if (who) el('div', 'name', box, who);
  const pn = el('div', 'pn', box);
  const txt = el('div', 'txt', pn);
  const shown = el('span', '', txt);
  // the rest of the line is there but invisible, so words don't jump to the next line as they are typed
  const rest = el('i', '', txt);
  const ms = CHAR_MS[settings().textSpeed] ?? 13;
  let n = 0;
  let last = performance.now();
  let acc = 0;
  const paint = () => {
    shown.textContent = text.slice(0, n);
    rest.textContent = text.slice(n);
  };
  let raf = 0;
  let more: HTMLElement | null = null;
  const finish = () => {
    n = text.length;
    cancelAnimationFrame(raf);
    paint();
    more ??= el('div', 'more', pn);
  };
  const tick = (t: number) => {
    acc += Math.max(0, t - last);
    last = t;
    while (acc >= ms && n < text.length) {
      acc -= ms;
      n++;
    }
    if (n >= text.length) return finish();
    paint();
    raf = requestAnimationFrame(tick);
  };
  if (ms === 0) finish();
  else {
    paint();
    raf = requestAnimationFrame(tick);
  }
  return { box, pn, done: () => n >= text.length, finish, close: () => (cancelAnimationFrame(raf), box.remove()) };
}

let hudBox: HTMLElement | null = null;
let hudOn = false;
let hudOff = 0;
let hudKey = '';
let flows = 0;

function drawHud() {
  const on = hudOn && hudOff === 0;
  const st = game();
  const key = on ? `${settings().partyBar}|${st.gold}|${st.party.map((h) => `${h.id}${h.level}:${h.hp}:${h.mp}:${h.poison ? 1 : 0}`).join()}` : 'off';
  if (key === hudKey) return;
  hudKey = key;
  hudBox?.remove();
  hudBox = null;
  if (!on) return;
  hudBox = el('div', '', root());
  // under the windows, whatever was opened first
  root().prepend(hudBox);
  const gear = el('button', 'gear', hudBox);
  gear.innerHTML = MENU_SVG;
  gear.setAttribute('aria-label', 'Menu');
  gear.onclick = () => !modalOpen() && ui.onMenu?.();
  if (settings().partyBar === false) return;
  const strip = el('div', 'hud', hudBox);
  strip.onclick = () => !modalOpen() && ui.onMenu?.();
  for (const h of st.party) {
    const s = heroStats(h);
    const low = h.hp <= s.hp / 4;
    const c = el('div', `h${low ? ' low' : ''}${h.poison ? ' psn' : ''}`, strip);
    el('b', '', c, CLASSES[h.id].hero);
    el('em', '', c, `${h.hp}`);
    bar(c, h.hp, s.hp, low ? 'lowhp' : '');
    bar(c, h.mp, s.mp, 'mp');
  }
  el('div', 'coin', hudBox, `${st.gold} G`);
}

/** Runs a full-screen flow with the HUD hidden. */
async function covering<T>(f: () => Promise<T>): Promise<T> {
  hudOff++;
  flows++;
  drawHud();
  try {
    return await f();
  } finally {
    hudOff--;
    flows--;
    drawHud();
  }
}

let toastEl: HTMLElement | null = null;

export const ui = {
  ready: facesReady,
  /** set by whoever explores: called when the menu button or the party strip is tapped */
  onMenu: null as (() => void) | null,
  /** a key of LOOKS for a speaker the overlay doesn't know by name (the person being talked to) */
  speakerLook: null as string | null,

  get busy() {
    return modalOpen() || flows > 0;
  },

  async say(text: string, who?: string) {
    const t = talkBox(text, who || undefined, ui.speakerLook);
    try {
      await tapped(() => {
        if (t.done()) return true;
        t.finish();
        return false;
      });
      sfx('cursor');
    } finally {
      t.close();
    }
  },

  async ask(text: string, who?: string): Promise<boolean> {
    const veil = el('div', 'catch', root());
    const t = talkBox(text, who || undefined, ui.speakerLook);
    root().append(t.box);
    t.box.style.pointerEvents = 'auto';
    veil.onclick = () => t.finish();
    t.box.onclick = () => t.finish();
    const row = el('div', 'askrow', t.pn);
    return new Promise((resolve) => {
      let yes = true;
      const done = (v: boolean) => {
        sfx(v ? 'confirm' : 'cancel');
        close();
        veil.remove();
        t.close();
        resolve(v);
      };
      const a = button('Yes', row, () => done(true));
      const b = button('No', row, () => done(false));
      const mark = () => {
        a.classList.toggle('sel', yes);
        b.classList.toggle('sel', !yes);
      };
      mark();
      const close = push({
        cancel: () => done(false),
        key(k) {
          if (k === 'cancel') return done(false);
          if (k === 'ok') return t.done() ? done(yes) : t.finish();
          yes = !yes;
          sfx('cursor');
          mark();
        },
      });
    });
  },

  async choose(options: (string | Row)[], o: { title?: string; start?: number; cancel?: boolean } = {}): Promise<number> {
    const veil = el('div', 'catch veil', root());
    const p = el('div', 'pn pick', veil);
    if (o.title) el('div', 'ttl', p, o.title);
    let out: ((i: number) => void) | null = null;
    veil.onclick = (e) => {
      if (e.target !== veil || o.cancel === false) return;
      sfx('cancel');
      out?.(-1);
    };
    try {
      return await list(options, { parent: p, start: o.start, cancel: o.cancel, expose: (d) => (out = d) });
    } finally {
      veil.remove();
    }
  },

  toast(text: string, ms = 1700) {
    toastEl?.remove();
    const t = (toastEl = el('div', 'toast', root(), text));
    setTimeout(() => (t.style.opacity = '0'), ms);
    setTimeout(() => t.remove(), ms + 450);
  },

  waitTap: () => tapped(() => true),
  shop: (id: string, who: string) => covering(() => shopFlow(id, who)),
  inn: (price: number, who: string, sleep: () => Promise<void>) => innFlow(price, who, sleep),
  fieldMenu: (place: string): Promise<FieldMenuResult> => covering(() => fieldMenu(place)),

  /** Shows or hides the party strip and menu button. Call it as often as you like: it redraws only on a change. */
  hud(show: boolean) {
    hudOn = show;
    drawHud();
  },

  /** The name of the place, large, for a moment; '' only takes the last one away. */
  setLocation(name: string) {
    root().querySelector('.place')?.remove();
    if (!name) return;
    const p = el('div', 'place', null, name);
    root().prepend(p);
    setTimeout(() => p.remove(), 3500);
  },

  /** Is a point (CSS px) on something in the overlay that takes taps? */
  isOverUI(x: number, y: number) {
    const e = document.elementFromPoint(x, y);
    return !!e && root().contains(e) && e !== root();
  },
};
export type Ui = typeof ui;
