/**
 * Adds the look experiments to the built site: experiments/<name>/ is published at <site>/experiments/<name>/.
 * Run after `npm run build` (it writes into dist/). Used by .github/workflows/pages.yml.
 *
 * Each experiment is one of:
 *  - prebuilt: experiments/<name>/prebuilt/index.html exists, and prebuilt/ is copied as it is (e.g. a Godot web export);
 *  - built here: experiments/<name>/package.json has a `build` script that writes dist/ (`npm ci`, then `npm run build`).
 *
 * An experiment that fails, takes too long or is too big is left out with a warning, and the deploy goes on without it.
 * The pages the games lead to (`GAME_PAGES`: the second game, and the first in HD-2D) are not among those: if one can't be built this
 * exits with an error and the site stays as it was. Their files are also added to the service worker, for offline play.
 * `npx tsx scripts/experiments.ts <name>...` builds only those (for checks).
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { GAME_PAGES, withGamePages } from './lib/webapp.ts';

const TIMEOUT_MS = 5 * 60_000;
/** GitHub Pages sites may be 1 GB in all, so one experiment can't use it up */
const MAX_BYTES = 200 * 1024 * 1024;

const root = path.resolve(import.meta.dirname, '..');
const from = path.join(root, 'experiments');
const out = path.join(root, 'dist', 'experiments');

const run = (cwd: string, args: string[], signal: AbortSignal) =>
  new Promise<void>((ok, fail) => {
    // its own process group, so a timeout takes the build's children down too
    const p = spawn('npm', args, { cwd, stdio: 'inherit', detached: true });
    const stop = () => {
      try {
        process.kill(-p.pid!, 'SIGKILL');
      } catch {
        /* already gone */
      }
    };
    signal.addEventListener('abort', stop, { once: true });
    p.on('error', fail);
    p.on('exit', (code) => (code === 0 ? ok() : fail(new Error(signal.aborted ? 'timed out' : `npm ${args.join(' ')} exited with ${code}`))));
  });

const size = (dir: string): number =>
  fs.readdirSync(dir, { withFileTypes: true, recursive: true }).reduce((n, f) => (f.isFile() ? n + fs.statSync(path.join(f.parentPath, f.name)).size : n), 0);

async function publish(name: string) {
  const dir = path.join(from, name);
  let built = path.join(dir, 'prebuilt');
  if (!fs.existsSync(path.join(built, 'index.html'))) {
    if (!fs.existsSync(path.join(dir, 'package.json'))) throw new Error('has neither prebuilt/index.html nor package.json');
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    await run(dir, ['ci', '--no-audit', '--no-fund'], signal);
    await run(dir, ['run', 'build'], signal);
    built = path.join(dir, 'dist');
  }
  if (!fs.existsSync(path.join(built, 'index.html'))) throw new Error('the build has no index.html');
  const bytes = size(built);
  if (bytes > MAX_BYTES) throw new Error(`is ${Math.round(bytes / 1048576)} MB, over the limit of ${MAX_BYTES / 1048576} MB`);
  fs.cpSync(built, path.join(out, name), { recursive: true });
  return bytes;
}

const names = fs.existsSync(from)
  ? fs.readdirSync(from, { withFileTypes: true }).filter((d) => d.isDirectory() && /^[a-z0-9-]+$/.test(d.name)).map((d) => d.name)
  : [];
// names on the command line build only those, and leave the others in dist/ as they are
const only = process.argv.slice(2);
if (only.length) for (const n of only) fs.rmSync(path.join(out, n), { recursive: true, force: true });
else fs.rmSync(out, { recursive: true, force: true });
await Promise.all(
  names.filter((n) => !only.length || only.includes(n)).map((name) =>
    publish(name).then(
      (bytes) => console.log(`experiment ${name}: published (${(bytes / 1048576).toFixed(1)} MB)`),
      (e: Error) => {
        fs.rmSync(path.join(out, name), { recursive: true, force: true });
        console.log(`::${name in GAME_PAGES ? 'error' : 'warning'}::Experiment ${name} left out: ${e.message}`);
      },
    ),
  ),
);

const kept: Record<string, string[]> = {};
for (const name of Object.keys(GAME_PAGES)) {
  const dir = path.join(out, name);
  if (fs.existsSync(path.join(dir, 'index.html'))) kept[name] = fs.readdirSync(dir, { withFileTypes: true, recursive: true }).filter((f) => f.isFile()).map((f) => path.relative(dir, path.join(f.parentPath, f.name)).split(path.sep).join('/'));
  else if (!only.length || only.includes(name)) process.exitCode = 1;
}
const sw = path.join(root, 'dist', 'sw.js');
const text = fs.readFileSync(sw, 'utf8');
// already filled in when this ran before on the same build
if (!only.length || !text.includes('const KEPT = {"')) fs.writeFileSync(sw, withGamePages(text, kept));
