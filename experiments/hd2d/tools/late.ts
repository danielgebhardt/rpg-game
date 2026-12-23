/** Helpers for the plays of the later chapters: start in the middle of the story, wear bosses down, pick answers. */
import { open } from './lib';

const MORE = `
Object.assign(D, {
  /** wear every foe down a little on each key press, so a boss still goes through its phases but not for long */
  wear: 0,
  /** answers to give to the next choices: a row whose label starts with the text is picked instead of the first */
  picks: [],
  fought: [],
  /** a game in the middle of the story: no title, straight onto a map */
  async begin(o) {
    const h = window.__hd;
    h.stop(); h.battle.speed = 4; window.__noEnc = true; h.stage.autoQuality = false;
    D.wear = o.wear ?? 0.045;
    const st = h.newGame();
    st.party = (o.party ?? ['kael', 'lyra', 'tobin', 'vex']).map((p) => h.newHero(p, o.level ?? 30));
    for (const p of st.party) if (o.gear?.[p.id]) p.equip = { weapon: o.gear[p.id][0], armor: o.gear[p.id][1], accessory: o.gear[p.id][2] ?? 'heartstone' };
    Object.assign(st, { map: o.map, x: o.x, y: o.y, dir: 'up', gold: 20000, flags: [...o.flags] }, o.st ?? {});
    h.healAll(st);
    h.setGame(st);
    if (h.title.on) { h.ui.closeAll(); h.title.close(); document.querySelectorAll('.title').forEach((e) => e.remove()); }
    const f0 = h.battle.fight.bind(h.battle);
    h.battle.fight = (r) => { D.fought.push(r.troop); return f0(r); };
    await h.world.enter({ then: '-' });
    await D.settle();
  },
  async warp(map, x, y, dir = 'up', then) {
    void window.__hd.world.warp(map, x, y, dir, then);
    await D.settle();
    return window.__hd.game().map;
  },
  async run(id) { void window.__hd.world.runScript(id); await D.settle(60000); },
  /** one key or joystick step */
  async walk(...dirs) {
    const w = window.__hd.world; const m = w.at.map;
    for (const d of dirs) { if (w.at.map !== m) break; w.tryStep(d); await D.settle(); }
  },
  has: (...f) => f.every((x) => D.flags().includes(x)),
  /** what is drawn on a tile now */
  tile: (x, y) => { const c = window.__hd.world.dio.cells[y][x]; return c.base + '/' + (c.obj ?? '') + (c.solid ? '#' : ''); },
  /** walk step by step round every trigger tile (the lit sand of the cove) */
  async sneak(tx, ty) {
    const w = window.__hd.world; const m0 = w.at.map;
    const bad = new Set(w.map.triggers.map((t) => t.x + ',' + t.y));
    const from = new Map([[w.at.x + ',' + w.at.y, null]]); const q = [[w.at.x, w.at.y]];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [d, dx, dy] of [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]]) {
        const k = (x + dx) + ',' + (y + dy);
        if (from.has(k) || bad.has(k) || w.blocked(x + dx, y + dy)) continue;
        from.set(k, [x + ',' + y, d]); q.push([x + dx, y + dy]);
      }
    }
    const way = [];
    for (let k = tx + ',' + ty; from.get(k); k = from.get(k)[0]) way.unshift(from.get(k)[1]);
    if (!way.length) throw new Error('no dark way to ' + tx + ',' + ty);
    for (const d of way) { if (w.at.map !== m0) break; w.tryStep(d); await D.settle(); }
    return way.length;
  },
});
{
  const go0 = D.go;
  D.go = (x, y, o = {}) => go0(x, y, { ms: 60000, ...o });
  D.poke = () => {
    const h = window.__hd;
    if (!h.ui.busy) return;
    if (D.wear && h.battle.on) for (const e of h.battle.b.enemies) if (e.hp > 0) { e.hp = Math.max(Math.min(e.hp, 40), Math.round(e.hp - e.mhp * D.wear)); if (e.shell) e.shell = 1; }
    if (D.picks.length) {
      const r = [...document.querySelectorAll('.row')].find((b) => !b.closest('.leaving') && b.textContent.startsWith(D.picks[0]));
      if (r) { D.picks.shift(); r.click(); return; }
    }
    if (D.strong && h.battle.on) for (const u of h.battle.b.heroes) if (u.hp > 0) u.hp = u.mhp;
    h.ui.key(document.querySelector('.screen') ? 'cancel' : 'ok');
  };
}
`;

export interface Play {
  g: Awaited<ReturnType<typeof open>>;
  ok: (c: unknown, m: string) => void;
  D: <T>(f: string) => Promise<T>;
  has: (...flags: string[]) => Promise<void>;
  shot: (n: string) => Promise<void>;
}
/** A checker, an evaluator, and the frame round a run. */
export async function play(name: string, f: (t: Play) => Promise<void>) {
  const out = process.argv[2] ?? '/tmp/s';
  const g = await open();
  const t0 = Date.now();
  const ok = (c: unknown, m: string) => {
    console.log(`${c ? 'ok:' : 'FAIL:'} ${m} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
    if (!c) process.exitCode = 1;
  };
  const D = <T>(s: string) => g.page.evaluate(`(async () => { ${s} })()`) as Promise<T>;
  const has = async (...flags: string[]) => {
    const no = await D<string[]>(`return ${JSON.stringify(flags)}.filter((f) => !D.has(f))`);
    ok(!no.length, no.length ? `missing ${no} at ${JSON.stringify(await D('return __hd.world.at'))}` : flags.join(', '));
  };
  const shot = (n: string) => g.shot(`${out}/${name}-${n}.png`);
  await g.page.evaluate(MORE);
  try {
    await f({ g, ok, D, has, shot });
  } catch (e) {
    ok(false, String(e).slice(0, 900));
    await shot('fail').catch(() => {});
  }
  console.log('fights:', (await D<string[]>('return D.fought').catch(() => [])).join(' '));
  ok(!g.errors.length, `page errors: ${g.errors.slice(0, 5).join('\n').slice(0, 2000)}`);
  await g.close();
}
