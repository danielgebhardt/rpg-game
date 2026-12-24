/** Battle windows of The Long Noon: the strip of turns, the party, commands, skill and item lists, words and numbers. */
import { sfx } from '../../../hd2d/core/game/audio';
import { ICONS, STATUS_ICONS } from '../../../hd2d/src/ui/icons';
import { portrait } from '../../../hd2d/src/ui/sprites';
import { h, leave, type UI } from '../../../hd2d/src/ui/ui';
import { ITEMS } from '../../../../src/noon/data/items';
import { SKILLS, skillFacts } from '../../../../src/noon/data/skills';
import { WOUND_WORD } from '../../../../src/game/battle';
import { showKeys } from '../../../../src/game/keys';
import { bagNow, battleBlock, commandBlock, COMMANDS, hurtLook, iconsOf, TURN_KEYS, turnKey, type Command, type Shown, type TurnKey } from '../../../../src/noon/orders';
import { forecast, inShade, duetsLeft, duetsNow, skillCost, tryItem, tryOut, type Action, type Battle, type Ref, type Side, type Unit } from '../../../../src/noon/rules/battle';
import { foeFace } from '../cast';

export type Answer = Command | TurnKey;

const SLOW = '<svg viewBox="0 0 24 24"><rect x="1.5" y="1.5" width="21" height="21" rx="6" fill="#a07028" stroke="#0c0a14" stroke-width="2.5"/><g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 6h9M7.5 18h9M8.5 6c0 4 7 8 7 12M15.5 6c0 4-7 8-7 12"/></g></svg>';
/** the status icons of this game's battles */
export const BADGE: Record<string, string> = { ...STATUS_ICONS, slow: SLOW };
const WAIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3.5 2"/></svg>';
const DUET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5l10 14M19 5L9 19M4 9l4-3M20 9l-4-3"/></svg>';
const TOOL: Record<TurnKey, [string, string]> = { auto: ['Auto', ICONS.auto], allout: ['All out', ICONS.allout], repeat: ['Repeat', ICONS.repeat], duet: ['Duet', DUET] };
const CMD_ICON: Record<Command, string> = { attack: ICONS.attack, skill: ICONS.skill, item: ICONS.item, defend: ICONS.defend, wait: WAIT, run: ICONS.run };

export class DialUI {
  private el = h('div', 'battle dial');
  private bar = this.el.appendChild(h('div', 'turns'));
  private deck = this.el.appendChild(h('div', 'deck'));
  private cmd = this.deck.appendChild(h('div', 'panel cmd'));
  private crew = this.deck.appendChild(h('div', 'panel crew'));
  private foes = this.cmd.appendChild(h('div', 'foes'));
  private tools = this.el.appendChild(h('div', 'tools'));
  private pops = this.el.appendChild(h('div', 'pops'));
  private rows: { el: HTMLElement; hp: HTMLElement; mp: HTMLElement; hpU: HTMLElement; mpU: HTMLElement; shield: HTMLElement; mini: HTMLElement; hpBar: HTMLElement; icons: string }[] = [];
  private msg?: HTMLElement;
  private help?: HTMLElement;
  private iconRows = new Map<string, { el: HTMLElement; key: string }>();
  private foeKey = '';
  private stopAuto?: () => void;
  /** set while a hero is being picked as a target */
  private onCrew: ((idx: number) => void) | null = null;

  constructor(private ui: UI, private b: Battle, private shown: () => Record<Side, Shown[]>) {
    ui.root.prepend(this.el);
    b.heroes.forEach((u, i) => {
      const el = this.crew.appendChild(h('div', 'unit'));
      el.appendChild(h('div', 'face')).append(portrait(u.id, 40));
      const name = el.appendChild(h('b', '', u.name));
      const mini = name.appendChild(h('span', 'mini'));
      const make = (label: string, cls: string) => {
        const s = el.appendChild(h('div', `stat ${cls}`));
        const n = h('i');
        const v = n.appendChild(h('span'));
        if (cls === 'hp') n.append(h('small', '', `/${u.mhp}`));
        const bar = h('div', `bar ${cls === 'mp' ? 'mp' : ''}`);
        s.append(h('span', '', label), n, bar);
        return { v, bar, fill: bar.appendChild(h('u')) };
      };
      const hp = make('HP', 'hp');
      const shield = hp.bar.appendChild(h('s'));
      const mp = make('MP', 'mp');
      el.addEventListener('click', () => this.onCrew?.(i));
      this.rows.push({ el, hp: hp.v, mp: mp.v, hpU: hp.fill, mpU: mp.fill, shield, mini, hpBar: hp.bar, icons: '' });
    });
    this.strip();
    window.addEventListener('resize', this.resized);
  }

  /** Shows the HP, MP and statuses the player has seen so far. */
  refresh(active = -1) {
    const sh = this.shown();
    this.b.heroes.forEach((u, i) => {
      const v = sh.hero[i];
      const r = this.rows[i];
      const low = v.hp > 0 && v.hp <= u.mhp / 4;
      r.hp.textContent = `${v.hp + v.shield}`;
      r.hp.classList.toggle('shielded', v.shield > 0);
      r.mp.textContent = `${v.mp}`;
      r.hpU.style.width = `${(100 * v.hp) / u.mhp}%`;
      r.mpU.style.width = `${(100 * v.mp) / Math.max(1, u.mmp)}%`;
      r.shield.style.width = `${Math.min(100, (100 * v.shield) / u.mhp)}%`;
      r.hpBar.classList.toggle('low', low);
      for (const [c, on] of [['low', low], ['ko', v.hp <= 0], ['active', i === active]] as const) r.el.classList.toggle(c, on);
      const keys = iconsOf(v);
      if (keys.join() === r.icons) return;
      r.icons = keys.join();
      r.mini.innerHTML = keys.map((k) => BADGE[k]).join('');
    });
    const names = this.b.foes.map((f, i) => ({ name: f.name, s: sh.foe[i] })).filter((f) => f.s.hp > 0).map(({ name, s }) => name + (s.owed ? `: ${s.owed} for later` : s.asleep ? ' (asleep)' : ''));
    if (names.join('|') === this.foeKey) return;
    this.foeKey = names.join('|');
    this.foes.replaceChildren(...names.map((n) => h('div', '', n)));
  }

  // ------------------------------------------------------------------ the strip

  /** The turns to come. `move` shows them as they'd be after it; `mark` points out someone's. */
  strip(move?: Action, mark: Ref[] = [], slide = false) {
    this.drawn = [move, mark];
    const n = Math.max(8, Math.min(12, Math.floor((this.ui.root.clientWidth - 16) / 52)));
    const line = forecast(this.b, n, move);
    this.bar.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`;
    this.bar.replaceChildren(
      ...line.map((s, i) => {
        const u = (s.side === 'hero' ? this.b.heroes : this.b.foes)[s.idx];
        const e = h('div', `turn ${s.side} ${s.shade ? 'shade' : 'sun'}`);
        if (i === 0) e.classList.add('now');
        if (s.lure) e.classList.add('lure');
        if (mark.some((m) => m.side === s.side && m.idx === s.idx)) e.classList.add('mark');
        const face = e.appendChild(h('div', 'who'));
        face.append(s.side === 'hero' ? portrait(u.id, 38) : foeFace(u.id));
        if (/ [A-D]$/.test(u.name)) e.appendChild(h('em', '', u.name.slice(-1)));
        return e;
      }),
    );
    const label = (from: number, to: number, text: string, cls: string) => {
      const l = this.bar.appendChild(h('div', `turn-label ${cls}`, text));
      l.style.gridColumn = `${from + 1} / ${to + 2}`;
    };
    label(0, 0, 'Now', 'now');
    // name each stretch of shade once
    for (let i = 1; i < n; i++) {
      if (!line[i].shade) continue;
      let j = i;
      while (line[j + 1]?.shade) j++;
      label(i, j, 'Shade', 'shade');
      i = j;
    }
    if (!slide) return;
    this.bar.classList.remove('slide');
    void this.bar.offsetWidth;
    this.bar.classList.add('slide');
  }
  /** what the strip shows now: a window that changes size has room for more turns, or fewer */
  private drawn: [Action | undefined, Ref[]] = [undefined, []];
  private resized = () => this.strip(...this.drawn);
  endStrip() {
    window.removeEventListener('resize', this.resized);
    this.bar.classList.add('over');
  }

  // ------------------------------------------------------------------ words

  /** One line over the field; '' takes it down. */
  message(text: string) {
    if (!text) {
      if (this.msg) void leave(this.msg);
      this.msg = undefined;
      return;
    }
    this.msg ??= this.el.appendChild(h('div', 'panel msg'));
    this.msg.textContent = text;
  }

  /** A description over the field; '' takes it down. */
  private info(text: string, facts = '', why = '') {
    if (!text && !why) {
      this.help?.remove();
      this.help = undefined;
      return;
    }
    this.help ??= this.el.appendChild(h('div', 'panel info fight'));
    this.help.replaceChildren();
    if (text) this.help.append(h('div', 'info-text', text));
    if (facts) this.help.append(h('div', 'info-facts', facts));
    if (why) this.help.append(h('div', 'info-facts bad', why));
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

  // ------------------------------------------------------------------ choosing

  private tool(label: string, icon: string, onTap: () => void, right = false) {
    const b = this.tools.appendChild(h('button', `tool${right ? ' right' : ''}`));
    b.type = 'button';
    b.tabIndex = -1;
    b.innerHTML = icon;
    b.append(label);
    b.addEventListener('click', onTap);
  }

  async command(u: Unit, again: boolean): Promise<Answer> {
    this.foes.style.display = 'none';
    this.tools.replaceChildren();
    let extra: TurnKey | undefined;
    const tools: TurnKey[] = ['auto', 'allout', ...(again ? ['repeat' as const] : []), ...(duetsNow(this.b, u).length ? ['duet' as const] : [])];
    // a side button, or its key, answers by closing the list
    const answer = (c: TurnKey) => {
      extra = c;
      this.ui.key('cancel');
    };
    for (const t of tools) this.tool(`${TOOL[t][0]}${showKeys() ? ` (${TURN_KEYS[t].toUpperCase()})` : ''}`, TOOL[t][1], () => answer(t), t === 'duet');
    const key = (e: KeyboardEvent) => {
      const k = turnKey(e.key);
      if (k && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && tools.includes(k)) answer(k);
    };
    window.addEventListener('keydown', key);
    const why = COMMANDS.map((c) => commandBlock(this.b, u, c));
    try {
      for (;;) {
        const r = await this.ui.choose(COMMANDS.map((c, i) => ({ label: c[0].toUpperCase() + c.slice(1), icon: CMD_ICON[c], disabled: !!why[i] })), {
          host: this.cmd,
          onMove: (i) => {
            this.info('', '', why[i]);
            this.strip(COMMANDS[i] === 'defend' ? { kind: 'defend' } : COMMANDS[i] === 'wait' && !why[i] ? { kind: 'wait' } : undefined);
          },
        });
        if (extra) return extra;
        if (r >= 0) return COMMANDS[r];
      }
    } finally {
      window.removeEventListener('keydown', key);
      this.info('');
      this.tools.replaceChildren();
      this.foes.style.display = '';
    }
  }

  async skill(u: Unit, last?: string, ids = u.skills): Promise<string | null> {
    const sk = ids.map((id) => SKILLS[id]);
    const mate = (s: (typeof sk)[0]) => (s.pair ? this.b.heroes.find((x) => x !== u && s.pair!.includes(x.id)) : undefined);
    const why = sk.map((s) => battleBlock(this.b, u, s));
    const r = await this.picker(
      `${u.name}'s skills`, `${inShade(this.b) ? 'Half cost in the shade  ' : ''}MP ${u.mp}/${u.mmp}`,
      sk.map((s, i) => ({ label: mate(s) ? `${s.name} (${mate(s)!.name})` : s.name, right: this.b.away.includes(s.id) ? 'In a drawer' : `${skillCost(this.b, s, u)} MP`, disabled: !!why[i] })),
      (i) => {
        this.info(sk[i].desc, `${skillFacts(sk[i])}${mate(sk[i]) ? `\n${this.b.ranks[sk[i].id] > 1 ? `When ${mate(sk[i])!.name}'s turn is one of the next two` : `When ${mate(sk[i])!.name}'s turn is next`}. It uses both turns. ${['Done already in this battle', 'Once more in this battle', 'Twice in this battle'][duetsLeft(this.b, sk[i].id)]}.` : ''}`, why[i]);
        // the strip shows what the skill would do to it
        this.strip(tryOut(this.b, sk[i]));
      },
      Math.max(0, ids.indexOf(last ?? '')),
    );
    this.strip();
    return r < 0 ? null : sk[r].id;
  }

  async item(): Promise<string | null> {
    const ids = bagNow(this.b);
    const r = await this.picker('Items', '', ids.map((id) => ({ label: ITEMS[id].name, right: `×${this.b.inv[id]}`, icon: ICONS.item })), (i) => {
      this.info(ITEMS[ids[i]].desc);
      this.strip(tryItem(this.b, ids[i]));
    }, 0);
    this.strip();
    return r < 0 ? null : ids[r];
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
    const r = await this.ui.choose(rows, { host: box, tapSelects: true, start, onMove });
    this.deck.style.visibility = '';
    this.info('');
    catcher.remove();
    void leave(box, 90);
    return r;
  }

  /** Point at a unit: tap it, a hero's row, or use the arrows. -1 = back. */
  target(side: Side, list: number[], start: number, hit: (x: number, y: number) => number, onHover: (idx: number) => void): Promise<number> {
    return new Promise((resolve) => {
      const catcher = this.el.insertBefore(h('div', 'aim'), this.deck);
      const units = side === 'hero' ? this.b.heroes : this.b.foes;
      let k = start;
      if (side === 'hero') this.rows.forEach((r) => r.el.classList.remove('active'));
      const aim = () => {
        if (side === 'hero') this.rows.forEach((r, i) => (r.el.classList.toggle('target', i === list[k]), r.el.classList.toggle('can', list.includes(i))));
        const u = units[list[k]];
        this.message(u.name + (side === 'foe' ? WOUND_WORD[hurtLook(this.shown().foe[u.idx], u)] : ''));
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
        aim();
      });
      if (side === 'hero') this.onCrew = (i) => (list.includes(i) ? done(i) : sfx('bump'));
      this.tool('Back', ICONS.back, () => done(-1), true);
      catcher.addEventListener('click', (e) => {
        const idx = hit(e.clientX, e.clientY);
        if (list.includes(idx)) done(idx);
      });
      aim();
    });
  }

  /** While Auto runs: a Stop button, and a tap anywhere or any key stops it too. */
  autoStop(on: boolean, onStop?: () => void) {
    this.stopAuto?.();
    if (!on) return;
    const c = this.el.appendChild(h('div', 'aim'));
    const b = c.appendChild(h('div', 'tools')).appendChild(h('button', 'tool'));
    b.type = 'button';
    b.innerHTML = ICONS.close;
    b.append('Tap to stop');
    const stop = () => {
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
  icons(key: string, x: number, y: number, keys: string[]) {
    let r = this.iconRows.get(key);
    if (!keys.length) {
      r?.el.remove();
      this.iconRows.delete(key);
      return;
    }
    if (!r) this.iconRows.set(key, (r = { el: this.el.insertBefore(h('div', 'sticons'), this.pops), key: '' }));
    r.el.style.left = `${x}px`;
    r.el.style.top = `${y}px`;
    if (r.key === keys.join()) return;
    r.key = keys.join();
    r.el.replaceChildren(
      ...keys.map((s) => {
        const e = h('span', s === 'charge' ? 'charge' : '');
        e.innerHTML = BADGE[s];
        return e;
      }),
    );
  }

  /** Where the bottom windows start, in css px from the top of the screen. */
  panelTop() {
    return this.deck.getBoundingClientRect().top;
  }

  destroy() {
    window.removeEventListener('resize', this.resized);
    this.autoStop(false);
    void leave(this.el, 150);
  }
}
