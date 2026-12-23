import { describe, expect, it } from 'vitest';
import { monsterArt } from '../src/art/monsters';
import { ENEMIES, TROOPS } from '../src/data/enemies';
import { runRound, startBattle, type Battle, type Ev } from '../src/game/battle';
import { BOUNTIES10 } from '../src/data/bounties10';
import { BOUNTIES9 } from '../src/data/bounties9';
import { SKILLS, shiftTint } from '../src/data/skills';
import { readMs } from '../src/game/readtime';
import { SCRIPTS, type Ctx } from '../src/game/scripts';
import { newGame, newHero } from '../src/game/state';

/** What a boss's lines say in battle: what it just did, long enough to read, and never how to beat it (hints come before the fight). */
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
  // chapter 8's mechanics (bossmech.ts)
  ...[e.mech, ...(e.phases ?? []).map((p) => p.mech)].flatMap((m) => [m?.ward?.text, m?.regrow?.text, m?.regrow?.stopText, m?.barrier?.text, m?.barrier?.breakText, m?.barrier?.lastText, m?.adapt?.text,
    // and chapter 9's
    m?.bind?.freeText, m?.veil?.dusk.text, m?.veil?.twilight.text, m?.veil?.dawn.text, m?.rewind?.text, m?.rewind?.back, m?.rewind?.jam, m?.struggle?.text, m?.bind?.text, m?.mark?.text, m?.echo?.text]),
  // and chapter 10's
  ...[e.mech, ...(e.phases ?? []).map((p) => p.mech)].flatMap((m) => [m?.eyes?.stare, m?.eyes?.shut, m?.feast?.text, m?.borrow?.text, m?.nightfall?.text, m?.swallow?.text, m?.swallow?.freeText]),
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
          expect(e.long, `${troop}: ${e.text}`).toBeDefined();
          seen.add(e.text);
        }
      }
    }
    expect(seen.size).toBeGreaterThan(20);
  });

  it('say what happens, never what to do about it', () => {
    const advice = /\b(don't|do not|cure|cures|would|hates?|scares?|hurts?|melts?|burns it|weak|resists?|defend|brace|use|hit|strike!|cast|ice|cold|thunder|lightning|holy)\b/i;
    for (const t of lines) expect(advice.test(t), t).toBe(false);
    // nor does the doom countdown
    const { st, b } = fight('boss_palechoir');
    b.heroes[0].status.doom = 3;
    const said = round(b, st).flatMap((e: Ev) => (e.t === 'msg' ? [e.text] : []));
    expect(said).toContain('Kael\'s doom: 2.');
    for (const t of said) expect(advice.test(t), t).toBe(false);
  });
});

/** From Morvane's Shadow on, the lines before a fight are clues to what the foe does; working out the answer is the player's. */
const CLUES_ONLY = new Set(['boss_shadow', 'boss_chainwarden', 'boss_lampeater', 'boss_silver', 'boss_stoppedhour', 'boss_keepermorvane', 'boss_riderblack', 'boss_answerer',
  'boss_thousandeyed', 'boss_kinddream', 'boss_umbralwyrm', 'boss_wyrmunbound', 'boss_firstfour', 'boss_goodneighbour', 'bounty_gulpjaw', 'bounty_tallyman', 'bounty_unlitrider']);
const ANSWER = /\b(guard up|defend|hit it|hitting|swings? at|nobody swings|get used to|holy|lightning|healer|healing|all we have|at once|goes last|bring the dawn|toward the dawn)\b/i;

/** The hints belong just before the fight: every boss with a trick to it gets one there. */
describe('hints before the battle', () => {
  const hints: [string, string, RegExp][] = [
    ['slagfather', 'boss_slagfather', /ice/i],
    ['twins', 'boss_twins', /together/i],
    ['glasswyrm', 'boss_glasswyrm', /quick hits[\s\S]*no spells/i],
    ['mirrorqueen', 'boss_mirrorqueen', /don't swing[\s\S]*don't cast/i],
    ['oathglass', 'boss_oathglass', /defend/i],
    ['fallenSpark', 'boss_fallenspark', /opposite/i],
    ['paleChoir', 'boss_palechoir', /purify/i],
    ['huntMagpie', 'bounty_magpie', /up at the clouds/i],
    ['huntFolly', 'bounty_gaffersfolly', /crack gets longer/i],
    ['huntBellows', 'bounty_oldbellows', /when the thunder rolls/i],
    ['sentinel', 'boss_sentinel', /fire/i],
    ['hoarwraith', 'boss_hoarwraith', /holy light/i],
    ['wray', 'boss_wray', /help home first/i],
    ['duet', 'boss_duet', /both at once/i],
    ['codex', 'boss_codex', /changes with the page/i],
    ['morvaneShadow', 'boss_shadow', /how it's watching us/i],
    ['briarheart', 'boss_briarheart', /fire/i],
    ['firstKeeper', 'boss_firstkeeper', /before the bell tolls/i],
    ['chainwarden', 'boss_chainwarden', /a chain ready/i],
    ['lampeater', 'boss_lampeater', /the darker it gets/i],
    ['silverFour', 'boss_silver', /how calm he is/i],
    ['stoppedHour', 'boss_stoppedhour', /go both ways/i],
    ['lastKeeper', 'boss_keepermorvane', /points his sword[\s\S]*the night comes round him[\s\S]*he will fight it/i],
    ['riderBlack', 'boss_riderblack', /watch the lance/i],
    ['answerer', 'boss_answerer', /only does it with words/i],
    ['thousandEyed', 'boss_thousandeyed', /every one that's open/i],
    ['kindDream', 'boss_kinddream', /nobody yawn/i],
    ['theWyrm', 'boss_umbralwyrm', /touches the bottom/i],
    ['firstFour', 'boss_firstfour', /how still he stands[\s\S]*burning in the witch/i],
    ['goodNeighbour', 'boss_goodneighbour', /five coats[\s\S]*only got one glove/i],
    ['huntGulpjaw', 'bounty_gulpjaw', /don't think it chews/i],
    ['huntTallyman', 'bounty_tallyman', /three little ticks/i],
    ['huntRider', 'bounty_unlitrider', /closing up while/i],
  ];
  for (const [script, troop, hint] of hints)
    it(script, async () => {
      const st = newGame();
      st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, 25));
      st.flags.push('bounty:magpie', 'bounty:gaffersfolly', 'bounty:oldbellows', 'bounty:gulpjaw', 'bounty:tallyman', 'bounty:unlitrider');
      let said = '';
      let before = '';
      const c = new Proxy({ st, say: async (t: string) => void (said += t + '\n'), ask: async (t: string) => ((said += t + '\n'), true), battle: async (t: string) => ((before = `${t}\n${said}`), 'lose') } as Record<string, unknown>, {
        get: (o, k: string) => o[k] ?? (() => undefined),
      }) as unknown as Ctx;
      await SCRIPTS[script](c);
      expect(before.startsWith(troop + '\n'), before).toBe(true);
      expect(before).toMatch(hint);
      if (CLUES_ONLY.has(troop)) expect(before).not.toMatch(ANSWER);
    });
});

/** With no hint in battle, a moved weak spot has to show on the foe itself. */
describe('a foe whose weak spot moves changes colour', () => {
  for (const e of Object.values(ENEMIES)) {
    const phases = (e.phases ?? []).filter((p) => p.weak);
    if (!e.shift && !phases.length) continue;
    it(e.name, () => {
      const colours = [...(e.shift ? e.shift.cycle.map(shiftTint) : [e.tint]), ...phases.map((p) => p.tint)];
      expect(colours.every((c) => c !== undefined)).toBe(true);
      const px = colours.map((c) => monsterArt(e.art, c!).data);
      // every pair of looks differs plainly over at least a quarter of the sprite
      for (let i = 0; i < px.length; i++) for (let j = i + 1; j < px.length; j++) {
        let body = 0;
        let changed = 0;
        for (let k = 0; k < px[i].length; k += 4) {
          if (!px[i][k + 3]) continue;
          body++;
          if (Math.abs(px[i][k] - px[j][k]) + Math.abs(px[i][k + 1] - px[j][k + 1]) + Math.abs(px[i][k + 2] - px[j][k + 2]) > 60) changed++;
        }
        expect(changed / body).toBeGreaterThan(0.25);
      }
    });
  }

  it('Lyra\'s star: the colour comes with the line that names it, and matches what hurts it', () => {
    const { st, b } = fight('boss_fallenspark');
    const seen = new Set<number>();
    for (let i = 0; i < 8; i++) {
      const evs = round(b, st);
      evs.forEach((e, k) => {
        if (e.t !== 'look') return;
        const c = ENEMIES.fallenspark.shift!.cycle.find((x) => shiftTint(x) === e.tint)!;
        expect(evs[k + 1]).toMatchObject({ t: 'msg', text: c.text });
        expect(b.enemies[0].weak).toEqual(c.weak);
        seen.add(e.tint);
      });
    }
    expect(seen.size).toBe(3);
  });
});

describe('the answer is left to the player', () => {
  it('nor do the lines before the second half of the last battle give it away', async () => {
    const st = newGame();
    st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, 40));
    const fights: string[] = [];
    let said = '';
    const c = new Proxy({ st, say: async (t: string) => void (said += t + '\n'), ask: async () => true, battle: async (t: string) => (fights.push(t), fights.length === 1 ? ((said = ''), 'win') : 'lose') } as Record<string, unknown>, {
      get: (o, k: string) => o[k] ?? (() => undefined),
    }) as unknown as Ctx;
    await SCRIPTS.theWyrm(c);
    expect(fights).toEqual(['boss_umbralwyrm', 'boss_wyrmunbound']);
    expect(said).toMatch(/how the stars lean/i);
    expect(said).not.toMatch(ANSWER);
  });

  it('the last bounty notices say what the foe does, not what beats it', () => {
    for (const b of [...BOUNTIES9, ...BOUNTIES10]) expect(b.blurb, b.id).not.toMatch(/\b(ice|fire|holy|light|lightning|guard up|knocks|purify)\b/i);
  });

  it('Morvane\'s Shadow never names the element it has learned', () => {
    for (const skill of ['fire', 'frost', 'spark', 'holy'].filter((x) => SKILLS[x])) {
      const { st, b } = fight('boss_shadow');
      const evs = runRound(b, st, b.heroes.map((_, i) => (i === 1 ? { kind: 'skill' as const, skill, target: 0 } : { kind: 'defend' as const })));
      expect(evs.some((e) => e.t === 'learn'), skill).toBe(true);
      for (const e of evs) if (e.t === 'msg' && e.long) expect(e.text).not.toMatch(/\b(fire|ice|lightning|light|shadow learns|blows)\b/i);
    }
  });
});
