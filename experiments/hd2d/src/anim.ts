/** Time in the game: tweens and waits that run on the frame clock (so a hidden tab pauses them). */
export type Ease = (t: number) => number;
export const linear: Ease = (t) => t;
export const outQuad: Ease = (t) => 1 - (1 - t) * (1 - t);
export const inQuad: Ease = (t) => t * t;
export const inOut: Ease = (t) => t * t * (3 - 2 * t);
export const outBack: Ease = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

interface Tw {
  t: number;
  ms: number;
  f: (k: number) => void;
  ease: Ease;
  done: () => void;
  dead?: boolean;
}

export class Anim {
  private list: Tw[] = [];
  /** ms since this clock began */
  now = 0;
  run(ms: number, f: (k: number) => void, ease: Ease = linear): Promise<void> {
    return new Promise((done) => this.list.push({ t: 0, ms: Math.max(1, ms), f, ease, done }));
  }
  wait(ms: number) {
    return this.run(ms, () => {});
  }
  /** something is on its way */
  get busy() {
    return this.list.length > 0;
  }
  tick(dtMs: number) {
    this.now += dtMs;
    // tweens started by a tween's end begin next frame
    for (const w of [...this.list]) {
      w.t += dtMs;
      const k = Math.min(1, w.t / w.ms);
      w.f(w.ease(k));
      if (k >= 1) {
        w.dead = true;
        w.done();
      }
    }
    this.list = this.list.filter((w) => !w.dead);
  }
  clear() {
    this.list = [];
  }
}
