/** Shared helpers for the browser checks: a static server for dist/ and a phone-sized Chromium. */
import { chromium, type Browser, type Page } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.join(import.meta.dirname, '..', 'dist');
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.css': 'text/css', '.woff2': 'font/woff2' };

export function serve(prefix = '/rpg-game/'): Promise<{ url: string; close: () => void }> {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent((req.url || '/').split('?')[0]);
    if (!url.startsWith(prefix)) return void res.writeHead(404).end();
    let file = path.join(DIST, url.slice(prefix.length));
    if (url.endsWith('/')) file = path.join(file, 'index.html');
    if (!file.startsWith(DIST) || !fs.existsSync(file)) return void res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) =>
    server.listen(0, '127.0.0.1', () => {
      const port = (server.address() as { port: number }).port;
      resolve({ url: `http://127.0.0.1:${port}${prefix}`, close: () => server.close() });
    }),
  );
}

/** `pick`: start at the opening screen that picks a game, instead of at the first game's title. */
export async function phone(pick = false): Promise<{ browser: Browser; page: Page; errors: string[] }> {
  const exe = process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium';
  const browser = await chromium.launch({
    ...(fs.existsSync(exe) ? { executablePath: exe } : {}),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  });
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, hasTouch: true, isMobile: true });
  if (!pick) await ctx.addInitScript('window.__noPick = true');
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return { browser, page, errors };
}

/** Logical game pixels -> CSS pixels on the page. */
export async function toCss(page: Page, x: number, y: number) {
  return page.evaluate(
    ([x, y]) => {
      const g = (window as any).__rpg.game;
      const z = g.scale.zoom;
      const at = g.canvas.getBoundingClientRect();
      return { x: at.left + x * z, y: at.top + y * z };
    },
    [x, y],
  );
}

export async function tapGame(page: Page, x: number, y: number) {
  const p = await toCss(page, x, y);
  await page.touchscreen.tap(p.x, p.y);
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The middle of the row or line that says `label` in the scene on top (a menu row's words sit left in it), in logical pixels. */
export async function spotOf(page: Page, label: string): Promise<{ x: number; y: number }> {
  const find = () =>
    page.evaluate((label) => {
      const g = (window as any).__rpg.game;
      for (const s of g.scene.getScenes(true).reverse())
        for (const o of [...s.children.list].reverse()) {
          if (o.type !== 'BitmapText' || !o.visible || o.text !== label) continue;
          return { x: o.x - o.originX * o.width + o.width / 2, y: o.y - o.originY * o.height + o.height / 2 };
        }
      return null;
    }, label);
  for (let i = 0; i < 20; i++) {
    const at = await find();
    if (at) return at;
    await sleep(100);
  }
  throw new Error(`nothing on the screen says "${label}"`);
}

export async function tapRow(page: Page, label: string) {
  const at = await spotOf(page, label);
  await tapGame(page, at.x, at.y);
}
