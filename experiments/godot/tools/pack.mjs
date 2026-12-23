// Collects the art's part lists into one file the game reads first: game/art.json (the pictures are fetched when needed).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'game/art');
const out = {};
for (const kind of fs.readdirSync(R).filter((k) => k[0] !== '.').sort()) for (const f of fs.readdirSync(path.join(R, kind)).sort()) {
  if (!f.endsWith('.json') || f.startsWith('art_')) continue;
  const { hash, ...m } = JSON.parse(fs.readFileSync(path.join(R, kind, f), 'utf8'));
  m.v = hash.slice(0, 6);
  out[`${kind}/${f.slice(0, -5)}`] = m;
}
fs.writeFileSync(path.join(R, '..', 'art.json'), JSON.stringify(out));
console.log(Object.keys(out).length, 'puppets');
