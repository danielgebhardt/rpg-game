/** Character looks: LOOKS plus the inline ones on map NPCs, under stable ids. And who is talking, for portraits. */
import { LOOKS, type Look } from '../../../../src/art/chars';
import { CLASSES } from '../../../../src/data/classes';
import { ENEMIES } from '../../../../src/data/enemies';
import { MAPS, type MapDef, type NpcDef } from '../../../../src/data/maps';

const canon = (l: Look) => JSON.stringify(Object.entries(l).sort(([a], [b]) => (a < b ? -1 : 1)));
const byContent = new Map<string, string>(Object.entries(LOOKS).map(([k, l]) => [canon(l), k]));

/** The id of a look: a LOOKS key, `mon:<enemy>`, or `look_<hash>` for an inline one (the same clothes, the same id). */
export function lookId(look: NpcDef['look']): string {
  if (typeof look === 'string') return look;
  const c = canon(look);
  let id = byContent.get(c);
  if (!id) {
    let h = 2166136261;
    for (let i = 0; i < c.length; i++) h = Math.imul(h ^ c.charCodeAt(i), 16777619);
    id = `look_${(h >>> 0).toString(36)}`;
    byContent.set(c, id);
  }
  return id;
}

export function allLooks(): Record<string, Look> {
  const out: Record<string, Look> = { ...LOOKS };
  for (const m of Object.values(MAPS)) for (const n of m.npcs) if (typeof n.look !== 'string') out[lookId(n.look)] = n.look;
  return out;
}

const HERO_BY_NAME = new Map(Object.values(CLASSES).map((c) => [c.hero, c.id]));
const MONSTER_BY_NAME = new Map(Object.values(ENEMIES).map((e) => [e.name, `mon:${e.id}`]));
/** speakers whose npc id or look doesn't resemble their name */
export const SPEAKERS: Record<string, string> = {
  Mother: 'woman',
  "Wick's Mother": 'woman',
  Sable: 'sable9',
  Morvane: 'morvane9',
  'Lord Morvane': 'morvane',
  'Lady Elianne': 'elianne',
  'Warden Ysolde': 'priest',
  'Elder Maren': 'elder',
  'Sister Odile': 'priest',
  'Silver Kael': 'mon:silverkael',
  "Morvane's Shadow": 'mon:morvaneshadow',
  'Dusk Legionary': 'mon:duskblade',
  'The other voice': 'mon:keepermorvane',
  "Bram's sailor": 'sailor',
};
/** voices with no face: boards, books, signs */
const FACELESS = new Set(['Bounties', 'Travel', 'The journal', 'The mirror', 'Black coach']);

const words = (s: string) => s.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && w !== 'the' && w !== 'lord' && w !== 'lady');
const HERE = (m: MapDef, ws: string[]) => m.npcs.find((n) => ws.some((w) => n.id.toLowerCase() === w)) ?? m.npcs.find((n) => ws.some((w) => w.length > 3 && n.id.toLowerCase().includes(w)));

/** The portrait for a speaker: a hero, someone on this map by name, whoever is being talked to, a look, a foe. */
export function speakerLook(who: string | undefined, map: MapDef | undefined, npc: NpcDef | undefined): string | undefined {
  if (!who || FACELESS.has(who)) return undefined;
  const hero = HERO_BY_NAME.get(who);
  if (hero) return hero;
  if (SPEAKERS[who]) return SPEAKERS[who];
  const ws = words(who);
  const here = map && HERE(map, ws);
  if (here) return lookId(here.look);
  if (npc) return lookId(npc.look);
  const own = ws.find((w) => LOOKS[w]);
  if (own) return own;
  const foe = MONSTER_BY_NAME.get(who);
  if (foe) return foe;
  for (const m of Object.values(MAPS)) {
    const n = m.npcs.find((x) => ws.some((w) => x.id.toLowerCase() === w));
    if (n) return lookId(n.look);
  }
  return undefined;
}
