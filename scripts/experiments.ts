/**
 * Adds the look experiments to the built site: experiments/<name>/ is published at <site>/experiments/<name>/.
 * Run after `npm run build` (it writes into dist/). Used by .github/workflows/pages.yml.
 *
 * Each experiment is one of:
 *  - prebuilt: experiments/<name>/prebuilt/index.html exists, and prebuilt/ is copied as it is (e.g. a Godot web export);
 *  - built here: experiments/<name>/package.json has a `build` script that writes dist/ (`npm ci`, then `npm run build`).
 *
 * An experiment that fails, takes too long or is too big is left out with a warning, and the deploy goes on without it.
 * The second game (experiments/long-noon/) is not one of those: the opening screen leads there, so if it can't be built this
 * exits with an error and the site stays as it was. Its files are also added to the service worker, for offline play.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { SECOND_GAME, withSecondGame } from './lib/webapp.ts';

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
        console.log(`::${name === SECOND_GAME ? 'error' : 'warning'}::Experiment ${name} left out: ${e.message}`);
      },
    ),
  ),
);

const second = path.join(out, SECOND_GAME);
if (fs.existsSync(path.join(second, 'index.html'))) {
  const files = fs.readdirSync(second, { withFileTypes: true, recursive: true }).filter((f) => f.isFile()).map((f) => path.relative(second, path.join(f.parentPath, f.name)).split(path.sep).join('/'));
  const sw = path.join(root, 'dist', 'sw.js');
  fs.writeFileSync(sw, withSecondGame(fs.readFileSync(sw, 'utf8'), files));
} else process.exitCode = 1;
