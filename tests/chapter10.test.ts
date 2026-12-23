import { describe, expect, it } from 'vitest';
import { rng } from '../src/engine/pixel';
import { textWidth } from '../src/engine/textures';
import { canAct, runRound, startBattle, type Action, type Ev } from '../src/game/battle';
import { LIGHTS, type Mech } from '../src/game/bossmech';
import { creditLines } from '../src/game/credits';
import { brindleNow, nightRedirect } from '../src/game/night';
import { questLog } from '../src/game/quests';
import { SCRIPTS, type Ctx } from '../src/game/scripts';
import { CH10_OPEN, OIL_COST, SUPPER_COST, townLights } from '../src/game/scripts10';
import { canCampRest } from '../src/game/scripts4';
import { gainXp, hasFlag, levelCap, newGame, newHero, xpLeft, type GameState } from '../src/game/state';
import { xpToNext } from '../src/data/classes';
import { PAIRS, bondFlag, pairKey, talksOpen } from '../src/data/bonds';
import { BOUNTIES10 } from '../src/data/bounties10';
import { ENEMIES, TROOPS } from '../src/data/enemies';
import { ENEMIES10, TROOPS10 } from '../src/data/enemies10';
import { ITEMS } from '../src/data/items';
import { MAPS } from '../src/data/maps';
import { DAWN_START, MAPS10, VIGIL_START } from '../src/data/maps10';
import { MORNING, PEOPLE10 } from '../src/data/people10';
import { SKILLS } from '../src/data/skills';
import { cellAt } from '../src/world/legend';
import { findPath } from '../src/world/path';
import { CH9_HIGH, fight7, type Setup } from './sim7';

/** Chapter 9's best (sim7.ts), then what the vigil's shop sells, then what the hollow and its four dreams give. */
const SHOP = [...CH9_HIGH, 'vigilblade', 'lampstaff', 'watchmace', 'thresholdknife', 'vigilplate', 'vigilrobe', 'vigilcoat'];
const DREAM = [...SHOP, 'ribleather', 'starwoven', 'firstlight', 'morningstaff', 'lullstone', 'lastlaugh'];
/** Shard Points are full by now. The party arrives at level 40 (chapter 9's cap) and is about 46 at the end. */
const LATE = { tier2: true, heart: true, shards: { kael: ['shard1', 8000], lyra: ['shard3', 8000], tobin: ['shard5', 8000], vex: ['shard2', 8000] } } satisfies Partial<Setup>;
/** the towns that light their lamps whatever the player did before */
const FEWEST = townLights(newGame());

describe('chapter 10 balance (four heroes)', () => {
  it('the hollow is fair at the level each part is reached, in what Brindle sells', () => {
    for (const t of Object.keys(TROOPS10).filter((t) => t.startsWith('wy'))) {
      const n = Number(t.slice(2));
      const r = fight7(t, 10, { ...LATE, gear: SHOP, level: n <= 4 ? 40 : n >= 8 && n <= 10 ? 44 : 42 });
      expect(r.wins, t).toBe(10);
      expect(r.rounds, t).toBeGreaterThanOrEqual(1.8);
      expect(r.rounds, t).toBeLessThanOrEqual(7);
    }
  });

  // The measure is two chapter 9 fights the owner called good: the Answerer at 38 (sims of 100: 96 wins, 65% of the party's
  // HP left) and the Rider in Black at 39 (91 wins, 76%). Here: 92 to 100 wins, 57 to 76% left, 12 to 15 rounds; the First
  // Four, a superboss, 87 wins.
  // boss, level it is met at, gear, Tide it opens at, least wins of 40, fewest and most rounds
  const bosses: [string, number, string[], number, number, number, number][] = [
    ['boss_thousandeyed', 42, SHOP, -60, 34, 9, 15],
    ['boss_kinddream', 44, DREAM, -60, 32, 9, 20],
    ['boss_umbralwyrm', 46, DREAM, -30, 33, 11, 18],
    ['boss_wyrmunbound', 46, DREAM, 0, 35, 11, 18],
    ['boss_firstfour', 46, DREAM, -60, 30, 9, 15],
    ['boss_goodneighbour', 44, SHOP, -60, 34, 9, 16],
    ['bounty_gulpjaw', 43, SHOP, -60, 35, 9, 15],
    ['bounty_tallyman', 43, SHOP, -60, 35, 10, 17],
    ['bounty_unlitrider', 45, DREAM, -60, 34, 10, 17],
  ];
  const play = (t: string, level: number, gear: string[], tide: number) => fight7(t, 40, { ...LATE, level, gear, tide, lights: t === 'boss_wyrmunbound' ? FEWEST : undefined, light: true });
  for (const [t, level, gear, tide, least, few, most] of bosses)
    it(`${t} is beatable at the level it is met at, but not a walkover, and ends in time`, () => {
      const r = play(t, level, gear, tide);
      expect(r.wins).toBeGreaterThanOrEqual(least);
      expect(r.rounds).toBeGreaterThanOrEqual(few);
      expect(r.rounds).toBeLessThanOrEqual(most);
      expect(r.hp, 'party HP left').toBeLessThan(0.82);
    });

  it('a party two levels short, or without a coin spent in Brindle, still has a fair chance against every story boss', () => {
    for (const [t, level, gear, tide] of bosses.slice(0, 4)) {
      expect(play(t, level - 2, gear, tide).wins, t).toBeGreaterThanOrEqual(26);
      expect(play(t, level, CH9_HIGH, tide).wins, t).toBeGreaterThanOrEqual(26);
    }
  });
});

describe('the level cap', () => {
  const at = (level: number, ...flags: string[]) => {
    const st = newGame();
    st.flags.push(...flags);
    return { st, h: newHero('kael', level) };
  };

  it('stays at 40 until chapter 10 begins, then goes up to 50', () => {
    expect(levelCap(at(40).st)).toBe(40);
    expect(levelCap(at(40, 'chapter9_done', 'ch10_open').st)).toBe(40);
    expect(levelCap(at(40, 'ch10_start').st)).toBe(50);
    const { st, h } = at(39);
    gainXp(h, 500000, levelCap(st));
    expect(h.level).toBe(40);
    expect(xpLeft(st, h)).toBe('highest for now');
  });

  it('XP piled up at 40 is worth one level, not several', () => {
    const { st, h } = at(40, 'ch10_start');
    h.xp = 90000;
    const said = gainXp(h, 2000, levelCap(st));
    expect(h.level).toBe(41);
    expect(said).toEqual(['Kael reached level 41!']);
    expect(xpLeft(st, h)).toBe(`${xpToNext(41) - 2000} XP`);
  });

  it('nobody passes 50', () => {
    const { st, h } = at(49, 'ch10_start');
    gainXp(h, 900000, levelCap(st));
    expect(h.level).toBe(50);
    gainXp(h, 900000, levelCap(st));
    expect(h.level).toBe(50);
  });
});

describe('chapter 10 bosses each play differently', () => {
  const NAMED = ENEMIES10.filter((e) => e.boss);

  it('no named boss shares its art with any other monster, and every move exists', () => {
    expect(NAMED.length).toBe(12);
    for (const e of NAMED) expect(Object.values(ENEMIES).filter((x) => x.art === e.art).map((x) => x.id)).toEqual([e.id]);
    for (const e of ENEMIES10)
      for (const [m] of [e, ...(e.phases ?? [])].flatMap((p) => p.moves ?? [])) if (m !== 'attack') expect(SKILLS[m], `${e.id} ${m}`).toBeDefined();
  });

  it('every line a mechanic says fits the battle message line on a phone', () => {
    const lines: string[] = [];
    const mech = (m?: Mech) => m && lines.push(...[m.borrow?.text, m.eyes?.stare, m.eyes?.shut, m.feast?.text, m.nightfall?.text, m.swallow?.text, m.swallow?.freeText, m.barrier?.text, m.barrier?.breakText, m.barrier?.lastText, m.regrow?.text, m.regrow?.stopText].filter((t) => !!t).map((t) => t!.replace('%', 'Tobin')));
    for (const e of ENEMIES10) {
      mech(e.mech);
      for (const p of e.phases ?? []) mech(p.mech);
    }
    const every = [...FEWEST, 'Lanternrest', 'The lighthouse', 'Hearthwick', 'Tidewell', 'Candlemere', 'The long road'];
    lines.push(...every.map((t) => `${t} lights its lamps.`));
    expect(lines.length).toBeGreaterThan(20);
    for (const l of lines) expect(textWidth(l), l).toBeLessThanOrEqual(184);
  });

  /** A fight where nobody dies, so a mechanic can be watched for as long as it takes. */
  const lab = (troop: string, opts: { tide?: number; lights?: string[] } = {}) => {
    const st = newGame();
    st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, 36));
    const b = startBattle(st, troop, rng(3), { tide: 0, ...opts });
    for (const h of b.heroes) {
      h.hp = h.mhp = 99999;
      h.mp = h.mmp = 9999;
    }
    b.enemies[0].hp = b.enemies[0].mhp = 400000;
    return { st, b, foe: b.enemies[0] };
  };
  const DEF: Action[] = Array(4).fill({ kind: 'defend' });
  const HIT: Action[] = Array(4).fill({ kind: 'attack', target: 0 });
  const msgs = (evs: Ev[]) => evs.flatMap((e) => (e.t === 'msg' ? [e.text] : []));

  it('the Thousand-Eyed: each blow shuts an eye, and each eye left open burns someone', () => {
    const def = ENEMIES.thousandeyed.mech!.eyes!;
    const { st, b, foe } = lab('boss_thousandeyed');
    expect(foe.m!.eyes).toBe(def.start);
    expect(msgs(runRound(b, st, DEF))).toContain(def.stare);
    // nobody touched it, so it fills up to its limit
    expect(foe.m!.eyes).toBe(def.max);
    foe.m!.eyes = 2;
    const evs = msgs(runRound(b, st, HIT));
    expect(evs).toContain(def.shut);
    expect(evs).not.toContain(def.stare);
    expect(foe.m!.eyes).toBe(def.more);
  });

  it('the Kind Dream heals for every sleeper, and not at all when everyone is awake', () => {
    const def = ENEMIES.kinddream.mech!.feast!;
    const gain = (asleep: number) => {
      const { st, b, foe } = lab('boss_kinddream');
      foe.status.sleep = 9; // it does nothing itself, so only the sleepers count
      foe.hp = 200000;
      for (let i = 0; i < asleep; i++) b.heroes[i].status.sleep = 9;
      return runRound(b, st, DEF).reduce((n, e) => n + (e.t === 'heal' && e.side === 'enemy' ? e.amount : 0), 0);
    };
    expect(gain(0)).toBe(0);
    expect(gain(1)).toBe(Math.round(400000 * def.share));
    expect(gain(2)).toBe(Math.round(400000 * def.share * 2));
  });

  it('the Good Neighbour takes whatever the party puts on, and wears it herself', () => {
    const { st, b, foe } = lab('boss_goodneighbour');
    expect(msgs(runRound(b, st, DEF))).not.toContain(foe.enemy!.mech!.borrow!.text);
    for (const h of b.heroes) h.status.defUp = 4;
    b.heroes[0].status.atkUp = 4;
    const evs = runRound(b, st, DEF);
    expect(msgs(evs).filter((t) => t === foe.enemy!.mech!.borrow!.text)).toHaveLength(1);
    expect(b.heroes.some((h) => h.status.defUp || h.status.atkUp)).toBe(false);
    expect(foe.status.defUp).toBeGreaterThan(0);
    expect(foe.status.atkUp).toBeGreaterThan(0);
  });

  it('the Umbral Wyrm brings the night down if nobody pushes the Tide back', () => {
    const def = ENEMIES.umbralwyrm.mech!.nightfall!;
    const { st, b } = lab('boss_umbralwyrm', { tide: -30 });
    let fell = 0;
    for (let i = 0; i < 4 && !fell; i++) {
      const evs = runRound(b, st, DEF);
      if (msgs(evs).includes(def.text)) fell = b.round;
    }
    expect(fell).toBeGreaterThan(0);
    expect(b.tide).toBeGreaterThan(-60); // and the Tide springs back, so it is not night every round
  });

  it('a swallowed hero can\'t act or be reached, and comes out when it has been hit enough', () => {
    for (const troop of ['boss_wyrmunbound', 'bounty_gulpjaw']) {
      const { st, b, foe } = lab(troop);
      const def = foe.enemy!.mech!.swallow!;
      for (let i = 0; i < def.first; i++) runRound(b, st, DEF);
      const h = b.heroes.find((x) => x.inside)!;
      expect(h, troop).toBeDefined();
      expect(canAct(h)).toBe(false);
      h.status = {}; // Gulpjaw's poison would count too
      const hp = h.hp;
      const evs = runRound(b, st, DEF);
      expect(evs.some((e) => e.t === 'act' && e.side === 'hero' && e.idx === h.idx)).toBe(false);
      expect(hp - h.hp).toBe(Math.round(h.mhp * def.bite));
      foe.m!.gulp!.left = 1;
      const out = runRound(b, st, HIT);
      expect(out.some((e) => e.t === 'swallow' && !e.on && e.idx === h.idx)).toBe(true);
      expect(msgs(out)).toContain(def.freeText.replace('%', h.name));
      expect(h.inside).toBe(false);
    }
  });

  it('nobody stays swallowed when the foe falls, or when no one is left outside to help', () => {
    const one = lab('bounty_gulpjaw');
    runRound(one.b, one.st, DEF);
    runRound(one.b, one.st, DEF);
    one.foe.hp = 1;
    runRound(one.b, one.st, HIT);
    expect(one.b.over).toBe('win');
    expect(one.b.heroes.some((h) => h.inside)).toBe(false);

    const two = lab('bounty_gulpjaw');
    runRound(two.b, two.st, DEF);
    runRound(two.b, two.st, DEF);
    for (const h of two.b.heroes) if (!h.inside) h.hp = 0;
    runRound(two.b, two.st, DEF);
    expect(two.b.over).toBeFalsy();
    expect(two.b.heroes.some((h) => h.inside)).toBe(false);
  });

  it('the towns light their lamps one by one, each once, and push the Tide toward Dawn', () => {
    const { st, b } = lab('boss_wyrmunbound', { lights: ['Brindle', 'Port Wyn'] });
    const lit: string[] = [];
    for (let i = 0; i < LIGHTS.every * 3; i++) for (const e of runRound(b, st, DEF)) if (e.t === 'light') lit.push(e.town);
    expect(lit).toEqual(['Brindle', 'Port Wyn']);
  });
});

describe('chapter 10 maps', () => {
  const route = (id: string, a: [number, number], b: [number, number], flags: string[] = [], without?: string) => {
    const m = MAPS[id];
    const f = new Set(flags);
    const open = (x: number, y: number) => m.gates?.some((g) => g.x === x && g.y === y && f.has(g.flag));
    const ok = (x: number, y: number) =>
      !cellAt(m, x, y, f).solid && !m.chests.some((c) => c.x === x && c.y === y) && !m.objects?.some((o) => o.x === x && o.y === y && !open(x, y)) && !m.triggers.some((t) => t.script === without && t.x === x && t.y === y);
    return findPath({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }, ok, m.rows[0].length, m.rows.length, 20000);
  };

  it('no other map leads here, so it stays shut until ch10Begin has run', () => {
    const ids = new Set(Object.keys(MAPS10));
    for (const m of Object.values(MAPS)) if (!ids.has(m.id)) for (const to of [...m.warps.map((w) => w.to), ...(m.exit ? [m.exit.to] : [])]) expect(ids.has(to), `${m.id} -> ${to}`).toBe(false);
    for (const s of [VIGIL_START, DAWN_START]) expect(cellAt(MAPS[s.map], s.x, s.y, new Set()).solid).toBe(false);
  });

  it('the bone levers and the four dreams have to be done, and no boss can be walked around', () => {
    expect(route('hollow2', [15, 19], [15, 3])).toBeNull();
    expect(route('hollow2', [15, 19], [15, 3], ['ribs_a'])).toBeNull();
    expect(route('hollow2', [15, 19], [15, 3], ['ribs_a', 'ribs_b'])).not.toBeNull();
    expect(route('hollow2', [15, 19], [15, 3], ['ribs_a', 'ribs_b'], 'thousandEyed')).toBeNull();
    expect(route('hollow3', [14, 17], [14, 3])).toBeNull();
    expect(route('hollow3', [14, 17], [14, 3], ['all_awake'])).not.toBeNull();
    expect(route('hollow3', [14, 17], [14, 3], ['all_awake'], 'kindDream')).toBeNull();
    expect(route('hollow5', [10, 16], [10, 8])).not.toBeNull();
    expect(route('hollow5', [10, 16], [10, 8], [], 'theWyrm')).toBeNull();
    expect(route('first_hall', [11, 15], [11, 6], [], 'firstFour')).toBeNull();
  });

  it('the Lungs can be crossed both ways, only by breathing it in and out, and nobody can get stuck there', () => {
    const m = MAPS.lungs;
    type Air = 'breath_out' | 'breath_in';
    const spots = { start: [4, 16], end: [4, 4] } as const;
    const gills = m.objects!.filter((o) => o.script === 'lungsGill');
    const beside = (x: number, y: number) => [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dx, dy]) => [x + dx, y + dy] as [number, number]);
    const reach = (at: readonly [number, number], air: Air, to: [number, number][]) => to.some((p) => (p[0] === at[0] && p[1] === at[1]) || !!route('lungs', [...at], p, [air]));
    // a state is the gill last touched (or an end of the floor) and the breath
    const next = (at: readonly [number, number], air: Air) => gills.filter((g) => reach(at, air, beside(g.x, g.y)));
    const cross = (from: readonly [number, number], to: readonly [number, number]) => {
      let edge: { at: [number, number]; air: Air }[] = [{ at: [...from], air: 'breath_out' }];
      const seen = new Set<string>();
      for (let steps = 0; edge.length; steps++) {
        if (edge.some((s) => reach(s.at, s.air, [[...to]]))) return steps;
        edge = edge.flatMap((s) => next(s.at, s.air).map((g) => ({ at: beside(g.x, g.y).find((p) => reach(s.at, s.air, [p]))!, air: (s.air === 'breath_out' ? 'breath_in' : 'breath_out') as Air }))).filter((s) => !seen.has(`${s.at}${s.air}`) && seen.add(`${s.at}${s.air}`));
      }
      return Infinity;
    };
    expect(cross(spots.start, spots.end)).toBe(4);
    expect(cross(spots.end, spots.start)).toBe(4);
    // wherever a gill has just been touched, both ends can still be reached
    for (const g of gills) for (const p of beside(g.x, g.y)) if (!cellAt(m, p[0], p[1], new Set()).solid) expect(next(p, 'breath_in').length + next(p, 'breath_out').length, `${p}`).toBeGreaterThan(1);
    for (const c of m.chests) expect((['breath_in', 'breath_out'] as const).some((air) => [...gills.map((g) => beside(g.x, g.y)[0]), spots.end].some((p) => reach(p as [number, number], air, beside(c.x, c.y)))), c.id).toBe(true);
  });

  it('the Good Neighbour can\'t be walked around, and Pim is behind her', () => {
    expect(route('oldhall', [8, 13], [14, 4])).not.toBeNull();
    expect(route('oldhall', [8, 13], [14, 4], [], 'goodNeighbour')).toBeNull();
    expect(route('oldbrindle', [12, 19], [7, 5])).not.toBeNull();
  });

  it('every part of the hollow has a campfire to rest at', () => {
    for (const id of ['hollow1', 'hollow2', 'hollow3', 'lungs', 'hollow4', 'hollow5', 'first_hall', 'oldbrindle', 'oldhall']) expect(MAPS[id].objects?.some((o) => o.script === 'campfire') && canCampRest(id), id).toBe(true);
  });

  it('nobody in the square stands on a wall, on a warp or on somebody else, and all of them can be reached', () => {
    for (const id of ['brindle_vigil', 'brindle_dawn']) {
      const spots = MAPS[id].npcs.map((n) => `${n.x},${n.y}`);
      for (const [i, n] of MAPS[id].npcs.entries()) {
        // Morvane and other guests who take turns are told apart by their flags
        const twin = MAPS[id].npcs.findIndex((o) => o !== n && `${o.x},${o.y}` === spots[i]);
        if (twin >= 0) expect(MAPS[id].npcs[twin].showIf, `${id} ${n.id}`).not.toBe(n.showIf);
        expect(cellAt(MAPS[id], n.x, n.y, new Set()).solid, `${id} ${n.id}`).toBe(false);
        const taken = new Set(spots);
        const beside = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => !taken.has(`${n.x + dx},${n.y + dy}`) && route(id, [15, 19], [n.x + dx, n.y + dy]));
        expect(beside, `${id} ${n.id}`).toBe(true);
      }
    }
  });

  it('every bounty has a monster on a map and a real reward', () => {
    const npcs = Object.values(MAPS10).flatMap((m) => m.npcs);
    for (const b of BOUNTIES10) {
      expect(TROOPS[b.troop]).toBeDefined();
      expect(ITEMS[b.item]).toBeDefined();
      expect(npcs.some((n) => n.showIf === `bounty:${b.id}`), b.id).toBe(true);
    }
  });
});

/** A stand-in for the game scene: records what the story does and wins (or loses) its battles. */
function ctx(st: GameState, o: { pick?: number; lose?: boolean } = {}) {
  const log: string[] = [];
  const c = {
    st,
    say: async (t: string) => void log.push(t),
    ask: async () => true,
    choose: async () => o.pick ?? -1,
    battle: async (troop: string, opts?: { lights?: string[] }) => {
      log.push(`battle:${troop}${opts?.lights ? `:${opts.lights.length}` : ''}`);
      return o.lose ? 'lose' : 'win';
    },
    warp: async (m: string, x: number, y: number) => {
      Object.assign(st, { map: m, x, y });
      log.push(`warp:${m}`);
      for (const a of MAPS[m].arrive ?? []) if (!a.unless || !hasFlag(st, a.unless)) await SCRIPTS[a.script](c);
    },
    ending: async () => void log.push('credits'),
  } as unknown as Ctx;
  const full = new Proxy(c, { get: (t, k: string) => (t as unknown as Record<string, unknown>)[k] ?? (() => undefined) });
  return { c: full, log };
}

function endOfCh9(...flags: string[]) {
  const st = newGame();
  st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, 37));
  st.flags.push('long_night', 'ch5_start', 'beat_sable', 'chapter8_done', 'beat_morvane', 'chapter9_done', ...flags);
  st.map = 'world';
  return st;
}

describe('chapter 10 story', () => {
  it('Tam\'s sister is found, brought home, and lights one more lamp', async () => {
    const st = endOfCh9('ch10_open', 'morvane_home', 'ch10_start', 'vigil_seen');
    const { c, log } = ctx(st);
    const before = townLights(st).length;
    await SCRIPTS['vigil:tam'](c);
    expect(hasFlag(st, 'pim_quest'), 'the lid has to be off first').toBe(false);
    st.flags.push('oldwell_open');
    await SCRIPTS['vigil:tam'](c);
    expect(questLog(st).find((q) => q.id === 'pim')?.state).toBe('open');
    await SCRIPTS.pimFound(c);
    expect(hasFlag(st, 'pim_found'), 'not while the house is held').toBe(false);
    await SCRIPTS.goodNeighbour(c);
    expect(log).toContain('battle:boss_goodneighbour');
    await SCRIPTS.pimFound(c);
    expect(questLog(st).find((q) => q.id === 'pim')?.state).toBe('report');
    await SCRIPTS['vigil:tam'](c);
    expect(questLog(st).find((q) => q.id === 'pim')?.state).toBe('done');
    expect(townLights(st).length).toBe(before + 1);
    expect(st.inv.elixir).toBe(4);
  });

  it('touching a gill turns the breath, and only ever one way at a time', async () => {
    const st = endOfCh9('ch10_open');
    const { c } = ctx(st);
    await SCRIPTS.lungsEnter(c);
    const air = () => st.flags.filter((f) => /^breath_/.test(f));
    expect(air()).toEqual(['breath_out']);
    await SCRIPTS.lungsGill(c);
    expect(air()).toEqual(['breath_in']);
    await SCRIPTS.lungsGill(c);
    expect(air()).toEqual(['breath_out']);
  });

  it('every pair has one last campfire talk before the Wyrm', () => {
    const st = endOfCh9('chapter3_done', 'reforged', 'forge_seen');
    st.flags.push(...PAIRS.flatMap(({ pair }) => [1, 2, 3].map((r) => bondFlag(pair, r))));
    expect(talksOpen(st)).toEqual([]);
    st.flags.push('oldwell_open', 'ribs_seen', 'beat_thousandeyed', 'all_awake', 'heart_seen', 'cradle_seen');
    expect(talksOpen(st).map((t) => pairKey(t.pair)).sort()).toEqual(PAIRS.map(({ pair }) => pairKey(pair)).sort());
  });

  it('every town has somebody new to talk to in the morning, and not before', () => {
    for (const m of MORNING) {
      const n = MAPS[m.map].npcs.find((x) => x.id === `morning_${m.map}`)!;
      expect(n.showIf).toBe('long_night_over');
      expect(SCRIPTS[n.talk]).toBeDefined();
      expect(cellAt(MAPS[m.map], n.x, n.y, new Set()).solid, m.map).toBe(false);
    }
  });

  it('is open in play, and shows nothing of itself until chapter 9 is over', async () => {
    expect(CH10_OPEN).toBe(true);
    const st = endOfCh9('met_elder', 'morvane_home');
    expect(brindleNow(st)).toBe('brindle');
    expect(questLog(st).some((q) => q.from === 'Brindle' && /vigil|lamps/i.test(q.id))).toBe(false);
    st.flags = st.flags.filter((f) => f !== 'chapter9_done');
    await SCRIPTS.elder(ctx(st).c);
    await SCRIPTS.llSable(ctx(st).c);
    expect(hasFlag(st, 'ch10_start')).toBe(false);
  });

  for (const who of ['elder', 'llSable'])
    it(`a save already past chapter 9 can start it (${who})`, async () => {
      const st = endOfCh9('met_elder', 'morvane_home');
      await SCRIPTS[who](ctx(st).c);
      expect(hasFlag(st, 'ch10_start')).toBe(true);
      expect(st.map).toBe('brindle_vigil');
    });

  it('Sable\'s offer of a ride can be turned down', async () => {
    const st = endOfCh9('morvane_home');
    const { c } = ctx(st);
    await SCRIPTS.llSable({ ...c, ask: async () => false });
    expect(hasFlag(st, 'ch10_start')).toBe(false);
    await SCRIPTS.llSable(c);
    expect(st.map).toBe('brindle_vigil');
  });

  for (const fate of ['morvane_home', 'morvane_kept'])
    it(`runs from the vigil to the credits (${fate})`, async () => {
      const st = endOfCh9('ch10_open', fate);
      const o: { pick?: number } = {};
      const { c, log } = ctx(st, o);
      const run = async (...ids: string[]) => {
        for (const id of ids) await SCRIPTS[id](c);
      };
      await run('ch10Begin');
      expect(st.map).toBe('brindle_vigil');
      expect(nightRedirect(st, 'brindle')).toBe('brindle_vigil');
      await run('oldWell');
      expect(st.map, 'the Elder has to speak first').toBe('brindle_vigil');
      await run('vgMaren', 'oldWell');
      expect(st.map).toBe('hollow1');
      await run('ribsLeverA', 'ribsLeverB', 'thousandEyed');
      for (const [i, h] of (['kael', 'lyra', 'tobin', 'vex'] as const).entries()) {
        expect(hasFlag(st, 'all_awake')).toBe(false);
        o.pick = [0, 1, 2, 0][i];
        await run(`dream:${h}`);
      }
      expect(hasFlag(st, 'all_awake')).toBe(true);
      await run('kindDream', 'heartEnter', 'cradleEnter', 'theWyrm');
      expect(log.filter((l) => l.startsWith('battle:'))).toEqual(['battle:boss_thousandeyed', 'battle:boss_kinddream', 'battle:boss_umbralwyrm', 'battle:boss_wyrmunbound:5']);
      expect(st.map).toBe('brindle_dawn');
      expect(nightRedirect(st, 'brindle_vigil')).toBe('brindle_dawn');
      expect(log.some((l) => /knock/.test(l))).toBe(fate === 'morvane_kept');
      await run('dawnMaren');
      expect(log.at(-1)).toBe('credits');
      expect(hasFlag(st, 'game_clear') && hasFlag(st, 'chapter10_done')).toBe(true);
      for (const i of ['firstlight', 'morningstaff', 'lullstone', 'lastlaugh']) expect(st.inv[i], i).toBe(1);
    });

  it('a wrong answer in a dream is a fight and then the way out, not a dead end', async () => {
    const st = endOfCh9('ch10_open');
    const { c, log } = ctx(st, { pick: 1 });
    await SCRIPTS['dream:kael'](c);
    expect(log).toContain('battle:wy_nightmare');
    expect(hasFlag(st, 'woke_kael')).toBe(true);
    const lost = endOfCh9('ch10_open');
    await SCRIPTS['dream:kael'](ctx(lost, { pick: 1, lose: true }).c);
    expect(hasFlag(lost, 'woke_kael')).toBe(false);
  });

  it('losing a boss moves nothing on', async () => {
    const st = endOfCh9();
    const n = st.flags.length;
    for (const s of ['thousandEyed', 'kindDream', 'theWyrm', 'firstFour']) await SCRIPTS[s](ctx(st, { lose: true }).c);
    expect(st.flags.length).toBe(n);
  });

  it('towns the party helped light their lamps too, and gold lights the road', async () => {
    const st = endOfCh9('ch10_open', 'wick_reward', 'cm_lamps');
    expect(townLights(st).length).toBe(FEWEST.length + 2);
    st.gold = OIL_COST - 1;
    await SCRIPTS.vgOil(ctx(st).c);
    expect(hasFlag(st, 'vg_oil')).toBe(false);
    st.gold = OIL_COST + SUPPER_COST;
    for (const s of ['vgOil', 'vgSupper', 'vgOil', 'vgSupper']) await SCRIPTS[s](ctx(st).c);
    expect(st.gold).toBe(0);
    expect(townLights(st)).toContain('The long road');
    expect(st.inv.vigilribbon).toBe(1);
  });

  it('everyone in the square has something to say both evening and morning', () => {
    for (const p of PEOPLE10) for (const when of ['vigil', 'dawn']) expect(SCRIPTS[`${when}:${p.id}`], `${when}:${p.id}`).toBeDefined();
  });

  it('the credits follow what this player did', () => {
    const facts = { title: 'Dawnshard', time: '20:15', heroes: { kael: 'Kael, level 38', lyra: 'Lyra, level 38', tobin: 'Tobin, level 38', vex: 'Vex, level 38' }, places: 1 };
    const said = (...f: string[]) => creditLines(endOfCh9(...f), facts).map((l) => ('text' in l ? l.text : '')).join('\n');
    expect(said('morvane_home')).toMatch(/On Sundays/);
    expect(said('morvane_kept')).toMatch(/white stone on a hill/);
    expect(said('heart_vex')).toMatch(/Seven Spoons/);
    expect(said()).not.toMatch(/undefined|NaN/);
  });
});
