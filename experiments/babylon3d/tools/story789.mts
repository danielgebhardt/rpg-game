/**
 * Plays a stretch of the story through the real scripts, a strong party fighting by itself:
 * npx tsx tools/story789.mts <outdir> <chapter> "<steps>" ["<flags to add>" "map,x,y"]
 * Starts from chapter select (or at map,x,y). Steps: x,y = tap that tile and see everything through that follows (talk, fights, warps);
 * ?1,0 = the options to pick from now on, in order (else the first); @flag / !flag = must (not) be set; =map = must be there;
 * npc:id = talk to somebody who wanders; s:name = picture; +flag = set it; warp:map,x,y; js:code (~ for a space). TALK=1 prints the lines spoken.
 */
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mts';

const [out, ch, steps, flags = '', at = ''] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const b = await launch();
const p = await b.newPage({ viewport: { width: 390, height: 700 }, deviceScaleFactor: 1 });
let bad = 0;
p.on('pageerror', (e: Error) => {
  bad++;
  console.log('ERROR', (e.stack ?? e.message).slice(0, 900));
});
p.on('console', (m: any) => m.type() === 'error' && !/GPU stall|GL Driver|swiftshader|Failed to load/i.test(m.text()) && console.log(m.type(), m.text().slice(0, 400)));
await p.addInitScript('window.__name=(f)=>f');
const pass = (ms: number) => p.evaluate(async (ms: number) => {
  const e = (window as any).__eng;
  const tick = () => new Promise<void>((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
  for (let t = 0; t < ms; t += 25) { e.advance(25); await tick(); }
}, ms);
const st = () => p.evaluate(() => {
  const r = (window as any).__rpg;
  const w = r?.world;
  const rows = [...document.querySelectorAll('button.row')].filter((e) => (e as HTMLElement).offsetParent);
  return {
    battle: !!r?.battle, live: !!w?.live, busy: !!w?.busy, loading: !!w?.loading || !!document.querySelector('#loading:not(.gone)'),
    moving: !!(w?.moving || w?.path?.length || w?.goal), say: !!document.querySelector('.say'), text: document.querySelector('.say')?.textContent?.slice(0, 90) ?? '',
    rows: rows.map((e) => e.textContent), map: r?.game?.map, x: r?.game?.x, y: r?.game?.y, flags: (r?.game?.flags ?? []) as string[], screen: document.querySelector('.screen') ? (document.querySelector('.screen-head')?.textContent ?? '?') : '', over: rows.some((e) => /Load last save/.test(e.textContent ?? '')),
  };
});
const draw = () => p.evaluate(() => { const e = (window as any).__eng; e.frame(1); e.frame(15); });
let picks: number[] = [];
/** a choice takes a moment to accept taps: the same one is tapped until it closes */
let asked = false;
let choice = 0;
let seen = new Set<string>();
const report = (s: any, what: string) => {
  const n = s.flags.filter((f: string) => !seen.has(f));
  seen = new Set(s.flags);
  console.log(`${what} -> ${s.map} ${s.x},${s.y}${n.length ? '  +' + n.slice(-12).join(' +') : ''}`);
};
const clickRow = (n: number) => p.evaluate((n: number) => {
  const r = [...document.querySelectorAll('button.row')].filter((e) => (e as HTMLElement).offsetParent) as HTMLElement[];
  r[n]?.click();
}, n);

/** Everything that follows, until the party stands free again. */
async function through(what: string) {
  let calm = 0;
  let last = '';
  for (let i = 0; i < 900; i++) {
    const s = await st();
    if (bad || s.over) { console.log('STOP', what, s.over ? 'game over' : ''); return s; }
    if (s.battle) {
      calm = 0;
      // the party can't lose: this checks the story, not the balance
      await p.evaluate(() => { const b = (window as any).__rpg.battle?.b; if (b) for (const h of b.heroes) if (h.hp > 0 || h.status) { h.hp = Math.max(h.hp, h.mhp); h.def = 9999; h.mp = h.mmp; } });
      const el = (await p.$('[data-act=allout]')) ?? (await p.$('.cmd[data-act=attack]')) ?? (await p.$('[data-act^=target]'));
      if (el) await el.click({ timeout: 500 }).catch(() => 0);
      else if (s.say) await p.keyboard.press('z');
      await pass(700);
      await p.waitForTimeout(5);
      continue;
    }
    if (s.screen) { calm = 0; console.log('   screen', s.screen); await p.keyboard.press('x'); await pass(300); continue; }
    if (s.rows.length) {
      calm = 0;
      if (!asked) { choice = picks.length ? picks.shift()! : Math.max(0, s.rows.indexOf('Leave')); console.log('   choice', JSON.stringify(s.rows), choice); }
      asked = true;
      const n = choice;
      await clickRow(n);
      await pass(250);
      continue;
    }
    asked = false;
    if (s.say) {
      calm = 0;
      if (process.env.TALK && s.text !== last) console.log('   "' + (last = s.text));
      await p.keyboard.press('z');
      await pass(60);
      continue;
    }
    if (s.live && !s.loading && !s.busy && !s.moving) { if (++calm > 3) return s; } else calm = 0;
    if (s.loading) { await draw(); await p.waitForTimeout(40); }
    await pass(120);
    await p.waitForTimeout(4);
  }
  console.log('STUCK', what, JSON.stringify(await st()).slice(0, 300));
  await draw();
  await p.screenshot({ path: `${out}/stuck.png` });
  return st();
}

const url = process.env.URL ?? 'http://localhost:5199/index.html';
if (at) {
  const [m, x, y] = at.split(',');
  await p.goto(`${url}?manual=1&ch=${ch}&flags=${flags}&map=${m}&x=${x}&y=${y}`);
} else {
  await p.goto(`${url}?manual=1`);
  for (let i = 0; i < 400 && !(await p.$('[data-id=jump]')); i++) {
    await pass(50);
    await draw();
    await p.waitForTimeout(40);
  }
  await p.click('[data-id=jump]');
  await pass(400);
  for (const r of await p.$$('button.row')) {
    if (!new RegExp(`(^|\\D)${ch}(\\D|$)`).test((await r.textContent()) ?? '')) continue;
    await r.click();
    await pass(200);
    break;
  }
}
for (let i = 0; i < 300 && !(await st()).map; i++) { await pass(50); await draw(); await p.waitForTimeout(40); }
await p.evaluate(() => {
  const r = (window as any).__rpg;
  (window as any).__noEnc = true;
  r.game.party = r.game.party.map((h: any) => ({ ...r.newHero(h.id, 80), equip: h.equip, attuned: h.attuned, heart: h.heart, tier2: h.tier2 }));
});
report(await through('start'), 'start');
for (const s of steps.split(/\s+/).filter(Boolean)) {
  const now = await st();
  if (bad || now.over) break;
  if (s[0] === '?') picks = s.slice(1).split(',').map(Number);
  else if (s[0] === '@' || s[0] === '!') { if (now.flags.includes(s.slice(1)) !== (s[0] === '@')) console.log('FAILED', s); }
  else if (s[0] === '=') { if (now.map !== s.slice(1)) console.log('FAILED', s, 'is', now.map); }
  else if (s[0] === '+') await p.evaluate((f: string) => (window as any).__rpg.game.flags.push(f), s.slice(1));
  else if (s.startsWith('s:')) { await draw(); await p.waitForTimeout(150); await p.screenshot({ path: `${out}/${s.slice(2)}.png` }); }
  else if (s.startsWith('js:')) { console.log(JSON.stringify(await p.evaluate(s.slice(3).replaceAll('~', ' ')))); report(await through(s), s.slice(0, 40)); }
  else if (s.startsWith('corridor')) {
    // Duskhold's looping corridor, played right (or corridor:wrong, one wrong turn on the way)
    const wrong = s.endsWith('wrong');
    for (let i = 0; i < 12; i++) {
      const q = await st();
      if (q.map !== 'dk4n') break;
      const odd = q.flags.some((f: string) => /^odd_\d$/.test(f));
      const on = wrong && i === 1 ? odd : !odd;
      await p.evaluate((y: number) => (window as any).__rpg.world.tapTile(7, y), on ? 1 : 15);
      await pass(50);
      report(await through(s), `${s} odd=${odd} ${on ? 'on' : 'back'}`);
    }
  } else if (s.startsWith('npc:')) {
    // someone who may have wandered off: walk up and talk to them
    await p.evaluate((id: string) => { const w = (window as any).__rpg.world, n = w.npcs.find((n: any) => n.def.id === id); w.tapTile(n.x, n.y); }, s.slice(4));
    await pass(50);
    report(await through(s), s);
  } else if (s.startsWith('warp:')) {
    const [m, x, y] = s.slice(5).split(',');
    await p.evaluate(([m, x, y]: any) => void (window as any).__rpg.world.warp(m, +x, +y, 'up'), [m, x, y]);
    await p.waitForTimeout(50);
    await pass(100);
    report(await through(s), s);
  } else {
    const [x, y] = s.split(',').map(Number);
    await p.evaluate(([x, y]: number[]) => (window as any).__rpg.world.tapTile(x, y), [x, y]);
    await pass(50);
    report(await through(s), s);
  }
}
await b.close();
