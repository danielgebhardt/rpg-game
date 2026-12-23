/** What colour the day is on a map: a wash over the whole screen, by how far the story has got. SPOILERS. */
import type { NoonMap } from '../data/maps';

const NIGHT = 0x0a1040;
/** colour and strength */
export function washOf(m: NoonMap, flags: string[]): [number, number] {
  const has = (f: string) => flags.includes(f);
  if (m.sea) return has('storm') && !has('landed') ? [NIGHT, 0.5] : m.id.startsWith('becalm') && !has('beat_doldrum') ? [0xa89868, 0.24] : [NIGHT, 0];
  // the only shade in the city of noon, under its sea wall
  if (m.id === 'oldharbour') return [0x182c70, 0.3];
  if (m.id === 'solenne') return [0xffe090, 0.1];
  if (m.kind !== 'town') return [NIGHT, 0];
  // two threads: the long gold end of an afternoon
  if (has('thread_2')) return [0xf07830, 0.17];
  // the first thread undone: about three in the afternoon
  if (has('thread_1')) return [0xf0a040, 0.1];
  if (has('ch1_done')) return [NIGHT, 0];
  // before the sun is put right, morning only gets as far as a red line
  return has('smudge') ? [0x6a3040, 0.22] : [NIGHT, 0.42];
}
