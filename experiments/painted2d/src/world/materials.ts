/** Which ground texture (ground.json slot) each legend base tile uses, with a tint where it has to borrow another's. */
export interface Mat3 { slot: string; tint: number }

/** base tile -> texture slots to try in order, each with a tint for when it stands in for something else */
const TABLE: Record<string, [string, number?][]> = {
  grass: [['grass']],
  grass2: [['grass2'], ['grass', 0xe8f0c8]],
  flowers: [['flowers'], ['grass2'], ['grass', 0xfff4d8]],
  path: [['path']],
  sand: [['sand']],
  wood: [['wood']],
  cave: [['cave', 0xcaccd4]],
  stone: [['stone', 0xc4c2cc]],
  stoneDark: [['stoneDark'], ['stone', 0x9a94ac]],
  ash: [['ash'], ['cave', 0xc8b0a4]],
  moor: [['moor'], ['grass', 0xc0b090]],
  moor2: [['moor2'], ['grass2', 0xb0a0a0]],
  bog: [['bog'], ['cave', 0x8a9a70]],
  snow: [['snow'], ['sand', 0xe8f4ff]],
  snow2: [['snow2'], ['snow', 0xdce8f8], ['sand', 0xd0e0f4]],
  ice: [['ice'], ['stone', 0xb8e4ff]],
  sand2: [['sand2'], ['sand', 0xe8dcc0]],
  sunken: [['sunken'], ['stone', 0x80b4ac]],
  kiln: [['kiln'], ['sand', 0xd8b0a0]],
  kiln2: [['kiln2'], ['sand', 0xc49c94]],
  slag: [['slag'], ['cave', 0xb09088]],
  forgeFloor: [['forgeFloor'], ['stoneDark', 0xd8a890], ['stone', 0xa88070]],
  glassFloor: [['glassFloor'], ['stone', 0xb0d0ec]],
  vale: [['vale'], ['grass', 0xffc878]],
  vale2: [['vale2'], ['grass2', 0xf0b070]],
  valeflowers: [['valeflowers'], ['flowers', 0xffc890], ['grass', 0xffd090]],
  parquet: [['parquet'], ['wood', 0xd8a0a0]],
  crypt: [['crypt'], ['stone', 0x90a0b8]],
  dusk: [['dusk'], ['stoneDark', 0xc0a8e0], ['stone', 0x8878a8]],
  carpet: [['carpet'], ['wood', 0xd05060]],
  dock: [['dock'], ['wood', 0xc8b8a0]],
  lamplit: [['lamplit'], ['stone', 0xffe8a8]],
};
/** bases that are the same ground as another */
const SAME: Record<string, string> = { forest: 'grass', mountain: 'grass', moorwood: 'moor', moorpeak: 'moor', ashpeak: 'ash', glasswood: 'kiln', glasspeak: 'kiln' };

export function material(base: string, slots: Record<string, number>): { slot: number; tint: number } {
  for (const [s, t] of TABLE[SAME[base] ?? base] ?? [[base], ['stone']] as [string, number?][]) if (slots[s] !== undefined) return { slot: slots[s], tint: t ?? 0xffffff };
  return { slot: slots.grass ?? 0, tint: 0xffffff };
}
/** is this base ground at all (rather than a wall, a house or water)? */
export const isGround = (base: string) => base in TABLE || base in SAME;
