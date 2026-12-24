/** The Long Noon's menus in HD-2D: the field menu by hero, the campfire, the shop, and the callings page. What they know is src/noon/menudata.ts. */
import { sfx } from '../../../hd2d/core/game/audio';
import { amounts } from '../../../hd2d/core/game/gear';
import { controls } from '../../../../src/noon/orders';
import { settingRows, settings, updateSettings } from '../../../hd2d/core/game/session';
import { fmtTime } from '../../../hd2d/src/ui/fieldmenu';
import { ICONS, type IconName } from '../../../hd2d/src/ui/icons';
import { BADGE } from './dialui';
import { bar, HERO, Screen, stat, type Company } from '../../../hd2d/src/ui/screen';
import { figure, portrait } from '../../../hd2d/src/ui/sprites';
import { ACT, MORE, TAB, delay, h, type Row, type Tabs, type UI } from '../../../hd2d/src/ui/ui';
import { CALLINGS, type CallingId } from '../../../../src/noon/data/callings';
import { CHARMS } from '../../../../src/noon/data/charms';
import { HEROES } from '../../../../src/noon/data/heroes';
import { ITEMS, SHOPS, SLOTS, type Item, type Slot } from '../../../../src/noon/data/items';
import { SKILLS, skillFacts } from '../../../../src/noon/data/skills';
import { equip, has, heroDuets, heroSkills, heroStats, rankCost, rest, setCalling, strengthen, xpNeed, type Hero, type NoonState } from '../../../../src/noon/rules/state';
import { asCalling, bagList, BAG_TABS, betterFor, betterForText, betterSlots, buy, callingKnows, callingLines, changes, charmRule, charmsFor, charmTaken, CP_TEXT, fits, freeCharms, gearOptions, giveCharm, haveText, healAll, healKnown, healPreview, heroName, heroNote, holder, isGear, listed, longChanges, nextRule, RANK, sell, sellPrice, SELL_TABS, shortChanges, SLOT_NAME, STATS, the, wear, wearBest, type CallingLine, type GearOption } from '../../../../src/noon/menudata';
import { LOOK_NAME, switchLook } from '../../../../src/look';
import { autosave } from '../../../../src/noon/save';
import { savesMenu, type SaveRow, type SaveWindows } from '../../../../src/noon/savemenu';
import { noon } from '../../../../src/noon/session';
import { nextStep, questLog, QUEST_TABS } from '../../../../src/noon/story/quests';
import { canLookUp, places, travelBlock, type Stop } from '../../../../src/noon/story/travel';
import { WAIT_HERE } from '../../../../src/noon/story/ctx';
import { castSkill, itemBlock, itemNoNeed, skillBlock, skillNoNeed, useItem } from '../../../../src/noon/useitem';
import { HELP_ICONS, HELP_LESSONS } from '../../../../src/noon/lessons';

const GOOD = 0xa5dc7c;
const BAD = 0xf0907a;
const GOLD = 0xffe08a;
const itemIcon = (it: Item) => ICONS[({ use: 'item', weapon: 'weapon', armor: 'armor', key: 'key' } as Record<string, IconName>)[it.kind]];
const nice = (t: string) => t.replace(/-(?=\d)/g, '−').replaceAll('>', ' → ');

const company = (st: NoonState): Company => ({
  gold: () => st.gold,
  heroes: () => st.party.map((u) => ({ name: heroName(u), look: u.id, dot: !!heroNote(st, u) })),
});
const pages = (ui: UI, st: NoonState, closable = false) => new Screen(ui, closable, company(st));

/** One hero: face, name, level and calling (or a note in its place), HP and MP, and a tag for good news. */
function heroCard(u: Hero, note = '', tag = '') {
  const s = heroStats(u);
  const c = h('div', `card${u.hp <= 0 ? ' ko' : ''}`);
  c.appendChild(h('div', 'face')).append(portrait(u.id, 56));
  const who = c.appendChild(h('div', 'who'));
  who.append(h('b', '', heroName(u)), h('span', note ? '' : 'lv', note || `Lv ${u.level} ${CALLINGS[u.main].name}`));
  if (tag) who.append(h('br'), h('span', 'chip', tag));
  c.appendChild(h('div', 'bars')).append(stat('HP', u.hp, s.hp, 'hp'), stat('MP', u.mp, s.mp, 'mp'));
  return c;
}

/** The numbers of a hero; with `was`, which of them go up or down. HP and MP only where they are what changes. */
function statGrid(u: Hero, was?: Hero, all = false) {
  const g = h('div', `stats ${all ? 'wide' : 'five'}`);
  g.style.margin = '0';
  const [now, old] = [heroStats(u), heroStats(was ?? u)];
  for (const [k, n] of all ? STATS : STATS.slice(0, 5)) {
    const c = g.appendChild(h('div', old[k] === now[k] ? '' : now[k] > old[k] ? 'up' : 'down'));
    c.append(h('b', '', `${now[k]}`), n);
  }
  return g;
}

/** Choose a hero from full party cards. `why` says why one can't be picked, `note` what it would do for them. */
function pickHero(s: Screen, st: NoonState, title: string, sub: string, why: (u: Hero) => string = () => '', note?: (u: Hero) => string) {
  s.page(title, sub);
  const rows = st.party.map((u): Row => ({ label: heroName(u), el: heroCard(u, why(u) || note?.(u)), disabled: !!why(u) }));
  return s.choose(rows, { host: s.box('body fit'), start: Math.max(0, rows.findIndex((r) => !r.disabled)) });
}

export const saveRow = ({ label, sub, save }: SaveRow): Row => (save ? { label, sub: `${save.place}, Lv ${save.level}`, right: fmtTime(save.time) } : { label, sub: sub?.replace(/^./, (c) => c.toUpperCase()) });
/** The windows of the save lists (savemenu.ts), as this look draws them: on the page `s`, if there is one. */
export const saveWindows = (ui: UI, s?: Screen): SaveWindows => ({
  ask: (t) => ui.ask(t),
  say: (t) => ui.say(t),
  toast: (t) => ui.toast(t),
  pick: (rows, title, start, must) => {
    if (!s) return ui.choose(rows.map(saveRow), { title, start, cancel: !must });
    s.page(title);
    return s.choose(rows.map(saveRow), { host: s.box('body fit'), start, cancel: !must });
  },
});

/** Where the menu was left, so it opens there again: a hero's tab, and the entry of the first page. */
const left = { tab: 0, row: '' };

/** Resolves as 'title', or as the place to travel to. */
export async function fieldMenu(ui: UI, place: string): Promise<'title' | Stop | void> {
  const st = noon();
  sfx('confirm');
  const s = pages(ui, st, true);
  try {
    for (;;) {
      s.page(place, '', `Time ${fmtTime(st.playtime)}`, false);
      // messages at the foot, clear of the party's HP
      ui.root.classList.add('home');
      const next = nextStep(st);
      if (next) s.box('next').append(h('b', '', 'Next'), next.text);
      const party = s.box('party');
      const heal = healPreview(st);
      const free = freeCharms(st).length;
      const paid = questLog(st).filter((q) => q.reward).length;
      const opts: Row[] = [
        ...(healKnown(st) ? [{ label: 'Heal all', icon: ICONS.heal, right: heal.mp ? `${heal.mp} MP` : '', disabled: !!heal.why }] : []),
        { label: 'Items', icon: ICONS.item },
        ...(Object.keys(st.charms).length ? [{ label: 'Charms', icon: ICONS.accessory, tag: free ? `${free}` : undefined }] : []),
        { label: 'Quests', icon: ICONS.quests, tag: paid ? `${paid}` : undefined },
        ...(canLookUp(st) ? [{ label: 'Map & travel', icon: ICONS.map }] : []),
        { label: 'Save', icon: ICONS.save },
        { label: 'Settings', icon: ICONS.settings },
        { label: 'Help', icon: ICONS.help },
      ];
      const heroes = st.party.map((u): Row => ({ label: heroName(u), el: heroCard(u, '', heroNote(st, u)), host: party }));
      const n = heroes.length;
      const at = opts.findIndex((o) => o.label === left.row && !o.disabled);
      const r = await s.choose([...heroes, ...opts], { host: s.box('body fit'), cls: 'menu-grid', cols: 2, start: n + Math.max(0, at), refuse: () => ui.toast(heal.why) });
      ui.root.classList.remove('home');
      if (r < 0) return;
      if (r < n) {
        await heroPage(s, st, r);
        continue;
      }
      left.row = opts[r - n].label;
      switch (left.row) {
        case 'Heal all': {
          ui.root.classList.add('home');
          const { casts, mp } = healAll(st);
          sfx(casts ? 'heal' : 'bump');
          ui.toast(casts ? `Healed for ${mp} MP.` : heal.why);
          break;
        }
        case 'Items': await items(s, st); break;
        case 'Charms': await charms(s, st); break;
        case 'Quests': await quests(s, st); break;
        case 'Map & travel': {
          const to = await mapPage(s, st);
          if (to) return to;
          break;
        }
        case 'Save':
          if (await savesMenu(saveWindows(ui, s))) return 'title';
          break;
        case 'Settings': await options(s); break;
        case 'Help': await helpPage(s, st);
      }
    }
  } finally {
    ui.root.classList.remove('home');
    s.close();
  }
}

/** The bag: a tab for things to use, one for gear and one for key items. */
async function items(s: Screen, st: NoonState) {
  const view = { top: 0 };
  for (let at = 0, tab = 0; ; ) {
    const ids = bagList(st, tab);
    s.page('Items');
    const why = (id: string) => (tab === 0 ? itemBlock(st, ITEMS[id]) : '');
    const r = await s.choose(
      ids.map((i) => ({ label: ITEMS[i].name, right: `×${st.inv[i]}`, icon: itemIcon(ITEMS[i]), disabled: !!why(i), tag: betterFor(st, i).length ? 'Better' : undefined })),
      {
        host: s.box('body'), infoHost: s.info(), start: Math.min(at, Math.max(0, ids.length - 1)), view, tapSelects: true, action: ['Use', 'Equip', ''][tab],
        tabs: { names: BAG_TABS.map((t) => t.name), at: tab, dim: BAG_TABS.map((_, i) => !bagList(st, i).length), none: BAG_TABS[tab].none },
        info: (i) => ({ head: ITEMS[ids[i]].name, text: ITEMS[ids[i]].desc, facts: why(ids[i]) || betterForText(st, ids[i]) }),
      },
    );
    if (r < 0) return;
    if (r >= TAB) {
      tab = r - TAB;
      at = view.top = 0;
      continue;
    }
    at = r;
    const it = ITEMS[ids[r]];
    if (it.kind === 'key') continue;
    if (isGear(it)) {
      const { kind } = it;
      const who = await pickHero(s, st, it.name, 'Who puts it on?', undefined, (u) => nice(shortChanges(changes(u, kind, it.id), 2)) || 'Same as now');
      if (who < 0) continue;
      equip(st, st.party[who], kind, it.id);
      sfx('confirm');
      s.ui.toast(`${heroName(st.party[who])} puts on ${the(it.name)}.`);
      continue;
    }
    const who = await pickHero(s, st, it.name, 'Use it on whom?', (u) => itemNoNeed(it, u));
    if (who < 0) continue;
    const u = st.party[who];
    useItem(st, it, u);
    sfx('heal');
    s.ui.toast(`${heroName(u)}: HP ${u.hp}/${heroStats(u).hp}, MP ${u.mp}/${heroStats(u).mp}`);
  }
}

// ------------------------------------------------------------------ a hero

type HeroTab = (s: Screen, st: NoonState, u: Hero, tabs: Tabs, start: number[]) => Promise<number>;

/** One hero: gear and charm, skills, callings, and how they are, a tab each. The row of faces turns to the others. */
async function heroPage(s: Screen, st: NoonState, who: number) {
  const start = [0, 0, 0, 0];
  for (;;) {
    const u = st.party[who];
    s.page(heroName(u), `${CALLINGS[u.main].name}, level ${u.level}`);
    s.heroes(who);
    const r = await [gearTab, skillsTab, callingsTab, statusTab][left.tab](s, st, u, { names: ['Gear', 'Skills', 'Callings', 'Status'], at: left.tab }, start);
    if (r < 0) return;
    if (r >= HERO) {
      if (r !== HERO + who) start.fill(0);
      who = r - HERO;
    } else if (r >= TAB) left.tab = r - TAB;
  }
}

const gearTab: HeroTab = async (s, st, u, tabs, start) => {
  const better = betterSlots(st, u);
  const rows: Row[] = SLOTS.map((k) => ({ label: ITEMS[u.gear[k] ?? '']?.name ?? 'Nothing', sub: SLOT_NAME[k], icon: ICONS[k], right: better.includes(k) ? 'Better in bag ›' : '›', rightColor: better.includes(k) ? GOOD : undefined }));
  if (Object.keys(st.charms).length) {
    const free = !u.charm && freeCharms(st).length;
    rows.push({ label: u.charm ? CHARMS[u.charm].name : 'No charm', sub: u.charm ? charmRule(st, u.charm) : 'Charm', icon: ICONS.accessory, right: free ? `${free} free ›` : '›', rightColor: free ? GOOD : undefined });
  }
  rows.push({ label: 'Best gear', cls: 'act-row', disabled: !better.length });
  const r = await s.choose(rows, { host: s.box('body fit'), start: start[0], tabs, head: statGrid(u) });
  if (r < 0 || r >= TAB) return r;
  start[0] = r;
  if (rows[r].label === 'Best gear') {
    s.ui.toast(`${heroName(u)} puts on ${listed(wearBest(st, u).map(the))}.`, 2400);
    start[0] = 0;
    return TAB;
  }
  return r < SLOTS.length ? slotPage(s, st, st.party.indexOf(u), SLOTS[r]) : charmPage(s, st, st.party.indexOf(u));
};

/** What a hero could wear in one slot, best first, with what the others are wearing. Resolves as the page to show next (see `heroPage`). */
async function slotPage(s: Screen, st: NoonState, who: number, slot: Slot): Promise<number> {
  for (;;) {
    const u = st.party[who];
    const now = u.gear[slot];
    const opts = gearOptions(st, u, slot);
    const owner = (o: GearOption) => (o.from && o.from !== u ? heroName(o.from) : '');
    s.page(`${heroName(u)}'s ${slot}`, `Now: ${now ? ITEMS[now].name : 'nothing'}`);
    s.heroes(who);
    const r = await s.choose(
      opts.map((o): Row => ({
        label: o.id ? ITEMS[o.id].name : now ? 'Take it off' : 'Leave it empty',
        sub: o.from === u ? 'Wearing' : owner(o) ? `${owner(o)} is wearing it` : undefined,
        icon: o.id ? ICONS[slot] : ICONS.close,
        right: nice(shortChanges(changes(u, slot, o.id), 2)) || 'same',
        rightColor: o.gain > 0.01 ? GOOD : o.gain < -0.01 ? BAD : undefined,
      })),
      {
        host: s.box('body'), infoHost: s.info(), tapSelects: true,
        action: (i) => (opts[i].from === u || opts[i].id === now ? '' : !opts[i].id ? 'Remove' : owner(opts[i]) ? 'Swap' : 'Equip'),
        info: (i) => {
          const o = opts[i];
          const swap = owner(o) ? `${owner(o)} gets ${now ? the(ITEMS[now].name) : 'nothing'} in return.` : '';
          return { head: o.id ? ITEMS[o.id].name : now ? 'Take it off' : 'Leave it empty', text: o.id ? ITEMS[o.id].desc : now ? 'Put it back in the bag.' : 'Nothing in this slot.', facts: [o.id === now ? '' : nice(longChanges(changes(u, slot, o.id))) || 'No change.', swap].filter(Boolean).join('\n') };
        },
      },
    );
    if (r >= HERO) {
      // the same slot, on somebody else
      who = r - HERO;
      continue;
    }
    if (r >= 0) wear(st, u, slot, opts[r]);
    return s.closing ? -1 : HERO + who;
  }
}

/** ◆◆◇: how strong a charm is. */
const rankPips = (n: number) => '◆'.repeat(n) + '◇'.repeat(3 - n);
const charmRow = (st: NoonState, id: string, right: string, rightColor?: number): Row => ({ label: CHARMS[id].name, sub: `Rank ${RANK[st.charms[id]]} ${rankPips(st.charms[id])}`, icon: ICONS.accessory, right, rightColor });
/** The rule now, and what sea glass would make of it. */
const charmInfo = (st: NoonState, id: string, more = '') => ({
  head: CHARMS[id].name, text: charmRule(st, id),
  facts: [more, nextRule(st, id) ? `At rank ${RANK[st.charms[id] + 1]}: ${nextRule(st, id)} ${rankCost(st, id)} sea glass, at a campfire.` : 'As strong as it gets.'].filter(Boolean).join('\n'),
});

/** Which charm a hero carries: their own, the free ones, then the others'. */
async function charmPage(s: Screen, st: NoonState, who: number): Promise<number> {
  for (;;) {
    const u = st.party[who];
    const ids = charmsFor(st, u);
    s.page(`${heroName(u)}'s charm`, 'One for each hero');
    s.heroes(who);
    const rows = ids.map((id) => charmRow(st, id, u.charm === id ? 'Carrying' : holder(st, id) ? heroName(holder(st, id)!) : 'Free', holder(st, id) ? undefined : GOOD));
    const r = await s.choose(rows, {
      host: s.box('body'), infoHost: s.info(), tapSelects: true, start: 0,
      action: (i) => (u.charm === ids[i] ? 'Put away' : holder(st, ids[i]) ? (u.charm ? 'Swap' : 'Take it') : 'Carry'),
      info: (i) => charmInfo(st, ids[i], charmTaken(st, u, ids[i])),
    });
    if (r >= HERO) {
      who = r - HERO;
      continue;
    }
    if (r >= 0) {
      s.ui.toast(giveCharm(st, u, u.charm === ids[r] ? '' : ids[r]), 2200);
      sfx('buy');
    }
    return s.closing ? -1 : HERO + who;
  }
}

const skillsTab: HeroTab = async (s, st, u, tabs, start) => {
  const sk = [...heroSkills(u), ...heroDuets(st, u)].map((id) => SKILLS[id]);
  const r = await s.choose(sk.map((k) => ({ label: k.name, right: `${k.mp} MP`, disabled: !!skillBlock(st, u, k), color: k.pair ? GOLD : undefined })), {
    host: s.box('body'), infoHost: s.info(), start: start[1], tapSelects: true, tabs: { ...tabs, none: 'No skills yet.' }, action: 'Cast',
    info: (i) => ({ head: sk[i].name, text: sk[i].desc, facts: `${skillFacts(sk[i])}. ${skillBlock(st, u, sk[i])}` }),
  });
  if (r < 0 || r >= TAB) return r;
  start[1] = r;
  const k = sk[r];
  const t = k.target === 'allies' ? undefined : k.target === 'self' ? st.party.indexOf(u) : await pickHero(s, st, k.name, 'Cast it on whom?', (x) => skillNoNeed(k, x));
  if (t !== undefined && t < 0) return s.closing ? -1 : TAB + 1;
  const to = castSkill(st, u, k, t === undefined ? undefined : st.party[t]);
  sfx('heal');
  s.ui.toast(to.map((x) => `${heroName(x)}: HP ${x.hp}/${heroStats(x).hp}`).join('\n'));
  return TAB + 1;
};

/** A calling in a list: how much of it is learned, what comes next, and whether it is the hero's. */
function callingRow(c: CallingLine): Row {
  const el = h('div', 'calling');
  el.append(h('b', '', c.name), h('em', c.role ? 'on' : '', c.role || `${c.known} of ${c.total}`), h('small', '', c.role ? `${c.known} of ${c.total} skills. ${c.next}` : c.next), bar(c.share * 100, 100, 'cp'));
  return { label: c.name, el };
}

/** The callings a hero can take up and how far along each is. They are changed at a campfire. */
const callingsTab: HeroTab = async (s, st, u, tabs, start) => {
  const cs = callingLines(st, u);
  const r = await s.choose(cs.map(callingRow), {
    host: s.box('body'), infoHost: s.info(), tapSelects: true, start: start[2], tabs, action: '',
    info: (i) => ({ head: cs[i].name, text: `${CALLINGS[cs[i].id].desc} ${callingKnows(u, cs[i].id)}`, facts: 'Callings are changed at a campfire.' }),
  });
  if (r < 0 || r >= TAB) return r;
  start[2] = r;
  return TAB + 2;
};

const statusTab: HeroTab = (s, st, u, tabs) => {
  const d = HEROES[u.id];
  const hs = heroStats(u);
  const p = h('div', 'sheet');
  const top = p.appendChild(h('div', 'hero-top'));
  top.appendChild(h('div', 'pedestal')).append(figure(u.id, 96));
  const bio = top.appendChild(h('div'));
  bio.style.flex = '1';
  bio.append(h('p', '', d.about));
  const bars = bio.appendChild(h('div', 'bars'));
  bars.style.cssText = 'width:100%;margin-top:8px';
  bars.append(stat('HP', u.hp, hs.hp), stat('MP', u.mp, hs.mp, 'mp'));
  const g = statGrid(u);
  g.style.margin = '';
  const xp = h('div', 'stat');
  xp.style.cssText = 'grid-template-columns:auto 1fr;margin-bottom:14px';
  xp.append(h('span', '', 'Next level'), h('i', '', `${(xpNeed(u.level) - u.xp).toLocaleString('en')} XP`), bar(u.xp, xpNeed(u.level), 'mp'));
  const dl = h('dl');
  const duets = heroDuets(st, u).map((k) => `${SKILLS[k].name}, with ${HEROES[SKILLS[k].pair!.find((x) => x !== u.id) as Hero['id']].name}`);
  for (const [k, v] of [[d.talent.name, d.talent.desc], ['Callings', `${CALLINGS[u.main].name}, and some ${CALLINGS[u.second].name}`], ...(u.charm ? [['Charm', `${CHARMS[u.charm].name}. ${charmRule(st, u.charm)}`]] : []), ...(duets.length ? [['Duets', duets.join('; ')]] : [])]) dl.append(h('dt', '', k), h('dd', '', v));
  p.append(g, xp, dl);
  return s.choose([], { host: s.box('body'), head: p, tabs });
};

// ------------------------------------------------------------------ charms, quests, help, settings

/** Every charm there is, who carries it, and what it does. */
async function charms(s: Screen, st: NoonState) {
  for (let at = 0; ; ) {
    const ids = Object.keys(st.charms);
    s.page('Charms', 'One for each hero');
    const r = await s.choose(ids.map((id) => charmRow(st, id, holder(st, id) ? heroName(holder(st, id)!) : 'Free', holder(st, id) ? undefined : GOOD)), { host: s.box('body'), infoHost: s.info(), tapSelects: true, start: at, action: 'Give to…', info: (i) => charmInfo(st, ids[i]) });
    if (r < 0) return;
    at = r;
    const who = await pickHero(s, st, CHARMS[ids[r]].name, charmRule(st, ids[r]), undefined, (u) => (u.charm === ids[r] ? 'Carries it. Tap to put it away' : charmTaken(st, u, ids[r]) ? charmTaken(st, u, ids[r]) : u.charm ? `Has ${the(CHARMS[u.charm].name)}` : 'Has no charm'));
    if (who < 0) continue;
    const u = st.party[who];
    s.ui.toast(giveCharm(st, u, u.charm === ids[r] ? '' : ids[r]), 2200);
    sfx('buy');
  }
}

/** At a campfire: sea glass for the next rank. */
async function strengthenMenu(s: Screen, st: NoonState) {
  for (let at = 0; ; ) {
    const ids = Object.keys(st.charms);
    const glass = st.inv.seaglass ?? 0;
    s.page('Strengthen charms', `You have ${glass} sea glass`);
    const r = await s.choose(ids.map((id) => ({ ...charmRow(st, id, rankCost(st, id) ? `${rankCost(st, id)} glass` : 'Best'), disabled: (rankCost(st, id) ?? Infinity) > glass })), {
      host: s.box('body'), infoHost: s.info(), tapSelects: true, start: at, action: (i) => `Use ${rankCost(st, ids[i])} glass`,
      info: (i) => ({ head: CHARMS[ids[i]].name, text: nextRule(st, ids[i]) ? `Next: ${nextRule(st, ids[i])}` : 'As strong as it gets.', facts: [`Now: ${charmRule(st, ids[i])}`, (rankCost(st, ids[i]) ?? 0) > glass ? 'Not enough sea glass.' : ''].filter(Boolean).join('\n') }),
    });
    if (r < 0) return;
    at = r;
    if (!strengthen(st, ids[r])) continue;
    sfx('levelup');
    s.ui.toast(`${CHARMS[ids[r]].name}, rank ${RANK[st.charms[ids[r]]]}!`);
  }
}

/** The places visited, what waits at their boards, and the way to go at once. */
async function mapPage(s: Screen, st: NoonState): Promise<Stop | undefined> {
  const stops = places(st);
  const why = travelBlock(st);
  for (let start = Math.max(0, stops.findIndex((t) => t.here)); ; ) {
    s.page('Map & travel', why || 'Pick a place to travel to');
    const r = await s.choose(stops.map((t) => ({ label: t.name, sub: t.here ? 'You are here' : undefined, tag: t.tag || undefined })), {
      host: s.box('body'), infoHost: s.info(), tapSelects: true, start,
      action: (i) => (why || stops[i].here ? '' : 'Travel'),
      info: (i) => ({ head: stops[i].name, text: stops[i].here ? 'You are here.' : why || 'You can go there at once.', facts: stops[i].note }),
    });
    if (r < 0) return undefined;
    start = r;
    if (why || stops[r].here) sfx('bump');
    else return stops[r].stop;
  }
}

async function quests(s: Screen, st: NoonState) {
  const log = questLog(st);
  if (!log.length) return s.ui.toast('Nothing to do yet.');
  const lists = QUEST_TABS.map((t) => log.filter(t.has));
  for (let start = 0, tab = Math.max(0, lists.findIndex((l) => l.length)); ; ) {
    const list = lists[tab];
    s.page('Quests', `${lists[0].length + lists[1].length} open`);
    // tapping a row again does nothing more; Back closes
    const r = await s.choose(list.map((q) => ({ label: q.title.replace(/^Wanted: /, ''), right: q.reward ? 'Reward' : q.side || q.done ? '' : 'Story', rightColor: GOLD })), {
      host: s.box('body'), infoHost: s.info(), start, tapSelects: true, info: (i) => ({ head: list[i].title, text: list[i].text }),
      tabs: { names: QUEST_TABS.map((t, i) => (i < 2 && lists[i].length ? `${t.name} ${lists[i].length}` : t.name)), at: tab, dim: lists.map((l) => !l.length), none: 'Nothing here.' },
    });
    if (r < 0) return;
    if (r >= TAB) {
      tab = r - TAB;
      start = 0;
    } else start = r;
  }
}

/** What the icons mean, how turns work, and the controls. */
async function helpPage(s: Screen, st: NoonState, tab = 0) {
  for (;;) {
    s.page('Help');
    const p = h('div', 'sheet');
    if (tab === 0) for (const l of HELP_LESSONS) p.append(h('h4', 'sec', l.title), h('p', 'lesson', l.text));
    else if (tab === 1)
      for (const i of HELP_ICONS.filter((x) => !x.met || has(st, x.met))) {
        const row = p.appendChild(h('div', 'helpline'));
        row.appendChild(h('div')).innerHTML = BADGE[i.icon];
        row.appendChild(h('span', '', i.text)).prepend(h('b', '', i.name));
      }
    else
      for (const { head, lines } of controls) {
        p.append(h('h4', 'sec', head));
        const dl = p.appendChild(h('dl', 'keys'));
        for (const [what, does] of lines) dl.append(h('dt', '', what), h('dd', '', does));
      }
    const r = await s.choose([], { host: s.box('body'), head: p, tabs: { names: ['Lessons', 'Icons', 'Controls'], at: tab } });
    if (r < 0) return;
    tab = r - TAB;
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

async function options(s: Screen) {
  const view = { top: 0 };
  for (let start = 0; ; ) {
    const c = settings();
    s.page('Settings');
    const rows = [
      ...settingRows(),
      { label: 'View', sub: 'How far you see; pinching the screen also works', right: VIEWS[near(c.view)][0], next: () => ({ view: VIEWS[(near(c.view) + 1) % VIEWS.length][1] }) },
      { label: 'Battery saver', sub: 'Fewer frames, no blur, simple shadows', right: c.saver ? 'On' : 'Off', next: () => ({ saver: !c.saver }) },
      { label: 'Look', sub: 'Carry on from here in the original 2D', right: LOOK_NAME.hd2d },
      { label: 'Controls', sub: 'Every tap and key', right: '›' },
    ];
    const r = await s.choose(rows, { host: s.box('body fit'), start, view });
    if (r < 0) return;
    start = r;
    const row = rows[r];
    if ('next' in row && row.next) updateSettings(row.next());
    else if (row.label === 'Controls') await helpPage(s, noon(), 2);
    else await toFlat(s.ui);
  }
}

// ------------------------------------------------------------------ the campfire and the shop

/** Returns which talk was picked, or -1 when the party gets up again, or WAIT_HERE to pick a time of day. `leave`: to the title, for good. */
export async function campMenu(ui: UI, talks: { name: string; title: string }[], dark: () => Promise<void>, light: () => Promise<void>, leave: () => Promise<void>): Promise<number> {
  const st = noon();
  const page = async (f: (s: Screen, st: NoonState) => Promise<void>) => {
    const s = pages(ui, st, true);
    try {
      await f(s, st);
    } finally {
      s.close();
    }
  };
  const opts = ['Rest', ...(talks.length ? ['Talk'] : []), 'Callings', ...(Object.keys(st.charms).length ? ['Strengthen charms'] : []), ...(has(st, 'ch10_done') ? ['Wait for...'] : []), 'Save', 'Leave'];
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
    else if (opts[r] === 'Strengthen charms') await page(strengthenMenu);
    else if (await savesMenu(saveWindows(ui))) await leave();
  }
}

export async function shop(ui: UI, id: string) {
  const st = noon();
  const { name, stock } = SHOPS[id];
  const s = pages(ui, st);
  try {
    for (let top = 0; ; ) {
      s.page(name);
      top = await s.choose([{ label: 'Buy', icon: ICONS.item }, { label: 'Sell', icon: ICONS.accessory }, { label: 'Leave', icon: ICONS.run }], { host: s.box('body fit'), cls: 'menu-grid', start: top });
      if (top < 0 || top === 2) return;
      await (top === 0 ? buying(s, st, stock) : selling(s, st));
    }
  } finally {
    s.close();
  }
}

async function buying(s: Screen, st: NoonState, stock: string[]) {
  const { ui } = s;
  const view = { top: 0 };
  const price = (id: string) => ITEMS[id].price!;
  for (let at = 0; ; ) {
    s.page('Buy');
    // gear that helps someone can go straight to them
    const forWhom = (id: string) => betterFor(st, id)[0];
    const pick = await s.choose(stock.map((i) => ({ label: ITEMS[i].name, right: `${price(i)} G`, icon: itemIcon(ITEMS[i]), disabled: price(i) > st.gold, tag: forWhom(i) ? 'Better' : undefined })), {
      host: s.box('body'), infoHost: s.info(), start: at, view, tapSelects: true, keep: true,
      action: (i) => (forWhom(stock[i]) ? `Buy for ${heroName(forWhom(stock[i]))}` : 'Buy'),
      more: (i) => (forWhom(stock[i]) ? 'Buy' : undefined),
      info: (i) => ({ head: ITEMS[stock[i]].name, text: `${ITEMS[stock[i]].desc} ${haveText(st, stock[i])}`, facts: [...fits(st, stock[i]).map(nice), price(stock[i]) > st.gold ? 'Not enough gold.' : ''].filter(Boolean).join('\n') }),
    });
    if (pick < 0) return;
    // a button beside the description says it all; a second tap on the row asks
    at = pick % ACT % (MORE - ACT);
    const id = stock[at];
    const it = ITEMS[id];
    let who = pick >= ACT && pick < MORE ? forWhom(id) : undefined;
    let n = 1;
    if (!isGear(it)) {
      const opts = amounts(Math.min(99, Math.floor(st.gold / price(id))));
      const q = await ui.choose(opts.map((k) => ({ label: `×${k}`, right: `${k * price(id)} G` })), { title: `How many ${it.name}?` });
      if (q < 0) continue;
      n = opts[q];
    } else if (pick < ACT) {
      const best = betterFor(st, id);
      const r = await ui.choose([...best.map((u) => ({ label: `Buy for ${heroName(u)}`, right: nice(shortChanges(changes(u, it.kind, id), 2)), rightColor: GOOD })), { label: best.length ? 'Buy, keep in bag' : 'Buy', right: `${price(id)} G` }, 'Cancel'], { title: it.name });
      if (r < 0 || r > best.length) continue;
      who = best[r];
    }
    buy(st, id, n, who);
    sfx('buy');
    s.refreshGold();
    ui.toast(who ? `${heroName(who)} puts on ${the(it.name)}.` : `Bought ${it.name}${n > 1 ? ` ×${n}` : ''}.`);
  }
}

async function selling(s: Screen, st: NoonState) {
  const { ui } = s;
  const view = { top: 0 };
  for (let at = 0, tab = -1; ; ) {
    const all = Object.keys(st.inv).filter((i) => sellPrice(i) > 0);
    if (!all.length) return ui.toast('Nothing to sell.');
    const of = (t: number) => all.filter((i) => ITEMS[i].kind === SELL_TABS[t].kind);
    const dim = SELL_TABS.map((_, t) => !of(t).length);
    if (tab < 0) tab = dim.indexOf(false);
    const ids = of(tab);
    s.page('Sell');
    const r = await s.choose(ids.map((i) => ({ label: `${ITEMS[i].name} ×${st.inv[i]}`, right: `${sellPrice(i)} G`, icon: itemIcon(ITEMS[i]) })), {
      host: s.box('body'), infoHost: s.info(), start: Math.min(at, Math.max(0, ids.length - 1)), view, tapSelects: true, keep: true, action: 'Sell',
      tabs: { names: SELL_TABS.map((t) => t.name), at: tab, dim, none: 'You have none of these to sell.' },
      info: (i) => ({ head: ITEMS[ids[i]].name, text: `${ITEMS[ids[i]].desc} ${haveText(st, ids[i])}`, facts: betterForText(st, ids[i]) }),
    });
    if (r < 0) return;
    if (r >= TAB) {
      tab = r - TAB;
      at = view.top = 0;
      continue;
    }
    at = r;
    const id = ids[r];
    // one, or how many of a stack
    const opts = amounts(st.inv[id]);
    const n = await ui.choose([...(opts.length === 1 ? [`Sell for ${sellPrice(id)} G`] : opts.map((k) => ({ label: k === st.inv[id] ? `All ${k}` : `×${k}`, right: `${k * sellPrice(id)} G` }))), 'Cancel'], { title: ITEMS[id].name });
    if (n < 0 || n >= opts.length) continue;
    sell(st, id, opts[n]);
    sfx('buy');
    s.refreshGold();
  }
}

// ------------------------------------------------------------------ callings

/** At a campfire: what each hero does for a living. A tab for the main calling and one for the second, with the numbers as they would be. */
export async function callingsMenu(ui: UI, st: NoonState, known: CallingId[] = st.callings) {
  const s = pages(ui, st, true);
  try {
    for (let who = 0, tab = 0; ; ) {
      const u = st.party[who];
      const key = tab === 0 ? 'main' : 'second';
      const cs = callingLines(st, u, known);
      s.page('Callings', tab === 0 ? 'The main one: stats and skills' : 'The second one: only its skills');
      s.heroes(who);
      const grid = h('div', 'grid-host');
      const r = await s.choose(cs.map(callingRow), {
        host: s.box('body'), infoHost: s.info(), tapSelects: true, start: cs.findIndex((c) => c.id === u[key]), head: grid,
        tabs: { names: [`Main: ${CALLINGS[u.main].name}`, `Second: ${CALLINGS[u.second].name}`], at: tab },
        action: (i) => (cs[i].role === '' ? `Make it ${heroName(u)}'s ${key}` : cs[i].id === u[key] ? '' : 'Swap the two'),
        info: (i) => {
          const then = asCalling(u, key, cs[i].id);
          grid.replaceChildren(statGrid(then, u, true));
          return { head: cs[i].name, text: `${CALLINGS[cs[i].id].desc} ${callingKnows(u, cs[i].id)}`, facts: cs[i].id === u[key] ? CP_TEXT : '' };
        },
      });
      if (r < 0) return;
      if (r >= HERO) who = r - HERO;
      else if (r >= TAB) tab = r - TAB;
      else if (cs[r].id !== u[key]) {
        setCalling(u, key, cs[r].id);
        sfx('buy');
        ui.toast(`${heroName(u)}: ${CALLINGS[u.main].name}, and some ${CALLINGS[u.second].name}.`);
      }
    }
  } finally {
    s.close();
  }
}
