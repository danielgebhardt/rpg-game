/** Chapter 1 from the title to the Elder's thanks. First by real touches, then walked by taps on tiles. */
import { open } from './lib';
const out = process.argv[2] ?? '/tmp/s';
const g = await open();
const { page } = g;
const ok = (c: unknown, m: string) => {
  console.log(c ? 'ok:' : 'FAIL:', m);
  if (!c) process.exitCode = 1;
};
const D = <T>(f: string) => page.evaluate(`(async () => { ${f} })()`) as Promise<T>;
try {
  await D(`localStorage.setItem('dawnshard.save.v1', 'mine'); __hd.stop(); __hd.battle.speed = 4; window.__noEnc = true`);
  const live = setInterval(() => void D('await D.step(4)').catch(() => {}), 60);
  await page.waitForTimeout(900);
  await page.touchscreen.tap(206, 700);
  await page.waitForTimeout(500);
  await page.getByText('New Game').tap();
  await page.waitForTimeout(1200);
  await page.touchscreen.tap(206, 400);
  await page.waitForFunction(() => (window as any).__hd.world.active, null, { timeout: 9000 });
  await page.waitForTimeout(1500);
  for (let i = 0; i < 9; i++) {
    await page.touchscreen.tap(206, 760);
    await page.waitForTimeout(260);
  }
  clearInterval(live);
  await D('await D.settle()');
  ok(await D('return __hd.game().map === "kael_house"'), 'new game starts at home');
  // a tap on the floor walks there; a drag moves by joystick
  const p = await D<{ x: number; y: number }>(`const q = __hd.stage.project(7.5, 0, 4.5); __hd.frame(0.01); return __hd.stage.project(7.5, 0, 4.5)`);
  await page.touchscreen.tap(p.x, p.y);
  await D('await D.step(60)');
  ok(await D('const a = __hd.world.at; return a.x === 7 && a.y === 4'), `tap to walk ${JSON.stringify(await D('return __hd.world.at'))}`);
  await D('await D.use(7, 5)');
  ok(await D('return D.flags().includes("chest:kael_chest")'), 'chest opened');
  await D('await D.go(4, 7); ');
  ok(await D('return __hd.game().map === "brindle"'), 'left the house');
  await g.shot(`${out}/p1.png`);
  await D('await D.use(1, 18); await D.use(13, 12); ');
  await D('await D.go(20, 4)');
  ok(await D('return D.flags().includes("met_elder") && __hd.game().party.length === 2'), 'Lyra joined');
  await D('await D.go(5, 8)');
  await D('await D.go(6, 12); await D.use(2, 3); await D.go(5, 8)');
  await D('await D.go(23, 10); await D.use(2, 3); await D.go(4, 7)');
  await D('await D.go(15, 21)');
  await D('for (let i = 0; i < 3 && __hd.game().map === "brindle"; i++) { __hd.world.tryStep("down"); await D.settle(); }');
  ok(await D('return __hd.game().map === "world"'), 'out on the field');
  await D('window.__noEnc = false; for (const h of __hd.game().party) h.level < 6 && 0;');
  await D('await D.go(8, 12)');
  await D('await D.go(11, 6)');
  await D('await D.go(11, 2)');
  ok(await D('return __hd.game().map === "cave1"'), `into the cave, level ${await D('return __hd.game().party[0].level')}`);
  await D('await D.use(5, 11); await D.go(24, 18)');
  ok(await D('return __hd.game().map === "cave2"'), 'the depths');
  await D('window.__noEnc = true; await D.go(12, 8)');
  ok(await D('return D.flags().includes("beat_mossback")'), 'Old Mossback beaten');
  await D('await D.use(12, 4)');
  ok(await D('return D.flags().includes("shard1")'), 'Ember Shard');
  await g.shot(`${out}/p2.png`);
  await D('await D.go(12, 13); await D.go(7, 22)');
  ok(await D('return __hd.game().map === "world"'), 'back outside');
  await D('await D.go(11, 16); await D.go(20, 4); await D.use(5, 3)');
  ok(await D('return D.flags().includes("pass_open")'), 'the Elder opens the way east');
  const keys = await D<string[]>('return Object.keys(localStorage)');
  ok((await D('return localStorage.getItem("dawnshard.save.v1")')) === 'mine' && keys.every((k) => k.startsWith('ds-hd2d.') || k === 'dawnshard.save.v1'), `saves kept apart: ${keys}`);
} catch (e) {
  ok(false, String(e).slice(0, 900));
  await g.shot(`${out}/fail.png`).catch(() => {});
}
ok(!g.errors.length, `page errors: ${g.errors.slice(0, 5).join('\n').slice(0, 2000)}`);
await g.close();
