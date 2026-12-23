/** The keys that work in windows and menus, the same in every look. W, A, S and D move like the arrows, and Caps Lock changes nothing. */
export type MenuKey = 'up' | 'down' | 'left' | 'right' | 'ok' | 'cancel';

const KEYS: Record<string, MenuKey> = {
  arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right',
  z: 'ok', enter: 'ok', ' ': 'ok',
  x: 'cancel', escape: 'cancel', backspace: 'cancel',
};

export const menuKey = (e: { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean }): MenuKey | undefined => (e.ctrlKey || e.metaKey || e.altKey ? undefined : KEYS[e.key.toLowerCase()]);

/** What the Controls page says, by touch and by keyboard and mouse. */
export const CONTROLS: { head: string; lines: [string, string][] }[] = [
  { head: 'Touch', lines: [['Tap the ground', 'walk there'], ['Tap a person or thing', 'talk or look'], ['Hold and drag', 'walk with the stick'], ['Tap a row', 'read about it'], ['Tap it again', 'choose it'], ['Tap outside a window', 'go back']] },
  { head: 'Keyboard and mouse', lines: [['Arrows or W A S D', 'walk, move the cursor'], ['Z, Enter or Space', 'talk, choose'], ['X or Esc', 'menu, go back'], ['M', 'menu'], ['Mouse wheel', 'scroll a list'], ['Right click', 'go back']] },
];
