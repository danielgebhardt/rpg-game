/** What a win brings: given to the party at once, and told on one card (`src/ui/results.ts`, HD-2D's `ui/results.ts`). */
import { CLASSES, xpToNext, type Stats } from '../data/classes';
import { ITEMS } from '../data/items';
import { SKILLS } from '../data/skills';
import { SHARDS, spForXp } from '../data/shards';
import { addItem, gainShardSp, gainXp, heroSkills, heroStats, levelCap, shardNodes, type GameState, type Hero } from './state';

export interface HeroResult {
  id: string;
  name: string;
  level: number;
  /** levels gained */
  up: number;
  /** how full the XP bar is, before and after (0 to 1); after a new level it fills from nothing */
  from: number;
  to: number;
  /** nothing more to gain for now */
  capped: boolean;
  /** 'HP +11', 'ATK +3'... */
  stats: string[];
  /** new skills, and what opened on the hero's shard */
  news: string[];
  /** what comes next, in small print (the second game's callings) */
  next?: string;
}
export interface Results {
  xp: number;
  gold: number;
  /** calling points (the second game) */
  cp?: number;
  heroes: HeroResult[];
  /** 'Hi-Ether', 'Mega Tonic x2' */
  found: string[];
}

const STATS: [keyof Stats, string][] = [['hp', 'HP'], ['mp', 'MP'], ['atk', 'ATK'], ['def', 'DEF'], ['mag', 'MAG'], ['spd', 'SPD']];

export function winResults(st: GameState, won: { xp: number; gold: number; drops: string[] }): Results {
  const cap = levelCap(st);
  const share = (h: Hero) => (h.level >= cap ? 1 : Math.min(1, h.xp / xpToNext(h.level)));
  const before = st.party.map((h) => ({ level: h.level, stats: heroStats(h), skills: heroSkills(h), nodes: shardNodes(h).map((n) => n.name), share: share(h) }));
  st.gold += won.gold;
  for (const h of st.party) gainXp(h, won.xp, cap);
  const after = st.party.map((h) => ({ stats: heroStats(h), skills: heroSkills(h) }));
  gainShardSp(st, spForXp(won.xp));
  for (const d of won.drops) addItem(st, d, 1);
  const count = new Map<string, number>();
  for (const d of won.drops) count.set(d, (count.get(d) ?? 0) + 1);
  return {
    xp: won.xp,
    gold: won.gold,
    heroes: st.party.map((h, i) => {
      const [b, a] = [before[i], after[i]];
      const up = h.level - b.level;
      return {
        id: h.id,
        name: CLASSES[h.id].hero,
        level: h.level,
        up,
        from: up ? 0 : b.share,
        to: share(h),
        capped: h.level >= cap,
        stats: STATS.filter(([k]) => a.stats[k] > b.stats[k]).map(([k, n]) => `${n} +${a.stats[k] - b.stats[k]}`),
        news: [
          ...a.skills.filter((s) => !b.skills.includes(s)).map((s) => (s === 'teleport' ? 'New: Teleport, in Map & travel' : `New skill: ${SKILLS[s]?.name ?? s}`)),
          ...shardNodes(h).filter((n) => !b.nodes.includes(n.name)).map((n) => `${SHARDS[h.attuned!.id].name}: ${n.name}`),
        ],
      };
    }),
    found: [...count].map(([id, n]) => (n > 1 ? `${ITEMS[id].name} x${n}` : ITEMS[id].name)),
  };
}
/** Something on the card is worth a fanfare. */
export const anyLevel = (r: Results) => r.heroes.some((h) => h.up > 0);
