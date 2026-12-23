import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
/** The browser for dev checks: the machine's own Playwright and Chromium, with WebGL drawn on the CPU. */
const req = createRequire(import.meta.url);
let pw: any;
for (const p of ['playwright', '../../../node_modules/playwright', process.env.PW_DIR ?? '/opt/node22/lib/node_modules/playwright']) {
  try { pw = req(p); break; } catch { /* next */ }
}
const exe = process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium';
export const launch = () => pw.chromium.launch({ ...(existsSync(exe) ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
