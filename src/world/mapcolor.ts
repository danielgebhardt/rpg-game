/** The colours of a map drawn small: one for each tile. */
import type { Cell } from './legend';

export function mapColor(c: Cell): number {
  const b = c.base;
  if (b === 'water') return 0x2f63ae;
  if (b === 'lava') return 0xe8702a;
  if (/^(mountain|.*peak)$/.test(b)) return 0x7c7674;
  if (/^(roof|house|window|canvas|slate|vesper)/.test(b)) return 0xb4684c;
  if (b === 'path' || b.startsWith('bridge') || b === 'dock') return 0xd8c69c;
  if (/forest|wood$/.test(b) || (c.solid && !!c.obj && /tree|pine|palm|gnarl/i.test(c.obj))) return 0x2f6638;
  if (/Top$|Face$|void|^gap$/.test(b)) return 0x20243c;
  if (/grass|flowers|vale/.test(b)) return 0x5c9850;
  return c.solid ? 0x6c6870 : 0xa49c90;
}
