/** A sensible player for tools/playthrough.mts: the one the main game's balance tests use (tests/sim7.ts `round7`), choosing without playing the round. */
import { SKILLS, type Element } from '@game/data/skills';
import { ITEMS, SHOPS } from '@game/data/items';
import { canUseSkill, type Action, type Battle } from '@game/game/battle';
import { addItem, attune, canEquip, equip, gainXp, heroSkills, heroStats, ownedShards, shardHolder, statsWith, type GameState } from '@game/game/state';
import { quickHeal } from '@game/game/quickheal';
import { BattleStage } from '../src/battle';

const sk = (b: Battle, st: GameState, i: number, s: string, t = 0): Action | null => {
  const u = b.heroes[i];
  if (!u || u.hp <= 0 || !heroSkills(st.party[u.idx]).includes(s)) return null;
  return canUseSkill(b, u, SKILLS[s]) ? { kind: 'skill', skill: s, target: t } : null;
};

export function policy(b: Battle, st: GameState): (Action | undefined)[] {
  const foes = b.enemies.filter((e) => e.hp > 0);
  const boss = foes.find((e) => e.enemy?.boss);
  const smart = true;
  // keep the twins level: hit whichever has more of its strength left; otherwise clear helpers first, weakest first
  const twins = foes.filter((e) => e.enemy?.twin);
  const target = twins.length > 1 && smart ? twins.reduce((a, c) => (c.hp / c.mhp > a.hp / a.mhp ? c : a)) : foes.reduce((a, c) => (c.hp < a.hp ? c : a));
  const t = target.idx;
  const charging = foes.find((e) => e.charging);
  const cancel = charging?.charge?.cancel?.element;
  const low = (f: number) => b.heroes.find((h) => h.hp > 0 && h.hp < h.mhp * f);
  let healed = false;
  let raised = false;
  let cured = false;
  const inv = { ...st.inv };
  const item = (id: string, target: number): Action | null => (inv[id] > 0 ? (inv[id]--, { kind: 'item', item: id, target }) : null);
  const breakIt = (i: number, el: Element): Action | null => {
    const known = heroSkills(st.party[i]).filter((s) => SKILLS[s].element === el && !SKILLS[s].tide && !SKILLS[s].pair && SKILLS[s].kind !== 'heal');
    for (const s of known) {
      const a = sk(b, st, i, s, charging!.idx);
      if (a) return a;
    }
    return el === 'ice' ? item('rimeflask', 0) : null;
  };
  let broken = false;
  const acts = b.heroes.map((u, i): Action | undefined => {
    if (u.hp <= 0 || u.status.bound) return undefined;
    const phys = u.id === 'kael' || u.id === 'vex';
    // support first
    const dead = b.heroes.find((h) => h.hp <= 0);
    const doomed = smart ? b.heroes.find((h) => h.hp > 0 && h.status.doom && h.status.doom <= 2) : undefined;
    if (doomed && !cured) {
      const a = (u.id === 'tobin' ? sk(b, st, i, 'purify', doomed.idx) : null) ?? (u.id !== 'kael' ? item('antidote', doomed.idx) : null);
      if (a) {
        cured = b.heroes.filter((h) => h.hp > 0 && h.status.doom).length < 2;
        return a;
      }
    }
    if (dead && !raised && b.heroes.length > 1) {
      const a = (u.id === 'tobin' ? sk(b, st, i, 'raise', dead.idx) : null) ?? (u.id !== 'lyra' ? item('plume', dead.idx) : null);
      if (a) {
        raised = true;
        return a;
      }
    }
    if (charging && smart) {
      if (cancel) {
        if (!broken) {
          const a = breakIt(i, cancel);
          if (a) {
            broken = true;
            return a;
          }
        }
        if (!broken && i === b.heroes.length - 1) return { kind: 'defend' };
      } else return { kind: 'defend' };
    }
    // chapter 9: the one a foe has marked keeps their guard up
    if (u.status.marked && smart) return { kind: 'defend' };
    const hurt = low(0.45);
    if (hurt && !healed) {
      if (u.id === 'tobin') {
        const many = b.heroes.filter((h) => h.hp > 0 && h.hp < h.mhp * 0.6).length > 1;
        const a = (many ? sk(b, st, i, 'highspring') ?? sk(b, st, i, 'rainfall') ?? sk(b, st, i, 'mend') : null) ?? sk(b, st, i, 'restore', hurt.idx) ?? sk(b, st, i, 'heal', hurt.idx);
        if (a) {
          healed = !many;
          return a;
        }
      }
      if (u.id !== 'tobin' && (u.id !== 'lyra' || b.heroes.length < 3) && hurt.hp < hurt.mhp * 0.35) {
        const need = hurt.mhp - hurt.hp;
        const a = (need > 130 ? item('megatonic', hurt.idx) : null) ?? item('tonic', hurt.idx) ?? item('megatonic', hurt.idx) ?? item('herb', hurt.idx);
        if (a) {
          healed = true;
          return a;
        }
      }
    }
    if (u.mp < 12 && !phys && u.mmp > 40) {
      const a = item('hiether', i) ?? (boss ? item('ether', i) : null);
      if (a) return a;
    }
    // read the stance
    if (smart && target.stance === 'blades' && phys) return { kind: 'defend' };
    if (smart && target.stance === 'mirror' && !phys) return u.id === 'tobin' ? (sk(b, st, i, 'mend') ?? { kind: 'defend' }) : { kind: 'defend' };
    const group = foes.length > 1;
    if (u.id === 'kael') {
      const best = target.weak.includes('ice') ? sk(b, st, i, 'glacierbreak', t) ?? sk(b, st, i, 'rimecut', t) : null;
      return best ?? (group && !twins.length ? sk(b, st, i, 'cleave', t) : null) ?? (u.mp >= 12 && !target.resist.includes('holy') ? sk(b, st, i, 'dawnblade', t) : null) ?? sk(b, st, i, 'power', t) ?? { kind: 'attack', target: t };
    }
    if (u.id === 'vex') return sk(b, st, i, 'thousandcuts', t) ?? (u.mp >= 5 ? sk(b, st, i, 'twinfang', t) : null) ?? { kind: 'attack', target: t };
    if (u.id === 'tobin') {
      if (boss && b.round % 5 === 1) {
        const a = sk(b, st, i, 'shield');
        if (a) return a;
      }
      const low60 = low(0.65);
      if (low60) {
        const a = sk(b, st, i, 'mend');
        if (a) return a;
      }
      return (u.mp > 40 && !target.resist.includes('holy') ? sk(b, st, i, 'smite', t) : null) ?? { kind: 'attack', target: t };
    }
    // Lyra: the strongest spell for the weak spot she can see
    const known = heroSkills(st.party[i]).map((s) => SKILLS[s]).filter((s) => s.kind === 'magic' && !s.pair && !s.tide);
    const score = (s: (typeof known)[number]) => {
      const el = s.element ?? 'none';
      const m = target.weak.includes(el) ? 1.6 : target.resist.includes(el) ? 0.4 : 1;
      return (s.power + u.mag * 1.1) * m * (s.target === 'enemies' ? Math.min(2.5, foes.length) : 1);
    };
    for (const s of known.sort((x, y) => score(y) - score(x))) {
      const a = sk(b, st, i, s.id, t);
      if (a) return a;
    }
    return { kind: 'attack', target: t };
  });
  return acts;
}


type Slot = 'weapon' | 'armor' | 'accessory';
const worth = (st: GameState, h: GameState['party'][0], slot: Slot, id: string | undefined) => {
  const s = statsWith(h, slot, id) as unknown as Record<string, number>;
  const caster = h.id === 'lyra' || h.id === 'tobin';
  return s.hp * 0.15 + s.mp * 0.1 + (s.atk ?? 0) * (caster ? 0.3 : 1) + (s.mag ?? 0) * (caster ? 1 : 0.2) + (s.def ?? 0) * 1.1 + (s.spd ?? s.agi ?? 0) * 0.3;
};
/** Puts on the best of what is in the bag. */
export function dress(st: GameState) {
  for (const h of st.party) for (const slot of ['weapon', 'armor', 'accessory'] as Slot[]) {
    let best = h.equip[slot], v = worth(st, h, slot, best);
    for (const [id, n] of Object.entries(st.inv)) if (n > 0 && ITEMS[id]?.kind === slot && canEquip(h.id, id) && worth(st, h, slot, id) > v) (v = worth(st, h, slot, id)), (best = id);
    if (best !== h.equip[slot]) equip(st, h, slot, best);
  }
  // a shard nobody holds goes to someone without one
  for (const id of ownedShards(st)) if (!shardHolder(st, id)) {
    const h = st.party.find((p) => !p.attuned);
    if (h) attune(st, id, h.id);
  }
}
const KEEP: Record<string, number> = { herb: 6, tonic: 6, megatonic: 10, antidote: 4, ether: 4, hiether: 4, plume: 4, rimeflask: 4 };
/** Buys what a careful player would: the better gear, then healing. */
export function buy(st: GameState, shops: string[]) {
  const got: string[] = [];
  for (const shop of shops) for (const h of st.party) for (const slot of ['weapon', 'armor'] as Slot[]) {
    const c = SHOPS[shop].filter((i) => ITEMS[i].kind === slot && canEquip(h.id, i) && (ITEMS[i].price ?? 1e9) <= st.gold && worth(st, h, slot, i) > worth(st, h, slot, h.equip[slot]) + 1).sort((a, b) => worth(st, h, slot, b) - worth(st, h, slot, a))[0];
    if (!c) continue;
    st.gold -= ITEMS[c].price!;
    addItem(st, c);
    equip(st, h, slot, c);
    got.push(c);
  }
  for (const shop of shops) for (const i of SHOPS[shop]) {
    if (i === 'herb' && (st.inv.tonic ?? 0) > 3) continue;
    while ((st.inv[i] ?? 0) < (KEEP[i] ?? 0) && st.gold > (ITEMS[i].price ?? 1e9) * 2) {
      st.gold -= ITEMS[i].price!;
      addItem(st, i);
    }
  }
  return got;
}
/** Between fights: healing spells first, then potions. */
export function tend(st: GameState) {
  quickHeal(st);
  for (const h of st.party) {
    if (h.hp <= 0 && (st.inv.plume ?? 0) > 0) st.inv.plume--, (h.hp = Math.round(heroStats(h).hp * 0.4));
    if (h.hp <= 0) continue;
    for (const [i, n] of [['herb', 30], ['tonic', 80], ['megatonic', 200]] as const)
      while (h.hp < heroStats(h).hp * 0.6 && (st.inv[i] ?? 0) > (i === 'megatonic' ? 4 : 2)) st.inv[i]--, (h.hp = Math.min(heroStats(h).hp, h.hp + n));
  }
}
export const rest = (st: GameState) => st.party.forEach((h) => Object.assign(h, { hp: heroStats(h).hp, mp: heroStats(h).mp, poison: false }));

(BattleStage.prototype as unknown as { chooseActions: () => Promise<unknown> }).chooseActions = async function (this: { b: Battle }) {
  return policy(this.b, (window as unknown as { __rpg: { game: GameState } }).__rpg.game);
};
export const worthHp = (h: GameState['party'][0]) => heroStats(h).hp;
export const levelTo = (st: GameState, to: number) => st.party.forEach((h) => { while (h.level < to) gainXp(h, 50), (st.gold += 9); });
export const levelUp = (st: GameState) => st.party.forEach((h) => { const to = h.level + 1; while (h.level < to) gainXp(h, 50); });
