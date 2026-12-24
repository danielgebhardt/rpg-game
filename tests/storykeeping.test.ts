import { describe, expect, it } from 'vitest';
import { TALKS, talkLines } from '../src/data/bonds';
import { BOUNTIES } from '../src/data/bounties';
import { VISITORS } from '../src/data/built';
import { MAPS, arrivalScript, type MapDef } from '../src/data/maps';
import { ERAS } from '../src/game/eras';
import { LOST_MAPS, leftBehind } from '../src/game/later';
import { nightRedirect } from '../src/game/night';
import { PROJECTS } from '../src/game/projects';
import { helped, mainStory, questLog } from '../src/game/quests';
import { storySteps } from '../src/game/mainstory';
import { SCRIPTS, SCRIPT_SETS, type Ctx } from '../src/game/scripts';
import { cellAt } from '../src/world/legend';
import { hasFlag, newGame, newHero, setFlag, type GameState } from '../src/game/state';

const withFlags = (...flags: string[]) => {
  const st = newGame();
  st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, 30));
  for (const f of flags) setFlag(st, f);
  return st;
};
/** plays a script with every question answered yes and every battle won, and gives back what was said */
async function play(script: string, st: GameState, answers: Record<string, unknown> = {}) {
  const said: string[] = [];
  const warps: string[] = [];
  const c = new Proxy(
    { st, say: async (t: string, who?: string) => void said.push(`${who ?? ''}: ${t}`), ask: async () => true, battle: async () => 'win', choose: async () => -1, warp: async (m: string) => void warps.push(m), ...answers } as Record<string, unknown>,
    { get: (o, k: string) => o[k] ?? (() => undefined) },
  ) as unknown as Ctx;
  await SCRIPTS[script](c);
  return { said, all: said.join('\n'), warps };
}

/** The main story's flags in the order they are set, each with a side quest or two done or not done. */
const ORDER = storySteps().map(([f]) => f);
const EXTRA = ['long_night', 'lantern_met', 'siege_seen', 'ch5_start', 'ch6_start', 'ch7_start', 'ch8_start', 'ch9_start', 'ch10_start', 'long_night_over'];
const SIDE = ['grotto_reward', 'corin_home', 'heart_vex', 'glass_reward', 'cm_bell', 'wick_found', 'wick_reward', 'freed_prisoners', 'pim_found', 'pim_reward', 'morvane_home', 'grotto_quest'];

describe('scripts', () => {
  it('no two chapters use the same script name', () => {
    const seen = new Map<string, string>();
    for (const [set, scripts] of Object.entries(SCRIPT_SETS))
      for (const id of Object.keys(scripts)) {
        expect(seen.get(id), `${id} is in ${seen.get(id)} and ${set}`).toBeUndefined();
        seen.set(id, set);
      }
  });

  it('no chapter imports more than types from scripts.ts (a loop can drop a chapter from a build)', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    for (const f of readdirSync('src/game').filter((f) => f.endsWith('.ts')))
      expect(/^import (?!type)[^;]*from '\.\/scripts';/m.test(readFileSync(`src/game/${f}`, 'utf8')), f).toBe(false);
    for (const [set, scripts] of Object.entries(SCRIPT_SETS)) for (const id of Object.keys(scripts)) expect(SCRIPTS[id], `${set} ${id}`).toBeTypeOf('function');
  });

  it('every person, trigger, object and arrival on a map has a script, and so has every night and morning line', () => {
    for (const m of Object.values(MAPS)) {
      const used = [...m.npcs.map((n) => n.talk), ...m.triggers.map((t) => t.script), ...(m.objects ?? []).map((o) => o.script), ...(m.arrive ?? []).map((a) => a.script)];
      for (const s of used) expect(SCRIPTS[s], `${m.id}: ${s}`).toBeTypeOf('function');
    }
    for (const id of Object.keys(ERAS)) expect(SCRIPTS[id], id).toBeTypeOf('function');
  });

  it('flags on maps keep to names, "+" and "!" (hasFlag reads those two)', () => {
    const plain = (f: string) => /^[\w:]+$/.test(f);
    const st = withFlags('a', 'b');
    expect([hasFlag(st, 'a+b'), hasFlag(st, 'a+c'), hasFlag(st, '!c'), hasFlag(st, 'a+!b'), hasFlag(st, 'a+!c')]).toEqual([true, false, true, false, true]);
    for (const m of Object.values(MAPS)) {
      for (const f of m.npcs.flatMap((n) => [n.showIf, n.hideIf]).filter((x): x is string => !!x)) for (const part of f.split('+')) expect(plain(part.replace(/^!/, '')), f).toBe(true);
      // the rest is read as one plain flag
      for (const f of [...(m.gates ?? []).map((g) => g.flag), ...m.warps.map((w) => w.showIf), ...m.triggers.flatMap((t) => [t.unless]), ...(m.arrive ?? []).flatMap((a) => [a.if, a.unless])].filter((x): x is string => !!x)) expect(plain(f), `${m.id} ${f}`).toBe(true);
    }
    for (const f of ORDER) expect(plain(f), f).toBe(true);
  });
});

/** Everybody who can be met in more than one place, by the ids they have on each map. */
const PEOPLE: Record<string, string[]> = {
  maren: ['elder', 'nightMaren', 'marenRest', 'vigil_maren', 'dawn_maren'],
  mother: ['mom', 'nightMom', 'momNight', 'vgMother'],
  pip: ['pip', 'pipNight', 'vigil_pip', 'dawn_pip'],
  nan: ['nan', 'vigil_nan', 'dawn_nan'],
  garrick: ['smith', 'vigil_garrick', 'dawn_garrick'],
  hilde: ['lanternSmith', 'vigil_hilde', 'dawn_hilde'],
  tam: ['tam', 'tamNight', 'vigil_tam', 'dawn_tam'],
  pim: ['pim', 'vigil_pim', 'dawn_pim'],
  weaver: ['weaver', 'weaverNight'],
  farmer: ['farmer', 'brindleFarmer'],
  lamplighter: ['vgSage', 'dawnSage'],
  cook: ['vgCook', 'dawnCook'],
  sailor: ['traveler', 'homeSailor'],
  corin: ['corin', 'corinHome'],
  nell: ['fisher', 'vigil_nell', 'dawn_nell'],
  odile: ['odile', 'vigil_odile', 'dawn_odile'],
  bram: ['bram', 'vigil_bram', 'dawn_bram'],
  marra: ['marra', 'llMarra', 'vigil_marra', 'dawn_marra'],
  reeve: ['reeve', 'llReeve', 'vigil_reeve', 'dawn_reeve'],
  gullAgent: ['gull', 'gullagent'],
  ysolde: ['ysolde', 'llYsolde', 'vigil_ysolde', 'dawn_ysolde'],
  wick: ['wick', 'wickHome', 'vigil_wick', 'dawn_wick'],
  oakes: ['prisoners', 'millerInn', 'vigil_freed', 'dawn_freed'],
  thane: ['thane', 'vigil_thane', 'dawn_thane'],
  pell: ['pell', 'vigil_pell', 'dawn_pell'],
  ansa: ['ansa', 'llAnsa', 'vigil_ansa', 'dawn_ansa'],
  ravel: ['ravel', 'vigil_ravel', 'dawn_ravel'],
  ansel: ['ansel', 'llAnsel'],
  hesper: ['hesper', 'vigil_hesper', 'dawn_hesper'],
  orla: ['mason', 'vigil_orla', 'dawn_orla'],
  sable: ['llSable', 'vigil_sable', 'dawn_sable'],
  morvane: ['llMorvane', 'vigil_morvane', 'dawn_morvane'],
};
/** Brindle is four sets of maps, and only one of them can be walked into at a time. */
const BRINDLES: Record<string, string[]> = {
  brindle: ['brindle', 'kael_house', 'elder_house', 'inn', 'shop'],
  brindle_siege: ['brindle_siege', 'siege_elder'],
  brindle_vigil: ['brindle_vigil', 'vg_home', 'vg_elder', 'vg_inn', 'vg_shop'],
  brindle_dawn: ['brindle_dawn', 'kael_house', 'elder_house', 'inn', 'shop'],
};
/** Places nobody can get to before a point in the story. */
const OPENS: Record<string, string> = { greyfen: 'met_greyfen', 'lantern(rest|_)|siege\\d': 'lantern_met', 'lastlight|ll_': 'chapter8_done' };
const shut = (st: GameState, m: MapDef) => {
  const now = nightRedirect(st, 'brindle') ?? 'brindle';
  if (Object.values(BRINDLES).some((l) => l.includes(m.id)) && !BRINDLES[now].includes(m.id)) return true;
  const opens = Object.entries(OPENS).find(([re]) => new RegExp(`^(${re})`).test(m.id));
  return !!opens && !hasFlag(st, opens[1]);
};
const there = (st: GameState, n: { showIf?: string; hideIf?: string }) => (!n.showIf || hasFlag(st, n.showIf)) && !(n.hideIf && hasFlag(st, n.hideIf));

describe('people', () => {
  const states: { name: string; st: GameState }[] = [];
  for (const side of [[], SIDE, SIDE.slice(0, 6), SIDE.slice(6)])
    for (let i = 0; i <= ORDER.length; i++) {
      const flags = ORDER.slice(0, i);
      // the flags that begin a chapter come with the end of the one before it
      const ch = (n: number) => flags.includes(`chapter${n}_done`);
      if (flags.includes('ch5_start')) flags.push('long_night');
      for (const n of [5, 6, 7, 8, 9]) if (ch(n)) flags.push(`ch${n + 1}_start`);
      const late = flags.includes('beat_wyrm') ? ['long_night_over'] : [];
      if (ch(10)) late.push('game_clear');
      states.push({ name: `${ORDER[i - 1]} + ${side.length}`, st: withFlags(...flags, ...late, ...side) });
    }

  it('the table names real people', () => {
    const ids = new Set(Object.values(MAPS).flatMap((m) => m.npcs.map((n) => n.id)));
    for (const list of Object.values(PEOPLE)) for (const id of list) expect(ids.has(id), id).toBe(true);
  });

  it('nobody stands in two places at once', () => {
    const wrong = new Set<string>();
    const who = new Map(Object.entries(PEOPLE).flatMap(([w, ids]) => ids.map((id) => [id, w] as const)));
    const maps = Object.values(MAPS).map((m) => ({ m, known: m.npcs.filter((n) => who.has(n.id)) })).filter(({ known }) => known.length);
    for (const { name, st } of states) {
      const at = new Map<string, string[]>();
      for (const { m, known } of maps)
        if (!shut(st, m)) for (const n of known) if (there(st, n)) at.set(who.get(n.id)!, [...(at.get(who.get(n.id)!) ?? []), m.id]);
      for (const [w, places] of at) if (places.length > 1) wrong.add(`${w} at ${places.join(' and ')} (after ${name})`);
    }
    expect([...wrong]).toEqual([]);
  });

  it('no home, chapel or hall stands empty because its owner went to the camp or to Brindle', () => {
    for (const id of ['wyn_chapel', 'harbour_house', 'cinder_hall', 'greyfen_hall', 'lantern_hall', 'hw_hall', 'tw_hall', 'cu_forge', 'cm_house', 'll_command', 'll_forge'])
      for (const { name, st } of states.filter(({ st }) => hasFlag(st, 'chapter7_done'))) expect(MAPS[id].npcs.some((n) => there(st, n)), `${id} after ${name}`).toBe(true);
  });

  it('Port Wyn chapel heals for the whole game', async () => {
    for (const flags of [['met_odile', 'chapter2_done'], ['chapter5_done', 'long_night', 'met_odile', 'chapter2_done'], ['ch10_start', 'long_night'], ['ch10_start', 'long_night_over']]) {
      const st = withFlags(...flags);
      st.party[0].hp = 1;
      await play(hasFlag(st, 'ch10_start') ? 'stand:novice' : 'odile', st);
      expect(st.party[0].hp, flags.join()).toBeGreaterThan(1);
    }
  });
});

describe('the main story line', () => {
  it('says something short for every step, and stops at the end', () => {
    for (let i = 0; i <= ORDER.length; i++) {
      const s = mainStory(withFlags(...ORDER.slice(0, i)));
      expect(s.step.length).toBeGreaterThan(10);
      expect(s.step.length, s.step).toBeLessThan(66); // two lines in the 2D menu
      expect(s.place.length).toBeGreaterThan(3);
      expect(s.place.length, s.place).toBeLessThan(50);
    }
    expect(mainStory(withFlags(...ORDER)).step).toMatch(/story is told/);
  });
  it('knows flags the game really sets', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    const src = readdirSync('src/game').filter((f) => f.startsWith('scripts')).map((f) => readFileSync(`src/game/${f}`, 'utf8')).join('\n');
    for (const f of ORDER) expect(src.includes(`'${f}'`), f).toBe(true);
  });
});

describe('the quest log and the boards give clues, never the answer', () => {
  const ANSWER = /\b(defend|guard up|purify|antidote|weak|weakness|resists?|(use|with|cast|fears?|hates?) (fire|ice|lightning|thunder|holy|light)|(fire|ice|lightning|holy light) (stops|hurts|melts|breaks)|don't (swing|cast)|break (it|his|her) \w+ before)\b/i;
  it('bounty notices', () => {
    for (const b of BOUNTIES) expect(ANSWER.test(b.blurb), b.blurb).toBe(false);
  });
  it('every step of every quest', () => {
    const flags = [...new Set([...ORDER, ...EXTRA, ...SIDE, 'barrow_quest', 'cove_quest', 'wick_quest', 'lighthouse_quest', 'moonwell_seen', 'chapel_quest', 'wreck_quest', 'oath_quest', 'oath_woken', 'spark_quest', 'quiet_quest', 'cove7_quest', 'mason_quest', 'glass_quest', 'cat_quest', 'keepers_quest', 'scouts_quest', 'rider_quest', 'well_quest', 'deep_rumour', 'queen_rumour', 'supper_asked', 'oil_asked', 'pim_quest'])];
    for (let n = 1; n <= flags.length; n++) for (const list of [flags.slice(0, n), flags.slice(-n), [flags[n - 1]]]) for (const e of questLog(withFlags(...list))) expect(ANSWER.test(`${e.step} ${e.from}`), e.step).toBe(false);
  });
  it('nothing optional in chapter 10 stays open for ever', () => {
    const st = withFlags(...ORDER, 'ch10_start', 'long_night_over', 'supper_asked', 'oil_asked', 'vg_supper', 'pim_quest', 'beat_neighbour', 'pim_found', 'pim_reward');
    expect(questLog(st).filter((e) => e.state === 'open').map((e) => e.id)).toEqual([]);
  });
});

describe('scenes that must not be missed', () => {
  it('leaving the Elder\'s house in the siege always meets Sable and Morvane', () => {
    const st = withFlags('siege_seen', 'night_maren');
    expect(arrivalScript(MAPS.brindle_siege, st.flags)).toBe('sableStrike');
    setFlag(st, 'shards_taken');
    expect(arrivalScript(MAPS.brindle_siege, st.flags)).not.toBe('sableStrike');
  });
  it('the east lane is shut until then', async () => {
    const { warps, said } = await play('siegeEast', withFlags('siege_seen'));
    expect(said.length).toBe(1);
    expect(warps).toEqual(['brindle_siege']);
  });
  it('an old save that walked past it is caught up with at Lanternrest, and one that finished the chapter is not', async () => {
    const st = withFlags('lantern_met', 'shard1');
    expect(arrivalScript(MAPS.lanternrest, st.flags)).toBe('lateTheft');
    await play('lateTheft', st);
    expect(hasFlag(st, 'shards_taken')).toBe(true);
    const done = withFlags('lantern_met', 'chapter5_done');
    await play('lateTheft', done);
    expect(hasFlag(done, 'shards_taken')).toBe(false);
  });
  it('Tam\'s sister can still be handed in, and asked after, in the morning', async () => {
    const st = withFlags('ch10_start', 'oldwell_open', 'long_night_over', 'pim_quest', 'beat_neighbour', 'pim_found');
    await play('dawn:tam', st);
    expect(hasFlag(st, 'pim_reward')).toBe(true);
    const late = withFlags('ch10_start', 'oldwell_open', 'long_night_over');
    await play('dawn:tam', late);
    expect(hasFlag(late, 'pim_quest')).toBe(true);
  });
});

describe('things left in a Brindle that is gone', () => {
  it('are handed over once, all of them', async () => {
    const st = withFlags('beat_sable', 'long_night_over');
    const all = Object.values(LOST_MAPS).flat().flatMap((m) => MAPS[m].chests);
    expect(all.length).toBeGreaterThan(4);
    const gold = st.gold;
    await play('dawnSage', st);
    for (const ch of all) expect(hasFlag(st, `chest:${ch.id}`), ch.id).toBe(true);
    expect(st.gold).toBe(gold + all.reduce((n, ch) => n + (ch.gold ?? 0), 0));
    for (const ch of all.filter((x) => x.item)) expect(st.inv[ch.item!], ch.item).toBeGreaterThanOrEqual(ch.count ?? 1);
    expect(leftBehind(st, ['day', 'siege', 'vigil'])).toEqual({ chests: [], squad: false });
    const before = JSON.stringify(st);
    await play('dawnSage', st);
    expect(JSON.stringify(st)).toBe(before);
  });
});

describe('campfire talks held late', () => {
  it('fit what the party knows by then', () => {
    const variants = TALKS.filter((t) => t.or?.length);
    expect(variants.length).toBeGreaterThanOrEqual(3);
    for (const t of variants) for (const v of t.or!) {
      const st = withFlags(...v.when.split('+').filter((x) => !x.startsWith('!')));
      expect(v.lines.length).toBeGreaterThan(3);
      expect(t.or!.some((o) => o.lines === talkLines(st, t)), t.title).toBe(true);
    }
  });
});

describe('what people say once things have changed', () => {
  it('the Elder asks for the Ember Shard before the pass opens, and the next step stays on it in old saves', async () => {
    const st = withFlags('met_elder', 'beat_mossback');
    expect((await play('elder', st)).all).toMatch(/stone/);
    expect(hasFlag(st, 'pass_open')).toBe(false);
    setFlag(st, 'shard1');
    await play('elder', st);
    expect(hasFlag(st, 'pass_open')).toBe(true);
    const old = withFlags('met_elder', 'beat_mossback', 'pass_open', 'met_odile');
    expect(mainStory(old).place).toMatch(/Mosslight/);
    await play('crystal1', old);
    expect(old.inv.shard1).toBe(1);
    expect(mainStory(old).place).not.toMatch(/Mosslight/);
  });
  it('a shard never picked up is not handed out twice', async () => {
    const st = withFlags('beat_mossback', 'pass_open', 'shards_taken', 'reforged');
    st.inv.shard1 = 1;
    await play('crystal1', st);
    expect(st.inv.shard1).toBe(1);
    expect(mainStory(withFlags('beat_mossback', 'pass_open', 'shards_taken')).place).not.toMatch(/Mosslight/);
  });
  it('a pair whose shard is found is sent to the other pair', () => {
    const st = withFlags(...ORDER.slice(0, ORDER.indexOf('chapter6_done')), 'frost_found');
    st.away = { party: [] } as unknown as GameState['away'];
    expect(mainStory(st).step).toMatch(/Switch/);
  });
  it('projects and late quests know that the night is over', async () => {
    const DARK = /out there in the dark|see the night out|every night, and|this week|two nights ago|ground froze, and it went down too deep for shovels\.$/m;
    for (const who of ['peatcutter', 'lamplighter', 'hwHunter', 'cuBlower', 'keeperFen', 'dawn:marra', 'dawn:reeve']) {
      const st = withFlags(...ORDER, ...EXTRA, 'queen_rumour');
      st.gold = 90000;
      const { all } = await play(who, st);
      expect(all, who).not.toMatch(DARK);
    }
  });
  it('a paid project has people round it and a word of thanks', async () => {
    for (const p of PROJECTS) expect((await play(p.by, withFlags(p.from, p.flag, 'queen_rumour'))).all, p.title).toContain(p.thanks);
    for (const v of VISITORS) {
      const m = MAPS[v.map];
      expect(m.npcs.find((n) => n.id === `built_${v.id}`)?.showIf).toBe(v.flag);
      expect(cellAt(m, v.x, v.y, new Set([v.flag])).solid, v.id).toBe(false);
      expect((await play(`built:${v.id}`, withFlags('long_night_over'))).all).toContain(v.dawn);
    }
  });
  it('a big moment is said once', async () => {
    for (const [who, from] of [['mom', 'aldric_grave'], ['elder', 'chapter8_done']]) {
      const st = withFlags('met_elder', 'chapter7_done', 'long_night', from);
      const first = (await play(who, st)).said[0];
      const again = (await play(who, st)).said[0];
      expect(first).toMatch(/found him/);
      expect(again).not.toMatch(/found him/);
      expect((await play(who, st)).said[0]).toBe(again);
    }
  });
  it('Lanternrest keeps its forge when Hilde goes home', () => {
    const at = (st: GameState) => MAPS.lantern_smith.npcs.filter((n) => there(st, n)).map((n) => n.id);
    expect(at(withFlags('long_night_over'))).toEqual(['lanternSmith']);
    expect(at(withFlags('long_night_over', 'game_clear'))).toEqual(['stand_hildelad']);
  });
  it('the credits count people, not buildings', () => {
    expect(helped(withFlags('gf_lamps', 'cm_bell', 'vg_supper', 'beat_firstfour'))).toBe(0);
    expect(helped(withFlags('gf_lamps', 'grotto_reward', 'wick_reward'))).toBe(2);
  });
});

describe('dungeon corridors', () => {
  it('no chest shuts off floor behind it that nobody can ever stand on', () => {
    for (const m of Object.values(MAPS)) {
      if (m.kind === 'world') continue;
      const open = new Set((m.gates ?? []).map((g) => g.flag));
      const H = m.rows.length;
      const W = m.rows[0].length;
      const starts = Object.values(MAPS).flatMap((o) => [...o.warps, ...(o.exit ? [o.exit] : [])]).filter((w) => w.to === m.id);
      const flood = (chests: boolean) => {
        const seen = new Set<string>();
        const q: [number, number][] = [];
        const add = (x: number, y: number) => {
          if (x < 0 || y < 0 || x >= W || y >= H || seen.has(`${x},${y}`) || cellAt(m, x, y, open).solid || (chests && m.chests.some((c) => c.x === x && c.y === y))) return;
          seen.add(`${x},${y}`);
          q.push([x, y]);
        };
        for (const s of starts) add(s.tx, s.ty);
        for (let i = 0; i < q.length; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) add(q[i][0] + dx, q[i][1] + dy);
        return seen;
      };
      const reached = flood(true);
      const lost = [...flood(false)].filter((k) => !reached.has(k) && !m.chests.some((c) => `${c.x},${c.y}` === k));
      // (a single tile in a corner behind a chest is no corridor)
      expect(lost.length, `${m.id}: ${lost}`).toBeLessThan(2);
    }
  });
});
