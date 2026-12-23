/** Phone-sized pictures of the windows, title and battles: npx tsx e2e/shots.ts [part ...] (into e2e/shots/). */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('..', import.meta.url).pathname;
const server = await createServer({ root, server: { port: 0, hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
page.on('console', (m: any) => m.type() === 'error' && console.log('console:', m.text().slice(0, 600)));
page.on('pageerror', (e: any) => console.log('pageerror:', String(e.stack).slice(0, 600)));
mkdirSync(root + 'e2e/shots', { recursive: true });
const shot = (n: string) => page.screenshot({ path: `${root}e2e/shots/${n}.png` });
const wait = (ms: number) => page.waitForTimeout(ms);
const ev = (f: string) => page.evaluate(f);
await page.goto(`http://localhost:${server.config.server.port || (server.httpServer!.address() as any).port}/e2e/harness.html`);
await page.waitForFunction('window.H', null, { timeout: 30000 });
const parts: Record<string, () => Promise<void>> = {
  async title() {
    await ev('localStorage.clear(); H.party(1); H.title()'); await wait(1800); await shot('title-tap');
    await page.mouse.click(195, 400); await wait(900); await shot('title-new');
    await ev('H.clear(); document.querySelector("#ui").innerHTML=""; H.party(7); H.state.saveGame(H.game())');
  },
  async title2() {
    await ev('H.party(7,["kael","lyra","tobin"]); H.state.saveGame(H.game()); H.title()'); await wait(700);
    await page.mouse.click(195, 400); await wait(900); await shot('title-save');
  },
  async say() {
    await ev('H.party(5); void H.ui.say("The crystal on the hill went dark last night. I felt it break, like a bell that rings once and never again.", "Elder Maren")'); await wait(1800); await shot('say'); console.log(await ev('document.querySelector("#ui").innerHTML.slice(0,400)'));
  },
  async menu() {
    await ev('(()=>{const g=H.party(12,["kael","lyra","tobin","vex"]);g.gold=2400;for(const i of ["potion","ether","antidote","dawnshard"])g.inv[i]=3;H.ui.fieldMenu("Brindle")})()'); await wait(700); await shot('menu');
  },
  async shop() {
    await ev('(()=>{const g=H.party(3);g.gold=600;H.ui.shop("brindleSmith","Merchant")})()'); await wait(900); await shot('shop');
  },
  async f1() {
    await ev('H.party(4).flags.push("tut_tide"); H.battle("f1","forest")'); await wait(2600); await shot('f1-a'); await ev('document.querySelector(".foot .btn").click()'); await wait(700); await shot('f1-b'); await page.mouse.click(60, 480); await wait(900); await shot('f1-c');
  },
  async skill() {
    await ev('(()=>{const g=H.party(24,["kael","lyra","tobin","vex"]);g.flags.push("tut_tide");void H.battle("f3","field",70)})()'); await wait(3500);
    await page.getByText('Skill', { exact: true }).click(); await wait(500); await shot('skill-menu');
    await page.keyboard.press('Escape'); await wait(300); await page.getByText('Attack', { exact: true }).click(); await wait(500); await shot('skill-target');
    await ev('H.battle("f1","field",-80)'); await wait(3500); await shot('dusk'); await ev('H.battle("boss_mossback","cave",80)'); await wait(3500); await shot('dawn-cave');
  },
  async fx() {
    await ev('window.__battleSpeed = 0.5; H.party(4).flags.push("tut_tide"); H.battle("f1","field")'); await wait(4500);
    for (const k of process.env.FX ? [process.env.FX] : ['slash', 'fire', 'ice', 'bolt', 'holy', 'dark', 'heal', 'buff', 'poison', 'sleep', 'steal', 'smoke', 'meteor', 'bite']) {
      await ev(`H.fx("${k}")`);
      for (let i = 0; i < 3; i++) { await wait(330); await page.screenshot({ path: `${root}e2e/shots/fx-${k}-${i}.png`, clip: { x: 0, y: 180, width: 390, height: 380 } }); }
      await wait(1500);
    }
  },
  async subs() {
    const open = async (label: string, n: string) => { await ev(`[...document.querySelectorAll('#ui .row, #ui .cell')].find((r) => r.textContent.includes('${label}'))?.click()`); await wait(500); await shot('sub-' + n); };
    const setup = '(()=>{H.ui.fieldMenu("Brindle")})()';
    await ev('(()=>{const g=H.party(24,["kael","lyra","tobin","vex"]);g.gold=2400;for(const i of ["herb","ether","antidote","shard1","shard2","steelsword","chain"])g.inv[i]=3;g.party[0].hp=20;H.state.attune(g,"shard1","kael");g.party[0].attuned.sp=60;g.flags.push("met_elder","met_odile")})()');
    for (const l of ['Items', 'Skills', 'Equip', 'Shards', 'Status', 'Quests', 'Settings']) {
      await ev(setup); await wait(300); await open(l, l); await open(l === 'Shards' ? 'Ember' : 'Kael', l + '2'); if (l === 'Equip') await open('Weapon', 'Equip3');
      await ev('window.__clear = 1; document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))');
      await page.keyboard.press('Escape'); await wait(150); await page.keyboard.press('Escape'); await wait(150); await page.keyboard.press('Escape'); await wait(150); await page.keyboard.press('Escape'); await wait(150);
    }
    await ev('void H.ui.shop("brindleSmith","Smith")'); await wait(400); await open('Buy', 'Buy');
  },
  async boss() {
    await ev('H.party(6).flags.push("tut_tide"); H.battle("boss_mossback","cave")'); await wait(2600); await shot('boss-a'); for (let i = 0; i < 6; i++) { await wait(600); await shot('boss-' + 'bcdefg'[i]); if (i === 0) await ev('[...document.querySelectorAll(".btn")].find((b) => b.textContent === "Auto")?.click()'); }
  },
};
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(parts)) { console.log(n); await parts[n](); if (n !== 'title') await page.reload().then(() => page.waitForFunction('window.H')); }
await browser.close();
await server.close();
process.exit(0);
