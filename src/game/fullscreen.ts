/** Full screen, for a computer's browser. On a phone the installed app already fills the screen. */
import { showKeys } from './keys';

/** What was last asked for: the browser takes a moment to follow, and may leave by itself (Esc, F11). */
let on = false;
if (typeof document !== 'undefined') document.addEventListener('fullscreenchange', () => (on = !!document.fullscreenElement));

export const canFullScreen = () => typeof document !== 'undefined' && !!document.fullscreenEnabled && showKeys();
export const fullScreen = () => on;
/** Has to be called from a tap or a key. */
export function toggleFullScreen() {
  on = !on;
  const done = on ? document.documentElement.requestFullscreen() : document.fullscreenElement ? document.exitFullscreen() : Promise.resolve();
  done.catch(() => (on = !!document.fullscreenElement));
}
