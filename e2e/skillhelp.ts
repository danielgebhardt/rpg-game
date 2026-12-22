/**
 * Skill descriptions, in a phone-sized Chromium. In battle, tapping a skill shows what it does and only a
 * second tap uses it. In the field menu's Skills list every skill can be read; heals cast on a second tap.
 * Usage: npm run build && npx tsx e2e/skillhelp.ts [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame } from './lib.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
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
const shot = async (name: string) => SHOTS && page.screenshot({ path: path.join(SHOTS, `${name}.png`) });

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
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 14));
    s.party[1].hp = 20; // someone to heal from the field menu
  });

  // ---- battle: tap once to read, tap again to use
  await ev(() => void (window as any).__rpg.world.battle('t1'));
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 5000 });
  await sleep(1800);
  await key('ArrowDown', 150);
  await key('z', 400); // Kael: Skill
  const list = await ev(() => {
    const sc = (window as any).__rpg.game.scene.getScene('battle');
    return { info: sc.infoT.text as string, shown: sc.infoT.visible as boolean };
  });
  ok(list.shown && list.info.length > 10, `the skill list opens with a description: "${list.info.replace(/\n/g, ' ')}"`, 'no description when the skill list opened');
  /** where a row's label is drawn, in game pixels */
  const labelAt = (name: string) =>
    page.evaluate((n) => {
      const sc = (window as any).__rpg.game.scene.getScene('battle');
      const t = sc.children.list.find((o: any) => o.type === 'BitmapText' && o.visible && o.text === n);
      return t ? { x: t.x + 10, y: t.y + 4 } : null;
    }, name);
  const cleave = await labelAt('Cleave');
  if (!cleave) throw new Error('Cleave is not in the list');
  await tapGame(page, cleave.x, cleave.y);
  await sleep(300);
  const after1 = await ev(() => {
    const sc = (window as any).__rpg.game.scene.getScene('battle');
    return { info: sc.infoT.text as string, facts: sc.infoF.text as string, top: sc.ui.top as string, modals: sc.ui.modals.length as number };
  });
  ok(after1.info.includes('Sweeps across every foe'), 'one tap on Cleave shows its description', `one tap showed "${after1.info}"`);
  ok(after1.facts.startsWith('All foes'), `with details: "${after1.facts.replace(/\n/g, ' ')}"`, `details were "${after1.facts}"`);
  ok(after1.top === 'choose', 'and the list is still open (nothing used yet)', 'one tap used the skill');
  await shot('skill-01-battle-help');
  await tapGame(page, cleave.x, cleave.y);
  await sleep(400);
  const after2 = await ev(() => {
    const sc = (window as any).__rpg.game.scene.getScene('battle');
    return { active: sc.activeHero as number, infoShown: sc.infoT.visible as boolean };
  });
  ok(after2.active === 1 && !after2.infoShown, 'a second tap uses Cleave (all foes, so Lyra is up next) and hides the help', `second tap: ${JSON.stringify(after2)}`);
  // Lyra: Skill opens on her list too; finish the round with keys
  await key('ArrowDown', 150);
  await key('z', 400);
  const lyra = await ev(() => (window as any).__rpg.game.scene.getScene('battle').infoT.text as string);
  ok(lyra.includes('fire magic'), 'Lyra\'s list opens on Fire with its description', `Lyra's list showed "${lyra}"`);
  await key('x', 300);
  await key('ArrowUp', 150);
  await key('ArrowUp', 150);
  await key('ArrowUp', 150);
  await key('ArrowUp', 150);
  await ev(() => { const b = (window as any).__rpg.battle.b; for (const e of b.enemies) e.hp = 1; });
  for (let i = 0; i < 12 && (await ev(() => (window as any).__rpg.game.scene.isActive('battle'))); i++) await key('z', 400);
  for (let i = 0; i < 40 && (await ev(() => (window as any).__rpg.game.scene.isActive('battle'))); i++) await key('z', 250);
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 15000 });
  await sleep(800);

  // ---- field menu: Skills
  await key('x', 600); // open the field menu
  await key('ArrowDown', 120);
  await key('ArrowDown', 120); // Skills (Quick Heal is in the menu with Tobin)
  await key('z', 400);
  await key('ArrowDown', 120);
  await key('ArrowDown', 120); // Tobin
  await key('z', 400);
  const help0 = await ev(() => {
    const sc = (window as any).__rpg.world;
    const texts = sc.children.list.filter((o: any) => o.type === 'BitmapText' && o.visible).map((o: any) => o.text as string);
    return texts.join(' | ').replace(/\n/g, ' ');
  });
  ok(help0.includes('Restores 35 HP') && help0.includes('Tap again to use'), 'the field Skills list shows Heal\'s description', `field help: ${help0}`);
  await key('ArrowDown', 120);
  await key('ArrowDown', 120); // Ward: battle only
  const help1 = await ev(() => (window as any).__rpg.world.children.list.filter((o: any) => o.type === 'BitmapText' && o.visible).map((o: any) => o.text as string).join(' | ').replace(/\n/g, ' '));
  ok(help1.includes('25% less damage') && help1.includes('Only in battle'), 'a battle-only skill can still be read in the field', `field help: ${help1}`);
  await shot('skill-02-field-help');
  await key('ArrowUp', 120);
  await key('ArrowUp', 120); // back to Heal
  await key('z', 400); // cast
  await key('ArrowDown', 120); // Lyra (20 HP)
  await key('z', 400);
  const lyraHp = await ev(() => (window as any).__rpg.world.ctx().st.party[1].hp as number);
  ok(lyraHp > 20, `Heal still casts from the field (Lyra ${lyraHp} HP)`, 'Heal did not cast from the field');
  ok(!errors.length, 'no page errors', `page errors: ${errors.join('; ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
