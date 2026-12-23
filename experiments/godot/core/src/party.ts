/** The party as Godot shows it. */
import { CLASSES, xpToNext } from '../../../../src/data/classes';
import { ITEMS } from '../../../../src/data/items';
import { MAPS } from '../../../../src/data/maps';
import { game, settings } from '../../../../src/game/session';
import { heroStats, type Hero } from '../../../../src/game/state';

export function heroView(h: Hero, full = false) {
  const s = heroStats(h);
  const c = CLASSES[h.id];
  const gear = (id?: string) => (id ? { id, name: ITEMS[id]?.name ?? id } : null);
  return {
    id: h.id,
    name: c.hero,
    cls: c.className,
    level: h.level,
    hp: h.hp,
    mhp: s.hp,
    mp: h.mp,
    mmp: s.mp,
    poison: !!h.poison,
    xp: h.xp,
    next: xpToNext(h.level) - h.xp,
    ...(full ? { stats: s, equip: { weapon: gear(h.equip.weapon), armor: gear(h.equip.armor), accessory: gear(h.equip.accessory) }, attuned: h.attuned ?? null } : {}),
  };
}

export function partyView(full = false) {
  const st = game();
  return { gold: st.gold, playtime: Math.floor(st.playtime), place: MAPS[st.map]?.name ?? '', bar: settings().partyBar !== false, heroes: st.party.map((h) => heroView(h, full)) };
}

/** Changes when the party strip would look different. */
export function partyKey() {
  const st = game();
  return JSON.stringify([st.gold, settings().partyBar, st.party.map((h) => [h.id, h.level, h.hp, h.mp, !!h.poison, h.equip, h.attuned?.id])]);
}
