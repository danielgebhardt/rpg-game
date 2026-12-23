/**
 * Battles in 3D: the party in the foreground seen from behind, the foes across the field. The rules are the main game's
 * (@game/game/battle.ts); this file picks actions with the player and plays the events back as a small film.
 */
import { heroArts, skillFor } from '@game/data/bonds';
import { ITEMS } from '@game/data/items';
import { spForXp } from '@game/data/shards';
import { skillFacts } from '@game/data/skillinfo';
import { ELEMENT_TINT, shiftTint, SKILLS } from '@game/data/skills';
import { allOutActs } from '@game/game/allout';
import { currentMusic, playMusic, sfx } from '@game/game/audio';
import { artPartner, canAct, canUseSkill, rewards, runRound, skillCost, startBattle, syncHeroes, takeStolen, tidePhase, type Action, type Battle, type Ev, type Status, type Unit } from '@game/game/battle';
import { mechBrace } from '@game/game/bossmech';
import { LABEL_MS, readMs } from '@game/game/readtime';
import { game } from '@game/game/session';
import { addItem, gainShardSp, gainXp, hasFlag, heroSkills, setFlag } from '@game/game/state';
import { actors } from './actors';
import { buildArena, type Arena } from './arena';
import { clamp, clock, ease, lerp, onTick, tween, wait } from './clock';
import { B, camera, engine, focus, hex, isTall, lamps, scene, shake, toScreen, V, warmUp, type Lamp } from './engine';
import { burst, clearFx, decal, dissolve, FX_COLOR, gather, glowAt, lightUp, pillar, puff, ring, spell, strike, type SpellTarget } from './fx';
import type { Act, Actor, BattleOpts, BattleResult } from './types';
import { BattleHud, type Chip, type Side } from './ui/battlehud';
import { ui } from './ui/ui';

interface Fig {
  a: Actor;
  side: Side;
  idx: number;
  home: B.Vector3;
  yaw: number;
  out: boolean;
  /** what stops its aura, its gathering power, its guard bubble */
  aura?: () => void;
  gather?: () => void;
  guard?: { kind: string; mesh: B.Mesh; off: () => void };
}
interface Shot {
  pos: B.Vector3;
  at: B.Vector3;
  fov?: number;
}
const MELEE = new Set(['attack', 'slash', 'bite', 'steal', 'poison']);
const byName = new Map(Object.values(SKILLS).map((s) => [s.name, s]));

/** The camera: eased from shot to shot, always breathing a little, and aimed at the free part of the screen above the panel. */
class Rig {
  private from: Shot;
  private to: Shot;
  private k = 1;
  private ms = 1;
  private e: (t: number) => number = ease.inOut;
  private cur: Shot;
  private lift = 0.2;
  private off: () => void;
  private due = 0;
  punchZ = 0;
  constructor(start: Shot, private hud: BattleHud) {
    this.cur = { pos: start.pos.clone(), at: start.at.clone(), fov: start.fov ?? this.fov };
    this.from = this.to = this.cur;
    this.off = onTick((dt, now) => this.step(dt, now));
  }
  get fov() {
    return isTall() ? 0.86 : 0.62;
  }
  go(s: Shot, ms = 500, e = ease.inOut) {
    this.from = { pos: this.cur.pos.clone(), at: this.cur.at.clone(), fov: this.cur.fov };
    this.to = { ...s, fov: s.fov ?? this.fov };
    // a cut happens at once, so that a move started right after it begins from there
    if (!ms) this.cur = { pos: s.pos.clone(), at: s.at.clone(), fov: this.to.fov };
    this.k = ms ? 0 : 1;
    this.ms = ms || 1;
    this.e = e;
  }
  private step(dt: number, now: number) {
    this.k = Math.min(1, this.k + dt / this.ms);
    const k = this.e(this.k);
    B.Vector3.LerpToRef(this.from.pos, this.to.pos, k, this.cur.pos);
    B.Vector3.LerpToRef(this.from.at, this.to.at, k, this.cur.at);
    this.cur.fov = lerp(this.from.fov!, this.to.fov!, k);
    if ((this.due -= dt) < 0) {
      this.due = 150;
      const f = this.hud.free();
      this.want = 1 - (f.top + f.bottom);
    }
    this.lift = lerp(this.lift, this.want, 1 - Math.exp(-dt / 220));
    this.punchZ *= Math.exp(-dt / 90);
    const t = now / 1000;
    const p = this.cur.pos;
    const d = this.cur.at.subtract(p);
    const flat = Math.hypot(d.x, d.z) || 1e-3;
    const dir = d.normalizeToNew().scaleInPlace(this.punchZ);
    camera.position.set(p.x + Math.sin(t * 0.37) * 0.09 + dir.x, p.y + Math.sin(t * 0.53) * 0.05 + dir.y, p.z + Math.sin(t * 0.29) * 0.06 + dir.z);
    camera.fov = this.cur.fov!;
    camera.rotation.set(Math.atan2(-d.y, flat) + Math.atan(this.lift * Math.tan(this.cur.fov! / 2)), Math.atan2(d.x, d.z), 0);
  }
  private want = 0.2;
  stop() {
    this.off();
  }
}

export class BattleStage {
  b: Battle;
  auto: false | 'attack' | 'allout' = false;
  private lastActs: (Action | undefined)[] | null = null;
  private lastSkill: Record<string, string> = {};
  private shown: Record<Side, { hp: number; mp: number; status: Status }[]>;
  private figs: Record<Side, Fig[]> = { hero: [], enemy: [] };
  private hud: BattleHud;
  private arena!: Arena;
  private rig!: Rig;
  private root = new B.TransformNode('battle', scene);
  private offs: (() => void)[] = [];
  private labelUntil = 0;
  private tideNow = 0;
  /** an attacker still on its way home */
  private pending: Promise<void> = Promise.resolve();
  private prevMusic: string | null;
  private bossH = 1;
  private torch: Lamp = { pos: V(0, 3, -4), color: hex(0xffe2c0), power: 0.75, range: 9 };

  constructor(private o: BattleOpts) {
    this.b = startBattle(game(), o.troop, Math.random, { tide: o.tide });
    this.prevMusic = currentMusic();
    playMusic(o.music ?? (this.b.boss ? 'boss' : 'battle'));
    this.shown = { hero: [], enemy: [] };
    this.syncShown();
    this.hud = new BattleHud(this.b);
    this.hud.shown(false);
    this.hud.onStop = () => this.stopAuto();
  }

  /** Quicker when the party fights by itself. */
  private get q() {
    return this.auto ? 0.65 : 1;
  }
  private w(ms: number) {
    return wait(ms * this.q);
  }

  async build() {
    const { b } = this;
    const [arena, heroes, foes] = await Promise.all([
      buildArena(this.o.bg, this.o.night),
      Promise.all(b.heroes.map((u) => actors.hero(u.id))),
      Promise.all(b.enemies.map((u) => actors.monster(u.id))),
    ]);
    this.arena = arena;
    arena.root.parent = this.root;
    this.figs.hero = heroes.map((a, i) => ({ a, side: 'hero', idx: i, home: V(), yaw: 0, out: true }));
    this.figs.enemy = foes.map((a, i) => ({ a, side: 'enemy', idx: i, home: V(), yaw: Math.PI, out: !b.enemies[i].reserve }));
    this.place();
    for (const f of [...this.figs.hero, ...this.figs.enemy]) {
      f.a.root.position.copyFrom(f.home);
      f.a.turn(f.yaw, 0);
      f.a.setVisible(f.out);
      const u = this.unit(f);
      if (f.side === 'enemy' && u.shift) f.a.recolor(shiftTint(u.shift.cycle[0]));
      void f.a.play(f.side === 'hero' && u.hp <= 0 ? 'dead' : 'ready');
    }
    focus.set(0, 0, 0.6);
    lamps.add(this.torch);
    this.setTide(b.tide);
    this.rig = new Rig(this.wide(), this.hud);
    this.offs.push(onTick(() => this.follow()));
    const stop = () => this.auto && this.stopAuto();
    const onKey = () => stop();
    window.addEventListener('pointerdown', stop);
    window.addEventListener('keydown', onKey);
    this.offs.push(() => window.removeEventListener('pointerdown', stop), () => window.removeEventListener('keydown', onKey));
    warmUp();
    await scene.whenReadyAsync();
  }

  dispose() {
    this.offs.forEach((f) => f());
    this.rig?.stop();
    lamps.delete(this.torch);
    for (const f of [...this.figs.hero, ...this.figs.enemy]) {
      f.aura?.();
      f.gather?.();
      this.setGuard(f, null);
      f.a.dispose();
    }
    this.arena?.dispose();
    clearFx();
    this.hud.destroy();
    this.root.dispose();
  }

  // ------------------------------------------------------------------ places and shots

  private unit(f: { side: Side; idx: number }) {
    return f.side === 'hero' ? this.b.heroes[f.idx] : this.b.enemies[f.idx];
  }
  private fig(side: Side, idx: number) {
    return this.figs[side][idx];
  }

  private place() {
    const H = this.figs.hero;
    const spots: [number, number][][] = [[], [[-0.3, -2.4]], [[-0.7, -2.3], [0.5, -2.6]], [[-1.02, -2.1], [-0.08, -2.75], [0.86, -2.2]], [[-1.22, -2], [-0.5, -2.85], [0.34, -2], [1.08, -2.8]]];
    H.forEach((f, i) => { const [x, z] = (spots[H.length] ?? spots[4])[i] ?? [i - 1.5, -2.4]; f.home.set(x + (H.length > 3 ? 0.2 : 0.32), 0, z); });
    const E = this.figs.enemy;
    const main = E.filter((f) => f.out);
    this.bossH = Math.max(...main.map((f) => f.a.height));
    const w = (f: Fig) => Math.max(0.5, f.a.radius);
    const big = [...main].sort((a, b) => w(b) - w(a))[0];
    const boss = main.length > 1 && w(big) > 1.4 * w([...main].sort((a, b) => w(a) - w(b))[0]) ? big : null;
    if (main.length === 1) main[0].home.set(0.15, 0, 2.2 + w(main[0]) * 0.7);
    else {
      const rest = boss ? main.filter((f) => f !== boss) : main;
      const front = rest.length <= 2 ? rest : rest.slice(0, 2);
      const back = rest.slice(front.length);
      const line = (l: Fig[], z: number, dx: number) => {
        const total = l.reduce((s, f) => s + w(f) * 2, 0) + (l.length - 1) * 0.25;
        let x = -total / 2;
        l.forEach((f, i) => { f.home.set(x + w(f) + dx, 0, z + (i % 2) * 0.55); x += w(f) * 2 + 0.25; });
      };
      const fz = 1.9 + Math.max(...front.map(w)) * 0.5;
      line(front, fz, back.length === 1 ? -0.1 : 0);
      const bz = fz + Math.max(...front.map(w)) + (back.length ? Math.max(...back.map(w)) : 0) + 0.7;
      line(back, bz, 0.2);
      if (boss) boss.home.set(0.1, 0, (back.length ? bz + 0.5 : fz + 0.6) + w(boss));
    }
    // helpers a boss may call later come in on either side of it
    const c = big?.home ?? V(0, 0, 3);
    E.filter((f) => !f.out).forEach((f, k) => f.home.set(c.x + (k % 2 ? 1 : -1) * (w(big) * 0.75 + w(f) + 0.1), 0, Math.max(1.8, c.z - 1.1 + (k >> 1) * 1.6)));
    for (const f of E) f.yaw = Math.PI + Math.atan2(-(0 - f.home.x), 9) * -0.6;
    H.forEach((f) => (f.yaw = Math.atan2(c.x - f.home.x, c.z - f.home.z) * 0.6));
  }

  private live(side: Side) {
    return this.figs[side].filter((f) => (f.out || side === 'hero') && this.shown[side][f.idx].hp > 0);
  }
  private mean(l: Fig[], up = 0.55) {
    if (!l.length) return V(0, 0.8, 2);
    return l.reduce((s, f) => s.add(f.home).add(V(0, f.a.height * up, 0)), V()).scale(1 / l.length);
  }

  /** Everyone in view, from behind the party's shoulder. */
  private wide(): Shot {
    const tall = isTall();
    const h = Math.max(0, this.bossH - 1.5);
    const n = Math.max(0, this.figs.hero.length - 2);
    return tall ? { pos: V(0.75, 3.5 + h * 0.24 + n * 0.2, -8.7 - h * 0.75 - n * 0.8), at: V(0.05, 0.45 + h * 0.35, 0.9) } : { pos: V(2.6, 3.6 + h * 0.15, -7.6 - h * 0.6), at: V(0.1, 0.1 + h * 0.34, 0.5) };
  }
  /** Close behind the hero whose turn it is, the foes beyond. */
  private shoulder(f: Fig): Shot {
    const e = this.mean(this.live('enemy'));
    const s = f.home.x > 0.3 ? -1 : 1;
    const h = Math.max(0, this.bossH - 1.5);
    const w = this.wide();
    const near: Shot = isTall() ? { pos: f.home.add(V(s * 0.95, 2.7 + h * 0.12, -5 - h * 0.7)), at: V(lerp(f.home.x, e.x, 0.6), 0.75 + h * 0.36, 1.4) } : { pos: f.home.add(V(s * 1.7, 2.7, -4.8 - h * 0.6)), at: V(lerp(f.home.x, e.x, 0.6), 0.85 + h * 0.3, 1.4) };
    return { pos: B.Vector3.Lerp(w.pos, near.pos, 0.4), at: B.Vector3.Lerp(w.at, near.at, isTall() ? 0.3 : 0.4) };
  }
  /** Facing the foes, party out of the way. */
  private foes(l: Fig[] = this.live('enemy')): Shot {
    const c = this.mean(l);
    const w = l.length ? Math.max(...l.map((f) => Math.abs(f.home.x - c.x) + f.a.radius)) : 1;
    const h = Math.max(...l.map((f) => f.a.height), 1);
    const d = Math.max(h * 1.55 + 1.6, w * (isTall() ? 4.4 : 2) + 1.4);
    return { pos: V(c.x + 0.9, c.y + 0.75 + d * 0.13, Math.max(c.z - d, -7.5)), at: c };
  }
  /** Facing the party. */
  private party(l: Fig[] = this.live('hero')): Shot {
    const c = this.mean(l, 0.6);
    const w = l.length ? Math.max(...l.map((f) => Math.abs(f.home.x - c.x))) : 0;
    const d = isTall() ? 3 + w * 1.9 : 3 + w;
    return { pos: V(c.x + 0.8, c.y + 0.7, c.z + d), at: c };
  }
  /** From the side, along the line from one fighter to another. */
  private clash(from: Fig, to: Fig, close = 1): Shot {
    if (from.side === 'enemy' && (from.a.radius > 0.75 || from.a.height > 1.9)) {
      // a big foe would fill the view from behind: watch it come from over its victim's shoulder
      const h = from.a.height;
      const x = to.home.x;
      const sx = x > 0.3 ? -1 : 1;
      return { pos: V(x + sx * (1.5 + h * 0.2), 1.25 + h * 0.12, to.home.z - 2.6 - h * 0.75 * close), at: V(x, 0.6 + h * 0.2, to.home.z + 0.8) };
    }
    const c = to.home.add(V(0, Math.max(0.7, to.a.height * 0.5), 0));
    const s = from.side === 'hero' ? 1 : -1;
    const r = (2.7 + Math.max(to.a.height, from.a.height * 0.8) * 1.15 + to.a.radius) * close * (isTall() ? 1.12 : 1);
    const side = to.home.x > from.home.x ? -1 : 1;
    // behind the attacker's shoulder and to one side
    return { pos: V(c.x + side * r * 0.62, c.y + 0.45 + r * 0.16, c.z - s * r * 0.78), at: V(c.x, c.y, c.z - s * 0.3) };
  }

  private body(f: Fig): SpellTarget {
    const p = f.a.root.position;
    const h = f.a.height;
    return { foot: V(p.x, 0, p.z), mid: V(p.x, p.y + h * 0.5, p.z), height: h, radius: f.a.radius };
  }
  private screen(f: Fig, up = 0.5) {
    const p = f.a.root.position;
    return toScreen(V(p.x, p.y + f.a.height * up, p.z));
  }

  private follow() {
    // a hero right in front of the lens steps out of the picture
    for (const f of this.figs.hero) {
      const p = f.a.root.position;
      const near = Math.hypot(p.x - camera.position.x, p.z - camera.position.z) < 1.75 && p.y + f.a.height > camera.position.y - 1.6;
      if (near === f.out) f.a.setVisible((f.out = !near));
    }
    for (const f of this.figs.enemy) {
      const p = f.out && this.shown.enemy[f.idx].hp > 0 ? this.screen(f, 1.08) : null;
      this.hud.tagAt(f.idx, p?.ok ? { x: p.x, y: Math.max(112, p.y) } : null);
    }
  }

  // ------------------------------------------------------------------ the story of the fight

  private syncShown() {
    const f = (u: Unit) => ({ hp: u.hp, mp: u.mp, status: { ...u.status } });
    this.shown = { hero: this.b.heroes.map(f), enemy: this.b.enemies.map(f) };
  }
  private cards() {
    this.b.heroes.forEach((u, i) => this.hud.hero(i, { hp: this.shown.hero[i].hp, mhp: u.mhp, mp: this.shown.hero[i].mp, mmp: u.mmp }));
  }

  /** A line stays long enough to read; a tap moves on. */
  private read(text: string, long = false): Promise<void> {
    return new Promise((resolve) => {
      const from = clock.now;
      const t = wait(readMs(text, long) * (this.auto && !long ? 0.7 : 1));
      const skip = () => clock.now - from > 250 && t.cancel();
      window.addEventListener('pointerdown', skip);
      window.addEventListener('keydown', skip);
      void t.then(() => {
        window.removeEventListener('pointerdown', skip);
        window.removeEventListener('keydown', skip);
        resolve();
      });
    });
  }
  private async labelRead() {
    const left = this.labelUntil - clock.now;
    this.labelUntil = 0;
    if (left > 0) await wait(left);
  }

  async run(uncover: () => void): Promise<BattleResult> {
    const { b, hud, rig } = this;
    this.cards();
    const names = b.enemies.filter((e) => !e.reserve).map((e) => e.enemy!.name);
    // the opening: sweep in on the foes, then back over the party
    const F = this.live('enemy');
    const c = this.mean(F);
    if (b.boss) {
      const span = Math.max(...F.map((f) => Math.abs(f.home.x - c.x) + f.a.radius));
      // `h` is how much of the picture they need, by height or by width
      const h = Math.max(this.bossH, span * (isTall() ? 2.1 : 1));
      rig.go({ pos: V(c.x - 1.5 - h * 0.4, 0.35, c.z - h * 1.7 - 2), at: V(c.x, this.bossH * 0.6, c.z) }, 0);
      rig.go({ pos: V(c.x + 1 + h * 0.3, h * 0.5 + 0.3, c.z - h * 1.55 - 1.8), at: V(c.x, this.bossH * 0.5, c.z) }, 2300, ease.out);
      uncover();
      await wait(350);
      hud.caption(names[0], 'attacks!', 'boss');
      for (const f of F) void f.a.play('attack2').then(() => this.rest(f));
      shake(0.09, 700);
      sfx('encounter');
      await wait(1500);
    } else {
      rig.go({ pos: V(c.x - 2.4, 0.9, c.z - 3.8), at: V(c.x, c.y, c.z) }, 0);
      rig.go({ pos: V(c.x + 1.2, 1.9, c.z - 5.2), at: V(c.x, c.y * 0.8, c.z - 0.5) }, 1000, ease.inOut);
      uncover();
      await wait(250);
      hud.message(names.length > 1 ? 'Monsters appeared!' : `A ${names[0]} appeared!`);
      await wait(850);
    }
    hud.shown(true);
    rig.go(this.wide(), 900);
    await wait(b.boss ? 700 : 500);
    this.allChips();
    for (const line of b.opening ?? []) {
      hud.message(line);
      await this.read(line, true);
    }
    hud.message('');
    if (!hasFlag(game(), 'tut_tide')) {
      setFlag(game(), 'tut_tide');
      hud.pulseTide();
      await ui.say('The bar at the top is the Dawn Tide. Attacks, fire and healing push it toward the sun; monsters drag it toward the moon.');
      await ui.say('At DAWN your party hits and heals harder. At DUSK the monsters do. Keep the light on your side!');
    }
    while (!b.over) {
      const acts = await this.chooseActions();
      this.syncShown();
      const evs = runRound(b, game(), acts);
      await this.play(evs);
      this.syncShown();
      this.cards();
      this.allChips();
      if (!b.over) rig.go(this.wide(), 450);
    }
    return this.finish();
  }

  // ------------------------------------------------------------------ choosing

  private stopAuto() {
    if (!this.auto) return;
    this.auto = false;
    this.hud.showStop(false);
    sfx('cancel');
    ui.toast('Auto off', 900);
  }

  private async chooseActions(): Promise<(Action | undefined)[]> {
    if (this.auto) return this.auto === 'allout' ? allOutActs(this.b, game()) : this.autoActs();
    const acts = await this.chooseEach();
    this.lastActs = acts;
    return acts;
  }

  private firstFoe() {
    return Math.max(0, this.b.enemies.findIndex((e) => e.hp > 0));
  }
  /** Everyone who can act attacks the first standing foe. */
  private autoActs(): (Action | undefined)[] {
    const t = this.firstFoe();
    return this.b.heroes.map((u) => (canAct(u) ? { kind: 'attack', target: t } : undefined));
  }

  /** Last round's actions again, fixed up where they no longer work (fallen foe, no MP, none of an item left). */
  private repeatActs(): (Action | undefined)[] {
    const st = game();
    const foe = this.firstFoe();
    const last = this.lastActs ?? [];
    const acts: (Action | undefined)[] = this.b.heroes.map((u, i) => {
      if (!canAct(u)) return undefined;
      const a = last[i];
      const attack: Action = { kind: 'attack', target: foe };
      if (!a) return attack;
      const fix = (t: number) => (this.b.enemies[t]?.hp > 0 ? t : foe);
      if (a.kind === 'attack') return { ...a, target: fix(a.target) };
      if (a.kind === 'skill') {
        const sk = SKILLS[a.skill];
        if (!canUseSkill(this.b, u, sk)) return attack;
        return sk.target === 'enemy' ? { ...a, target: fix(a.target) } : a;
      }
      if (a.kind === 'item') return (st.inv[a.item] ?? 0) > 0 ? a : attack;
      return a;
    });
    // a partner keeps assisting only if the Dawn Art they joined is still on
    return acts.map((a, i) => {
      if (a?.kind !== 'assist') return a;
      const by = acts[a.by];
      return by?.kind === 'skill' && SKILLS[by.skill]?.pair ? a : canAct(this.b.heroes[i]) ? { kind: 'attack', target: foe } : undefined;
    });
  }

  private prevActor(i: number) {
    let j = i - 1;
    while (j >= 0 && !canAct(this.b.heroes[j])) j--;
    return j;
  }

  private async chooseEach(): Promise<(Action | undefined)[]> {
    const { b } = this;
    const acts: (Action | undefined)[] = [];
    let i = 0;
    while (i < b.heroes.length) {
      const u = b.heroes[i];
      if (acts[i]?.kind === 'assist') {
        i++;
        continue;
      }
      if (!canAct(u)) {
        acts[i++] = undefined;
        continue;
      }
      const a = await this.chooseFor(i, this.prevActor(i) < 0);
      if (a === 'auto' || a === 'allout') {
        this.auto = a === 'auto' ? 'attack' : 'allout';
        this.hud.active(-1);
        // the tap that started it must not stop it
        setTimeout(() => this.hud.showStop(!!this.auto), 0);
        return a === 'allout' ? allOutActs(b, game()) : this.autoActs();
      }
      if (a === 'repeat') {
        this.hud.active(-1);
        return this.repeatActs();
      }
      if (a === 'back') {
        let j = i - 1;
        while (j >= 0 && (!canAct(b.heroes[j]) || acts[j]?.kind === 'assist')) j--;
        if (j >= 0) {
          i = j;
          // undo the Dawn Art partner that hero had claimed
          acts.forEach((x, k) => {
            if (x?.kind === 'assist' && x.by === j) acts[k] = undefined;
          });
        }
        continue;
      }
      acts[i] = a;
      const art = a.kind === 'skill' ? SKILLS[a.skill] : undefined;
      if (art?.pair) {
        const p = artPartner(b, u, art);
        if (p) {
          // an earlier choice of the partner's is replaced; a Dawn Art they started is cancelled
          const had = acts[p.idx];
          if (had?.kind === 'skill' && SKILLS[had.skill]?.pair) {
            acts.forEach((x, k) => {
              if (x?.kind === 'assist' && x.by === p.idx) acts[k] = { kind: 'defend' };
            });
          }
          acts[p.idx] = { kind: 'assist', by: i };
        }
      }
      i++;
    }
    this.hud.active(-1);
    return acts;
  }

  private battleItems() {
    const st = game();
    return Object.keys(st.inv).filter((id) => ITEMS[id]?.kind === 'use' && st.inv[id] > 0);
  }

  private async chooseFor(i: number, first: boolean): Promise<Action | 'back' | 'auto' | 'allout' | 'repeat'> {
    const { b, hud, rig } = this;
    const u = b.heroes[i];
    const f = this.fig('hero', i);
    const st = game();
    hud.active(i);
    const mark = onTick((() => { let left = 0; return (dt: number) => { if ((left -= dt) > 0) return; left = 700; ring(V(f.home.x, 0.05, f.home.z), 0xffe0a0, 1.5, 900, { from: 0.9, power: 1.1 }); }; })());
    try {
      for (;;) {
        rig.go(this.shoulder(f), 420);
        const c = await hud.command({ name: u.name, round: first, repeat: !!this.lastActs, back: this.prevActor(i) >= 0, run: b.canRun, item: this.battleItems().length > 0 });
        if (c === 'auto' || c === 'allout' || c === 'repeat' || c === 'back') return c;
        if (c === 'attack') {
          const t = await this.pick('enemy', false, u);
          if (t < 0) continue;
          return { kind: 'attack', target: t };
        }
        if (c === 'skill') {
          const ids = [...heroSkills(u.hero!), ...heroArts(st, u.id)];
          const sk = ids.map((id) => skillFor(st, id));
          // tap a skill once to read what it does, tap it again (or Use) to use it
          const r = await ui.choose(
            sk.map((s) => ({ id: s.id, label: s.name, right: s.tide ? (s.tide === 'dawn' ? 'Dawn' : 'Dusk') : `${skillCost(b, s, u)} MP`, rightTone: s.tide ? 'gold' as const : 'mp' as const, disabled: !canUseSkill(b, u, s), color: s.tide ? 0xffe39a : undefined })),
            { place: 'bottom', cls: 'bskills', title: `${u.name}  MP ${u.mp}/${u.mmp}`, tapSelects: true, start: Math.max(0, ids.indexOf(this.lastSkill[u.id] ?? '')), help: (k) => [sk[k].desc, skillFacts(sk[k], u.id)], action: 'Use' },
          );
          if (r < 0) continue;
          const s = sk[r];
          this.lastSkill[u.id] = s.id;
          const t = await this.pickFor(s.target, u);
          if (t === null) continue;
          return { kind: 'skill', skill: s.id, target: t };
        }
        if (c === 'item') {
          const ids = this.battleItems();
          const r = await ui.choose(ids.map((id) => ({ id, label: ITEMS[id].name, right: `×${st.inv[id]}` })), { place: 'bottom', cls: 'bskills', title: 'Items', tapSelects: true, help: (k) => ITEMS[ids[k]].desc, action: 'Use' });
          if (r < 0) continue;
          const it = ITEMS[ids[r]];
          if (it.effect?.damage || it.effect?.escape) return { kind: 'item', item: it.id, target: 0 };
          const t = await this.pickFor(it.effect?.revive ? 'deadAlly' : 'ally', u);
          if (t === null) continue;
          return { kind: 'item', item: it.id, target: t };
        }
        if (c === 'defend') {
          void f.a.play('defend');
          return { kind: 'defend' };
        }
        return { kind: 'run' };
      }
    } finally {
      mark();
    }
  }

  private async pickFor(t: string, u: Unit): Promise<number | null> {
    if (t !== 'enemy' && t !== 'ally' && t !== 'deadAlly') return 0;
    const r = await this.pick(t === 'enemy' ? 'enemy' : 'hero', t === 'deadAlly', u);
    return r < 0 ? null : r;
  }

  private async pick(side: Side, dead: boolean, u: Unit): Promise<number> {
    const units = side === 'enemy' ? this.b.enemies : this.b.heroes;
    const list = units.filter((x) => (dead ? x.hp <= 0 : x.hp > 0)).map((x) => x.idx);
    if (!list.length) return -1;
    this.rig.go(side === 'enemy' ? this.foes() : this.party(this.figs.hero), 380);
    let cur = this.fig(side, list[0]);
    let left = 0;
    const off = onTick((dt) => {
      if ((left -= dt) > 0) return;
      left = 420;
      ring(V(cur.home.x, 0.06, cur.home.z), side === 'enemy' ? 0xff8050 : 0x80ffa0, cur.a.radius * 3.2, 700, { from: cur.a.radius * 1.4, power: 1.8 });
    });
    const same = new Map<string, number>();
    const names = list.map((i) => {
      const n = units[i].name;
      if (list.filter((j) => units[j].name === n).length < 2) return n;
      same.set(n, (same.get(n) ?? 0) + 1);
      return `${n} ${same.get(n)}`;
    });
    const r = await this.hud.target({
      side, list, names,
      at: (i) => { const f = this.fig(side, i); const m = this.screen(f, 0.5); const t = this.screen(f, 1); return { x: m.x, y: m.y, r: Math.abs(m.y - t.y) }; },
      onMove: (i) => { cur = this.fig(side, i); left = 0; },
    });
    off();
    void u;
    return r;
  }

  // ------------------------------------------------------------------ playback

  private rest(f: Fig) {
    const s = this.shown[f.side][f.idx];
    void f.a.play(s.hp <= 0 ? 'dead' : s.status.sleep ? 'sleep' : 'ready');
  }

  private async play(evs: Ev[]) {
    const { hud } = this;
    for (let n = 0; n < evs.length; n++) {
      const e = evs[n];
      const next = evs[n + 1];
      /** the next blow of the same move lands on its heels */
      const more = next?.t === e.t && 'idx' in next && 'idx' in e && next.idx !== e.idx;
      switch (e.t) {
        case 'act':
          await this.act(e, evs.slice(n + 1));
          break;
        case 'dmg': {
          const f = this.fig(e.side, e.idx);
          this.shown[e.side][e.idx].hp = e.hp;
          this.pop(f, `${e.amount}`, e.crit ? 'crit' : e.weak ? 'weak' : e.resist ? 'resist' : e.side === 'hero' ? 'hurt' : 'dmg', e.weak ? 'Weak!' : e.resist ? 'Resist' : e.crit ? 'Critical!' : undefined);
          this.hurt(f, !!e.crit || !!e.weak);
          this.cards();
          await this.w(more ? 110 : e.crit ? 460 : 330);
          break;
        }
        case 'miss':
          this.pop(this.fig(e.side, e.idx), 'Miss', 'miss');
          void this.dodge(this.fig(e.side, e.idx));
          sfx('miss');
          await this.w(300);
          break;
        case 'heal':
          this.shown[e.side][e.idx].hp = e.hp;
          this.pop(this.fig(e.side, e.idx), `${e.amount}`, 'heal');
          burst(this.body(this.fig(e.side, e.idx)).mid, 0x90ffa8, { n: 6, speed: 0.6, up: 1.4, gravity: 0, size: 0.16, tex: 'star' });
          this.cards();
          await this.w(more ? 110 : 300);
          break;
        case 'mp':
          this.shown[e.side][e.idx].mp = e.mp;
          this.pop(this.fig(e.side, e.idx), `${e.amount}`, 'mp');
          this.cards();
          await this.w(more ? 110 : 300);
          break;
        case 'spend':
          this.shown[e.side][e.idx].mp = e.mp;
          this.cards();
          break;
        case 'ko':
          this.shown[e.side][e.idx].hp = 0;
          this.shown[e.side][e.idx].status = {};
          await this.ko(this.fig(e.side, e.idx));
          break;
        case 'revive': {
          const f = this.fig('hero', e.idx);
          this.shown.hero[e.idx].hp = e.hp;
          pillar(f.home, 0xfff0b0, 1.2, 6, 800);
          lightUp(this.body(f).mid, 0xfff0b0, 1.8, 800);
          sfx('holy');
          this.pop(f, 'Revived', 'heal');
          this.rest(f);
          this.chips('hero', e.idx);
          this.cards();
          await this.w(500);
          break;
        }
        case 'status':
          await this.status(e);
          break;
        case 'msg':
        case 'fail':
          await this.labelRead();
          hud.message(e.text);
          await this.read(e.text, e.t === 'msg' && e.long);
          hud.message('');
          break;
        case 'tide':
          await this.tide(e);
          break;
        case 'join':
          await this.join(this.fig('enemy', e.idx), e.hp);
          break;
        case 'guard':
          this.chips('enemy', e.idx);
          glowAt(this.body(this.fig('enemy', e.idx)).mid, 0xc0e8ff, 3, 350);
          await this.w(140);
          break;
        case 'look': {
          const f = this.fig('enemy', e.idx);
          const m = this.body(f);
          f.a.recolor(e.tint);
          sfx('buff');
          glowAt(m.mid, e.tint, 4, 500);
          lightUp(m.mid.add(V(0, 0.5, -1)), e.tint, 2, 600);
          burst(m.mid, e.tint, { n: 26, speed: 2.4, up: 2, spread: f.a.radius, gravity: 0, life: 900, tex: 'star', size: 0.26 });
          break;
        }
        case 'learn':
          this.learn(this.fig('enemy', e.idx), ELEMENT_TINT[e.element]);
          break;
        case 'escape':
          await this.escape(e.foe);
          break;
      }
    }
    await this.labelRead();
    await this.pending;
    hud.message('');
  }

  private pop(f: Fig, text: string, kind: Parameters<BattleHud['pop']>[2], sub?: string) {
    const p = this.screen(f, 0.92);
    this.hud.pop(p, text, kind, sub);
  }

  private async act(e: Extract<Ev, { t: 'act' }>, rest: Ev[]) {
    const { hud, rig } = this;
    const f = this.fig(e.side, e.idx);
    await this.pending;
    await this.labelRead();
    hud.message(e.label, 'label');
    // a boss's move name stays up while the blows land, and long enough to read
    const boss = e.side === 'enemy' && this.b.boss && !!this.unit(f).enemy?.boss;
    if (e.label && e.side === 'enemy' && this.b.boss) this.labelUntil = clock.now + LABEL_MS;
    const sk = byName.get(e.label);
    const pair = e.side === 'hero' && !!sk?.pair;
    const shard = e.side === 'hero' && !!sk?.tide && !sk.pair;
    // the hit was just before a KO of the last foe, or it is an Art, or a boss's released wind-up
    const grand = pair || shard || (boss && !!e.label && e.fx !== 'attack' && e.targets.length > 1);
    const T = e.targets.map((t) => this.fig(t.side, t.idx)).filter(Boolean);
    const q = this.q;
    const magic = !MELEE.has(e.fx) && e.fx !== 'defend';
    const crit = rest.find((r) => r.t === 'dmg');
    const big = grand || (crit?.t === 'dmg' && !!crit.crit);

    if (e.fx === 'defend') {
      sfx('buff');
      void f.a.play('defend');
      ring(V(f.home.x, 0.05, f.home.z), 0x90c0ff, 1.8, 500);
      if (e.label) await this.w(260);
      hud.message('');
      return;
    }

    if (!magic && T.length) {
      const single = T.length === 1;
      const t = T[0];
      const steal = e.fx === 'steal';
      const goal = single ? t.home : this.mean(T, 0);
      const dir = goal.subtract(f.home);
      dir.y = 0;
      const dist = dir.length() || 1;
      dir.scaleInPlace(1 / dist);
      const reach = f.a.radius * 0.75 + (single ? t.a.radius * 0.8 : 0.9) + 0.42;
      const spot = f.home.add(dir.scale(Math.max(0.2, dist - reach) * (f.a.radius > 1.1 ? 0.8 : 1)));
      const yaw = Math.atan2(dir.x, dir.z);
      if (single) rig.go(this.clash(f, t, big ? 0.85 : 1), 300 * q + 60);
      else rig.go(e.side === 'hero' ? this.foes(T) : this.party(T), 380 * q);
      f.a.turn(yaw, 100);
      void f.a.play(f.a.flying ? 'walk' : 'run', { speed: 1.7 });
      const from = f.a.root.position.clone();
      const ms = clamp(dist * 60, 180, 340) * q;
      if (!f.a.flying) burst(f.home.add(V(0, 0.08, 0)), this.arena.dust, { n: 6, speed: 0.8, up: 0.6, gravity: 1, size: 0.3, size1: 0.6, tex: 'smoke', add: false, power: 1, life: 450 });
      await tween(ms, (k) => B.Vector3.LerpToRef(from, spot, k, f.a.root.position), ease.inOut);
      const act: Act = big || (sk && !steal) ? 'attack2' : steal ? 'interact' : 'attack';
      const tm = f.a.timing(act);
      const sp = Math.max(1, (tm.ms * tm.hit) / (big ? 420 : 300)) / q;
      const swing = f.a.play(act, { speed: sp });
      if (big) glowAt(f.a.root.position.add(V(0, f.a.height * 0.7, 0)), pair ? 0xffe08a : 0xfff0d0, 2, 300);
      await wait((tm.ms * tm.hit) / sp);
      // the blow: a held breath, a flash, a shove of the camera
      sfx(steal ? 'cursor' : e.side === 'hero' ? 'hit' : 'enemyHit');
      if (steal) void spell('steal', T.map((x) => this.body(x)), { quick: !!this.auto });
      else for (const x of T) strike(this.body(x), e.fx === 'bite' ? 'bite' : 'slash', e.fx === 'poison' ? 0xc070ff : grand ? 0xffe6a0 : 0xfff0d0, big);
      if (e.fx === 'poison') void spell('poison', T.map((x) => this.body(x)), { quick: true });
      if (grand) void spell('holy', T.map((x) => this.body(x)), { quick: true, grand: true });
      rig.punchZ = big ? 0.75 : 0.32;
      shake(big ? 0.14 : 0.05, big ? 380 : 170);
      clock.speed *= 0.25;
      setTimeout(() => (clock.speed *= 4), big ? 110 : 45);
      this.pending = (async () => {
        await wait(230 * q);
        await Promise.race([swing, wait(300 * q)]);
        // back to its place, still facing the fight
        const p0 = f.a.root.position.clone();
        void f.a.play(f.a.flying ? 'walk' : 'run', { speed: 1.5 });
        f.a.turn(yaw + Math.PI, 80);
        await tween(ms * 1.05, (k) => B.Vector3.LerpToRef(p0, f.home, k, f.a.root.position), ease.inOut);
        f.a.turn(f.yaw, 130);
        this.rest(f);
      })();
    } else {
      // a spell: the caster gathers light, then the camera goes to where it lands
      const col = FX_COLOR[e.fx] ?? 0xffffff;
      const item = e.fx === 'item';
      const act: Act = item ? 'item' : grand ? 'castLong' : 'cast';
      const tm = f.a.timing(act);
      const p = f.a.root.position;
      const partner = pair ? this.fig('hero', this.b.heroes.findIndex((h) => sk!.pair!.includes(h.id as never) && h.idx !== e.idx)) : undefined;
      const cast = grand ? 760 * q : 380 * q;
      const sp = Math.max(0.8, (tm.ms * tm.hit) / cast);
      if (grand) {
        const l = partner ? [f, partner] : [f];
        const m = this.mean(l, 0.65);
        const s = e.side === 'hero' ? 1 : -1;
        const h = Math.max(...l.map((x) => x.a.height));
        const d = (h * 1.7 + 1.5 + (partner ? Math.abs(f.home.x - partner.home.x) * 1.2 : 0)) * (isTall() ? 1 : 0.9);
        rig.go({ pos: V(m.x + s * d * 0.35, m.y * 0.75, m.z + s * d), at: m }, 0);
        rig.go({ pos: V(m.x - s * d * 0.3, m.y * 1.1 + 0.2, m.z + s * d * 0.85), at: m }, cast + 350, ease.out);
      } else if (e.side === 'hero') rig.go(this.shoulder(f), 260 * q);
      else rig.go(this.foes([f]), 260 * q);
      for (const x of partner ? [f, partner] : [f]) {
        void x.a.play(act, { speed: sp }).then(() => this.rest(x));
        const q0 = x.a.root.position;
        if (!item) {
          decal(V(q0.x, 0, q0.z), pair ? 0xffd870 : col, 1.3 + x.a.radius * 1.2, cast + 500, 'rune', true, 2.2);
          lightUp(q0.add(V(0, x.a.height * 0.7, 0.4)), col, grand ? 2.2 : 1.1, cast + 200, 6);
          for (let i = 0; i < (grand ? 26 : 13); i++) {
            const a = Math.random() * 6.3;
            const r = x.a.radius + 0.4;
            puff({ pos: q0.add(V(Math.cos(a) * r, 0.05, Math.sin(a) * r)), vel: V(-Math.sin(a) * 1.2, 1.6 + Math.random() * 1.4, Math.cos(a) * 1.2), pull: { to: q0.add(V(0, x.a.height * 0.95, 0)), force: 5 }, life: 620, delay: Math.random() * cast * 0.7, size: 0.15, size1: 0.04, color: pair ? 0xffe08a : col, power: 2 });
          }
        }
      }
      if (grand) {
        sfx('buff');
        pillar(V(p.x, 0, p.z), pair ? 0xffe08a : col, 1.5, 7, cast + 300, 1.1);
      }
      await wait(cast);
      if (T.length) {
        const foes = T[0].side === 'enemy';
        rig.go(foes ? this.foes(T) : this.party(T), grand ? 1 : 240 * q);
        if (!grand) {
          // the spell flies there
          const to = this.mean(T);
          const p0 = p.add(V(0, f.a.height * 0.8, 0));
          if (foes !== (e.side === 'enemy')) for (let k = 0; k < 7; k++) puff({ pos: p0, vel: to.subtract(p0).scale(1000 / 200), life: 200, delay: k * 12, size: 0.5 - k * 0.05, size1: 0.3, color: col, power: 2 });
        }
        await wait(grand ? 60 : 170 * q);
      }
      const snd: Record<string, Parameters<typeof sfx>[0]> = { fire: 'fire', ice: 'ice', bolt: 'bolt', holy: 'holy', dark: 'dark', meteor: 'bolt', heal: 'heal', item: 'heal', buff: 'buff', sleep: 'ice', smoke: 'run' };
      sfx(snd[e.fx] ?? 'buff');
      if (grand) rig.punchZ = 0.4;
      const where = e.fx === 'smoke' ? this.live('hero') : T;
      await spell(e.fx, where.map((x) => this.body(x)), { grand, quick: !!this.auto });
    }
    if (e.label && !(e.side === 'enemy' && this.b.boss)) {
      await this.w(120);
      hud.message('');
    }
  }

  private hurt(f: Fig, hard: boolean) {
    f.a.flash(hex(f.side === 'hero' ? 0xff5040 : 0xffffff), 0.85);
    void wait(80).then(() => f.a.flash(null));
    if (f.side === 'hero') this.hud.hurt(f.idx);
    if (this.shown[f.side][f.idx].hp > 0) void f.a.play('hurt', { speed: 1.3 }).then(() => this.rest(f));
    const back = (f.side === 'hero' ? -1 : 1) * (hard ? 0.4 : 0.2) / Math.max(1, f.a.radius);
    const z = f.home.z;
    void tween(90, (k) => (f.a.root.position.z = z + back * k), ease.out).then(() => tween(220, (k) => (f.a.root.position.z = z + back * (1 - k))));
    if (hard) shake(0.12, 260);
  }

  private async dodge(f: Fig) {
    void f.a.play('dodge').then(() => this.rest(f));
    const x = f.home.x;
    await tween(130, (k) => (f.a.root.position.x = x + 0.45 * k), ease.out);
    await tween(240, (k) => (f.a.root.position.x = x + 0.45 * (1 - k)));
  }

  private async ko(f: Fig) {
    sfx('ko');
    this.chips(f.side, f.idx);
    this.cards();
    if (f.side === 'hero') {
      void f.a.play('die', { hold: true }).then(() => void (this.shown.hero[f.idx].hp <= 0 && f.a.play('dead')));
      await this.w(380);
      return;
    }
    const big = !!this.unit(f).enemy?.boss;
    const last = !this.live('enemy').length;
    this.clearExtras(f);
    void f.a.play('die', { hold: true, speed: big ? 0.9 : 1.4 });
    if (big && last) {
      // a long farewell for a boss
      this.rig.go(this.foes([f]), 500);
      for (let k = 0; k < 6; k++) {
        const m = this.body(f);
        const p = m.mid.add(V((Math.random() - 0.5) * m.radius * 1.6, (Math.random() - 0.5) * m.height * 0.7, -0.4));
        glowAt(p, 0xffe0b0, 2.6, 300);
        burst(p, 0xffd080, { n: 12, speed: 4, up: 3, mode: 'stretch', size: 0.09, power: 2.4 });
        shake(0.1, 220);
        sfx('hit');
        await wait(190 - k * 14);
      }
      lightUp(this.body(f).mid, 0xfff0d0, 4, 900, 16);
      glowAt(this.body(f).mid, 0xffffff, 9, 700, 1.6);
      shake(0.2, 700);
    }
    dissolve(this.body(f), big ? 0xffd890 : 0xc8a0ff);
    const gone = tween(big ? 1100 : 620, (k) => f.a.fade(1 - k), ease.linear).then(() => {
      if (this.shown.enemy[f.idx].hp <= 0) {
        f.a.setVisible(false);
        f.out = false;
      }
    });
    await (big ? gone : this.w(420));
  }

  /** A helper steps in, or a fallen twin gets back up. */
  private async join(f: Fig, hp: number) {
    this.shown.enemy[f.idx].hp = hp;
    f.out = true;
    f.a.setVisible(true);
    f.a.fade(1);
    f.a.root.position.copyFrom(f.home);
    void f.a.play('ready');
    sfx('encounter');
    decal(f.home, 0xb070ff, f.a.radius * 3.4, 900, 'rune', true, 2);
    pillar(f.home, 0xa060ff, f.a.radius * 2.2, 5, 700, 1);
    await tween(340 * this.q, (k) => { f.a.fade(k); f.a.root.position.y = (1 - k) * 1.4; }, ease.out);
    f.a.root.position.y = f.home.y;
    this.chips('enemy', f.idx);
  }

  private async status(e: Extract<Ev, { t: 'status' }>) {
    const f = this.fig(e.side, e.idx);
    const cur = this.shown[e.side][e.idx].status;
    if (e.status === 'cure') Object.assign(cur, { poison: false, sleep: 0, doom: 0 });
    else Object.assign(cur, { [e.status]: e.status === 'poison' || e.status === 'marked' ? e.on : (e.left ?? (e.on ? 1 : 0)) });
    this.chips(e.side, e.idx);
    const m = this.body(f);
    if (e.on && e.status !== 'cure') {
      const label: Record<string, string> = { poison: 'Poisoned', sleep: 'Asleep', atkUp: 'ATK up', defUp: 'Warded', frostUp: 'Frost Ward', doom: 'Doomed', bound: 'Chained', marked: 'Marked' };
      this.pop(f, label[e.status] ?? '', 'status');
      const c: Record<string, number> = { poison: 0xb060e8, sleep: 0x90a8ff, atkUp: 0xff8a50, defUp: 0xffd070, frostUp: 0x90e0ff, doom: 0xff4070, bound: 0xc0c4d8, marked: 0xff5050 };
      glowAt(m.mid, c[e.status] ?? 0xffffff, 1.8, 400, 1.1);
      ring(V(m.foot.x, 0.06, m.foot.z), c[e.status] ?? 0xffffff, 2, 500);
      if (e.status === 'bound') for (let k = 0; k < 3; k++) puff({ pos: m.foot.add(V(0, 0.35 + k * 0.3, 0)), life: 800, size: 2.2, size1: m.radius * 2.6, color: 0xd0d4e8, tex: 'ring', mode: 'flat', power: 1.4 });
      if (e.status === 'marked') puff({ pos: m.mid, life: 700, size: 3, size1: 1, color: 0xff4040, tex: 'rune', power: 1.8, spin: 2 });
      if (e.status === 'sleep') this.rest(f);
    } else if (e.status === 'cure') {
      this.pop(f, 'Cured', 'heal');
      this.rest(f);
    } else if (e.status === 'sleep' && this.shown[e.side][e.idx].hp > 0) this.rest(f);
    await this.w(320);
  }

  private setTide(v: number) {
    this.tideNow = v;
    this.hud.setTide(v);
    this.arena.tide(v / 100);
  }
  private async tide(e: Extract<Ev, { t: 'tide' }>) {
    const was = tidePhase(e.from);
    const now = tidePhase(e.tide);
    this.hud.setTide(e.tide);
    const from = this.tideNow;
    void tween(500, (k) => this.arena.tide(lerp(from, e.tide, k) / 100));
    this.tideNow = e.tide;
    if (now === was) return;
    if (now === 'twilight') return void (await this.w(150));
    sfx(now === 'dawn' ? 'holy' : 'dark');
    this.hud.caption(now === 'dawn' ? 'Dawn' : 'Dusk', now === 'dawn' ? 'The light is with you' : 'The dark presses in', now);
    this.rig.go(this.wide(), 500);
    const c = now === 'dawn' ? 0xffd070 : 0x8040ff;
    ring(V(0, 0.06, 0.5), c, 16, 1100, { power: 1.4 });
    for (let i = 0; i < 40; i++) puff({ pos: V((Math.random() - 0.5) * 8, 0.1 + Math.random(), (Math.random() - 0.3) * 8), vel: V(0, now === 'dawn' ? 2 : 0.8, 0), life: 1200, delay: Math.random() * 500, size: 0.2, size1: 0.03, color: c, tex: now === 'dawn' ? 'star' : 'glow', power: 2 });
    await this.w(900);
  }

  /** Wrapped in the light of the element it has just learned to resist (a second lesson replaces the first). */
  private learn(f: Fig, tint: number) {
    f.aura?.();
    const m0 = this.body(f);
    sfx('buff');
    glowAt(m0.mid, tint, 4, 500);
    const l: Lamp = { pos: m0.mid.add(V(0, 0.4, -1)), color: hex(tint), power: 1.1, range: 6, flicker: 0.05 };
    lamps.add(l);
    let left = 0;
    const off = onTick((dt) => {
      l.pos.copyFrom(this.body(f).mid).addInPlaceFromFloats(0, 0.4, -1);
      if ((left -= dt) > 0) return;
      left = 60;
      const m = this.body(f);
      const a = Math.random() * 6.3;
      puff({ pos: m.foot.add(V(Math.cos(a) * m.radius * 1.15, 0.05, Math.sin(a) * m.radius * 1.15)), vel: V(0, m.height * 0.9, 0), life: 1000, size: 0.42, size1: 0.1, color: tint, power: 1.5 });
    });
    f.aura = () => { off(); lamps.delete(l); f.aura = undefined; };
  }

  private async escape(foe?: string) {
    sfx('run');
    this.hud.message(foe ?? 'Escaped!');
    const l = this.live(foe ? 'enemy' : 'hero');
    if (!foe) this.rig.go(this.wide(), 300);
    for (const f of l) {
      const z = f.home.z;
      const s = foe ? 1 : -1;
      f.a.turn(foe ? 0.4 : Math.PI, 120);
      void f.a.play('run', { speed: 1.4 });
      void tween(900, (k) => { f.a.root.position.z = z + s * 6 * k; if (foe) f.a.fade(1 - k); }, ease.in);
    }
    await this.w(foe ? 1200 : 700);
  }

  // ------------------------------------------------------------------ what hangs around a fighter

  private allChips() {
    this.b.heroes.forEach((_, i) => this.chips('hero', i));
    this.b.enemies.forEach((_, i) => this.chips('enemy', i));
  }

  private chips(side: Side, idx: number) {
    const f = this.fig(side, idx);
    const u = this.unit(f);
    const s = this.shown[side][idx];
    if (s.hp <= 0) {
      this.hud.chips(side, idx, []);
      this.clearExtras(f);
      return;
    }
    const st = s.status;
    const keys: string[] = (['bound', 'marked', 'doom', 'poison', 'sleep', 'atkUp', 'frostUp', 'defUp'] as const).filter((k) => st[k] && !(k === 'defUp' && st.frostUp));
    const wind = !!u.charging || mechBrace(u);
    if (wind) keys.unshift('charge');
    if (u.stance) keys.unshift(u.stance === 'blades' ? 'blades' : 'mirror');
    if (u.shell) keys.unshift('shell');
    if (u.m?.barrier) keys.unshift('barrier');
    if (u.m?.rewind) keys.unshift('rewind');
    if (u.m?.echo) keys.unshift('echo');
    this.hud.chips(side, idx, keys.map((key): Chip => ({ key, count: key === 'doom' ? st.doom : undefined })));
    if (side === 'hero') return;
    // a boss winding up a big attack draws the light out of the air
    if (wind && !f.gather) {
      const stop = gather(() => this.body(f).mid, 0xffa040, 1.6 + f.a.radius, 1 + f.a.radius * 0.4);
      const l: Lamp = { pos: this.body(f).mid.add(V(0, 0, -1)), color: hex(0xff8030), power: 1.6, range: 8, flicker: 0.25 };
      lamps.add(l);
      f.gather = () => { stop(); lamps.delete(l); f.gather = undefined; };
    } else if (!wind) f.gather?.();
    this.setGuard(f, u.m?.barrier ? 'barrier' : u.shell ? 'shell' : u.stance ? u.stance : null);
  }

  /** A bubble round a guarded foe: glass (shell), violet (barrier), silver (mirror stance), red (blades). */
  private setGuard(f: Fig, kind: string | null) {
    if ((f.guard?.kind ?? null) === kind) return;
    if (f.guard) {
      const m = f.guard.mesh;
      f.guard.off();
      burst(m.position.clone(), 0xd0f0ff, { n: 22, speed: 3.4, up: 2.5, spread: f.a.radius, tex: 'shard', spin: 8, size: 0.24, life: 700, gravity: 7 });
      m.material?.dispose();
      m.dispose();
      f.guard = undefined;
    }
    if (!kind) return;
    const col = { shell: 0x9fe8ff, barrier: 0xb070ff, mirror: 0xe0ecff, blades: 0xff6040 }[kind] ?? 0xffffff;
    const mesh = B.MeshBuilder.CreateIcoSphere('guard', { radius: 1, subdivisions: kind === 'barrier' ? 5 : 2, flat: kind !== 'barrier' }, scene);
    const m = new B.StandardMaterial('guard', scene);
    m.diffuseColor = hex(0);
    m.specularColor = hex(kind === 'mirror' ? 0xffffff : 0x808080);
    m.specularPower = 40;
    m.emissiveColor = hex(col);
    m.alpha = 0.05;
    m.opacityFresnelParameters = new B.FresnelParameters({ leftColor: new B.Color3(0.5, 0.5, 0.5), rightColor: B.Color3.Black(), power: 1.6, bias: 0.05 });
    m.alphaMode = B.Engine.ALPHA_ADD;
    mesh.material = m;
    mesh.alphaIndex = 700;
    mesh.isPickable = false;
    mesh.parent = this.root;
    const place = () => {
      const b = this.body(f);
      const r = Math.max(b.radius * 1.25, b.height * 0.62);
      mesh.position.copyFrom(b.mid);
      mesh.scaling.set(r, Math.max(r, b.height * 0.66), r);
      mesh.rotation.y = clock.now / 2600;
      m.alpha = 0.09 + 0.05 * Math.sin(clock.now / 420);
    };
    place();
    f.guard = { kind, mesh, off: onTick(place) };
  }

  private clearExtras(f: Fig) {
    f.aura?.();
    f.gather?.();
    this.setGuard(f, null);
  }

  // ------------------------------------------------------------------ the end

  private async finish(): Promise<BattleResult> {
    const { b, hud, rig } = this;
    const st = game();
    syncHeroes(b);
    const r = b.over!;
    this.hud.showStop(false);
    this.auto = false;
    if (r === 'win') {
      playMusic('victory');
      const up = this.live('hero');
      const c = this.mean(up, 0.6);
      hud.shown(false);
      const d = isTall() ? 5.2 : 4.4;
      rig.go({ pos: V(c.x + 2.4, 1.1, c.z + d), at: c }, 700);
      for (const f of up) {
        f.a.turn(0.25, 350);
        void wait(200 + f.idx * 110).then(() => { void f.a.play('cheer').then(() => f.a.play('idle')); });
      }
      const t0 = clock.now + 700;
      const orbit = onTick(() => {
        if (clock.now < t0) return;
        const a = 0.43 - (clock.now - t0) * 0.00011;
        rig.go({ pos: V(c.x + Math.sin(a) * d * 1.08, 1.1 + (clock.now - t0) * 0.00004, c.z + Math.cos(a) * d * 1.08), at: c }, 0);
      });
      this.offs.push(orbit);
      for (let i = 0; i < 44; i++) puff({ pos: V(c.x + (Math.random() - 0.5) * 5, 2.4 + Math.random() * 2, c.z + (Math.random() - 0.4) * 3), vel: V(0, -0.6, 0), life: 2600, delay: 300 + Math.random() * 1800, size: 0.12, color: [0xffe080, 0xffffff, 0xffb060][i % 3], tex: 'star', power: 1.7, spin: 2 });
      await wait(650);
      const rw = rewards(b);
      st.gold += rw.gold;
      await ui.say(`Victory! The party gains ${rw.xp} XP and ${rw.gold} gold.`);
      const lv: string[] = [];
      for (const h of st.party) {
        const m = gainXp(h, rw.xp);
        if (m.length) {
          const f = this.figs.hero[b.heroes.findIndex((x) => x.id === h.id)];
          if (f) lv.push(...m.map((x, i) => (i ? x : `${f.idx}|${x}`)));
          else lv.push(...m);
        }
      }
      for (const m of lv) {
        sfx('levelup');
        const [i, text] = /^\d\|/.test(m) ? [Number(m[0]), m.slice(2)] : [-1, m];
        if (i >= 0) {
          const f = this.figs.hero[i];
          pillar(f.home, 0xffe08a, 1.3, 5, 1100);
          ring(V(f.home.x, 0.05, f.home.z), 0xffe08a, 3, 700);
          if (this.shown.hero[i].hp > 0) void f.a.play('cheer').then(() => f.a.play('idle'));
        }
        await ui.say(text);
      }
      for (const m of gainShardSp(st, spForXp(rw.xp))) {
        sfx('holy');
        await ui.say(m);
      }
      for (const d of [...rw.drops, ...takeStolen(this.b)]) {
        addItem(st, d, 1);
        sfx('chest');
        await ui.say(`Found ${ITEMS[d].name}!`);
      }
    } else if (r === 'lose') {
      rig.go({ pos: V(0.6, 4.2, 1.2), at: V(-0.1, 0.2, -2.3) }, 1600);
      if (!this.o.loseOk) playMusic('gameover');
      await wait(this.o.loseOk ? 900 : 1100);
      if (!this.o.loseOk) await ui.say('The party has fallen...');
    } else takeStolen(this.b).forEach((d) => addItem(st, d, 1));
    // fainted heroes get back up with 1 HP after a won or fled battle
    if (r !== 'lose' || this.o.loseOk) for (const h of st.party) if (h.hp <= 0) h.hp = 1;
    return r;
  }
  after(r: BattleResult) {
    if ((r !== 'lose' || this.o.loseOk) && this.prevMusic) playMusic(this.prevMusic);
  }
}

/** Covers the screen with its last picture, which flashes and rushes at the viewer. */
function cutIn(): { gone(): void; cover(): Promise<void>; el: HTMLElement } {
  const el = document.createElement('div');
  el.className = 'bt-cut';
  const v = engine.getRenderingCanvas()!;
  const c = document.createElement('canvas');
  c.width = Math.max(1, v.width >> 1);
  c.height = Math.max(1, v.height >> 1);
  c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
  el.append(c);
  document.getElementById('ui')!.append(el);
  return {
    el,
    gone: () => el.classList.add('gone'),
    cover: async () => {
      el.classList.remove('gone');
      await wait(380);
    },
  };
}

/** Runs a battle from start to finish and gives the result. The world's set must be hidden by the caller, and its mood, camera and focus set again afterwards. */
export async function runBattle(o: BattleOpts): Promise<BattleResult> {
  const cut = cutIn();
  // read by the first battle's HP/MP cards too
  const w = window as unknown as { __rpg?: Record<string, unknown> };
  const stage = new BattleStage(o);
  const rpg = (w.__rpg ??= {});
  const speed = clock.speed;
  rpg.battle = stage;
  try {
    await Promise.all([stage.build(), wait(520)]);
    cut.el.replaceChildren();
    const r = await stage.run(cut.gone);
    await cut.cover();
    stage.after(r);
    return r;
  } finally {
    rpg.battle = undefined;
    void speed;
    stage.dispose();
    setTimeout(() => {
      cut.gone();
      setTimeout(() => cut.el.remove(), 380);
    }, 60);
  }
}
