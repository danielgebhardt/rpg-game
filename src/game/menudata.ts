/**
 * What the field menu knows before it is asked: who has better gear in the bag, what healing everyone costs, which
 * towns want the party back. Both looks draw from here, so they always agree. Pure.
 */
import { bondRank, PAIRS } from '../data/bonds';
import { boardCalls, bountiesOn, bountyStatus } from '../data/bounties';
import { CLASSES } from '../data/classes';
import { SMALL } from '../data/gifts';
import { ITEMS } from '../data/items';
import { MAPS, type MapDef } from '../data/maps';
import { SHARDS } from '../data/shards';
import { SKILLS, type Element } from '../data/skills';
import { gain, isGear, type Slot } from './gear';
import { mainStory, questLog, questTag, type QuestEntry, type StoryStep } from './quests';
import { quickHeal, quickHealUnlocked } from './quickheal';
import { allHeroes, canEquip, equip, hasFlag, heroAffinities, heroPerks, heroSkills, shardHolder, shardsAtHand, type GameState, type Hero } from './state';
import { teleportBlock, townOf, TOWNS, visited, type TownStop } from './teleport';

export const SLOTS: Slot[] = ['weapon', 'armor', 'accessory'];
export const SLOT_NAME: Record<Slot, string> = { weapon: 'Weapon', armor: 'Armor', accessory: 'Accessory' };

/** less than this is no change worth pointing at */
const ENOUGH = 0.01;

// ------------------------------------------------------------------ gear

/** One thing a hero could wear in a slot: from the bag, off someone else, what they have on, or nothing. */
export interface GearOption {
  id?: string;
  /** who is wearing it now */
  from?: Hero;
  gain: number;
}

/** Everything a hero could put in a slot, best for them first; the empty slot is always last. */
export function gearOptions(st: GameState, h: Hero, slot: Slot): GearOption[] {
  const fits = (id?: string) => !!id && ITEMS[id]?.kind === slot && canEquip(h.id, id);
  const now = h.equip[slot];
  const out: GearOption[] = Object.keys(st.inv).filter((id) => fits(id) && id !== now).map((id) => ({ id, gain: gain(h, slot, id) }));
  if (now) out.push({ id: now, from: h, gain: 0 });
  for (const o of st.party) {
    const id = o.equip[slot];
    if (o !== h && fits(id) && id !== now && !(st.inv[id!] > 0)) out.push({ id, from: o, gain: gain(h, slot, id) });
  }
  out.sort((a, b) => b.gain - a.gain || +(b.id === now) - +(a.id === now));
  return [...out, { gain: gain(h, slot, undefined) }];
}

/** What the other hero is left with if this one takes their piece: the old one, where they can wear it. */
export const leftWith = (h: Hero, slot: Slot, from: Hero) => {
  const old = h.equip[slot];
  return old && canEquip(from.id, old) ? old : undefined;
};

/** Puts an option on. Taking a piece off someone else hands them the old one, if they can wear it. */
export function wear(st: GameState, h: Hero, slot: Slot, o: GearOption) {
  if (o.from === h || o.id === h.equip[slot]) return;
  const other = o.from;
  const swap = other && leftWith(h, slot, other);
  if (other) equip(st, other, slot, undefined);
  equip(st, h, slot, o.id);
  if (other && swap) equip(st, other, slot, swap);
}

/** The piece in the bag that would help a hero most in a slot, if any would. An accessory with a rule of its own (not a small one) was picked for it, so nothing is put in its place. */
export function bestInBag(st: GameState, h: Hero, slot: Slot): string | undefined {
  const worn = ITEMS[h.equip.accessory ?? '']?.perk;
  if (slot === 'accessory' && worn && !SMALL.has(worn)) return undefined;
  let best: string | undefined;
  let most = ENOUGH;
  for (const id of Object.keys(st.inv)) {
    if (!(st.inv[id] > 0) || ITEMS[id]?.kind !== slot || !canEquip(h.id, id)) continue;
    const g = gain(h, slot, id);
    if (g > most) [best, most] = [id, g];
  }
  return best;
}

/** The slots where the bag holds something better. */
export const betterSlots = (st: GameState, h: Hero) => SLOTS.filter((s) => bestInBag(st, h, s));

/** "Better armor" for a hero's card, or ''. */
export function heroNote(st: GameState, h: Hero): string {
  const s = betterSlots(st, h);
  return s.length > 1 ? 'Better gear' : s.length ? `Better ${s[0]}` : '';
}

/** Puts on the best of the bag in every slot; returns the names of what is new. Nothing is taken off anyone else. */
export function wearBest(st: GameState, h: Hero): string[] {
  const on: string[] = [];
  for (const s of SLOTS) {
    const id = bestInBag(st, h, s);
    if (id && equip(st, h, s, id)) on.push(ITEMS[id].name);
  }
  return on;
}

/** Shards that nobody carries while somebody has room for one. */
export const freeShards = (st: GameState) => (st.party.some((h) => !h.attuned) ? shardsAtHand(st).filter((id) => !shardHolder(st, id)) : []);

// ------------------------------------------------------------------ healing

/** "Lyra has fallen. Use a Phoenix Plume or Raise.", or '' if everyone stands. */
function fallenText(st: GameState): string {
  const names = st.party.filter((h) => h.hp <= 0).map((h) => CLASSES[h.id].hero);
  if (!names.length) return '';
  const who = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} have` : `${names[0]} has`;
  return `${who} fallen. Use a ${ITEMS.plume.name} or ${SKILLS.raise.name}.`;
}

/** What Heal all would do right now, without doing it. `why` says why it can't. */
export function healPreview(st: GameState): { mp: number; why: string } {
  if (!quickHealUnlocked(st)) return { mp: 0, why: 'Tobin is not here.' };
  const r = quickHeal({ ...st, party: st.party.map((h) => ({ ...h })) });
  if (r.casts.length) return { mp: r.mp, why: '' };
  const well = r.full && !r.poisoned;
  // nobody left who could heal is not the same as no MP
  const healer = st.party.some((h) => h.hp > 0 && heroSkills(h).some((id) => SKILLS[id].field && SKILLS[id].kind === 'heal'));
  return { mp: 0, why: (well || !healer ? fallenText(st) : '') || (well ? 'Everyone is well.' : 'Not enough MP.') };
}
/** Heal all has a place in the menu from the day Tobin joins, also while he is away with the other pair. */
export const healKnown = (st: GameState) => allHeroes(st).some((h) => h.id === 'tobin');

// ------------------------------------------------------------------ the bag

export const BAG_TABS: { name: string; has: (id: string) => boolean; none: string }[] = [
  { name: 'Items', has: (id) => ITEMS[id]?.kind === 'use', none: 'Nothing to use.' },
  { name: 'Gear', has: (id) => isGear(ITEMS[id]), none: 'No spare gear.' },
  { name: 'Key', has: (id) => ITEMS[id]?.kind === 'key', none: 'No key items.' },
];
const KINDS = ['use', 'weapon', 'armor', 'accessory', 'key'];
/** What a tab of the bag shows, in order: gear that would help someone comes first. */
export function bagList(st: GameState, tab: number): string[] {
  const helps = (id: string) => +(isGear(ITEMS[id]) && st.party.some((h) => gainFor(h, id) > ENOUGH));
  return Object.keys(st.inv)
    .filter((id) => st.inv[id] > 0 && BAG_TABS[tab].has(id))
    .sort((a, b) => helps(b) - helps(a) || KINDS.indexOf(ITEMS[a].kind) - KINDS.indexOf(ITEMS[b].kind));
}
const gainFor = (h: Hero, id: string) => {
  const it = ITEMS[id];
  return isGear(it) && canEquip(h.id, id) ? gain(h, it.kind, id) : 0;
};

// ------------------------------------------------------------------ a hero

const EL: Record<string, string> = { fire: 'Fire', ice: 'Ice', bolt: 'Lightning', holy: 'Holy', dark: 'Dark' };
const elName = (e: Element) => EL[e] ?? e;

/** What a hero resists and is stronger with, in words. */
export function heroStrengths(h: Hero): [string, string][] {
  const els = [...new Set(heroAffinities(h))];
  if (!els.length) return [];
  const more = heroPerks(h).includes('mastery') ? 50 : 25;
  return [
    ['Resists', els.map(elName).join(', ')],
    ['Stronger', `${els.map(elName).join(', ')} skills, +${more}%`],
  ];
}

export interface Bond {
  name: string;
  art: string;
  rank: number;
  /** ranks there are talks for so far */
  most: number;
}

/** A hero's bonds with the companions met so far. */
export const heroBonds = (st: GameState, id: string): Bond[] =>
  PAIRS.filter((p) => p.pair.includes(id)).flatMap(({ pair, art }) => {
    const other = pair[0] === id ? pair[1] : pair[0];
    if (!allHeroes(st).some((h) => h.id === other)) return [];
    const rank = bondRank(st, pair);
    return [{ name: CLASSES[other].hero, art: rank ? SKILLS[art].name : '', rank, most: MOST_BOND }];
  });
export const MOST_BOND = 4;

export const shardLine = (h: Hero) => (h.attuned ? `${SHARDS[h.attuned.id].name}, ${h.attuned.sp} points` : 'None');

// ------------------------------------------------------------------ the map

export interface Stop {
  town: TownStop;
  /** where it is on the world map */
  x: number;
  y: number;
  here: boolean;
  /** what the party has going on there, in words */
  note: string;
  tag: '' | 'Reward' | 'Notice';
}

/** The board that hangs in a town, once it does (Brindle has none until the last chapter). */
const boardIn = (st: GameState, town: string) => (bountiesOn(town).length && (town !== 'brindle' || hasFlag(st, 'ch10_start')) ? town : '');

const inTown = (e: QuestEntry, t: TownStop) => e.kind === 'quest' && e.state !== 'done' && e.from.includes(t.name);

/** The towns the party has been to, as pins on the world map. */
export function mapStops(st: GameState, map: MapDef): Stop[] {
  const at = townOf(map);
  const log = questLog(st);
  return TOWNS.filter((t) => visited(st, t)).flatMap((town) => {
    const w = MAPS.world.warps.find((v) => v.to === town.id);
    if (!w) return [];
    const quests = log.filter((e) => inTown(e, town));
    const board = boardIn(st, town.id);
    const count = (s: string) => (board ? bountiesOn(board).filter((b) => bountyStatus(st, b.id) === s).length : 0);
    const claims = count('slain');
    const news = count('open');
    const paid = claims || quests.some((e) => questTag(e) && e.state === 'report');
    const plural = (n: number, s: string) => `${n} ${s}${n > 1 ? 's' : ''}`;
    // only where they were asked for: what they ask may be somewhere else, so such a town gets no tag of its own
    const note = [quests.length ? `Asked for here: ${quests.map((e) => e.title).join(', ')}` : '', claims ? plural(claims, 'bounty reward') : '', news ? plural(news, 'new notice') : ''].filter(Boolean).join('. ');
    return [{ town, x: w.x, y: w.y, here: town.id === at, note: note || (board && !boardCalls(st, board) ? 'Bounty board' : ''), tag: paid ? 'Reward' : news ? 'Notice' : '' }];
  });
}

/** Where the party is on the world map, if that can be said: on it, or in a place that opens onto it. */
export function partySpot(st: GameState, map: MapDef): { x: number; y: number } | undefined {
  if (map.kind === 'world') return { x: st.x, y: st.y };
  const town = townOf(map);
  return MAPS.world.warps.find((w) => w.to === (town || map.id));
}

const canTravel = (h: Hero) => heroSkills(h).includes('teleport');
/** Whoever can take the party to another town (Lyra, once she knows Teleport), if they are here. */
export const traveller = (st: GameState) => st.party.find(canTravel);

/** Why the party can't travel to a town now, or ''. */
export function travelBlock(st: GameState, map: MapDef): string {
  const l = traveller(st);
  if (!l) return allHeroes(st).some(canTravel) ? 'Lyra is not here to take you.' : 'No quick way to travel yet.';
  return teleportBlock(st, map) || (l.hp <= 0 ? 'Lyra has fallen.' : l.mp < SKILLS.teleport.mp ? 'Lyra has too little MP.' : '');
}

/** Rewards waiting to be collected: finished quests and beaten bounties. */
export const rewards = (st: GameState) => questLog(st).filter((e) => e.state === 'report').length;

// ------------------------------------------------------------------ the story

/** Where the main story goes next, for the top of the menu. */
export const nextStep = (st: GameState): StoryStep => mainStory(st);
