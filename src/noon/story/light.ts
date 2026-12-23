/** What colour the day is on a map: a wash over the whole screen, by how far the story has got. SPOILERS. */
import type { NoonMap } from '../data/maps';

const NIGHT = 0x0a1040;
/** colour and strength */
export function washOf(m: NoonMap, flags: string[]): [number, number] {
  const has = (f: string) => flags.includes(f);
  if (m.sea) return has('storm') && !has('landed') ? [NIGHT, 0.5] : m.id.startsWith('becalm') && !has('beat_doldrum') ? [0xa89868, 0.24] : [NIGHT, 0];
  if (m.kind !== 'town' || has('ch1_done')) return [NIGHT, 0];
  // before the sun is put right, morning only gets as far as a red line
  return has('smudge') ? [0x6a3040, 0.22] : [NIGHT, 0.42];
}
