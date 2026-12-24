/** The menu opened from the map: the party, a page for each hero (gear, skills, status), the bag, shards, quests, the map, help and settings. */
import Phaser from 'phaser';
import { textWidth } from '../engine/textures';
import { CLASSES } from '../data/classes';
import { FOE_ICONS, HERO_ICONS, iconMet, lessons } from '../data/help';
import { ITEMS, type Item } from '../data/items';
import { MAPS, type Dir } from '../data/maps';
import { SHARDS, TIER2, nodesFor, nodesOpen, tier2For, tier2Open } from '../data/shards';
import { SKILLS, type Skill } from '../data/skills';
import { skillFacts } from '../data/skillinfo';
import { heroArts, skillFor } from '../data/bonds';
import { sfx } from '../game/audio';
import { betterFor, betterForText, changes, DODGE_TEXT, hasRule, isGear, longChanges, shortChanges, tone, TWICE, wornRule, type Slot } from '../game/gear';
import { CONTROLS } from '../game/keys';
import { bagList, BAG_TABS, betterSlots, freeShards, gearOptions, healKnown, healPreview, heroBonds, heroNote, heroStrengths, leftWith, mapStops, nextStep, partySpot, rewards, shardLine, SLOT_NAME, SLOTS, traveller, travelBlock, wear, wearBest, type GearOption } from '../game/menudata';
import { quickHeal, quickHealMessage } from '../game/quickheal';
import { questLog, questTag, type QuestEntry } from '../game/quests';
import { game, settingRows, updateSettings } from '../game/session';
import { allHeroes, attune, autosave, canEquip, equip, heroSkills, heroStats, shardHolder, shardsAtHand, shardSp, xpLeft, type Hero } from '../game/state';
import { arrival } from '../game/teleport';
import { castInField, itemBlock, itemNoNeed, skillNoNeed, seedText, skillWasted, useItem } from '../game/useitem';
import { savesMenu } from './saves';
import { switchLook } from '../look';
import { cellAt } from '../world/legend';
import { mapColor } from '../world/mapcolor';
import { bar, D, HERO, lineOf, Pages, type About } from './pages';
import { COLORS, ROW, TAB, toneColor, UI, wrap, type Head, type Row, type Tabs } from './ui';

const DAWN = 0xffe080;

export function fmtTime(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}`;
}

/** Where the field menu sends the party when it closes (a Teleport), if anywhere. */
export interface FieldMenuResult {
  warp?: { to: string; x: number; y: number; dir: Dir };
  /** back to the title screen */
  title?: boolean;
}

/** Where the menu was left, so it opens there again: a hero's tab, and the entry of the main menu. */
const left = { tab: 0, row: '' };

export async function openFieldMenu(ui: UI, place: string): Promise<FieldMenuResult> {
  const st = game();
  sfx('confirm');
  // the name of the place would run over the menu, and over messages from it
  ui.clearToasts();
  ui.toastLow = true;
  const p = new Pages(ui);
  try {
    for (;;) {
      const pick = await mainPage(p, place);
      if (typeof pick === 'number') {
        await heroPage(p, pick);
        continue;
      }
      if (!pick) return {};
      left.row = pick;
      switch (pick) {
        case 'Heal all': {
          const res = quickHeal(st);
          sfx(res.casts.length ? 'heal' : 'bump');
          ui.toast(quickHealMessage(res), 2200);
          break;
        }
        case 'Map & travel': {
          const warp = await mapPage(p);
          if (warp) return { warp };
          break;
        }
        case 'Items':
          await itemsMenu(p);
          break;
        case 'Shards':
          await shardsMenu(p);
          break;
        case 'Quests':
          await questsMenu(p);
          break;
        case 'Save':
          p.page('Save');
          if (await savesMenu(ui, (rows, o) => p.choose(rows, { ...o, y: p.y }))) return { title: true };
          break;
        case 'Settings':
          await settingsMenu(p);
          break;
        case 'Help':
          await helpPage(p);
          break;
      }
    }
  } finally {
    ui.toastLow = false;
    p.clear();
  }
}

/** Where the story goes next, from `y` down, if the screen has `spare` room under it. Returns where the page goes on. */
function nextBox(p: Pages, y: number, spare: number): number {
  const { ui } = p;
  const next = nextStep(game());
  const lines = [...wrap(next.step, ui.panelW - 18).map((t) => [t, COLORS.text] as const), ...wrap(`Where: ${next.place}`, ui.panelW - 18).map((t) => [t, COLORS.dim] as const)];
  const h = (lines.length + 1) * ROW + 11;
  if (y + h + spare >= ui.H) return y;
  p.add(ui.win(ui.panelX, y, ui.panelW, h).setDepth(D));
  p.text(ui.panelX + 9, y + 6, 'Next', COLORS.gold);
  lines.forEach(([t, c], i) => p.text(ui.panelX + 9, y + 6 + (i + 1) * ROW, t, c));
  return y + h + 3;
}

/** The first page. Resolves as a hero's place in the party, the entry that was picked, or '' to leave. */
async function mainPage(p: Pages, place: string): Promise<number | string> {
  const { ui } = p;
  const st = game();
  const wide = p.short && ui.W >= 300;
  p.page(place, { main: true, sub: p.short ? undefined : `Time ${fmtTime(st.playtime)}` });
  const y = nextBox(p, p.y, st.party.length * 30 + 10 + 4 * 18 + 20);
  const full = wide ? Math.min(ui.W - 8, 460) : ui.panelW;
  const x0 = Math.floor((ui.W - full) / 2);
  const cardW = wide ? Math.floor(full / 2) - 2 : full;
  const cards = p.cards(y, (m) => (heroNote(st, m) ? [heroNote(st, m), COLORS.good] : [lineOf(m), COLORS.dim]), x0, cardW);

  const heal = healPreview(st);
  const free = freeShards(st).length;
  const paid = rewards(st);
  const opts: { label: string; right?: string; disabled?: boolean }[] = [
    ...(healKnown(st) ? [{ label: 'Heal all', right: heal.mp ? `${heal.mp} MP` : '', disabled: !!heal.why }] : []),
    { label: 'Map & travel' },
    { label: 'Items' },
    { label: 'Shards', right: free ? `${free}` : '' },
    { label: 'Quests', right: paid ? `${paid}` : '' },
    { label: 'Save' },
    { label: 'Settings' },
    { label: 'Help' },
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
async function itemsMenu(p: Pages) {
  const st = game();
  let start = 0;
  let tab = 0;
  const view = { top: 0 };
  for (;;) {
    const ids = bagList(st, tab);
    p.page('Items');
    const why = (it: Item) => (it.kind === 'key' ? '' : isGear(it) ? (st.party.some((m) => canEquip(m.id, it.id)) ? '' : 'Nobody here can wear it.') : itemBlock(st, it));
    const pick = await p.list(
      ids.map((i) => ({ label: ITEMS[i].name, right: betterFor(st, i).length ? `Better  x${st.inv[i]}` : `x${st.inv[i]}`, rightColor: betterFor(st, i).length ? COLORS.good : undefined, disabled: !!why(ITEMS[i]) })),
      (i) => [ITEMS[ids[i]].desc, why(ITEMS[ids[i]]) || betterForText(st, ids[i]), why(ITEMS[ids[i]]) ? '' : ['Tap again to use.', 'Tap again to equip.', ''][tab]],
      { start, view, tabs: { names: BAG_TABS.map((t) => t.name), at: tab, dim: BAG_TABS.map((_, i) => !bagList(st, i).length) }, title: ids.length ? undefined : BAG_TABS[tab].none },
    );
    if (pick < 0) return;
    if (pick >= TAB) {
      tab = pick - TAB;
      start = view.top = 0;
      continue;
    }
    start = pick;
    const it = ITEMS[ids[pick]];
    if (it.kind === 'key') continue;
    if (isGear(it)) {
      const slot = it.kind;
      const who = await p.pickHero(it.name, 'Who puts it on?', (m) => (canEquip(m.id, it.id) ? '' : "Can't wear this"), (m) => shortChanges(changes(m, slot, it.id), 1) || 'Same as now');
      if (who >= 0 && equip(st, st.party[who], slot, it.id)) {
        sfx('confirm');
        p.ui.toast(`${CLASSES[st.party[who].id].hero} puts on the ${it.name}.`);
      }
      continue;
    }
    const who = await p.pickHero(it.name, 'Use it on whom?', (m) => itemNoNeed(it, m));
    if (who < 0) continue;
    if (it.effect?.grow) {
      // gone for good, so there is a look at it first
      const name = CLASSES[st.party[who].id].hero;
      p.page(it.name);
      if ((await p.choose([`Give it to ${name}`, 'Not now'], { title: `${name}: ${seedText(it, st.party[who])}`, row: 20 })) !== 0) continue;
    }
    const said = useItem(st, it, st.party[who]);
    sfx(said ? 'heal' : 'bump');
    if (said) p.ui.toast(said);
  }
}

/** Why a skill can't be cast from the field menu, or '' if it can. */
function fieldBlock(s: Skill, caster: Hero) {
  if (!s.field) return s.pair ? 'Dawn Arts are used in battle, at Dawn.' : 'Only in battle.';
  if (s.id === 'teleport') return 'Open Map & travel in the menu to use it.';
  if (caster.hp <= 0) return `${CLASSES[caster.id].hero} has fallen.`;
  if (caster.mp < s.mp) return 'Not enough MP.';
  return skillWasted(game(), s);
}

const HERO_TABS = ['Gear', 'Skills', 'Status'];
type HeroTab = (p: Pages, m: Hero, tabs: Tabs, start: number[]) => Promise<number>;

/** One hero: what they wear, what they can do and how they are, a tab each. The heroes on top turn to the others. */
async function heroPage(p: Pages, who: number) {
  const st = game();
  const start = [0, 0, 0];
  for (;;) {
    const m = st.party[who];
    p.page(`${CLASSES[m.id].hero}  Lv ${m.level}`, { who });
    const r = await [gearTab, skillsTab, statusTab][left.tab](p, m, { names: HERO_TABS, at: left.tab }, start);
    if (r < 0) return;
    if (r >= HERO) {
      if (r !== HERO + who) start.fill(0);
      who = r - HERO;
    } else if (r >= TAB) left.tab = r - TAB;
  }
}

/** The four numbers of a hero, in a row. */
const statHead = (ui: UI, m: Hero): Head => ({
  h: 28,
  draw: (x, y, w) => {
    const s = heroStats(m);
    const cw = (w - 8) / 4;
    return ([['ATK', s.atk], ['DEF', s.def], ['MAG', s.mag], ['SPD', s.spd]] as const).flatMap(([k, v], i) => {
      const mid = x + 4 + (i + 0.5) * cw;
      return [ui.text(Math.round(mid - textWidth(`${v}`) / 2), y, `${v}`), ui.text(Math.round(mid - textWidth(k) / 2), y + 11, k, COLORS.dim)];
    });
  },
});

const gearTab: HeroTab = async (p, m, tabs, start) => {
  const st = game();
  const better = betterSlots(st, m);
  const rows: Row[] = SLOTS.map((sl) => ({ label: m.equip[sl] ? ITEMS[m.equip[sl]!].name : 'Nothing', right: better.includes(sl) ? `${SLOT_NAME[sl]} +` : SLOT_NAME[sl], rightColor: better.includes(sl) ? COLORS.good : COLORS.dim }));
  if (shardsAtHand(st).length) {
    const free = !m.attuned && freeShards(st).length;
    rows.push({ label: m.attuned ? SHARDS[m.attuned.id].name : 'No shard', color: DAWN, right: m.attuned ? `${m.attuned.sp} points` : free ? 'One is free' : 'Shard', rightColor: free ? COLORS.good : COLORS.dim });
  }
  rows.push({ label: 'Best gear', right: better.length ? 'Put it on' : 'Wearing it', color: COLORS.gold, rightColor: COLORS.dim, disabled: !better.length });
  const r = await p.choose(rows, { row: p.short ? 18 : 20, start: start[0], tabs, head: statHead(p.ui, m) });
  if (r < 0 || r >= TAB) return r;
  start[0] = r;
  if (r === rows.length - 1) {
    p.ui.toast(`${CLASSES[m.id].hero} puts on ${list(wearBest(st, m))}.`, 2400);
    start[0] = 0;
    return TAB;
  }
  return r < SLOTS.length ? slotPage(p, st.party.indexOf(m), SLOTS[r]) : shardPage(p, st.party.indexOf(m));
};
const list = (n: string[]) => (n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0]);

/** What a hero could wear in one slot, best first, with what the others are wearing. Resolves as the page to show next (see `heroPage`). */
async function slotPage(p: Pages, who: number, sl: Slot): Promise<number> {
  const st = game();
  for (;;) {
    const m = st.party[who];
    const now = m.equip[sl];
    const opts = gearOptions(st, m, sl);
    const owner = (o: GearOption) => (o.from && o.from !== m ? CLASSES[o.from.id].hero : '');
    const rows = opts.map((o): Row => {
      const cs = changes(m, sl, o.id);
      const right = o.from === m ? 'On' : shortChanges(cs, 1) || 'same';
      const name = o.id ? ITEMS[o.id].name : now ? 'Take it off' : 'Leave it empty';
      const whose = owner(o) ? `${name} (${owner(o)})` : name;
      return {
        // whose it is, where the row has room; the box below always says
        label: textWidth(whose) + textWidth(right) + 36 <= p.ui.panelW ? whose : name,
        right,
        rightColor: toneColor(tone(cs, o.gain)),
      };
    });
    p.page(`${CLASSES[m.id].hero}'s ${sl}`, { who });
    const r = await p.list(rows, (i): About => {
      const o = opts[i];
      const head = o.id ? `${ITEMS[o.id].name}: ${ITEMS[o.id].desc}` : now ? `Back in the bag goes the ${ITEMS[now].name}.` : 'Nothing in this slot.';
      if (o.id === now) return [head, now ? 'Wearing it now.' : ''];
      const other = owner(o) ? leftWith(m, sl, o.from!) : undefined;
      const swap = owner(o) ? ` ${owner(o)} is wearing it, and gets ${other ? `the ${ITEMS[other].name}` : 'nothing'} in return.` : '';
      return [head, `${longChanges(changes(m, sl, o.id)) || 'No change.'}${swap}${hasRule(m, sl, o.id) ? ` ${TWICE}` : ''}`, `Tap again to ${!o.id ? 'take it off' : owner(o) ? 'swap' : 'equip'}.`];
    });
    if (r >= HERO) {
      // the same slot, on somebody else
      who = r - HERO;
      continue;
    }
    if (r >= 0) wear(st, m, sl, opts[r]);
    return p.closing ? -1 : HERO + who;
  }
}

function giveShard(p: Pages, id: string, m: Hero) {
  const had = m.attuned && m.attuned.id !== id ? SHARDS[m.attuned.id].name : null;
  attune(game(), id, m.id);
  sfx('holy');
  p.ui.toast(`${CLASSES[m.id].hero} attuned to the ${SHARDS[id].name}${had ? ` (set down the ${had})` : ''}.`, 2200);
}

/** The page a shard is working on: after the Dawnforge a board has two. */
const pageOf = (id: string): 1 | 2 => (game().party[0].tier2 && TIER2[id] && nodesOpen(id, shardSp(game(), id)) === SHARDS[id].nodes.length ? 2 : 1);

/** A list at the foot of the screen under a shard's card, which shows the shard as the row would have it. */
async function underCard(p: Pages, rows: Row[], card: (i: number, at: { y: number; room: number }) => () => void, o: { start?: number; title?: string }) {
  const room = p.ui.H - rows.length * 16 - 18 - (o.title ? 14 : 0);
  let close = () => {};
  const r = await p.choose(rows, {
    ...o,
    y: room,
    row: 16,
    tapSelects: true,
    onMove: (i) => {
      close();
      close = card(i, { y: p.y, room });
    },
  });
  close();
  return r;
}

/** Which shard a hero carries: each one as it would be in their hands. */
async function shardPage(p: Pages, who: number): Promise<number> {
  const st = game();
  for (;;) {
    const m = st.party[who];
    const ids = shardsAtHand(st);
    p.page(`${CLASSES[m.id].hero}'s shard`, { who });
    const rows: Row[] = ids.map((id) => {
      const h = shardHolder(st, id);
      return { label: SHARDS[id].name, color: DAWN, right: h ? (h === m ? 'Carrying' : CLASSES[h.id].hero) : 'Free', rightColor: h ? COLORS.dim : COLORS.good };
    });
    if (m.attuned) rows.push({ label: 'Set it down' });
    const start = m.attuned ? ids.indexOf(m.attuned.id) : ids.findIndex((id) => !shardHolder(st, id));
    const r = await underCard(p, rows, (i, at) => (ids[i] ? shardCard(p.ui, ids[i], pageOf(ids[i]), at, m.id, true) : () => {}), { start: Math.max(0, start), title: 'Tap again to attune' });
    if (r >= HERO) {
      who = r - HERO;
      continue;
    }
    if (r >= 0 && ids[r] !== m.attuned?.id) {
      if (ids[r]) giveShard(p, ids[r], m);
      else {
        attune(st, m.attuned!.id, null);
        sfx('cancel');
      }
    }
    return p.closing ? -1 : HERO + who;
  }
}

const skillsTab: HeroTab = async (p, m, tabs, start) => {
  const st = game();
  // every skill is listed so it can be read; field spells can be cast from here
  const sk = [...heroSkills(m), ...heroArts(st, m.id)].map((id) => skillFor(st, id));
  const pick = await p.list(
    sk.map((k) => ({ label: k.name, right: k.tide && !k.mp ? (k.tide === 'dawn' ? 'Dawn' : 'Dusk') : `${k.mp} MP`, disabled: !!fieldBlock(k, m), plain: m.hp > 0 && m.mp >= k.mp, color: k.tide ? DAWN : undefined })),
    (i) => {
      const why = fieldBlock(sk[i], m);
      return [sk[i].desc, `${skillFacts(sk[i], m.id).replace(/ (Usable in the field|Field menu only, not in battle)\.$/, '')} ${why}`.trim(), why ? '' : 'Tap again to cast.'];
    },
    { start: start[1], tabs, title: sk.length ? undefined : 'No skills yet.' },
  );
  if (pick < 0 || pick >= TAB) return pick;
  start[1] = pick;
  const k = sk[pick];
  const targets = k.target === 'allies' ? st.party.filter((h) => h.hp > 0) : [];
  if (k.target === 'ally' || k.target === 'deadAlly') {
    const t = await p.pickHero(k.name, `Cast it on whom?  MP ${m.mp}`, (h) => skillNoNeed(k, h));
    if (t < 0) return p.closing ? -1 : TAB + 1;
    targets.push(st.party[t]);
  }
  const said = castInField(k, m, targets);
  sfx('heal');
  p.ui.toast(said);
  return TAB + 1;
};

const statusTab: HeroTab = (p, m, tabs) => {
  const st = game();
  const cls = CLASSES[m.id];
  const s = heroStats(m);
  const w = p.ui.panelW - 18;
  const text = (t: string, color: number = COLORS.dim): Row[] => wrap(t, w).map((label) => ({ label, color }));
  const gap: Row = { label: '' };
  const rows: Row[] = [
    { label: cls.className, color: COLORS.name, right: `Next level: ${xpLeft(st, m)}`, rightColor: COLORS.dim },
    ...text(cls.bio),
    gap,
    { label: `HP ${m.hp}/${s.hp}`, right: `MP ${m.mp}/${s.mp}` },
    ...(m.poison ? text('Poisoned: loses HP every round of a battle.', 0xd8a0ff) : []),
    gap,
    ...text(DODGE_TEXT),
    gap,
    { label: 'Shard', color: COLORS.gold, right: shardLine(m) },
    ...heroStrengths(m).map(([k, v]): Row => ({ label: k, color: COLORS.gold, right: v })),
  ];
  const bonds = heroBonds(st, m.id);
  if (bonds.length) rows.push(gap, { label: 'Bonds', color: COLORS.gold });
  for (const b of bonds) rows.push({ label: b.name, right: b.rank ? `${b.art}  ${b.rank}/${b.most}` : 'Talk at a campfire', rightColor: b.rank ? COLORS.text : COLORS.dim });
  return p.read(rows, { tabs, head: statHead(p.ui, m) });
};

/** Shard Attunement: see each shard's track and choose who carries it. */
async function shardsMenu(p: Pages) {
  const st = game();
  let start = 0;
  for (;;) {
    const ids = shardsAtHand(st);
    if (!ids.length) return p.none('No shards recovered yet.');
    p.page('Shards');
    const r = await p.choose(
      ids.map((id) => {
        const h = shardHolder(st, id);
        return { label: SHARDS[id].name, right: h ? CLASSES[h.id].hero : 'Free', color: DAWN, rightColor: h ? undefined : COLORS.good };
      }),
      { row: 20, start },
    );
    if (r < 0) return;
    start = r;
    const id = ids[r];
    const tier2 = !!st.party[0].tier2 && !!TIER2[id];
    let page = pageOf(id);
    for (;;) {
      const holder = shardHolder(st, id);
      p.page(SHARDS[id].name);
      const flip = page === 1 ? 'See tier 2' : 'See tier 1';
      const opts = ['Attune to...', ...(tier2 ? [flip] : []), ...(holder ? ['Set it down'] : [])];
      const room = p.ui.H - opts.length * 18 - 18;
      const close = shardCard(p.ui, id, page, { y: p.y, room });
      const a = await p.choose(opts, { y: room, w: 110 });
      close();
      if (a < 0) break;
      if (opts[a] === flip) {
        page = page === 1 ? 2 : 1;
        continue;
      }
      if (opts[a] === 'Set it down') {
        attune(st, id, null);
        sfx('cancel');
        continue;
      }
      // Resonance: list each hero with the skill they would draw out; the card above previews their version
      const who = await underCard(
        p,
        st.party.map((h) => ({ label: CLASSES[h.id].hero, right: (page === 2 ? tier2For(id, h.id) : nodesFor(id, h.id))[2].name, color: h === holder ? COLORS.name : undefined })),
        (i, at) => shardCard(p.ui, id, page, at, st.party[i].id, true),
        { title: 'Attune to... (tap again)', start: Math.max(0, holder ? st.party.indexOf(holder) : 0) },
      );
      if (who >= 0) giveShard(p, id, st.party[who]);
    }
  }
}

/** A window describing one shard: blurb, Shard Points and six nodes (page 2: nodes 7 to 11 and the hero's own). `at.room` is where the list under it starts. Returns a closer. */
function shardCard(ui: UI, id: string, page: 1 | 2, at: { y: number; room: number }, forHero?: string, preview = false) {
  const st = game();
  const def = SHARDS[id];
  const sp = shardSp(st, id);
  const two = page === 2;
  const holder = shardHolder(st, id);
  const who = forHero ?? holder?.id;
  const nodes = two ? tier2For(id, who) : nodesFor(id, who);
  const bearer = allHeroes(st).find((h) => h.id === who);
  const heart = !!bearer?.heart;
  const full = nodesOpen(id, sp) + (st.party[0].tier2 ? tier2Open(id, sp) : 0);
  const open = two ? tier2Open(id, sp) : nodesOpen(id, sp);
  const w = ui.panelW;
  const x = ui.panelX;
  const blurb = wrap(def.blurb, w - 16);
  // the last node of tier 2 is the hero's own: it opens with their quest, not with Shard Points
  const desc = nodes.map((n, i) => wrap(two && i === 5 && !heart ? `${CLASSES[who ?? '']?.hero ?? 'Its bearer'}'s own quest opens this` : wornRule(bearer, n.perk) ? `${n.desc} (has it from the ${wornRule(bearer, n.perk)})` : n.desc, w - 28));
  const lines = nodes.length + desc.reduce((n, d) => n + d.length, 0) + blurb.length + 2;
  const h = lines * ROW + 12 + 7;
  // under the bar where it fits over the list; on a short screen it takes the whole height
  const top = Math.max(4, Math.min(at.y, at.room - h - 3));
  const objs: Phaser.GameObjects.GameObject[] = [ui.win(x, top, w, h).setDepth(D + 5)];
  let ty = top + 6;
  const line = (t: string, color: number = COLORS.text, dx = 0) => {
    objs.push(ui.text(x + 8 + dx, ty, t, color, D + 6));
    ty += ROW;
  };
  const tag = preview && who ? `as ${CLASSES[who].hero}` : holder ? CLASSES[holder.id].hero : 'Not attuned';
  objs.push(ui.text(x + w - 8, ty, tag, holder || preview ? COLORS.name : COLORS.dim, D + 6).setOrigin(1, 0));
  line(two ? `${def.name}, tier 2` : def.name, 0xffe080);
  for (const b of blurb) line(b, COLORS.dim);
  const next = [...def.nodes, ...(st.party[0].tier2 ? TIER2[id].nodes : [])][full];
  // how far it is to the next node
  const line0 = [...def.nodes, ...(st.party[0].tier2 ? TIER2[id].nodes : [])][full - 1]?.sp ?? 0;
  const track = ui.scene.add.graphics().setScrollFactor(0).setDepth(D + 6);
  objs.push(track);
  line(`Shard Points ${sp}${next ? `  (next at ${next.sp})` : '  (complete)'}`, COLORS.mp);
  bar(track, x + 8, ty, w - 16, next ? sp - line0 : 1, next ? next.sp - line0 : 1, COLORS.gold);
  ty += 7;
  const RES = 0x9fe0ff;
  nodes.forEach((n, i) => {
    const mine = two && i === 5;
    const got = mine ? heart : i < open;
    const own = who && def.resonance?.[who] && (i === 2 || i === 5);
    // open nodes are lit, locked ones dim, with a filled or an empty diamond
    track.fillStyle(got ? COLORS.gold : COLORS.off, 1);
    for (let k = 0; k < 7; k++) {
      const half = 3 - Math.abs(k - 3);
      if (got) track.fillRect(x + 11 - half, ty + 1 + k, half * 2 + 1, 1);
      else (track.fillRect(x + 11 - half, ty + 1 + k, 1, 1), track.fillRect(x + 11 + half, ty + 1 + k, 1, 1));
    }
    line(n.name, got ? (own ? RES : COLORS.text) : COLORS.off, 12);
    if (own) objs.push(ui.text(x + w - 8, ty - ROW, `${CLASSES[who].hero}'s own`, got ? RES : COLORS.off, D + 6).setOrigin(1, 0));
    for (const d of desc[i]) line(d, COLORS.dim, 12);
  });
  return () => objs.forEach((o) => o.destroy());
}

/** The tabs of the quest log. */
const QUEST_TABS: { name: string; has: (e: QuestEntry) => boolean }[] = [
  { name: 'Quests', has: (e) => e.kind === 'quest' && e.state !== 'done' },
  { name: 'Bounties', has: (e) => e.kind === 'bounty' && e.state !== 'done' },
  { name: 'Done', has: (e) => e.state === 'done' },
];

/** Quest log: side quests and bounties taken on, a tab for each; the box below says where to go next. */
async function questsMenu(p: Pages) {
  const log = questLog(game());
  const lists = QUEST_TABS.map((t) => log.filter(t.has));
  let tab = Math.max(0, lists.findIndex((l) => l.length));
  let start = 0;
  for (;;) {
    const list = lists[tab];
    p.page('Quests');
    // the main story over the rest, where there is room for both
    p.y = nextBox(p, p.y, 190);
    // tapping a row shows it below; tapping it again does nothing more
    const r = await p.list(
      list.map((e) => ({ label: e.title, right: e.state === 'report' ? questTag(e) : undefined, rightColor: COLORS.gold })),
      (i) => [list[i].step, `From ${list[i].from}`],
      { start, title: list.length ? undefined : log.length ? 'Nothing here.' : 'No quests yet.\nTownsfolk and boards\nwill have work.', tabs: { names: QUEST_TABS.map((t, i) => (i < 2 && lists[i].length ? `${t.name} ${lists[i].length}` : t.name)), at: tab, dim: lists.map((l) => !l.length) } },
    );
    if (r < 0) return;
    if (r >= TAB) {
      tab = r - TAB;
      start = 0;
    } else start = r;
  }
}

/** The world as one picture, a pixel for each tile. */
function worldPicture(ui: UI) {
  const W = MAPS.world;
  const flags = new Set(game().flags);
  const key = 'worldpic';
  if (ui.scene.textures.exists(key)) ui.scene.textures.remove(key);
  const [w, h] = [W.rows[0].length, W.rows.length];
  const t = ui.scene.textures.createCanvas(key, w, h)!;
  const g = t.getContext();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      g.fillStyle = `#${mapColor(cellAt(W, x, y, flags)).toString(16).padStart(6, '0')}`;
      g.fillRect(x, y, 1, 1);
    }
  t.refresh();
  return { key, w, h };
}

const PIN = 3000;
/** The world with the towns the party has been to: what waits there, and the way to go at once. */
async function mapPage(p: Pages): Promise<FieldMenuResult['warp']> {
  const { ui } = p;
  const st = game();
  const map = MAPS[st.map];
  const stops = mapStops(st, map);
  const why = travelBlock(st, map);
  const lyra = traveller(st);
  const pic = worldPicture(ui);
  let start = Math.max(0, stops.findIndex((t) => !t.here));
  for (;;) {
    p.page('Map & travel');
    // beside the list on a short, wide screen, else over it
    const side = p.short && ui.panelW >= 300;
    const mw = (side ? Math.floor(ui.panelW / 2) : ui.panelW) - 8;
    const k = mw / pic.w;
    const mh = Math.round(pic.h * k);
    const [mx, my] = [ui.panelX + 4, p.y + 4];
    p.add(ui.win(ui.panelX, p.y, mw + 8, mh + 8).setDepth(D));
    p.add(ui.scene.add.image(mx, my, pic.key).setOrigin(0, 0).setDisplaySize(mw, mh).setScrollFactor(0).setDepth(D + 1));
    const g = p.add(ui.scene.add.graphics().setScrollFactor(0).setDepth(D + 2));
    const pins = stops.map((t) => ({ x: Math.round(mx + (t.x + 0.5) * k), y: Math.round(my + (t.y + 0.5) * k) }));
    const you = partySpot(st, map);
    const square = (x: number, y: number, r: number, color: number) => {
      g.fillStyle(0x080818, 1);
      g.fillRect(x - r - 1, y - r - 1, 2 * r + 3, 2 * r + 3);
      g.fillStyle(color, 1);
      g.fillRect(x - r, y - r, 2 * r + 1, 2 * r + 1);
    };
    const paint = (sel: number) => {
      g.clear();
      stops.forEach((t, i) => square(pins[i].x, pins[i].y, i === sel ? 3 : 2, i === sel ? 0xffffff : t.tag === 'Notice' || !t.tag ? 0xc4cce8 : COLORS.gold));
      if (you) square(Math.round(mx + (you.x + 0.5) * k), Math.round(my + (you.y + 0.5) * k), 1, COLORS.low);
    };
    const r = await p.list(
      stops.map((t) => ({ label: t.town.name, right: t.here ? 'Here' : t.tag, rightColor: t.here || t.tag === 'Notice' ? COLORS.dim : COLORS.gold })),
      (i) => [stops[i].note || stops[i].town.name, stops[i].here ? 'You are here.' : why, stops[i].here || why ? '' : `Tap again to travel. ${SKILLS.teleport.mp} MP`],
      {
        x: side ? ui.panelX + mw + 10 : ui.panelX,
        y: side ? p.y : p.y + mh + 11,
        w: side ? ui.panelW - mw - 10 : ui.panelW,
        start,
        onMove: paint,
        // a tap on a town of the map puts the cursor on it
        outside: (px, py) => {
          if (px < mx || py < my || px > mx + mw || py > my + mh) return undefined;
          const d = pins.map((q) => Math.hypot(q.x - px, q.y - py));
          const i = d.indexOf(Math.min(...d));
          return PIN + (d[i] < 14 ? i : start);
        },
      },
    );
    if (r >= PIN && r < HERO) {
      start = r - PIN;
      continue;
    }
    if (r < 0) return undefined;
    start = r;
    if (!lyra || why || stops[r].here) continue;
    lyra.mp -= SKILLS.teleport.mp;
    sfx('heal');
    return arrival(stops[r].town);
  }
}

/** What the icons mean, the lessons to read again, and the controls. */
async function helpPage(p: Pages, tab = 0) {
  const st = game();
  const w = p.ui.panelW - 18;
  const text = (t: string, indent = 0): Row[] => wrap(t, w - indent).map((label) => ({ label, indent, color: COLORS.dim }));
  const gap: Row = { label: '' };
  for (;;) {
    p.page('Help');
    const rows: Row[] = [];
    if (tab === 0)
      for (const [head, icons] of [['On heroes and foes', HERO_ICONS], ['On foes you have met', FOE_ICONS]] as const) {
        const met = icons.filter((i) => iconMet(st, i));
        if (met.length) rows.push({ label: head, color: COLORS.gold });
        for (const i of met) rows.push({ label: i.name, icon: `st_${i.icon}`, indent: 14 }, ...text(i.text, 14));
        rows.push(gap);
      }
    else if (tab === 1) for (const l of lessons(st)) rows.push({ label: l.title, color: COLORS.gold }, ...text(l.text), gap);
    else
      for (const { head, lines } of CONTROLS) {
        rows.push({ label: head, color: COLORS.gold });
        for (const [what, does] of lines) rows.push({ label: what, right: does, rightColor: COLORS.dim });
        rows.push(gap);
      }
    while (rows.length && rows[rows.length - 1] === gap) rows.pop();
    const r = await p.read(rows, { tabs: { names: ['Icons', 'Lessons', 'Controls'], at: tab } });
    if (r < 0) return;
    tab = r - TAB;
  }
}

async function settingsMenu(p: Pages) {
  const { ui } = p;
  let start = 0;
  for (;;) {
    const common = settingRows();
    const rows = [...common, { label: 'Look', sub: 'Carry on from here in HD-2D', right: '2D' }, { label: 'Controls', sub: 'Every tap and key', right: '' }];
    p.page('Settings');
    const r = await p.list(rows, (i) => [rows[i].sub], { row: 20, start, tapSelects: false });
    if (r < 0) return;
    start = r;
    if (common[r]) updateSettings(common[r].next());
    else if (rows[r].label === 'Controls') await helpPage(p, 2);
    else if (await ui.ask('Switch to HD-2D? The game autosaves and carries on from this spot. HD-2D uses more battery.')) {
      if (autosave(game())) {
        switchLook(1, 'hd2d', true);
        return new Promise<void>(() => {}); // the page is on its way out
      }
      ui.toast('Could not save, so nothing was switched.');
    }
  }
}
