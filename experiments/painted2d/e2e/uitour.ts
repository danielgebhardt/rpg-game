/**
 * Every window with a party that has everything, on a narrow phone: npx tsx e2e/uitour.ts [regex of names] [width=360]
 * Sheets go to shots/ui/. Needs the dev server (P2D_URL).
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const re = new RegExp(process.argv[2] ?? '.');
const width = Number(process.argv[3] ?? 360);
const dir = `${new URL('..', import.meta.url).pathname}shots/ui/`;
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width, height: 740 }, deviceScaleFactor: 0.9 });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.routeWebSocket(/./, () => {});
await page.goto(`${process.env.P2D_URL ?? 'http://localhost:5199/'}e2e/harness.html?step`);
await page.waitForFunction('window.H', null, { timeout: 60000 });
await page.evaluate(`(() => {
  const st = H.rich();
  document.body.style.background = 'linear-gradient(#8fc0ea, #cfe0b0 45%, #5f8f48)';
  document.querySelector('canvas').style.opacity = 0;
})()`);
const files: string[] = [];
const snap = async (name: string) => {
  await page.waitForTimeout(260);
  const f = `${dir}${name}.png`;
  await page.screenshot({ path: f });
  files.push(f);
  // words cut off or sticking out of their box
  const bad = (await page.evaluate(`[...document.querySelectorAll('#ui *')].filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width && s.visibility !== 'hidden' && (r.right > innerWidth + 1 && r.left < innerWidth && !e.closest('.list, .bust, .face, .scroll, .tag') || e.scrollWidth > e.clientWidth + 2 && s.overflowX !== 'visible' && !e.matches('.face') && s.display !== 'inline'); }).map((e) => e.className + ': ' + e.textContent.slice(0, 40))`)) as string[];
  if (bad.length) console.log(name, 'overflows:', [...new Set(bad)].slice(0, 4).join(' | '));
};
const tap = async (text: string | RegExp, n = 0) => {
  await page.locator('#ui button', { hasText: text }).nth(n).click();
  await page.waitForTimeout(60);
};
const reset = async () => {
  for (let i = 0; i < 8; i++) await page.keyboard.press('Escape');
  await page.evaluate(`document.querySelectorAll('#ui > *').forEach((e) => e.remove())`);
};
const jobs: Record<string, () => Promise<void>> = {
  async field() { await page.evaluate(`void H.ui.fieldMenu('Candlemere')`); await snap('menu'); },
  async items() { await page.evaluate(`void H.ui.fieldMenu('Candlemere')`); await tap(/^Items$/); await snap('items'); await tap(/^Use$/); await snap('items-who'); },
  async skills() { await page.evaluate(`void H.ui.fieldMenu('Candlemere')`); await tap(/^Skills$/); await snap('skills-who'); await page.locator('.cell').nth(1).click(); await snap('skills'); await page.locator('.row', { hasText: 'Teleport' }).click(); await snap('skills-tp'); },
  async equip() { await page.evaluate(`void H.ui.fieldMenu('Candlemere')`); await tap(/^Equip$/); await page.locator('.cell').nth(0).click(); await snap('equip'); await tap(/^Weapon/); await snap('equip-list'); await page.keyboard.press('Escape'); await tap(/^Accessory/); await snap('equip-acc'); },
  async shards() { await page.evaluate(`void H.ui.fieldMenu('Candlemere')`); await tap(/^Shards$/); await snap('shards'); await page.locator('.row').nth(0).click(); await snap('shard-2'); await tap(/^See tier/); await snap('shard-1'); await tap(/^Attune to/); await snap('shard-attune'); },
  async status() { await page.evaluate(`void H.ui.fieldMenu('Candlemere')`); await tap(/^Status$/); await page.locator('.cell').nth(3).click(); await snap('status'); },
  async quests() { await page.evaluate(`void H.ui.fieldMenu('Candlemere')`); await tap(/^Quests$/); await snap('quests'); },
  async settings() { await page.evaluate(`void H.ui.fieldMenu('Candlemere')`); await tap(/^Settings$/); await snap('settings'); },
  async shop() { await page.evaluate(`void H.ui.shop('lastDawn', 'Ansa')`); await snap('shop'); await tap(/^Buy$/); await snap('shop-buy'); await tap(/Buy for/); await snap('shop-buy2'); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await tap(/^Sell$/); await snap('shop-sell'); },
  async teleport() { await page.evaluate(`void H.ui.choose(['Brindle', 'Port Wyn', 'Cinder Hamlet', 'Greyfen', 'Lanternrest', 'Hearthwick', 'Tidewell', 'Cullet', 'Candlemere', 'Lastlight'], { title: 'Teleport to' })`); await snap('teleport'); },
  async inn() { await page.evaluate(`void H.ui.inn(12, 'Innkeeper', async () => {})`); await page.waitForTimeout(1800); await snap('inn'); },
  async talk() {
    for (const [who, text] of [['Elder Maren', 'The Dawnshard kept the Long Night out of Aldmere for three hundred years. Now the sky has split, and I am too old to go looking for the pieces.'], ['Mother', 'Eat something before you go!'], ['Harbourmaster Bram', 'She is not pretty, but she floats.'], ['Reflection of Ser Aldric', 'You came further than I did.'], ['Captain Gristle', 'Counting. Always counting.'], ['Quartermaster Nettle', 'Halt!'], ['Vex', 'I was never here.'], ['', 'The lever groans down. Somewhere nearby, a gate opens.']]) {
      await page.evaluate(([w, t]) => void (window as any).H.ui.say(t, w), [who, text]);
      await page.waitForTimeout(1700);
      await snap(`talk-${who.split(' ').pop()}`);
      await reset();
    }
  },
  async hud() { await page.evaluate(`H.ui.hud(true); H.ui.setLocation('The Quiet House'); H.ui.toast('Quick Heal: 214 HP for 18 MP')`); await page.waitForTimeout(700); await snap('hud'); await page.evaluate(`H.ui.hud(false)`); },
  async battle() {
    await page.evaluate(`document.querySelector('canvas').style.opacity = 1; (async () => { await H.battle('f1', 'manor', 60); window.S = H.scene(); window.__battleSpeed = 14; await H.step(0.45, 0.05); window.__battleSpeed = 1; await H.step(0.1, 0.05); })()`);
    await page.waitForTimeout(1500);
    await snap('b-cmd'); await tap(/^Attack$/); await snap('b-target'); await tap(/^Back$/); await tap(/^Skill$/); await snap('b-skill'); await page.keyboard.press('Escape'); await tap(/^Item$/); await snap('b-item'); await page.keyboard.press('Escape');
    await page.evaluate(`S.syncShown(); S.b.heroes.forEach((h, i) => Object.assign(S.shown.hero[i].status, { poison: true, defUp: 2, atkUp: 2, doom: 3 })); S.shown.hero[1].hp = 40; S.refresh(); S.allTags(); void H.step(0.2, 0.05)`);
    await snap('b-status');
    await page.evaluate(`H.clear(); document.querySelector('canvas').style.opacity = 0`);
  },
};
for (const [name, go] of Object.entries(jobs)) {
  if (!re.test(name)) continue;
  try {
    await go();
  } catch (e) {
    console.log(name, String(e).slice(0, 300));
    await snap(`fail-${name}`);
  }
  await reset();
}
execFileSync(process.env.PY ?? '/opt/paint/v/bin/python', ['-c', `
import sys
from PIL import Image
fs = sys.argv[2:]
for s in range(0, len(fs), 10):
    ims = [Image.open(f).convert('RGB') for f in fs[s:s+10]]
    w, h = ims[0].size
    o = Image.new('RGB', (min(5, len(ims)) * (w + 4), -(-len(ims) // 5) * (h + 4)))
    for i, m in enumerate(ims): o.paste(m, (i % 5 * (w + 4), i // 5 * (h + 4)))
    o.save(sys.argv[1] + f'sheet-{s // 10}.jpg', quality=88)`, dir, ...files]);
console.log(files.length, 'pictures');
await browser.close();
