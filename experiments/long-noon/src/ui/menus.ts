/** The Long Noon's menus in HD-2D: the field menu, the campfire, the shop, and the callings screen. */
import { sfx } from '../../../hd2d/core/game/audio';
import { settings, updateSettings } from '../../../hd2d/core/game/session';
import { fmtTime } from '../../../hd2d/src/ui/fieldmenu';
import { ICONS, type IconName } from '../../../hd2d/src/ui/icons';
import { bar, stat } from '../../../hd2d/src/ui/screen';
import { figure, portrait } from '../../../hd2d/src/ui/sprites';
import { TAB, delay, h, leave as remove, type ChooseOpts, type Info, type Row, type UI } from '../../../hd2d/src/ui/ui';
import { CALLINGS, CALLING_IDS, type CallingId } from '../../../../src/noon/data/callings';
import { CHARMS } from '../../../../src/noon/data/charms';
import { HEROES, type Stats } from '../../../../src/noon/data/heroes';
import { ITEMS, SHOPS, SLOTS, type Item, type Slot } from '../../../../src/noon/data/items';
import { SKILLS, skillFacts, type Skill } from '../../../../src/noon/data/skills';
import { addItem, carry, equip, has, heroDuets, heroSkills, heroStats, learned, nextSkill, quickHeal, rankCost, rest, setCalling, strengthen, xpNeed, type Hero, type NoonState } from '../../../../src/noon/rules/state';
import { LOOK_NAME, switchLook } from '../../../../src/look';
import { autosave } from '../../../../src/noon/save';
import { savesMenu, toTitle, type SaveRow, type SaveWindows } from '../../../../src/noon/savemenu';
import { noon } from '../../../../src/noon/session';
import { questLog } from '../../../../src/noon/story/quests';
import { WAIT_HERE } from '../../../../src/noon/story/ctx';

const NAMES: [string, keyof Stats][] = [['HP', 'hp'], ['MP', 'mp'], ['Attack', 'atk'], ['Magic', 'mag'], ['Defense', 'def'], ['Magic def', 'mdef'], ['Speed', 'spd']];
const signed = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;
/** "Attack +7, Speed −1" */
const statLine = (it: Item) => NAMES.filter(([, k]) => it.stats?.[k]).map(([n, k]) => `${n} ${signed(it.stats![k]!)}`).join(', ');
const changes = (a: Stats, b: Stats) => NAMES.filter(([, k]) => a[k] !== b[k]).map(([n, k]) => `${n} ${signed(b[k] - a[k])}`).join(', ');
const healBy = (sk: Skill, u: Hero) => Math.round(heroStats(u).mag * sk.power);
const itemIcon = (it: Item) => ICONS[({ use: 'item', weapon: 'weapon', armor: 'armor', key: 'key' } as Record<string, IconName>)[it.kind]];

/** Full-screen pages: a heading with Back and gold, then whatever the page needs. */
class Pages {
  private el = h('div', 'screen');
  private inner = this.el.appendChild(h('div', 'screen-in'));
  constructor(readonly ui: UI, readonly st: NoonState) {
    ui.root.append(this.el);
    ui.root.classList.add('paged');
  }
  /** Starts a new page. Back does what the cancel key does. */
  page(title: string, sub = '', extra = '') {
    this.inner.replaceChildren();
    const head = this.inner.appendChild(h('div', 'head'));
    const back = head.appendChild(h('button', 'iconbtn'));
    back.type = 'button';
    back.tabIndex = -1;
    back.innerHTML = ICONS.back;
    back.setAttribute('aria-label', 'Back');
    back.addEventListener('click', () => this.ui.key('cancel'));
    const t = head.appendChild(h('h2', '', title));
    if (sub) t.append(h('small', '', sub));
    head.appendChild(h('div', 'purse')).append(h('span', 'gold', `${this.st.gold}`), h('div', '', extra));
  }
  box(cls = '') {
    return this.inner.appendChild(h('div', `panel ${cls}`));
  }
  close() {
    this.ui.root.classList.remove('paged');
    void remove(this.el, 150);
  }
  /** A page that is one list, described at its foot. */
  list(rows: Row[], info: (i: number) => Info, o: Pick<ChooseOpts, 'start' | 'action' | 'keep' | 'view' | 'tabs'> = {}) {
    return this.ui.choose(rows, { host: this.box('body'), infoHost: this.box('info'), tapSelects: true, info, ...o });
  }
  /** Choose a hero from full party cards. -1 = never mind. */
  hero(title: string, sub = '', ok: (u: Hero) => boolean = () => true) {
    this.page(title, sub);
    const rows = this.st.party.map((u) => ({ label: HEROES[u.id].name, el: heroCard(u), disabled: !ok(u) }));
    return this.ui.choose(rows, { host: this.box('body fit'), start: Math.max(0, rows.findIndex((r) => !r.disabled)) });
  }
  /** Something to read, until it is closed. */
  read(box: HTMLElement): Promise<void> {
    return new Promise((resolve) => {
      const pop = this.ui.modal((k) => {
        if (k === 'up' || k === 'down') return box.scrollBy({ top: k === 'up' ? -80 : 80 });
        if (k !== 'cancel' && k !== 'ok') return;
        sfx('cancel');
        pop();
        resolve();
      });
    });
  }
}

/** One hero: face, name, level and callings, HP and MP. */
function heroCard(u: Hero) {
  const s = heroStats(u);
  const c = h('div', `card${u.hp <= 0 ? ' ko' : ''}`);
  c.appendChild(h('div', 'face')).append(portrait(u.id, 56));
  const who = c.appendChild(h('div', 'who'));
  who.append(h('b', '', HEROES[u.id].name), h('span', '', `Lv ${u.level} ${CALLINGS[u.main].name}`));
  c.appendChild(h('div', 'bars')).append(stat('HP', u.hp, s.hp, 'hp'), stat('MP', u.mp, s.mp, 'mp'));
  return c;
}

/** The numbers, and with `was` which of them go up or down. */
function statGrid(now: Stats, was?: Stats) {
  const g = h('div', 'stats wide');
  g.style.margin = '0';
  for (const [n, k] of NAMES) {
    const c = g.appendChild(h('div', !was || was[k] === now[k] ? '' : now[k] > was[k] ? 'up' : 'down'));
    c.append(h('b', '', `${now[k]}`), n);
  }
  return g;
}

export const saveRow = ({ label, sub, save }: SaveRow): Row => (save ? { label, sub: `${save.place}, Lv ${save.level}`, right: fmtTime(save.time) } : { label, sub: sub?.replace(/^./, (c) => c.toUpperCase()) });
/** The windows of the save lists (savemenu.ts), as this look draws them. */
export const saveWindows = (ui: UI): SaveWindows => ({
  ask: (t) => ui.ask(t),
  say: (t) => ui.say(t),
  toast: (t) => ui.toast(t),
  pick: (rows, title, start, must) => ui.choose(rows.map(saveRow), { title, start, cancel: !must }),
});

export async function fieldMenu(ui: UI, place: string): Promise<'title' | void> {
  const st = noon();
  sfx('confirm');
  const p = new Pages(ui, st);
  try {
    for (let start = 0; ; ) {
      p.page(place, '', `Time ${fmtTime(st.playtime)}`);
      // the party, for a look: a tap on a hero opens their page
      const party = p.box('party');
      let tapped = -1;
      st.party.forEach((u, i) => {
        const b = party.appendChild(h('button', 'row'));
        b.type = 'button';
        b.tabIndex = -1;
        b.append(heroCard(u));
        b.addEventListener('click', () => {
          tapped = i;
          ui.key('cancel');
        });
      });
      const opts: [string, IconName][] = [
        ['Items', 'item'], ...(st.party.some((u) => heroSkills(u).includes('heal')) ? ([['Quick Heal', 'heal']] as [string, IconName][]) : []), ['Skills', 'skill'], ['Gear', 'equip'],
        ...(Object.keys(st.charms).length ? ([['Charms', 'accessory']] as [string, IconName][]) : []), ['Heroes', 'status'], ['Quests', 'quests'], ['Save', 'save'], ['Settings', 'settings'], ['Title', 'run'],
      ];
      const r = await ui.choose(opts.map(([label, i]) => ({ label, icon: ICONS[i] })), { host: p.box('body fit'), cls: 'menu-grid', cols: 2, start });
      if (tapped >= 0) {
        await heroPage(p, tapped);
        continue;
      }
      if (r < 0) return;
      start = r;
      switch (opts[r][0]) {
        case 'Items': await items(p); break;
        case 'Quick Heal': {
          const n = quickHeal(st, (u) => healBy(SKILLS.heal, u), SKILLS.heal.mp);
          sfx(n ? 'heal' : 'bump');
          ui.toast(n ? `Healed, with ${n} cast${n > 1 ? 's' : ''}.` : 'Nobody needs it, or no MP.');
          break;
        }
        case 'Skills': await skills(p); break;
        case 'Gear': await gear(p); break;
        case 'Charms': await charms(p); break;
        case 'Heroes': {
          const who = await p.hero('Heroes', 'Look at whom?');
          if (who >= 0) await heroPage(p, who);
          break;
        }
        case 'Quests': await quests(p); break;
        case 'Save':
          if (await savesMenu(saveWindows(ui))) return 'title';
          break;
        case 'Settings': await options(p); break;
        case 'Title':
          if (await toTitle(saveWindows(ui))) return 'title';
      }
    }
  } finally {
    p.close();
  }
}

async function items(p: Pages) {
  const { st, ui } = p;
  for (let at = 0; ; ) {
    const order = ['use', 'weapon', 'armor', 'key'];
    const ids = Object.keys(st.inv).sort((a, b) => order.indexOf(ITEMS[a].kind) - order.indexOf(ITEMS[b].kind));
    if (!ids.length) return ui.toast('Your bag is empty.');
    p.page('Items');
    const why = (it: Item) => (it.kind === 'use' ? '' : it.kind === 'key' ? 'A key item.' : 'Put it on from Gear.');
    const r = await p.list(ids.map((i) => ({ label: ITEMS[i].name, right: `×${st.inv[i]}`, icon: itemIcon(ITEMS[i]), disabled: ITEMS[i].kind !== 'use' })), (i) => ({ head: ITEMS[ids[i]].name, text: ITEMS[ids[i]].desc, facts: [statLine(ITEMS[ids[i]]), why(ITEMS[ids[i]])].filter(Boolean).join('\n') }), { start: Math.min(at, ids.length - 1), action: 'Use' });
    if (r < 0) return;
    at = r;
    const it = ITEMS[ids[r]];
    const who = await p.hero(it.name, 'Use it on whom?', (u) => (it.revive ? u.hp <= 0 : u.hp > 0));
    if (who < 0) continue;
    const u = st.party[who];
    const s = heroStats(u);
    if ((it.hp && u.hp >= s.hp) || (it.mp && u.mp >= s.mp) || it.cure) {
      sfx('bump');
      ui.toast('It would be wasted.');
      continue;
    }
    if (it.revive) u.hp = Math.round(s.hp * it.revive);
    if (it.hp) u.hp = Math.min(s.hp, u.hp + it.hp);
    if (it.mp) u.mp = Math.min(s.mp, u.mp + it.mp);
    addItem(st, it.id, -1);
    sfx('heal');
    ui.toast(`${HEROES[u.id].name}: HP ${u.hp}/${s.hp}, MP ${u.mp}/${s.mp}`);
  }
}

async function skills(p: Pages) {
  const { st, ui } = p;
  const who = await p.hero('Skills', 'Whose skills?', (u) => u.hp > 0);
  if (who < 0) return;
  const u = st.party[who];
  for (let at = 0; ; ) {
    const sk = [...heroSkills(u), ...heroDuets(st, u)].map((id) => SKILLS[id]);
    const why = (s: Skill) => (!s.field || s.status === 'cure' ? 'Only in battle.' : u.mp < s.mp ? 'Not enough MP.' : '');
    p.page(`${HEROES[u.id].name}'s skills`, `MP ${u.mp}/${heroStats(u).mp}`);
    const r = await p.list(sk.map((s) => ({ label: s.name, right: `${s.mp} MP`, disabled: !!why(s) })), (i) => ({ head: sk[i].name, text: sk[i].desc, facts: `${skillFacts(sk[i])}. ${why(sk[i])}` }), { start: at, action: 'Cast' });
    if (r < 0) return;
    at = r;
    const s = sk[r];
    let to = st.party.filter((x) => x.hp > 0);
    if (s.target !== 'allies') {
      const t = await p.hero(s.name, 'Cast it on whom?', (x) => (s.target === 'deadAlly' ? x.hp <= 0 : x.hp > 0));
      if (t < 0) continue;
      to = [st.party[t]];
    }
    u.mp -= s.mp;
    for (const x of to) {
      const m = heroStats(x).hp;
      x.hp = s.status === 'revive' ? Math.round(m * s.power) : Math.min(m, x.hp + healBy(s, u));
    }
    sfx('heal');
    ui.toast(to.map((x) => `${HEROES[x.id].name}: HP ${x.hp}/${heroStats(x).hp}`).join('\n'));
  }
}

async function gear(p: Pages) {
  const { st, ui } = p;
  const who = await p.hero('Gear', 'Whose gear?');
  if (who < 0) return;
  const u = st.party[who];
  const LABEL: Record<Slot, string> = { weapon: 'Weapon', armor: 'Armor' };
  for (let at = 0; ; ) {
    p.page(HEROES[u.id].name, `Level ${u.level} ${CALLINGS[u.main].name}`);
    p.box('sheet').append(statGrid(heroStats(u)));
    const s = await ui.choose(SLOTS.map((k) => ({ label: ITEMS[u.gear[k] ?? '']?.name ?? 'Nothing', sub: LABEL[k], icon: ICONS[k], right: '›' })), { host: p.box('body fit'), start: at });
    if (s < 0) return;
    at = s;
    const slot = SLOTS[s];
    const ids = [...Object.keys(st.inv).filter((i) => ITEMS[i].kind === slot), ...(u.gear[slot] ? [''] : [])];
    if (!ids.length) {
      sfx('bump');
      ui.toast('Nothing in the bag for that.');
      continue;
    }
    const was = heroStats(u);
    const then = (id: string) => heroStats({ ...u, gear: { ...u.gear, [slot]: id || undefined } });
    const main = slot === 'weapon' ? 'atk' : 'def';
    p.page(`${HEROES[u.id].name}'s ${slot}`, `Now: ${ITEMS[u.gear[slot] ?? '']?.name ?? 'nothing'}`);
    const grid = p.box('sheet');
    const r = await p.list(ids.map((id) => {
      const d = then(id)[main] - was[main];
      return { label: id ? ITEMS[id].name : 'Take it off', icon: id ? ICONS[slot] : ICONS.close, right: d ? `${signed(d)} ${main.toUpperCase()}` : 'same' };
    }), (i) => {
      grid.replaceChildren(statGrid(then(ids[i]), was));
      return { head: ids[i] ? ITEMS[ids[i]].name : 'Take it off', text: ids[i] ? ITEMS[ids[i]].desc : 'Put it back in the bag.', facts: changes(was, then(ids[i])) || 'No change.' };
    }, { action: (i) => (ids[i] ? 'Wear' : 'Remove') });
    if (r < 0) continue;
    equip(st, u, slot, ids[r]);
    sfx('buy');
  }
}

const RANK = ['', 'I', 'II', 'III'];
const holder = (st: NoonState, id: string) => st.party.find((u) => u.charm === id);
const charmRow = (st: NoonState, id: string): Row => ({ label: `${CHARMS[id].name} ${RANK[st.charms[id]]}`, icon: ICONS.accessory, right: holder(st, id) ? HEROES[holder(st, id)!.id].name : '' });
const charmRule = (st: NoonState, id: string, rank = st.charms[id]) => CHARMS[id].rule(CHARMS[id].power[rank - 1]);

async function charms(p: Pages) {
  const { st, ui } = p;
  for (let at = 0; ; ) {
    const ids = Object.keys(st.charms);
    p.page('Charms', 'One for each hero');
    const r = await p.list(ids.map((id) => charmRow(st, id)), (i) => ({ head: CHARMS[ids[i]].name, text: charmRule(st, ids[i]), facts: CHARMS[ids[i]].about }), { start: at, action: 'Give to…' });
    if (r < 0) return;
    at = r;
    const who = await p.hero(CHARMS[ids[r]].name, 'Who carries it?');
    if (who < 0) continue;
    const u = st.party[who];
    // giving it to whoever has it already means putting it away
    carry(st, u, u.charm === ids[r] ? '' : ids[r]);
    sfx('buy');
    ui.toast(u.charm ? `${HEROES[u.id].name} carries the ${CHARMS[u.charm].name}.` : 'Put away.');
  }
}

/** At a campfire: sea glass for the next rank. */
async function strengthenMenu(p: Pages) {
  const { st, ui } = p;
  for (let at = 0; ; ) {
    const ids = Object.keys(st.charms);
    const glass = st.inv.seaglass ?? 0;
    p.page('Strengthen a charm', `Sea glass: ${glass}`);
    const r = await p.list(ids.map((id) => ({ ...charmRow(st, id), right: rankCost(st, id) ? `${rankCost(st, id)} glass` : 'Best', disabled: (rankCost(st, id) ?? Infinity) > glass })), (i) => ({
      head: CHARMS[ids[i]].name, text: rankCost(st, ids[i]) ? `Next: ${charmRule(st, ids[i], st.charms[ids[i]] + 1)}` : 'As strong as it gets.', facts: `Now: ${charmRule(st, ids[i])}`,
    }), { start: at, action: 'Strengthen' });
    if (r < 0) return;
    at = r;
    if (!strengthen(st, ids[r])) continue;
    sfx('levelup');
    ui.toast(`${CHARMS[ids[r]].name} ${RANK[st.charms[ids[r]]]}!`);
  }
}

async function heroPage(p: Pages, who: number) {
  const u = p.st.party[who];
  const d = HEROES[u.id];
  const s = heroStats(u);
  p.page(d.name, `Level ${u.level}`);
  const box = p.box('body sheet');
  const top = box.appendChild(h('div', 'hero-top'));
  top.appendChild(h('div', 'pedestal')).append(figure(u.id, 96));
  const bio = top.appendChild(h('div'));
  bio.append(h('h3', '', d.name), h('p', '', `${CALLINGS[u.main].name}, and some ${CALLINGS[u.second].name}`), h('p', '', d.about));
  const bars = box.appendChild(h('div', 'bars'));
  bars.style.cssText = 'width:100%;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:12px';
  bars.append(stat('HP', u.hp, s.hp), stat('MP', u.mp, s.mp, 'mp'));
  box.append(statGrid(s));
  const xp = box.appendChild(h('div', 'stat'));
  xp.style.cssText = 'grid-template-columns:auto 1fr;margin:14px 0';
  xp.append(h('span', '', 'Next level'), h('i', '', `${xpNeed(u.level) - u.xp} XP`), bar(u.xp, xpNeed(u.level), 'mp'));
  const dl = box.appendChild(h('dl'));
  const line = (k: string, v: string) => dl.append(h('dt', '', k), h('dd', '', v));
  line('Talent', `${d.talent.name}: ${d.talent.desc}`);
  for (const k of ['main', 'second'] as const) {
    const n = nextSkill(u, u[k]);
    line(CALLINGS[u[k]].name, n ? `${SKILLS[n.skill].name} in ${n.left} CP` : 'Everything learned');
  }
  for (const k of SLOTS) line(k === 'weapon' ? 'Weapon' : 'Armor', ITEMS[u.gear[k] ?? '']?.name ?? 'None');
  if (Object.keys(p.st.charms).length) line('Charm', u.charm ? CHARMS[u.charm].name : 'None');
  line('Skills', heroSkills(u).map((k) => SKILLS[k].name).join(', '));
  const duets = heroDuets(p.st, u);
  if (duets.length) line('Duets', duets.map((k) => `${SKILLS[k].name}, with ${HEROES[SKILLS[k].pair!.find((x) => x !== u.id) as Hero['id']].name}`).join('; '));
  await p.read(box);
}

async function quests(p: Pages) {
  const log = questLog(p.st);
  if (!log.length) return p.ui.toast('Nothing to do yet.');
  p.page('Quests', `${log.filter((q) => !q.done).length} open`);
  const host = p.box('body');
  const infoHost = p.box('info');
  for (let start = 0; ; ) {
    // tapping a row again does nothing more; Back closes
    start = await p.ui.choose(log.map((q) => ({ label: q.title, right: q.done ? 'Done' : q.side ? 'Side' : 'Story', color: q.done ? 0x8d8780 : q.side ? undefined : 0xffe08a })), { host, infoHost, start, tapSelects: true, info: (i) => ({ head: log[i].title, text: log[i].text }) });
    if (start < 0) return;
  }
}

const VIEWS: [string, number][] = [['Close', 0.85], ['Normal', 1], ['Far', 1.25], ['Farthest', 1.5]];
/** The named view closest to a pinched one. */
const near = (v = 1) => VIEWS.reduce((b, o, k) => (Math.abs(o[1] - v) < Math.abs(VIEWS[b][1] - v) ? k : b), 0);

/** On in the original 2D look, from this very spot. */
async function toFlat(ui: UI) {
  if (!(await ui.ask('Switch to the original 2D look? The game autosaves and carries on from this spot. 2D uses less battery.'))) return;
  if (!autosave(noon())) return ui.toast('Could not save, so nothing was switched.');
  switchLook(2, '2d', true);
  // the page is on its way out
  await new Promise(() => {});
}

async function options(p: Pages) {
  const on = (b: boolean) => (b ? 'On' : 'Off');
  for (let start = 0; ; ) {
    const c = settings();
    p.page('Settings');
    start = await p.ui.choose([
      { label: 'Music', right: on(c.music) },
      { label: 'Sound', right: on(c.sound) },
      { label: 'Text speed', right: ['Slow', 'Normal', 'Fast', 'Instant'][c.textSpeed] },
      { label: 'Party bar', sub: 'The party strip while exploring', right: on(c.partyBar) },
      { label: 'Keep Auto on', sub: 'From one roaming fight to the next', right: on(!!c.keepAuto) },
      { label: 'Minimap', sub: 'The map in the corner; tap it to enlarge', right: on(c.minimap !== false) },
      { label: 'View', sub: 'How far you see; pinching the screen also works', right: VIEWS[near(c.view)][0] },
      { label: 'Battery saver', sub: 'Fewer frames, no blur, simple shadows', right: on(!!c.saver) },
      { label: 'Look', sub: 'Carry on from here in the original 2D', right: LOOK_NAME.hd2d },
    ], { host: p.box('body fit'), start });
    if (start < 0) return;
    if (start === 8) {
      await toFlat(p.ui);
      continue;
    }
    updateSettings([{ music: !c.music }, { sound: !c.sound }, { textSpeed: (c.textSpeed + 1) % 4 }, { partyBar: !c.partyBar }, { keepAuto: !c.keepAuto }, { minimap: c.minimap === false }, { view: VIEWS[(near(c.view) + 1) % VIEWS.length][1] }, { saver: !c.saver }][start]);
  }
}

// ------------------------------------------------------------------ the campfire and the shop

/** Returns which talk was picked, or -1 when the party gets up again, or WAIT_HERE to pick a time of day. `leave`: to the title, for good. */
export async function campMenu(ui: UI, talks: { name: string; title: string }[], dark: () => Promise<void>, light: () => Promise<void>, leave: () => Promise<void>): Promise<number> {
  const st = noon();
  const page = async (f: (p: Pages) => Promise<void>) => {
    const p = new Pages(ui, st);
    try {
      await f(p);
    } finally {
      p.close();
    }
  };
  const opts = ['Rest', ...(talks.length ? ['Talk'] : []), 'Callings', ...(Object.keys(st.charms).length ? ['Charms'] : []), ...(has(st, 'ch10_done') ? ['Wait for...'] : []), 'Save', 'Leave'];
  for (let at = 0; ; ) {
    const r = await ui.choose(opts.map((label) => (label === 'Talk' ? { label, right: `${talks.length}` } : { label })), { title: 'Campfire', start: at });
    if (r < 0 || opts[r] === 'Leave') return -1;
    at = r;
    if (opts[r] === 'Wait for...') return WAIT_HERE;
    if (opts[r] === 'Rest') {
      await dark();
      sfx('inn');
      for (const u of st.party) rest(u);
      autosave(st);
      await delay(1000);
      await light();
      ui.toast('Everyone is rested.');
    } else if (opts[r] === 'Talk') {
      const t = await ui.choose(talks.map((x) => ({ label: x.name, sub: x.title })), { title: 'Sit down with...' });
      if (t >= 0) return t;
    } else if (opts[r] === 'Callings') await callingsMenu(ui, st);
    else if (opts[r] === 'Charms') await page(strengthenMenu);
    else if (await savesMenu(saveWindows(ui))) await leave();
  }
}

export async function shop(ui: UI, id: string) {
  const st = noon();
  const { name, stock } = SHOPS[id];
  const p = new Pages(ui, st);
  try {
    for (let top = 0; ; ) {
      p.page(name);
      top = await ui.choose([{ label: 'Buy', icon: ICONS.item }, { label: 'Sell', icon: ICONS.accessory }, { label: 'Leave', icon: ICONS.run }], { host: p.box('body fit'), cls: 'menu-grid', start: top });
      if (top < 0 || top === 2) return;
      await trade(p, top === 0, stock);
    }
  } finally {
    p.close();
  }
}

/** The tabs of the Sell page. */
const SELL_TABS: { name: string; kind: Item['kind'] }[] = [{ name: 'Items', kind: 'use' }, { name: 'Weapons', kind: 'weapon' }, { name: 'Armor', kind: 'armor' }];

async function trade(p: Pages, buying: boolean, stock: string[]) {
  const { st, ui } = p;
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
    const fits = (it: Item) => (SLOTS as string[]).includes(it.kind) ? st.party.map((u) => `${HEROES[u.id].name}: ${u.gear[it.kind as Slot] === it.id ? 'wearing one' : changes(heroStats(u), heroStats({ ...u, gear: { ...u.gear, [it.kind]: it.id } })) || 'no change'}`) : [];
    p.page(buying ? 'Buy' : 'Sell');
    const r = await p.list(ids.map((i) => ({ label: ITEMS[i].name, right: `${price(i)} G`, icon: itemIcon(ITEMS[i]), disabled: buying && price(i) > st.gold })), (i) => ({
      head: ITEMS[ids[i]].name, text: `${ITEMS[ids[i]].desc} You have ${st.inv[ids[i]] ?? 0}.`, facts: [...fits(ITEMS[ids[i]]), ...(buying && price(ids[i]) > st.gold ? ['Not enough gold.'] : [])].join('\n'),
    }), { start: Math.min(at, ids.length - 1), view, tabs: buying ? undefined : { names: SELL_TABS.map((t) => t.name), at: tab, dim, none: 'You have none of these to sell.' }, action: buying ? 'Buy' : 'Sell', keep: true });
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
  const p = new Pages(ui, st);
  const names = (l: string[]) => l.map((s) => SKILLS[s].name).join(', ') || 'none yet';
  try {
    for (;;) {
      const who = await p.hero('Callings', 'What each hero does for a living');
      if (who < 0) return;
      const u = st.party[who];
      const d = HEROES[u.id];
      for (let slot = 0; ; ) {
        p.page(d.name, `${d.talent.name}: ${d.talent.desc}`);
        p.box('sheet').append(statGrid(heroStats(u)));
        slot = await ui.choose([{ label: CALLINGS[u.main].name, sub: 'Main calling: stats and skills', right: '›' }, { label: CALLINGS[u.second].name, sub: 'Second calling: its skills only', right: '›' }], { host: p.box('body fit'), start: slot });
        if (slot < 0) break;
        const key = slot === 0 ? 'main' : 'second';
        p.page(slot === 0 ? 'Main calling' : 'Second calling', d.name);
        const grid = p.box('sheet');
        const c = await p.list(ids.map((id) => ({ label: CALLINGS[id].name, right: u.main === id ? 'main' : u.second === id ? 'second' : '' })), (i) => {
          const then = { ...u, gear: { ...u.gear } };
          setCalling(then, key, ids[i]);
          grid.replaceChildren(statGrid(heroStats(then), heroStats(u)));
          const n = nextSkill(u, ids[i]);
          return { head: CALLINGS[ids[i]].name, text: CALLINGS[ids[i]].desc, facts: `Knows: ${names(learned(u, ids[i]))}${n ? `\nNext: ${SKILLS[n.skill].name}, in ${n.left} CP` : ''}` };
        }, { start: Math.max(0, ids.indexOf(u[key])), action: 'Choose' });
        if (c < 0) continue;
        setCalling(u, key, ids[c]);
        sfx('buy');
      }
    }
  } finally {
    p.close();
  }
}
