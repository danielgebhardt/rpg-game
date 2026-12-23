/** Checks that every ground the main game's legend can give, for each kind and theme, has a texture of its own here (no browser needed). */
import { readFileSync } from 'node:fs';
import type { MapDef, MapKind, Theme } from '../../../src/data/maps';
import { cellAt, fillerFor } from '../../../src/world/legend';
import { isGround, material } from '../src/world/materials';

const slots: Record<string, number> = JSON.parse(readFileSync(new URL('../public/art/ground.json', import.meta.url), 'utf8')).slots;
const KINDS: MapKind[] = ['world', 'town', 'interior', 'cave', 'tower', 'keep'];
const THEMES: (Theme | undefined)[] = [undefined, 'ash', 'moor', 'snow', 'ice', 'coast', 'sunken', 'kiln', 'slag', 'forge', 'mirror', 'vale', 'manor', 'crypt', 'camp', 'dusk'];
/** walls, roofs, water: drawn in other ways */
const BUILT = /(Top|TopB|Face|Lit|Window)$|^(window|slate|water|lava|bridge[HV]|void)$/;
const chars = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));
const bad = new Set<string>();
const uses = new Map<string, string>();
const name = (n: number) => Object.keys(slots).find((k) => slots[k] === n)!;
for (const kind of KINDS)
  for (const theme of THEMES) {
    const m = { kind, theme, rows: [chars.join('')] } as unknown as MapDef;
    const bases = chars.map((_, x) => cellAt(m, x, 0, new Set()).base).concat(fillerFor(kind, theme)?.base ?? []);
    for (const b of bases) {
      if (BUILT.test(b)) continue;
      if (!isGround(b)) bad.add(`${b} (${kind}/${theme ?? '-'})`);
      else uses.set(b, name(material(b, slots).slot));
    }
  }
for (const [b, s] of uses) if (/^(grass|carpet)/.test(s) && !/^(grass|carpet|forest|mountain)/.test(b)) bad.add(`${b} -> ${s}`);
console.log([...uses].map(([b, s]) => (b === s ? b : `${b}->${s}`)).join(' '));
if (bad.size) throw new Error('grounds without a texture: ' + [...bad].join(', '));
console.log('every ground has its texture');
