import { describe, expect, it } from 'vitest';
import { monsterArt } from '../src/art/monsters';
import { rng } from '../src/engine/pixel';
import { textWidth } from '../src/engine/textures';
import { talksOpen } from '../src/data/bonds';
import { BOUNTIES } from '../src/data/bounties';
import { BOUNTIES9 } from '../src/data/bounties9';
import { ENEMIES, TROOPS } from '../src/data/enemies';
import { ENEMIES9, TROOPS9 } from '../src/data/enemies9';
import { ITEMS, SHOPS } from '../src/data/items';
import { ITEMS9 } from '../src/data/items9';
import { MAPS } from '../src/data/maps';
import { CLOCK_HALL_AT, CORRIDOR_AT, LASTLIGHT_AT, MAPS9 } from '../src/data/maps9';
import { SKILLS } from '../src/data/skills';
import { runRound, startBattle, type Action, type Ev } from '../src/game/battle';
import type { Mech } from '../src/game/bossmech';
import { NIGHT_TIDE } from '../src/game/night';
import { questLog } from '../src/game/quests';
import { SCRIPTS, type Ctx } from '../src/game/scripts';
import { canCampRest } from '../src/game/scripts4';
import { MIRRORS, NIGHT_TURNS, ODDS, nextOdd, nightCount, nightOdd } from '../src/game/scripts9';
import { hasFlag, newGame, newHero, type GameState } from '../src/game/state';
import { cellAt, exitGroups } from '../src/world/legend';
import { findPath } from '../src/world/path';
import { CH9_GEAR, CH9_HIGH, CH9_LOW, fight7, type Setup } from './sim7';

/** The owner does all the side content, and arrived at level 37, so the level cap (40) comes about halfway up. */
const LATE = { tier2: true, heart: true, shards: { kael: ['shard1', 8000], lyra: ['shard3', 8000], tobin: ['shard5', 8000], vex: ['shard2', 8000] } } satisfies Partial<Setup>;

describe('chapter 9 balance (played as in tests/sim7.ts, every battle from Dusk)', () => {
  const at: [RegExp, number, string[]][] = [
    [/^cw/, 37, CH9_GEAR], [/^dka/, 37, CH9_GEAR], [/^dkb/, 39, CH9_LOW], [/^dkc/, 39, CH9_LOW], [/^dkd/, 40, CH9_HIGH], [/^rb/, 40, CH9_HIGH], [/^ow/, 40, CH9_HIGH],
  ];
  it('ordinary battles are fair and short on every floor', () => {
    for (const [re, level, gear] of at)
      for (const t of Object.keys(TROOPS9).filter((t) => re.test(t))) {
        const r = fight7(t, 10, { ...LATE, level, gear, tide: NIGHT_TIDE });
        expect(r.wins, t).toBe(10);
        expect(r.rounds, t).toBeLessThanOrEqual(6);
      }
  });

  // The yardstick is chapter 8 as the owner played it (sim: wins of 100, party HP left): Wray at 31 (100, 73%), the
  // Duet at 31 (100, 74%), the Codex at 32 (99, 67%) and the Shadow at 35 (100, 72%) felt right; the First Keeper at
  // 37 (100, 79%, 10 rounds) was "pretty easy".
  // boss, level it is met at, least wins of 40, fewest and most rounds, gear
  const bosses = [
    ['boss_chainwarden', 38, 35, 9, 15, CH9_GEAR],
    ['boss_lampeater', 39, 36, 10, 17, CH9_LOW],
    ['boss_silver', 40, 31, 7, 12, CH9_LOW],
    ['boss_stoppedhour', 40, 34, 11, 19, CH9_HIGH],
    ['boss_keepermorvane', 40, 32, 13, 21, CH9_HIGH],
    ['boss_riderblack', 40, 33, 9, 16, CH9_HIGH],
    ['boss_answerer', 40, 34, 10, 18, CH9_HIGH],
    ['bounty_gatebreaker', 37, 34, 10, 18, CH9_GEAR],
    ['bounty_sootmother', 39, 34, 8, 18, CH9_LOW],
    ['bounty_nightshift', 40, 33, 8, 15, CH9_HIGH],
  ] as const;
  for (const [t, level, least, few, most, gear] of bosses)
    it(`${t} is beatable at level ${level}, but not a walkover, and ends in time`, () => {
      const r = fight7(t, 40, { ...LATE, level, gear: [...gear] });
      expect(r.wins).toBeGreaterThanOrEqual(least);
      expect(r.rounds).toBeGreaterThanOrEqual(few);
      expect(r.rounds).toBeLessThanOrEqual(most);
      expect(r.hp, 'party HP left').toBeLessThan(0.86);
    });

  it('a party two levels behind still has a fair chance against every story boss', () => {
    for (const [t, level, , , , gear] of bosses.filter(([t]) => t.startsWith('boss')))
      expect(fight7(t, 40, { ...LATE, level: level - 2, gear: [...gear] }).wins, t).toBeGreaterThanOrEqual(28);
  });

  it('gives enough XP to reach the cap without grinding', () => {
    const xpOf = (ids: string[]) => ids.reduce((s, id) => s + ENEMIES[id].xp, 0);
    const all = Object.entries(TROOPS9);
    const big = all.filter(([t]) => /^(boss|bounty)/.test(t)).reduce((s, [, ids]) => s + xpOf(ids), 0);
    const small = all.filter(([t]) => !/^(boss|bounty)/.test(t));
    const each = small.reduce((s, [, ids]) => s + xpOf(ids), 0) / small.length;
    let need = 0;
    for (let L = 37; L < 40; L++) need += Math.floor(18 * L ** 1.85 + 12);
    expect(big + each * 7 * 10).toBeGreaterThan(need);
  });
});

/** A fight where nobody dies, so a mechanic can be watched for as long as it takes. */
const lab = (troop: string, tide = 0) => {
  const st = newGame();
  st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, 34));
  const b = startBattle(st, troop, rng(3), { tide });
  for (const h of b.heroes) {
    h.hp = h.mhp = 99999;
    h.mp = h.mmp = 9999;
  }
  b.enemies[0].hp = b.enemies[0].mhp = 200000;
  return { st, b, foe: b.enemies[0] };
};
const DEF: Action[] = Array(4).fill({ kind: 'defend' });
const HIT: Action[] = Array(4).fill({ kind: 'attack', target: 0 });
const msgs = (evs: Ev[]) => evs.flatMap((e) => (e.t === 'msg' ? [e.text] : []));
const dealt = (evs: Ev[]) => evs.reduce((n, e) => n + (e.t === 'dmg' && e.side === 'enemy' && e.idx === 0 ? e.amount : 0), 0);

describe('chapter 9 bosses each play differently', () => {
  const NAMED = ['chainwarden', 'lampeater', 'silverkael', 'silverlyra', 'silvertobin', 'silvervex', 'stoppedhour', 'keepermorvane', 'riderblack', 'answerer', 'gatebreaker', 'sootmother', 'gaunt', 'grim'];

  it('no named boss shares its art with any other monster, and none is an HP sponge', () => {
    for (const id of NAMED) {
      expect(Object.values(ENEMIES).filter((e) => e.art === ENEMIES[id].art).map((e) => e.id)).toEqual([id]);
      expect(ENEMIES[id].hp).toBeLessThanOrEqual(14100);
      expect(ENEMIES[id].boss).toBe(true);
    }
  });

  it('every line a mechanic says fits the battle message line on a phone, and every skill exists', () => {
    const lines: string[] = [];
    const mech = (m?: Mech) => {
      if (!m) return;
      for (const t of [m.bind?.text, m.mark?.text]) if (t) lines.push(t.replace('%', 'Tobin'));
      if (m.echo) for (const s of Object.values(SKILLS)) if (textWidth(s.name) < 70) lines.push(m.echo.text.replace('%', s.name));
      if (m.veil) lines.push(...Object.values(m.veil).map((v) => v.text));
      for (const t of [m.bind?.freeText, m.rewind?.text, m.rewind?.back, m.rewind?.jam, m.struggle?.text, m.regrow?.text, m.regrow?.stopText]) if (t) lines.push(t);
      if (m.mark) expect(SKILLS[m.mark.skill], m.mark.skill).toBeDefined();
    };
    for (const e of ENEMIES9) {
      mech(e.mech);
      for (const p of e.phases ?? []) {
        mech(p.mech);
        if (p.stance) lines.push(p.stance.blades ?? '');
        for (const [m] of p.moves ?? []) if (m !== 'attack') expect(SKILLS[m], `${e.id} ${m}`).toBeDefined();
      }
      for (const t of [e.summon?.text, e.twin?.text, e.shell?.text, e.shell?.broken]) if (t) lines.push(t);
      for (const [m] of e.moves) if (m !== 'attack') expect(SKILLS[m], `${e.id} ${m}`).toBeDefined();
    }
    for (const l of lines) expect(textWidth(l), l).toBeLessThanOrEqual(184);
  });

  it('the Chainwarden holds one hero until enough is dealt to it', () => {
    const { st, b, foe } = lab('boss_chainwarden');
    let held = -1;
    for (let i = 0; i < 5 && held < 0; i++) {
      runRound(b, st, DEF);
      held = b.heroes.findIndex((h) => h.status.bound);
    }
    expect(held).toBeGreaterThanOrEqual(0);
    const evs = runRound(b, st, HIT);
    expect(evs.some((e) => e.t === 'act' && e.side === 'hero' && e.idx === held), 'a chained hero can\'t act').toBe(false);
    foe.m!.bound = { idx: held, hp: 1 };
    b.heroes[held].status.bound = 2;
    expect(msgs(runRound(b, st, HIT))).toContain('The chains go slack!');
  });

  it('the Lampeater is hard to hurt at Dusk and soft at Dawn, and shows it', () => {
    const by = [-80, 0, 80].map((tide) => {
      const { st, b } = lab('boss_lampeater', tide);
      runRound(b, st, DEF);
      b.tide = tide;
      const evs = runRound(b, st, HIT);
      return dealt(evs);
    });
    expect(by[1]).toBeGreaterThan(by[0] * 1.3);
    expect(by[2]).toBeGreaterThan(by[1] * 1.2);
    const veil = ENEMIES.lampeater.mech!.veil!;
    expect(new Set([veil.dusk.tint, veil.twilight.tint, veil.dawn.tint]).size).toBe(3);
  });

  it('the Stopped Hour takes wounds back, unless enough lands at once: then it loses a turn', () => {
    const slow = lab('boss_stoppedhour');
    const said: string[] = [];
    for (let i = 0; i < 4; i++) said.push(...msgs(runRound(slow.b, slow.st, i < 2 ? HIT : DEF)));
    expect(said).toContain('The hands begin to turn backward.');
    expect(said).toContain('The hour runs back. Its wounds close.');
    const fast = lab('boss_stoppedhour');
    for (let i = 0; i < 6 && !fast.foe.m!.rewind; i++) runRound(fast.b, fast.st, DEF);
    fast.foe.m!.rewind!.dealt = fast.foe.mhp;
    expect(msgs(runRound(fast.b, fast.st, HIT))).toContain('The clockwork jams! The hands stop.');
    const next = runRound(fast.b, fast.st, DEF);
    expect(next.some((e) => e.t === 'act' && e.side === 'enemy'), 'it loses its turn').toBe(false);
  });

  it('the Rider strikes the hero he marked a round before', () => {
    const { st, b } = lab('boss_riderblack');
    let mark = -1;
    for (let i = 0; i < 4 && mark < 0; i++) {
      runRound(b, st, DEF);
      mark = b.heroes.findIndex((h) => h.status.marked);
    }
    expect(mark).toBeGreaterThanOrEqual(0);
    const evs = runRound(b, st, DEF);
    const lance = evs.findIndex((e) => e.t === 'act' && e.side === 'enemy' && JSON.stringify(e).includes(SKILLS.riderlance.name));
    expect(lance).toBeGreaterThanOrEqual(0);
    const hurt = evs.slice(lance).find((e) => e.t === 'dmg' && e.side === 'hero') as { idx: number } | undefined;
    expect(hurt?.idx ?? mark).toBe(mark);
    expect(b.heroes[mark].status.marked).toBeFalsy();
  });

  it('the Answerer gives back the last skill it heard', () => {
    const { st, b, foe } = lab('boss_answerer');
    const fire: Action[] = [{ kind: 'defend' }, { kind: 'skill', skill: 'fire', target: 0 }, { kind: 'defend' }, { kind: 'defend' }];
    expect(msgs(runRound(b, st, fire))).toContain(`The well echoes: "${SKILLS.fire.name}..."`);
    expect(foe.m!.echo).toBe('fire');
    runRound(b, st, DEF);
    expect(foe.m!.echo).toBeUndefined();
  });

  it('in the last phase Morvane fights the mouth: he loses a turn and is open', () => {
    const { st, b, foe } = lab('boss_keepermorvane');
    foe.hp = Math.round(foe.mhp * 0.3);
    runRound(b, st, HIT); // the next blow starts the phase
    let held = false;
    for (let i = 0; i < 10 && !held; i++) {
      foe.hp = Math.min(foe.hp, Math.round(foe.mhp * 0.3));
      held = msgs(runRound(b, st, DEF)).some((t) => /own hand grabs/.test(t));
    }
    expect(held).toBe(true);
    const evs = runRound(b, st, DEF);
    expect(evs.some((e) => e.t === 'act' && e.side === 'enemy')).toBe(false);
  });

  it('a chained, marked or winding fight always ends: every boss, played badly, 20 times', () => {
    for (const t of Object.keys(TROOPS9).filter((t) => /^(boss|bounty)/.test(t))) for (let seed = 1; seed <= 20; seed++) {
      const st = newGame();
      st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, 34));
      const b = startBattle(st, t, rng(seed), { tide: NIGHT_TIDE });
      let r = 0;
      while (!b.over && r++ < 200) runRound(b, st, Array(4).fill({ kind: 'attack', target: Math.max(0, b.enemies.findIndex((e) => e.hp > 0)) }));
      expect(b.over, `${t} seed ${seed}`).toBeTruthy();
    }
  });

  it('the art draws in every colour a veil or a struggle gives it', () => {
    for (const e of ENEMIES9) {
      const tints = [e.tint, ...[e.mech, ...(e.phases ?? []).map((p) => p.mech)].flatMap((m) => [...Object.values(m?.veil ?? {}).map((v) => v.tint), m?.struggle?.tint])].filter((t) => t !== undefined);
      const looks = new Set(tints.map((t) => Buffer.from(monsterArt(e.art, t!).data).toString('base64')));
      expect(looks.size, e.id).toBe(new Set(tints).size);
    }
  });
});

const walk = (id: string, flags: string[] = []) => {
  const m = MAPS[id];
  const f = new Set(flags);
  const solidObj = (x: number, y: number) => m.objects?.some((o) => o.x === x && o.y === y && !m.gates?.some((g) => g.x === x && g.y === y && f.has(g.flag)));
  return (x: number, y: number) => !cellAt(m, x, y, f).solid && !m.chests.some((c) => c.x === x && c.y === y) && !solidObj(x, y);
};
type P = [number, number];
const route = (id: string, a: P, b: P, flags: string[] = []) => {
  const m = MAPS[id];
  return findPath({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }, walk(id, flags), m.rows[0].length, m.rows.length, 20000);
};

describe('chapter 9 maps', () => {
  it('is at least as big as chapter 8, with a campfire to rest at in every part', () => {
    expect(Object.keys(MAPS9).length).toBeGreaterThanOrEqual(20);
    for (const id of ['dk1b', 'dk2b', 'dk3b', 'dk4b', 'dk5', 'causeway']) expect(MAPS[id].objects?.some((o) => o.script === 'campfire') && canCampRest(id), id).toBe(true);
    for (const d of [['ride1', 'ride2'], ['well1', 'well2']]) expect(d.some((id) => MAPS[id].objects?.some((o) => o.script === 'campfire') && canCampRest(id)), d[0]).toBe(true);
  });

  it('the camp is found from the world map once chapter 8 is done, and leads on to the causeway', () => {
    const w = MAPS.world.warps.find((x) => x.to === 'lastlight')!;
    expect(w.showIf).toBe('chapter8_done');
    expect(route('lastlight', [LASTLIGHT_AT.x, LASTLIGHT_AT.y], [14, 0])).not.toBeNull();
    for (const x of MAPS.lastlight.warps) expect(route('lastlight', [LASTLIGHT_AT.x, LASTLIGHT_AT.y], [x.x, x.y]), x.to).not.toBeNull();
  });

  it('nothing in the keep can be skipped', () => {
    const from = (id: string, src: string): P => {
      const w = [...MAPS[src].warps, ...(MAPS[src].exit ? [MAPS[src].exit!] : [])].find((x) => x.to === id)!;
      return [w.tx, w.ty];
    };
    const need = (id: string, src: string, to: string, flags: string[]) => {
      const w = MAPS[id].warps.find((x) => x.to === to)!;
      expect(route(id, from(id, src), [w.x, w.y], flags), `${id} > ${to}`).not.toBeNull();
      for (const f of flags) expect(route(id, from(id, src), [w.x, w.y], flags.filter((x) => x !== f)), `${id} > ${to} without ${f}`).toBeNull();
    };
    need('causeway', 'lastlight', 'dk1', ['gatehouse_open']);
    need('causeway', 'lastlight', 'ride1', ['rider_quest']);
    need('causeway', 'lastlight', 'well1', ['well_quest']);
    need('dk1', 'causeway', 'dk1b', ['iron_b']);
    need('dk3', 'dk2b', 'dk3b', ['silver_a', 'silver_b', 'silver_c']);
    need('dk4', 'dk3b', 'dk4n', ['watch_open']);
    expect(route('dk2', from('dk2', 'dk1b'), [25, 2])).toBeNull();
    expect(route('dk2', from('dk2', 'dk1b'), [25, 2], ['lamp_a', 'lamp_b', 'lamp_c', 'lamp_d'])).not.toBeNull();
  });

  it('bosses can\'t be walked around', () => {
    let n = 0;
    for (const m of Object.values(MAPS9)) {
      const script = m.triggers.find((t) => ['chainwarden', 'lampeater', 'silverFour', 'stoppedHour', 'lastKeeper', 'riderBlack', 'answerer'].includes(t.script))?.script;
      if (!script) continue;
      n++;
      const src = Object.values(MAPS9).flatMap((s) => s.warps.filter((w) => w.to === m.id).map((w) => [w.tx, w.ty] as P));
      if (m.id === CLOCK_HALL_AT.map) src.push([CLOCK_HALL_AT.x, CLOCK_HALL_AT.y]); // the corridor's script leads here
      const boss = m.npcs.find((x) => x.talk === script)!;
      const below = src.find(([, y]) => y > boss.y)!;
      const w = walk(m.id);
      const open = (x: number, y: number) => w(x, y) && !m.triggers.some((t) => t.script === script && t.x === x && t.y === y);
      expect(findPath({ x: below[0], y: below[1] }, { x: boss.x, y: boss.y + 1 }, w, m.rows[0].length, m.rows.length, 20000), m.id).not.toBeNull();
      expect(findPath({ x: below[0], y: below[1] }, { x: boss.x, y: boss.y }, open, m.rows[0].length, m.rows.length, 20000), `${m.id}: a way round`).toBeNull();
    }
    expect(n).toBe(7);
  });

  it('no way out sets the party down on or right beside the way back in', () => {
    for (const m of Object.values(MAPS9)) {
      const outs = [...m.warps.map((w) => ({ to: w.to, x: w.tx, y: w.ty, dir: w.dir ?? 'down' })), ...(m.exit ? [{ to: m.exit.to, x: m.exit.tx, y: m.exit.ty, dir: exitGroups(m, new Set())[0]?.dir ?? 'down' }] : [])];
      for (const o of outs) {
        const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[o.dir];
        for (const [x, y] of [[o.x, o.y], [o.x + D[0], o.y + D[1]]]) expect(MAPS[o.to].warps.find((w) => w.x === x && w.y === y)?.to, `${m.id} -> ${o.to} at ${x},${y}`).not.toBe(m.id);
      }
    }
  });

  it('every script on a map exists; every bounty has a monster; every new item can be had', () => {
    for (const m of Object.values(MAPS9)) for (const s of [...m.npcs.map((n) => n.talk), ...m.triggers.map((t) => t.script), ...(m.objects ?? []).map((o) => o.script), ...(m.arrive ?? []).map((a) => a.script)]) if (s) expect(SCRIPTS[s], `${m.id}: ${s}`).toBeDefined();
    const npcs = Object.values(MAPS9).flatMap((m) => m.npcs);
    for (const b of BOUNTIES9) {
      expect(BOUNTIES).toContain(b);
      expect(npcs.some((x) => x.showIf === `bounty:${b.id}`), b.id).toBe(true);
    }
    const src = Object.values(SCRIPTS).map(String).join('\n');
    const had = new Set([...Object.values(MAPS9).flatMap((m) => m.chests.map((c) => c.item)), ...Object.values(SHOPS).flat(), ...BOUNTIES9.map((b) => b.item)]);
    for (const i of ITEMS9) {
      expect(ITEMS[i.id]).toMatchObject({ ...i, desc: expect.stringContaining(i.desc) });
      expect(had.has(i.id) || src.includes(i.id), `${i.id} can be had`).toBe(true);
    }
  });
});

/** A stand-in for the game scene: records what the story does and always wins its battles. */
function ctx(st: GameState, picks: number[] = [], lose = false) {
  const log: string[] = [];
  const c = new Proxy({
    st,
    say: async (t: string) => void log.push(t),
    ask: async () => true,
    choose: async () => picks.shift() ?? -1,
    battle: async (troop: string) => (log.push(`battle:${troop}`), lose ? 'lose' : 'win'),
    warp: async (m: string, x: number, y: number, d?: GameState['dir'], then?: string) => {
      Object.assign(st, { map: m, x, y, dir: d ?? 'down' });
      log.push(`warp:${m}`);
      if (then) await SCRIPTS[then](c);
    },
  } as Record<string, unknown>, { get: (o, k: string) => o[k] ?? (() => undefined) }) as unknown as Ctx;
  return { c, log };
}
const after8 = () => {
  const st = newGame();
  st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, 34));
  st.flags.push('long_night', 'chapter7_done', 'ch8_start', 'chapter8_done');
  st.map = 'vesper_vale';
  return st;
};

describe('chapter 9 story', () => {
  it('the coach stops at Lastlight once chapter 8 is done, and only then', async () => {
    const st = after8();
    await SCRIPTS.valeCoach(ctx(st, [2]).c);
    expect(st.map).toBe('lastlight');
    // from the camp it goes to the vale, but not to the camp
    await SCRIPTS.valeCoach(ctx(st, [2]).c);
    expect(st.map).toBe('vesper_vale');
    st.flags = st.flags.filter((f) => f !== 'chapter8_done');
    await SCRIPTS.valeCoach(ctx(st, [2]).c);
    expect(st.map).toBe('vesper_vale');
  });

  for (const [pick, end] of [[0, 'morvane_home'], [1, 'morvane_kept']] as const)
    it(`runs from the camp to the last door (${end})`, async () => {
      const st = after8();
      const run = (s: string, picks: number[] = []) => SCRIPTS[s](ctx(st, picks).c);
      await run('lastlightArrive');
      await run('gatehouse');
      expect(hasFlag(st, 'gatehouse_open'), 'locked until Sable gives the key').toBe(false);
      for (const s of ['llSable', 'causewayEnter', 'gatehouse', 'ironEnter', 'ironLeverA', 'ironLeverB', 'chainwarden', 'lampsEnter', 'lampA', 'lampB', 'lampC', 'lampD', 'lampeater', 'silverEnter', 'mirrorA3', 'mirrorB1', 'mirrorC2', 'silverFour', 'watchEnter', 'watchLever', 'nightEnter', 'stoppedHour', 'studyEnter']) await run(s);
      for (const f of ['gatehouse_open', 'iron_a', 'iron_b', 'beat_chainwarden', 'lamp_a', 'lamp_b', 'lamp_c', 'lamp_d', 'beat_lampeater', 'silver_a', 'silver_b', 'silver_c', 'beat_silver', 'watch_open', 'beat_stoppedhour']) expect(hasFlag(st, f), f).toBe(true);
      // Back on a phone closes the menu without picking: the question comes again
      await run('lastKeeper', [-1, pick]);
      expect(hasFlag(st, end)).toBe(true);
      expect(hasFlag(st, end === 'morvane_home' ? 'morvane_kept' : 'morvane_home')).toBe(false);
      expect(hasFlag(st, 'chapter9_done')).toBe(true);
      // and straight on into chapter 10
      expect(st.map).toBe('brindle_vigil');
      expect(st.flags.length).toBe(new Set(st.flags).size);
    });

  it('losing a boss moves nothing on', async () => {
    for (const s of ['chainwarden', 'lampeater', 'silverFour', 'stoppedHour', 'lastKeeper', 'riderBlack', 'answerer']) {
      const st = after8();
      const n = st.flags.length;
      await SCRIPTS[s](ctx(st, [0], true).c);
      expect(st.flags.length, s).toBe(n);
    }
  });

  it('one mirror of each three opens; the others start a fight and stay shut', async () => {
    for (const set of ['a', 'b', 'c'] as const) for (let n = 1; n <= 3; n++) {
      const st = after8();
      const { c, log } = ctx(st);
      await SCRIPTS[`mirror${set.toUpperCase()}${n}`](c);
      const gate = MAPS.dk3.gates!.find((g) => g.flag === `silver_${set}`)!;
      const spot = MAPS.dk3.objects!.find((o) => o.script === `mirror${set.toUpperCase()}${n}`)!;
      const truth = MIRRORS[set].truth === n;
      expect(gate.x === spot.x && gate.y === spot.y).toBe(truth);
      expect(hasFlag(st, `silver_${set}`)).toBe(truth);
      expect(log.includes('battle:dkc4')).toBe(!truth);
    }
  });

  it('the corridor: right four times in a row leads out, one mistake starts it over', async () => {
    const st = after8();
    const { c, log } = ctx(st);
    const go = async (right: boolean) => SCRIPTS[(nightOdd(st) === 0) === right ? 'nightOn' : 'nightBack'](c);
    Object.assign(st, { map: CORRIDOR_AT.map });
    // the very first corridor is as it should be, and turning round leaves it
    await SCRIPTS.nightBack(c);
    expect(st.map).toBe('dk4');
    for (let t = 0; t < 20; t++) {
      st.map = CORRIDOR_AT.map;
      for (let i = 0; i < 2; i++) await go(true);
      expect(nightCount(st)).toBe(2);
      await go(false);
      expect(nightCount(st)).toBe(0);
      expect(nightOdd(st), 'it starts over as it should be').toBe(0);
      expect(st.map).toBe(CORRIDOR_AT.map);
      for (let i = 0; i < NIGHT_TURNS; i++) {
        expect(st.map).toBe(CORRIDOR_AT.map);
        await go(true);
      }
      expect(st.map).toBe(CLOCK_HALL_AT.map);
      expect(st.flags.filter((f) => /^(night_\d|odd_\d)$/.test(f))).toEqual([]);
    }
    expect(log.length).toBeGreaterThan(0);
  });

  it('shows every oddity once before any comes back, and each one changes the corridor', () => {
    const st = after8();
    const seen: number[] = [];
    const r = rng(9);
    while (seen.length < ODDS.length) {
      const n = nextOdd(st, r);
      if (!n) continue;
      seen.push(n);
      st.flags.push(`sawodd_${n}`);
    }
    expect([...seen].sort()).toEqual(ODDS);
    for (const n of ODDS) expect(MAPS.dk4n.gates!.some((g) => g.flag === `odd_${n}`) || MAPS.dk4n.npcs.some((x) => x.showIf === `odd_${n}`), `odd_${n}`).toBe(true);
    // none of them blocks the way
    for (const n of ODDS) for (const y of [1, 15]) expect(route('dk4n', [CORRIDOR_AT.x, CORRIDOR_AT.y], [7, y], [`odd_${n}`])).not.toBeNull();
  });

  it('side quests pay out once and show in the quest log', async () => {
    const st = after8();
    const run = (s: string) => SCRIPTS[s](ctx(st).c);
    const state = (id: string) => questLog(st).find((q) => q.id === id)?.state;
    for (const [id, giver, work, item] of [
      ['lostscouts', 'llReeve', ['scout1', 'scout2', 'scout3', 'scout4'], 'scoutbadge'],
      ['riderinblack', 'llMarra', ['riderBlack'], 'riderspur'],
      ['answeringwell', 'llAnsel', ['answerer'], 'answerstone'],
    ] as const) {
      expect(state(id)).toBeUndefined();
      await run(giver);
      expect(state(id)).toBe('open');
      for (const w of work) await run(w);
      expect(state(id)).toBe('report');
      await run(giver);
      expect(state(id)).toBe('done');
      const gold = st.gold;
      await run(giver);
      expect(st.gold).toBe(gold);
      expect(st.inv[item]).toBe(1);
    }
  });

  it('scouts found before anyone asked still count', async () => {
    const st = after8();
    for (const s of ['scout1', 'scout2', 'scout3', 'scout4', 'llReeve', 'llReeve']) await SCRIPTS[s](ctx(st).c);
    expect(hasFlag(st, 'scouts_done')).toBe(true);
  });

  it('four campfire talks open on the way up', () => {
    const st = after8();
    const all = ['kael-tobin', 'lyra-vex', 'tobin-vex', 'lyra-tobin'];
    st.flags.push(...['kael-lyra', 'kael-tobin', 'kael-vex', 'lyra-tobin', 'lyra-vex', 'tobin-vex'].flatMap((p) => [`bond:${p}:1`, `bond:${p}:2`]));
    const before = talksOpen(st).length;
    st.flags.push('ch9_start', 'beat_chainwarden', 'beat_silver', 'beat_stoppedhour');
    expect(talksOpen(st).length).toBe(before + all.length);
  });
});
