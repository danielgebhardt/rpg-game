/**
 * Layout and colours for the party status strip shown while exploring (pure, no Phaser, so it can be tested).
 * One slim window across the top: a column per hero (name, HP bar, thin MP bar), then the gold at the right end.
 */
import type { GameState } from '../game/state';
import { heroStats } from '../game/state';

/** Room kept clear at the right for the round menu button. */
export const MENU_CLEAR = 28;
export const HUD_X = 4;
export const HUD_H = 27;
/** Widest a hero's column gets, so a party of one or two doesn't stretch across the screen. */
export const COL_MAX = 52;

export interface HudLayout {
  /** window x, width (y and height come from the caller and HUD_H) */
  x: number;
  w: number;
  /** left edge of each hero column and the shared column width */
  cols: number[];
  colW: number;
  /** length of the HP/MP bars inside a column */
  barW: number;
  /** right edge of the gold text and the x of the divider before it */
  goldRight: number;
  divider: number;
}

/**
 * Fits `n` hero columns and a gold column of `goldW` pixels into a screen `screenW` pixels wide.
 * `goldW` is the width of the widest of the "Gold" label and the amount.
 */
export function hudLayout(screenW: number, n: number, goldW: number): HudLayout {
  const avail = screenW - HUD_X - MENU_CLEAR;
  const gw = Math.max(30, goldW + 8);
  const colW = Math.max(0, Math.min(COL_MAX, Math.floor((avail - 8 - gw) / Math.max(1, n))));
  const w = Math.min(avail, 8 + colW * n + gw);
  const cols = Array.from({ length: n }, (_, i) => HUD_X + 4 + i * colW);
  const goldRight = HUD_X + w - 6;
  return { x: HUD_X, w, cols, colW, barW: Math.max(4, colW - 7), goldRight, divider: goldRight - gw + 1 };
}

export const HP_OK = 0x7cf08a;
export const HP_HALF = 0xffd860;
export const HP_LOW = 0xff6a5a;

/** HP bar colour: green, gold at half or less, red at a quarter or less. */
export function hpColor(hp: number, max: number): number {
  const f = max > 0 ? hp / max : 0;
  return f <= 0.25 ? HP_LOW : f <= 0.5 ? HP_HALF : HP_OK;
}

/** Filled length of a bar `w` pixels long; never shows empty while any is left, never full unless it is. */
export function fill(cur: number, max: number, w: number): number {
  if (max <= 0 || cur <= 0) return 0;
  if (cur >= max) return w;
  return Math.min(w - 1, Math.max(1, Math.round((w * cur) / max)));
}

/** Everything the strip shows, as one string: it is redrawn only when this changes. */
export function hudKey(st: GameState): string {
  const heroes = st.party.map((h) => {
    const s = heroStats(h);
    return `${h.id}:${h.hp}/${s.hp}:${h.mp}/${s.mp}:${h.poison ? 1 : 0}`;
  });
  return `${heroes.join(',')}|${st.gold}`;
}
