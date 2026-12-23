/** Battle windows: the party, commands, skill and item lists, the Dawn Tide, messages and damage numbers. */
import { heroArts, skillFor } from '../../core/data/bonds';
import { CLASSES } from '../../core/data/classes';
import { ITEMS } from '../../core/data/items';
import { SKILLS } from '../../core/data/skills';
import { skillFacts } from '../../core/data/skillinfo';
import { sfx } from '../../core/game/audio';
import { skillBlock, skillCost, type Battle, type Status, type TidePhase, wounds, WOUND_WORD } from '../../core/game/battle';
import { ROUND_KEYS, roundKey, showKeys } from '../../core/game/keys';
import type { battleBag } from '../../core/game/orders';
import { game } from '../../core/game/session';
import { heroSkills } from '../../core/game/state';
import { ICONS, STATUS_ICONS } from './icons';
import { portrait } from './sprites';
import { h, leave, type UI } from './ui';

export type Command = 'attack' | 'skill' | 'item' | 'defend' | 'run' | 'back' | 'auto' | 'allout' | 'repeat';
interface Shown {
  hp: number;
  mp: number;
  status: Status;
  /** swallowed by a foe */
  inside?: boolean;
}
interface CrewRow {
  el: HTMLElement;
  hp: Text;
  mp: Text;
  hpU: HTMLElement;
  mpU: HTMLElement;
  hpBar: HTMLElement;
  mini: HTMLElement;
  icons: string;
}

const MOON = '<svg viewBox="0 0 24 24"><path d="M15.5 3.5a9 9 0 1 0 5 12.3A7.5 7.5 0 0 1 15.5 3.5z" fill="currentColor"/></svg>';
const SUN = '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="5" fill="currentColor" stroke="none"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.3 1.3M17.7 17.7 19 19M19 5l-1.3 1.3M6.3 17.7 5 19"/></svg>';
/** statuses worth a badge beside a hero's name, most urgent first */
const HERO_STATUS = ['bound', 'marked', 'doom', 'poison', 'sleep', 'atkUp', 'frostUp', 'defUp'] as const;
const BIG = new Set(['shell', 'barrier', 'blades', 'mirror', 'rewind', 'echo', 'eyes', 'swallow', 'inside']);

export class BattleUI {
  private el = h('div', 'battle');
  private deck = this.el.appendChild(h('div', 'deck'));
  private cmd = this.deck.appendChild(h('div', 'panel cmd'));
  private crew = this.deck.appendChild(h('div', 'panel crew'));
  private foes = this.cmd.appendChild(h('div', 'foes'));
  private tools = this.el.appendChild(h('div', 'tools'));
  private tide = this.el.appendChild(h('div', 'tide'));
  private tideMark = h('div', 'tide-mark');
  private tideName = h('div', 'tide-name');
  private pops = this.el.appendChild(h('div', 'pops'));
  private rows: CrewRow[] = [];
  private msg?: HTMLElement;
  private help?: HTMLElement;
  private iconRows = new Map<string, { el: HTMLElement; key: string }>();
  private foeKey = '';
  private stopAuto?: () => void;
  /** set while a hero is being picked as a target */
  private onCrew: ((idx: number) => void) | null = null;

  constructor(
    private ui: UI,
    private b: Battle,
    private o: { shown: () => { hero: Shown[]; enemy: Shown[] } },
  ) {
    ui.root.prepend(this.el);
    const track = h('div', 'tide-track');
    const moon = track.appendChild(h('div', 'orb moon'));
    moon.innerHTML = MOON;
    const sun = track.appendChild(h('div', 'orb sun'));
    sun.innerHTML = SUN;
    track.append(this.tideMark);
    this.tide.append(track, this.tideName);
    b.heroes.forEach((u, i) => this.addCrew(u.id, i));
    this.setTide(b.tide, 'twilight', false);
    this.refresh();
  }

  private addCrew(id: string, i: number) {
    const el = this.crew.appendChild(h('div', 'unit'));
    const face = el.appendChild(h('div', 'face'));
    face.append(portrait(CLASSES[id].look, 40));
    const name = el.appendChild(h('b', '', CLASSES[id].hero));
    const mini = name.appendChild(h('span', 'mini'));
    const make = (label: string, cls: string) => {
      const s = el.appendChild(h('div', `stat ${cls}`));
      const v = document.createTextNode('');
      const n = h('i');
      n.append(v);
      if (cls === 'hp') n.append(h('small', '', `/${this.b.heroes[i].mhp}`));
      const bar = h('div', `bar ${cls === 'mp' ? 'mp' : ''}`);
      const u = bar.appendChild(h('u'));
      s.append(h('span', '', label), n, bar);
      return { v, u, bar };
    };
    const hp = make('HP', 'hp');
    const mp = make('MP', 'mp');
    el.addEventListener('click', () => this.onCrew?.(i));
    this.rows.push({ el, hp: hp.v, mp: mp.v, hpU: hp.u, mpU: mp.u, hpBar: hp.bar, mini, icons: '' });
  }

  /** A boss's name, large, as the fight opens. */
  title(names: string[], ms: number) {
    const el = this.el.appendChild(h('div', 'boss-title'));
    el.append(h('i'), h('b', '', names.length === 2 ? `${names[0]} & ${names[1]}` : names[0]), h('i'));
    el.style.animationDuration = `${ms}ms`;
    setTimeout(() => el.remove(), ms);
  }

  /** A band with the heroes behind a great move, and its name. */
  cutIn(name: string, ids: string[], pair: boolean, ms: number) {
    const el = this.el.appendChild(h('div', `cutin${pair ? ' pair' : ''}`));
    el.style.setProperty('--ms', `${ms}ms`);
    const band = el.appendChild(h('div', 'band'));
    ids.forEach((id, i) => band.appendChild(h('div', `who w${i}`)).append(portrait(CLASSES[id].look, 150)));
    el.append(h('b', '', name));
    setTimeout(() => el.remove(), ms);
  }

  /** Shows the HP, MP and statuses the player has seen so far. */
  refresh(activeHero = -1) {
    const sh = this.o.shown();
    this.b.heroes.forEach((u, i) => {
      const v = sh.hero[i] ?? u;
      const r = this.rows[i];
      const low = v.hp > 0 && v.hp <= u.mhp / 4;
      r.hp.data = `${v.hp}`;
      r.mp.data = `${v.mp}`;
      r.hpU.style.width = `${(100 * v.hp) / u.mhp}%`;
      r.mpU.style.width = `${(100 * v.mp) / Math.max(1, u.mmp)}%`;
      r.hpBar.classList.toggle('low', low);
      r.el.classList.toggle('low', low);
      r.el.classList.toggle('ko', v.hp <= 0);
      r.el.classList.toggle('inside', !!v.inside && v.hp > 0);
      r.el.classList.toggle('active', i === activeHero);
      const keys = v.hp > 0 && v.inside ? ['inside'] : v.hp > 0 ? HERO_STATUS.filter((k) => v.status[k] && !(k === 'defUp' && v.status.frostUp)) : [];
      if (keys.join() !== r.icons) {
        r.icons = keys.join();
        r.mini.innerHTML = keys.map((k) => STATUS_ICONS[k]).join('');
      }
    });
    const names = new Map<string, number>();
    this.b.enemies.forEach((e, i) => {
      if ((sh.enemy[i]?.hp ?? e.hp) > 0) names.set(e.enemy!.name, (names.get(e.enemy!.name) ?? 0) + 1);
    });
    const key = [...names].join('|');
    if (key === this.foeKey) return;
    this.foeKey = key;
    this.foes.replaceChildren(
      ...[...names].map(([n, c]) => {
        const d = h('div', '', n);
        if (c > 1) d.append(h('b', '', `×${c}`));
        return d;
      }),
    );
  }

  /** One line over the field; '' takes it down. */
  message(text: string) {
    if (!text) {
      if (this.msg) void leave(this.msg);
      this.msg = undefined;
      return;
    }
    if (!this.msg) this.msg = this.el.appendChild(h('div', 'panel msg'));
    this.msg.textContent = text;
  }

  /** A description over the field; '' takes it down. */
  info(text: string, facts = '', bad = false) {
    if (!text) {
      this.help?.remove();
      this.help = undefined;
      return;
    }
    this.help ??= this.el.appendChild(h('div', 'panel info fight'));
    this.help.replaceChildren(h('div', 'info-text', text));
    if (facts) this.help.append(h('div', `info-facts${bad ? ' bad' : ''}`, facts));
  }

  setTide(v: number, phase: TidePhase, announce: boolean) {
    this.tideMark.style.left = `${Math.max(0, Math.min(100, (v + 100) / 2))}%`;
    const was = this.tide.classList.contains(phase);
    this.tide.classList.remove('dawn', 'dusk', 'twilight');
    this.tide.classList.add(phase);
    if (phase !== 'twilight') this.tideName.textContent = phase === 'dawn' ? 'DAWN' : 'DUSK';
    if (!announce || was || phase === 'twilight') return;
    sfx(phase === 'dawn' ? 'holy' : 'dark');
    this.tideName.classList.remove('swell');
    void this.tideName.offsetWidth;
    this.tideName.classList.add('swell');
  }

  // ------------------------------------------------------------------ choosing

  private tool(label: string, icon: string, onTap: () => void, right = false) {
    const b = this.tools.appendChild(h('button', `tool${right ? ' right' : ''}`));
    b.type = 'button';
    b.tabIndex = -1;
    b.innerHTML = icon;
    b.append(label);
    b.addEventListener('click', onTap);
    return b;
  }

  async chooseCommand(heroIdx: number, o: { first: boolean; canBack: boolean; canRun: boolean; hasItems: boolean; hasRepeat: boolean }): Promise<Command> {
    this.refresh(heroIdx);
    this.foes.hidden = true;
    this.foes.style.display = 'none';
    this.tools.replaceChildren();
    const cmds: Command[] = ['attack', 'skill', 'item', 'defend', 'run'];
    let extra: Command | undefined;
    // a side button answers by closing the list
    const answer = (c: Command) => () => {
      extra = c;
      sfx(c === 'back' ? 'cancel' : 'confirm');
      this.ui.key('cancel');
    };
    const keys = showKeys();
    const offer = (label: string, c: 'auto' | 'allout' | 'repeat') => this.tool(label, ICONS[c], answer(c)).append(keys ? h('small', 'key', ROUND_KEYS[c].toUpperCase()) : '');
    const onKey = (e: KeyboardEvent) => {
      const k = roundKey(e.key);
      if (k && !e.repeat && !extra && (k !== 'repeat' || o.hasRepeat)) answer(k)();
    };
    if (o.first) {
      offer('Auto', 'auto');
      offer('All out', 'allout');
      if (o.hasRepeat) offer('Repeat', 'repeat');
      window.addEventListener('keydown', onKey);
    }
    if (o.canBack) this.tool('Back', ICONS.back, answer('back'), true);
    try {
      for (;;) {
        const r = await this.ui.choose(
          cmds.map((c) => ({ label: c[0].toUpperCase() + c.slice(1), icon: ICONS[c as 'attack'], disabled: (c === 'run' && !o.canRun) || (c === 'item' && !o.hasItems) })),
          { host: this.cmd },
        );
        if (extra) return extra;
        if (r >= 0) return cmds[r];
        if (o.canBack) return 'back';
      }
    } finally {
      window.removeEventListener('keydown', onKey);
      this.tools.replaceChildren();
      this.foes.style.display = '';
    }
  }

  async chooseSkill(heroIdx: number, lastSkill?: string): Promise<string | null> {
    const u = this.b.heroes[heroIdx];
    const ids = [...heroSkills(u.hero!), ...heroArts(game(), u.id)].filter((id) => !SKILLS[id].fieldOnly);
    const sk = ids.map((id) => skillFor(game(), id));
    if (!sk.length) {
      sfx('bump');
      this.ui.toast(`${u.name} has no skills yet.`);
      return null;
    }
    const why = sk.map((s) => skillBlock(this.b, u, s));
    const r = await this.picker(
      `${CLASSES[u.id].hero}'s skills`,
      `MP ${u.mp}/${u.mmp}`,
      sk.map((s, k) => ({ label: s.name, right: s.tide ? (s.tide === 'dawn' ? 'Dawn' : 'Dusk') : `${skillCost(this.b, s, u)} MP`, disabled: !!why[k], color: s.tide ? 0xffe08a : undefined })),
      (i) => this.info(sk[i].desc, why[i] || skillFacts(sk[i], u.id), !!why[i]),
      Math.max(0, ids.indexOf(lastSkill ?? '')),
    );
    return r < 0 ? null : ids[r];
  }

  async chooseItem(bag: ReturnType<typeof battleBag>): Promise<string | null> {
    const r = await this.picker('Items', '', bag.map((x) => ({ label: ITEMS[x.id].name, right: `×${x.left}`, icon: ICONS.item, disabled: !!x.why })), (i) => this.info(ITEMS[bag[i].id].desc, bag[i].why, !!bag[i].why), 0);
    return r < 0 ? null : bag[r].id;
  }

  private async picker(title: string, right: string, rows: Parameters<UI['choose']>[0], onMove: (i: number) => void, start: number) {
    const box = h('div', 'panel picker');
    const top = box.appendChild(h('div', 'top', title));
    top.append(h('span', '', right));
    const back = top.appendChild(h('button', 'iconbtn'));
    back.type = 'button';
    back.tabIndex = -1;
    back.innerHTML = ICONS.back;
    // a tap on the field above goes back too
    const catcher = this.el.appendChild(h('div', 'aim'));
    for (const e of [back, catcher]) e.addEventListener('click', () => this.ui.key('cancel'));
    this.el.append(box);
    this.deck.style.visibility = 'hidden';
    const r = await this.ui.choose(rows, { host: box, tapSelects: true, preview: true, start, onMove });
    this.deck.style.visibility = '';
    this.info('');
    catcher.remove();
    void leave(box, 90);
    return r;
  }

  /** Point at a unit: tap it, a hero's row, or use the arrows. -1 = back. */
  pickTarget(side: 'hero' | 'enemy', list: number[], hit: (x: number, y: number) => number, onHover: (idx: number) => void, from = -1): Promise<number> {
    if (!list.length) return Promise.resolve(-1);
    return new Promise((resolve) => {
      const catcher = this.el.insertBefore(h('div', 'aim'), this.deck);
      const units = side === 'hero' ? this.b.heroes : this.b.enemies;
      let k = Math.max(0, list.indexOf(from));
      if (side === 'hero') this.rows.forEach((r) => r.el.classList.remove('active'));
      const mark = () => {
        if (side === 'hero') this.rows.forEach((r, i) => (r.el.classList.toggle('target', i === list[k]), r.el.classList.toggle('can', list.includes(i))));
        const u = units[list[k]];
        this.message(u.name + (side === 'enemy' ? WOUND_WORD[wounds(u.hp, u.mhp)] : ''));
        onHover(list[k]);
      };
      const done = (v: number) => {
        sfx(v < 0 ? 'cancel' : 'confirm');
        catcher.remove();
        this.tools.replaceChildren();
        this.onCrew = null;
        this.rows.forEach((r) => r.el.classList.remove('target', 'can'));
        this.message('');
        onHover(-1);
        pop();
        resolve(v);
      };
      const pop = this.ui.modal((key) => {
        if (key === 'ok') return done(list[k]);
        if (key === 'cancel') return done(-1);
        k = (k + (key === 'up' || key === 'left' ? -1 : 1) + list.length) % list.length;
        sfx('cursor');
        mark();
      });
      if (side === 'hero') this.onCrew = (i) => (list.includes(i) ? done(i) : sfx('bump'));
      this.tool('Back', ICONS.back, () => done(-1), true);
      catcher.addEventListener('click', (e) => {
        const idx = hit(e.clientX, e.clientY);
        if (list.includes(idx)) done(idx);
      });
      mark();
    });
  }

  // ------------------------------------------------------------------ over the field

  pop(x: number, y: number, text: string, color: string, sub?: string) {
    const p = this.pops.appendChild(h('div', `pop${/^\d+$/.test(text) ? '' : ' word'}`));
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.appendChild(h('b', '', text)).style.color = color;
    if (sub) p.appendChild(h('small', sub === 'Resist' ? 'cool' : '', sub));
    setTimeout(() => p.remove(), 980);
  }

  /** The row of status badges over a unit; call it again as the camera moves, or with no keys to take it down. */
  icons(key: string, x: number, y: number, keys: string[], doom?: number) {
    let r = this.iconRows.get(key);
    if (!keys.length) {
      r?.el.remove();
      this.iconRows.delete(key);
      return;
    }
    if (!r) this.iconRows.set(key, (r = { el: this.el.insertBefore(h('div', 'sticons'), this.pops), key: '' }));
    r.el.style.left = `${x}px`;
    r.el.style.top = `${y}px`;
    const k = `${keys}|${doom ?? ''}`;
    if (k === r.key) return;
    r.key = k;
    r.el.replaceChildren(
      ...keys.map((s) => {
        const e = h('span', s === 'charge' ? 'charge' : BIG.has(s) ? 'big' : '');
        e.innerHTML = STATUS_ICONS[s] ?? '';
        if ((s === 'doom' || s === 'eyes') && doom) e.append(h('em', '', `${doom}`));
        return e;
      }),
    );
  }

  /** While Auto runs: a Stop button, and a tap anywhere or any key stops it too. */
  autoStop(on: boolean, onStop?: () => void) {
    this.stopAuto?.();
    if (!on) return;
    const c = this.el.appendChild(h('div', 'aim'));
    const bar = c.appendChild(h('div', 'tools'));
    const b = bar.appendChild(h('button', 'tool'));
    b.type = 'button';
    b.innerHTML = ICONS.close;
    b.append('Stop auto');
    const stop = (e: Event) => {
      if ((e as KeyboardEvent).repeat) return;
      this.stopAuto?.();
      sfx('cancel');
      onStop?.();
    };
    this.stopAuto = () => {
      this.stopAuto = undefined;
      c.remove();
      window.removeEventListener('keydown', stop);
    };
    c.addEventListener('click', stop);
    window.addEventListener('keydown', stop);
  }

  /** Waits `ms`, or until a tap or key once the text has been up for a moment. */
  waitRead(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const from = performance.now();
      const done = () => {
        clearTimeout(timer);
        window.removeEventListener('pointerdown', skip, true);
        window.removeEventListener('keydown', skip, true);
        resolve();
      };
      const skip = () => performance.now() - from > 250 && done();
      const timer = setTimeout(done, ms);
      window.addEventListener('pointerdown', skip, true);
      window.addEventListener('keydown', skip, true);
    });
  }

  /** Where the bottom windows start, in css px from the top of the screen. */
  panelTop() {
    return this.deck.getBoundingClientRect().top;
  }

  destroy() {
    this.autoStop(false);
    void leave(this.el, 150);
  }
}
