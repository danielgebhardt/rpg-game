/**
 * Boss phases and wind-up attacks in a phone-sized Chromium: the Glass Sentinel winds up on round 3
 * (a "!" over it and a warning line), everyone Defends, the blow lands halved; then it cracks at half
 * HP and turns weak to fire. Usage: npm run build && npx tsx e2e/bossphase.ts [--shots]
 */
import { mkdirSync } from 'node:fs';
import { phone, serve, sleep, tapGame } from './lib.ts';

const shots = process.argv.includes('--shots');
if (shots) mkdirSync('e2e/shots', { recursive: true });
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
const waitCommand = async () => {
  for (let i = 0; i < 150; i++) {
    const r = await ev(() => {
      const sc = (window as any).__rpg.game.scene.getScene('battle');
      return sc?.ui?.top === 'choose' && sc.activeHero >= 0;
    });
    if (r) return true;
    await sleep(150);
  }
  return false;
};
const everyoneDefends = async () => {
  for (let h = 0; h < 4; h++) {
    await waitCommand();
    for (let k = 0; k < 3; k++) await key('ArrowDown', 120);
    await key('z', 350);
  }
};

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
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 22));
  });
  // record every message line the battle shows
  await ev(() => void (window as any).__rpg.world.battle('boss_sentinel'));
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 5000 });
  await ev(() => {
    const sc = (window as any).__rpg.game.scene.getScene('battle');
    (window as any).__msgs = [];
    // how long each line stays up, in game time
    (window as any).__up = {};
    let cur = '';
    let at = 0;
    const orig = sc.message.bind(sc);
    sc.message = (t: string) => {
      if (cur) (window as any).__up[cur] = sc.time.now - at;
      cur = t;
      at = sc.time.now;
      if (t) (window as any).__msgs.push(t);
      return orig(t);
    };
  });
  for (let r = 0; r < 3; r++) await everyoneDefends();
  ok(await waitCommand(), 'round 4 asks for a command', 'no command in round 4');
  const wound = await ev(() => {
    const sc = (window as any).__rpg.game.scene.getScene('battle');
    return { charging: sc.b.enemies[0].charging, icons: sc.view('enemy', 0).icons.map((i: any) => i.texture.key), msgs: (window as any).__msgs };
  });
  ok(wound.charging && wound.icons.includes('st_charge'), 'the Sentinel winds up with a "!" over it', JSON.stringify(wound));
  ok(wound.msgs.includes('The Sentinel glows white...'), 'the wind-up is announced', `messages: ${wound.msgs.join(' | ')}`);
  if (shots) await page.screenshot({ path: 'e2e/shots/boss-01-windup.png' });
  const tip = () => ev(() => { const sc = (window as any).__rpg.game.scene.getScene('battle'); return sc.infoT.visible ? (sc.infoT.text as string) : ''; });
  const up = (await ev(() => (window as any).__up)) as Record<string, number>;
  ok(up['The Sentinel glows white...'] >= 2300, `the warning stayed up ${Math.round(up['The Sentinel glows white...'])} ms`, `the warning was up ${up['The Sentinel glows white...']} ms`);
  ok((await tip()) === 'The Sentinel glows white...', 'and it is repeated while the party chooses', `shown: ${await tip()}`);
  await key('z', 300); // Attack: the target's name takes the warning's place, and backing out brings it back
  ok((await tip()) === '', 'choosing a target hides it', `shown: ${await tip()}`);
  await key('x', 300);
  ok((await tip()) === 'The Sentinel glows white...', 'backing out shows it again', `shown: ${await tip()}`);
  // start the blow at full HP, so the check is about the blow alone
  const before = await ev(() => {
    const sc = (window as any).__rpg.game.scene.getScene('battle');
    for (const u of sc.b.heroes) u.hp = u.mhp;
    return sc.b.heroes.map((u: any) => u.hp);
  });
  await everyoneDefends();
  await waitCommand();
  const after = await ev(() => {
    const sc = (window as any).__rpg.game.scene.getScene('battle');
    return { hp: sc.b.heroes.map((u: any) => u.hp), mhp: sc.b.heroes.map((u: any) => u.mhp), charging: sc.b.enemies[0].charging, msgs: (window as any).__msgs };
  });
  ok(!after.charging && after.msgs.includes('Glass Storm'), 'Glass Storm lands on the next round', JSON.stringify(after.msgs));
  const up2 = (await ev(() => (window as any).__up)) as Record<string, number>;
  ok(up2['Glass Storm'] >= 1050, `the move's name stayed up ${Math.round(up2['Glass Storm'])} ms`, `Glass Storm was up ${up2['Glass Storm']} ms`);
  ok(!(await tip()).includes('glows white'), 'the old warning is gone', `shown: ${await tip()}`);
  ok(after.hp.every((h: number) => h > 0), `everyone braced and lived (HP ${before.join('/')} -> ${after.hp.join('/')})`, `someone fell: ${after.hp.join('/')}`);
  // knock it to just over half, then hit it
  await ev(() => { const e = (window as any).__rpg.game.scene.getScene('battle').b.enemies[0]; e.hp = Math.round(e.mhp * 0.505); });
  for (let h = 0; h < 4; h++) {
    await waitCommand();
    await key('z', 350); // Attack
    await key('z', 350); // the only foe
  }
  for (let i = 0; i < 200; i++) {
    const m: string[] = await ev(() => (window as any).__msgs);
    if (m.includes('It cracks! Fire will melt it.')) break;
    await sleep(100);
  }
  if (shots) await page.screenshot({ path: 'e2e/shots/boss-02-phase.png' });
  const cracked = await ev(() => { const e = (window as any).__rpg.game.scene.getScene('battle').b.enemies[0]; return { weak: e.weak, phase: e.phase, msgs: (window as any).__msgs }; });
  ok(cracked.phase === 1 && cracked.weak.includes('fire'), 'at half HP it cracks and turns weak to fire', JSON.stringify(cracked));
  ok(errors.length === 0, 'no page errors', errors.join('\n'));
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
