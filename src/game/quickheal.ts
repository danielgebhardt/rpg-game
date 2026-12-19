/**
 * Quick Heal (field menu): cast the party's healing spells, spending their MP, until every standing hero is at
 * full HP or nobody has the MP for another useful cast. Fallen heroes are left for Raise or an item.
 */
import { SKILLS, type Skill } from '../data/skills';
import { heroSkills, heroStats, type GameState, type Hero } from './state';

/** HP one cast of a healing skill restores to each target (the same rule the Skills menu uses). */
export const healAmount = (s: Skill, caster: Hero) => Math.round(s.power + heroStats(caster).mag);

/** Quick Heal shows up once Tobin the Cleric is with the party. */
export const quickHealUnlocked = (st: GameState) => st.party.some((h) => h.id === 'tobin');

export interface Cast {
  caster: Hero;
  skill: Skill;
  targets: Hero[];
}

export interface QuickHealResult {
  casts: Cast[];
  hp: number;
  mp: number;
  /** every standing hero is at full HP afterwards */
  full: boolean;
  /** heroes at 0 HP (Quick Heal doesn't revive) */
  fallen: number;
}

const missing = (h: Hero) => (h.hp > 0 ? heroStats(h).hp - h.hp : 0);

/** The next cast: the most HP actually restored per MP, then the least wasted, then the caster with the most MP. */
function bestCast(st: GameState): (Cast & { gain: number }) | null {
  const alive = st.party.filter((h) => h.hp > 0);
  let best: (Cast & { gain: number; score: number; waste: number }) | null = null;
  for (const caster of alive) {
    for (const id of heroSkills(caster)) {
      const skill = SKILLS[id];
      if (!skill?.field || skill.kind !== 'heal' || caster.mp < skill.mp) continue;
      const amt = healAmount(skill, caster);
      const groups = skill.target === 'allies' ? [alive] : skill.target === 'ally' ? alive.map((h) => [h]) : [];
      for (const targets of groups) {
        const gain = targets.reduce((n, h) => n + Math.min(missing(h), amt), 0);
        if (gain <= 0) continue;
        const score = gain / Math.max(1, skill.mp);
        const waste = amt * targets.length - gain;
        const better =
          !best ||
          score > best.score + 1e-9 ||
          (Math.abs(score - best.score) <= 1e-9 && (waste < best.waste || (waste === best.waste && caster.mp > best.caster.mp)));
        if (better) best = { caster, skill, targets, gain, score, waste };
      }
    }
  }
  return best;
}

export function quickHeal(st: GameState): QuickHealResult {
  const casts: Cast[] = [];
  let hp = 0;
  let mp = 0;
  for (let guard = 0; guard < 500; guard++) {
    const c = bestCast(st);
    if (!c) break;
    c.caster.mp -= c.skill.mp;
    mp += c.skill.mp;
    const amt = healAmount(c.skill, c.caster);
    for (const h of c.targets) h.hp = Math.min(heroStats(h).hp, h.hp + amt);
    hp += c.gain;
    casts.push({ caster: c.caster, skill: c.skill, targets: c.targets });
  }
  return { casts, hp, mp, full: st.party.every((h) => missing(h) === 0), fallen: st.party.filter((h) => h.hp <= 0).length };
}

/** What to tell the player after a Quick Heal. */
export function quickHealMessage(r: QuickHealResult): string {
  const fallen = r.fallen ? '\nFallen allies need Raise.' : '';
  if (!r.casts.length) return r.full ? `Everyone is at full HP.${fallen}` : `Not enough MP to heal.${fallen}`;
  return `${r.full ? 'Healed' : 'Out of MP! Healed'} ${r.hp} HP for ${r.mp} MP.${fallen}`;
}
