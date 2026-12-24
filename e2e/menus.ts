/**
 * The field menu by hero, on a phone: the first page, a page for each hero (gear, skills, status), Best gear, taking a
 * piece off someone else, the bag's tabs, the map with travel, Help, and the ways back and out (tap, keys, swipe).
 * Usage: npm run build && npx tsx e2e/menus.ts [--shots] [--size=360x640]
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, spotOf, tapGame, tapRow, toCss } from './lib.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const size = process.argv.find((a) => a.startsWith('--size='))?.slice(7);
const { url, close } = await serve();
const { browser, page, errors } = await phone();
if (size) {
  const [width, height] = size.split('x').map(Number);
  await page.setViewportSize({ width, height });
}
const shot = async (n: string) => SHOTS && page.screenshot({ path: path.join(SHOTS, `menus${size ? `-${size}` : ''}-${n}.png`) });
const check = (ok: unknown, what: string) => {
  if (ok) return console.log(`ok: ${what}`);
  console.error('FAIL:', what);
  process.exitCode = 1;
};
const world = <T>(f: string): Promise<T> => page.evaluate(`(() => { const w = window.__rpg.world; const st = w.ctx().st; return ${f}; })()`) as Promise<T>;
const key = async (k: string, ms = 160) => {
  await page.keyboard.press(k);
  await sleep(ms);
};
const tap = async (label: string, ms = 200) => {
  await tapRow(page, label);
  await sleep(ms);
};
const texts = () => world<string[]>(`w.children.list.filter((o) => o.type === 'BitmapText' && o.visible && o.text).map((o) => o.text)`);
const says = async (...want: string[]) => {
  const t = (await texts()).map((x) => x.replaceAll('\n', ' '));
  return want.every((w) => t.some((x) => x.includes(w)));
};
const busy = () => world<boolean>('w.ui.busy');
const open = async () => {
  await world('void w.openMenu()');
  await sleep(250);
};

try {
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  await page.evaluate(() => {
    const r = (window as any).__rpg;
    (window as any).__noEnc = true;
    const party = ['kael', 'lyra', 'tobin', 'vex'].map((id: string) => r.newHero(id, 35));
    const inv = { herb: 5, hitonic: 15, hiether: 2, plume: 3, fireflask: 4, mithrilsword: 1, valeblade: 1, heartstone: 2, ring: 1, minekey: 1, shard1: 1, shard2: 1, shard3: 1 };
    party[0].attuned = { id: 'shard1', sp: 520 };
    party[1].attuned = { id: 'shard3', sp: 130 };
    party[1].hp = 40;
    party[3].poison = true;
    r.game.scene.getScene('title').scene.start('world', {});
    (window as any).__setup = { party, inv };
  });
  await page.waitForFunction(() => (window as any).__rpg.world?.ctx, null, { timeout: 10000 });
  await sleep(700);
  await page.evaluate(() => {
    const st = (window as any).__rpg.world.ctx().st;
    const { party, inv } = (window as any).__setup;
    Object.assign(st, { party, inv, gold: 48250, flags: [...new Set([...st.flags, 'intro', 'met_elder', 'beat_mossback', 'shard1', 'pass_open', 'met_odile', 'bridge_fixed', 'vex_joined', 'beat_stormwing', 'shard2', 'chapter2_done', 'ship_ready', 'cinder_met', 'met_marra', 'beat_pyreclaw', 'keeperseal', 'chapter3_done', 'met_greyfen', 'grotto_quest', 'corin_home', 'visited:wyn', 'visited:cinder', 'visited:greyfen', 'tut_tide', 'tut_attune', 'tut_ship', 'tut_bounty', 'tut_campfire', 'bond:kael-lyra:1', 'bounty_slain:x'])] });
  });
  await world(`void w.warp('wyn', 17, 11, 'up')`);
  await sleep(1500);
  for (let i = 0; i < 20 && (await busy()); i++) await key('z', 200);

  await open();
  await shot('01-main');
  check(await says('Next', 'Heal all', 'Map & travel', 'Help'), 'the first page shows where the story goes and every entry');
  const mp = await world<number>('st.party[2].mp');
  await tap('Heal all', 400);
  check((await world<number>('st.party[1].hp')) > 40 && (await world<number>('st.party[2].mp')) < mp && !(await world<boolean>('st.party[3].poison')), 'Heal all heals and cures from the first page');

  await tap('Kael');
  await shot('02-gear');
  check(await says('Best gear', 'Weapon +', 'ATK'), 'one tap on a hero opens their gear');
  await tap('Best gear', 400);
  await shot('03-best');
  check((await world<string>('st.party[0].equip.weapon')) !== 'shortsword' && (await world<string>('st.party[0].equip.accessory')) === 'heartstone', 'Best gear puts on what helps');
  await tap('Tobin');
  check(await says('Tobin  Lv 35'), 'a tap on another hero turns the page');
  await key('e');
  check(await says('Vex  Lv 35'), 'E goes to the next hero');
  await key('q');
  await key('q');
  check(await says('Lyra  Lv 35'), 'Q goes back');
  // a swipe to the left: the next hero
  const g = await world<{ W: number; H: number }>('({ W: w.ui.W, H: w.ui.H })');
  await page.evaluate(([w, h]) => {
    const inp = (window as any).__rpg.world.input;
    inp.emit('pointerdown', {});
    inp.emit('pointerup', { downX: w * 0.8, downY: h * 0.5, upX: w * 0.3, upY: h * 0.5, x: w * 0.3, y: h * 0.5, wasTouch: true, button: 0 });
  }, [g.W, g.H]);
  await sleep(150);
  check(await says('Tobin  Lv 35'), 'a swipe sideways goes to the next hero');

  // an accessory that Kael wears, taken by Vex
  await tap('Vex');
  await tap('Accessory +');
  await shot('04-slot');
  await tap('Take it off').catch(() => tap('Leave it empty'));
  await shot('05-off');
  await key('x');

  await tap('Skills');
  await shot('06-skills');
  await key('ArrowRight');
  await shot('07-status');
  check(await says('Bonds', 'Shard', 'Next level'), 'Status shows bonds, the shard and XP');
  await tap('Gear');
  await tap('No shard');
  await shot('08-shard');
  check(await says('Gale Shard', 'as Vex'), 'the shard page shows the free shard as this hero would have it');
  await key('z', 400);
  check((await world<string>('st.party[3].attuned?.id')) === 'shard2', 'one more tap attunes it');
  await key('m', 300);
  check(!(await busy()), 'M closes everything');

  await open();
  await tap('Items');
  await shot('09-items');
  await tap('Gear');
  await shot('10-baggear');
  await tap('Key');
  await shot('11-bagkey');
  check(await says('Hollow Mine Key'), 'the bag has a tab for key items');
  await key('x');
  await tap('Map & travel');
  await shot('12-map');
  check(await says('Port Wyn', 'Brindle', 'Tap again to travel'), 'the map lists the towns');
  await tap('Cinder Hamlet');
  await shot('13-map-cinder');
  await key('x');
  await tap('Help');
  await shot('14-help');
  await tap('Lessons');
  await shot('15-lessons');
  await key('ArrowRight');
  await shot('16-controls');
  await key('x');
  await tap('Shards');
  await shot('17-shards');
  await tap('Ember Shard');
  await tap('Attune to...');
  await shot('18-attune');
  await key('x');
  await key('x');
  await key('x');
  await tap('Quests');
  await shot('19-quests');
  await key('x');
  await tap('Save');
  await shot('20-save');
  check(await says('Save to', 'Copy this game'), 'Save opens the slots');
  await key('x');
  await tap('Settings');
  await shot('20-settings');
  // the close button
  const x = await spotOf(page, 'x');
  await tapGame(page, x.x, x.y);
  await sleep(300);
  check(!(await busy()), 'the close button leaves every page at once');

  await open();
  await tap('Map & travel');
  await tap('Cinder Hamlet');
  await tap('Cinder Hamlet', 1800);
  check((await world<string>('w.map.id')) === 'cinder', 'a second tap on a town goes there');
  void toCss;
  for (let i = 0; i < 20 && (await busy()); i++) await key('z', 200);

  // the screen turns with a page open: the page stays whole and in the picture, and the game takes the new shape once it is closed
  {
    const was = page.viewportSize()!;
    const box = () => page.evaluate(() => { const c = document.querySelector('#game canvas')!.getBoundingClientRect(); return { l: c.left, t: c.top, r: c.right, b: c.bottom, w: innerWidth, h: innerHeight }; });
    const inside = (b: Awaited<ReturnType<typeof box>>) => b.l >= -1 && b.t >= -1 && b.r <= b.w + 1 && b.b <= b.h + 1;
    await open();
    await page.setViewportSize({ width: was.height, height: was.width });
    await sleep(500);
    await shot('20-turned');
    check(inside(await box()) && (await busy()), 'an open menu stays in the picture when the screen turns wide');
    await tap('Settings', 300);
    check(await says('Text speed'), 'and still takes taps where its rows are');
    await key('x', 300);
    await key('x', 600);
    check(await world<boolean>('!w.ui.busy && w.scale.gameSize.width > w.scale.gameSize.height'), 'closed, the game fills the new shape');
    await open();
    await page.setViewportSize(was);
    await sleep(500);
    check(inside(await box()), 'the same from wide to tall');
    await key('x', 600);
    check(await world<boolean>('w.scale.gameSize.width < w.scale.gameSize.height'), 'and tall again');
  }

  // a shop
  await world(`void w.warp('wyn', 17, 11, 'up')`);
  await sleep(1500);
  await world(`(st.party[3].equip.weapon = undefined, st.gold = 90000, void w.runScript('wynSmith'))`).catch(() => {});
  for (let i = 0; i < 20 && (await world<string>('w.ui.top')) !== 'choose'; i++) await key('z', 250);
  await key('z', 300);
  await tap('Viper Fang');
  await shot('21-buy');
  await tap('Viper Fang');
  await shot('22-buy-for');
  await tap('Buy for Vex', 400);
  await shot('23-bought');
  check((await world<string>('st.party[3].equip.weapon')) === 'fang', 'gear can be bought straight for a hero');
} catch (e) {
  await shot('fail');
  check(false, String(e));
} finally {
  check(!errors.length, `no page errors ${errors.slice(0, 3)}`);
  await browser.close();
  close();
}
