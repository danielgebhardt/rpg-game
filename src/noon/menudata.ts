/**
 * What The Long Noon's menus know before they are asked: which gear is better for whom, who carries which charm, how far along a
 * calling is, what healing everyone costs. Both looks draw from here, so they always agree. Pure. The first game's is src/game/menudata.ts.
 */
import { CALLINGS, CALLING_IDS, type CallingId } from './data/callings';
import { CHARMS } from './data/charms';
import { HEROES, type Stats } from './data/heroes';
import { ITEMS, SLOTS, type Item, type Slot } from './data/items';
import { SKILLS, type Skill } from './data/skills';
import { addItem, carry, equip, heroSkills, heroStats, learned, nextSkill, rankCost, setCalling, type Hero, type NoonState } from './rules/state';
import { healBy, healsOutside } from './useitem';

export const SLOT_NAME: Record<Slot, string> = { weapon: 'Weapon', armor: 'Armor' };
export const isGear = (it?: Item): it is Item & { kind: Slot } => it?.kind === 'weapon' || it?.kind === 'armor';
export const heroName = (h: Pick<Hero, 'id'>) => HEROES[h.id].name;
/** "the Mage's Hat", "The Receipt": some names bring their own article. */
export const the = (name: string) => (/^(The|A|An) /.test(name) ? name : `the ${name}`);
export const listed = (n: string[]) => (n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : (n[0] ?? ''));

// ------------------------------------------------------------------ gear

export type StatKey = keyof Stats;
export const STATS: [StatKey, string][] = [['atk', 'ATK'], ['mag', 'MAG'], ['def', 'DEF'], ['mdef', 'MDEF'], ['spd', 'SPD'], ['hp', 'HP'], ['mp', 'MP']];
const SHORT = Object.fromEntries(STATS) as Record<StatKey, string>;

/** How much a point of each stat is worth to a hero, by what their main calling makes of them. Only for sorting and for "better or worse", never shown. */
function worth(h: Hero): Stats {
  const s = heroStats({ ...h, gear: {} });
  const magic = s.mag / (s.atk + s.mag);
  const use = (n: number) => 1.2 * Math.max(0.05, Math.min(1, n));
  return { atk: use((0.65 - magic) / 0.25), mag: use((magic - 0.35) / 0.25), def: 0.6, mdef: 0.5, spd: 0.8, hp: 0.14, mp: magic > 0.5 ? 0.25 : 0.15 };
}

export interface Change { stat: StatKey; from: number; to: number }
const wearing = (h: Hero, slot: Slot, id?: string): Hero => ({ ...h, gear: { ...h.gear, [slot]: id || undefined } });

/** Every stat that differs between a hero as they are and as they would be, what matters most to them first. */
export function changesTo(h: Hero, then: Hero): Change[] {
  const [a, b, w] = [heroStats(h), heroStats(then), worth(h)];
  return STATS.filter(([k]) => a[k] !== b[k])
    .map(([stat]) => ({ stat, from: a[stat], to: b[stat] }))
    .sort((x, y) => Math.abs(y.to - y.from) * w[y.stat] - Math.abs(x.to - x.from) * w[x.stat]);
}
export const changes = (h: Hero, slot: Slot, id?: string) => changesTo(h, wearing(h, slot, id));
/** Better (above 0) or worse (below 0) for this hero, everything taken together. */
export function gain(h: Hero, slot: Slot, id?: string): number {
  const w = worth(h);
  return changes(h, slot, id).reduce((n, c) => n + (c.to - c.from) * w[c.stat], 0);
}
/** "+14 MAG, +2 ATK": at most `max` changes. '' when nothing changes. */
export const shortChanges = (cs: Change[], max = 9) => cs.slice(0, max).map((c) => `${c.to > c.from ? '+' : '-'}${Math.abs(c.to - c.from)} ${SHORT[c.stat]}`).join(', ');
/** "MAG 57>71, ATK 28>30" */
export const longChanges = (cs: Change[]) => cs.map((c) => `${SHORT[c.stat]} ${c.from}>${c.to}`).join(', ');

/** less than this is no change worth pointing at */
const ENOUGH = 0.01;
/** One thing a hero could wear in a slot: from the bag, off someone else, what they have on, or nothing. */
export interface GearOption { id?: string; from?: Hero; gain: number }

/** Everything a hero could put in a slot, best for them first; the empty slot is always last. */
export function gearOptions(st: NoonState, h: Hero, slot: Slot): GearOption[] {
  const now = h.gear[slot];
  const out: GearOption[] = Object.keys(st.inv).filter((id) => ITEMS[id]?.kind === slot && id !== now).map((id) => ({ id, gain: gain(h, slot, id) }));
  if (now) out.push({ id: now, from: h, gain: 0 });
  for (const o of st.party) {
    const id = o.gear[slot];
    if (o !== h && id && id !== now && !out.some((x) => x.id === id)) out.push({ id, from: o, gain: gain(h, slot, id) });
  }
  out.sort((a, b) => b.gain - a.gain || +(b.id === now) - +(a.id === now));
  return [...out, { gain: gain(h, slot) }];
}
/** Puts an option on. Whoever was wearing it gets the old piece. */
export function wear(st: NoonState, h: Hero, slot: Slot, o: GearOption) {
  if (o.from === h || o.id === h.gear[slot]) return;
  const old = h.gear[slot];
  if (o.from) equip(st, o.from, slot, '');
  equip(st, h, slot, o.id ?? '');
  if (o.from && old) equip(st, o.from, slot, old);
}
/** The piece in the bag that would help a hero most in a slot, if any would. */
export function bestInBag(st: NoonState, h: Hero, slot: Slot): string | undefined {
  const best = gearOptions(st, h, slot).find((o) => o.id && !o.from);
  return best && best.gain > ENOUGH ? best.id : undefined;
}
export const betterSlots = (st: NoonState, h: Hero) => SLOTS.filter((s) => bestInBag(st, h, s));
/** Puts on the best of the bag in every slot; returns the names of what is new. Nothing is taken off anyone else. */
export function wearBest(st: NoonState, h: Hero): string[] {
  const on: string[] = [];
  for (const s of SLOTS) {
    const id = bestInBag(st, h, s);
    if (!id) continue;
    equip(st, h, s, id);
    on.push(ITEMS[id].name);
  }
  return on;
}
/** Good news for a hero's card, or ''. */
export function heroNote(st: NoonState, h: Hero): string {
  const s = betterSlots(st, h);
  return s.length > 1 ? 'Better gear' : s.length ? `Better ${s[0]}` : !h.charm && freeCharms(st).length ? 'Room for a charm' : '';
}
/** The party members a piece of gear would help, most helped first. */
export function betterFor(st: NoonState, id: string): Hero[] {
  const it = ITEMS[id];
  if (!isGear(it)) return [];
  return st.party.map((h) => ({ h, n: gain(h, it.kind, id) })).filter((e) => e.n > ENOUGH).sort((a, b) => b.n - a.n).map((e) => e.h);
}
export function betterForText(st: NoonState, id: string): string {
  if (!isGear(ITEMS[id])) return '';
  const names = betterFor(st, id).map(heroName);
  return names.length ? `Better for ${listed(names)}.` : 'Nobody would gain from it.';
}
/** What it would change on each hero, a line each, for shops. */
export const fits = (st: NoonState, id: string): string[] => {
  const it = ITEMS[id];
  return isGear(it) ? st.party.map((h) => `${heroName(h)}: ${h.gear[it.kind] === id ? 'wearing one' : longChanges(changes(h, it.kind, id)) || 'no change'}`) : [];
};
/** "You have 2, both worn." */
export function haveText(st: NoonState, id: string): string {
  const bag = st.inv[id] ?? 0;
  const worn = isGear(ITEMS[id]) ? st.party.filter((h) => SLOTS.some((s) => h.gear[s] === id)).length : 0;
  const all = bag + worn;
  return `You have ${all}${!worn ? '' : worn < all ? `, ${worn} worn` : worn === 1 ? ', worn' : worn === 2 ? ', both worn' : ', all worn'}.`;
}

// ------------------------------------------------------------------ the bag

export const BAG_TABS: { name: string; has: (id: string) => boolean; none: string }[] = [
  { name: 'Items', has: (id) => ITEMS[id]?.kind === 'use', none: 'Nothing to use.' },
  { name: 'Gear', has: (id) => isGear(ITEMS[id]), none: 'No spare gear.' },
  { name: 'Key', has: (id) => ITEMS[id]?.kind === 'key', none: 'No key items.' },
];
/** What a tab of the bag shows: gear that would help someone comes first. */
export function bagList(st: NoonState, tab: number): string[] {
  const helps = (id: string) => +(betterFor(st, id).length > 0);
  return Object.keys(st.inv).filter(BAG_TABS[tab].has).sort((a, b) => helps(b) - helps(a) || +(ITEMS[a].kind === 'armor') - +(ITEMS[b].kind === 'armor'));
}

// ------------------------------------------------------------------ charms

export const RANK = ['', 'I', 'II', 'III'];
export const charmRule = (st: NoonState, id: string, rank = st.charms[id]) => CHARMS[id].rule(CHARMS[id].power[rank - 1]);
/** What the next rank does, or '' at the top. */
export const nextRule = (st: NoonState, id: string) => (rankCost(st, id) ? charmRule(st, id, st.charms[id] + 1) : '');
export const holder = (st: NoonState, id: string) => st.party.find((h) => h.charm === id);
/** Charms nobody carries, while somebody has room for one. */
export const freeCharms = (st: NoonState) => (st.party.some((h) => !h.charm) ? Object.keys(st.charms).filter((id) => !holder(st, id)) : []);
/** A hero's choice of charms: their own, the ones nobody carries, then everybody else's. */
export const charmsFor = (st: NoonState, h: Hero) => {
  const at = (id: string) => (h.charm === id ? 0 : holder(st, id) ? 2 : 1);
  return Object.keys(st.charms).sort((a, b) => at(a) - at(b));
};
/** What giving this charm to a hero does to whoever has it, or ''. */
export function charmTaken(st: NoonState, h: Hero, id: string): string {
  const from = holder(st, id);
  if (!from || from === h) return '';
  return `${heroName(from)} carries it now, and ${h.charm ? `gets ${the(CHARMS[h.charm].name)} in return` : 'would have none'}.`;
}
/** Hands a charm to a hero. Whoever had it gets this hero's old one. '' puts theirs away. Returns what to say. */
export function giveCharm(st: NoonState, h: Hero, id: string): string {
  const from = id ? holder(st, id) : undefined;
  const old = h.charm;
  if (from === h) return '';
  carry(st, h, id);
  if (from && old) carry(st, from, old);
  if (!id) return old ? `${heroName(h)} puts ${the(CHARMS[old].name)} away.` : '';
  return `${heroName(h)} carries ${the(CHARMS[id].name)}.${from ? ` ${heroName(from)} has ${old ? the(CHARMS[old].name) : 'none now'}.` : ''}`;
}

// ------------------------------------------------------------------ callings

export interface CallingLine {
  id: CallingId;
  name: string;
  role: '' | 'Main' | 'Second';
  known: number;
  total: number;
  /** how far along it is, 0 to 1, by calling points */
  share: number;
  /** "Next: Skewer, 24 CP", or that there is nothing more */
  next: string;
}
/** The callings the party can take up, a hero's own two first. */
export function callingLines(st: NoonState, h: Hero, known: CallingId[] = st.callings): CallingLine[] {
  const at = (c: CallingId) => (h.main === c ? 0 : h.second === c ? 1 : 2);
  return CALLING_IDS.filter((c) => known.includes(c) || at(c) < 2).sort((a, b) => at(a) - at(b)).map((id) => {
    const { name, learns } = CALLINGS[id];
    const n = nextSkill(h, id);
    return {
      id, name, role: (['Main', 'Second', ''] as const)[at(id)], known: learned(h, id).length, total: learns.length,
      share: Math.min(1, (h.cp[id] ?? 0) / learns[learns.length - 1].cp),
      next: n ? `Next: ${SKILLS[n.skill].name}, ${n.left} CP` : 'Everything learned',
    };
  });
}
export const callingKnows = (h: Hero, c: CallingId) => (learned(h, c).length ? `Knows ${listed(learned(h, c).map((s) => SKILLS[s].name))}.` : 'Nothing learned yet.');
/** The same hero in another calling, to compare. */
export function asCalling(h: Hero, slot: 'main' | 'second', c: CallingId): Hero {
  const then = { ...h, gear: { ...h.gear } };
  setCalling(then, slot, c);
  return then;
}
/** How calling points are earned (rules/state.ts, `gainCp`). */
export const CP_TEXT = 'Won battles earn calling points (CP): all of them for the main calling, half for the second. What is learned stays learned.';

// ------------------------------------------------------------------ healing

/** Heals that work outside a battle. */
export const fieldHeals = (h: Hero): Skill[] => heroSkills(h).map((id) => SKILLS[id]).filter(healsOutside);
export const healKnown = (st: NoonState) => st.party.some((h) => fieldHeals(h).length > 0);
/** Heal all: whichever heal gives the most HP that is missing for its MP, again and again, until nobody is below 90%. */
export function healAll(st: NoonState): { casts: number; mp: number } {
  const done = { casts: 0, mp: 0 };
  const top = (h: Hero) => heroStats(h).hp;
  for (let i = 0; i < 60; i++) {
    const up = st.party.filter((h) => h.hp > 0);
    const hurt = up.filter((h) => h.hp < top(h) * 0.9).sort((a, b) => a.hp / top(a) - b.hp / top(b))[0];
    if (!hurt) break;
    const ways = up.flatMap((by) => fieldHeals(by).filter((s) => by.mp >= s.mp && (s.target !== 'self' || by === hurt)).map((s) => {
      const on = s.target === 'allies' ? up : [hurt];
      const each = healBy(s, by);
      return { by, s, on, each, worth: on.reduce((n, h) => n + Math.min(each, top(h) - h.hp), 0) / Math.max(1, s.mp) };
    }));
    if (!ways.length) break;
    const w = ways.reduce((a, b) => (b.worth > a.worth ? b : a));
    w.by.mp -= w.s.mp;
    for (const h of w.on) h.hp = Math.min(top(h), h.hp + w.each);
    done.casts++;
    done.mp += w.s.mp;
  }
  return done;
}
/** What Heal all would cost right now, without doing it. `why`: why it can't. */
export function healPreview(st: NoonState): { mp: number; why: string } {
  const r = healAll({ ...st, party: st.party.map((h) => ({ ...h })) });
  if (r.casts) return { mp: r.mp, why: '' };
  return { mp: 0, why: st.party.some((h) => h.hp > 0 && h.hp < heroStats(h).hp * 0.9) ? 'Not enough MP.' : 'Nobody is badly hurt.' };
}

// ------------------------------------------------------------------ shops

export const SELL_TABS: { name: string; kind: Item['kind'] }[] = [{ name: 'Items', kind: 'use' }, { name: 'Weapons', kind: 'weapon' }, { name: 'Armor', kind: 'armor' }];
export const sellPrice = (id: string) => Math.floor((ITEMS[id].price ?? 0) / 2);
export function buy(st: NoonState, id: string, n: number, onto?: Hero) {
  st.gold -= ITEMS[id].price! * n;
  addItem(st, id, n);
  const it = ITEMS[id];
  if (onto && isGear(it)) equip(st, onto, it.kind, id);
}
export function sell(st: NoonState, id: string, n: number) {
  addItem(st, id, -n);
  st.gold += sellPrice(id) * n;
}
