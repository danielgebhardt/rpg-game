/** Time and the event stream to Godot. Everything waits on `tick`, never on real timers. */
let now = 0;
/** where the current tick will end: a step begun part-way through it is that much shorter on screen */
let target = 0;
let seq = 0;
let timers: { at: number; n: number; f: () => void }[] = [];
let out: unknown[] = [];
let nextId = 1;
let waiting = new Map<number, (v: unknown) => void>();

export const clock = () => now;
export const lag = () => Math.max(0, target - now);

export function after(ms: number, f: () => void) {
  const t = { at: now + ms, n: seq++, f };
  timers.push(t);
  return t;
}
export const cancel = (t: object) => {
  timers = timers.filter((x) => x !== t);
};
export const sleep = (ms: number) => new Promise<void>((r) => after(ms, r));

export function advance(ms: number) {
  target = now + ms;
  for (;;) {
    let best: (typeof timers)[number] | null = null;
    for (const t of timers) if (t.at <= target && (!best || t.at < best.at || (t.at === best.at && t.n < best.n))) best = t;
    if (!best) break;
    cancel(best);
    now = Math.max(now, best.at);
    best.f();
  }
  now = target;
}

export const emit = (e: { t: string } & Record<string, unknown>) => void out.push(e);

/** Send an event Godot answers with DS.reply. */
export function request<T>(e: { t: string } & Record<string, unknown>): Promise<T> {
  const id = nextId++;
  out.push({ ...e, id });
  return new Promise((r) => waiting.set(id, r as (v: unknown) => void));
}
export function reply(id: number, v: unknown) {
  const f = waiting.get(id);
  waiting.delete(id);
  f?.(v);
  return !!f;
}
export function drain() {
  const o = out;
  out = [];
  return o;
}
/** A new game, a load or the title: whatever was waiting belongs to a world that is gone. */
export function reset() {
  timers = [];
  waiting = new Map();
  out = [];
}
