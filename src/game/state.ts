/**
 * The saved game: party, inventory, gold, story flags and where the party stands.
 * Pure TS (no Phaser) so the rules can be unit-tested.
 */
import { CLASSES, MAX_LEVEL, skillsAt, statsAt, xpToNext, type Stats } from '../data/classes';
import { ITEMS } from '../data/items';
import { SKILLS } from '../data/skills';
import type { Dir } from '../data/maps';

export interface Hero {
  id: string;
  level: number;
  xp: number;
  hp: number;
  mp: number;
  equip: { weapon?: string; armor?: string; accessory?: string };
  poison?: boolean;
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
  };
}

/** Stats including equipment. */
export function heroStats(h: Hero): Stats {
  const s = statsAt(CLASSES[h.id], h.level);
  for (const id of Object.values(h.equip)) {
    if (!id) continue;
    const b = ITEMS[id]?.bonus;
    if (!b) continue;
    for (const k of Object.keys(b) as (keyof Stats)[]) s[k] += b[k] ?? 0;
  }
  return s;
}

export const heroSkills = (h: Hero) => skillsAt(CLASSES[h.id], h.level);

/** Adds experience; returns the level-ups as messages (new level and any new skills). */
export function gainXp(h: Hero, xp: number): string[] {
  const msgs: string[] = [];
  if (h.hp <= 0) return msgs;
  h.xp += xp;
  while (h.level < MAX_LEVEL && h.xp >= xpToNext(h.level)) {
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

export const hasFlag = (st: GameState, f: string) => st.flags.includes(f);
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
  const before = heroStats(h);
  h.equip[slot] = itemId;
  const after = heroStats(h);
  h.hp = Math.max(1, Math.min(after.hp, h.hp + Math.max(0, after.hp - before.hp)));
  h.mp = Math.min(after.mp, h.mp);
  return true;
}

// ------------------------------------------------------------------ saving

const KEY = 'dawnshard.save.v1';

export function saveGame(st: GameState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(st));
    return true;
  } catch {
    return false;
  }
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const st = JSON.parse(raw) as GameState;
    if (st.version !== 1 || !Array.isArray(st.party)) return null;
    return st;
  } catch {
    return null;
  }
}

export const hasSave = () => {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return false;
  }
};

export interface Settings {
  music: boolean;
  sound: boolean;
  textSpeed: number;
}
const SKEY = 'dawnshard.settings.v1';
export function loadSettings(): Settings {
  try {
    return { music: true, sound: true, textSpeed: 2, ...JSON.parse(localStorage.getItem(SKEY) ?? '{}') };
  } catch {
    return { music: true, sound: true, textSpeed: 2 };
  }
}
export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(SKEY, JSON.stringify(s));
  } catch {
    /* storage full or blocked */
  }
}
