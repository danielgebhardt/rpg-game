/** Which art a place uses: the set its walls and furniture come from, and what lies outside its rooms. */
import { MAPS, type MapDef } from '@game/data/maps';
import { fillerFor } from '@game/world/legend';

export type Built = 'room' | 'masonry' | 'rock' | 'open';
/** how a map is put together: a furnished room, built halls, natural rock, or open country */
export const builtAs = (m: MapDef): Built => (m.kind === 'interior' ? 'room' : m.kind === 'tower' || m.kind === 'keep' ? 'masonry' : m.kind === 'cave' ? 'rock' : 'open');

/** the set of a map's walls: names `wall_<set>_n` (rooms), `wallstone_<set>_n` (masonry) or `cliff_<set>_n` (rock); '' = the general art */
export function wallSet(m: MapDef): string {
  const t = m.theme;
  switch (builtAs(m)) {
    case 'room': {
      if (/^(gullwreck|isle_hold)$/.test(m.id)) return 'ship';
      if (t === 'manor' || t === 'camp') return t;
      const town = MAPS[m.exit?.to ?? ''];
      if (town?.theme === 'coast' || town?.id === 'wyn') return 'coast';
      return /^(ash|moor|forest|snow|kiln|vale)$/.test(m.battleBg) ? m.battleBg : 'home';
    }
    case 'masonry':
      if (t === 'vale') return 'glasshouse';
      if (t) return t;
      return m.battleBg === 'cave' && m.kind === 'keep' ? 'crypt' : m.kind;
    case 'rock':
      return t ?? (m.battleBg === 'mine' ? 'mine' : '');
    default:
      return t === 'ash' ? 'dusk' : '';
  }
}

/** atlases with the art of that set, best first (they override the general ones by name) */
export function setAtlases(m: MapDef): string[] {
  const s = wallSet(m);
  if (!s) return [];
  const b = builtAs(m);
  return b === 'room' ? [`rooms-${s}`] : b === 'masonry' ? [`stone-${s}`] : b === 'rock' ? [`rock-${s}`] : m.rows.some((r) => r.includes('#')) ? [`stone-${s}`] : [];
}

/** single buildings that stand in the open although their maps are built like dungeons */
const STANDS_IN: Record<string, string> = { isle_quiet: 'isle_cove', glasshouse: 'manor_grounds', frost_chapel: 'frostmarch', wyn_chapel: 'wyn' };
export interface Outdoors { map: MapDef; base: string; obj: string; tint: number; tree: number }
/** the country round a room, for the cutaway view; null deep inside a bigger building */
export function outdoorsOf(m: MapDef): Outdoors | null {
  const id = STANDS_IN[m.id] ?? (m.kind === 'interior' ? m.exit?.to : undefined);
  const town = id ? MAPS[id] : undefined;
  if (!town || town.kind !== 'town') return null;
  const f = fillerFor('town', town.theme)!;
  const t = town.theme;
  // the last light of day: blue for most places, embers and violet where the sky is
  const tint = t === 'ash' ? 0x7c5060 : t === 'camp' ? 0x5c5080 : t === 'moor' ? 0x6c64a0 : t === 'vale' ? 0x745878 : t === 'snow' ? 0x40548c : t === 'coast' ? 0x445c80 : t === 'kiln' ? 0x645080 : 0x54689c;
  return { map: town, base: f.base, obj: f.obj!, tint, tree: t === 'snow' || t === 'kiln' || t === 'coast' ? 0x46587e : t === 'vale' ? 0x7c5a72 : 0x56688e };
}
