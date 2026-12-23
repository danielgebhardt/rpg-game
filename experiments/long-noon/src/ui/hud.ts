/** What shows while exploring: the party strip and the menu button. */
import { settings } from '../../../hd2d/core/game/session';
import { ICONS } from '../../../hd2d/src/ui/icons';
import { portrait } from '../../../hd2d/src/ui/sprites';
import { h, type UI } from '../../../hd2d/src/ui/ui';
import { HEROES } from '../../../../src/noon/data/heroes';
import { heroStats } from '../../../../src/noon/rules/state';
import { noon } from '../../../../src/noon/session';

interface Member { el: HTMLElement; hp: HTMLElement; mp: HTMLElement; hpBar: HTMLElement }

export class Hud {
  private box = h('div', 'hud');
  private strip = h('button', 'panel');
  private menu = h('button', 'iconbtn menubtn');
  private coins = h('span', 'gold');
  private members: Member[] = [];
  private who = '';
  private key = '';
  private on = false;

  constructor(private ui: UI, onMenu: () => void) {
    this.menu.innerHTML = ICONS.menu;
    this.menu.setAttribute('aria-label', 'Menu');
    this.box.append(this.strip);
    this.box.classList.add('hidden');
    this.menu.classList.add('hidden');
    ui.root.prepend(this.box, this.menu);
    for (const b of [this.strip, this.menu]) {
      b.tabIndex = -1;
      b.addEventListener('click', () => !ui.busy && onMenu());
    }
  }

  setShown(on: boolean) {
    this.on = on;
  }

  /** Cheap enough to call every frame: touches the page only when something it shows changed. */
  update() {
    const st = noon();
    const bar = this.on && settings().partyBar !== false;
    const stats = st.party.map(heroStats);
    const k = `${this.on}|${bar}|${st.gold}|${st.party.map((m, i) => `${m.id},${m.hp}/${stats[i].hp},${m.mp}/${stats[i].mp}`)}`;
    if (k === this.key) return;
    this.key = k;
    this.menu.classList.toggle('hidden', !this.on);
    this.box.classList.toggle('hidden', !bar);
    const who = st.party.map((m) => m.id).join();
    if (who !== this.who) this.rebuild(who);
    this.ui.topInset = bar ? this.box.offsetTop + this.box.offsetHeight : 0;
    this.coins.textContent = `${st.gold}`;
    st.party.forEach((m, i) => {
      const e = this.members[i];
      e.el.classList.toggle('ko', m.hp <= 0);
      e.hp.style.width = `${(100 * m.hp) / stats[i].hp}%`;
      e.mp.style.width = `${(100 * m.mp) / Math.max(1, stats[i].mp)}%`;
      e.hpBar.classList.toggle('low', m.hp <= stats[i].hp / 4);
    });
  }

  private rebuild(who: string) {
    this.who = who;
    const party = noon().party;
    this.strip.classList.toggle('crowd', party.length > 2);
    this.members = [];
    this.strip.replaceChildren();
    for (const m of party) {
      const el = h('div', 'member');
      const face = h('div', 'face');
      face.append(portrait(m.id, 32));
      const hpBar = h('div', 'bar');
      const mpBar = h('div', 'bar mp');
      const hp = hpBar.appendChild(h('u'));
      const mp = mpBar.appendChild(h('u'));
      el.append(face, h('b', '', HEROES[m.id].name), hpBar, mpBar);
      this.strip.append(el);
      this.members.push({ el, hp, mp, hpBar });
    }
    this.strip.appendChild(h('div', 'coins')).append(this.coins);
  }
}
