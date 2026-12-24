/**
 * Copying a game out of this device and bringing one in: a plain HTML window over the game, because only HTML can offer the
 * phone's own text field, clipboard and file picker. Both looks use it.
 */
import { setOverlay } from '../back';
import type { GameState } from '../game/state';
import { FIRST_GAME, packSave, unpackSave, type Parcel } from '../game/transfer';

const BOX = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(4,6,20,.72);padding:16px;font:16px/1.4 system-ui,sans-serif;color:#fff';
const WIN = 'box-sizing:border-box;width:100%;max-width:420px;padding:18px;border:2px solid #e8ecff;border-radius:6px;background:linear-gradient(#3448b8,#10185a)';
const BTN = 'flex:1 1 40%;min-height:48px;padding:8px 12px;border:1px solid #8a96d8;border-radius:5px;background:#10185a;color:#fff;font:inherit';

function open<T>(title: string, text: string, build: (o: { win: HTMLElement; button: (label: string, f: () => void) => void; note: (s: string) => void; close: (v: T) => void }) => void, none: T): Promise<T> {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.style.cssText = BOX;
    el.dataset.transfer = '1';
    const add = <K extends keyof HTMLElementTagNameMap>(to: HTMLElement, tag: K, css: string, s = '') => {
      const e = to.appendChild(document.createElement(tag));
      e.style.cssText = css;
      e.textContent = s;
      return e;
    };
    const win = add(el, 'div', WIN);
    win.setAttribute('role', 'dialog');
    win.setAttribute('aria-label', title);
    add(win, 'div', 'font-weight:600;color:#ffe8a0', title);
    add(win, 'div', 'margin:6px 0 12px', text);
    const mid = add(win, 'div', '');
    const row = add(win, 'div', 'display:flex;flex-wrap:wrap;gap:10px;margin-top:12px');
    const say = add(win, 'div', 'min-height:1.4em;margin-top:10px;color:#ffd860');
    say.setAttribute('role', 'status');
    const close = (v: T) => {
      setOverlay(null);
      el.remove();
      resolve(v);
    };
    const button = (label: string, f: () => void) => {
      const b = add(row, 'button', BTN, label);
      b.type = 'button';
      b.addEventListener('click', f);
    };
    // nothing done here is meant for the game underneath
    for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'wheel', 'keyup'] as const) el.addEventListener(ev, (e) => e.stopPropagation());
    el.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') close(none);
    });
    build({ win: mid, button, note: (s) => (say.textContent = s), close });
    button('Close', () => close(none));
    setOverlay(() => close(none));
    document.body.append(el);
    (win.querySelector('textarea') ?? win.querySelector('button'))?.focus();
  });
}

const FIELD = 'box-sizing:border-box;width:100%;height:110px;padding:8px;border:1px solid #8a96d8;border-radius:5px;background:#080c30;color:#fff;font:13px/1.3 monospace;resize:none';

export async function sendOut<T extends object = GameState>(st: T, of = FIRST_GAME as unknown as Parcel<T>): Promise<void> {
  const code = await packSave({ ...st, savedAt: Date.now() }, of);
  await open<void>('Copy this game', 'Copy the text or save it as a file, then open the game on the other device and choose "Bring in a game".', ({ win, button, note }) => {
    const t = win.appendChild(document.createElement('textarea'));
    t.style.cssText = FIELD;
    t.readOnly = true;
    t.value = code;
    button('Copy text', async () => {
      try {
        await navigator.clipboard.writeText(code);
        note('Copied.');
      } catch {
        t.focus();
        t.select();
        note('Press and hold the text to copy it.');
      }
    });
    button('Save as file', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
      a.download = of.file;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
      note('Saved with your downloads.');
    });
  }, undefined);
}

export function bringIn<T = GameState>(of = FIRST_GAME as unknown as Parcel<T>): Promise<T | null> {
  return open<T | null>('Bring in a game', 'Paste the text from the other device, or choose the file you saved there.', ({ win, button, note, close }) => {
    const t = win.appendChild(document.createElement('textarea'));
    t.style.cssText = FIELD;
    t.setAttribute('aria-label', 'Saved game text');
    const f = win.appendChild(document.createElement('input'));
    f.type = 'file';
    f.accept = '.txt,text/plain';
    f.hidden = true;
    const take = async (s: string) => {
      const st = await unpackSave(s, of);
      if (st) close(st);
      else note('That isn\'t a complete saved game of this story. Copy all of the text.');
    };
    f.addEventListener('change', async () => {
      if (f.files?.[0]) await take(await f.files[0].text());
      f.value = '';
    });
    button('Use this text', () => void take(t.value));
    button('Choose file', () => f.click());
  }, null);
}
