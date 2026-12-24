/** The Long Noon's menus in the 2D look: the field menu by hero, the campfire, the shop, and the callings page. What they know is ../menudata.ts. */
import type Phaser from 'phaser';
import { sfx } from '../../game/audio';
import { amounts } from '../../game/gear';
import { controls } from '../orders';
import { settingRows, updateSettings } from '../../game/session';
import { textWidth } from '../../engine/textures';
import { fmtTime } from '../../ui/fieldmenu';
import { D, HERO, Pages, type About, type Company } from '../../ui/pages';
import { LOOK_NAME, switchLook } from '../../look';
import { clip, COLORS, ROW, TAB, wrap, type Head, type Row, type Tabs, type UI } from '../../ui/ui';
import { CALLINGS, type CallingId } from '../data/callings';
import { CHARMS } from '../data/charms';
import { HEROES } from '../data/heroes';
import { ITEMS, SHOPS, SLOTS, type Slot } from '../data/items';
import { SKILLS, skillFacts } from '../data/skills';
import { equip, has, heroDuets, heroSkills, heroStats, rankCost, rest, setCalling, strengthen, xpNeed, type Hero, type NoonState } from '../rules/state';
import { asCalling, bagList, BAG_TABS, betterFor, betterForText, betterSlots, buy, callingKnows, callingLines, changes, charmRule, charmsFor, charmTaken, CP_TEXT, fits, freeCharms, gearOptions, giveCharm, haveText, healAll, healKnown, healPreview, heroName, heroNote, holder, isGear, listed, longChanges, nextRule, RANK, sell, sellPrice, SELL_TABS, shortChanges, SLOT_NAME, STATS, the, wear, wearBest, type CallingLine, type GearOption } from '../menudata';
import { autosave } from '../save';
import { savesMenu, type SaveWindows } from '../savemenu';
import { noon } from '../session';
import { WAIT_HERE } from '../story/ctx';
import { nextStep, questLog, QUEST_TABS } from '../story/quests';
import { canLookUp, places, travelBlock, type Stop } from '../story/travel';
import { castSkill, itemBlock, itemNoNeed, skillBlock, skillNoNeed, useItem } from '../useitem';
import { HELP_ICONS, HELP_LESSONS } from '../lessons';
import { person } from './tex';

type P = Pages<Hero>;
const lineOf = (h: Hero) => `Lv ${h.level} ${CALLINGS[h.main].name}`;

const company = (st: NoonState): Company<Hero> => ({
  gold: () => st.gold,
  party: () => st.party,
  about: (h, scene) => ({ name: heroName(h), sprite: person(scene, h.id), line: lineOf(h), dot: !!heroNote(st, h), hp: h.hp, mp: h.mp, maxHp: heroStats(h).hp, maxMp: heroStats(h).mp }),
});
/** Pages over a darkened map, for as long as `f` runs. */
async function onPages<T>(ui: UI, st: NoonState, f: (p: P) => Promise<T>): Promise<T> {
  // the name of the place would run over the menu, and over messages from it
  ui.clearToasts();
  ui.toastLow = true;
  const dim = ui.scene.add.rectangle(0, 0, ui.W, ui.H, 0x000010, 0.55).setOrigin(0).setScrollFactor(0).setDepth(D - 4);
  const p: P = new Pages(ui, company(st));
  try {
    return await f(p);
  } finally {
    ui.toastLow = false;
    p.clear();
    dim.destroy();
  }
}

/** The windows of the save lists (savemenu.ts), as this look draws them: on the page `p`, if there is one, else at `y`. */
export const saveWindows = (ui: UI, y?: number, p?: P): SaveWindows => ({
  ask: (t) => ui.ask(t),
  say: (t) => ui.say(t),
  toast: (t) => ui.toast(t),
  pick: (rows, title, start, must) => {
    const w = ui.panelW;
    const list = rows.map(({ label, sub, save }): Row => {
      if (!save) return { label: sub ? `${label}: ${sub}` : label };
      const right = `Lv${save.level} ${fmtTime(save.time)}`;
      return { label: clip(`${label}: ${save.place}`, w - 38 - textWidth(right)), right };
    });
    if (!p) return ui.choose(list, { x: ui.panelX, y, w, row: 20, title, start, cancel: !must });
    p.page(title);
    return p.choose(list, { row: 20, start, cancel: !must });
  },
});

/** Where the menu was left, so it opens there again: a hero's tab, and the entry of the first page. */
const left = { tab: 0, row: '' };

/** Resolves as 'title', or as the place to travel to. */
export function fieldMenu(ui: UI, place: string): Promise<'title' | Stop | void> {
  const st = noon();
  sfx('confirm');
  return onPages(ui, st, async (p) => {
    for (;;) {
      const pick = await mainPage(p, st, place);
      if (typeof pick === 'number') {
        await heroPage(p, st, pick);
        continue;
      }
      if (!pick) return;
      left.row = pick;
      switch (pick) {
        case 'Heal all': {
          const { casts, mp } = healAll(st);
          sfx(casts ? 'heal' : 'bump');
          ui.toast(casts ? `Healed for ${mp} MP.` : healPreview(st).why, 2200);
          break;
        }
        case 'Items': await items(p, st); break;
        case 'Charms': await charms(p, st); break;
        case 'Quests': await quests(p, st); break;
        case 'Map & travel': {
          const to = await mapPage(p, st);
          if (to) return to;
          break;
        }
        case 'Save':
          if (await savesMenu(saveWindows(ui, undefined, p))) return 'title';
          break;
        case 'Settings': await options(p, st); break;
        case 'Help': await helpPage(p, st);
      }
    }
  });
}

/** The first page. Resolves as a hero's place in the party, the entry that was picked, or '' to leave. */
async function mainPage(p: P, st: NoonState, place: string): Promise<number | string> {
  const { ui } = p;
  const wide = p.short && ui.W >= 300;
  p.page(place, { main: true, sub: p.short ? undefined : `Time ${fmtTime(st.playtime)}` });
  let y = p.y;
  // where the story goes next, if the screen has room for it
  const next = nextStep(st);
  const lines = next ? wrap(next.text, ui.panelW - 18) : [];
  const nextH = (lines.length + 1) * ROW + 11;
  if (next && y + nextH + st.party.length * 30 + 10 + 4 * 18 + 20 < ui.H) {
    p.add(ui.win(ui.panelX, y, ui.panelW, nextH).setDepth(D));
    p.text(ui.panelX + 9, y + 6, 'Next', COLORS.gold);
    lines.forEach((t, i) => p.text(ui.panelX + 9, y + 6 + (i + 1) * ROW, t));
    y += nextH + 3;
  }
  const full = wide ? Math.min(ui.W - 8, 460) : ui.panelW;
  const x0 = Math.floor((ui.W - full) / 2);
  const cardW = wide ? Math.floor(full / 2) - 2 : full;
  const cards = p.cards(y, (h) => (heroNote(st, h) ? [heroNote(st, h), COLORS.good] : [lineOf(h), COLORS.dim]), x0, cardW);
  const heal = healPreview(st);
  const free = freeCharms(st).length;
  const paid = questLog(st).filter((q) => q.reward).length;
  const opts: { label: string; right?: string; disabled?: boolean }[] = [
    ...(healKnown(st) ? [{ label: 'Heal all', right: heal.mp ? `${heal.mp} MP` : '', disabled: !!heal.why }] : []),
    { label: 'Items' },
    ...(Object.keys(st.charms).length ? [{ label: 'Charms', right: free ? `${free}` : '' }] : []),
    { label: 'Quests', right: paid ? `${paid}` : '' },
    ...(canLookUp(st) ? [{ label: 'Map & travel' }] : []),
    { label: 'Save' }, { label: 'Settings' }, { label: 'Help' },
  ];
  const gx = wide ? x0 + full - cardW : x0;
  const gy = wide ? y : cards.bottom + 3;
  const rows = Math.ceil(opts.length / 2);
  // rows a good deal taller than text where the screen has room, so they're easy to tap
  const rh = Math.max(16, Math.min(24, Math.floor((ui.H - gy - 14) / rows)));
  const cw = Math.floor((cardW - 8) / 2);
  p.add(ui.win(gx, gy, cardW, rows * rh + 10).setDepth(D));
  const grid = opts.map((o, i) => {
    const [x, ty] = [gx + 4 + (i % 2) * cw, gy + 5 + Math.floor(i / 2) * rh];
    const mid = ty + Math.floor((rh - ROW) / 2) + 1;
    p.text(x + 6, mid, o.label, o.disabled ? COLORS.off : COLORS.text);
    if (o.right) p.text(x + cw - 6, mid, o.right, COLORS.gold).setOrigin(1, 0);
    return { left: x, top: ty, width: cw, height: rh, disabled: o.disabled };
  });
  const cells = [...cards.cells, ...grid];
  const n = cards.cells.length;
  const at = opts.findIndex((o) => o.label === left.row && !o.disabled);
  const first = opts.findIndex((o) => !o.disabled);
  const r = await p.tiles(cells, { start: n + (at < 0 ? first : at), paint: p.light(cells), refuse: () => ui.toast(heal.why) });
  return r < 0 ? '' : r < n ? r : opts[r - n].label;
}

/** The bag: a tab for things to use, one for gear and one for key items. */
async function items(p: P, st: NoonState) {
  const view = { top: 0 };
  for (let at = 0, tab = 0; ; ) {
    const ids = bagList(st, tab);
    p.page('Items');
    const why = (id: string) => (tab === 0 ? itemBlock(st, ITEMS[id]) : '');
    const r = await p.list(
      ids.map((i) => ({ label: ITEMS[i].name, right: betterFor(st, i).length ? `Better  x${st.inv[i]}` : `x${st.inv[i]}`, rightColor: betterFor(st, i).length ? COLORS.good : undefined, disabled: !!why(i) })),
      (i) => [ITEMS[ids[i]].desc, why(ids[i]) || betterForText(st, ids[i]), why(ids[i]) ? '' : ['Tap again to use.', 'Tap again to equip.', ''][tab]],
      { start: Math.min(at, Math.max(0, ids.length - 1)), view, tabs: { names: BAG_TABS.map((t) => t.name), at: tab, dim: BAG_TABS.map((_, i) => !bagList(st, i).length) }, title: ids.length ? undefined : BAG_TABS[tab].none },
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
      const who = await p.pickHero(it.name, 'Who puts it on?', () => '', (h) => shortChanges(changes(h, kind, it.id), 1) || 'Same as now');
      if (who < 0) continue;
      equip(st, st.party[who], kind, it.id);
      sfx('confirm');
      p.ui.toast(`${heroName(st.party[who])} puts on ${the(it.name)}.`);
      continue;
    }
    const who = await p.pickHero(it.name, 'Use it on whom?', (h) => itemNoNeed(it, h));
    if (who < 0) continue;
    const h = st.party[who];
    useItem(st, it, h);
    sfx('heal');
    p.ui.toast(`${heroName(h)}: HP ${h.hp}/${heroStats(h).hp}, MP ${h.mp}/${heroStats(h).mp}`);
  }
}

// ------------------------------------------------------------------ a hero

type HeroTab = (p: P, st: NoonState, h: Hero, tabs: Tabs, start: number[]) => Promise<number>;

/** One hero: gear and charm, skills, callings, and how they are, a tab each. The heroes on top turn to the others. */
async function heroPage(p: P, st: NoonState, who: number) {
  const start = [0, 0, 0, 0];
  for (;;) {
    const h = st.party[who];
    p.page(`${heroName(h)}  Lv ${h.level}`, { who });
    const r = await [gearTab, skillsTab, callingsTab, statusTab][left.tab](p, st, h, { names: ['Gear', 'Skills', 'Callings', 'Status'], at: left.tab }, start);
    if (r < 0) return;
    if (r >= HERO) {
      if (r !== HERO + who) start.fill(0);
      who = r - HERO;
    } else if (r >= TAB) left.tab = r - TAB;
  }
}

/** The numbers of a hero in a row; with `was`, which of them go up or down (and HP and MP too, `all`). */
const statHead = (ui: UI, h: Hero, was = h, all = false): Head => ({
  h: 28,
  draw: (x, y, w) => {
    const [s, old] = [heroStats(h), heroStats(was)];
    const list = all ? STATS : STATS.slice(0, 5);
    const cw = (w - 8) / list.length;
    return list.flatMap(([k, n], i) => {
      const mid = x + 4 + (i + 0.5) * cw;
      const c = s[k] === old[k] ? COLORS.text : s[k] > old[k] ? COLORS.good : COLORS.bad;
      return [ui.text(Math.round(mid - textWidth(`${s[k]}`) / 2), y, `${s[k]}`, c), ui.text(Math.round(mid - textWidth(n) / 2), y + 11, n, COLORS.dim)];
    });
  },
});

const gearTab: HeroTab = async (p, st, h, tabs, start) => {
  const better = betterSlots(st, h);
  const rows: Row[] = SLOTS.map((k) => ({ label: ITEMS[h.gear[k] ?? '']?.name ?? 'Nothing', right: better.includes(k) ? `${SLOT_NAME[k]} +` : SLOT_NAME[k], rightColor: better.includes(k) ? COLORS.good : COLORS.dim }));
  if (Object.keys(st.charms).length) {
    const free = !h.charm && freeCharms(st).length;
    rows.push({ label: h.charm ? CHARMS[h.charm].name : 'No charm', right: free ? `${free} free` : 'Charm', rightColor: free ? COLORS.good : COLORS.dim });
  }
  rows.push({ label: 'Best gear', right: better.length ? 'Put it on' : 'Wearing it', color: COLORS.gold, rightColor: COLORS.dim, disabled: !better.length });
  const r = await p.choose(rows, { row: p.short ? 18 : 20, start: start[0], tabs, head: statHead(p.ui, h) });
  if (r < 0 || r >= TAB) return r;
  start[0] = r;
  if (r === rows.length - 1) {
    p.ui.toast(`${heroName(h)} puts on ${listed(wearBest(st, h).map(the))}.`, 2400);
    start[0] = 0;
    return TAB;
  }
  return r < SLOTS.length ? slotPage(p, st, st.party.indexOf(h), SLOTS[r]) : charmPage(p, st, st.party.indexOf(h));
};

/** What a hero could wear in one slot, best first, with what the others are wearing. Resolves as the page to show next (see `heroPage`). */
async function slotPage(p: P, st: NoonState, who: number, slot: Slot): Promise<number> {
  for (;;) {
    const h = st.party[who];
    const now = h.gear[slot];
    const opts = gearOptions(st, h, slot);
    const owner = (o: GearOption) => (o.from && o.from !== h ? heroName(o.from) : '');
    const rows = opts.map((o): Row => {
      const right = o.from === h ? 'On' : shortChanges(changes(h, slot, o.id), 1) || 'same';
      const name = o.id ? ITEMS[o.id].name : now ? 'Take it off' : 'Leave it empty';
      const whose = owner(o) ? `${name} (${owner(o)})` : name;
      // whose it is, where the row has room; the box below always says
      return { label: textWidth(whose) + textWidth(right) + 36 <= p.ui.panelW ? whose : name, right, rightColor: o.gain > 0.01 ? COLORS.good : o.gain < -0.01 ? COLORS.bad : COLORS.dim };
    });
    p.page(`${heroName(h)}'s ${slot}`, { who });
    const r = await p.list(rows, (i): About => {
      const o = opts[i];
      const head = o.id ? `${ITEMS[o.id].name}: ${ITEMS[o.id].desc}` : now ? `Back in the bag goes ${the(ITEMS[now].name)}.` : 'Nothing in this slot.';
      if (o.id === now) return [head, now ? 'Wearing it now.' : ''];
      const swap = owner(o) ? ` ${owner(o)} is wearing it, and gets ${now ? the(ITEMS[now].name) : 'nothing'} in return.` : '';
      return [head, `${longChanges(changes(h, slot, o.id)) || 'No change'}.${swap}`, `Tap again to ${!o.id ? 'take it off' : owner(o) ? 'swap' : 'equip'}.`];
    });
    if (r >= HERO) {
      // the same slot, on somebody else
      who = r - HERO;
      continue;
    }
    if (r >= 0) wear(st, h, slot, opts[r]);
    return p.closing ? -1 : HERO + who;
  }
}

const charmRow = (st: NoonState, id: string, right: string, rightColor: number = COLORS.dim): Row => ({ label: `${CHARMS[id].name} ${RANK[st.charms[id]]}`, right, rightColor });
const byWhom = (st: NoonState, id: string): [string, number] => (holder(st, id) ? [heroName(holder(st, id)!), COLORS.dim] : ['Free', COLORS.good]);
/** What sea glass would make of a charm. */
const later = (st: NoonState, id: string) => (nextRule(st, id) ? `Rank ${RANK[st.charms[id] + 1]}: ${nextRule(st, id)} (${rankCost(st, id)} sea glass)` : 'As strong as it gets.');

/** Which charm a hero carries: their own, the free ones, then the others'. */
async function charmPage(p: P, st: NoonState, who: number): Promise<number> {
  for (;;) {
    const h = st.party[who];
    const ids = charmsFor(st, h);
    p.page(`${heroName(h)}'s charm`, { who });
    const r = await p.list(ids.map((id) => (h.charm === id ? charmRow(st, id, 'On', COLORS.gold) : charmRow(st, id, ...byWhom(st, id)))), (i): About => {
      const id = ids[i];
      return [charmRule(st, id), charmTaken(st, h, id) || later(st, id), `Tap again to ${h.charm === id ? 'put it away' : holder(st, id) ? (h.charm ? 'swap' : 'take it') : 'carry it'}.`];
    });
    if (r >= HERO) {
      who = r - HERO;
      continue;
    }
    if (r >= 0) {
      p.ui.toast(giveCharm(st, h, h.charm === ids[r] ? '' : ids[r]), 2200);
      sfx('buy');
    }
    return p.closing ? -1 : HERO + who;
  }
}

const skillsTab: HeroTab = async (p, st, h, tabs, start) => {
  const sk = [...heroSkills(h), ...heroDuets(st, h)].map((id) => SKILLS[id]);
  const r = await p.list(sk.map((k) => ({ label: k.name, right: `${k.mp} MP`, disabled: !!skillBlock(st, h, k), color: k.pair ? COLORS.name : undefined })), (i) => {
    const why = skillBlock(st, h, sk[i]);
    return [sk[i].desc, `${skillFacts(sk[i])}. ${why}`, why ? '' : 'Tap again to cast.'];
  }, { start: start[1], tabs, title: sk.length ? undefined : 'No skills yet.' });
  if (r < 0 || r >= TAB) return r;
  start[1] = r;
  const k = sk[r];
  const t = k.target === 'allies' ? undefined : k.target === 'self' ? st.party.indexOf(h) : await p.pickHero(k.name, `Cast it on whom?  MP ${h.mp}`, (x) => skillNoNeed(k, x));
  if (t !== undefined && t < 0) return p.closing ? -1 : TAB + 1;
  const to = castSkill(st, h, k, t === undefined ? undefined : st.party[t]);
  sfx('heal');
  p.ui.toast(to.map((x) => `${heroName(x)}: HP ${x.hp}/${heroStats(x).hp}`).join('\n'));
  return TAB + 1;
};

const callingRow = (c: CallingLine): Row => ({ label: c.name, color: c.role ? COLORS.name : undefined, right: c.role ? `${c.role}  ${c.known}/${c.total}` : `${c.known}/${c.total}`, rightColor: c.role ? COLORS.gold : COLORS.dim });

/** The callings a hero can take up and how far along each is. They are changed at a campfire. */
const callingsTab: HeroTab = async (p, st, h, tabs, start) => {
  const cs = callingLines(st, h);
  const r = await p.list(cs.map(callingRow), (i) => [`${CALLINGS[cs[i].id].desc} ${callingKnows(h, cs[i].id)}`, 'Callings are changed at a campfire.', cs[i].next], { start: start[2], tabs });
  if (r < 0 || r >= TAB) return r;
  start[2] = r;
  return TAB + 2;
};

const statusTab: HeroTab = (p, st, h, tabs) => {
  const d = HEROES[h.id];
  const s = heroStats(h);
  const w = p.ui.panelW - 18;
  const text = (t: string, color: number = COLORS.dim): Row[] => wrap(t, w).map((label) => ({ label, color }));
  const part = (head: string, t: string): Row[] => [{ label: '' }, { label: head, color: COLORS.gold }, ...text(t)];
  const duets = heroDuets(st, h).map((k) => `${SKILLS[k].name}, with ${HEROES[SKILLS[k].pair!.find((x) => x !== h.id) as Hero['id']].name}`);
  return p.read([
    { label: CALLINGS[h.main].name, color: COLORS.name, right: `Next level: ${xpNeed(h.level) - h.xp} XP`, rightColor: COLORS.dim },
    ...text(d.about),
    { label: '' },
    { label: `HP ${h.hp}/${s.hp}`, right: `MP ${h.mp}/${s.mp}` },
    ...part(d.talent.name, d.talent.desc),
    ...part('Callings', `${CALLINGS[h.main].name}, and some ${CALLINGS[h.second].name}.`),
    ...(h.charm ? part(CHARMS[h.charm].name, charmRule(st, h.charm)) : []),
    ...(duets.length ? part('Duets', duets.join('; ')) : []),
  ], { tabs, head: statHead(p.ui, h) });
};

// ------------------------------------------------------------------ charms, quests, help, settings

/** Every charm there is, who carries it, and what it does. */
async function charms(p: P, st: NoonState) {
  for (let at = 0; ; ) {
    const ids = Object.keys(st.charms);
    p.page('Charms');
    const r = await p.list(ids.map((id) => charmRow(st, id, ...byWhom(st, id))), (i) => [charmRule(st, ids[i]), later(st, ids[i]), 'Tap again to choose who carries it.'], { start: at });
    if (r < 0) return;
    at = r;
    const has = holder(st, ids[r]);
    const who = await p.pickHero(CHARMS[ids[r]].name, has ? `${heroName(has)} has it. Who takes it?` : 'Who carries it?', () => '', (h) => (h === has ? 'Has it: put away' : has ? (h.charm ? `Swaps with ${heroName(has)}` : `Leaves ${heroName(has)} none`) : h.charm ? CHARMS[h.charm].name : 'No charm'));
    if (who < 0) continue;
    const h = st.party[who];
    p.ui.toast(giveCharm(st, h, h.charm === ids[r] ? '' : ids[r]), 2200);
    sfx('buy');
  }
}

/** At a campfire: sea glass for the next rank. */
async function strengthenMenu(p: P, st: NoonState) {
  for (let at = 0; ; ) {
    const ids = Object.keys(st.charms);
    const glass = st.inv.seaglass ?? 0;
    p.page('Charms', { sub: `Sea glass: ${glass}` });
    const r = await p.list(ids.map((id) => ({ ...charmRow(st, id, rankCost(st, id) ? `${rankCost(st, id)} glass` : 'Best'), disabled: (rankCost(st, id) ?? Infinity) > glass })), (i) => {
      const [id, cost] = [ids[i], rankCost(st, ids[i])];
      return [cost ? `Next: ${nextRule(st, id)}` : 'As strong as it gets.', `Now: ${charmRule(st, id)}`, !cost ? '' : cost > glass ? 'Not enough sea glass.' : `Tap again to use ${cost} sea glass.`];
    }, { start: at });
    if (r < 0) return;
    at = r;
    if (!strengthen(st, ids[r])) continue;
    sfx('levelup');
    p.ui.toast(`${CHARMS[ids[r]].name}, rank ${RANK[st.charms[ids[r]]]}!`);
  }
}

/** The places visited, what waits at their boards, and the way to go at once. */
async function mapPage(p: P, st: NoonState): Promise<Stop | undefined> {
  const stops = places(st);
  const why = travelBlock(st);
  for (let start = Math.max(0, stops.findIndex((t) => t.here)); ; ) {
    p.page('Map & travel');
    const r = await p.list(
      stops.map((t) => ({ label: t.name, right: t.here ? (t.tag ? `Here, ${t.tag.toLowerCase()}` : 'Here') : t.tag, rightColor: t.tag === 'Reward' ? COLORS.gold : COLORS.dim })),
      (i) => [stops[i].note || stops[i].name, stops[i].here ? 'You are here.' : why, stops[i].here || why ? '' : 'Tap again to travel.'],
      { start },
    );
    if (r < 0) return undefined;
    start = r;
    if (why || stops[r].here) sfx('bump');
    else return stops[r].stop;
  }
}

async function quests(p: P, st: NoonState) {
  const log = questLog(st);
  if (!log.length) return p.none('Nothing to do yet.');
  const lists = QUEST_TABS.map((t) => log.filter(t.has));
  for (let start = 0, tab = Math.max(0, lists.findIndex((l) => l.length)); ; ) {
    const list = lists[tab];
    p.page('Quests');
    // tapping a row again does nothing more; Back closes
    const r = await p.list(list.map((q) => ({ label: q.title.replace(/^Wanted: /, ''), right: q.reward ? 'Reward' : q.side || q.done ? '' : 'Story', rightColor: COLORS.gold })), (i) => [list[i].text], {
      start, title: list.length ? undefined : 'Nothing here.',
      tabs: { names: QUEST_TABS.map((t, i) => (i < 2 && lists[i].length ? `${t.name} ${lists[i].length}` : t.name)), at: tab, dim: lists.map((l) => !l.length) },
    });
    if (r < 0) return;
    if (r >= TAB) {
      tab = r - TAB;
      start = 0;
    } else start = r;
  }
}

/** What the icons mean, how turns work, and the controls. */
async function helpPage(p: P, st: NoonState, tab = 0) {
  const w = p.ui.panelW - 18;
  const text = (t: string, indent = 0): Row[] => wrap(t, w - indent).map((label) => ({ label, indent, color: COLORS.dim }));
  const gap: Row = { label: '' };
  for (;;) {
    p.page('Help');
    const rows: Row[] = [];
    if (tab === 0) for (const l of HELP_LESSONS) rows.push({ label: l.title, color: COLORS.gold }, ...text(l.text), gap);
    else if (tab === 1) for (const i of HELP_ICONS.filter((x) => !x.met || has(st, x.met))) rows.push({ label: i.name, icon: `st_${i.icon}`, indent: 14 }, ...text(i.text, 14), gap);
    else
      for (const { head, lines } of controls) {
        rows.push({ label: head, color: COLORS.gold });
        for (const [what, does] of lines) rows.push({ label: what, right: does, rightColor: COLORS.dim });
        rows.push(gap);
      }
    rows.pop();
    const r = await p.read(rows, { tabs: { names: ['Lessons', 'Icons', 'Controls'], at: tab } });
    if (r < 0) return;
    tab = r - TAB;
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

async function options(p: P, st: NoonState) {
  for (let start = 0; ; ) {
    const common = settingRows();
    const rows = [...common, { label: 'Look', sub: 'Carry on from here in HD-2D', right: LOOK_NAME['2d'] }, { label: 'Controls', sub: 'Every tap and key', right: '' }];
    p.page('Settings');
    const r = await p.list(rows, (i) => [rows[i].sub], { row: 20, start, tapSelects: false });
    if (r < 0) return;
    start = r;
    if (common[r]) updateSettings(common[r].next());
    else if (rows[r].label === 'Controls') await helpPage(p, st, 2);
    else await toHd(p.ui);
  }
}

// ------------------------------------------------------------------ the campfire and the shop

/** Returns which talk was picked, or -1 when the party gets up again, or WAIT_HERE to pick a time of day. `leave`: to the title, for good. */
export async function campMenu(ui: UI, talks: { name: string; title: string }[], dark: () => Promise<void>, light: () => Promise<void>, leave: () => Promise<void>): Promise<number> {
  const st = noon();
  const opts = ['Rest', ...(talks.length ? ['Talk'] : []), 'Callings', ...(Object.keys(st.charms).length ? ['Strengthen charms'] : []), ...(has(st, 'ch10_done') ? ['Wait for...'] : []), 'Save', 'Leave'];
  for (let at = 0; ; ) {
    const r = await ui.choose(opts.map((label) => (label === 'Talk' ? { label, right: `${talks.length}` } : { label })), { row: 20, w: 130, title: 'Campfire', start: at });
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
      const t = await onPages(ui, st, (p) => (p.page('Sit down with...'), p.list(talks.map((x) => ({ label: x.name })), (i) => [talks[i].title, '', 'Tap again to sit down.'], { row: 20 })));
      if (t >= 0) return t;
    } else if (opts[r] === 'Callings') await callingsMenu(ui, st);
    else if (opts[r] === 'Strengthen charms') await onPages(ui, st, (p) => strengthenMenu(p, st));
    else if (await savesMenu(saveWindows(ui))) await leave();
  }
}

export function shop(ui: UI, id: string) {
  const st = noon();
  const { name, stock } = SHOPS[id];
  return onPages(ui, st, async (p) => {
    for (let top = 0; ; ) {
      p.page(name);
      top = await p.choose(['Buy', 'Sell', 'Leave'], { row: 20, start: top });
      if (top < 0 || top === 2) return;
      await (top === 0 ? buying(p, st, stock) : selling(p, st));
    }
  });
}

/** A small window over a page, on its right. */
const aside = (p: P, title: string, rows: Row[], w = 160) => p.ui.choose(rows, { x: p.ui.panelX + p.ui.panelW - w, y: 40, w, title: clip(title, w - 14), row: 20 });

async function buying(p: P, st: NoonState, stock: string[]) {
  const view = { top: 0 };
  const price = (id: string) => ITEMS[id].price!;
  for (let at = 0; ; ) {
    p.page('Buy');
    const r = await p.list(stock.map((i) => ({ label: ITEMS[i].name, right: `${price(i)} G`, rightColor: betterFor(st, i).length ? COLORS.good : undefined, disabled: price(i) > st.gold })), (i) => [
      `${ITEMS[stock[i]].desc} ${haveText(st, stock[i])}`, fits(st, stock[i]).join('\n'), price(stock[i]) > st.gold ? 'Not enough gold.' : 'Tap again to buy.',
    ], { start: at, view });
    if (r < 0) return;
    at = r;
    const id = stock[r];
    const it = ITEMS[id];
    let n = 1;
    let who: Hero | undefined;
    if (isGear(it)) {
      // gear costs real money: asked once before paying, and for whom, those who gain most first
      const best = betterFor(st, id);
      const q = await aside(p, `${it.name}, ${price(id)} G`, [...best.map((h) => ({ label: `Buy for ${heroName(h)}`, right: shortChanges(changes(h, it.kind, id), 1), rightColor: COLORS.good })), { label: best.length ? 'Buy, keep in bag' : 'Buy' }, { label: 'Cancel' }], 170);
      if (q < 0 || q > best.length) continue;
      who = best[q];
    } else {
      const opts = amounts(Math.min(99, Math.floor(st.gold / price(id))));
      const q = await aside(p, 'How many?', opts.map((k) => ({ label: `x${k}`, right: `${k * price(id)} G` })), 100);
      if (q < 0) continue;
      n = opts[q];
    }
    buy(st, id, n, who);
    sfx('buy');
    p.ui.toast(who ? `${heroName(who)} puts on ${the(it.name)}.` : `Bought ${it.name}${n > 1 ? ` x${n}` : ''}.`);
  }
}

async function selling(p: P, st: NoonState) {
  const view = { top: 0 };
  for (let at = 0, tab = -1; ; ) {
    const all = Object.keys(st.inv).filter((i) => sellPrice(i) > 0);
    if (!all.length) return p.ui.toast('Nothing to sell.');
    const of = (t: number) => all.filter((i) => ITEMS[i].kind === SELL_TABS[t].kind);
    const dim = SELL_TABS.map((_, t) => !of(t).length);
    if (tab < 0) tab = dim.indexOf(false);
    const ids = of(tab);
    p.page('Sell');
    const r = await p.list(ids.map((i) => ({ label: `${ITEMS[i].name} x${st.inv[i]}`, right: `${sellPrice(i)} G` })), (i) => [`${ITEMS[ids[i]].desc} ${haveText(st, ids[i])}`, betterForText(st, ids[i]), 'Tap again to sell.'], {
      start: Math.min(at, Math.max(0, ids.length - 1)), view, title: ids.length ? undefined : 'You have none of these to sell.', tabs: { names: SELL_TABS.map((t) => t.name), at: tab, dim },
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
    const q = await aside(p, ITEMS[id].name, [...opts.map((k): Row => (opts.length === 1 ? { label: `Sell for ${sellPrice(id)} G` } : { label: k === st.inv[id] ? `All ${k}` : `x${k}`, right: `${k * sellPrice(id)} G` })), { label: 'Cancel' }], 130);
    if (q < 0 || q >= opts.length) continue;
    sell(st, id, opts[q]);
    sfx('buy');
  }
}

// ------------------------------------------------------------------ callings

/** At a campfire: what each hero does for a living. A tab for the main calling and one for the second, with the numbers as they would be. */
export function callingsMenu(ui: UI, st: NoonState, known: CallingId[] = st.callings) {
  return onPages(ui, st, async (p) => {
    for (let who = 0, tab = 0; ; ) {
      const h = st.party[who];
      const key = tab === 0 ? 'main' : 'second';
      const cs = callingLines(st, h, known);
      p.page(`${heroName(h)}'s callings`, { who });
      // the numbers, drawn again for whichever calling the cursor is on
      let objs: Phaser.GameObjects.GameObject[] = [];
      const y = p.y;
      p.add(ui.win(ui.panelX, y, ui.panelW, 34).setDepth(D));
      const show = (i: number) => {
        objs.forEach((o) => o.destroy());
        objs = statHead(ui, asCalling(h, key, cs[i].id), h, true).draw(ui.panelX, y + 7, ui.panelW);
        objs.forEach((o) => (o as Phaser.GameObjects.BitmapText).setDepth(D + 1));
      };
      const r = await p.list(cs.map(callingRow), (i): About => {
        return [`${CALLINGS[cs[i].id].desc} ${callingKnows(h, cs[i].id)}`, `${cs[i].next}.${cs[i].id === h[key] ? ` ${CP_TEXT}` : ''}`, cs[i].id === h[key] ? '' : `Tap again to ${cs[i].role ? 'swap the two' : `make it the ${key} one`}.`];
      }, { y: y + 37, start: cs.findIndex((c) => c.id === h[key]), tabs: { names: ['Main: stats, skills', 'Second: skills'], at: tab }, onMove: show });
      objs.forEach((o) => o.destroy());
      if (r < 0) return;
      if (r >= HERO) who = r - HERO;
      else if (r >= TAB) tab = r - TAB;
      else if (cs[r].id !== h[key]) {
        setCalling(h, key, cs[r].id);
        sfx('buy');
        ui.toast(`${heroName(h)}: ${CALLINGS[h.main].name}, and some ${CALLINGS[h.second].name}.`);
      }
    }
  });
}
