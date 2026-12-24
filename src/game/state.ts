/**
 * The saved game: party, inventory, gold, story flags and where the party stands.
 * Pure TS (no Phaser) so the rules can be unit-tested.
 */
import { CLASSES, EARLY_MAX, MAX_LEVEL, skillsAt, statsAt, xpToNext, type Stats } from '../data/classes';
import { ITEMS } from '../data/items';
import { SKILLS } from '../data/skills';
import { MAPS, type Dir } from '../data/maps';
import { autoAlone as alone, sameSave } from './saveslots';
import { HEARTS, newSp, SHARDS, TIER1_SP, nodesFor, nodesOpen, tier2For, tier2Open, type Perk, type ShardNode } from '../data/shards';
import type { Element } from '../data/skills';

export interface Hero {
  id: string;
  level: number;
  xp: number;
  hp: number;
  mp: number;
  equip: { weapon?: string; armor?: string; accessory?: string };
  /** what seeds have added for good */
  grown?: Partial<Stats>;
  poison?: boolean;
  /** the Dawnshard piece this hero is attuned to, and the Shard Points it has earned */
  attuned?: { id: string; sp: number };
  /** chapter 7: the shards have been through the Dawnforge, so boards run on to tier 2 */
  tier2?: boolean;
  /** chapter 7: this hero's own quest is done, which opens the last node of tier 2 */
  heart?: boolean;
}

export interface GameState {
  version: 1;
  party: Hero[];
  inv: Record<string, number>;
  gold: number;
  flags: string[];
  map: string;
  x: number;
  y: number;
  dir: Dir;
  steps: number;
  playtime: number;
  /** when this copy was written to a save slot (ms) */
  savedAt?: number;
  /** Shard Points of shards no hero is holding right now */
  shardSp?: Record<string, number>;
  /** Bram's ship on the world map once he lends it, and whether the party is aboard */
  ship?: { x: number; y: number };
  sailing?: boolean;
  /** chapter 6, the split: the pair not being played right now, and where they are waiting */
  away?: { party: Hero[]; map: string; x: number; y: number; dir: Dir };
  /** the scene that plays on arriving here and isn't over yet: closing the app in the middle of it plays it again on Continue */
  then?: string;
  /** the battles of that scene already won (resume.ts) */
  fought?: string[];
  /** the tiles of each dungeon the party has seen, for the small map (world/seen.ts) */
  seen?: Record<string, string>;
  /** where the last random fight won left the Dawn Tide, and in which place (night.ts) */
  tide?: { at: string; v: number };
  /** tier 2 of the shard boards costs more since version 2; an older save has its points counted up once (`migrate`) */
  spScale?: 2;
  /** which of the save slots this game was last saved to or loaded from */
  slot?: ManualSlot;
  /** when this game was first saved: what tells two games apart */
  born?: number;
}

export function newHero(id: string, level = 1): Hero {
  const cls = CLASSES[id];
  const h: Hero = { id, level, xp: 0, hp: 0, mp: 0, equip: { ...cls.start } };
  const s = heroStats(h);
  h.hp = s.hp;
  h.mp = s.mp;
  return h;
}

export function newGame(): GameState {
  return {
    version: 1,
    party: [newHero('kael')],
    inv: { herb: 3 },
    gold: 60,
    flags: [],
    map: 'kael_house',
    x: 4,
    y: 3,
    dir: 'down',
    steps: 0,
    playtime: 0,
    spScale: 2,
  };
}

/** The shard nodes this hero has open. */
export function shardNodes(h: Hero): ShardNode[] {
  if (!h.attuned) return [];
  const { id, sp } = h.attuned;
  if (!SHARDS[id]) return [];
  const open = nodesFor(id, h.id).slice(0, nodesOpen(id, sp));
  if (h.tier2) {
    open.push(...tier2For(id, h.id).slice(0, tier2Open(id, sp)));
    if (h.heart && HEARTS[h.id]) open.push(HEARTS[h.id]);
  }
  return open;
}

/**
 * The Dawnforge remakes every shard: boards run on to tier 2. Points a finished shard piled up past its sixth
 * node had nowhere to go, so each shard counts on from there and the new nodes open one by one.
 */
export function raiseShards(st: GameState) {
  for (const h of allHeroes(st)) {
    if (h.tier2) continue;
    h.tier2 = true;
    if (h.attuned) h.attuned.sp = Math.min(h.attuned.sp, TIER1_SP);
  }
  for (const id of Object.keys(st.shardSp ?? {})) st.shardSp![id] = Math.min(st.shardSp![id], TIER1_SP);
}

/** Stats including equipment and shard bonuses. */
export function heroStats(h: Hero): Stats {
  const s = statsAt(CLASSES[h.id], h.level);
  const add = (b?: Partial<Stats>) => {
    if (b) for (const k of Object.keys(b) as (keyof Stats)[]) s[k] += b[k] ?? 0;
  };
  for (const id of Object.values(h.equip)) if (id) add(ITEMS[id]?.bonus);
  for (const n of shardNodes(h)) add(n.stats);
  add(h.grown);
  return s;
}

/** The hero's stats if `slot` held `itemId` instead (for comparing gear before equipping). */
export function statsWith(h: Hero, slot: 'weapon' | 'armor' | 'accessory', itemId: string | undefined): Stats {
  const old = h.equip[slot];
  h.equip[slot] = itemId;
  try {
    return heroStats(h);
  } finally {
    h.equip[slot] = old;
  }
}

/** Stat changes from putting `itemId` in `slot`, e.g. "DEF 12>15 SPD 9>8"; '' when nothing changes. */
export function gearDelta(h: Hero, slot: 'weapon' | 'armor' | 'accessory', itemId: string | undefined): string {
  const a = heroStats(h);
  const b = statsWith(h, slot, itemId);
  const keys: (keyof Stats)[] = ['atk', 'def', 'mag', 'spd', 'hp', 'mp'];
  return keys
    .filter((k) => a[k] !== b[k])
    .map((k) => `${k.toUpperCase()} ${a[k]}>${b[k]}`)
    .join(' ');
}

/** Class skills by level, then the attuned shard's skills. */
export const heroSkills = (h: Hero) => {
  const nodes = shardNodes(h);
  const old = new Set(nodes.flatMap((n) => (n.replaces ? [n.replaces] : [])));
  return [...skillsAt(CLASSES[h.id], h.level), ...nodes.flatMap((n) => (n.skill && !old.has(n.skill) ? [n.skill] : []))];
};
export const heroAffinities = (h: Hero): Element[] => shardNodes(h).flatMap((n) => (n.affinity ? [n.affinity] : []));
/** Gifts of the shard they hold and of the gear they wear. */
export const heroPerks = (h: Hero): Perk[] => [...shardNodes(h).flatMap((n) => (n.perk ? [n.perk] : [])), ...Object.values(h.equip).flatMap((id) => ITEMS[id ?? '']?.perk ?? [])];

// ------------------------------------------------------------------ shards

/** Shards the party has recovered (they are key items in the bag). */
export const ownedShards = (st: GameState) => Object.keys(SHARDS).filter((id) => (st.inv[id] ?? 0) > 0);
/** Every hero, including the pair waiting elsewhere while the party is split (chapter 6). */
export const allHeroes = (st: GameState) => [...st.party, ...(st.away?.party ?? [])];
export const shardHolder = (st: GameState, id: string) => allHeroes(st).find((h) => h.attuned?.id === id);
/** Shards the heroes being played can see and move: not the ones the other pair is carrying. */
export const shardsAtHand = (st: GameState) => ownedShards(st).filter((id) => !st.away?.party.some((h) => h.attuned?.id === id));
export const shardSp = (st: GameState, id: string) => shardHolder(st, id)?.attuned?.sp ?? st.shardSp?.[id] ?? 0;

/** Attune a shard to a hero (or to nobody), carrying its Shard Points; the hero's old shard is set down. */
export function attune(st: GameState, id: string, heroId: string | null) {
  const sp = shardSp(st, id);
  const from = shardHolder(st, id);
  if (from) delete from.attuned;
  st.shardSp = { ...(st.shardSp ?? {}) };
  delete st.shardSp[id];
  const to = heroId ? st.party.find((h) => h.id === heroId) : undefined;
  if (!to) {
    st.shardSp[id] = sp;
    if (from) clampHero(from);
    return;
  }
  if (to.attuned) st.shardSp[to.attuned.id] = to.attuned.sp;
  to.attuned = { id, sp };
  if (from && from !== to) clampHero(from);
  clampHero(to);
}

/** A change of gear or shard never heals and never raises the fallen: it only caps HP and MP at the new most. */
function clampHero(h: Hero) {
  const s = heroStats(h);
  h.hp = Math.min(h.hp, s.hp);
  h.mp = Math.min(h.mp, s.mp);
}

/** Shard Points for every attuned hero still standing; returns messages for newly opened nodes. */
export function gainShardSp(st: GameState, sp: number): string[] {
  const msgs: string[] = [];
  for (const h of st.party) {
    if (!h.attuned || h.hp <= 0) continue;
    const def = SHARDS[h.attuned.id];
    const had = shardNodes(h).map((n) => n.name);
    h.attuned.sp += sp;
    const nodes = shardNodes(h);
    for (let i = 0; i < nodes.length; i++) if (!had.includes(nodes[i].name)) msgs.push(`${def.name}: ${CLASSES[h.id].hero} gained ${nodes[i].name}! (${nodes[i].desc})`);
  }
  return msgs;
}

/**
 * Bring an older save up to date: shards picked up before Attunement existed go to the hero the
 * story would have given them to (or the leader).
 */
/**
 * Closing scenes that used to be lost when the app closed in the middle of them, and the next chapter with them: the flag that
 * is set before each, the one it sets itself, its script and where it plays.
 */
const CLOSING: [before: string, after: string, script: string, map: string, x: number, y: number, dir: Dir][] = [
  ['chapter4_done', 'ch4_woke', 'innWake', 'greyfen_inn', 5, 5, 'up'],
  ['reunited', 'chapter6_done', 'ch6Reunion', 'lantern_hall', 5, 6, 'up'],
  ['beat_morvane', 'chapter9_done', 'ch9End', 'lastlight', 14, 12, 'down'],
];
/** An older save that is stuck behind one of those goes back to it. */
function freeStuck(st: GameState) {
  if (st.then) return;
  const at = CLOSING.find(([before, after]) => hasFlag(st, before) && !hasFlag(st, after));
  if (at) {
    const [, , then, map, x, y, dir] = at;
    Object.assign(st, { then, map, x, y, dir, sailing: false });
  }
  // the same happened to the mason's thanks for the bell; the chime can't be sold, so it is missing only then
  if (hasFlag(st, 'cm_bell') && !st.inv.candlemerechime && !allHeroes(st).some((h) => h.equip.accessory === 'candlemerechime')) st.inv.candlemerechime = 1;
}

export function migrate(st: GameState): GameState {
  // the Cinder pilgrim used to keep the Keeper's Lamp, which the Drowned Lighthouse needs: give it back
  if (hasFlag(st, 'barrow_reward') && !hasFlag(st, 'lighthouse_lit') && !(st.inv.keeperlamp > 0)) st.inv.keeperlamp = 1;
  freeStuck(st);
  if (!st.spScale) {
    st.spScale = 2;
    for (const h of allHeroes(st)) if (h.tier2 && h.attuned) h.attuned.sp = newSp(h.attuned.sp);
    if (allHeroes(st).some((h) => h.tier2)) for (const id of Object.keys(st.shardSp ?? {})) st.shardSp![id] = newSp(st.shardSp![id]);
  }
  for (const id of ownedShards(st)) {
    if (shardHolder(st, id) || st.shardSp?.[id] !== undefined) continue;
    const want = SHARDS[id].defaultHero;
    const h = st.party.find((x) => x.id === want && !x.attuned) ?? st.party.find((x) => !x.attuned);
    if (h) attune(st, id, h.id);
    else st.shardSp = { ...(st.shardSp ?? {}), [id]: 0 };
  }
  return st;
}

/** The highest level a hero can reach at this point of the story: chapter 10 lifts it. */
export const levelCap = (st: GameState) => (hasFlag(st, 'ch10_start') ? MAX_LEVEL : EARLY_MAX);

/** XP to the next level as the menus show it: none at the cap. */
export const xpLeft = (st: GameState, h: Hero): string => (h.level >= levelCap(st) ? 'highest for now' : `${xpToNext(h.level) - h.xp} XP`);

/**
 * Adds experience; returns the level-ups as messages (new level and any new skills). A hero at the cap keeps at most
 * enough for one more level, so a higher cap never brings several at once.
 */
export function gainXp(h: Hero, xp: number, cap = EARLY_MAX): string[] {
  const msgs: string[] = [];
  if (h.hp <= 0) return msgs;
  // XP saved up at an earlier cap, before this fight, counts for one level at most
  h.xp = Math.min(h.xp, xpToNext(h.level));
  h.xp += xp;
  while (h.level < cap && h.xp >= xpToNext(h.level)) {
    h.xp -= xpToNext(h.level);
    const before = heroStats(h);
    const oldSkills = heroSkills(h);
    h.level++;
    const after = heroStats(h);
    h.hp += after.hp - before.hp;
    h.mp += after.mp - before.mp;
    const cls = CLASSES[h.id];
    msgs.push(`${cls.hero} reached level ${h.level}!`);
    for (const s of heroSkills(h)) if (!oldSkills.includes(s)) msgs.push(`${cls.hero} learned ${SKILLS[s]?.name ?? s}!`);
  }
  if (h.level >= cap) h.xp = Math.min(h.xp, xpToNext(h.level));
  return msgs;
}

export function healAll(st: GameState) {
  for (const h of st.party) {
    const s = heroStats(h);
    h.hp = s.hp;
    h.mp = s.mp;
    h.poison = false;
  }
}

export function addItem(st: GameState, id: string, n = 1) {
  st.inv[id] = (st.inv[id] ?? 0) + n;
  if (st.inv[id] <= 0) delete st.inv[id];
}

/**
 * Is a story flag set? Map data can also ask for several at once: `a+b` is both, `!a` is "not a", so an NPC's
 * `hideIf: 'ch10_start+grotto_reward'` hides them once both are true.
 */
export function hasFlag(st: GameState, f: string): boolean {
  if (f.includes('+')) return f.split('+').every((x) => hasFlag(st, x));
  return f[0] === '!' ? !st.flags.includes(f.slice(1)) : st.flags.includes(f);
}
export function setFlag(st: GameState, f: string) {
  if (!st.flags.includes(f)) st.flags.push(f);
}

/** Can this hero equip this item? */
export function canEquip(heroId: string, itemId: string): boolean {
  const it = ITEMS[itemId];
  const cls = CLASSES[heroId];
  if (!it || !cls) return false;
  if (it.kind === 'weapon') return it.weapon === cls.weapon;
  if (it.kind === 'armor') return !!it.armor && cls.armor.includes(it.armor);
  return it.kind === 'accessory';
}

/** Equip from the inventory (the old item goes back to it). */
export function equip(st: GameState, h: Hero, slot: 'weapon' | 'armor' | 'accessory', itemId: string | undefined) {
  const old = h.equip[slot];
  if (itemId) {
    if (!canEquip(h.id, itemId) || !st.inv[itemId]) return false;
    addItem(st, itemId, -1);
  }
  if (old) addItem(st, old, 1);
  h.equip[slot] = itemId;
  clampHero(h);
  return true;
}

// ------------------------------------------------------------------ saving

/** the player's own slots; the first keeps the key it had when it was the only one */
export type ManualSlot = 'manual' | 'manual2' | 'manual3';
/** `auto`: a slot the game writes by itself (map changes, won battles, scenes, chests, when the app is hidden); the others are never touched by it */
export type Slot = ManualSlot | 'auto';
export const MANUAL_SLOTS: ManualSlot[] = ['manual', 'manual2', 'manual3'];
const KEYS: Record<Slot, string> = { manual: 'dawnshard.save.v1', manual2: 'dawnshard.save2.v1', manual3: 'dawnshard.save3.v1', auto: 'dawnshard.autosave.v1' };
export const slotName = (s: Slot) => (s === 'auto' ? 'Autosave' : `Slot ${MANUAL_SLOTS.indexOf(s) + 1}`);

let visiting = false;
/** A game started from HD-2D's Chapters list has a made-up party: while it is played, nothing is written to the real saves. */
export const setVisiting = (on: boolean) => void (visiting = on);
export const isVisiting = () => visiting;

/** What a save holds, apart from the clocks: two alike have nothing new between them. */
const gist = (st: GameState) => JSON.stringify({ ...st, steps: 0, playtime: 0, savedAt: 0, slot: 0, born: 0 });
/** the gist of what was last written */
let written = '';

function write(slot: Slot, st: GameState) {
  if (visiting) return false;
  // from its first autosave on, a new game has a slot of its own, if one is empty
  st.slot ??= freeSlot();
  st.born ??= Date.now();
  try {
    if (slotBroken(slot)) setAside(slot);
    localStorage.setItem(KEYS[slot], JSON.stringify({ ...st, savedAt: Date.now() }));
    written = gist(st);
    return true;
  } catch {
    return false;
  }
}

/** What couldn't be read is kept beside the saves before it is written over: somebody may still make sense of it. */
function setAside(slot: Slot) {
  try {
    localStorage.setItem(`dawnshard.damaged-${slot}.v1`, stored(slot)!);
  } catch {
    // no room for it: saving the game matters more
  }
}

/** The first slot with nothing in it. */
export const freeSlot = (): ManualSlot | undefined => MANUAL_SLOTS.find((s) => stored(s) === null);
/** The slot this game saves to: its own, or for a new game the first that is empty. */
export const homeSlot = (st: GameState): ManualSlot => st.slot ?? freeSlot() ?? 'manual';
/** Save to one of the player's slots: the one this game is in, unless told otherwise. */
export function saveGame(st: GameState, slot: ManualSlot = homeSlot(st)) {
  st.born ??= Date.now();
  const ok = write(slot, { ...st, slot });
  if (ok) st.slot = slot;
  return ok;
}
export const autosave = (st: GameState) => write('auto', st);
/** Autosave if anything has happened since the last save. False only when that failed. */
export const autosaveNews = (st: GameState) => visiting || gist(st) === written || autosave(st);

const num = (n: unknown, or: number) => (typeof n === 'number' && Number.isFinite(n) ? n : or);
const record = (o: unknown) => (o && typeof o === 'object' && !Array.isArray(o) ? (o as Record<string, unknown>) : {});
/** The entries that mean something and hold a number above zero. */
const amounts = (o: unknown, known: (id: string) => boolean) => Object.fromEntries(Object.entries(record(o)).filter(([id, n]) => known(id) && num(n, 0) > 0)) as Record<string, number>;

/** Numbers that are none, and things that don't exist, put right. HP and MP wait for `fillHero`, as they go by all the rest. */
function mendHero(h: Hero) {
  h.level = Math.min(MAX_LEVEL, Math.floor(h.level));
  h.xp = Math.max(0, num(h.xp, 0));
  for (const slot of ['weapon', 'armor', 'accessory'] as const) if (h.equip[slot] && ITEMS[h.equip[slot]]?.kind !== slot) delete h.equip[slot];
  if (h.grown) h.grown = amounts(h.grown, (k) => ['atk', 'def', 'mag', 'spd', 'hp', 'mp'].includes(k));
  if (h.attuned) {
    if (Object.hasOwn(SHARDS, h.attuned.id)) h.attuned.sp = Math.max(0, num(h.attuned.sp, 0));
    else delete h.attuned;
  }
}
function fillHero(h: Hero) {
  const top = heroStats(h);
  h.hp = Math.min(top.hp, Math.max(0, num(h.hp, top.hp)));
  h.mp = Math.min(top.mp, Math.max(0, num(h.mp, top.mp)));
}
function mend(st: GameState) {
  allHeroes(st).forEach(mendHero);
  st.inv = amounts(st.inv, (id) => Object.hasOwn(ITEMS, id));
  st.flags = st.flags.filter((f) => typeof f === 'string');
  st.gold = Math.max(0, num(st.gold, 0));
  st.playtime = Math.max(0, num(st.playtime, 0));
  st.steps = Math.max(0, num(st.steps, 0));
  if (st.savedAt !== undefined) st.savedAt = num(st.savedAt, 0);
  if (st.born !== undefined && !num(st.born, 0)) delete st.born;
  if (st.slot && !MANUAL_SLOTS.includes(st.slot)) delete st.slot;
  if (st.shardSp) for (const [id, sp] of Object.entries(st.shardSp)) st.shardSp[id] = Math.max(0, num(sp, 0));
  if (!['up', 'down', 'left', 'right'].includes(st.dir)) st.dir = 'down';
  // where Bram moors it
  if (st.ship && !(num(st.ship.x, -1) >= 0 && num(st.ship.y, -1) >= 0)) st.ship = { x: 37, y: 22 };
  if (st.tide && !Number.isFinite(st.tide.v)) delete st.tide;
}

/** A save as it was stored, checked and brought up to date; null when it can't be played. */
export function readSave(raw: string | null): GameState | null {
  try {
    const st = JSON.parse(raw ?? 'null') as GameState | null;
    if (st?.version !== 1 || !Array.isArray(st.party) || !st.party.length || !Array.isArray(st.flags) || !st.inv) return null;
    if ([...st.party, ...(st.away?.party ?? [])].some((h) => !CLASSES[h?.id] || !h.equip || !(h.level >= 1))) return null;
    // a place that no longer exists: home, rather than nowhere
    const home = { map: 'kael_house', x: 4, y: 3, dir: 'down' as Dir };
    if (!MAPS[st.map]?.rows[st.y]?.[st.x]) Object.assign(st, home, { sailing: false, then: undefined });
    if (st.away && !MAPS[st.away.map]) Object.assign(st.away, home);
    mend(st);
    migrate(st);
    allHeroes(st).forEach(fillHero);
    // everybody down is no way to begin
    if (st.party.every((h) => h.hp <= 0)) st.party[0].hp = 1;
    return st;
  } catch {
    return null;
  }
}

const stored = (slot: Slot) => {
  try {
    return localStorage.getItem(KEYS[slot]);
  } catch {
    return null;
  }
};
export function loadGame(slot: Slot = 'manual'): GameState | null {
  const st = readSave(stored(slot));
  if (st && slot !== 'auto') st.slot = slot;
  // an autosave from before there were slots belongs with the one save there was
  else if (st && !st.born) st.slot ??= 'manual';
  return st;
}
/** There is something in the slot, but it can't be read. */
export const slotBroken = (slot: Slot) => stored(slot) !== null && !loadGame(slot);

/** What the title screen shows about a slot: where, play time, leader level, when it was written. */
export interface SaveInfo { slot: Slot; map: string; playtime: number; level: number; savedAt: number; party: { id: string; level: number }[] }
export function saveInfo(slot: Slot): SaveInfo | null {
  const st = loadGame(slot);
  if (!st) return null;
  return { slot, map: st.map, playtime: st.playtime, level: st.party[0].level, savedAt: st.savedAt ?? 0, party: st.party.map((h) => ({ id: h.id, level: h.level })) };
}

/** Every save there is, the newest first. */
export const allSaves = (): SaveInfo[] =>
  [...MANUAL_SLOTS, 'auto' as const]
    .map(saveInfo)
    .filter((i) => i !== null)
    .sort((a, b) => b.savedAt - a.savedAt);

/** The save Continue goes to first. */
export const latestSave = (): SaveInfo | null => allSaves()[0] ?? null;

/** Is the autosave the only place that holds what is in it? Going on with another game would lose that. */
export function autoAlone(): boolean {
  const auto = loadGame('auto');
  return !!auto && alone(auto, MANUAL_SLOTS.map((slot) => ({ slot, st: loadGame(slot) })));
}
/** Puts the autosave in a slot as well, just as it is. */
export function keepAutosave(slot: ManualSlot): boolean {
  const st = loadGame('auto');
  if (!st) return false;
  st.born ??= Date.now();
  try {
    if (slotBroken(slot)) setAside(slot);
    localStorage.setItem(KEYS[slot], JSON.stringify({ ...st, slot }));
    return true;
  } catch {
    return false;
  }
}

/** The saves worth offering: an autosave older than every save the player made has nothing to add, if one of those is the same game. */
export function savesToOffer(): SaveInfo[] {
  const all = allSaves();
  return all.length > 1 && all[all.length - 1].slot === 'auto' && !autoAlone() ? all.slice(0, -1) : all;
}

export const hasSave = () => allSaves().length > 0;

/** Would saving `st` to this slot lose something: a different game, or one that is further on? */
export function wouldLose(slot: ManualSlot, st: GameState): boolean {
  const old = loadGame(slot);
  if (!old) return false;
  // story marks can't tell: some puzzles take theirs back
  return old.playtime > st.playtime || !sameSave(slot, old, st);
}

export interface Settings {
  music: boolean;
  sound: boolean;
  textSpeed: number;
  /** the party status strip at the top while exploring */
  partyBar: boolean;
  /** the see-through map in the corner (HD-2D) */
  minimap?: boolean;
  /** how far back the camera stands while exploring: 1 is normal (HD-2D) */
  view?: number;
  /** fewer frames, no blur, no cast shadows (HD-2D) */
  saver?: boolean;
  /** how loud, 0.25 to 1 (missing: 1); `music` and `sound` still turn them off */
  musicVol?: number;
  soundVol?: number;
  /** the first game's battles: 1, 1.5 or 2 times as fast (missing: 1) */
  battleSpeed?: number;
  /** no shaking screen, softer flashes */
  calm?: boolean;
  /** Auto stays on from one random fight to the next (never for bosses or fights without a way out) */
  keepAuto?: boolean;
}
const SKEY = 'dawnshard.settings.v1';
/** where HD-2D kept its own settings before both looks shared these; only read */
const OLD_HD_SKEY = 'ds-hd2d.settings.v1';
export function loadSettings(): Settings {
  try {
    const { minimap, view } = JSON.parse(localStorage.getItem(OLD_HD_SKEY) ?? '{}') ?? {};
    return { music: true, sound: true, textSpeed: 2, partyBar: true, ...(minimap === undefined ? {} : { minimap }), ...(view === undefined ? {} : { view }), ...JSON.parse(localStorage.getItem(SKEY) ?? '{}') };
  } catch {
    return { music: true, sound: true, textSpeed: 2, partyBar: true };
  }
}
export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(SKEY, JSON.stringify(s));
  } catch {
    /* storage full or blocked */
  }
}
