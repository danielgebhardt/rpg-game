/** What shows while exploring: the party strip, the menu button and the thumb stick. */
import { CLASSES } from '../../core/data/classes';
import { game, settings } from '../../core/game/session';
import { heroStats } from '../../core/game/state';
import { ICONS } from './icons';
import { portrait } from './sprites';
import { h, type UI } from './ui';

interface Member {
  el: HTMLElement;
  hp: HTMLElement;
  mp: HTMLElement;
  hpBar: HTMLElement;
}

export class Hud {
  private box = h('div', 'hud');
  private strip = h('button', 'panel');
  private menu = h('button', 'iconbtn menubtn');
  private coins = h('span', 'gold');
  private members: Member[] = [];
  private who = '';
  private key = '';
  private on = true;
  private visible = true;

  constructor(private ui: UI, onMenu: () => void) {
    this.menu.innerHTML = ICONS.menu;
    this.menu.setAttribute('aria-label', 'Menu');
    this.box.append(this.strip);
    ui.root.prepend(this.box, this.menu);
    for (const b of [this.strip, this.menu]) {
      b.tabIndex = -1;
      b.addEventListener('click', () => !ui.busy && onMenu());
    }
    this.update();
  }

  setShown(on: boolean) {
    this.on = on;
    this.update();
  }

  /** Cheap enough to call every frame: touches the page only when something it shows changed. */
  update() {
    const bar = this.on && settings().partyBar !== false;
    const vis = `${this.on}|${bar}`;
    if (vis !== this.key.split('#')[0] || this.visible !== bar) {
      this.visible = bar;
      this.box.classList.toggle('hidden', !bar);
      this.menu.classList.toggle('hidden', !this.on);
      this.ui.topInset = bar ? this.box.offsetTop + this.box.offsetHeight : 0;
      this.key = '';
    }
    const st = game();
    let k = `${vis}#${st.gold}`;
    for (const m of st.party) k += `|${m.id},${m.hp},${m.mp},${m.level},${m.poison ? 1 : 0},${m.attuned?.sp ?? ''},${m.equip.weapon},${m.equip.armor},${m.equip.accessory}`;
    if (k === this.key) return;
    this.key = k;
    const who = st.party.map((m) => m.id).join();
    if (who !== this.who) this.rebuild(who);
    this.coins.textContent = `${st.gold}`;
    st.party.forEach((m, i) => {
      const s = heroStats(m);
      const e = this.members[i];
      e.el.classList.toggle('ko', m.hp <= 0);
      e.el.classList.toggle('psn', !!m.poison && m.hp > 0);
      e.hp.style.width = `${(100 * m.hp) / s.hp}%`;
      e.mp.style.width = `${(100 * m.mp) / Math.max(1, s.mp)}%`;
      e.hpBar.classList.toggle('low', m.hp <= s.hp / 4);
    });
  }

  private rebuild(who: string) {
    this.who = who;
    const party = game().party;
    this.strip.classList.toggle('crowd', party.length > 2);
    this.members = [];
    this.strip.replaceChildren();
    for (const m of party) {
      const el = h('div', 'member');
      const face = h('div', 'face');
      face.append(portrait(CLASSES[m.id].look, 32));
      const hpBar = h('div', 'bar');
      const mpBar = h('div', 'bar mp');
      const hp = hpBar.appendChild(h('u'));
      const mp = mpBar.appendChild(h('u'));
      el.append(face, h('b', '', CLASSES[m.id].hero), hpBar, mpBar);
      this.strip.append(el);
      this.members.push({ el, hp, mp, hpBar });
    }
    const c = this.strip.appendChild(h('div', 'coins'));
    c.append(this.coins);
    if (this.visible) this.ui.topInset = this.box.offsetTop + this.box.offsetHeight;
  }

  destroy() {
    this.box.remove();
    this.menu.remove();
    this.ui.topInset = 0;
  }
}

/** The thumb stick's looks; the world reads the finger itself. */
export class Joystick {
  private el = h('div', 'joy');
  private knob = this.el.appendChild(h('i'));
  private ox = 0;
  private oy = 0;

  constructor(ui: UI) {
    ui.root.prepend(this.el);
  }
  show(x: number, y: number) {
    this.ox = x;
    this.oy = y;
    this.el.style.left = `${x}px`;
    this.el.style.top = `${y}px`;
    this.knob.style.transform = '';
    this.el.classList.add('on');
  }
  move(x: number, y: number) {
    const dx = x - this.ox;
    const dy = y - this.oy;
    const d = Math.hypot(dx, dy) || 1;
    const r = Math.min(d, 42);
    this.knob.style.transform = `translate(${(dx / d) * r}px, ${(dy / d) * r}px)`;
  }
  hide() {
    this.el.classList.remove('on');
  }
}
