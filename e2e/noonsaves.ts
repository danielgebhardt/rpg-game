/**
 * The Long Noon's saves in the browser, in the look asked for (`--2d` for the 2D one): what is found is saved when the app is hidden, New Game
 * leaves older saves within reach, a defeat offers Try again, a boss beaten in a scene stays beaten if the app is closed right
 * after, the phone's Back stays in the game, and a full device says so. Needs `npm run build` and `npx tsx scripts/experiments.ts long-noon`.
 */
import { sleep } from './lib';
import { continueFrom, enter, fail, finish, FLAT, go, key, leave, look, page, press, settle, shot, top, until } from './noonplay';
import { NOON_MAPS } from '../src/noon/data/world';
import { newGame, newHero, type NoonState } from '../src/noon/rules/state';

const AUTO = 'dawnshard2.autosave.v1';
const ONE = 'dawnshard2.save.v1';
const store = (k: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null') as NoonState | null, k);
const ok = (c: unknown, what: string) => (c ? console.log(`ok: ${what}`) : fail(what));
/** the words on the screen */
const words = () => page.evaluate(() => {
  const r = (window as any).__rpg;
  if (!(window as any).__flat) return document.body.innerText;
  return r.game.scene.getScenes(true).flatMap((s: any) => s.children.list).filter((o: any) => o.type === 'BitmapText' && o.visible).map((o: any) => o.text).join(' | ') as string;
});
const see = async (re: RegExp, what: string) => {
  for (let i = 0; i < 60; i++) {
    if (re.test(await words())) return ok(true, what);
    await sleep(100);
  }
  console.log((await words()).slice(0, 500));
  fail(what);
};
const hide = () => page.evaluate(() => {
  Object.defineProperty(document, 'hidden', { value: true, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
  Object.defineProperty(document, 'hidden', { value: false, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
});

const st = newGame();
st.party = [newHero('maris', 9), newHero('smudge', 9)];
st.flags.push('started', 'met_nell', 'smudge_joined');
st.map = 'portwyn';
[st.x, st.y] = NOON_MAPS.portwyn.npcs.filter((n) => !n.wander).map((n) => [n.x, n.y + 1])[0];
st.playtime = 7000;

await finish(async () => {
  await page.addInitScript(`if (!localStorage.getItem('${ONE}')) localStorage.setItem('${ONE}', ${JSON.stringify(JSON.stringify({ ...st, gold: 777, savedAt: 1 }))})`);
  await continueFrom({ ...st, playtime: 7100, slot: undefined });

  await settle();
  await page.evaluate(() => void ((window as any).__rpg.noon().gold = 4242));
  await hide();
  ok((await store(AUTO))!.gold === 4242, 'hiding the app saves');

  // a chest, from a map that has one
  const [map, m] = Object.entries(NOON_MAPS).find(([, m]) => m.chests.length && !m.foes?.length)!;
  const c = m.chests[0];
  await page.evaluate(([map, x, y]) => {
    const w = (window as any).__rpg.world;
    void w.warp(map, x, y, 'up');
  }, [map, c.x, c.y + 1] as const);
  await sleep(400);
  await settle();
  await go(map, c.x, c.y);
  ok((await store(AUTO))!.flags.includes(`chest:${c.id}`), 'a chest is in the autosave');

  // a boss in a scene: lost, tried again, won, and the app closed at the first line after it
  await page.evaluate(() => {
    const r = (window as any).__rpg;
    r.noonScripts.e2eBoss = async (c: any) => {
      await c.say('Before.');
      if ((await c.battle('oldpinch')) !== 'win') return;
      await c.say('After.');
      c.st.gold += 1000;
    };
    for (const h of r.noon().party) h.hp = 1;
    r.noon().gold = 1;
    void r.world.run('e2eBoss');
  });
  await top('say', 'the line before the fight');
  for (let i = 0; i < 20 && !(await look()).dial; i++) await key('Enter');
  await until('window.__rpg.battle.on', 'the fight');
  await page.evaluate(() => { for (const h of (window as any).__rpg.battle.b.heroes) h.hp = h.mdef = h.def = h.atk = h.mag = 1; });
  for (let i = 0; i < 400 && !(await look()).title; i++) {
    const s = await look();
    if (s.top === 'say') await key('Enter');
    else if (s.top === 'choose') await press('All out');
    await sleep(40);
  }
  await see(/Try again[\s\S]*Autosave[\s\S]*Slot 1[\s\S]*Title screen/, 'a defeat offers Try again, the autosave, the slot and the title');
  await shot('defeat');
  ok((await store(AUTO))!.party.some((h) => h.hp > 1), 'the defeat saved nothing');
  // the phone is turned and turned back
  const size = page.viewportSize()!;
  for (const s of [{ width: size.height, height: size.width }, size]) (await page.setViewportSize(s), await sleep(600));
  await see(/Try again[\s\S]*Title screen/, 'and still does once the phone has been turned');
  await enter('Try again');
  const now = await look();
  ok(now.gold === 1 && now.party.every((h) => h.hp === 1), 'Try again: as it was right before');
  await page.evaluate(() => {
    const r = (window as any).__rpg;
    for (const h of r.noon().party) h.hp = 999;
    void r.world.run('e2eBoss');
  });
  await top('say', 'the line before the fight again');
  for (let i = 0; i < 20 && !(await look()).dial; i++) await key('Enter');
  await until('window.__rpg.battle.on', 'the fight again');
  await page.evaluate(() => { for (const f of (window as any).__rpg.battle.b.foes) f.hp = 1; });
  let card: NoonState | undefined;
  for (let i = 0; i < 400 && (await look()).dial; i++) {
    const s = await look();
    if (s.over === 'win' && s.top === 'say') card ??= (await store(AUTO))!;
    if (s.top === 'say') await key('Enter');
    else if (s.top === 'choose') await press('All out');
    await sleep(40);
  }
  await top('say', 'the line after the fight');
  const mid = (await store(AUTO))!;
  ok(card?.then === 'e2eBoss' && card.fought?.[0] === 'oldpinch' && card.gold > 1, 'and saved while the results are still up');
  ok(mid.then === 'e2eBoss' && mid.fought?.[0] === 'oldpinch' && mid.gold < 1000, 'the win is saved at once');

  // the menu button in the middle of a walk: the party finishes its step, stops, and the menu opens
  await settle();
  const far = await page.evaluate(() => {
    const w = (window as any).__rpg.world;
    let best = { x: 0, y: 0, n: 0 };
    w.map.rows.forEach((r: string, y: number) => [...r].forEach((_, x) => {
      const n = w.floor.walkable(x, y) && !w.floor.personAt(x, y) ? (w.floor.way(x, y)?.path.length ?? 0) : 0;
      if (n > best.n) best = { x, y, n };
    }));
    w.tap(best.x, best.y);
    return best;
  });
  await sleep(150);
  ok(far.n > 4 && !(await look()).still, 'the party is on its way');
  await page.evaluate(() => void (window as any).__rpg.world.menu());
  await top('choose', 'the menu, asked for in the middle of a step');
  await key('Escape');

  // Back closes the menu and stays in the game
  await settle();
  await page.touchscreen.tap(5, 700);
  await settle();
  await page.evaluate(() => void (window as any).__rpg.world.menu());
  await top('choose', 'the menu');
  await page.goBack({ waitUntil: 'commit' }).catch(() => {});
  await sleep(300);
  ok((await settle()).still, 'Back closes the menu and stays in the game');

  // saving to a slot, and being asked first
  await page.evaluate(() => void (window as any).__rpg.world.menu());
  await top('choose', 'the menu');
  await press('Save');
  await see(/Slot 1[\s\S]*Slot 2[\s\S]*Slot 3[\s\S]*Copy this game/, 'three slots and the way to copy');
  await shot('slots');
  await press('Slot 2');
  await sleep(200);
  ok((await store('dawnshard2.save2.v1')) && (await store(ONE))!.gold === 777, 'saved to slot 2, slot 1 as it was');

  // a full device says so
  await leave();
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new Error('full'); };
    (window as any).__rpg.noon().gold++;
  });
  await hide();
  await see(/Autosave failed/, 'a full device is told');

  // New Game keeps what is in the slots
  await page.reload();
  await until('window.__rpg?.title.on', 'opening screen');
  await top('choose', 'the title menu');
  await press('New Game');
  await see(/Games in slots\s*stay/, 'New Game says what stays');
  for (let i = 0; i < 20 && (await look()).top === 'say'; i++) await key('Enter');
  await press('Yes');
  await until('window.__rpg.world.active', 'a new game');
  for (let i = 0; i < 400 && (await store(AUTO))!.playtime >= 7000; i++) await settle();
  ok((await store(AUTO))!.slot === 'manual3', 'the new game has the autosave');
  await page.reload();
  await until('window.__rpg?.title.on', 'opening screen');
  await top('choose', 'the title menu');
  await press('Continue');
  await see(/Continue from[\s\S]*Autosave[\s\S]*Slot/, 'Continue offers the old game too');
  await shot('continue');
  await press('Slot 1');
  await see(/is in no\s+slot/, 'the new game is only in the autosave: it asks');
  for (let i = 0; i < 20 && (await look()).top === 'say'; i++) await key('Enter');
  await press('Keep it in Slot 3');
  await until('window.__rpg.world.active', 'slot 1');
  ok((await look()).gold === 777 && (await store('dawnshard2.save3.v1'))?.slot === 'manual3', 'it opens, and the new game has a slot');
  console.log(FLAT ? '2D' : 'HD-2D');
});
