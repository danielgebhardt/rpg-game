/** Helpers for the plays of the optional content: start from a ready-made chapter, sweep a map for everything that can be touched, shop, rest, save. */
import { MAPS } from '../core/data/maps';
import { chapter } from './lib';

/** every way onto each map: where warps, exits and scripts put the party */
const ways: Record<string, [number, number, string][]> = {};
for (const m of Object.values(MAPS)) {
  for (const w of m.warps) (ways[w.to] ??= []).push([w.tx, w.ty, w.dir ?? 'up']);
  if (m.exit) (ways[m.exit.to] ??= []).push([m.exit.tx, m.exit.ty, 'down']);
}

export const sideDriver = `
Object.assign(D, {
  ways: ${JSON.stringify(ways)},
  wear: 0.05, picks: [], last: false, ran: [], fought: [],
  /** a game as the player has it at the start of chapter n, put down anywhere; 'more' goes over the state */
  async chapter(n, map, x, y, flags = [], more = {}) {
    const h = window.__hd;
    h.stop(); h.battle.speed = 4; window.__noEnc = true; h.stage.autoQuality = false;
    if (h.title.on) h.title.close();
    h.ui.closeAll();
    document.querySelectorAll('.title').forEach((e) => e.remove());
    if (h.world.active) h.world.leaveStage();
    const { st } = h.chapterStart(n);
    st.flags = [...new Set([...st.flags, ...flags])];
    const { level, inv, ...rest } = more;
    if (level) for (const p of st.party) p.level = level;
    Object.assign(st, rest, { map, x, y });
    Object.assign(st.inv, inv);
    h.healAll(st);
    h.setGame(st);
    D.watch();
    void h.world.enter({ then: '-' });
    await D.settle();
  },
  /** keep a list of the scripts run and the fights fought */
  watch() {
    const h = window.__hd;
    if (D.wrapped) return;
    D.wrapped = true;
    const run = h.world.runScript.bind(h.world); h.world.runScript = (id) => (D.ran.push(id), run(id));
    const fight = h.battle.fight.bind(h.battle); h.battle.fight = (r) => (D.fought.push(r.troop), fight(r));
  },
  /** the rows of the list now open, top list last */
  rows: () => [...document.querySelectorAll('.list:not(.stale) .row')].filter((r) => !r.closest('.leaving')),
  /** play the poke of the main tests, with answers by name, foes worn down, and 'last' for saying no to everything */
  poke() {
    const h = window.__hd;
    if (!h.ui.busy) return;
    const label = (r) => (r.querySelector('.row-label') ?? r).textContent;
    if (h.battle.on) {
      if (D.wear) for (const e of h.battle.b?.enemies ?? []) if (e.hp > 0) { e.hp = Math.max(Math.min(e.hp, 40), Math.round(e.hp - e.mhp * D.wear)); if (e.shell) e.shell = 1; }
      if (D.strong) for (const u of h.battle.b?.heroes ?? []) if (u.hp > 0) u.hp = u.mhp;
      return void h.ui.key('ok');
    }
    if (document.querySelector('.screen:not(.leaving)')) return void h.ui.key('cancel');
    const rows = D.rows();
    if (rows.length) {
      const at = rows.findIndex((r) => r.classList.contains('sel'));
      const end = rows.length - 1;
      let w = D.picks.length ? rows.findIndex((r) => label(r).includes(D.picks[0])) : -1;
      D.menus.push(rows.map((r) => r.textContent).join(' | '));
      if (w >= 0) D.picks.shift();
      else w = D.last || /^(Leave|Stay here)/.test(label(rows[end])) ? end : 0;
      for (let i = at; i !== w; i += Math.sign(w - at)) h.ui.key(w > at ? 'down' : 'up');
      return void h.ui.key('ok');
    }
    h.ui.key('ok');
  },
  /** can the party walk next to a tile (or across a counter from it) from where it stands */
  canReach(tx, ty) {
    const w = window.__hd.world; const seen = new Set(); const q = [[w.at.x, w.at.y]]; seen.add(q[0].join());
    const body = w.npcAt(tx, ty)?.body ?? [{ x: tx, y: ty }];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const [a, b] = [x + dx, y + dy];
        if (body.some((c) => c.x === a && c.y === b)) return true;
        if (w.cell(a, b)?.obj === 'counter' && a + dx === tx && b + dy === ty) return true;
        if (seen.has(a + ',' + b) || !w.passable(a, b) || w.warpAt(a, b)) continue;
        seen.add(a + ',' + b); q.push([a, b]);
      }
    }
    return false;
  },
  /** go up to every person, chest and thing to look at on a map and use it, saying no to every question. Says what could not be. */
  async sweep(map, o = {}) {
    const h = window.__hd; const w = h.world;
    const kept = JSON.stringify(h.game());
    const bad = []; let n = 0; const shut = [];
    D.last = true;
    const put = async (way) => {
      const st = JSON.parse(kept);
      Object.assign(st, { map, x: way[0], y: way[1], dir: way[2], sailing: false });
      h.setGame(st);
      if (w.active) w.leaveStage();
      void w.enter({ then: '-' });
      await D.settle();
    };
    const ways = o.at ? [o.at] : D.ways[map] ?? [[h.game().x, h.game().y, 'up']];
    await put(ways[0]);
    const things = [
      ...w.npcs.filter((p) => p.spr.visible && (!p.mon || o.mon)).map((p) => ['npc', p.def.id, () => { const q = w.npcs.find((r) => r.def.id === p.def.id); return [q.x, q.y]; }]),
      ...w.map.chests.map((c) => ['chest', c.id, () => [c.x, c.y]]),
      // a gate that stands open has nothing left to look at
      ...(w.map.objects ?? []).filter((c) => w.blocked(c.x, c.y)).map((c) => ['thing', c.script, () => [c.x, c.y]]),
    ].filter((t) => !(o.skip ?? []).includes(t[1]));
    for (const [kind, id, at] of things) {
      if (w.at.map !== map) await put(ways[0]);
      let ok = D.canReach(...at());
      for (let i = 0; !ok && i < ways.length; i++) { await put(ways[i]); ok = D.canReach(...at()); }
      if (!ok) { shut.push(id); continue; }
      const before = D.ran.length; let spoke = false; const t0 = performance.now();
      let taps = 0;
      while (!spoke) {
        if (D.idle()) { if (++taps > 25 || performance.now() - t0 > 14000) break; w.tapAt(...at()); }
        await D.step(1);
        if (h.ui.busy && !w.at.moving) spoke = true;
        if (D.ran.length > before && D.idle()) break;
      }
      await D.settle();
      n++;
      if (!spoke) bad.push((D.ran.length > before ? 'silent ' : 'NOTHING ') + kind + ' ' + id);
      if (kind === 'chest' && !D.flags().includes('chest:' + id)) bad.push('SHUT chest ' + id);
    }
    D.last = false;
    h.setGame(JSON.parse(kept));
    D.swept = (D.swept ?? []).concat(map + ': ' + n + (bad.length ? ', ' + bad.join('; ') : '') + (shut.length ? ' (out of reach here: ' + shut + ')' : ''));
    return bad.filter((b) => !b.startsWith('silent'));
  },
  async sweeps(...maps) { const out = []; for (const m of maps) out.push(...(await D.sweep(m)).map((b) => m + ' ' + b)); if (out.length) throw new Error(out.join('; ')); },
  /** wait for a row by name */
  async row(l, ms = 9000) {
    const t0 = performance.now(); let r;
    // the row with just that name, else the last one with it in ("Sell", not "Sell old gear")
    const name = (q) => (q.querySelector('.row-label') ?? q).textContent;
    const find = () => { const all = D.rows().reverse(); return all.find((q) => name(q) === l) ?? all.find((q) => name(q).includes(l)); };
    while (!(r = find())) {
      if (performance.now() - t0 > ms) throw new Error('no row ' + l + ': ' + D.rows().map((e) => e.textContent));
      await D.step(1); await new Promise((q) => setTimeout(q, 10));
    }
    return r;
  },
  /** from the main menu: a hero's page, on one of its tabs */
  async hero(name, tab) {
    const find = () => [...document.querySelectorAll('.screen .party .row')].find((r) => !r.closest('.leaving') && r.textContent.includes(name));
    await D.found(find, name);
    if (tab) await D.tab(tab);
  },
  async tab(name) {
    const find = () => [...document.querySelectorAll('.screen .tab')].find((t) => !t.closest('.leaving') && t.textContent.startsWith(name));
    await D.found(find, name);
  },
  async found(find, name) {
    const t0 = performance.now();
    while (!find()) { await D.step(1); await new Promise((q) => setTimeout(q, 10)); if (performance.now() - t0 > 9000) throw new Error('no ' + name); }
    find().click(); await D.step(3);
  },
  /** the answer that buys or sells just one: gear's only answer, or ×1 of a list of amounts */
  async one(l) {
    await Promise.race([D.row(l), D.row('×1')]);
    const name = (q) => q.querySelector('.row-label').textContent;
    // "Buy" alone means into the bag, not onto a hero
    return (l === 'Buy' && D.rows().find((q) => name(q).includes('keep in bag'))) || D.rows().find((q) => name(q).includes(l) || name(q) === '×1');
  },
  /** talk until a list or page opens, and stop there */
  async until(sel, x, y) {
    const h = window.__hd; const t0 = performance.now();
    while (!document.querySelector(sel)) {
      if (performance.now() - t0 > 15000) throw new Error('never saw ' + sel);
      if (h.ui.busy) { h.ui.key('ok'); await new Promise((r) => setTimeout(r, 15)); }
      else if (D.idle() && x !== undefined) h.world.tapAt(x, y);
      await D.step(1);
    }
  },
  /** at a shopkeeper: buys by name and wears it if offered ('' keeps it), sells one thing, leaves. Gold must add up. */
  async trade(x, y, buys = [], sell) {
    const h = window.__hd; const st = h.game(); const g0 = st.gold; let spent = 0; let got = 0;
    await D.until('.screen .menu-grid', x, y);
    const back = async () => { document.querySelector('.screen .head .iconbtn').click(); await D.step(2); };
    const num = (s) => +s.replace(/[^0-9]/g, '');
    if (buys.length) await D.pick('Buy');
    for (const [name, who] of buys) {
      const r = await D.row(name);
      if (r.classList.contains('off')) throw new Error(name + ' costs too much');
      const g = st.gold;
      await D.pick(name);
      const b = await D.one(who ? 'Buy for ' + who : 'Buy');
      b.click();
      for (let i = 0; i < 60 && st.gold === g; i++) await D.step(1);
      if (st.gold >= g) throw new Error('did not pay for ' + name);
      spent += g - st.gold;
      
    }
    if (buys.length) { await D.step(2); await D.row(buys[0][0]); await back(); }
    if (sell) {
      await D.pick('Sell');
      const shown = () => [...document.querySelectorAll('.screen .row-label')].some((e) => e.textContent.includes(sell));
      while (!document.querySelector('.screen .tabs')) await D.step(1);
      for (let i = 0; i < 4 && !shown(); i++) { document.querySelectorAll('.screen .tab')[i].click(); await D.step(3); }
      await D.pick(sell);
      const g = st.gold; (await D.one('Sell for')).click();
      for (let i = 0; i < 60 && st.gold === g; i++) await D.step(1);
      got = st.gold - g; if (got <= 0) throw new Error('sold for nothing');
      await D.step(3); await back();
    }
    await D.pick('Leave');
    await D.settle();
    if (st.gold !== g0 - spent + got) throw new Error('gold does not add up');
    return { spent, got };
  },
  /** a night at an inn, hurt and tired first */
  async sleep(x, y) {
    const st = window.__hd.game(); for (const p of st.party) { p.hp = 1; p.mp = 0; } st.party[st.party.length - 1].hp = 0;
    const g = st.gold; D.picks = ['Yes']; await D.use(x, y);
    if (!st.party.every((p) => p.hp > 1 && p.mp > 0)) throw new Error('not rested');
    return g - st.gold;
  },
  /** save from the field menu, throw the game away, and take it up again from the title's Continue */
  async saveLoad() {
    const h = window.__hd;
    void h.world.openMenu(); await D.pick('Save');
    await D.step(4); h.ui.key('cancel'); await D.settle();
    const clean = () => { const { playtime, savedAt, ...s } = h.game(); return JSON.stringify(s); };
    const was = clean(); const at = JSON.stringify([h.world.at.map, h.world.at.x, h.world.at.y]);
    if (!Object.keys(localStorage).every((k) => k.startsWith('dawnshard.'))) throw new Error('foreign save keys ' + Object.keys(localStorage));
    sessionStorage.setItem('side', JSON.stringify([was, at]));
  },
  /** after a reload of the page: Continue, and compare */
  async resumed() {
    D.watch();
    const h = window.__hd; const [was, at] = JSON.parse(sessionStorage.getItem('side'));
    h.stop(); h.battle.speed = 4; window.__noEnc = true; h.stage.autoQuality = false;
    const t0 = performance.now();
    while (!h.world.active) {
      if (performance.now() - t0 > 20000) throw new Error('Continue did not open the game: ' + D.rows().map((r) => r.textContent));
      await D.step(2); await new Promise((r) => setTimeout(r, 30));
      const c = D.rows().find((r) => r.textContent.startsWith('Continue'));
      if (c) c.click(); else if (h.ui.busy) h.ui.key('ok');
    }
    await D.settle();
    const { playtime, savedAt, ...s } = h.game(); const now = JSON.stringify(s);
    if (JSON.stringify([h.world.at.map, h.world.at.x, h.world.at.y]) !== at) throw new Error('woke at ' + JSON.stringify(h.world.at) + ', not ' + at);
    if (now !== was) { let i = 0; while (now[i] === was[i]) i++; throw new Error('state changed: ' + was.slice(i - 60, i + 60) + ' > ' + now.slice(i - 60, i + 60)); }
    return true;
  },
});
`;

export interface Side {
  /** driver code, then what must hold */
  t: (name: string, body: string, truth?: string) => Promise<void>;
  /** save by the menu, reload the page, Continue */
  saveLoad: () => Promise<void>;
  shot: (name: string) => Promise<void>;
}

export function side(name: string, run: (s: Side) => Promise<void>) {
  const out = process.argv[2] ?? '/tmp/s';
  const swept: string[] = [];
  return chapter(name, async (t0, g) => {
    await g.page.evaluate(sideDriver);
    const t: Side['t'] = (what, body, truth) => t0(what, `D.last = false; D.picks = []; D.wear = 0.05; D.ran.length = 0; D.fought.length = 0; ${body}`, truth);
    await run({
      t,
      async saveLoad() {
        await t('save from the menu', 'await D.saveLoad()');
        swept.push(...((await g.page.evaluate('D.swept ?? []')) as string[]));
        await g.page.reload();
        await g.page.waitForFunction(() => !!(window as unknown as { __hd: unknown }).__hd);
        await g.page.evaluate(sideDriver);
        await t('Continue after a reload, everything as it was', 'await D.resumed()');
      },
      shot: (n) => g.shot(`${out}/${name}-${n}.png`),
    });
    swept.push(...((await g.page.evaluate('D.swept ?? []')) as string[]));
    for (const s of swept) console.log('   ', s);
  });
}
