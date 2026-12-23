/**
 * The smallest scene another game can make with this renderer: its own textures, walls, tree, foe and person.
 * Look at it with `npx vite` and /tools/sample.html, or /tools/sample.html#ship for a deck at sea with night falling
 * across it (neither is part of the published page).
 */
import type { MapDef } from '../core/data/maps';
import { cellAt } from '../core/world/legend';
import { PixelCanvas } from '../core/engine/pixel';
import { definePerson } from '../src/art/chars';
import { defineFoe } from '../src/art/monsters';
import { monster, person, WALK } from '../src/cast';
import { Diorama } from '../src/gfx/diorama';
import { crystal, PROPS, TREES } from '../src/gfx/props';
import { Sprite3D } from '../src/gfx/sprite';
import { Stage } from '../src/gfx/stage';
import { blocks, definePix, shingles } from '../src/gfx/tex';

definePix('sample:paving', () => blocks([0xb89860, 0xd0b078, 0xe4c890, 0xf4e0b0], 5, 16, 8));
definePix('sample:roof', () => shingles([0x8a5a10, 0xb87c18, 0xe0a428, 0xf4c850], 6));
TREES['sample:tree'] = { ...TREES.tree, tint: 0xffd070 };
PROPS['sample:shard'] = (c, a) => crystal(c, a.x, c.h(a.x, a.z), a.z, 1.4, 0x60e0ff, 0.1);
definePerson('sample:guide', { hair: 0xe8e4dc, clothes: 0x2a4a7a, pants: 0x4a3a2a, skin: 0xb8845c, accent: 0xe07a3a }, { beard: 'full', cape: 0x8a3020 });
defineFoe('sample:blob', () => {
  const p = new PixelCanvas(24, 18);
  p.ellipse(12, 10, 10, 7, 0xd8a058);
  p.rect(7, 8, 2, 2, 0x201010);
  p.rect(14, 8, 2, 2, 0x201010);
  p.outline(0x1c1018);
  return p;
});

const ship = location.hash === '#ship';
const sea = ['~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~', '~~~........~~~', '~~..........~~', '~~.k........~~', '~~.......B..~~', '~~..........~~', '~~~........~~~', '~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~'];
const rows = ship ? sea : ['TTTTTTTTTTTTTT', 'T............T', 'T..rrrrrr....T', 'T..RRRRRR..b.T', 'T..hwhDhw....T', 'T.....=......T', 'T.b...=...T..T', 'T.....=......T', 'T.....=......T', 'TTTTTTTTTTTTTT'];
const map = { id: 'sample', name: '', kind: ship ? 'interior' : 'town', rows, music: '', npcs: [], warps: [], chests: [], triggers: [] } as unknown as MapDef;
const none = new Set<string>();
const d = new Diorama(map, none, false, ship ? { sea: {}, exits: [], areas: [], mood: { nightX: 7.5, fog: 0x7ab0cc, back: 0x7ab0cc, fogNear: 6, fogFar: 26 } } : {
  cells: (x, y) => {
    const c = cellAt(map, x, y, none);
    return c.obj === 'tree' ? { ...c, obj: 'sample:tree' } : c.obj === 'bush' ? { ...c, obj: 'sample:shard' } : c;
  },
  exits: [],
  areas: [],
  filler: { base: 'grass', obj: 'sample:tree' },
  ground: { grass: 'sample:paving' },
  grows: { grass: null },
  house: { roof: 'sample:roof', roofB: 'sample:roof' },
  mood: { sun: 0xffe0a0, sunPower: 3.6 },
  air: [['motes', 1]],
});
const stage = new Stage(document.getElementById('app')!);
stage.scene.add(d.group);
stage.emitters = d.emitters;
stage.setMood(d.mood);
const guide = new Sprite3D(person('sample:guide'));
guide.setFrame(WALK.down);
guide.position.set(6.5, d.height(6.5, 6.6), 6.6);
const foe = new Sprite3D(monster('sample:blob', undefined, true));
foe.position.set(9, d.height(9, 7.4), 7.4);
stage.scene.add(guide, foe);
stage.target.set(7, 0.6, 5.6);
Object.assign(window, { __stage: stage });
const loop = (n: number) => {
  stage.render(1 / 30);
  if (n > 0) requestAnimationFrame(() => loop(n - 1));
  else document.title = 'ready';
};
loop(8);
