import { describe, expect, it } from 'vitest';
import { newGame, type GameState } from '../src/game/state';
import { questLog, questTag } from '../src/game/quests';
import { BOUNTIES } from '../src/data/bounties';

function withFlags(...flags: string[]): GameState {
  const st = newGame();
  st.flags.push(...flags);
  return st;
}
const entry = (st: GameState, id: string) => questLog(st).find((e) => e.id === id);

describe('quest log', () => {
  it('is empty on a new game', () => {
    expect(questLog(newGame())).toEqual([]);
  });

  it('follows the Gullcliff Grotto quest step by step', () => {
    expect(entry(withFlags('grotto_quest'), 'grotto')?.step).toMatch(/Gullcliff Grotto/);
    expect(entry(withFlags('grotto_quest', 'beat_tidemaw'), 'grotto')?.step).toMatch(/Talk to Corin/);
    const back = entry(withFlags('grotto_quest', 'beat_tidemaw', 'corin_home'), 'grotto')!;
    expect(back.state).toBe('report');
    expect(questTag(back)).toBe('Report');
    expect(entry(withFlags('grotto_quest', 'beat_tidemaw', 'corin_home', 'grotto_reward'), 'grotto')?.state).toBe('done');
  });

  it('knows when the Keeper\'s Lamp is in the bag', () => {
    const st = withFlags('barrow_quest');
    expect(entry(st, 'barrow')?.step).toMatch(/guards it/);
    st.flags.push("beat_warden");
    expect(entry(st, 'barrow')?.step).not.toMatch(/guards it/);
    st.inv.keeperlamp = 1;
    expect(entry(st, 'barrow')?.state).toBe('report');
  });

  it('lists only bounties that were taken, with where to hunt and where to claim', () => {
    const st = withFlags('bounty:saltjaw', 'bounty:gravewing', 'bounty_slain:gravewing', 'bounty:smolder', 'bounty_slain:smolder', 'bounty_paid:smolder');
    const log = questLog(st);
    const ids = log.map((e) => e.id);
    expect(ids).toEqual(['bounty:saltjaw', 'bounty:gravewing', 'bounty:smolder']);
    expect(log[0].step).toMatch(/beach south of Port Wyn/);
    expect(questTag(log[1])).toBe('Claim!');
    expect(log[1].step).toMatch(/Cinder Hamlet/);
    expect(log[2].state).toBe('done');
    expect(ids).not.toContain('bounty:ironjaw');
  });

  it('puts open work before finished work', () => {
    const st = withFlags('grotto_quest', 'corin_home', 'grotto_reward', 'cove_quest', 'bounty:thornmaw');
    const log = questLog(st);
    expect(log.map((e) => e.state)).toEqual(['open', 'open', 'done']);
    expect(log[log.length - 1].id).toBe('grotto');
  });

  it('has a step for every quest at every stage and every bounty board town', () => {
    // every flag the log reads, all at once and one by one, never yields an empty step
    const flags = ['grotto_quest', 'beat_tidemaw', 'corin_home', 'grotto_reward', 'barrow_quest', 'beat_warden', 'barrow_reward', 'cove_quest', 'beat_merrow', 'wick_quest', 'wick_found', 'wick_reward', 'lighthouse_quest', 'beat_drownedkeeper', 'lighthouse_lit', 'lighthouse_reward', 'moonwell_seen', 'beat_hollowqueen', 'moonwell_pearl', 'chapel_quest', 'beat_hoarwraith', 'censer_found', 'wreck_quest', 'beat_gristle', 'gull_reward', 'met_ansa', 'oath_quest', 'oath_woken', 'heart_kael', 'spark_quest', 'heart_lyra', 'quiet_quest', 'beat_palechoir', 'heart_tobin', 'cove7_quest', 'beat_nettle', 'heart_vex', 'mason_quest', 'cm_lamps', 'cm_forge', 'cm_bell', 'glass_quest', 'beat_briarheart', 'rose_found', 'glass_reward', 'cat_quest', 'cat_found', 'cat_reward', 'keepers_quest', 'beat_firstkeeper', 'keepers_done'];
    for (let n = 1; n <= flags.length; n++) {
      for (const e of questLog(withFlags(...flags.slice(0, n)))) {
        expect(e.step.length).toBeGreaterThan(10);
        expect(e.title.length).toBeLessThanOrEqual(24);
      }
    }
    for (const b of BOUNTIES) {
      const e = entry(withFlags(`bounty:${b.id}`, `bounty_slain:${b.id}`), `bounty:${b.id}`)!;
      expect(e.step).not.toMatch(/undefined/);
      expect(e.from).toMatch(/Cinder Hamlet|Greyfen|Lanternrest|Hearthwick|Tidewell|Cullet|Candlemere|Lastlight|Brindle/);
    }
  });
});
