import { describe, expect, it } from 'vitest';
import { rng } from '../src/engine/pixel';
import { textWidth } from '../src/engine/textures';
import { runRound, startBattle, type Action, type Battle, type Ev } from '../src/game/battle';
import { mechBrace, type Mech } from '../src/game/bossmech';
import { hasFlag, newGame, newHero, type GameState } from '../src/game/state';
import { BOUNTIES } from '../src/data/bounties';
import { BOUNTIES8 } from '../src/data/bounties8';
import { talksOpen } from '../src/data/bonds';
import { ENEMIES, TROOPS } from '../src/data/enemies';
import { ENEMIES8, TROOPS8 } from '../src/data/enemies8';
import { ITEMS } from '../src/data/items';
import { ITEMS8 } from '../src/data/items8';
import { MAPS } from '../src/data/maps';
import { MAPS8, VALE_START } from '../src/data/maps8';
import { SKILLS } from '../src/data/skills';
import { NIGHT_TIDE } from '../src/game/night';
import { questLog } from '../src/game/quests';
import { SCRIPTS, type Ctx } from '../src/game/scripts';
import { SHIP_HOME } from '../src/game/scripts3';
import { canCampRest } from '../src/game/scripts4';
import { cellAt, exitGroups } from '../src/world/legend';
import { findPath } from '../src/world/path';
import { kit, play, sk } from './sim';
import { fight7, type Setup } from './sim7';

/** What the party may arrive in (chapter 6's best), and what Candlemere sells. Chapter 7's gear sits between. */
const ARRIVE = ['wintersedge', 'tidestaff', 'glaciermace', 'gullsdue', 'rimeplate', 'pearlrobe', 'snowcloak', 'sharkskin', 'lanterncharm'];
const CANDLE = ['valeblade', 'tallowstaff', 'bellmace', 'wickknife', 'stewardplate', 'vesperrobe', 'ridingleather', 'candlecharm'];

/** Four heroes with four reforged shards, a little way into tier 2. */
function party(L: number, gear = CANDLE): GameState {
  const st = newGame();
  st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, L));
  ['shard1', 'shard5', 'shard2', 'shard3'].forEach((id, i) => {
    st.party[i].attuned = { id, sp: 700 };
    st.party[i].tier2 = true;
  });
  kit(st, gear);
  st.inv = { megatonic: 12, plume: 4, hiether: 4, antidote: 6 };
  return st;
}

/** A sensible player who reads what the boss says (and never uses a Shard Art or a Dawn Art). */
function step(b: Battle, st: GameState) {
  const alive = b.enemies.filter((e) => e.hp > 0);
  // servants first while a ward holds; a pair is worn down together; else the first one standing
  const ward = alive.find((e) => e.m?.def.ward);
  const helper = ward && alive.find((e) => e !== ward);
  const twins = alive.length > 1 && alive.every((e) => e.enemy?.twin);
  const t = (helper ?? (twins ? [...alive].sort((x, y) => y.hp - x.hp)[0] : alive[0])).idx;
  const foe = b.enemies[t];
  const at = (id: string) => st.party.findIndex((h) => h.id === id);
  const several = alive.length > 1;
  const blades = alive.some((e) => e.stance === 'blades');
  const hit = (id: string, skill: string): Action => (blades ? { kind: 'defend' } : (sk(b, st, at(id), skill, t) ?? { kind: 'attack', target: t }));
  const magic = (el: string) => foe.weak.includes(el as never) && !foe.resist.includes(el as never);
  play(
    b,
    st,
    {
      kael: () => hit('kael', 'power'),
      vex: () => hit('vex', 'twinfang'),
      tobin: () => (foe.resist.includes('holy') ? null : sk(b, st, at('tobin'), 'smite', t)) ?? (blades ? { kind: 'defend' } : { kind: 'attack', target: t }),
      lyra: () => {
        const pick = magic('fire') ? ['blaze', 'fire'] : magic('bolt') ? ['tempest', 'spark'] : magic('ice') ? ['glacier', 'frost'] : ['starfall', foe.resist.includes('fire') ? 'spark' : 'fire'];
        return (several ? sk(b, st, at('lyra'), pick[0]) : null) ?? sk(b, st, at('lyra'), pick[0], t) ?? sk(b, st, at('lyra'), pick[1], t) ?? (st.inv.hiether ? { kind: 'item', item: 'hiether', target: at('lyra') } : { kind: 'defend' });
      },
    },
    { potion: 'megatonic', revive: true },
  );
}

function fight(troop: string, L: number, n: number, gear = CANDLE) {
  let wins = 0;
  let rounds = 0;
  let left = 0;
  for (let seed = 1; seed <= n; seed++) {
    const st = party(L, gear);
    const b = startBattle(st, troop, rng(seed), { tide: NIGHT_TIDE });
    let r = 0;
    while (!b.over && r++ < 60) step(b, st);
    if (b.over === 'win') wins++;
    rounds += r;
    left += b.heroes.reduce((s, h) => s + h.hp / h.mhp, 0) / 4;
  }
  return { wins, rounds: rounds / n, left: left / n };
}

describe('chapter 8 balance (four heroes, every battle from Dusk)', () => {
  it('the vale and the garden are fair at level 30, even in chapter 6\'s best gear', () => {
    for (const t of Object.keys(TROOPS8).filter((t) => /^(vv|mg)/.test(t))) {
      const r = fight(t, 30, 10, ARRIVE);
      expect(r.wins, t).toBe(10);
      expect(r.rounds, t).toBeGreaterThanOrEqual(1.8);
      expect(r.rounds, t).toBeLessThanOrEqual(7);
    }
  });

  it('the manor, the sanctum and the side dungeons are fair at level 31 in Candlemere gear', () => {
    for (const t of Object.keys(TROOPS8).filter((t) => /^(vh|hs|gh|kr)/.test(t))) {
      const r = fight(t, 31, 10);
      expect(r.wins, t).toBeGreaterThanOrEqual(9);
      expect(r.rounds, t).toBeLessThanOrEqual(9);
    }
  });

  /**
   * Bosses are played by chapter 7's careful player (sim7), who plays a little worse than the owner does. What he
   * said against the sim (wins of 60, party HP left) in the gear he had: Slagfather 60, 81% "a little too easy";
   * Captain Nettle 60, 75% at level 27 "a good difficulty"; the twins 60, 69% at level 30 "not too hard"; the
   * Glasswyrm 57, 69% at level 30 "good but a little easy". So these aim a step past the Glasswyrm: about 50 to 58
   * wins of 60 with 55 to 70% left, by harder hits rather than more HP.
   */
  const QUEST = [...CANDLE, 'aldricsoath', 'firstspark', 'mercy', 'blacksail'];
  const FINDS = [...QUEST, 'vesperplate', 'moonsilver_robe', 'duelist_leather', 'keepersteel', 'vesperstaff', 'nightneedle', 'saintsbell_mace'];
  const points = (sp: number): Setup['shards'] => ({ kael: ['shard1', sp], lyra: ['shard3', sp], tobin: ['shard5', sp], vex: ['shard2', sp] });
  const EARLY = { gear: QUEST, tier2: true, heart: true, shards: points(2000) } satisfies Partial<Setup>;
  const LATER = { gear: FINDS, tier2: true, heart: true, shards: points(3500) } satisfies Partial<Setup>;
  // boss, level it is met at, least wins of 30, most rounds, what the party has by then
  const bosses = [
    ['boss_wray', 30, 21, 18, EARLY],
    ['boss_duet', 31, 22, 14, EARLY],
    ['bounty_gallowscrow', 31, 20, 15, EARLY],
    ['bounty_weepingsuit', 31, 21, 15, EARLY],
    ['bounty_lanternthief', 31, 22, 16, EARLY],
    ['boss_briarheart', 31, 20, 18, EARLY],
    ['boss_codex', 32, 25, 14, LATER],
    ['boss_shadow', 32, 25, 17, LATER],
    ['boss_firstkeeper', 33, 22, 20, LATER],
  ] as const;
  for (const [t, level, least, most, has] of bosses)
    it(`${t} is beatable at level ${level}, but not a walkover, and ends in time`, () => {
      const r = fight7(t, 30, { ...has, level });
      expect(r.wins).toBeGreaterThanOrEqual(least);
      expect(r.rounds).toBeGreaterThanOrEqual(9);
      expect(r.rounds).toBeLessThanOrEqual(most);
      expect(r.hp, 'party HP left').toBeLessThan(0.82);
    });

  it('leaves the party about three levels stronger: enough XP, no grinding', () => {
    // each boss once, and the fights a player meets walking through (about 8 on each of the 12 fighting floors)
    const troops = Object.entries(TROOPS8);
    const xpOf = (ids: string[]) => ids.reduce((s, id) => s + ENEMIES[id].xp, 0);
    const bosses = troops.filter(([t]) => /^(boss|bounty)/.test(t)).reduce((s, [, ids]) => s + xpOf(ids), 0);
    const normal = troops.filter(([t]) => !/^(boss|bounty)/.test(t));
    const each = normal.reduce((s, [, ids]) => s + xpOf(ids), 0) / normal.length;
    const h = newHero('kael', 30);
    let need = 0;
    for (let L = 30; L < 33; L++) need += Math.floor(18 * L ** 1.85 + 12);
    expect(h.level).toBe(30);
    expect(bosses + each * 8 * 12).toBeGreaterThan(need);
  });
});

describe('chapter 8 bosses each play differently', () => {
  const NAMED = ['wray', 'paintedlord', 'paintedlady', 'inkboundcodex', 'morvaneshadow', 'briarheart', 'firstkeeper', 'gallowscrow', 'weepingsuit', 'lanternthief'];

  it('no named boss shares its art with any other monster, and none is an HP sponge', () => {
    for (const id of NAMED) {
      const art = ENEMIES[id].art;
      expect(Object.values(ENEMIES).filter((e) => e.art === art).map((e) => e.id)).toEqual([id]);
      expect(ENEMIES[id].hp).toBeLessThanOrEqual(10800);
      expect(ENEMIES[id].boss).toBe(true);
    }
  });

  it('every line a mechanic says fits the battle message line on a phone', () => {
    const lines: string[] = [];
    const mech = (m?: Mech) => {
      if (!m) return;
      if (m.ward) lines.push(m.ward.text);
      if (m.adapt) lines.push(m.adapt.text.replace('%', 'lightning'));
      if (m.regrow) lines.push(m.regrow.text, m.regrow.stopText);
      if (m.barrier) {
        lines.push(m.barrier.text, m.barrier.breakText, m.barrier.lastText);
        expect(SKILLS[m.barrier.skill]).toBeDefined();
      }
    };
    for (const e of ENEMIES8) {
      mech(e.mech);
      for (const p of e.phases ?? []) {
        mech(p.mech);
        for (const s of [p.stance, e.stance]) if (s) lines.push(s.blades ?? '', s.mirror ?? '');
      }
      if (e.summon) lines.push(e.summon.text);
      if (e.twin) lines.push(e.twin.text);
      if (e.charge?.cancel) lines.push(e.charge.cancel.text);
      for (const s of e.shift?.cycle ?? []) lines.push(s.text);
      for (const [m] of e.moves) if (m !== 'attack') expect(SKILLS[m], `${e.id} ${m}`).toBeDefined();
    }
    expect(lines.length).toBeGreaterThan(20);
    for (const l of lines) expect(textWidth(l), l).toBeLessThanOrEqual(184);
  });

  /** A fight where nobody dies, so a mechanic can be watched for as long as it takes. */
  const lab = (troop: string, seed = 1) => {
    const st = party(30);
    const b = startBattle(st, troop, rng(seed), { tide: 0 });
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
  const dealt = (evs: Ev[], idx = 0) => evs.reduce((n, e) => n + (e.t === 'dmg' && e.side === 'enemy' && e.idx === idx ? e.amount : 0), 0);

  it('Madam Wray: her maids shield her until they fall, and fall with her', () => {
    const { st, b, foe } = lab('boss_wray');
    const open = dealt(runRound(b, st, HIT));
    runRound(b, st, DEF);
    runRound(b, st, DEF);
    expect(b.enemies.filter((e) => e.hp > 0).length).toBe(3);
    const evs = runRound(b, st, HIT);
    expect(msgs(evs)).toContain(ENEMIES.wray.mech!.ward!.text);
    expect(dealt(evs)).toBeLessThan(open * 0.55);
    foe.hp = 1;
    runRound(b, st, HIT);
    expect(b.enemies.every((e) => e.hp <= 0)).toBe(true);
    expect(b.over).toBe('win');
  });

  it('the Shadow learns the element that hurt it most, and forgets it for a new one', () => {
    const { st, b, foe } = lab('boss_shadow');
    const cast = (skill: string): Action[] => [{ kind: 'defend' }, { kind: 'skill', skill, target: 0 }, { kind: 'defend' }, { kind: 'defend' }];
    const evs = runRound(b, st, cast('fire'));
    expect(msgs(evs)).toContain('The Shadow takes that in, and changes.');
    expect(foe.resist).toContain('fire');
    runRound(b, st, cast('spark'));
    expect(foe.resist).toContain('bolt');
    expect(foe.resist).not.toContain('fire');
    expect(foe.resist).toContain('dark'); // what it always resisted stays
  });

  it('Briarheart and the Weeping Suit heal every round unless their weakness hits them', () => {
    for (const [troop, stop, other] of [['boss_briarheart', 'fire', 'frost'], ['bounty_weepingsuit', 'spark', 'frost']] as const) {
      const { st, b, foe } = lab(troop);
      foe.phase = 9;
      foe.hp = 150000;
      const cast = (skill: string): Action[] => [{ kind: 'defend' }, { kind: 'skill', skill, target: 0 }, { kind: 'defend' }, { kind: 'defend' }];
      expect(runRound(b, st, cast(other)).some((e) => e.t === 'heal' && e.side === 'enemy'), troop).toBe(true);
      expect(runRound(b, st, cast(stop)).some((e) => e.t === 'heal' && e.side === 'enemy'), troop).toBe(false);
    }
  });

  it('the First Keeper: a bell of light takes every blow; break it and he reels, or it tolls', () => {
    const def = ENEMIES.firstkeeper.mech!.barrier!;
    // left alone, it goes up, warns, and bursts
    {
      const { st, b, foe } = lab('boss_firstkeeper');
      runRound(b, st, DEF);
      expect(msgs(runRound(b, st, DEF))).toContain(def.text);
      const hp = foe.hp;
      expect(dealt(runRound(b, st, HIT))).toBeGreaterThan(0);
      expect(foe.hp).toBe(hp);
      expect(msgs(runRound(b, st, DEF))).toContain(def.lastText);
      expect(mechBrace(foe)).toBe(true);
      const burst = runRound(b, st, DEF);
      expect(burst.some((e) => e.t === 'act' && e.side === 'enemy' && e.label === SKILLS[def.skill].name)).toBe(true);
      expect(foe.m!.barrier).toBeUndefined();
    }
    // broken in time, no toll, and he takes more damage
    {
      const { st, b, foe } = lab('boss_firstkeeper');
      const plain = dealt(runRound(b, st, HIT));
      runRound(b, st, DEF);
      foe.m!.barrier!.hp = 1;
      const evs = runRound(b, st, HIT);
      expect(msgs(evs)).toContain(def.breakText);
      expect(dealt(runRound(b, st, HIT))).toBeGreaterThan(plain);
      expect(mechBrace(foe)).toBe(false);
    }
  });

  it('a phase that swaps the rules takes down a barrier that was up', () => {
    const { st, b, foe } = lab('boss_firstkeeper');
    runRound(b, st, DEF);
    runRound(b, st, DEF);
    expect(foe.m!.barrier).toBeDefined();
    foe.m!.barrier!.hp = 1;
    foe.hp = Math.round(foe.mhp * 0.45) + 1;
    runRound(b, st, HIT);
    expect(foe.phase).toBe(1);
    expect(foe.m!.def).toBe(ENEMIES.firstkeeper.phases![0].mech);
  });

  it('the Codex turns its weak spot, the Crow is knocked down by lightning, and one of the Duet repaints the other', () => {
    const codex = lab('boss_codex');
    const first = [...codex.foe.weak];
    runRound(codex.b, codex.st, DEF);
    runRound(codex.b, codex.st, DEF);
    expect(codex.foe.weak).not.toEqual(first);

    const crow = lab('bounty_gallowscrow');
    crow.foe.spd = 1;
    for (let i = 0; i < 6 && !crow.foe.charging; i++) runRound(crow.b, crow.st, DEF);
    expect(crow.foe.charging).toBe(true);
    expect(msgs(runRound(crow.b, crow.st, [{ kind: 'defend' }, { kind: 'skill', skill: 'spark', target: 0 }, { kind: 'defend' }, { kind: 'defend' }]))).toContain(ENEMIES.gallowscrow.charge!.cancel!.text);

    const duet = lab('boss_duet');
    duet.b.enemies[1].hp = 1;
    for (let i = 0; i < 4 && duet.b.enemies[1].hp > 0; i++) runRound(duet.b, duet.st, Array(4).fill({ kind: 'attack', target: 1 }));
    expect(duet.b.over).toBeFalsy();
    for (let i = 0; i < 4; i++) runRound(duet.b, duet.st, DEF);
    expect(duet.b.enemies[1].hp).toBeGreaterThan(0);
  });
});

describe('chapter 8 boss messages', () => {
  it('every mechanic line gets the longer time, and the Shadow shows what it has learned', () => {
    const mechLines = (m?: Mech) => (m ? [m.ward?.text, m.regrow?.text, m.regrow?.stopText, m.barrier?.text, m.barrier?.breakText, m.barrier?.lastText] : []);
    const seen = new Set<string>();
    for (const troop of Object.keys(TROOPS8).filter((t) => /^(boss|bounty)/.test(t))) {
      const st = party(60);
      const b = startBattle(st, troop, rng(5), { tide: NIGHT_TIDE });
      const known = new Set(b.enemies.flatMap((e) => [e.enemy?.mech, ...(e.enemy?.phases ?? []).map((p) => p.mech)]).flatMap(mechLines));
      for (let i = 0; i < 10 && !b.over; i++) {
        for (const h of b.heroes) h.hp = h.mhp;
        // fire one round, lightning the next, then nothing at all
        const spell: Action = i % 3 === 2 ? { kind: 'defend' } : { kind: 'skill', skill: i % 3 ? 'spark' : 'fire', target: 0 };
        for (const h of b.heroes) h.mp = h.mmp;
        const evs = runRound(b, st, [{ kind: 'defend' }, spell, { kind: 'defend' }, { kind: 'defend' }]);
        if (b.over) break;
        for (const [k, e] of evs.entries()) {
          if (e.t !== 'msg') continue;
          if (known.has(e.text) || /takes that in/.test(e.text)) {
            expect(e.long, `${troop}: ${e.text}`).toBeDefined();
            seen.add(e.text);
          }
          if (/takes that in/.test(e.text)) expect(evs[k - 1]).toMatchObject({ t: 'learn', element: b.enemies[0].m!.learned });
        }
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(8);
  });
});

describe('chapter 8 maps', () => {
  const walk = (id: string, flags: string[] = []) => {
    const m = MAPS[id];
    const f = new Set(flags);
    const solidObj = (x: number, y: number) => m.objects?.some((o) => o.x === x && o.y === y && !m.gates?.some((g) => g.x === x && g.y === y && f.has(g.flag)));
    return (x: number, y: number) => !cellAt(m, x, y, f).solid && !m.chests.some((c) => c.x === x && c.y === y) && !solidObj(x, y);
  };
  const route = (id: string, a: [number, number], b: [number, number], flags: string[] = []) => {
    const m = MAPS[id];
    return findPath({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }, walk(id, flags), m.rows[0].length, m.rows.length, 20000);
  };

  it('is a region of its own: only the coach leads in or out', () => {
    const ids = new Set(Object.keys(MAPS8));
    for (const m of Object.values(MAPS))
      for (const to of [...m.warps.map((w) => w.to), ...(m.exit ? [m.exit.to] : [])]) expect(ids.has(to), `${m.id} -> ${to}`).toBe(ids.has(m.id));
    expect(walk(VALE_START.map)(VALE_START.x, VALE_START.y)).toBe(true);
    expect(MAPS.greyfen.npcs.find((n) => n.talk === 'coachReturn')?.showIf).toBe('ch8_start');
  });

  it('is at least as big as chapter 6, with a campfire you can rest at in every dungeon', () => {
    expect(Object.keys(MAPS8).length).toBeGreaterThanOrEqual(20);
    const dungeons = [['vesper_vale'], ['manor_grounds'], ['manor_hall', 'manor_gallery', 'manor_upper', 'manor_library'], ['sanctum1', 'sanctum2', 'sanctum3'], ['glasshouse'], ['keepers1', 'keepers2', 'keepers3']];
    for (const d of dungeons) expect(d.some((id) => MAPS[id].objects?.some((o) => o.script === 'campfire') && canCampRest(id)), d[0]).toBe(true);
    // and one close before each story boss that ends a dungeon
    for (const id of ['manor_hall', 'manor_library', 'sanctum3', 'glasshouse', 'keepers3']) expect(MAPS[id].objects?.some((o) => o.script === 'campfire'), id).toBe(true);
  });

  it('no way out sets the party down on or right beside the way back in', () => {
    for (const m of Object.values(MAPS8)) {
      const outs = [...m.warps.map((w) => ({ to: w.to, x: w.tx, y: w.ty, dir: w.dir ?? 'down' })), ...(m.exit ? [{ to: m.exit.to, x: m.exit.tx, y: m.exit.ty, dir: exitGroups(m, new Set())[0]?.dir ?? 'down' }] : [])];
      for (const o of outs) {
        const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[o.dir];
        for (const [x, y] of [[o.x, o.y], [o.x + D[0], o.y + D[1]]]) {
          const back = MAPS[o.to].warps.find((w) => w.x === x && w.y === y);
          // walking on the way you were already going must not take you back through a warp
          expect(back?.to, `${m.id} -> ${o.to} at ${x},${y}`).not.toBe(m.id);
        }
      }
    }
  });

  it('the vale: the village is open; the manor and the Keepers\' Rest are shut until their gates open', () => {
    const at: [number, number] = [3, 12];
    expect(route('vesper_vale', at, [37, 12])).not.toBeNull();
    expect(route('vesper_vale', at, [18, 0])).toBeNull();
    expect(route('vesper_vale', at, [18, 0], ['manor_open'])).not.toBeNull();
    expect(route('vesper_vale', at, [28, 21])).toBeNull();
    expect(route('vesper_vale', at, [28, 21], ['keepers_open'])).not.toBeNull();
    for (const w of MAPS.candlemere.warps) expect(route('candlemere', [1, 9], [w.x, w.y]), w.to).not.toBeNull();
  });

  it('the hedge garden: two winches, then the front door; the glasshouse and the plot need their keys', () => {
    const at: [number, number] = [16, 25];
    expect(route('manor_grounds', at, [9, 16])).not.toBeNull();
    expect(route('manor_grounds', at, [29, 18])).not.toBeNull();
    expect(route('manor_grounds', at, [16, 4], ['garden_a'])).toBeNull();
    expect(route('manor_grounds', at, [16, 4], ['garden_b'])).toBeNull();
    const open = ['garden_a', 'garden_b'];
    expect(route('manor_grounds', at, [16, 4], open)).not.toBeNull();
    expect(route('manor_grounds', at, [5, 7], open)).toBeNull();
    expect(route('manor_grounds', at, [5, 7], [...open, 'glass_open'])).not.toBeNull();
    expect(route('manor_grounds', at, [28, 7], open)).toBeNull();
    expect(route('manor_grounds', at, [28, 7], [...open, 'plot_open'])).not.toBeNull();
  });

  it('nothing in the manor or below can be skipped', () => {
    expect(route('manor_upper', [3, 10], [14, 2])).toBeNull();
    expect(route('manor_upper', [3, 10], [14, 2], ['nursery_open'])).not.toBeNull();
    expect(route('manor_upper', [3, 10], [26, 11])).toBeNull();
    expect(route('manor_upper', [3, 10], [26, 11], ['lyra_truth'])).not.toBeNull();
    expect(route('manor_hall', [13, 14], [25, 2])).toBeNull();
    expect(route('manor_hall', [13, 14], [25, 2], ['read_journal'])).not.toBeNull();
    expect(route('family_plot', [10, 14], [10, 0])).toBeNull();
    expect(route('family_plot', [10, 14], [10, 0], ['aldric_grave'])).not.toBeNull();
    expect(route('sanctum1', [4, 12], [14, 2])).toBeNull();
    expect(route('sanctum1', [4, 12], [14, 2], ['sanct_a'])).not.toBeNull();
    expect(route('sanctum2', [4, 11], [26, 3], ['sanct_b'])).toBeNull();
    expect(route('sanctum2', [4, 11], [26, 3], ['sanct_b', 'sanct_c'])).not.toBeNull();
    expect(route('keepers1', [12, 13], [12, 2])).toBeNull();
    expect(route('keepers1', [12, 13], [12, 2], ['keepers_a'])).not.toBeNull();
  });

  it('bosses can\'t be walked around', () => {
    for (const [id, from, to, script] of [
      ['manor_hall', [13, 14], [13, 2], 'wray'],
      ['manor_gallery', [3, 9], [28, 3], 'duet'],
      ['manor_library', [4, 14], [8, 4], 'codex'],
      ['sanctum3', [12, 10], [12, 3], 'morvaneShadow'],
      ['glasshouse', [13, 15], [13, 3], 'briarheart'],
      ['keepers3', [11, 10], [11, 3], 'firstKeeper'],
    ] as [string, [number, number], [number, number], string][]) {
      const m = MAPS[id];
      expect(route(id, from, to), id).not.toBeNull();
      const w = walk(id);
      const round = findPath({ x: from[0], y: from[1] }, { x: to[0], y: to[1] }, (x, y) => w(x, y) && !m.triggers.some((t) => t.script === script && t.x === x && t.y === y), m.rows[0].length, m.rows.length, 20000);
      expect(round, `${id}: a way round ${script}`).toBeNull();
    }
  });

  it('every bounty has a monster on a map and a real reward; every new item can be had', () => {
    const npcs = Object.values(MAPS8).flatMap((m) => m.npcs);
    for (const b of BOUNTIES8) {
      expect(BOUNTIES).toContain(b);
      expect(TROOPS[b.troop]).toBeDefined();
      expect(ITEMS[b.item]).toBeDefined();
      const n = npcs.find((x) => x.showIf === `bounty:${b.id}`)!;
      expect(MAPS8.vesper_vale.npcs.includes(n) || MAPS8.manor_grounds.npcs.includes(n), b.id).toBe(true);
    }
    // ids are all new
    const ids = Object.keys(ITEMS);
    for (const i of ITEMS8) expect(ids.filter((x) => x === i.id).length).toBe(1);
    const found = new Set(Object.values(MAPS8).flatMap((m) => m.chests.map((c) => c.item)));
    for (const id of ['keepersteel', 'vesperstaff', 'nightneedle', 'saintsbell_mace', 'vesperplate', 'moonsilver_robe', 'duelist_leather', 'keepersmail', 'rosebrooch', 'duskwardcharm']) expect(found.has(id), id).toBe(true);
  });
});

/** A stand-in for the game scene: records what the story does and always wins its battles. */
function ctx(st: GameState, picks: number[] = [], lose = false) {
  const log: string[] = [];
  const c: Ctx = {
    st,
    say: async (t) => void log.push(t),
    ask: async () => true,
    choose: async () => picks.shift() ?? -1,
    shop: async () => {},
    inn: async () => {},
    battle: async (troop) => {
      log.push(`battle:${troop}`);
      return lose ? 'lose' : 'win';
    },
    refresh: () => {},
    fadeOut: async () => {},
    fadeIn: async () => {},
    wait: async () => {},
    music: () => {},
    sfx: () => {},
    toast: () => {},
    warp: async (m, x, y, d, then) => {
      st.map = m;
      st.x = x;
      st.y = y;
      st.dir = d ?? 'down';
      log.push(`warp:${m}`);
      if (then) await SCRIPTS[then](c);
    },
    face: () => {},
    walk: async () => {},
    shake: () => {},
    flash: () => {},
    ending: async () => {},
  };
  return { c, log };
}

function endOfCh7() {
  const st = party(28);
  st.flags.push('long_night', 'chapter6_done', 'chapter7_done', 'tut_campfire', 'tut_bounty');
  st.ship = { x: 60, y: 40 };
  st.map = 'world';
  return st;
}

describe('chapter 8 story', () => {
  it('begins at Ansa\'s, only once chapter 7 is done and only when the player is ready', async () => {
    const st = endOfCh7();
    st.map = 'cu_forge';
    st.flags.push('cullet_met', 'met_ansa', 'flame_taken', 'reforged');
    const { c } = ctx(st);
    st.flags = st.flags.filter((f) => f !== 'chapter7_done');
    await SCRIPTS.ansa(c);
    expect(st.map).toBe('cu_forge');
    st.flags.push('chapter7_done');
    await SCRIPTS.ansa({ ...c, ask: async () => false });
    expect(st.map).toBe('cu_forge');
    expect(hasFlag(st, 'ch8_start')).toBe(false);
    await SCRIPTS.ansa({ ...c, ask: async () => true });
    expect(st.map).toBe(VALE_START.map);
    expect(hasFlag(st, 'ch8_start')).toBe(true);
  });

  it('begins wherever chapter 7 ends, and brings the ship home so it can\'t be stranded', async () => {
    for (const map of ['world', 'lantern_hall']) {
      const st = endOfCh7();
      st.map = map;
      st.sailing = true;
      const { c } = ctx(st);
      await SCRIPTS.ch8Begin(c);
      expect(st.map).toBe(VALE_START.map);
      expect(st.ship).toEqual(SHIP_HOME);
      expect(st.sailing).toBe(false);
      expect(st.inv.ironkey).toBe(1);
      expect(hasFlag(st, 'vale_seen')).toBe(true);
      // and only once
      st.map = 'greyfen';
      await SCRIPTS.ch8Begin(c);
      expect(st.map).toBe('greyfen');
    }
  });

  it('the coach goes to Greyfen or Lanternrest and comes back; every stop is open ground', async () => {
    const st = endOfCh7();
    st.flags.push('ch8_start');
    for (const [pick, map] of [[0, 'greyfen'], [1, 'lanternrest']] as const) {
      await SCRIPTS.valeCoach(ctx(st, [pick]).c);
      expect(st.map).toBe(map);
      expect(cellAt(MAPS[map], st.x, st.y, new Set()).solid).toBe(false);
      expect(MAPS[map].npcs.some((n) => n.x === st.x && n.y === st.y && !n.wander)).toBe(false);
    }
    await SCRIPTS.valeCoach(ctx(st, [2]).c);
    expect(st.map).toBe('lanternrest');
    await SCRIPTS.coachReturn(ctx(st).c);
    expect(st.map).toBe('vesper_vale');
  });

  it('runs from the truce to the empty seal', async () => {
    const st = endOfCh7();
    const { c, log } = ctx(st);
    const run = (id: string, ...picks: number[]) => SCRIPTS[id]({ ...c, choose: async () => picks.shift() ?? -1 });
    await run('ch8Begin');
    await run('manorGate');
    expect(hasFlag(st, 'manor_open')).toBe(false); // nobody has told them the trick yet
    for (const s of ['candleArrive', 'ansel', 'manorGate', 'groundsEnter', 'gardenLeverA', 'gardenLeverB', 'hallEnter', 'hallClock', 'wray', 'duet', 'upperEnter']) await run(s);
    expect(hasFlag(st, 'manor_open')).toBe(true);
    expect(hasFlag(st, 'clock_set')).toBe(false);
    for (const s of ['candleSun', 'candleMoon', 'candleBell', 'candleRose', 'nurseryEnter']) await run(s);
    expect(hasFlag(st, 'nursery_open')).toBe(true);
    await run('nurseryCradle');
    expect(hasFlag(st, 'lyra_truth')).toBe(true);
    await run('journal');
    expect(hasFlag(st, 'read_journal')).toBe(false); // the Codex lies on it
    for (const s of ['codex', 'journal']) await run(s);
    expect(log.join(' ')).toMatch(/Umbral Wyrm/);
    await run('hallClock', 0);
    expect(hasFlag(st, 'clock_set')).toBe(false);
    await run('hallClock', 1);
    expect(st.inv.plotkey).toBe(1);
    for (const s of ['plotGate', 'plotEnter', 'aldricGrave', 'sanctumEnter', 'sanctumLeverA', 'sanctumLeverB', 'sanctumLeverC', 'morvaneShadow']) await run(s);
    expect(log.filter((l) => l.startsWith('battle:'))).toEqual(['battle:boss_wray', 'battle:boss_duet', 'battle:boss_codex', 'battle:boss_shadow']);
    expect(hasFlag(st, 'chapter8_done')).toBe(true);
  });

  it('candles lit out of order all go out, and can be tried again', async () => {
    const st = endOfCh7();
    const { c } = ctx(st);
    await SCRIPTS.candleRose(c);
    expect(hasFlag(st, 'candle_rose')).toBe(false);
    await SCRIPTS.candleSun(c);
    await SCRIPTS.candleMoon(c);
    await SCRIPTS.candleRose(c);
    expect(st.flags.some((f) => f.startsWith('candle_') && f !== 'candle_met')).toBe(false);
    expect(st.map).toBe('manor_upper');
    for (const s of ['candleSun', 'candleMoon', 'candleBell', 'candleRose']) await SCRIPTS[s](c);
    expect(hasFlag(st, 'nursery_open')).toBe(true);
  });

  it('losing a boss moves nothing on', async () => {
    const st = endOfCh7();
    const n = st.flags.length;
    for (const s of ['wray', 'duet', 'codex', 'morvaneShadow', 'briarheart', 'firstKeeper']) await SCRIPTS[s](ctx(st, [], true).c);
    expect(st.flags.length).toBe(n);
  });

  it('side quests pay out once and show in the quest log', async () => {
    const st = endOfCh7();
    const { c } = ctx(st);
    const run = async (...ids: string[]) => {
      for (const id of ids) await SCRIPTS[id](c);
    };
    const state = (id: string) => questLog(st).find((q) => q.id === id)?.state;
    // the white rose
    await run('glassGate', 'whiteRose');
    expect(hasFlag(st, 'glass_open')).toBe(false);
    await run('hesper', 'glassGate', 'briarheart', 'whiteRose');
    expect(hasFlag(st, 'glass_open')).toBe(true);
    expect(state('whiterose')).toBe('report');
    await run('hesper', 'hesper');
    expect(st.inv.eliannering).toBe(1);
    expect(st.inv.whiterose ?? 0).toBe(0);
    expect(state('whiterose')).toBe('done');
    // the cat
    await run('duchessCat');
    expect(hasFlag(st, 'cat_found')).toBe(false);
    await run('cmCook', 'duchessCat', 'cmCook', 'cmCook');
    expect(st.inv.duchessbell).toBe(1);
    expect(state('duchess')).toBe('done');
    // the First Keeper, once the journal has been read
    await run('ansel', 'ansel');
    expect(state('keepersrest')).toBeUndefined();
    await run('keepersGate');
    expect(hasFlag(st, 'keepers_open')).toBe(false);
    st.flags.push('read_journal');
    await run('ansel', 'keepersGate', 'firstShrine');
    expect(hasFlag(st, 'keepers_open')).toBe(true);
    expect(st.inv.firstbell).toBeUndefined();
    await run('firstKeeper', 'firstShrine', 'ansel');
    expect(st.inv.firstbell).toBe(1);
    expect(state('keepersrest')).toBe('done');
    // bounties
    st.flags.push(...BOUNTIES8.map((b) => `bounty:${b.id}`));
    await run('huntCrow', 'huntSuit', 'huntMoth');
    for (const b of BOUNTIES8) expect(hasFlag(st, `bounty_slain:${b.id}`), b.id).toBe(true);
  });

  it('gold brings Candlemere back, one stage at a time, and only when the party can pay', async () => {
    const st = endOfCh7();
    const { c, log } = ctx(st);
    const shops: string[] = [];
    c.shop = async (id) => void shops.push(id);
    const tile = (x: number, y: number) => cellAt(MAPS.candlemere, x, y, new Set(st.flags)).obj;
    st.gold = 99999;
    await SCRIPTS.mason(c);
    expect(hasFlag(st, 'mason_quest'), 'Ansel comes first').toBe(false);
    st.flags.push('met_ansel');
    expect(tile(10, 8)).toBe('candleOut');
    await SCRIPTS.mason(c);
    expect(st.gold).toBe(84999);
    expect(tile(10, 8)).toBe('lamp');
    expect(st.inv.elixir).toBeGreaterThanOrEqual(2);
    await SCRIPTS.candleSmith(c);
    await SCRIPTS.mason(c);
    expect(st.gold).toBe(49999);
    await SCRIPTS.candleSmith(c);
    expect(shops).toEqual(['candleSmith', 'candleForge']);
    // one gold short of the bell
    await SCRIPTS.mason(c);
    expect(st.gold).toBe(49999);
    expect(questLog(st).find((q) => q.id === 'candlemere')?.state).toBe('open');
    st.gold = 50000;
    await SCRIPTS.mason(c);
    expect(st.gold).toBe(0);
    expect(st.inv.candlemerechime).toBe(1);
    expect(tile(19, 6)).toBe('villagebell');
    expect(questLog(st).find((q) => q.id === 'candlemere')?.state).toBe('done');
    // nothing more to pay for
    st.gold = 99999;
    await SCRIPTS.mason(c);
    expect(st.gold).toBe(99999);
    // the free bed
    st.party[0].hp = 1;
    await SCRIPTS.candleInn(c);
    expect(st.party[0].hp).toBeGreaterThan(1);
    expect(log.filter((l) => l === 'warp:candlemere').length).toBe(3);
  });

  it('two campfire talks open as the manor gives up its secrets', () => {
    const st = endOfCh7();
    st.flags.push('bond:kael-lyra:1', 'bond:kael-vex:1', 'bond:kael-lyra:2', 'bond:kael-vex:2');
    const open = () => talksOpen(st).map((t) => t.title);
    expect(open()).not.toContain('The Basket');
    st.flags.push('lyra_truth');
    expect(open()).toContain('The Basket');
    st.flags.push('aldric_grave');
    expect(open()).toContain('What You\'d Do');
  });
});
