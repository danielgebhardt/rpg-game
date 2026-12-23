/** Every ready-made chapter start opens, plays its opening scene and lets the party walk. npx tsx tools/starts.ts <out-dir> */
import { open } from './lib';
const out = process.argv[2] ?? '/tmp/s';
const g = await open();
const ok = (c: unknown, m: string) => {
  console.log(c ? 'ok:' : 'FAIL:', m);
  if (!c) process.exitCode = 1;
};
const D = <T>(f: string) => g.page.evaluate(`(async () => { const h = __hd; ${f} })()`) as Promise<T>;
await g.shot(`${out}/start0.png`);
await D(`h.ui.closeAll(); h.stop(); window.__noEnc = true; h.battle.speed = 4; h.title.close(); document.querySelectorAll('.title').forEach((e) => e.remove())`);
const last = await D<number>('return h.chapters');
ok(last === (process.env.CH10 === 'closed' ? 9 : 10), `${last} chapters to start from`);
for (let n = 2; n <= last; n++) {
  const r = await D<{ map: string; walked: boolean; flags: string[]; party: string }>(`const s = h.chapterStart(${n}); h.setGame(s.st); await h.world.enter({ then: s.then }); await D.settle(60000);
    const w = h.world; const a = { ...w.at }; let walked = false;
    for (const d of ['up', 'down', 'left', 'right']) { if (w.at.map === a.map && w.tryStep(d)) { walked = true; await D.step(12); break; } }
    await D.settle(); const st = h.game(); return { map: a.map, walked, flags: st.flags.slice(-3), party: st.party.map((p) => p.id + p.level).join(' ') };`).catch((e) => ({ map: String(e).slice(0, 300), walked: false, flags: [], party: '' }));
  ok(r.walked, `chapter ${n}: ${JSON.stringify(r)}`);
  await g.shot(`${out}/start${n}.png`);
}
ok(!g.errors.length, `no page errors ${g.errors}`);
await g.close();
