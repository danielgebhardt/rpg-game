/**
 * Random foes far below the party fall without a battle: they bring their XP, gold and drops, told in a toast, and the
 * walk goes on. Pure, shared by both looks.
 */
import { enemyUnits } from './battle';
import { ENEMIES } from '../data/enemies';
import { winResults } from './results';
import type { GameState } from './state';

/** The level each group of random foes is met at, by the letters its troops begin with (enemies*.ts). */
export const MET_AT: Record<string, number> = {
  f: 2, c: 4, w: 6, g: 7, t: 8, b: 10, a: 11, v: 12, h: 14, m: 16, d: 18, x: 18, n: 20, s: 21, k: 21, mw: 22, l: 22, fm: 22, rv: 23, sm: 22, sa: 23, gw: 24,
  sd: 25, ki: 26, mc: 26, qh: 27, df: 28, vv: 30, mg: 31, vh: 31, gh: 33, hs: 34, kr: 36, cw: 37, dka: 37, dkb: 38, dkc: 39, dkd: 40, rb: 39, ow: 38, wy: 42,
};
/** How many levels above them even the weakest of the party has to be. */
export const OUTCLASS = 12;

export function outclassed(st: GameState, troop: string): boolean {
  const at = MET_AT[troop.replace(/\d+$/, '')];
  return at !== undefined && Math.min(...st.party.map((h) => h.level)) >= at + OUTCLASS;
}

/** They fall where they stand. Returns what to tell the player. */
export function brushAside(st: GameState, troop: string, rand: () => number = Math.random): string {
  const foes = enemyUnits(troop).filter((u) => !u.reserve).map((u) => ENEMIES[u.id!]);
  const won = { xp: 0, gold: 0, drops: [] as string[] };
  for (const f of foes) {
    won.xp += f.xp;
    won.gold += f.gold;
    if (f.drop && rand() < f.drop[1]) won.drops.push(f.drop[0]);
  }
  const r = winResults(st, won);
  const names = [...new Set(foes.map((f) => f.name))];
  const up = r.heroes.filter((h) => h.up > 0).map((h) => `${h.name} is now level ${h.level}!`);
  return [`${names.join(' and ')}: no match for you.`, `+${r.xp} XP, +${r.gold} gold${r.found.length ? `, ${r.found.join(', ')}` : ''}`, ...up].join('\n');
}
