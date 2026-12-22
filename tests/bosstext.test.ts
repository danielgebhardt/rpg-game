import { describe, expect, it } from 'vitest';
import { ENEMIES, TROOPS } from '../src/data/enemies';
import { runRound, standingTips, startBattle, type Battle, type Ev } from '../src/game/battle';
import { readMs } from '../src/game/readtime';
import { newGame, newHero } from '../src/game/state';

/** What a boss says about how to fight it: long enough to read, and still there when the party chooses. */
const fight = (troop: string) => {
  const st = newGame();
  st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, 60));
  return { st, b: startBattle(st, troop, () => 0.5) };
};
const round = (b: Battle, st: ReturnType<typeof newGame>) => {
  for (const u of b.heroes) u.hp = u.mhp;
  return runRound(b, st, b.heroes.map(() => ({ kind: 'defend' as const })));
};
/** every line a boss has for its mechanics */
const lines = Object.values(ENEMIES).flatMap((e) => [
  ...[e, ...(e.phases ?? [])].flatMap((p) => [p.summon?.text, p.shell?.text, p.shell?.broken, p.stance?.blades, p.stance?.mirror, ...(p.shift?.cycle.map((c) => c.text) ?? []), p.charge?.text, p.charge?.cancel?.text]),
  ...(e.phases ?? []).map((p) => p.text), e.twin?.text, e.flee?.warn,
]).filter((t): t is string => !!t);

describe('boss messages', () => {
  it('stay up for a slow reader (about 170 words a minute, plus a second to look up)', () => {
    for (const t of lines) expect(readMs(t, true), t).toBeGreaterThanOrEqual(1000 + (t.split(' ').length / 170) * 60000 * 0.55);
    for (const t of lines) expect(readMs(t, true), t).toBeGreaterThan(readMs(t) + 900);
  });

  it('every line about a mechanic is marked, so that it gets the longer time', () => {
    const known = new Set(lines);
    const seen = new Set<string>();
    for (const troop of Object.keys(TROOPS).filter((t) => TROOPS[t].some((id) => ENEMIES[id].boss))) {
      const { st, b } = fight(troop);
      for (let i = 0; i < 12 && !b.over; i++) {
        if (i === 6) for (const e of b.enemies) if (e.hp > 0) e.hp = Math.max(1, Math.round(e.mhp * 0.3));
        for (const e of round(b, st)) if (e.t === 'msg' && known.has(e.text)) {
          expect(e.tip, `${troop}: ${e.text}`).toBeDefined();
          seen.add(e.text);
        }
      }
    }
    expect(seen.size).toBeGreaterThan(20);
  });

  it('what still holds is repeated while the party chooses, and gone once it no longer holds', () => {
    const now = (evs: Ev[]) => evs.flatMap((e) => (e.t === 'msg' && e.tip === 'state' ? [e.text] : []));
    for (const troop of ['boss_slagfather', 'boss_mirrorqueen', 'boss_fallenspark', 'boss_glasswyrm', 'bounty_magpie', 'boss_sentinel']) {
      const { st, b } = fight(troop);
      expect(standingTips(b), troop).toEqual(b.opening);
      let told = 0;
      for (let i = 0; i < 8 && !b.over; i++) {
        const said = now(round(b, st));
        if (b.over) break;
        const tips = standingTips(b);
        for (const t of said) expect(tips, `${troop} round ${i + 1}`).toContain(t);
        told += tips.length;
        const boss = b.enemies[0];
        if (!boss.charging && boss.charge) expect(tips).not.toContain(boss.charge.text);
        expect(tips.length).toBeLessThanOrEqual(4);
      }
      expect(told, troop).toBeGreaterThan(0);
    }
  });
});
