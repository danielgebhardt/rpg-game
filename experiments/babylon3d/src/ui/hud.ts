/** What stays on screen while exploring: the party strip, gold, menu button, joystick, hint bubble and name plates. */
import { CLASSES } from '@game/data/classes';
import { game } from '@game/game/session';
import { heroStats } from '@game/game/state';
import { h, icon, portraitEl } from './ui';

export class Hud {
  onMenu: () => void = () => {};
  private el = h('div.hud');
  private party = h('button.hud-party', { 'data-hud': 'party', onclick: () => this.onMenu() });
  private gold = h('div.hud-gold');
  private btn = h('button.hud-menu', { 'data-hud': 'menu', 'aria-label': 'Menu', html: icon('menu'), onclick: () => this.onMenu() });
  private marks = h('div.marks');
  private ring = h('div.joy', {}, h('i'));
  private hintEl = h('div.hint');
  private plates = new Map<string, HTMLElement>();
  private who = '';
  private seen = '';
  private cells: { el: HTMLElement; hp: HTMLElement; mp: HTMLElement; lv: HTMLElement }[] = [];

  constructor() {
    this.marks.append(this.ring, this.hintEl);
    this.el.append(h('div.hud-left', {}, this.party, this.gold), this.btn);
    document.getElementById('ui')!.prepend(this.marks, this.el);
    this.setShown(false);
  }

  /** Redraws only what changed; cheap enough to call every frame. */
  update() {
    const st = game();
    const key = st.party.map((p) => `${p.id},${p.hp},${p.mp},${p.level},${p.poison ? 1 : 0},${p.equip.weapon},${p.equip.armor},${p.equip.accessory},${p.attuned?.id},${p.attuned?.sp}`).join('|') + st.gold;
    if (key === this.seen) return;
    this.seen = key;
    const who = st.party.map((p) => p.id).join();
    if (who !== this.who) {
      this.who = who;
      this.cells = st.party.map((p) => {
        const hp = h('i.hp');
        const mp = h('i.mp');
        const lv = h('span.lv');
        const cls = CLASSES[p.id];
        return { hp, mp, lv, el: h('div.hud-hero', { 'data-hero': p.id }, portraitEl(cls.look, cls.hero, 'tiny'), h('div.hud-bars', {}, lv, h('div.bar', {}, hp), h('div.bar.thin', {}, mp))) };
      });
      this.party.replaceChildren(...this.cells.map((c) => c.el));
    }
    st.party.forEach((p, i) => {
      const s = heroStats(p);
      const c = this.cells[i];
      c.hp.style.width = `${Math.max(0, Math.min(100, (100 * p.hp) / s.hp))}%`;
      c.mp.style.width = `${Math.max(0, Math.min(100, (100 * p.mp) / Math.max(1, s.mp)))}%`;
      c.hp.classList.toggle('low', p.hp <= s.hp / 4);
      c.el.classList.toggle('down', p.hp <= 0);
      c.el.classList.toggle('poison', !!p.poison);
      c.lv.textContent = `${p.hp}`;
    });
    this.gold.innerHTML = icon('coin');
    this.gold.append(st.gold.toLocaleString('en-US'));
  }

  setShown(v: boolean) {
    this.el.classList.toggle('hidden', !v);
    this.marks.classList.toggle('hidden', !v);
    document.getElementById('ui')!.style.setProperty('--hud', v ? '84px' : '0px');
  }
  /** Just the party strip (Settings: Party bar). */
  setParty(v: boolean) {
    this.party.style.display = v ? '' : 'none';
  }

  /** The joystick: centre in CSS pixels, stick offset in pixels. */
  joy(show: boolean, x = 0, y = 0, dx = 0, dy = 0) {
    this.ring.classList.toggle('on', show);
    if (!show) return;
    this.ring.style.transform = `translate(${x}px,${y}px)`;
    const d = Math.hypot(dx, dy) || 1;
    const k = Math.min(d, 38) / d;
    (this.ring.firstChild as HTMLElement).style.transform = `translate(${dx * k}px,${dy * k}px)`;
  }

  /** A small bubble whose tip is at (x, y), e.g. 'Talk' over someone in reach; null hides it. */
  hint(text: string | null, x = 0, y = 0) {
    this.hintEl.classList.toggle('on', !!text);
    if (!text) return;
    if (this.hintEl.textContent !== text) this.hintEl.textContent = text;
    this.hintEl.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
  }

  /** A name plate centred over (x, y) (signposts, ways out); null text removes it. */
  plate(id: string, text: string | null, x = 0, y = 0) {
    let p = this.plates.get(id);
    if (!text) {
      p?.remove();
      this.plates.delete(id);
      return;
    }
    if (!p) {
      this.plates.set(id, (p = h('div.plate')));
      this.marks.append(p);
    }
    if (p.textContent !== text) p.textContent = text;
    p.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
  }
  clearPlates() {
    for (const p of this.plates.values()) p.remove();
    this.plates.clear();
  }
}
