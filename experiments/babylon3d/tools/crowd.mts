/** Taps about in a busy town and says which walks never arrive: people stroll all the time and one is put on the path. */
import { launch } from './browser.mts';
const b = await launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('pageerror', (e: Error) => console.log('ERROR', e.stack?.slice(0, 500)));
await p.addInitScript('window.__name=(f)=>f');
await p.goto(`http://localhost:5199/index.html?manual=1&map=${process.argv[2] ?? 'brindle'}&x=15&y=14&ch=2`);
const run = (ms: number) => p.evaluate(async (ms: number) => { const e = (window as any).__eng; for (let t = 0; t < ms; t += 25) { e.advance(25); await new Promise<void>((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); }); } }, ms);
for (let i = 0; i < 200; i++) { await run(50); if (await p.evaluate(() => (window as any).__rpg.world?.live && !(window as any).__rpg.world.loading)) break; await p.waitForTimeout(80); }
await run(500);
let ok = 0, n = 0;
for (let k = 0; k < 24; k++) {
  const goal = await p.evaluate((k: number) => {
    const w = (window as any).__rpg.world;
    const free: any[] = [];
    for (let y = 1; y < w.place.H - 1; y++) for (let x = 1; x < w.place.W - 1; x++) if (!w.blocked(x, y) && !w.warpAt(x, y)) free.push({ x, y });
    const g = free[(k * 7919 + 13) % free.length];
    w.tapTile(g.x, g.y);
    const c = w.path[Math.floor(w.path.length / 2)];
    const s = w.npcs.find((q: any) => q.def.wander && q.t < 0);
    if (!w.path.length) return null;
    // now somebody stands in the middle of it
    if (c && s && w.path.length > 4) { s.x = c.x; s.y = c.y; s.home = { ...c }; s.a.root.position.x = c.x; s.a.root.position.z = -c.y; }
    return { ...g, len: w.path.length };
  }, k);
  if (!goal) continue;
  n++;
  let t = 0, at: any;
  for (; t < 20000; t += 400) { await run(400); at = await p.evaluate(() => { const w = (window as any).__rpg.world; return { x: w.player.x, y: w.player.y, go: w.moving || w.path.length > 0, busy: w.busy, map: w.map.id }; }); if (!at.go) break; }
  if (at.x === goal.x && at.y === goal.y) ok++;
  else console.log('missed', JSON.stringify(goal), JSON.stringify(at), t);
  if (at.busy) { for (let i = 0; i < 20; i++) { await p.keyboard.press('z'); await run(300); } }
}
console.log(`${ok} of ${n} walks arrived`);
await b.close();
