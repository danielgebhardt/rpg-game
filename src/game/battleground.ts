/** Where a battle in 2D is fought: the map's own backdrop, or one that fits the place better. */
import type { MapDef } from '../data/maps';

export type Backdrop = MapDef['battleBg'] | 'coast' | 'grotto' | 'drowned' | 'icecave';

export function backdropFor(bg: MapDef['battleBg'], map?: Pick<MapDef, 'id' | 'theme' | 'kind'>): Backdrop {
  if (!map) return bg;
  if (map.theme === 'coast') return 'coast';
  if (bg === 'cave' && /^barrow/.test(map.id)) return 'crypt';
  if (bg === 'cave' && /^lighthouse/.test(map.id)) return 'drowned';
  if (bg === 'cave' && /^(grotto|cove)/.test(map.id)) return 'grotto';
  if (bg === 'snow' && map.theme === 'ice' && map.kind === 'cave') return 'icecave';
  return bg;
}
