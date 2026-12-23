/** After the end: the lamp by Kael's door (src/game/rematch.ts), its memories of the bosses and what it gives. */
import { describe, expect, it } from 'vitest';
import { BOUNTIES } from '../src/data/bounties';
import { TROOPS } from '../src/data/enemies';
import { MAPS } from '../src/data/maps';
import { MEMORIES, memoryOf, wonAgain } from '../src/data/memories';
import { startBattle, tidePhase, type Memory } from '../src/game/battle';
import { battleSong } from '../src/game/battlesong';
import { SONGS } from '../src/game/audio';
import { mainStory, questLog, QUESTS, undone } from '../src/game/quests';
import { SCRIPTS, type Ctx } from '../src/game/scripts';
import { hasFlag, newGame, newHero, setFlag, type GameState } from '../src/game/state';
import { CH9_HIGH, party7, round7, type Setup } from './sim7';
import { rng } from '../src/engine/pixel';

const ALL = MEMORIES.flat();
const after = (...flags: string[]) => {
  const st = newGame();
  st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, 46));
  st.flags.push('game_clear', 'chapter10_done', ...flags);
  st.map = 'brindle_dawn';
  return st;
};
/** Every quest and bounty done, whatever that takes: the flags are read off the log's own code by letting every flag be set but the ones that mean "missed". */
const everything = () => {
  const st = after();
  const real = st.flags;
  const asked = new Set<string>();
  for (let i = 0; i < 5; i++) {
    st.flags = new Proxy(real, { get: (t, k) => (k === 'includes' ? (f: string) => (asked.add(f), t.includes(f)) : Reflect.get(t, k)) }) as string[];
    undone(st);
    st.flags = real;
    for (const f of asked) if (!real.includes(f)) real.push(f);
  }
  return st;
};

/** picks: the row to choose at each menu, then "close" for good */
function ctx(st: GameState, picks: number[] = [], result: 'win' | 'lose' = 'win') {
  const said: string[] = [];
  const fights: { troop: string; o: { memory: Memory; at: string; music: string; lights?: string[]; loseOk: boolean; noRun: boolean } }[] = [];
  const c = {
    st,
    say: async (t: string) => void said.push(t),
    ask: async () => true,
    choose: async () => picks.shift() ?? -1,
    battle: async (troop: string, o: never) => {
      fights.push({ troop, o });
      st.party[0].hp = 1;
      delete st.inv.potion;
      return result;
    },
  };
  return { said, fights, c: new Proxy(c, { get: (t, k: string) => (t as unknown as Record<string, unknown>)[k] ?? (() => undefined) }) as unknown as Ctx };
}

describe('the memories', () => {
  it('has a row for every boss of the story and its side roads, each a fight that exists', () => {
    expect(new Set(ALL.map((r) => r.id)).size).toBe(ALL.length);
    for (const r of ALL) {
      expect(TROOPS[`boss_${r.id}`], r.id).toBeDefined();
      expect(MAPS[r.map], r.map).toBeDefined();
    }
    const missing = Object.keys(TROOPS).filter((t) => t.startsWith('boss_') && !ALL.some((r) => `boss_${r.id}` === t));
    // lost on purpose, a duel or test for one hero, or the first half of the last battle
    expect(missing).toMatchInlineSnapshot(`
      [
        "boss_morvane",
        "boss_wyrm",
        "boss_morvane_gate",
        "boss_umbralwyrm",
        "boss_oathglass",
      ]
    `);
  });

  it('knows a boss by a flag that the story really sets', async () => {
    const fs = await import('node:fs');
    const code = fs.readdirSync('src/game').filter((f) => f.endsWith('.ts') && f !== 'rematch.ts').map((f) => fs.readFileSync(`src/game/${f}`, 'utf8')).join('\n');
    for (const r of ALL) expect(code.includes(`'${r.beat}'`), r.beat).toBe(true);
  });

  it('gives no gold, finds or theft, and fits the party it meets', () => {
    const st = after();
    for (const r of ALL) {
      const b = startBattle(st, `boss_${r.id}`, rng(1), { memory: memoryOf(st, r) });
      const was = startBattle(st, `boss_${r.id}`, rng(1));
      expect(b.boss, r.id).toBe(true);
      for (const [i, u] of b.enemies.entries()) {
        expect([u.enemy!.gold, u.enemy!.drop, u.enemy!.steal], r.id).toEqual([0, undefined, undefined]);
        expect(u.mhp, r.id).toBeGreaterThanOrEqual(was.enemies[i].mhp);
      }
    }
    const low = after();
    low.party.forEach((h) => (h.level = 40));
    expect(memoryOf(low, ALL[0]).hp).toBeLessThan(memoryOf(st, ALL[0]).hp);
  });

  const DREAM = [...CH9_HIGH, 'vigilblade', 'lampstaff', 'watchmace', 'thresholdknife', 'vigilplate', 'vigilrobe', 'vigilcoat', 'ribleather', 'starwoven', 'firstlight', 'morningstaff', 'lullstone', 'lastlaugh'];
  const LATE: Setup = { level: 46, gear: DREAM, tier2: true, heart: true, shards: { kael: ['shard1', 8000], lyra: ['shard3', 8000], tobin: ['shard5', 8000], vex: ['shard2', 8000] } };
  it('are worth fighting at level 46: won with care, but not in a hurry and not unhurt', { timeout: 120_000 }, () => {
    for (const [n, list] of MEMORIES.entries())
      for (const r of list) {
        let wins = 0;
        let rounds = 0;
        let worst = 0;
        const N = 20;
        for (let seed = 1; seed <= N; seed++) {
          const st = party7(LATE);
          const b = startBattle(st, `boss_${r.id}`, rng(seed), { tide: n < 4 || r.id === 'wyrmunbound' ? 0 : -60, memory: memoryOf(st, r) });
          let low = 1;
          let t = 0;
          while (!b.over && t++ < 60) {
            round7(b, st, LATE);
            low = Math.min(low, b.heroes.reduce((s, h) => s + h.hp / h.mhp, 0) / 4);
          }
          if (b.over === 'win') wins++;
          rounds += t / N;
          worst += low / N;
        }
        // (this player picks no targets: the First Four and the Silver Four punish that, as they should)
        expect(wins, r.id).toBeGreaterThanOrEqual(9);
        expect(rounds, r.id).toBeGreaterThan(5);
        expect(rounds, r.id).toBeLessThan(24);
        expect(worst, r.id).toBeLessThan(0.72);
      }
  });
});

describe('the lamp', () => {
  it('only hangs there until the story is over, and then speaks up', async () => {
    const st = after();
    st.flags = [];
    await SCRIPTS.hookLamp(ctx(st).c);
    expect(st.flags).toEqual([]);
    const done = after();
    expect(mainStory(done).place).toMatch(/Kael/);
    await SCRIPTS.hookLamp(ctx(done).c);
    expect(hasFlag(done, 'lamp_seen')).toBe(true);
    expect(mainStory(done).place).not.toMatch(/Kael/);
    expect(MAPS.brindle_dawn.objects!.some((o) => o.script === 'hookLamp')).toBe(true);
    expect([...MAPS.brindle_dawn.rows[5]][8]).toBe('¤');
    expect([...MAPS.brindle_vigil.rows[5]][8]).not.toBe('¤');
  });

  it('fights a boss again and costs nothing, won or lost', async () => {
    for (const result of ['win', 'lose'] as const) {
      const st = after('lamp_seen', 'beat_mossback');
      st.inv.potion = 3;
      const { c, fights } = ctx(st, [0, 0, 0], result);
      await SCRIPTS.hookLamp(c);
      expect(fights[0]).toMatchObject({ troop: 'boss_mossback', o: { at: 'cave2', loseOk: true, noRun: true } });
      expect(st.inv.potion).toBe(3);
      expect(st.party[0].hp).toBeGreaterThan(1);
      expect(wonAgain(st, ALL[0])).toBe(result === 'win');
      expect(hasFlag(st, 'mem_ch:1')).toBe(result === 'win');
    }
  });

  it('will not show somebody the party never beat', async () => {
    const { c, fights } = ctx(after('lamp_seen'), [0, 0, 0, -1]);
    await SCRIPTS.hookLamp(c);
    expect(fights).toEqual([]);
  });

  it('pays once for each chapter and once for them all', async () => {
    const st = after('lamp_seen', ...ALL.map((r) => r.beat));
    const count = () => ['sunseed', 'emberseed', 'stoneseed'].reduce((s, i) => s + (st.inv[i] ?? 0), 0);
    for (let twice = 0; twice < 2; twice++)
      for (const [n, list] of MEMORIES.entries()) for (const [k] of list.entries()) await SCRIPTS.hookLamp(ctx(st, [0, n, k]).c);
    expect(count()).toBe(MEMORIES.length);
    expect(st.inv.starrod).toBe(1);
  });

  it('lists what is left, and gives Dawnbringer when nothing is', async () => {
    const st = after('lamp_seen');
    expect(undone(st).length).toBe(QUESTS.filter((q) => !q.closed?.(st)).length + BOUNTIES.length);
    for (const q of undone(st)) expect(q.from.length, q.title).toBeGreaterThan(3);
    const { c, said } = ctx(st, [1, 0]);
    await SCRIPTS.hookLamp(c);
    expect(said.at(-1)).toContain('Where to ask');
    expect(st.inv.dawnsword).toBeUndefined();

    const full = everything();
    expect(undone(full)).toEqual([]);
    full.flags = full.flags.filter((f) => f !== 'last_light');
    for (let i = 0; i < 2; i++) await SCRIPTS.hookLamp(ctx(full).c);
    expect(full.inv.dawnsword).toBe(1);
    expect(questLog(full).find((e) => e.title === 'Every Last Light')?.state).toBe('done');
  });
});

describe('Dawnbringer', () => {
  it('keeps the Tide out of Dusk while its bearer stands', () => {
    const st = after();
    setFlag(st, 'last_light');
    expect(tidePhase(startBattle(st, 'boss_shadow', rng(1), { tide: -60 }).tide)).toBe('dusk');
    st.party[0].equip.weapon = 'dawnsword';
    const b = startBattle(st, 'boss_shadow', rng(1), { tide: -60 });
    expect(tidePhase(b.tide)).not.toBe('dusk');
    b.heroes[1].hp = 1; // (somebody else may fall: only its bearer counts)
    expect(b.heroes[0].perks).toContain('everlight');
  });
});

describe('battle music', () => {
  it('plays a song that exists for every boss and bounty, and keeps one that a scene asks for', () => {
    for (const t of Object.keys(TROOPS)) expect(SONGS[battleSong(t, /^(boss|bounty)_/.test(t))], t).toBeDefined();
    expect(battleSong('boss_mossback', true, 'boss')).toBe('boss');
    expect(battleSong('boss_sable', true, 'boss')).toBe('nightboss');
    expect(battleSong('boss_gloamheart', true, 'boss')).toBe('hunt');
    expect(battleSong('boss_keepermorvane', true, 'lastkeeper')).toBe('lastkeeper');
    expect(battleSong('f1', false)).toBe('battle');
  });
});
