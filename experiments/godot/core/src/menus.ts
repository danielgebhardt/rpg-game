/** The field menu as view models and actions: a port of src/ui/fieldmenu.ts, with every text ready to show. */
import { heroArts } from '../../../../src/data/bonds';
import { CLASSES } from '../../../../src/data/classes';
import { ITEMS } from '../../../../src/data/items';
import { MAPS } from '../../../../src/data/maps';
import { HEARTS, SHARDS, TIER2, nodesFor, nodesOpen, tier2For, tier2Open } from '../../../../src/data/shards';
import { skillFacts } from '../../../../src/data/skillinfo';
import { SKILLS, type Skill } from '../../../../src/data/skills';
import { healAmount, quickHeal, quickHealMessage, quickHealUnlocked } from '../../../../src/game/quickheal';
import { questLog, questTag } from '../../../../src/game/quests';
import { game, settings, updateSettings } from '../../../../src/game/session';
import { addItem, allHeroes, attune, canEquip, equip, gearDelta, heroSkills, heroStats, saveGame, shardHolder, shardSp, shardsAtHand, statsWith, type Hero, type Settings } from '../../../../src/game/state';
import { arrival, teleportBlock, teleportTowns } from '../../../../src/game/teleport';
import { heroView, partyView } from './party';
import { S } from './session';
import { sfx } from './world';

type Slot = 'weapon' | 'armor' | 'accessory';
const SLOTS: Slot[] = ['weapon', 'armor', 'accessory'];
type Args = Record<string, any>;

/** A hero by index in the party, or by id. */
function hero(a: unknown): Hero {
  const p = game().party;
  const h = typeof a === 'number' ? p[a] : p.find((x) => x.id === a);
  if (!h) throw new Error(`no hero ${String(a)}`);
  return h;
}
const nameOf = (h: Hero) => CLASSES[h.id].hero;
const no = (text: string) => {
  sfx('bump');
  return { ok: false, text };
};
const order = (k: string) => ['use', 'weapon', 'armor', 'accessory', 'key'].indexOf(k);

function items() {
  const st = game();
  return Object.keys(st.inv)
    .filter((i) => ITEMS[i] && st.inv[i] > 0)
    .sort((a, b) => order(ITEMS[a].kind) - order(ITEMS[b].kind))
    .map((id) => {
      const it = ITEMS[id];
      const usable = it.kind === 'use' && !it.battleOnly;
      return { id, name: it.name, desc: it.desc, kind: it.kind, count: st.inv[id], usable, target: !usable ? 'none' : it.effect?.revive ? 'deadAlly' : 'ally' };
    });
}

function useItem(id: string, who: unknown) {
  const st = game();
  const it = ITEMS[id];
  if (!it || it.kind !== 'use' || it.battleOnly || !(st.inv[id] > 0)) return no('That can\'t be used here.');
  const h = hero(who);
  const fx = it.effect ?? {};
  if (fx.revive ? h.hp > 0 : h.hp <= 0) return no(fx.revive ? `${nameOf(h)} is still standing.` : `${nameOf(h)} has fallen.`);
  const s = heroStats(h);
  if (fx.revive) h.hp = Math.max(1, Math.round(s.hp * fx.revive));
  if (fx.hp) h.hp = Math.min(s.hp, h.hp + fx.hp);
  if (fx.mp) h.mp = Math.min(s.mp, h.mp + fx.mp);
  if (fx.cure) h.poison = false;
  addItem(st, id, -1);
  sfx('heal');
  return { ok: true, text: `Used ${it.name} on ${nameOf(h)}.` };
}

/** Why a skill can't be cast from the field menu, or '' if it can. */
function fieldBlock(s: Skill, caster: Hero) {
  if (caster.hp <= 0) return `${nameOf(caster)} has fallen.`;
  if (!s.field) return s.pair ? 'Dawn Arts are used in battle, at Dawn.' : 'Only in battle.';
  if (s.id === 'teleport') {
    const st = game();
    const why = teleportBlock(st, MAPS[st.map]);
    if (why) return why;
    if (!teleportTowns(st, MAPS[st.map]).length) return 'No other town visited yet.';
  }
  return caster.mp < s.mp ? 'Not enough MP.' : '';
}

function skills(h: Hero) {
  return [...heroSkills(h), ...heroArts(game(), h.id)].map((id) => {
    const s = SKILLS[id];
    const why = fieldBlock(s, h);
    return { id, name: s.name, desc: s.desc, facts: skillFacts(s, h.id).replace(/ (Usable in the field|Field menu only, not in battle)\.$/, ''), mp: s.mp, usable: !why, why, target: s.target, tide: s.tide ?? '', teleport: id === 'teleport' };
  });
}

function useSkill(caster: Hero, id: string, target: unknown) {
  const st = game();
  const s = SKILLS[id];
  if (!s || ![...heroSkills(caster), ...heroArts(st, caster.id)].includes(id)) return no('Unknown skill.');
  const why = fieldBlock(s, caster);
  if (why) return no(why);
  if (id === 'teleport') return no('Choose a town.');
  let on = s.target === 'allies' ? st.party.filter((h) => h.hp > 0) : s.target === 'self' ? [caster] : [];
  if (s.target === 'ally' || s.target === 'deadAlly') {
    const h = hero(target);
    if (s.target === 'deadAlly' ? h.hp > 0 : h.hp <= 0) return no(s.target === 'deadAlly' ? `${nameOf(h)} is still standing.` : `${nameOf(h)} has fallen.`);
    on = [h];
  }
  caster.mp -= s.mp;
  for (const h of on) {
    const hs = heroStats(h);
    if (s.kind === 'heal') h.hp = Math.min(hs.hp, h.hp + healAmount(s, caster));
    if (s.status === 'cure') h.poison = false;
    if (s.status === 'revive') h.hp = Math.max(1, Math.round(hs.hp * 0.4));
  }
  sfx('heal');
  return { ok: true, text: `${nameOf(caster)} cast ${s.name}.` };
}

const teleports = () => {
  const st = game();
  const m = MAPS[st.map];
  return teleportBlock(st, m) ? [] : teleportTowns(st, m).map((t, i) => ({ i, id: t.id, name: t.name }));
};
function teleport(caster: Hero, i: number) {
  const st = game();
  const s = SKILLS.teleport;
  if (!heroSkills(caster).includes('teleport')) return no(`${nameOf(caster)} can't do that.`);
  const why = fieldBlock(s, caster);
  if (why) return no(why);
  const t = teleportTowns(st, MAPS[st.map])[i];
  if (!t || !S.world) return no('No such town.');
  const at = arrival(t);
  caster.mp -= s.mp;
  sfx('heal');
  S.menu = false;
  void S.world.warp(at.to, at.x, at.y, at.dir);
  return { ok: true, text: `To ${t.name}!` };
}

function equipView(h: Hero) {
  const st = game();
  const now = heroStats(h);
  return SLOTS.map((slot) => {
    const cur = h.equip[slot];
    const main = slot === 'weapon' ? 'atk' : slot === 'armor' ? 'def' : null;
    const option = (id: string | undefined) => {
      const after = statsWith(h, slot, id);
      let delta: string;
      if (main) {
        const d = after[main] - now[main];
        delta = d ? `${d > 0 ? '+' : ''}${d} ${main.toUpperCase()}` : 'same';
      } else {
        const parts = (['atk', 'def', 'mag', 'spd', 'hp', 'mp'] as const).filter((k) => after[k] !== now[k]).map((k) => `${k.toUpperCase()}${after[k] > now[k] ? '+' : ''}${after[k] - now[k]}`);
        delta = parts.length ? parts.slice(0, 2).join(' ') + (parts.length > 2 ? '..' : '') : 'same';
      }
      const desc = id ? ITEMS[id].desc : cur ? `Take off the ${ITEMS[cur].name}.` : 'Leave the slot empty.';
      return { id: id ?? null, name: id ? ITEMS[id].name : '(Remove)', desc, delta, stats: gearDelta(h, slot, id) || 'No change.' };
    };
    return {
      slot,
      label: `${slot[0].toUpperCase()}${slot.slice(1)}`,
      cur: cur ? { id: cur, name: ITEMS[cur].name, desc: ITEMS[cur].desc } : null,
      options: [undefined, ...Object.keys(st.inv).filter((i) => st.inv[i] > 0 && ITEMS[i]?.kind === slot && canEquip(h.id, i))].map(option),
    };
  });
}

function setEquip(h: Hero, slot: Slot, id: string | null | undefined) {
  if (!SLOTS.includes(slot)) throw new Error(`no slot ${slot}`);
  if (id && ITEMS[id]?.kind !== slot) return no('That doesn\'t go there.');
  if (!equip(game(), h, slot, id ?? undefined)) return no(`${nameOf(h)} can't use that.`);
  sfx('confirm');
  return { ok: true, text: id ? `${nameOf(h)} equipped the ${ITEMS[id].name}.` : 'Taken off.' };
}

function shards() {
  const st = game();
  const two = !!st.party[0]?.tier2;
  return shardsAtHand(st).map((id) => {
    const d = SHARDS[id];
    const sp = shardSp(st, id);
    const t1 = nodesOpen(id, sp);
    const t2 = two ? tier2Open(id, sp) : 0;
    const next = [...d.nodes, ...(two ? (TIER2[id]?.nodes ?? []) : [])][t1 + t2];
    const versions: Record<string, unknown> = {};
    for (const h of st.party) {
      const own = (i: number) => !!d.resonance?.[h.id] && (i === 2 || i === 5);
      const heart = !!allHeroes(st).find((x) => x.id === h.id)?.heart;
      versions[h.id] = {
        t1: nodesFor(id, h.id).map((n, i) => ({ name: n.name, desc: n.desc, open: i < t1, own: own(i) })),
        t2:
          two && TIER2[id]
            ? tier2For(id, h.id).map((n, i) => {
                // the last node of tier 2 is the hero's own: it opens with their quest, not with Shard Points
                const mine = n === HEARTS[h.id] || i === 5;
                return { name: n.name, desc: mine && !heart ? `${nameOf(h)}'s own quest opens this` : n.desc, open: mine ? heart : i < t2, own: own(i) };
              })
            : [],
      };
    }
    return { id, name: d.name, blurb: d.blurb, sp, next: next?.sp ?? null, holder: shardHolder(st, id)?.id ?? null, complete: !next, tier2: two && !!TIER2[id], versions };
  });
}

function attuneTo(id: string, who: unknown) {
  const st = game();
  if (!shardsAtHand(st).includes(id)) return no('That shard isn\'t here.');
  if (who === null || who === undefined) {
    attune(st, id, null);
    sfx('cancel');
    return { ok: true, text: `Set down the ${SHARDS[id].name}.` };
  }
  const h = hero(who);
  const had = h.attuned && h.attuned.id !== id ? SHARDS[h.attuned.id].name : null;
  attune(st, id, h.id);
  sfx('holy');
  return { ok: true, text: `${nameOf(h)} attuned to the ${SHARDS[id].name}${had ? ` (set down the ${had})` : ''}.` };
}

function status(h: Hero) {
  return {
    ...heroView(h, true),
    bio: CLASSES[h.id].bio,
    skills: heroSkills(h).map((id) => ({ id, name: SKILLS[id].name, desc: SKILLS[id].desc })),
    arts: heroArts(game(), h.id).map((id) => ({ id, name: SKILLS[id].name, desc: SKILLS[id].desc })),
    shard: h.attuned ? { id: h.attuned.id, name: SHARDS[h.attuned.id].name, sp: h.attuned.sp } : null,
  };
}

function set(a: Args) {
  const p: Partial<Settings> = {};
  for (const k of ['music', 'sound', 'partyBar'] as const) if (k in a) p[k] = !!a[k];
  if ('textSpeed' in a) p.textSpeed = Math.max(0, Math.min(3, Math.floor(Number(a.textSpeed) || 0)));
  updateSettings(p);
  return settings();
}

const M: Record<string, (a: Args) => unknown> = {
  party: () => ({ ...partyView(true), quickHeal: quickHealUnlocked(game()) }),
  items,
  useItem: (a) => useItem(a.id, a.hero),
  skills: (a) => skills(hero(a.hero)),
  useSkill: (a) => useSkill(hero(a.hero), a.id, a.target),
  teleports,
  teleport: (a) => teleport(hero(a.hero), Number(a.i)),
  quickHeal: () => {
    if (!quickHealUnlocked(game())) return no('Nobody here can do that yet.');
    const r = quickHeal(game());
    sfx(r.casts.length ? 'heal' : 'bump');
    return { ok: r.casts.length > 0, text: quickHealMessage(r) };
  },
  equip: (a) => equipView(hero(a.hero)),
  setEquip: (a) => setEquip(hero(a.hero), a.slot, a.id),
  shards,
  attune: (a) => attuneTo(a.shard, a.hero),
  quests: () => questLog(game()).map((e) => ({ title: e.title, from: e.from, step: e.step, state: e.state, tag: questTag(e) })),
  save: () => {
    const ok = saveGame(game());
    sfx(ok ? 'chest' : 'bump');
    return ok;
  },
  settings: () => settings(),
  set,
  status: (a) => status(hero(a.hero)),
};

export function menuReq(m: string, a: Args): unknown {
  const f = M[m];
  if (!f) throw new Error(`unknown request m.${m}`);
  const r = f(a);
  S.world?.syncHud();
  return r;
}
