/**
 * The Long Noon's own saves: three slots of the player's and one autosave. Nothing here reads or writes the first game's.
 * The opening screen uses this file, so it must not import maps or scripts: what depends on them is put right in `setNoon`.
 */
import { autoAlone as alone, sameSave } from '../game/saveslots';
import { CALLINGS, type CallingId } from './data/callings';
import { CHARMS } from './data/charms';
import { HEROES } from './data/heroes';
import { ITEMS, SLOTS } from './data/items';
import { heroStats, MAX_LEVEL, newGame, type Hero, type NoonState } from './rules/state';

export type ManualSlot = 'manual' | 'manual2' | 'manual3';
export type NoonSlot = ManualSlot | 'auto';
export const MANUAL_SLOTS: ManualSlot[] = ['manual', 'manual2', 'manual3'];
const KEYS: Record<NoonSlot, string> = { manual: 'dawnshard2.save.v1', manual2: 'dawnshard2.save2.v1', manual3: 'dawnshard2.save3.v1', auto: 'dawnshard2.autosave.v1' };
export const slotName = (s: NoonSlot) => (s === 'auto' ? 'Autosave' : `Slot ${MANUAL_SLOTS.indexOf(s) + 1}`);

/** What a save holds, apart from the clocks: two alike have nothing new between them. */
const gist = (st: NoonState) => JSON.stringify({ ...st, playtime: 0, savedAt: 0, slot: 0, born: 0 });
/** the gist of what was last written */
let written = '';

function write(slot: NoonSlot, st: NoonState): boolean {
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
function setAside(slot: NoonSlot) {
  try {
    localStorage.setItem(`dawnshard2.damaged-${slot}.v1`, stored(slot)!);
  } catch {
    // no room for it: saving the game matters more
  }
}

/** The first slot with nothing in it. */
export const freeSlot = (): ManualSlot | undefined => MANUAL_SLOTS.find((s) => stored(s) === null);
/** The slot this game saves to: its own, or for a new game the first that is empty. */
export const homeSlot = (st: NoonState): ManualSlot => st.slot ?? freeSlot() ?? 'manual';
/** Save to one of the player's slots: the one this game is in, unless told otherwise. */
export function saveGame(st: NoonState, slot: ManualSlot = homeSlot(st)): boolean {
  st.born ??= Date.now();
  const ok = write(slot, { ...st, slot });
  if (ok) st.slot = slot;
  return ok;
}
export const autosave = (st: NoonState) => write('auto', st);
/** Autosave if anything has happened since the last save. False only when that failed. */
export const autosaveNews = (st: NoonState) => gist(st) === written || autosave(st);

const num = (n: unknown, or: number) => (typeof n === 'number' && Number.isFinite(n) ? n : or);
const record = (o: unknown): Record<string, unknown> => (o && typeof o === 'object' && !Array.isArray(o) ? (o as Record<string, unknown>) : {});
/** Only the entries that mean something, as whole numbers above zero. */
const counts = (o: unknown, known: (id: string) => boolean) =>
  Object.fromEntries(Object.entries(record(o)).map(([id, n]) => [id, Math.floor(num(n, 0))] as const).filter(([id, n]) => n > 0 && known(id)));
const isCalling = (c: unknown): c is CallingId => typeof c === 'string' && Object.hasOwn(CALLINGS, c);

function readHero(raw: unknown): Hero | null {
  const h = record(raw) as Partial<Hero>;
  if (!h.id || !Object.hasOwn(HEROES, h.id) || !(num(h.level, 0) >= 1)) return null;
  const d = HEROES[h.id];
  const main = isCalling(h.main) ? h.main : d.main;
  const second = isCalling(h.second) && h.second !== main ? h.second : main === d.second ? d.main : d.second;
  const worn = record(h.gear);
  const gear = Object.fromEntries(SLOTS.filter((s) => ITEMS[worn[s] as string]?.kind === s).map((s) => [s, worn[s]])) as Hero['gear'];
  const hero: Hero = { id: h.id, level: Math.min(MAX_LEVEL, Math.floor(h.level!)), xp: Math.max(0, num(h.xp, 0)), main, second, cp: counts(h.cp, isCalling), gear, charm: h.charm, hp: 0, mp: 0 };
  const top = heroStats(hero);
  hero.hp = Math.min(top.hp, Math.max(0, num(h.hp, top.hp)));
  hero.mp = Math.min(top.mp, Math.max(0, num(h.mp, top.mp)));
  return hero;
}

/** A save as it was stored, checked and put right where it can be; null when it can't be played. */
export function readSave(raw: string | null): NoonState | null {
  try {
    const st = JSON.parse(raw ?? 'null') as NoonState | null;
    if (st?.version !== 1 || !Array.isArray(st.party) || !st.party.length || !Array.isArray(st.flags)) return null;
    const party = st.party.map(readHero);
    if (party.some((h) => !h) || new Set(party.map((h) => h!.id)).size < party.length) return null;
    st.party = party as Hero[];
    // everybody down is no way to begin
    if (st.party.every((h) => h.hp <= 0)) st.party[0].hp = 1;
    st.flags = [...new Set(st.flags.filter((f) => typeof f === 'string'))];
    st.inv = counts(st.inv, (id) => Object.hasOwn(ITEMS, id));
    st.charms = counts(st.charms, (id) => Object.hasOwn(CHARMS, id));
    for (const h of st.party) if (!h.charm || !st.charms[h.charm]) h.charm = undefined;
    st.callings = Array.isArray(st.callings) ? st.callings.filter(isCalling) : [...new Set([...newGame().callings, ...st.party.flatMap((h) => [h.main, h.second])])];
    st.gold = Math.max(0, num(st.gold, 0));
    st.playtime = Math.max(0, num(st.playtime, 0));
    st.savedAt = num(st.savedAt, 0);
    st.seen = record(st.seen) as Record<string, string>;
    if (!['up', 'down', 'left', 'right'].includes(st.dir)) st.dir = 'down';
    if (!Array.isArray(st.fought)) delete st.fought;
    if (st.slot && !MANUAL_SLOTS.includes(st.slot)) delete st.slot;
    return st;
  } catch {
    return null;
  }
}

function stored(slot: NoonSlot): string | null {
  try {
    return localStorage.getItem(KEYS[slot]);
  } catch {
    return null;
  }
}
export function loadGame(slot: NoonSlot): NoonState | null {
  const st = readSave(stored(slot));
  if (st && slot !== 'auto') st.slot = slot;
  // an autosave from before there were slots belongs with the one save there was
  else if (st && !st.born) st.slot ??= 'manual';
  return st;
}
/** There is something in the slot, but it can't be read. */
export const slotBroken = (slot: NoonSlot) => stored(slot) !== null && !loadGame(slot);

export interface Saved { slot: NoonSlot; st: NoonState }
const savedIn = (slot: NoonSlot): Saved[] => {
  const st = loadGame(slot);
  return st ? [{ slot, st }] : [];
};
const newest = (a: Saved, b: Saved) => (b.st.savedAt ?? 0) - (a.st.savedAt ?? 0);
/** Every save that can be played, the newest first. */
export const allSaves = (): Saved[] => [...MANUAL_SLOTS, 'auto' as const].flatMap(savedIn).sort(newest);
/** The newest one the player made. */
export const latestOwn = (): Saved | undefined => MANUAL_SLOTS.flatMap(savedIn).sort(newest)[0];
/** The game Continue goes on with first. */
export const latest = (): NoonState | null => allSaves()[0]?.st ?? null;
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
export function savesToOffer(): Saved[] {
  const all = allSaves();
  return all.length > 1 && all[all.length - 1].slot === 'auto' && !autoAlone() ? all.slice(0, -1) : all;
}

/** Would saving `st` to this slot lose something: a different game, or one that is further on? */
export function wouldLose(slot: ManualSlot, st: NoonState): boolean {
  const old = loadGame(slot);
  if (!old) return false;
  return old.playtime > st.playtime || !sameSave(slot, old, st);
}
