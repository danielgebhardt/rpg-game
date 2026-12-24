/** Sprite sheets of The Long Noon's people, heroes and foes: who they are built like, and what they carry. */
import { HERO_IDS, HEROES } from '../../../src/noon/data/heroes';
import { FOE_ART } from '../../../src/noon/art/foes';
import { bigApple, PEOPLE, rooster, sunNear } from '../../../src/noon/art/people';
import type { CallingId } from '../../../src/noon/data/callings';
import { CALLINGS } from '../../../src/noon/data/callings';
import type { PixelCanvas } from '../../../src/engine/pixel';
import { definePerson, type Build } from '../../hd2d/src/art/chars';
import { enhance } from '../../hd2d/src/art/monauto';
import { fighter as anyFighter, person as anyone, WALK, type Pose } from '../../hd2d/src/cast';
import { makeSheet, type Sheet } from '../../hd2d/src/gfx/sprite';
import { SCULPTED } from './foes';

export { WALK, type Pose };

const woman = { dims: 'woman', fem: true } as const;
const old = { dims: 'old', old: true } as const;
const child = { dims: 'child' } as const;
const HERO_BUILD: Record<string, Partial<Build>> = {
  maris: { ...woman, body: 'tunic', hair: 'tied', eyes: 0x3a6a8a, belt: 0x7a4c28, scarf: true, gloves: 0x6a4428, boots: 0x5c3c2a },
  juno: { ...woman, body: 'armor', hair: 'short', eyes: 0x4a2c18, belt: 0x8a3a2a, cape: 0xb03a28, boots: 0x7a5030 },
  teo: { hair: 'swept', eyes: 0x3a7a5a, belt: 0x8a6030, apron: 0x7a5236, boots: 0x4a3828 },
  smudge: { ...child, body: 'robe', hair: 'short', eyes: 0xf8f0ff, mantle: true },
};
const BUILD: Record<string, Partial<Build>> = {
  nw_bram: { ...old, hair: 'short', beard: 'full', belt: 0x3a2a20, scarf: true },
  nw_tobin: { body: 'robe', hair: 'short', beard: 'short', mantle: true, belt: 0x8a6030, old: true },
  nw_ringer: { body: 'robe', hair: 'short', mantle: true, belt: 0xe0b040 },
  nw_merchant: { hair: 'short', beard: 'moustache', apron: 0xe8dcc0, belt: 0x5a3a20 },
  nw_baker: { ...woman, body: 'dress', hair: 'bun', apron: 0xf4f0e8 },
  nw_oldman: { ...old, hair: 'bald', beard: 'full', prop: 'cane', belt: 0x4a3222 },
  nw_woman: { ...woman, body: 'dress', hair: 'tied', apron: 0xf0e8dc },
  nw_boy: { ...child, hair: 'short', belt: 0x5a3a20 },
  nw_harbourboy: { ...child, hair: 'swept', scarf: true, belt: 0x3a2a20 },
  nw_snorer: { hair: 'bald', beard: 'moustache', belt: 0x4a3222 },
  nw_nell: { ...woman, ...old, body: 'dress', hair: 'bun', apron: 0xb8c8c8 },
  nw_sailor: { hair: 'short', beard: 'short', stripes: true, belt: 0x3a2a20, scarf: true },
  nw_farmer: { hair: 'short', beard: 'moustache', belt: 0x5a3a20 },
  nw_guard: { body: 'armor', hair: 'short', prop: 'spear', belt: 0x5a3a20 },
  nw_orrin: { ...old, body: 'robe', hair: 'long', beard: 'full', prop: 'staff', belt: 0xe0b040 },
  nw_teo: HERO_BUILD.teo,
  nw_juno: HERO_BUILD.juno,
  nw_sunguard: { body: 'armor', hair: 'short', prop: 'spear', cape: 0xc85030 },
  nw_halla: { ...woman, hair: 'tied', apron: 0x5a3c28, prop: 'hammer', gloves: 0x4a3020 },
  nw_dockwoman: { ...woman, hair: 'short', belt: 0x3a2a20, scarf: true },
  nw_ysolt: { ...woman, ...old, body: 'dress', hair: 'bun', apron: 0x7a5236 },
  nw_crier: { hair: 'swept', beard: 'moustache', mantle: true, belt: 0xc83a3a },
  nw_market: { ...woman, body: 'dress', hair: 'long', apron: 0xf4e8c8 },
  nw_hats: { ...woman, body: 'dress', hair: 'bob' },
  nw_noble: { body: 'robe', hair: 'swept', beard: 'short', mantle: true, belt: 0xe8c048 },
  nw_liomum: { ...woman, body: 'dress', hair: 'long', mantle: true, belt: 0xf0d890 },
  nw_oldgent: { ...old, body: 'robe', hair: 'swept', beard: 'moustache', prop: 'cane', mantle: true, belt: 0xe8c048 },
  nw_sweeper: { ...old, hair: 'short', beard: 'short', prop: 'staff' },
  nw_keeper3: { ...woman, body: 'robe', hair: 'long', mantle: true, prop: 'staff' },
  nw_lio: { ...child, hair: 'swept', belt: 0xe8c048 },
  nw_lioshade: { ...child, hair: 'swept', eyes: 0xf8f0ff },
  nw_clerk: { hair: 'short', body: 'robe', belt: 0x3a3a8a },
  nw_picker: { ...woman, hair: 'tied', apron: 0xe8d8a8 },
  nw_wenna: { ...woman, body: 'dress', hair: 'bun', apron: 0xffffff },
  nw_ilse: { ...woman, ...old, body: 'dress', hair: 'long' },
  nw_rowan: { ...old, hair: 'bald', beard: 'short', prop: 'cane' },
  nw_bedboy: { ...child, body: 'robe', hair: 'short' },
  nw_bedman: { ...old, body: 'robe', hair: 'bald', beard: 'full' },
  nw_cook5: { hair: 'bald', beard: 'moustache', apron: 0xffffff },
  nw_reader: { ...woman, body: 'dress', hair: 'bob' },
  nw_nurse: { body: 'robe', hair: 'short', apron: 0xffffff },
  nw_keeper6: { hair: 'tied', mantle: true, prop: 'staff', gloves: 0xe8d8a0 },
  nw_dunn: { ...old, hair: 'short', beard: 'full', belt: 0x4a3828 },
  nw_raker: { ...old, hair: 'bald', beard: 'full', prop: 'staff' },
  nw_oda: { ...woman, ...old, hair: 'tied', apron: 0x5a3c28, gloves: 0x4a3020 },
  nw_tamsin: { ...woman, ...old, body: 'dress', hair: 'long', mantle: true },
  nw_jory: { ...child, hair: 'spiky' },
  nw_pip: { ...child, fem: true, hair: 'pigtails', body: 'dress' },
  nw_kilnman: { hair: 'bald', beard: 'short', apron: 0x5a3c28, gloves: 0x3a2820 },
  nw_packer: { ...woman, hair: 'bob', apron: 0xc8b078 },
  nw_blower: { hair: 'short', beard: 'moustache', apron: 0x6a4a3a, prop: 'staff' },
  nw_keeper4: { ...woman, body: 'robe', hair: 'long', mantle: true, prop: 'staff' },
  nw_odalys: { ...woman, body: 'robe', hair: 'long', mantle: true, belt: 0xf0b030 },
  nw_benna: { ...woman, body: 'robe', hair: 'bob', mantle: true, belt: 0xc8d0ff },
  nw_vex: { ...old, hair: 'tied', beard: 'short', scarf: true, belt: 0x6a4a30, cape: 0x1c3a3c },
  nw_storeday: { hair: 'short', apron: 0xffffff },
  nw_innkeep: { ...woman, body: 'dress', hair: 'bun', apron: 0xd8d0f0 },
  nw_ines: { ...woman, body: 'dress', hair: 'pigtails' },
  nw_rafe: { hair: 'swept', scarf: true, belt: 0x2a2040 },
  nw_farmer2: { hair: 'short', beard: 'full', belt: 0x5a3a20 },
  nw_lamplighter: { hair: 'short', mantle: true, prop: 'staff' },
  nw_girl: { ...child, fem: true, body: 'dress', hair: 'pigtails' },
  nw_sailor2: { hair: 'short', stripes: true, belt: 0x3a2a20 },
  nw_captain: { ...old, hair: 'short', beard: 'full', mantle: true, belt: 0xe8c048, prop: 'sword' },
  nw_tarry: { ...woman, body: 'dress', hair: 'long', eyes: 0xf8f0ff, mantle: true, belt: 0xe8c860 },
  nw_second: { body: 'armor', hair: 'short', eyes: 0xf8f0ff, cape: 0x3a2e60 },
  nw_umber: { ...woman, ...old, body: 'dress', hair: 'bun', eyes: 0xf8f0ff, mantle: true },
  nw_dwindle: { ...old, hair: 'bald', beard: 'full', eyes: 0xf8f0ff },
  nw_doorshade: { body: 'armor', hair: 'short', prop: 'spear', eyes: 0xf8f0ff },
  nw_crier6: { hair: 'swept', beard: 'moustache', mantle: true, eyes: 0xf8f0ff },
  nw_fruit6: { ...woman, body: 'dress', hair: 'long', apron: 0x9a8ac0, eyes: 0xf8f0ff },
  nw_sweep6: { ...old, hair: 'short', prop: 'staff', eyes: 0xf8f0ff },
  nw_kid6: { ...child, hair: 'spiky', eyes: 0xf8f0ff },
  nw_hider1: { ...child, hair: 'short', eyes: 0xf8f0ff, scarf: true },
  nw_hider2: { ...child, fem: true, body: 'dress', hair: 'pigtails', eyes: 0xf8f0ff },
  nw_hider3: { ...child, hair: 'swept', eyes: 0xf8f0ff },
  nw_fisher6: { ...old, hair: 'short', beard: 'full', prop: 'staff', eyes: 0xf8f0ff },
  nw_lady6: { ...woman, body: 'dress', hair: 'bun', mantle: true, eyes: 0xf8f0ff },
  nw_player6: { hair: 'swept', beard: 'moustache', body: 'robe', mantle: true, cape: 0x5a2050, eyes: 0xf8f0ff },
  nw_keeper7: { ...woman, body: 'robe', hair: 'bob', mantle: true, eyes: 0xf8f0ff },
  nw_halcyon: { ...woman, body: 'dress', hair: 'long', mantle: true, belt: 0xf0b030, cape: 0xf0c860 },
  nw_little: { ...child, fem: true, body: 'dress', hair: 'long' },
  nw_hobb: { hair: 'short', beard: 'moustache', mantle: true },
  nw_aurel7: { body: 'armor', hair: 'swept', cape: 0xb83a30 },
  nw_box: { ...old, hair: 'short', beard: 'full', apron: 0x6a5a40, prop: 'staff' },
  nw_thimble: { ...woman, ...old, body: 'dress', hair: 'bun', apron: 0xf4f0e8 },
  nw_fenn: { hair: 'short', mantle: true },
  nw_laundry: { ...woman, body: 'dress', hair: 'bun', apron: 0xf4f0e8 },
  nw_lampboy: { ...child, hair: 'spiky', scarf: true },
  nw_oldmaid: { ...woman, ...old, body: 'dress', hair: 'bun', mantle: true },
  nw_dot: { ...child, fem: true, body: 'dress', hair: 'pigtails', apron: 0xf4f0e8 },
  nw_keeper8: { ...woman, body: 'dress', hair: 'bob', apron: 0xf4f0e8 },
  nw_matron: { ...woman, body: 'dress', hair: 'bun', apron: 0xffffff },
  nw_sleepA: { hair: 'short', body: 'robe', beard: 'moustache' },
  nw_sleepB: { ...woman, body: 'dress', hair: 'long' },
  nw_sleepC: { ...old, hair: 'bald', body: 'robe', beard: 'full' },
  nw_ebba: { ...woman, ...old, body: 'dress', hair: 'bun', mantle: true, scarf: true, belt: 0xe8c860 },
  nw_tansy: { ...child, fem: true, body: 'dress', hair: 'pigtails', scarf: true },
  nw_sorrel: { ...woman, hair: 'tied', mantle: true, prop: 'staff', scarf: true, gloves: 0x5a3c28 },
  nw_osk: { ...old, hair: 'short', beard: 'full', stripes: true, scarf: true },
  nw_bolster: { hair: 'bald', beard: 'moustache', apron: 0xf4f0e8 },
  nw_quill: { ...woman, body: 'dress', hair: 'bob', apron: 0xe8d8a8 },
  nw_fern: { ...woman, body: 'dress', hair: 'long', apron: 0xf8f0e0, scarf: true },
  nw_hale: { ...old, body: 'robe', hair: 'swept', beard: 'full', mantle: true, prop: 'cane', belt: 0xe8d070 },
  nw_moondark: { ...woman, ...old, body: 'robe', hair: 'long', mantle: true, belt: 0x8088c0, eyes: 0xe8ecff },
  nw_moon: { ...woman, ...old, body: 'robe', hair: 'long', mantle: true, belt: 0xffffff },
  nw_fettle: { ...old, hair: 'short', beard: 'full', scarf: true, belt: 0xe8dcc0, prop: 'staff' },
  nw_corrie: { ...child, hair: 'spiky', scarf: true, belt: 0x5a3c28 },
  nw_posy: { ...child, fem: true, body: 'dress', hair: 'pigtails' },
  nw_odd: { ...woman, ...old, body: 'dress', hair: 'bun', mantle: true, stripes: true, scarf: true },
  nw_zeph: { ...woman, body: 'dress', hair: 'long', apron: 0xffffff },
  nw_likeness: { ...woman, body: 'dress', hair: 'long', mantle: true, cape: 0xf0c040 },
  nw_madder: { ...woman, ...old, hair: 'tied', apron: 0xe07848, gloves: 0xc83828 },
  nw_taper: { hair: 'swept', beard: 'moustache', mantle: true, prop: 'staff', belt: 0xffd070 },
  nw_tibb: { ...old, hair: 'short', body: 'robe', mantle: true, prop: 'cane' },
  nw_cricket: { ...child, hair: 'spiky', scarf: true },
  nw_twill: { ...child, fem: true, body: 'dress', hair: 'spiky', mantle: true },
  nw_flitt: { hair: 'swept', body: 'robe', mantle: true, cape: 0x2a1830, belt: 0xe04858 },
  nw_nod: { ...woman, ...old, body: 'dress', hair: 'bun', apron: 0xf0f0ff },
  nw_wimple: { ...child, body: 'robe', hair: 'spiky' },
  nw_hark: { ...woman, body: 'dress', hair: 'tied', apron: 0xf4ecd8 },
  nw_eave: { ...old, body: 'robe', hair: 'swept', beard: 'full', eyes: 0xf8f0ff, prop: 'cane' },
  nw_penumbra: { ...woman, body: 'robe', hair: 'long', eyes: 0xf8f0ff, mantle: true },
};
const MAGIC = { maris: 0x80d0ff, juno: 0xffc860, teo: 0xa0ffc8, smudge: 0xb080ff };

for (const [id, look] of Object.entries(PEOPLE)) definePerson(id, look, BUILD[id]);
for (const id of HERO_IDS) {
  definePerson(id, HEROES[id].look, HERO_BUILD[id]);
  // a hero fights with whatever their calling carries
  for (const w of new Set(Object.values(CALLINGS).map((c) => c.weapon))) definePerson(`${id}:${w}`, HEROES[id].look, HERO_BUILD[id], { weapon: w, magic: MAGIC[id] });
}
export const fighter = (id: string, calling: CallingId) => anyFighter(`${id}:${CALLINGS[calling].weapon}`);

/** Whoever isn't built like a person: one picture, whichever way they face. */
const ODD: Record<string, { art: () => PixelCanvas; px: number; lit?: boolean }> = { nw_rooster: { art: () => rooster()[0], px: 58 }, nw_noon: { art: sunNear, px: 46, lit: true }, nw_apple: { art: bigApple, px: 40 } };
const odd = new Map<string, Sheet>();
export function person(look: string): Sheet {
  const o = ODD[look];
  if (!o) return anyone(look);
  let s = odd.get(look);
  if (!s) {
    const d = enhance(o.art());
    const c = d.canvas;
    // he shines by himself, so all of him glows a little
    odd.set(look, (s = makeSheet(Array.from({ length: 18 }, () => c), o.px, 1, o.lit ? Array.from({ length: 18 }, () => c) : undefined)));
  }
  return s;
}

const foes = new Map<string, Sheet>();
/** `map`: as it stands on a map, a little smaller than in battle. */
export function foeSheet(id: string, map = false): Sheet {
  const k = `${id}:${map}`;
  let s = foes.get(k);
  if (!s) {
    const d = SCULPTED[id]?.() ?? enhance(FOE_ART[id]());
    s = makeSheet([d.canvas], map ? 46 : 34, 1, d.glow ? [d.glow] : undefined);
    foes.set(k, s);
  }
  return s;
}

const faces = new Map<string, HTMLCanvasElement>();
/** A foe small enough for the strip of turns. */
export function foeFace(id: string): HTMLCanvasElement {
  let src = faces.get(id);
  if (!src) {
    const p = FOE_ART[id]();
    src = document.createElement('canvas');
    src.width = p.w;
    src.height = p.h;
    src.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(p.data), p.w, p.h), 0, 0);
    faces.set(id, src);
  }
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  c.getContext('2d')!.drawImage(src, 0, 0);
  c.className = 'sprite';
  return c;
}
