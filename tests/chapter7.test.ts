/** Chapter 7, The Dawnforge: balance, the tier 2 boards, the island and its dungeons, the story from the reunion to the end, and old saves. */
import { describe, expect, it } from 'vitest';
import { textWidth } from '../src/engine/textures';
import { BOUNTIES7 } from '../src/data/bounties7';
import { talksOpen } from '../src/data/bonds';
import { ENEMIES, TROOPS } from '../src/data/enemies';
import { ENEMIES7, TROOPS7 } from '../src/data/enemies7';
import { ITEMS } from '../src/data/items';
import { MAPS } from '../src/data/maps';
import { ISLE, ISLE_AT, MAPS7 } from '../src/data/maps7';
import { HEARTS, SHARDS, TIER1_SP, TIER2, nodesFor, tier2For } from '../src/data/shards';
import { SKILLS } from '../src/data/skills';
import { SCRIPTS, type Ctx } from '../src/game/scripts';
import { canCampRest } from '../src/game/scripts4';
import { CH7, CH7_OPEN } from '../src/game/scripts7';
import { questLog } from '../src/game/quests';
import { addItem, attune, gainShardSp, hasFlag, heroSkills, heroStats, newGame, newHero, ownedShards, raiseShards, shardHolder, shardNodes, shardSp, type GameState } from '../src/game/state';
import { splitParty } from '../src/game/split';
import { NORTH_PAIR } from '../src/game/scripts6';
import { SOUTH_START } from '../src/data/maps6';
import { TOWNS, teleportBlock } from '../src/game/teleport';
import { cellAt } from '../src/world/legend';
import { findPath } from '../src/world/path';
import { CH6_GEAR, CH7_GEAR, FOUR, TWO, fight7 } from './sim7';

const HEROES = ['kael', 'lyra', 'tobin', 'vex'];

describe('chapter 7 balance (four heroes, every battle from Dusk)', () => {
  const arrive = { shards: TWO, gear: CH6_GEAR };
  const later = { shards: FOUR, gear: CH7_GEAR };

  it('the island and Slagdeep are fair on arrival, at level 24 in chapter 6 gear', () => {
    for (const t of ['ki1', 'ki2', 'ki3', 'ki4', 'ki5', 'sd1', 'sd2', 'sd3', 'sd4', 'sd5']) {
      const r = fight7(t, 10, { ...arrive, level: 24 });
      expect(r.wins, t).toBe(10);
      expect(r.rounds, t).toBeGreaterThanOrEqual(1.8);
      expect(r.rounds, t).toBeLessThanOrEqual(4.5);
    }
  });

  it('the Mirror Caverns, the Dawnforge and the hero quests\' fights are fair at 26 in Cullet\'s gear', () => {
    for (const t of ['mc1', 'mc2', 'mc3', 'mc4', 'mc5', 'df1', 'df2', 'df3', 'df4', 'df5', 'qh1', 'qh2', 'cove_watch', 'mirror_wake']) expect(fight7(t, 10, { ...later, level: 26 }).wins, t).toBe(10);
  });

  // boss, level it is met at, least wins of 30, most rounds
  const bosses: [string, number, number, number, typeof arrive][] = [
    ['boss_slagfather', 25, 24, 15, arrive],
    ['boss_twins', 27, 22, 15, later],
    ['boss_glasswyrm', 28, 20, 19, later],
    ['boss_mirrorqueen', 27, 22, 16, later],
    ['boss_fallenspark', 26, 18, 15, { shards: TWO, gear: CH7_GEAR }],
    ['boss_palechoir', 26, 20, 15, { shards: TWO, gear: CH7_GEAR }],
    ['boss_nettle', 26, 22, 16, { shards: TWO, gear: CH7_GEAR }],
    ['bounty_gaffersfolly', 26, 24, 16, { shards: TWO, gear: CH7_GEAR }],
    ['bounty_oldbellows', 26, 24, 16, { shards: TWO, gear: CH7_GEAR }],
    ['bounty_magpie', 26, 18, 8, { shards: TWO, gear: CH7_GEAR }],
  ];
  for (const [t, level, least, most, o] of bosses)
    it(`${t} is beatable at level ${level}, and ends in time`, () => {
      const r = fight7(t, 30, { ...o, level });
      expect(r.wins).toBeGreaterThanOrEqual(least);
      expect(r.rounds).toBeLessThanOrEqual(most);
      expect(r.rounds).toBeGreaterThanOrEqual(5);
    });

  it('Kael\'s duel is his alone, and patience wins it', () => {
    const r = fight7('boss_oathglass', 30, { ids: ['kael'], level: 25, tide: 0, shards: TWO, gear: CH6_GEAR, tonics: 8 });
    expect(r.wins).toBeGreaterThanOrEqual(22);
    expect(r.rounds).toBeLessThanOrEqual(18);
  });

  it('reading the boss matters: playing on blindly loses far more often', () => {
    for (const [t, level, o] of [['boss_slagfather', 24, arrive], ['bounty_oldbellows', 25, { shards: TWO, gear: CH7_GEAR }]] as const) {
      const smart = fight7(t, 30, { ...o, level });
      const blind = fight7(t, 30, { ...o, level, sloppy: true });
      expect(blind.wins, t).toBeLessThan(smart.wins - 7);
    }
    const q = { ...later, level: 25 };
    expect(fight7('boss_mirrorqueen', 30, { ...q, sloppy: true }).wins).toBeLessThan(fight7('boss_mirrorqueen', 30, q).wins);
  });

  it('no two bosses are built from the same mechanics', () => {
    const kit = (id: string) => {
      const e = ENEMIES[id];
      const ps = e.phases ?? [];
      const doom = [...e.moves, ...ps.flatMap((p) => p.moves ?? [])].some(([m]) => SKILLS[m]?.status === 'doom');
      return [
        (e.shell || ps.some((p) => p.shell)) && 'shell',
        (e.stance || ps.some((p) => p.stance)) && `stance:${(e.stance ?? ps.find((p) => p.stance)!.stance)!.kind}`,
        e.shift && 'shift', e.twin && 'twin', e.flee && 'flee', doom && 'doom',
        (e.summon || ps.some((p) => p.summon)) && 'summon',
        e.charge?.cancel && `cancel:${e.charge.cancel.element}`,
      ].filter(Boolean).join('+');
    };
    const kits = ['slagfather', 'flint', 'glasswyrm', 'mirrorqueen', 'oathglass', 'fallenspark', 'palechoir', 'nettle', 'magpie', 'gaffersfolly', 'oldbellows'].map(kit);
    expect(kits.every(Boolean)).toBe(true);
    expect(new Set(kits).size).toBe(kits.length);
  });

  it('everything a boss says in battle fits the phone\'s message line', () => {
    for (const e of ENEMIES7) {
      const said = [e, ...(e.phases ?? [])].flatMap((p) => [p.summon?.text, p.shell?.text, p.shell?.broken, p.stance?.blades, p.stance?.mirror, ...(p.shift?.cycle.map((c) => c.text) ?? []), p.charge?.cancel?.text, p.charge?.text]);
      for (const s of [...said, e.twin?.text, e.flee?.warn, e.flee?.text]) if (s) expect(textWidth(s), s).toBeLessThanOrEqual(208 - 24);
    }
  });

  it('named foes have a sprite nobody else in the game wears', () => {
    const arts = Object.values(ENEMIES).map((e) => e.art);
    for (const e of ENEMIES7.filter((x) => x.boss)) expect(arts.filter((a) => a === e.art), e.id).toHaveLength(1);
  });
});

describe('tier 2 of the shard boards', () => {
  const four = (sp: Record<string, number> = {}) => {
    const st = newGame();
    st.party = HEROES.map((id) => newHero(id, 27));
    for (const [i, id] of ['shard1', 'shard2', 'shard3', 'shard4'].entries()) {
      addItem(st, id, 1);
      st.party[i].attuned = { id, sp: sp[id] ?? 0 };
    }
    addItem(st, 'shard5', 1);
    st.shardSp = { shard5: sp.shard5 ?? 0 };
    return st;
  };

  it('all five shards have five more nodes, dearer one by one, and a second skill for each hero', () => {
    const seen = new Set<string>();
    for (const id of Object.keys(SHARDS)) {
      const t = TIER2[id];
      expect(t.nodes, id).toHaveLength(5);
      let last = TIER1_SP;
      for (const n of t.nodes) {
        expect(n.sp).toBeGreaterThan(last);
        last = n.sp;
      }
      for (const h of HEROES) {
        const board = tier2For(id, h);
        expect(board).toHaveLength(6);
        expect(board[5]).toBe(HEARTS[h]);
        expect(SKILLS[board[2].skill!], `${id} ${h}`).toBeDefined();
        seen.add(board[2].skill!);
        const art = board[4];
        expect(art.replaces, id).toBe(SHARDS[id].nodes.concat(...HEROES.map((x) => nodesFor(id, x))).find((n) => n.skill === art.replaces)?.skill);
      }
    }
    expect(seen.size).toBe(20);
  });

  it('is shut until the Dawnforge, whatever a shard has saved up', () => {
    const st = four({ shard1: 5000 });
    expect(shardNodes(st.party[0])).toHaveLength(6);
  });

  it('raising the shards starts tier 2 from the end of tier 1, so the new nodes open one by one', () => {
    const st = four({ shard1: 5000, shard2: 300, shard5: 900 });
    raiseShards(st);
    expect(shardSp(st, 'shard1')).toBe(TIER1_SP);
    expect(shardSp(st, 'shard2')).toBe(300);
    expect(shardSp(st, 'shard5')).toBe(TIER1_SP);
    const kael = st.party[0];
    expect(shardNodes(kael)).toHaveLength(6);
    const msgs = gainShardSp(st, TIER2.shard1.nodes[0].sp - TIER1_SP);
    expect(shardNodes(kael)).toHaveLength(7);
    expect(JSON.stringify(msgs)).toContain(TIER2.shard1.nodes[0].name);
    // doing it twice takes nothing away
    raiseShards(st);
    expect(shardSp(st, 'shard1')).toBe(TIER2.shard1.nodes[0].sp);
  });

  it('a full board gives the greater Shard Art in place of the old one', () => {
    const st = four();
    raiseShards(st);
    st.party[0].attuned!.sp = 9999;
    const skills = heroSkills(st.party[0]);
    expect(skills).toContain('daybreak');
    expect(skills).not.toContain('sunburst');
    expect(skills).toContain('pyrecleave');
  });

  it('a hero\'s own node goes with the hero, and needs both the Dawnforge and their quest', () => {
    const st = four();
    const lyra = st.party[1];
    const mag = () => heroStats(lyra).mag;
    const before = mag();
    lyra.heart = true;
    expect(mag()).toBe(before);
    raiseShards(st);
    expect(mag()).toBe(before + 8);
    attune(st, 'shard5', 'lyra');
    expect(shardNodes(lyra).some((n) => n.perk === 'firstSpark')).toBe(true);
  });

  it('every line of the new boards fits the shard card', () => {
    const widest = Math.max(...Object.keys(SHARDS).flatMap((id) => HEROES.flatMap((h) => nodesFor(id, h).map((n) => textWidth(n.desc)))));
    for (const id of Object.keys(SHARDS)) for (const h of HEROES) for (const n of tier2For(id, h)) expect(textWidth(n.desc), `${id} ${h}: ${n.desc}`).toBeLessThanOrEqual(Math.max(widest, 190));
  });
});

describe('the Kiln Isle', () => {
  const walk = (id: string, flags: string[] = []) => {
    const m = MAPS[id];
    const f = new Set(flags);
    return (x: number, y: number) => !cellAt(m, x, y, f).solid && !m.chests.some((c) => c.x === x && c.y === y) && !m.objects?.some((o) => o.x === x && o.y === y && !m.gates?.some((g) => g.x === x && g.y === y));
  };
  const route = (id: string, a: [number, number], b: [number, number], flags: string[] = [], ok = walk(id, flags)) => {
    const m = MAPS[id];
    return findPath({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }, ok, m.rows[0].length, m.rows.length, 20000);
  };
  const isleWarps = MAPS.world.warps.filter((w) => MAPS7[w.to]);

  it('is open sea until the mist parts, and an island of seven places after', () => {
    const sea = new Set<string>();
    const land = new Set(['isle_shown']);
    ISLE.forEach((r, y) => {
      expect(r).toHaveLength(ISLE[0].length);
      [...r].forEach((ch, x) => {
        expect(cellAt(MAPS.world, ISLE_AT.x + x, ISLE_AT.y + y, sea).base, `${x},${y}`).toBe('water');
        expect(cellAt(MAPS.world, ISLE_AT.x + x, ISLE_AT.y + y, land).base === 'water').toBe(ch === '~');
      });
    });
    expect(isleWarps).toHaveLength(7);
  });

  it('is an island: the ship can sail round it, land, and every place on it can be walked to', () => {
    const flags = ['isle_shown'];
    const f = new Set(flags);
    const seaAt = (x: number, y: number) => cellAt(MAPS.world, x, y, f).base === 'water';
    const W = MAPS.world.rows[0].length;
    const H = MAPS.world.rows.length;
    // from the water off Port Wyn to where Cullet's ferrywoman brings the ship
    const mooring = { x: ISLE_AT.x + 10, y: ISLE_AT.y + 12 };
    expect(seaAt(mooring.x, mooring.y)).toBe(true);
    expect(findPath({ x: 46, y: 14 }, mooring, (x, y) => x >= 0 && y >= 0 && x < W && y < H && seaAt(x, y), W, H, 20000)).not.toBeNull();
    const beach: [number, number] = [mooring.x, mooring.y - 1];
    for (const w of isleWarps) expect(route('world', beach, [w.x, w.y], flags), w.to).not.toBeNull();
    // and it touches no other land
    expect(route('world', beach, [39, 16], [...flags, 'pass_open', 'duskroad_open', 'bridge_fixed'])).toBeNull();
  });

  it('every place lets the party out below its entrance, never where walking on goes back in', () => {
    for (const w of isleWarps) {
      const e = MAPS[w.to].exit!;
      expect([e.to, e.tx, e.ty], w.to).toEqual(['world', w.x, w.y + 1]);
      for (const dx of [-1, 1]) expect(MAPS.world.warps.some((v) => v.x === e.tx + dx && v.y === e.ty)).toBe(false);
    }
    // stairs drop you beside the stairs you came by, not on them
    for (const m of Object.values(MAPS7)) for (const w of m.warps) expect(MAPS[w.to].warps.some((v) => v.x === w.tx && v.y === w.ty), `${m.id} to ${w.to}`).toBe(false);
  });

  it('shut doors say why, and never leave a door that neither opens nor speaks', () => {
    for (const w of isleWarps) {
      if (w.showIf === 'isle_shown') continue;
      const t = MAPS.world.triggers.find((x) => x.x === w.x && x.y === w.y)!;
      expect(t.unless).toBe(w.showIf);
      expect(t.if).toBe('isle_shown');
    }
  });

  it('every dungeon has a campfire to rest at, and Cullet has an inn instead', () => {
    for (const id of ['slag1', 'slag3', 'forge1', 'forge2', 'forge3', 'forge4', 'mirror1', 'mirror3', 'isle_crater', 'isle_quiet', 'isle_cove']) {
      expect(MAPS[id].objects?.some((o) => o.script === 'campfire'), id).toBe(true);
      expect(canCampRest(id), id).toBe(true);
    }
    expect(canCampRest('cullet')).toBe(false);
  });

  it('Cullet: every door and everyone can be reached', () => {
    for (const w of MAPS.cullet.warps) expect(route('cullet', [12, 16], [w.x, w.y]), w.to).not.toBeNull();
    for (const n of MAPS.cullet.npcs) expect(route('cullet', [12, 16], [n.x, n.y]), n.id).not.toBeNull();
    expect(TOWNS.some((t) => t.id === 'cullet')).toBe(true);
    const st = newGame();
    st.party = HEROES.map((id) => newHero(id, 25));
    expect(teleportBlock(st, MAPS.cu_inn)).toBe('');
  });

  it('Slagdeep: each channel in turn stands between the party and the First Hearth', () => {
    expect(route('slag1', [12, 12], [4, 4])).toBeNull();
    expect(route('slag1', [12, 12], [4, 4], ['slag_a'])).not.toBeNull();
    expect(route('slag2', [4, 4], [22, 4])).toBeNull();
    expect(route('slag2', [4, 4], [22, 4], ['slag_b'])).not.toBeNull();
    expect(route('slag2', [4, 4], [4, 11], ['slag_b'])).toBeNull();
    expect(route('slag2', [4, 4], [4, 11], ['slag_b', 'slag_c'])).not.toBeNull();
  });

  it('the Dawnforge: both bellows, the twins and the lens each hold a gate', () => {
    expect(route('forge1', [12, 11], [13, 3])).toBeNull();
    expect(route('forge1', [12, 11], [13, 3], ['bellows_open'])).not.toBeNull();
    expect(route('forge2', [4, 4], [22, 3])).toBeNull();
    expect(route('forge2', [4, 4], [22, 3], ['beat_twins'])).not.toBeNull();
    expect(route('forge3', [4, 10], [12, 2])).toBeNull();
    expect(route('forge3', [4, 10], [12, 2], ['lens_open'])).not.toBeNull();
    expect(route('mirror1', [12, 11], [5, 3])).toBeNull();
    expect(route('mirror1', [12, 11], [5, 3], ['oath_quest'])).not.toBeNull();
  });

  it('no boss can be walked past', () => {
    for (const [id, from, to] of [['slag3', [10, 8], [10, 3]], ['forge4', [10, 8], [10, 3]], ['mirror3', [10, 8], [10, 3]], ['isle_quiet', [9, 10], [9, 4]], ['isle_hold', [9, 8], [9, 4]], ['forge2', [4, 4], [17, 4]]] as [string, [number, number], [number, number]][]) {
      const m = MAPS[id];
      const ok = walk(id);
      const line = new Set(m.triggers.map((t) => `${t.x},${t.y}`));
      expect(route(id, from, to), id).not.toBeNull();
      expect(route(id, from, to, [], (x, y) => ok(x, y) && !line.has(`${x},${y}`)), id).toBeNull();
    }
  });

  it('Blackwater Cove can be crossed unseen, but not by walking straight up the beach', () => {
    const m = MAPS.isle_cove;
    const ok = walk('isle_cove');
    const guards = new Set(m.npcs.map((n) => `${n.x},${n.y}`));
    const lit = new Set(m.triggers.map((t) => `${t.x},${t.y}`));
    const step = (x: number, y: number) => ok(x, y) && !guards.has(`${x},${y}`);
    const dark = route('isle_cove', [12, 12], [12, 2], [], (x, y) => step(x, y) && !lit.has(`${x},${y}`));
    const straight = route('isle_cove', [12, 12], [12, 2], [], step);
    expect(dark).not.toBeNull();
    expect(straight!.length).toBeLessThan(dark!.length);
    expect(straight!.some((p) => lit.has(`${p.x},${p.y}`))).toBe(true);
    // the lanterns are where the watchmen look: every lit tile is in line with one of them
    for (const t of m.triggers) {
      const seer = m.npcs.some((n) => n.y === t.y && (n.dir === 'left' ? t.x < n.x : t.x > n.x));
      expect(seer, `${t.x},${t.y}`).toBe(true);
    }
  });

  it('each bounty is on Cullet\'s board and stands somewhere on the island', () => {
    const npcs = Object.values(MAPS).flatMap((m) => m.npcs);
    for (const b of BOUNTIES7) {
      expect(TROOPS[b.troop]).toBeDefined();
      expect(ITEMS[b.item]).toBeDefined();
      expect(npcs.find((n) => n.showIf === `bounty:${b.id}`), b.id).toBeDefined();
    }
  });

  it('every new troop is used somewhere', () => {
    const zones = new Set(Object.values(MAPS).flatMap((m) => m.zones ?? []).flatMap((z) => z.troops));
    const scripts = Object.values(CH7).map(String).join() + BOUNTIES7.map((b) => b.troop).join() + 'mirror_wake';
    for (const t of Object.keys(TROOPS7)) expect(zones.has(t) || scripts.includes(t), t).toBe(true);
  });
});

/** A stand-in for the game scene: records what the story does; battles go as `fights` says (won by default). */
function ctx(st: GameState, picks: number[] = [], fights: (troop: string) => 'win' | 'lose' | 'escape' = () => 'win') {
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
      return fights(troop);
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


/** The party as chapter 6 leaves it: whole again, two shards, three stolen (their points remembered). */
function reunited(): GameState {
  const st = newGame();
  st.party = HEROES.map((id) => newHero(id, 25));
  st.flags.push('ship_ready', 'long_night', 'ch5_start', 'shards_taken', 'stolen:shard1', 'stolen:shard2', 'beat_sable', 'ysolde_met', 'lantern_met', 'chapter5_done', 'ch6_start', 'reunited');
  st.shardSp = { shard1: 700, shard2: 520, shard3: 410 };
  for (const [id, h] of [['shard4', 'kael'], ['shard5', 'lyra']] as const) {
    addItem(st, id, 1);
    attune(st, id, h);
    st.party.find((x) => x.id === h)!.attuned!.sp = 260;
  }
  st.map = 'lantern_hall';
  return st;
}

describe('chapter 7 story', () => {
  it('chapter 6 runs straight into it', async () => {
    const st = reunited();
    const { c } = ctx(st);
    await SCRIPTS.ch6Reunion(c);
    expect(CH7_OPEN).toBe(true);
    expect(hasFlag(st, 'chapter6_done') && hasFlag(st, 'ch7_start') && hasFlag(st, 'isle_shown')).toBe(true);
  });

  it('Ysolde starts it for a save that had already finished chapter 6, once', async () => {
    const st = reunited();
    st.flags.push('chapter6_done');
    const { c, log } = ctx(st);
    await SCRIPTS.ysolde(c);
    expect(hasFlag(st, 'isle_shown')).toBe(true);
    log.length = 0;
    await SCRIPTS.ysolde(c);
    expect(log.join()).toMatch(/north-east/);
  });

  it('does not touch a save in the middle of chapter 6: Ysolde and the split pairs carry on as they were', async () => {
    const st = reunited();
    st.flags = st.flags.filter((f) => f !== 'reunited');
    st.flags.push('split');
    splitParty(st, NORTH_PAIR, SOUTH_START);
    const saved = JSON.parse(JSON.stringify(st)) as GameState;
    const { c } = ctx(saved);
    await SCRIPTS.ysolde(c);
    expect(hasFlag(saved, 'ch7_start')).toBe(false);
    expect(saved.party.map((h) => h.id)).toEqual(['kael', 'tobin']);
    expect(saved.party.some((h) => h.tier2 || h.heart)).toBe(false);
    expect(shardNodes(saved.party[0]).length).toBeGreaterThan(0);
  });

  it('runs from the mist to the Dawnforge', async () => {
    const st = reunited();
    st.flags.push('chapter6_done');
    const { c, log } = ctx(st);
    const run = async (...ids: string[]) => {
      for (const id of ids) await SCRIPTS[id](c);
    };
    await run('ysolde', 'culletArrive', 'ansa');
    expect(hasFlag(st, 'met_ansa')).toBe(true);
    await run('ansa'); // nothing to recast yet
    expect(hasFlag(st, 'reforged')).toBe(false);
    await run('slagEnter', 'slagLeverA', 'slagLeverB', 'slagLeverC', 'firstHearth');
    expect(st.inv.firstflame ?? 0).toBe(0);
    await run('slagfather', 'firstHearth', 'ansa');
    expect(hasFlag(st, 'reforged')).toBe(true);
    expect(ownedShards(st)).toEqual(['shard1', 'shard2', 'shard3', 'shard4', 'shard5']);
    // what the stolen shards had learned is still theirs, and the two in hand stay where they were
    expect([1, 2, 3].map((n) => shardSp(st, `shard${n}`))).toEqual([700, 520, 410]);
    expect(shardHolder(st, 'shard4')?.id).toBe('kael');
    expect(shardHolder(st, 'shard5')?.id).toBe('lyra');
    expect(st.party.every((h) => h.attuned)).toBe(true);
    await run('forgeEnter', 'bellowsA');
    expect(hasFlag(st, 'bellows_open')).toBe(false);
    await run('bellowsB', 'twins');
    expect(hasFlag(st, 'bellows_open') && hasFlag(st, 'beat_twins')).toBe(true);
    // the mirrors: right, left, up (the menu lists up, left, right)
    const m = ctx(st, [0, 2, 1, 0]);
    await SCRIPTS.mirrorA(m.c); // wrong: something wakes
    expect(m.log).toContain('battle:mirror_wake');
    expect(hasFlag(st, 'mirror_a')).toBe(false);
    await SCRIPTS.mirrorA(m.c);
    await SCRIPTS.mirrorB(m.c);
    expect(hasFlag(st, 'lens_open')).toBe(false);
    await SCRIPTS.mirrorC(m.c);
    expect(hasFlag(st, 'lens_open')).toBe(true);
    await run('dawnforge');
    expect(hasFlag(st, 'shards_tier2')).toBe(false);
    await run('glasswyrm', 'dawnforge');
    expect(log).toContain('battle:boss_glasswyrm');
    expect(hasFlag(st, 'shards_tier2') && hasFlag(st, 'chapter7_done')).toBe(true);
    expect(st.party.every((h) => h.tier2)).toBe(true);
    expect(st.inv.firstflame ?? 0).toBe(0);
    await run('ansa', 'dawnforge');
  });

  it('losing to a boss leaves its flag unset', async () => {
    const st = reunited();
    st.flags.push('cove7_quest', 'met_ansa');
    const { c } = ctx(st, [], () => 'lose');
    for (const [s, f] of [['slagfather', 'beat_slagfather'], ['twins', 'beat_twins'], ['glasswyrm', 'beat_glasswyrm'], ['mirrorqueen', 'beat_mirrorqueen'], ['fallenSpark', 'beat_fallenspark'], ['paleChoir', 'beat_palechoir'], ['nettle', 'beat_nettle'], ['oathglass', 'heart_kael'], ['coveSeen', 'cove_clear']]) {
      await SCRIPTS[s](c);
      expect(hasFlag(st, f), s).toBe(false);
    }
  });

  it('the four hero quests open from Ansa on, and each gives a weapon and that hero\'s gift', async () => {
    const st = reunited();
    const { c, log } = ctx(st);
    const run = async (...ids: string[]) => {
      for (const id of ids) await SCRIPTS[id](c);
    };
    await run('culletSmith', 'cuBoy', 'brannoc', 'ravel');
    expect(questLog(st)).toEqual([]);
    await run('ansa', 'culletSmith', 'cuBoy', 'brannoc', 'ravel');
    expect(questLog(st).map((q) => q.id).sort()).toEqual(['heart_kael', 'heart_lyra', 'heart_tobin', 'heart_vex']);
    await run('oathMirror', 'fallenSpark', 'paleChoir', 'brannoc', 'nettle', 'ravel');
    for (const h of HEROES) expect(hasFlag(st, `heart_${h}`), h).toBe(true);
    expect(st.party.every((h) => h.heart)).toBe(true);
    for (const w of ['aldricsoath', 'firstspark', 'mercy', 'blacksail']) expect(st.inv[w], w).toBe(1);
    expect(questLog(st).every((q) => q.state === 'done')).toBe(true);
    expect(log).toContain('battle:boss_oathglass');
    // done before the Dawnforge, the gifts sleep until it
    expect(shardNodes(st.party[0]).some((n) => n.perk === 'oathkeeper')).toBe(false);
    raiseShards(st);
    expect(shardNodes(st.party[0]).some((n) => n.perk === 'oathkeeper')).toBe(true);
  });

  it('Kael duels alone and the others are back afterwards, win or lose', async () => {
    for (const how of ['win', 'lose'] as const) {
      const st = reunited();
      st.flags.push('met_ansa', 'oath_quest', 'oath_woken');
      const seen: string[][] = [];
      const { c } = ctx(st, [], () => {
        seen.push(st.party.map((h) => h.id));
        return how;
      });
      await SCRIPTS.oathglass(c);
      expect(seen).toEqual([['kael']]);
      expect(st.party.map((h) => h.id)).toEqual(HEROES);
      expect(hasFlag(st, 'heart_kael')).toBe(how === 'win');
    }
  });

  it('getting aboard the Blackwater unseen pays; being seen still lets you through', async () => {
    const gold = async (caught: boolean) => {
      const st = reunited();
      st.flags.push('met_ansa', 'cove7_quest');
      const before = st.gold;
      const { c } = ctx(st);
      if (caught) await SCRIPTS.coveSeen(c);
      await SCRIPTS.nettle(c);
      expect(hasFlag(st, 'cove_clear')).toBe(true);
      return st.gold - before;
    };
    expect(await gold(false)).toBe(5000);
    expect(await gold(true)).toBe(0);
  });

  it('Cullet\'s ferrywoman brings the ship to the island, so nobody is stranded', async () => {
    const st = reunited();
    st.ship = { x: 30, y: 24 };
    await SCRIPTS.cuFerry(ctx(st).c);
    expect(cellAt(MAPS.world, st.ship.x, st.ship.y, new Set(['isle_shown'])).base).toBe('water');
    expect(cellAt(MAPS.world, st.ship.x, st.ship.y - 1, new Set(['isle_shown'])).solid).toBe(false);
  });

  it('a ship moored where the island rises is not left on dry land', async () => {
    const y = ISLE.findIndex((r) => /[^~]/.test(r));
    const x = ISLE[y].search(/[^~]/);
    for (const [ship, moved] of [[{ x: ISLE_AT.x + x, y: ISLE_AT.y + y }, true], [{ x: 30, y: 24 }, false]] as const) {
      const st = reunited();
      st.flags.push('chapter6_done');
      st.ship = { ...ship };
      await SCRIPTS.ysolde(ctx(st).c);
      if (moved) expect(cellAt(MAPS.world, st.ship.x, st.ship.y, new Set(['isle_shown'])).base).toBe('water');
      else expect(st.ship).toEqual(ship);
    }
  });

  it('there are new campfire talks for the pairs chapter 6 kept apart', () => {
    const st = reunited();
    st.flags.push('cullet_met', 'met_ansa', 'reforged', 'heart_kael', 'heart_lyra', 'heart_tobin', 'heart_vex', 'forge_seen');
    for (const p of ['kael-lyra', 'lyra-tobin', 'kael-vex', 'tobin-vex']) st.flags.push(`bond:${p}:1`);
    expect(talksOpen(st).filter((t) => t.rank === 2).map((t) => t.pair.join('-')).sort()).toEqual(['kael-lyra', 'kael-vex', 'lyra-tobin', 'tobin-vex']);
  });
});
