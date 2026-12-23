/**
 * Must be the first import. The build maps `localStorage`, `window` and `document` in the game's own code to these,
 * so it runs in Node too, and never touches the live game's saves (same web origin).
 */
const g = globalThis as unknown as Record<string, any>;

const PREFIX = 'godot.';
const mem = new Map<string, string>();
let real: Storage | null = null;
try {
  // Node 22+ has a stub localStorage that warns; only trust it where there is a window
  real = g['window'] && g['window']['localStorage'] ? g['window']['localStorage'] : null;
} catch {
  real = null;
}
g.DSStorage = {
  getItem(k: string) {
    try {
      if (real) return real.getItem(PREFIX + k);
    } catch {
      /* blocked */
    }
    return mem.get(k) ?? null;
  },
  setItem(k: string, v: string) {
    if (real) {
      try {
        real.setItem(PREFIX + k, v);
        return;
      } catch {
        real = null; // full or blocked: keep this session's saves in memory
      }
    }
    mem.set(k, String(v));
  },
  removeItem(k: string) {
    try {
      real?.removeItem(PREFIX + k);
    } catch {
      /* blocked */
    }
    mem.delete(k);
  },
};
g.DSWindow = g['window'] ?? { setInterval: () => 0, clearInterval() {} };
g.DSDocument = g['document'] ?? { hidden: false, addEventListener() {} };
export const inBrowser = !!g['document'];
