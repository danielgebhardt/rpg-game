/**
 * All out (battle button): every hero spends whatever MP it takes to do the most damage this round. Pure, like
 * battle.ts. It only attacks: no healing, no guarding, no items, and it doesn't read a boss's stance or wind-up.
 * Damage past a foe's last HP counts for nothing, so the party spreads its blows and doesn't burn a big spell on
 * something a plain attack will finish; between equal plans the cheaper one wins.
 */
import { heroArts } from '../data/bonds';
import { SKILLS, type Skill } from '../data/skills';
import { armFor, artFree, artPartner, battleSkill, canAct, canUseSkill, magicDamage, mulOn, physDamage, skillCost, skillTide, TIDE, TIDE_PHASE, type Action, type Battle, type Unit } from './battle';
import { heroSkills, type GameState } from './state';

/** One thing a hero could do: what it costs and an average roll's damage to each foe (by index). */
interface Option {
  action: Action;
  mp: number;
  dmg: number[];
  /** how it pushes the Tide */
  push: number;
}

/** The worst roll as a share of the average one: a foe counts as down only when even that would fell it. */
const LOW_ROLL = 0.93;
/** Felling a foe is worth this share of its max HP on top of the damage, since it stops acting. */
const KILL = 0.3;
/** Just enough to choose the cheaper of two equal plans. */
const MP_WEIGHT = 0.001;

/** An average roll that lands and isn't a critical hit. */
const average = (b: Battle): Battle => ({ ...b, rand: () => 0.5 });

function hit(b: Battle, u: Unit, t: Unit, sk: Pick<Skill, 'kind' | 'power' | 'element' | 'hits' | 'mul' | 'vsPoison' | 'tide' | 'pair'>) {
  const mul = mulOn(sk, t);
  if (sk.kind === 'magic') return magicDamage(b, armFor(u, sk), t, sk.power, sk.element).amount * mul;
  const r = physDamage(b, u, t, sk.power, sk.element);
  return r.miss ? 0 : r.amount * (sk.hits ?? 1) * mul;
}

const attackSkill = (s: Skill | undefined): s is Skill => !!s && (s.kind === 'phys' || s.kind === 'magic') && (s.target === 'enemy' || s.target === 'enemies');

/** A skill as one option per foe it could be aimed at (or a single one if it hits them all). */
function aim(b: Battle, u: Unit, sk: Skill, mp: number): Option[] {
  const live = b.enemies.filter((e) => e.hp > 0);
  const on = (ts: Unit[], target: number): Option => {
    const dmg = b.enemies.map(() => 0);
    for (const t of ts) dmg[t.idx] = hit(b, u, t, sk);
    return { action: { kind: 'skill', skill: sk.id, target }, mp, dmg, push: skillTide(u, sk) };
  };
  return sk.target === 'enemies' ? [on(live, live[0].idx)] : live.map((t) => on([t], t.idx));
}

function soloOptions(b: Battle, u: Unit, maxMp: number): Option[] {
  const attacks = b.enemies
    .filter((e) => e.hp > 0)
    .map((t): Option => {
      const dmg = b.enemies.map(() => 0);
      dmg[t.idx] = hit(b, u, t, { kind: 'phys', power: 1 }) + (u.perks?.includes('secondCut') ? hit(b, u, t, { kind: 'phys', power: 0.6 }) : 0);
      return { action: { kind: 'attack', target: t.idx }, mp: 0, dmg, push: u.attuned ? TIDE.attunedAttack : TIDE.heroAttack };
    });
  const skills = heroSkills(u.hero!)
    .map((id) => SKILLS[id])
    .filter((s) => attackSkill(s) && !s.tide && !s.pair && canUseSkill(b, u, s) && skillCost(b, s, u) <= maxMp);
  return [...attacks, ...skills.flatMap((s) => aim(b, u, s, skillCost(b, s, u)))];
}

interface Art {
  by: Unit;
  partner?: Unit;
  /** the partner's own turn stays free, with this much less MP */
  lends?: number;
  tide: 'dawn' | 'dusk';
  option: Option;
}

/** Will the Tide still be where a Shard Art or Dawn Art needs it when this hero's turn comes? */
function tideHolds(b: Battle, u: Unit, tide: 'dawn' | 'dusk') {
  const before = (o: Unit) => o !== u && canAct(o) && o.spd * 1.2 > u.spd * 0.8;
  if (tide === 'dawn') return b.tide - b.enemies.filter(before).reduce((s, e) => s + Math.max(-TIDE.enemyAttack, -(e.enemy?.tide ?? 0)), 0) >= TIDE_PHASE;
  return b.tide + b.heroes.filter(before).length * TIDE.attunedAttack <= -TIDE_PHASE;
}

/** Shard Arts and Dawn Arts that can be used now. Each spends the whole Tide, so a round has room for one. */
function artOptions(b: Battle, st: GameState, actors: Unit[]): Art[] {
  return actors.flatMap((u) =>
    [...heroSkills(u.hero!), ...heroArts(st, u.id)]
      .map((id) => battleSkill(b, id))
      .filter((s) => attackSkill(s) && !!s.tide && canUseSkill(b, u, s) && tideHolds(b, u, s.tide))
      .flatMap((s) => {
        const partner = artPartner(b, u, s);
        const cost = skillCost(b, s, u);
        // a pair strikes with the better of their two arms, as in runRound
        const c: Unit = partner
          ? { ...u, atk: Math.max(u.atk, partner.atk), mag: Math.max(u.mag, partner.mag), status: { ...u.status, atkUp: u.status.atkUp || partner.status.atkUp } }
          : u;
        return aim(b, c, s, partner ? cost * 2 : cost).map((option) => ({ by: u, partner, ...(partner && artFree(b, s) ? { lends: cost } : {}), tide: s.tide!, option }));
      }),
  );
}

function permutations<T>(xs: T[]): T[][] {
  return xs.length < 2 ? [xs] : xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
}

/** What an option adds, given the HP the foes are expected to have left. */
function worth(b: Battle, o: Option, left: number[]) {
  let v = -o.mp * MP_WEIGHT;
  o.dmg.forEach((d, i) => {
    if (left[i] <= 0 || d <= 0) return;
    v += Math.min(d, left[i]);
    if (d * LOW_ROLL >= left[i]) v += b.enemies[i].mhp * KILL;
  });
  return v;
}
const land = (o: Option, left: number[]) => left.map((hp, i) => Math.max(0, hp - o.dmg[i] * LOW_ROLL));

/**
 * Everyone's action for an all-out round (undefined for heroes who can't act). Auto uses it too, with orders `given` already and
 * a limit on what an attack may cost; with a limit there are no Shard Arts or Dawn Arts.
 */
export function allOutActs(battle: Battle, st: GameState, o: { given?: (Action | undefined)[]; maxMp?: number } = {}): (Action | undefined)[] {
  const b = average(battle);
  const given = b.heroes.map((u) => o.given?.[u.idx]);
  const actors = b.heroes.filter((u) => canAct(u) && !given[u.idx]);
  const hp = b.enemies.map((e) => Math.max(0, e.hp));
  if (!actors.length || !hp.some((h) => h > 0)) return given;
  const solo = new Map(actors.map((u) => [u, soloOptions(b, u, o.maxMp ?? Infinity)]));

  let best: { value: number; acts: (Action | undefined)[] } | null = null;
  for (const art of [undefined, ...(o.maxMp === undefined ? artOptions(b, st, actors) : [])]) {
    const start = [...given];
    let value0 = 0;
    let left0 = hp;
    if (art) {
      start[art.by.idx] = art.option.action;
      if (art.partner && art.lends === undefined) start[art.partner.idx] = { kind: 'assist', by: art.by.idx };
      value0 = worth(b, art.option, hp);
      left0 = land(art.option, hp);
    }
    // the others mustn't push the Tide away before the art goes off
    const keeps = (o: Option) => !art || (art.tide === 'dawn' ? o.push >= 0 : o.push <= TIDE.attunedAttack);
    // whoever picks first shapes what is left for the rest, so try every order
    for (const order of permutations(actors.filter((u) => !start[u.idx]))) {
      const acts = [...start];
      let value = value0;
      let left = left0;
      for (const u of order) {
        let pick: Option | undefined;
        let v = -Infinity;
        for (const o of solo.get(u)!) {
          if (!keeps(o) || (art?.lends !== undefined && u === art.partner && o.mp > u.mp - art.lends)) continue;
          const w = worth(b, o, left);
          if (w > v) [pick, v] = [o, w];
        }
        if (!pick) continue;
        acts[u.idx] = pick.action;
        value += v;
        left = land(pick, left);
      }
      if (!best || value > best.value + 1e-9) best = { value, acts };
    }
  }
  return best!.acts;
}
