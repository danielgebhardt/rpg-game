/**
 * Simulated fights for chapter 7: the whole party, played by someone who reads what the boss says. They brace for
 * wind-ups (or break them with the right element), hold their blows and spells against the matching stance, cure
 * doom, aim at the weak spot of the moment and keep the twins level. `sloppy` plays on without looking.
 */
import { rng } from '../src/engine/pixel';
import { SKILLS, type Element } from '../src/data/skills';
import { PAIRS, bondFlag, heroArts } from '../src/data/bonds';
import { artFree, artPartner, battleSkill, canAct, canUseSkill, runRound, skillCost, startBattle, tidePhase, type Action, type Battle, type Ev } from '../src/game/battle';
import { addItem, heroSkills, newGame, newHero, raiseShards, type GameState } from '../src/game/state';
import { kit, sk } from './sim';

export const CH6_GEAR = ['wintersedge', 'glaciermace', 'rimeplate', 'snowcloak', 'tidestaff', 'gullsdue', 'pearlrobe', 'sharkskin', 'tidecharm', 'frostfang'];
export const CH7_GEAR = ['cullsword', 'blowpipe', 'kilnmace', 'glassfang', 'annealplate', 'spunrobe', 'ashleather', 'lensring', 'forgegloves'];

export const CH8_GEAR = ['keepersteel', 'vesperstaff', 'saintsbell_mace', 'nightneedle', 'wardenplate', 'duskweave', 'valewalker', 'candlemerechime', 'firstbell', 'eliannering', 'duskwardcharm'];
export const CH9_GEAR = ['allyblade', 'watchstaff', 'campmace', 'scoutknife', 'allyplate', 'watchrobe', 'scoutcoat', 'firstbell', 'eliannering', 'lamplighterring', 'chainlink'];
/** what lies in chests on each floor of Duskhold, for the bosses above it */
export const CH9_LOW = [...CH9_GEAR, 'gatemail', 'silverstaff', 'chainlink'];
export const CH9_HIGH = [...CH9_LOW, 'silverrobe', 'lastwordmace', 'duskiron', 'sleeplesscoat', 'minutehand', 'scoutbadge', 'lamplighterring', 'riderspur', 'eliannering', 'chainlink'];

export interface Setup {
  level: number;
  gear?: string[];
  ids?: string[];
  /** shard and points per hero */
  shards?: Record<string, [string, number]>;
  tier2?: boolean;
  /** the hero quests of chapter 7 are done */
  heart?: boolean;
  tide?: number;
  /** Kael and Tobin have worked out that only light keeps this foe's wounds open */
  light?: boolean;
  /** the last battle: towns that light their lamps */
  lights?: string[];
  sloppy?: boolean;
  /** keep Ward (or Frost Ward) up at all times, or never cast it (default: Ward every fifth round) */
  ward?: 'always' | 'never' | 'frost';
  tonics?: number;
  /** every pair's Bond rank: with one, the party plays its Dawn Arts whenever the Tide allows (default: never) */
  bond?: number;
}
/** Frost and Tide only, as the party arrives; all five once Ansa has recast them. */
export const TWO: Setup['shards'] = { kael: ['shard4', 260], lyra: ['shard5', 260] };
export const FOUR: Setup['shards'] = { kael: ['shard1', 520], lyra: ['shard3', 520], tobin: ['shard5', 420], vex: ['shard2', 520] };

export function party7(o: Setup): GameState {
  const st = newGame();
  st.party = (o.ids ?? ['kael', 'lyra', 'tobin', 'vex']).map((id) => newHero(id, o.level));
  if (o.tier2) raiseShards(st);
  if (o.heart) for (const h of st.party) h.heart = true;
  for (const h of st.party) {
    const s = o.shards?.[h.id];
    if (s) h.attuned = { id: s[0], sp: s[1] };
  }
  kit(st, o.gear ?? CH6_GEAR);
  for (const [i, n] of [['megatonic', o.tonics ?? 10], ['plume', 4], ['rimeflask', 5], ['antidote', 8], ['hiether', 4]] as const) st.inv[i] = 0, addItem(st, i, n);
  for (const p of PAIRS) for (let rank = 1; rank <= (o.bond ?? 0); rank++) st.flags.push(bondFlag(p.pair, rank));
  return st;
}

/** The Dawn Art worth most right now, as the two turns it takes: Second Chance for the fallen, Aegis Oath for a hurt party, else the biggest hit. */
function artTurns(b: Battle, st: GameState, t: number): [number, Action, number, Action] | null {
  const down = b.heroes.some((h) => h.hp <= 0);
  const hurt = b.heroes.filter((h) => h.hp > 0 && h.hp < h.mhp * 0.6).length > 1;
  const foe = b.enemies[t];
  let best: { v: number; id: string; by: number; partner: number } | null = null;
  for (const u of b.heroes.filter(canAct)) {
    for (const id of heroArts(st, u.id)) {
      const s = battleSkill(b, id);
      const p = artPartner(b, u, s);
      if (!p || !canUseSkill(b, u, s) || u.status.marked || p.status.marked) continue;
      let v = 0;
      if (s.kind === 'heal') v = id === 'secondchance' ? (down ? 1e6 : hurt ? 1e4 : 0) : hurt ? 2e4 : 0;
      else {
        const el = s.element ?? 'none';
        const fit = foe.weak.includes(el) ? 1.6 : foe.resist.includes(el) ? 0.4 : 1;
        if (foe.stance === (s.kind === 'phys' ? 'blades' : 'mirror')) continue;
        const one = s.kind === 'phys' ? (Math.max(u.atk, p.atk) * s.power - foe.def / 3) * (s.hits ?? 1) : (s.power + Math.max(u.mag, p.mag) * 1.1 - foe.def * 0.2) * b.enemies.filter((e) => e.hp > 0).length;
        v = one * fit * (s.mul ?? 1);
      }
      // the quicker of the two starts it, before the foe can drag the Tide away
      v += u.spd / 1000;
      if (v > 1 && v > (best?.v ?? 0)) best = { v, id, by: u.idx, partner: p.idx };
    }
  }
  return best && [best.by, { kind: 'skill', skill: best.id, target: t }, best.partner, { kind: 'assist', by: best.by }];
}


export function round7(b: Battle, st: GameState, o: Setup): Ev[] {
  const foes = b.enemies.filter((e) => e.hp > 0);
  if (!foes.length) return [];
  const boss = foes.find((e) => e.enemy?.boss);
  const smart = !o.sloppy;
  // keep the twins level: hit whichever has more of its strength left; otherwise clear helpers first, weakest first
  const twins = foes.filter((e) => e.enemy?.twin);
  const target = twins.length > 1 && smart ? twins.reduce((a, c) => (c.hp / c.mhp > a.hp / a.mhp ? c : a)) : foes.reduce((a, c) => (c.hp < a.hp ? c : a));
  const t = target.idx;
  const charging = foes.find((e) => e.charging);
  const cancel = charging?.charge?.cancel?.element;
  const low = (f: number) => b.heroes.find((h) => h.hp > 0 && !h.inside && h.hp < h.mhp * f);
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
    if (u.hp <= 0 || u.status.bound || u.inside) return undefined;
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
    // wake sleepers a boss would feed on
    const sleeper = smart && boss?.m?.def.feast ? b.heroes.find((h) => h.hp > 0 && h.status.sleep) : undefined;
    if (sleeper && !cured && !u.status.sleep) {
      const a = u.id === 'tobin' ? sk(b, st, i, 'purify', sleeper.idx) : u.id === 'vex' ? item('antidote', sleeper.idx) : null;
      if (a) {
        cured = true;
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
      if (u.id !== 'tobin' && u.id !== 'lyra' && hurt.hp < hurt.mhp * 0.35) {
        const a = item('megatonic', hurt.idx);
        if (a) {
          healed = true;
          return a;
        }
      }
    }
    if (u.mp < 12 && !phys && u.mmp > 40) {
      const a = item('hiether', i);
      if (a) return a;
    }
    // read the stance
    if (smart && target.stance === 'blades' && phys) return { kind: 'defend' };
    if (smart && target.stance === 'mirror' && !phys) return u.id === 'tobin' ? (sk(b, st, i, 'mend') ?? { kind: 'defend' }) : { kind: 'defend' };
    const group = foes.length > 1;
    // wounds that only stay open for light: Kael and Tobin keep it coming
    if (smart && o.light && target.m?.def.regrow?.stop === 'holy' && (u.id === 'kael' || u.id === 'tobin')) {
      const a = sk(b, st, i, u.id === 'kael' ? 'dawnblade' : 'smite', t) ?? item('hiether', i);
      if (a) return a;
    }
    if (u.id === 'kael') {
      const best = target.weak.includes('ice') ? sk(b, st, i, 'glacierbreak', t) ?? sk(b, st, i, 'rimecut', t) : null;
      return best ?? (group && !twins.length ? sk(b, st, i, 'cleave', t) : null) ?? (u.mp >= 12 && !target.resist.includes('holy') ? sk(b, st, i, 'dawnblade', t) : null) ?? sk(b, st, i, 'power', t) ?? { kind: 'attack', target: t };
    }
    if (u.id === 'vex') return sk(b, st, i, 'thousandcuts', t) ?? (u.mp >= 5 ? sk(b, st, i, 'twinfang', t) : null) ?? { kind: 'attack', target: t };
    if (u.id === 'tobin') {
      if (boss && !(smart && boss.m?.def.borrow) && (o.ward ? o.ward !== 'never' && !u.status.defUp && !u.status.frostUp : b.round % 5 === 1)) {
        const a = sk(b, st, i, o.ward === 'frost' ? 'frostward' : 'shield');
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
  if (o.bond && (!charging || cancel) && tidePhase(b.tide) === 'dawn') {
    const art = artTurns(b, st, t);
    if (art) {
      const [by, a, partner, assist] = art;
      const s = battleSkill(b, (a as { skill: string }).skill);
      const own = acts[partner];
      const p = b.heroes[partner];
      const cost = own?.kind === 'skill' ? skillCost(b, SKILLS[own.skill], p) : 0;
      acts[by] = a;
      // the pair's first Art of the battle leaves the partner's own turn free
      if (!artFree(b, s)) acts[partner] = assist;
      else if (p.mp < cost + skillCost(b, s, b.heroes[by])) acts[partner] = { kind: 'attack', target: t };
    }
  }
  return runRound(b, st, acts);
}

/** Fight a troop n times; returns wins, the average number of rounds and how much HP the party ended on. */
export function fight7(troop: string, n: number, o: Setup) {
  let wins = 0;
  let rounds = 0;
  let hp = 0;
  for (let seed = 1; seed <= n; seed++) {
    const st = party7(o);
    const b = startBattle(st, troop, rng(seed), { tide: o.tide ?? -60, lights: o.lights });
    let r = 0;
    while (!b.over && r++ < 60) round7(b, st, o);
    if (b.over === 'win') wins++;
    rounds += r;
    hp += b.heroes.reduce((s, h) => s + h.hp / h.mhp, 0) / b.heroes.length;
  }
  return { wins, rounds: +(rounds / n).toFixed(1), hp: +(hp / n).toFixed(2) };
}
