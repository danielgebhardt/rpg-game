/** The battle's clock: waits and tweens that run on scene time, so a hidden page or a hit-stop holds everything together. */
export type Ease = (t: number) => number;
export const EASE = {
  lin: (t: number) => t,
  in: (t: number) => t * t,
  out: (t: number) => 1 - (1 - t) * (1 - t),
  io: (t: number) => t * t * (3 - 2 * t),
  back: (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
};

interface Tween {
  o: Record<string, number>;
  from: Record<string, number> | null;
  to: Record<string, number>;
  ms: number;
  t: number;
  ease: Ease;
  done: () => void;
}

export class Timeline {
  /** ms of scene time */
  now = 0;
  speed = 1;
  private tweens: Tween[] = [];
  private waits: { at: number; done: () => void }[] = [];

  update(dt: number) {
    const ms = dt * 1000 * this.speed;
    this.now += ms;
    for (const w of this.waits.filter((w) => w.at <= this.now)) {
      this.waits.splice(this.waits.indexOf(w), 1);
      w.done();
    }
    for (const w of [...this.tweens]) {
      w.t += ms;
      if (w.t < 0) continue;
      w.from ??= Object.fromEntries(Object.keys(w.to).map((k) => [k, w.o[k]]));
      const u = w.ms <= 0 ? 1 : Math.min(1, w.t / w.ms);
      const e = w.ease(u);
      for (const k in w.to) w.o[k] = w.from[k] + (w.to[k] - w.from[k]) * e;
      if (u >= 1) {
        const i = this.tweens.indexOf(w);
        if (i >= 0) this.tweens.splice(i, 1);
        w.done();
      }
    }
  }

  wait(ms: number) {
    return new Promise<void>((done) => this.waits.push({ at: this.now + ms, done }));
  }

  /** Moves number fields of `o`; a newer tween of the same field takes over from an older one. */
  to<T extends object>(o: T, to: Partial<Record<keyof T, number>>, ms: number, ease: Ease = EASE.io, delay = 0) {
    const obj = o as unknown as Record<string, number>;
    for (const w of [...this.tweens])
      if (w.o === obj) {
        for (const k in to) delete w.to[k];
        if (!Object.keys(w.to).length) {
          this.tweens.splice(this.tweens.indexOf(w), 1);
          w.done();
        }
      }
    return new Promise<void>((done) => this.tweens.push({ o: obj, from: null, to: { ...to } as Record<string, number>, ms, t: -delay, ease, done }));
  }
}
