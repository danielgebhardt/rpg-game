// A picture of every map (or every enemy troop): node tools/survey.mjs out/ maps|troops [part parts] [filter]
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const [, , out, what, part = '0', parts = '1', filter = ''] = process.argv;
const here = path.dirname(fileURLToPath(import.meta.url));
createRequire(import.meta.url)('../game/core.js');
const ids = JSON.parse(DS.req(what, '{}')).map((m) => (typeof m === 'string' ? m : m.id)).filter((id) => new RegExp(filter || '.').test(id)).filter((_, i) => i % +parts === +part);
const cmds = ['wait 2', 'req noEnc {"on":true}', 'req chapter {"n":9}', 'wait 5'];
for (const id of ids) {
  if (what === 'maps') cmds.push(`eval DS.req('debug.warp',JSON.stringify({map:'${id}'}))`, 'wait 3.2', `shot ${id}`);
  else cmds.push(`req debug.battle {"troop":"${id}"}`, "until globalThis.DSAsk==='choose'||globalThis.DSAsk==='say'", 'wait 0.4', `shot ${id}`, 'key F9', 'wait 1.2');
}
console.log(ids.join(' '));
console.log(execFileSync('node', [path.join(here, 'shot.mjs'), out, cmds.join('; '), '--dsf=0.55'], { encoding: 'utf8', maxBuffer: 1e8 }).split('\n').filter((l) => /error|!|core/i.test(l) && !/404/.test(l)).join('\n'));
