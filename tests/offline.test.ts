/** The service worker, run against a make-believe browser: what of the HD-2D page is stored after a download fails, and after the browser's own memory is stale. */
import { expect, it } from 'vitest';
import { runInNewContext } from 'node:vm';
import { serviceWorker, withGamePages } from '../scripts/lib/webapp';

const BASE = 'https://x.test/game/';
const HD = `${BASE}experiments/hd2d/`;
const FILES = ['index.html', 'assets/a-12345678.js', 'assets/b-12345678.css', 'worker-abcdefgh.js'];

function browser() {
  const store = new Map<string, Map<string, string>>();
  const net = { down: new Set<string>(), offline: false, stale: new Map<string, string>() };
  const res = (body: string, ok = true) => ({ ok, body, headers: { get: () => 'text/html' }, clone: () => res(body, ok) });
  const key = (k: string | { url: string }) => (typeof k === 'string' ? k : k.url);
  const get = async (r: string | { url: string; cache?: string }, o: { cache?: string } = {}) => {
    const url = key(r);
    if (net.offline || net.down.has(url)) throw new Error('net');
    const cache = o.cache ?? (typeof r === 'string' ? undefined : r.cache);
    return res((!cache && net.stale.get(url)) || `new ${url}`);
  };
  const open = async (n: string) => {
    const m = store.get(n) ?? store.set(n, new Map()).get(n)!;
    return {
      addAll: async (l: { url: string }[]) => {
        const all = await Promise.all(l.map((r) => get(r)));
        l.forEach((r, i) => m.set(r.url, all[i].body));
      },
      put: async (k: string | { url: string }, r: { body: string }) => void m.set(key(k), r.body),
      match: async (k: string | { url: string }) => (m.has(key(k)) ? res(m.get(key(k))!) : undefined),
    };
  };
  const caches = {
    open, has: async (n: string) => store.has(n), delete: async (n: string) => store.delete(n), keys: async () => [...store.keys()],
    match: async (k: { url: string }) => { for (const m of store.values()) if (m.has(k.url)) return res(m.get(k.url)!); },
  };
  class Request { cache?: string; constructor(public url: string, o: { cache?: string } = {}) { this.cache = o.cache; } }
  const start = (version: string) => {
    const on: Record<string, (e: object) => void> = {};
    const self = { registration: { scope: BASE }, addEventListener: (t: string, f: (e: object) => void) => void (on[t] = f), skipWaiting() {}, clients: { claim() {} } };
    runInNewContext(withGamePages(serviceWorker(version, ['index.html']), { hd2d: FILES }), { self, caches, fetch: get, Request, URL, location: { origin: 'https://x.test' }, setTimeout, Response: { error: () => res('', false) } });
    const fire = async (type: string, more: object = {}) => {
      const wait: Promise<unknown>[] = [];
      let answer: Promise<{ body: string }> | undefined;
      on[type]({ waitUntil: (p: Promise<unknown>) => wait.push(p), respondWith: (p: Promise<{ body: string }>) => (answer = p), ...more });
      const got = await answer?.catch(() => undefined);
      await Promise.all(wait);
      return got?.body;
    };
    return { install: async () => (await fire('install'), await fire('activate')), open: (url: string, mode = 'cors') => fire('fetch', { request: { method: 'GET', url, mode } }) };
  };
  return { net, start };
}
const missing = async (w: { open: (u: string) => Promise<string | undefined> }) => {
  const got = await Promise.all(FILES.slice(1).map((f) => w.open(HD + f)));
  return got.filter((g) => !g).length;
};

it('a page that was only half stored is completed at the next update, or when it is opened', async () => {
  for (const how of ['update', 'opened']) {
    const { net, start } = browser();
    net.down.add(HD + FILES[1]);
    let w = start('one');
    await w.install();
    net.down.clear();
    if (how === 'update') await (w = start('two')).install();
    else await w.open(HD, 'navigate');
    net.offline = true;
    expect(await missing(w), how).toBe(0);
    expect(await w.open(HD, 'navigate'), how).toBe(`new ${HD}`);
  }
});
it('start pages come from the server, not from the browser\'s ten-minute memory', async () => {
  const { net, start } = browser();
  for (const u of [BASE, HD]) net.stale.set(u, 'old');
  const w = start('one');
  await w.install();
  net.offline = true;
  expect([await w.open(BASE, 'navigate'), await w.open(HD, 'navigate')]).toEqual([`new ${BASE}`, `new ${HD}`]);
});
