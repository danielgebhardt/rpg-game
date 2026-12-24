/**
 * Lets the checks of The Long Noon play its 2D look too (`--2d`). They speak to the HD-2D page's test hooks and read its windows
 * from the document; this puts the same hooks over the Phaser scenes of src/noon/flat. Runs in the page, before anything else.
 */
const IN_PAGE = (fast: number) => {
  const w = window as any;
  // the page's clock runs faster, and frames come as quickly as they can be worked out
  const now = performance.now.bind(performance), later = window.setTimeout.bind(window), date = Date.now.bind(Date), t0 = date();
  performance.now = () => now() * fast;
  Date.now = () => t0 + (date() - t0) * fast;
  (window as any).setTimeout = (f: any, ms: number, ...a: any[]) => later(f, (ms || 0) / fast, ...a);
  window.requestAnimationFrame = (f) => later(() => f(performance.now()), w.__draw ? 16 : 4) as any;
  window.cancelAnimationFrame = (n) => clearTimeout(n);

  const raw: any = {};
  const lists: { ui: any; labels: string[]; at: number }[] = [];
  const on = (k: string) => !!raw.game?.scene?.isActive(k);
  const ui = () => (on('noondial') ? raw.battle?.ui : on('noonroam') ? raw.world?.ui : on('noontitle') ? raw.title?.ui : undefined);
  /** a scene, with a few names of its own added in front */
  const over = (o: any, more: Record<string, () => any>) => new Proxy(o ?? {}, {
    get: (t, k: string) => {
      if (k in more) return more[k]();
      const v = Reflect.get(t, k, t);
      return typeof v === 'function' ? v.bind(t) : v;
    },
    set: (t, k, v) => Reflect.set(t, k, v, t),
  });
  const cover: Record<string, () => any> = {
    ui: () => ({ get busy() { return !!ui()?.busy; } }),
    title: () => ({ on: on('noontitle') }),
    // a scene is one object for good, so what a check changes about it lasts
    battle: () => over(raw.game?.scene?.keys?.noondial, { on: () => on('noondial') }),
    world: () => over(raw.world, {
      active: () => on('noonroam'),
      cam: () => ({ zoom: raw.world?.cameras?.main?.zoom ?? 1 }),
      dio: () => ({ cells: raw.world.cells }),
      me: () => over(raw.world.me, { moving: () => raw.world.moving }),
      enter: () => () => raw.world.scene.restart({}),
    }),
  };
  w.__rpg = undefined;
  const hooks = new Proxy(raw, { get: (t, k: string) => (k in cover ? cover[k]() : t[k]) });
  // the page starts its hooks with an empty object: what it puts there afterwards goes through `raw`
  Object.defineProperty(w, '__rpg', { get: () => hooks, set: () => {} });

  w.__flat = {
    top: () => (ui()?.top === 'card' ? 'say' : ui()?.top) ?? (ui()?.busy ? 'choose' : ''),
    labels: () => lists.at(-1)?.labels ?? [],
    /** every word on the screen */
    words: () => ui()?.scene.children.list.filter((o: any) => o.type === 'BitmapText' && o.visible && o.text).map((o: any) => o.text.replaceAll('\n', ' ')).join(' | ') ?? '',
    at: () => lists.at(-1)?.at ?? -1,
    press: (label: string) => {
      const b = raw.battle;
      const id = ({ Auto: 'auto', 'All out': 'allout', Repeat: 'repeat', Duet: 'duet' } as Record<string, string>)[label];
      const u = ui();
      const m = u?.modals.at(-1);
      if (id && on('noondial')) {
        const r = b.buttons.find((q: any) => q.id === id)?.r;
        if (!r || !m) return false;
        m.tap(r.x + r.w / 2, r.y + r.h / 2);
        return true;
      }
      const texts = u?.modals.length ? u.objs.at(-1).filter((o: any) => o.type === 'BitmapText').map((o: any) => o.text) : [];
      // a list that was up before `choose` could be listened to is read off the screen; the cursor is still at its top
      const l = lists.at(-1) ?? { labels: texts as string[], at: 0 };
      const i = l?.labels.findIndex((s) => s.includes(label)) ?? -1;
      if (!m) return false;
      if (i < 0) {
        // tabs, the heroes over a page and the menu's first page are no list: tapped where they are drawn
        const word = u.scene.children.list.filter((o: any) => o.type === 'BitmapText' && o.visible && o.text.includes(label)).at(-1)?.getBounds();
        if (!word) return false;
        m.tap(word.centerX, word.centerY);
        return true;
      }
      if (!lists.length) for (let n = 0; n < i; n++) m.key('down');
      for (let n = 0; n < 60 && lists.length && l.at !== i; n++) m.key('down');
      m.key('ok');
      return true;
    },
  };
  const patched = new WeakSet();
  const watch = () => {
    const g = raw.game;
    const u = ui();
    const P = u && Object.getPrototypeOf(u);
    if (P && !patched.has(P)) {
      patched.add(P);
      const choose = P.choose;
      P.choose = function (rows: any[], o: any = {}) {
        const l = { ui: this, labels: rows.map((r) => (typeof r === 'string' ? r : r.label)), at: Math.max(0, Math.min(rows.length - 1, o.start ?? 0)) };
        lists.push(l);
        const p = choose.call(this, rows, { ...o, onMove: (i: number) => ((l.at = i), o.onMove?.(i)) });
        void p.then(() => lists.splice(lists.indexOf(l), 1));
        return p;
      };
    }
    if (g && !g.quick) {
      g.quick = true;
      const render = g.scene.render.bind(g.scene);
      g.scene.render = (r: unknown) => {
        if (w.__draw) render(r);
        else g.scene.isProcessing = false;
      };
    }
    // the opening screen has both games
    if (on('pick') && raw.pick && !raw.pick.gone) raw.pick.go(1);
    // All out never heals, so a tonic is drunk for it as a player would (without spending the turn)
    const b = on('noondial') && raw.battle?.b;
    for (const h of b && !b.over ? b.heroes : []) if (h.hp > 0 && h.hp < h.mhp * 0.4 && b.inv.tonic > 0) {
      h.hp = Math.min(h.mhp, h.hp + Math.round(Math.max(40, h.mhp * 0.4)));
      if (!--b.inv.tonic) delete b.inv.tonic;
    }
    later(watch, 2);
  };
  watch();
};
export const flatHooks = (fast: number) => `window.__name = (f) => f; localStorage.setItem('dawnshard.look.v1', '2d'); (${IN_PAGE.toString()})(${fast});`;
