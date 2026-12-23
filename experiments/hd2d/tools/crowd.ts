/** Villagers who stand in the way: the party goes round them, or they step aside where there is no way round. npx tsx tools/crowd.ts */
import { open } from './lib';
const g = await open();
const D = <T>(f: string) => g.page.evaluate(`(async () => { const h = __hd, w = h.world; ${f} })()`) as Promise<T>;
const ok = (c: unknown, m: string) => {
  console.log(c ? 'ok:' : 'FAIL:', m);
  if (!c) process.exitCode = 1;
};
const at = (x: number, y: number) => D(`h.ui.closeAll(); const st = h.newGame(); st.flags.push('met_elder'); Object.assign(st, { map: 'brindle', x: ${x}, y: ${y} }); h.setGame(st); await w.enter({ then: '-' }); h.ui.closeAll();
  globalThis.V = w.npcs.filter((n) => n.def.wander && n.spr.visible); for (const n of V) n.next = 1e12;
  globalThis.put = (n, x, y) => Object.assign(n, { x, y, px: x, py: y, homeX: x, homeY: y, next: 1e12 }); await D.step(6);`);
const walk = `for (let i = 0; i < 400 && !(w.at.x === X && w.at.y === Y && !w.at.moving); i++) await D.step(1); return [w.at.x, w.at.y, !!h.ui.busy]`;
try {
  await D(`h.stop(); window.__noEnc = true; h.title.close(); document.querySelectorAll('.title').forEach((e) => e.remove());`);
  const spots = [[14, 11, 7, 15], [14, 11, 22, 11], [14, 11, 14, 18]];
  for (const [x, y, X, Y] of spots) {
    await at(x, y);
    const r = await D<number[]>(`const X = ${X}, Y = ${Y}; w.tapAt(X, Y); await D.step(3); const p = w.path[2]; if (!p) return ['no path']; put(V[0], p.x, p.y); ${walk}`);
    ok(r[0] === X && r[1] === Y, `someone walks into the way to ${X},${Y}: arrived at ${r}`);
  }
  for (const [x, y, X, Y] of spots) {
    await at(x, y);
    const r = await D<number[]>(`const X = ${X}, Y = ${Y}; w.tapAt(X, Y); const lane = new Set([w.at, ...w.path].map((p) => p.x + ',' + p.y)); const was = w.passable; w.passable = (x, y) => lane.has(x + ',' + y) && was(x, y);
      const p = w.path[3]; put(V[0], p.x, p.y); const q = w.path[4]; if (q && V[1]) put(V[1], q.x, q.y); w.path = []; w.tapAt(X, Y); try { ${walk} } finally { w.passable = was; }`);
    ok(r[0] === X && r[1] === Y, `a one-wide way with two people in it, to ${X},${Y}: arrived at ${r}`);
  }
  await at(14, 11);
  ok(await D(`V[0].next = 0; w.tapAt(V[0].x, V[0].y); for (let i = 0; i < 600 && !h.ui.busy; i++) await D.step(1); return h.ui.busy`), 'walking up to a strolling villager starts the talk');
  await at(14, 11);
  const r = await D<number[]>(`put(V[0], 15, 11); w.keys.add('d'); await D.step(30); w.keys.clear(); return [w.at.x, w.at.y]`);
  ok(r[0] > 15, `pushing against a villager gets past: ${r}`);
  ok(!g.errors?.length, `no page errors ${g.errors ?? ''}`);
} finally {
  await g.close();
}
