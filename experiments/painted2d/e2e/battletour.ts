/**
 * Battles to look at, drawn small and laid out on sheets:
 *   npx tsx e2e/battletour.ts mon [regex of enemy ids] [first sheet]   one battle per monster art, and every boss
 *   npx tsx e2e/battletour.ts film [names]                             film strips of attacks, spells, falls...
 *   npx tsx e2e/battletour.ts mech [names]                             boss mechanics, forced
 * Needs the dev server (P2D_URL, default http://localhost:5199/). Pictures go to shots/battle/.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { chromium } from 'playwright';

const [mode = 'film', want = ''] = process.argv.slice(2);
const base = process.env.P2D_URL ?? 'http://localhost:5199/';
const root = new URL('..', import.meta.url).pathname;
const dir = `${root}shots/battle/`;
mkdirSync(`${dir}tmp`, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function open(scale: number) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: scale });
  page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log('[error]', m.text().slice(0, 600)));
  page.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack?.split('\n')[1]));
  // other people's edits must not reload the page half way
  await page.routeWebSocket(/./, () => {});
  await page.goto(`${base}e2e/harness.html?step`);
  await page.waitForFunction('window.H', null, { timeout: 60000 });
  return page;
}
type Page = Awaited<ReturnType<typeof open>>;
/** `ZOOM=x,y,w,h` looks closer */
const field = process.env.ZOOM ? (([x, y, width, height]) => ({ x, y, width, height }))(process.env.ZOOM.split(',').map(Number)) : { x: 0, y: 0, width: 390, height: 600 };

/** joins pictures into one sheet (Pillow) */
function sheet(files: string[], cols: number, out: string) {
  execFileSync(process.env.PY ?? '/opt/paint/v/bin/python', ['-c', `
import sys
from PIL import Image
out, cols, *fs = sys.argv[1:]
cols = int(cols)
ims = [Image.open(f).convert('RGB') for f in fs]
w, h = ims[0].size
rows = -(-len(ims) // cols)
s = Image.new('RGB', (cols * (w + 3), rows * (h + 3)), (255, 255, 255))
for i, im in enumerate(ims): s.paste(im, (i % cols * (w + 3), i // cols * (h + 3)))
s.save(out, quality=88)`, out, String(cols), ...files]);
  console.log(out);
}

const label = (page: Page, text: string) =>
  page.evaluate((t) => {
    let e = document.getElementById('cap');
    if (!e) document.body.append((e = Object.assign(document.createElement('div'), { id: 'cap' })));
    e.style.cssText = 'position:fixed;left:0;top:570px;z-index:99;font:bold 25px sans-serif;color:#fff;background:#000c;padding:1px 6px';
    e.textContent = t;
  }, text);

async function monsters() {
  const page = await open(0.5);
  const jobs = (await page.evaluate(`(async () => {
    const { ENEMIES, MAPS, TROOPS } = H;
    const bg = {}, foeBg = {};
    for (const m of Object.values(MAPS)) {
      for (const z of m.zones ?? []) for (const t of z.troops) bg[t] ??= z.battleBg ?? m.battleBg;
      for (const n of m.npcs ?? []) if (n.look?.startsWith?.('mon:')) foeBg[n.look.slice(4)] ??= m.battleBg;
    }
    for (const [t, ids] of Object.entries(TROOPS)) for (const id of ids) if (bg[t]) foeBg[id] ??= bg[t];
    const seen = new Set(), out = [], art = {};
    for (const id of Object.keys(ENEMIES)) art[id] = (await fetch('/art/mon-' + id + '.json', { method: 'HEAD' })).headers.get('content-type')?.includes('json') ? id : ENEMIES[id].art;
    for (const boss of [1, 0]) for (const [t, ids] of Object.entries(TROOPS)) {
      const isBoss = ids.some((i) => ENEMIES[i].boss);
      if (!!boss !== isBoss || (!isBoss && ids.every((i) => seen.has(art[i])))) continue;
      ids.forEach((i) => seen.add(art[i]));
      const b = bg[t] ?? foeBg[ids[0]];
      out.push({ t, ids: [...new Set(ids)], bg: b ?? 'field', no: !b });
    }
    return out;
  })()`)) as { t: string; ids: string[]; bg: string; no: boolean }[];
  const re = new RegExp(want || '.');
  const use = jobs.filter((j) => j.ids.some((i) => re.test(i)) || re.test(j.t));
  console.log(use.length, 'of', jobs.length, 'battles; no backdrop known:', use.filter((j) => j.no).map((j) => j.t).join(' '));
  const per = 28;
  const from = Number(process.argv[4] ?? 0);
  for (let s = from; s * per < use.length; s++) {
    const files: string[] = [];
    for (const [i, j] of use.slice(s * per, (s + 1) * per).entries()) {
      await page.evaluate(`(async () => { H.party(30, ['kael', 'lyra', 'tobin', 'vex']).flags.push('tut_tide'); await H.battle('${j.t}', '${j.bg}'); window.__battleSpeed = 14; await H.step(0.35, 0.05); window.__battleSpeed = 1; H.scene().hud.message(''); await H.step(0.05, 0.05); H.assets.trim(['heroes']); })()`);
      await label(page, j.ids.join(' ').slice(0, 30));
      const f = `${dir}tmp/m${s}-${i}.png`;
      await page.screenshot({ path: f, clip: field });
      files.push(f);
    }
    sheet(files, 7, `${dir}mon${want ? '-pick' : ''}-${s}.jpg`);
  }
  await page.close();
}

interface Film { name: string; troop: string; bg: string; tide?: number; lv?: number; go: string; times: number[]; setup?: string }
const H0 = (i: number) => `{ side: 'hero', idx: ${i} }`;
const E = (i: number) => `{ side: 'enemy', idx: ${i} }`;
const act = (side: string, idx: number, fx: string, label: string, t: string) => `{ t: 'act', side: '${side}', idx: ${idx}, label: '${label}', fx: '${fx}', targets: [${t}] }`;
const dmg = (side: string, idx: number, n: number, o = '') => `{ t: 'dmg', side: '${side}', idx: ${idx}, amount: ${n}, hp: 40${o} }`;
const play = (...evs: string[]) => `void S.playback([${evs.join(',')}])`;
const spell = (fx: string, name: string, times = [0.25, 0.42, 0.55, 0.7, 0.9, 1.15], bg = 'field', troop = 'f1'): Film => ({ name: fx, troop, bg, go: play(act('hero', 1, fx, name, E(0)), dmg('enemy', 0, 184, ', weak: true')), times });
const films: Film[] = [
  { name: 'sword', troop: 'f1', bg: 'field', go: play(act('hero', 0, 'attack', '', E(0)), dmg('enemy', 0, 74, ', crit: true')), times: [0.12, 0.25, 0.34, 0.4, 0.45, 0.52, 0.65, 0.95] },
  { name: 'slashskill', troop: 'boss_mossback', bg: 'cave', go: play(act('hero', 0, 'slash', 'Power Slash', E(0)), dmg('enemy', 0, 74)), times: [0.12, 0.25, 0.34, 0.4, 0.45, 0.52, 0.65, 0.95] },
  { name: 'claw', troop: 'boss_mossback', bg: 'cave', go: play(act('enemy', 0, 'attack', '', H0(1)), dmg('hero', 1, 38)), times: [0.12, 0.22, 0.31, 0.38, 0.45, 0.55, 0.7, 0.95] },
  { name: 'wolf', troop: 'f1', bg: 'field', go: play(act('enemy', 0, 'bite', 'Bite', H0(0)), dmg('hero', 0, 38)), times: [0.12, 0.22, 0.31, 0.38, 0.45, 0.55, 0.7, 0.95] },
  spell('fire', 'Fire'),
  spell('ice', 'Ice', undefined, 'cave'),
  spell('bolt', 'Bolt', undefined, 'moor'),
  spell('holy', 'Radiance', undefined, 'crypt'),
  spell('dark', 'Umbra', undefined, 'manor'),
  spell('meteor', 'Dawnfall', [0.3, 0.5, 0.65, 0.85, 1.05, 1.4], 'field', 'f3'),
  { name: 'heal', troop: 'f1', bg: 'forest', go: play(act('hero', 1, 'heal', 'Mend', [0, 1, 2, 3].map(H0).join()), `{ t: 'heal', side: 'hero', idx: 0, amount: 90, hp: 200 }`), times: [0.2, 0.4, 0.55, 0.7, 0.9, 1.2] },
  { name: 'buff', troop: 'f1', bg: 'field', go: play(act('hero', 2, 'buff', 'Ward', H0(0)), `{ t: 'status', side: 'hero', idx: 0, status: 'defUp', on: true, left: 3 }`), times: [0.2, 0.4, 0.5, 0.6, 0.75, 1] },
  { name: 'ko', troop: 'boss_mossback', bg: 'cave', go: play(act('enemy', 0, 'attack', '', H0(1)), dmg('hero', 1, 380), `{ t: 'ko', side: 'hero', idx: 1 }`), times: [0.4, 0.7, 0.85, 0.95, 1.05, 1.5] },
  { name: 'bossko', troop: 'boss_mossback', bg: 'cave', go: play(`{ t: 'ko', side: 'enemy', idx: 0 }`), times: [0.1, 0.35, 0.6, 0.72, 0.85, 1] },
  { name: 'win', troop: 'f1', bg: 'field', go: `S.b.over = 'win'; void S.finish()`, times: [0.1, 0.3, 0.5, 0.8, 1.2, 1.6] },
  { name: 'dawnart', troop: 'boss_mossback', bg: 'cave', tide: 60, go: play(act('hero', 0, 'meteor', 'Dawnbreaker', E(0)), dmg('enemy', 0, 612, ', crit: true')), times: [0.25, 0.45, 0.6, 0.8, 1.1, 1.4, 1.7, 2.3] },
  { name: 'levelup', troop: 'f1', bg: 'forest', go: 'S.actors.enemy.forEach((a) => (a.alpha = 0)); S.actors.hero.forEach((a) => S.play(a, "victory")); S.levelUp(S.actors.hero[1])', times: [0.2, 0.5, 0.9] },
  { name: 'phase', troop: 'boss_rimehorn', bg: 'snow', go: `S.actors.enemy[0].tint = 0xffb090; void S.playback([{ t: 'msg', long: true, text: S.b.enemies[0].enemy.phases?.[0]?.text ?? '' }])`, times: [0.05, 0.15, 0.3, 0.5, 0.8, 1.2] },
  { name: 'dawn', troop: 'f1', bg: 'field', go: play(`{ t: 'tide', tide: 80, from: 0 }`), times: [0.05, 0.3, 1.2] },
  { name: 'dusk', troop: 'f1', bg: 'field', go: play(`{ t: 'tide', tide: -80, from: 0 }`), times: [0.05, 0.3, 1.2] },
  { name: 'dawncave', troop: 'boss_mossback', bg: 'cave', go: play(`{ t: 'tide', tide: 80, from: 0 }`), times: [0.05, 0.3, 1.2] },
  { name: 'duskcave', troop: 'boss_mossback', bg: 'cave', go: play(`{ t: 'tide', tide: -80, from: 0 }`), times: [0.05, 0.3, 1.2] },
  { name: 'bossin', troop: 'boss_mossback', bg: 'cave', setup: 'fresh', go: '', times: [0.15, 0.5, 0.9, 1.4, 1.9, 2.6] },
];

/** a fight brought to a certain moment: rounds are run on paper until `until` holds, then shown as the player would see it */
interface Mech { name: string; troop: string; bg: string; until: string; note?: string }
const mechs: Mech[] = [
  { name: 'shell', troop: 'boss_glasswyrm', bg: 'forge', until: 'e.shell' },
  { name: 'stance', troop: '=mirrorqueen', bg: 'mirror', until: "e.stance === 'mirror'" },
  { name: 'blades', troop: '=oathglass', bg: 'mirror', until: "e.stance === 'blades'" },
  { name: 'shift', troop: '=glasswyrm', bg: 'forge', until: 'b.round > 1' },
  { name: 'codex1', troop: '=inkboundcodex', bg: 'manor', until: 'true' },
  { name: 'codex2', troop: '=inkboundcodex', bg: 'manor', until: 'e.tintSeen > 1' },
  { name: 'ward', troop: '=wray', bg: 'manor', until: 'b.enemies.filter((x) => !x.reserve && x.hp > 0).length > 1' },
  { name: 'adapt', troop: '=morvaneshadow', bg: 'crypt', until: 'e.m.learned' },
  { name: 'barrier', troop: '=firstkeeper', bg: 'crypt', until: 'e.m?.barrier' },
  { name: 'bind', troop: '=chainwarden', bg: 'dusk', until: 'b.heroes.some((h) => h.status.bound)' },
  { name: 'veil', troop: '=lampeater', bg: 'dusk', until: 'b.round > 1' },
  { name: 'rewind', troop: '=stoppedhour', bg: 'dusk', until: 'e.m?.rewind' },
  { name: 'mark', troop: '=riderblack', bg: 'dusk', until: 'b.heroes.some((h) => h.status.marked)' },
  { name: 'echo', troop: '=answerer', bg: 'deep', until: 'e.m?.echo' },
  { name: 'doom', troop: '=palechoir', bg: 'tower', until: 'b.heroes.some((h) => h.status.doom)' },
  { name: 'charge', troop: 'boss_rimehorn', bg: 'snow', until: 'e.charging' },
];
async function mech() {
  const page = await open(process.env.ZOOM ? 1.4 : 0.8);
  const files: string[] = [];
  for (const m of mechs.filter((x) => !want || want.split(',').includes(x.name))) {
    const got = await page.evaluate(`(async () => {
      H.party(45, ['kael', 'lyra', 'tobin', 'vex']).flags.push('tut_tide');
      const id = '${m.troop}';
      const troop = id[0] === '=' ? Object.keys(H.TROOPS).find((t) => H.TROOPS[t].includes(id.slice(1))) : id;
      window.__battleSpeed = 1;
      await H.battle(troop, '${m.bg}'); window.S = H.scene(); const b = S.b;
      window.__battleSpeed = 14; await H.step(0.45, 0.05);
      const e = b.enemies.find((x) => x.enemy.boss) ?? b.enemies[0];
      const ok = () => ${m.until};
      let n = 0;
      while (!ok() && n++ < 40 && !b.over) {
        const evs = H.runRound(b, H.game(), b.heroes.map((h, i) => ({ kind: i === 1 && n % 2 ? 'skill' : 'attack', skill: 'fire', target: e.idx })));
        for (const x of b.heroes) x.hp = Math.max(x.hp, 200);
        for (const x of evs) { if (x.t === 'look') { e.tintSeen = (e.tintSeen ?? 0) + 1; S.recolour(x.idx, x.tint); } if (x.t === 'learn') S.learn(x.idx, x.element); if (x.t === 'join') S.actors.enemy[x.idx].alpha = 1; if (x.t === 'ko' && x.side === 'enemy') S.actors.enemy[x.idx].alpha = 0; if (x.t === 'tide') { S.hud.setTide(x.tide, 'twilight', false); } }
      }
      S.view.lean = S.leanOf(b.tide);
      S.syncShown(); S.refresh(); S.allTags(); S.hud.box.querySelectorAll('.bossname, .msg').forEach((x) => x.remove());
      window.__battleSpeed = 1; await H.step(1.1, 0.05);
      return ok() ? 'round ' + b.round : 'NOT REACHED ' + b.over;
    })()`);
    if (!/^round/.test(String(got))) console.log(m.name, got);
    await label(page, m.name);
    const f = `${dir}tmp/x-${m.name}.png`;
    await page.screenshot({ path: f, clip: field });
    files.push(f);
  }
  sheet(files, 4, `${dir}mech.jpg`);
  await page.close();
}

async function film() {
  const page = await open(process.env.ZOOM ? 1.4 : 0.62);
  for (const f of films.filter((x) => !want || want.split(',').includes(x.name))) {
    await page.evaluate(`(async () => { H.party(${f.lv ?? 20}, ['kael', 'lyra', 'tobin', 'vex']).flags.push('tut_tide'); await H.battle('${f.troop}', '${f.bg}', ${f.tide ?? 0}); window.S = H.scene(); ${f.setup === 'fresh' ? '' : 'window.__battleSpeed = 14; await H.step(0.4, 0.05); window.__battleSpeed = 1; await H.step(0.1, 0.05); S.hud.box.querySelectorAll(".bossname").forEach((x) => x.remove());'} ${f.go}; })()`);
    const files: string[] = [];
    let at = 0;
    for (const [i, t] of f.times.entries()) {
      await page.evaluate(`H.step(${t - at})`);
      at = t;
      await label(page, `${f.name} ${t}`);
      // the flying numbers run on the page's own clock
      await page.waitForTimeout(90);
      const p = `${dir}tmp/f-${f.name}-${i}.png`;
      await page.screenshot({ path: p, clip: field });
      files.push(p);
    }
    sheet(files, files.length > 6 ? 4 : files.length > 3 ? 6 : 3, `${dir}film-${f.name}.jpg`);
  }
  await page.close();
}

if (mode === 'mon') await monsters();
else if (mode === 'mech') await mech();
else await film();
await browser.close();
rmSync(`${dir}tmp`, { recursive: true });
