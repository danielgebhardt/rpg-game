/** The Long Noon's menus in the 2D look: the field menu, the campfire, the shop, and the callings screen. */
import type Phaser from 'phaser';
import { sfx } from '../../game/audio';
import { settings, updateSettings } from '../../game/session';
import { textWidth } from '../../engine/textures';
import { fmtTime } from '../../ui/fieldmenu';
import { LOOK_NAME, switchLook } from '../../look';
import { clip, COLORS, DEPTH_UI, TAB, wrap, type Row, type Tabs, type UI } from '../../ui/ui';
import { CALLINGS, CALLING_IDS, type CallingId } from '../data/callings';
import { CHARMS } from '../data/charms';
import { HEROES, type Stats } from '../data/heroes';
import { ITEMS, SHOPS, SLOTS, type Item, type Slot } from '../data/items';
import { SKILLS, skillFacts, type Skill } from '../data/skills';
import { addItem, carry, equip, has, heroDuets, heroSkills, heroStats, learned, nextSkill, quickHeal, rankCost, rest, setCalling, strengthen, xpNeed, type Hero, type NoonState } from '../rules/state';
import { autosave } from '../save';
import { savesMenu, toTitle, type SaveWindows } from '../savemenu';
import { noon } from '../session';
import { WAIT_HERE } from '../story/ctx';
import { questLog } from '../story/quests';
import { person } from './tex';

const ROW = 18;
const TOP = 32;
type Obj = Phaser.GameObjects.GameObject;

const NAMES: [string, keyof Stats][] = [['HP', 'hp'], ['MP', 'mp'], ['Attack', 'atk'], ['Magic', 'mag'], ['Defense', 'def'], ['Magic def', 'mdef'], ['Speed', 'spd']];
/** "Attack +7, Speed -1" */
export const statLine = (it: Item) => NAMES.filter(([, k]) => it.stats?.[k]).map(([n, k]) => `${n} ${it.stats![k]! > 0 ? '+' : ''}${it.stats![k]}`).join(', ');

/** A window of text and stats that is redrawn as a cursor moves. */
class Sheet {
  private objs: Obj[] = [];
  constructor(private ui: UI) {}
  clear() {
    for (const o of this.objs) o.destroy();
    this.objs = [];
  }
  /** `bottom`: grows up from there instead of down from `y`. Returns the window's height. */
  draw(o: { x?: number; y: number; w?: number; bottom?: boolean; lines: (string | [string, number])[]; stats?: { now: Stats; was?: Stats } }) {
    this.clear();
    const { ui } = this;
    const x = o.x ?? ui.panelX;
    const w = o.w ?? ui.panelW;
    const rows = o.lines.flatMap((l) => (typeof l === 'string' ? wrap(l, w - 18).map((t) => [t, COLORS.text] as const) : wrap(l[0], w - 18).map((t) => [t, l[1]] as const)));
    const h = 13 + rows.length * 11 + (o.stats ? 46 : 0);
    const y = o.bottom ? o.y - h : o.y;
    const g = ui.win(x, y, w, h);
    this.objs.push(g);
    let ty = y + 7;
    if (o.stats) {
      const { now, was } = o.stats;
      NAMES.forEach(([n, k], i) => {
        const cx = x + 9 + (i % 2) * Math.floor(w / 2);
        const cy = ty + (i >> 1) * 11;
        const c = !was || was[k] === now[k] ? COLORS.text : now[k] > was[k] ? COLORS.hp : COLORS.low;
        this.objs.push(ui.text(cx, cy, n, COLORS.dim), ui.text(cx + Math.floor(w / 2) - 20, cy, `${now[k]}`, c).setOrigin(1, 0));
      });
      ty += 46;
    }
    for (const [t, c] of rows) {
      this.objs.push(ui.text(x + 9, ty, t, c));
      ty += 11;
    }
    return h;
  }
}

/** The heroes in a column: sprite, level and callings, HP and MP. Also the list you pick a hero from. */
class Party {
  private objs: Obj[] = [];
  readonly h: number;
  constructor(private ui: UI, private st: NoonState, private y = TOP) {
    this.h = st.party.length * 32 + 10;
    this.redraw();
  }
  get bottom() {
    return this.y + this.h;
  }
  destroy() {
    for (const o of this.objs) o.destroy();
    this.objs = [];
  }
  redraw(hi = -1) {
    this.destroy();
    const { ui, st, y } = this;
    const x = ui.panelX;
    const w = ui.panelW;
    const g = ui.win(x, y, w, this.h);
    this.objs.push(g);
    st.party.forEach((h, i) => {
      const s = heroStats(h);
      const cy = y + 5 + i * 32;
      if (i === hi) g.fillStyle(0xffffff, 0.15).fillRect(x + 4, cy, w - 8, 32);
      this.objs.push(ui.scene.add.sprite(x + 18, cy + 28, person(ui.scene, h.id), 0).setOrigin(0.5, 1).setScrollFactor(0).setDepth(DEPTH_UI + 1).setTint(h.hp > 0 ? 0xffffff : 0x606070));
      this.objs.push(ui.text(x + 34, cy + 5, HEROES[h.id].name, h.hp > 0 ? COLORS.name : COLORS.low), ui.text(x + 34, cy + 17, `Lv${h.level} ${CALLINGS[h.main].name}`, COLORS.dim));
      const bx = x + w - 76;
      const bar = (by: number, label: string, n: number, m: number, c: number) => {
        this.objs.push(ui.text(bx, by, label, COLORS.dim), ui.text(x + w - 9, by, `${n}/${m}`).setOrigin(1, 0));
        g.fillStyle(0x080818, 1).fillRect(bx, by + 9, 67, 3);
        g.fillStyle(c, 1).fillRect(bx, by + 9, Math.round((67 * n) / Math.max(1, m)), 3);
      };
      bar(cy + 4, 'HP', h.hp, s.hp, h.hp <= s.hp / 4 ? COLORS.low : COLORS.hp);
      bar(cy + 18, 'MP', h.mp, s.mp, COLORS.mp);
    });
  }
  /** Tap a hero, or arrows and confirm. -1 = never mind. */
  pick(ok: (h: Hero) => boolean = () => true): Promise<number> {
    const n = this.st.party.length;
    return new Promise((resolve) => {
      let k = Math.max(0, this.st.party.findIndex(ok));
      this.redraw(k);
      const done = (r: number) => {
        if (r >= 0 && !ok(this.st.party[r])) return sfx('bump');
        sfx(r < 0 ? 'cancel' : 'confirm');
        close();
        this.redraw();
        resolve(r);
      };
      const close = this.ui.modal({
        key: (key) => {
          if (key === 'ok') done(k);
          else if (key === 'cancel') done(-1);
          else {
            k = (k + (key === 'up' || key === 'left' ? n - 1 : 1)) % n;
            sfx('cursor');
            this.redraw(k);
          }
        },
        tap: (_x, y) => {
          const i = Math.floor((y - this.y - 5) / 32);
          done(i >= 0 && i < n ? i : -1);
        },
      }, []);
    });
  }
}

/** The windows of the save lists (savemenu.ts), as this look draws them. */
export const saveWindows = (ui: UI, y?: number): SaveWindows => ({
  ask: (t) => ui.ask(t),
  say: (t) => ui.say(t),
  toast: (t) => ui.toast(t),
  pick: (rows, title, start, must) => {
    const w = ui.panelW;
    return ui.choose(rows.map(({ label, sub, save }): Row => {
      if (!save) return { label: sub ? `${label}: ${sub}` : label };
      const right = `Lv${save.level} ${fmtTime(save.time)}`;
      return { label: clip(`${label}: ${save.place}`, w - 38 - textWidth(right)), right };
    }), { x: ui.panelX, y, w, row: 20, title, start, cancel: !must });
  },
});

const healBy = (sk: Skill, h: Hero) => Math.round(heroStats(h).mag * sk.power);

export async function fieldMenu(ui: UI, place: string): Promise<'title' | void> {
  const st = noon();
  sfx('confirm');
  const objs: Obj[] = [ui.scene.add.rectangle(0, 0, ui.W, ui.H, 0x000010, 0.55).setOrigin(0).setScrollFactor(0).setDepth(DEPTH_UI - 1), ui.win(ui.panelX, 6, ui.panelW, 22), ui.text(ui.panelX + 9, 13, place)];
  const info = ui.text(ui.panelX + ui.panelW - 9, 13, '', COLORS.gold).setOrigin(1, 0);
  objs.push(info);
  const party = new Party(ui, st);
  let at = 0;
  try {
    for (;;) {
      party.redraw();
      info.setText(`${st.gold} G  ${fmtTime(st.playtime)}`);
      const opts = ['Items', ...(st.party.some((h) => heroSkills(h).includes('heal')) ? ['Quick Heal'] : []), 'Skills', 'Gear', ...(Object.keys(st.charms).length ? ['Charms'] : []), 'Heroes', 'Quests', 'Save', 'Settings', 'Title', 'Close'];
      const y = party.bottom + 3;
      const r = await ui.choose(opts, { x: ui.panelX, y, w: 88, row: ROW, maxRows: Math.min(opts.length, Math.floor((ui.H - y - 14) / ROW)), start: at });
      if (r < 0 || opts[r] === 'Close') return;
      at = r;
      switch (opts[r]) {
        case 'Items': await items(ui, st, party); break;
        case 'Quick Heal': {
          const n = quickHeal(st, (h) => healBy(SKILLS.heal, h), SKILLS.heal.mp);
          sfx(n ? 'heal' : 'bump');
          ui.toast(n ? `Healed, with ${n} cast${n > 1 ? 's' : ''}.` : 'Nobody needs it, or no MP.');
          break;
        }
        case 'Skills': await skills(ui, st, party); break;
        case 'Gear': await gear(ui, st, party); break;
        case 'Charms': await charms(ui, st, party); break;
        case 'Heroes': await heroes(ui, st, party); break;
        case 'Quests': await quests(ui, st, party); break;
        case 'Save':
          if (await savesMenu(saveWindows(ui, y))) return 'title';
          break;
        case 'Settings': await options(ui, y); break;
        case 'Title':
          if (await toTitle(saveWindows(ui))) return 'title';
      }
    }
  } finally {
    party.destroy();
    for (const o of objs) o.destroy();
  }
}

/** A list beside the menu with a help window at the foot of the screen. */
async function list(ui: UI, y: number, rows: Row[], help: (i: number) => (string | [string, number])[], o: { title?: string; start?: number; view?: { top: number }; tabs?: Tabs; stats?: (i: number) => { now: Stats; was?: Stats } | undefined } = {}) {
  const sheet = new Sheet(ui);
  const room = Math.floor((ui.H - y - 100 - (o.title ? 14 : 0) - (o.tabs ? 20 : 0)) / ROW);
  const r = await ui.choose(rows, {
    x: ui.panelX, y, w: ui.panelW, row: ROW, maxRows: Math.max(3, Math.min(rows.length, room)), title: o.title, start: o.start, view: o.view, tabs: o.tabs, tapSelects: true,
    onMove: (i) => sheet.draw({ y: ui.H - 4, bottom: true, lines: help(i), stats: o.stats?.(i) }),
  });
  sheet.clear();
  return r;
}

async function items(ui: UI, st: NoonState, party: Party) {
  let at = 0;
  for (;;) {
    const order = ['use', 'weapon', 'armor', 'key'];
    const ids = Object.keys(st.inv).sort((a, b) => order.indexOf(ITEMS[a].kind) - order.indexOf(ITEMS[b].kind));
    if (!ids.length) return ui.toast('Your bag is empty.');
    const r = await list(ui, party.bottom + 3, ids.map((i) => ({ label: ITEMS[i].name, right: `x${st.inv[i]}`, disabled: ITEMS[i].kind !== 'use' })), (i) => [ITEMS[ids[i]].desc, ...(statLine(ITEMS[ids[i]]) ? [[statLine(ITEMS[ids[i]]), COLORS.dim] as [string, number]] : [])], { start: Math.min(at, ids.length - 1) });
    if (r < 0) return;
    at = r;
    const it = ITEMS[ids[r]];
    const who = await party.pick((h) => (it.revive ? h.hp <= 0 : h.hp > 0));
    if (who < 0) continue;
    const h = st.party[who];
    const s = heroStats(h);
    if ((it.hp && h.hp >= s.hp) || (it.mp && h.mp >= s.mp) || it.cure) {
      sfx('bump');
      ui.toast('It would be wasted.');
      continue;
    }
    if (it.revive) h.hp = Math.round(s.hp * it.revive);
    if (it.hp) h.hp = Math.min(s.hp, h.hp + it.hp);
    if (it.mp) h.mp = Math.min(s.mp, h.mp + it.mp);
    addItem(st, it.id, -1);
    sfx('heal');
    party.redraw();
  }
}

async function skills(ui: UI, st: NoonState, party: Party) {
  const who = await party.pick((h) => h.hp > 0);
  if (who < 0) return;
  const h = st.party[who];
  let at = 0;
  for (;;) {
    const sk = [...heroSkills(h), ...heroDuets(st, h)].map((id) => SKILLS[id]);
    const can = (s: Skill) => !!s.field && s.status !== 'cure' && h.mp >= s.mp;
    const r = await list(ui, party.bottom + 3, sk.map((s) => ({ label: s.name, right: `${s.mp}`, disabled: !can(s) })), (i) => [sk[i].desc, [skillFacts(sk[i]) + (can(sk[i]) ? '. Tap again to use.' : ''), COLORS.dim]], { title: `${HEROES[h.id].name}  MP ${h.mp}`, start: at });
    if (r < 0) return;
    at = r;
    const s = sk[r];
    let to = st.party.filter((x) => x.hp > 0);
    if (s.target !== 'allies') {
      const t = await party.pick((x) => (s.target === 'deadAlly' ? x.hp <= 0 : x.hp > 0));
      if (t < 0) continue;
      to = [st.party[t]];
    }
    h.mp -= s.mp;
    for (const x of to) {
      const m = heroStats(x).hp;
      x.hp = s.status === 'revive' ? Math.round(m * s.power) : Math.min(m, x.hp + healBy(s, h));
    }
    sfx('heal');
    party.redraw();
  }
}

async function gear(ui: UI, st: NoonState, party: Party) {
  const who = await party.pick();
  if (who < 0) return;
  const h = st.party[who];
  const LABEL: Record<Slot, string> = { weapon: 'Weapon', armor: 'Armor' };
  let at = 0;
  for (;;) {
    const s = await list(ui, party.bottom + 3, SLOTS.map((k) => ({ label: LABEL[k], right: ITEMS[h.gear[k] ?? '']?.name ?? 'Nothing' })), (i) => {
      const it = ITEMS[h.gear[SLOTS[i]] ?? ''];
      return it ? [it.desc, [statLine(it), COLORS.dim]] : ['Nothing worn here.'];
    }, { title: HEROES[h.id].name, start: at, stats: () => ({ now: heroStats(h) }) });
    if (s < 0) return;
    at = s;
    const slot = SLOTS[s];
    const ids = Object.keys(st.inv).filter((i) => ITEMS[i].kind === slot);
    const opts = [...ids, ...(h.gear[slot] ? [''] : [])];
    if (!opts.length) {
      sfx('bump');
      ui.toast('Nothing in the bag for that.');
      continue;
    }
    const was = heroStats(h);
    const r = await list(ui, party.bottom + 3, opts.map((i) => ({ label: i ? ITEMS[i].name : 'Take it off' })), (i) => (opts[i] ? [ITEMS[opts[i]].desc] : ['Put it back in the bag.']), {
      title: `${LABEL[slot]}: tap to compare`, stats: (i) => ({ was, now: heroStats({ ...h, gear: { ...h.gear, [slot]: opts[i] || undefined } }) }),
    });
    if (r < 0) continue;
    equip(st, h, slot, opts[r]);
    sfx('buy');
    party.redraw();
  }
}

const RANK = ['', 'I', 'II', 'III'];
const charmRow = (st: NoonState, id: string): Row => ({ label: `${CHARMS[id].name} ${RANK[st.charms[id]]}`, right: st.party.find((h) => h.charm === id)?.id.replace(/^./, (c) => c.toUpperCase()) ?? '' });
const charmRule = (st: NoonState, id: string, rank = st.charms[id]) => CHARMS[id].rule(CHARMS[id].power[rank - 1]);

async function charms(ui: UI, st: NoonState, party: Party) {
  for (let at = 0; ; ) {
    const ids = Object.keys(st.charms);
    const r = await list(ui, party.bottom + 3, ids.map((id) => charmRow(st, id)), (i) => [charmRule(st, ids[i]), [CHARMS[ids[i]].about, COLORS.dim], ['Tap again to choose who carries it. One each.', COLORS.gold]], { title: 'Charms', start: at });
    if (r < 0) return;
    at = r;
    const who = await party.pick();
    if (who < 0) continue;
    const h = st.party[who];
    // giving it to whoever has it already means putting it away
    carry(st, h, h.charm === ids[r] ? '' : ids[r]);
    sfx('buy');
    ui.toast(h.charm ? `${HEROES[h.id].name} carries the ${CHARMS[h.charm].name}.` : 'Put away.');
  }
}

/** At a campfire: sea glass for the next rank. */
async function strengthenMenu(ui: UI, st: NoonState) {
  for (let at = 0; ; ) {
    const ids = Object.keys(st.charms);
    const r = await list(ui, TOP, ids.map((id) => ({ ...charmRow(st, id), right: rankCost(st, id) ? `${rankCost(st, id)} glass` : 'Best', disabled: (rankCost(st, id) ?? Infinity) > (st.inv.seaglass ?? 0) })), (i) => [['Now: ' + charmRule(st, ids[i]), COLORS.dim], ...(rankCost(st, ids[i]) ? [`Next: ${charmRule(st, ids[i], st.charms[ids[i]] + 1)}`] : [])], { title: `Sea glass: ${st.inv.seaglass ?? 0}`, start: at });
    if (r < 0) return;
    at = r;
    if (strengthen(st, ids[r])) sfx('levelup');
  }
}

async function heroes(ui: UI, st: NoonState, party: Party) {
  const who = await party.pick();
  if (who < 0) return;
  const h = st.party[who];
  const d = HEROES[h.id];
  const sheet = new Sheet(ui);
  const next = (['main', 'second'] as const).map((k) => {
    const n = nextSkill(h, h[k]);
    return `${CALLINGS[h[k]].name}: ${n ? `${SKILLS[n.skill].name} in ${n.left} CP` : 'everything learned'}`;
  });
  const duets = heroDuets(st, h).map((k) => `${SKILLS[k].name}, with ${HEROES[SKILLS[k].pair!.find((x) => x !== h.id) as Hero['id']].name}`);
  sheet.draw({ y: party.bottom + 3, stats: { now: heroStats(h) }, lines: [[d.about, COLORS.dim], [`${d.talent.name}: ${d.talent.desc}`, COLORS.name], `Next level in ${xpNeed(h.level) - h.xp} XP`, ...next, ...(h.charm ? [`Charm: ${CHARMS[h.charm].name}`] : []), ...(duets.length ? [`Duets: ${duets.join('; ')}`] : []), [heroSkills(h).map((s) => SKILLS[s].name).join(', '), COLORS.dim]] });
  await ui.waitTap();
  sheet.clear();
}

async function quests(ui: UI, st: NoonState, party: Party) {
  const log = questLog(st);
  if (!log.length) return ui.toast('Nothing to do yet.');
  const sheet = new Sheet(ui);
  const y = party.bottom + 3;
  for (let start = 0; ; ) {
    // tapping a row again does nothing more; a tap outside closes
    start = await ui.choose(log.map((q) => ({ label: q.title, right: q.done ? 'Done' : q.side ? 'Side' : 'Story', color: q.done ? COLORS.off : q.side ? undefined : COLORS.name })), {
      x: ui.panelX, y, w: ui.panelW, row: ROW, maxRows: Math.max(3, Math.min(log.length, Math.floor((ui.H - y - 90) / ROW))), title: `Quests: ${log.filter((q) => !q.done).length} open`, tapSelects: true, start, onMove: (i) => sheet.draw({ y: ui.H - 4, bottom: true, lines: [log[i].text] }),
    });
    if (start >= 0) continue;
    return sheet.clear();
  }
}

/** Saves, and carries on from here in the other look. */
async function toHd(ui: UI) {
  if (!(await ui.ask('Switch to HD-2D? The game autosaves and carries on from this spot. HD-2D uses more battery.'))) return;
  if (!autosave(noon())) return ui.toast('Could not save, so nothing was switched.');
  switchLook(2, 'hd2d', true);
  // the page is on its way out
  await new Promise(() => {});
}

async function options(ui: UI, y: number) {
  for (let at = 0; ; ) {
    const c = settings();
    const r = await ui.choose([{ label: 'Music', right: c.music ? 'On' : 'Off' }, { label: 'Sound', right: c.sound ? 'On' : 'Off' }, { label: 'Text speed', right: ['Slow', 'Normal', 'Fast', 'Instant'][c.textSpeed] }, { label: 'Party bar', right: c.partyBar ? 'On' : 'Off' }, { label: 'Keep Auto on', right: c.keepAuto ? 'On' : 'Off' }, { label: 'Look', right: LOOK_NAME['2d'] }], { x: ui.panelX, y, w: 170, row: ROW, start: at });
    if (r < 0) return;
    at = r;
    if (r === 5) {
      await toHd(ui);
      continue;
    }
    updateSettings([{ music: !c.music }, { sound: !c.sound }, { textSpeed: (c.textSpeed + 1) % 4 }, { partyBar: !c.partyBar }, { keepAuto: !c.keepAuto }][r]);
  }
}

// ------------------------------------------------------------------ the campfire and the shop

/** Returns which talk was picked, or -1 when the party gets up again, or WAIT_HERE to pick a time of day. `leave`: to the title, for good. */
export async function campMenu(ui: UI, talks: { name: string; title: string }[], dark: () => Promise<void>, light: () => Promise<void>, leave: () => Promise<void>): Promise<number> {
  const st = noon();
  const opts = ['Rest', ...(talks.length ? ['Talk'] : []), 'Callings', ...(Object.keys(st.charms).length ? ['Charms'] : []), ...(has(st, 'ch10_done') ? ['Wait for...'] : []), 'Save', 'Leave'];
  for (let at = 0; ; ) {
    const r = await ui.choose(opts.map((label) => (label === 'Talk' ? { label, right: `${talks.length}` } : { label })), { row: 20, w: 120, title: 'Campfire', start: at });
    if (r < 0 || opts[r] === 'Leave') return -1;
    at = r;
    if (opts[r] === 'Wait for...') return WAIT_HERE;
    if (opts[r] === 'Rest') {
      await dark();
      sfx('inn');
      for (const h of st.party) rest(h);
      autosave(st);
      await new Promise((ok) => ui.scene.time.delayedCall(1000, ok));
      await light();
      ui.toast('Everyone is rested.');
    } else if (opts[r] === 'Talk') {
      const sheet = new Sheet(ui);
      const t = await ui.choose(talks.map((x) => x.name), { row: 20, title: 'Sit down with...', w: 150, tapSelects: true, onMove: (i) => sheet.draw({ y: ui.H - 4, bottom: true, lines: [[talks[i].title, COLORS.name], ['Tap again to sit down.', COLORS.dim]] }) });
      sheet.clear();
      if (t >= 0) return t;
    } else if (opts[r] === 'Callings') await callingsMenu(ui, st);
    else if (opts[r] === 'Charms') await strengthenMenu(ui, st);
    else if (await savesMenu(saveWindows(ui))) await leave();
  }
}

export async function shop(ui: UI, id: string) {
  const st = noon();
  const { name, stock } = SHOPS[id];
  const bg = ui.scene.add.rectangle(0, 0, ui.W, ui.H, 0x000010, 0.55).setOrigin(0).setScrollFactor(0).setDepth(DEPTH_UI - 1);
  try {
    for (let top = 0; ; ) {
      top = await ui.choose(['Buy', 'Sell', 'Leave'], { x: ui.panelX, y: 6, row: ROW, title: name, start: top });
      if (top < 0 || top === 2) return;
      await trade(ui, st, top === 0, stock);
    }
  } finally {
    bg.destroy();
  }
}

/** The tabs of the Sell list. */
const SELL_TABS: { name: string; kind: Item['kind'] }[] = [{ name: 'Items', kind: 'use' }, { name: 'Weapons', kind: 'weapon' }, { name: 'Armor', kind: 'armor' }];

async function trade(ui: UI, st: NoonState, buying: boolean, stock: string[]) {
  const view = { top: 0 };
  let tab = -1;
  for (let at = 0; ; ) {
    const all = buying ? stock : Object.keys(st.inv).filter((i) => ITEMS[i].price);
    if (!all.length) return ui.toast('Nothing to sell.');
    const of = (t: number) => all.filter((i) => ITEMS[i].kind === SELL_TABS[t].kind);
    const dim = SELL_TABS.map((_, t) => !of(t).length);
    if (tab < 0) tab = dim.indexOf(false);
    const ids = buying ? stock : of(tab);
    const price = (i: string) => (buying ? ITEMS[i].price! : Math.floor(ITEMS[i].price! / 2));
    // how it would sit on each hero, against what they wear now
    const fits = (it: Item): [string, number][] => (SLOTS as string[]).includes(it.kind) ? st.party.map((h) => {
      const a = heroStats(h);
      const b = heroStats({ ...h, gear: { ...h.gear, [it.kind]: it.id } });
      const d = NAMES.filter(([, k]) => a[k] !== b[k]).map(([n, k]) => `${n} ${b[k] > a[k] ? '+' : ''}${b[k] - a[k]}`);
      return [`${HEROES[h.id].name}: ${h.gear[it.kind as Slot] === it.id ? 'wearing one' : d.join(', ') || 'no change'}`, COLORS.dim];
    }) : [];
    const help = (i: number): (string | [string, number])[] => {
      const id = ids[i];
      if (!id) return ['You have none of these to sell.'];
      return [ITEMS[id].desc, ...fits(ITEMS[id]), [`You have ${st.inv[id] ?? 0}. ${buying && price(id) > st.gold ? 'Not enough gold.' : `Tap again to ${buying ? 'buy' : 'sell'}.`}`, COLORS.gold]];
    };
    const r = await list(ui, 6, ids.map((i) => ({ label: ITEMS[i].name, right: `${price(i)} G`, disabled: buying && price(i) > st.gold })), help, { title: `${st.gold} G`, start: Math.min(at, Math.max(0, ids.length - 1)), view, tabs: buying ? undefined : { names: SELL_TABS.map((t) => t.name), at: tab, dim } });
    if (r < 0) return;
    if (r >= TAB) {
      tab = r - TAB;
      at = view.top = 0;
      continue;
    }
    at = r;
    st.gold += (buying ? -1 : 1) * price(ids[r]);
    addItem(st, ids[r], buying ? 1 : -1);
    sfx('buy');
  }
}

// ------------------------------------------------------------------ callings

export async function callingsMenu(ui: UI, st: NoonState, known: CallingId[] = st.callings) {
  const ids = CALLING_IDS.filter((c) => known.includes(c));
  const sheet = new Sheet(ui);
  const show = (h: Hero, y: number, lines: (string | [string, number])[], was?: Hero, sk = heroSkills(h)) => sheet.draw({ y, lines: [...lines, sk.map((s) => SKILLS[s].name).join(', ')], stats: { now: heroStats(h), was: was && heroStats(was) } });
  const Y = 42;
  for (let who = 0; ; ) {
    const p = st.party;
    who = await ui.choose(p.map((h) => ({ label: HEROES[h.id].name, right: `${CALLINGS[h.main].name} / ${CALLINGS[h.second].name}` })), {
      x: ui.panelX, y: Y, w: ui.panelW, row: ROW, start: who, tapSelects: true, onMove: (i) => show(p[i], Y + p.length * ROW + 14, [[`${HEROES[p[i].id].talent.name}: ${HEROES[p[i].id].talent.desc}`, COLORS.name]]),
    });
    sheet.clear();
    if (who < 0) return;
    const h = p[who];
    for (;;) {
      const slot = await ui.choose([{ label: 'Main calling', right: CALLINGS[h.main].name }, { label: 'Second calling', right: CALLINGS[h.second].name }], { x: ui.panelX, y: Y, w: ui.panelW, row: ROW, title: HEROES[h.id].name, onMove: () => show(h, Y + 2 * ROW + 28, []) });
      sheet.clear();
      if (slot < 0) break;
      const key = slot === 0 ? 'main' : 'second';
      const c = await ui.choose(ids.map((id) => ({ label: CALLINGS[id].name, right: h.main === id ? 'main' : h.second === id ? 'second' : '' })), {
        x: ui.panelX, y: Y, w: ui.panelW, row: ROW, maxRows: 8, start: Math.max(0, ids.indexOf(h[key])), tapSelects: true, title: slot === 0 ? 'Main: stats and skills' : 'Second: its skills only',
        onMove: (i) => {
          const then = { ...h, gear: { ...h.gear } };
          setCalling(then, key, ids[i]);
          const n = nextSkill(h, ids[i]);
          show(then, Y + Math.min(8, ids.length) * ROW + 28, [[CALLINGS[ids[i]].desc, COLORS.dim], ...(n ? [[`Next: ${SKILLS[n.skill].name}, in ${n.left} CP`, COLORS.name] as [string, number]] : [])], h, learned(h, ids[i]));
        },
      });
      sheet.clear();
      if (c >= 0) setCalling(h, key, ids[c]);
    }
  }
}
