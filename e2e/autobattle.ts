/**
 * Battle Auto and Repeat, and the autosave, in a phone-sized Chromium.
 * Auto: one tap, everyone attacks every round until the battle is won. All out: the same with their strongest skills,
 * MP and all; a tap hands the choice back. Repeat: after a round where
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
/** still fighting: the card after a win isn't up yet */
const fightOn = () => ev(() => { const r = (window as any).__rpg.game.scene; return r.isActive('battle') && r.getScene('battle').ui?.top !== 'card'; });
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
const rect = (name: 'autoRect' | 'allOutRect' | 'repeatRect') => page.evaluate((n) => (window as any).__rpg.game.scene.getScene('battle')[n], name);
const visible = (name: 'autoBtn' | 'allOutBtn' | 'repeatBtn') => page.evaluate((n) => (window as any).__rpg.game.scene.getScene('battle')[n].visible, name);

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
  ok((await visible('autoBtn')) && (await visible('allOutBtn')) && !(await visible('repeatBtn')), 'Auto and All out are offered; Repeat waits for a first round', 'wrong round buttons in round 1');
  const a = await rect('autoRect');
  await tapGame(page, a.x + a.w / 2, a.y + a.h / 2);
  let rounds = 0;
  for (let i = 0; i < 200 && (await fightOn()); i++) {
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
  for (let i = 0; i < 200 && (await fightOn()); i++) await sleep(200);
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
  for (let i = 0; i < 200 && (await fightOn()); i++) await sleep(200);
  for (let i = 0; i < 20 && (await battleOn()); i++) await key('z', 300);

  // ---- All out: strong skills with no more input, a tap stops it, and it can finish the fight
  await ev(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    s.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 12));
  });
  await ev(() => void (window as any).__rpg.world.battle('t3'));
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 5000 });
  await waitCommand();
  // foes that outlast a few rounds, and a count of what the heroes do
  await ev(() => {
    const sc = (window as any).__rpg.game.scene.getScene('battle');
    for (const e of sc.b.enemies) e.hp = e.mhp = 5000;
    const orig = sc.play.bind(sc);
    (window as any).__acts = [];
    sc.play = async (evs: any[]) => {
      (window as any).__acts.push(evs.filter((e) => e.t === 'act' && e.side === 'hero').map((e) => e.label));
      return orig(evs);
    };
  });
  const mp0 = await ev(() => (window as any).__rpg.game.scene.getScene('battle').b.heroes.reduce((n: number, h: any) => n + h.mp, 0));
  const o1 = await rect('allOutRect');
  await tapGame(page, o1.x + o1.w / 2, o1.y + o1.h / 2);
  for (let i = 0; i < 150 && ((await ev(() => (window as any).__acts.length)) as number) < 2; i++) await sleep(150);
  await sleep(300);
  if (process.argv.includes('--shots')) await page.screenshot({ path: 'e2e/shots/allout-running.png' });
  await tapGame(page, W / 2, H / 3);
  ok(await waitCommand(), 'a tap stops All out and the battle asks again', 'All out did not stop on a tap');
  const seen: string[][] = await ev(() => (window as any).__acts);
  const mp1 = await ev(() => (window as any).__rpg.game.scene.getScene('battle').b.heroes.reduce((n: number, h: any) => n + h.mp, 0));
  ok(seen.length >= 2 && seen[0].filter(Boolean).length >= 3 && mp1 < mp0, `All out used skills round after round (${seen.map((x) => x.join(', ')).join(' | ')}; MP ${mp0} to ${mp1})`, `All out acts ${JSON.stringify(seen)}, MP ${mp0} to ${mp1}`);
  // a menu with all three buttons: they fit on the screen side by side
  await key('ArrowDown', 100);
  await key('ArrowDown', 100);
  await key('ArrowDown', 100);
  await key('z', 350);
  for (let h = 1; h < 4 && (await ev(() => (window as any).__rpg.game.scene.getScene('battle').activeHero)) > 0; h++) {
    await key('ArrowDown', 100);
    await key('ArrowDown', 100);
    await key('ArrowDown', 100);
    await key('z', 350);
  }
  await waitCommand();
  const rs = [await rect('autoRect'), await rect('allOutRect'), await rect('repeatRect')];
  ok((await visible('repeatBtn')) && rs[0].x + rs[0].w < rs[1].x && rs[1].x + rs[1].w < rs[2].x && rs[2].x + rs[2].w <= W, 'Auto, All out and Repeat fit side by side', `buttons ${JSON.stringify(rs)} on ${W}`);
  if (process.argv.includes('--shots')) await page.screenshot({ path: 'e2e/shots/allout-buttons.png' });
  await ev(() => { for (const e of (window as any).__rpg.game.scene.getScene('battle').b.enemies) e.hp = Math.min(e.hp, 60); });
  const o2 = await rect('allOutRect');
  await tapGame(page, o2.x + o2.w / 2, o2.y + o2.h / 2);
  for (let i = 0; i < 200 && (await fightOn()); i++) await sleep(200);
  for (let i = 0; i < 20 && (await battleOn()); i++) await key('z', 300);
  ok(await ev(() => (window as any).__rpg.game.scene.isActive('world')), 'All out finished the battle', 'All out did not finish the battle');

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
  await key('z', 700);
  // the newer autosave is in no slot, so it may have one first (saves.ts checks what each answer does)
  for (let i = 0; i < 12 && !(await ev(() => (window as any).__rpg.game.scene.isActive('world'))); i++) await key('z', 500);
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  ok(asked && (await ev(() => (window as any).__rpg.world.ctx().st.map)) === 'brindle', 'with a newer autosave, Continue asks which and loads the saved game when picked', `asked ${asked}`);
  if (errors.length) fail(errors.join('; '));
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
