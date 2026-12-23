/** Auto, All out and Repeat: what the battle's shortcut buttons do on each hero's turn. */
import { SKILLS } from '../data/skills';
import { canUse, expected, type Action, type Battle, type Unit } from './battle';

export const firstFoe = (b: Battle) => Math.max(0, b.foes.findIndex((f) => f.hp > 0));
export const autoAct = (b: Battle): Action => ({ kind: 'attack', target: firstFoe(b) });

/** The attack that does the most damage now, whatever it costs. */
export function allOutAct(b: Battle, u: Unit): Action {
  const foes = b.foes.filter((f) => f.hp > 0);
  let best: Action = autoAct(b);
  let most = -1;
  const plain = { ...SKILLS.power, power: 1 };
  for (const f of foes) {
    const d = expected(b, u, f, plain);
    if (d > most) [most, best] = [d, { kind: 'attack', target: f.idx }];
  }
  for (const id of u.skills) {
    const sk = SKILLS[id];
    if ((sk.kind !== 'phys' && sk.kind !== 'magic') || !canUse(b, u, sk)) continue;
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
  if (!last || last.kind === 'wait' || last.kind === 'run') return autoAct(b);
  const foe = (t: number) => (b.foes[t]?.hp > 0 ? t : firstFoe(b));
  if (last.kind === 'attack') return { ...last, target: foe(last.target) };
  if (last.kind === 'skill') {
    const sk = SKILLS[last.skill];
    if (!canUse(b, u, sk)) return autoAct(b);
    if (sk.target === 'enemy') return { ...last, target: foe(last.target) };
    if (sk.target === 'ally' && b.heroes[last.target].hp <= 0) return autoAct(b);
    if (sk.target === 'deadAlly' && b.heroes[last.target].hp > 0) return autoAct(b);
    return last;
  }
  if (last.kind === 'item') {
    const down = b.heroes[last.target].hp <= 0;
    return b.inv[last.item] > 0 && down === (last.item === 'smelling') ? last : autoAct(b);
  }
  return last;
}
