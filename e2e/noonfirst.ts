/**
 * The first fights of The Long Noon, in the look asked for (`--2d` for the 2D one): turns, sun and shade are explained while playing, Auto heals
 * and stops in danger, all six commands are on the screen, a battle survives the screen being turned, a finger lifted during a fight
 * doesn't leave the party walking (2D), the menu wastes nothing, and the "!" over a foe ends with its fight. `--shots` saves pictures.
 * Needs `npm run build` and `npx tsx scripts/experiments.ts long-noon`.
 */
import { sleep } from './lib';
import { continueFrom, fail, finish, FLAT, key, look, page, press, settle, shot, top, until, words } from './noonplay';
import { NOON_MAPS } from '../src/noon/data/world';
import { newGame, newHero } from '../src/noon/rules/state';

const ok = (c: unknown, what: string) => (c ? console.log(`ok: ${what}`) : fail(what));
const r = (f: string) => page.evaluate(`(() => { const r = window.__rpg, b = r.battle.b; ${f} })()`) as Promise<any>;
const taught = async () => (await look()).flags.filter((f) => f.startsWith('taught:'));
/** Begins a fight as a scene does, and stops at its first line or choice. */
async function begin(troop: string, prepare = '') {
  await page.evaluate((troop) => {
    const r = (window as any).__rpg;
    r.noonScripts.e2eFight = async (c: any) => void (await c.battle(troop, { loseOk: true }));
    void r.world.run('e2eFight');
  }, troop);
  await until('window.__rpg.battle.on && window.__rpg.battle.b && !window.__rpg.battle.b.over', 'the fight');
  if (prepare) await r(prepare);
}
/** Reads on until there is something to choose. */
async function read() {
  for (let i = 0; i < 80 && (await look()).top !== 'choose'; i++) {
    if ((await look()).top === 'say') await key('Enter');
    await sleep(60);
  }
}
/** Ends the fight quickly. */
async function win() {
  await r('for (const f of b.foes) f.hp = Math.min(f.hp, 1); for (const h of b.heroes) h.hp = h.mhp;');
  return settle();
}

const st = newGame();
st.party = [newHero('maris', 9), newHero('smudge', 9), newHero('teo', 9), newHero('juno', 9)];
st.flags.push('started', 'met_nell', 'smudge_joined');
st.inv = { tonic: 3, bitterleaf: 2, smelling: 1 };
st.map = 'portwyn';
[st.x, st.y] = NOON_MAPS.portwyn.npcs.filter((n) => !n.wander).map((n) => [n.x, n.y + 1])[0];

await finish(async () => {
  await continueFrom({ ...st, slot: undefined });
  await settle();

  await begin('gull1');
  await top('say', 'the first lesson');
  await shot('lesson');
  ok((await taught()).join() === 'taught:strip', 'the strip is explained on the first turn of the first fight');
  await read();
  await top('choose', 'the commands');
  await shot('commands');
  if (FLAT) {
    const [bottom, H, up] = await r('const s = r.game.scene.keys.noondial; const o = s.ui.objs.at(-1).filter((q) => q.type === "BitmapText"); return [Math.max(...o.map((q) => q.getBounds().bottom)), s.scale.gameSize.height, o.map((q) => q.text)];');
    ok(up.includes('Run') && up.includes('Attack') && bottom <= H, 'all six commands are on the screen');
  }
  ok((await win()).still, 'the first fight is over');
  // how many it takes depends on the light each hero happens to act in
  for (let i = 0; i < 8 && (i < 2 || (await taught()).length < 3); i++) {
    await begin('gull1', 'for (const f of b.foes) f.hp = f.mhp = f.hp * 4;');
    await settle();
  }
  const known = await taught();
  ok(known.length >= 3 && known.length <= 5, `more was explained as it came up (${known.length} lines)`);

  // Auto: heals the hurt, and hands back when things go wrong
  await begin('gull1', 'for (const f of b.foes) { f.hp = f.mhp = 99999; f.atk = f.mag = 1; }');
  await read();
  await r('b.heroes[0].hp = 5;');
  await press('Auto');
  await until('window.__rpg.battle.b.heroes[0].hp > window.__rpg.battle.b.heroes[0].mhp * 0.4', 'Auto to heal');
  ok(true, 'Auto heals');
  await r('for (const h of b.heroes) { h.hp = 3; h.skills = []; h.mhp = 200; } ');
  await until('window.__rpg.battle.mode === null', 'Auto to stop');
  ok(true, 'Auto stops in danger');
  await top('choose', 'the commands again');

  // turned on its side and back, in the middle of a choice
  const before = await r('return [b.turn, b.foes[0].hp];');
  for (const [width, height, name] of [[915, 412, 'wide'], [412, 915, 'tall']] as const) {
    await page.setViewportSize({ width, height });
    await sleep(500);
    await top('choose', `the commands, ${name}`);
    ok((await r('return [b.turn, b.foes[0].hp];')).join() === before.join(), `the battle goes on where it was, ${name}`);
    if (FLAT) {
      const out = await r('const s = r.game.scene.keys.noondial, { width: W, height: H } = s.scale.gameSize; return s.children.list.filter((o) => o.visible && o.alpha > 0 && o.type === "BitmapText" && o.text).map((o) => [o.text, o.getBounds()]).filter(([, q]) => q.x < 0 || q.y < 0 || q.right > W || q.bottom > H).map(([t]) => t);');
      ok(!out.length, `every word is on the screen, ${name}${out.length ? `: ${out.join(', ')}` : ''}`);
      ok(await r('const s = r.game.scene.keys.noondial; return s.views.hero.every((v) => v.x > 0 && v.x < s.scale.gameSize.width && v.y > 0 && v.y < s.scale.gameSize.height);'), `the party too, ${name}`);
    }
    await shot(name);
  }
  await win();

  if (FLAT) {
    // a finger drags into a fight and lifts while it lasts
    await r('const j = { on: true, dir: "down", ring: { destroy() {} }, knob: { destroy() {} } }; r.game.scene.keys.noonroam.joy = j;');
    await begin('gull1', 'for (const f of b.foes) f.hp = 1;');
    const s = await settle();
    await sleep(400);
    const t = await look();
    ok(t.x === s.x && t.y === s.y && !(await r('return !!r.game.scene.keys.noonroam.joy;')), 'nobody walks off after a fight');
  }

  // the menu: nothing to heal, so nothing is spent
  await r('for (const h of r.noon().party) h.hp = 9999; r.noon().inv.tonic = 2;');
  await page.evaluate(() => void (window as any).__rpg.world.menu());
  await top('choose', 'the menu');
  await press('Items');
  await sleep(200);
  await shot('items');
  await press('Tonic');
  await key('Enter');
  await sleep(200);
  ok((await look()).inv.tonic === 2 && (await look()).inv.bitterleaf === 2, 'nothing is wasted from the bag');
  await key('Escape');
  await sleep(150);
  await key('Escape');
  await sleep(150);
  if ((await look()).top !== 'choose') {
    await page.evaluate(() => void (window as any).__rpg.world.menu());
    await top('choose', 'the menu again');
  }
  await press('Help');
  await sleep(200);
  await shot('help');
  if (!/The strip.*Wait/s.test(await words())) fail('Help says nothing about turns');
  ok(true, 'Help tells it all again');

  // a foe catches sight of the party and the fight begins at once: the "!" over it doesn't outlive the fight
  await key('Escape');
  await sleep(150);
  await key('Escape');
  await settle();
  const prey = (id: string) => NOON_MAPS[id]?.foes?.some((f) => !f.still && !f.then && !f.flag);
  const way = Object.values(NOON_MAPS).flatMap((m) => m.warps).find((w) => prey(w.to))!;
  await page.evaluate(([map, x, y]) => {
    const r = (window as any).__rpg;
    Object.assign(r.noon(), { map, x, y });
    // no foe is far beneath the party here
    for (const h of r.noon().party) h.level = 2;
    void r.world.enter();
  }, [way.to, way.tx, way.ty] as [string, number, number]);
  await until(`window.__rpg.world.map.id === '${way.to}' && window.__rpg.world.beasts.length`, 'a map with foes');
  await settle();
  const marks = () => r(FLAT ? 'return r.game.scene.keys.noonroam.children.list.filter((o) => o.type === "BitmapText" && o.text === "!" && o.tintTopLeft === 0xff5040).length;'
    : 'return document.querySelectorAll("#ui .exclaim").length;');
  const seen = await page.evaluate(() => {
    const w = (window as any).__rpg.world;
    const foe = w.beasts.find((q: any) => !q.spot.still && !q.spot.then && !q.spot.flag);
    foe.chasing = true;
    w.exclaim(foe);
    void w.meet(foe, false);
    return foe.spot.troop as string;
  });
  ok((await marks()) === 1, `a "!" over a foe that has seen the party (${seen})`);
  await until('window.__rpg.battle.on && window.__rpg.battle.b && !window.__rpg.battle.b.over', 'the fight with it');
  await win();
  await sleep(300);
  ok((await marks()) === 0, 'the "!" is gone after the fight');
});
