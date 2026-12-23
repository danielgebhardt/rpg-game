/** Copying a save over from the main game: offered only when there is one, asks before replacing, and leaves the main game's save as it was.
 *  npx tsx tools/carry.ts [out-dir] [from chapter] */
import { open } from './lib';
const out = process.argv[2] ?? '/tmp/s';
const g = await open({ h: 800 });
const ok = (c: unknown, m: string) => {
  console.log(c ? 'ok:' : 'FAIL:', m);
  if (!c) process.exitCode = 1;
};
const D = <T>(f: string) => g.page.evaluate(`(async () => { const h = __hd; ${f} })()`) as Promise<T>;
const NAMES = ['save', 'autosave', 'settings'].map((k) => `dawnshard.${k}.v1`);
const mine = () => D<string>(`return JSON.stringify(${JSON.stringify(NAMES)}.map((k) => localStorage.getItem(k)))`);
const rows = () => D<string[]>(`return [...document.querySelectorAll('.title-menu .row')].map((r) => r.textContent)`);
const begin = async () => {
  await g.page.reload();
  await g.page.waitForFunction(() => (window as any).__hd);
  await D(`h.stop(); window.__noEnc = true; await D.step(12); h.ui.key('ok')`);
  await g.page.waitForSelector('.title-menu .row');
};
const saves = () => D<string>(`return JSON.stringify([h.loadGame('manual'), h.loadGame('auto')])`);

await begin();
ok(!(await rows()).some((r) => r.includes('main game')), 'not offered without a main game save');
await D(`localStorage.setItem('dawnshard.save.v1', '{"version":1,"party":[{"id":"nobody"}],"flags":[],"map":"brindle"}'); localStorage.setItem('dawnshard.autosave.v1', 'junk')`);
await begin();
ok(!(await rows()).some((r) => r.includes('main game')), 'not offered for a save it cannot read');

for (let n = Number(process.argv[3] ?? 2); n <= 9; n++) {
  // each chapter's start as the main game would have written it, with nothing here yet
  await D(`for (const k of Object.keys(localStorage)) localStorage.removeItem(k);
    const st = h.chapterStart(${n}).st; st.gold = 4321; st.savedAt = 5; localStorage.setItem('dawnshard.save.v1', JSON.stringify(st)); localStorage.setItem('dawnshard.settings.v1', '{"music":false}')`);
  const was = await mine();
  await begin();
  await D(`await D.pick('Copy my main game', 'Saved game'); const t0 = performance.now(); while (!h.world.active && performance.now() - t0 < 20000) { await D.step(1); await new Promise((r) => setTimeout(r, 5)); } await D.settle(60000)`);
  const r = await D<{ gold: number; map: string; want: string; party: string; wantParty: string }>(`const a = h.game(), b = h.chapterStart(${n}).st, f = (s) => s.party.map((p) => p.id + p.level + p.equip.weapon + (p.attuned?.id ?? '')).join(); return { gold: a.gold, map: a.map, want: b.map, party: f(a), wantParty: f(b) }`);
  ok(r.gold >= 4321 && r.map === r.want && r.party === r.wantParty, `chapter ${n}: carried on at ${r.map} with ${r.party}`);
  ok((await mine()) === was, `chapter ${n}: main save byte for byte as it was`);
}
await D(`const st = h.chapterStart(6).st; st.gold = 777; st.savedAt = 9; localStorage.setItem('dawnshard.autosave.v1', JSON.stringify(st))`);
const was = await mine();
const here = await saves();
await begin();
await g.shot(`${out}/carry1.png`);
await D(`await D.pick('Copy my main game')`);
await g.page.waitForTimeout(300);
await g.shot(`${out}/carry2.png`);
await D(`await D.pick('Autosave'); for (let i = 0; i < 40 && ![...document.querySelectorAll('.row')].some((r) => !r.closest('.leaving') && r.textContent === 'No'); i++) { h.ui.key('ok'); await new Promise((r) => setTimeout(r, 60)); }`);
await g.page.waitForTimeout(300);
await g.shot(`${out}/carry3.png`);
await D(`await D.pick('No')`);
await g.page.waitForSelector('.title-menu .row');
ok((await saves()) === here, 'No leaves the save here alone');
await D(`await D.pick('Copy my main game', 'Autosave'); for (let i = 0; i < 40 && ![...document.querySelectorAll('.row')].some((r) => !r.closest('.leaving') && r.textContent === 'Yes'); i++) { h.ui.key('ok'); await new Promise((r) => setTimeout(r, 60)); } await D.pick('Yes'); const t0 = performance.now(); while (!h.world.active && performance.now() - t0 < 20000) { await D.step(1); await new Promise((r) => setTimeout(r, 5)); } await D.settle(60000)`);
ok(await D(`return h.game().gold === 777 && h.loadGame('manual').gold === 777`), 'Yes replaces it');
ok((await mine()) === was, 'main saves byte for byte as they were');
ok(!g.errors.length, `no page errors ${g.errors}`);
await g.close();
