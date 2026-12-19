/**
 * Battle playback order: a round is resolved up front and then animated, so the party window must only
 * change as each hit lands. Harpies are made to use their party-wide Gale every turn; at the start of every
 * action the HP shown must match the HP before the round plus the hits already played.
 */
import { phone, serve, sleep, tapGame } from './lib.ts';
const { url, close } = await serve();
const { browser, page, errors } = await phone();
const fail = (m: string) => {
  console.error('FAIL: ' + m);
  process.exitCode = 1;
};
try {
  // tsx names functions with a __name helper that does not exist inside the page
  await page.addInitScript(() => { (window as any).__name = (f: unknown) => f; });
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await page.evaluate(() => { const g = (window as any).__rpg.game; return [g.scale.gameSize.width, g.scale.gameSize.height]; });
  await tapGame(page, W / 2, H / 2); await sleep(500);
  await page.keyboard.press('z'); await sleep(800); await page.keyboard.press('z');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  for (let i = 0; i < 10; i++) { await page.keyboard.press('z'); await sleep(250); }
  await page.evaluate(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    (window as any).__noEnc = true;
    s.flags.push('tut_tide');
    s.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 10));
    void r.world.battle('t4');
  });
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 5000 });
  await page.evaluate(() => {
    const sc = (window as any).__rpg.game.scene.getScene('battle');
    const w = window as any;
    w.__aoe = { acts: 0, gales: 0, bad: [] as string[] };
    for (const e of sc.b.enemies) if (e.enemy.id === 'harpy') { e.enemy.moves = [['gust', 1]]; e.hp = e.mhp = 3000; }
    const panel = () => sc.statusRows.map((r: any) => Number(String(r.hp.text).split('/')[0]));
    const origChoose = sc.chooseActions.bind(sc);
    let before: number[] = [];
    sc.chooseActions = async () => {
      const a = await origChoose();
      before = sc.b.heroes.map((u: any) => u.hp);
      return a;
    };
    const origPlay = sc.play.bind(sc);
    sc.play = async (evs: any[]) => {
      // what the party window should show at the start of each 'act'
      const expect: number[][] = [];
      const hp = [...before];
      for (const e of evs) {
        if (e.t === 'act') expect.push([...hp]);
        if ((e.t === 'dmg' || e.t === 'heal' || e.t === 'revive') && e.side === 'hero') hp[e.idx] = e.hp;
      }
      let k = 0;
      const origAct = sc.animAct.bind(sc);
      sc.animAct = async (e: any) => {
        const want = expect[k++];
        const got = panel();
        w.__aoe.acts++;
        if (e.side === 'enemy' && e.label === 'Gale') w.__aoe.gales++;
        if (want && got.some((v: number, i: number) => v !== want[i])) w.__aoe.bad.push(`round ${sc.b.round} act ${k}: shown ${got} want ${want}`);
        if (e.side === 'hero' && want && want[e.idx] <= 0) w.__aoe.bad.push(`a fallen hero acted (hero ${e.idx})`);
        return origAct(e);
      };
      try {
        return await origPlay(evs);
      } finally {
        sc.animAct = origAct;
      }
    };
  });
  // everyone attacks the first monster until the battle ends or several Gales have been seen
  for (let i = 0; i < 160; i++) {
    const st = await page.evaluate(() => {
      const g = (window as any).__rpg.game;
      return { battle: g.scene.isActive('battle'), gales: (window as any).__aoe?.gales ?? 0, over: g.scene.getScene('battle').b?.over };
    });
    if (!st.battle || st.over || st.gales >= 4) break;
    await page.keyboard.press('z');
    await sleep(350);
  }
  const res = await page.evaluate(() => (window as any).__aoe);
  if (res.gales < 1) fail(`no Gale was played (${JSON.stringify(res)})`);
  else if (res.bad.length) fail(res.bad.join('; '));
  else console.log(`ok: party HP changes only as hits land (${res.gales} Gales, ${res.acts} actions)`);
  if (errors.length) fail(errors.join('; '));
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
