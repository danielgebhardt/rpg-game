/**
 * Battle Auto and Repeat, and the autosave, in a phone-sized Chromium.
 * Auto: one tap, everyone attacks every round until the battle is won. Repeat: after a round where
 * everyone defended, one tap makes everyone defend again. Autosave: a map change writes the autosave
 * slot; Continue loads it when there is no manual save, and offers both when the autosave is newer.
 * Usage: npm run build && npx tsx e2e/autobattle.ts
 */
import { phone, serve, sleep, tapGame } from './lib.ts';

const { url, close } = await serve();
const { browser, page, errors } = await phone();
const fail = (m: string) => {
  console.error('FAIL:', m);
  process.exitCode = 1;
};
const ok = (cond: boolean, good: string, bad: string) => (cond ? console.log('ok:', good) : fail(bad));
const ev = <T>(f: () => T) => page.evaluate(f);
const key = async (k: string, ms = 260) => {
  await page.keyboard.press(k);
  await sleep(ms);
};
const battleOn = () => ev(() => (window as any).__rpg.game.scene.isActive('battle'));
/** wait until the battle asks for a command */
const waitCommand = async () => {
  for (let i = 0; i < 100; i++) {
    const r = await ev(() => {
      const sc = (window as any).__rpg.game.scene.getScene('battle');
      return sc?.ui?.top === 'choose' && sc.activeHero >= 0;
    });
    if (r) return true;
    await sleep(150);
  }
  return false;
};
const rect = (name: 'autoRect' | 'repeatRect') => page.evaluate((n) => (window as any).__rpg.game.scene.getScene('battle')[n], name);
const visible = (name: 'autoBtn' | 'repeatBtn') => page.evaluate((n) => (window as any).__rpg.game.scene.getScene('battle')[n].visible, name);

try {
  await page.addInitScript(() => { (window as any).__name = (f: unknown) => f; });
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await ev(() => { const g = (window as any).__rpg.game; return [g.scale.gameSize.width, g.scale.gameSize.height]; });
  await tapGame(page, W / 2, H / 2);
  await sleep(500);
  await key('z', 800);
  await key('z');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  for (let i = 0; i < 12; i++) await key('z', 250);
  await ev(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    (window as any).__noEnc = true;
    s.flags.push('tut_tide');
    s.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 12));
  });

  // ---- Auto
  await ev(() => void (window as any).__rpg.world.battle('t1'));
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 5000 });
  ok(await waitCommand(), 'the first battle asks for a command', 'no command menu');
  ok((await visible('autoBtn')) && !(await visible('repeatBtn')), 'Auto is offered; Repeat waits for a first round', 'wrong round buttons in round 1');
  const a = await rect('autoRect');
  await tapGame(page, a.x + a.w / 2, a.y + a.h / 2);
  let rounds = 0;
  for (let i = 0; i < 200 && (await battleOn()); i++) {
    await sleep(200);
    rounds = await ev(() => (window as any).__rpg.game.scene.getScene('battle').b?.round ?? 0);
  }
  // the victory screen waits for a tap; give it one if it is still up
  for (let i = 0; i < 20 && (await battleOn()); i++) await key('z', 300);
  const won = await ev(() => (window as any).__rpg.game.scene.isActive('world'));
  ok(won && rounds >= 1, `Auto fought the battle through with no more input (${rounds} rounds)`, `Auto did not finish (rounds ${rounds}, world ${won})`);

  // ---- Repeat (after healing in the field: the new battle must show the healed HP, not the last battle's)
  await ev(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    for (const h of s.party) h.hp = Math.max(1, Math.floor(h.hp / 2));
  });
  await ev(() => void (window as any).__rpg.world.battle('f1'));
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 5000 });
  await waitCommand();
  // f1 is two slimes: Auto ends it; then heal everyone in the field
  const a1 = await rect('autoRect');
  await tapGame(page, a1.x + a1.w / 2, a1.y + a1.h / 2);
  for (let i = 0; i < 200 && (await battleOn()); i++) await sleep(200);
  for (let i = 0; i < 20 && (await battleOn()); i++) await key('z', 300);
  await ev(() => { const r = (window as any).__rpg; r.healAll(r.world.ctx().st); });
  await ev(() => void (window as any).__rpg.world.battle('t3'));
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 5000 });
  await waitCommand();
  const panel = await ev(() => {
    const sc = (window as any).__rpg.game.scene.getScene('battle');
    return sc.statusRows.map((r: any, i: number) => ({ shown: String(r.hp.text), real: `${sc.b.heroes[i].hp}/${sc.b.heroes[i].mhp}` }));
  });
  ok(panel.every((p: any) => p.shown === p.real && p.real.split('/')[0] === p.real.split('/')[1]), 'a new battle shows the HP healed in the field, not the last battle\'s', `party window: ${JSON.stringify(panel)}`);
  // everyone defends (4th command)
  for (let h = 0; h < 4; h++) {
    await waitCommand();
    await key('ArrowDown', 120);
    await key('ArrowDown', 120);
    await key('ArrowDown', 120);
    await key('z', 350);
  }
  ok(await waitCommand(), 'round 2 asks for a command', 'no command menu in round 2');
  ok(await visible('repeatBtn'), 'Repeat is offered after a round', 'no Repeat button in round 2');
  await ev(() => {
    const sc = (window as any).__rpg.game.scene.getScene('battle');
    const orig = sc.play.bind(sc);
    (window as any).__acts = null;
    sc.play = async (evs: any[]) => {
      (window as any).__acts ??= evs.filter((e) => e.t === 'act' && e.side === 'hero').map((e) => e.fx);
      return orig(evs);
    };
  });
  const r = await rect('repeatRect');
  await tapGame(page, r.x + r.w / 2, r.y + r.h / 2);
  for (let i = 0; i < 40 && !(await ev(() => (window as any).__acts)); i++) await sleep(150);
  const acts: string[] = (await ev(() => (window as any).__acts)) ?? [];
  ok(acts.length >= 3 && acts.every((f) => f === 'defend'), `Repeat made everyone defend again (${acts.join(', ')})`, `Repeat acts: ${JSON.stringify(acts)}`);
  // finish it on Auto
  await waitCommand();
  const a2 = await rect('autoRect');
  await tapGame(page, a2.x + a2.w / 2, a2.y + a2.h / 2);
  for (let i = 0; i < 200 && (await battleOn()); i++) await sleep(200);
  for (let i = 0; i < 20 && (await battleOn()); i++) await key('z', 300);

  // ---- autosave
  await ev(() => localStorage.removeItem('dawnshard.save.v1'));
  await ev(() => (window as any).__rpg.world.warp('inn', 5, 7, 'up'));
  await sleep(1500);
  const auto = await ev(() => JSON.parse(localStorage.getItem('dawnshard.autosave.v1') ?? 'null'));
  ok(auto?.map === 'inn' && auto.party?.length === 4, 'a map change wrote the autosave', `autosave: ${auto?.map}`);
  // no manual save: Continue loads the autosave
  await page.reload();
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  await tapGame(page, W / 2, H / 2);
  await sleep(600);
  await key('z', 1500); // Continue is preselected
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  ok((await ev(() => (window as any).__rpg.world.ctx().st.map)) === 'inn', 'Continue loads the autosave when there is no manual save', 'Continue did not load the autosave');
  // an older manual save: Continue offers both, and picks the one chosen
  await ev(() => {
    const st = JSON.parse(localStorage.getItem('dawnshard.autosave.v1')!);
    localStorage.setItem('dawnshard.save.v1', JSON.stringify({ ...st, map: 'brindle', x: 15, y: 18, savedAt: st.savedAt - 60000 }));
  });
  await page.reload();
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  await tapGame(page, W / 2, H / 2);
  await sleep(600);
  await key('z', 700); // Continue
  const asked = await ev(() => (window as any).__rpg.title.ui.top === 'choose');
  await key('ArrowUp', 300); // Saved game
  await key('z', 1500);
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  ok(asked && (await ev(() => (window as any).__rpg.world.ctx().st.map)) === 'brindle', 'with a newer autosave, Continue asks which and loads the saved game when picked', `asked ${asked}`);
  if (errors.length) fail(errors.join('; '));
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
