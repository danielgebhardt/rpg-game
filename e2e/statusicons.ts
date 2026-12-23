/**
 * Status icons in a phone-sized Chromium: the Pale Choir's Requiem dooms the party, each hero gets a skull with
 * the rounds left beside them and in the party window, it counts down, and Purify takes it away. Then every status
 * at once, on heroes and the foe: icons stay apart, on screen, and off the other heroes.
 * Usage: npm run build && npx tsx e2e/statusicons.ts [--shots]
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
const key = async (k: string, ms = 260) => {
  await page.keyboard.press(k);
  await sleep(ms);
};
const shot = async (name: string) => void (shots && (await page.screenshot({ path: `e2e/shots/${name}.png` })));
/** what is drawn for each unit: icon names (field and window) and the numbers beside them */
const drawn = (side: 'hero' | 'enemy') =>
  page.evaluate((side) => {
    const sc = (window as any).__rpg.game.scene.getScene('battle');
    return (side === 'hero' ? sc.heroViews : sc.enemyViews).map((v: any) => ({ icons: v.icons.map((i: any) => i.texture.key), counts: v.counts.map((t: any) => t.text) }));
  }, side) as Promise<{ icons: string[]; counts: string[] }[]>;
/** the next round's actions, played by the real battle (nobody attacks) */
const round = async (acts: unknown[]) => {
  await page.evaluate((acts) => void ((window as any).__acts = acts), acts);
  await page.waitForFunction(() => !(window as any).__acts && (window as any).__idle, null, { timeout: 40000 });
};
const defend = { kind: 'defend' };

try {
  await page.addInitScript(() => { (window as any).__name = (f: unknown) => f; });
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await page.evaluate(() => { const g = (window as any).__rpg.game; return [g.scale.gameSize.width, g.scale.gameSize.height]; });
  await tapGame(page, W / 2, H / 2);
  await sleep(500);
  await key('z', 800);
  await key('z');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  for (let i = 0; i < 12; i++) await key('z', 250);
  await page.evaluate(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    (window as any).__noEnc = true;
    s.flags.push('tut_tide');
    s.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 27));
    s.party[1].poison = true; // carried in from the field
    void r.world.battle('boss_palechoir');
  });
  await page.waitForFunction(() => (window as any).__rpg.game.scene.getScene('battle')?.ui?.top === 'choose', null, { timeout: 20000 });
  ok((await drawn('hero'))[1].icons.includes('st_poison'), 'poison carried into the battle shows from the start', JSON.stringify(await drawn('hero')));
  // from here on rounds come from the test, and the Choir only sings Requiem (which always lands)
  await page.evaluate(() => {
    const w = window as any;
    const sc = w.__rpg.game.scene.getScene('battle');
    sc.b.enemies[0].moves = [['requiem', 1]];
    sc.b.rand = () => 0.1;
    sc.chooseActions = async () => {
      w.__idle = true;
      while (!w.__acts) await new Promise((r) => setTimeout(r, 30));
      const a = w.__acts;
      w.__acts = null;
      w.__idle = false;
      return a;
    };
  });
  // the round in hand (a menu is open): everyone defends, then the test takes over
  const seen: string[] = [];
  for (let h = 0; h < 4; h++) {
    await page.waitForFunction((h) => { const sc = (window as any).__rpg.game.scene.getScene('battle'); return sc.ui.top === 'choose' && sc.activeHero === h; }, h, { timeout: 10000 });
    for (let k = 0; k < 3; k++) await key('ArrowDown', 120);
    await key('z', 350);
  }
  for (let i = 0; i < 400 && !(await page.evaluate(() => (window as any).__idle)); i++) {
    const c = (await drawn('hero'))[0].counts[0] ?? '-';
    if (seen.at(-1) !== c) seen.push(c);
    await sleep(60);
  }
  ok(seen.join() === '-,3,2', 'Requiem lands: a skull marked 3, then 2 at the end of the round', `Kael's count went ${seen.join()}`);
  const doomed = await drawn('hero');
  ok(doomed.every((d) => d.icons.filter((k) => k === 'st_doom').length === 2 && d.counts.join() === '2,2'), 'every hero has it on the field and in the party window', JSON.stringify(doomed));
  await shot('status-01-doom');
  await round([defend, defend, { kind: 'skill', skill: 'purify', target: 0 }, defend]);
  const after = await drawn('hero');
  // Requiem may catch Kael again after the cure, but then his count starts over
  ok(after[0].counts[0] !== '1' && after[1].counts[0] === '1', 'Purify clears Kael, the others are down to 1', JSON.stringify(after));

  // everything at once
  const boxes = await page.evaluate(() => {
    const sc = (window as any).__rpg.game.scene.getScene('battle');
    const all = () => ({ poison: true, sleep: 2, doom: 3, atkUp: 2, defUp: 2, frostUp: 2 });
    for (const u of [...sc.b.heroes, ...sc.b.enemies]) u.status = all();
    sc.syncShown();
    sc.allStatusIcons();
    const box = (o: any) => { const b = o.getBounds(); return { x: b.x, y: b.y, r: b.right, b: b.bottom }; };
    return {
      W: sc.scale.width,
      views: [...sc.heroViews, ...sc.enemyViews].map((v: any) => ({ body: { x: v.homeX - 14, r: v.homeX + 14, y: v.homeY - 42, b: v.homeY }, hero: sc.heroViews.includes(v), icons: v.icons.map(box) })),
      panel: sc.statusRows.map((r: any) => [box(r.name), box(r.hp), box(r.mp)]).flat(),
    };
  });
  await sleep(200);
  await shot('status-02-all');
  type Box = { x: number; y: number; r: number; b: number };
  const hit = (p: Box, q: Box, slack = 0) => p.x < q.r - slack && q.x < p.r - slack && p.y < q.b - slack && q.y < p.b - slack;
  const icons = boxes.views.flatMap((v) => v.icons as Box[]);
  ok(icons.every((i) => i.x >= 0 && i.r <= boxes.W && i.y >= 12), 'all icons are on screen', JSON.stringify(icons));
  ok(!icons.some((p, i) => icons.some((q, j) => j > i && hit(p, q, 2))), 'no icon covers another', 'icons overlap');
  const heroes = boxes.views.filter((v) => v.hero);
  ok(!heroes.some((v) => v.icons.some((i: Box) => heroes.some((o) => hit(i, o.body, 2)))), 'no icon sits on a hero', 'an icon is on a hero');
  ok(!icons.some((i) => boxes.panel.some((t: Box) => hit(i, t, 2))), 'the party window text stays clear', 'an icon covers text in the party window');
  ok(errors.length === 0, 'no page errors', errors.join('\n'));
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
