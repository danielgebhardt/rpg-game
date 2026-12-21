/** Helpers for simulated fights in the balance tests: kit out a party and play it sensibly. */
import { SKILLS } from '../src/data/skills';
import { ITEMS } from '../src/data/items';
import { mechBrace } from '../src/game/bossmech';
import { canUseSkill, runRound, type Action, type Battle } from '../src/game/battle';
import { canEquip, heroSkills, heroStats, type GameState } from '../src/game/state';

/** Give each hero the best of a set of gear they can wear (later entries win), then heal them. */
export function kit(st: GameState, gear: string[]) {
  for (const h of st.party)
    for (const id of gear)
      if (canEquip(h.id, id)) {
        const k = ITEMS[id].kind;
        const slot = k === 'armor' ? 'armor' : k === 'accessory' ? 'accessory' : 'weapon';
        h.equip[slot] = id;
      }
  for (const h of st.party) {
    const s = heroStats(h);
    h.hp = s.hp;
    h.mp = s.mp;
  }
}

/** The skill if the hero knows it and can use it right now (MP, Tide phase), else null. */
export function sk(b: Battle, st: GameState, i: number, s: string, t = 0): Action | null {
  const u = b.heroes[i];
  if (!u || u.hp <= 0 || !heroSkills(st.party[u.idx]).includes(s)) return null;
  return canUseSkill(b, u, SKILLS[s]) ? { kind: 'skill', skill: s, target: t } : null;
}

/**
 * A sensible player: heal when someone is low, revive the fallen, otherwise each hero's move.
 * `potion` is the healing item the others use (default tonic); `revive` lets them use plumes too
 * (for parties without Tobin, like chapter 6's split pairs).
 */
export function play(b: Battle, st: GameState, moves: Record<string, (b: Battle) => Action>, opts: { flask?: string; potion?: string; revive?: boolean } = {}) {
  const potion = opts.potion ?? 'tonic';
  const low = () => b.heroes.findIndex((u) => u.hp > 0 && u.hp < u.mhp * 0.4);
  const dead = () => b.heroes.findIndex((u) => u.hp <= 0);
  // a boss is winding up a big attack: brace for it
  const brace = b.enemies.some((e) => e.hp > 0 && (e.charging || mechBrace(e)));
  const acts = b.heroes.map((u, i): Action | undefined => {
    if (u.hp <= 0) return undefined;
    if (brace) return { kind: 'defend' };
    const l = low();
    if (u.id === 'tobin') {
      const d = dead();
      if (d >= 0) {
        const r = sk(b, st, i, 'raise', d);
        if (r) return r;
        if (st.inv.plume > 0) return { kind: 'item', item: 'plume', target: d };
      }
      if (l >= 0) {
        const many = b.heroes.filter((x) => x.hp > 0 && x.hp < x.mhp * 0.55).length >= 2;
        if (many) {
          const m = sk(b, st, i, 'mend');
          if (m) return m;
        }
        const h = sk(b, st, i, 'heal', l);
        if (h) return h;
      }
    }
    if (opts.revive && u.id !== 'tobin') {
      const d = dead();
      if (d >= 0 && st.inv.plume > 0) return { kind: 'item', item: 'plume', target: d };
    }
    if (l >= 0 && st.inv[potion] > 0 && u.id !== 'tobin') return { kind: 'item', item: potion, target: l };
    if (opts.flask && st.inv[opts.flask] > 0 && u.id === 'vex') return { kind: 'item', item: opts.flask, target: 0 };
    return moves[u.id!](b);
  });
  runRound(b, st, acts);
}
