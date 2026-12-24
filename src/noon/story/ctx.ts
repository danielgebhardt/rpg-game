/** What a story script may do. Scripts are plain async functions over this, so they know nothing about drawing. */
import type { Choice } from '../../data/notice';
import type { Dir } from '../../data/maps';
import type { NoonState } from '../rules/state';

export interface Ctx {
  st: NoonState;
  say: (text: string, who?: string) => Promise<void>;
  ask: (text: string, who?: string) => Promise<boolean>;
  choose: (options: (string | Choice)[], title?: string) => Promise<number>;
  shop: (id: string) => Promise<void>;
  /** the campfire menu: rest, callings, save; and, if that is what was picked, which of these talks to have */
  camp: (talks: { name: string; title: string }[]) => Promise<number>;
  battle: (troop: string, o?: { music?: string; /** called once a win is paid out, before the card */ won?: () => void }) => Promise<'win' | 'lose' | 'escape'>;
  /** redraws who and what is on the map after flags changed */
  refresh: () => void;
  warp: (map: string, x: number, y: number, dir: Dir, then?: string) => Promise<void>;
  fadeOut: (ms?: number) => Promise<void>;
  fadeIn: (ms?: number) => Promise<void>;
  wait: (ms: number) => Promise<void>;
  music: (name: string | null) => void;
  sfx: (name: string) => void;
  /** the last page: names and thanks, over the morning */
  credits: () => Promise<void>;
  toast: (s: string) => void;
  shake: () => void;
  flash: (color?: number) => void;
}
/** what `camp` answers when the party would like another time of day */
export const WAIT_HERE = -2;
export type Script = (c: Ctx) => Promise<void>;
