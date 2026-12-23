/**
 * Plays the main game's chapter playthroughs (`e2e/chapterN.ts` at the top of the repository) in this version. Needs a server.
 *   npx tsx e2e/story.ts 2 3 [--shots]     several chapters run side by side; pictures go to e2e/shots/
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const dir = import.meta.dirname;
const args = process.argv.slice(2);
mkdirSync(path.join(dir, '.story'), { recursive: true });
/** Places where the windows are laid out differently here: the battle commands are a grid, and shards are opened by name. */
const OURS: [RegExp, string][] = [
  [/'\.\/lib\.ts'/, "'../storylib.ts'"],
  [/key\('ArrowDown', 150\);(\s+await key\('z', 400\); \/\/ Skill)/, "key('ArrowRight', 150);$1"],
  [/await tapGame\(page, x \+ 30, .*\);/, "await page.getByText('Shards', { exact: true }).first().click(); await sleep(400);"],
  [/t\.endsWith\('tier 2'\)/, "/^Tier 2/.test(t)"],
  [/s === 'Ember Shard, tier 2'/, "/^Tier 2/.test(s)"],
];
const results = await Promise.all(args.filter((a) => /^\d+$/.test(a)).map((n) => new Promise<number>((done) => {
  const src = readFileSync(path.join(dir, `../../../e2e/chapter${n}.ts`), 'utf8');
  const file = path.join(dir, `.story/chapter${n}.ts`);
  writeFileSync(file, OURS.reduce((s, [a, b]) => s.replace(a, b), src));
  const p = spawn('npx', ['tsx', file, ...args.filter((a) => a.startsWith('--'))], { stdio: 'pipe' });
  for (const s of [p.stdout, p.stderr]) s.on('data', (d: Buffer) => process.stdout.write(d.toString().replace(/^(?=.)/gm, `ch${n} `)));
  p.on('close', (code) => done(code ?? 1));
})));
process.exit(results.some(Boolean) ? 1 : 0);
