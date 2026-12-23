/** A battle, without a screen: the choices and the ending of src/game/scenes/BattleScene.ts over the rules in src/game/battle.ts. */
import { heroArts } from '../../../../src/data/bonds';
import { ITEMS } from '../../../../src/data/items';
import { spForXp } from '../../../../src/data/shards';
import { skillFacts } from '../../../../src/data/skillinfo';
import { shiftTint, SKILLS, type Element } from '../../../../src/data/skills';
import { allOutActs } from '../../../../src/game/allout';
import { currentMusic, playMusic } from '../../../../src/game/audio';
import { artPartner, canAct, canUseSkill, rewards, runRound, skillCost, startBattle, syncHeroes, takeStolen, tidePhase, type Action, type Battle, type Ev, type Unit } from '../../../../src/game/battle';
import { mechBrace } from '../../../../src/game/bossmech';
import { game } from '../../../../src/game/session';
import { addItem, gainShardSp, gainXp, hasFlag, heroSkills, setFlag } from '../../../../src/game/state';

type Acts = (Action | undefined)[];
const TUTORIAL = [
  'The bar at the top is the Dawn Tide. Attacks, fire and healing push it toward the sun; monsters drag it toward the moon.',
  'At DAWN your party hits and heals harder. At DUSK the monsters do. Keep the light on your side!',
];

export class Fight {
  b: Battle;
  prevMusic = currentMusic();
  private last: Acts | null = null;
  private done: { result: 'win' | 'lose' | 'escape'; lines: { text: string; sfx?: string }[]; xp: number; gold: number } | null = null;
  private tints = new Map<number, number>();
  private learned = new Map<number, Element>();

  constructor(
    readonly troop: string,
    private o: { tide?: number; loseOk?: boolean } = {},
  ) {
    takeStolen(); // whatever a fight that was abandoned left behind
    this.b = startBattle(game(), troop, Math.random, { tide: o.tide });
    this.b.enemies.forEach((e, i) => {
      const t = e.shift && shiftTint(e.shift.cycle[0]);
      if (t !== undefined) this.tints.set(i, t);
    });
  }

  // ------------------------------------------------------------------ what is shown

  private icons(u: Unit) {
    if (u.hp <= 0) return [];
    const st = u.status;
    const keys: string[] = (['bound', 'marked', 'doom', 'poison', 'sleep', 'atkUp', 'frostUp', 'defUp'] as const).filter((k) => st[k] && !(k === 'defUp' && st.frostUp));
    if (u.charging || mechBrace(u)) keys.unshift('charge');
    if (u.stance) keys.unshift(u.stance === 'blades' ? 'blades' : 'mirror');
    if (u.shell) keys.unshift('shell');
    if (u.m?.barrier) keys.unshift('barrier');
    if (u.m?.rewind) keys.unshift('rewind');
    if (u.m?.echo) keys.unshift('echo');
    return keys.map((k) => (k === 'doom' ? { k, n: st.doom } : { k }));
  }

  private unit = (u: Unit) => ({
    idx: u.idx,
    id: u.id,
    name: u.name,
    hp: u.hp,
    mhp: u.mhp,
    mp: u.mp,
    mmp: u.mmp,
    alive: u.hp > 0,
    boss: !!u.enemy?.boss,
    reserve: !!u.reserve,
    ...(u.side === 'enemy' && this.tints.has(u.idx) ? { tint: this.tints.get(u.idx) } : {}),
    ...(u.side === 'enemy' && this.learned.has(u.idx) ? { learned: this.learned.get(u.idx) } : {}),
    icons: this.icons(u),
    canAct: canAct(u),
  });

  view(first = false) {
    const b = this.b;
    const names = b.enemies.filter((e) => !e.reserve).map((e) => e.enemy!.name);
    const st = game();
    const tut = first && !hasFlag(st, 'tut_tide');
    if (tut) setFlag(st, 'tut_tide');
    return {
      troop: this.troop,
      boss: b.boss,
      tide: b.tide,
      phase: tidePhase(b.tide),
      opening: [b.boss ? `${names[0]} attacks!` : names.length > 1 ? 'Monsters appeared!' : `A ${names[0]} appeared!`, ...(b.opening ?? [])],
      round: b.round,
      canRun: b.canRun,
      ...(tut ? { tutorial: TUTORIAL } : {}),
      heroes: b.heroes.map(this.unit),
      enemies: b.enemies.map(this.unit),
    };
  }

  menu(i: number) {
    const u = this.b.heroes[i];
    const st = game();
    if (!u) return null;
    return {
      skills: [...heroSkills(u.hero!), ...heroArts(st, u.id)].map((id) => {
        const s = SKILLS[id];
        return { id, name: s.name, desc: s.desc, facts: skillFacts(s, u.id), cost: skillCost(this.b, s, u), usable: canUseSkill(this.b, u, s), target: s.target, tide: s.tide ?? '' };
      }),
      items: Object.keys(st.inv)
        .filter((id) => ITEMS[id]?.kind === 'use' && st.inv[id] > 0)
        .map((id) => {
          const fx = ITEMS[id].effect;
          return { id, name: ITEMS[id].name, desc: ITEMS[id].desc, count: st.inv[id], target: fx?.damage || fx?.escape ? 'none' : fx?.revive ? 'deadAlly' : 'ally' };
        }),
      canRun: this.b.canRun,
    };
  }

  partner(i: number, skill: string) {
    const u = this.b.heroes[i];
    const s = SKILLS[skill];
    return (u && s?.pair && artPartner(this.b, u, s)?.idx) ?? -1;
  }

  // ------------------------------------------------------------------ rounds

  private foe = () => Math.max(0, this.b.enemies.findIndex((e) => e.hp > 0));

  auto(): Acts {
    const target = this.foe();
    return this.b.heroes.map((u) => (canAct(u) ? { kind: 'attack', target } : undefined));
  }
  allout = (): Acts => allOutActs(this.b, game());

  /** Last round's actions again, fixed up where they no longer work (fallen foe, no MP, none of an item left). */
  repeat(given?: (Action | null)[]): Acts {
    const st = game();
    const last = given?.length ? given : (this.last ?? []);
    const attack: Action = { kind: 'attack', target: this.foe() };
    const fix = (t: number) => (this.b.enemies[t]?.hp > 0 ? t : attack.target);
    const acts: Acts = this.b.heroes.map((u, i) => {
      if (!canAct(u)) return undefined;
      const a = last[i];
      if (!a) return attack;
      if (a.kind === 'attack') return { ...a, target: fix(a.target) };
      if (a.kind === 'skill') {
        const s = SKILLS[a.skill];
        if (!canUseSkill(this.b, u, s)) return attack;
        return s.target === 'enemy' ? { ...a, target: fix(a.target) } : a;
      }
      if (a.kind === 'item') return (st.inv[a.item] ?? 0) > 0 ? a : attack;
      return a;
    });
    // a partner keeps assisting only if the Dawn Art they joined is still on
    return acts.map((a, i) => {
      if (a?.kind !== 'assist') return a;
      const by = acts[a.by];
      return by?.kind === 'skill' && SKILLS[by.skill]?.pair ? a : canAct(this.b.heroes[i]) ? attack : undefined;
    });
  }

  round(actions: (Action | null)[]) {
    if (this.b.over) return { events: [] as Ev[], over: this.b.over };
    const acts: Acts = this.b.heroes.map((u, i) => (canAct(u) ? (actions?.[i] ?? { kind: 'defend' }) : undefined));
    this.last = acts;
    const events = runRound(this.b, game(), acts);
    for (const e of events) {
      if (e.t === 'look') this.tints.set(e.idx, e.tint);
      if (e.t === 'learn') this.learned.set(e.idx, e.element);
    }
    return { events, over: this.b.over };
  }

  // ------------------------------------------------------------------ the end

  finish() {
    if (this.done) return this.done;
    const b = this.b;
    const st = game();
    if (!b.over) return { error: 'the battle is not over' };
    syncHeroes(b);
    const lines: { text: string; sfx?: string }[] = [];
    let xp = 0;
    let gold = 0;
    if (b.over === 'win') {
      playMusic('victory');
      const rw = rewards(b);
      ({ xp, gold } = rw);
      st.gold += gold;
      lines.push({ text: `Victory! The party gains ${xp} XP and ${gold} gold.` });
      for (const h of st.party) for (const text of gainXp(h, xp)) lines.push({ text, sfx: 'levelup' });
      for (const text of gainShardSp(st, spForXp(xp))) lines.push({ text, sfx: 'holy' });
      for (const d of [...rw.drops, ...takeStolen()]) {
        addItem(st, d, 1);
        lines.push({ text: `Found ${ITEMS[d].name}!` });
      }
    } else if (b.over === 'lose') {
      if (!this.o.loseOk) {
        playMusic('gameover');
        lines.push({ text: 'The party has fallen...' });
      }
    } else takeStolen().forEach((d) => addItem(st, d, 1));
    // fainted heroes get back up with 1 HP after a won or fled battle
    if (b.over !== 'lose' || this.o.loseOk) for (const h of st.party) if (h.hp <= 0) h.hp = 1;
    return (this.done = { result: b.over, lines, xp, gold });
  }

  /** The result once Godot has shown the ending (and in case it never asked for it). A fight left unfinished counts as fled. */
  settle(): 'win' | 'lose' | 'escape' {
    if (!this.b.over) this.b.over = 'escape';
    this.finish();
    return this.b.over;
  }
}
