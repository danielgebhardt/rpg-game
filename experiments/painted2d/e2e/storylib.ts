/**
 * Stands in for the main game's `e2e/lib.ts`, so its chapter playthroughs can drive this version (see story.ts):
 * the same helpers, and a `window.__rpg` that answers like the Phaser game does.
 */
import { chromium, type Page } from 'playwright';

export const serve = async () => ({ url: `${process.env.P2D_URL ?? 'http://localhost:5199/'}?res=0.4`, close: () => {} });

export async function phone() {
  const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message + (e.stack?.split('\n')[1] ?? '')));
  page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errors.push(m.text()));
  await page.addInitScript(SHIM);
  current = page;
  return { browser, page, errors };
}

/** The only taps by screen place are on the title: they start a new game and skip the prologue. */
export async function tapGame(page: Page, x: number, y: number) {
  const on = (k: string) => page.evaluate(`window.__rpg.game.scene.isActive('${k}')`) as Promise<boolean>;
  if (!(await on('title'))) return void (await page.touchscreen.tap(x, y));
  await sleep(600);
  await page.touchscreen.tap(195, 420);
  await page.getByText('New Game').first().click({ timeout: 8000 });
  for (let i = 0; i < 100 && !(await on('world')); i++) {
    await page.keyboard.press('Enter');
    await sleep(150);
  }
}
let current: Page | null = null;
/** The scripts wait a fixed second for a new map; drawing in software takes longer, so a long wait also waits for the map. */
export async function sleep(ms: number) {
  await new Promise((r) => setTimeout(r, ms));
  if (ms >= 1000) await current?.waitForFunction('window.__rpg?.settled()', null, { timeout: 12000 }).catch(() => {});
}

const SHIM = `(() => {
  window.__battleSpeed = 6;
  const S = 'dawnshard-painted2d.settings.v1';
  if (!localStorage.getItem(S)) localStorage.setItem(S, JSON.stringify({ music: false, sound: false, textSpeed: 3, partyBar: true }));
  const h = () => window.__p2d;
  const inBattle = () => !!h()?.battle && h().scene() === h().battle;
  const active = (k) => {
    if (!h()?.scene || document.getElementById('boot')) return false;
    if (k === 'battle') return inBattle();
    if (k === 'gameover') return !!document.querySelector('.gameover, .over');
    if (k === 'title') return h().scene() === h().title;
    return k === 'world' && !!h().world()?.player && h().scene() !== h().title;
  };
  // which kind of window is on top, as the pixel game names them
  const top = () => {
    if (!h()?.ui.busy) return undefined;
    const w = [...document.querySelectorAll('#ui .talk, #ui .pick, #ui .list, #ui .sheet')].pop();
    if (!w) return 'other';
    if (w.classList.contains('talk')) return w.querySelector('.askrow') && w.querySelector('.more') ? 'choose' : 'say';
    return w.classList.contains('sheet') ? 'sheet' : 'choose';
  };
  const ui = { get busy() { return h().ui.busy; }, get top() { return top(); }, get modals() { return top() ? [{ kind: top() }] : []; }, panelX: 8 };
  const world = new Proxy({}, {
    get(_, k) {
      const w = h().world();
      if (!w) return undefined;
      if (k === 'tapAt') return (x, y) => void w.tapAt(Math.floor(x / 16), Math.floor(y / 16));
      if (k === 'warp') return (...a) => void w.warp(...a);
      if (k === 'ui') return ui;
      if (k === 'moving') return w.player ? w.player.t < 1 : true;
      if (k === 'children') return { list: [...document.querySelectorAll('#ui *')].filter((e) => !e.children.length).map((e) => ({ type: 'BitmapText', visible: true, text: e.textContent })) };
      if (k === 'cells') return w.terrain.cells;
      const v = w[k];
      return typeof v === 'function' ? v.bind(w) : v;
    },
  });
  const battle = new Proxy({}, {
    get(_, k) {
      const b = h().battle;
      if (!b) return undefined;
      if (k === 'ui') return ui;
      if (k === 'activeHero') return b.active;
      // what tells one state of a foe from another: its figure and the colours laid over it
      if (k === 'enemyViews') return b.actors.enemy.map((a, i) => ({ spr: { texture: { key: [a.rig, a.tint, a.hue].join() } }, aura: a.aura && { tintTopLeft: a.aura }, learned: b.b.enemies[i].m?.learned }));
      if (k === 'infoT') return { text: document.querySelector('.bt .menu .info')?.textContent ?? '' };
      const v = b[k];
      return typeof v === 'function' ? v.bind(b) : v;
    },
  });
  window.__rpg = {
    game: {
      scale: { gameSize: { width: innerWidth, height: innerHeight }, zoom: 1 },
      scene: { isActive: active, getScene: (k) => (k === 'battle' ? battle : world), getScenes: () => ['title', 'world', 'battle'].filter(active).map((key) => ({ scene: { key }, sys: { settings: { key } } })) },
    },
    settled: () => { const w = h()?.world?.(); return inBattle() || (!!w?.player && (!w.busy || h().ui.busy)); },
    get world() { return h()?.world?.() ? world : undefined; },
    get battle() { return h()?.battle ? battle : undefined; },
    newHero: (...a) => h().newHero(...a),
    healAll: (st) => h().healAll(st),
  };
})()`;
