/** Game time: tweens and waits that run off one clock, so everything pauses together and tests can step it. */
type Ease = (t: number) => number;
export const ease = {
  linear: (t: number) => t,
  in: (t: number) => t * t,
  out: (t: number) => 1 - (1 - t) * (1 - t),
  inOut: (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)),
  back: (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
};

interface Job {
  t: number;
  ms: number;
  ease: Ease;
  step?: (k: number) => void;
  done?: () => void;
}
const jobs = new Set<Job>();
const ticks = new Set<(dt: number, now: number) => void>();
export const clock = { now: 0, /** test hook: runs game time faster */ speed: 1 };

/** Advances game time by dt ms. */
export function advance(dt: number) {
  clock.now += dt;
  for (const j of [...jobs]) {
    if (!jobs.has(j)) continue;
    j.t += dt;
    const k = Math.min(1, j.t / j.ms);
    j.step?.(j.ease(k));
    if (k >= 1) {
      jobs.delete(j);
      j.done?.();
    }
  }
  for (const f of [...ticks]) f(dt, clock.now);
}

/** Calls `f` every frame until the returned function is called. */
export function onTick(f: (dt: number, now: number) => void) {
  ticks.add(f);
  return () => void ticks.delete(f);
}

/** Runs `step` with an eased 0..1 over `ms`; resolves at the end (also if `cancel` is called on it). */
export function tween(ms: number, step: (k: number) => void, e: Ease = ease.inOut): Promise<void> & { cancel(): void } {
  let cancel = () => {};
  const p = new Promise<void>((resolve) => {
    const j: Job = { t: 0, ms: Math.max(1, ms), ease: e, step, done: resolve };
    jobs.add(j);
    cancel = () => {
      jobs.delete(j);
      resolve();
    };
  });
  return Object.assign(p, { cancel });
}

export const wait = (ms: number) => tween(ms, () => {});
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** A small seeded random generator (the same map always grows the same trees). */
export function rng(seed: number | string) {
  let s = typeof seed === 'number' ? seed : [...seed].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7);
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
