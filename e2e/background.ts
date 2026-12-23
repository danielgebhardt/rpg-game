/**
 * Sound stops while the app is minimised and carries on when it is opened again.
 * Usage: npm run build && npx tsx e2e/background.ts
 */
import { phone, serve, sleep, tapGame } from './lib.ts';

const { url, close } = await serve();
const { browser, page, errors } = await phone();
const fail = (m: string) => {
  console.error('FAIL:', m);
  process.exitCode = 1;
};
/** The game's audio clock, and how many notes have been started so far. */
const audio = () => page.evaluate(() => {
  const w = window as any;
  return { state: w.__ac?.state as string, time: w.__ac?.currentTime as number, notes: w.__notes as number };
});
/** Headless pages never really get hidden, so say so the way the browser would. */
const setHidden = (hidden: boolean) => page.evaluate((h) => {
  Object.defineProperty(document, 'hidden', { configurable: true, value: h });
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: h ? 'hidden' : 'visible' });
  document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
}, hidden);
try {
  await page.addInitScript(() => {
    const w = window as any;
    w.__notes = 0;
    const make = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      w.__ac = this;
      w.__notes++;
      return make.call(this);
    };
  });
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await page.evaluate(() => { const g = (window as any).__rpg.game; return [g.scale.gameSize.width, g.scale.gameSize.height]; });
  await tapGame(page, W / 2, H / 2);
  await sleep(1500);
  const before = await audio();
  if (before.state !== 'running' || !before.notes) fail(`music is not playing on the title: ${JSON.stringify(before)}`);

  await setHidden(true);
  await sleep(500);
  const h1 = await audio();
  await sleep(2500);
  const h2 = await audio();
  if (h2.state !== 'suspended' || h2.time !== h1.time || h2.notes !== h1.notes) fail(`sound goes on while hidden: ${JSON.stringify([h1, h2])}`);
  else console.log('ok: sound stops while the app is minimised');

  await setHidden(false);
  await sleep(2500);
  const after = await audio();
  if (after.state !== 'running' || after.time <= h2.time || after.notes <= h2.notes) fail(`music did not carry on: ${JSON.stringify([h2, after])}`);
  else console.log('ok: the music carries on when the app is opened again');

  // switching away and straight back must not leave it silent
  await setHidden(true);
  await setHidden(false);
  await sleep(1000);
  const quick = await audio();
  if (quick.state !== 'running') fail(`silent after a quick switch: ${quick.state}`);
  else console.log('ok: a quick switch away and back keeps the music');
  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
