/** The keys that work in windows and menus, the same in every look. W, A, S and D move like the arrows, and Caps Lock changes nothing. */
export type MenuKey = 'up' | 'down' | 'left' | 'right' | 'ok' | 'cancel';

const KEYS: Record<string, MenuKey> = {
  arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right',
  z: 'ok', enter: 'ok', ' ': 'ok',
  x: 'cancel', escape: 'cancel', backspace: 'cancel',
};

export const menuKey = (e: { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean }): MenuKey | undefined => (e.ctrlKey || e.metaKey || e.altKey ? undefined : KEYS[e.key.toLowerCase()]);

/** In a battle, at the start of a round. */
export const ROUND_KEYS = { auto: 'q', allout: 'e', repeat: 'r' } as const;
export const roundKey = (key: string) => (Object.keys(ROUND_KEYS) as (keyof typeof ROUND_KEYS)[]).find((k) => ROUND_KEYS[k] === key.toLowerCase());
/** A mouse, so most likely a keyboard too: buttons show their keys. */
export const showKeys = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Keys for the pages of a menu: Q and E go from hero to hero, M closes it all. Only windows that ask for them get them. */
export type PageKey = 'prev' | 'next' | 'close';
const PAGE: Record<string, PageKey> = { q: 'prev', pageup: 'prev', e: 'next', pagedown: 'next', m: 'close' };
export const pageKey = (e: { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean }): PageKey | undefined => (e.ctrlKey || e.metaKey || e.altKey ? undefined : PAGE[e.key.toLowerCase()]);

/** What the Controls page says, by touch and by keyboard and mouse. */
export const CONTROLS: { head: string; lines: [string, string][] }[] = [
  { head: 'Touch', lines: [['Tap the ground', 'walk there'], ['Tap a person or thing', 'talk or look'], ['Hold and drag', 'walk with the stick'], ['Tap a row', 'read about it'], ['Tap it again', 'choose it'], ['Tap outside a window', 'go back'], ['Swipe sideways', 'next hero']] },
  { head: 'Keyboard and mouse', lines: [['Arrows or W A S D', 'walk, move the cursor'], ['Z, Enter or Space', 'talk, choose'], ['X or Esc', 'menu, go back'], ['M', 'menu, or close it'], ['Q and E', 'next hero'], ['Q, E, R', 'in battle: Auto, All out, Repeat'], ['Mouse wheel', 'scroll a list'], ['Right click', 'go back']] },
];

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}
/** The box an arrow key goes to from box `at`: the nearest one that way; past the last one, up and down come round again. */
export function beside(boxes: Box[], at: number, k: 'up' | 'down' | 'left' | 'right'): number {
  const mid = (b: Box) => [b.left + b.width / 2, b.top + b.height / 2];
  const [x, y] = mid(boxes[at]);
  const flat = k === 'left' || k === 'right';
  const way = k === 'left' || k === 'up' ? -1 : 1;
  const others = boxes.map((b, i) => ({ i, dx: mid(b)[0] - x, dy: mid(b)[1] - y })).filter((o) => o.i !== at);
  if (flat) {
    const row = others.filter((o) => Math.abs(o.dy) < boxes[at].height / 2 && o.dx * way > 1);
    return row.length ? row.reduce((a, b) => (Math.abs(b.dx) < Math.abs(a.dx) ? b : a)).i : at;
  }
  const ahead = others.filter((o) => o.dy * way > 2);
  const pool = ahead.length ? ahead : others.filter((o) => Math.abs(o.dy) > 2);
  // the nearest row that way (or the far end, coming round), then the nearest in it
  const score = (o: (typeof others)[number]) => (ahead.length ? Math.abs(o.dy) : -Math.abs(o.dy)) * 10 + Math.abs(o.dx);
  return pool.length ? pool.reduce((a, b) => (score(b) < score(a) ? b : a)).i : at;
}
