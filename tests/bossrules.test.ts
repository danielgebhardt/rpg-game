/** The boss rules added in chapter 7: shells, stances, wind-ups that break, helpers, twins, turning weak spots, doom and flight. */
import { describe, expect, it } from 'vitest';
import { rng } from '../src/engine/pixel';
import { ENEMIES, TROOPS } from '../src/data/enemies';
import { SKILLS } from '../src/data/skills';
import { runRound, startBattle, type Action, type Battle, type Ev } from '../src/game/battle';
import { newGame, newHero, raiseShards, heroSkills, type GameState } from '../src/game/state';
import { kit } from './sim';

const party = (L = 27, ids = ['kael', 'lyra', 'tobin', 'vex']): GameState => {
  const st = newGame();
  st.party = ids.map((id) => newHero(id, L));
  kit(st, []);
  for (const h of st.party) h.mp = 999;
  st.inv.antidote = 9;
  return st;
};
const all = (a: Action): Action[] => [a, a, a, a];
const DEF = all({ kind: 'defend' });
const HIT = all({ kind: 'attack', target: 0 });
const msgs = (evs: Ev[]) => evs.flatMap((e) => (e.t === 'msg' ? [e.text] : []));
/** heroes that never fall, so a rule can be watched for as many rounds as it takes */
const sturdy = (b: Battle) => {
  for (const h of b.heroes) h.hp = h.mhp = 99999;
  for (const h of b.heroes) h.mp = h.mmp = 999;
  return b;
};
const until = (b: Battle, st: GameState, cond: () => boolean, acts = DEF) => {
  const evs: Ev[] = [];
  for (let i = 0; i < 12 && !cond(); i++) evs.push(...runRound(b, st, acts));
  expect(cond()).toBe(true);
  return evs;
};

describe('shells', () => {
  it('soften blows to a quarter, break after enough hits, cost the foe its turn, and grow back', () => {
    const st = party();
    const b = sturdy(startBattle(st, 'boss_glasswyrm', rng(1)));
    const w = b.enemies[0];
    w.mhp = w.hp = 200000; // stay out of the later phases
    expect(b.opening).toEqual([ENEMIES.glasswyrm.shell!.text]);
    expect(w.shell).toBe(ENEMIES.glasswyrm.shell!.hits);
    const first = runRound(b, st, HIT);
    const soft = Math.max(...first.flatMap((e) => (e.t === 'dmg' && e.side === 'enemy' ? [e.amount] : [])));
    const evs = until(b, st, () => !w.shell, HIT);
    expect(msgs(evs)).toContain(ENEMIES.glasswyrm.shell!.broken);
    const broke = b.round;
    // while it reels: full damage and more
    const open = runRound(b, st, HIT);
    const hard = Math.max(...open.flatMap((e) => (e.t === 'dmg' && e.side === 'enemy' ? [e.amount] : [])));
    expect(hard).toBeGreaterThan(soft * 2.5);
    const back = until(b, st, () => !!w.shell);
    expect(b.round - broke).toBeLessThanOrEqual(4);
    expect(msgs(back)).toContain(ENEMIES.glasswyrm.shell!.text);
  });

  it('a hit on the weak spot counts twice', () => {
    const st = party();
    const b = sturdy(startBattle(st, 'boss_glasswyrm', () => 0.5));
    const w = b.enemies[0];
    runRound(b, st, [{ kind: 'defend' }, { kind: 'skill', skill: 'spark', target: 0 }, { kind: 'defend' }, { kind: 'defend' }]);
    expect(w.shell).toBe(ENEMIES.glasswyrm.shell!.hits - 2);
  });
});

describe('stances', () => {
  const inStance = (kind: 'blades' | 'mirror') => {
    const st = party();
    const b = sturdy(startBattle(st, 'boss_mirrorqueen', rng(2)));
    const q = b.enemies[0];
    q.mhp = q.hp = 200000;
    const evs = until(b, st, () => q.stance === kind);
    return { st, b, q, evs };
  };
  it('are shown before the party chooses, and last one round', () => {
    const { st, b, q, evs } = inStance('blades');
    expect(evs[evs.length - 1].t === 'guard' || msgs(evs).includes(ENEMIES.mirrorqueen.stance!.blades!)).toBe(true);
    const r = runRound(b, st, DEF);
    expect(r.some((e) => e.t === 'act' && e.side === 'enemy')).toBe(false); // she only waits
    expect(q.stance).toBeUndefined();
  });
  it('blades answers blows with a counter; spells are safe', () => {
    const { st, b } = inStance('blades');
    const r = runRound(b, st, [{ kind: 'attack', target: 0 }, { kind: 'defend' }, { kind: 'defend' }, { kind: 'defend' }]);
    expect(r.some((e) => e.t === 'dmg' && e.side === 'hero' && e.idx === 0)).toBe(true);
    const s = inStance('blades');
    const r2 = runRound(s.b, s.st, [{ kind: 'defend' }, { kind: 'skill', skill: 'blaze', target: 0 }, { kind: 'defend' }, { kind: 'defend' }]);
    expect(r2.some((e) => e.t === 'dmg' && e.side === 'hero')).toBe(false);
    expect(r2.some((e) => e.t === 'dmg' && e.side === 'enemy')).toBe(true);
  });
  it('mirror throws spells back at the caster; blows are safe', () => {
    const { st, b, q } = inStance('mirror');
    const hp = q.hp;
    const r = runRound(b, st, [{ kind: 'defend' }, { kind: 'skill', skill: 'blaze', target: 0 }, { kind: 'defend' }, { kind: 'defend' }]);
    expect(q.hp).toBe(hp);
    expect(r.some((e) => e.t === 'dmg' && e.side === 'hero' && e.idx === 1)).toBe(true);
    const s = inStance('mirror');
    const r2 = runRound(s.b, s.st, HIT);
    expect(r2.some((e) => e.t === 'dmg' && e.side === 'hero')).toBe(false);
  });
});

describe('wind-ups that can be broken', () => {
  it('ice sets the Slagfather\'s flood hard; without ice it lands', () => {
    for (const ice of [true, false]) {
      const st = party();
      const b = sturdy(startBattle(st, 'boss_slagfather', rng(3)));
      const s = b.enemies[0];
      s.mhp = s.hp = 200000;
      s.spd = 1; // the party moves first
      until(b, st, () => !!s.charging);
      const r = runRound(b, st, [{ kind: 'defend' }, { kind: 'skill', skill: ice ? 'frost' : 'blaze', target: 0 }, { kind: 'defend' }, { kind: 'defend' }]);
      expect(r.some((e) => e.t === 'act' && e.side === 'enemy' && e.label === SKILLS.slagflood.name)).toBe(!ice);
      expect(msgs(r).includes(ENEMIES.slagfather.charge!.cancel!.text)).toBe(ice);
      expect(s.charging).toBeFalsy();
    }
  });

  it('no foe uses its wind-up skill as an ordinary move (it would be skipped as broken)', () => {
    for (const d of Object.values(ENEMIES)) {
      let moves = d.moves;
      let charge = d.charge;
      const ok = () => !charge || !moves.some(([m]) => m === charge!.skill);
      expect(ok(), d.id).toBe(true);
      for (const p of d.phases ?? []) {
        moves = p.moves ?? moves;
        if (p.charge !== undefined) charge = p.charge ?? undefined;
        expect(ok(), d.id).toBe(true);
      }
    }
  });
});

describe('helpers', () => {
  it('wait unseen, step in when called, and pay nothing if never called', () => {
    const st = party();
    const b = sturdy(startBattle(st, 'boss_nettle', rng(4)));
    b.enemies[0].mhp = b.enemies[0].hp = 200000;
    expect(b.enemies.map((e) => [e.id, e.hp > 0])).toEqual([['nettle', true], ['nettleguard', true], ['nettleguard', false]]);
    const evs = until(b, st, () => b.enemies.every((e) => e.hp > 0));
    expect(msgs(evs)).toContain(ENEMIES.nettle.summon!.text);
    expect(evs.some((e) => e.t === 'join')).toBe(true);
    expect(b.enemies[2].reserve).toBe(false);
  });
  it('every summoner\'s helper is a real monster', () => {
    for (const d of Object.values(ENEMIES)) for (const s of [d.summon, ...(d.phases ?? []).map((p) => p.summon)]) if (s) expect(ENEMIES[s.id], d.id).toBeDefined();
  });
});

describe('twins', () => {
  it('one gets back up while the other stands; both down is a win', () => {
    const st = party();
    const b = sturdy(startBattle(st, 'boss_twins', rng(5)));
    const [flint, tinder] = b.enemies;
    flint.hp = 1;
    until(b, st, () => flint.hp <= 0, HIT);
    expect(b.over).toBeNull();
    const evs = until(b, st, () => flint.hp > 0);
    expect(msgs(evs)).toContain(ENEMIES.flint.twin!.text);
    flint.hp = tinder.hp = 1;
    until(b, st, () => b.over === 'win', [{ kind: 'attack', target: 0 }, { kind: 'attack', target: 1 }, { kind: 'attack', target: 0 }, { kind: 'attack', target: 1 }]);
  });
});

describe('turning weak spots', () => {
  it('start announced and change every two rounds, over and over', () => {
    const st = party();
    const b = sturdy(startBattle(st, 'boss_fallenspark', rng(6)));
    const s = b.enemies[0];
    const c = ENEMIES.fallenspark.shift!.cycle;
    expect(b.opening).toEqual([c[0].text]);
    const seen = [s.weak[0]];
    for (let i = 0; i < 6; i++) {
      runRound(b, st, DEF);
      seen.push(s.weak[0]);
    }
    expect(seen).toEqual(['ice', 'ice', 'fire', 'fire', 'bolt', 'bolt', 'ice']);
  });
});

describe('doom', () => {
  it('counts down and takes the hero, unless it is cured', () => {
    for (const cure of [false, true]) {
      const st = party();
      const b = sturdy(startBattle(st, 'boss_palechoir', rng(7)));
      b.enemies[0].moves = [['coldhands', 1]];
      b.heroes[0].status.doom = 3;
      const evs: Ev[] = [];
      for (let i = 0; i < 3; i++) evs.push(...runRound(b, st, i === 1 && cure ? [DEF[0], DEF[0], { kind: 'item', item: 'antidote', target: 0 }, DEF[0]] : DEF));
      expect(b.heroes[0].hp > 0).toBe(cure);
      expect(msgs(evs).some((m) => m.startsWith('Doom takes'))).toBe(!cure);
    }
  });
});

describe('foes that flee', () => {
  it('warn a round ahead, then leave without beating the party', () => {
    const st = party();
    const b = sturdy(startBattle(st, 'bounty_magpie', rng(8)));
    const evs = until(b, st, () => !!b.over);
    expect(b.over).toBe('escape');
    expect(b.round).toBe(ENEMIES.magpie.flee!.after);
    expect(msgs(evs)).toContain(ENEMIES.magpie.flee!.warn);
  });
});

describe('the heroes\' own gifts', () => {
  const gifted = (id: string) => {
    const st = party();
    raiseShards(st);
    const h = st.party.find((x) => x.id === id)!;
    h.attuned = { id: 'shard1', sp: 0 };
    h.heart = true;
    return st;
  };
  it('Second Cut: Vex\'s plain attacks land twice', () => {
    const st = gifted('vex');
    const b = sturdy(startBattle(st, 'boss_slagfather', () => 0.5));
    const r = runRound(b, st, [{ kind: 'defend' }, { kind: 'defend' }, { kind: 'defend' }, { kind: 'attack', target: 0 }]);
    expect(r.filter((e) => e.t === 'dmg' && e.side === 'enemy')).toHaveLength(2);
  });
  it('First Spark: nothing resists Lyra', () => {
    const dmg = (gift: boolean) => {
      const st = gift ? gifted('lyra') : party();
      const b = sturdy(startBattle(st, 'boss_slagfather', () => 0.5));
      if (gift) b.heroes[1].mag -= 8;
      const r = runRound(b, st, [{ kind: 'defend' }, { kind: 'skill', skill: 'fire', target: 0 }, { kind: 'defend' }, { kind: 'defend' }]);
      return r.flatMap((e) => (e.t === 'dmg' && e.side === 'enemy' ? [e.amount] : []))[0];
    };
    expect(dmg(true)).toBeGreaterThan(dmg(false) * 2);
  });
  it('Courage: Tobin\'s heals cure as well', () => {
    const st = gifted('tobin');
    const b = sturdy(startBattle(st, 'boss_palechoir', () => 0.99));
    b.enemies[0].moves = [['coldhands', 1]];
    b.heroes[0].status.doom = 3;
    b.heroes[0].hp = 500;
    expect(heroSkills(st.party[2])).toContain('heal');
    runRound(b, st, [{ kind: 'defend' }, { kind: 'defend' }, { kind: 'skill', skill: 'heal', target: 0 }, { kind: 'defend' }]);
    expect(b.heroes[0].status.doom).toBeFalsy();
  });
  it('Oathkeeper: Kael takes a blow meant for a badly hurt friend', () => {
    const st = gifted('kael');
    let saved = false;
    for (let seed = 1; seed < 30 && !saved; seed++) {
      const b = sturdy(startBattle(st, 'boss_oathglass', rng(seed)));
      for (const i of [1, 2, 3]) b.heroes[i].hp = 9000;
      const r = runRound(b, st, DEF);
      saved = msgs(r).some((m) => m.startsWith('Kael steps in front of'));
      if (saved) expect(r.some((e) => e.t === 'dmg' && e.side === 'hero' && e.idx !== 0)).toBe(false);
    }
    expect(saved).toBe(true);
  });
});

it('every troop names real monsters', () => {
  for (const [t, ids] of Object.entries(TROOPS)) for (const id of ids) expect(ENEMIES[id], `${t}: ${id}`).toBeDefined();
});

describe('boss moves vary', () => {
  const lists = Object.values(ENEMIES).filter((d) => d.boss).flatMap((d) => [
    { id: d.id, moves: d.moves },
    ...(d.phases ?? []).flatMap((p) => (p.moves ? [{ id: `${d.id} below ${p.below}`, moves: p.moves }] : [])),
    ...[d.shift, ...(d.phases ?? []).map((p) => p.shift)].flatMap((s) => s?.cycle ?? []).flatMap((s) => (s.moves ? [{ id: `${d.id}: ${s.text}`, moves: s.moves }] : [])),
  ]);
  it('every boss has at least three moves to pick from, in every phase and on every page', () => {
    for (const l of lists) {
      expect(new Set(l.moves.map(([m]) => m)).size, l.id).toBeGreaterThanOrEqual(3);
      for (const [m] of l.moves) if (m !== 'attack') expect(SKILLS[m], `${l.id} ${m}`).toBeDefined();
    }
  });

  it('no boss picks the same move twice running, from the first round to the last phase', () => {
    for (const troop of Object.keys(TROOPS).filter((t) => /^(boss|bounty)/.test(t))) {
      const st = party();
      const b = sturdy(startBattle(st, troop, rng(5)));
      const last: Record<number, string> = {};
      for (let i = 0; i < 40 && !b.over; i++) {
        for (const u of b.enemies) if (u.enemy?.boss && u.hp > 0) u.hp = Math.max(1, Math.round(u.mhp * (1 - i / 45)));
        // the pick itself, not what the mechanics force on it or a wind-up landing
        const before = b.enemies.map((u) => u.recent);
        runRound(b, st, DEF);
        b.enemies.forEach((u, n) => {
          if (!u.enemy?.boss || !u.recent || u.recent === before[n]) return;
          expect(u.recent[0], `${troop} round ${i + 1}`).not.toBe(last[n]);
          last[n] = u.recent[0];
        });
      }
    }
  });

  it('the Codex fights with what is on its page, until every page tears loose', () => {
    const st = party();
    const b = sturdy(startBattle(st, 'boss_codex', rng(2)));
    const u = b.enemies[0];
    const { shift, phases } = ENEMIES.inkboundcodex;
    const seen = new Set<string>();
    for (let i = 0; i < 24; i++) {
      const page = shift!.cycle[u.shiftAt!].moves!.map(([m]) => m);
      runRound(b, st, DEF);
      expect(page).toContain(u.recent![0]);
      seen.add(u.recent![0]);
    }
    expect(seen.size).toBeGreaterThanOrEqual(8);
    u.hp = Math.round(u.mhp * 0.3);
    runRound(b, st, HIT);
    const old = u.recent;
    until(b, st, () => u.recent !== old);
    expect(phases![0].moves!.map(([m]) => m)).toContain(u.recent![0]);
  });
});
