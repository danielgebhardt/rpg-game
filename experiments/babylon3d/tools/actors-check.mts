/** Builds every hero, villager look and enemy, runs every act, recolours, flashes, fades and disposes it; reports errors and leftovers. */
import { launch } from './browser.mts';
const part = +(process.argv[2] ?? 0), parts = +(process.argv[3] ?? 1);
const b = await launch();
const p = await b.newPage({ viewport: { width: 64, height: 64 } });
p.on('pageerror', (e: any) => console.log('page error', e.stack));
await p.addInitScript('globalThis.__name = (f) => f');
await p.goto('http://localhost:5199/actors.html?list=hero:kael');
await p.waitForFunction(() => document.title === 'done', null, { timeout: 60000 });
const r: string[] = await p.evaluate(async ([part, parts]: number[]) => {
  const im = (u: string) => import(/* @vite-ignore */ u);
  const { actors } = await im('/src/actors.ts');
  const { scene, B } = await im('/src/engine.ts');
  const { advance } = await im('/src/clock.ts');
  const out: string[] = [];
  const { ENEMIES, LOOKS } = (window as any).__data;
  const acts = ['idle', 'walk', 'run', 'attack', 'attack2', 'cast', 'castLong', 'item', 'defend', 'hurt', 'cheer', 'talk', 'interact', 'sleep', 'ready', 'dodge', 'die', 'dead'];
  let list = ['h:kael', 'h:lyra', 'h:tobin', 'h:vex', ...Object.keys(LOOKS).map((k) => 'n:' + k), ...Object.keys(ENEMIES).map((k) => 'm:' + k)];
  list = list.filter((_, i) => i % parts === part);
  const count = () => [scene.meshes.length, scene.transformNodes.length, scene.skeletons.length, scene.animationGroups.length, scene.materials.length].join();
  for (const k of list) {
    const [t, id] = k.split(':');
    try {
      let last = '';
      for (let turn = 0; turn < 2; turn++) {
        const a = t === 'h' ? await actors.hero(id) : t === 'n' ? await actors.npc(id) : await actors.monster(id);
        for (const act of acts) {
          let done = false;
          const q = a.play(act).then(() => (done = true));
          const { ms, hit } = a.timing(act);
          if (!(ms > 100 && ms < 4000) || !(hit > 0 && hit < 1)) out.push(`${k} ${act} odd timing ${ms} ${hit}`);
          if (turn) { for (let i = 0; i < ms + 100; i += 90) advance(90); await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); if (!done) out.push(`${k} ${act} never finished`); void q; } else advance(30);
        }
        a.recolor(0xff0000); a.recolor(); a.flash(new B.Color3(1, 1, 1), 0.5); a.flash(null); a.fade(0.4); a.fade(1); a.turn(2, 200);
        for (const n of a.root.getChildTransformNodes(false)) if (!Number.isFinite(n.position.x + n.rotation.x + n.scaling.x)) { out.push(`${k} NaN at ${n.name}`); break; }
        if (!(a.height > 0.4 && a.height < 4) || !(a.radius > 0.1 && a.radius < 2.2)) out.push(`${k} odd size ${a.height} ${a.radius}`);
        a.dispose();
        const c = count();
        if (turn && c !== last) out.push(`${k} leaves things behind: ${last} -> ${c}`);
        last = c;
      }
    } catch (e) { out.push(`${k}: ${(e as Error).stack?.slice(0, 300)}`); }
  }
  out.push(`${list.length} checked`);
  return out;
}, [part, parts]);
console.log(r.join('\n'));
await b.close();
