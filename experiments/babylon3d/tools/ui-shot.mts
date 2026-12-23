/** Screenshots of every UI screen at three sizes, and a check that nothing spills out. npx tsx tools/ui-shot.mts [filter] */
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mts';
type Page = any;
const only = process.argv[2] ?? '';
const base = process.env.BASE ?? 'http://127.0.0.1:5199';
const tap = (sel: string) => (p: Page) => p.locator(sel).last().click();
const item = (id: string) => tap(`[data-id="${id}"]`);
const row = (i: number) => (p: Page) => p.locator('[data-kind="choose"]').last().locator(`[data-i="${i}"]`).click();
const act = tap('.act');
const views: [string, string, ((p: Page) => Promise<void>)[]][] = [
  ['title', 'title', []], ['titlenew', 'titlenew', []], ['chapters', 'titlenew', [item('jump')]], ['credits', 'titlenew', [item('credits')]],
  ['hud', 'hud', []], ['say', 'say', []], ['ask', 'ask', [(p) => p.mouse.click(180, 100)]], ['narrate', 'narrate', []],
  ['menu', 'menu', []], ['items', 'menu', [item('Items')]], ['itemuse', 'menu', [item('Items'), act]], ['skills', 'menu', [item('Skills'), tap('[data-tab="2"]')]],
  ['equip', 'menu', [item('Equip')]], ['equip2', 'menu', [item('Equip'), row(0)]], ['shards', 'menu', [item('Shards')]], ['shard', 'menu', [item('Shards'), row(0)]],
  ['attune', 'menu', [item('Shards'), row(0), row(0), row(1)]], ['status', 'menu', [item('Status')]], ['quests', 'menu', [item('Quests')]], ['settings', 'menu', [item('Settings')]],
  ['shop', 'shop', []], ['buy', 'shop', [row(0)]], ['buy2', 'shop', [row(0), act, row(0)]], ['sell', 'shop', [row(1)]], ['inn', 'inn', []],
];
const sizes: [string, number, number][] = [['p', 390, 844], ['s', 360, 640], ['l', 844, 390]];
mkdirSync('shots/ui', { recursive: true });
const b = await launch();
let bad = 0;
await Promise.all(sizes.map(async ([n, width, height]) => {
  const page = await b.newPage({ viewport: { width, height }, hasTouch: true });
  page.on('pageerror', (e: Error) => { bad++; console.log(n, 'ERROR', e.message); });
  for (const [name, s, steps] of views) {
    if (only && !new RegExp(only).test(name)) continue;
    try {
      await page.goto(`${base}/ui.html?s=${s}`);
      await page.waitForFunction('window.ui', null, { timeout: 60000 });
      await page.waitForTimeout(300);
      for (const f of steps) { await f(page); await page.waitForTimeout(180); }
      await page.waitForTimeout(name === 'hud' ? 700 : 250);
      const spill: string[] = await page.evaluate(`[...document.querySelectorAll('#ui *')].filter(e => { const r = e.getBoundingClientRect(); const inScroll = e.closest('.list,.scroll,.board,.home,.help,.cards'); return r.width && !e.closest('svg,.marks,.leaving') && (r.right > innerWidth + 1 || r.left < -1 || (!inScroll && r.bottom > innerHeight + 1)) || (e.scrollWidth > e.clientWidth + 2 && e.clientWidth && getComputedStyle(e).display !== 'inline' && !e.closest('svg,.marks')); }).map(e => e.className || e.tagName)`);
      if (spill.length) console.log(n, name, 'SPILL', [...new Set(spill)].join(' | '));
      await page.screenshot({ path: `shots/ui/${n}-${name}.png` });
    } catch (e) { bad++; console.log(n, name, 'FAILED', String(e).split('\n')[0]); }
  }
}));
await b.close();
console.log('done, errors:', bad);
