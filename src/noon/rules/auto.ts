/** Auto, All out and Repeat: what the battle's shortcut buttons do on each hero's turn. */
import { ITEMS } from '../data/items';
import { SKILLS } from '../data/skills';
import { canUse, expected, skillCost, type Action, type Battle, type Unit } from './battle';

export const firstFoe = (b: Battle) => Math.max(0, b.foes.findIndex((f) => f.hp > 0));
const plainAct = (b: Battle): Action => ({ kind: 'attack', target: firstFoe(b) });

/** The most MP Auto spends on an attack: 4 as in the first game, and a tenth of what the hero has at their best once that is more. */
export const autoMp = (u: Unit) => Math.max(4, Math.floor(u.mmp / 10));
/** Auto heals whoever is below this share of their HP. */
const HURT = 0.4;
/** Auto hands the turn back when two heroes are below this share. */
const LOW = 1 / 3;

/** Auto: heal whoever is badly hurt, and otherwise attack, with skills that cost next to nothing. Duets are left to the player. */
export function autoAct(b: Battle, u: Unit): Action {
  const hurt = b.heroes.filter((h) => h.hp > 0 && h.hp < h.mhp * HURT).sort((x, y) => x.hp / x.mhp - y.hp / y.mhp);
  if (hurt.length) {
    const several = (id: string) => Number(SKILLS[id].target === 'allies');
    const [heal] = u.skills
      .filter((id) => SKILLS[id].kind === 'heal' && !SKILLS[id].pair && canUse(b, u, SKILLS[id]))
      // one for the whole party is worth it only when several need it
      .filter((id) => SKILLS[id].target === 'ally' || (several(id) && hurt.length > 1))
      .sort((x, y) => several(y) - several(x) || SKILLS[x].mp - SKILLS[y].mp);
    if (heal) return { kind: 'skill', skill: heal, target: hurt[0].idx };
  }
  return allOutAct(b, u, autoMp(u));
}

export type AutoKind = 'auto' | 'allout';
/** How the party stood when Auto was switched on. */
export interface Standing { fallen: number; low: number }
export const standing = (b: Battle): Standing => ({ fallen: b.heroes.filter((h) => h.hp <= 0).length, low: b.heroes.filter((h) => h.hp > 0 && h.hp < h.mhp * LOW).length });
/** With only one hero on their feet nobody else can fall first: how they stand. Undefined with more. */
export const alone = (b: Battle): Standing | undefined => {
  const now = standing(b);
  return b.heroes.length - now.fallen === 1 ? now : undefined;
};
/** Things have gone wrong since: Auto stops, and the player chooses again. */
export function autoShouldStop(b: Battle, from: Standing): boolean {
  const now = standing(b);
  return now.fallen > from.fallen || (now.low >= (alone(b) ? 1 : 2) && now.low > from.low);
}

/** The attack that does the most damage now, whatever it costs; `mp` is the most one may cost. */
export function allOutAct(b: Battle, u: Unit, mp = Infinity): Action {
  const foes = b.foes.filter((f) => f.hp > 0);
  let best: Action = plainAct(b);
  let most = -1;
  const plain = { ...SKILLS.power, power: 1 };
  for (const f of foes) {
    const d = expected(b, u, f, plain);
    if (d > most) [most, best] = [d, { kind: 'attack', target: f.idx }];
  }
  for (const id of u.skills) {
    const sk = SKILLS[id];
    if ((sk.kind !== 'phys' && sk.kind !== 'magic') || !canUse(b, u, sk) || (mp < Infinity && (sk.pair || skillCost(b, sk, u) > mp))) continue;
    const opts = sk.target === 'enemies' ? [foes] : foes.map((f) => [f]);
    for (const ts of opts) {
      const d = ts.reduce((n, t) => n + Math.min(t.hp, expected(b, u, t, sk)), 0) / Math.max(1, sk.time ?? 1) / (sk.pair ? 2 : 1);
      if (d > most) [most, best] = [d, { kind: 'skill', skill: id, target: ts[0].idx }];
    }
  }
  return best;
}

/** A hero's last action again, or a plain attack where it no longer works. */
export function repeatAct(b: Battle, u: Unit, last?: Action): Action {
  if (!last || last.kind === 'wait' || last.kind === 'run') return plainAct(b);
  const foe = (t: number) => (b.foes[t]?.hp > 0 ? t : firstFoe(b));
  if (last.kind === 'attack') return { ...last, target: foe(last.target) };
  if (last.kind === 'skill') {
    const sk = SKILLS[last.skill];
    if (!canUse(b, u, sk)) return plainAct(b);
    if (sk.target === 'enemy') return { ...last, target: foe(last.target) };
    if (sk.target === 'ally' && b.heroes[last.target].hp <= 0) return plainAct(b);
    if (sk.target === 'deadAlly' && b.heroes[last.target].hp > 0) return plainAct(b);
    return last;
  }
  if (last.kind === 'item') {
    const down = b.heroes[last.target].hp <= 0;
    return b.inv[last.item] > 0 && down === (ITEMS[last.item].target === 'deadAlly') ? last : plainAct(b);
  }
  return last;
}
