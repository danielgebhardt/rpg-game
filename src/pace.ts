/**
 * How often to draw, for both looks and both games: about 60 pictures a second while something moves or a finger is on the screen,
 * and half that once nothing has moved for a moment (standing still, reading, choosing in a menu). Screens that could show 120 don't get them.
 */
export const LIVELY = 60;
export const EASY = 30;
/** ms without a move or a touch before it eases off */
export const REST = 600;
/** a picture may come this many ms early: screens don't keep exact time, and one at 90 a second keeps all of them rather than every other */
const EARLY = 6;

export class Pace {
  /** pictures a second at the moment */
  rate = LIVELY;
  private drawn = -Infinity;
  private stirred = -Infinity;
  private held = false;

  /** A touch or a key: full speed from the very next picture. */
  touch(t: number, held = this.held) {
    this.stirred = Math.max(this.stirred, t);
    this.held = held;
  }

  /** Is it time for another picture? `moving`: something is on its way on the screen. `most`: never more than this many a second. */
  due(t: number, moving: boolean, most = LIVELY): boolean {
    if (moving || this.held) this.stirred = Math.max(this.stirred, t);
    this.rate = Math.min(most, t - this.stirred > REST ? EASY : LIVELY);
    if (t - this.drawn < 1000 / this.rate - EARLY) return false;
    this.drawn = t;
    return true;
  }

  /** Listens for touches and keys anywhere on the page. */
  listen() {
    const on = (names: string[], held?: boolean) => {
      for (const n of names) window.addEventListener(n, () => this.touch(performance.now(), held), { capture: true, passive: true });
    };
    on(['pointerdown', 'touchstart'], true);
    on(['pointerup', 'pointercancel', 'touchend', 'touchcancel', 'blur'], false);
    on(['pointermove', 'keydown', 'keyup', 'wheel', 'resize']);
    return this;
  }
}
