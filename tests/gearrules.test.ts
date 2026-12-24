/** Gear with a small rule, the same rule twice, what softens a blow, mirrors, and how Auto and random fights treat them. */
import { describe, expect, it } from 'vitest';
import { rng } from '../src/engine/pixel';
import { GIFTS, SMALL } from '../src/data/gifts';
import { ITEMS, SHOPS } from '../src/data/items';
import { SHARDS } from '../src/data/shards';
import { SKILLS } from '../src/data/skills';
import { magicDamage, physDamage, runRound, startBattle, type Action, type Battle, type Unit } from '../src/game/battle';
import { gain, hasRule, wornRule } from '../src/game/gear';
import { bestInBag } from '../src/game/menudata';
import { CARRY_MOST, keepTide } from '../src/game/night';
import { autoOrders } from '../src/game/orders';
import { edge, guard, mend } from '../src/game/smallrules';
import { heroPerks, newGame, newHero, type GameState } from '../src/game/state';
import { kit } from './sim';
import { CH9_GEAR, party7 } from './sim7';

const four = (level = 30): GameState => {
  const st = newGame();
  st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, level));
  kit(st, []);
  return st;
};
const wait: Action = { kind: 'defend' };
/** foes that do nothing much and never fall */
const calm = (b: Battle) => b.enemies.forEach((e) => Object.assign(e, { hp: 1e6, mhp: 1e6, atk: 1, mag: 1, charge: undefined }));

describe('small rules', () => {
  it('everything the smiths of chapters 8 to 10 sell for the first time has a rule, and no stat was raised for it', () => {
    for (const shop of ['candleSmith', 'lastArms', 'vigilSmith']) for (const id of SHOPS[shop]) expect(SMALL.has(ITEMS[id].perk), id).toBe(true);
    expect([ITEMS.valeblade.bonus, ITEMS.allyplate.bonus, ITEMS.vigilrobe.bonus]).toEqual([{ atk: 66, mag: 2 }, { def: 69 }, { def: 51, mag: 30 }]);
  });

  it('each does something where it says so, and nothing elsewhere', () => {
    const b = startBattle(four(), 'dka1', rng(1), { tide: 0 });
    const [me, ally] = b.heroes;
    const foe = b.enemies[0];
    const as = (p: string, f: () => number) => {
      me.perks = [p as never];
      const n = f();
      me.perks = [];
      return n;
    };
    const blow = () => edge(b, me, foe, 'phys');
    const spell = () => edge(b, me, foe, 'magic');
    const taken = () => guard(b, me, 'fire');
    const heal = () => mend(b, me, ally);
    b.round = 5;
    expect([as('finisher', blow), as('kindling', spell), as('kindling', blow), as('venomous', blow), as('together', blow), as('ambush', blow), as('lamplit', blow)]).toEqual([1, 1.1, 1, 1, 1.08, 1, 1]);
    expect([as('steadfast', taken), as('shieldwork', taken), as('duskproof', taken), as('wary', taken), as('allweather', taken), as('mender', heal), as('mercy', heal)]).toEqual([1, 1, 1, 1, 0.9, 1.1, 1]);
    b.round = 1;
    b.tide = -80;
    foe.hp = 1;
    foe.status.poison = true;
    me.hp = 1;
    me.defending = true;
    ally.hp = 1;
    expect([as('finisher', blow), as('kindling', spell), as('venomous', blow), as('ambush', blow), as('lamplit', blow), as('lamplit', spell), as('lamplit', heal)]).toEqual([1.1, 1, 1.15, 1.15, 1.1, 1.1, 1.1]);
    expect([as('steadfast', taken), as('shieldwork', taken), as('duskproof', taken), as('wary', taken), as('mercy', heal)]).toEqual([0.9, 0.85, 0.9, 0.9, 1.2]);
    ally.perks = ['welcome'];
    expect(heal()).toBe(1.1);
    // foes have no gear
    foe.perks = ['lamplit', 'steadfast'];
    expect([edge(b, foe, me, 'phys'), guard(b, foe, 'fire')]).toEqual([1, 1]);
  });

  it('gives MP back when hit, or when a foe falls', () => {
    const b = startBattle(four(), 'dka1', () => 0.5, { tide: 0 });
    calm(b);
    for (const h of b.heroes) Object.assign(h, { mp: 0, perks: ['absorb'] });
    runRound(b, newGame(), b.heroes.map(() => wait));
    expect(b.heroes.reduce((n, h) => n + h.mp, 0)).toBeGreaterThan(0);
    for (const h of b.heroes) Object.assign(h, { mp: 0, perks: ['harvest'] });
    b.enemies[0].hp = 1;
    b.enemies[0].def = 0;
    runRound(b, newGame(), [{ kind: 'attack', target: 0 }, wait, wait, wait]);
    expect(b.heroes.map((h) => h.mp)).toEqual([4, 4, 4, 4]);
  });
});

describe('the same rule twice', () => {
  it('is told, and counts for nothing in "better"', () => {
    const st = four();
    const [, lyra] = st.party;
    lyra.equip.accessory = 'answerstone';
    expect(hasRule(lyra, 'armor', 'dawnrobe')).toBe(true);
    expect(hasRule(lyra, 'accessory', 'answerstone')).toBe(false); // its own place
    const twice = gain(lyra, 'armor', 'dawnrobe');
    lyra.equip.accessory = undefined;
    expect(hasRule(lyra, 'armor', 'dawnrobe')).toBe(false);
    expect(gain(lyra, 'armor', 'dawnrobe') - twice).toBeCloseTo(10);
    lyra.equip.armor = 'dawnrobe';
    const cap = SHARDS.shard2.resonance!.lyra.cap;
    expect(wornRule(lyra, cap.perk)).toBe(ITEMS.dawnrobe.name);
    expect(wornRule(lyra, undefined)).toBe('');
  });

  it('the Star Rod has a rule that no other piece has, and it strikes twice', () => {
    expect(Object.entries(GIFTS).filter(([, g]) => g.perk === GIFTS.starrod.perk).map(([id]) => id)).toEqual(['starrod']);
    const hits = (perks: Unit['perks']) => {
      const st = four();
      const b = startBattle(st, 'dka1', () => 0.5, { tide: 0 });
      calm(b);
      b.heroes[1].perks = perks;
      const spell = Object.values(SKILLS).find((s) => s.id === 'fire') ?? Object.values(SKILLS).find((s) => s.kind === 'magic' && s.target === 'enemy' && s.mp > 0)!;
      b.heroes[1].mp = 99;
      const evs = runRound(b, st, [wait, { kind: 'skill', skill: spell.id, target: 0 }, wait, wait]);
      return evs.flatMap((e) => (e.t === 'dmg' && e.side === 'enemy' ? [e.amount] : []));
    };
    expect(hits([]).length).toBe(1);
    const [first, second] = hits(['afterglow']);
    expect(second / first).toBeCloseTo(0.2, 1);
  });

  it('a small charm still gives way to a better one, a picked accessory does not', () => {
    const st = four();
    const [kael] = st.party;
    st.inv = { ramhorn: 1 };
    kael.equip.accessory = 'candlecharm';
    expect(bestInBag(st, kael, 'accessory')).toBe('ramhorn');
    kael.equip.accessory = 'ironheart';
    expect(bestInBag(st, kael, 'accessory')).toBeUndefined();
  });
});

describe('poison, doom and those who fall to them', () => {
  const alone = (perks: Unit['perks'], status: Unit['status'], hp: number) => {
    const b = startBattle(four(), 'dka1', () => 0.99, { tide: 0 });
    calm(b);
    // nobody hits anybody
    for (const e of b.enemies) e.status.sleep = 9;
    const [kael] = b.heroes;
    Object.assign(kael, { perks, hp });
    Object.assign(kael.status, status);
    runRound(b, newGame(), b.heroes.map(() => wait));
    return kael;
  };
  it('Iron Heart keeps its strength for a blow, and does not stop doom', () => {
    expect(alone(['braced'], { poison: true }, 300).spent ?? []).toEqual([]);
    expect(alone(['braced'], { doom: 1 }, 300).hp).toBe(0);
    expect(alone(['lastStand'], { doom: 1 }, 300).hp).toBe(1);
  });
  it('nobody gets back up through a rule that mends a little every round', () => {
    expect(alone(['undercurrent', 'wellspring', 'moonMind'], { poison: true }, 1).hp).toBe(0);
  });
});

describe('mirrors and raised blades', () => {
  const nuke = Object.values(SKILLS).filter((s) => s.kind === 'magic' && s.target === 'enemies' && !s.tide && !s.pair && s.mp > 0).sort((a, b) => b.power - a.power)[0];
  const cast = (boss: boolean) => {
    const st = four(40);
    const b = startBattle(st, 'dka1', () => 0.5, { tide: 0 });
    calm(b);
    for (const e of b.enemies) {
      e.stance = 'mirror';
      e.stanceDef = { every: 9, rounds: 9, kind: 'mirror', mirror: 'x' } as never;
      e.enemy = { ...e.enemy!, boss };
    }
    const lyra = b.heroes[1];
    Object.assign(lyra, { mag: 3000, mp: 999, resist: [] });
    const evs = runRound(b, st, [wait, { kind: 'skill', skill: nuke.id, target: 0 }, wait, wait]);
    return { lyra, thrown: evs.filter((e) => e.t === 'msg' && /thrown back/.test(e.text)).length };
  };
  it('an ordinary foe throws back half of the caster\'s health at most, however many there are; a boss all of it', () => {
    const r = cast(false);
    expect(r.thrown).toBeGreaterThan(1);
    expect(r.lyra.hp).toBeGreaterThanOrEqual(Math.floor(r.lyra.mhp / 2) - 20);
    expect(cast(true).lyra.hp).toBe(0);
  });

  it('Auto sends no spell into a mirror and no blow into blades while it has another choice', () => {
    const st = party7({ level: 38, gear: CH9_GEAR });
    for (const stance of ['mirror', 'blades'] as const) {
      const b = startBattle(st, 'dka1', rng(1), { tide: 0 });
      expect(b.enemies.length).toBeGreaterThan(1);
      Object.assign(b.enemies[0], { stance, hp: 1e6, mhp: 1e6 });
      b.enemies.slice(1).forEach((e) => Object.assign(e, { stance: undefined, hp: 1e6, mhp: 1e6 }));
      for (const a of autoOrders(b, st, 'attack')) {
        const blow = a?.kind === 'attack' || (a?.kind === 'skill' && SKILLS[a.skill].kind === 'phys');
        const into = a?.kind === 'attack' || (a?.kind === 'skill' && SKILLS[a.skill].target === 'enemy') ? a.target === 0 : a?.kind === 'skill';
        expect(into && blow === (stance === 'blades'), `${stance} ${JSON.stringify(a)}`).toBe(false);
      }
      // the last one standing: they strike it all the same
      b.enemies.slice(1).forEach((e) => (e.hp = 0));
      expect(autoOrders(b, st, 'attack').every((a) => a?.kind === 'attack' || a?.kind === 'skill')).toBe(true);
    }
  });
});

describe('the Tide of a random fight', () => {
  it('opens a step short of the Dawn with Kindle too; a boss fight keeps all of it', () => {
    const st = four();
    const b = (o: object) => startBattle(st, 'dka1', rng(1), o).tide;
    st.party[0].equip.accessory = 'mothlamp';
    expect(heroPerks(st.party[0])).toContain('kindle');
    expect(b({ roam: 'emberdeep1' })).toBe(30);
    keepTide(st, 'emberdeep1', 90);
    expect(b({ roam: 'emberdeep1' })).toBe(CARRY_MOST);
    expect(b({ tide: 40 })).toBe(70);
  });
});

it('a fight that is meant to be lost is over after its rounds, and says so', () => {
  const st = four();
  const b = startBattle(st, 'boss_morvane_gate', () => 0.5, { noRun: true, ends: { after: 3, text: 'Dark.' } });
  for (const e of b.enemies) Object.assign(e, { atk: 1, mag: 1 });
  let last: unknown;
  while (!b.over && b.round < 9) last = runRound(b, st, b.heroes.map(() => wait)).at(-1);
  expect([b.over, b.round, last]).toEqual(['lose', 3, { t: 'msg', text: 'Dark.', long: true }]);
});

it('damage goes through the small rules', () => {
  const b = startBattle(four(), 'dka1', () => 0.5, { tide: 0 });
  const [me] = b.heroes;
  const foe = b.enemies[0];
  const [p0, m0] = [physDamage(b, me, foe, 5), magicDamage(b, me, foe, 500)];
  me.perks = ['together', 'kindling'];
  const [p1, m1] = [physDamage(b, me, foe, 5), magicDamage(b, me, foe, 500)];
  expect((p1 as { amount: number }).amount / (p0 as { amount: number }).amount).toBeCloseTo(1.08, 1);
  expect(m1.amount / m0.amount).toBeCloseTo(1.1, 1);
});
